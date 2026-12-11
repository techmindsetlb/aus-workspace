// Database access for the API, with one small interface for both engines:
//   db.prepare(sql).bind(...args).first() / .all() -> { results } / .run() -> { changes }
// Production uses MariaDB or MySQL 5.7+ (Infomaniak); local development and tests use SQLite.
//
// SQL is written once. The only dialect difference the API uses is the upsert:
// queries are written as SQLite's  ON CONFLICT (...) DO UPDATE SET x = excluded.x
// and the MariaDB adapter rewrites them to  ON DUPLICATE KEY UPDATE x = VALUES(x).
import { readFileSync } from 'node:fs';

const SCHEMA_URL = new URL('./schema.sql', import.meta.url);

export function toMariaDbSql(sql) {
  return sql
    .replace(/ON CONFLICT\s*\([^)]*\)\s*DO UPDATE SET/gi, 'ON DUPLICATE KEY UPDATE')
    .replace(/\bexcluded\.(\w+)/g, 'VALUES($1)');
}

export function schemaStatements(dialect) {
  let sql = readFileSync(SCHEMA_URL, 'utf8').replace(/--.*$/gm, '');
  if (dialect === 'sqlite') sql = sql.replace(/\)\s*ENGINE=[^;]*;/g, ');');
  return sql.split(';').map(s => s.trim()).filter(Boolean);
}

function statement(exec, sql) {
  let args = [];
  return {
    bind(...values) { args = values; return this; },
    first() { return exec('first', sql, args); },
    all() { return exec('all', sql, args); },
    run() { return exec('run', sql, args); },
  };
}

export async function openSqlite(file = ':memory:') {
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');
  const exec = async (kind, sql, args) => {
    const st = db.prepare(sql);
    if (kind === 'first') return st.get(...args) ?? null;
    if (kind === 'all') return { results: st.all(...args) };
    const r = st.run(...args);
    return { success: true, changes: Number(r.changes) };
  };
  return {
    dialect: 'sqlite',
    raw: db,
    prepare: sql => statement(exec, sql),
    async migrate() { for (const s of schemaStatements('sqlite')) db.exec(s); },
    async close() { db.close(); },
  };
}

// MySQL 5.7 has no CREATE INDEX IF NOT EXISTS (MariaDB does), so indexes are created
// plainly and an "index already exists" error (1061, ER_DUP_KEYNAME) is ignored.
// This works on both servers.
export async function migrateMySql(query) {
  for (const s of schemaStatements('mariadb')) {
    const plain = s.replace(/^CREATE INDEX IF NOT EXISTS/i, 'CREATE INDEX');
    try {
      await query(plain);
    } catch (e) {
      if (plain !== s && e && e.errno === 1061) continue;
      throw e;
    }
  }
}

export async function openMariaDb({ host, port = 3306, user, password, database, ssl }) {
  const mysql = (await import('mysql2/promise')).default;
  const pool = mysql.createPool({
    host, port: Number(port), user, password, database,
    charset: 'utf8mb4',
    connectionLimit: 10,
    supportBigNumbers: true,   // BIGINT ms timestamps come back as numbers
    bigNumberStrings: false,
    multipleStatements: false, // one statement per query: no stacked-query injection
    ssl: ssl ? {} : undefined,
  });
  const exec = async (kind, sql, args) => {
    const [rows] = await pool.query(toMariaDbSql(sql), args); // client-side escaping of ? placeholders
    if (kind === 'first') return rows[0] ? { ...rows[0] } : null;
    if (kind === 'all') return { results: rows.map(r => ({ ...r })) };
    return { success: true, changes: rows.affectedRows };
  };
  return {
    dialect: 'mariadb',
    pool,
    prepare: sql => statement(exec, sql),
    async migrate() { await migrateMySql(sql => pool.query(sql)); },
    async close() { await pool.end(); },
  };
}

/** Open the database described by the server config (MariaDB if DB_HOST is set). */
export async function openDatabase(config) {
  if (config.DB_HOST) {
    return openMariaDb({
      host: config.DB_HOST, port: config.DB_PORT || 3306,
      user: config.DB_USER, password: config.DB_PASSWORD, database: config.DB_NAME,
      ssl: config.DB_SSL === 'true',
    });
  }
  return openSqlite(config.SQLITE_FILE || ':memory:');
}
