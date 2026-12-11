// npm run db-check — try every kind of query the app uses against the configured
// database (MariaDB or MySQL), through the real API, with throwaway test users.
//
// Run it once on Infomaniak before going live, against an EMPTY database:
//   cd <app folder> && npm run db-check
// It refuses to run if the database already has users, and it deletes everything
// it created when it finishes. Attachments go to a temporary folder.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../server/index.js';
import { openDatabase } from '../server/db.js';
import { createFileStore } from '../server/files.js';
import api from '../server/api.js';

const config = loadConfig();
const selfTest = process.argv.includes('--sqlite'); // runs on an in-memory SQLite database (used by the test suite)
if (!config.DB_HOST && !selfTest) {
  console.error('DB_HOST is not set: db-check is meant for the MariaDB/MySQL server.');
  process.exit(1);
}
const db = await openDatabase(selfTest ? { SQLITE_FILE: ':memory:' } : config);
const filesDir = mkdtempSync(join(tmpdir(), 'aus-db-check-'));
const outbox = [];
const env = {
  ...config, DB: db, FILES: createFileStore(filesDir),
  MAILER: { configured: true, async send(m) { outbox.push(m); return true; } },
  ALLOWED_EMAIL_DOMAINS: '', // the test users use example.com addresses
};
const base = config.PUBLIC_URL || 'http://localhost';
const call = (path, init = {}) => api.fetch(new Request(new URL(path, base), init), env, { clientIp: '192.0.2.1' });
const json = async (method, path, token, body) => {
  const res = await call(path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: res.status, body: await res.json().catch(() => null) };
};

let failed = 0;
async function step(name, fn) {
  try {
    await fn();
    console.log('  ok    ' + name);
  } catch (e) {
    failed++;
    console.log('  FAIL  ' + name + ' — ' + e.message);
  }
}
const expect = (cond, msg) => { if (!cond) throw new Error(msg); };

const TABLES = ['users', 'sessions', 'auth_tokens', 'oauth_states', 'boards', 'board_shares', 'board_deletions',
  'workspaces', 'files', 'board_integrations', 'calendar_tokens', 'whiteboard_elements', 'rate_limits'];

let ownsData = false; // true only once the database is known to have been empty
try {
  const server = selfTest ? 'SQLite (self-test)' : (await db.prepare('SELECT VERSION() AS v').first())?.v;
  console.log(`Database server: ${server}`);
  await db.migrate();
  await db.migrate(); // a second start-up must also succeed (indexes already exist)
  console.log('  ok    tables and indexes created (twice)');
  for (const t of TABLES) {
    const row = await db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).first();
    if (Number(row.n) > 0) throw new Error(`table ${t} is not empty — run db-check against an empty database only (nothing was changed)`);
  }
  ownsData = true;

  const tokens = {};
  const password = 'db-check-password-123';
  for (const name of ['dbcheck_a', 'dbcheck_b']) {
    await step(`register, verify and log in ${name}`, async () => {
      const reg = await json('POST', '/api/register', null, { username: name, password, email: `${name}@example.com` });
      expect(reg.status === 200, 'register ' + JSON.stringify(reg.body));
      const link = outbox.findLast(m => m.to === `${name}@example.com`)?.text.match(/\/api\/verify\?token=\S+/)?.[0];
      expect(link, 'no verification link');
      expect((await call(link)).status === 302, 'verify');
      const login = await json('POST', '/api/login', null, { username: name, password });
      expect(login.body?.token, 'login ' + JSON.stringify(login.body));
      tokens[name] = login.body.token;
    });
  }
  const A = tokens.dbcheck_a, B = tokens.dbcheck_b;
  const board = { id: '_dbcheck', title: 'DB check 🚀 émojis', lists: [{ id: '_l1', title: 'To Do', cards: [{ id: '_c1', title: 'Card ✅', due: '2026-12-24' }] }] };
  await step('create, read and list a board (unicode kept)', async () => {
    const put = await json('PUT', '/api/board?boardId=_dbcheck', A, { data: board, updatedAt: Date.now(), baseUpdatedAt: 0 });
    expect(put.body?.ok, 'put ' + JSON.stringify(put.body));
    const get = await json('GET', '/api/board?boardId=_dbcheck', A);
    expect(get.body?.data?.title === board.title, 'title came back as ' + get.body?.data?.title);
    const list = await json('GET', '/api/boards', A);
    expect(JSON.stringify(list.body).includes('_dbcheck'), 'board list');
  });
  await step('share a board and edit it as the other user', async () => {
    expect((await json('POST', '/api/share', A, { boardId: '_dbcheck', username: 'dbcheck_b', role: 'editor' })).status === 200, 'share');
    const get = await json('GET', '/api/board?boardId=_dbcheck', B);
    expect(get.body?.role === 'editor', 'role ' + get.body?.role);
    const put = await json('PUT', '/api/board?boardId=_dbcheck', B, { data: { ...board, title: 'Edited' }, updatedAt: Date.now() + 1, baseUpdatedAt: get.body.updatedAt });
    expect(put.body?.ok, 'edit ' + JSON.stringify(put.body));
  });
  await step('settings sync (workspace upsert)', async () => {
    for (let i = 0; i < 2; i++) {
      const r = await json('PUT', '/api/workspace', A, { data: { settings: { theme: 'midnight', n: i } }, updatedAt: Date.now() + i });
      expect(r.status === 200, 'workspace ' + JSON.stringify(r.body));
    }
    expect((await json('GET', '/api/workspace', A)).body?.data?.settings?.n === 1, 'workspace read');
  });
  await step('attachment upload and download', async () => {
    const up = await call('/api/files?boardId=_dbcheck&id=_f1', { method: 'PUT', headers: { Authorization: 'Bearer ' + A, 'Content-Type': 'text/plain' }, body: 'hello' });
    expect(up.status === 200, 'upload ' + up.status);
    const down = await call('/api/files?boardId=_dbcheck&id=_f1', { headers: { Authorization: 'Bearer ' + B } });
    expect(down.status === 200 && (await down.text()) === 'hello', 'download');
  });
  await step('board integrations (upsert)', async () => {
    for (const notifyCreate of [true, false]) {
      const r = await json('PUT', '/api/integrations', A, { boardId: '_dbcheck', notifyEmail: 'team@example.com', notifyCreate });
      expect(r.status === 200, 'integrations ' + JSON.stringify(r.body));
    }
  });
  await step('whiteboard drawing and polling', async () => {
    const post = await json('POST', '/api/whiteboard', B, { boardId: '_dbcheck', changes: [{ id: 'e1', data: { type: 'rect', x: 1, y: 2, w: 3, h: 4, color: '#25c19b', width: 2, z: 1 } }] });
    expect(post.status === 200, 'post ' + JSON.stringify(post.body));
    const get = await json('GET', '/api/whiteboard?boardId=_dbcheck&since=0', A);
    expect(get.body?.elements?.length === 1, 'elements ' + JSON.stringify(get.body));
  });
  await step('rate limits count up (upsert)', async () => {
    for (let i = 0; i < 6; i++) await json('POST', '/api/forgot', null, { username: 'dbcheck_a' });
    const row = await db.prepare("SELECT MAX(attempts) AS n FROM rate_limits WHERE rl_key LIKE 'forgot:%'").first();
    expect(Number(row.n) >= 6, 'attempts ' + row.n);
  });
  await step('sessions list', async () => {
    expect((await json('GET', '/api/sessions', A)).status === 200, 'sessions');
  });
  await step('delete the board (tombstone upsert) and refuse re-creation by others', async () => {
    expect((await json('DELETE', '/api/board?boardId=_dbcheck', A)).status === 200, 'delete');
    const claim = await json('PUT', '/api/board?boardId=_dbcheck', B, { data: board, updatedAt: Date.now(), baseUpdatedAt: 0 });
    expect(claim.body?.deleted, 'claim ' + JSON.stringify(claim.body));
  });
  await step('delete both accounts', async () => {
    for (const name of ['dbcheck_a', 'dbcheck_b']) {
      const r = await json('POST', '/api/account/delete', tokens[name], { password });
      expect(r.status === 200, name + ' ' + JSON.stringify(r.body));
    }
  });
} catch (e) {
  failed++;
  console.log('  FAIL  ' + e.message);
} finally {
  // The database was empty before: remove every test row, keep the (empty) tables for the app.
  if (ownsData) {
    for (const t of TABLES) await db.prepare(`DELETE FROM ${t}`).run();
  }
  await db.close();
  rmSync(filesDir, { recursive: true, force: true });
}
console.log(failed ? `\n${failed} check(s) failed — send this output to the developer.` : '\nAll database checks passed. The test rows were removed.');
process.exit(failed ? 1 : 0);
