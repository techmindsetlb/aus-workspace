// Google Calendar connect: the OAuth state kept in the database must not contain the
// user's session token, and the callback must still link the right user.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorkerEnv, createUser } from './helpers/worker-env.js';

test('calendar connect stores no session token in the OAuth state and links the right user', async () => {
  const w = await createWorkerEnv();
  const token = await createUser(w, 'alice');
  Object.assign(w.env, {
    GOOGLE_CLIENT_ID: 'client', GOOGLE_CLIENT_SECRET: 'secret',
    GOOGLE_TOKEN_URL: 'https://google.test/token', GOOGLE_USERINFO_URL: 'https://google.test/userinfo',
  });

  const connect = await w.api('GET', '/api/calendar/connect?origin=http%3A%2F%2Flocalhost', token);
  assert.equal(connect.status, 200);
  const state = new URL(connect.body.url).searchParams.get('state');
  const stored = w.sqlite.prepare('SELECT data FROM oauth_states WHERE state = ?').get(state).data;
  assert.ok(!stored.includes(token), 'the session token is not stored');

  // Google's side of the flow, faked.
  const realFetch = globalThis.fetch;
  globalThis.fetch = async url => {
    if (String(url) === 'https://google.test/token') return Response.json({ access_token: 'at', refresh_token: 'rt' });
    if (String(url) === 'https://google.test/userinfo') return Response.json({ email: 'alice@gmail.example' });
    return realFetch(url);
  };
  try {
    const cb = await w.fetch(`https://worker.test/api/calendar/callback?code=c&state=${state}`);
    assert.equal(cb.status, 302);
    assert.equal(cb.headers.get('location'), 'http://localhost/#calendar-connected');
  } finally {
    globalThis.fetch = realFetch;
  }
  const status = await w.api('GET', '/api/calendar/status', token);
  assert.deepEqual(status.body, { connected: true, email: 'alice@gmail.example' });
  assert.equal(w.sqlite.prepare('SELECT COUNT(*) AS n FROM oauth_states').get().n, 0, 'state is single-use');
});
