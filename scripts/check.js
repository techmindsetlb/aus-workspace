// Syntax-check every frontend script, the server and the scripts (npm run check).
import { readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const dirs = ['js', 'server', 'scripts'];
const files = dirs.flatMap(d => readdirSync(d).filter(f => f.endsWith('.js')).map(f => `${d}/${f}`));
for (const file of files) execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
console.log(`syntax ok: ${files.length} files`);
