'use strict';
/**
 * Minimal, dependency-free .xlsx reader.
 * Reads one worksheet's cell values (cached formula results included) plus
 * enough of styles.xml to know which cells are formatted as percentages.
 * Formulas are never evaluated or modified — we only read the values the
 * spreadsheet already calculated.
 */
const zlib = require('zlib');

function readZip(buf) {
  // Locate End Of Central Directory record (scan backwards, max comment 64KB)
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('Not a valid .xlsx (zip) file');
  const entries = buf.readUInt16LE(eocd + 10);
  let ptr = buf.readUInt32LE(eocd + 16);
  const files = new Map();
  for (let n = 0; n < entries; n++) {
    if (buf.readUInt32LE(ptr) !== 0x02014b50) throw new Error('Corrupt zip central directory');
    const method = buf.readUInt16LE(ptr + 10);
    const compSize = buf.readUInt32LE(ptr + 20);
    const nameLen = buf.readUInt16LE(ptr + 28);
    const extraLen = buf.readUInt16LE(ptr + 30);
    const commentLen = buf.readUInt16LE(ptr + 32);
    const localOff = buf.readUInt32LE(ptr + 42);
    const name = buf.toString('utf8', ptr + 46, ptr + 46 + nameLen);
    files.set(name, { method, compSize, localOff });
    ptr += 46 + nameLen + extraLen + commentLen;
  }
  return {
    has: (name) => files.has(name),
    read(name) {
      const f = files.get(name);
      if (!f) return null;
      const lh = f.localOff;
      if (buf.readUInt32LE(lh) !== 0x04034b50) throw new Error('Corrupt zip local header');
      const start = lh + 30 + buf.readUInt16LE(lh + 26) + buf.readUInt16LE(lh + 28);
      const data = buf.subarray(start, start + f.compSize);
      if (f.method === 0) return data.toString('utf8');
      if (f.method === 8) return zlib.inflateRawSync(data).toString('utf8');
      throw new Error('Unsupported zip compression method ' + f.method);
    },
  };
}

function decode(s) {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'").replace(/&amp;/g, '&');
}

function attr(tag, name) {
  const m = tag.match(new RegExp('\\s' + name + '="([^"]*)"'));
  return m ? decode(m[1]) : null;
}

function textOf(fragment) {
  // concatenate all <t>…</t> runs (rich text), ignoring phonetic <rPh>
  const clean = fragment.replace(/<rPh[\s\S]*?<\/rPh>/g, '');
  let out = '';
  const re = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>|<t(?:\s[^>]*)?\/>/g;
  let m;
  while ((m = re.exec(clean))) out += m[1] ? decode(m[1]) : '';
  return out;
}

function colToIndex(col) {
  let n = 0;
  for (const ch of col) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

function listSheets(zip) {
  const wb = zip.read('xl/workbook.xml') || '';
  const rels = zip.read('xl/_rels/workbook.xml.rels') || '';
  const relMap = {};
  for (const m of rels.matchAll(/<Relationship\b[^>]*>/g)) {
    const id = attr(m[0], 'Id');
    let target = attr(m[0], 'Target') || '';
    target = target.replace(/^\/?xl\//, '').replace(/^\//, '');
    relMap[id] = 'xl/' + target;
  }
  const sheets = [];
  for (const m of wb.matchAll(/<sheet\b[^>]*>/g)) {
    sheets.push({ name: attr(m[0], 'name'), path: relMap[attr(m[0], 'r:id')] });
  }
  return sheets;
}

function percentStyles(zip) {
  const xml = zip.read('xl/styles.xml');
  const pct = new Set();
  if (!xml) return pct;
  const custom = {};
  for (const m of xml.matchAll(/<numFmt\b[^>]*>/g)) {
    custom[attr(m[0], 'numFmtId')] = attr(m[0], 'formatCode') || '';
  }
  const xfs = (xml.match(/<cellXfs[\s\S]*?<\/cellXfs>/) || [''])[0];
  let i = 0;
  for (const m of xfs.matchAll(/<xf\b[^>]*>/g)) {
    const id = attr(m[0], 'numFmtId');
    if (id === '9' || id === '10' || /%/.test(custom[id] || '')) pct.add(i);
    i++;
  }
  return pct;
}

/**
 * Returns rows as arrays of display strings, keyed by 1-based row number.
 * { rows: Map<rowNumber, string[]>, sheetNames: string[] }
 */
function readSheet(buffer, sheetName, { fromRow = 1, maxCol = 13 } = {}) {
  const zip = readZip(buffer);
  const sheets = listSheets(zip);
  const sheet = sheets.find((s) => s.name === sheetName) ||
    sheets.find((s) => (s.name || '').trim().toLowerCase() === sheetName.trim().toLowerCase());
  if (!sheet) {
    const err = new Error(`Worksheet "${sheetName}" not found. Available: ${sheets.map((s) => s.name).join(', ')}`);
    err.code = 'SHEET_NOT_FOUND';
    throw err;
  }
  const shared = [];
  const ss = zip.read('xl/sharedStrings.xml');
  if (ss) for (const m of ss.matchAll(/<si>([\s\S]*?)<\/si>|<si\/>/g)) shared.push(m[1] ? textOf(m[1]) : '');
  const pct = percentStyles(zip);

  const xml = zip.read(sheet.path);
  if (!xml) throw new Error('Worksheet XML missing: ' + sheet.path);
  const rows = new Map();
  const rowRe = /<row\b([^>]*)>([\s\S]*?)<\/row>/g;
  let rm;
  while ((rm = rowRe.exec(xml))) {
    const r = parseInt(attr(rm[0].slice(0, rm[0].indexOf('>') + 1), 'r'), 10);
    if (!r || r < fromRow) continue;
    const vals = new Array(maxCol).fill('');
    const cellRe = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
    let cm;
    while ((cm = cellRe.exec(rm[2]))) {
      const tag = '<c' + cm[1] + '>';
      const ref = attr(tag, 'r');
      if (!ref) continue;
      const ci = colToIndex(ref.replace(/\d+/g, ''));
      if (ci >= maxCol) continue;
      const t = attr(tag, 't');
      const s = parseInt(attr(tag, 's') || '-1', 10);
      const body = cm[2] || '';
      const vm = body.match(/<v>([\s\S]*?)<\/v>/);
      const v = vm ? decode(vm[1]) : '';
      let out = '';
      if (t === 's') out = shared[parseInt(v, 10)] ?? '';
      else if (t === 'inlineStr') out = textOf(body);
      else if (t === 'b') out = v === '1' ? 'TRUE' : 'FALSE';
      else if (t === 'e' || t === 'str') out = v;
      else if (v !== '') {
        const num = Number(v);
        if (pct.has(s) && Number.isFinite(num)) out = (num * 100).toFixed(2) + '%';
        else out = Number.isFinite(num) ? String(+num.toFixed(10)) : v;
      }
      vals[ci] = out;
    }
    rows.set(r, vals);
  }
  return { rows, sheetNames: sheets.map((s) => s.name) };
}

module.exports = { readSheet, readZip };
