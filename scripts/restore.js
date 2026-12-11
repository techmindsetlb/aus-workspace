// npm run restore -- <backup .json.gz file> [--force]
// Restores the database and attachments from a backup made by npm run backup.
// Stop the app first. --force replaces a database that already has users.
import { dirname, join, resolve } from 'node:path';
import { loadConfig } from '../server/index.js';
import { openDatabase } from '../server/db.js';
import { restoreDatabase } from '../server/backup.js';

const args = process.argv.slice(2);
const file = args.find(a => !a.startsWith('--'));
if (!file) { console.error('usage: npm run restore -- <backup file> [--force]'); process.exit(1); }
const config = loadConfig();
const db = await openDatabase(config);
try {
  await db.migrate();
  const result = await restoreDatabase(db, {
    file: resolve(file),
    filesDir: config.FILES_DIR,
    backupFilesDir: join(dirname(resolve(file)), 'files'),
    force: args.includes('--force'),
  });
  console.log(`restored ${result.rows} rows and ${result.filesCopied} attachment files from the backup of ${result.createdAt}`);
} finally {
  await db.close();
}
