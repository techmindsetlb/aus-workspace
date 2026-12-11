// npm run backup — dump the database and mirror attachments into BACKUP_DIR.
// Schedule it nightly (Infomaniak manager > Cron jobs): cd <app folder> && npm run backup
import { join } from 'node:path';
import { loadConfig } from '../server/index.js';
import { openDatabase } from '../server/db.js';
import { backupDatabase } from '../server/backup.js';

const config = loadConfig();
const db = await openDatabase(config);
try {
  const result = await backupDatabase(db, {
    backupDir: config.BACKUP_DIR || join(config.DATA_DIR, 'backups'),
    filesDir: config.FILES_DIR,
    keep: Number(config.BACKUP_KEEP || 14),
  });
  console.log(`backup written: ${result.file} (${result.rows} rows, ${result.filesCopied} new attachment files)`);
} finally {
  await db.close();
}
