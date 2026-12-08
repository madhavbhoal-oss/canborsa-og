#!/usr/bin/env node
'use strict';
/**
 * Verifies the live connection and prints what the website will show.
 * Usage: node scripts/check-sheet.js        (reads .env / environment)
 * Compare the printed ranks/points against the Creator Analytics tab.
 */
const path = require('path');
const fs = require('fs');
const envFile = path.join(__dirname, '..', '.env');
if (fs.existsSync(envFile)) for (const l of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
  const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/); if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^(['"])([\s\S]*)\1$/, '$2');
}
const { fetchRows } = require('../server/source');
const { buildLeaderboard } = require('../server/parse');
const cfg = {
  mode: (process.env.SOURCE_MODE || 'auto').toLowerCase(),
  fileId: process.env.SHEET_FILE_ID || '1kOM6523eLYGQypNDa0kqRe3OhKuKXRPt',
  sheetName: process.env.SHEET_TAB || 'Creator Analytics',
  headerRow: parseInt(process.env.HEADER_ROW || '512', 10),
  apiKey: process.env.GOOGLE_API_KEY || '',
};
(async () => {
  console.log(`Reading "${cfg.sheetName}" from row ${cfg.headerRow} (mode=${cfg.mode})…`);
  const { rows, source } = await fetchRows(cfg);
  const b = buildLeaderboard(rows, { headerRow: cfg.headerRow });
  console.log(`Source: ${source}`);
  console.log(`Header row: ${JSON.stringify(rows[0])}`);
  console.log(b.warnings.length ? 'WARNINGS:\n  - ' + b.warnings.join('\n  - ') : 'Headers: OK (all 13 columns match)');
  console.log(`Members: ${b.members.length}   Skipped placeholder rows: ${b.skipped}`);
  console.table(b.members.slice(0, 15).map((m) => ({ row: m.row, rank: m.rank, member: m.name, x: m.username, points: m.points, weight: m.weightDisplay })));
  console.log('Totals:', b.totals);
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
