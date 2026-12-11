// Deploying token hashing must not log anybody out: legacy raw tokens in an
// existing database are hashed in place on the worker's first request.
// (Own file = own process: the worker runs its migrations once per process.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorkerEnv } from './helpers/worker-env.js';

test('legacy raw session and one-time tokens are hashed in place and keep working', async () => {
  const w = createWorkerEnv();
  const now = Date.now();
  w.sqlite.prepare("INSERT INTO users (id, username, pass_hash, salt, email, verified, created_at) VALUES ('u1', 'legacy', 'x', 'aa', 'l@example.com', 0, ?)").run(now);
  const rawSession = 'ab'.repeat(32);
  const rawVerify = 'cd'.repeat(32);
  w.sqlite.prepare('INSERT INTO sessions (token, user_id, created_at, session_id, expires_at) VALUES (?, ?, ?, NULL, ?)').run(rawSession, 'u1', now, now + 60_000);
  w.sqlite.prepare("INSERT INTO auth_tokens (token, user_id, purpose, origin, expires_at, created_at) VALUES (?, 'u1', 'verify', 'http://localhost', ?, ?)").run(rawVerify, now + 60_000, now);

  const me = await w.api('GET', '/api/me', rawSession);
  assert.equal(me.status, 200, 'an existing login still works after the deploy');
  assert.equal(me.body.username, 'legacy');

  const session = w.sqlite.prepare('SELECT token, session_id FROM sessions').get();
  assert.match(session.token, /^sha256:[0-9a-f]{64}$/);
  assert.match(session.session_id, /^[0-9a-f]{24}$/, 'legacy sessions get a public id');
  assert.match(w.sqlite.prepare('SELECT token FROM auth_tokens').get().token, /^sha256:/);

  const sessions = await w.api('GET', '/api/sessions', rawSession);
  assert.equal(sessions.body.sessions[0].id, session.session_id);
  assert.equal(sessions.body.sessions[0].current, true);

  // An emailed verification link issued before the deploy still works.
  const verify = await w.fetch(`https://worker.test/api/verify?token=${rawVerify}`);
  assert.equal(verify.status, 302);
  assert.match(verify.headers.get('location'), /#verified$/);
  assert.equal(w.sqlite.prepare("SELECT verified FROM users WHERE id = 'u1'").get().verified, 1);
});
