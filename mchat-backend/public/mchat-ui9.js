/*
 * mchat-ui9.js — шесть небольших правок интерфейса. Остальной код не трогаем: всё подключается поверх.
 *
 *  1. Анимация отправки: исходящее сообщение «влетает» снизу справа (текст, стикер, фото, видео, голосовое, кружок).
 *  2. Звук при отправке любого сообщения (синтезируется на лету, файлов не нужно).
 *  3. Ответ работает не только для текста: на любое сообщение можно ответить стикером, фото, видео, голосовым, кружком.
 *  4. Видеозвонок: кнопки в компактном овале (аудиозвонок остаётся как был).
 *  5. «Одноразовое»: вместо текста — красивый значок «1» в пунктирном кольце.
 *  6. Редактор фото: эмодзи/стикер ставится как отдельный объект — его можно двигать, менять размер и поворот,
 *     и только по галочке ✓ он «приклеивается» к фото. После этого можно поставить следующий.
 */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const gv = (f, d) => { try { return f(); } catch (e) { return d; } };   // безопасное чтение глобальных let-переменных старых скриптов
  const cssEsc = (s) => (window.CSS && CSS.escape) ? CSS.escape(String(s)) : String(s).replace(/["\\]/g, '\\$&');

  /* ═════════ 2. Звук отправки ═════════ */
  let ac = null, lastSnd = 0;
  function audioCtx() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ac) ac = new AC();
      return ac;
    } catch (e) { return null; }
  }
  // Браузеры включают звук только после касания пользователя — «будим» звук при первом же касании экрана
  function unlockAudio() { const c = audioCtx(); if (c && c.state === 'suspended') { try { c.resume(); } catch (e) { /* noop */ } } }
  ['pointerdown', 'touchstart', 'keydown', 'click'].forEach((t) => document.addEventListener(t, unlockAudio, { capture: true, passive: true }));

  function playSend() {
    const now = Date.now();
    if (now - lastSnd < 140) return;        // серия сообщений подряд не превращается в трещотку
    lastSnd = now;
    const c = audioCtx();
    if (!c) return;
    try {
      if (c.state === 'suspended') c.resume();
      const t = c.currentTime + 0.005;
      const master = c.createGain();
      master.gain.value = 0.85;
      master.connect(c.destination);
      // два коротких «пузырька»: низкий и чуть выше — приятный мягкий «пуф-пинь»
      [[620, 0], [930, 0.065]].forEach((p) => {
        const f = p[0], d = p[1], o = c.createOscillator(), g = c.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(f * 0.82, t + d);
        o.frequency.exponentialRampToValueAtTime(f, t + d + 0.05);
        g.gain.setValueAtTime(0.0001, t + d);
        g.gain.exponentialRampToValueAtTime(0.2, t + d + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.14);
        o.connect(g); g.connect(master);
        o.start(t + d); o.stop(t + d + 0.16);
      });
    } catch (e) { /* звук — приятная мелочь, ошибки не показываем */ }
  }
  window.mxPlaySendSound = playSend;
  // У голосового и фото с камеры нет временного «пузыря»: сообщение уходит только после загрузки файла. Чтобы звук был сразу при нажатии,
  // играем его в момент нажатия и запоминаем метку — когда сообщение реально уйдёт, второй раз звук не повторяется.
  const pre = [];
  const takePre = () => { const t = Date.now(); while (pre.length && t - pre[0] > 60000) pre.shift(); return pre.length ? (pre.shift(), true) : false; };
  function preSound() { playSend(); pre.push(Date.now()); }

  /* ═════════ 1. Анимация отправки ═════════ */
  const ANIM_MS = 360;
  const sentKeys = new Set();   // clientId сообщений, которые мы только что отправили
  const shown = new Map();      // ключ → время старта анимации (−1: старое сообщение из истории)
  const soundKeys = new Set();  // для каких сообщений звук уже сыграл

  function startAnim(el, elapsed) {
    el.classList.add('mx-send-anim');
    el.style.animationDelay = elapsed > 0 ? '-' + Math.round(elapsed) + 'ms' : '';
    setTimeout(() => {
      el.classList.remove('mx-send-anim'); el.style.animationDelay = '';
      el.setAttribute('data-mx9', '1');
    }, Math.max(60, ANIM_MS - elapsed + 30));
  }

  function afterRender(chatId) {
    const list = gv(() => messages[chatId], null);
    const c = $('messages-container');
    if (!Array.isArray(list) || !c) return;
    const now = performance.now();
    if (shown.size > 4000) { shown.clear(); sentKeys.clear(); soundKeys.clear(); }
    for (let i = list.length - 1, n = 0; i >= 0 && n < 40; i--, n++) {   // свежие сообщения всегда в конце
      const m = list[i];
      if (!m || !m.outgoing) continue;
      const key = m.clientId || m.id;
      if (!key) continue;
      const el = c.querySelector('.msg[data-id="' + cssEsc(m.id) + '"]');
      if (!el) continue;
      const t0 = shown.get(key);
      if (t0 === undefined) {
        if (!(m.pending || sentKeys.has(key))) { shown.set(key, -1); el.setAttribute('data-mx9', '1'); continue; }   // старое сообщение из истории
        shown.set(key, now);
        if (!soundKeys.has(key)) { soundKeys.add(key); playSend(); }
        startAnim(el, 0);
      } else if (t0 >= 0 && now - t0 < ANIM_MS) {
        startAnim(el, now - t0);   // чат перерисовался (сервер подтвердил) посреди анимации — продолжаем с того же места
      } else {
        el.setAttribute('data-mx9', '1');
      }
    }
  }

  function wrapRender() {
    const o = window.renderMessages;
    if (typeof o !== 'function' || o.__mx9) return;
    const w = function (id) {
      const r = o.apply(this, arguments);
      try { afterRender(id); } catch (e) { /* анимация не должна ломать чат */ }
      return r;
    };
    w.__mx9 = true;
    window.renderMessages = w;
  }

  /* ═════════ 3. Ответ на любое сообщение + звук для сообщений без «пузыря-заглушки» ═════════ */
  function wrapApi() {
    if (!window.MchatAPI) return;
    const api = window.MchatAPI;
    if (typeof api.sendMessage === 'function' && !api.sendMessage.__mx9) {
      const orig = api.sendMessage;
      const w = function (chatId, text, clientId, extra) {
        try {
          if (!clientId && typeof api.newClientId === 'function') clientId = api.newClientId();
          // Раньше «ответ» цеплялся только к тексту: стикер, фото, видео, голосовое и кружок уходили без него и панель ответа зависала.
          const rm = gv(() => replyToMsg, null);
          if (rm && rm.id && (!extra || !extra.replyToId) && chatId === gv(() => currentChatId, null)) {
            extra = Object.assign({}, extra, { replyToId: rm.id });
            if (typeof mxCancelCompose === 'function') mxCancelCompose();   // панель «Ответ …» над полем ввода закрывается
          }
          if (clientId) {
            sentKeys.add(clientId);
            if (!soundKeys.has(clientId)) { soundKeys.add(clientId); if (!takePre()) playSend(); }   // у текста и файлов звук уже сыграл при появлении пузыря
          }
        } catch (e) { /* не мешаем отправке */ }
        return orig.call(this, chatId, text, clientId, extra);
      };
      w.__mx9 = true;
      api.sendMessage = w;
    }
    if (typeof api.forward === 'function' && !api.forward.__mx9) {
      const of = api.forward;
      const wf = function () { playSend(); return of.apply(this, arguments); };   // «переслать» — тоже отправка
      wf.__mx9 = true;
      api.forward = wf;
    }
  }

  function wrapPre() {
    const wrapIf = (name, cond) => {
      const o = window[name];
      if (typeof o !== 'function' || o.__mx9) return;
      const w = function () { try { if (cond()) preSound(); } catch (e) { /* noop */ } return o.apply(this, arguments); };
      w.__mx9 = true;
      window[name] = w;
    };
    wrapIf('mxVoiceSend', () => gv(() => !!(mxRec && mxRec.blob && currentChatId), false));
    wrapIf('mxCameraSend', () => gv(() => { const c = mxCam; return !!(c && currentChatId && !c.attachAsVideo && c.mode === 'photo' && c.photoBlob); }, false));
  }

  /* ═════════ 4. Видеозвонок: овальная панель ═════════ */
  function wrapCall() {
    const o = window.mxCallShowScreen;
    if (typeof o !== 'function' || o.__mx9) return;
    const w = function (title, person, video) {
      const r = o.apply(this, arguments);
      const s = $('call-screen');
      if (s) {
        s.classList.toggle('mx-vcall', !!video);
        s.classList.remove('mx-call-minimized', 'mx-more-open');
        const b = $('call-minimize');
        if (b) {
          b.title = 'Свернуть звонок'; b.setAttribute('aria-label', b.title);
          b.innerHTML = '<svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="14" rx="2"/><path d="M8 21h8M12 18v3"/></svg>';
        }
        const more = $('call-more');
        if (more) more.setAttribute('aria-expanded', 'false');
      }
      return r;
    };
    w.__mx9 = true;
    window.mxCallShowScreen = w;
  }

  window.mxCallToggleMinimized = function () {
    const s = $('call-screen');
    if (!s) return;
    const minimized = s.classList.toggle('mx-call-minimized');
    s.classList.remove('mx-more-open');
    const b = $('call-minimize');
    if (b) {
      b.title = minimized ? 'Развернуть звонок' : 'Свернуть звонок';
      b.setAttribute('aria-label', b.title);
      b.innerHTML = minimized
        ? '<svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="14" rx="2"/><path d="M8 21h8M12 18v3M8 11l3-3 3 3"/></svg>'
        : '<svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="14" rx="2"/><path d="M8 21h8M12 18v3"/></svg>';
    }
  };
  window.mxCallToggleMore = function () {
    const s = $('call-screen');
    if (!s) return;
    const open = s.classList.toggle('mx-more-open');
    const b = $('call-more');
    if (b) b.setAttribute('aria-expanded', String(open));
  };

  /* ═════════ 5. «Одноразовое» — логотип вместо текста ═════════ */
  const ONE_LOGO =
    '<svg class="mx9-one-svg" viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">' +
      '<circle class="mx9-ring" cx="16" cy="16" r="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-dasharray="4.2 3.3"/>' +
      '<path class="mx9-one" d="M12.6 12.7 16.7 9.8V22.2" pathLength="20" fill="none" stroke="currentColor" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round"/>' +
    '</svg>';
  function fixOnceChips() {
    document.querySelectorAll('.mx-once-chip:not([data-mx9])').forEach((b) => {
      b.setAttribute('data-mx9', '1');
      b.classList.add('mx9-once');
      b.innerHTML = ONE_LOGO;
      b.title = 'Одноразовое медиа';
      b.setAttribute('aria-label', 'Одноразовое медиа');
    });
  }

  /* ═════════ 6. Редактор фото: эмодзи/стикер как отдельный объект ═════════ */
  const BMP = 512;                 // размер «картинки» стикера внутри редактора
  let obj = null;                  // { bmp, url, cx, cy, size, rot } — координаты и размер в пикселях холста
  let layer = null, box = null, bar = null;
  const pvState = () => gv(() => mxPv, null);
  const cvEl = () => $('mx-pv-canvas');

  // обрезаем прозрачные поля: рамка выделения плотно обнимает сам стикер
  function trim(c) {
    try {
      const x = c.getContext('2d'), w = c.width, h = c.height, d = x.getImageData(0, 0, w, h).data;
      let x0 = w, y0 = h, x1 = -1, y1 = -1;
      for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) {
        if (d[(y * w + xx) * 4 + 3] > 8) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      }
      if (x1 < 0) return c;
      const bw = x1 - x0 + 1, bh = y1 - y0 + 1, side = Math.round(Math.max(bw, bh) * 1.04);
      const o = document.createElement('canvas'); o.width = o.height = side;
      o.getContext('2d').drawImage(c, x0, y0, bw, bh, Math.round((side - bw) / 2), Math.round((side - bh) / 2), bw, bh);
      return o;
    } catch (e) { return c; }
  }
  function emojiBitmap(ch) {
    const c = document.createElement('canvas'); c.width = c.height = BMP;
    const x = c.getContext('2d');
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '380px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    x.fillText(ch, BMP / 2, BMP / 2 + 14);
    return trim(c);
  }
  function imageBitmap(img) {
    const c = document.createElement('canvas'); c.width = c.height = BMP;
    const x = c.getContext('2d'), k = Math.min(BMP / img.naturalWidth, BMP / img.naturalHeight);
    const w = img.naturalWidth * k, h = img.naturalHeight * k;
    x.drawImage(img, (BMP - w) / 2, (BMP - h) / 2, w, h);
    return trim(c);
  }

  const ICO_X = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const ICO_OK = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.6 4.6L19 7.5"/></svg>';
  const ICO_RS = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg>';

  function ensureLayer() {
    if (layer) return true;
    const pv = $('mx-preview');
    if (!pv) return false;
    layer = document.createElement('div');
    layer.id = 'mx9-st-layer';
    layer.innerHTML = '<div class="mx9-st-box"><img class="mx9-st-img" alt="" draggable="false"><i class="mx9-st-h">' + ICO_RS + '</i></div>';
    box = layer.firstChild;
    pv.appendChild(layer);
    bar = document.createElement('div');
    bar.id = 'mx9-st-bar';
    bar.innerHTML = '<button type="button" class="mx9-st-x" aria-label="Убрать стикер">' + ICO_X + '</button><button type="button" class="mx9-st-ok" aria-label="Готово">' + ICO_OK + '</button>';
    pv.appendChild(bar);
    bar.querySelector('.mx9-st-x').addEventListener('click', (e) => { e.stopPropagation(); removeObj(); });
    bar.querySelector('.mx9-st-ok').addEventListener('click', (e) => { e.stopPropagation(); confirmObj(); });
    bindGestures();
    return true;
  }

  function layout() {
    if (!layer || !obj) return;
    const cv = cvEl(), pv = $('mx-preview');
    if (!cv || !pv) return;
    const r = cv.getBoundingClientRect(), pr = pv.getBoundingClientRect();
    if (!r.width || !cv.width) return;
    const k = r.width / cv.width;
    layer.style.left = (r.left - pr.left) + 'px'; layer.style.top = (r.top - pr.top) + 'px';
    layer.style.width = r.width + 'px'; layer.style.height = r.height + 'px';
    box.style.width = box.style.height = (obj.size * k) + 'px';
    box.style.left = (obj.cx * k) + 'px'; box.style.top = (obj.cy * k) + 'px';
    box.style.transform = 'translate(-50%,-50%) rotate(' + obj.rot + 'rad)';
  }

  function startObj(bmp) {
    const pv = pvState(), cv = cvEl();
    if (!pv || !cv || !ensureLayer()) return;
    pv.marker = false; pv.stamp = null;           // кисть и старый «штамп» выключаем: теперь стикер — объект
    const url = bmp.toDataURL('image/png');
    if (obj) { obj.bmp = bmp; obj.url = url; }     // нажали другой эмодзи, пока прежний не подтверждён — заменяем его, а не ставим поверх
    else obj = { bmp, url, cx: cv.width / 2, cy: cv.height / 2, size: Math.round(cv.width * 0.28), rot: 0 };
    box.querySelector('img').src = url;
    layer.classList.add('on'); bar.classList.add('on');
    layout();
    requestAnimationFrame(layout);
    try { window.mxPreviewSyncUi && window.mxPreviewSyncUi(); } catch (e) { /* noop */ }
  }
  function removeObj() {
    obj = null;
    if (layer) layer.classList.remove('on');
    if (bar) bar.classList.remove('on');
  }
  // ✓ — «приклеиваем» стикер к фото ровно так, как он показан на экране
  function confirmObj() {
    const pv = pvState(), cv = cvEl();
    if (!obj || !pv || !cv) { removeObj(); return; }
    const c = cv.getContext('2d');
    c.save();
    c.translate(obj.cx, obj.cy);
    c.rotate(obj.rot);
    c.drawImage(obj.bmp, -obj.size / 2, -obj.size / 2, obj.size, obj.size);
    c.restore();
    pv.drawn = true;
    removeObj();
  }

  function bindGestures() {
    const ptrs = new Map();
    let mode = null, g = null;
    const scale = () => { const cv = cvEl(), r = cv.getBoundingClientRect(); return r.width / cv.width || 1; };
    const clampSize = (s) => { const cv = cvEl(); return Math.min(cv.width * 1.4, Math.max(cv.width * 0.06, s)); };
    const clampPos = () => { const cv = cvEl(); obj.cx = Math.min(cv.width, Math.max(0, obj.cx)); obj.cy = Math.min(cv.height, Math.max(0, obj.cy)); };
    const two = () => { const a = Array.from(ptrs.values()); return { ax: a[0].x, ay: a[0].y, bx: a[1].x, by: a[1].y }; };
    const centerOnScreen = () => { const r = cvEl().getBoundingClientRect(), k = scale(); return { x: r.left + obj.cx * k, y: r.top + obj.cy * k }; };

    function startDrag(x, y) { mode = 'drag'; g = { sx: x, sy: y, cx: obj.cx, cy: obj.cy }; }
    function startPinch() {
      const t = two();
      mode = 'pinch';
      g = { d0: Math.max(10, Math.hypot(t.bx - t.ax, t.by - t.ay)), a0: Math.atan2(t.by - t.ay, t.bx - t.ax),
        mx0: (t.ax + t.bx) / 2, my0: (t.ay + t.by) / 2, size0: obj.size, rot0: obj.rot, cx0: obj.cx, cy0: obj.cy };
    }
    function startHandle(x, y) {
      const c = centerOnScreen();
      mode = 'handle';
      g = { d0: Math.max(12, Math.hypot(x - c.x, y - c.y)), a0: Math.atan2(y - c.y, x - c.x), size0: obj.size, rot0: obj.rot };
    }

    layer.addEventListener('pointerdown', (e) => {
      if (!obj) return;
      e.preventDefault();
      try { layer.setPointerCapture(e.pointerId); } catch (er) { /* noop */ }
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 2) startPinch();
      else if (ptrs.size === 1) {
        if (e.target.closest && e.target.closest('.mx9-st-h')) startHandle(e.clientX, e.clientY);
        else if (e.target.closest && e.target.closest('.mx9-st-box')) startDrag(e.clientX, e.clientY);
        else mode = null;     // один палец мимо стикера — ничего не делаем, но второй палец включит «щипок»
      }
    });
    layer.addEventListener('pointermove', (e) => {
      if (!obj || !ptrs.has(e.pointerId)) return;
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const k = scale();
      if (mode === 'drag') {
        obj.cx = g.cx + (e.clientX - g.sx) / k; obj.cy = g.cy + (e.clientY - g.sy) / k; clampPos();
      } else if (mode === 'pinch' && ptrs.size >= 2) {
        const t = two(), d = Math.hypot(t.bx - t.ax, t.by - t.ay), a = Math.atan2(t.by - t.ay, t.bx - t.ax);
        obj.size = clampSize(g.size0 * d / g.d0);
        obj.rot = g.rot0 + (a - g.a0);
        obj.cx = g.cx0 + ((t.ax + t.bx) / 2 - g.mx0) / k; obj.cy = g.cy0 + ((t.ay + t.by) / 2 - g.my0) / k; clampPos();
      } else if (mode === 'handle') {
        const c = centerOnScreen();
        obj.size = clampSize(g.size0 * Math.hypot(e.clientX - c.x, e.clientY - c.y) / g.d0);
        obj.rot = g.rot0 + (Math.atan2(e.clientY - c.y, e.clientX - c.x) - g.a0);
      } else return;
      layout();
    });
    const up = (e) => {
      if (!ptrs.has(e.pointerId)) return;
      ptrs.delete(e.pointerId);
      try { layer.releasePointerCapture(e.pointerId); } catch (er) { /* noop */ }
      if (!obj) { mode = null; return; }
      if (ptrs.size === 1 && mode === 'pinch') { const p = Array.from(ptrs.values())[0]; startDrag(p.x, p.y); }   // отпустили один палец — дальше просто двигаем
      else if (ptrs.size === 0) mode = null;
    };
    layer.addEventListener('pointerup', up);
    layer.addEventListener('pointercancel', up);
  }

  function wrapEditor() {
    if (window.mxPreviewSetStamp && window.mxPreviewSetStamp.__mx9) return;
    if (typeof window.mxPreviewSetStamp !== 'function') return;
    window.mxPreviewSetStamp = function (value) {
      if (!pvState() || !value) return;
      startObj(emojiBitmap(String(value)));
    };
    window.mxPreviewSetStamp.__mx9 = true;
    window.mxPreviewLoadSticker = function (event) {
      const file = event.target.files && event.target.files[0];
      event.target.value = '';
      if (!pvState() || !file) return;
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); if (pvState()) startObj(imageBitmap(img)); };
      img.onerror = () => URL.revokeObjectURL(url);
      img.src = url;
    };
    const wrap = (name, before) => {
      const o = window[name];
      if (typeof o !== 'function') return;
      window[name] = function () { try { before(); } catch (e) { /* noop */ } return o.apply(this, arguments); };
    };
    wrap('mxPreviewToggleMarker', () => { if (obj) confirmObj(); });   // включили маркер — стикер, который ещё двигали, фиксируется как есть
    wrap('mxPreviewSend', () => { if (obj) confirmObj(); });           // «Отправить» — уходит то, что видно на экране
    wrap('mxPreviewClose', removeObj);                                 // закрыли — незакреплённый стикер пропадает
    wrap('mxPreviewOpen', removeObj);                                  // новое фото — чистый лист
    window.addEventListener('resize', layout);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', layout);
  }

  /* ═════════ запуск ═════════ */
  function boot() { wrapRender(); wrapApi(); wrapPre(); wrapCall(); wrapEditor(); fixOnceChips(); }
  boot();
  document.addEventListener('DOMContentLoaded', boot);
  // другие скрипты могут переопределить функции позже — подхватываем; значки «1 раз» создаются заново при открытии чата
  setInterval(() => { wrapRender(); wrapApi(); wrapPre(); wrapCall(); }, 3000);
  let raf = 0;
  new MutationObserver(() => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; fixOnceChips(); }); })
    .observe(document.documentElement, { childList: true, subtree: true });
})();
