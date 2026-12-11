// Syntax-check every frontend script and the worker (npm run check).
import { readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const files = [...readdirSync('js').filter(f => f.endsWith('.js')).map(f => 'js/' + f), 'worker/index.js'];
for (const file of files) execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
console.log(`syntax ok: ${files.length} files`);
