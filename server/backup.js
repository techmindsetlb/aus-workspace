// Backups: every table to one gzipped JSON file, attachments mirrored next to it.
// Used by scripts/backup.js and scripts/restore.js (npm run backup / restore).
import { copyFile, mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { schemaStatements } from './db.js';

export function tableNames() {
  return schemaStatements('sqlite')
    .map(s => s.match(/^CREATE TABLE IF NOT EXISTS (\w+)/i)?.[1])
    .filter(Boolean);
}

// Volatile tables are not worth restoring (they expire within minutes or hours).
const SKIP = new Set(['rate_limits', 'oauth_states']);

async function copyTree(from, to) {
  let copied = 0;
  let entries;
  try { entries = await readdir(from, { withFileTypes: true }); } catch (e) { if (e.code === 'ENOENT') return 0; throw e; }
  await mkdir(to, { recursive: true });
  for (const entry of entries) {
    const src = join(from, entry.name), dst = join(to, entry.name);
    if (entry.isDirectory()) { copied += await copyTree(src, dst); continue; }
    if (entry.name.endsWith('.tmp')) continue;
    // Attachments never change once uploaded under an id: copy only what is missing or different in size.
    const existing = await stat(dst).catch(() => null);
    const source = await stat(src);
    if (!existing || existing.size !== source.size) { await copyFile(src, dst); copied++; }
  }
  return copied;
}

export async function backupDatabase(db, { backupDir, filesDir, keep = 14, now = new Date() }) {
  await mkdir(backupDir, { recursive: true });
  const tables = {};
  for (const name of tableNames()) {
    if (SKIP.has(name)) continue;
    tables[name] = (await db.prepare(`SELECT * FROM ${name}`).all()).results;
  }
  const stamp = now.toISOString().replace(/[:.]/g, '-');
  const file = join(backupDir, `aus-backup-${stamp}.json.gz`);
  await writeFile(file, gzipSync(JSON.stringify({ format: 'aus-workspace-backup', version: 1, createdAt: now.toISOString(), tables })));
  const filesCopied = filesDir ? await copyTree(filesDir, join(backupDir, 'files')) : 0;

  const dumps = (await readdir(backupDir)).filter(f => /^aus-backup-.*\.json\.gz$/.test(f)).sort();
  for (const old of dumps.slice(0, Math.max(0, dumps.length - keep))) await rm(join(backupDir, old));
  const rows = Object.values(tables).reduce((n, t) => n + t.length, 0);
  return { file, rows, filesCopied };
}

export async function restoreDatabase(db, { file, filesDir, backupFilesDir, force = false }) {
  const dump = JSON.parse(gunzipSync(await readFile(file)).toString('utf8'));
  if (dump.format !== 'aus-workspace-backup') throw new Error('not an AUS Workspace backup file');
  const existing = await db.prepare('SELECT COUNT(*) AS n FROM users').first();
  if (Number(existing?.n) > 0 && !force) throw new Error('the database already has users; pass --force to replace its contents');
  const known = new Set(tableNames());
  let rows = 0;
  for (const [name, list] of Object.entries(dump.tables)) {
    if (!known.has(name)) throw new Error(`unknown table in backup: ${name}`);
    await db.prepare(`DELETE FROM ${name}`).run();
    for (const row of list) {
      const cols = Object.keys(row);
      if (cols.some(c => !/^[a-z_]+$/.test(c))) throw new Error(`invalid column in backup: ${name}`);
      await db.prepare(`INSERT INTO ${name} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`)
        .bind(...cols.map(c => row[c])).run();
      rows++;
    }
  }
  const filesCopied = backupFilesDir && filesDir ? await copyTree(backupFilesDir, filesDir) : 0;
  return { rows, filesCopied, createdAt: dump.createdAt };
}
