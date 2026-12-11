// AUS Workspace server: serves the web app and the /api routes from one Node.js
// process (Infomaniak Node.js hosting: build "npm ci", start "npm start").
// Configuration comes from environment variables or a .env file (see .env.example).
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import api, { cleanupExpired } from './api.js';
import { openDatabase } from './db.js';
import { createFileStore } from './files.js';
import { createMailer } from './mail.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const MAX_BODY_BYTES = 21 * 1024 * 1024; // 20 MB attachments + headroom

const STATIC_TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
const isStaticPath = p => p === 'index.html' || p === 'css/style.css' || /^js\/[a-z-]+\.js$/.test(p);

// The app uses inline event handlers (onclick=...), hence 'unsafe-inline' for scripts.
// Everything else is locked to this origin plus the font/icon CDNs.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com",
  "font-src https://fonts.gstatic.com https://cdnjs.cloudflare.com",
  "img-src 'self' data: blob:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

export function loadConfig(env = process.env) {
  const envFile = join(ROOT, '.env');
  if (env === process.env && existsSync(envFile)) process.loadEnvFile(envFile);
  const config = { ...env };
  config.PORT = Number(env.PORT || 3000);
  config.DATA_DIR = resolve(ROOT, env.DATA_DIR || 'data');
  config.FILES_DIR = resolve(ROOT, env.FILES_DIR || join(config.DATA_DIR, 'files'));
  if (!config.DB_HOST) config.SQLITE_FILE = env.SQLITE_FILE || join(config.DATA_DIR, 'aus-workspace.sqlite');
  // APP_URLS (allowed auth redirect targets) defaults to PUBLIC_URL.
  config.APP_URLS = env.APP_URLS || env.PUBLIC_URL || `http://localhost:${config.PORT}`;
  config.PUBLIC_URL = (env.PUBLIC_URL || config.APP_URLS.split(',')[0]).replace(/\/+$/, '');
  if (config.NODE_ENV === 'production') {
    if (!env.PUBLIC_URL?.startsWith('https://')) throw new Error('PUBLIC_URL must be set to the https:// address of the app in production');
    if (!config.DB_HOST) throw new Error('DB_HOST (MariaDB) must be set in production');
  }
  return config;
}

/** Client IP for rate limiting. Behind Infomaniak's proxy, the proxy appends the real
 *  address as the LAST X-Forwarded-For entry; earlier entries are client-controlled. */
function clientIp(req, config) {
  if (config.TRUST_PROXY === 'true') {
    const forwarded = String(req.headers['x-forwarded-for'] || '').split(',').map(s => s.trim()).filter(Boolean);
    if (forwarded.length) return forwarded[forwarded.length - 1];
  }
  return req.socket.remoteAddress || 'unknown';
}

function limitedBody(req) {
  let seen = 0;
  const source = Readable.toWeb(req);
  return source.pipeThrough(new TransformStream({
    transform(chunk, controller) {
      seen += chunk.byteLength;
      if (seen > MAX_BODY_BYTES) controller.error(new Error('request body too large'));
      else controller.enqueue(chunk);
    },
  }));
}

async function sendResponse(res, response) {
  const headers = {};
  response.headers.forEach((value, key) => { headers[key] = value; });
  res.writeHead(response.status, headers);
  if (response.body) res.end(Buffer.from(await response.arrayBuffer()));
  else res.end();
}

export async function createAppServer(config, { db, files, mailer, log = console } = {}) {
  db ||= await (async () => {
    if (!config.DB_HOST) await mkdir(config.DATA_DIR, { recursive: true });
    return openDatabase(config);
  })();
  await db.migrate();
  files ||= createFileStore(config.FILES_DIR);
  mailer ||= await createMailer(config, log);
  const env = { ...config, DB: db, FILES: files, MAILER: mailer };
  const secure = config.PUBLIC_URL.startsWith('https://');

  const server = createServer(async (req, res) => {
    try {
      // The request URL is built on the configured public origin, never on the Host
      // header, so links in emails and OAuth redirects cannot be poisoned.
      const url = new URL(req.url || '/', config.PUBLIC_URL);
      if (secure) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Referrer-Policy', 'no-referrer');

      if (url.pathname.startsWith('/api/')) {
        if (Number(req.headers['content-length'] || 0) > MAX_BODY_BYTES) {
          res.writeHead(413, { 'Content-Type': 'application/json' });
          return res.end('{"error":"request body too large"}');
        }
        const hasBody = !['GET', 'HEAD'].includes(req.method);
        const request = new Request(url, {
          method: req.method,
          headers: Object.entries(req.headers).flatMap(([k, v]) => (Array.isArray(v) ? v.map(x => [k, x]) : [[k, String(v)]])),
          body: hasBody ? limitedBody(req) : undefined,
          duplex: hasBody ? 'half' : undefined,
        });
        return await sendResponse(res, await api.fetch(request, env, { clientIp: clientIp(req, config) }));
      }

      if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405, { Allow: 'GET, HEAD' }); return res.end(); }
      const relative = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname).replace(/^\/+/, '');
      if (!isStaticPath(relative)) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Not found'); }
      const body = await readFile(join(ROOT, relative));
      res.writeHead(200, {
        'Content-Type': STATIC_TYPES[relative.slice(relative.lastIndexOf('.'))] || 'application/octet-stream',
        'Cache-Control': relative === 'index.html' ? 'no-cache' : 'public, max-age=300',
        'Content-Security-Policy': CSP,
        'X-Frame-Options': 'DENY',
        'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
      });
      res.end(req.method === 'HEAD' ? undefined : body);
    } catch (error) {
      log.error('[server]', error.message);
      if (!res.headersSent) res.writeHead(error.message === 'request body too large' ? 413 : 500, { 'Content-Type': 'application/json' });
      res.end('{"error":"server error"}');
    }
  });
  server.requestTimeout = 120_000;
  server.headersTimeout = 30_000;

  const cleanup = setInterval(() => cleanupExpired(env).catch(e => log.error('[cleanup]', e.message)), 60 * 60 * 1000);
  cleanup.unref();
  server.on('close', () => { clearInterval(cleanup); db.close().catch(() => {}); });
  return { server, env };
}

// Started directly: `node server/index.js` (npm start / npm run dev).
if (process.argv[1] && resolve(process.argv[1]) === resolve(ROOT, 'server/index.js')) {
  const config = loadConfig();
  const { server } = await createAppServer(config);
  server.listen(config.PORT, config.HOST || '0.0.0.0', () => {
    console.log(`AUS Workspace listening on port ${config.PORT} (${config.DB_HOST ? 'MariaDB' : 'SQLite ' + config.SQLITE_FILE})`);
  });
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)));
}
