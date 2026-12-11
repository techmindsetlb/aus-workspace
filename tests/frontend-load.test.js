// Loads the frontend scripts the way the browser does (classic scripts, in the
// order index.html lists them, sharing one global scope) inside a stubbed DOM.
// Catches load-order mistakes and inline handlers that point at missing functions.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);

// A do-anything stub: every property is another stub, every call returns a stub.
function makeStub() {
  const stub = new Proxy(function () {}, {
    get(target, key) {
      if (key === Symbol.toPrimitive) return () => '';
      if (key === 'then') return undefined; // not a thenable
      if (key === 'length') return 0;
      return stub;
    },
    set() { return true; },
    apply() { return stub; },
    construct() { return stub; },
  });
  return stub;
}

function loadFrontend() {
  const stub = makeStub();
  const store = new Map();
  const listeners = [];
  const context = {
    console,
    URL, URLSearchParams, TextEncoder, TextDecoder, Blob: stub, FileReader: stub,
    setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {},
    requestAnimationFrame: () => 0, cancelAnimationFrame: () => {},
    fetch: async () => ({ ok: false, status: 0, json: async () => ({}) }),
    localStorage: {
      getItem: k => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: k => store.delete(k),
    },
    location: { hash: '', origin: 'http://localhost', href: 'http://localhost/', pathname: '/' },
    navigator: { userAgent: 'node', platform: 'node' },
    indexedDB: stub, Notification: stub, matchMedia: () => stub,
    document: new Proxy({}, {
      get(target, key) {
        if (key === 'addEventListener') return (type, fn) => listeners.push(type);
        return stub;
      },
    }),
  };
  context.window = context;
  vm.createContext(context);
  for (const src of scripts) {
    new vm.Script(readFileSync(src, 'utf8'), { filename: src }).runInContext(context);
  }
  return { context, listeners };
}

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
