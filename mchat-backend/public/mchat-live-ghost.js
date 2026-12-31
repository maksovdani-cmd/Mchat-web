/* ============================================================
   MLive — приведение-помощник: пиксельный спрайт (перерисован с твоей картинки), мимика и экскурсия по экрану.
   Ghost.svg(выражение)  → SVG-строка;  Ghost.say(текст, лицо)  → одна подсказка;
   Ghost.tour(шаги, {onDone})  → пошаговая экскурсия: приведение летает к нужным элементам и объясняет.
   Шаг: { sel: '#css-селектор' (можно без него), text: 'текст', face: 'happy', pos: 'auto|top|bottom' }
   ============================================================ */
(function (root) {
  'use strict';
  const G = {};
  root.MxGhost = G;

  /* ---------- спрайт 30×32: буква = цвет ---------- */
  const PAL = { a: '#292940', b: '#e7f0f2', c: '#f8ffff', d: '#c6d5de', e: '#555b73', f: '#ff97a9', g: '#b1bfd2', h: '#ff5a7a', y: '#ffd84a' };
  const BASE = [
    '............aaaaaa............',
    '..........aabbbbbbaa..........',
    '........aabbbbbbbbbbaa........',
    '.......abbbbcbbbbbbbbda.......',
    '......abbccbbbbbbbbbbbda......',
    '.....abbccbbbbbbbbbbbbbda.....',
    '.....abcbbbbbbbbbbbbbbbda.....',
    '....abbbbbbbbbbbbbbbbbbbda....',
    '....abbbbbbbbbbbbbbbbbbbda....',
    '...abbbbdaadbbbbbbdaadbbbda...',
    '...abbbbacaabbbbbbacaabbbda...',
    '...abbbbaaaabbbbbbaaaabbbda...',
    '...abbbbaaeabbbbbbaaeabbbda...',
    '...abbbffaabbbbbbbbaaffbbda...',
    '...abbffffbbbabbabbbffffbda...',
    '...abbbfffbbbbaabbbbfffbbda...',
    '...abbbbbbbbbbbbbbbbbbbbbda...',
    '...abbbbbbbbbbbbbbbbbbbbbda...',
    '...abbbbbbbbbbbbbbbbbbbbbda...',
    '...abbbbbbbbbbbbbbbbbbbbbda...',
    '..abbbbbbbbbbbbbbbbbbbbbbbda..',
    '..abbbdbbbbbbbbbbbbbbbdbbbda..',
    '..abbbdbbbbbbbbbbbbbbbbdbbda..',
    '.abbbdgbbbbdbbbbbbdbbbbgdbdda.',
    '.abbdgbbbbbdbbbbbbdbbbbggdbda.',
    'abbdggbbbbdgbbbbbbddbbbgggggga',
    'addgggbbbbggbbbbbbgdbbbbggggga',
    '.aaaabbbbdggbbbbbbggdbbbgaaaa.',
    '.....abbdaaadbbbbdaaaddda.....',
    '......aaa...adddda...aaa......',
    '.............aaaa.............',
    '..............................',
  ];
  const W = 30, H = 32;
  const EYE = { L: 8, R: 18 };
  const eyeCells = (ox) => { const c = []; for (let r = 9; r <= 12; r++) for (let k = 0; k < 4; k++) c.push([r, ox + k]); c.push([13, ox + 1], [13, ox + 2]); return c; };
  const MOUTH_CELLS = [[14, 12], [14, 13], [14, 14], [14, 15], [14, 16], [14, 17], [15, 13], [15, 14], [15, 15], [15, 16], [16, 14], [16, 15]];

  /* глаза: список [строка, смещение, цвет] относительно левого края глаза */
  const EYES = {
    open: [[9, 0, 'd'], [9, 1, 'a'], [9, 2, 'a'], [9, 3, 'd'], [10, 0, 'a'], [10, 1, 'c'], [10, 2, 'a'], [10, 3, 'a'], [11, 0, 'a'], [11, 1, 'a'], [11, 2, 'a'], [11, 3, 'a'], [12, 0, 'a'], [12, 1, 'a'], [12, 2, 'e'], [12, 3, 'a'], [13, 1, 'a'], [13, 2, 'a']],
    blink: [[11, 0, 'a'], [11, 1, 'a'], [11, 2, 'a'], [11, 3, 'a']],
    joy: [[10, 1, 'a'], [10, 2, 'a'], [11, 0, 'a'], [11, 3, 'a']],
    wide: [[9, 0, 'd'], [9, 1, 'a'], [9, 2, 'a'], [9, 3, 'd'], [10, 0, 'a'], [10, 1, 'c'], [10, 2, 'c'], [10, 3, 'a'], [11, 0, 'a'], [11, 1, 'a'], [11, 2, 'a'], [11, 3, 'a'], [12, 0, 'a'], [12, 1, 'a'], [12, 2, 'a'], [12, 3, 'a'], [13, 1, 'a'], [13, 2, 'a']],
    love: [[10, -1, 'h'], [10, 0, 'h'], [10, 3, 'h'], [10, 4, 'h'], [11, -1, 'h'], [11, 0, 'h'], [11, 1, 'h'], [11, 2, 'h'], [11, 3, 'h'], [11, 4, 'h'], [12, 0, 'h'], [12, 1, 'h'], [12, 2, 'h'], [12, 3, 'h'], [13, 1, 'h'], [13, 2, 'h']],
    sleep: [[12, 0, 'a'], [12, 1, 'a'], [12, 2, 'a'], [12, 3, 'a']],
    look: [[9, 0, 'd'], [9, 1, 'a'], [9, 2, 'a'], [9, 3, 'd'], [10, 0, 'a'], [10, 1, 'a'], [10, 2, 'c'], [10, 3, 'a'], [11, 0, 'a'], [11, 1, 'a'], [11, 2, 'a'], [11, 3, 'a'], [12, 0, 'a'], [12, 1, 'a'], [12, 2, 'e'], [12, 3, 'a'], [13, 1, 'a'], [13, 2, 'a']],
  };
  const MOUTH = {
    smile: [[14, 13, 'a'], [14, 16, 'a'], [15, 14, 'a'], [15, 15, 'a']],
    open: [[14, 13, 'a'], [14, 14, 'a'], [14, 15, 'a'], [14, 16, 'a'], [15, 13, 'a'], [15, 14, 'f'], [15, 15, 'f'], [15, 16, 'a'], [16, 14, 'a'], [16, 15, 'a']],
    o: [[14, 14, 'a'], [14, 15, 'a'], [15, 13, 'a'], [15, 16, 'a'], [16, 14, 'a'], [16, 15, 'a']],
    flat: [[15, 13, 'a'], [15, 14, 'a'], [15, 15, 'a'], [15, 16, 'a']],
    sad: [[14, 14, 'a'], [14, 15, 'a'], [15, 13, 'a'], [15, 16, 'a']],
    big: [[14, 12, 'a'], [14, 13, 'a'], [14, 14, 'a'], [14, 15, 'a'], [14, 16, 'a'], [14, 17, 'a'], [15, 13, 'a'], [15, 14, 'f'], [15, 15, 'f'], [15, 16, 'a'], [16, 14, 'a'], [16, 15, 'a']],
  };
  /* выражения лица */
  const FACES = {
    happy: { l: 'open', r: 'open', m: 'smile' },
    blink: { l: 'blink', r: 'blink', m: 'smile' },
    joy: { l: 'joy', r: 'joy', m: 'smile' },
    cheer: { l: 'joy', r: 'joy', m: 'big' },
    talk: { l: 'open', r: 'open', m: 'open' },
    surprised: { l: 'wide', r: 'wide', m: 'o' },
    wink: { l: 'open', r: 'joy', m: 'smile' },
    love: { l: 'love', r: 'love', m: 'smile' },
    sleepy: { l: 'sleep', r: 'sleep', m: 'o' },
    think: { l: 'look', r: 'look', m: 'flat' },
    sad: { l: 'open', r: 'open', m: 'sad' },
  };
  G.faces = Object.keys(FACES);

  const cache = {};
  /** SVG-строка приведения с нужным выражением лица. */
  G.svg = function (face, cls) {
    const key = face + '|' + (cls || '');
    if (cache[key]) return cache[key];
    const f = FACES[face] || FACES.happy;
    const grid = BASE.map((r) => r.split(''));
    eyeCells(EYE.L).concat(eyeCells(EYE.R), MOUTH_CELLS).forEach(([r, c]) => { if (grid[r][c] !== '.') grid[r][c] = 'b'; });
    const put = (list, ox) => list.forEach(([r, k, col]) => { const c = ox + k; if (c >= 0 && c < W) grid[r][c] = col; });
    put(EYES[f.l], EYE.L); put(EYES[f.r], EYE.R);
    MOUTH[f.m].forEach(([r, c, col]) => { grid[r][c] = col; });
    let rects = '';
    for (let r = 0; r < H; r++) {
      let c = 0;
      while (c < W) {
        const ch = grid[r][c];
        if (ch === '.') { c++; continue; }
        let e = c; while (e + 1 < W && grid[r][e + 1] === ch) e++;
        rects += `<rect x="${c}" y="${r}" width="${e - c + 1}" height="1.05" fill="${PAL[ch]}"/>`;
        c = e + 1;
      }
    }
    const out = `<svg class="${cls || 'mlg-svg'}" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${rects}</svg>`;
    cache[key] = out;
    return out;
  };

  /* ---------- приведение на экране ---------- */
  if (typeof document === 'undefined') return;
  const reduce = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
  let bubAct = null, el = null, bub = null, spot = null, blocker = null, curFace = 'happy', talkTimer = null, typeTimer = null, blinkTimer = null, tourState = null;

  function ensure() {
    if (el) return;
    blocker = document.createElement('div'); blocker.className = 'mlg-blocker'; blocker.hidden = true;
    spot = document.createElement('div'); spot.className = 'mlg-spot'; spot.hidden = true;
    el = document.createElement('div'); el.className = 'mlg'; el.hidden = true;
    el.innerHTML = '<div class="mlg-body"></div>';
    bub = document.createElement('div'); bub.className = 'mlg-bub'; bub.hidden = true;
    [blocker, spot, el, bub].forEach((n) => document.body.appendChild(n));
    bub.addEventListener('click', (e) => { const b = e.target.closest('[data-gact]'); if (b && bubAct) bubAct(b.dataset.gact); });
    face('happy');
    blinkTimer = setInterval(() => { if (!el || el.hidden || curFace === 'sleepy' || curFace === 'joy' || curFace === 'cheer') return; const keep = curFace; if (!FACES[keep] || FACES[keep].l !== 'open') return; el.firstChild.innerHTML = G.svg('blink'); setTimeout(() => { if (el && curFace === keep) el.firstChild.innerHTML = G.svg(keep); }, 130); }, 3600);
  }
  function face(name) { curFace = FACES[name] ? name : 'happy'; if (el) el.firstChild.innerHTML = G.svg(curFace); }
  G.face = face;

  const vw = () => Math.max(root.innerWidth || 360, 280), vh = () => Math.max(root.innerHeight || 600, 400);
  const SZ = () => (vw() < 520 ? 64 : 84);

  /** Перелёт приведения в точку (центр приведения). */
  function flyTo(cx, cy, instant) {
    ensure();
    const s = SZ(); el.style.width = s + 'px'; el.style.height = s + 'px';
    const x = Math.min(vw() - s - 6, Math.max(6, cx - s / 2)), y = Math.min(vh() - s - 6, Math.max(6, cy - s / 2));
    if (instant || reduce) el.style.transition = 'none'; else el.style.transition = 'transform .85s cubic-bezier(.45,.05,.2,1)';
    el.style.transform = `translate(${x}px,${y}px)`;
    el.dataset.x = x; el.dataset.y = y;
    return { x, y, s };
  }

  /** Пузырь рядом с приведением: пробуем снизу, сверху, справа, слева — что влезает в экран. */
  function placeBubble() {
    if (!bub || bub.hidden) return;
    const gx = +el.dataset.x || 0, gy = +el.dataset.y || 0, s = SZ();
    bub.style.maxWidth = Math.min(300, vw() - 24) + 'px';
    const bw = bub.offsetWidth, bh = bub.offsetHeight, m = 10;
    const opts = [
      ['below', gx + s / 2 - bw / 2, gy + s + m], ['above', gx + s / 2 - bw / 2, gy - bh - m],
      ['right', gx + s + m, gy + s / 2 - bh / 2], ['left', gx - bw - m, gy + s / 2 - bh / 2],
    ];
    let pick = null;
    for (const o of opts) { if (o[1] >= 8 && o[1] + bw <= vw() - 8 && o[2] >= 8 && o[2] + bh <= vh() - 8) { pick = o; break; } }
    if (!pick) pick = ['below', Math.min(vw() - bw - 8, Math.max(8, gx + s / 2 - bw / 2)), Math.min(vh() - bh - 8, Math.max(8, gy + s + m))];
    const left = Math.min(vw() - bw - 8, Math.max(8, pick[1])), top = Math.min(vh() - bh - 8, Math.max(8, pick[2]));
    bub.style.left = left + 'px'; bub.style.top = top + 'px'; bub.dataset.side = pick[0];
    const tail = Math.min(bw - 22, Math.max(14, gx + s / 2 - left - 8));
    bub.style.setProperty('--tail', tail + 'px');
  }

  function typeText(text, onEnd) {
    clearInterval(typeTimer); clearInterval(talkTimer);
    const txt = bub.querySelector('.mlg-txt'); txt.textContent = ''; let i = 0; const chars = Array.from(text);
    const prev = curFace; let open = false;
    if (reduce) { txt.textContent = text; placeBubble(); if (onEnd) onEnd(); return; }
    talkTimer = setInterval(() => { open = !open; if (el) el.firstChild.innerHTML = G.svg(open ? 'talk' : prev === 'talk' ? 'happy' : prev); }, 140);
    typeTimer = setInterval(() => {
      i += 1; txt.textContent = chars.slice(0, i).join('');
      if (i % 12 === 0) placeBubble();
      if (i >= chars.length) { clearInterval(typeTimer); clearInterval(talkTimer); face(prev); placeBubble(); if (onEnd) onEnd(); }
    }, 22);
  }

  function showBubble(html) { bub.hidden = false; bub.innerHTML = html; placeBubble(); }

  /** Подсветка элемента и положение приведения рядом с ним. */
  function aim(sel, pos) {
    ensure();
    const t = sel ? document.querySelector(sel) : null;
    let r = t && t.getBoundingClientRect();
    if (r && (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > vh())) r = null;
    if (!r) { spot.hidden = true; flyTo(vw() / 2, vh() * 0.4); return; }
    const pad = 6;
    spot.hidden = false;
    spot.style.cssText = `left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px;border-radius:${Math.min(18, Math.max(10, r.height / 2))}px`;
    const s = SZ(); const below = pos === 'bottom' || (pos !== 'top' && r.top < vh() * 0.55);
    // приведение — сбоку/снизу от элемента, но не поверх него
    let cx = r.left + r.width / 2, cy = below ? r.bottom + s * 0.7 + 10 : r.top - s * 0.7 - 10;
    if (r.width > vw() * 0.6) cx = vw() - s;   // широкий элемент: приведение справа
    if (r.height > vh() * 0.5) { cx = r.left > vw() / 2 ? r.left - s : r.right + s * 0.6; cy = r.top + 90; }
    flyTo(cx, cy);
  }

  G.say = function (text, faceName, opts) {
    opts = opts || {};
    ensure(); bubAct = opts.onAct || null; el.hidden = false; face(faceName || 'happy');
    if (opts.sel) aim(opts.sel, opts.pos); else { spot.hidden = true; flyTo(opts.x != null ? opts.x : vw() - SZ(), opts.y != null ? opts.y : vh() - 160); }
    showBubble(`<div class="mlg-txt"></div>${opts.html || ''}`);
    typeText(text, () => { if (opts.after) opts.after(); });
    if (opts.autoHide) setTimeout(() => G.hide(), opts.autoHide);
  };

  G.hide = function () {
    clearInterval(typeTimer); clearInterval(talkTimer); tourState = null;
    [el, bub, spot, blocker].forEach((n) => { if (n) n.hidden = true; });
    document.removeEventListener('keydown', onKey);
    root.removeEventListener('resize', onResize);
  };
  G.active = () => !!tourState;

  function onResize() { if (tourState) renderStep(true); }
  function onKey(e) { if (!tourState) return; if (e.key === 'Escape') finish(true); if (e.key === 'ArrowRight' || e.key === 'Enter') next(); if (e.key === 'ArrowLeft') back(); }

  function renderStep(instant) {
    const st = tourState; if (!st) return;
    const step = st.steps[st.i];
    if (step.before) { try { step.before(); } catch (e) { /* noop */ } }
    const go = () => {
      if (!tourState) return;
      face(step.face || 'happy');
      aim(step.sel, step.pos);
      const last = st.i === st.steps.length - 1;
      const dots = st.steps.map((_, k) => `<i class="${k === st.i ? 'on' : k < st.i ? 'done' : ''}"></i>`).join('');
      showBubble(`<div class="mlg-txt"></div><div class="mlg-dots">${dots}</div><div class="mlg-btns"><button class="mlg-skip" data-g="skip">${st.L.skip}</button><span style="flex:1"></span>${st.i > 0 ? `<button class="mlg-back" data-g="back">${st.L.back}</button>` : ''}<button class="mlg-next" data-g="next">${last ? st.L.done : st.L.next}</button></div>`);
      const btns = bub.querySelector('.mlg-btns'); btns.style.visibility = 'hidden';
      typeText(step.text, () => { if (bub) bub.querySelector('.mlg-btns').style.visibility = 'visible'; });
      btns.style.visibility = 'visible'; // кнопки доступны сразу — можно листать, не дожидаясь конца текста
      bub.querySelector('.mlg-btns').onclick = (e) => { const b = e.target.closest('[data-g]'); if (!b) return; if (b.dataset.g === 'next') next(); else if (b.dataset.g === 'back') back(); else finish(true); };
    };
    if (instant) go(); else setTimeout(go, step.before ? 180 : 0);
  }
  function next() { if (!tourState) return; clearInterval(typeTimer); if (tourState.i >= tourState.steps.length - 1) return finish(false); tourState.i++; renderStep(); }
  function back() { if (!tourState || tourState.i === 0) return; clearInterval(typeTimer); tourState.i--; renderStep(); }
  function finish(skipped) {
    const st = tourState; if (!st) return;
    const cb = st.onDone; G.hide();
    if (cb) { try { cb(!!skipped); } catch (e) { /* noop */ } }
  }

  /**
   * Экскурсия. L: { next, back, skip, done } — подписи кнопок на языке приложения.
   * Элемент, которого сейчас нет на экране, пропускается (приведение просто объясняет посередине).
   */
  G.tour = function (steps, L, opts) {
    ensure(); G.hide();
    tourState = { steps: steps.slice(), i: 0, L: L, onDone: opts && opts.onDone };
    el.hidden = false; blocker.hidden = false;
    document.addEventListener('keydown', onKey); root.addEventListener('resize', onResize);
    el.style.transition = 'none'; flyTo(vw() - SZ(), vh() - 120, true);
    setTimeout(() => renderStep(), 60);
  };
})(typeof window !== 'undefined' ? window : globalThis);
