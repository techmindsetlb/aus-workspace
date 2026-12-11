// Regression tests for the findings of the December 2026 security audit.
// Google endpoints are faked; nothing leaves the machine.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadFrontend } from './helpers/frontend.js';
import { createWorkerEnv, createUser } from './helpers/worker-env.js';

const PASSWORD = 'correct-horse-battery';
const board = (id, card = {}) => ({
  id, title: 'Board', lists: [{ id: 'l1', title: 'To Do', cards: [{ id: 'c1', title: 'Card', ...card }] }],
});
const putBoard = (w, token, data, baseUpdatedAt = 0) =>
  w.api('PUT', '/api/board?boardId=' + data.id, token, { data, updatedAt: Date.now(), baseUpdatedAt });

function fakeFetch(handler) {
  const realFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url);
    calls.push({ url: u, method: init.method || 'GET', init });
    const res = await handler(u, init);
    return res === undefined ? realFetch(url, init) : res;
  };
  return { calls, restore: () => { globalThis.fetch = realFetch; } };
}

// ---------- stored XSS through card.due and attachment size ----------

test('board JSON with a non-date due, a non-numeric file size or a bad gcal map is refused', async () => {
  const w = await createWorkerEnv();
  const alice = await createUser(w, 'alice');
  const xss = '<img src=x onerror=alert(1)>';
  assert.equal((await putBoard(w, alice, board('_b1', { due: xss }))).status, 413);
  assert.equal((await putBoard(w, alice, board('_b2', { files: [{ id: 'f1', name: 'n.txt', size: xss }] }))).status, 413);
  assert.equal((await putBoard(w, alice, board('_b3', { files: [{ id: 'f1', name: 'n.txt', size: 3, type: { x: 1 } }] }))).status, 413);
  assert.equal((await putBoard(w, alice, board('_b4', { gcal: { bob: 'evt?sendUpdates=all' } }))).status, 413);
  assert.equal((await putBoard(w, alice, board('_b5', { gcal: { bob: 'evt/../../x' } }))).status, 413);
  // Ordinary values are still accepted.
  const ok = await putBoard(w, alice, board('_b6', { due: '2026-12-24', files: [{ id: 'f1', name: 'n.txt', size: 1234, type: 'text/plain' }], gcal: { alice: 'abc123def' } }));
  assert.equal(ok.status, 200, JSON.stringify(ok.body));
  assert.equal((await putBoard(w, alice, board('_b7', { due: null }))).status, 200);
});

test('the board view escapes due dates and attachment sizes even if bad data is stored locally', () => {
  const d = loadFrontend();
  const xss = '<img src=x onerror=alert(1)>';
  const html = d.run(`cardHTML(${JSON.stringify({ id: 'c1', title: 'Card', due: xss })}, 'b1', { id: 'l1', title: 'To Do' }, 0, [])`);
  assert.ok(!html.includes('<img src=x'), 'due is escaped');
  assert.ok(html.includes('&lt;img'), 'due is shown as text');
  assert.equal(d.run(`formatFileSize(${JSON.stringify(xss)})`), '');
  assert.equal(d.run('formatFileSize(2048)'), '2 KB');
});

// ---------- Google sign-in bound to the browser ----------

async function googleEnv() {
  const w = await createWorkerEnv({
    GOOGLE_CLIENT_ID: 'client', GOOGLE_CLIENT_SECRET: 'secret',
    GOOGLE_TOKEN_URL: 'https://google.test/token', GOOGLE_USERINFO_URL: 'https://google.test/userinfo',
  });
  return w;
}
function fakeGoogleUser(email) {
  return fakeFetch(u => {
    if (u === 'https://google.test/token') return Response.json({ access_token: 'at' });
    if (u === 'https://google.test/userinfo') return Response.json({ email, verified_email: true });
  });
}
const NONCE = 'a'.repeat(32);
async function startGoogleLogin(w) {
  const res = await w.fetch('/api/auth/google?nonce=' + NONCE + '&origin=' + encodeURIComponent('http://localhost'));
  assert.equal(res.status, 302);
  const state = new URL(res.headers.get('Location')).searchParams.get('state');
  const cookie = res.headers.get('Set-Cookie');
  assert.match(cookie, new RegExp('^aus_gstate=' + state + ';'));
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
  return { state, cookie: 'aus_gstate=' + state };
}
const fragment = res => new URLSearchParams(new URL(res.headers.get('Location')).hash.slice(1));

test('Google sign-in needs a nonce and only completes in the browser that started it', async () => {
  const w = await googleEnv();
  assert.equal((await w.fetch('/api/auth/google?origin=' + encodeURIComponent('http://localhost'))).status, 400, 'nonce required');
  const google = fakeGoogleUser('dana@example.com');
  try {
    // An attacker's callback URL opened in someone else's browser (no cookie) is refused.
    const attacker = await startGoogleLogin(w);
    const forged = await w.fetch(`/api/auth/google/callback?code=c&state=${attacker.state}`);
    assert.ok(fragment(forged).get('google-error'), 'refused without the cookie');
    assert.equal(fragment(forged).get('google-token'), null);
    assert.equal(w.sqlite.prepare('SELECT COUNT(*) AS n FROM sessions').get().n, 0);

    // The real flow: the cookie matches, and the fragment echoes the page's nonce but no username.
    const own = await startGoogleLogin(w);
    const res = await w.fetch(`/api/auth/google/callback?code=c&state=${own.state}`, { headers: { Cookie: own.cookie } });
    const f = fragment(res);
    assert.ok(f.get('google-token'));
    assert.equal(f.get('nonce'), NONCE);
    assert.equal(f.get('username'), null);
    assert.match(res.headers.get('Set-Cookie'), /Max-Age=0/, 'cookie cleared');
  } finally { google.restore(); }
});

test('the page ignores a #google-token it did not ask for and takes the username from the server', async () => {
  const w = await googleEnv();
  const alice = await createUser(w, 'alice');
  // A crafted link: someone's real token, a victim's username, no nonce from this tab.
  const victim = loadFrontend({ fetch: w.fetch });
  victim.context.location.hash = `#google-token=${alice}&username=victim&nonce=${NONCE}`;
  victim.run('handleGoogleReturn()');
  await new Promise(r => setTimeout(r, 20));
  assert.equal(victim.run('AUTH.token'), '', 'token ignored');
  assert.equal(victim.storage.get('aus-auth'), undefined);

  // A sign-in this tab started: accepted, and the name comes from /api/me.
  const session = new Map([['aus_google_nonce', NONCE]]);
  const d = loadFrontend({ fetch: w.fetch, session });
  d.context.location.hash = `#google-token=${alice}&username=someone-else&nonce=${NONCE}`;
  d.run('handleGoogleReturn()');
  for (let i = 0; i < 50 && !d.run('AUTH.username'); i++) await new Promise(r => setTimeout(r, 10));
  assert.equal(d.run('AUTH.username'), 'alice');
  assert.equal(session.has('aus_google_nonce'), false, 'nonce used once');
});

test('Google sign-in takes over an unverified sign-up for the same email and voids its password', async () => {
  const w = await googleEnv();
  // Someone registers with Dana's address and never verifies it.
  const reg = await w.api('POST', '/api/register', null, { username: 'squatter', password: PASSWORD, email: 'dana@example.com' });
  assert.equal(reg.status, 200);
  const google = fakeGoogleUser('dana@example.com');
  try {
    const { state, cookie } = await startGoogleLogin(w);
    const res = await w.fetch(`/api/auth/google/callback?code=c&state=${state}`, { headers: { Cookie: cookie } });
    assert.ok(fragment(res).get('google-token'));
  } finally { google.restore(); }
  const row = w.sqlite.prepare("SELECT verified FROM users WHERE email = 'dana@example.com'").get();
  assert.equal(row.verified, 1);
  assert.equal(w.sqlite.prepare("SELECT COUNT(*) AS n FROM auth_tokens WHERE purpose = 'verify'").get().n, 0, 'old verify link voided');
  const login = await w.api('POST', '/api/login', null, { username: 'squatter', password: PASSWORD });
  assert.equal(login.status, 401, 'the password chosen at sign-up no longer works');
});

// ---------- 2FA ----------

test('an enrolled 2FA factor cannot be replaced without turning it off with its code', async () => {
  const w = await createWorkerEnv();
  const alice = await createUser(w, 'alice');
  w.sqlite.prepare("UPDATE users SET twofa_secret = 'JBSWY3DPEHPK3PXP' WHERE username = 'alice'").run();
  assert.equal((await w.api('POST', '/api/2fa/enable', alice)).status, 409);
  w.sqlite.prepare("UPDATE users SET pending_twofa_secret = 'KRSXG5CTMVRXEZLU' WHERE username = 'alice'").run();
  assert.equal((await w.api('POST', '/api/2fa/confirm', alice, { code: '123456' })).status, 409);
  assert.equal(w.sqlite.prepare("SELECT twofa_secret FROM users WHERE username = 'alice'").get().twofa_secret, 'JBSWY3DPEHPK3PXP');
});

// ---------- Calendar event ids from shared board JSON ----------

test("a planted event id is never patched or deleted with a teammate's Google token", async () => {
  const w = await createWorkerEnv({
    GOOGLE_CLIENT_ID: 'client', GOOGLE_CLIENT_SECRET: 'secret',
    GOOGLE_TOKEN_URL: 'https://google.test/token', GOOGLE_CALENDAR_API: 'https://calendar.test/v3',
  });
  const alice = await createUser(w, 'alice');
  const id = w.sqlite.prepare("SELECT id FROM users WHERE username = 'alice'").get().id;
  w.sqlite.prepare('INSERT INTO calendar_tokens (user_id, refresh_token, email, updated_at) VALUES (?, ?, ?, ?)').run(id, 'rt', 'a@example.com', Date.now());
  assert.equal((await putBoard(w, alice, board('_cal'))).status, 200);
  const events = {
    realMeeting: { id: 'realMeeting', status: 'confirmed' }, // alice's own meeting, not made by the app
    ownEvt: { id: 'ownEvt', status: 'confirmed', extendedProperties: { private: { ausCard: '_cal:c1' } } },
  };
  const google = fakeFetch((u, init) => {
    if (u === 'https://google.test/token') return Response.json({ access_token: 'at' });
    const m = u.match(/^https:\/\/calendar\.test\/v3\/calendars\/primary\/events(?:\/([^?]+))?/);
    if (!m) return undefined;
    if (!m[1]) return Response.json({ id: 'newEvt' }); // POST create
    const ev = events[decodeURIComponent(m[1])];
    if (!ev) return new Response('{}', { status: 404 });
    return Response.json(ev);
  });
  try {
    const up = (eventId, due) => w.api('POST', '/api/calendar/upsert', alice, { boardId: '_cal', cardId: 'c1', title: 'Card', due, eventId });
    assert.equal((await up('evt?sendUpdates=all', '2026-12-24')).status, 400, 'odd ids refused');
    assert.equal((await up('realMeeting', 'not-a-date')).status, 400);

    let res = await up('realMeeting', '2026-12-24');
    assert.equal(res.body.eventId, 'newEvt', 'a new event is created instead');
    res = await up('realMeeting', '');
    assert.equal(res.body.removed, true);
    assert.ok(!google.calls.some(c => c.url.includes('/events/realMeeting') && c.method !== 'GET'), 'the real meeting was only read');

    res = await up('ownEvt', '2026-12-25');
    assert.equal(res.body.eventId, 'ownEvt');
    assert.ok(google.calls.some(c => c.url.endsWith('/events/ownEvt') && c.method === 'PATCH'), "the card's own event is updated");
    const created = google.calls.find(c => c.method === 'POST' && c.url.endsWith('/events'));
    assert.equal(JSON.parse(created.init.body).extendedProperties.private.ausCard, '_cal:c1');
  } finally { google.restore(); }
});

// ---------- Deleted board ids ----------

test('nobody but the owner can re-create a deleted board id, even after the owner leaves', async () => {
  const w = await createWorkerEnv();
  const alice = await createUser(w, 'alice');
  const mallory = await createUser(w, 'mallory');
  assert.equal((await putBoard(w, alice, board('_gone'))).status, 200);
  assert.equal((await w.api('DELETE', '/api/board?boardId=_gone', alice)).status, 200);
  const claim = await putBoard(w, mallory, board('_gone'), 0);
  assert.equal(claim.body.rejected, true);
  assert.equal(claim.body.deleted, true);
  assert.equal(w.sqlite.prepare("SELECT COUNT(*) AS n FROM boards WHERE board_id = '_gone'").get().n, 0);

  // Account deletion leaves tombstones for every board the account owned.
  assert.equal((await putBoard(w, alice, board('_mine'))).status, 200);
  assert.equal((await w.api('POST', '/api/account/delete', alice, { password: PASSWORD })).status, 200);
  const late = await putBoard(w, mallory, board('_mine'), 0);
  assert.equal(late.body.deleted, true);
});

// ---------- Event relay ----------

async function relayEnv(extra = {}) {
  const w = await createWorkerEnv(extra);
  const alice = await createUser(w, 'alice');
  assert.equal((await putBoard(w, alice, board('_ev'))).status, 200);
  return { w, alice };
}

test('notification emails only go to company addresses and are rate limited', async () => {
  const { w, alice } = await relayEnv({ ALLOWED_EMAIL_DOMAINS: 'example.com' });
  const integ = notifyEmail => w.api('PUT', '/api/integrations', alice, { boardId: '_ev', notifyEmail, notifyCreate: true });
  assert.equal((await integ('victim@elsewhere.test')).status, 400);
  assert.equal((await integ('team@example.com')).status, 200);
  const before = w.outbox.length;
  const long = 'x'.repeat(100_000);
  let last;
  for (let i = 0; i < 61; i++) last = await w.api('POST', '/api/event', alice, { boardId: '_ev', type: 'create', cardTitle: long, boardTitle: 'B' });
  assert.equal(last.status, 429, 'the 61st notification in an hour is refused');
  assert.equal(w.outbox.length - before, 60);
  const mail = w.outbox.at(-1);
  assert.ok(mail.text.length < 1000, 'caller text is clipped');
  assert.ok(mail.subject.length < 200);
});

test('webhooks never follow redirects, time out, and report failures as not delivered', async () => {
  const { w, alice } = await relayEnv();
  const url = 'https://prod-01.westeurope.logic.azure.com/workflows/x/triggers/manual/paths/invoke';
  assert.equal((await w.api('PUT', '/api/integrations', alice, { boardId: '_ev', webhookUrl: url, webhookType: 'teams', notifyCreate: true })).status, 200);
  let mode = 'redirect';
  const hook = fakeFetch((u, init) => {
    if (u !== url) return undefined;
    if (mode === 'throw') throw new TypeError('fetch failed');
    // A server following this would hit an internal address; with redirect:'manual' it stops here.
    return new Response(null, { status: 307, headers: { Location: 'http://127.0.0.1:9/probe' } });
  });
  try {
    let res = await w.api('POST', '/api/event', alice, { boardId: '_ev', type: 'create', cardTitle: 'Card' });
    assert.equal(res.status, 200);
    assert.equal(res.body.delivered.webhook, false);
    const call = hook.calls.find(c => c.url === url);
    assert.equal(call.init.redirect, 'manual');
    assert.ok(call.init.signal, 'has a timeout');
    assert.ok(!hook.calls.some(c => c.url.startsWith('http://127.0.0.1')));
    mode = 'throw';
    res = await w.api('POST', '/api/event', alice, { boardId: '_ev', type: 'create', cardTitle: 'Card' });
    assert.equal(res.status, 200, 'a network error is not surfaced as a 500');
    assert.equal(res.body.delivered.webhook, false);
  } finally { hook.restore(); }
});

// ---------- Attachment folders on case-insensitive file systems ----------

test("board ids that differ only in case never share an attachment folder", async () => {
  const w = await createWorkerEnv();
  const alice = await createUser(w, 'alice');
  const mallory = await createUser(w, 'mallory');
  const auth = t => ({ Authorization: 'Bearer ' + t });
  assert.equal((await putBoard(w, alice, board('_abc'))).status, 200);
  const up = await w.fetch('/api/files?boardId=_abc&id=_f1', { method: 'PUT', headers: { ...auth(alice), 'Content-Type': 'text/plain' }, body: 'alice-file' });
  assert.equal(up.status, 200);
  assert.equal((await putBoard(w, mallory, board('_ABC'))).status, 200);
  const other = await w.fetch('/api/files?boardId=_ABC&id=_f1', { method: 'PUT', headers: { ...auth(mallory), 'Content-Type': 'text/plain' }, body: 'mallory-file' });
  assert.equal(other.status, 200);
  assert.equal((await w.api('DELETE', '/api/board?boardId=_ABC', mallory)).status, 200);
  const res = await w.fetch('/api/files?boardId=_abc&id=_f1', { headers: auth(alice) });
  assert.equal(res.status, 200, "alice's attachment survives");
  assert.equal(await res.text(), 'alice-file', 'and was not overwritten');
});
