// A backup restores into an empty database with the same data and attachments.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createWorkerEnv, createUser } from './helpers/worker-env.js';
import { backupDatabase, restoreDatabase } from '../server/backup.js';
import { openSqlite } from '../server/db.js';

test('backup and restore round-trip users, boards, sessions and attachments', async () => {
  const w = await createWorkerEnv();
  const token = await createUser(w, 'alice');
  const board = { id: 'board_1', title: 'Roadmap', lists: [{ id: 'l1', title: 'To Do', cards: [{ id: 'c1', title: 'Ship it' }] }] };
  assert.equal((await w.api('PUT', '/api/board?boardId=board_1', token, { data: board, updatedAt: 1000 })).status, 200);
  const upload = await w.fetch('/api/files?boardId=board_1&id=f1', {
    method: 'PUT', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'image/png' }, body: new Uint8Array([1, 2, 3]),
  });
  assert.equal(upload.status, 200);

  const backupDir = mkdtempSync(join(tmpdir(), 'aus-backup-'));
  const made = await backupDatabase(w.db, { backupDir, filesDir: w.filesDir, keep: 2 });
  assert.ok(made.rows >= 4);
  assert.equal(made.filesCopied, 1);

  const fresh = await openSqlite(':memory:');
  await fresh.migrate();
  const filesDir = mkdtempSync(join(tmpdir(), 'aus-restored-files-'));
  const restored = await restoreDatabase(fresh, { file: made.file, filesDir, backupFilesDir: join(backupDir, 'files') });
  assert.equal(restored.rows, made.rows);
  const row = await fresh.prepare('SELECT data FROM boards WHERE board_id = ?').bind('board_1').first();
  assert.equal(JSON.parse(row.data).title, 'Roadmap');
  assert.deepEqual([...readFileSync(join(filesDir, 'board_1', 'f1'))], [1, 2, 3]);

  await assert.rejects(restoreDatabase(fresh, { file: made.file }), /already has users/, 'refuses to overwrite without --force');

  // Retention keeps the newest dumps only.
  for (let i = 1; i <= 3; i++) await backupDatabase(w.db, { backupDir, keep: 2, now: new Date(Date.UTC(2030, 0, i)) });
  assert.equal(readdirSync(backupDir).filter(f => f.endsWith('.json.gz')).length, 2);
});
