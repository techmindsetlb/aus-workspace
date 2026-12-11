import test from 'node:test';
import assert from 'node:assert/strict';
import worker, {
  normalizeAppUrl,
  callbackOrigin,
  isAllowedAppUrl,
  safeWebhookUrl,
  validBoardPayload,
} from '../server/api.js';
import { toMariaDbSql } from '../server/db.js';

const env = {
  APP_URLS: 'https://techmindsetlb.github.io/aus-workspace,https://tasks.aus.swiss',
};

function mockDb(firstHandler = () => null) {
  const calls = [];
  return {
    calls,
    prepare(sql) {
      const statement = {
        args: [],
        bind(...args) { this.args = args; return this; },
        async run() { calls.push({ kind: 'run', sql, args: this.args }); return { success: true }; },
        async first() { calls.push({ kind: 'first', sql, args: this.args }); return firstHandler(sql, this.args); },
        async all() { calls.push({ kind: 'all', sql, args: this.args }); return { results: [] }; },
      };
      return statement;
    },
  };
}

test('normalizes only HTTPS and local development URLs', () => {
  assert.equal(normalizeAppUrl('https://tasks.aus.swiss/?x=1#token'), 'https://tasks.aus.swiss');
  assert.equal(normalizeAppUrl('http://localhost:3000/'), 'http://localhost:3000');
  assert.equal(normalizeAppUrl('http://tasks.aus.swiss'), '');
  assert.equal(normalizeAppUrl('javascript:alert(1)'), '');
});

test('callback destinations require an exact allowlist match', () => {
  assert.equal(isAllowedAppUrl('https://tasks.aus.swiss', env), true);
  assert.equal(isAllowedAppUrl('https://tasks.aus.swiss.evil.example', env), false);
  assert.equal(callbackOrigin({ origin: 'https://evil.example' }, 'https://tasks.aus.swiss', env), 'https://tasks.aus.swiss');
  assert.equal(callbackOrigin({ origin: 'https://techmindsetlb.github.io/aus-workspace/' }, '', env), 'https://techmindsetlb.github.io/aus-workspace');
});

test('upserts are rewritten for MariaDB', () => {
  assert.equal(
    toMariaDbSql('INSERT INTO t (a, b) VALUES (?, ?) ON CONFLICT(a) DO UPDATE SET b = excluded.b, n = n + 1'),
    'INSERT INTO t (a, b) VALUES (?, ?) ON DUPLICATE KEY UPDATE b = VALUES(b), n = n + 1',
  );
});

test('API responses carry no CORS headers (the app is same-origin only)', async () => {
  const response = await worker.fetch(new Request('https://worker.example/api/me'), { ...env, DB: mockDb() });
  assert.equal(response.status, 401);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), null);
});

test('provider webhooks are restricted to their official HTTPS hosts', () => {
  assert.equal(safeWebhookUrl('https://hooks.slack.com/services/T/B/X', 'slack'), true);
  assert.equal(safeWebhookUrl('https://discord.com/api/webhooks/1/token', 'discord'), true);
  assert.equal(safeWebhookUrl('http://127.0.0.1/admin', 'slack'), false);
  assert.equal(safeWebhookUrl('https://hooks.slack.com.evil.example/services/x', 'slack'), false);
});

test('board payload validation binds data to its route id and size limit', () => {
  const board = { id: 'board_1', title: 'Board', lists: [] };
  assert.equal(validBoardPayload('board_1', board), true);
  assert.equal(validBoardPayload('another', board), false);
  assert.equal(validBoardPayload('board_1', { ...board, lists: new Array(201).fill({}) }), false);
  assert.equal(validBoardPayload('board_1', { ...board, title: 'x'.repeat(2 * 1024 * 1024) }), false);
  assert.equal(validBoardPayload('board_1', {
    ...board,
    lists: [{ id: "x');alert(1)//", title: 'List', cards: [] }],
  }), false);
});

test('Google login rejects untrusted application origins before redirecting', async () => {
  const response = await worker.fetch(
    new Request('https://worker.example/api/auth/google?origin=https%3A%2F%2Fevil.example'),
    { ...env, DB: mockDb(), GOOGLE_CLIENT_ID: 'client-id' },
  );
  assert.equal(response.status, 400);
});

test('email verification accepts a live token and marks the account verified', async () => {
  const db = mockDb(sql => {
    if (sql.includes('FROM auth_tokens')) return {
      user_id: 'user-1',
      origin: 'https://tasks.aus.swiss',
      expires_at: Date.now() + 60_000,
    };
    return null;
  });
  const response = await worker.fetch(
    new Request('https://worker.example/api/verify?token=live-token'),
    { ...env, DB: db },
  );
  assert.equal(response.status, 302);
  assert.equal(response.headers.get('location'), 'https://tasks.aus.swiss/#verified');
  assert.equal(db.calls.some(call => call.kind === 'run' && call.sql.includes('UPDATE users SET verified = 1')), true);
});

test('password registration requires verification and does not issue a session', async () => {
  const db = mockDb(sql => sql.includes('SELECT attempts FROM rate_limits') ? { attempts: 1 } : null);
  const response = await worker.fetch(
    new Request('https://worker.example/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://tasks.aus.swiss' },
      body: JSON.stringify({
        username: 'new.member',
        password: 'a-secure-password',
        email: 'member@example.com',
        origin: 'https://tasks.aus.swiss',
      }),
    }),
    { ...env, DB: db },
  );
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.requiresVerification, true);
  assert.equal('token' in body, false);
  assert.equal(db.calls.some(call => call.sql.includes('INSERT INTO sessions')), false);
});

test('owner board deletion records a tombstone before removing the board', async () => {
  const db = mockDb(sql => {
    if (sql.includes('FROM sessions WHERE token')) return {
      user_id: 'user-1',
      last_seen: Date.now(),
      expires_at: Date.now() + 60_000,
    };
    if (sql.includes('FROM users WHERE id')) return {
      id: 'user-1', username: 'owner', email: 'owner@example.com', verified: 1,
    };
    if (sql.includes('SELECT owner_id FROM boards')) return { owner_id: 'user-1' };
    return null;
  });
  const response = await worker.fetch(
    new Request('https://worker.example/api/board?boardId=board_1', {
      method: 'DELETE',
      headers: { Authorization: 'Bearer valid-token' },
    }),
    {
      ...env,
      DB: db,
      FILES: { async deleteBoard() {} },
    },
  );
  assert.equal(response.status, 200);
  const tombstone = db.calls.find(call => call.kind === 'run' && call.sql.includes('INSERT INTO board_deletions'));
  const deletion = db.calls.find(call => call.kind === 'run' && call.sql.includes('DELETE FROM boards WHERE board_id'));
  assert.ok(tombstone);
  assert.ok(deletion);
  assert.ok(db.calls.indexOf(tombstone) < db.calls.indexOf(deletion));
});

test('creating a board id another user just created returns a conflict, not a 500', async () => {
  const db = mockDb(sql => {
    if (sql.includes('FROM sessions WHERE token')) return { user_id: 'user-2', last_seen: Date.now(), expires_at: Date.now() + 60_000 };
    if (sql.includes('FROM users WHERE id')) return { id: 'user-2', username: 'other', email: 'o@example.com', verified: 1 };
    if (sql.includes('SELECT owner_id, updated_at FROM boards')) return null; // not there yet when we check
    if (sql.includes('SELECT updated_at FROM boards')) return { updated_at: 42 }; // but created before our INSERT
    return null;
  });
  const prepare = db.prepare.bind(db);
  db.prepare = sql => {
    const st = prepare(sql);
    if (sql.startsWith('INSERT INTO boards')) st.run = async () => { throw new Error('UNIQUE constraint failed: boards.board_id'); };
    return st;
  };
  const response = await worker.fetch(
    new Request('https://worker.example/api/board?boardId=board_1', {
      method: 'PUT',
      headers: { Authorization: 'Bearer valid-token', 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: { id: 'board_1', title: 'Board', lists: [] }, updatedAt: 100 }),
    }),
    { ...env, DB: db },
  );
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.rejected, true);
  assert.equal(body.serverUpdatedAt, 42);
});
