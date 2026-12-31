/* ============================================================
   MLive — раздел стримов. Подключается после mchat-live-i18n.js и mchat-live-ghost.js.
   Вход:  mxLive.open()   (Настройки → MLive)
   Видео: ZEGOCLOUD Express (тот же /vendor/zego.js, что и в звонках). Чат/лайки/счётчики — сокет Mchat (события live:*).
   ============================================================ */
(function () {
  'use strict';
  const t = window.mlT, G = window.MxGhost;
  if (!t) { console.warn('mchat-live: нет текстов'); return; }

  /* ---------- утилиты ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = (m) => { try { if (window.showToast) window.showToast(m); } catch (e) { /* noop */ } };
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const vibrate = (n) => { try { navigator.vibrate && navigator.vibrate(n); } catch (e) { /* noop */ } };
  const pad = (n) => String(n).padStart(2, '0');
  const clock = (sec) => { sec = Math.max(0, Math.floor(sec)); const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60; return (h ? h + ':' + pad(m) : m) + ':' + pad(s); };
  const dur = (sec) => { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60); if (h) return h + ' ' + t('h') + ' ' + m + ' ' + t('m'); if (m) return m + ' ' + t('m'); return sec + ' ' + t('s'); };
  const num = (n) => { n = +n || 0; return n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'K' : String(n); };
  const dateFmt = (iso) => { try { const lg = (window.I18N && I18N.lang) || 'ru'; return new Date(iso).toLocaleString(({ ru: 'ru-RU', en: 'en-GB', es: 'es-ES', tr: 'tr-TR', zh: 'zh-CN' })[lg] || 'en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return String(iso).slice(0, 16); } };
  const hue = (nick) => hash(String(nick).toLowerCase()) % 360;
  const avatar = (nick, size) => `<span class="ml-av" style="--h:${hue(nick)};width:${size || 40}px;height:${size || 40}px;font-size:${Math.round((size || 40) * 0.44)}px">${esc(Array.from(nick)[0] || '?').toUpperCase()}</span>`;
  const ico = {
    x: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    back: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    gear: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>',
    eye: '<svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    heart: '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-8-5.2-8-11a4.6 4.6 0 018-3 4.6 4.6 0 018 3c0 5.8-8 11-8 11z"/></svg>',
    refresh: '<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M21 12a9 9 0 11-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg>',
    mic: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v4"/></svg>',
    micoff: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" viewBox="0 0 24 24"><path d="M2 2l20 20M9 9v2a3 3 0 005 2M15 9.3V5a3 3 0 00-5.9-.8M5 11a7 7 0 0011 5.7M19 11a7 7 0 01-.7 3M12 18v4"/></svg>',
    cam: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><rect x="2" y="6" width="14" height="12" rx="3"/><path d="M16 10l6-3v10l-6-3"/></svg>',
    camoff: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M2 2l20 20M16 16v2H5a3 3 0 01-3-3V9a3 3 0 013-3h1M10 6h3a3 3 0 013 3v1l6-3v10"/></svg>',
    flip: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M3 12a9 9 0 0115-6.7L21 8M21 3v5h-5M21 12a9 9 0 01-15 6.7L3 16M3 21v-5h5"/></svg>',
    send: '<svg width="20" height="20" fill="currentColor" viewBox="0 0 24 24"><path d="M3 20l18-8L3 4v6l12 2-12 2z"/></svg>',
    vol: '<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M11 5L6 9H2v6h4l5 4zM15.5 8.5a5 5 0 010 7M19 5a9 9 0 010 14"/></svg>',
  };

  /* ---------- API ---------- */
  async function api(path, opts) {
    opts = opts || {};
    const res = await fetch('/api/live' + path, { method: opts.method || 'GET', credentials: 'same-origin', headers: opts.body ? { 'Content-Type': 'application/json' } : undefined, body: opts.body ? JSON.stringify(opts.body) : undefined });
    let d = null; try { d = await res.json(); } catch (e) { /* пусто */ }
    if (!res.ok) { const er = new Error((d && d.error) || 'http_' + res.status); er.code = d && d.error; er.status = res.status; throw er; }
    return d;
  }
  const ERRK = { live_bad_nick: 'e_bad_nick', live_nick_taken: 'e_nick_taken', live_nick_reserved: 'e_nick_reserved', live_too_many_profiles: 'e_too_many', live_disabled: 'e_disabled', live_not_found: 'e_not_found', live_rate: 'e_rate', live_title_required: 'e_title', live_not_streamer: 'e_not_streamer', cam_denied: 'cam_denied', zego: 'e_connect' };
  const errText = (e) => t(ERRK[e && e.code] || 'e_generic');

  /* ---------- состояние ---------- */
  const M = { root: null, me: null, tab: 'watch', view: 'home', streams: [], poll: null, cur: null, preview: null, previewFacing: 'user', gateCancel: false, ping: null, timer: null, likeBuf: 0, likeTimer: null, tipsReady: false };
  const tipKey = (name) => 'mlive_tip_' + (M.me && M.me.profile ? M.me.profile.id : 'x') + '_' + name;
  const tipSeen = (name) => { try { return localStorage.getItem(tipKey(name)) === '1'; } catch (e) { return true; } };
  const tipMark = (name, v) => { try { localStorage.setItem(tipKey(name), v === false ? '0' : '1'); } catch (e) { /* noop */ } };
  const isStreamer = () => !!(M.me && M.me.profile && M.me.profile.mode === 'STREAMER');

  /* ---------- ZEGO ---------- */
  let zegoP = null;
  function loadZego() {
    if (typeof window.mxLoadZego === 'function') return window.mxLoadZego();
    if (window.ZegoExpressEngine) return Promise.resolve(window.ZegoExpressEngine);
    if (zegoP) return zegoP;
    zegoP = new Promise((resolve, reject) => { const sc = document.createElement('script'); sc.src = '/vendor/zego.js?v=3.12.0'; sc.onload = () => (window.ZegoExpressEngine ? resolve(window.ZegoExpressEngine) : reject(new Error('zego_missing'))); sc.onerror = () => { zegoP = null; reject(new Error('zego_load_failed')); }; document.head.appendChild(sc); });
    return zegoP;
  }

  /* ---------- открыть / закрыть ---------- */
  async function open() {
    if (M.root) return;
    M.root = document.createElement('div'); M.root.className = 'ml'; M.root.id = 'ml-root';
    document.body.appendChild(M.root); document.body.classList.add('ml-open');
    M.root.innerHTML = '<div class="ml-load"><i></i></div>';
    try { M.me = await api('/me'); } catch (e) { toast(errText(e)); close(true); return; }
    // если мой эфир ещё идёт (страницу обновили) — вернуться в него нельзя (видео оборвалось), сервер закроет его по таймауту
    if (!M.me.profile) renderGate(false); else { M.tab = isStreamer() ? 'studio' : 'watch'; renderHome(); }
  }
  async function close(force) {
    if (!M.root) return;
    if (!force && M.cur && M.cur.kind === 'live' && !confirm(t('end_confirm'))) return;
    if (M.cur) await leaveCurrent(true);
    stopPreview(); clearInterval(M.poll); clearInterval(M.timer); G && G.hide();
    M.root.remove(); M.root = null; document.body.classList.remove('ml-open'); M.view = 'home';
  }

  /* ---------- экран входа: ник + кто ты ---------- */
  function renderGate(cancelable) {
    M.view = 'gate'; M.gateCancel = !!cancelable; stopPreview(); clearInterval(M.poll);
    const accounts = (M.me && M.me.profiles) || [];
    const canNew = accounts.length < ((M.me && M.me.maxProfiles) || 3);
    const list = accounts.length ? `<div class="ml-acc"><div class="ml-lbl">${t('my_accounts')}</div>${accounts.map((a) => `<button class="ml-accbtn" data-pid="${a.id}">${avatar(a.nick, 36)}<span><b>${esc(a.nick)}</b><small>${t('enter_as')} · ${a.mode === 'STREAMER' ? t('streamer') : t('viewer')}</small></span></button>`).join('')}</div>` : '';
    const form = canNew ? `<div class="ml-lbl">${accounts.length ? t('new_nick') : t('gate_title')}</div>
      <input class="ml-input" id="ml-nick" maxlength="20" placeholder="${t('nick_ph')}" autocomplete="off" autocapitalize="off" spellcheck="false">
      <div class="ml-hint">${t('nick_hint')}</div>
      <div class="ml-lbl">${t('who_are_you')}</div>
      <div class="ml-roles"><button data-role="VIEWER" class="on"><b>${t('viewer')}</b><small>${t('viewer_d')}</small></button><button data-role="STREAMER"><b>${t('streamer')}</b><small>${t('streamer_d')}</small></button></div>
      <button class="ml-primary" data-a="create">${accounts.length ? t('create_enter') : t('enter')}</button>` : '';
    M.root.innerHTML = `<div class="ml-gate"><button class="ml-x" data-a="${cancelable ? 'cancel' : 'close'}">${cancelable ? ico.back : ico.x}</button>
      <div class="ml-gate-g">${G.svg('joy', 'mlg-svg big')}</div><h1>${accounts.length ? 'MLive' : t('gate_title')}</h1><p>${t('gate_sub')}</p>${list}${form}<div class="ml-err" id="ml-err"></div></div>`;
    let role = 'VIEWER';
    M.root.onclick = async (e) => {
      const b = e.target.closest('button'); if (!b) return;
      try {
        if (b.dataset.a === 'close') return close();
        if (b.dataset.a === 'cancel') return renderHome();
        if (b.dataset.role) { role = b.dataset.role; $$('.ml-roles button').forEach((x) => x.classList.toggle('on', x === b)); return; }
        if (b.dataset.pid) { M.me = await api('/profile/switch', { method: 'POST', body: { profileId: b.dataset.pid } }); M.tab = isStreamer() ? 'studio' : 'watch'; return renderHome(); }
        if (b.dataset.a === 'create') {
          const nick = $('#ml-nick').value.trim();
          M.me = await api('/profile', { method: 'POST', body: { nick, mode: role } });
          M.tab = role === 'STREAMER' ? 'studio' : 'watch'; return renderHome();
        }
      } catch (er) { const box = $('#ml-err'); if (box) box.textContent = errText(er); }
    };
    const inp = $('#ml-nick'); if (inp) inp.onkeydown = (e) => { if (e.key === 'Enter') $('[data-a="create"]').click(); };
  }

  /* ---------- главный экран: вкладки Эфиры / Студия / Аналитика ---------- */
  function tabsHtml() {
    const s = isStreamer();
    const tab = (id, label, svg) => `<button class="ml-tab ${M.tab === id ? 'on' : ''}" data-tab="${id}">${svg}<span>${label}</span></button>`;
    const play = '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="14" rx="3"/><path d="M10 9l5 3-5 3zM8 22h8"/></svg>';
    const cam = '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="9"/></svg>';
    const bars = '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" viewBox="0 0 24 24"><path d="M5 21V10M12 21V3M19 21v-7"/></svg>';
    return `<nav class="ml-tabs" id="ml-tabs">${tab('watch', t('tab_watch'), play)}${s ? tab('studio', t('tab_studio'), cam) + tab('stats', t('tab_stats'), bars) : ''}</nav>`;
  }
  function renderHome() {
    M.view = 'home'; clearInterval(M.poll); clearInterval(M.timer);
    const p = M.me.profile;
    if (M.tab !== 'watch' && !isStreamer()) M.tab = 'watch';
    M.root.innerHTML = `<div class="ml-home"><header class="ml-hd"><div class="ml-brand">ML<i>i</i>ve<span class="ml-livedot"></span></div><div class="ml-me">${avatar(p.nick, 30)}<b>${esc(p.nick)}</b><span class="ml-pill ${isStreamer() ? 's' : 'v'}">${isStreamer() ? t('streamer') : t('viewer')}</span></div><button class="ml-ib" id="ml-gear" data-a="settings">${ico.gear}</button><button class="ml-ib" data-a="close">${ico.x}</button></header>
      ${tabsHtml()}<main class="ml-main" id="ml-main"></main><button class="ml-fab" id="ml-fab" data-a="tips" aria-label="tips">${G.svg('happy', 'mlg-svg')}</button></div>`;
    M.root.onclick = (e) => {
      const b = e.target.closest('[data-a],[data-tab],[data-sid]'); if (!b) return;
      if (b.dataset.tab) { M.tab = b.dataset.tab; stopPreview(); renderHome(); return; }
      if (b.dataset.sid) return watch(b.dataset.sid);
      const a = b.dataset.a;
      if (a === 'close') close(); else if (a === 'settings') openSettings(); else if (a === 'tips') startTips(true); else if (a === 'refresh') loadList();
    };
    renderTab();
    setTimeout(() => startTips(false), 700);
  }
  function renderTab() {
    const main = $('#ml-main'); if (!main) return;
    clearInterval(M.poll);
    if (M.tab === 'watch') { main.innerHTML = `<div class="ml-sec-h"><h2>${t('live_now')}</h2><button class="ml-ib sm" id="ml-refresh" data-a="refresh" title="${t('refresh')}">${ico.refresh}</button></div><div class="ml-grid" id="ml-list"></div>`; loadList(); M.poll = setInterval(loadList, 8000); }
    else if (M.tab === 'studio') renderStudioSetup(main);
    else if (M.tab === 'stats') renderStats(main);
  }
  async function loadList() {
    const box = $('#ml-list'); if (!box) return;
    try {
      const r = await api('/streams'); M.streams = r.streams;
      if (!r.streams.length) { box.innerHTML = `<div class="ml-empty"><div>${G.svg('sleepy', 'mlg-svg')}</div><b>${t('nobody_live')}</b><p>${t('nobody_live_d')}</p></div>`; return; }
      box.innerHTML = r.streams.map((s) => `<button class="ml-card" data-sid="${s.id}" style="--h:${hue(s.host.nick)}"><div class="ml-card-bg"></div><span class="ml-badge">${t('on_air')}</span>${s.following ? `<span class="ml-fol">${t('following_badge')}</span>` : ''}<div class="ml-card-b">${avatar(s.host.nick, 44)}<div class="ml-card-t"><b>${esc(s.title)}</b><small>${esc(s.host.nick)}</small></div></div><div class="ml-card-s"><span>${ico.eye} ${num(s.viewers)}</span><span>${ico.heart} ${num(s.likes)}</span></div></button>`).join('');
    } catch (e) { /* молча: попробуем при следующем обновлении */ }
  }

  /* ---------- подсказки приведения ---------- */
  const LBL = () => ({ next: t('g_next'), back: t('g_back'), skip: t('g_skip'), done: t('g_done') });
  const TOURS = {
    home: () => [{ text: t('gv1'), face: 'happy' }, { sel: '#ml-list', text: t('gv2'), face: 'joy' }, { sel: '#ml-refresh', text: t('gv3'), face: 'think' }, { sel: '#ml-gear', text: t('gv4'), face: 'wink' }],
    watch: () => [{ sel: '#mlw-host', text: t('gw1'), face: 'happy' }, { sel: '#mlw-stats', text: t('gw2'), face: 'surprised' }, { sel: '#mlw-stage', text: t('gw3'), face: 'love', pos: 'top' }, { sel: '#mlw-input', text: t('gw4'), face: 'joy' }],
    studio: () => [{ sel: '#mls-title', text: t('gs1'), face: 'happy' }, { sel: '#mls-preview', text: t('gs2'), face: 'wink' }, { sel: '#mls-tools', text: t('gs3'), face: 'think' }, { sel: '#mls-go', text: t('gs4'), face: 'cheer' }],
    live: () => [{ sel: '#mlw-stats', text: t('gl1'), face: 'cheer' }, { sel: '#mlw-chat', text: t('gl2'), face: 'joy' }, { sel: '#mls-end', text: t('gl3'), face: 'happy' }],
    stats: () => [{ sel: '#mla-totals', text: t('ga1'), face: 'surprised' }, { sel: '#mla-list', text: t('ga2'), face: 'happy' }],
  };
  /** Какая экскурсия относится к текущему экрану. */
  const tourName = () => (M.cur ? (M.cur.kind === 'live' ? 'live' : 'watch') : M.view !== 'home' ? null : M.tab === 'studio' ? 'studio' : M.tab === 'stats' ? 'stats' : 'home');
  /** auto=false: сама, один раз на экран (первый — с вопросом «показать?»). force=true: по нажатию на привидение в углу. */
  function startTips(force) {
    const name = tourName(); if (!name || !G || !M.root) return;
    if (!force && tipSeen(name)) return;
    if (!force && tipSeen('off')) return;
    const run = () => G.tour(TOURS[name](), LBL(), { onDone: () => tipMark(name) });
    if (force) return run();
    const first = !tipSeen('asked');
    if (!first) return run();
    tipMark('asked');
    G.say(t(isStreamer() ? 'gi_ask_s' : 'gi_ask_v'), 'wink', {
      html: `<div class="mlg-btns"><button class="mlg-skip" data-gact="no">${t('gi_no')}</button><span style="flex:1"></span><button class="mlg-next" data-gact="yes">${t('gi_yes')}</button></div>`,
      onAct: (a) => { if (a === 'yes') run(); else { ['home', 'watch', 'studio', 'live', 'stats'].forEach((n) => tipMark(n)); tipMark('off'); G.say(t('gi_ok'), 'joy', { autoHide: 4200 }); } },
    });
  }
  function resetTips() { ['home', 'watch', 'studio', 'live', 'stats', 'asked', 'off'].forEach((n) => tipMark(n, false)); }

  /* ---------- настройки ---------- */
  function sheet(title, inner) {
    const w = document.createElement('div'); w.className = 'ml-sheetwrap';
    w.innerHTML = `<div class="ml-sheet"><div class="ml-grip"></div><div class="ml-sheet-h"><b>${title}</b><button class="ml-ib sm" data-c>${ico.x}</button></div><div class="ml-sheet-b">${inner}</div></div>`;
    const closeIt = () => { w.classList.add('out'); setTimeout(() => w.remove(), 160); };
    w.addEventListener('mousedown', (e) => { if (e.target === w) closeIt(); });
    $('[data-c]', w).onclick = closeIt; w.close = closeIt;
    (M.root || document.body).appendChild(w);
    return w;
  }
  function openSettings() {
    const p = M.me.profile, s = isStreamer();
    const w = sheet(t('settings'), `<div class="ml-prof">${avatar(p.nick, 52)}<div><b>${esc(p.nick)}</b><small>${t('linked_to')} · ${p.followers} ${t('subscribers')}</small></div></div>
      <div class="ml-lbl">${t('mode_label')}</div><div class="ml-seg"><button data-mode="VIEWER" class="${s ? '' : 'on'}">${t('viewer')}</button><button data-mode="STREAMER" class="${s ? 'on' : ''}">${t('streamer')}</button></div><div class="ml-hint">${t(s ? 'mode_hint_s' : 'mode_hint_v')}</div>
      <button class="ml-row" data-a="switch">${t('switch_account')}<span>›</span></button><button class="ml-row" data-a="tips">${t('replay_tips')}<span>›</span></button>
      <button class="ml-row danger" data-a="out">${t('sign_out')}<span>›</span></button><div class="ml-hint">${t('sign_out_d')}</div>`);
    w.onclick = async (e) => {
      const b = e.target.closest('button'); if (!b || b.hasAttribute('data-c')) return;
      try {
        if (b.dataset.mode) { if ((b.dataset.mode === 'STREAMER') === s) return; M.me = await api('/mode', { method: 'POST', body: { mode: b.dataset.mode } }); w.close(); M.tab = isStreamer() ? 'studio' : 'watch'; return renderHome(); }
        if (b.dataset.a === 'switch') { w.close(); return renderGate(true); }
        if (b.dataset.a === 'tips') { resetTips(); w.close(); return setTimeout(() => startTips(false), 250); }
        if (b.dataset.a === 'out') { w.close(); M.me = await api('/logout', { method: 'POST' }); return renderGate(false); }
      } catch (er) { toast(errText(er)); }
    };
  }

  /* ---------- общая «сцена» эфира (просмотр и студия) ---------- */
  function stageHtml(kind, host, st) {
    const live = kind === 'live';
    const top = live
      ? `<div class="mlw-top"><span class="mlw-onair"><i></i>${t('on_air')}</span><span class="mlw-time" id="mlw-time">0:00</span><div class="mlw-stats" id="mlw-stats"><span>${ico.eye}<b id="mlw-v-n">0</b></span><span>${ico.heart}<b id="mlw-l-n">0</b></span></div><button class="mlw-end" id="mls-end" data-a="end">${t('end_stream')}</button></div>`
      : `<div class="mlw-top"><button class="mlw-circle" data-a="leave">${ico.back}</button><div class="mlw-host" id="mlw-host">${avatar(host.nick, 38)}<div class="mlw-host-t"><b>${esc(host.nick)}</b><small><span id="mlw-fol-n">${host.followers}</span> ${t('subscribers')}</small></div>${host.isMe ? '' : `<button class="mlw-sub ${host.following ? 'on' : ''}" id="mlw-sub" data-a="sub">${host.following ? t('subscribed') : t('subscribe')}</button>`}</div><div class="mlw-stats" id="mlw-stats"><span>${ico.eye}<b id="mlw-v-n">${st.viewers}</b></span><span>${ico.heart}<b id="mlw-l-n">${st.likes}</b></span></div></div>`;
    const tools = live ? `<div class="mlw-tools" id="mls-tools"><button data-a="mic" id="mls-mic">${ico.mic}</button><button data-a="cam" id="mls-cam">${ico.cam}</button><button data-a="flip">${ico.flip}</button></div>` : '';
    return `<div class="mlw ${live ? 'is-live' : ''}" id="mlw"><div class="mlw-stage" id="mlw-stage"><video id="mlw-v" playsinline autoplay ${live ? 'muted' : ''}></video><div class="mlw-ph" id="mlw-ph"><i></i><span>${t('connecting')}</span></div>${top}<button class="mlw-snd" id="mlw-snd" data-a="snd" hidden>${ico.vol}<span>${t('unmute')}</span></button>${tools}<div class="mlw-hearts" id="mlw-hearts"></div>${live ? '' : `<div class="mlw-tip" id="mlw-tip">${t('tap_to_like')}</div>`}<div class="mlw-gh" id="mlw-gh"></div></div>
      <aside class="mlw-side"><div class="mlw-chat" id="mlw-chat"></div><form class="mlw-input" id="mlw-input" autocomplete="off"><input id="mlw-msg" maxlength="200" placeholder="${t('say_something')}"><button type="submit" aria-label="${t('send')}">${ico.send}</button></form></aside></div>`;
  }
  function addChat(msg, notice) {
    const box = $('#mlw-chat'); if (!box) return;
    if (msg && M.cur) { M.cur.seen = M.cur.seen || new Set(); if (M.cur.seen.has(msg.id)) return; M.cur.seen.add(msg.id); }
    const d = document.createElement('div');
    if (notice) { d.className = 'mlw-msg notice'; d.textContent = notice; }
    else { d.className = 'mlw-msg' + (msg.host ? ' host' : ''); d.innerHTML = `<b style="--h:${hue(msg.nick)}">${esc(msg.nick)}</b> <span>${esc(msg.text)}</span>`; }
    box.appendChild(d);
    while (box.children.length > 80) box.removeChild(box.firstChild);
    box.scrollTop = box.scrollHeight;
  }
  function setStats(v, l) { const a = $('#mlw-v-n'), b = $('#mlw-l-n'); if (a) a.textContent = num(v); if (b) b.textContent = num(l); }
  function heart(x, y, big) {
    const box = $('#mlw-hearts'); if (!box || box.children.length > 60) return;
    const h = document.createElement('i'); h.className = 'mlw-heart' + (big ? ' big' : '');
    h.style.left = x + 'px'; h.style.top = y + 'px'; h.style.setProperty('--dx', (Math.random() * 90 - 45).toFixed(0) + 'px'); h.style.setProperty('--r', (Math.random() * 50 - 25).toFixed(0) + 'deg');
    h.innerHTML = '<svg viewBox="0 0 24 24" width="100%" height="100%"><path fill="hsl(' + ((340 + Math.random() * 40) % 360).toFixed(0) + ',90%,62%)" d="M12 21s-8-5.2-8-11a4.6 4.6 0 018-3 4.6 4.6 0 018 3c0 5.8-8 11-8 11z"/></svg>';
    box.appendChild(h); setTimeout(() => h.remove(), 1700);
  }
  function remoteBurst(n) {
    const st = $('#mlw-stage'); if (!st) return; const r = st.getBoundingClientRect();
    const k = Math.min(8, n); for (let i = 0; i < k; i++) setTimeout(() => heart(r.width - 40 - Math.random() * 30, r.height - 120), i * 90);
  }
  function bindStage(w) {
    const st = $('#mlw-stage');
    st.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button,a,input,form')) return;
      const r = st.getBoundingClientRect(); heart(e.clientX - r.left, e.clientY - r.top, true); vibrate(8);
      const tip = $('#mlw-tip'); if (tip) tip.classList.add('hide');
      M.likeBuf += 1; if (!M.likeTimer) M.likeTimer = setTimeout(flushLikes, 900);
      const v = $('#mlw-l-n'); if (v && w) { w.likes = (w.likes || 0) + 1; v.textContent = num(w.likes); }
    });
    $('#mlw-input').onsubmit = async (e) => {
      e.preventDefault(); const inp = $('#mlw-msg'); const text = inp.value.trim(); if (!text || !M.cur) return; inp.value = '';
      try { const r = await api('/streams/' + M.cur.id + '/chat', { method: 'POST', body: { text } }); if (r.msg) addChat(r.msg); }
      catch (er) { toast(errText(er)); inp.value = text; }
    };
    const snd = $('#mlw-snd'); if (snd) snd.onclick = () => { const v = $('#mlw-v'); if (v) { v.muted = false; v.play().catch(() => {}); } snd.hidden = true; };
  }
  async function flushLikes() {
    M.likeTimer = null; const n = M.likeBuf; M.likeBuf = 0;
    if (!n || !M.cur) return;
    try { await api('/streams/' + M.cur.id + '/like', { method: 'POST', body: { n: Math.min(100, n) } }); } catch (e) { /* не страшно */ }
  }

  /* ---------- зритель: просмотр эфира ---------- */
  async function watch(id) {
    stopPreview(); clearInterval(M.poll);
    let r;
    try { r = await api('/streams/' + id + '/join', { method: 'POST' }); } catch (er) { toast(errText(er)); return loadList(); }
    M.view = 'watch';
    M.cur = { kind: 'watch', id, host: r.host, likes: r.stream.likes, seen: new Set(), zg: null, remote: null };
    M.root.innerHTML = stageHtml('watch', r.host, r.stream);
    r.chat.forEach((m) => addChat(m));
    bindStage(M.cur);
    M.root.onclick = async (e) => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'leave') { await leaveCurrent(); return renderHome(); }
      if (b.dataset.a === 'sub') toggleSub();
    };
    M.ping = setInterval(pingNow, 15000);
    setTimeout(() => startTips(false), 900);
    try { await connectViewer(M.cur, r.zego); }
    catch (er) { console.error('[mlive] viewer connect', er); const ph = $('#mlw-ph'); if (ph) ph.innerHTML = `<span>${t(er && er.code === 'live_disabled' ? 'e_disabled' : 'e_connect')}</span>`; }
  }
  async function toggleSub() {
    const w = M.cur; if (!w) return; const on = !w.host.following;
    try { const r = await api('/follow/' + w.host.id, { method: on ? 'POST' : 'DELETE' }); w.host.following = r.following; const b = $('#mlw-sub'); if (b) { b.classList.toggle('on', r.following); b.textContent = r.following ? t('subscribed') : t('subscribe'); } const n = $('#mlw-fol-n'); if (n) n.textContent = r.followers; vibrate(10); }
    catch (er) { toast(errText(er)); }
  }
  async function connectViewer(w, z) {
    const Zego = await loadZego(); const zg = new Zego(z.appId, z.server); w.zg = zg; w.playId = z.streamId;
    try { zg.setLogConfig({ logLevel: 'warn', remoteLogLevel: 'warn' }); zg.setDebugVerbose(false); } catch (e) { /* старый SDK */ }
    const video = $('#mlw-v');
    zg.on('roomStreamUpdate', async (rid, type, list) => {
      if (M.cur !== w) return;
      for (const st of list) {
        if (st.streamID !== z.streamId) continue;
        if (type === 'ADD') {
          try {
            const rs = await zg.startPlayingStream(st.streamID); if (M.cur !== w) return; w.remote = rs;
            video.srcObject = rs; video.muted = false;
            video.play().then(() => { const s = $('#mlw-snd'); if (s) s.hidden = true; }).catch(() => { video.muted = true; video.play().catch(() => {}); const s = $('#mlw-snd'); if (s) s.hidden = false; });
            const ph = $('#mlw-ph'); if (ph) ph.hidden = true;
          } catch (e) { console.error('[mlive] play failed', e); }
        } else {
          try { zg.stopPlayingStream(st.streamID); } catch (e) { /* noop */ }
          video.srcObject = null; const ph = $('#mlw-ph'); if (ph) { ph.hidden = false; ph.innerHTML = `<i></i><span>${t('host_paused')}</span>`; }
        }
      }
    });
    zg.on('roomStateChanged', (rid, reason, code) => {
      if (M.cur !== w) return;
      if (reason === 'LOGIN_FAILED' || reason === 'KICKOUT' || reason === 'RECONNECT_FAILED') { console.error('[mlive] room', reason, code); const ph = $('#mlw-ph'); if (ph) { ph.hidden = false; ph.innerHTML = `<span>${t('e_connect')} (${code})</span>`; } }
    });
    zg.on('tokenWillExpire', async () => { try { const r = await api('/streams/' + w.id + '/token', { method: 'POST' }); zg.renewToken(r.token); } catch (e) { /* noop */ } });
    await zg.loginRoom(z.roomId, z.token, { userID: z.userId, userName: M.me.profile.nick }, { userUpdate: false });
  }

  /* ---------- стример: подготовка (предпросмотр) ---------- */
  function renderStudioSetup(main) {
    main.innerHTML = `<div class="mls"><div class="mls-prev" id="mls-preview"><video id="mls-pv" playsinline autoplay muted></video><div class="mlw-ph" id="mls-ph"><i></i><span>${t('connecting')}</span></div><div class="mls-hint">${t('preview_hint')}</div></div>
      <div class="mls-form"><h2>${t('studio_title')}</h2><input class="ml-input" id="mls-title" maxlength="60" placeholder="${t('title_ph')}" autocomplete="off">
      <div class="mls-tools" id="mls-tools"><button data-a="pmic" class="on" id="mls-pmic">${ico.mic}<span>${t('mic')}</span></button><button data-a="pcam" class="on" id="mls-pcam">${ico.cam}<span>${t('camera')}</span></button><button data-a="pflip">${ico.flip}<span>${t('flip')}</span></button></div>
      <div class="ml-err" id="mls-err"></div><button class="ml-primary go" id="mls-go" data-a="golive"><i></i>${t('go_live')}</button></div></div>`;
    main.onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a;
      if (a === 'pmic' && M.preview) { const on = !b.classList.contains('on'); b.classList.toggle('on', on); M.preview.getAudioTracks().forEach((x) => { x.enabled = on; }); }
      else if (a === 'pcam' && M.preview) { const on = !b.classList.contains('on'); b.classList.toggle('on', on); M.preview.getVideoTracks().forEach((x) => { x.enabled = on; }); }
      else if (a === 'pflip') { M.previewFacing = M.previewFacing === 'user' ? 'environment' : 'user'; startPreview(); }
      else if (a === 'golive') goLive();
    };
    startPreview();
  }
  async function startPreview() {
    stopPreview();
    const v = $('#mls-pv'); if (!v) return;
    try {
      M.preview = await navigator.mediaDevices.getUserMedia({ audio: true, video: { facingMode: M.previewFacing, width: { ideal: 1280 }, height: { ideal: 720 } } });
      v.srcObject = M.preview; v.classList.toggle('mirror', M.previewFacing === 'user');
      const ph = $('#mls-ph'); if (ph) ph.hidden = true;
    } catch (e) { const ph = $('#mls-ph'); if (ph) { ph.hidden = false; ph.innerHTML = `<span>${t('cam_denied')}</span>`; } }
  }
  function stopPreview() { if (M.preview) { try { M.preview.getTracks().forEach((x) => x.stop()); } catch (e) { /* noop */ } M.preview = null; } }

  /* ---------- стример: эфир ---------- */
  async function goLive() {
    const title = ($('#mls-title').value || '').trim(); const err = $('#mls-err'); err.textContent = '';
    if (!title) { err.textContent = t('e_title'); return $('#mls-title').focus(); }
    const go = $('#mls-go'); go.disabled = true;
    const facing = M.previewFacing;
    let r;
    try { r = await api('/streams', { method: 'POST', body: { title } }); } catch (er) { err.textContent = errText(er); go.disabled = false; return; }
    stopPreview();
    M.view = 'live';
    M.cur = { kind: 'live', id: r.stream.id, host: r.host, likes: 0, seen: new Set(), zg: null, local: null, startedAt: Date.now(), micOn: true, camOn: true, facing };
    M.root.innerHTML = stageHtml('live', r.host, { viewers: 0, likes: 0 });
    bindStage(M.cur);
    $('#mlw-v').classList.toggle('mirror', facing === 'user');
    M.root.onclick = (e) => { const b = e.target.closest('[data-a]'); if (b) liveAction(b.dataset.a); };
    clearInterval(M.timer); M.timer = setInterval(() => { const el = $('#mlw-time'); if (el && M.cur) el.textContent = clock((Date.now() - M.cur.startedAt) / 1000); }, 1000);
    M.ping = setInterval(pingNow, 15000);
    setTimeout(() => startTips(false), 1200);
    try { await connectHost(M.cur, r.zego); }
    catch (er) { console.error('[mlive] host connect', er); await endLive(true); renderHome(); toast(er && er.code === 'cam_denied' ? t('cam_denied') : t('e_connect')); }
  }
  async function connectHost(w, z) {
    const Zego = await loadZego(); const zg = new Zego(z.appId, z.server); w.zg = zg; w.hostStreamId = z.streamId;
    try { zg.setLogConfig({ logLevel: 'warn', remoteLogLevel: 'warn' }); zg.setDebugVerbose(false); } catch (e) { /* noop */ }
    zg.on('publisherStateUpdate', (res) => { if (res.state === 'NO_PUBLISH' && res.errorCode) toast(t('e_connect') + ' (' + res.errorCode + ')'); });
    zg.on('roomStateChanged', (rid, reason, code) => { if (M.cur === w && (reason === 'LOGIN_FAILED' || reason === 'KICKOUT')) { toast(t('e_connect') + ' (' + code + ')'); } });
    zg.on('tokenWillExpire', async () => { try { const r = await api('/streams/' + w.id + '/token', { method: 'POST' }); zg.renewToken(r.token); } catch (e) { /* noop */ } });
    await zg.loginRoom(z.roomId, z.token, { userID: z.userId, userName: M.me.profile.nick }, { userUpdate: false });
    const portrait = window.innerWidth < 700 || !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    const cam = (extra) => ({ camera: Object.assign({ audio: true, video: true, facingMode: w.facing }, extra) });
    const attempts = [() => cam({ videoQuality: 4, width: portrait ? 720 : 1280, height: portrait ? 1280 : 720, frameRate: 24, bitRate: 1500 }), () => cam({}), () => ({ camera: { audio: true, video: true } })];
    let local = null;
    for (const a of attempts) { try { local = await zg.createStream(a()); break; } catch (e) { console.warn('[mlive] createStream', e); } }
    if (!local) { const er = new Error('cam_denied'); er.code = 'cam_denied'; throw er; }
    if (M.cur !== w) { try { zg.destroyStream(local); } catch (e) { /* noop */ } return; }
    w.local = local;
    const v = $('#mlw-v'); v.srcObject = local; v.muted = true; v.play().catch(() => {});
    const ph = $('#mlw-ph'); if (ph) ph.hidden = true;
    await zg.startPublishingStream(z.streamId, local);
    try { w.wake = await navigator.wakeLock.request('screen'); } catch (e) { /* не везде */ }
  }
  async function liveAction(a) {
    const w = M.cur; if (!w || w.kind !== 'live') return;
    try {
      if (a === 'mic') { w.micOn = !w.micOn; if (w.zg && w.local) w.zg.mutePublishStreamAudio(w.local, !w.micOn); $('#mls-mic').classList.toggle('off', !w.micOn); $('#mls-mic').innerHTML = w.micOn ? ico.mic : ico.micoff; }
      else if (a === 'cam') { w.camOn = !w.camOn; if (w.zg && w.local) w.zg.mutePublishStreamVideo(w.local, !w.camOn); $('#mls-cam').classList.toggle('off', !w.camOn); $('#mls-cam').innerHTML = w.camOn ? ico.cam : ico.camoff; }
      else if (a === 'flip') {
        const d = await w.zg.enumDevices(); const cams = d.cameras || [];
        if (cams.length > 1) { const cur = w.camIdx == null ? 0 : w.camIdx; w.camIdx = (cur + 1) % cams.length; await w.zg.useVideoDevice(w.local, cams[w.camIdx].deviceID); const sel = cams[w.camIdx]; $('#mlw-v').classList.toggle('mirror', /front|user|перед/i.test(sel.deviceName || '')); }
      }
      else if (a === 'end') confirmEnd();
    } catch (er) { console.warn('[mlive] action', a, er); }
  }
  function confirmEnd() {
    const w = sheet(t('end_confirm'), `<p class="ml-p">${t('end_confirm_d')}</p><button class="ml-primary danger" data-y>${t('end_stream')}</button><button class="ml-ghost" data-n>${t('keep_live')}</button>`);
    $('[data-n]', w).onclick = () => w.close();
    $('[data-y]', w).onclick = async () => { w.close(); await endLive(false); };
  }
  async function endLive(silent) {
    const w = M.cur; if (!w) return;
    let summary = null;
    try { const r = await api('/streams/' + w.id + '/end', { method: 'POST' }); summary = r.summary; } catch (e) { /* уже закрыт */ }
    await leaveCurrent(true);
    if (silent) return;
    M.me.myStreamId = null;
    renderHome();
    if (summary) showSummary(summary);
  }
  function showSummary(s) {
    const row = (k, v) => `<div class="ml-stat"><b>${v}</b><span>${t(k)}</span></div>`;
    const w = sheet(t('summary'), `<div class="ml-sum-g">${G.svg('cheer', 'mlg-svg big')}</div><h3 class="ml-sum-t">${esc(s.title)}</h3><div class="ml-stats-grid">${row('st_time', dur(s.durationSec))}${row('st_unique', num(s.uniqueViewers))}${row('st_peak', num(s.peakViewers))}${row('st_likes', num(s.likes))}${row('st_new', num(s.newFollowers))}${row('st_messages', num(s.messages))}</div><button class="ml-primary" data-c2>${t('close')}</button>`);
    $('[data-c2]', w).onclick = () => w.close();
  }
  /* ---------- уход из эфира, пинг ---------- */
  async function pingNow() {
    if (!M.cur) return;
    try { const r = await api('/streams/' + M.cur.id + '/ping', { method: 'POST' }); if (r.ended) onEnded(M.cur.id, 'gone'); } catch (e) { /* сеть моргнула */ }
  }
  async function leaveCurrent(quiet) {
    const w = M.cur; if (!w) return; M.cur = null;
    clearInterval(M.ping); clearInterval(M.timer); clearTimeout(M.likeTimer); M.likeTimer = null;
    if (w.likeBuf || M.likeBuf) M.likeBuf = 0;
    try { if (w.wake) w.wake.release(); } catch (e) { /* noop */ }
    try { if (w.kind === 'watch') await api('/streams/' + w.id + '/leave', { method: 'POST' }); } catch (e) { /* noop */ }
    const zg = w.zg;
    if (zg) {
      try { if (w.playId) zg.stopPlayingStream(w.playId); } catch (e) { /* noop */ }
      try { if (w.local) { zg.stopPublishingStream(w.hostStreamId || ''); w.local.getTracks && w.local.getTracks().forEach((x) => x.stop()); zg.destroyStream(w.local); } } catch (e) { /* noop */ }
      try { zg.logoutRoom(); } catch (e) { /* noop */ }
      try { zg.destroyEngine(); } catch (e) { /* noop */ }
    }
    const v = $('#mlw-v'); if (v) v.srcObject = null;
    if (G) G.hide();
  }
  function onEnded(id) {
    const w = M.cur; if (!w || w.id !== id) return;
    if (w.kind === 'live') { leaveCurrent(true).then(() => { renderHome(); toast(t('stream_ended')); }); return; }
    if (w.kind === 'watch') {
      const st = $('#mlw-stage'); if (st) st.insertAdjacentHTML('beforeend', `<div class="mlw-over"><div>${G.svg('sad', 'mlg-svg big')}</div><h3>${t('stream_ended')}</h3><button class="ml-primary" data-a="leave">${t('to_streams')}</button></div>`);
      clearInterval(M.ping);
    }
  }
  window.addEventListener('pagehide', () => { const w = M.cur; if (w && w.kind === 'live') { try { navigator.sendBeacon('/api/live/streams/' + w.id + '/end'); } catch (e) { /* noop */ } } });

  /* ---------- аналитика ---------- */
  async function renderStats(main) {
    main.innerHTML = '<div class="ml-load"><i></i></div>';
    try {
      const a = await api('/analytics'); const T = a.totals;
      const box = (k, v) => `<div class="ml-stat"><b>${v}</b><span>${t(k)}</span></div>`;
      const max = Math.max(1, ...a.streams.slice(0, 12).map((s) => s.uniqueViewers));
      const bars = a.streams.slice(0, 12).reverse().map((s) => `<i title="${esc(s.title)}" style="height:${Math.max(6, (s.uniqueViewers / max) * 100)}%"><em>${num(s.uniqueViewers)}</em></i>`).join('');
      const items = a.streams.map((s) => `<div class="ml-hist"><div class="ml-hist-h"><b>${esc(s.title)}</b>${s.status === 'LIVE' ? `<span class="ml-badge sm">${t('live_label')}</span>` : ''}<small>${dateFmt(s.startedAt)} · ${dur(s.durationSec)}</small></div><div class="ml-hist-s"><span>${ico.eye} ${num(s.uniqueViewers)} <small>(${t('st_peak')}: ${num(s.peakViewers)})</small></span><span>${ico.heart} ${num(s.likes)}</span><span>+${num(s.newFollowers)} ${t('st_new').toLowerCase()}</span><span>${num(s.messages)} ${t('st_messages').toLowerCase()}</span></div></div>`).join('');
      main.innerHTML = `<div class="mla"><h2>${t('stats_title')}</h2><div class="ml-stats-grid" id="mla-totals">${box('st_streams', T.streams)}${box('st_time', dur(T.seconds))}${box('st_unique', num(T.uniqueViewers))}${box('st_peak', num(T.peakViewers))}${box('st_likes', num(T.likes))}${box('st_followers', num(a.followers))}${box('st_new', num(T.newFollowers))}${box('st_messages', num(T.messages))}</div>
        ${a.streams.length ? `<div class="ml-bars" aria-hidden="true">${bars}</div>` : ''}<h2>${t('history')}</h2><div id="mla-list">${items || `<div class="ml-empty"><div>${G.svg('sleepy', 'mlg-svg')}</div><p>${t('no_history')}</p></div>`}</div></div>`;
      setTimeout(() => startTips(false), 500);
    } catch (e) { main.innerHTML = `<div class="ml-empty"><p>${errText(e)}</p></div>`; }
  }

  /* ---------- события сокета ---------- */
  function hook() {
    if (!window.MchatAPI || !MchatAPI.on) return false;
    MchatAPI.on('live:stats', (p) => { const w = M.cur; if (!w || w.id !== p.id) return; w.likes = Math.max(w.likes || 0, p.likes); setStats(p.viewers, w.likes); if (p.burst) remoteBurst(p.burst); });
    MchatAPI.on('live:chat', (p) => { const w = M.cur; if (w && w.id === p.id) addChat(p.msg); });
    MchatAPI.on('live:ended', (p) => onEnded(p.id));
    MchatAPI.on('live:follow', (p) => { const w = M.cur; if (w && w.id === p.id) { addChat(null, '+ ' + p.nick + ' — ' + t('new_follower')); vibrate(20); } });
    MchatAPI.on('connect', () => { const w = M.cur; if (w) api('/streams/' + w.id + '/join', { method: 'POST' }).catch(() => {}); }); // после обрыва сокета снова подписаться на события эфира
    return true;
  }
  if (!hook()) { let n = 0; const iv = setInterval(() => { if (hook() || ++n > 40) clearInterval(iv); }, 500); }

  window.mxLive = { open, close, state: M };
})();
