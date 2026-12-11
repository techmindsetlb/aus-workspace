// "New meeting": creates a Google Calendar event with a Meet link from the user's own
// Google account and invites teammates by username. Google's endpoints are faked.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorkerEnv, createUser } from './helpers/worker-env.js';

async function setup() {
  const w = await createWorkerEnv();
  Object.assign(w.env, {
    GOOGLE_CLIENT_ID: 'client', GOOGLE_CLIENT_SECRET: 'secret',
    GOOGLE_TOKEN_URL: 'https://google.test/token', GOOGLE_CALENDAR_API: 'https://calendar.test/v3',
  });
  const alice = await createUser(w, 'alice');
  const bob = await createUser(w, 'bob');
  await createUser(w, 'carol');
  return { w, alice, bob };
}

// Fakes Google; records every event-creation request.
function fakeGoogle({ hangoutLink = 'https://meet.google.com/abc-defg-hij', status = 200 } = {}) {
  const realFetch = globalThis.fetch;
  const created = [];
  globalThis.fetch = async (url, init) => {
    const u = String(url);
    if (u === 'https://google.test/token') return Response.json({ access_token: 'at' });
    if (u.startsWith('https://calendar.test/v3/calendars/primary/events')) {
      created.push({ url: new URL(u), auth: init.headers.Authorization, body: JSON.parse(init.body) });
      if (status !== 200) return Response.json({ error: { message: 'Insufficient permission' } }, { status });
      return Response.json({ id: 'evt1', hangoutLink, htmlLink: 'https://www.google.com/calendar/event?eid=evt1' });
    }
    return realFetch(url, init);
  };
  return { created, restore: () => { globalThis.fetch = realFetch; } };
}

function connectGoogle(w, username) {
  const id = w.sqlite.prepare('SELECT id FROM users WHERE username = ?').get(username).id;
  w.sqlite.prepare('INSERT INTO calendar_tokens (user_id, refresh_token, email, updated_at) VALUES (?, ?, ?, ?)').run(id, 'rt', username + '@gmail.example', Date.now());
}

test('the member directory lists usernames only, never emails', async () => {
  const { w, alice } = await setup();
  const res = await w.api('GET', '/api/members', alice);
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.members, ['alice', 'bob', 'carol']);
  assert.ok(!JSON.stringify(res.body).includes('@'), 'no email addresses');
  assert.equal((await w.api('GET', '/api/members')).status, 401, 'requires login');
});

test('creating a meeting asks Google for a Meet link and invites the chosen teammates', async () => {
  const { w, alice } = await setup();
  connectGoogle(w, 'alice');
  const google = fakeGoogle();
  try {
    const start = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
    const res = await w.api('POST', '/api/meet', alice, { title: 'Launch sync', start, durationMinutes: 45, timeZone: 'Europe/Zurich', attendees: ['bob', 'Carol', 'alice'] });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(res.body.meetUrl, 'https://meet.google.com/abc-defg-hij');
    assert.equal(res.body.invited, 2, 'the organizer is not invited to their own meeting');
    const call = google.created[0];
    assert.equal(call.auth, 'Bearer at');
    assert.equal(call.url.searchParams.get('conferenceDataVersion'), '1');
    assert.equal(call.url.searchParams.get('sendUpdates'), 'all');
    assert.equal(call.body.conferenceData.createRequest.conferenceSolutionKey.type, 'hangoutsMeet');
    assert.deepEqual(call.body.attendees.map(a => a.email).sort(), ['bob@example.com', 'carol@example.com']);
    assert.equal(call.body.summary, 'Launch sync');
    assert.equal(call.body.start.timeZone, 'Europe/Zurich');
    assert.equal(Date.parse(call.body.end.dateTime) - Date.parse(call.body.start.dateTime), 45 * 60 * 1000);
    // The emails stay on the server.
    assert.ok(!JSON.stringify(res.body).includes('example.com'));
  } finally { google.restore(); }
});

test('"now" meetings start immediately; bad input is rejected before calling Google', async () => {
  const { w, alice } = await setup();
  connectGoogle(w, 'alice');
  const google = fakeGoogle();
  try {
    const before = Date.now();
    const now = await w.api('POST', '/api/meet', alice, { start: 'now', attendees: [] });
    assert.equal(now.status, 200);
    assert.ok(Math.abs(Date.parse(google.created[0].body.start.dateTime) - before) < 5000);
    assert.equal(google.created[0].body.summary, 'Team meeting');

    const bad = [
      { start: 'not a date' },
      { start: new Date(Date.now() - 3 * 3600 * 1000).toISOString() },
      { durationMinutes: 2 },
      { durationMinutes: 10000 },
      { attendees: ['nobody'] },
      { attendees: Array.from({ length: 101 }, (_, i) => 'u' + i) },
    ];
    for (const body of bad) assert.equal((await w.api('POST', '/api/meet', alice, body)).status, 400, JSON.stringify(body));
    assert.equal(google.created.length, 1, 'Google was not called for invalid requests');
    // An unknown time zone falls back to UTC instead of being passed through.
    await w.api('POST', '/api/meet', alice, { timeZone: 'Mars/Olympus' });
    assert.equal(google.created[1].body.start.timeZone, 'UTC');
  } finally { google.restore(); }
});

test('without a connected Google account the user is asked to connect it', async () => {
  const { w, bob } = await setup();
  const google = fakeGoogle();
  try {
    const res = await w.api('POST', '/api/meet', bob, { attendees: ['alice'] });
    assert.equal(res.status, 400);
    assert.equal(res.body.needsGoogle, true);
    assert.equal(google.created.length, 0);
  } finally { google.restore(); }
});

test('Google errors and missing Meet links are reported, not hidden', async () => {
  const { w, alice } = await setup();
  connectGoogle(w, 'alice');
  let google = fakeGoogle({ status: 403 });
  try {
    const res = await w.api('POST', '/api/meet', alice, {});
    assert.equal(res.status, 500);
    assert.match(res.body.error, /Insufficient permission/);
  } finally { google.restore(); }
  google = fakeGoogle({ hangoutLink: 'https://evil.example/meet' });
  try {
    const res = await w.api('POST', '/api/meet', alice, {});
    assert.equal(res.status, 502, 'a link that is not on meet.google.com is never returned');
    assert.ok(!JSON.stringify(res.body).includes('evil.example'));
  } finally { google.restore(); }
});

test('meeting creation is rate limited per user', async () => {
  const { w, alice } = await setup();
  connectGoogle(w, 'alice');
  const google = fakeGoogle();
  try {
    for (let i = 0; i < 20; i++) assert.equal((await w.api('POST', '/api/meet', alice, {})).status, 200);
    assert.equal((await w.api('POST', '/api/meet', alice, {})).status, 429);
  } finally { google.restore(); }
});
