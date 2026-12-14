/* Canborsa OG Program — frontend (no framework, no build step) */
(() => {
  'use strict';
  const C = window.OG_CONFIG || {};
  const HASH = !!window.__OG_HASH__;
  const $ = (s, el = document) => el.querySelector(s);
  const main = $('#main');

  // ------------------------------------------------------------ icons
  const circ = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
  const ICONS = {
    arrow: 'M5 12h14|M13 6l6 6-6 6',
    search: circ(11, 11, 7) + '|M21 21l-4.3-4.3',
    shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z|M9 12l2 2 4-4',
    refresh: 'M21 12a9 9 0 1 1-3-6.7L21 8|M21 3v5h-5',
    chart: 'M3 3v18h18|M7 14l4-4 3 3 5-6',
    post: 'M4 4h16v16H4z|M8 9h8|M8 13h8|M8 17h5',
    video: 'M3 6h12a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z|M22 8l-6 4 6 4z',
    quote: 'M17 1l4 4-4 4|M3 11V9a4 4 0 0 1 4-4h14|M7 23l-4-4 4-4|M21 13v2a4 4 0 0 1-4 4H3',
    mic: 'M12 2a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V5a3 3 0 0 1 3-3z|M5 11a7 7 0 0 0 14 0|M12 18v4',
    eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z|' + circ(12, 12, 3),
    heart: 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z',
    reply: 'M9 17l-5-5 5-5|M4 12h11a5 5 0 0 1 5 5v2',
    bookmark: 'M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z',
    trophy: 'M8 21h8|M12 17v4|M7 4h10v5a5 5 0 0 1-10 0z|M17 5h3v2a3 3 0 0 1-3 3|M7 5H4v2a3 3 0 0 0 3 3',
    users: circ(9, 8, 4) + '|M2 21v-1a6 6 0 0 1 12 0v1|M16 4a4 4 0 0 1 0 8|M22 21v-1a6 6 0 0 0-4-5.6',
    check: 'M20 6L9 17l-5-5',
    x: 'M18 6L6 18|M6 6l12 12',
    copy: 'M11 9h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z|M5 15V5a2 2 0 0 1 2-2h10',
    ext: 'M14 3h7v7|M10 14L21 3|M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5',
    info: circ(12, 12, 10) + '|M12 16v-4|M12 8h.01',
    bolt: 'M13 2L3 14h9l-1 8 10-12h-9z',
    layers: 'M12 2L2 7l10 5 10-5z|M2 17l10 5 10-5|M2 12l10 5 10-5',
    clock: circ(12, 12, 10) + '|M12 6v6l4 2',
    sheet: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z|M3 9h18|M9 21V9',
    chevL: 'M15 18l-6-6 6-6', chevR: 'M9 18l6-6-6-6',
    link: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7|M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
    gift: 'M20 12v9H4v-9|M2 7h20v5H2z|M12 22V7|M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z|M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z',
    star: 'M12 2l3 7 7 .6-5.3 4.7 1.6 7.2L12 17.8 5.7 21.5l1.6-7.2L2 9.6 9 9z',
  };
  const ico = (n, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${(ICONS[n] || '').split('|').map((d) => `<path d="${d}"/>`).join('')}</svg>`;

  // ------------------------------------------------------------ helpers
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtN = (n) => (n == null || n === '' ? '—' : Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 }));
  const fmtC = (n) => {
    if (n == null || n === '') return '—';
    const a = Math.abs(n);
    const f = (v, s) => (Math.round(v * 10) / 10).toLocaleString('en-US') + s;
    if (a >= 1e9) return f(n / 1e9, 'B'); if (a >= 1e6) return f(n / 1e6, 'M'); if (a >= 1e4) return f(n / 1e3, 'K');
    return fmtN(n);
  };
  const rel = (iso) => {
    if (!iso) return 'never';
    const s = Math.max(0, (Date.now() - Date.parse(iso)) / 1000);
    if (s < 45) return 'just now'; if (s < 3600) return Math.round(s / 60) + 'm ago';
    if (s < 86400) return Math.round(s / 3600) + 'h ago'; return Math.round(s / 86400) + 'd ago';
  };
  const fullTime = (iso) => (iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—');
  const hue = (s) => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % 360; };
  const initials = (m) => (m.name || m.username || '?').replace(/^@/, '').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  const avatar = (m, size = '') => {
    const bg = `hsl(${hue(m.username || m.name)} 70% 72%)`;
    const img = C.avatars === 'unavatar' && m.username
      ? `<img src="https://unavatar.io/x/${encodeURIComponent(m.username)}" alt="" loading="lazy">` : '';
    return `<span class="av ${size}" style="background:${bg}">${esc(initials(m))}${img}</span>`;
  };
  const rankBadge = (r) => `<span class="rk ${r >= 1 && r <= 3 ? 'rk--' + r : ''}">${r ?? '—'}</span>`;
  const moveBadge = (mv) => {
    if (mv === 'new') return '<span class="mv mv--new">NEW</span>';
    if (typeof mv === 'number' && mv > 0) return `<span class="mv mv--up" title="Up ${mv}">▲${mv}</span>`;
    if (typeof mv === 'number' && mv < 0) return `<span class="mv mv--down" title="Down ${-mv}">▼${-mv}</span>`;
    return '';
  };
  const keyOf = (m) => m.username || encodeURIComponent(m.name);
  const xUrl = (h) => 'https://x.com/' + encodeURIComponent(h);
  const tierOf = (rank) => (C.tiers || []).find((t) => rank >= t.from && rank <= t.to) || (C.tiers || [])[C.tiers.length - 1];
  const tierBadge = (t) => (t ? `<span class="tier" style="color:${t.color};border-color:${t.color}55;background:${t.color}14">${ico('star')}${esc(t.name)}</span>` : '');
  const toast = (msg) => {
    let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 1800);
  };
  function countUp(root = main) {
    root.querySelectorAll('[data-count]').forEach((el) => {
      const end = Number(el.dataset.count); const compact = el.dataset.fmt === 'c';
      if (!Number.isFinite(end) || matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = compact ? fmtC(end) : fmtN(end); return; }
      const t0 = performance.now(), dur = 900;
      const step = (t) => { const p = Math.min(1, (t - t0) / dur); const v = end * (1 - Math.pow(1 - p, 3));
        el.textContent = compact ? fmtC(p < 1 ? Math.round(v) : end) : fmtN(p < 1 ? Math.round(v) : end); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }

  const METRICS = [
    { k: 'posts', l: 'Total Posts', s: 'Posts', i: 'post' },
    { k: 'views', l: 'Total Views', s: 'Views', i: 'eye' },
    { k: 'likes', l: 'Total Likes', s: 'Likes', i: 'heart' },
    { k: 'video', l: 'Video Content', s: 'Videos', i: 'video' },
    { k: 'quoteRt', l: 'Quote RT', s: 'Quote RTs', i: 'quote' },
    { k: 'spaces', l: 'X Spaces', s: 'Spaces', i: 'mic' },
    { k: 'replies', l: 'Total Replies', s: 'Replies', i: 'reply' },
    { k: 'bookmarks', l: 'Total Bookmarks', s: 'Bookmarks', i: 'bookmark' },
  ];

  // ------------------------------------------------------------ data
  const S = { data: null, etag: null, sort: { key: 'rank', dir: 'asc' }, q: '', filter: 'all', changed: new Set(), panelKey: 'points', firstPaint: true };
  const members = () => (S.data && S.data.members) || [];

  async function load() {
    if (window.__OG_DATA__) { if (!S.data) { S.data = window.__OG_DATA__; return true; } return false; }
    const res = await fetch(window.__OG_DATA_URL__ || '/api/leaderboard', { headers: S.etag ? { 'If-None-Match': S.etag } : {}, cache: 'no-cache' });
    if (res.status === 304) return false;
    if (!res.ok) throw new Error('HTTP ' + res.status);
    S.etag = res.headers.get('ETag');
    const next = await res.json();
    if (S.data) { // highlight rows whose numbers changed
      const old = new Map(members().map((m) => [keyOf(m), JSON.stringify(m)]));
      S.changed = new Set(next.members.filter((m) => old.get(keyOf(m)) !== JSON.stringify(m)).map(keyOf));
    }
    if (next.meta && next.meta.warnings && next.meta.warnings.length) console.warn('[OG] sheet warnings:', next.meta.warnings);
    S.data = next;
    return true;
  }

  function renderSync() {
    const el = $('#sync'); const m = S.data && S.data.meta;
    let state = 'loading', text = 'Connecting…', title = '';
    if (m) {
      if (m.source === 'demo') { state = 'stale'; text = 'Demo data'; }
      else if (m.source === 'snapshot') { state = 'stale'; text = 'Snapshot preview'; }
      else if (m.mode === 'static') { state = 'ok'; text = 'Live · updated ' + rel(m.syncedAt); }
      else if (m.status === 'ok' || m.status === 'cached') { state = 'ok'; text = 'Live · synced ' + rel(m.syncedAt); }
      else if (m.status === 'stale') { state = 'stale'; text = 'Synced ' + rel(m.syncedAt); }
      else if (m.status === 'error') { state = 'error'; text = 'Sync error'; }
      title = `${m.mode === 'static' ? 'Leaderboard last changed' : 'Last synchronized'}: ${fullTime(m.syncedAt)}\nChecks the sheet every ${Math.round((m.intervalSec || 300) / 60)} min`;
    } else if (S.loadError) { state = 'error'; text = 'Offline'; }
    el.dataset.state = state; $('.sync__text', el).textContent = text; el.title = title;
  }

  function statusAlert() {
    const m = S.data && S.data.meta;
    if (!m) return S.loadError ? `<div class="alert">${ico('info')}Can't reach the leaderboard right now. Retrying automatically…</div>` : '';
    if (m.status === 'error' && !members().length) return `<div class="alert">${ico('info')}The leaderboard source couldn't be reached yet. It will appear automatically once the sync succeeds.</div>`;
    if (m.status === 'stale') return `<div class="alert">${ico('info')}Showing the last synced leaderboard (${esc(fullTime(m.syncedAt))}). The latest sync attempt failed; retrying automatically.</div>`;
    return '';
  }

  // ------------------------------------------------------------ router
  const routes = [
    [/^\/$/, home, 'Dashboard', 'home'],
    [/^\/leaderboard\/?$/, leaderboard, 'Live Leaderboard', 'leaderboard'],
    [/^\/all\/?$/, allOGs, 'All OGs', 'all'],
    [/^\/stats\/?$/, statsIndex, 'Contributor Statistics', 'stats'],
    [/^\/stats\/([^/]+)\/?$/, profile, 'Contributor', 'stats'],
    [/^\/guidelines\/?$/, guidelines, 'Program Guidelines', 'guidelines'],
    [/^\/rewards\/?$/, rewards, 'Rewards & Rankings', 'rewards'],
  ];
  const curPath = () => (HASH ? location.hash.replace(/^#/, '') || '/' : location.pathname);
  const href = (p) => (HASH ? '#' + p : p);
  function go(p) { if (HASH) location.hash = p; else { history.pushState({}, '', p); route(); } }
  let current = null;
  function route(soft = false) {
    const p = curPath();
    const hit = routes.find(([re]) => re.test(p));
    const [re, fn, title, nav] = hit || [null, notFound, 'Not found', ''];
    const args = re ? p.match(re).slice(1).map(decodeURIComponent) : [];
    current = { fn, args, nav };
    main.classList.toggle('no-anim', !!soft);
    document.querySelectorAll('#nav a').forEach((a) => a.classList.toggle('is-active', a.dataset.route === nav));
    document.querySelectorAll('#nav a').forEach((a) => a.dataset.route === nav ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    if (!soft) { closeMenu(); window.scrollTo(0, 0); }
    fn(...args, soft);
    if (!soft) { document.title = `${fn === profile ? (findMember(args[0]) || {}).name || title : title} — Canborsa OG Program`; main.focus({ preventScroll: true }); }
    renderSync();
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-link]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault(); go(a.getAttribute('href').replace(/^#/, ''));
  });
  window.addEventListener(HASH ? 'hashchange' : 'popstate', () => route());

  // rewrite static nav hrefs in hash mode
  if (HASH) document.querySelectorAll('a[data-link]').forEach((a) => a.setAttribute('href', href('/' + a.getAttribute('href').replace(/^[#/]+/, ''))));
  const L = (p, inner, cls = '') => `<a href="${href(p)}" data-link class="${cls}">${inner}</a>`;

  // ------------------------------------------------------------ pages
  function home(soft) {
    const ms = members(); const t = (S.data && S.data.totals) || {};
    const top3 = ms.slice(0, 3);
    const loading = !S.data;
    main.innerHTML = `
    <section class="hero"><div class="wrap hero__grid">
      <div>
        <span class="pill reveal">${esc(C.programName || 'OG Contributor Program')} <b>· ${esc(C.season || '')}</b></span>
        <h1 class="reveal d1">Build Canborsa.<br>Rise as an <span class="orange">OG.</span></h1>
        <p class="lead reveal d2">The home of Canborsa's OG contributors. Track your rank, points and contribution stats on a live leaderboard, synced straight from the program's official scoring sheet.</p>
        <div class="hero__ctas reveal d3">
          ${L('/leaderboard', `View Leaderboard ${ico('arrow')}`, 'btn btn--primary')}
          ${L('/guidelines', 'Program Guidelines', 'btn btn--ghost')}
        </div>
        <div class="hero__feats reveal d4">
          <span>${ico('shield')}Transparent scoring</span>
          <span>${ico('refresh')}Auto-sync every 5 min</span>
          <span>${ico('chart')}Built for creators</span>
        </div>
      </div>
      <div class="reveal d2">${panel(ms, t, loading)}</div>
    </div></section>
    ${statusAlert() ? `<div class="wrap">${statusAlert()}</div>` : ''}
    <section class="section"><div class="wrap">
      <div class="section__head"><div><p class="eyebrow">Top contributors</p><h2>The podium</h2></div>${L('/leaderboard', `Full leaderboard ${ico('arrow')}`, 'link-arrow')}</div>
      <div class="podium">${loading ? [1, 2, 3].map(() => '<div class="card skeleton" style="height:260px"></div>').join('') :
        [top3[1], top3[0], top3[2]].filter(Boolean).map((m) => podCard(m)).join('')}</div>
    </div></section>
    <section class="section"><div class="wrap grid g3">
      ${navCard('/stats', 'users', 'Contributor stats', 'Look up any OG and see their full contribution profile.')}
      ${navCard('/guidelines', 'shield', 'Guidelines', 'What counts, how it is scored and the rules of the program.')}
      ${navCard('/rewards', 'trophy', 'Rewards & rankings', 'Tiers, rewards and where every OG currently stands.')}
    </div></section>`;
    bindPanel();
    if (!soft || S.firstPaint) countUp();
  }

  function panel(ms, t, loading) {
    const key = S.panelKey;
    const sorted = key === 'points' ? ms.slice(0, 8) : [...ms].sort((a, b) => (b[key] || 0) - (a[key] || 0)).slice(0, 8);
    const rows = loading ? Array.from({ length: 8 }, () => '<div class="panel__row"><span class="skeleton" style="grid-column:1/-1;height:20px"></span></div>').join('')
      : sorted.length ? sorted.map((m, i) => `
        <a class="panel__row ${i < 3 ? 'top' : ''}" href="${href('/stats/' + keyOf(m))}" data-link>
          <span class="r">${key === 'points' ? m.rank ?? '—' : i + 1}</span>${avatar(m)}
          <span class="nm">${esc(m.name)}<small>${m.username ? '@' + esc(m.username) : ''}</small>${key === 'points' ? moveBadge(m.move) : ''}</span>
          <span class="pts num">${fmtC(m[key])}</span></a>`).join('')
      : '<div class="empty">No contributors yet.</div>';
    const meta = S.data && S.data.meta;
    return `<div class="panel" id="panel">
      <div class="panel__head">
        <span class="panel__pair"><img src="/assets/logo.png" alt="" width="20" height="20">OG / LEADERBOARD</span>
        <div class="panel__kpis">
          <div>Contributors<b class="num">${fmtN(t.contributors || 0)}</b></div>
          <div>Total Points<b class="num orange">${fmtC(t.points || 0)}</b></div>
          <div>Views<b class="num">${fmtC(t.views || 0)}</b></div>
          <div>Posts<b class="num">${fmtC(t.posts || 0)}</b></div>
        </div>
      </div>
      <div class="panel__tabs" role="tablist">${[['points', 'POINTS']].map(([k, l]) =>
        `<span role="tab" tabindex="0" aria-selected="${k === key}" data-pk="${k}" class="${k === key ? 'on' : ''}" style="cursor:pointer">${l}</span>`).join('')}</div>
      <div class="panel__cols"><span>Contributor</span><span>${esc(key)}</span></div>
      <div>${rows}</div>
      <div class="panel__foot"><span>${meta ? 'Synced ' + rel(meta.syncedAt) : 'Syncing…'} · updates every ${Math.round(((meta && meta.intervalSec) || 300) / 60)} min</span>${L('/leaderboard', `View all ${ico('arrow')}`, 'link-arrow')}</div>
    </div>`;
  }
  function bindPanel() {
    const p = $('#panel'); if (!p) return;
    p.querySelectorAll('[data-pk]').forEach((tab) => {
      const pick = () => { S.panelKey = tab.dataset.pk; p.outerHTML = panel(members(), S.data ? S.data.totals : {}, !S.data); bindPanel(); };
      tab.addEventListener('click', pick); tab.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
    });
  }
  const tile = (label, v, i, accent) => `<div class="card stat ${accent ? 'card--accent' : ''}"><span class="stat__label">${ico(i)}${label}</span><span class="stat__value num" data-count="${v || 0}" data-fmt="c">${fmtC(v || 0)}</span></div>`;
  const navCard = (p, i, h, txt) => `<a href="${href(p)}" data-link class="card card--link cat"><span class="ico-box">${ico(i)}</span><h3>${h}</h3><p>${txt}</p><span class="link-arrow">Open ${ico('arrow')}</span></a>`;
  function podCard(m) {
    const r = m.rank;
    return `<a href="${href('/stats/' + keyOf(m))}" data-link class="card card--link pod pod--${r}">
      ${r === 1 ? '<span class="pod__crown">#1 OG</span>' : ''}
      ${rankBadge(r)}${avatar(m, 'av--lg')}
      <div class="pod__name">${esc(m.name)}</div><div class="pod__handle">${m.username ? '@' + esc(m.username) : ''}</div>
      <div class="pod__pts num">${fmtN(m.points)}<small>pts</small></div>
      <div class="pod__meta"><span>${fmtC(m.views)} views</span><span>${fmtN(m.posts)} post${m.posts === 1 ? "" : "s"}</span><span class="orange">${esc(m.weightDisplay || '')}</span></div>
    </a>`;
  }
  function mixBar(t) {
    const parts = [['posts', 'Posts', '#F7A928'], ['video', 'Videos', '#FFD27A'], ['quoteRt', 'Quote RTs', '#C98A4B'], ['spaces', 'Spaces', '#8B5A2B'],
      ['replies', 'Replies', '#E7E7E7'], ['bookmarks', 'Bookmarks', '#7D7D7D']];
    const total = parts.reduce((s, [k]) => s + (t[k] || 0), 0) || 1;
    return `<div class="mix">${parts.map(([k, , c]) => `<span style="flex-grow:${t[k] || 0};background:${c}" title="${k}"></span>`).join('')}</div>
      <div class="legend">${parts.map(([k, l, c]) => `<span><i style="background:${c}"></i>${l} <b class="num">${fmtC(t[k] || 0)}</b> <span class="muted">${Math.round(((t[k] || 0) / total) * 100)}%</span></span>`).join('')}</div>`;
  }

  // ---------- leaderboard
  const COLS = [
    { k: 'rank', l: 'Rank', cls: 'l sticky1', w: 78 }, { k: 'name', l: 'OG Member', cls: 'l sticky2' }, { k: 'username', l: 'X Username', cls: 'l' },
    { k: 'points', l: 'Total Points' },
  ];
  function leaderboard(soft) {
    if (soft && $('#lb-root')) return updateBoard();
    main.innerHTML = `
    <section class="page-head"><div class="wrap">
      <span class="pill reveal">Live leaderboard <b>· ${esc(C.season || '')}</b></span>
      <h1 class="reveal d1" style="margin-top:20px">OG <span class="orange">Leaderboard</span></h1>
      <p class="lead reveal d2">Every OG ranked by the program's official scoring. Rankings refresh automatically whenever the sheet changes.</p>
    </div></section>
    <section id="lb-root"><div class="wrap">
      <div id="lb-alert"></div>
      <div class="toolbar">
        <label class="search">${ico('search')}<input id="q" type="search" placeholder="Search OG member or X username" autocomplete="off" value="${esc(S.q)}" aria-label="Search contributors"></label>
        <div class="chips" role="group" aria-label="Filter">${[['all', 'All'], ['10', 'Top 10'], ['20', 'Top 20']].map(([v, l]) =>
          `<button class="chip ${S.filter === v ? 'on' : ''}" data-f="${v}" aria-pressed="${S.filter === v}">${l}</button>`).join('')}</div>
        <span class="toolbar__meta" id="lb-meta"></span>
      </div>
      <div class="table-wrap"><table class="lb" aria-label="OG leaderboard">
        <thead><tr>${COLS.map((c) => `<th class="${c.cls || ''}" data-k="${c.k}" ${c.w ? `style="width:${c.w}px;min-width:${c.w}px"` : ''}><button type="button">${c.l}<span class="arr">▼</span></button></th>`).join('')}</tr></thead>
        <tbody id="lb-body"></tbody></table></div>
      <div class="lb-cards" id="lb-cards"></div>
    </div></section>`;
    let tmr;
    $('#q').addEventListener('input', (e) => { clearTimeout(tmr); tmr = setTimeout(() => { S.q = e.target.value; updateBoard(); }, 120); });
    main.querySelectorAll('.chip').forEach((b) => b.addEventListener('click', () => {
      S.filter = b.dataset.f; main.querySelectorAll('.chip').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); updateBoard();
    }));
    main.querySelectorAll('th[data-k] button').forEach((btn) => btn.addEventListener('click', () => {
      const k = btn.parentElement.dataset.k;
      if (S.sort.key === k) S.sort.dir = S.sort.dir === 'asc' ? 'desc' : 'asc';
      else S.sort = { key: k, dir: ['rank', 'name', 'username'].includes(k) ? 'asc' : 'desc' };
      updateBoard();
    }));
    const onRow = (e) => {
      if (e.target.closest('a')) return;
      const tr = e.target.closest('[data-key]'); if (!tr) return;
      if (e.type === 'keydown' && e.key !== 'Enter') return;
      go('/stats/' + tr.dataset.key);
    };
    $('#lb-body').addEventListener('click', onRow); $('#lb-body').addEventListener('keydown', onRow);
    updateBoard();
  }
  function boardRows() {
    const q = S.q.trim().toLowerCase().replace(/^@/, '');
    let list = members().filter((m) => !q || m.name.toLowerCase().includes(q) || (m.username || '').toLowerCase().includes(q));
    if (S.filter !== 'all') list = list.filter((m) => m.rank != null && m.rank <= Number(S.filter));
    const { key, dir } = S.sort; const mul = dir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      const x = a[key], y = b[key];
      if (x == null || x === '') return 1; if (y == null || y === '') return -1;
      const c = typeof x === 'string' ? x.localeCompare(y, undefined, { sensitivity: 'base' }) : x - y;
      return c * mul || (a.rank ?? 1e9) - (b.rank ?? 1e9);
    });
  }
  function updateBoard() {
    const body = $('#lb-body'); if (!body) return;
    $('#lb-alert').innerHTML = statusAlert();
    main.querySelectorAll('th[data-k]').forEach((th) => {
      const on = th.dataset.k === S.sort.key;
      if (on) th.setAttribute('aria-sort', S.sort.dir === 'asc' ? 'ascending' : 'descending'); else th.removeAttribute('aria-sort');
      $('.arr', th).textContent = on && S.sort.dir === 'asc' ? '▲' : '▼';
    });
    const list = boardRows(); const meta = S.data && S.data.meta;
    $('#lb-meta').innerHTML = S.data ? `${list.length} of ${members().length} OGs · Last sync <b title="${esc(fullTime(meta.syncedAt))}">${esc(fullTime(meta.syncedAt))}</b>` : 'Loading…';
    if (!S.data) {
      body.innerHTML = Array.from({ length: 10 }, () => `<tr><td colspan="4"><div class="skeleton" style="height:22px"></div></td></tr>`).join('');
      $('#lb-cards').innerHTML = Array.from({ length: 5 }, () => '<div class="lbc skeleton" style="height:130px"></div>').join('');
      return;
    }
    if (!list.length) {
      const msg = `<div class="empty">${ico('search')}<div>No contributors match “${esc(S.q)}”.</div></div>`;
      body.innerHTML = `<tr><td colspan="4">${msg}</td></tr>`; $('#lb-cards').innerHTML = msg; return;
    }
    body.innerHTML = list.map((m) => {
      const top = m.rank >= 1 && m.rank <= 3; const k = keyOf(m);
      return `<tr data-key="${esc(k)}" tabindex="0" class="${top ? 'top top-' + m.rank : ''} ${S.changed.has(k) ? 'flash' : ''}">
        <td class="l sticky1">${rankBadge(m.rank)}${moveBadge(m.move)}</td>
        <td class="l sticky2"><div class="who">${avatar(m)}<b>${esc(m.name)}</b></div></td>
        <td class="l">${m.username ? `<span class="who"><a class="h" href="${xUrl(m.username)}" target="_blank" rel="noopener noreferrer">@${esc(m.username)}</a></span>` : '<span class="muted">—</span>'}</td>
        <td class="num pts-cell">${fmtN(m.points)}</td></tr>`;
    }).join('');
    $('#lb-cards').innerHTML = list.map((m) => {
      const top = m.rank >= 1 && m.rank <= 3;
      return `<div class="lbc ${top ? 'top' : ''}">
        <a class="lbc__top" href="${href('/stats/' + keyOf(m))}" data-link>${rankBadge(m.rank)}${avatar(m, 'av--md')}
          <span class="lbc__name"><b>${esc(m.name)} ${moveBadge(m.move)}</b><span>${m.username ? '@' + esc(m.username) : ''}</span></span>
          <span class="lbc__pts num">${fmtN(m.points)}<small>points</small></span></a>
</div>`;
    }).join('');
    S.changed = new Set();
  }


  // ---------- all OGs (OG Roster tab)
  const RS = { q: '', f: 'all' };
  function allOGs(soft) {
    if (soft && $('#og-list')) return updateAll();
    main.innerHTML = `
    <section class="page-head"><div class="wrap">
      <span class="pill reveal">OG roster <b>· ${esc(C.season || '')}</b></span>
      <h1 class="reveal d1" style="margin-top:20px">All <span class="orange">OGs</span></h1>
      <p class="lead reveal d2">Every member of the OG program, whether or not they're on the leaderboard yet. Status comes straight from the program's OG Roster.</p>
    </div></section>
    <section><div class="wrap">
      ${statusAlert()}
      <div class="og-stats" id="og-stats"></div>
      <div class="toolbar">
        <label class="search">${ico('search')}<input id="oq" type="search" placeholder="Search Telegram or X username" autocomplete="off" value="${esc(RS.q)}" aria-label="Search OGs"></label>
        <div class="chips" role="group" aria-label="Filter">${[['all', 'All'], ['ranked', 'On leaderboard'], ['pending', 'Not ranked yet'], ['inactive', 'Inactive']].map(([v, l]) =>
          `<button class="chip ${RS.f === v ? 'on' : ''}" data-of="${v}" aria-pressed="${RS.f === v}">${l}</button>`).join('')}</div>
      </div>
      <div class="og-list" id="og-list"></div>
    </div></section>`;
    $('#oq').addEventListener('input', (e) => { RS.q = e.target.value; updateAll(); });
    main.querySelectorAll('[data-of]').forEach((b) => b.addEventListener('click', () => {
      RS.f = b.dataset.of; main.querySelectorAll('[data-of]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); updateAll();
    }));
    updateAll();
  }
  function updateAll() {
    const box = $('#og-list'); if (!box) return;
    if (!S.data) { box.innerHTML = Array.from({ length: 8 }, () => '<div class="card skeleton" style="height:76px"></div>').join(''); return; }
    const roster = S.data.roster || members().map((m) => ({ telegram: m.name, username: m.username, active: null, rank: m.rank, points: m.points, ranked: true }));
    const n = roster.length, ranked = roster.filter((r) => r.ranked).length, inactive = roster.filter((r) => r.active === false).length;
    $('#og-stats').innerHTML = [['Total OGs', n, 'users'], ['On leaderboard', ranked, 'trophy'], ['Not ranked yet', n - ranked, 'clock'], ['Inactive', inactive, 'x']]
      .map(([l, v, i]) => `<div class="card stat"><span class="stat__label">${ico(i)}${l}</span><span class="stat__value num">${v}</span></div>`).join('');
    const q = RS.q.trim().toLowerCase().replace(/^@/, '');
    const list = roster.filter((r) => (!q || (r.telegram || '').toLowerCase().replace(/^@/, '').includes(q) || (r.username || '').toLowerCase().includes(q)) &&
      (RS.f === 'all' || (RS.f === 'ranked' && r.ranked) || (RS.f === 'pending' && !r.ranked && r.active !== false) || (RS.f === 'inactive' && r.active === false)));
    if (!list.length) { box.innerHTML = `<div class="empty" style="grid-column:1/-1">${ico('search')}<div>No OGs match.</div></div>`; return; }
    box.innerHTML = list.map((r) => {
      const m = { name: r.telegram || r.username, username: r.username };
      const status = r.active === false ? '<span class="st st--off">Inactive</span>' : r.active === true ? '<span class="st st--on">Active</span>' : '';
      const lb = r.ranked ? `<span class="og-lb">${rankBadge(r.rank)}<b class="num">${fmtN(r.points)}</b><small>pts</small></span>`
        : '<span class="og-lb og-lb--none">Not ranked yet</span>';
      const inner = `${avatar(m, 'av--md')}<span class="og-id"><b>${esc(r.telegram || '@' + r.username)}</b>${r.username ? `<span>@${esc(r.username)} on X</span>` : ''}</span>${status}${lb}`;
      return r.ranked ? `<a href="${href('/stats/' + (r.username || encodeURIComponent(r.telegram)))}" data-link class="card card--link og-row">${inner}</a>`
        : `<div class="card og-row ${r.active === false ? 'og-row--off' : ''}">${inner}</div>`;
    }).join('');
  }

  // ---------- contributor stats
  function findMember(key) {
    const k = String(key || '').toLowerCase();
    return members().find((m) => (m.username || '').toLowerCase() === k) || members().find((m) => m.name.toLowerCase() === k || encodeURIComponent(m.name).toLowerCase() === k);
  }
  function statsIndex(soft) {
    if (soft && $('#picker')) return updatePicker();
    const ms = members();
    main.innerHTML = `
    <section class="page-head"><div class="wrap">
      <span class="pill reveal">Contributor statistics</span>
      <h1 class="reveal d1" style="margin-top:20px">Find an <span class="orange">OG</span></h1>
      <p class="lead reveal d2">Search any contributor to see their rank, points and contribution weight.</p>
    </div></section>
    <section><div class="wrap">
      ${statusAlert()}
      <div class="toolbar"><label class="search">${ico('search')}<input id="pq" type="search" placeholder="Search OG member or X username" autocomplete="off" aria-label="Search contributors"></label></div>
      <div class="picker" id="picker"></div>
    </div></section>
    <section class="section"><div class="wrap">
      <div class="card"><h3>Top 10 by points</h3><p class="muted" style="margin:6px 0 20px;font-size:14px">Total Points as calculated in the sheet</p><div class="bars" id="bars-points"></div></div>
    </div></section>`;
    $('#pq').addEventListener('input', updatePicker);
    $('#pq').addEventListener('keydown', (e) => { if (e.key === 'Enter') { const a = $('#picker a'); if (a) a.click(); } });
    updatePicker();
    void ms;
  }
  function updatePicker() {
    const box = $('#picker'); if (!box) return;
    const q = ($('#pq') ? $('#pq').value : '').trim().toLowerCase().replace(/^@/, '');
    const ms = members();
    if (!S.data) { box.innerHTML = Array.from({ length: 8 }, () => '<div class="card skeleton" style="height:72px"></div>').join(''); return; }
    const list = ms.filter((m) => !q || m.name.toLowerCase().includes(q) || (m.username || '').toLowerCase().includes(q));
    box.innerHTML = list.length ? list.map((m) => `<a href="${href('/stats/' + keyOf(m))}" data-link class="card card--link">${rankBadge(m.rank)}${avatar(m, 'av--md')}
      <span style="min-width:0"><b>${esc(m.name)}</b><span>${m.username ? '@' + esc(m.username) : ''}</span></span><span class="pp num">${fmtC(m.points)}<br><span>pts</span></span></a>`).join('')
      : `<div class="empty" style="grid-column:1/-1">${ico('search')}<div>No contributors match “${esc(q)}”.</div></div>`;
    const bars = (k, id) => {
      const top = [...ms].sort((a, b) => (b[k] || 0) - (a[k] || 0)).slice(0, 10); const max = (top[0] && top[0][k]) || 1;
      const el = $('#' + id); if (el) el.innerHTML = top.map((m) => `<a class="bars__row" href="${href('/stats/' + keyOf(m))}" data-link><span class="n">${esc(m.name)}</span><span class="t"><span style="width:${((m[k] || 0) / max) * 100}%"></span></span><b class="num" style="text-align:right">${fmtC(m[k])}</b></a>`).join('');
    };
    bars('points', 'bars-points');
  }

  function profile(key, soft) {
    const ms = members();
    if (!S.data) { main.innerHTML = `<section class="page-head"><div class="wrap"><div class="skeleton" style="height:90px;max-width:520px"></div><div class="grid g2" style="margin-top:24px"><div class="card skeleton" style="height:320px"></div><div class="card skeleton" style="height:320px"></div></div></div></section>`; return; }
    const m = findMember(key);
    if (!m) { main.innerHTML = `<section class="page-head"><div class="wrap"><h1>Contributor not found</h1><p class="lead">We couldn't find “${esc(key)}” on the current leaderboard.</p><div class="hero__ctas">${L('/stats', 'Search contributors', 'btn btn--primary')}</div></div></section>`; return; }
    const idx = ms.indexOf(m); const above = ms[idx - 1]; const prev = ms[idx - 1], next = ms[idx + 1];
    const n = ms.length; const t = tierOf(m.rank ?? n);
    const gap = above ? Math.max(0, (above.points || 0) - (m.points || 0)) : 0;
    const prog = above && above.points ? Math.min(100, ((m.points || 0) / above.points) * 100) : 100;
    const pct = m.rank ? Math.max(1, Math.ceil((m.rank / n) * 100)) : null;
    const avg = (k) => ms.reduce((s, x) => s + (x[k] || 0), 0) / (n || 1);
    const max = (k) => Math.max(1, ...ms.map((x) => x[k] || 0));
    const link = location.origin + href('/stats/' + keyOf(m));
    main.innerHTML = `
    <section class="page-head"><div class="wrap">
      <div class="prof-head reveal">
        ${avatar(m, 'av--lg')}
        <div style="flex:1;min-width:220px">
          <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:8px">${rankBadge(m.rank)}${moveBadge(m.move)}${tierBadge(t)}</div>
          <h1>${esc(m.name)}</h1>
          ${m.username ? `<a class="h" href="${xUrl(m.username)}" target="_blank" rel="noopener noreferrer">@${esc(m.username)} ${ico('ext')}</a>` : ''}
        </div>
        ${L('/leaderboard', `${ico('chevL')} Leaderboard`, 'btn btn--ghost btn--sm')}
      </div>
    </div></section>
    <section><div class="wrap">
      ${statusAlert()}
      <div class="profile profile--single">
        <div style="display:flex;flex-direction:column;gap:16px">
          <div class="card card--accent reveal d1">
            <div class="split">
              <div><span class="stat__label">Total Points</span>
                <div class="big-pts num"><span class="coin">OG</span><span data-count="${m.points || 0}">${fmtN(m.points)}</span></div></div>
              <div><span class="stat__label">Current Rank</span>
                <div style="font-size:30px;font-weight:700;margin-top:6px">#${m.rank ?? '—'} <span class="muted" style="font-size:15px;font-weight:500">of ${n}</span></div>
                <div class="progress"><span style="width:${prog}%"></span></div>
                <div style="font-size:14px">${above ? `<b class="num">${fmtN(gap)} PTS</b> <span class="muted">to #${above.rank ?? idx}</span>` : '<b class="orange">Leading the program</b>'}</div></div>
            </div>
            <div style="border-top:1px solid var(--line);margin-top:18px;padding-top:16px;display:flex;gap:28px;flex-wrap:wrap">
              <div><span class="stat__label">${ico('bolt')}Contribution Weight</span><div style="font-size:22px;font-weight:700;margin-top:4px" class="orange">${esc(m.weightDisplay || '—')}</div></div>
              <div><span class="stat__label">${ico('chart')}Percentile</span><div style="font-size:22px;font-weight:700;margin-top:4px">${pct ? 'Top ' + pct + '%' : '—'}</div></div>
              <div><span class="stat__label">${ico('star')}Tier</span><div style="font-size:22px;font-weight:700;margin-top:4px;color:${t ? t.color : '#fff'}">${t ? esc(t.name) : '—'}</div></div>
            </div>
          </div>
          <div class="card reveal d2"><h3 style="margin-bottom:6px">Share this profile</h3>
            <div class="share"><code>${esc(location.host)}<b>${esc(href('/stats/' + keyOf(m)))}</b></code><button class="btn btn--primary btn--sm" id="copy">${ico('copy')}Copy link</button></div></div>
          <div class="pager">${prev ? L('/stats/' + keyOf(prev), `${ico('chevL')} #${prev.rank ?? ''} ${esc(prev.name)}`, 'btn btn--ghost btn--sm') : '<span></span>'}
            ${next ? L('/stats/' + keyOf(next), `#${next.rank ?? ''} ${esc(next.name)} ${ico('chevR')}`, 'btn btn--ghost btn--sm') : ''}</div>
        </div>
      </div>
    </div></section>`;
    $('#copy').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(link); toast('Profile link copied'); } catch { toast(link); }
    });
    if (!soft) countUp();
  }

  // ---------- guidelines
  function guidelines() {
    const cats = C.categories || []; const r = C.rules || { do: [], dont: [] };
    main.innerHTML = `
    <section class="page-head"><div class="wrap">
      <span class="pill reveal">Program guidelines</span>
      <h1 class="reveal d1" style="margin-top:20px">How the OG program <span class="orange">works</span></h1>
      <p class="lead reveal d2">Create quality content about Canborsa, get it recorded in the program sheet, and climb the leaderboard. Here's everything you need to know.</p>
    </div></section>
    <section class="section" style="padding-top:20px"><div class="wrap">
      <div class="section__head"><div><p class="eyebrow">The flow</p><h2>From post to leaderboard</h2></div></div>
      <div class="steps">
        <div class="card step reveal"><h3>Create</h3><p>Publish original content about Canborsa on X: posts, videos, quote RTs or Spaces.</p></div>
        <div class="card step reveal d1"><h3>Submit</h3><p>Submit your content through the program's submission flow so it can be reviewed.</p></div>
        <div class="card step reveal d2"><h3>Scored</h3><p>The program team records it in the official sheet, where points and weights are calculated.</p></div>
        <div class="card step reveal d3"><h3>Ranked</h3><p>This portal syncs with the sheet every 5 minutes, so your rank updates automatically.</p></div>
      </div>
    </div></section>
    <section class="section"><div class="wrap">
      <div class="section__head"><div><p class="eyebrow">What counts</p><h2>Contribution categories</h2></div></div>
      <div class="grid g4">${cats.map((c, i) => `<div class="card cat reveal d${(i % 4) + 1}"><span class="ico-box">${ico(c.icon)}</span><h3>${esc(c.label)}</h3><p>${esc(c.text)}</p></div>`).join('')}</div>
      <div class="notice" style="margin-top:16px">${ico('info')}<span>Point values for each category are set in the program's scoring sheet. This portal shows the results exactly as calculated and never re-scores contributions.</span></div>
    </div></section>
    <section class="section"><div class="wrap">
      <div class="section__head"><div><p class="eyebrow">Beyond content</p><h2>Everything you do counts</h2></div></div>
      <div class="grid g4">${(C.beyond || []).map((c, i) => `<div class="card cat reveal d${(i % 4) + 1}"><span class="ico-box">${ico(c.icon)}</span><h3>${esc(c.label)}</h3><p>${esc(c.text)}</p>
        <ul class="list list--do" style="margin-top:4px">${(c.points || []).map((x) => `<li>${ico('check')}<span>${esc(x)}</span></li>`).join('')}</ul></div>`).join('')}</div>
      ${C.moreYouContribute ? `<div class="card card--accent more" style="margin-top:16px">
        <div><span class="ico-box">${ico('bolt')}</span></div>
        <div style="flex:1"><h3 style="font-size:24px">${esc(C.moreYouContribute.title)}</h3><p class="muted" style="margin:8px 0 0;max-width:720px">${esc(C.moreYouContribute.text)}</p>
          <div class="pillars">${(C.moreYouContribute.pillars || []).map((x) => `<div><b>${esc(x.h)}</b><span>${esc(x.p)}</span></div>`).join('')}</div></div>
      </div>` : ''}
    </div></section>
    <section class="section"><div class="wrap grid g2">
      <div class="card"><h3>Do</h3><ul class="list list--do">${r.do.map((x) => `<li>${ico('check')}<span>${esc(x)}</span></li>`).join('')}</ul></div>
      <div class="card"><h3>Don't</h3><ul class="list list--dont">${r.dont.map((x) => `<li>${ico('x')}<span>${esc(x)}</span></li>`).join('')}</ul></div>
    </div></section>
    ${C.zeroTolerance ? `<section class="section" style="padding-top:0"><div class="wrap">
      <div class="ban">
        <div class="ban__head"><span class="ban__ico">${ico('shield')}</span><div><h3>${esc(C.zeroTolerance.title)}</h3><p>${esc(C.zeroTolerance.text)}</p></div></div>
        <div class="ban__grid">
          <ul class="list list--dont">${(C.zeroTolerance.items || []).map((x) => `<li>${ico('x')}<span>${esc(x)}</span></li>`).join('')}</ul>
          <div class="ban__out"><b>What happens</b>${(C.zeroTolerance.outcome || []).map((x) => `<span>${esc(x)}</span>`).join('')}</div>
        </div>
      </div>
    </div></section>` : ''}
    <section class="section"><div class="wrap">
      <div class="section__head"><div><p class="eyebrow">FAQ</p><h2>Questions</h2></div></div>
      <div class="faq">${(C.faq || []).map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div>
      ${C.links && C.links.apply ? `<div class="hero__ctas"><a class="btn btn--primary" href="${esc(C.links.apply)}" target="_blank" rel="noopener">Apply to become an OG ${ico('arrow')}</a></div>` : ''}
    </div></section>`;
  }

  // ---------- rewards
  function rewards() {
    const ms = members(); const tiers = C.tiers || [];
    main.innerHTML = `
    <section class="page-head"><div class="wrap">
      <span class="pill reveal">Rewards &amp; rankings <b>· ${esc(C.season || '')}</b></span>
      <h1 class="reveal d1" style="margin-top:20px">Climb the ranks. <span class="orange">Earn more.</span></h1>
      <p class="lead reveal d2">Your rank on the leaderboard places you in a tier. Higher tiers unlock bigger rewards and perks.</p>
    </div></section>
    <section><div class="wrap">
      ${statusAlert()}
      <div class="tiers">${tiers.map((t, i) => {
        const inTier = ms.filter((m) => m.rank != null && m.rank >= t.from && m.rank <= t.to);
        const range = t.to >= 9999 ? `Rank ${t.from}+` : t.from === t.to ? `Rank ${t.from}` : `Rank ${t.from}–${t.to}`;
        return `<div class="card tiercard reveal d${(i % 4) + 1}" style="--c:${t.color}">
          <span class="tiercard__range">${range}</span><h3>${esc(t.name)}</h3>
          <ul>${(t.rewards || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
          <div><div class="muted" style="font-size:13px;margin-bottom:8px">${inTier.length} OG${inTier.length === 1 ? '' : 's'} in this tier</div>
          <div class="stack">${inTier.slice(0, 7).map((m) => avatar(m)).join('')}${inTier.length > 7 ? `<span class="av more">+${inTier.length - 7}</span>` : ''}</div></div>
        </div>`; }).join('')}</div>
      <div class="notice" style="margin-top:16px">${ico('info')}<span>${esc(C.rewardsNote || '')}</span></div>
    </div></section>
    <section class="section"><div class="wrap grid g2">
      <div class="card"><h3>How rankings work</h3><ul class="list">
        <li>${ico('sheet')}<span>Ranks, Total Points and Contribution Weight come directly from the official program sheet.</span></li>
        <li>${ico('bolt')}<span>Points come from everything you contribute: X content, on-chain activity on Canborsa, referrals, community activity and your overall metrics.</span></li>
        <li>${ico('star')}<span>The more you contribute, the more points you earn. Consistency, quality and range across categories climb the fastest.</span></li>
        <li>${ico('refresh')}<span>The portal checks the sheet every 5 minutes and updates as soon as anything changes.</span></li>
        <li>${ico('chart')}<span>Movement arrows show how many places an OG moved since the previous update.</span></li>
        <li>${ico('shield')}<span>Rewards are allocated by the Canborsa team based on final season standings.</span></li>
      </ul></div>
      <div class="card"><h3>Find your tier</h3><p class="muted" style="font-size:14px;margin:6px 0 16px">Type your X username</p>
        <label class="search" style="max-width:none">${ico('search')}<input id="tq" type="search" placeholder="@username" autocomplete="off" aria-label="Find your tier"></label>
        <div id="tier-out" style="margin-top:16px"></div></div>
    </div></section>`;
    $('#tq').addEventListener('input', (e) => {
      const q = e.target.value.trim().toLowerCase().replace(/^@/, ''); const out = $('#tier-out');
      if (!q) { out.innerHTML = ''; return; }
      const m = ms.find((x) => (x.username || '').toLowerCase() === q) || ms.find((x) => (x.username || '').toLowerCase().startsWith(q) || x.name.toLowerCase().includes(q));
      if (!m) { out.innerHTML = '<p class="muted">No OG found with that username.</p>'; return; }
      const t = tierOf(m.rank ?? ms.length);
      out.innerHTML = `<a href="${href('/stats/' + keyOf(m))}" data-link class="card card--link" style="display:flex;align-items:center;gap:14px">${rankBadge(m.rank)}${avatar(m, 'av--md')}
        <span style="flex:1"><b>${esc(m.name)}</b><br><span class="muted" style="font-size:13px">${fmtN(m.points)} pts</span></span>${tierBadge(t)}</a>`;
    });
  }

  function notFound() {
    main.innerHTML = `<section class="page-head"><div class="wrap"><h1>Page not found</h1><p class="lead">That page doesn't exist.</p><div class="hero__ctas">${L('/', 'Back to dashboard', 'btn btn--primary')}</div></div></section>`;
  }

  // ------------------------------------------------------------ chrome
  const burger = $('#burger'), nav = $('#nav');
  function closeMenu() { nav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); }
  burger.addEventListener('click', () => { const o = !nav.classList.contains('open'); nav.classList.toggle('open', o); burger.setAttribute('aria-expanded', String(o)); });
  addEventListener('scroll', () => $('#topbar').classList.toggle('is-scrolled', scrollY > 8), { passive: true });
  const lk = C.links || {};
  if (lk.app) $('#cta-app').href = lk.app; else $('#cta-app').remove();
  $('#footer-links').innerHTML = [lk.x && `<a href="${esc(lk.x)}" target="_blank" rel="noopener">X / Twitter</a>`, lk.app && `<a href="${esc(lk.app)}" target="_blank" rel="noopener">Canborsa App</a>`,
    lk.docs && `<a href="${esc(lk.docs)}" target="_blank" rel="noopener">Docs</a>`, lk.support && `<a href="${esc(lk.support)}" target="_blank" rel="noopener">Support</a>`].filter(Boolean).join('');

  document.addEventListener('error', (e) => { if (e.target.tagName === 'IMG' && e.target.closest('.av')) e.target.remove(); }, true);

  // ------------------------------------------------------------ boot
  async function refresh() {
    try {
      const changed = await load(); S.loadError = null;
      if (changed) { route(!S.firstPaint); S.firstPaint = false; } else renderSync();
    } catch (e) {
      S.loadError = e; renderSync();
      if (S.firstPaint) { route(); S.firstPaint = false; }
    }
  }
  route(); // paint skeletons immediately
  refresh();
  setInterval(() => { if (!document.hidden) refresh(); }, (C.pollSeconds || 60) * 1000);
  setInterval(renderSync, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
})();
