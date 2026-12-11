/**
 * AUS Workspace — API
 *
 * Accounts (username + password, PBKDF2 server-side; optional Google sign-in
 * and TOTP 2FA), bearer-token sessions (stored hashed), per-board sync with
 * optimistic concurrency, board sharing with editor/viewer roles, attachments,
 * integrations, Google Calendar and Meet, and the collaborative whiteboard.
 *
 * Runs under server/index.js on Node.js:  api.fetch(request, env, ctx)
 *   env: { DB (server/db.js), FILES (server/files.js), MAILER (server/mail.js), ...config }
 *   ctx: { clientIp }
 * The full endpoint list is in the README ("API").
 */

const SECURITY_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

const BOARD_ID_RE = /^[A-Za-z0-9_-]{1,80}$/;
const USERNAME_RE = /^[A-Za-z0-9_.-]{3,20}$/;
const FILE_ID_RE = /^[A-Za-z0-9_-]{1,80}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
// Google Calendar event ids: base32hex for created events, plus '_' for recurring instances.
const GCAL_EVENT_ID_RE = /^[A-Za-z0-9_-]{1,1024}$/;
const MAX_BOARD_BYTES = 2 * 1024 * 1024;
const MAX_WORKSPACE_BYTES = 512 * 1024;
const MAX_FILE_BYTES = 20 * 1024 * 1024;

// Google OAuth endpoints (override in tests / via env vars)
const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_USERINFO_URL = 'https://www.googleapis.com/oauth2/v2/userinfo';

/** The canonical public origin, never derived from the request's Host header. */
function toPublicUrl(env) {
  return allowedAppUrls(env)[0] || '';
}

function normalizeAppUrl(value) {
  if (typeof value !== 'string' || value.length > 500) return '';
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(parsed.hostname))) return '';
    parsed.hash = '';
    parsed.search = '';
    return parsed.toString().replace(/\/+$/, '');
  } catch (e) { return ''; }
}

function allowedAppUrls(env) {
  const configured = String(env.APP_URLS || env.APP_URL || '')
    .split(',').map(normalizeAppUrl).filter(Boolean);
  return [...new Set(configured)];
}

function isAllowedAppUrl(value, env) {
  const normalized = normalizeAppUrl(value);
  if (!normalized) return false;
  return allowedAppUrls(env).includes(normalized);
}

// Redirects carrying login/reset state must only return to explicitly configured apps.
function callbackOrigin(body, originOf, env) {
  const requested = normalizeAppUrl(body && body.origin);
  if (requested && isAllowedAppUrl(requested, env)) return requested;
  const headerOrigin = normalizeAppUrl(originOf);
  if (headerOrigin && isAllowedAppUrl(headerOrigin, env)) return headerOrigin;
  return allowedAppUrls(env)[0] || '';
}

function serializedSize(value) {
  return new TextEncoder().encode(JSON.stringify(value)).byteLength;
}

function validBoardPayload(boardId, data) {
  if (!data || typeof data !== 'object' || Array.isArray(data) || data.id !== boardId) return false;
  if (typeof data.title !== 'string' || data.title.length < 1 || data.title.length > 200) return false;
  if (!Array.isArray(data.lists) || data.lists.length > 200 || serializedSize(data) > MAX_BOARD_BYTES) return false;
  const allowedTags = new Set(['dev', 'client', 'design', 'content', 'meeting', 'urgent', 'idea', 'personal']);
  let cardCount = 0;
  const validCard = card => {
    if (!card || typeof card !== 'object' || !BOARD_ID_RE.test(String(card.id || ''))) return false;
    if (typeof card.title !== 'string' || card.title.length < 1 || card.title.length > 500) return false;
    if (card.tags && (!Array.isArray(card.tags) || card.tags.some(t => !allowedTags.has(t)))) return false;
    if (card.assignees && (!Array.isArray(card.assignees) || card.assignees.some(a => !USERNAME_RE.test(String(a))))) return false;
    if (card.labels && (!Array.isArray(card.labels) || card.labels.some(l => !l || typeof l.name !== 'string' || l.name.length > 100 || !/^#[0-9a-f]{6}$/i.test(String(l.color || ''))))) return false;
    if (card.checklist && (!Array.isArray(card.checklist) || card.checklist.length > 500 || card.checklist.some(i => !i || !BOARD_ID_RE.test(String(i.id || '')) || typeof i.text !== 'string' || i.text.length > 1000))) return false;
    if (card.comments && (!Array.isArray(card.comments) || card.comments.length > 1000 || card.comments.some(c => !c || !BOARD_ID_RE.test(String(c.id || '')) || typeof c.text !== 'string' || c.text.length > 5000))) return false;
    if (card.activity && (!Array.isArray(card.activity) || card.activity.length > 100 || card.activity.some(a => !a || !BOARD_ID_RE.test(String(a.id || '')) || typeof a.text !== 'string' || a.text.length > 1000))) return false;
    if (card.cover?.color && !/^#[0-9a-f]{6}$/i.test(String(card.cover.color))) return false;
    if (card.cover?.fileId && !FILE_ID_RE.test(String(card.cover.fileId))) return false;
    if (card.files && (!Array.isArray(card.files) || card.files.some(f => !f || !FILE_ID_RE.test(String(f.id || '')) || typeof f.name !== 'string' || f.name.length > 255
      || (f.size !== undefined && f.size !== null && !(Number.isSafeInteger(f.size) && f.size >= 0))
      || (f.type !== undefined && f.type !== null && (typeof f.type !== 'string' || f.type.length > 200))))) return false;
    // due is rendered on every member's screen: only a plain YYYY-MM-DD date is allowed.
    if (card.due !== undefined && card.due !== null && card.due !== '' && (typeof card.due !== 'string' || !DATE_RE.test(card.due))) return false;
    // gcal maps a member's username to the event id their own Calendar sync created.
    if (card.gcal !== undefined && card.gcal !== null) {
      if (typeof card.gcal !== 'object' || Array.isArray(card.gcal)) return false;
      const entries = Object.entries(card.gcal);
      if (entries.length > 100 || entries.some(([k, v]) => !USERNAME_RE.test(k) || typeof v !== 'string' || !GCAL_EVENT_ID_RE.test(v))) return false;
    }
    return true;
  };
  for (const list of data.lists) {
    if (!list || !BOARD_ID_RE.test(String(list.id || '')) || typeof list.title !== 'string' || list.title.length > 200 || !Array.isArray(list.cards)) return false;
    cardCount += list.cards.length;
    if (cardCount > 5000 || list.cards.some(card => !validCard(card))) return false;
  }
  if (data.archive && (!Array.isArray(data.archive) || data.archive.length > 5000 || data.archive.some(item => !validCard(item?.card)))) return false;
  if (data.fields && (!Array.isArray(data.fields) || data.fields.length > 100 || data.fields.some(f => !f || !BOARD_ID_RE.test(String(f.id || '')) || typeof f.name !== 'string' || f.name.length > 100))) return false;
  return true;
}

function safeWebhookUrl(value, type) {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase();
    if (type === 'slack') return host === 'hooks.slack.com';
    if (type === 'discord') return ['discord.com', 'discordapp.com'].includes(host) && parsed.pathname.startsWith('/api/webhooks/');
    if (type === 'teams') return host.endsWith('.office.com') || host.endsWith('.powerautomate.com') || host.endsWith('.logic.azure.com') || host === 'webhook.office.com';
    return false;
  } catch (e) { return false; }
}

// Derive a unique, valid username from a Google email (local part first).
async function uniqueUsername(env, email) {
  let base = String(email.split('@')[0] || '').replace(/[^A-Za-z0-9_.-]/g, '');
  if (base.length < 3) base = 'user' + base;
  base = base.slice(0, 20);
  for (let i = 0; i < 10; i++) {
    const candidate = i === 0 ? base : base.slice(0, Math.max(3, 20 - 6)) + randomHex(4);
    const exists = await env.DB.prepare('SELECT 1 FROM users WHERE LOWER(username) = LOWER(?)').bind(candidate).first();
    if (!exists && USERNAME_RE.test(candidate)) return candidate;
  }
  return 'user' + randomHex(8);
}

async function checkRateLimit(env, key, limit, windowMs) {
  const windowStart = Math.floor(Date.now() / windowMs) * windowMs;
  await env.DB.prepare(`INSERT INTO rate_limits (rl_key, window_start, attempts) VALUES (?, ?, 1)
    ON CONFLICT(rl_key, window_start) DO UPDATE SET attempts = attempts + 1`)
    .bind(key, windowStart).run();
  const row = await env.DB.prepare('SELECT attempts FROM rate_limits WHERE rl_key = ? AND window_start = ?')
    .bind(key, windowStart).first();
  return Number(row?.attempts || 0) <= limit;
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
  for (const off of [0, -1, 1]) {
    if (await totpCode(secret, 30, 6, off) === String(code)) return true;
  }
  return false;
}

async function issueAuthToken(env, userId, purpose, origin, ttlMs) {
  const token = randomHex(32);
  await env.DB.prepare('INSERT INTO auth_tokens (token, user_id, purpose, origin, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(await hashToken(token), userId, purpose, origin || null, Date.now() + ttlMs, Date.now()).run();
  return token;
}

const EVENT_ICONS = { create: '📥', move: '↔️', done: '✅', assign: '👤', due: '🔔' };
const clip = (v, n) => String(v ?? '').replace(/[\r\n]+/g, ' ').slice(0, n);
function formatEventMessage(type, b) {
  const icon = EVENT_ICONS[type] || '🔔';
  const who = b.username ? ' by ' + b.username : '';
  let text = `${icon} ${clip(b.cardTitle, 200) || 'Card'}`;
  if (b.text) text += ` — ${clip(b.text, 500)}`;
  text += ` on "${clip(b.boardTitle, 200) || 'a board'}"${who}`;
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
  // Never follow redirects: the host allowlist is checked for this URL only, and a
  // customer-programmable endpoint (Logic Apps, Power Automate) could otherwise bounce
  // the request to an internal address. Errors and timeouts read as "not delivered".
  try {
    const res = await fetch(url, { method: 'POST', headers, body, redirect: 'manual', signal: AbortSignal.timeout(10_000) });
    return res.ok;
  } catch (e) {
    return false;
  }
}

async function sendEmail(env, to, subject, text) {
  if (!env.MAILER) return false;
  return env.MAILER.send({ to, subject, text });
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

// Events this app creates carry a private marker (visible only on this user's calendar)
// naming the card they belong to. An event id taken from shared board JSON is only
// patched or deleted when its marker matches the card: an editor can't point a
// teammate's sync at one of their real meetings.
function gcalBase(env) { return env.GOOGLE_CALENDAR_API || 'https://www.googleapis.com/calendar/v3'; }
function gcalCardKey(boardId, cardId) { return boardId + ':' + cardId; }

async function gcalOwnsEvent(env, accessToken, eventId, cardKey) {
  if (!eventId || !GCAL_EVENT_ID_RE.test(eventId)) return false;
  const res = await fetch(`${gcalBase(env)}/calendars/primary/events/${encodeURIComponent(eventId)}`, {
    headers: { Authorization: 'Bearer ' + accessToken }, signal: AbortSignal.timeout(10_000),
  }).catch(() => null);
  if (!res || !res.ok) return false;
  const j = await res.json().catch(() => ({}));
  return j.status !== 'cancelled' && j.extendedProperties?.private?.ausCard === cardKey;
}

async function gcalUpsertEvent(env, accessToken, eventId, cardKey, summary, date) {
  const headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + accessToken };
  const body = { summary, start: { date }, end: { date }, extendedProperties: { private: { ausCard: cardKey } } };
  if (await gcalOwnsEvent(env, accessToken, eventId, cardKey)) {
    const res = await fetch(`${gcalBase(env)}/calendars/primary/events/${encodeURIComponent(eventId)}`, {
      method: 'PATCH', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(10_000),
    });
    if (res.ok) return eventId;
    if (res.status !== 404) { const j = await res.json().catch(() => ({})); throw new Error(j.error?.message || 'calendar PATCH failed'); }
    // 404 → event was deleted elsewhere, recreate below
  }
  const res = await fetch(`${gcalBase(env)}/calendars/primary/events`, {
    method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(10_000),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error?.message || 'calendar create failed');
  return j.id;
}

async function gcalDeleteEvent(env, accessToken, eventId, cardKey) {
  if (!(await gcalOwnsEvent(env, accessToken, eventId, cardKey))) return;
  await fetch(`${gcalBase(env)}/calendars/primary/events/${encodeURIComponent(eventId)}`, {
    method: 'DELETE', headers: { Authorization: 'Bearer ' + accessToken }, signal: AbortSignal.timeout(10_000),
  }).catch(() => {});
}

// Creates an event on the organizer's primary calendar with a Google Meet link and
// emails the invitation to every attendee (Google sends it from the organizer's account).
async function gcalCreateMeeting(env, accessToken, { summary, description, start, end, timeZone, attendees }) {
  const base = env.GOOGLE_CALENDAR_API || 'https://www.googleapis.com/calendar/v3';
  const body = {
    summary, description,
    start: { dateTime: new Date(start).toISOString(), timeZone },
    end: { dateTime: new Date(end).toISOString(), timeZone },
    attendees: attendees.map(email => ({ email })),
    conferenceData: { createRequest: { requestId: randomHex(16), conferenceSolutionKey: { type: 'hangoutsMeet' } } },
    guestsCanModify: false,
  };
  const res = await fetch(`${base}/calendars/primary/events?conferenceDataVersion=1&sendUpdates=all`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + accessToken },
    body: JSON.stringify(body),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error?.message || 'Google Calendar refused to create the meeting');
  const meetUrl = j.hangoutLink || j.conferenceData?.entryPoints?.find(e => e.entryPointType === 'video')?.uri || '';
  return {
    meetUrl: /^https:\/\/meet\.google\.com\//.test(meetUrl) ? meetUrl : '',
    eventUrl: /^https:\/\/(www\.)?google\.com\/calendar\//.test(j.htmlLink || '') ? j.htmlLink : '',
  };
}

// Short-lived, single-use OAuth state (Google sign-in, Calendar connect).
async function saveOAuthState(env, state, data) {
  await env.DB.prepare('DELETE FROM oauth_states WHERE expires_at <= ?').bind(Date.now()).run();
  await env.DB.prepare('INSERT INTO oauth_states (state, data, expires_at) VALUES (?, ?, ?)')
    .bind(state, JSON.stringify(data), Date.now() + 10 * 60 * 1000).run();
}
async function takeOAuthState(env, state) {
  if (!state || !/^[0-9a-f]{48}$/.test(state)) return null;
  const row = await env.DB.prepare('SELECT data, expires_at FROM oauth_states WHERE state = ?').bind(state).first();
  if (!row) return null;
  await env.DB.prepare('DELETE FROM oauth_states WHERE state = ?').bind(state).run();
  if (row.expires_at <= Date.now()) return null;
  try { return JSON.parse(row.data); } catch (e) { return null; }
}

// Google sign-in binds its state to the browser that started it with this cookie, so a
// callback URL captured by someone else (with their own Google code) is refused.
const LOGIN_STATE_COOKIE = 'aus_gstate';
function cookieValue(request, name) {
  for (const part of String(request.headers.get('Cookie') || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return '';
}
function loginStateCookie(url, value, maxAge) {
  return `${LOGIN_STATE_COOKIE}=${value}; Path=/api/auth/google; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${url.protocol === 'https:' ? '; Secure' : ''}`;
}
function redirectWithCookie(location, cookie) {
  return new Response(null, { status: 302, headers: { Location: location, 'Set-Cookie': cookie } });
}

/** Remove expired tokens, sessions, OAuth states and old rate-limit windows. */
async function cleanupExpired(env) {
  const now = Date.now();
  await env.DB.prepare('DELETE FROM auth_tokens WHERE expires_at <= ?').bind(now).run();
  await env.DB.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(now).run();
  await env.DB.prepare('DELETE FROM oauth_states WHERE expires_at <= ?').bind(now).run();
  await env.DB.prepare('DELETE FROM rate_limits WHERE window_start < ?').bind(now - 2 * 24 * 3600 * 1000).run();
}

// Uploaded files are served back only with a simple, non-executable media type.
function safeContentType(value) {
  const type = String(value || '').split(';')[0].trim().toLowerCase();
  return /^[a-z0-9][a-z0-9.+-]*\/[a-z0-9][a-z0-9.+-]*$/.test(type) && !/html|xml|javascript|svg/.test(type)
    ? type : 'application/octet-stream';
}

async function deleteBoardFiles(env, boardId) {
  try { await env.FILES.deleteBoard(boardId); } catch (e) { /* best effort */ }
  await env.DB.prepare('DELETE FROM files WHERE board_id = ?').bind(boardId).run();
}

// ALLOWED_EMAIL_DOMAINS="aus.swiss,example.org" restricts who can create an account.
function emailDomainAllowed(email, env) {
  const domains = String(env.ALLOWED_EMAIL_DOMAINS || '').split(',').map(d => d.trim().toLowerCase()).filter(Boolean);
  if (!domains.length) return true;
  const domain = String(email).toLowerCase().split('@').pop();
  return domains.includes(domain);
}

// ---------- WHITEBOARD ----------
const WB_TYPES = new Set(['pen', 'rect', 'ellipse', 'line', 'arrow', 'text', 'note']);
const WB_MAX_ELEMENTS = 5000;          // live elements per board
const WB_MAX_ELEMENT_BYTES = 64 * 1024;
const WB_MAX_CHANGES = 300;            // per request
const COLOR_RE = /^#[0-9a-f]{6}$/i;
const finite = (v, min, max) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;

/** Strict shape of a whiteboard element; anything else is rejected. */
function validWhiteboardElement(el) {
  if (!el || typeof el !== 'object' || Array.isArray(el) || !WB_TYPES.has(el.type)) return false;
  const allowed = new Set(['type', 'x', 'y', 'w', 'h', 'points', 'color', 'fill', 'width', 'text', 'fontSize', 'z']);
  if (Object.keys(el).some(k => !allowed.has(k))) return false;
  const C = 1e6;
  if (!finite(el.x, -C, C) || !finite(el.y, -C, C) || !finite(el.z ?? 0, -1e15, 1e15)) return false;
  if (el.w !== undefined && !finite(el.w, -C, C)) return false;
  if (el.h !== undefined && !finite(el.h, -C, C)) return false;
  if (!COLOR_RE.test(String(el.color || ''))) return false;
  if (el.fill !== undefined && el.fill !== null && !COLOR_RE.test(String(el.fill))) return false;
  if (el.width !== undefined && !finite(el.width, 0.5, 40)) return false;
  if (el.fontSize !== undefined && !finite(el.fontSize, 8, 120)) return false;
  if (el.text !== undefined && (typeof el.text !== 'string' || el.text.length > 5000)) return false;
  if (el.points !== undefined) {
    if (!Array.isArray(el.points) || el.points.length > 10000) return false;
    if (el.points.some(p => !Array.isArray(p) || p.length !== 2 || !finite(p[0], -C, C) || !finite(p[1], -C, C))) return false;
  }
  if ((el.type === 'pen' || el.type === 'line' || el.type === 'arrow') && !Array.isArray(el.points)) return false;
  return serializedSize(el) <= WB_MAX_ELEMENT_BYTES;
}

// Increasing revision numbers for incremental polling (clients re-read a small
// overlap window, so concurrent writes that commit out of order are not missed).
let lastWhiteboardRev = 0;
function nextWhiteboardRev() { lastWhiteboardRev = Math.max(Date.now(), lastWhiteboardRev + 1); return lastWhiteboardRev; }

// Who has a whiteboard open (in memory per database; entries expire after 15 s).
const presenceByDb = new WeakMap();
function touchPresence(env, boardId, username) {
  const now = Date.now();
  let whiteboardPresence = presenceByDb.get(env.DB);
  if (!whiteboardPresence) presenceByDb.set(env.DB, whiteboardPresence = new Map());
  let users = whiteboardPresence.get(boardId);
  if (!users) whiteboardPresence.set(boardId, users = new Map());
  users.set(username, now);
  for (const [name, at] of users) if (now - at > 15000) users.delete(name);
  for (const [id, map] of whiteboardPresence) if (!map.size) whiteboardPresence.delete(id);
  return [...users.keys()].filter(name => name !== username).sort();
}

function isBoardOwner(row, me) { return row && row.owner_id === me.id; }

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json', ...SECURITY_HEADERS },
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

// Session and one-time tokens are stored only as SHA-256 hashes, so a leaked
// database cannot be replayed as live logins. The raw token exists only on the client.
const TOKEN_HASH_PREFIX = 'sha256:';
async function hashToken(token) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(token)));
  return TOKEN_HASH_PREFIX + hexBytes(digest);
}
function bearerToken(request) {
  const h = request.headers.get('Authorization') || '';
  return h.startsWith('Bearer ') ? h.slice(7) : '';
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
  const raw = bearerToken(request);
  if (!raw) return null;
  const token = await hashToken(raw);
  const sess = await env.DB.prepare('SELECT user_id, last_seen, expires_at FROM sessions WHERE token = ?').bind(token).first();
  if (!sess) return null;
  if (sess.expires_at && sess.expires_at <= Date.now()) {
    await env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(token).run();
    return null;
  }
  // Cheap last-seen heartbeat (at most one write per 10 min per session)
  if (!sess.last_seen || Date.now() - sess.last_seen > 600000) {
    await env.DB.prepare('UPDATE sessions SET last_seen = ? WHERE token = ?').bind(Date.now(), token).run();
  }
  return env.DB.prepare('SELECT id, username, email, verified FROM users WHERE id = ?').bind(sess.user_id).first();
}

async function issueToken(env, userId, device) {
  const token = randomHex(32);
  const sessionId = randomHex(12);
  const now = Date.now();
  const ttl = Number(env.SESSION_TTL_MS || 30 * 24 * 3600 * 1000);
  await env.DB.prepare('INSERT INTO sessions (token, user_id, created_at, device, last_seen, session_id, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(await hashToken(token), userId, now, device || null, now, sessionId, now + ttl).run();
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
  async fetch(request, env, ctx = {}) {

    const url = new URL(request.url);
    const path = url.pathname;
    const iterations = Math.max(210000, Number(env.PBKDF2_ITERATIONS || 210000));

    try {
      // ---------- ACCOUNTS ----------
      const device = (request.headers.get('X-Device') || '').slice(0, 60) || null;
      const originOf = (request.headers.get('Origin') || '').replace(/\/+$/, '');
      const clientIp = ctx.clientIp || 'unknown';

      if (path === '/api/register' && request.method === 'POST') {
        if (!(await checkRateLimit(env, `register:${clientIp}`, 5, 15 * 60 * 1000))) return json({ error: 'Too many attempts — try again later' }, 429);
        const body = await readJson(request);
        const username = String(body?.username || '').trim();
        const password = String(body?.password || '');
        const email = String(body?.email || '').trim().toLowerCase();
        const storeOrigin = callbackOrigin(body, originOf, env);
        if (!USERNAME_RE.test(username)) return json({ error: 'Username must be 3–20 characters (letters, numbers, . _ -)' }, 400);
        if (password.length < 10) return json({ error: 'Password must be at least 10 characters' }, 400);
        if (!email) return json({ error: 'Email is required for verification and account recovery' }, 400);
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: 'That email address looks invalid' }, 400);
        if (!emailDomainAllowed(email, env)) return json({ error: 'Sign-up is limited to company email addresses' }, 403);
        const taken = await env.DB.prepare('SELECT id FROM users WHERE LOWER(username) = LOWER(?)').bind(username).first();
        if (taken) return json({ error: 'That username is already taken' }, 409);
        if (email) {
          const emailTaken = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
          if (emailTaken) return json({ error: 'That email is already in use' }, 409);
        }
        const salt = randomHex(16);
        const passHash = await hashPassword(password, salt, iterations);
        const id = crypto.randomUUID();
        const verified = email ? 0 : 1; // accounts with an email must verify it
        await env.DB.prepare('INSERT INTO users (id, username, pass_hash, salt, email, verified, pass_iterations, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
          .bind(id, username, passHash, salt, email || null, verified, iterations, Date.now()).run();
        let verifySent = false;
        if (email) {
          const t = await issueAuthToken(env, id, 'verify', storeOrigin || null, 24 * 3600 * 1000);
          verifySent = await sendEmail(env, email, 'Verify your AUS Workspace account', `Hi ${username},\n\nConfirm your email to finish creating your account:\n${url.origin}/api/verify?token=${t}\n\nThis link expires in 24 hours. — AUS Workspace`);
        }
        if (email) return json({ ok: true, username, requiresVerification: true, verifySent });
        const token = await issueToken(env, id, device);
        return json({ ok: true, token, username, verifySent });
      }

      if (path === '/api/login' && request.method === 'POST') {
        const body = await readJson(request);
        const username = String(body?.username || '').trim();
        const password = String(body?.password || '');
        if (!(await checkRateLimit(env, `login:${clientIp}:${username.toLowerCase()}`, 10, 15 * 60 * 1000))) return json({ error: 'Too many login attempts — try again later' }, 429);
        const user = await env.DB.prepare('SELECT id, username, pass_hash, salt, pass_iterations, email, verified, twofa_secret FROM users WHERE LOWER(username) = LOWER(?)').bind(username).first();
        if (!user) return json({ error: 'Invalid username or password' }, 401);
        const userIterations = Number(user.pass_iterations || 10000);
        const hash = await hashPassword(password, user.salt, userIterations);
        if (!safeEqual(hash, user.pass_hash)) return json({ error: 'Invalid username or password' }, 401);
        if (userIterations < iterations) {
          const upgradedSalt = randomHex(16);
          const upgradedHash = await hashPassword(password, upgradedSalt, iterations);
          await env.DB.prepare('UPDATE users SET pass_hash = ?, salt = ?, pass_iterations = ? WHERE id = ?')
            .bind(upgradedHash, upgradedSalt, iterations, user.id).run();
        }
        if (user.email && !user.verified) {
          return json({ error: 'Verify your email first — check your inbox for the link', code: 'UNVERIFIED', email: user.email }, 403);
        }
        if (user.twofa_secret) {
          const tempToken = await issueAuthToken(env, user.id, '2fa', null, 5 * 60 * 1000);
          return json({ ok: true, twoFactorRequired: true, tempToken });
        }
        const token = await issueToken(env, user.id, device);
        return json({ ok: true, token, username: user.username });
      }

      if (path === '/api/logout' && request.method === 'POST') {
        const token = bearerToken(request);
        if (token) await env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(await hashToken(token)).run();
        return json({ ok: true });
      }

      // ---------- EMAIL VERIFICATION ----------
      // Link from the verification email — public.
      if (path === '/api/verify' && request.method === 'GET') {
        const token = url.searchParams.get('token') || '';
        const tokenHash = token ? await hashToken(token) : '';
        const row = token ? await env.DB.prepare('SELECT user_id, origin, expires_at FROM auth_tokens WHERE token = ? AND purpose = \'verify\'').bind(tokenHash).first() : null;
        const ok = !!row && row.expires_at > Date.now();
        if (row) await env.DB.prepare('DELETE FROM auth_tokens WHERE token = ?').bind(tokenHash).run();
        const back = (row && isAllowedAppUrl(row.origin, env)) ? normalizeAppUrl(row.origin) : (allowedAppUrls(env)[0] || url.origin);
        if (!ok) return Response.redirect(back + '#auth-error=' + encodeURIComponent('Verification link is invalid or expired'), 302);
        await env.DB.prepare('UPDATE users SET verified = 1 WHERE id = ?').bind(row.user_id).run();
        return Response.redirect(back + '#verified', 302);
      }

      if (path === '/api/resend-verify' && request.method === 'POST') {
        if (!(await checkRateLimit(env, `resend:${clientIp}`, 5, 60 * 60 * 1000))) return json({ ok: true });
        const body = await readJson(request);
        const username = String(body?.username || '').trim();
        const user = await env.DB.prepare('SELECT id, username, email, verified FROM users WHERE LOWER(username) = LOWER(?)').bind(username).first();
        if (user && user.email && !user.verified) {
          const t = await issueAuthToken(env, user.id, 'verify', callbackOrigin(body, originOf, env) || null, 24 * 3600 * 1000);
          await sendEmail(env, user.email, 'Verify your AUS Workspace account', `Hi ${user.username},\n\nConfirm your email to finish creating your account:\n${url.origin}/api/verify?token=${t}\n\nThis link expires in 24 hours. — AUS Workspace`);
        }
        return json({ ok: true }); // always ok (no user enumeration)
      }

      // ---------- PASSWORD RESET ----------
      if (path === '/api/forgot' && request.method === 'POST') {
        if (!(await checkRateLimit(env, `forgot:${clientIp}`, 5, 60 * 60 * 1000))) return json({ ok: true });
        const body = await readJson(request);
        const username = String(body?.username || '').trim();
        const user = await env.DB.prepare('SELECT id, username, email FROM users WHERE LOWER(username) = LOWER(?)').bind(username).first();
        if (user && user.email) {
          const t = await issueAuthToken(env, user.id, 'reset', callbackOrigin(body, originOf, env) || null, 30 * 60 * 1000);
          await sendEmail(env, user.email, 'Reset your AUS Workspace password', `Hi ${user.username},\n\nReset your password with this link (valid 30 minutes):\n${url.origin}/api/reset?token=${t}\n\nIf you didn\'t ask for this, you can ignore this email. — AUS Workspace`);
        }
        return json({ ok: true }); // always ok (no user enumeration)
      }

      // Link from the reset email — validates the token, then bounces to the app with it.
      if (path === '/api/reset' && request.method === 'GET') {
        const token = url.searchParams.get('token') || '';
        const row = token ? await env.DB.prepare('SELECT user_id, origin, expires_at FROM auth_tokens WHERE token = ? AND purpose = \'reset\'').bind(await hashToken(token)).first() : null;
        const ok = !!row && row.expires_at > Date.now();
        const back = (row && isAllowedAppUrl(row.origin, env)) ? normalizeAppUrl(row.origin) : (allowedAppUrls(env)[0] || url.origin);
        if (!ok) return Response.redirect(back + '#auth-error=' + encodeURIComponent('Reset link is invalid or expired'), 302);
        return Response.redirect(back + '#reset-token=' + encodeURIComponent(token), 302);
      }

      if (path === '/api/reset' && request.method === 'POST') {
        const body = await readJson(request);
        const token = String(body?.token || '');
        const password = String(body?.password || '');
        if (password.length < 10) return json({ error: 'Password must be at least 10 characters' }, 400);
        const tokenHash = token ? await hashToken(token) : '';
        const row = token ? await env.DB.prepare('SELECT user_id, expires_at FROM auth_tokens WHERE token = ? AND purpose = \'reset\'').bind(tokenHash).first() : null;
        if (!row || row.expires_at <= Date.now()) return json({ error: 'Reset link is invalid or expired' }, 400);
        const salt = randomHex(16);
        const passHash = await hashPassword(password, salt, iterations);
        await env.DB.prepare('UPDATE users SET pass_hash = ?, salt = ?, pass_iterations = ? WHERE id = ?').bind(passHash, salt, iterations, row.user_id).run();
        await env.DB.prepare('DELETE FROM auth_tokens WHERE token = ?').bind(tokenHash).run();
        await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(row.user_id).run(); // force re-login everywhere
        return json({ ok: true });
      }

      // ---------- TWO-FACTOR (TOTP) ----------
      if (path === '/api/2fa/verify' && request.method === 'POST') {
        if (!(await checkRateLimit(env, `2fa:${clientIp}`, 10, 15 * 60 * 1000))) return json({ error: 'Too many attempts — log in again later' }, 429);
        const body = await readJson(request);
        const tempToken = String(body?.tempToken || '');
        const code = String(body?.code || '');
        const tempHash = tempToken ? await hashToken(tempToken) : '';
        const row = tempToken ? await env.DB.prepare('SELECT user_id, expires_at FROM auth_tokens WHERE token = ? AND purpose = \'2fa\'').bind(tempHash).first() : null;
        if (!row || row.expires_at <= Date.now()) return json({ error: 'Code expired — log in again' }, 401);
        const user = await env.DB.prepare('SELECT twofa_secret FROM users WHERE id = ?').bind(row.user_id).first();
        if (!user?.twofa_secret || !(await totpValid(user.twofa_secret, code))) return json({ error: 'Incorrect code' }, 401);
        await env.DB.prepare('DELETE FROM auth_tokens WHERE token = ?').bind(tempHash).run();
        const token = await issueToken(env, row.user_id, device);
        return json({ ok: true, token, username: (await env.DB.prepare('SELECT username FROM users WHERE id = ?').bind(row.user_id).first())?.username || '' });
      }

      // ---------- GOOGLE LOGIN ----------
      // Step 1: redirect the browser to Google's consent screen.
      if (path === '/api/auth/google' && request.method === 'GET') {
        const clientId = env.GOOGLE_CLIENT_ID;
        if (!clientId) return json({ error: 'Google login is not configured (set GOOGLE_CLIENT_ID)' }, 500);
        const requestedOrigin = url.searchParams.get('origin') || '';
        if (requestedOrigin && !isAllowedAppUrl(requestedOrigin, env)) return json({ error: 'This application URL is not allowed' }, 400);
        // The page keeps this nonce in sessionStorage and only accepts a #google-token
        // that echoes it back, so a link with someone else's token is ignored.
        const nonce = url.searchParams.get('nonce') || '';
        if (!/^[0-9a-f]{32,64}$/.test(nonce)) return json({ error: 'Reload the page and try again' }, 400);
        if (!(await checkRateLimit(env, `gauth:${clientIp}`, 30, 15 * 60 * 1000))) return json({ error: 'Too many attempts — try again later' }, 429);
        const state = randomHex(24);
        const redirectUri = url.origin + '/api/auth/google/callback';
        const origin = callbackOrigin({ origin: requestedOrigin }, originOf, env);
        if (!origin) return json({ error: 'This application URL is not allowed' }, 400);
        await saveOAuthState(env, state, { kind: 'login', origin, nonce });
        const params = new URLSearchParams({
          client_id: clientId,
          redirect_uri: redirectUri,
          response_type: 'code',
          scope: 'openid email profile',
          state,
          prompt: 'select_account',
        });
        return redirectWithCookie(GOOGLE_AUTH_URL + '?' + params.toString(), loginStateCookie(url, state, 600));
      }

      // Step 2: Google redirects back with ?code=&state= — exchange it server-side.
      if (path === '/api/auth/google/callback' && request.method === 'GET') {
        const code = url.searchParams.get('code') || '';
        const state = url.searchParams.get('state') || '';
        const cookieState = cookieValue(request, LOGIN_STATE_COOKIE);
        const clearCookie = loginStateCookie(url, '', 0);
        // Only the browser that started this sign-in holds the matching cookie.
        const saved = state && cookieState === state ? await takeOAuthState(env, state) : null;
        let origin = saved?.kind === 'login' ? saved.origin : null;
        const nonce = saved?.kind === 'login' ? String(saved.nonce || '') : '';
        const safeFallback = allowedAppUrls(env)[0] || url.origin;
        const fail = msg => redirectWithCookie((isAllowedAppUrl(origin, env) ? normalizeAppUrl(origin) : safeFallback) + '#google-error=' + encodeURIComponent(msg), clearCookie);
        if (!state || !isAllowedAppUrl(origin, env) || !nonce) return fail('Google login session is invalid or expired — start again from the sign-in page');
        origin = normalizeAppUrl(origin);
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
        const info = infoRes ? await infoRes.json().catch(() => ({})) : {};
        const email = String(info.email || '').toLowerCase();
        if (!email || info.verified_email === false) return fail('Google account has no verified email');
        if (!emailDomainAllowed(email, env)) return fail('Sign-in is limited to company email addresses');
        // Link by verified email: log into an existing account or create a new one.
        // Google emails are verified by Google, so these accounts skip email verification.
        let user = await env.DB.prepare('SELECT id, username, twofa_secret, verified FROM users WHERE email = ?').bind(email).first();
        if (user && !user.verified) {
          // Someone signed up with this address but never proved they own it. Google just
          // did, so the account becomes this person's: the unproven password, pending
          // verify/reset links and any sessions stop working.
          const salt = randomHex(16);
          const passHash = await hashPassword('google-' + randomHex(16), salt, iterations);
          await env.DB.prepare('UPDATE users SET pass_hash = ?, salt = ?, pass_iterations = ?, verified = 1, twofa_secret = NULL, pending_twofa_secret = NULL WHERE id = ?')
            .bind(passHash, salt, iterations, user.id).run();
          await env.DB.prepare('DELETE FROM auth_tokens WHERE user_id = ?').bind(user.id).run();
          await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id).run();
          user = { id: user.id, username: user.username, twofa_secret: null };
        }
        if (!user) {
          const username = await uniqueUsername(env, email);
          const salt = randomHex(16);
          const passHash = await hashPassword('google-' + randomHex(16), salt, iterations);
          const id = crypto.randomUUID();
          try {
            await env.DB.prepare('INSERT INTO users (id, username, pass_hash, salt, email, verified, pass_iterations, created_at) VALUES (?, ?, ?, ?, ?, 1, ?, ?)')
              .bind(id, username, passHash, salt, email, iterations, Date.now()).run();
            user = { id, username, twofa_secret: null };
          } catch (e) {
            user = await env.DB.prepare('SELECT id, username, twofa_secret FROM users WHERE email = ?').bind(email).first();
          }
        }
        if (user.twofa_secret) {
          // 2FA users finish their login in the app (same temp-token step as password login)
          const tempToken = await issueAuthToken(env, user.id, '2fa', null, 5 * 60 * 1000);
          return redirectWithCookie(origin + '#google-token=' + encodeURIComponent(tempToken) + '&nonce=' + nonce + '&twofa=1', clearCookie);
        }
        const token = await issueToken(env, user.id, 'Google Sign-In');
        return redirectWithCookie(origin + '#google-token=' + encodeURIComponent(token) + '&nonce=' + nonce, clearCookie);
      }

      // Google Calendar callback — public (a redirect from Google). The user's
      // session token was stored in the state entry when they clicked Connect.
      if (path === '/api/calendar/callback' && request.method === 'GET') {
        const code = url.searchParams.get('code') || '';
        const state = url.searchParams.get('state') || '';
        const saved = await takeOAuthState(env, state);
        let origin = saved?.kind === 'calendar' ? saved.origin : null;
        const stateUserId = saved?.kind === 'calendar' ? String(saved.userId || '') : '';
        const safeFallback = allowedAppUrls(env)[0] || url.origin;
        const fail = msg => Response.redirect((isAllowedAppUrl(origin, env) ? normalizeAppUrl(origin) : safeFallback) + '#calendar-error=' + encodeURIComponent(msg), 302);
        if (!state || !isAllowedAppUrl(origin, env)) return fail('Calendar connection session is invalid or expired');
        origin = normalizeAppUrl(origin);
        // The state entry is single-use, expires in 10 minutes and was created by an
        // authenticated /api/calendar/connect call for this user.
        const calUser = stateUserId ? await env.DB.prepare('SELECT id FROM users WHERE id = ?').bind(stateUserId).first() : null;
        if (!calUser) return fail('Session expired — open Settings and connect again');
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
        const info = infoRes ? await infoRes.json().catch(() => ({})) : {};
        const email = String(info.email || '').toLowerCase();
        await env.DB.prepare('INSERT INTO calendar_tokens (user_id, refresh_token, email, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET refresh_token = excluded.refresh_token, email = excluded.email, updated_at = excluded.updated_at')
          .bind(calUser.id, tok.refresh_token, email || null, Date.now()).run();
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
        if (newPassword.length < 10) return json({ error: 'Password must be at least 10 characters' }, 400);
        const user = await env.DB.prepare('SELECT id, pass_hash, salt, pass_iterations FROM users WHERE id = ?').bind(me.id).first();
        if (!user) return json({ error: 'Account not found' }, 404);
        const hash = await hashPassword(currentPassword, user.salt, Number(user.pass_iterations || 10000));
        if (!safeEqual(hash, user.pass_hash)) return json({ error: 'Current password is incorrect' }, 401);
        const newSalt = randomHex(16);
        const newHash = await hashPassword(newPassword, newSalt, iterations);
        await env.DB.prepare('UPDATE users SET pass_hash = ?, salt = ?, pass_iterations = ? WHERE id = ?').bind(newHash, newSalt, iterations, me.id).run();
        // Sign out every other device, keep this session
        const thisToken = bearerToken(request);
        if (thisToken) await env.DB.prepare('DELETE FROM sessions WHERE user_id = ? AND token != ?').bind(me.id, await hashToken(thisToken)).run();
        return json({ ok: true });
      }

      // ---------- USER DIRECTORY (for card assignees) ----------
      if (path === '/api/users' && request.method === 'GET') {
        const boardId = String(url.searchParams.get('boardId') || '');
        if (!boardId) return json({ users: [me.username] });
        if (!BOARD_ID_RE.test(boardId)) return json({ error: 'invalid boardId' }, 400);
        const role = await boardRole(request, env, boardId, me.id, me.username);
        if (!role) return json({ error: 'No access to this board' }, 403);
        const owner = await env.DB.prepare('SELECT u.username FROM boards b JOIN users u ON u.id = b.owner_id WHERE b.board_id = ?').bind(boardId).first();
        const shares = await env.DB.prepare('SELECT shared_with AS username FROM board_shares WHERE board_id = ? ORDER BY shared_with LIMIT 100').bind(boardId).all();
        return json({ users: [...new Set([owner?.username, ...(shares.results || []).map(r => r.username)].filter(Boolean))] });
      }

      // Everyone with a verified account (usernames only — emails never leave the server).
      // Used to invite teammates to a meeting. Limit who can sign up with ALLOWED_EMAIL_DOMAINS.
      if (path === '/api/members' && request.method === 'GET') {
        const rows = await env.DB.prepare('SELECT username FROM users WHERE verified = 1 ORDER BY username LIMIT 1000').all();
        return json({ members: (rows.results || []).map(r => r.username) });
      }

      // ---------- 2FA management ----------
      if (path === '/api/2fa/enable' && request.method === 'POST') {
        const current = await env.DB.prepare('SELECT twofa_secret FROM users WHERE id = ?').bind(me.id).first();
        if (current?.twofa_secret) return json({ error: '2FA is already on — turn it off with your current code first' }, 409);
        const secret = base32Encode(new Uint8Array(crypto.getRandomValues(new Uint8Array(20))));
        await env.DB.prepare('UPDATE users SET pending_twofa_secret = ? WHERE id = ?').bind(secret, me.id).run();
        const otpauth = `otpauth://totp/AUS%20Workspace:${encodeURIComponent(me.username)}?secret=${secret}&issuer=AUS%20Workspace&period=30&digits=6`;
        return json({ ok: true, secret, otpauth });
      }

      if (path === '/api/2fa/confirm' && request.method === 'POST') {
        const body = await readJson(request);
        const code = String(body?.code || '');
        const user = await env.DB.prepare('SELECT twofa_secret, pending_twofa_secret FROM users WHERE id = ?').bind(me.id).first();
        if (user?.twofa_secret) return json({ error: '2FA is already on — turn it off with your current code first' }, 409);
        if (!user?.pending_twofa_secret) return json({ error: 'Start 2FA setup first' }, 400);
        if (!(await totpValid(user.pending_twofa_secret, code))) return json({ error: 'Incorrect code' }, 401);
        await env.DB.prepare('UPDATE users SET twofa_secret = pending_twofa_secret, pending_twofa_secret = NULL WHERE id = ? AND twofa_secret IS NULL').bind(me.id).run();
        return json({ ok: true, enabled: true });
      }

      if (path === '/api/2fa/disable' && request.method === 'POST') {
        const body = await readJson(request);
        const code = String(body?.code || '');
        const user = await env.DB.prepare('SELECT twofa_secret FROM users WHERE id = ?').bind(me.id).first();
        if (!user?.twofa_secret) return json({ error: '2FA is not enabled' }, 400);
        if (!(await totpValid(user.twofa_secret, code))) return json({ error: 'Incorrect code' }, 401);
        await env.DB.prepare('UPDATE users SET twofa_secret = NULL, pending_twofa_secret = NULL WHERE id = ?').bind(me.id).run();
        return json({ ok: true, enabled: false });
      }

      // ---------- Session management ----------
      if (path === '/api/sessions' && request.method === 'GET') {
        const current = await hashToken(bearerToken(request));
        const rows = await env.DB.prepare('SELECT token, session_id, device, created_at, last_seen, expires_at FROM sessions WHERE user_id = ? ORDER BY last_seen DESC').bind(me.id).all();
        return json({ sessions: (rows.results || []).map(r => ({
          id: r.session_id, device: r.device || 'Unknown device',
          createdAt: r.created_at, lastSeen: r.last_seen || r.created_at,
          expiresAt: r.expires_at || null,
          current: r.token === current,
        })) });
      }

      if (path === '/api/sessions' && request.method === 'DELETE') {
        const target = url.searchParams.get('id') || '';
        const current = await hashToken(bearerToken(request));
        if (!target) return json({ error: 'missing session id' }, 400);
        const row = await env.DB.prepare('SELECT token FROM sessions WHERE user_id = ? AND session_id = ?').bind(me.id, target).first();
        if (row?.token === current) return json({ error: 'Use Log out to end this session' }, 400);
        if (row) await env.DB.prepare('DELETE FROM sessions WHERE token = ? AND user_id = ?').bind(row.token, me.id).run();
        return json({ ok: true });
      }

      // ---------- Account deletion ----------
      if (path === '/api/account/delete' && request.method === 'POST') {
        const body = await readJson(request);
        const password = String(body?.password || '');
        const user = await env.DB.prepare('SELECT pass_hash, salt, pass_iterations, username FROM users WHERE id = ?').bind(me.id).first();
        const hash = await hashPassword(password, user.salt, Number(user.pass_iterations || 10000));
        if (!safeEqual(hash, user.pass_hash)) return json({ error: 'Incorrect password' }, 401);
        // Remove everything the user owns or is part of
        const owned = await env.DB.prepare('SELECT board_id FROM boards WHERE owner_id = ?').bind(me.id).all();
        for (const b of (owned.results || [])) {
          // Keep a tombstone so the id can't be re-created by someone else later.
          await env.DB.prepare(`INSERT INTO board_deletions (board_id, owner_id, deleted_at) VALUES (?, ?, ?)
            ON CONFLICT(board_id, owner_id) DO UPDATE SET deleted_at = excluded.deleted_at`).bind(b.board_id, me.id, Date.now()).run();
          await deleteBoardFiles(env, b.board_id);
          await env.DB.prepare('DELETE FROM whiteboard_elements WHERE board_id = ?').bind(b.board_id).run();
        }
        await env.DB.prepare('DELETE FROM board_integrations WHERE board_id IN (SELECT board_id FROM boards WHERE owner_id = ?)').bind(me.id).run();
        await env.DB.prepare('DELETE FROM boards WHERE owner_id = ?').bind(me.id).run();
        await env.DB.prepare('DELETE FROM board_shares WHERE owner_id = ? OR shared_with = ?').bind(me.id, user.username).run();
        await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(me.id).run();
        await env.DB.prepare('DELETE FROM auth_tokens WHERE user_id = ?').bind(me.id).run();
        await env.DB.prepare('DELETE FROM calendar_tokens WHERE user_id = ?').bind(me.id).run();
        await env.DB.prepare('DELETE FROM workspaces WHERE user_id = ?').bind(me.id).run();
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
        const deleted = await env.DB.prepare('SELECT board_id, deleted_at FROM board_deletions WHERE owner_id = ?').bind(me.id).all();
        return json({
          boards: (rows.results || []).map(r => ({ boardId: r.board_id, owner: r.owner, updatedAt: r.updated_at, role: r.role })),
          deletedBoards: (deleted.results || []).map(r => ({ boardId: r.board_id, deletedAt: r.deleted_at })),
        });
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
          const { data, updatedAt, baseUpdatedAt } = body || {};
          if (data === undefined || typeof updatedAt !== 'number' || !Number.isFinite(updatedAt)) {
            return json({ error: 'invalid data or updatedAt' }, 400);
          }
          if (!validBoardPayload(boardId, data)) return json({ error: 'invalid or oversized board data' }, 413);
          const existing = await env.DB.prepare('SELECT owner_id, updated_at FROM boards WHERE board_id = ?').bind(boardId).first();
          if (existing) {
            const role = await boardRole(request, env, boardId, me.id, me.username);
            if (!role) return json({ error: 'No access to this board' }, 403);
            if (role === 'viewer') return json({ error: 'This board is view-only for you' }, 403);
            if (typeof baseUpdatedAt === 'number' && Number.isFinite(baseUpdatedAt) && existing.updated_at > baseUpdatedAt) {
              return json({ rejected: true, conflict: true, serverUpdatedAt: existing.updated_at });
            }
            if (existing.updated_at > updatedAt) return json({ rejected: true, conflict: true, serverUpdatedAt: existing.updated_at });
            await env.DB.prepare('UPDATE boards SET data = ?, updated_at = ? WHERE board_id = ?')
              .bind(JSON.stringify(data), updatedAt, boardId).run();
          } else {
            // A client that already synced this board (baseUpdatedAt > 0) is pushing a
            // board that was deleted since: never resurrect it — the client keeps its
            // unsynced changes as a copy instead. Brand-new boards (base 0) are unaffected.
            // A deleted id belongs to its last owner for good: nobody else can re-create it,
            // whatever base they send, so stale devices of former members can't push into it.
            const tombstones = (await env.DB.prepare('SELECT owner_id, deleted_at FROM board_deletions WHERE board_id = ?').bind(boardId).all()).results || [];
            const foreign = tombstones.find(t => t.owner_id !== me.id);
            if (foreign) return json({ rejected: true, deleted: true, deletedAt: foreign.deleted_at });
            if (tombstones.length && typeof baseUpdatedAt === 'number' && baseUpdatedAt > 0) {
              return json({ rejected: true, deleted: true, deletedAt: tombstones[0].deleted_at });
            }
            try {
              await env.DB.prepare('INSERT INTO boards (board_id, owner_id, data, updated_at) VALUES (?, ?, ?, ?)')
                .bind(boardId, me.id, JSON.stringify(data), updatedAt).run();
            } catch (e) {
              // Another user created this board id between our SELECT and INSERT.
              const raced = await env.DB.prepare('SELECT updated_at FROM boards WHERE board_id = ?').bind(boardId).first();
              if (!raced) throw e;
              return json({ rejected: true, conflict: true, serverUpdatedAt: raced.updated_at });
            }
            await env.DB.prepare('DELETE FROM board_deletions WHERE board_id = ? AND owner_id = ?').bind(boardId, me.id).run();
          }
          return json({ ok: true, updatedAt });
        }

        if (request.method === 'DELETE') {
          const row = await env.DB.prepare('SELECT owner_id FROM boards WHERE board_id = ?').bind(boardId).first();
          if (!row) return json({ ok: true }); // idempotent
          if (row.owner_id !== me.id) return json({ error: 'Only the owner can delete this board' }, 403);
          await env.DB.prepare(`INSERT INTO board_deletions (board_id, owner_id, deleted_at) VALUES (?, ?, ?)
            ON CONFLICT(board_id, owner_id) DO UPDATE SET deleted_at = excluded.deleted_at`)
            .bind(boardId, me.id, Date.now()).run();
          await env.DB.prepare('DELETE FROM boards WHERE board_id = ?').bind(boardId).run();
          await env.DB.prepare('DELETE FROM board_shares WHERE board_id = ?').bind(boardId).run();
          await deleteBoardFiles(env, boardId);
          await env.DB.prepare('DELETE FROM whiteboard_elements WHERE board_id = ?').bind(boardId).run();
          await env.DB.prepare('DELETE FROM board_integrations WHERE board_id = ?').bind(boardId).run();
          return json({ ok: true });
        }
      }

      // ---------- SHARING ----------
      if (path === '/api/shares' && request.method === 'GET') {
        const boardId = url.searchParams.get('boardId') || '';
        if (!BOARD_ID_RE.test(boardId)) return json({ error: 'invalid boardId' }, 400);
        const role = await boardRole(request, env, boardId, me.id, me.username);
        if (!role) return json({ error: 'No access to this board' }, 403);
        if (role !== 'owner') return json({ error: 'Only the owner can view sharing settings' }, 403);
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
        const target = await env.DB.prepare('SELECT username FROM users WHERE LOWER(username) = LOWER(?)').bind(username).first();
        if (!target) return json({ error: `No user named "${username}"` }, 404);
        if (target.username === me.username) return json({ error: 'You already own this board' }, 400);
        const role = body?.role === 'viewer' ? 'viewer' : 'editor';
        await env.DB.prepare(
          `INSERT INTO board_shares (board_id, owner_id, shared_with, role) VALUES (?, ?, ?, ?)
           ON CONFLICT(board_id, shared_with) DO UPDATE SET role = excluded.role`
        ).bind(boardId, me.id, target.username, role).run();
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
          const row = await env.DB.prepare('SELECT data, updated_at FROM workspaces WHERE user_id = ?').bind(me.id).first();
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
          if (serializedSize(data) > MAX_WORKSPACE_BYTES) return json({ error: 'workspace data is too large' }, 413);
          const existing = await env.DB.prepare('SELECT updated_at FROM workspaces WHERE user_id = ?').bind(me.id).first();
          if (existing && existing.updated_at > updatedAt) return json({ rejected: true, serverUpdatedAt: existing.updated_at });
          await env.DB.prepare(
            `INSERT INTO workspaces (user_id, data, updated_at) VALUES (?, ?, ?)
             ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`
          ).bind(me.id, JSON.stringify(data), updatedAt).run();
          return json({ ok: true });
        }
      }

      // ---------- FILES (bytes on disk, metadata in the files table) ----------
      if (path === '/api/files') {
        const boardId = url.searchParams.get('boardId') || '';
        const id = url.searchParams.get('id') || '';
        if (!BOARD_ID_RE.test(boardId) || !FILE_ID_RE.test(id)) return json({ error: 'invalid boardId or id' }, 400);
        const role = await boardRole(request, env, boardId, me.id, me.username);
        if (!role) return json({ error: 'No access to this board' }, 403);

        if (request.method === 'PUT') {
          if (role === 'viewer') return json({ error: 'This board is view-only for you' }, 403);
          const type = safeContentType(request.headers.get('Content-Type'));
          const declaredLength = Number(request.headers.get('Content-Length') || 0);
          if (declaredLength > MAX_FILE_BYTES) return json({ error: 'file is too large (20 MB maximum)' }, 413);
          const buf = Buffer.from(await request.arrayBuffer());
          if (buf.byteLength > MAX_FILE_BYTES) return json({ error: 'file is too large (20 MB maximum)' }, 413);
          await env.FILES.put(boardId, id, buf);
          await env.DB.prepare(`INSERT INTO files (board_id, file_id, content_type, size, created_at) VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(board_id, file_id) DO UPDATE SET content_type = excluded.content_type, size = excluded.size, created_at = excluded.created_at`)
            .bind(boardId, id, type, buf.byteLength, Date.now()).run();
          return json({ ok: true, bytes: buf.byteLength });
        }

        if (request.method === 'GET') {
          const meta = await env.DB.prepare('SELECT content_type FROM files WHERE board_id = ? AND file_id = ?').bind(boardId, id).first();
          const bytes = meta ? await env.FILES.get(boardId, id) : null;
          if (!bytes) return json({ error: 'not found' }, 404);
          return new Response(bytes, {
            headers: {
              'Content-Type': meta.content_type,
              // Same-origin user content: never let a browser render it as a page.
              'Content-Disposition': 'attachment',
              'Content-Security-Policy': "sandbox; default-src 'none'",
              ...SECURITY_HEADERS,
            },
          });
        }

        if (request.method === 'DELETE') {
          if (role === 'viewer') return json({ error: 'This board is view-only for you' }, 403);
          await env.FILES.delete(boardId, id);
          await env.DB.prepare('DELETE FROM files WHERE board_id = ? AND file_id = ?').bind(boardId, id).run();
          return json({ ok: true });
        }
      }

      // ---------- WHITEBOARD (one per board; same access as the board) ----------
      if (path === '/api/whiteboard') {
        const boardId = request.method === 'GET' ? (url.searchParams.get('boardId') || '') : '';
        if (request.method === 'GET') {
          if (!BOARD_ID_RE.test(boardId)) return json({ error: 'invalid boardId' }, 400);
          const role = await boardRole(request, env, boardId, me.id, me.username);
          if (!role) return json({ error: 'No access to this board' }, 403);
          const since = Math.max(0, Number(url.searchParams.get('since') || 0)) || 0;
          const rows = since
            ? await env.DB.prepare('SELECT element_id, data, deleted, rev, updated_by FROM whiteboard_elements WHERE board_id = ? AND rev > ? ORDER BY rev LIMIT 10000').bind(boardId, since).all()
            : await env.DB.prepare('SELECT element_id, data, deleted, rev, updated_by FROM whiteboard_elements WHERE board_id = ? AND deleted = 0 ORDER BY rev LIMIT 10000').bind(boardId).all();
          const elements = (rows.results || []).map(r => {
            let data = null;
            try { data = JSON.parse(r.data); } catch (e) { /* skip */ }
            return { id: r.element_id, data, deleted: !!r.deleted, rev: Number(r.rev), by: r.updated_by };
          });
          const rev = elements.reduce((m, e) => Math.max(m, e.rev), since);
          return json({ elements, rev, role, viewers: touchPresence(env, boardId, me.username) });
        }
        if (request.method === 'POST') {
          const body = await readJson(request);
          const postBoardId = String(body?.boardId || '');
          if (!BOARD_ID_RE.test(postBoardId)) return json({ error: 'invalid boardId' }, 400);
          const role = await boardRole(request, env, postBoardId, me.id, me.username);
          if (!role) return json({ error: 'No access to this board' }, 403);
          if (role === 'viewer') return json({ error: 'This board is view-only for you' }, 403);
          const changes = body?.changes;
          if (!Array.isArray(changes) || changes.length === 0 || changes.length > WB_MAX_CHANGES) return json({ error: 'invalid changes' }, 400);
          for (const c of changes) {
            if (!c || !BOARD_ID_RE.test(String(c.id || ''))) return json({ error: 'invalid element id' }, 400);
            if (!c.deleted && !validWhiteboardElement(c.data)) return json({ error: 'invalid element' }, 400);
          }
          const live = await env.DB.prepare('SELECT COUNT(*) AS n FROM whiteboard_elements WHERE board_id = ? AND deleted = 0').bind(postBoardId).first();
          if (Number(live?.n || 0) + changes.filter(c => !c.deleted).length > WB_MAX_ELEMENTS) return json({ error: 'This whiteboard is full' }, 413);
          let rev = 0;
          for (const c of changes) {
            rev = nextWhiteboardRev();
            await env.DB.prepare(`INSERT INTO whiteboard_elements (board_id, element_id, data, deleted, rev, updated_by) VALUES (?, ?, ?, ?, ?, ?)
              ON CONFLICT(board_id, element_id) DO UPDATE SET data = excluded.data, deleted = excluded.deleted, rev = excluded.rev, updated_by = excluded.updated_by`)
              .bind(postBoardId, c.id, c.deleted ? '{}' : JSON.stringify(c.data), c.deleted ? 1 : 0, rev, me.username).run();
          }
          return json({ ok: true, rev });
        }
      }

      // ---------- INTEGRATIONS (webhooks, email) ----------
      if (path === '/api/integrations' && request.method === 'GET') {
        const boardId = url.searchParams.get('boardId') || '';
        if (!BOARD_ID_RE.test(boardId)) return json({ error: 'invalid boardId' }, 400);
        const row = await env.DB.prepare('SELECT owner_id FROM boards WHERE board_id = ?').bind(boardId).first();
        if (!isBoardOwner(row, me)) return json({ error: 'Only the owner can manage integrations' }, 403);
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
        const webhookUrl = String(body?.webhookUrl || '').trim();
        const webhookType = ['slack', 'discord', 'teams'].includes(body?.webhookType) ? body.webhookType : '';
        const notifyEmail = String(body?.notifyEmail || '').trim();
        if (webhookUrl && (!webhookType || !safeWebhookUrl(webhookUrl, webhookType))) return json({ error: 'Webhook URL does not match the selected provider' }, 400);
        if (notifyEmail && (notifyEmail.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(notifyEmail))) return json({ error: 'Invalid notification email' }, 400);
        if (notifyEmail && !emailDomainAllowed(notifyEmail, env)) return json({ error: 'Notifications can only go to company email addresses' }, 400);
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
        const cfg = await env.DB.prepare('SELECT * FROM board_integrations WHERE board_id = ?').bind(boardId).first();
        if (!cfg) return json({ ok: true, delivered: {} });
        const flag = 'notify_' + type;
        if (!cfg[flag]) return json({ ok: true, delivered: {} });
        // Something will be sent: cap how much one user, and one board, can send.
        if (!(await checkRateLimit(env, `event:${me.id}`, 60, 60 * 60 * 1000))
          || !(await checkRateLimit(env, `event-board:${boardId}`, 120, 60 * 60 * 1000))) {
          return json({ error: 'Too many notifications — try again later' }, 429);
        }
        const msg = formatEventMessage(type, { ...body, username: me.username });
        const delivered = {};
        if (cfg.webhook_url && safeWebhookUrl(cfg.webhook_url, cfg.webhook_type || 'slack')) {
          delivered.webhook = await sendWebhook(cfg.webhook_url, cfg.webhook_type || 'slack', msg);
        }
        if (cfg.notify_email && emailDomainAllowed(cfg.notify_email, env)) {
          delivered.email = await sendEmail(env, cfg.notify_email, 'AUS Workspace — ' + (clip(body.cardTitle, 150) || 'Card'), msg + '\n\n— sent from AUS Workspace');
        }
        return json({ ok: true, delivered });
      }

      // ---------- GOOGLE CALENDAR (per-user, due dates → calendar) ----------
      if (path === '/api/calendar/connect' && request.method === 'GET') {
        const clientId = env.GOOGLE_CLIENT_ID;
        if (!clientId) return json({ error: 'Google login is not configured (set GOOGLE_CLIENT_ID)' }, 500);
        const requestedOrigin = url.searchParams.get('origin') || '';
        if (requestedOrigin && !isAllowedAppUrl(requestedOrigin, env)) return json({ error: 'This application URL is not allowed' }, 400);
        const state = randomHex(24);
        const redirectUri = url.origin + '/api/calendar/callback';
        const origin = callbackOrigin({ origin: requestedOrigin }, originOf, env);
        if (!origin) return json({ error: 'This application URL is not allowed' }, 400);
        await saveOAuthState(env, state, { kind: 'calendar', origin, userId: me.id });
        const params = new URLSearchParams({
          client_id: clientId, redirect_uri: redirectUri,
          response_type: 'code', scope: GCAL_SCOPE, access_type: 'offline', prompt: 'consent', state,
        });
        return json({ url: GOOGLE_AUTH_URL + '?' + params.toString() });
      }

      if (path === '/api/calendar/status' && request.method === 'GET') {
        const row = await env.DB.prepare('SELECT email FROM calendar_tokens WHERE user_id = ?').bind(me.id).first();
        return json(row ? { connected: true, email: row.email } : { connected: false });
      }

      if (path === '/api/calendar/disconnect' && request.method === 'POST') {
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
        const tok = await env.DB.prepare('SELECT refresh_token FROM calendar_tokens WHERE user_id = ?').bind(me.id).first();
        if (!tok) return json({ error: 'Calendar not connected' }, 400);
        const accessToken = await gcalAccessToken(env, tok.refresh_token);
        if (!accessToken) return json({ error: 'Could not refresh Google access token' }, 502);
        const due = String(body?.due || '');
        const eventId = String(body?.eventId || '');
        if (eventId && !GCAL_EVENT_ID_RE.test(eventId)) return json({ error: 'invalid eventId' }, 400);
        if (due && !DATE_RE.test(due.slice(0, 10))) return json({ error: 'invalid due date' }, 400);
        const cardKey = gcalCardKey(boardId, cardId);
        if (!due) {
          await gcalDeleteEvent(env, accessToken, eventId, cardKey);
          return json({ ok: true, removed: true });
        }
        const id = await gcalUpsertEvent(env, accessToken, eventId, cardKey, String(body?.title || 'Task').slice(0, 500), due.slice(0, 10));
        return json({ ok: true, eventId: id });
      }

      // ---------- GOOGLE MEET (create a meeting from the user's Google account) ----------
      if (path === '/api/meet' && request.method === 'POST') {
        if (!(await checkRateLimit(env, `meet:${me.id}`, 20, 60 * 60 * 1000))) return json({ error: 'Too many meetings created — try again later' }, 429);
        const body = await readJson(request);
        const title = String(body?.title || '').trim().slice(0, 200) || 'Team meeting';
        const description = String(body?.description || '').slice(0, 2000);
        const now = Date.now();
        const start = body?.start == null || body.start === 'now' ? now : Number(new Date(body.start));
        const minutes = Number(body?.durationMinutes ?? 30);
        if (!Number.isFinite(start) || start < now - 60 * 60 * 1000 || start > now + 366 * 24 * 60 * 60 * 1000) return json({ error: 'Invalid start time' }, 400);
        if (!Number.isInteger(minutes) || minutes < 5 || minutes > 480) return json({ error: 'Duration must be between 5 and 480 minutes' }, 400);
        let timeZone = 'UTC';
        try { timeZone = new Intl.DateTimeFormat('en', { timeZone: String(body?.timeZone || 'UTC') }).resolvedOptions().timeZone; } catch { /* keep UTC */ }
        const invited = Array.isArray(body?.attendees) ? [...new Set(body.attendees.map(u => String(u).toLowerCase()))] : [];
        if (invited.length > 100) return json({ error: 'Invite at most 100 people' }, 400);
        const emails = [];
        for (const name of invited) {
          if (name === me.username.toLowerCase()) continue;
          const row = await env.DB.prepare('SELECT email FROM users WHERE LOWER(username) = ? AND verified = 1').bind(name).first();
          if (!row?.email) return json({ error: `Unknown member: ${name}` }, 400);
          emails.push(row.email);
        }
        const tok = await env.DB.prepare('SELECT refresh_token FROM calendar_tokens WHERE user_id = ?').bind(me.id).first();
        if (!tok) return json({ error: 'Connect your Google account first', needsGoogle: true }, 400);
        const accessToken = await gcalAccessToken(env, tok.refresh_token);
        if (!accessToken) return json({ error: 'Google access expired — connect your Google account again', needsGoogle: true }, 400);
        const result = await gcalCreateMeeting(env, accessToken, {
          summary: title, description: description || `Created by ${me.username} in AUS Workspace`,
          start, end: start + minutes * 60 * 1000, timeZone, attendees: emails,
        });
        if (!result.meetUrl) return json({ error: 'Google created the event but no Meet link — is Google Meet enabled for this account?', eventUrl: result.eventUrl }, 502);
        return json({ ok: true, ...result, invited: emails.length });
      }

      return json({ error: 'not found' }, 404);
    } catch (err) {
      return json({ error: err.message || 'server error' }, 500);
    }
  },
};

export {
  cleanupExpired,
  validWhiteboardElement,
  toPublicUrl,
  hashToken,
  normalizeAppUrl,
  allowedAppUrls,
  isAllowedAppUrl,
  callbackOrigin,
  safeWebhookUrl,
  validBoardPayload,
};
