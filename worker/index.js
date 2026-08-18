/**
 * AUS Workspace — Accounts + Sync Worker
 *
 * User accounts (username + password) with server-side PBKDF2 hashing and
 * bearer-token sessions. Data syncs per board (last-write-wins per board) and
 * boards can be shared with other users.
 *
 * Endpoints (all but register/login/logout require `Authorization: Bearer <token>`):
 *   POST   /api/register   { username, password }      -> { token, username }
 *   POST   /api/login      { username, password }      -> { token, username }
 *   POST   /api/logout                                 -> { ok }
 *   GET    /api/me                                     -> { username }
 *   GET    /api/auth/google                            -> 302 to Google consent screen
 *   GET    /api/auth/google/callback                   -> 302 back to app with #google-token (public)
 *
 * Google login requires env vars GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET
 * (wrangler secrets), with the redirect URI <worker-url>/api/auth/google/callback
 * registered in the Google Cloud console.
 *   GET    /api/boards                                 -> { boards: [{ boardId, owner, updatedAt }] }
 *   GET    /api/board?boardId=                         -> { data, updatedAt, owner }
 *   PUT    /api/board   { boardId, data, updatedAt }   -> { ok } | { rejected, serverUpdatedAt }
 *   DELETE /api/board?boardId=                         (owner only)
 *   GET    /api/shares?boardId=                        -> { shares: [username] }
 *   POST   /api/share   { boardId, username }          (owner only)
 *   DELETE /api/share?boardId=&username=               (owner only)
 *   GET    /api/workspace                              -> per-user extra data (settings, focus sessions)
 *   PUT    /api/workspace { data, updatedAt }
 *   PUT/GET/DELETE /api/files?boardId=&id=             (raw file bytes in KV)
 *
 * Files are stored in Workers KV (not R2) so no payment method is required.
 */

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, PUT, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400',
};

const BOARD_ID_RE = /^[A-Za-z0-9_-]{1,80}$/;
const USERNAME_RE = /^[A-Za-z0-9_.-]{3,20}$/;
const FILE_ID_RE = /^[A-Za-z0-9_-]{1,80}$/;

// Google OAuth endpoints (override in tests / via env vars)
const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_USERINFO_URL = 'https://www.googleapis.com/oauth2/v2/userinfo';

function isValidHttpUrl(s) {
  return typeof s === 'string' && /^https?:\/\//i.test(s) && s.length < 500;
}

// Where the app should be redirected back to after verify/reset/Google flows.
// Prefer the full app URL sent by the frontend (path included — the browser's
// Origin header drops the path, so GitHub Pages subfolders like /aus-workspace/
// would 404); fall back to the Origin header / env / worker origin.
function callbackOrigin(body, originOf) {
  if (body && typeof body.origin === 'string' && isValidHttpUrl(body.origin)) return body.origin.replace(/\/+$/, '');
  return originOf;
}

// Derive a unique, valid username from a Google email (local part first).
async function uniqueUsername(env, email) {
  let base = String(email.split('@')[0] || '').replace(/[^A-Za-z0-9_.-]/g, '');
  if (base.length < 3) base = 'user' + base;
  base = base.slice(0, 20);
  for (let i = 0; i < 10; i++) {
    const candidate = i === 0 ? base : base.slice(0, Math.max(3, 20 - 6)) + randomHex(4);
    const exists = await env.DB.prepare('SELECT 1 FROM users WHERE username = ?').bind(candidate).first();
    if (!exists && USERNAME_RE.test(candidate)) return candidate;
  }
  return 'user' + randomHex(8);
}

// ---------- INTEGRATIONS (webhooks, email) ----------
// One-time tokens for email verification, password reset and 2FA login steps.
async function ensureTables(env) {
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS board_integrations (
    board_id TEXT PRIMARY KEY,
    webhook_url TEXT,
    webhook_type TEXT,
    notify_email TEXT,
    notify_create INTEGER DEFAULT 1,
    notify_move INTEGER DEFAULT 1,
    notify_assign INTEGER DEFAULT 1,
    notify_due INTEGER DEFAULT 1,
    updated_at INTEGER
  )`).run();
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS calendar_tokens (
    user_id TEXT PRIMARY KEY,
    refresh_token TEXT NOT NULL,
    email TEXT,
    updated_at INTEGER
  )`).run();
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS auth_tokens (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    purpose TEXT NOT NULL,
    origin TEXT,
    expires_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  )`).run();
  // Idempotent column migrations for existing databases (each fails silently if present)
  const alters = [
    'ALTER TABLE users ADD COLUMN verified INTEGER DEFAULT 0',
    'ALTER TABLE users ADD COLUMN twofa_secret TEXT',
    'ALTER TABLE sessions ADD COLUMN device TEXT',
    'ALTER TABLE sessions ADD COLUMN last_seen INTEGER',
    "ALTER TABLE board_shares ADD COLUMN role TEXT NOT NULL DEFAULT 'editor'",
  ];
  for (const sql of alters) {
    try { await env.DB.prepare(sql).run(); } catch (e) { /* column already exists */ }
  }
}

// ---------- TOTP (2FA) ----------
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function base32Encode(bytes) {
  let bits = 0, value = 0, out = '';
  for (const b of bytes) {
    value = (value << 8) | b; bits += 8;
    while (bits >= 5) { out += B32[(value >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}
function base32Decode(s) {
  s = String(s).toUpperCase().replace(/=+$/, '').replace(/\s/g, '');
  let bits = 0, value = 0;
  const out = [];
  for (const c of s) {
    const idx = B32.indexOf(c);
    if (idx === -1) continue;
    value = (value << 5) | idx; bits += 5;
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 0xff); bits -= 8; }
  }
  return new Uint8Array(out);
}
async function totpCode(secret, step = 30, digits = 6, counterOffset = 0) {
  const key = await crypto.subtle.importKey('raw', base32Decode(secret), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const counter = Math.floor(Date.now() / 1000 / step) + counterOffset;
  const msg = new Uint8Array(8);
  let c = counter;
  for (let i = 7; i >= 0; i--) { msg[i] = c & 0xff; c = Math.floor(c / 256); }
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, msg));
  const off = sig[sig.length - 1] & 0x0f;
  const bin = ((sig[off] & 0x7f) << 24) | (sig[off + 1] << 16) | (sig[off + 2] << 8) | sig[off + 3];
  return String(bin % (10 ** digits)).padStart(digits, '0');
}
async function totpValid(secret, code) {
  if (!/^\d{6}$/.test(String(code))) return false;
  for (const off of [0, -1]) {
    if (await totpCode(secret, 30, 6, off) === String(code)) return true;
  }
  return false;
}

async function issueAuthToken(env, userId, purpose, origin, ttlMs) {
  const token = randomHex(32);
  await env.DB.prepare('INSERT INTO auth_tokens (token, user_id, purpose, origin, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(token, userId, purpose, origin || null, Date.now() + ttlMs, Date.now()).run();
  return token;
}

const EVENT_ICONS = { create: '📥', move: '↔️', done: '✅', assign: '👤', due: '🔔' };
function formatEventMessage(type, b) {
  const icon = EVENT_ICONS[type] || '🔔';
  const who = b.username ? ' by ' + b.username : '';
  let text = `${icon} ${b.cardTitle || 'Card'}`;
  if (b.text) text += ` — ${b.text}`;
  text += ` on "${b.boardTitle || 'a board'}"${who}`;
  return text;
}

async function sendWebhook(url, type, msg) {
  let body, headers = { 'Content-Type': 'application/json' };
  if (type === 'discord') body = JSON.stringify({ content: msg });
  else if (type === 'teams') body = JSON.stringify({
    '@type': 'MessageCard', '@context': 'https://schema.org/extensions',
    summary: msg, title: 'AUS Workspace', text: msg,
  });
  else body = JSON.stringify({ text: msg }); // slack + generic
  const res = await fetch(url, { method: 'POST', headers, body });
  return res.ok;
}

async function sendEmail(env, to, subject, text) {
  const key = env.RESEND_API_KEY;
  if (!key) return false;
  const from = env.NOTIFY_EMAIL_FROM || 'AUS Workspace <onboarding@resend.dev>';
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
    body: JSON.stringify({ from, to, subject, text }),
  });
  return res.ok;
}

// ---------- GOOGLE CALENDAR ----------
const GCAL_SCOPE = 'https://www.googleapis.com/auth/calendar.events';
async function gcalAccessToken(env, refreshToken) {
  const res = await fetch(env.GOOGLE_TOKEN_URL || GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET,
      refresh_token: refreshToken, grant_type: 'refresh_token',
    }).toString(),
  });
  const j = await res.json().catch(() => ({}));
  return j.access_token || null;
}

async function gcalUpsertEvent(env, accessToken, calendarId, eventId, summary, date) {
  const headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + accessToken };
  const body = { summary, start: { date }, end: { date } };
  if (eventId) {
    const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events/${eventId}`, {
      method: 'PATCH', headers, body: JSON.stringify(body),
    });
    if (res.ok) return eventId;
    if (res.status !== 404) { try { const j = await res.json(); throw new Error(j.error?.message || 'calendar PATCH failed'); } catch (e) { throw e; } }
    // 404 → event was deleted elsewhere, recreate below
  }
  const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events`, {
    method: 'POST', headers, body: JSON.stringify(body),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error?.message || 'calendar create failed');
  return j.id;
}

async function gcalDeleteEvent(env, accessToken, calendarId, eventId) {
  if (!eventId) return;
  await fetch(`https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events/${eventId}`, {
    method: 'DELETE', headers: { Authorization: 'Bearer ' + accessToken },
  }).catch(() => {});
}

function isBoardOwner(row, me) { return row && row.owner_id === me.id; }

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS },
  });
}

function hexBytes(bytes) {
  return Array.from(new Uint8Array(bytes)).map(b => b.toString(16).padStart(2, '0')).join('');
}
function fromHex(s) {
  const out = new Uint8Array(s.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(s.slice(i * 2, i * 2 + 2), 16);
  return out;
}
function randomHex(n) {
  const b = new Uint8Array(n);
  crypto.getRandomValues(b);
  return hexBytes(b);
}
function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

async function hashPassword(password, saltHex, iterations) {
  const keyMaterial = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: fromHex(saltHex), iterations, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return hexBytes(bits);
}

async function readJson(request) {
  try { return await request.json(); } catch (e) { return null; }
}

// --- auth ---
async function getUser(request, env) {
  const h = request.headers.get('Authorization') || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (!token) return null;
  const sess = await env.DB.prepare('SELECT user_id, last_seen FROM sessions WHERE token = ?').bind(token).first();
  if (!sess) return null;
  // Cheap last-seen heartbeat (at most one write per 10 min per session)
  if (!sess.last_seen || Date.now() - sess.last_seen > 600000) {
    await env.DB.prepare('UPDATE sessions SET last_seen = ? WHERE token = ?').bind(Date.now(), token).run();
  }
  return env.DB.prepare('SELECT id, username, email, verified FROM users WHERE id = ?').bind(sess.user_id).first();
}

async function issueToken(env, userId, device) {
  const token = randomHex(32);
  await env.DB.prepare('INSERT INTO sessions (token, user_id, created_at, device, last_seen) VALUES (?, ?, ?, ?, ?)')
    .bind(token, userId, Date.now(), device || null, Date.now()).run();
  return token;
}

// What role does `username` have on this board?
// Returns 'owner' | 'editor' | 'viewer', false when no access, null when the board doesn't exist.
async function boardRole(request, env, boardId, userId, username) {
  const row = await env.DB.prepare('SELECT owner_id FROM boards WHERE board_id = ?').bind(boardId).first();
  if (!row) return null;
  if (row.owner_id === userId) return 'owner';
  const share = await env.DB.prepare('SELECT role FROM board_shares WHERE board_id = ? AND shared_with = ?')
    .bind(boardId, username).first();
  return share ? (share.role || 'editor') : false;
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS });
    }

    const url = new URL(request.url);
    const path = url.pathname;
    const iterations = Number(env.PBKDF2_ITERATIONS || 10000);

    try {
      // ---------- ACCOUNTS ----------
      const device = (request.headers.get('X-Device') || '').slice(0, 60) || null;
      const originOf = (request.headers.get('Origin') || '').replace(/\/+$/, '') || env.APP_URL || (url.origin + '/');

      if (path === '/api/register' && request.method === 'POST') {
        const body = await readJson(request);
        const username = String(body?.username || '').trim();
        const password = String(body?.password || '');
        const email = String(body?.email || '').trim().toLowerCase();
        const storeOrigin = callbackOrigin(body, originOf);
        if (!USERNAME_RE.test(username)) return json({ error: 'Username must be 3–20 characters (letters, numbers, . _ -)' }, 400);
        if (password.length < 6) return json({ error: 'Password must be at least 6 characters' }, 400);
        if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: 'That email address looks invalid' }, 400);
        const taken = await env.DB.prepare('SELECT id FROM users WHERE username = ?').bind(username).first();
        if (taken) return json({ error: 'That username is already taken' }, 409);
        if (email) {
          const emailTaken = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
          if (emailTaken) return json({ error: 'That email is already in use' }, 409);
        }
        await ensureTables(env);
        const salt = randomHex(16);
        const passHash = await hashPassword(password, salt, iterations);
        const id = crypto.randomUUID();
        const verified = email ? 0 : 1; // accounts with an email must verify it
        await env.DB.prepare('INSERT INTO users (id, username, pass_hash, salt, email, verified, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
          .bind(id, username, passHash, salt, email || null, verified, Date.now()).run();
        let verifySent = false;
        if (email) {
          const t = await issueAuthToken(env, id, 'verify', isValidHttpUrl(storeOrigin) ? storeOrigin : null, 24 * 3600 * 1000);
          verifySent = await sendEmail(env, email, 'Verify your AUS Workspace account', `Hi ${username},\n\nConfirm your email to finish creating your account:\n${url.origin}/api/verify?token=${t}\n\nThis link expires in 24 hours. — AUS Workspace`);
        }
        const token = await issueToken(env, id, device);
        return json({ ok: true, token, username, verifyEmail: email ? !verifySent : false, verifySent });
      }

      if (path === '/api/login' && request.method === 'POST') {
        await ensureTables(env);
        const body = await readJson(request);
        const username = String(body?.username || '').trim();
        const password = String(body?.password || '');
        const user = await env.DB.prepare('SELECT id, username, pass_hash, salt, email, verified, twofa_secret FROM users WHERE username = ?').bind(username).first();
        if (!user) return json({ error: 'Invalid username or password' }, 401);
        const hash = await hashPassword(password, user.salt, iterations);
        if (!safeEqual(hash, user.pass_hash)) return json({ error: 'Invalid username or password' }, 401);
        if (user.email && !user.verified) {
          return json({ error: 'Verify your email first — check your inbox for the link', code: 'UNVERIFIED', email: user.email }, 403);
        }
        if (user.twofa_secret) {
          await ensureTables(env);
          const tempToken = await issueAuthToken(env, user.id, '2fa', null, 5 * 60 * 1000);
          return json({ ok: true, twoFactorRequired: true, tempToken });
        }
        const token = await issueToken(env, user.id, device);
        return json({ ok: true, token, username: user.username });
      }

      if (path === '/api/logout' && request.method === 'POST') {
        const h = request.headers.get('Authorization') || '';
        const token = h.startsWith('Bearer ') ? h.slice(7) : '';
        if (token) await env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(token).run();
        return json({ ok: true });
      }

      // ---------- EMAIL VERIFICATION ----------
      // Link from the verification email — public.
      if (path === '/api/verify' && request.method === 'GET') {
        await ensureTables(env);
        const token = url.searchParams.get('token') || '';
        const row = token ? await env.DB.prepare('SELECT user_id, origin FROM auth_tokens WHERE token = ? AND purpose = \'verify\'').bind(token).first() : null;
        const ok = !!row && row.expires_at > Date.now();
        if (row) await env.DB.prepare('DELETE FROM auth_tokens WHERE token = ?').bind(token).run();
        const back = (row && isValidHttpUrl(row.origin)) ? row.origin : (env.APP_URL || (url.origin + '/'));
        if (!ok) return Response.redirect(back + '#auth-error=' + encodeURIComponent('Verification link is invalid or expired'), 302);
        await env.DB.prepare('UPDATE users SET verified = 1 WHERE id = ?').bind(row.user_id).run();
        return Response.redirect(back + '#verified', 302);
      }

      if (path === '/api/resend-verify' && request.method === 'POST') {
        await ensureTables(env);
        const body = await readJson(request);
        const username = String(body?.username || '').trim();
        const user = await env.DB.prepare('SELECT id, username, email FROM users WHERE username = ?').bind(username).first();
        if (user && user.email && !user.verified) {
          const t = await issueAuthToken(env, user.id, 'verify', isValidHttpUrl(callbackOrigin(body, originOf)) ? callbackOrigin(body, originOf) : null, 24 * 3600 * 1000);
          await sendEmail(env, user.email, 'Verify your AUS Workspace account', `Hi ${user.username},\n\nConfirm your email to finish creating your account:\n${url.origin}/api/verify?token=${t}\n\nThis link expires in 24 hours. — AUS Workspace`);
        }
        return json({ ok: true }); // always ok (no user enumeration)
      }

      // ---------- PASSWORD RESET ----------
      if (path === '/api/forgot' && request.method === 'POST') {
        await ensureTables(env);
        const body = await readJson(request);
        const username = String(body?.username || '').trim();
        const user = await env.DB.prepare('SELECT id, username, email FROM users WHERE username = ?').bind(username).first();
        if (user && user.email) {
          const t = await issueAuthToken(env, user.id, 'reset', isValidHttpUrl(callbackOrigin(body, originOf)) ? callbackOrigin(body, originOf) : null, 30 * 60 * 1000);
          await sendEmail(env, user.email, 'Reset your AUS Workspace password', `Hi ${user.username},\n\nReset your password with this link (valid 30 minutes):\n${url.origin}/api/reset?token=${t}\n\nIf you didn\'t ask for this, you can ignore this email. — AUS Workspace`);
        }
        return json({ ok: true }); // always ok (no user enumeration)
      }

      // Link from the reset email — validates the token, then bounces to the app with it.
      if (path === '/api/reset' && request.method === 'GET') {
        await ensureTables(env);
        const token = url.searchParams.get('token') || '';
        const row = token ? await env.DB.prepare('SELECT user_id, origin FROM auth_tokens WHERE token = ? AND purpose = \'reset\'').bind(token).first() : null;
        const ok = !!row && row.expires_at > Date.now();
        const back = (row && isValidHttpUrl(row.origin)) ? row.origin : (env.APP_URL || (url.origin + '/'));
        if (!ok) return Response.redirect(back + '#auth-error=' + encodeURIComponent('Reset link is invalid or expired'), 302);
        return Response.redirect(back + '#reset-token=' + encodeURIComponent(token), 302);
      }

      if (path === '/api/reset' && request.method === 'POST') {
        await ensureTables(env);
        const body = await readJson(request);
        const token = String(body?.token || '');
        const password = String(body?.password || '');
        if (password.length < 6) return json({ error: 'Password must be at least 6 characters' }, 400);
        const row = token ? await env.DB.prepare('SELECT user_id, expires_at FROM auth_tokens WHERE token = ? AND purpose = \'reset\'').bind(token).first() : null;
        if (!row || row.expires_at <= Date.now()) return json({ error: 'Reset link is invalid or expired' }, 400);
        const salt = randomHex(16);
        const passHash = await hashPassword(password, salt, iterations);
        await env.DB.prepare('UPDATE users SET pass_hash = ?, salt = ? WHERE id = ?').bind(passHash, salt, row.user_id).run();
        await env.DB.prepare('DELETE FROM auth_tokens WHERE token = ?').bind(token).run();
        await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(row.user_id).run(); // force re-login everywhere
        return json({ ok: true });
      }

      // ---------- TWO-FACTOR (TOTP) ----------
      if (path === '/api/2fa/verify' && request.method === 'POST') {
        await ensureTables(env);
        const body = await readJson(request);
        const tempToken = String(body?.tempToken || '');
        const code = String(body?.code || '');
        const row = tempToken ? await env.DB.prepare('SELECT user_id FROM auth_tokens WHERE token = ? AND purpose = \'2fa\'').bind(tempToken).first() : null;
        if (!row || row.expires_at <= Date.now()) return json({ error: 'Code expired — log in again' }, 401);
        const user = await env.DB.prepare('SELECT twofa_secret FROM users WHERE id = ?').bind(row.user_id).first();
        if (!user?.twofa_secret || !(await totpValid(user.twofa_secret, code))) return json({ error: 'Incorrect code' }, 401);
        await env.DB.prepare('DELETE FROM auth_tokens WHERE token = ?').bind(tempToken).run();
        const token = await issueToken(env, row.user_id, device);
        return json({ ok: true, token, username: (await env.DB.prepare('SELECT username FROM users WHERE id = ?').bind(row.user_id).first())?.username || '' });
      }

      // ---------- GOOGLE LOGIN ----------
      // Step 1: redirect the browser to Google's consent screen.
      if (path === '/api/auth/google' && request.method === 'GET') {
        const clientId = env.GOOGLE_CLIENT_ID;
        if (!clientId) return json({ error: 'Google login is not configured (set GOOGLE_CLIENT_ID)' }, 500);
        const state = randomHex(24);
        const redirectUri = url.origin + '/api/auth/google/callback';
        const origin = url.searchParams.get('origin') || (request.headers.get('Origin') || '').replace(/\/+$/, '');
        if (isValidHttpUrl(origin)) {
          try { await env.FILES.put('google-state:' + state, origin, { expirationTtl: 600 }); } catch (e) {}
        }
        const params = new URLSearchParams({
          client_id: clientId,
          redirect_uri: redirectUri,
          response_type: 'code',
          scope: 'openid email profile',
          state,
          prompt: 'select_account',
        });
        return Response.redirect(GOOGLE_AUTH_URL + '?' + params.toString(), 302);
      }

      // Step 2: Google redirects back with ?code=&state= — exchange it server-side.
      if (path === '/api/auth/google/callback' && request.method === 'GET') {
        const code = url.searchParams.get('code') || '';
        const state = url.searchParams.get('state') || '';
        let origin = null;
        if (state) {
          try { origin = await env.FILES.get('google-state:' + state); } catch (e) {}
          try { await env.FILES.delete('google-state:' + state); } catch (e) {}
        }
        if (!isValidHttpUrl(origin)) origin = env.APP_URL || (url.origin + '/');
        const fail = msg => Response.redirect(origin + '#google-error=' + encodeURIComponent(msg), 302);
        if (!code) return fail('Google login was cancelled');
        const clientId = env.GOOGLE_CLIENT_ID;
        const clientSecret = env.GOOGLE_CLIENT_SECRET;
        if (!clientId || !clientSecret) return fail('Google login is not configured');
        const redirectUri = url.origin + '/api/auth/google/callback';
        let tokRes;
        try {
          tokRes = await fetch(env.GOOGLE_TOKEN_URL || GOOGLE_TOKEN_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
              code, client_id: clientId, client_secret: clientSecret,
              redirect_uri: redirectUri, grant_type: 'authorization_code',
            }).toString(),
          });
        } catch (e) { return fail('Could not reach Google'); }
        const tok = await tokRes.json().catch(() => ({}));
        if (!tok.access_token) return fail('Google login failed (invalid code)');
        let infoRes;
        try {
          infoRes = await fetch(env.GOOGLE_USERINFO_URL || GOOGLE_USERINFO_URL, {
            headers: { Authorization: 'Bearer ' + tok.access_token },
          });
        } catch (e) { return fail('Could not reach Google'); }
        const info = await infoRes.json().catch(() => ({}));
        const email = String(info.email || '').toLowerCase();
        if (!email) return fail('Google account has no email');
        // Make sure the email column exists (idempotent for pre-Google databases)
        try { await env.DB.prepare('ALTER TABLE users ADD COLUMN email TEXT').run(); } catch (e) {}
        await ensureTables(env);
        // Link by verified email: log into an existing account or create a new one.
        // Google emails are verified by Google, so these accounts skip email verification.
        let user = await env.DB.prepare('SELECT id, username, twofa_secret FROM users WHERE email = ?').bind(email).first();
        if (!user) {
          const username = await uniqueUsername(env, email);
          const salt = randomHex(16);
          const passHash = await hashPassword('google-' + randomHex(16), salt, iterations);
          const id = crypto.randomUUID();
          try {
            await env.DB.prepare('INSERT INTO users (id, username, pass_hash, salt, email, verified, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)')
              .bind(id, username, passHash, salt, email, Date.now()).run();
            user = { id, username, twofa_secret: null };
          } catch (e) {
            user = await env.DB.prepare('SELECT id, username, twofa_secret FROM users WHERE email = ?').bind(email).first();
          }
        }
        if (user.twofa_secret) {
          // 2FA users finish their login in the app (same temp-token step as password login)
          const tempToken = await issueAuthToken(env, user.id, '2fa', null, 5 * 60 * 1000);
          return Response.redirect(origin + '#google-token=' + encodeURIComponent(tempToken) + '&username=' + encodeURIComponent(user.username) + '&twofa=1', 302);
        }
        const token = await issueToken(env, user.id, 'Google Sign-In');
        return Response.redirect(origin + '#google-token=' + encodeURIComponent(token) + '&username=' + encodeURIComponent(user.username), 302);
      }

      // Google Calendar callback — public (a redirect from Google). The user's
      // session token was stored in the state entry when they clicked Connect.
      if (path === '/api/calendar/callback' && request.method === 'GET') {
        const code = url.searchParams.get('code') || '';
        const state = url.searchParams.get('state') || '';
        let origin = null, userToken = '';
        if (state) {
          try {
            const raw = await env.FILES.get('gcal-state:' + state);
            if (raw) { try { const p = JSON.parse(raw); origin = p.origin; userToken = p.token || ''; } catch (e) { origin = raw; } }
          } catch (e) {}
          try { await env.FILES.delete('gcal-state:' + state); } catch (e) {}
        }
        if (!isValidHttpUrl(origin)) origin = env.APP_URL || (url.origin + '/');
        const fail = msg => Response.redirect(origin + '#calendar-error=' + encodeURIComponent(msg), 302);
        const sess = userToken ? await env.DB.prepare('SELECT user_id FROM sessions WHERE token = ?').bind(userToken).first() : null;
        if (!sess) return fail('Session expired — open Customize and connect again');
        if (!code) return fail('Calendar connect was cancelled');
        const clientId = env.GOOGLE_CLIENT_ID;
        const clientSecret = env.GOOGLE_CLIENT_SECRET;
        if (!clientId || !clientSecret) return fail('Google login is not configured');
        const redirectUri = url.origin + '/api/calendar/callback';
        let tokRes;
        try {
          tokRes = await fetch(env.GOOGLE_TOKEN_URL || GOOGLE_TOKEN_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
              code, client_id: clientId, client_secret: clientSecret,
              redirect_uri: redirectUri, grant_type: 'authorization_code',
            }).toString(),
          });
        } catch (e) { return fail('Could not reach Google'); }
        const tok = await tokRes.json().catch(() => ({}));
        if (!tok.refresh_token) return fail('Calendar connect failed (no refresh token)');
        let infoRes;
        try {
          infoRes = await fetch(env.GOOGLE_USERINFO_URL || GOOGLE_USERINFO_URL, {
            headers: { Authorization: 'Bearer ' + tok.access_token },
          });
        } catch (e) { /* email unknown */ }
        const info = await infoRes.json().catch(() => ({}));
        const email = String(info.email || '').toLowerCase();
        await ensureTables(env);
        await env.DB.prepare('INSERT INTO calendar_tokens (user_id, refresh_token, email, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET refresh_token = excluded.refresh_token, email = excluded.email, updated_at = excluded.updated_at')
          .bind(sess.user_id, tok.refresh_token, email || null, Date.now()).run();
        return Response.redirect(origin + '#calendar-connected', 302);
      }

      const me = await getUser(request, env);
      if (!me) return json({ error: 'Not logged in' }, 401);

      if (path === '/api/me' && request.method === 'GET') {
        const full = await env.DB.prepare('SELECT twofa_secret, created_at FROM users WHERE id = ?').bind(me.id).first();
        return json({ ok: true, username: me.username, verified: !!me.verified, email: me.email || '', twofaEnabled: !!full?.twofa_secret, createdAt: full?.created_at || null });
      }

      // ---------- CHANGE PASSWORD ----------
      if (path === '/api/change-password' && request.method === 'POST') {
        const body = await readJson(request);
        const currentPassword = String(body?.currentPassword || '');
        const newPassword = String(body?.newPassword || '');
        if (newPassword.length < 6) return json({ error: 'Password must be at least 6 characters' }, 400);
        const user = await env.DB.prepare('SELECT id, pass_hash, salt FROM users WHERE id = ?').bind(me.id).first();
        if (!user) return json({ error: 'Account not found' }, 404);
        const hash = await hashPassword(currentPassword, user.salt, iterations);
        if (!safeEqual(hash, user.pass_hash)) return json({ error: 'Current password is incorrect' }, 401);
        const newSalt = randomHex(16);
        const newHash = await hashPassword(newPassword, newSalt, iterations);
        await env.DB.prepare('UPDATE users SET pass_hash = ?, salt = ? WHERE id = ?').bind(newHash, newSalt, me.id).run();
        // Sign out every other device, keep this session
        const h = request.headers.get('Authorization') || '';
        const thisToken = h.startsWith('Bearer ') ? h.slice(7) : '';
        if (thisToken) await env.DB.prepare('DELETE FROM sessions WHERE user_id = ? AND token != ?').bind(me.id, thisToken).run();
        return json({ ok: true });
      }

      // ---------- USER DIRECTORY (for card assignees) ----------
      if (path === '/api/users' && request.method === 'GET') {
        await ensureTables(env);
        const q = String(url.searchParams.get('q') || '').trim().toLowerCase();
        const rows = q
          ? await env.DB.prepare('SELECT username FROM users WHERE username LIKE ? ORDER BY username LIMIT 50').bind(q + '%').all()
          : await env.DB.prepare('SELECT username FROM users ORDER BY username LIMIT 50').all();
        return json({ users: (rows.results || []).map(r => r.username) });
      }

      // ---------- 2FA management ----------
      if (path === '/api/2fa/enable' && request.method === 'POST') {
        await ensureTables(env);
        const secret = base32Encode(new Uint8Array(crypto.getRandomValues(new Uint8Array(20))));
        await env.DB.prepare('UPDATE users SET twofa_secret = ? WHERE id = ?').bind(secret, me.id).run();
        const otpauth = `otpauth://totp/AUS%20Workspace:${encodeURIComponent(me.username)}?secret=${secret}&issuer=AUS%20Workspace&period=30&digits=6`;
        return json({ ok: true, secret, otpauth });
      }

      if (path === '/api/2fa/confirm' && request.method === 'POST') {
        const body = await readJson(request);
        const code = String(body?.code || '');
        const user = await env.DB.prepare('SELECT twofa_secret FROM users WHERE id = ?').bind(me.id).first();
        if (!user?.twofa_secret) return json({ error: 'Enable 2FA first' }, 400);
        if (!(await totpValid(user.twofa_secret, code))) return json({ error: 'Incorrect code' }, 401);
        return json({ ok: true, enabled: true });
      }

      if (path === '/api/2fa/disable' && request.method === 'POST') {
        const body = await readJson(request);
        const code = String(body?.code || '');
        const user = await env.DB.prepare('SELECT twofa_secret FROM users WHERE id = ?').bind(me.id).first();
        if (!user?.twofa_secret) return json({ error: '2FA is not enabled' }, 400);
        if (!(await totpValid(user.twofa_secret, code))) return json({ error: 'Incorrect code' }, 401);
        await env.DB.prepare('UPDATE users SET twofa_secret = NULL WHERE id = ?').bind(me.id).run();
        return json({ ok: true, enabled: false });
      }

      // ---------- Session management ----------
      if (path === '/api/sessions' && request.method === 'GET') {
        const current = (request.headers.get('Authorization') || '').replace('Bearer ', '');
        const rows = await env.DB.prepare('SELECT token, device, created_at, last_seen FROM sessions WHERE user_id = ? ORDER BY last_seen DESC').bind(me.id).all();
        return json({ sessions: (rows.results || []).map(r => ({
          token: r.token, device: r.device || 'Unknown device',
          createdAt: r.created_at, lastSeen: r.last_seen || r.created_at,
          current: r.token === current,
        })) });
      }

      if (path === '/api/sessions' && request.method === 'DELETE') {
        const target = url.searchParams.get('token') || '';
        const current = (request.headers.get('Authorization') || '').replace('Bearer ', '');
        if (!target) return json({ error: 'missing token' }, 400);
        if (target === current) return json({ error: 'Use Log out to end this session' }, 400);
        await env.DB.prepare('DELETE FROM sessions WHERE token = ? AND user_id = ?').bind(target, me.id).run();
        return json({ ok: true });
      }

      // ---------- Account deletion ----------
      if (path === '/api/account/delete' && request.method === 'POST') {
        const body = await readJson(request);
        const password = String(body?.password || '');
        const user = await env.DB.prepare('SELECT pass_hash, salt, username FROM users WHERE id = ?').bind(me.id).first();
        const hash = await hashPassword(password, user.salt, iterations);
        if (!safeEqual(hash, user.pass_hash)) return json({ error: 'Incorrect password' }, 401);
        // Remove everything the user owns or is part of
        const owned = await env.DB.prepare('SELECT board_id FROM boards WHERE owner_id = ?').bind(me.id).all();
        for (const b of (owned.results || [])) {
          try {
            let cursor;
            do {
              const listed = await env.FILES.list({ prefix: b.board_id + '/', cursor });
              for (const k of listed.keys) await env.FILES.delete(k.name);
              cursor = listed.cursor;
            } while (cursor);
          } catch (e) {}
        }
        await env.DB.prepare('DELETE FROM board_integrations WHERE board_id IN (SELECT board_id FROM boards WHERE owner_id = ?)').bind(me.id).run();
        await env.DB.prepare('DELETE FROM boards WHERE owner_id = ?').bind(me.id).run();
        await env.DB.prepare('DELETE FROM board_shares WHERE owner_id = ? OR shared_with = ?').bind(me.id, user.username).run();
        await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(me.id).run();
        await env.DB.prepare('DELETE FROM auth_tokens WHERE user_id = ?').bind(me.id).run();
        await env.DB.prepare('DELETE FROM calendar_tokens WHERE user_id = ?').bind(me.id).run();
        await env.DB.prepare('DELETE FROM workspaces WHERE key = ?').bind(me.id).run();
        await env.DB.prepare('DELETE FROM users WHERE id = ?').bind(me.id).run();
        return json({ ok: true });
      }

      // ---------- BOARDS ----------
      if (path === '/api/boards' && request.method === 'GET') {
        const rows = await env.DB.prepare(
          `SELECT DISTINCT b.board_id, b.owner_id, b.updated_at, u.username AS owner,
                  CASE WHEN b.owner_id = ? THEN 'owner' ELSE COALESCE(s.role, 'editor') END AS role
           FROM boards b
           JOIN users u ON u.id = b.owner_id
           LEFT JOIN board_shares s ON s.board_id = b.board_id AND s.shared_with = ?
           WHERE b.owner_id = ? OR s.shared_with = ?`
        ).bind(me.id, me.username, me.id, me.username).all();
        return json({ boards: (rows.results || []).map(r => ({ boardId: r.board_id, owner: r.owner, updatedAt: r.updated_at, role: r.role })) });
      }

      if (path === '/api/board') {
        const boardId = url.searchParams.get('boardId') || '';
        if (!BOARD_ID_RE.test(boardId)) return json({ error: 'invalid boardId' }, 400);

        if (request.method === 'GET') {
          const row = await env.DB.prepare(
            `SELECT b.data, b.updated_at, u.username AS owner
             FROM boards b JOIN users u ON u.id = b.owner_id WHERE b.board_id = ?`
          ).bind(boardId).first();
          if (!row) return json({ data: null, updatedAt: null, owner: null, role: null });
          const role = await boardRole(request, env, boardId, me.id, me.username);
          if (!role) return json({ error: 'No access to this board' }, 403);
          let data = null;
          try { data = JSON.parse(row.data); } catch (e) { /* corrupted */ }
          return json({ data, updatedAt: row.updated_at, owner: row.owner, role });
        }

        if (request.method === 'PUT') {
          const body = await readJson(request);
          const { data, updatedAt } = body || {};
          if (data === undefined || typeof updatedAt !== 'number' || !Number.isFinite(updatedAt)) {
            return json({ error: 'invalid data or updatedAt' }, 400);
          }
          const existing = await env.DB.prepare('SELECT owner_id, updated_at FROM boards WHERE board_id = ?').bind(boardId).first();
          if (existing) {
            const role = await boardRole(request, env, boardId, me.id, me.username);
            if (!role) return json({ error: 'No access to this board' }, 403);
            if (role === 'viewer') return json({ error: 'This board is view-only for you' }, 403);
            if (existing.updated_at > updatedAt) return json({ rejected: true, serverUpdatedAt: existing.updated_at });
            await env.DB.prepare('UPDATE boards SET data = ?, updated_at = ? WHERE board_id = ?')
              .bind(JSON.stringify(data), updatedAt, boardId).run();
          } else {
            await env.DB.prepare('INSERT INTO boards (board_id, owner_id, data, updated_at) VALUES (?, ?, ?, ?)')
              .bind(boardId, me.id, JSON.stringify(data), updatedAt).run();
          }
          return json({ ok: true });
        }

        if (request.method === 'DELETE') {
          const row = await env.DB.prepare('SELECT owner_id FROM boards WHERE board_id = ?').bind(boardId).first();
          if (!row) return json({ ok: true }); // idempotent
          if (row.owner_id !== me.id) return json({ error: 'Only the owner can delete this board' }, 403);
          await env.DB.prepare('DELETE FROM boards WHERE board_id = ?').bind(boardId).run();
          await env.DB.prepare('DELETE FROM board_shares WHERE board_id = ?').bind(boardId).run();
          // best-effort cleanup of attached files
          try {
            let cursor;
            do {
              const listed = await env.FILES.list({ prefix: boardId + '/', cursor });
              for (const k of listed.keys) await env.FILES.delete(k.name);
              cursor = listed.cursor;
            } while (cursor);
          } catch (e) { /* ignore */ }
          return json({ ok: true });
        }
      }

      // ---------- SHARING ----------
      if (path === '/api/shares' && request.method === 'GET') {
        const boardId = url.searchParams.get('boardId') || '';
        if (!BOARD_ID_RE.test(boardId)) return json({ error: 'invalid boardId' }, 400);
        const role = await boardRole(request, env, boardId, me.id, me.username);
        if (!role) return json({ error: 'No access to this board' }, 403);
        const rows = await env.DB.prepare('SELECT shared_with, role FROM board_shares WHERE board_id = ?').bind(boardId).all();
        return json({ shares: (rows.results || []).map(r => ({ username: r.shared_with, role: r.role || 'editor' })) });
      }

      if (path === '/api/share' && request.method === 'POST') {
        const body = await readJson(request);
        const boardId = String(body?.boardId || '');
        const username = String(body?.username || '').trim();
        if (!BOARD_ID_RE.test(boardId)) return json({ error: 'invalid boardId' }, 400);
        const board = await env.DB.prepare('SELECT owner_id FROM boards WHERE board_id = ?').bind(boardId).first();
        if (!board) return json({ error: 'Board not found' }, 404);
        if (board.owner_id !== me.id) return json({ error: 'Only the owner can share this board' }, 403);
        const target = await env.DB.prepare('SELECT username FROM users WHERE username = ?').bind(username).first();
        if (!target) return json({ error: `No user named "${username}"` }, 404);
        const role = body?.role === 'viewer' ? 'viewer' : 'editor';
        await env.DB.prepare(
          `INSERT INTO board_shares (board_id, owner_id, shared_with, role) VALUES (?, ?, ?, ?)
           ON CONFLICT(board_id, shared_with) DO UPDATE SET role = excluded.role`
        ).bind(boardId, me.id, username, role).run();
        return json({ ok: true, role });
      }

      if (path === '/api/share' && request.method === 'DELETE') {
        const boardId = url.searchParams.get('boardId') || '';
        const username = url.searchParams.get('username') || '';
        if (!BOARD_ID_RE.test(boardId)) return json({ error: 'invalid boardId' }, 400);
        const board = await env.DB.prepare('SELECT owner_id FROM boards WHERE board_id = ?').bind(boardId).first();
        if (!board) return json({ ok: true });
        if (board.owner_id !== me.id) return json({ error: 'Only the owner can unshare this board' }, 403);
        await env.DB.prepare('DELETE FROM board_shares WHERE board_id = ? AND shared_with = ?').bind(boardId, username).run();
        return json({ ok: true });
      }

      // ---------- PER-USER WORKSPACE (settings, focus sessions) ----------
      if (path === '/api/workspace') {
        if (request.method === 'GET') {
          const row = await env.DB.prepare('SELECT data, updated_at FROM workspaces WHERE key = ?').bind(me.id).first();
          if (!row) return json({ data: null, updatedAt: null });
          let data = null;
          try { data = JSON.parse(row.data); } catch (e) {}
          return json({ data, updatedAt: row.updated_at });
        }
        if (request.method === 'PUT') {
          const body = await readJson(request);
          const { data, updatedAt } = body || {};
          if (data === undefined || typeof updatedAt !== 'number' || !Number.isFinite(updatedAt)) {
            return json({ error: 'invalid data or updatedAt' }, 400);
          }
          const existing = await env.DB.prepare('SELECT updated_at FROM workspaces WHERE key = ?').bind(me.id).first();
          if (existing && existing.updated_at > updatedAt) return json({ rejected: true, serverUpdatedAt: existing.updated_at });
          await env.DB.prepare(
            `INSERT INTO workspaces (key, data, updated_at) VALUES (?, ?, ?)
             ON CONFLICT(key) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`
          ).bind(me.id, JSON.stringify(data), updatedAt).run();
          return json({ ok: true });
        }
      }

      // ---------- FILES (Workers KV, namespaced per board) ----------
      if (path === '/api/files') {
        const boardId = url.searchParams.get('boardId') || '';
        const id = url.searchParams.get('id') || '';
        if (!BOARD_ID_RE.test(boardId) || !FILE_ID_RE.test(id)) return json({ error: 'invalid boardId or id' }, 400);
        const role = await boardRole(request, env, boardId, me.id, me.username);
        if (!role) return json({ error: 'No access to this board' }, 403);
        const kvKey = `${boardId}/${id}`;

        if (request.method === 'PUT') {
          if (role === 'viewer') return json({ error: 'This board is view-only for you' }, 403);
          const type = request.headers.get('Content-Type') || 'application/octet-stream';
          const buf = await request.arrayBuffer();
          await env.FILES.put(kvKey, buf, { metadata: { type } });
          return json({ ok: true, bytes: buf.byteLength });
        }

        if (request.method === 'GET') {
          const obj = await env.FILES.getWithMetadata(kvKey, { type: 'arrayBuffer' });
          if (obj === null || obj.value === null || obj.value === undefined) return json({ error: 'not found' }, 404);
          return new Response(obj.value, {
            headers: { 'Content-Type': obj.metadata?.type || 'application/octet-stream', ...CORS },
          });
        }

        if (request.method === 'DELETE') {
          if (role === 'viewer') return json({ error: 'This board is view-only for you' }, 403);
          await env.FILES.delete(kvKey);
          return json({ ok: true });
        }
      }

      // ---------- INTEGRATIONS (webhooks, email) ----------
      if (path === '/api/integrations' && request.method === 'GET') {
        const boardId = url.searchParams.get('boardId') || '';
        if (!BOARD_ID_RE.test(boardId)) return json({ error: 'invalid boardId' }, 400);
        const row = await env.DB.prepare('SELECT owner_id FROM boards WHERE board_id = ?').bind(boardId).first();
        if (!isBoardOwner(row, me)) return json({ error: 'Only the owner can manage integrations' }, 403);
        await ensureTables(env);
        const cfg = await env.DB.prepare('SELECT * FROM board_integrations WHERE board_id = ?').bind(boardId).first();
        if (!cfg) return json({ boardId });
        return json({
          boardId: cfg.board_id,
          webhookUrl: cfg.webhook_url || '',
          webhookType: cfg.webhook_type || '',
          notifyEmail: cfg.notify_email || '',
          notifyCreate: cfg.notify_create || 0,
          notifyMove: cfg.notify_move || 0,
          notifyAssign: cfg.notify_assign || 0,
          notifyDue: cfg.notify_due || 0,
        });
      }

      if (path === '/api/integrations' && request.method === 'PUT') {
        const body = await readJson(request);
        const boardId = String(body?.boardId || '');
        if (!BOARD_ID_RE.test(boardId)) return json({ error: 'invalid boardId' }, 400);
        const row = await env.DB.prepare('SELECT owner_id FROM boards WHERE board_id = ?').bind(boardId).first();
        if (!isBoardOwner(row, me)) return json({ error: 'Only the owner can manage integrations' }, 403);
        await ensureTables(env);
        const webhookUrl = String(body?.webhookUrl || '').trim();
        const webhookType = ['slack', 'discord', 'teams'].includes(body?.webhookType) ? body.webhookType : '';
        const notifyEmail = String(body?.notifyEmail || '').trim();
        const f = n => body?.[n] ? 1 : 0;
        await env.DB.prepare(`INSERT INTO board_integrations (board_id, webhook_url, webhook_type, notify_email, notify_create, notify_move, notify_assign, notify_due, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(board_id) DO UPDATE SET webhook_url = excluded.webhook_url, webhook_type = excluded.webhook_type,
            notify_email = excluded.notify_email, notify_create = excluded.notify_create, notify_move = excluded.notify_move,
            notify_assign = excluded.notify_assign, notify_due = excluded.notify_due, updated_at = excluded.updated_at`)
          .bind(boardId, webhookUrl || null, webhookType, notifyEmail || null, f('notifyCreate'), f('notifyMove'), f('notifyAssign'), f('notifyDue'), Date.now()).run();
        return json({ ok: true });
      }

      // ---------- EVENT RELAY (board events → webhook + email) ----------
      if (path === '/api/event' && request.method === 'POST') {
        const body = await readJson(request);
        const boardId = String(body?.boardId || '');
        const type = String(body?.type || '');
        if (!BOARD_ID_RE.test(boardId) || !EVENT_ICONS[type]) return json({ error: 'invalid boardId or type' }, 400);
        const role = await boardRole(request, env, boardId, me.id, me.username);
        if (!role) return json({ error: 'No access to this board' }, 403);
        if (role === 'viewer') return json({ error: 'This board is view-only for you' }, 403);
        await ensureTables(env);
        const cfg = await env.DB.prepare('SELECT * FROM board_integrations WHERE board_id = ?').bind(boardId).first();
        if (!cfg) return json({ ok: true, delivered: {} });
        const flag = 'notify_' + type;
        if (!cfg[flag]) return json({ ok: true, delivered: {} });
        const msg = formatEventMessage(type, { ...body, username: me.username });
        const delivered = {};
        if (cfg.webhook_url) delivered.webhook = await sendWebhook(cfg.webhook_url, cfg.webhook_type || 'slack', msg);
        if (cfg.notify_email) delivered.email = await sendEmail(env, cfg.notify_email, 'AUS Workspace — ' + (body.cardTitle || 'Card'), msg + '\n\n— sent from AUS Workspace');
        return json({ ok: true, delivered });
      }

      // ---------- GOOGLE CALENDAR (per-user, due dates → calendar) ----------
      if (path === '/api/calendar/connect' && request.method === 'GET') {
        const clientId = env.GOOGLE_CLIENT_ID;
        if (!clientId) return json({ error: 'Google login is not configured (set GOOGLE_CLIENT_ID)' }, 500);
        await ensureTables(env);
        const state = randomHex(24);
        const redirectUri = url.origin + '/api/calendar/callback';
        const origin = url.searchParams.get('origin') || (request.headers.get('Origin') || '').replace(/\/+$/, '');
        const h = request.headers.get('Authorization') || '';
        const token = h.startsWith('Bearer ') ? h.slice(7) : '';
        if (isValidHttpUrl(origin)) {
          try { await env.FILES.put('gcal-state:' + state, JSON.stringify({ origin, token }), { expirationTtl: 600 }); } catch (e) {}
        }
        const params = new URLSearchParams({
          client_id: clientId, redirect_uri: redirectUri,
          response_type: 'code', scope: GCAL_SCOPE, access_type: 'offline', prompt: 'consent', state,
        });
        return json({ url: GOOGLE_AUTH_URL + '?' + params.toString() });
      }

      if (path === '/api/calendar/status' && request.method === 'GET') {
        await ensureTables(env);
        const row = await env.DB.prepare('SELECT email FROM calendar_tokens WHERE user_id = ?').bind(me.id).first();
        return json(row ? { connected: true, email: row.email } : { connected: false });
      }

      if (path === '/api/calendar/disconnect' && request.method === 'POST') {
        await ensureTables(env);
        await env.DB.prepare('DELETE FROM calendar_tokens WHERE user_id = ?').bind(me.id).run();
        return json({ ok: true });
      }

      if (path === '/api/calendar/upsert' && request.method === 'POST') {
        const body = await readJson(request);
        const boardId = String(body?.boardId || '');
        const cardId = String(body?.cardId || '');
        if (!BOARD_ID_RE.test(boardId) || !BOARD_ID_RE.test(cardId)) return json({ error: 'invalid boardId or cardId' }, 400);
        const role = await boardRole(request, env, boardId, me.id, me.username);
        if (!role) return json({ error: 'No access to this board' }, 403);
        if (role === 'viewer') return json({ error: 'This board is view-only for you' }, 403);
        await ensureTables(env);
        const tok = await env.DB.prepare('SELECT refresh_token FROM calendar_tokens WHERE user_id = ?').bind(me.id).first();
        if (!tok) return json({ error: 'Calendar not connected' }, 400);
        const accessToken = await gcalAccessToken(env, tok.refresh_token);
        if (!accessToken) return json({ error: 'Could not refresh Google access token' }, 502);
        const due = String(body?.due || '');
        const eventId = String(body?.eventId || '');
        if (!due) {
          await gcalDeleteEvent(env, accessToken, 'primary', eventId);
          return json({ ok: true, removed: true });
        }
        const id = await gcalUpsertEvent(env, accessToken, 'primary', eventId, String(body?.title || 'Task'), due.slice(0, 10));
        return json({ ok: true, eventId: id });
      }

      return json({ error: 'not found' }, 404);
    } catch (err) {
      return json({ error: err.message || 'server error' }, 500);
    }
  },
};
