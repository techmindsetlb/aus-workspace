// Runs the frontend scripts the way the browser does (classic scripts, in the
// order index.html lists them, sharing one global scope) inside a stubbed DOM.
// Each call is an independent "device" with its own localStorage.
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

export const indexHtml = readFileSync('index.html', 'utf8');
export const scriptPaths = [...indexHtml.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
const sources = scriptPaths.map(src => [src, readFileSync(src, 'utf8')]);

// A do-anything stub: every property is another stub, every call returns a stub.
export function makeStub() {
  const stub = new Proxy(function () {}, {
    get(target, key) {
      if (key === Symbol.toPrimitive) return () => '';
      if (key === Symbol.iterator) return function* () {};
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

export function loadFrontend({ fetch, storage = new Map(), session = new Map() } = {}) {
  const stub = makeStub();
  const listeners = [];
  const context = {
    console: { ...console, warn: () => {} }, // the app logs expected sync failures with console.warn
    URL, URLSearchParams, TextEncoder, TextDecoder, Blob: stub, FileReader: stub, crypto: globalThis.crypto,
    sessionStorage: {
      getItem: k => (session.has(k) ? session.get(k) : null),
      setItem: (k, v) => session.set(k, String(v)),
      removeItem: k => session.delete(k),
    },
    setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {},
    requestAnimationFrame: () => 0, cancelAnimationFrame: () => {},
    fetch: fetch || (async () => ({ ok: false, status: 0, json: async () => ({}) })),
    localStorage: {
      getItem: k => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: k => storage.delete(k),
    },
    location: { hash: '', origin: 'http://localhost', href: 'http://localhost/', pathname: '/' },
    navigator: { userAgent: 'node', platform: 'node' },
    indexedDB: stub, Notification: stub, matchMedia: () => stub,
    document: new Proxy({}, {
      get(target, key) {
        if (key === 'addEventListener') return type => listeners.push(type);
        return stub;
      },
    }),
  };
  context.window = context;
  vm.createContext(context);
  for (const [filename, code] of sources) new vm.Script(code, { filename }).runInContext(context);
  return {
    context,
    listeners,
    storage,
    /** Evaluate an expression in the app's global scope (sees top-level let/const). */
    run: code => vm.runInContext(code, context),
  };
}
