// The real worker running against an in-memory SQLite database built from
// worker/schema.sql (D1 is SQLite) and an in-memory KV namespace.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import worker from '../../worker/index.js';

export const WORKER_URL = 'https://worker.test';

function d1(db) {
  return {
    prepare(sql) {
      let args = [];
      return {
        bind(...values) { args = values; return this; },
        async first() { return db.prepare(sql).get(...args) ?? null; },
        async all() { return { results: db.prepare(sql).all(...args) }; },
        async run() { db.prepare(sql).run(...args); return { success: true }; },
      };
    },
  };
}

function kv() {
  const map = new Map();
  return {
    map,
    async get(key) { return map.has(key) ? map.get(key).value : null; },
    async getWithMetadata(key) { return map.has(key) ? map.get(key) : { value: null, metadata: null }; },
    async put(key, value, opts = {}) { map.set(key, { value, metadata: opts.metadata || null }); },
    async delete(key) { map.delete(key); },
    async list({ prefix = '' } = {}) { return { keys: [...map.keys()].filter(k => k.startsWith(prefix)).map(name => ({ name })), cursor: null }; },
  };
}

export function createWorkerEnv() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(readFileSync('worker/schema.sql', 'utf8'));
  const env = {
    DB: d1(sqlite),
    FILES: kv(),
    APP_URLS: 'http://localhost',
    PBKDF2_ITERATIONS: '210000',
  };
  // fetch() as the frontend sees it: every request goes straight to the worker.
  const fetch = async (url, init = {}) => worker.fetch(new Request(url, init), env);
  const api = async (method, path, token, body) => {
    const res = await fetch(WORKER_URL + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, body: await res.json().catch(() => null) };
  };
  return { env, sqlite, fetch, api };
}

/** Register, verify and log in a user; returns their session token. */
export async function createUser({ sqlite, api }, username) {
  const reg = await api('POST', '/api/register', null, { username, password: 'correct-horse-battery', email: `${username}@example.com` });
  if (reg.status !== 200) throw new Error('register failed: ' + JSON.stringify(reg.body));
  sqlite.prepare('UPDATE users SET verified = 1 WHERE username = ?').run(username);
  const login = await api('POST', '/api/login', null, { username, password: 'correct-horse-battery' });
  if (!login.body?.token) throw new Error('login failed: ' + JSON.stringify(login.body));
  return login.body.token;
}
