#!/usr/bin/env node
'use strict';
/** Builds dist/preview.html — a single self-contained file with demo data, for design review. */
const fs = require('fs');
const path = require('path');
const { buildLeaderboard } = require('../server/parse');
const root = path.join(__dirname, '..');
const pub = (f) => fs.readFileSync(path.join(root, 'public', f), 'utf8');
// Usage: node scripts/build-preview.js [path/to/workbook.xlsx]   (no path = invented demo data)
const xlsxPath = process.argv[2];
const rows = xlsxPath
  ? require('../server/source').rowsFromXlsx(fs.readFileSync(xlsxPath), { sheetName: 'Creator Analytics', headerRow: 512 })
  : JSON.parse(fs.readFileSync(path.join(root, 'data', 'sample.json'), 'utf8')).rows;
const board = buildLeaderboard(rows, { headerRow: 512 });
const moves = [0, 1, -1, 2, 0, 'new', -2, 0, 3, -1];
board.members.forEach((m, i) => { m.move = xlsxPath ? 0 : moves[i % moves.length]; });
const data = { meta: { source: xlsxPath ? 'snapshot' : 'demo', status: 'ok', syncedAt: new Date().toISOString(), intervalSec: 300, warnings: [], count: board.members.length }, totals: board.totals, members: board.members };
const logo = 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(root, 'public/assets/logo.svg')).toString('base64');
let html = pub('index.html')
  .replace('<link rel="stylesheet" href="/styles.css">', `<style>${pub('styles.css')}</style>`)
  .replace('<script src="/config.js"></script>', `<script>${pub('config.js')}</script>`)
  .replace('<script src="/app.js"></script>', `<script>window.__OG_HASH__=true;window.__OG_DATA__=${JSON.stringify(data).replace(/</g, '\\u003c')};</script><script>${pub('app.js').replace(/\/assets\/logo\.svg/g, logo)}</script>`)
  .replace(/\/assets\/(logo|favicon)\.svg/g, logo);
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist', 'preview.html'), html);
console.log('wrote dist/preview.html', (html.length / 1024).toFixed(0) + ' KB');
