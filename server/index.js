'use strict';
/**
 * Canborsa OG Program — standalone server.
 * Zero runtime dependencies (Node >= 20). Serves the frontend and a read-only
 * leaderboard API built from the Google Sheet. Google credentials stay here.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const { fetchRows } = require('./source');
const { buildLeaderboard, buildRoster } = require('./parse');

loadDotEnv(path.join(__dirname, '..', '.env'));

const cfg = {
  port: parseInt(process.env.PORT || '8080', 10),
  mode: (process.env.SOURCE_MODE || 'auto').toLowerCase(),
  fileId: process.env.SHEET_FILE_ID || '1kOM6523eLYGQypNDa0kqRe3OhKuKXRPt',
  sheetName: process.env.SHEET_TAB || 'Creator Analytics',
  headerRow: parseInt(process.env.HEADER_ROW || '512', 10),
  apiKey: process.env.GOOGLE_API_KEY || '',
  intervalSec: Math.max(60, parseInt(process.env.SYNC_INTERVAL_SECONDS || '300', 10)),
  syncToken: process.env.SYNC_TOKEN || '',
  staleAfterSec: parseInt(process.env.STALE_AFTER_SECONDS || '1800', 10),
};

const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const CACHE_FILE = path.join(__dirname, '..', 'data', 'cache.json');

// ---------------------------------------------------------------- state
let state = {
  members: [], totals: {}, warnings: [], skipped: 0,
  source: null, syncedAt: null, changedAt: null, lastAttemptAt: null,
  status: 'starting', error: null, hash: null,
};
let payload = { body: Buffer.from('{}'), gz: zlib.gzipSync('{}'), etag: '"0"' };
let syncing = null;

try { // warm start from last good snapshot so a restart never shows an empty board
  const cached = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8'));
  if (cached && Array.isArray(cached.members)) { state = { ...state, ...cached, status: 'cached' }; renderPayload(); }
} catch { /* no cache yet */ }

async function sync(reason = 'schedule') {
  if (syncing) return syncing;
  syncing = (async () => {
    state.lastAttemptAt = new Date().toISOString();
    try {
      const { rows, rosterRows, source } = await fetchRows(cfg);
      if (!rows || rows.length < 1) throw new Error(`No rows found from row ${cfg.headerRow} in "${cfg.sheetName}"`);
      const board = buildLeaderboard(rows, { headerRow: cfg.headerRow });
      const roster = buildRoster(rosterRows, board.members);
      if (board.members.length === 0 && state.members.length > 0) {
        throw new Error('Sheet returned zero members — keeping the previous leaderboard (possible mid-edit or wrong range).');
      }
      const hash = crypto.createHash('sha1').update(JSON.stringify(board.members)).digest('hex');
      if (hash !== state.hash) {
        // movement vs previous snapshot (by X handle, else name)
        const prev = new Map(state.members.map((m) => [m.username || m.name, m.rank]));
        board.members.forEach((m) => {
          const p = prev.get(m.username || m.name);
          m.move = state.members.length && p != null && m.rank != null ? p - m.rank : (state.members.length ? 'new' : 0);
        });
        state.changedAt = new Date().toISOString();
      } else {
        board.members.forEach((m, i) => { m.move = state.members[i] ? state.members[i].move : 0; });
      }
      Object.assign(state, board, { roster, source, hash, syncedAt: new Date().toISOString(), status: 'ok', error: null });
      renderPayload();
      fs.mkdir(path.dirname(CACHE_FILE), { recursive: true }, () =>
        fs.writeFile(CACHE_FILE, JSON.stringify(state), () => {}));
      log(`sync ok (${reason}) via ${source}: ${board.members.length} members, ${board.skipped} skipped` +
        (board.warnings.length ? `, ${board.warnings.length} warning(s)` : ''));
    } catch (err) {
      state.status = state.members.length ? 'stale' : 'error';
      state.error = String(err.message || err);
      renderPayload();
      log(`sync FAILED (${reason}): ${state.error}`);
    } finally { syncing = null; }
  })();
  return syncing;
}

function renderPayload() {
  const out = {
    meta: {
      program: 'Canborsa OG Contributor Program',
      sheet: cfg.sheetName, headerRow: cfg.headerRow, source: state.source,
      syncedAt: state.syncedAt, changedAt: state.changedAt, lastAttemptAt: state.lastAttemptAt,
      status: state.status, error: state.error ? publicError(state.error) : null,
      intervalSec: cfg.intervalSec, warnings: state.warnings, count: state.members.length,
    },
    totals: state.totals,
    members: state.members,
    roster: state.roster || null,
  };
  const body = Buffer.from(JSON.stringify(out));
  payload = { body, gz: zlib.gzipSync(body), etag: '"' + crypto.createHash('sha1').update(body).digest('base64url').slice(0, 20) + '"' };
}

function publicError(msg) { // never leak emails/keys in public error text
  return msg.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[service-account]').replace(/key=[^&\s]+/g, 'key=***').slice(0, 300);
}

// ---------------------------------------------------------------- http
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
};
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Content-Security-Policy': [
    "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline' https://api.fontshare.com",
    "font-src 'self' https://cdn.fontshare.com", "img-src 'self' data: https://unavatar.io",
    "connect-src 'self'", "frame-ancestors 'none'", "base-uri 'self'", "form-action 'none'",
  ].join('; '),
};
if (process.env.NODE_ENV === 'production') SECURITY_HEADERS['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains';

const hits = new Map(); // simple fixed-window rate limit for /api
function limited(ip) {
  const now = Date.now();
  const w = hits.get(ip) || { n: 0, t: now };
  if (now - w.t > 60000) { w.n = 0; w.t = now; }
  w.n++; hits.set(ip, w);
  return w.n > 120;
}
setInterval(() => { const cut = Date.now() - 120000; for (const [k, v] of hits) if (v.t < cut) hits.delete(k); }, 60000).unref();

let lastManualSync = 0;

const server = http.createServer(async (req, res) => {
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.setHeader(k, v);
  const url = new URL(req.url, 'http://x');
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  try {
    if (url.pathname.startsWith('/api/')) {
      if (limited(ip)) return send(res, 429, { error: 'Too many requests' });
      res.setHeader('Access-Control-Allow-Origin', process.env.CORS_ORIGIN || 'null');

      if (url.pathname === '/api/leaderboard' && req.method === 'GET') {
        res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
        res.setHeader('ETag', payload.etag);
        if (req.headers['if-none-match'] === payload.etag) { res.writeHead(304); return res.end(); }
        const gz = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
        res.writeHead(200, { 'Content-Type': MIME['.json'], ...(gz ? { 'Content-Encoding': 'gzip' } : {}), Vary: 'Accept-Encoding' });
        return res.end(gz ? payload.gz : payload.body);
      }
      if (url.pathname === '/api/health' && req.method === 'GET') {
        const age = state.syncedAt ? (Date.now() - Date.parse(state.syncedAt)) / 1000 : null;
        const healthy = state.members.length > 0 && age !== null && age < cfg.staleAfterSec;
        return send(res, healthy ? 200 : 503, { ok: healthy, status: state.status, syncedAt: state.syncedAt, members: state.members.length });
      }
      if (url.pathname === '/api/sync' && req.method === 'POST') {
        const auth = req.headers.authorization || '';
        const ok = cfg.syncToken && auth.length === cfg.syncToken.length + 7 &&
          crypto.timingSafeEqual(Buffer.from(auth), Buffer.from('Bearer ' + cfg.syncToken));
        if (!ok) return send(res, 401, { error: 'Unauthorized' });
        if (Date.now() - lastManualSync < 30000) return send(res, 429, { error: 'Sync recently triggered, try again in 30s' });
        lastManualSync = Date.now();
        await sync('manual');
        return send(res, 200, { status: state.status, syncedAt: state.syncedAt, members: state.members.length, error: state.error });
      }
      return send(res, 404, { error: 'Not found' });
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'Method not allowed' });
    return serveStatic(req, res, url.pathname);
  } catch (e) {
    log('request error: ' + e.message);
    return send(res, 500, { error: 'Internal error' });
  }
});

function send(res, code, obj) {
  res.writeHead(code, { 'Content-Type': MIME['.json'], 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

const staticCache = new Map();
function serveStatic(req, res, pathname) {
  let rel = decodeURIComponent(pathname).replace(/\/+$/, '') || '/index.html';
  let file = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!file.startsWith(PUBLIC_DIR)) return send(res, 400, { error: 'Bad path' });
  if (!path.extname(file) || !fs.existsSync(file)) {
    if (path.extname(file)) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
    file = path.join(PUBLIC_DIR, 'index.html'); // SPA routes: /leaderboard, /stats/x, ...
  }
  const ext = path.extname(file);
  let entry = staticCache.get(file);
  const mtime = fs.statSync(file).mtimeMs;
  if (!entry || entry.mtime !== mtime) {
    const body = fs.readFileSync(file);
    const compressible = /text|javascript|json|svg/.test(MIME[ext] || '');
    entry = { mtime, body, gz: compressible ? zlib.gzipSync(body) : null,
      etag: '"' + crypto.createHash('sha1').update(body).digest('base64url').slice(0, 16) + '"' };
    staticCache.set(file, entry);
  }
  res.setHeader('ETag', entry.etag);
  res.setHeader('Cache-Control', ext === '.html' ? 'no-cache' : 'public, max-age=3600');
  if (req.headers['if-none-match'] === entry.etag) { res.writeHead(304); return res.end(); }
  const gz = entry.gz && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', ...(gz ? { 'Content-Encoding': 'gzip' } : {}), Vary: 'Accept-Encoding' });
  res.end(req.method === 'HEAD' ? undefined : (gz ? entry.gz : entry.body));
}

// ---------------------------------------------------------------- utils
function log(msg) { console.log(`[${new Date().toISOString()}] ${msg}`); }
function loadDotEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^(['"])([\s\S]*)\1$/, '$2');
  }
}

if (require.main === module) {
  server.listen(cfg.port, () => {
    log(`Canborsa OG Program on :${cfg.port} — mode=${cfg.mode}, sheet="${cfg.sheetName}" from row ${cfg.headerRow}, every ${cfg.intervalSec}s`);
    sync('startup');
    setInterval(() => sync('schedule'), cfg.intervalSec * 1000);
  });
  const stop = () => { log('shutting down'); server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 5000).unref(); };
  process.on('SIGTERM', stop); process.on('SIGINT', stop);
}

module.exports = { server, sync, cfg, getState: () => state };
