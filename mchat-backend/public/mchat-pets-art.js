/* ============================================================
   Mchat — графика питомцев (векторный SVG, «мягкий 3D»: объёмные градиенты, пушистый контур, блики в глазах).
   Файл ничего не знает про сервер: получает данные питомца и возвращает SVG-строки.
      ============================================================ */
(function (root) {
  'use strict';
  const A = {};
  root.MxPetArt = A;

  /* ---------- цвет ---------- */
  const h2r = (h) => { h = String(h).replace('#', ''); if (h.length === 3) h = h.split('').map((c) => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const r2h = (r, g, b) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const A1 = h2r(a), B1 = h2r(b); return r2h(A1[0] + (B1[0] - A1[0]) * t, A1[1] + (B1[1] - A1[1]) * t, A1[2] + (B1[2] - A1[2]) * t); };
  const lit = (c, t) => mix(c, '#ffffff', t);
  const drk = (c, t) => mix(c, '#000000', t);
  A.mix = mix; A.lit = lit; A.drk = drk;
  let UID = 0;
  const uid = () => 'mp' + (++UID).toString(36);
  A.uid = uid;
  function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return (s % 100000) / 100000; }; }
  A.rng = rng;
  const E = (cx, cy, rx, ry, fill, extra) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra || ''}/>`;
  const FX = !(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- палитры: вид → окрас ---------- */
  const PAL = {
    cat: { gray: { base: '#8e97a6', belly: '#e9ecf2', stripe: '#6d7585', iris: '#9be26b' }, black: { base: '#2b2b36', belly: '#3b3b48', stripe: '#1a1a22', iris: '#ffd23f' }, orange: { base: '#f2a043', belly: '#fff1de', stripe: '#d9782a', iris: '#7bd35d' }, white: { base: '#f7f7fa', belly: '#ffffff', stripe: '#d9dce6', iris: '#6ec1ff' }, tabby: { base: '#b08d63', belly: '#efe1c8', stripe: '#5d4630', iris: '#e6c84a' }, tuxedo: { base: '#25252d', belly: '#ffffff', stripe: '#15151b', iris: '#ffd23f', pat: 'tux' }, cosmic: { base: '#3a2b85', belly: '#7a5fe0', stripe: '#1c1450', iris: '#7ef9ff', stars: 1 }, ember: { base: '#e5472d', belly: '#ffb54a', stripe: '#a82a14', iris: '#ffe14a' } },
    dog: { bw: { base: '#2e2c38', belly: '#ffffff', iris: '#7a4a2a' }, brown: { base: '#8a5a3a', belly: '#f1dcc0', iris: '#4a2a18' }, golden: { base: '#e0a950', belly: '#fff0d2', iris: '#5a3a1a' }, white: { base: '#f5f4f2', belly: '#ffffff', iris: '#6a4a2a' }, black: { base: '#24242b', belly: '#4a4a55', iris: '#6a4222' }, ice: { base: '#9cc7e8', belly: '#f1fbff', iris: '#4ab8ff' }, cosmic: { base: '#33217a', belly: '#8f6cff', iris: '#7ef9ff', stars: 1 } },
    parrot: { green: { base: '#46b85a', belly: '#b6e86a', wing: '#2a8d46', beak: '#ffb347', accent: '#ffd84a' }, blue: { base: '#3f8fe0', belly: '#9fd3ff', wing: '#2a5fb5', beak: '#ffb347', accent: '#ffe36a' }, yellow: { base: '#ffd23f', belly: '#fff0a0', wing: '#f2a81f', beak: '#ff9a47', accent: '#ff8a3a' }, red: { base: '#e5383b', belly: '#ff7a5c', wing: '#2f6fd8', beak: '#f1e6d0', accent: '#ffd23f' }, rainbow: { base: '#ff5a8a', belly: '#ffd23f', wing: '#35c6ff', beak: '#ffb347', accent: '#7cf05a', rainbow: 1 } },
    fish: { orange: { base: '#ff9a3c', belly: '#ffd9a0', fin: '#ff6a2a' }, blue: { base: '#3d7bff', belly: '#9fd0ff', fin: '#6a4dff' }, red: { base: '#e5383b', belly: '#ff9a8a', fin: '#a8141f' }, silver: { base: '#b9c6d6', belly: '#eef3f9', fin: '#7f93aa' }, koi: { base: '#ffffff', belly: '#ffffff', fin: '#ff8a3c', koi: 1 } },
    brown_bear: { brown: { base: '#7b4a2a', belly: '#a8754a', iris: '#2a1a10' }, dark: { base: '#3f2a1d', belly: '#6a4a35', iris: '#1a100a' }, honey: { base: '#c98a45', belly: '#efc88a', iris: '#3a2410' } },
    polar_bear: { white: { base: '#f4f7fb', belly: '#ffffff', iris: '#1a1a22' }, cream: { base: '#f2e5c9', belly: '#fff6e0', iris: '#1a1a22' } },
    owl: { brown: { base: '#8a5f3a', belly: '#e6c9a0', disk: '#d9b98c', wing: '#5a3a22', eye: '#ffc933' }, snowy: { base: '#f2f4f8', belly: '#ffffff', disk: '#ffffff', wing: '#cfd6e2', eye: '#ffc933' }, gray: { base: '#7c8594', belly: '#d5dae3', disk: '#c3c9d5', wing: '#525b6a', eye: '#ffb02e' } },
    golden_eagle: { golden: { base: '#5a3a22', belly: '#7a522f', nape: '#e0a83a', wing: '#3f2815', beak: '#ffd23f' }, dark: { base: '#2f2016', belly: '#46301f', nape: '#9a7030', wing: '#20140d', beak: '#e6b92f' } },
    bald_eagle: { classic: { base: '#4a2f1d', belly: '#5c3b25', head: '#ffffff', wing: '#33200f', beak: '#ffcf2e' } },
    peregrine_falcon: { slate: { base: '#5d6b7d', belly: '#f4efe6', wing: '#3f4b5b', hood: '#27303b', beak: '#ffcf2e' }, rusty: { base: '#8a6a4a', belly: '#f0e2cc', wing: '#5f452f', hood: '#2e2118', beak: '#ffcf2e' } },
    wolf: { gray: { base: '#8c93a0', belly: '#dfe3ea', iris: '#e6b83a' }, brown: { base: '#7a5a40', belly: '#d8c2a2', iris: '#e6b83a' }, white: { base: '#f2f5f9', belly: '#ffffff', iris: '#6ac8ff' }, black: { base: '#2a2c33', belly: '#454853', iris: '#ffd23f' }, red: { base: '#c6652f', belly: '#f4d4a8', iris: '#ffd23f' } },
    tiger: { orange: { base: '#f08a2e', belly: '#fff3e0', stripe: '#2a1a12', iris: '#ffd23f' }, white: { base: '#f4f1ea', belly: '#ffffff', stripe: '#5a6a8a', iris: '#6ac8ff' }, golden: { base: '#f6c453', belly: '#fff6dc', stripe: '#b5701f', iris: '#ffe14a' } },
    lion: { tawny: { base: '#d9a24f', belly: '#f4d9a0', mane: '#8a4f1c', iris: '#6a3f14' }, white: { base: '#f4efe4', belly: '#ffffff', mane: '#d9ceb8', iris: '#6ac8ff' }, dark: { base: '#c78a3f', belly: '#f0cf90', mane: '#2d1a0e', iris: '#6a3f14' } },
    leopard: { spotted: { base: '#e8b64e', belly: '#fff0cf', stripe: '#3a2410', iris: '#9ae04a' }, black: { base: '#24242b', belly: '#3a3a44', stripe: '#101014', iris: '#ffd23f' } },
    jaguar: { spotted: { base: '#e0a23c', belly: '#fff0cf', stripe: '#2a1a10', iris: '#e6c84a' }, melanist: { base: '#1d1d24', belly: '#2d2d37', stripe: '#0a0a0e', iris: '#ffd23f' } },
    snow_leopard: { gray: { base: '#cfd3da', belly: '#f6f7fa', stripe: '#4a4f5c', iris: '#9ae0d8' }, ghost: { base: '#e8f2ff', belly: '#ffffff', stripe: '#9ab4d8', iris: '#7ef9ff' } },
    chicken: { white: { base: '#fbfbfb', belly: '#ffffff', wing: '#e8e8ee', comb: '#e5383b' }, red: { base: '#c8542a', belly: '#e08a4a', wing: '#a8401f', comb: '#e5383b' }, brown: { base: '#9a6a40', belly: '#c89a68', wing: '#7a4f2c', comb: '#e5383b' }, black: { base: '#1f1f26', belly: '#32323c', wing: '#15151b', comb: '#e5383b' } },
  };
  A.PAL = PAL;
  function palFor(species, coat) {
    const t = PAL[species] || PAL.cat;
    return Object.assign({ iris: '#6a4222', stripe: drk((t[coat] || Object.values(t)[0]).base, 0.35) }, t[coat] || Object.values(t)[0]);
  }
  A.palFor = palFor;

  /* ---------- геометрия видов ---------- */
  const MM = {
    cat: { ears: 'pointy', muzzle: 'small', tail: 'long', nose: '#ff8fa6', pat: 'tabbyfaint', whisk: 1, fluff: 1, collar: 1 },
    dog: { ears: 'pointy', muzzle: 'dog', tail: 'curl', nose: '#1a1a1f', pat: 'mask', tongue: 1, fluff: 1, collar: 1 },
    wolf: { ears: 'pointy', muzzle: 'long', tail: 'fluffy', nose: '#1a1a1f', pat: 'wolf', fluff: 1 },
    brown_bear: { ears: 'round', muzzle: 'wide', tail: 'short', nose: '#1a1a1f', pat: 'none', bear: 1 },
    polar_bear: { ears: 'round', muzzle: 'wide', tail: 'short', nose: '#1a1a1f', pat: 'none', bear: 1 },
    tiger: { ears: 'round', muzzle: 'small', tail: 'long', nose: '#ff8fa6', pat: 'stripes', whisk: 1, fluff: 1 },
    lion: { ears: 'round', muzzle: 'small', tail: 'tuft', nose: '#d9707f', pat: 'none', mane: 1, whisk: 1 },
    leopard: { ears: 'round', muzzle: 'small', tail: 'long', nose: '#ff8fa6', pat: 'rosettes', whisk: 1, fluff: 1 },
    jaguar: { ears: 'round', muzzle: 'small', tail: 'long', nose: '#e88a9a', pat: 'rosettes', whisk: 1, fluff: 1, broad: 1 },
    snow_leopard: { ears: 'round', muzzle: 'small', tail: 'fluffy', nose: '#ff9fb0', pat: 'spots', whisk: 1, fluff: 1 },
  };
  const BREED = {
    british: { ears: 'round', fluff: 1 }, siamese: { ears: 'tall', pat: 'points' }, maine_coon: { ears: 'tuft', tail: 'fluffy' }, street: {},
    husky: { ears: 'pointy', pat: 'mask', tail: 'curl' }, labrador: { ears: 'floppy', pat: 'none', muzzle: 'dog', tail: 'long' }, corgi: { ears: 'tall', pat: 'mask', tail: 'short' }, shepherd: { ears: 'tall', pat: 'saddle', muzzle: 'long', tail: 'fluffy' },
  };

  /* ---------- общие заготовки ---------- */
  function furGrad(id, c) {
    return `<radialGradient id="${id}" cx=".36" cy=".26" r=".95"><stop offset="0" stop-color="${lit(c, 0.38)}"/><stop offset=".42" stop-color="${c}"/><stop offset="1" stop-color="${drk(c, 0.42)}"/></radialGradient>`;
  }
  function eyeGrad(id, c) {
    return `<radialGradient id="${id}" cx=".5" cy=".38" r=".7"><stop offset="0" stop-color="${lit(c, 0.35)}"/><stop offset=".6" stop-color="${c}"/><stop offset="1" stop-color="${drk(c, 0.5)}"/></radialGradient>`;
  }
  function fuzzFilter(id) {
    if (!FX) return '';
    return `<filter id="${id}" x="-8%" y="-8%" width="116%" height="116%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.2" xChannelSelector="R" yChannelSelector="G"/></filter>`;
  }
  /** Большие блестящие глаза «как на референсе». st: 'open' | 'sleep' | 'glow' (100 уровень: яркие белые светящиеся). */
  function eye(cx, cy, r, P, ids, st, o) {
    o = o || {};
    if (st === 'sleep') return `<path d="M${cx - r} ${cy} q${r} ${r * 0.9} ${r * 2} 0" fill="none" stroke="${o.lid || '#1a1a22'}" stroke-width="3.2" stroke-linecap="round"/>`;
    if (st === 'glow') {
      return `<g><circle cx="${cx}" cy="${cy}" r="${r * 1.2}" fill="#17141c"/><circle cx="${cx}" cy="${cy}" r="${r * 1.7}" fill="#fff" opacity=".3" class="mxp-eyeglow"/><circle cx="${cx}" cy="${cy}" r="${r * 1.05}" fill="#fff" filter="url(#${ids.glow})"/><circle cx="${cx}" cy="${cy}" r="${r * 0.78}" fill="#fff"/></g>`;
    }
    const slit = o.slit;
    return `<g>${E(cx, cy, r, r * (o.ry || 1.08), '#17141c')}
      ${E(cx, cy + r * 0.05, r * 0.8, r * 0.88, `url(#${ids.eye})`)}
      ${slit ? E(cx, cy, r * 0.2, r * 0.62, '#0c0a10') : E(cx, cy + r * 0.04, r * 0.44, r * 0.48, '#0c0a10')}
      <circle cx="${cx - r * 0.3}" cy="${cy - r * 0.34}" r="${r * 0.3}" fill="#fff"/><circle cx="${cx + r * 0.28}" cy="${cy + r * 0.3}" r="${r * 0.14}" fill="#fff" opacity=".9"/></g>`;
  }
  function defsCommon(ids, P, eyeColor) {
    return `${furGrad(ids.fur, P.base)}${furGrad(ids.belly, P.belly || lit(P.base, 0.4))}${eyeGrad(ids.eye, eyeColor)}${fuzzFilter(ids.fuzz)}
      <filter id="${ids.glow}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3"/></filter>`;
  }
  const fz = (ids) => (FX ? `filter="url(#${ids.fuzz})"` : '');

  /* ---------- млекопитающие ---------- */
  function earsSvg(type, ids, P, cfg) {
    const f = `url(#${ids.fur})`, inner = cfg.earInner || (cfg.bear ? drk(P.base, 0.25) : '#f4a6b8');
    const dark = cfg.pat === 'points' ? drk(P.base, 0.6) : null;
    const col = dark || f;
    if (type === 'round') return `<g class="mxp-ear-l">${E(74, 68, 17, 17, col)}${E(74, 69, 9, 9, dark ? drk(P.base, 0.7) : inner, 'opacity=".9"')}</g><g class="mxp-ear-r">${E(166, 68, 17, 17, col)}${E(166, 69, 9, 9, dark ? drk(P.base, 0.7) : inner, 'opacity=".9"')}</g>`;
    if (type === 'floppy') return `<g class="mxp-ear-l"><ellipse cx="68" cy="98" rx="17" ry="34" fill="${drk(P.base, 0.18)}" transform="rotate(16 68 98)"/></g><g class="mxp-ear-r"><ellipse cx="172" cy="98" rx="17" ry="34" fill="${drk(P.base, 0.18)}" transform="rotate(-16 172 98)"/></g>`;
    const tall = type === 'tall', tuft = type === 'tuft';
    const tipY = tall ? 14 : tuft ? 22 : 28;
    const l = `<path d="M68 84 L${tall ? 54 : 60} ${tipY} L110 62Z" fill="${col}" stroke="${col}" stroke-width="4" stroke-linejoin="round"/><path d="M73 76 L${tall ? 64 : 67} ${tipY + 18} L98 64Z" fill="${dark ? drk(P.base, 0.7) : inner}" opacity=".92"/>`;
    const r = `<path d="M172 84 L${tall ? 186 : 180} ${tipY} L130 62Z" fill="${col}" stroke="${col}" stroke-width="4" stroke-linejoin="round"/><path d="M167 76 L${tall ? 176 : 173} ${tipY + 18} L142 64Z" fill="${dark ? drk(P.base, 0.7) : inner}" opacity=".92"/>`;
    const tf = tuft ? `<path d="M60 ${tipY + 2} l-5 -12 M64 ${tipY} l1 -13 M180 ${tipY + 2} l5 -12 M176 ${tipY} l-1 -13" stroke="${P.base}" stroke-width="3" stroke-linecap="round"/>` : '';
    return `<g class="mxp-ear-l">${l}</g><g class="mxp-ear-r">${r}</g>${tf}`;
  }
  function tailSvg(type, ids, P, cfg) {
    const base = cfg.pat === 'points' ? drk(P.base, 0.6) : P.base;
    const stroke = (d, w, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
    let s = '';
    if (type === 'long') s = stroke('M160 204 C208 214 222 166 198 138', 19, drk(P.base, 0.3)) + stroke('M160 204 C208 214 222 166 198 138', 14, base) + (cfg.pat === 'stripes' || cfg.pat === 'rosettes' ? `<path d="M178 196 l8 -8 M200 188 l10 -2 M206 168 l9 2 M200 148 l9 6" stroke="${P.stripe}" stroke-width="4" stroke-linecap="round"/>` : '');
    else if (type === 'fluffy') s = `<ellipse cx="194" cy="174" rx="18" ry="38" fill="url(#${ids.fur})" transform="rotate(22 194 174)"/>${E(204, 148, 9, 14, P.belly, 'opacity=".55" transform="rotate(22 204 148)"')}`;
    else if (type === 'curl') s = `<ellipse cx="192" cy="168" rx="19" ry="30" fill="url(#${ids.fur})" transform="rotate(18 192 168)"/>${E(190, 150, 11, 13, P.belly, 'opacity=".9"')}`;
    else if (type === 'tuft') s = stroke('M160 206 C200 214 214 176 202 150', 10, drk(P.base, 0.2)) + E(203, 144, 12, 17, drk(P.mane || '#8a4f1c', 0.1), 'transform="rotate(14 203 144)"');
    else if (type === 'short') s = E(172, 210, 11, 11, `url(#${ids.fur})`);
    return `<g class="mxp-tail">${s}</g>`;
  }
  function patHead(ids, P, cfg, st) {
    const S = P.stripe, out = [];
    const clip = `<clipPath id="${ids.hc}"><ellipse cx="120" cy="108" rx="${cfg.broad ? 56 : 54}" ry="47"/></clipPath>`;
    if (cfg.pat === 'mask') out.push(`${E(120, 134, 44, 30, P.belly)}<path d="M120 62 q-15 24 -13 50 h26 q2 -26 -13 -50z" fill="${P.belly}"/>${E(98, 88, 6, 4.5, P.belly, 'opacity=".95"')}${E(142, 88, 6, 4.5, P.belly, 'opacity=".95"')}`);
    if (cfg.pat === 'saddle') out.push(`${E(120, 134, 30, 24, drk(P.base, 0.35), 'opacity=".55"')}${E(120, 70, 46, 20, drk(P.base, 0.4), 'opacity=".4"')}`);
    if (cfg.pat === 'wolf') out.push(`${E(84, 132, 24, 20, P.belly, 'opacity=".95"')}${E(156, 132, 24, 20, P.belly, 'opacity=".95"')}${E(120, 74, 40, 20, drk(P.base, 0.3), 'opacity=".45"')}`);
    if (cfg.pat === 'tabbyfaint') out.push(`<path d="M120 62 v18 M106 66 l3 14 M134 66 l-3 14" stroke="${S}" stroke-width="4" stroke-linecap="round" opacity=".55"/>`);
    if (cfg.pat === 'points') out.push(`${E(120, 126, 34, 28, drk(P.base, 0.6), 'opacity=".6"')}`);
    if (cfg.pat === 'tux') out.push(`${E(120, 132, 30, 24, P.belly)}<path d="M120 90 q-6 18 -3 36 h6 q3 -18 -3 -36z" fill="${P.belly}"/>`);
    if (cfg.pat === 'stripes') out.push(`<path d="M120 60 v20 M104 63 l4 17 M136 63 l-4 17 M70 104 l16 4 M70 118 l16 2 M170 104 l-16 4 M170 118 l-16 2 M78 90 l12 6 M162 90 l-12 6" stroke="${S}" stroke-width="5" stroke-linecap="round"/>`);
    if (cfg.pat === 'rosettes' || cfg.pat === 'spots') {
      const rnd = rng(11), solid = cfg.pat === 'spots';
      let d = '';
      for (let i = 0; i < 14; i++) {
        const x = 72 + rnd() * 96, y = 62 + rnd() * 34, rr = 2.6 + rnd() * 2.2;
        if (Math.abs(x - 96) < 16 && y > 92) continue;
        d += solid ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rr.toFixed(1)}" fill="${S}"/>` : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(rr + 1).toFixed(1)}" fill="none" stroke="${S}" stroke-width="2.4"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.2" fill="${S}"/>`;
      }
      d += solid ? `<circle cx="74" cy="118" r="4" fill="${S}"/><circle cx="166" cy="118" r="4" fill="${S}"/>` : `<circle cx="76" cy="120" r="5" fill="none" stroke="${S}" stroke-width="2.6"/><circle cx="164" cy="120" r="5" fill="none" stroke="${S}" stroke-width="2.6"/>`;
      out.push(d);
    }
    if (P.stars) {
      const rnd = rng(5);
      out.push(Array.from({ length: 12 }, () => `<circle cx="${(70 + rnd() * 100).toFixed(1)}" cy="${(62 + rnd() * 70).toFixed(1)}" r="${(0.9 + rnd() * 1.4).toFixed(1)}" fill="#fff" opacity=".85"/>`).join(''));
    }
    return clip + `<g clip-path="url(#${ids.hc})">${out.join('')}</g>`;
  }
  function patBody(ids, P, cfg) {
    const S = P.stripe, clip = `<clipPath id="${ids.bc}"><ellipse cx="120" cy="176" rx="54" ry="50"/></clipPath>`;
    let d = '';
    if (cfg.pat === 'stripes') d = `<path d="M70 150 l16 10 M66 172 l18 6 M70 194 l16 0 M170 150 l-16 10 M174 172 l-18 6 M170 194 l-16 0" stroke="${S}" stroke-width="6" stroke-linecap="round"/>`;
    else if (cfg.pat === 'rosettes' || cfg.pat === 'spots') {
      const rnd = rng(23), solid = cfg.pat === 'spots';
      for (let i = 0; i < 12; i++) {
        const x = 74 + rnd() * 92, y = 140 + rnd() * 70;
        if (Math.abs(x - 120) < 20 && y > 150) continue;
        d += solid ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(3 + rnd() * 3).toFixed(1)}" fill="${S}"/>` : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(5 + rnd() * 3).toFixed(1)}" fill="none" stroke="${S}" stroke-width="3"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.6" fill="${S}"/>`;
      }
    } else if (cfg.pat === 'tabbyfaint') d = `<path d="M72 160 l14 6 M70 180 l16 2 M168 160 l-14 6 M170 180 l-16 2" stroke="${S}" stroke-width="4" stroke-linecap="round" opacity=".5"/>`;
    else if (cfg.pat === 'saddle') d = E(120, 150, 44, 26, drk(P.base, 0.38), 'opacity=".5"');
    if (P.stars) { const rnd = rng(9); d += Array.from({ length: 14 }, () => `<circle cx="${(70 + rnd() * 100).toFixed(1)}" cy="${(140 + rnd() * 70).toFixed(1)}" r="${(0.9 + rnd() * 1.4).toFixed(1)}" fill="#fff" opacity=".8"/>`).join(''); }
    return clip + `<g clip-path="url(#${ids.bc})">${d}</g>`;
  }
  function maneSvg(P) {
    const c = P.mane || '#8a4f1c', rnd = rng(3);
    let s = '';
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, x = 120 + Math.cos(a) * 60, y = 112 + Math.sin(a) * 56; s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(22 + rnd() * 5).toFixed(1)}" fill="${i % 2 ? c : drk(c, 0.18)}"/>`; }
    return `<g class="mxp-mane">${s}${E(120, 112, 62, 58, drk(c, 0.08))}</g>`;
  }
  function mammal(sp, P, o, ids) {
    const cfg = Object.assign({}, MM[sp] || MM.cat, BREED[o.breed] || {});
    if (P.pat) cfg.pat = P.pat;
    const f = `url(#${ids.fur})`;
    const eyeSt = o.eyes;
    const eyeR = sp === 'brown_bear' || sp === 'polar_bear' ? 9 : 11.5;
    const pawCol = cfg.pat === 'points' ? drk(P.base, 0.6) : (cfg.pat === 'mask' || cfg.pat === 'tux') ? P.belly : f;
    const body = `${tailSvg(cfg.tail, ids, P, cfg)}
      <g class="mxp-body">
      ${E(78, 206, 23, 17, f)}${E(162, 206, 23, 17, f)}
      ${E(120, 176, 54, 50, f)}${patBody(ids, P, cfg)}
      ${E(120, 186, 31, 36, `url(#${ids.belly})`, 'opacity=".96"')}
      ${E(102, 198, 13, 28, f)}${E(138, 198, 13, 28, f)}
      ${E(102, 223, 16, 10, pawCol)}${E(138, 223, 16, 10, pawCol)}
      <path d="M95 224 v-5 M102 225 v-6 M109 224 v-5 M131 224 v-5 M138 225 v-6 M145 224 v-5" stroke="${drk(P.base, 0.45)}" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>
      ${cfg.collar ? `<path d="M82 150 q38 26 76 0" fill="none" stroke="#1d1b22" stroke-width="9" stroke-linecap="round"/><circle cx="120" cy="171" r="7.5" fill="#c9ced8"/><circle cx="120" cy="171" r="5" fill="#eef1f6"/><path d="M117.2 169.5l1.4 1.2 1.4-1.2m1.2 2.4l-1.2 1.4m-2.8 0l-1.2-1.4" stroke="#9aa3b2" stroke-width=".8" fill="none"/>` : ''}
      </g>`;
    const muzzleRx = cfg.muzzle === 'wide' ? 28 : cfg.muzzle === 'long' || cfg.muzzle === 'dog' ? 24 : 19;
    const muzzleRy = cfg.muzzle === 'long' ? 21 : cfg.muzzle === 'dog' ? 18 : cfg.muzzle === 'wide' ? 18 : 14;
    const muzzleCy = cfg.muzzle === 'long' ? 134 : 130;
    const mCol = cfg.pat === 'points' ? drk(P.base, 0.55) : cfg.pat === 'mask' || cfg.pat === 'tux' ? P.belly : lit(P.base, cfg.bear ? 0.28 : 0.55);
    const head = `<g class="mxp-head">
      ${cfg.mane ? maneSvg(P) : ''}
      ${earsSvg(cfg.ears, ids, P, cfg)}
      ${cfg.fluff ? E(70, 126, 15, 13, f) + E(170, 126, 15, 13, f) : ''}
      ${E(120, 108, cfg.broad ? 56 : 54, 47, f)}
      ${patHead(ids, P, cfg)}
      ${E(120, muzzleCy, muzzleRx, muzzleRy, mCol, 'opacity=".96"')}
      ${E(86, 128, 9, 6, '#ff8fa6', 'opacity=".3"')}${E(154, 128, 9, 6, '#ff8fa6', 'opacity=".3"')}
      <path d="M${120 - 9} ${muzzleCy - 12} q9 -6 18 0 q-1 9 -9 10 q-8 -1 -9 -10z" fill="${cfg.nose}"/><ellipse cx="116" cy="${muzzleCy - 12.5}" rx="3.2" ry="1.5" fill="#fff" opacity=".6"/>
      <path d="M120 ${muzzleCy - 3} v6 M120 ${muzzleCy + 3} q-8 8 -17 1 M120 ${muzzleCy + 3} q8 8 17 1" fill="none" stroke="${drk(P.base, 0.65)}" stroke-width="2.2" stroke-linecap="round"/>
      ${cfg.tongue && eyeSt !== 'sleep' ? `<path d="M113 ${muzzleCy + 7} q7 16 14 0z" fill="#ff7f95"/><path d="M120 ${muzzleCy + 8} v6" stroke="#e25a78" stroke-width="1.4" stroke-linecap="round"/>` : ''}
      ${cfg.whisk ? `<path d="M96 ${muzzleCy - 2} l-26 -4 M96 ${muzzleCy + 3} l-27 3 M144 ${muzzleCy - 2} l26 -4 M144 ${muzzleCy + 3} l27 3" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>` : ''}
      <g class="mxp-eyes">${eye(96, 104, eyeR, P, ids, eyeSt, { slit: false })}${eye(144, 104, eyeR, P, ids, eyeSt, {})}</g>
      </g>`;
    return body + head;
  }

  /* ---------- птицы ---------- */
  function bird(sp, P, o, ids) {
    const f = `url(#${ids.fur})`, eyeSt = o.eyes;
    const isOwl = sp === 'owl', isChick = sp === 'chicken', isParrot = sp === 'parrot';
    const wing = P.wing || drk(P.base, 0.25);
    let headCol = f, nape = '';
    if (sp === 'bald_eagle') headCol = '#fbfbfd';
    if (sp === 'peregrine_falcon') headCol = P.hood;
    const hy = isOwl ? 98 : 86, hr = isOwl ? 52 : 40;
    const tail = isParrot ? `<g class="mxp-tail"><path d="M108 200 L100 238 L120 226 L140 238 L132 200Z" fill="${P.wing}"/><path d="M120 204 v26" stroke="${P.accent}" stroke-width="5" stroke-linecap="round"/></g>`
      : sp === 'bald_eagle' ? `<path d="M98 204 Q92 228 106 232 L134 232 Q148 228 142 204Z" fill="#fbfbfd"/>`
        : isChick ? `<g class="mxp-tail">${E(168, 150, 14, 36, wing, 'transform="rotate(28 168 150)"')}${E(180, 160, 12, 30, drk(wing, 0.15), 'transform="rotate(42 180 160)"')}</g>`
          : `<path d="M100 200 L96 230 L144 230 L140 200Z" fill="${drk(P.base, 0.2)}"/>`;
    const feet = isParrot ? '' : `<g stroke="${isChick ? '#ffb02e' : '#ffcf2e'}" stroke-width="5" stroke-linecap="round" fill="none"><path d="M100 214 v10 M94 226 l6 -3 l6 3 M140 214 v10 M134 226 l6 -3 l6 3"/></g>`;
    const perch = isParrot ? `<rect x="40" y="218" width="160" height="14" rx="7" fill="#8a5a34"/><rect x="40" y="218" width="160" height="5" rx="2.5" fill="#b07a4a" opacity=".7"/><g fill="#ffb347"><ellipse cx="102" cy="219" rx="9" ry="5"/><ellipse cx="138" cy="219" rx="9" ry="5"/></g>` : '';
    const chest = sp === 'peregrine_falcon' ? `${E(120, 172, 32, 44, P.belly)}<path d="M100 150 h40 M98 162 h44 M98 174 h44 M100 186 h40 M102 198 h36" stroke="${drk(P.base, 0.4)}" stroke-width="3" opacity=".6"/>`
      : isOwl ? `${E(120, 172, 34, 44, P.belly)}${(() => { const r = rng(7); return Array.from({ length: 18 }, () => `<path d="M${(100 + r() * 40).toFixed(1)} ${(146 + r() * 50).toFixed(1)} l0 6" stroke="${drk(P.base, 0.4)}" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>`).join(''); })()}`
        : `${E(120, 174, 32, 42, `url(#${ids.belly})`)}`;
    const wings = `<g class="mxp-wing-l"><path d="M80 118 C36 144 40 208 82 218 C92 190 94 150 84 122Z" fill="${wing}"/><path d="M80 138 C58 160 58 196 80 208" fill="none" stroke="${lit(wing, 0.25)}" stroke-width="3" opacity=".5"/></g><g class="mxp-wing-r"><path d="M160 118 C204 144 200 208 158 218 C148 190 146 150 156 122Z" fill="${wing}"/><path d="M160 138 C182 160 182 196 160 208" fill="none" stroke="${lit(wing, 0.25)}" stroke-width="3" opacity=".5"/></g>`;
    const bodyShape = `<ellipse cx="120" cy="${isOwl ? 164 : 160}" rx="${isOwl ? 54 : 50}" ry="${isOwl ? 62 : 60}" fill="${f}"/>`;
    // голова
    let head = '';
    if (isOwl) {
      head = `<g class="mxp-head"><path d="M74 66 L70 32 L104 56Z M166 66 L170 32 L136 56Z" fill="${P.base}"/>${E(120, hy, hr, 48, f)}${E(96, 96, 27, 28, P.disk, 'opacity=".96"')}${E(144, 96, 27, 28, P.disk, 'opacity=".96"')}
        <path d="M120 98 L111 118 L120 124 L129 118Z" fill="#c98a3a"/><path d="M120 98 L129 118 L120 124Z" fill="#a8681f" opacity=".6"/>
        <g class="mxp-eyes">${eyeSt === 'sleep' ? eye(98, 94, 15, P, ids, 'sleep') + eye(142, 94, 15, P, ids, 'sleep') : eyeSt === 'glow' ? eye(98, 94, 15, P, ids, 'glow') + eye(142, 94, 15, P, ids, 'glow') : `${E(98, 94, 16, 16, P.eye)}${E(142, 94, 16, 16, P.eye)}${E(98, 94, 6.5, 8, '#15121a')}${E(142, 94, 6.5, 8, '#15121a')}<circle cx="94" cy="89" r="3.4" fill="#fff"/><circle cx="138" cy="89" r="3.4" fill="#fff"/>`}</g></g>`;
    } else {
      const beak = isChick ? `<path d="M110 90 L130 90 L120 108Z" fill="#ffb02e"/>`
        : isParrot ? `<path d="M107 90 Q120 80 133 90 Q134 112 120 122 Q106 112 107 90Z" fill="${P.beak}"/><path d="M114 92 Q120 88 126 92" stroke="#fff" stroke-width="2" fill="none" opacity=".5"/>`
          : sp === 'peregrine_falcon' ? `<path d="M110 90 Q120 84 130 90 Q130 104 122 110 Q116 104 110 90Z" fill="${P.beak}"/>`
            : `<path d="M104 88 Q120 78 136 88 Q138 112 122 124 Q118 112 104 88Z" fill="${P.beak}"/><path d="M110 92 Q120 86 130 92" stroke="#fff" stroke-width="2" fill="none" opacity=".45"/>`;
      const eagle = sp === 'golden_eagle' || sp === 'bald_eagle' || sp === 'peregrine_falcon';
      const er = eagle ? 8 : 9.5, ey = eagle ? 78 : 80;
      const ey1 = eyeSt === 'glow' ? eye(101, ey, er, P, ids, 'glow') + eye(139, ey, er, P, ids, 'glow') : eyeSt === 'sleep' ? eye(101, ey, er, P, ids, 'sleep') + eye(139, ey, er, P, ids, 'sleep') : eye(101, ey, er, P, ids, 'open', { ry: 1 }) + eye(139, ey, er, P, ids, 'open', { ry: 1 });
      const brow = eagle ? `<path d="M88 ${ey - 12} L112 ${ey - 5} M152 ${ey - 12} L128 ${ey - 5}" stroke="${sp === 'bald_eagle' ? '#d8b04a' : drk(P.base, 0.2)}" stroke-width="6" stroke-linecap="round"/>` : '';
      const extra = (sp === 'golden_eagle' ? `<path d="M84 98 Q120 126 156 98 Q150 124 120 130 Q90 124 84 98Z" fill="${P.nape}" opacity=".9"/>` : '')
        + (sp === 'peregrine_falcon' ? `<path d="M98 88 q-4 22 6 34 M142 88 q4 22 -6 34" stroke="#12161c" stroke-width="7" stroke-linecap="round" fill="none"/>${E(120, 70, 30, 16, P.belly, 'opacity=".0"')}` : '')
        + (isChick ? `<g fill="${P.comb}"><circle cx="106" cy="48" r="9"/><circle cx="120" cy="42" r="10"/><circle cx="134" cy="48" r="9"/></g><ellipse cx="120" cy="116" rx="7" ry="11" fill="${P.comb}"/>` : '')
        + (isParrot ? (o.coat === 'rainbow' ? `<path d="M100 50 q20 -14 40 0" stroke="${P.accent}" stroke-width="6" fill="none" stroke-linecap="round"/>` : `<path d="M110 50 q-4 -16 6 -22 M120 48 q0 -18 8 -24 M130 50 q4 -14 12 -16" stroke="${P.accent}" stroke-width="5" stroke-linecap="round" fill="none"/>`) + (o.breed === 'budgie' ? `<circle cx="84" cy="96" r="4" fill="#2a3a8a"/><circle cx="156" cy="96" r="4" fill="#2a3a8a"/>` : '') + (o.breed === 'macaw' ? `${E(104, 84, 16, 14, '#fff', 'opacity=".95"')}${E(136, 84, 16, 14, '#fff', 'opacity=".95"')}` : '') + (o.breed === 'cockatiel' ? E(86, 92, 8, 8, '#ff8a3a', 'opacity=".9"') + E(154, 92, 8, 8, '#ff8a3a', 'opacity=".9"') : '') : '');
      head = `<g class="mxp-head"><circle cx="120" cy="${hy}" r="${hr}" fill="${headCol === f ? f : headCol}"/>${extra}${brow}${beak}<g class="mxp-eyes">${ey1}</g></g>`;
    }
    return `${tail}<g class="mxp-body">${perch}${feet}${bodyShape}${chest}${wings}</g>${head}`;
  }

  /* ---------- рыбы ---------- */
  function fish(P, o, ids) {
    const f = `url(#${ids.fur})`, finC = P.fin, rnd = rng(31);
    const betta = o.breed === 'betta', clown = o.breed === 'clownfish';
    const body = `<clipPath id="${ids.bc}"><ellipse cx="112" cy="122" rx="62" ry="46"/></clipPath>`;
    let pattern = '';
    if (clown) pattern = `<g clip-path="url(#${ids.bc})"><path d="M96 70 q-10 52 0 104 h16 q-10 -52 0 -104z M138 76 q-8 46 0 92 h14 q-8 -46 0 -92z" fill="#fff"/><path d="M96 70 q-10 52 0 104 M112 70 q-10 52 0 104 M138 76 q-8 46 0 92 M152 76 q-8 46 0 92" stroke="#17141c" stroke-width="3" fill="none"/></g>`;
    if (P.koi) pattern = `<g clip-path="url(#${ids.bc})">${E(88, 108, 24, 18, '#ff6a2a')}${E(132, 138, 20, 16, '#17141c')}${E(112, 96, 16, 10, '#ff6a2a')}${E(150, 112, 12, 10, '#ff6a2a')}</g>`;
    const scales = `<g clip-path="url(#${ids.bc})" fill="none" stroke="${drk(P.base, 0.4)}" stroke-width="1.4" opacity=".32">${Array.from({ length: 22 }, (_, i) => { const x = 66 + (i % 7) * 15 + ((i / 7) | 0) % 2 * 7, y = 100 + ((i / 7) | 0) * 15; return `<path d="M${x} ${y} q8 8 0 16"/>`; }).join('')}</g>`;
    const tailPath = betta ? `<path d="M52 122 C10 70 4 170 20 200 C34 170 40 150 52 122Z" fill="${finC}" opacity=".9"/><path d="M52 122 C20 110 12 140 24 190" stroke="${lit(finC, 0.4)}" stroke-width="2" fill="none"/>`
      : `<path d="M54 122 C26 84 12 92 14 122 C12 152 26 160 54 122Z" fill="${finC}" opacity=".92"/><path d="M50 122 C34 112 24 114 20 122 M50 122 C34 134 24 132 20 124" stroke="${lit(finC, 0.45)}" stroke-width="2" fill="none"/>`;
    return `<g class="mxp-fish"><g class="mxp-tail">${tailPath}</g>
      <path d="M92 80 C110 44 146 52 150 82Z" fill="${finC}" opacity=".95"/>
      <path d="M94 164 C104 188 128 190 140 166Z" fill="${finC}" opacity=".9"/>
      <g class="mxp-body">${E(112, 122, 62, 46, f)}${E(116, 144, 46, 22, `url(#${ids.belly})`, 'opacity=".9"')}${scales}${pattern}
      <path d="M170 106 q10 6 0 18" stroke="${drk(P.base, 0.5)}" stroke-width="2" fill="none" opacity=".5"/>
      <path d="M170 134 q-8 5 -16 0" stroke="#17141c" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>
      <g class="mxp-wing-l"><path d="M108 132 C94 126 84 142 90 156 C104 156 112 146 108 132Z" fill="${finC}" opacity=".95"/></g>
      <g class="mxp-head"><g class="mxp-eyes">${eye(148, 108, 12, P, ids, o.eyes, {})}</g></g></g>
      ${Array.from({ length: 4 }, (_, i) => `<circle class="mxp-bub" style="animation-delay:${(i * 0.9).toFixed(1)}s" cx="${176 + rnd() * 20}" cy="${92 - i * 4}" r="${2.5 + rnd() * 3}" fill="#fff" opacity=".5"/>`).join('')}`;
  }

  /* ---------- материал 100 уровня: серебро / золото / бриллиант ---------- */
  function materialFilter(id, material) {
    const light = (c, x, y) => `<feSpecularLighting in="b" surfaceScale="5" specularConstant="${material === 'DIAMOND' ? 0.9 : 0.55}" specularExponent="${material === 'DIAMOND' ? 30 : 18}" lighting-color="${c}" result="s"><fePointLight x="${x}" y="${y}" z="130">${FX ? `<animate attributeName="x" values="30;210;30" dur="5.5s" repeatCount="indefinite"/><animate attributeName="y" values="20;90;20" dur="5.5s" repeatCount="indefinite"/>` : ''}</fePointLight></feSpecularLighting><feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/>`;
    if (material === 'SILVER') {
      return `<filter id="${id}" x="-6%" y="-6%" width="112%" height="112%" color-interpolation-filters="sRGB"><feColorMatrix in="SourceGraphic" type="matrix" values="0.3 0.59 0.11 0 0.02  0.3 0.59 0.11 0 0.03  0.3 0.59 0.11 0 0.06  0 0 0 1 0" result="g"/><feComponentTransfer in="g" result="g2"><feFuncR type="linear" slope="0.92" intercept="0.0"/><feFuncG type="linear" slope="0.94" intercept="0.0"/><feFuncB type="linear" slope="1" intercept="0.02"/></feComponentTransfer><feGaussianBlur in="SourceAlpha" stdDeviation="2.2" result="b"/>${light('#ffffff', 60, 30)}<feComposite in="g2" in2="s2" operator="arithmetic" k1="0" k2="1" k3="1" k4="0"/></filter>`;
    }
    if (material === 'GOLD') {
      return `<filter id="${id}" x="-6%" y="-6%" width="112%" height="112%" color-interpolation-filters="sRGB"><feColorMatrix in="SourceGraphic" type="matrix" values="0.4 0.78 0.15 0 0.06  0.3 0.6 0.11 0 0.03  0.08 0.17 0.03 0 0  0 0 0 1 0" result="g"/><feComponentTransfer in="g" result="g2"><feFuncR type="linear" slope="0.72" intercept="0"/><feFuncG type="linear" slope="0.72" intercept="0"/></feComponentTransfer><feGaussianBlur in="SourceAlpha" stdDeviation="2.2" result="b"/>${light('#fff4b8', 60, 30)}<feComposite in="g2" in2="s2" operator="arithmetic" k1="0" k2="1" k3="1" k4="0"/></filter>`;
    }
    // прозрачный бриллиант: исходный цвет проглядывает сквозь стекло, грани и блики
    return `<filter id="${id}" x="-6%" y="-6%" width="112%" height="112%" color-interpolation-filters="sRGB"><feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0.18  0 1 0 0 0.18  0 0 1 0 0.2  0 0 0 0.62 0" result="glass"/><feTurbulence type="turbulence" baseFrequency="0.035" numOctaves="1" seed="9" result="t"/><feColorMatrix in="t" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 1 1 0 0" result="h"/><feGaussianBlur in="SourceAlpha" stdDeviation="1.4" result="sa"/><feSpecularLighting in="h" surfaceScale="6" specularConstant="0.8" specularExponent="36" lighting-color="#ffffff" result="facets"><fePointLight x="70" y="30" z="90">${FX ? `<animate attributeName="x" values="20;220;20" dur="6s" repeatCount="indefinite"/>` : ''}</fePointLight></feSpecularLighting><feComposite in="facets" in2="SourceAlpha" operator="in" result="f2"/><feGaussianBlur in="SourceAlpha" stdDeviation="2" result="b"/>${light('#ffffff', 50, 20)}<feMerge><feMergeNode in="glass"/><feMergeNode in="f2"/><feMergeNode in="s2"/></feMerge></filter>`;
  }

  /* ---------- эффекты уровней вокруг питомца (внутри системы координат 240×240) ---------- */
  function sparkles(count, color, seed) {
    const r = rng(seed || 17);
    return Array.from({ length: count }, (_, i) => {
      const x = 30 + r() * 180, y = 30 + r() * 190, s = 3 + r() * 4, d = (r() * 3).toFixed(2);
      return `<path class="mxp-spark" style="animation-delay:${d}s" d="M${x.toFixed(1)} ${(y - s).toFixed(1)} L${(x + s * 0.3).toFixed(1)} ${(y - s * 0.3).toFixed(1)} L${(x + s).toFixed(1)} ${y.toFixed(1)} L${(x + s * 0.3).toFixed(1)} ${(y + s * 0.3).toFixed(1)} L${x.toFixed(1)} ${(y + s).toFixed(1)} L${(x - s * 0.3).toFixed(1)} ${(y + s * 0.3).toFixed(1)} L${(x - s).toFixed(1)} ${y.toFixed(1)} L${(x - s * 0.3).toFixed(1)} ${(y - s * 0.3).toFixed(1)}Z" fill="${color}"/>`;
    }).join('');
  }

  /**
   * Питомец целиком: { defs, body } для вставки в сцену (внутри <svg viewBox="0 0 240 240">).
   * o: { species, breed, coat, level, perks, material, sleeping, glow }
   */
  function petParts(o) {
    const ids = { fur: uid(), belly: uid(), eye: uid(), fuzz: uid(), glow: uid(), hc: uid(), bc: uid(), mat: uid(), aura: uid() };
    const P = palFor(o.species, o.coat);
    const lvl = o.perks ? o.level || 1 : 0;
    const eyes = o.sleeping ? 'sleep' : lvl >= 100 ? 'glow' : 'open';
    const oo = { breed: o.breed, coat: o.coat, eyes };
    const eyeCol = P.iris || '#6a4222';
    let defs = defsCommon(ids, P, eyeCol);
    let art;
    if (o.species === 'fish') art = fish(P, oo, ids);
    else if (['parrot', 'owl', 'golden_eagle', 'bald_eagle', 'peregrine_falcon', 'chicken'].includes(o.species)) art = bird(o.species, P, oo, ids);
    else art = mammal(o.species, P, oo, ids);
    const mat = lvl >= 100 && o.material ? o.material : null;
    if (mat) defs += materialFilter(ids.mat, mat);
    const accent = P.accent || P.stripe || lit(P.base, 0.3);
    let under = '', over = '';
    if (lvl >= 50) {
      defs += `<radialGradient id="${ids.aura}" cx=".5" cy=".55" r=".5"><stop offset="0" stop-color="${lit(accent, 0.3)}" stop-opacity=".75"/><stop offset=".6" stop-color="${accent}" stop-opacity=".25"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient>`;
      under += `<ellipse class="mxp-aura" cx="120" cy="140" rx="120" ry="116" fill="url(#${ids.aura})"/>`;
    }
    if (lvl >= 90 && lvl < 100) under += `<g class="mxp-wings90" opacity=".75"><path d="M64 140 C20 100 14 56 36 40 C46 80 70 100 92 120Z" fill="${lit(accent, 0.55)}"/><path d="M176 140 C220 100 226 56 204 40 C194 80 170 100 148 120Z" fill="${lit(accent, 0.55)}"/></g>`;
    if (lvl >= 20) over += `<g class="mxp-sparks">${sparkles(lvl >= 60 ? 14 : 8, lvl >= 80 ? '#fff6b0' : '#ffffff', 17)}</g>`;
    if (lvl >= 90) over += `<g class="mxp-halo"><ellipse cx="120" cy="18" rx="30" ry="8" fill="none" stroke="#fff3a8" stroke-width="4"/><ellipse cx="120" cy="18" rx="30" ry="8" fill="none" stroke="#fff" stroke-width="1.5" opacity=".7"/></g>`;
    const body = `${under}<g class="mxp-pet ${o.sleeping ? 'sleep' : ''}"${mat ? ` filter="url(#${ids.mat})"` : ''}>${art}</g>${over}`;
    return { defs, body, ids, pal: P };
  }
  A.petParts = petParts;
  /** Самостоятельный SVG (превью в списках, выбор вида в «Получить яйцо»). */
  A.petSvg = function (o, cls) {
    const p = petParts(o);
    return `<svg class="${cls || 'mxp-thumb-svg'}" viewBox="0 0 240 240" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>${p.defs}</defs>${p.body}</svg>`;
  };

  /* ---------- яйцо: пятнистое разноцветное ---------- */
  const EGGS = [
    { base: '#f6e7c8', spots: ['#e8607a', '#4aa8e8', '#f2b83a', '#6ccf7a', '#a06ae8'] },
    { base: '#d8f0e6', spots: ['#ff7a5c', '#3d7bff', '#ffd23f', '#b06ae8', '#2fbf8f'] },
    { base: '#fbe0ee', spots: ['#9a6ae8', '#2fc6c0', '#ffb02e', '#ff5a8a', '#5a8aff'] },
    { base: '#e0ecfb', spots: ['#ff6a8a', '#ffc933', '#34c78f', '#8a5ae8', '#ff8a3c'] },
    { base: '#fff0c2', spots: ['#e5383b', '#3d9bff', '#7cd35a', '#c06ae8', '#ff8aa8'] },
    { base: '#e9e0f6', spots: ['#ffb02e', '#ff5a6a', '#2fb8e8', '#5acf7a', '#d06ae8'] },
  ];
  A.EGG_COUNT = EGGS.length;
  /** crack: 0..1 — насколько скорлупа уже треснула (перед вылуплением). */
  A.eggSvg = function (skin, crack, cls) {
    const e = EGGS[((skin || 0) % EGGS.length + EGGS.length) % EGGS.length]; const id = uid(), r = rng(100 + (skin || 0) * 13);
    let spots = '';
    for (let i = 0; i < 22; i++) { const x = 22 + r() * 76, y = 18 + r() * 124, rr = 3 + r() * 7; spots += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${rr.toFixed(1)}" ry="${(rr * (0.7 + r() * 0.5)).toFixed(1)}" fill="${e.spots[(r() * e.spots.length) | 0]}" opacity=".92" transform="rotate(${(r() * 180) | 0} ${x.toFixed(1)} ${y.toFixed(1)})"/>`; }
    const cr = crack > 0 ? `<path d="M40 54 l10 12 l-8 10 l12 12 l-6 10" fill="none" stroke="#3a2a1a" stroke-width="2.2" stroke-linejoin="round" opacity="${Math.min(1, crack)}"/>${crack > 0.6 ? '<path d="M78 74 l-10 10 l8 8" fill="none" stroke="#3a2a1a" stroke-width="2" opacity=".9"/>' : ''}` : '';
    return `<svg class="${cls || 'mxp-egg-svg'}" viewBox="0 0 120 160" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><clipPath id="${id}c"><path d="M60 8 C92 8 106 62 106 98 C106 130 86 152 60 152 C34 152 14 130 14 98 C14 62 28 8 60 8Z"/></clipPath><radialGradient id="${id}g" cx=".36" cy=".28" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".8"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></radialGradient></defs>
      <path d="M60 8 C92 8 106 62 106 98 C106 130 86 152 60 152 C34 152 14 130 14 98 C14 62 28 8 60 8Z" fill="${e.base}"/><g clip-path="url(#${id}c)">${spots}</g>
      <path d="M60 8 C92 8 106 62 106 98 C106 130 86 152 60 152 C34 152 14 130 14 98 C14 62 28 8 60 8Z" fill="url(#${id}g)"/>${cr}</svg>`;
  };

  /* ---------- могила R.I.P ---------- */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  A.esc = esc;
  A.graveParts = function (name, born, died) {
    const id = uid();
    const nm = String(name || '');
    const nfs = nm.length > 14 ? 11 : nm.length > 9 ? 13 : 16;
    const defs = `<linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b9bfc9"/><stop offset=".5" stop-color="#8d94a0"/><stop offset="1" stop-color="#5f6672"/></linearGradient><filter id="${id}f"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .5 0" result="m"/><feComposite in="m" in2="SourceGraphic" operator="in" result="g"/><feBlend in="SourceGraphic" in2="g" mode="multiply"/></filter>`;
    const body = `<g class="mxp-grave">
      ${E(120, 226, 78, 12, '#1a1f14', 'opacity=".5"')}
      ${E(120, 218, 70, 16, '#3a4a2c')}${E(120, 214, 60, 11, '#4d6238')}
      <g filter="url(#${id}f)"><path d="M70 214 V98 a50 50 0 0 1 100 0 V214 Z" fill="url(#${id}s)"/></g>
      <path d="M78 206 V100 a42 42 0 0 1 84 0 V206 Z" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="2"/>
      <text x="120" y="92" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-weight="700" font-size="26" letter-spacing="3" fill="#2d323b" stroke="#d7dce4" stroke-width=".6" stroke-opacity=".5">R.I.P</text>
      <text x="120" y="122" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-weight="700" font-size="${nfs}" fill="#2d323b" textLength="${Math.min(84, Math.max(30, nm.length * nfs * 0.62))}" lengthAdjust="spacingAndGlyphs">${esc(nm)}</text>
      <path d="M92 134 h56" stroke="#2d323b" stroke-width="1.4" opacity=".55"/>
      <text x="120" y="156" text-anchor="middle" font-family="Georgia,serif" font-size="11" fill="#2d323b">✦ ${esc(born)}</text>
      <text x="120" y="174" text-anchor="middle" font-family="Georgia,serif" font-size="11" fill="#2d323b">† ${esc(died)}</text>
      <g class="mxp-candle"><rect x="170" y="204" width="9" height="16" rx="2" fill="#f4efe4"/><ellipse class="mxp-flame" cx="174.5" cy="199" rx="3.4" ry="6" fill="#ffb02e"/><ellipse cx="174.5" cy="200" rx="1.6" ry="3.4" fill="#fff3b0"/></g>
      <g><path d="M62 218 q-8 -14 0 -22 q8 8 0 22z" fill="#6ac87a"/><circle cx="60" cy="194" r="5" fill="#ff7aa0"/><circle cx="52" cy="200" r="4" fill="#ffd23f"/><circle cx="68" cy="199" r="4" fill="#fff"/></g>
    </g>`;
    return { defs, body };
  };
})(typeof window !== 'undefined' ? window : globalThis);
