// The real API running on an in-memory SQLite database (same schema as MariaDB),
// a temporary attachment directory, and a mailer that records messages.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import api from '../../server/api.js';
import { openSqlite } from '../../server/db.js';
import { createFileStore } from '../../server/files.js';

export const WORKER_URL = 'http://localhost';

export async function createWorkerEnv(extra = {}) {
  const db = await openSqlite(':memory:');
  await db.migrate();
  const filesDir = mkdtempSync(join(tmpdir(), 'aus-files-'));
  const outbox = [];
  const env = {
    DB: db,
    FILES: createFileStore(filesDir),
    MAILER: { configured: true, async send(message) { outbox.push(message); return true; } },
    APP_URLS: WORKER_URL,
    PBKDF2_ITERATIONS: '210000',
    ...extra,
  };
  // fetch() as the frontend sees it: relative /api URLs go straight to the API.
  const fetch = async (url, init = {}) => api.fetch(new Request(new URL(url, WORKER_URL), init), env, { clientIp: '127.0.0.1' });
  const api_ = async (method, path, token, body) => {
    const res = await fetch(path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, body: await res.json().catch(() => null) };
  };
  return {
    env, db, outbox, filesDir, fetch, api: api_,
    sqlite: db.raw,
    close() { db.close(); rmSync(filesDir, { recursive: true, force: true }); },
  };
}

/** Register, verify (through the emailed link) and log in a user; returns their session token. */
export async function createUser(w, username) {
  const reg = await w.api('POST', '/api/register', null, { username, password: 'correct-horse-battery', email: `${username}@example.com` });
  if (reg.status !== 200) throw new Error('register failed: ' + JSON.stringify(reg.body));
  const mail = w.outbox.findLast(m => m.to === `${username}@example.com`);
  const link = mail?.text.match(/https?:\/\/\S+\/api\/verify\?token=\S+/)?.[0];
  if (!link) throw new Error('no verification link was emailed');
  const verified = await w.fetch(link);
  if (verified.status !== 302) throw new Error('verification failed');
  const login = await w.api('POST', '/api/login', null, { username, password: 'correct-horse-battery' });
  if (!login.body?.token) throw new Error('login failed: ' + JSON.stringify(login.body));
  return login.body.token;
}
