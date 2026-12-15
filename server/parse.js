'use strict';
/**
 * Turns raw sheet rows (header row + member rows) into a clean leaderboard.
 * Ranks, points and weights are taken exactly as the sheet calculated them —
 * nothing is re-scored here.
 */

const COLUMNS = [
  { key: 'rank', header: 'Rank', type: 'int' },
  { key: 'name', header: 'OG Member', type: 'text' },
  { key: 'username', header: 'X Username', type: 'handle' },
  { key: 'posts', header: 'Total Posts', type: 'num' },
  { key: 'views', header: 'Total Views', type: 'num' },
  { key: 'likes', header: 'Total Likes', type: 'num' },
  { key: 'video', header: 'Video Content', type: 'num' },
  { key: 'quoteRt', header: 'Quote RT', type: 'num' },
  { key: 'spaces', header: 'X Spaces', type: 'num' },
  { key: 'points', header: 'Total Points', type: 'num' },
  { key: 'weight', header: 'Contribution Weight', type: 'pct' },
  { key: 'replies', header: 'Total Replies', type: 'num' },
  { key: 'bookmarks', header: 'Total Bookmarks', type: 'num' },
];

const PLACEHOLDERS = new Set([
  '', '-', '—', '–', 'n/a', 'na', 'none', 'null', 'tbd', 'tba', '0', '#n/a',
  '#ref!', '#value!', '#name?', '#div/0!', '#error!', '#num!', '#null!',
  'og member', 'x username', 'username', 'member', 'name', '@',
]);

const norm = (s) => String(s ?? '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');

function isPlaceholder(v) {
  return PLACEHOLDERS.has(String(v ?? '').trim().toLowerCase());
}

function toNumber(raw) {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  let s = String(raw).trim();
  if (!s || s.startsWith('#')) return null;
  s = s.replace(/[,\s$]/g, '');
  const mult = { k: 1e3, m: 1e6, b: 1e9 }[s.slice(-1).toLowerCase()];
  if (mult) s = s.slice(0, -1);
  if (s.endsWith('%')) s = s.slice(0, -1);
  const n = Number(s);
  return Number.isFinite(n) ? n * (mult || 1) : null;
}

function toHandle(raw) {
  let s = String(raw ?? '').trim();
  if (!s) return '';
  s = s.replace(/^https?:\/\/(www\.)?(x|twitter)\.com\//i, '').split(/[/?#]/)[0];
  s = s.replace(/^@+/, '');
  return /^[A-Za-z0-9_]{1,30}$/.test(s) ? s : '';
}

function checkHeaders(headerRow) {
  const warnings = [];
  COLUMNS.forEach((c, i) => {
    const got = headerRow ? headerRow[i] : undefined;
    if (norm(got) !== norm(c.header)) {
      warnings.push(`Column ${String.fromCharCode(65 + i)}: expected "${c.header}", found "${got ?? ''}"`);
    }
  });
  return warnings;
}

/**
 * @param {Array<Array<any>>} rows  rows starting at the header row (row 512)
 * @param {object} opts { headerRow: number }
 */
function buildLeaderboard(rows, { headerRow = 512 } = {}) {
  const [header, ...data] = rows;
  const warnings = checkHeaders(header);
  const members = [];
  const seen = new Set();
  let skipped = 0, inactive = 0, duplicates = 0;

  data.forEach((r, idx) => {
    const sheetRow = headerRow + 1 + idx;
    const cells = r || [];
    const name = String(cells[1] ?? '').trim();
    const handle = toHandle(cells[2]);
    // Exclude empty / placeholder entries: need a real name or a real handle.
    if ((isPlaceholder(name) || !name) && !handle) { skipped++; return; }
    if (isPlaceholder(name) && isPlaceholder(cells[2])) { skipped++; return; }

    const m = { row: sheetRow };
    COLUMNS.forEach((c, i) => {
      const raw = cells[i];
      if (c.type === 'text') m[c.key] = name || (handle ? '@' + handle : '');
      else if (c.type === 'handle') m[c.key] = handle;
      else if (c.type === 'int') { const n = toNumber(raw); m[c.key] = n === null ? null : Math.round(n); }
      else if (c.type === 'pct') {
        const s = String(raw ?? '').trim();
        const n = toNumber(s);
        m.weight = n;
        m.weightDisplay = s === '' ? '' : (s.endsWith('%') ? s : (n === null ? s : String(n)));
      } else m[c.key] = toNumber(raw) ?? 0;
    });
    // No activity at all: the sheet's own Sort Key marks these as unranked (-1).
    const activity = ['posts', 'views', 'likes', 'video', 'quoteRt', 'spaces', 'points', 'replies', 'bookmarks']
      .reduce((s, k) => s + Math.abs(m[k] || 0), 0);
    if (activity === 0) { inactive++; return; }
    // Same member listed twice: when several sort keys tie, LARGE/MATCH can return the
    // same person repeatedly. Keep the first (highest-ranked) entry only.
    const id = (m.username || m.name).toLowerCase();
    if (seen.has(id)) { duplicates++; return; }
    seen.add(id);
    members.push(m);
  });

  // Preserve the sheet's own ranking. Members without a rank keep sheet order after ranked ones.
  members.sort((a, b) => {
    if (a.rank !== null && b.rank !== null) return a.rank - b.rank || a.row - b.row;
    if (a.rank !== null) return -1;
    if (b.rank !== null) return 1;
    return a.row - b.row;
  });
  const missingRank = members.filter((m) => m.rank === null).length;
  if (missingRank) warnings.push(`${missingRank} member row(s) have no Rank value; shown after ranked members.`);

  const sum = (k) => members.reduce((t, m) => t + (Number(m[k]) || 0), 0);
  const totals = {
    contributors: members.length,
    posts: sum('posts'), views: sum('views'), likes: sum('likes'), video: sum('video'),
    quoteRt: sum('quoteRt'), spaces: sum('spaces'), points: sum('points'),
    replies: sum('replies'), bookmarks: sum('bookmarks'),
  };
  return { members, totals, warnings, skipped: skipped + inactive + duplicates, excluded: { empty: skipped, inactive, duplicates } };
}

/**
 * OG Roster tab -> every OG, joined with their leaderboard entry (by X username).
 * Header row is found automatically (the row containing "X Username").
 */
function buildRoster(rosterRows, members) {
  if (!Array.isArray(rosterRows) || !rosterRows.length) return null;
  const hi = rosterRows.findIndex((r) => (r || []).some((c) => norm(c) === 'xusername'));
  if (hi < 0) return null;
  const head = rosterRows[hi].map(norm);
  const col = (test) => head.findIndex(test);
  const cTg = col((h) => h.includes('telegram'));
  const cX = col((h) => h === 'xusername');
  const cAct = col((h) => h.startsWith('active'));
  const byHandle = new Map(members.filter((m) => m.username).map((m) => [m.username.toLowerCase(), m]));
  // The roster is the source of truth for who owns an X username: fix any OG Member name
  // on the leaderboard that doesn't match (the sheet's lookup formula can misalign names).
  for (const r of rosterRows.slice(hi + 1)) {
    const cells = r || [];
    const raw = String(cells[cTg] ?? '').trim();
    const tg = raw.includes('@') ? raw.slice(raw.indexOf('@')) : raw;
    const m = byHandle.get(toHandle(cells[cX]).toLowerCase());
    if (m && tg && !isPlaceholder(tg) && m.name !== tg) { m.nameInSheet = m.name; m.name = tg; }
  }
  const seen = new Set();
  const out = [];
  for (const r of rosterRows.slice(hi + 1)) {
    const cells = r || [];
    const rawTg = String(cells[cTg] ?? '').trim();
    const tg = rawTg.includes('@') ? rawTg.slice(rawTg.indexOf('@')) : rawTg;
    const handle = toHandle(cells[cX]);
    if (!handle && (!tg || isPlaceholder(tg))) continue;
    const key = (handle || tg).toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const a = String(cells[cAct] ?? '').trim().toLowerCase();
    const m = handle ? byHandle.get(handle.toLowerCase()) : null;
    out.push({ telegram: tg, username: handle, active: a.startsWith('y') ? true : a.startsWith('n') ? false : null,
      rank: m ? m.rank : null, points: m ? m.points : null, ranked: !!m });
  }
  // OGs on the leaderboard but missing from the roster
  for (const m of members) {
    const key = (m.username || m.name).toLowerCase();
    if (!seen.has(key)) { seen.add(key); out.push({ telegram: m.name, username: m.username, active: null, rank: m.rank, points: m.points, ranked: true }); }
  }
  out.sort((x, y) => (x.ranked !== y.ranked ? (x.ranked ? -1 : 1)
    : x.ranked ? (x.rank ?? 1e9) - (y.rank ?? 1e9)
    : (x.active === false) - (y.active === false) || (x.telegram || x.username).localeCompare(y.telegram || y.username, undefined, { sensitivity: 'base' })));
  return out;
}

module.exports = { buildRoster, buildLeaderboard, COLUMNS, toNumber, toHandle };
