'use strict';
/**
 * Fetches the "Creator Analytics" rows from Google, server-side only.
 *
 * Modes (SOURCE_MODE):
 *   auto     – (default) uses the service account; checks the file type on Drive.
 *              Native Google Sheet  -> Sheets API values.get
 *              Uploaded .xlsx file  -> Drive download + local xlsx reader
 *   sheets   – Sheets API only (native Google Sheets)
 *   xlsx     – Drive download only (uploaded Excel file)
 *   public   – no credentials; file must be shared "Anyone with the link: Viewer"
 *   demo     – serves data/sample.json (for local design work)
 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { readSheet } = require('./xlsx');

const SCOPES = 'https://www.googleapis.com/auth/spreadsheets.readonly https://www.googleapis.com/auth/drive.readonly';
const TIMEOUT_MS = 20000;

function loadServiceAccount() {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON ||
    (process.env.GOOGLE_SERVICE_ACCOUNT_BASE64 && Buffer.from(process.env.GOOGLE_SERVICE_ACCOUNT_BASE64, 'base64').toString('utf8')) ||
    (process.env.GOOGLE_APPLICATION_CREDENTIALS && fs.readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS, 'utf8'));
  if (!raw) return null;
  const sa = JSON.parse(raw);
  if (!sa.client_email || !sa.private_key) throw new Error('Service account JSON is missing client_email/private_key');
  sa.private_key = sa.private_key.replace(/\\n/g, '\n');
  return sa;
}

let tokenCache = { token: null, exp: 0 };
async function getAccessToken(sa) {
  if (tokenCache.token && Date.now() < tokenCache.exp - 60000) return tokenCache.token;
  const now = Math.floor(Date.now() / 1000);
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const unsigned = b64({ alg: 'RS256', typ: 'JWT' }) + '.' + b64({
    iss: sa.client_email, scope: SCOPES, aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600,
  });
  const sig = crypto.sign('RSA-SHA256', Buffer.from(unsigned), sa.private_key).toString('base64url');
  const res = await fetchWithTimeout('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: unsigned + '.' + sig }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error('Google auth failed: ' + (body.error_description || body.error || res.status));
  tokenCache = { token: body.access_token, exp: Date.now() + body.expires_in * 1000 };
  return tokenCache.token;
}

async function fetchWithTimeout(url, opts = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try { return await fetch(url, { ...opts, signal: ctrl.signal, redirect: 'follow' }); }
  finally { clearTimeout(t); }
}

async function googleError(res, what) {
  let msg = `${what} failed (HTTP ${res.status})`;
  try { const j = await res.json(); if (j.error && j.error.message) msg += ': ' + j.error.message; } catch { /* ignore */ }
  if (res.status === 403 || res.status === 404) msg += ' — share the file with the service account email as Viewer.';
  return new Error(msg);
}

function rowsFromXlsx(buf, cfg) {
  const { rows } = readSheet(buf, cfg.sheetName, { fromRow: cfg.headerRow, maxCol: 13 });
  const last = Math.max(cfg.headerRow, ...rows.keys());
  const out = [];
  for (let r = cfg.headerRow; r <= last; r++) out.push(rows.get(r) || []);
  return out;
}

const ROSTER_TAB = process.env.ROSTER_TAB || 'OG Roster';

function rosterFromXlsx(buf) {
  try {
    const { rows } = readSheet(buf, ROSTER_TAB, { fromRow: 1, maxCol: 6 });
    const last = Math.max(0, ...rows.keys());
    const out = [];
    for (let r = 1; r <= last; r++) out.push(rows.get(r) || []);
    return out;
  } catch (e) { if (e.code === 'SHEET_NOT_FOUND') return null; throw e; }
}

/** Reads both tabs from one workbook download. */
function fromXlsx(buf, cfg) {
  return { rows: rowsFromXlsx(buf, cfg), rosterRows: rosterFromXlsx(buf) };
}

async function viaSheetsApi(cfg, token) {
  const range = encodeURIComponent(`'${cfg.sheetName.replace(/'/g, "''")}'!A${cfg.headerRow}:M`);
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${cfg.fileId}/values/${range}?valueRenderOption=FORMATTED_VALUE&majorDimension=ROWS` +
    (token ? '' : `&key=${encodeURIComponent(cfg.apiKey)}`);
  const res = await fetchWithTimeout(url, { headers: token ? { authorization: 'Bearer ' + token } : {} });
  if (!res.ok) throw await googleError(res, 'Sheets API read');
  const body = await res.json();
  let rosterRows = null;
  try { // optional second tab
    const rr = encodeURIComponent(`'${ROSTER_TAB.replace(/'/g, "''")}'!A1:F`);
    const r2 = await fetchWithTimeout(`https://sheets.googleapis.com/v4/spreadsheets/${cfg.fileId}/values/${rr}?valueRenderOption=FORMATTED_VALUE` +
      (token ? '' : `&key=${encodeURIComponent(cfg.apiKey)}`), { headers: token ? { authorization: 'Bearer ' + token } : {} });
    if (r2.ok) rosterRows = (await r2.json()).values || [];
  } catch { /* roster is optional */ }
  return { rows: body.values || [], rosterRows };
}

async function viaDriveDownload(cfg, token, mimeType) {
  const base = `https://www.googleapis.com/drive/v3/files/${cfg.fileId}`;
  const url = mimeType === 'application/vnd.google-apps.spreadsheet'
    ? `${base}/export?mimeType=${encodeURIComponent('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')}`
    : `${base}?alt=media&supportsAllDrives=true`;
  const res = await fetchWithTimeout(url, { headers: { authorization: 'Bearer ' + token } });
  if (!res.ok) throw await googleError(res, 'Drive download');
  return fromXlsx(Buffer.from(await res.arrayBuffer()), cfg);
}

async function viaPublic(cfg) {
  const urls = [
    `https://docs.google.com/spreadsheets/d/${cfg.fileId}/export?format=xlsx`,
    `https://drive.google.com/uc?export=download&id=${cfg.fileId}`,
  ];
  let lastErr;
  for (const u of urls) {
    try {
      const res = await fetchWithTimeout(u);
      const buf = Buffer.from(await res.arrayBuffer());
      if (res.ok && buf.length > 4 && buf.readUInt32LE(0) === 0x04034b50) return fromXlsx(buf, cfg);
      lastErr = new Error(`Public download returned HTTP ${res.status} (not an xlsx) — is the file shared "Anyone with the link"?`);
    } catch (e) { lastErr = e; }
  }
  throw lastErr;
}

/** Returns { rows, source } where rows[0] is the header row. */
async function fetchRows(cfg) {
  const mode = cfg.mode;
  if (mode === 'demo') {
    const sample = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'sample.json'), 'utf8'));
    return { rows: sample.rows, source: 'demo' };
  }
  if (mode === 'file') return { ...fromXlsx(fs.readFileSync(process.env.SHEET_FILE_PATH), cfg), source: 'local-file' };
  if (mode === 'public') return { ...(await viaPublic(cfg)), source: 'public-download' };
  if (mode === 'apikey') return { ...(await viaSheetsApi(cfg, null)), source: 'sheets-api-key' };

  const sa = loadServiceAccount();
  if (!sa) throw new Error('No Google service account configured (set GOOGLE_SERVICE_ACCOUNT_JSON or _BASE64).');
  const token = await getAccessToken(sa);
  if (mode === 'sheets') return { ...(await viaSheetsApi(cfg, token)), source: 'sheets-api' };
  if (mode === 'xlsx') return { ...(await viaDriveDownload(cfg, token, null)), source: 'drive-xlsx' };

  // auto: detect file type
  const metaRes = await fetchWithTimeout(
    `https://www.googleapis.com/drive/v3/files/${cfg.fileId}?fields=mimeType,name,modifiedTime&supportsAllDrives=true`,
    { headers: { authorization: 'Bearer ' + token } });
  if (!metaRes.ok) throw await googleError(metaRes, 'Drive metadata');
  const meta = await metaRes.json();
  if (meta.mimeType === 'application/vnd.google-apps.spreadsheet') {
    return { ...(await viaSheetsApi(cfg, token)), source: 'sheets-api', modifiedTime: meta.modifiedTime };
  }
  return { ...(await viaDriveDownload(cfg, token, meta.mimeType)), source: 'drive-xlsx', modifiedTime: meta.modifiedTime };
}

module.exports = { fetchRows, rowsFromXlsx, rosterFromXlsx };
