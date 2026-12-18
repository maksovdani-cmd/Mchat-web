/* ============================================================
   Mchat — фоны сцен, домики и миски питомцев (SVG, координаты 360×440, земля с y≈300).
   Дополняет MxPetArt из mchat-pets-art.js.
   ============================================================ */
(function (root) {
  'use strict';
  const A = root.MxPetArt;
  if (!A) return;
  const { mix, lit, drk, rng, uid } = A;
  const W = 360, H = 440, HZ = 300;

  /* ---------- вспомогательное ---------- */
  function hillsPath(y, amp, seed, color, op) {
    const r = rng(seed); let d = `M0 ${H} L0 ${y}`;
    const n = 6, dx = W / n;
    for (let i = 0; i < n; i++) { const x1 = i * dx + dx / 2, x2 = (i + 1) * dx, c = y - amp * (0.4 + r() * 0.8); d += ` Q${x1.toFixed(0)} ${c.toFixed(0)} ${x2.toFixed(0)} ${(y - (r() - 0.5) * amp * 0.5).toFixed(0)}`; }
    return `<path d="${d} L${W} ${H}Z" fill="${color}" ${op ? `opacity="${op}"` : ''}/>`;
  }
  function peaks(y, seed, color, cap, n, hMin, hMax) {
    const r = rng(seed); let s = '';
    for (let i = 0; i < n; i++) {
      const cx = (i + 0.5) * (W / n) + (r() - 0.5) * 40, h = hMin + r() * (hMax - hMin), w = 70 + r() * 50;
      s += `<path d="M${cx - w} ${y} L${cx - w * 0.2} ${y - h * 0.75} L${cx} ${y - h} L${cx + w * 0.25} ${y - h * 0.7} L${cx + w} ${y}Z" fill="${color}"/>`;
      if (cap) s += `<path d="M${cx - w * 0.28} ${y - h * 0.62} L${cx - w * 0.2} ${y - h * 0.75} L${cx} ${y - h} L${cx + w * 0.25} ${y - h * 0.7} L${cx + w * 0.3} ${y - h * 0.58} L${cx + w * 0.1} ${y - h * 0.66} L${cx - w * 0.05} ${y - h * 0.56}Z" fill="${cap}"/>`;
    }
    return s;
  }
  const pine = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-3" y="-6" width="6" height="14" fill="#4a3220"/><path d="M0 -70 L18 -36 H8 L24 -10 H-24 L-8 -36 H-18Z" fill="${c}"/><path d="M0 -70 L-18 -36 H-8 L-24 -10 H0Z" fill="${drk(c, 0.2)}" opacity=".5"/></g>`;
  const broad = (x, y, s, c, t) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-5 10 L-3 -30 L3 -30 L5 10Z" fill="${t || '#5a3d26'}"/><circle cx="0" cy="-44" r="26" fill="${c}"/><circle cx="-18" cy="-32" r="17" fill="${drk(c, 0.12)}"/><circle cx="18" cy="-34" r="18" fill="${lit(c, 0.1)}"/><circle cx="-6" cy="-52" r="12" fill="${lit(c, 0.18)}" opacity=".7"/></g>`;
  const palm = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 10 Q-6 -30 6 -66" stroke="#7a5230" stroke-width="7" fill="none" stroke-linecap="round"/>${[-70, -35, 0, 35, 70].map((a) => `<path d="M6 -66 q${Math.sin(a * Math.PI / 180) * 36} ${-14 + Math.abs(a) * 0.25} ${Math.sin(a * Math.PI / 180) * 50} ${14 + Math.abs(a) * 0.2}" stroke="${c}" stroke-width="9" fill="none" stroke-linecap="round"/>`).join('')}</g>`;
  const bamboo = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-4" y="-120" width="8" height="130" rx="3" fill="${c}"/>${[-90, -60, -30, 0].map((o) => `<rect x="-5" y="${o}" width="10" height="3" fill="${drk(c, 0.3)}"/>`).join('')}<path d="M4 -90 q22 -6 30 -22 M-4 -60 q-22 -4 -28 -20" stroke="${lit(c, 0.1)}" stroke-width="5" fill="none" stroke-linecap="round"/></g>`;
  const acacia = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 10 Q-2 -26 -10 -46 M0 -26 Q8 -40 18 -52" stroke="#5a4028" stroke-width="5" fill="none" stroke-linecap="round"/><ellipse cx="-4" cy="-52" rx="40" ry="11" fill="${c}"/><ellipse cx="22" cy="-60" rx="26" ry="8" fill="${lit(c, 0.12)}"/></g>`;
  const rock = (x, y, w, h, c) => `<path d="M${x - w} ${y} Q${x - w * 0.8} ${y - h} ${x - w * 0.2} ${y - h * 1.05} Q${x + w * 0.6} ${y - h * 1.1} ${x + w} ${y}Z" fill="${c}"/><path d="M${x - w * 0.2} ${y - h * 1.05} Q${x + w * 0.6} ${y - h * 1.1} ${x + w} ${y} L${x + w * 0.3} ${y}Z" fill="${drk(c, 0.2)}" opacity=".6"/>`;
  function grassTufts(seed, c, n, y0, y1) {
    const r = rng(seed); let s = '';
    for (let i = 0; i < n; i++) { const x = r() * W, y = y0 + r() * (y1 - y0), h = 7 + r() * 8; s += `<path d="M${x.toFixed(0)} ${y.toFixed(0)} l-3 -${h.toFixed(0)} M${x.toFixed(0)} ${y.toFixed(0)} l1 -${(h + 3).toFixed(0)} M${x.toFixed(0)} ${y.toFixed(0)} l4 -${(h - 1).toFixed(0)}" stroke="${c}" stroke-width="2" stroke-linecap="round" fill="none"/>`; }
    return s;
  }
  function flowers(seed, n, y0, y1) {
    const r = rng(seed), cols = ['#fff', '#ffe36a', '#ff9ac0', '#c7a6ff']; let s = '';
    for (let i = 0; i < n; i++) { const x = 8 + r() * (W - 16), y = y0 + r() * (y1 - y0), c = cols[(r() * cols.length) | 0]; s += `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)})"><circle cx="0" cy="-4" r="2.6" fill="${c}"/><circle cx="3.4" cy="0" r="2.6" fill="${c}"/><circle cx="-3.4" cy="0" r="2.6" fill="${c}"/><circle cx="0" cy="3" r="2.6" fill="${c}"/><circle cx="0" cy="0" r="2" fill="#ffc933"/></g>`; }
    return s;
  }
  const fence = (c) => { let s = `<g>`; for (let i = 0; i < 8; i++) { const x = i * 46 - 4; s += `<path d="M${x} 318 V272 L${x + 8} 264 L${x + 16} 272 V318Z" fill="${c}"/><path d="M${x + 16} 272 V318 H${x + 10} V270Z" fill="${drk(c, 0.25)}" opacity=".5"/>`; } return s + `<rect x="0" y="284" width="${W}" height="6" fill="${drk(c, 0.1)}"/><rect x="0" y="304" width="${W}" height="6" fill="${drk(c, 0.1)}"/></g>`; };

  /* ---------- биомы (виды сцен) ---------- */
  const K = {
    yard: (id) => `${hillsPath(HZ - 16, 20, 1, '#2f5f3c')}${broad(40, HZ - 8, 1.25, '#3f8a45')}${broad(318, HZ - 14, 1.05, '#357a3d')}${fence('#8a6340')}<rect y="${HZ}" width="${W}" height="${H - HZ}" fill="url(#${id}g)"/>${grassTufts(3, '#5fb04e', 40, 310, 435)}${flowers(5, 14, 330, 430)}`,
    tropic: (id) => `${hillsPath(HZ - 30, 26, 2, '#1f6b4a')}${palm(52, HZ + 4, 1.6, '#2fa05a')}${palm(318, HZ + 2, 1.4, '#35b060')}${palm(200, HZ - 12, 1.0, '#27904e')}<rect y="${HZ}" width="${W}" height="${H - HZ}" fill="url(#${id}g)"/>${grassTufts(7, '#7bd35a', 36, 312, 435)}${flowers(8, 10, 335, 430)}`,
    forest: (id) => `${hillsPath(HZ - 40, 30, 3, '#1e4a34')}${[20, 70, 120, 200, 260, 310, 350].map((x, i) => pine(x, HZ - 6 + (i % 2) * 8, 1.2 + (i % 3) * 0.2, i % 2 ? '#25603f' : '#1d5236')).join('')}<rect y="${HZ}" width="${W}" height="${H - HZ}" fill="url(#${id}g)"/>${grassTufts(9, '#4f9a45', 30, 312, 435)}${rock(34, 420, 24, 16, '#6c7078')}`,
    nightwood: (id) => `${hillsPath(HZ - 40, 26, 4, '#1b3f2f')}${[40, 100, 300, 345].map((x, i) => broad(x, HZ, 1.4 + (i % 2) * 0.3, i % 2 ? '#2a5a3a' : '#22503a', '#4a3220')).join('')}<path d="M0 ${HZ - 40} Q120 ${HZ - 70} 230 ${HZ - 50}" stroke="#4a3220" stroke-width="10" fill="none" stroke-linecap="round"/><rect y="${HZ}" width="${W}" height="${H - HZ}" fill="url(#${id}g)"/>${grassTufts(10, '#3f7d3f', 30, 312, 435)}`,
    arctic: (id) => `${peaks(HZ - 6, 5, '#b9d7ee', '#ffffff', 3, 60, 100)}${hillsPath(HZ - 12, 12, 6, '#dcecf8')}${peaks(HZ + 2, 8, '#a8c9e4', null, 2, 30, 44)}<rect y="${HZ}" width="${W}" height="${H - HZ}" fill="url(#${id}g)"/><path d="M20 ${HZ + 30} q40 -8 80 0 M230 ${HZ + 70} q50 -8 100 0" stroke="#fff" stroke-width="3" opacity=".7" fill="none"/>`,
    mountains: (id) => `${peaks(HZ + 6, 11, '#6b7385', '#f3f6fb', 4, 110, 190)}${peaks(HZ + 14, 13, '#4f586c', null, 3, 50, 90)}<rect y="${HZ}" width="${W}" height="${H - HZ}" fill="url(#${id}g)"/>${rock(318, 380, 44, 36, '#6d7585')}${rock(30, 430, 30, 20, '#5e6678')}`,
    lake: (id) => `${hillsPath(HZ - 50, 22, 14, '#2a5a44')}${[30, 90, 280, 330].map((x) => pine(x, HZ - 34, 1.1, '#22573e')).join('')}<rect y="${HZ - 36}" width="${W}" height="46" fill="#4d8fc6"/><path d="M0 ${HZ - 26} h360 M20 ${HZ - 14} h90 M200 ${HZ - 8} h110" stroke="#fff" stroke-width="2" opacity=".35"/><rect y="${HZ + 8}" width="${W}" height="${H - HZ - 8}" fill="url(#${id}g)"/>${grassTufts(15, '#5fb04e', 28, 318, 435)}`,
    canyon: (id) => `${peaks(HZ + 4, 16, '#b9663e', null, 3, 70, 120)}${peaks(HZ + 10, 17, '#9a4f2e', null, 2, 40, 70)}<rect y="${HZ}" width="${W}" height="${H - HZ}" fill="url(#${id}g)"/>${rock(40, 428, 28, 20, '#8a4a2c')}${rock(320, 392, 30, 22, '#a85a34')}`,
    taiga: (id) => `${hillsPath(HZ - 36, 24, 18, '#27483e')}${[10, 50, 90, 130, 230, 270, 310, 350].map((x, i) => pine(x, HZ - 2 + (i % 3) * 6, 1.3 + (i % 3) * 0.25, i % 2 ? '#25503f' : '#1c4334')).join('')}<rect y="${HZ}" width="${W}" height="${H - HZ}" fill="url(#${id}g)"/>${grassTufts(19, '#7da56e', 20, 314, 435)}<path d="M0 ${HZ + 10} q60 -10 130 0 t200 4" stroke="#fff" stroke-width="5" opacity=".5" fill="none"/>`,
    jungle: (id) => `${hillsPath(HZ - 36, 24, 20, '#1a4f35')}${[20, 62, 96, 290, 326, 350].map((x, i) => bamboo(x, HZ + 6, 1.1 + (i % 3) * 0.2, i % 2 ? '#6fbf5a' : '#58a84a')).join('')}${broad(200, HZ, 1.3, '#2c8a48')}<rect y="${HZ}" width="${W}" height="${H - HZ}" fill="url(#${id}g)"/>${grassTufts(21, '#58b04a', 36, 312, 435)}${flowers(22, 8, 340, 430)}`,
    savanna: (id) => `${hillsPath(HZ - 20, 14, 23, '#c9a15a')}${acacia(60, HZ + 2, 1.5, '#5a8a3a')}${acacia(300, HZ - 6, 1.1, '#6a9a44')}<rect y="${HZ}" width="${W}" height="${H - HZ}" fill="url(#${id}g)"/>${grassTufts(24, '#a88a3a', 44, 312, 435)}`,
    rocks: (id) => `${peaks(HZ + 4, 25, '#8a8f98', null, 3, 60, 100)}${hillsPath(HZ - 10, 12, 26, '#7a8a5a')}${acacia(320, HZ, 1.0, '#6a8a44')}<rect y="${HZ}" width="${W}" height="${H - HZ}" fill="url(#${id}g)"/>${rock(40, 420, 34, 26, '#7c818a')}${grassTufts(27, '#8a9a5a', 22, 316, 435)}`,
    rainforest: (id) => `${hillsPath(HZ - 44, 24, 28, '#14432e')}${[30, 90, 300, 340].map((x, i) => broad(x, HZ + 4, 1.5 + (i % 2) * 0.3, i % 2 ? '#1f6b43' : '#175a38')).join('')}${palm(190, HZ - 4, 1.2, '#1f8a4a')}<rect y="${HZ}" width="${W}" height="${H - HZ}" fill="url(#${id}g)"/>${grassTufts(29, '#2f9a55', 40, 312, 435)}${flowers(30, 6, 345, 430)}`,
    snowpeaks: (id) => `${peaks(HZ + 6, 31, '#9fb0c8', '#ffffff', 4, 120, 200)}${peaks(HZ + 14, 32, '#7f92ae', '#f3f7fc', 3, 50, 90)}<rect y="${HZ}" width="${W}" height="${H - HZ}" fill="url(#${id}g)"/>${rock(318, 392, 40, 30, '#8c97a8')}${rock(34, 430, 28, 18, '#7d899b')}`,
    farm: (id) => `${hillsPath(HZ - 24, 16, 33, '#6fa14a')}<g><rect x="20" y="${HZ - 84}" width="110" height="84" fill="#b8402f"/><path d="M10 ${HZ - 84} L75 ${HZ - 130} L140 ${HZ - 84}Z" fill="#8a2f22"/><rect x="58" y="${HZ - 50}" width="34" height="50" fill="#e8dcc0"/><path d="M58 ${HZ - 50} l34 50 M92 ${HZ - 50} l-34 50" stroke="#b8402f" stroke-width="3"/></g>${fence('#d9c9a4')}<rect y="${HZ}" width="${W}" height="${H - HZ}" fill="url(#${id}g)"/>${grassTufts(34, '#7cc05a', 36, 312, 435)}${flowers(35, 8, 340, 430)}<ellipse cx="312" cy="${HZ + 4}" rx="30" ry="16" fill="#e0b84a"/><ellipse cx="312" cy="${HZ - 4}" rx="22" ry="10" fill="#efcc5e"/>`,
  };
  const GROUND = {
    yard: ['#4a9a42', '#2d6b2b'], tropic: ['#52b043', '#2f7d2e'], forest: ['#3f7a38', '#27502a'], nightwood: ['#2f6a3a', '#1f4a2a'], arctic: ['#f4f9ff', '#cfe0f0'], mountains: ['#8a8f9a', '#5c6372'],
    lake: ['#4a9a42', '#2d6b2b'], canyon: ['#d98a52', '#a85a34'], taiga: ['#dfe9df', '#9fb59f'], jungle: ['#3f9a48', '#256b32'], savanna: ['#d3b25a', '#a88a3a'], rocks: ['#9aa070', '#6a7048'],
    rainforest: ['#2a7a46', '#165a32'], snowpeaks: ['#f1f6fc', '#c7d6e8'], farm: ['#6cb84a', '#3f8a32'],
  };
  const SNOWY = { arctic: 1, snowpeaks: 1, taiga: 1 };
  A.biomeSnowy = (k) => !!SNOWY[k];

  /** Подводный мир для рыбы (фон закрывает всю сцену целиком, неба нет). */
  function waterBg(id) {
    const r = rng(40); let bub = '', corals = '', weeds = '';
    for (let i = 0; i < 14; i++) bub += `<circle class="mxp-bub" style="animation-delay:${(r() * 4).toFixed(1)}s" cx="${(r() * W).toFixed(0)}" cy="${(180 + r() * 220).toFixed(0)}" r="${(2 + r() * 5).toFixed(1)}" fill="#fff" opacity=".35"/>`;
    for (let i = 0; i < 6; i++) { const x = 20 + i * 62 + r() * 20, h = 30 + r() * 50; weeds += `<path class="mxp-weed" style="animation-delay:${(r() * 2).toFixed(1)}s" d="M${x} 440 q-14 -${h / 2} 0 -${h} q14 -${h / 2} 0 -${h * 1.6}" stroke="#2fa05a" stroke-width="7" fill="none" stroke-linecap="round"/>`; }
    for (let i = 0; i < 4; i++) { const x = 40 + i * 90 + r() * 30; corals += `<g transform="translate(${x.toFixed(0)} 436)"><path d="M0 0 v-34 M0 -18 l-12 -14 M0 -24 l12 -12" stroke="${['#ff6a8a', '#ffa23a', '#b06ae8', '#ff7a5c'][i]}" stroke-width="7" stroke-linecap="round" fill="none"/></g>`; }
    return `<rect width="${W}" height="${H}" fill="url(#${id}w)"/><path d="M60 0 L120 0 L190 ${H} L40 ${H}Z M220 0 L260 0 L330 ${H} L250 ${H}Z" fill="#fff" opacity=".07"/>${bub}<path d="M0 410 Q90 396 180 410 T360 404 V440 H0Z" fill="#e8d49a"/>${weeds}${corals}<ellipse cx="300" cy="426" rx="26" ry="10" fill="#8a9098"/>`;
  }

  /** Фон биома (слой за домиком и питомцем). */
  A.bgSvg = function (kind) {
    const id = uid(), gr = GROUND[kind] || GROUND.yard;
    const defs = `<linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${gr[0]}"/><stop offset="1" stop-color="${gr[1]}"/></linearGradient><linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5ec3f0"/><stop offset=".55" stop-color="#2a7fc4"/><stop offset="1" stop-color="#14467f"/></linearGradient>`;
    const body = kind === 'water' ? waterBg(id) : (K[kind] || K.yard)(id);
    return `<svg class="mxp-bg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>${defs}</defs>${body}</svg>`;
  };

  /* ---------- домики ---------- */
  const HOUSE = { cat: 'cathouse', dog: 'kennel', parrot: 'hut', fish: 'castle', brown_bear: 'cave', polar_bear: 'igloo', owl: 'hollow', golden_eagle: 'nest', bald_eagle: 'nest', peregrine_falcon: 'nest', wolf: 'cave', tiger: 'cave', lion: 'cave', leopard: 'cave', jaguar: 'cave', snow_leopard: 'cave', chicken: 'coop' };
  const CAVE_COL = { brown_bear: '#6e6a62', wolf: '#5d646e', tiger: '#8a7a5a', lion: '#b59a62', leopard: '#7a7466', jaguar: '#4e5a48', snow_leopard: '#9aa8ba' };
  const wood = (id) => `<linearGradient id="${id}w" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b98a58"/><stop offset=".5" stop-color="#a47547"/><stop offset="1" stop-color="#7d5532"/></linearGradient>`;
  const planks = (x, y, w, h) => { let s = ''; for (let i = 1; i < 6; i++) s += `<path d="M${x + (w / 6) * i} ${y} V${y + h}" stroke="#5a3a1f" stroke-width="1.4" opacity=".45"/>`; return s; };
  function emblem(cx, cy, o) {
    if (o.heart) {
      return `<g class="mxp-heart" data-act="heart" style="cursor:pointer"><circle cx="${cx}" cy="${cy}" r="15" fill="#ff5a8a" opacity=".22" class="mxp-emblem-glow"/><path d="M${cx} ${cy + 9} C${cx - 16} ${cy - 2} ${cx - 9} ${cy - 14} ${cx} ${cy - 5} C${cx + 9} ${cy - 14} ${cx + 16} ${cy - 2} ${cx} ${cy + 9}Z" fill="#ff6a96" stroke="#ffd0e0" stroke-width="1.6"/><path d="M${cx - 6} ${cy - 5} q3 -4 6 -1" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".8"/></g>`;
    }
    return `<g class="mxp-emblem"><circle cx="${cx}" cy="${cy}" r="14" fill="#ffc86a" opacity=".16" class="mxp-emblem-glow"/><g fill="#ffd27a"><ellipse cx="${cx}" cy="${cy + 4}" rx="6" ry="5"/><ellipse cx="${cx - 7}" cy="${cy - 3}" rx="2.6" ry="3.4"/><ellipse cx="${cx - 2.6}" cy="${cy - 8}" rx="2.6" ry="3.4"/><ellipse cx="${cx + 2.6}" cy="${cy - 8}" rx="2.6" ry="3.4"/><ellipse cx="${cx + 7}" cy="${cy - 3}" rx="2.6" ry="3.4"/></g></g>`;
  }
  function garland(x1, y1, x2, y2, lvl) {
    const n = 7; let s = `<path d="M${x1} ${y1} Q${(x1 + x2) / 2} ${Math.max(y1, y2) + 14} ${x2} ${y2}" stroke="#3a2a1a" stroke-width="1.6" fill="none"/>`;
    const cols = ['#ff6a6a', '#ffd23f', '#6aff9a', '#6ac8ff', '#ff8af0'];
    for (let i = 0; i <= n; i++) { const t = i / n, x = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2, y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (Math.max(y1, y2) + 14) + t * t * y2; s += `<circle class="mxp-bulb" style="animation-delay:${(i * 0.25).toFixed(2)}s" cx="${x.toFixed(1)}" cy="${(y + 3).toFixed(1)}" r="3.2" fill="${cols[i % cols.length]}"/>`; }
    return s;
  }
  const pot = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-9 0 L-7 -12 H7 L9 0Z" fill="#c9683a"/><rect x="-10" y="-15" width="20" height="4" rx="2" fill="#e08050"/><path d="M0 -15 q-2 -12 -9 -14 M0 -15 q2 -14 9 -16 M0 -15 v-18" stroke="#3fa05a" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="0" cy="-35" r="5" fill="#ff7aa0"/><circle cx="-9" cy="-29" r="4" fill="#ffd23f"/><circle cx="9" cy="-32" r="4" fill="#fff"/></g>`;
  const sign = (x, y, name) => `<g transform="translate(${x} ${y})"><rect x="-1.5" y="0" width="3" height="16" fill="#6a4a2a"/><rect x="-22" y="-12" width="44" height="14" rx="3" fill="#d9b27a" stroke="#6a4a2a" stroke-width="1.4"/><text x="0" y="-2" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-size="8.5" font-weight="700" fill="#4a3018">${A.esc(String(name || '').slice(0, 9))}</text></g>`;
  const trophy = (x, y) => `<g transform="translate(${x} ${y})"><rect x="-8" y="-4" width="16" height="6" rx="1.5" fill="#7a5a2a"/><path d="M-9 -26 h18 q0 14 -9 18 q-9 -4 -9 -18z" fill="#ffd23f" stroke="#c9981a" stroke-width="1.4"/><path d="M-9 -23 q-8 0 -6 8 q2 4 7 4 M9 -23 q8 0 6 8 q-2 4 -7 4" stroke="#ffd23f" stroke-width="2.4" fill="none"/><rect x="-2" y="-9" width="4" height="6" fill="#c9981a"/><path d="M0 -22 l1.6 3.6 3.8 .4 -2.9 2.5 .9 3.8 -3.4 -2 -3.4 2 .9 -3.8 -2.9 -2.5 3.8 -.4z" fill="#fff8d0"/></g>`;
  const banner = (x, y) => `<g transform="translate(${x} ${y})"><rect x="-1.5" y="-44" width="3" height="46" fill="#6a4a2a"/><path d="M1.5 -44 h26 v22 l-13 -6 l-13 6z" fill="#7a4fe8" stroke="#d9c8ff" stroke-width="1.4"/><path d="M14.5 -38 l2.4 5 5.4 .6 -4 3.6 1.2 5.4 -5 -2.8 -5 2.8 1.2 -5.4 -4 -3.6 5.4 -.6z" fill="#ffe36a"/></g>`;

  /**
   * Домик справа в сцене. o: { species, lvl (с учётом перков), name, heart (владелец с 10 ур.), glow (hex|null) }
   * lvl ≥10: гирлянда, цветок, табличка, сердечко; ≥30: улучшенный домик; ≥60: подсветка; ≥80: декор-статус.
   */
  A.houseSvg = function (o) {
    const kind = HOUSE[o.species] || 'kennel', id = uid(), lvl = o.lvl || 0, up = lvl >= 30;
    const sc = up ? 1.14 : 1; // с 30 уровня домик больше
    let defs = wood(id), body = '';
    const baseY = 380;
    if (kind === 'kennel') {
      const roof = up ? '#b5402f' : '#4a5a8a';
      body = `<g class="mxp-house" transform="translate(${300} ${baseY}) scale(${sc}) translate(-300 -${baseY})">
        ${up ? `<rect x="250" y="372" width="100" height="10" rx="3" fill="#8a8f98"/>` : ''}
        <rect x="258" y="320" width="84" height="58" fill="url(#${id}w)"/>${planks(258, 320, 84, 58)}
        <path d="M278 378 V352 a22 22 0 0 1 44 0 V378Z" fill="#2a1810"/><path d="M284 378 V354 a16 16 0 0 1 32 0 V378Z" fill="#4a2c18" opacity=".8"/>
        <path d="M248 326 L300 276 L352 326Z" fill="${roof}"/><path d="M300 276 L352 326 H300Z" fill="${drk(roof, 0.25)}" opacity=".55"/><path d="M262 316 H338 M272 304 H328 M284 292 H316" stroke="${drk(roof, 0.4)}" stroke-width="1.4" opacity=".6"/>
        ${emblem(300, 310, o)}
        ${up ? `<path d="M338 290 v-26" stroke="#5a3a1f" stroke-width="2.5"/><path d="M338 264 l18 6 l-18 6z" fill="#ffd23f"/>` : ''}
        <path d="M344 332 v10" stroke="#3a2a1a" stroke-width="1.6"/><rect x="340" y="342" width="9" height="13" rx="2" fill="#ffc35a" class="mxp-lamp"/>
      </g>`;
    } else if (kind === 'cathouse') {
      const c = up ? '#e0709a' : '#e89a4a';
      body = `<g class="mxp-house" transform="translate(${300} ${baseY}) scale(${sc}) translate(-300 -${baseY})">
        <rect x="260" y="312" width="80" height="66" rx="10" fill="${c}"/><rect x="260" y="312" width="80" height="66" rx="10" fill="url(#${id}w)" opacity=".18"/>
        <path d="M250 318 Q300 262 350 318Z" fill="${drk(c, 0.25)}"/><path d="M250 318 L262 296 L276 316 M350 318 L338 296 L324 316" fill="${drk(c, 0.25)}"/>
        <circle cx="300" cy="352" r="19" fill="#2a1810"/><circle cx="300" cy="352" r="14" fill="#4a2c18" opacity=".8"/>
        ${emblem(300, 322, o)}<path d="M276 378 h48" stroke="#fff" stroke-width="3" opacity=".25"/>
        ${up ? `<circle cx="266" cy="338" r="4" fill="#ffd23f"/><circle cx="334" cy="338" r="4" fill="#ffd23f"/>` : ''}
      </g>`;
    } else if (kind === 'cave' || kind === 'igloo') {
      const c = kind === 'igloo' ? '#e8f2fb' : (CAVE_COL[o.species] || '#777');
      body = kind === 'igloo'
        ? `<g class="mxp-house" transform="translate(300 ${baseY}) scale(${sc}) translate(-300 -${baseY})"><path d="M246 380 a54 56 0 0 1 108 0Z" fill="${c}"/><path d="M246 380 a54 56 0 0 1 108 0" fill="none" stroke="#b6cfe4" stroke-width="2"/><path d="M262 350 h76 M256 366 h88 M290 324 v26 M318 324 v26 M276 350 v16 M304 350 v16 M332 350 v16" stroke="#b6cfe4" stroke-width="1.6" opacity=".8"/><path d="M280 380 v-20 a20 18 0 0 1 40 0 v20Z" fill="#26364a"/>${emblem(300, 330, o)}</g>`
        : `<g class="mxp-house" transform="translate(300 ${baseY}) scale(${sc}) translate(-300 -${baseY})"><path d="M244 380 Q244 312 296 304 Q352 304 358 380Z" fill="${c}"/><path d="M296 304 Q352 304 358 380 H320 Q330 330 296 304Z" fill="${drk(c, 0.25)}" opacity=".55"/><path d="M270 380 Q270 336 302 336 Q334 336 334 380Z" fill="#1d1612"/><path d="M276 380 Q276 342 302 342 Q328 342 328 380Z" fill="#33261b" opacity=".6"/><path d="M248 322 q14 -10 26 -4 M330 316 q14 -4 22 6" stroke="#4f8a3f" stroke-width="5" fill="none" stroke-linecap="round"/>${emblem(300, 322, o)}${up ? `<path d="M262 384 h76" stroke="#8a8f98" stroke-width="6" stroke-linecap="round"/>` : ''}</g>`;
    } else if (kind === 'hollow') {
      body = `<g class="mxp-house" transform="translate(300 ${baseY}) scale(${sc}) translate(-300 -${baseY})"><path d="M272 382 Q270 330 282 296 H320 Q332 330 330 382Z" fill="#6a4a30"/><path d="M296 296 H320 Q332 330 330 382 H312Z" fill="#4a3220" opacity=".5"/><ellipse cx="301" cy="338" rx="16" ry="22" fill="#1d130c"/><ellipse cx="301" cy="342" rx="11" ry="16" fill="#3a2616" opacity=".7"/><circle cx="278" cy="294" r="24" fill="#2f6a3a"/><circle cx="322" cy="290" r="26" fill="#3a7a44"/><circle cx="300" cy="278" r="20" fill="#2a5a34"/>${emblem(300, 306, o)}</g>`;
    } else if (kind === 'nest') {
      body = `<g class="mxp-house" transform="translate(300 ${baseY}) scale(${sc}) translate(-300 -${baseY})"><path d="M250 384 Q252 340 290 332 H328 Q356 340 354 384Z" fill="#7a7468"/><ellipse cx="302" cy="338" rx="50" ry="14" fill="#7a5a34"/><ellipse cx="302" cy="334" rx="40" ry="10" fill="#4a3320"/>${Array.from({ length: 10 }, (_, i) => `<path d="M${262 + i * 8} ${340 - (i % 3)} l${i % 2 ? 7 : -6} -9" stroke="#a8814f" stroke-width="3" stroke-linecap="round"/>`).join('')}${emblem(302, 358, o)}</g>`;
    } else if (kind === 'hut') {
      body = `<g class="mxp-house" transform="translate(300 ${baseY}) scale(${sc}) translate(-300 -${baseY})"><rect x="262" y="322" width="76" height="58" fill="#b88a50"/>${Array.from({ length: 8 }, (_, i) => `<rect x="${262 + i * 9.5}" y="322" width="4" height="58" fill="#9a6e3a" opacity=".6"/>`).join('')}<path d="M250 330 L300 282 L350 330Z" fill="#d6a948"/><path d="M262 320 h76 M272 308 h56 M284 296 h32" stroke="#a8802c" stroke-width="2"/><circle cx="300" cy="352" r="18" fill="#2a1810"/>${emblem(300, 318, o)}</g>`;
    } else if (kind === 'coop') {
      body = `<g class="mxp-house" transform="translate(300 ${baseY}) scale(${sc}) translate(-300 -${baseY})"><rect x="254" y="318" width="92" height="62" fill="#c24a36"/>${Array.from({ length: 7 }, (_, i) => `<rect x="${254 + i * 13.2}" y="318" width="2" height="62" fill="#8a2f22" opacity=".5"/>`).join('')}<path d="M246 324 L300 282 L354 324Z" fill="#7a2a20"/><rect x="288" y="344" width="26" height="36" rx="3" fill="#2a1810"/><path d="M290 380 l-16 14 h56 l-16 -14z" fill="#a8814f" opacity=".9"/>${emblem(300, 312, o)}<ellipse cx="262" cy="386" rx="16" ry="6" fill="#e0b84a"/></g>`;
    } else { // castle (аквариум)
      body = `<g class="mxp-house" transform="translate(300 ${baseY + 40}) scale(${sc}) translate(-300 -${baseY + 40})"><rect x="262" y="340" width="76" height="80" fill="#9aa0aa"/><rect x="254" y="324" width="24" height="96" fill="#aab0ba"/><rect x="322" y="324" width="24" height="96" fill="#aab0ba"/>${[254, 262, 270, 322, 330, 338].map((x) => `<rect x="${x}" y="316" width="6" height="10" fill="#aab0ba"/>`).join('')}<path d="M286 420 v-28 a14 14 0 0 1 28 0 v28Z" fill="#1b2a44"/>${emblem(300, 358, o)}</g>`;
    }
    let glow = '', extra = '';
    if (lvl >= 60) {
      const col = o.glow || '#ffd27a';
      defs += `<radialGradient id="${id}l" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${col}" stop-opacity=".8"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>`;
      glow = `<ellipse class="mxp-lampglow" cx="300" cy="350" rx="110" ry="90" fill="url(#${id}l)"/>`;
    }
    if (lvl >= 10) extra += garland(252, 322, 350, 322, lvl) + pot(250, 390) + sign(344, 394, o.name);
    if (lvl >= 80) extra += trophy(346, 392) + banner(236, 396);
    return { defs, body: `<g transform="translate(-12 0)">${glow}${body}${extra}</g>` };
  };

  /* ---------- миски ---------- */
  const FOOD = { cat: '#b9784a', dog: '#b9784a', parrot: '#e8c860', chicken: '#e8c860', fish: '#ff9a6a', owl: '#c4574a', golden_eagle: '#c4574a', bald_eagle: '#c4574a', peregrine_falcon: '#c4574a', wolf: '#c4574a', tiger: '#c4574a', lion: '#c4574a', leopard: '#c4574a', jaguar: '#c4574a', snow_leopard: '#c4574a', brown_bear: '#a8744a', polar_bear: '#d98a8a' };
  /** Миска с кормом и поилка. big — с 30 уровня крупнее. foodPct/waterPct: 0..1. */
  A.bowlsSvg = function (o) {
    const k = o.big ? 1.28 : 1, fc = FOOD[o.species] || '#b9784a';
    const r = rng(77); let kib = '';
    const n = Math.round(14 * Math.max(0, Math.min(1, o.foodPct))) ;
    for (let i = 0; i < n; i++) kib += `<circle cx="${(-22 + r() * 44).toFixed(1)}" cy="${(-12 - r() * 8 * Math.min(1, o.foodPct * 1.2) + (Math.abs(-22 + r() * 44) / 22) * 3).toFixed(1)}" r="${(3 + r() * 1.6).toFixed(1)}" fill="${i % 3 ? fc : drk(fc, 0.2)}"/>`;
    const wl = Math.max(0, Math.min(1, o.waterPct));
    const bowl = (x, y, body, inner) => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="0" cy="6" rx="36" ry="8" fill="#000" opacity=".25"/><path d="M-34 -10 H34 L28 8 Q0 14 -28 8Z" fill="${body}"/><path d="M-34 -10 H34 L31 -4 H-31Z" fill="${lit(body, 0.25)}"/><ellipse cx="0" cy="-10" rx="34" ry="8" fill="${drk(body, 0.35)}"/>${inner}<g fill="${lit(body, 0.7)}" opacity=".85" transform="translate(0 2)"><ellipse cx="0" cy="1" rx="5" ry="4"/><ellipse cx="-8" cy="-4" rx="2" ry="2.6"/><ellipse cx="-3" cy="-7" rx="2" ry="2.6"/><ellipse cx="3" cy="-7" rx="2" ry="2.6"/><ellipse cx="8" cy="-4" rx="2" ry="2.6"/></g></g>`;
    const food = bowl(54, 374, '#3b6fe0', kib);
    const water = bowl(108, 398, '#2f8ad8', wl > 0 ? `<ellipse cx="0" cy="${(-10 + (1 - wl) * 3).toFixed(1)}" rx="30" ry="6.4" fill="#8fd8ff" opacity=".92"/><ellipse cx="-8" cy="-11" rx="9" ry="1.8" fill="#fff" opacity=".55" class="mxp-ripple"/>` : '');
    return `<g class="mxp-bowls">${food}${water}</g>`;
  };
})(typeof window !== 'undefined' ? window : globalThis);
