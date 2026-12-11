// MySQL 5.7 / MariaDB start-up, simulated: MySQL 5.7 rejects CREATE INDEX IF NOT EXISTS
// and reports an index that already exists as errno 1061.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { migrateMySql, schemaStatements } from '../server/db.js';

function fakeMySql57() {
  const tables = new Set(), indexes = new Set(), seen = [];
  const query = async sql => {
    seen.push(sql);
    if (/^CREATE INDEX IF NOT EXISTS/i.test(sql)) throw Object.assign(new Error('You have an error in your SQL syntax'), { errno: 1064 });
    let m = sql.match(/^CREATE TABLE IF NOT EXISTS (\w+)/i);
    if (m) { tables.add(m[1]); return; }
    m = sql.match(/^CREATE INDEX (\w+) ON/i);
    if (m) {
      if (indexes.has(m[1])) throw Object.assign(new Error(`Duplicate key name '${m[1]}'`), { errno: 1061 });
      indexes.add(m[1]); return;
    }
    throw new Error('unexpected statement: ' + sql.slice(0, 60));
  };
  return { query, tables, indexes, seen };
}

test('the schema installs on MySQL 5.7 and a restart finds it already there', async () => {
  const db = fakeMySql57();
  await migrateMySql(db.query);
  await migrateMySql(db.query); // second start-up: every index already exists
  assert.equal(db.tables.size, 13);
  assert.deepEqual([...db.indexes].sort(), ['board_shares_user', 'boards_owner', 'sessions_user', 'whiteboard_rev']);
  assert.ok(!db.seen.some(s => /CREATE INDEX IF NOT EXISTS/i.test(s)));
  assert.ok(schemaStatements('mariadb').filter(s => s.startsWith('CREATE TABLE')).every(s => /ROW_FORMAT=DYNAMIC/.test(s)), 'long keys fit on any MySQL row-format default');
});

test('other migration errors are not swallowed', async () => {
  const query = async sql => { if (/^CREATE TABLE IF NOT EXISTS boards/i.test(sql)) throw Object.assign(new Error('Access denied'), { errno: 1142 }); };
  await assert.rejects(migrateMySql(query), /Access denied/);
});

test('npm run db-check exercises every query type (self-test on SQLite)', () => {
  const out = execFileSync(process.execPath, ['scripts/db-check.js', '--sqlite'], { encoding: 'utf8', env: { ...process.env, DB_HOST: '' } });
  assert.match(out, /All database checks passed/);
  assert.ok(!/FAIL/.test(out), out);
});
