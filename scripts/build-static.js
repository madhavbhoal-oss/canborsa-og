#!/usr/bin/env node
'use strict';
/**
 * Free hosting mode (GitHub Actions + GitHub Pages, no server, no Google Cloud).
 *
 * Reads the sheet, builds the leaderboard and writes a static site to dist-static/
 * (index.html + data.json). Run by .github/workflows/sync.yml every 5 minutes.
 *
 * Source: if GOOGLE_SERVICE_ACCOUNT_BASE64 is set it is used; otherwise the file is
 * downloaded through its public "Anyone with the link" share — no Google Cloud needed.
 *
 * Writes `changed=true|false` to $GITHUB_OUTPUT so the workflow only redeploys when
 * the leaderboard actually changed (or when code was pushed / run manually).
 * If the sheet can't be read, the script exits 1 and nothing is deployed, so the
 * live site keeps showing the last good leaderboard.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { fetchRows } = require('../server/source');
const { buildLeaderboard, buildRoster } = require('../server/parse');

const root = path.join(__dirname, '..');
const out = path.join(root, 'dist-static');
const env = process.env;

const hasSA = !!(env.GOOGLE_SERVICE_ACCOUNT_BASE64 || env.GOOGLE_SERVICE_ACCOUNT_JSON);
const cfg = {
  mode: (env.SOURCE_MODE || (hasSA ? 'auto' : 'public')).toLowerCase(),
  fileId: env.SHEET_FILE_ID || '1kOM6523eLYGQypNDa0kqRe3OhKuKXRPt',
  sheetName: env.SHEET_TAB || 'Creator Analytics',
  headerRow: parseInt(env.HEADER_ROW || '512', 10),
  apiKey: env.GOOGLE_API_KEY || '',
};

function siteUrl() {
  if (env.SITE_URL) return env.SITE_URL.replace(/\/?$/, '/');
  const repo = env.GITHUB_REPOSITORY; // owner/name
  if (!repo) return null;
  const [owner, name] = repo.split('/');
  return name.toLowerCase() === `${owner.toLowerCase()}.github.io` ? `https://${owner}.github.io/` : `https://${owner}.github.io/${name}/`;
}

async function previous() {
  const base = siteUrl();
  if (!base || cfg.mode === 'demo') return null;
  try {
    const res = await fetch(base + 'data.json', { cache: 'no-store' });
    return res.ok ? await res.json() : null;
  } catch { return null; }
}

const strip = (ms) => JSON.stringify(ms.map(({ move, ...m }) => m));

function setOutput(k, v) {
  if (env.GITHUB_OUTPUT) fs.appendFileSync(env.GITHUB_OUTPUT, `${k}=${v}\n`);
}

(async () => {
  console.log(`Reading "${cfg.sheetName}" from row ${cfg.headerRow} (mode=${cfg.mode})`);
  const { rows, rosterRows, source } = await fetchRows(cfg);
  const board = buildLeaderboard(rows, { headerRow: cfg.headerRow });
  if (board.members.length === 0) throw new Error('Sheet returned zero members — not deploying (keeping the live leaderboard).');
  board.warnings.forEach((w) => console.warn('WARNING:', w));
  console.log(`members=${board.members.length} excluded=${JSON.stringify(board.excluded)}`);

  const prev = await previous();
  const prevMembers = (prev && prev.members) || [];
  const roster = buildRoster(rosterRows, board.members);
  const dataChanged = !prev || strip(prevMembers) !== strip(board.members) || JSON.stringify(prev.roster || null) !== JSON.stringify(roster);
  const prevRank = new Map(prevMembers.map((m) => [m.username || m.name, m.rank]));
  board.members.forEach((m, i) => {
    if (!dataChanged) { m.move = prevMembers[i] ? prevMembers[i].move : 0; return; }
    const p = prevRank.get(m.username || m.name);
    m.move = !prevMembers.length ? 0 : p == null ? 'new' : (m.rank != null ? p - m.rank : 0);
  });

  const now = new Date().toISOString();
  const data = {
    meta: {
      program: 'Canborsa OG Contributor Program', mode: 'static', source,
      sheet: cfg.sheetName, headerRow: cfg.headerRow,
      syncedAt: dataChanged ? now : (prev.meta.syncedAt || now), // = when the data last changed
      status: 'ok', error: null, intervalSec: 300, warnings: board.warnings, count: board.members.length,
    },
    totals: board.totals,
    members: board.members,
    roster,
  };

  // ---- assemble static site
  fs.rmSync(out, { recursive: true, force: true });
  fs.cpSync(path.join(root, 'public'), out, { recursive: true });
  const csp = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://api.fontshare.com; font-src 'self' https://cdn.fontshare.com; img-src 'self' data: https://unavatar.io; connect-src 'self'; base-uri 'self'; form-action 'none'";
  let html = fs.readFileSync(path.join(out, 'index.html'), 'utf8')
    .replace(/(href|src)="\/(?!\/)/g, '$1="') // relative asset paths (works on github.io/<repo>/ and custom domains)
    .replace('<meta charset="utf-8">', `<meta charset="utf-8">\n  <meta http-equiv="Content-Security-Policy" content="${csp}">`)
    .replace('<script src="config.js"></script>', '<script src="static.js"></script>\n  <script src="config.js"></script>');
  // cache-busting: browsers/CDN cache JS/CSS for ~10 min on GitHub Pages; a content hash forces fresh files after each deploy
  const ver = crypto.createHash('sha1').update(['app.js', 'styles.css', 'config.js'].map((f) => fs.readFileSync(path.join(out, f))).join('')).digest('hex').slice(0, 10);
  html = html.replace(/(src|href)="(app\.js|styles\.css|config\.js|static\.js)"/g, `$1="$2?v=${ver}"`);
  fs.writeFileSync(path.join(out, 'index.html'), html);
  fs.writeFileSync(path.join(out, '404.html'), html);
  fs.writeFileSync(path.join(out, 'static.js'), "window.__OG_HASH__=true;window.__OG_DATA_URL__='data.json';\n");
  const appJs = fs.readFileSync(path.join(out, 'app.js'), 'utf8').replace(/\/assets\//g, 'assets/');
  fs.writeFileSync(path.join(out, 'app.js'), appJs);
  fs.writeFileSync(path.join(out, 'data.json'), JSON.stringify(data));
  fs.writeFileSync(path.join(out, '.nojekyll'), '');
  if (env.CUSTOM_DOMAIN) fs.writeFileSync(path.join(out, 'CNAME'), env.CUSTOM_DOMAIN.trim() + '\n');

  const forced = ['push', 'workflow_dispatch'].includes(env.GITHUB_EVENT_NAME || '');
  const changed = dataChanged || forced || !env.GITHUB_ACTIONS;
  setOutput('changed', String(changed));
  console.log(`data ${dataChanged ? 'CHANGED' : 'unchanged'}; deploy=${changed}; hash=${crypto.createHash('sha1').update(strip(board.members)).digest('hex').slice(0, 10)}`);
})().catch((e) => { console.error('SYNC FAILED:', e.message); process.exit(1); });
