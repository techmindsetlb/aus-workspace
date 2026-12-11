// Loads the frontend scripts the way the browser does (classic scripts, in the
// order index.html lists them, sharing one global scope) inside a stubbed DOM.
// Catches load-order mistakes and inline handlers that point at missing functions.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { loadFrontend, indexHtml as html, scriptPaths as scripts } from './helpers/frontend.js';

test('index.html loads at least one local script', () => {
  assert.ok(scripts.length > 0);
});

test('frontend scripts load in order without errors', () => {
  const { listeners } = loadFrontend();
  assert.ok(listeners.includes('DOMContentLoaded'), 'boot listener registered');
});

test('every inline handler refers to a defined global function', () => {
  const { context } = loadFrontend();
  const sources = [html, ...scripts.map(s => readFileSync(s, 'utf8'))].join('\n');
  const names = new Set();
  for (const m of sources.matchAll(/\bon[a-z]+="([^"]*)"/g)) {
    // Calls at the start of the handler or after ; && || ( — skip methods like event.stopPropagation()
    for (const call of m[1].matchAll(/(?:^|[;&|(!\s])([A-Za-z_$][\w$]*)\s*\(/g)) names.add(call[1]);
  }
  const builtins = new Set(['if', 'return', 'confirm', 'alert', 'parseInt', 'Number', 'String', 'encodeURIComponent', 'decodeURIComponent']);
  const checked = [...names].filter(n => !builtins.has(n));
  assert.ok(checked.length > 50, `found only ${checked.length} handler functions — is the scan broken?`);
  const missing = checked.filter(n => vm.runInContext(`typeof ${n}`, context) !== 'function');
  assert.deepEqual(missing, []);
});
