# Canborsa OG Contributor Program: Standalone Portal

A dedicated website for the Canborsa OG Contributor Program, separate from canborsa.com. It shows a live leaderboard, contributor statistics, guidelines and rewards, and syncs automatically from the program's Google Sheet.

```
Google Sheet ("Creator Analytics", row 512+)
        │  (service account, read-only, server-side only)
        ▼
Node server ── syncs every 5 min ── keeps the last good snapshot ── /api/leaderboard (ETag, gzip)
        │
        ▼
Frontend (vanilla JS SPA): Dashboard · Leaderboard · Contributors · Guidelines · Rewards
```

## Free setup (no Google Cloud, no server, ₹0)

This setup uses **GitHub Actions** and **GitHub Pages**, which are both free. Every 5 minutes, GitHub runs `scripts/build-static.js`. The script downloads the sheet through its share link, builds the leaderboard, and republishes the site if anything changed.

1. **Share the sheet:** in Google Sheets, go to **Share → General access → "Anyone with the link" → Viewer**.
   *Anyone who has the link can see every tab, so keep the link private. The workflow keeps the file ID in a secret, not in the code.*
2. **Create a GitHub repo:** sign up at github.com, then go to **New repository**, name it `canborsa-og`, and choose **Public** (Pages is free for public repos). Unzip the project and upload its contents with **Add file → Upload files**.
   *If the hidden `.github` folder doesn't upload, go to **Add file → Create new file**, name it `.github/workflows/sync.yml`, and paste in the file's contents. Do the same for `keepalive.yml`.*
3. **Add the file ID as a secret:** go to **Settings → Secrets and variables → Actions → New repository secret**. Set the name to `SHEET_FILE_ID` and the value to `1kOM6523eLYGQypNDa0kqRe3OhKuKXRPt`.
4. **Turn on Pages:** go to **Settings → Pages → Build and deployment → Source: GitHub Actions**.
5. **Run it once:** go to **Actions → Sync OG leaderboard → Run workflow**. After about a minute the site is live at `https://<your-username>.github.io/canborsa-og/`.

After that, everything is automatic. Edit the sheet as usual and the site updates by itself.

* **Sync now:** go to Actions and click **Run workflow** to update instantly.
* **Timing:** GitHub runs scheduled jobs as a best effort, usually every 5–15 minutes.
* **Safety:** if the sheet can't be read, nothing is deployed, so the site keeps the last good leaderboard. `keepalive.yml` makes one tiny commit a month, because GitHub pauses scheduled jobs in repos with no activity for 60 days.
* **Custom domain (optional):** under **Settings → Secrets and variables → Actions → Variables**, add `CUSTOM_DOMAIN` = `og.canborsa.com` and `SITE_URL` = `https://og.canborsa.com/`. Then add the domain under **Settings → Pages**, and ask whoever manages canborsa.com to add a DNS record: `og` CNAME pointing to `<your-username>.github.io`.

To test the build locally: `SOURCE_MODE=file SHEET_FILE_PATH=sheet.xlsx node scripts/build-static.js` writes the site to `dist-static/`.

## Option B: Node server

Use this if you have a server, or a host such as Render or Fly.io. The rest of this README describes this option. It syncs exactly every 5 minutes and adds the `/api` endpoints. A Google Cloud service account is free, but it is optional: `SOURCE_MODE=public` uses the same share link as the free setup.

## Stack and why

* **Node 20+ with zero runtime dependencies.** Google auth uses RS256 JWTs through Node's built-in `crypto`, and a small built-in `.xlsx` reader handles uploaded Excel files. With nothing to `npm install`, there is no supply-chain risk and nothing to break on deploy.
* **Vanilla JS frontend, no build step.** It's fast (about 90 KB uncompressed in total) and easy to edit.
* **One process, one container.** It runs anywhere: Render, Fly.io, Railway, a VPS, or Docker.

## Important: your sheet is an uploaded Excel file

`Canborsa_OG_Leaderboard_..._FIXED` is an **.xlsx stored in Google Drive**, not a native Google Sheet. The Google Sheets API can't read uploaded .xlsx files. To handle this, the server runs in `SOURCE_MODE=auto`, where it:

* detects the file type through the Drive API,
* uses the **Sheets API** if the file is a native Google Sheet,
* and otherwise **downloads the .xlsx** and reads `Creator Analytics` from row 512, using the values your formulas already calculated.

Either way it works without changes. Two optional notes:

* If you later use *File → Save as Google Sheets*, nothing needs to change. Auto mode switches to the Sheets API by itself (update `SHEET_FILE_ID` to the new file's ID).
* With an .xlsx, Drive only gets a new version when the file is saved. Edits made in Google Sheets' Office-compatibility mode are saved automatically.

**The site never writes to the sheet or changes formulas.** Ranks, points and weights are shown exactly as the sheet calculates them.

## 1. Connect the Google Sheet (about 5 minutes)

1. Go to [console.cloud.google.com](https://console.cloud.google.com) and create a project, for example `canborsa-og`.
2. Under **APIs & Services → Library**, enable the **Google Drive API** and the **Google Sheets API**.
3. Under **IAM & Admin → Service Accounts → Create**, create an account named `og-leaderboard`. It needs no roles.
4. Open the service account and go to **Keys → Add key → JSON**. A key file downloads.
5. In Google Drive, **share the leaderboard file** with the service account email (`og-leaderboard@…iam.gserviceaccount.com`) as a **Viewer**.
6. Convert the key to one line: `base64 -w0 key.json` (on macOS: `base64 -i key.json`). Store the output as `GOOGLE_SERVICE_ACCOUNT_BASE64`.

Never commit the key file or put it in `public/`. The key is only read on the server.

## 2. Run locally

```bash
cp .env.example .env               # paste GOOGLE_SERVICE_ACCOUNT_BASE64
npm run check-sheet                # prints the headers, member count and top 15. Compare these with the sheet
npm start                          # http://localhost:8080
```

To work on the design without credentials, run `npm run dev` (it uses demo data).

`npm test` runs the parser tests against a fixture that mirrors your sheet's layout: other content above, headers on row 512, members from row 513, and placeholder rows at the end.

## 3. Deploy (independent hosting)

**Render (simplest):** push this folder to a GitHub repo, then choose **New → Blueprint** and select the repo. `render.yaml` is already set up. Paste `GOOGLE_SERVICE_ACCOUNT_BASE64` when prompted.

**Fly.io:** run `fly launch --copy-config --no-deploy`, then `fly secrets set GOOGLE_SERVICE_ACCOUNT_BASE64=...`, then `fly deploy`.

**Docker or a VPS:** run `docker build -t canborsa-og .`, then `docker run -d -p 8080:8080 --env-file .env --restart unless-stopped canborsa-og`. Put it behind Caddy, nginx or Cloudflare for HTTPS.

Keep **one always-on instance**. The 5-minute sync runs inside the server process, so platforms that scale to zero would pause syncing.

### Custom domain: og.canborsa.com

Whoever manages the canborsa.com DNS needs to add **one CNAME record**: `og` pointing to your host's address (for example `canborsa-og.onrender.com`). Then add `og.canborsa.com` as a custom domain in the host's dashboard, which issues the HTTPS certificate. Nothing on the main canborsa.com site changes.

## How syncing works

* The server reads `Creator Analytics!A512:M` every `SYNC_INTERVAL_SECONDS` (default 300).
* It checks the headers against the 13 expected columns. A mismatch is logged, and the data is still mapped by column position.
* It skips empty and placeholder rows: blank names, `-`, `#N/A`, `#REF!`, repeated headers and similar.
* It skips members with **zero activity** (every count and point is 0). The sheet's own Sort Key (column Z) marks them `-1` as unranked. Because many members share that `-1`, `LARGE`/`MATCH` returns the first of them over and over, so the raw sheet shows one name (for example `@Bpereirac`) repeated about 188 times. The site ignores those rows and any repeated member, so each OG appears once with their correct rank.
* Rank order comes from the sheet. Rows without a rank are shown after ranked rows.
* **Failure-safe:** if Google can't be reached, or the sheet suddenly returns 0 members (for example during a mid-edit), the site **keeps showing the last good leaderboard** with a "stale" notice and retries. The last good snapshot is cached to `data/cache.json`, so restarts never show an empty board.
* Browsers poll `/api/leaderboard` every 60 seconds with ETags. Unchanged data costs a 304 with no body. Changed rows flash briefly, and rank movement arrows (▲▼) appear.
* To force an immediate sync, run `curl -X POST -H "Authorization: Bearer $SYNC_TOKEN" https://og.canborsa.com/api/sync`.

## API

| Endpoint | Description |
|---|---|
| `GET /api/leaderboard` | `{ meta, totals, members[] }`. Includes only the 13 sheet columns, plus the sheet row and rank movement. |
| `GET /api/health` | Returns 200 if synced within `STALE_AFTER_SECONDS`, otherwise 503. Use it for uptime monitors. |
| `POST /api/sync` | Forces a sync. Requires the bearer `SYNC_TOKEN` and is limited to once every 30 seconds. |

## Security

* Credentials are only in environment variables, never sent to the browser, and redacted from public error messages.
* Access is read-only through the `spreadsheets.readonly` and `drive.readonly` scopes.
* Every response sets strict CSP, `X-Frame-Options: DENY`, `nosniff`, a referrer policy, and HSTS in production.
* The API is rate-limited to 120 requests per minute per IP. Static file serving blocks path traversal.
* All sheet text is HTML-escaped before rendering, and X handles are validated (`[A-Za-z0-9_]`).
* The Docker image runs as a non-root user.

## Customize

* **Copy, links, tiers, rewards, rules and FAQ:** edit `public/config.js`. Items marked `EDIT` are placeholders for the program team to confirm, especially the reward details.
* **Logo:** `public/assets/logo.svg` is a placeholder "OG" mark. Replace it, and `favicon.svg`, with the official Canborsa logo files.
* **Real-data preview:** run `node scripts/build-preview.js path/to/workbook.xlsx` to build `dist/preview.html` from a downloaded copy of the sheet.
* **Colors and fonts:** edit the variables at the top of `public/styles.css`. The font is Satoshi, loaded from Fontshare.
* **X profile pictures:** set `avatars: 'unavatar'` in `config.js` to load them instead of initials.

## Files

```
server/index.js     HTTP server, sync loop, API, security headers, static files
server/source.js    Google auth and fetching (Sheets API / Drive .xlsx / public / demo)
server/xlsx.js      Dependency-free .xlsx reader (cached formula values, % formats)
server/parse.js     Column mapping, validation, placeholder filtering, totals
public/             Frontend: index.html, styles.css, app.js, config.js, assets/
scripts/            check-sheet.js (live verification), build-preview.js, make_fixture.py
test/               Parser tests and a fixture workbook
```
