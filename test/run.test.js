'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { rowsFromXlsx } = require('../server/source');
const { buildLeaderboard, toNumber, toHandle } = require('../server/parse');

const cfg = { sheetName: 'Creator Analytics', headerRow: 512 };
const fixture = path.join(__dirname, 'fixture.xlsx');
const expected = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixture.expected.json'), 'utf8')).expected;

test('reads Creator Analytics from row 512 of an uploaded .xlsx', () => {
  const rows = rowsFromXlsx(fs.readFileSync(fixture), cfg);
  assert.deepStrictEqual(rows[0].slice(0, 3), ['Rank', 'OG Member', 'X Username']);
  assert.strictEqual(rows[0][12], 'Total Bookmarks');
});

test('leaderboard matches the sheet exactly (rank, member, handle, points)', () => {
  const board = buildLeaderboard(rowsFromXlsx(fs.readFileSync(fixture), cfg), { headerRow: 512 });
  assert.strictEqual(board.warnings.length, 0, board.warnings.join('\n'));
  assert.strictEqual(board.members.length, expected.length);
  board.members.forEach((m, i) => {
    const [rank, name, handle, pts] = expected[i];
    assert.strictEqual(m.rank, rank); assert.strictEqual(m.name, name);
    assert.strictEqual(m.username, handle); assert.strictEqual(m.points, pts);
    assert.strictEqual(m.row, 513 + i);
  });
  assert.ok(board.members[0].weightDisplay.endsWith('%'));
});

test('empty / placeholder rows are excluded', () => {
  const board = buildLeaderboard(rowsFromXlsx(fs.readFileSync(fixture), cfg), { headerRow: 512 });
  assert.strictEqual(board.skipped, 5);
  assert.ok(!board.members.some((m) => ['-', '#N/A', 'OG Member', ''].includes(m.name)));
});

test('header mismatch produces a warning but still maps by column position', () => {
  const rows = [['Rank', 'Member', 'X Username'], [1, 'A', '@a', 1, 1, 1, 0, 0, 0, 10, '50%', 1, 1]];
  const b = buildLeaderboard(rows);
  assert.ok(b.warnings.some((w) => w.includes('Column B')));
  assert.strictEqual(b.members[0].points, 10);
});

test('value parsing is robust to formatting', () => {
  assert.strictEqual(toNumber('1,234'), 1234);
  assert.strictEqual(toNumber('12.5K'), 12500);
  assert.strictEqual(toNumber('#REF!'), null);
  assert.strictEqual(toHandle('https://x.com/Canborsa_DEX?s=20'), 'Canborsa_DEX');
  assert.strictEqual(toHandle('@@someone'), 'someone');
  assert.strictEqual(toHandle('not a handle!'), '');
});

test('sheet rank order is preserved, missing ranks go last', () => {
  const H = ['Rank', 'OG Member', 'X Username', 'Total Posts', 'Total Views', 'Total Likes', 'Video Content', 'Quote RT', 'X Spaces', 'Total Points', 'Contribution Weight', 'Total Replies', 'Total Bookmarks'];
  const b = buildLeaderboard([H, ['', 'NoRank', '@n', 1, 0, 0, 0, 0, 0, 3], [2, 'Two', '@t', 0, 0, 0, 0, 0, 0, 5], [1, 'One', '@o', 0, 0, 0, 0, 0, 0, 1]]);
  assert.deepStrictEqual(b.members.map((m) => m.name), ['One', 'Two', 'NoRank']);
});

test('tie artifacts: zero-activity rows and repeated members are excluded', () => {
  const H = ['Rank', 'OG Member', 'X Username', 'Total Posts', 'Total Views', 'Total Likes', 'Video Content', 'Quote RT', 'X Spaces', 'Total Points', 'Contribution Weight', 'Total Replies', 'Total Bookmarks'];
  const zero = (r) => [r, '@Bpereirac', '@brayannpc', 0, 0, 0, 0, 0, 0, 0, '0.00%', 0, 0];
  const b = buildLeaderboard([H, [1, '@A', '@a', 2, 100, 5, 0, 0, 0, 50, '100.00%', 1, 0], zero(2), zero(3), zero(4)]);
  assert.deepStrictEqual(b.members.map((m) => m.name), ['@A']);
  assert.strictEqual(b.excluded.inactive, 3);
});

// Runs only when the real workbook is placed at test/real.xlsx (not committed).
const real = path.join(__dirname, 'real.xlsx');
test('real workbook parses cleanly', { skip: !fs.existsSync(real) }, () => {
  const b = buildLeaderboard(rowsFromXlsx(fs.readFileSync(real), cfg), { headerRow: 512 });
  assert.strictEqual(b.warnings.length, 0);
  const ids = b.members.map((m) => m.username.toLowerCase());
  assert.strictEqual(new Set(ids).size, ids.length);
  b.members.forEach((m, i) => assert.strictEqual(m.rank, i + 1));
});

test('roster fixes a misaligned OG Member name by X username', () => {
  const { buildRoster } = require('../server/parse');
  const H = ['Rank', 'OG Member', 'X Username', 'Total Posts', 'Total Views', 'Total Likes', 'Video Content', 'Quote RT', 'X Spaces', 'Total Points', 'Contribution Weight', 'Total Replies', 'Total Bookmarks'];
  const b = buildLeaderboard([H, [1, '@godwin26610', '@JARMIU9', 1, 100, 3, 0, 0, 0, 59, '1%', 1, 0]]);
  const roster = buildRoster([['Telegram Username', 'X Username', 'Active? (Yes/No)'], ['@Jarmiu9', '@JARMIU9', 'Yes'], ['@godwin26610', '@godwin26610', 'Yes']], b.members);
  assert.strictEqual(b.members[0].name, '@Jarmiu9');
  assert.strictEqual(roster.find((r) => r.username === 'godwin26610').ranked, false);
});
