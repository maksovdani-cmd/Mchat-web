/* ============================================================
   Mchat — питомцы: сцена, карточка питомца (владелец / гость), корм и вода, «Получить яйцо», «Промокод», слоты, письма.
   Подключается ПОСЛЕ mchat-pets-art.js и mchat-pets-scene.js. Весь обмен с сервером — /api/pets/*.
   Язык: русский и английский (остальные языки показывают английский).
   ============================================================ */
(function () {
  'use strict';
  const Art = window.MxPetArt;
  if (!Art || !Art.bgSvg) { console.warn('mchat-pets: нет графики'); return; }

  /* ---------- утилиты ---------- */
  const esc = Art.esc;
  const $ = (s, r) => (r || document).querySelector(s);
  const lang = () => (window.I18N && window.I18N.lang) || 'ru';
  const T = (ru, en) => (lang() === 'ru' ? ru : en);
  const toast = (m) => { try { if (window.showToast) window.showToast(m); } catch (e) { /* noop */ } };
  const el = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const pad = (n) => String(n).padStart(2, '0');
  const fmtDate = (iso) => { try { return new Date(iso).toLocaleDateString((window.I18N && I18N.locale && I18N.locale()) || 'ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' }); } catch (e) { return String(iso || '').slice(0, 10); } };
  const fmtLeft = (ms) => { ms = Math.max(0, ms); const s = Math.ceil(ms / 1000); return pad(Math.floor(s / 60)) + ':' + pad(s % 60); };
  const hours = (sec) => Math.max(0, Math.floor(sec / 3600));
  const vibrate = (n) => { try { navigator.vibrate && navigator.vibrate(n); } catch (e) { /* noop */ } };
  const isAdmin = () => { try { return typeof currentUser !== 'undefined' && currentUser && currentUser.role === 'ADMIN'; } catch (e) { return false; } };
  const ICON = {
    paw: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><ellipse cx="12" cy="16.4" rx="4.6" ry="3.8"/><ellipse cx="5.6" cy="11" rx="2" ry="2.7"/><ellipse cx="9.4" cy="6.4" rx="2" ry="2.7"/><ellipse cx="14.6" cy="6.4" rx="2" ry="2.7"/><ellipse cx="18.4" cy="11" rx="2" ry="2.7"/></svg>',
    close: '<svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    star: '<svg width="18" height="18" viewBox="0 0 24 24" fill="#ffc933"><path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.3 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z"/></svg>',
    heart: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-8-5.2-8-11a4.6 4.6 0 018-3 4.6 4.6 0 018 3c0 5.8-8 11-8 11z"/></svg>',
    food: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M5 11h14l-1.5 8a2 2 0 01-2 1.6h-7a2 2 0 01-2-1.6z"/><path d="M8 11c0-3 1.6-5 4-5s4 2 4 5"/></svg>',
    water: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M12 3s6 6.4 6 11a6 6 0 01-12 0c0-4.6 6-11 6-11z"/></svg>',
    sleep: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/></svg>',
    slots: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/></svg>',
    more: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>',
    egg: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M12 3c3.4 0 6 5.2 6 9.6A6 6 0 0112 19a6 6 0 01-6-6.4C6 8.2 8.6 3 12 3z"/></svg>',
    mail: '<svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3 7l9 6.5L21 7"/></svg>',
    coin: '<svg width="16" height="16" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#ffc933"/><circle cx="12" cy="12" r="7.4" fill="none" stroke="#c98a10" stroke-width="1.6"/><text x="12" y="16.2" text-anchor="middle" font-family="Inter,Arial" font-weight="800" font-size="11" fill="#9a6508">M</text></svg>',
    lock: '<svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>',
  };

  /* ---------- тексты ошибок ---------- */
  const ERR = {
    unauthorized: ['Сессия истекла. Войди снова', 'Session expired. Please sign in again'],
    rate_limited: ['Слишком много попыток. Подожди немного', 'Too many attempts. Please wait a bit'],
    no_free_slot: ['Нет свободного слота. Открой новый в «Питомцах» или освободи место', 'No free slot. Unlock one in “Pets” or free a place'],
    not_enough_mcoins: ['Не хватает Mcoins', 'Not enough Mcoins'],
    coat_locked: ['Этот окрас открывается промокодом', 'This coat is unlocked by a promo code'],
    bad_pet_name: ['Имя: 1–20 символов (буквы, цифры, пробел, дефис)', 'Name: 1–20 characters (letters, digits, space, hyphen)'],
    bad_species: ['Такого вида нет', 'No such species'], bad_coat: ['Такого окраса нет', 'No such coat'],
    already_fed_today: ['Корм на сегодня уже насыпан', 'Today’s food is already served'], already_watered_today: ['Воду на сегодня уже налили', 'Today’s water is already poured'],
    pet_hibernating: ['Питомец в спячке — разбуди его', 'Your pet is hibernating — wake it up first'], pet_dead: ['Питомец умер', 'The pet has died'], pet_egg: ['Это ещё яйцо', 'It is still an egg'],
    egg_not_ready: ['Яйцо ещё не снесено', 'The egg is not ready yet'], not_star: ['Сначала сделай питомца звёздочкой', 'Make this pet the star first'],
    egg_cant_be_star: ['Яйцо станет звёздочкой после вылупления', 'An egg can be the star only after hatching'],
    paid_pets_only: ['Это доступно платным питомцам', 'Available for paid pets only'], level_too_low: ['Уровень пока маленький', 'Level is too low'],
    promo_not_found: ['Такого промокода нет', 'Promo code not found'], promo_used_up: ['Промокод уже использован 3 раза', 'This code has already been used 3 times'],
    promo_already_used: ['Ты уже активировал этот промокод', 'You have already activated this code'], promo_needs_pet: ['Для этого кода нужен живой питомец со звёздочкой', 'This code needs a living star pet'],
    promo_no_effect: ['У питомца уже такой или выше уровень', 'The pet is already at this level or higher'], slots_maxed: ['Все 16 слотов уже открыты', 'All 16 slots are unlocked'],
    pet_alive: ['Убрать можно только могилу', 'Only a grave can be removed'], try_again: ['Попробуй ещё раз', 'Please try again'], forbidden: ['Только для администратора', 'Admins only'],
  };
  const errText = (e) => { const m = ERR[e && e.code]; return m ? T(m[0], m[1]) : T('Не получилось. Попробуй ещё раз', 'Something went wrong. Try again'); };

  async function api(path, opts) {
    opts = opts || {};
    const res = await fetch('/api/pets' + path, { method: opts.method || 'GET', credentials: 'same-origin', headers: opts.body ? { 'Content-Type': 'application/json' } : undefined, body: opts.body ? JSON.stringify(opts.body) : undefined });
    let d = null; try { d = await res.json(); } catch (e) { /* пусто */ }
    if (!res.ok) { const err = new Error((d && d.error) || 'http_' + res.status); err.code = d && d.error; err.status = res.status; throw err; }
    return d;
  }

  /* ---------- состояние ---------- */
  const S = { me: null, curId: null, guest: null, mode: null, timer: null, poll: 0 };
  const catOf = (id) => (S.me && S.me.catalog.find((c) => c.id === id)) || null;
  const specName = (id) => { const c = catOf(id); if (c) return T(c.ru, c.en); const k = ({ cat: ['Кошка', 'Cat'], dog: ['Собака', 'Dog'], parrot: ['Попугай', 'Parrot'], fish: ['Рыба', 'Fish'], brown_bear: ['Бурый медведь', 'Brown bear'], polar_bear: ['Белый медведь', 'Polar bear'], owl: ['Сова', 'Owl'], golden_eagle: ['Беркут', 'Golden eagle'], bald_eagle: ['Белоголовый орёл', 'Bald eagle'], peregrine_falcon: ['Сапсан', 'Peregrine falcon'], wolf: ['Волк', 'Wolf'], tiger: ['Тигр', 'Tiger'], lion: ['Лев', 'Lion'], leopard: ['Леопард', 'Leopard'], jaguar: ['Ягуар', 'Jaguar'], snow_leopard: ['Снежный барс', 'Snow leopard'], chicken: ['Курица', 'Chicken'] })[id]; return k ? T(k[0], k[1]) : id; };
  const BG_OF = { cat: 'yard', dog: 'yard', parrot: 'tropic', fish: 'water', brown_bear: 'forest', polar_bear: 'arctic', owl: 'nightwood', golden_eagle: 'mountains', bald_eagle: 'lake', peregrine_falcon: 'canyon', wolf: 'taiga', tiger: 'jungle', lion: 'savanna', leopard: 'rocks', jaguar: 'rainforest', snow_leopard: 'snowpeaks', chicken: 'farm' };
  const bgOf = (sp) => (catOf(sp) && catOf(sp).bg) || BG_OF[sp] || 'yard';
  async function loadMe() { S.me = await api('/me'); S.me.pets.forEach((p) => { p._at = Date.now(); }); return S.me; }
  const curPet = () => (S.me && S.me.pets.find((p) => p.id === S.curId)) || null;

  /* ---------- время суток и погода ---------- */
  function phaseOf(d) { const h = d.getHours() + d.getMinutes() / 60; return h >= 5 && h < 8 ? 'dawn' : h >= 8 && h < 17 ? 'day' : h >= 17 && h < 20.5 ? 'eve' : 'night'; }
  function weatherFor(seed, d, biome, dead) {
    if (dead) return 'rain';
    if (biome === 'water') return 'clear';
    const n = hash(seed + ':' + Math.floor(d.getTime() / (6 * 3600e3))) % 10;
    let w = n < 5 ? 'clear' : n < 7 ? 'cloudy' : n < 9 ? 'rain' : 'fog';
    if (Art.biomeSnowy(biome) && w === 'rain') w = 'snow';
    return w;
  }
  function skyHtml(phase, weather, dead, d) {
    const r = (i) => (hash('s' + i) % 1000) / 1000;
    const h = d.getHours() + d.getMinutes() / 60;
    let celest = '';
    if (!dead && weather !== 'rain') {
      if (phase === 'night') {
        const p = ((h + 24 - 19) % 24) / 11; // луна идёт дугой с 19:00 до 06:00
        celest = `<div class="mxp-moon" style="left:${(12 + Math.min(1, p) * 70).toFixed(0)}%;top:${(10 + 22 * (1 - Math.sin(Math.PI * Math.min(1, p)))).toFixed(0)}%"></div>` + Array.from({ length: 26 }, (_, i) => `<i class="mxp-star" style="left:${(r(i) * 100).toFixed(0)}%;top:${(r(i + 40) * 42).toFixed(0)}%;animation-delay:${(r(i + 80) * 3).toFixed(1)}s"></i>`).join('');
      } else {
        const p = Math.min(1, Math.max(0, (h - 5.5) / 14));
        celest = `<div class="mxp-sun" style="left:${(10 + p * 76).toFixed(0)}%;top:${(8 + 26 * (1 - Math.sin(Math.PI * p))).toFixed(0)}%"></div>`;
      }
    }
    const nClouds = dead ? 6 : weather === 'rain' ? 5 : weather === 'cloudy' ? 4 : weather === 'snow' ? 4 : weather === 'fog' ? 3 : 2;
    const clouds = Array.from({ length: nClouds }, (_, i) => `<div class="mxp-cloud" style="top:${(6 + r(i + 7) * 26).toFixed(0)}%;--s:${(0.7 + r(i + 3) * 0.8).toFixed(2)};animation-duration:${(60 + r(i + 5) * 70).toFixed(0)}s;animation-delay:-${(r(i + 9) * 80).toFixed(0)}s"></div>`).join('');
    return `<div class="mxp-celest">${celest}</div><div class="mxp-clouds">${clouds}</div>`;
  }
  function wxHtml(weather, phase, dead) {
    if (weather === 'rain') return `<div class="mxp-rain">${Array.from({ length: 46 }, (_, i) => `<i style="left:${(hash('r' + i) % 100)}%;animation-delay:-${((hash('d' + i) % 100) / 60).toFixed(2)}s;animation-duration:${(0.55 + (hash('t' + i) % 40) / 100).toFixed(2)}s"></i>`).join('')}</div>${dead ? '<div class="mxp-lightning"></div>' : ''}`;
    if (weather === 'snow') return `<div class="mxp-snow">${Array.from({ length: 34 }, (_, i) => `<i style="left:${(hash('n' + i) % 100)}%;animation-delay:-${((hash('m' + i) % 100) / 12).toFixed(1)}s;animation-duration:${(5 + (hash('q' + i) % 50) / 10).toFixed(1)}s;width:${3 + (hash('w' + i) % 4)}px;height:${3 + (hash('w' + i) % 4)}px"></i>`).join('')}</div>`;
    if (weather === 'fog') return '<div class="mxp-fog"></div>';
    if (phase === 'night') return `<div class="mxp-flies">${Array.from({ length: 9 }, (_, i) => `<i style="left:${5 + (hash('f' + i) % 90)}%;top:${48 + (hash('g' + i) % 40)}%;animation-delay:-${((hash('h' + i) % 100) / 12).toFixed(1)}s"></i>`).join('')}</div>`;
    return '';
  }

  /* ---------- сцена ---------- */
  const lvlOf = (p) => (p && p.perks ? p.level : 0);
  /**
   * Собирает всю сцену питомца. ctx: { owner, now }
   * Питомец / яйцо / могила + уникальный фон вида + домик + миски + эффекты уровней + время суток и погода.
   */
  function sceneHtml(p, ctx) {
    const now = ctx.now || new Date();
    const dead = p.status === 'DEAD', egg = p.status === 'EGG', sleep = p.status === 'HIBERNATING';
    const biome = bgOf(p.species);
    const phase = phaseOf(now), weather = weatherFor(p.id || p.name + p.species, now, biome, dead);
    const lvl = lvlOf(p);
    const owner = !!ctx.owner;
    const cap = p.bowlCapSec || 48 * 3600;
    const mid = [];
    let defs = '';
    // домик (для яйца не рисуем)
    if (!egg) {
      const h = Art.houseSvg({ species: p.species, lvl, name: p.name, heart: owner && lvl >= 10, glow: p.glowColor });
      defs += h.defs; mid.push(h.body);
      if (p.species !== 'fish') mid.push(Art.bowlsSvg({ species: p.species, big: lvl >= 30, foodPct: owner ? Math.min(1, (p.foodSec || 0) / cap) : 0.6, waterPct: owner ? Math.min(1, (p.waterSec || 0) / cap) : 0.6 }));
    }
    if (egg) {
      mid.push(`<g class="mxp-nest"><ellipse cx="180" cy="372" rx="78" ry="20" fill="#a8814f"/><ellipse cx="180" cy="366" rx="68" ry="15" fill="#c9a56a"/>${Array.from({ length: 16 }, (_, i) => `<path d="M${110 + i * 9} ${368 + (i % 3)} l${i % 2 ? 9 : -8} -10" stroke="#8a6a3a" stroke-width="3" stroke-linecap="round"/>`).join('')}</g>`);
      mid.push(`<g transform="translate(128 212)" data-act="pet"><g class="mxp-egg">${Art.eggSvg(p.eggSkin || 0, p._crack || 0).replace('<svg ', '<svg x="0" y="0" width="104" height="139" ')}</g></g>`);
    } else if (dead) {
      const g = Art.graveParts(p.name, fmtDate(p.bornAt), fmtDate(p.diedAt));
      defs += g.defs; mid.push(`<g transform="translate(40 156)"><svg width="240" height="240" viewBox="0 0 240 240" overflow="visible">${g.body}</svg></g>`);
    } else {
      const parts = Art.petParts({ species: p.species, breed: p.breed, coat: p.coat, level: p.level, perks: p.perks, material: p.material, sleeping: sleep });
      defs += parts.defs;
      const fish = p.species === 'fish';
      mid.push(`<g class="mxp-petwrap ${lvl >= 40 ? 'l40' : ''} ${fish ? 'isfish' : ''}" data-act="pet" transform="translate(${fish ? 52 : 46} ${fish ? 128 : 150})"><svg width="240" height="240" viewBox="0 0 240 240" overflow="visible">${parts.body}</svg></g>`);
    }
    const bg = biome === 'water' ? '' : skyHtml(phase, weather, dead, now);
    const zzz = sleep ? '<div class="mxp-zzz"><b>Z</b><b>z</b><b>z</b></div>' : '';
    const glow = lvl >= 60 && p.glowColor ? `<div class="mxp-tint" style="background:radial-gradient(circle at 78% 78%,${p.glowColor}66,transparent 60%)"></div>` : '';
    return `<div class="mxp-scene t-${phase} w-${weather} b-${biome} ${dead ? 'dead' : ''} ${sleep ? 'sleeping' : ''} ${egg ? 'isegg' : ''}" data-phase="${phase}">
      <div class="mxp-sky"></div>${bg}${Art.bgSvg(biome)}
      <svg class="mxp-mid" viewBox="0 0 360 440" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg"><defs>${defs}</defs>${mid.join('')}</svg>
      ${wxHtml(weather, phase, dead)}${glow}${zzz}<div class="mxp-fx"></div></div>`;
  }

  /* ---------- уровень и опыт (полоса как на референсе) ---------- */
  function perkRate(p) { return (12 + p.level * 1.5) * (p.perks && p.level >= 50 ? 1.25 : 1); }
  function liveXp(p) {
    let level = p.level, xp = p.xp;
    if (p.status === 'ALIVE' && p._at) {
      let rem = Math.min((Date.now() - p._at) / 1000, p.foodSec || 0, p.waterSec || 0), g = 0;
      const q = Object.assign({}, p);
      while (rem > 0 && level < 100 && g++ < 50) { q.level = level; const rate = perkRate(q) / 3600, need = 50 * level - xp, t = need / rate; if (t <= rem) { rem -= t; level++; xp = 0; } else { xp += rem * rate; rem = 0; } }
    }
    return { level, xp: Math.floor(xp), need: level >= 100 ? 0 : 50 * level };
  }
  function lvlPillHtml(p) {
    if (p.status === 'EGG') return `<div class="mxp-lvl egg"><div class="mxp-lvl-t">${ICON.egg.replace('width="22" height="22"', 'width="18" height="18"')}<span>${T('Яйцо', 'Egg')}</span></div><div class="mxp-bar"><i class="mxp-egg-bar"></i></div><div class="mxp-lvl-s mxp-egg-left">…</div></div>`;
    const L = liveXp(p), pct = L.level >= 100 ? 100 : Math.min(100, (L.xp / L.need) * 100);
    return `<div class="mxp-lvl ${p.status === 'DEAD' ? 'dead' : ''}"><div class="mxp-lvl-t">${ICON.star}<span class="mxp-lv-n">${T('Уровень', 'Level')} ${L.level}</span></div><div class="mxp-bar"><i class="mxp-xp-bar" style="width:${pct}%"></i></div><div class="mxp-lvl-s mxp-xp-t">${L.level >= 100 ? 'MAX' : L.xp + ' / ' + L.need + ' XP'}</div></div>`;
  }

  /* ---------- карточка «Питомец» ---------- */
  function closeCard() {
    const o = $('#mxp-overlay'); if (o) o.remove();
    clearInterval(S.timer); S.timer = null; S.mode = null; S.guest = null;
    document.body.classList.remove('mxp-open');
  }
  function openShell() {
    closeCard();
    const o = el(`<div class="mxp-overlay" id="mxp-overlay"><div class="mxp-card" id="mxp-card"></div></div>`);
    o.addEventListener('mousedown', (e) => { if (e.target === o) closeCard(); });
    document.body.appendChild(o); document.body.classList.add('mxp-open');
    return $('#mxp-card');
  }
  function headerHtml(owner) {
    const coins = owner && S.me ? `<button class="mxp-chip" data-act="coins" title="Mcoins">${ICON.coin}<b>${S.me.coins}</b></button>` : '<span style="width:44px"></span>';
    const mail = owner && S.me && S.me.unreadLetters ? `<button class="mxp-iconbtn mxp-mail" data-act="letters">${ICON.mail}<i>${S.me.unreadLetters}</i></button>` : owner ? `<button class="mxp-iconbtn" data-act="letters">${ICON.mail}</button>` : '';
    return `<div class="mxp-top"><div class="mxp-left">${coins}${mail}</div><div class="mxp-title"><span class="mxp-pawico">${ICON.paw}</span>${T('Питомец', 'Pet')}</div><button class="mxp-x" data-act="close" aria-label="Close">${ICON.close}</button></div>`;
  }
  function footerMsg(p, owner) {
    if (!owner) return p.status === 'DEAD' ? T('Питомец покинул этот мир…', 'This pet has passed away…') : `${esc(p.name)} · ${esc(specName(p.species))}`;
    if (p.status === 'EGG') return T('Яйцо греется в инкубаторе…', 'The egg is warming up…');
    if (p.status === 'DEAD') return T(`${esc(p.name)} не дождался тебя…`, `${esc(p.name)} could not wait for you…`);
    if (p.status === 'HIBERNATING') return T('Питомец спит. Разбуди его, когда вернёшься', 'Your pet is sleeping. Wake it when you are back');
    if (p.hungerSince) { const left = Math.max(0, 72 - (Date.now() - new Date(p.hungerSince).getTime()) / 3600e3); return T(`Миска пуста! Покорми ${esc(p.name)} — осталось ≈ ${Math.ceil(left)} ч`, `The bowl is empty! Feed ${esc(p.name)} — about ${Math.ceil(left)} h left`); }
    return T('Твой питомец всегда с тобой!', 'Your pet is always with you!');
  }
  function actionsHtml(p) {
    if (p.status === 'EGG') return `<div class="mxp-actions one"><button class="mxp-act" data-act="slots">${ICON.slots}<span>${T('Питомцы', 'Pets')}</span></button><button class="mxp-act" data-act="neweggflow">${ICON.egg}<span>${T('Новое яйцо', 'New egg')}</span></button></div>`;
    if (p.status === 'DEAD') return `<div class="mxp-actions"><button class="mxp-act" data-act="bury">${ICON.close}<span>${T('Убрать могилу', 'Remove grave')}</span></button><button class="mxp-act" data-act="neweggflow">${ICON.egg}<span>${T('Новый питомец', 'New pet')}</span></button><button class="mxp-act" data-act="slots">${ICON.slots}<span>${T('Питомцы', 'Pets')}</span></button></div>`;
    const sp = S.me && S.me.pets.find((x) => x.isStar);
    let star = '';
    if (!p.isStar) star = `<button class="mxp-starbtn" data-act="star">${ICON.star}<span>${T('Сделать звёздочкой', 'Make star pet')}</span></button>`;
    const chick = p.species === 'chicken' && p.status === 'ALIVE' ? `<button class="mxp-act ${p.eggReady ? 'hot' : ''}" data-act="lay">${ICON.egg}<span>${p.eggReady ? T('Забрать яйцо', 'Take egg') : T('Яйцо', 'Egg')}</span></button>` : '';
    if (!p.isStar) return star + `<div class="mxp-actions"><button class="mxp-act" data-act="slots">${ICON.slots}<span>${T('Питомцы', 'Pets')}</span></button><button class="mxp-act" data-act="more">${ICON.more}<span>${T('Ещё', 'More')}</span></button></div>`;
    const sleeping = p.status === 'HIBERNATING';
    return `<div class="mxp-actions">
      <button class="mxp-act ${p.foodReady ? 'hot' : ''}" data-act="food" ${sleeping ? 'disabled' : ''}>${ICON.food}<span>${T('Корм', 'Food')}</span></button>
      <button class="mxp-act ${p.waterReady ? 'hot' : ''}" data-act="water" ${sleeping ? 'disabled' : ''}>${ICON.water}<span>${T('Вода', 'Water')}</span></button>
      <button class="mxp-act ${sleeping ? 'on' : ''}" data-act="hib">${ICON.sleep}<span>${sleeping ? T('Разбудить', 'Wake') : T('Спячка', 'Sleep')}</span></button>
      ${chick}
      <button class="mxp-act" data-act="slots">${ICON.slots}<span>${T('Питомцы', 'Pets')}</span></button>
      <button class="mxp-act" data-act="more">${ICON.more}<span>${T('Ещё', 'More')}</span></button></div>`;
  }
  function chipsHtml(p) {
    if (p.status !== 'ALIVE') return '';
    const cap = p.bowlCapSec || 1;
    return `<div class="mxp-chips"><span title="${T('Корм', 'Food')}">${ICON.food.replace('width="22" height="22"', 'width="14" height="14"')}${hours(p.foodSec)} ${T('ч', 'h')}</span><span title="${T('Вода', 'Water')}">${ICON.water.replace('width="22" height="22"', 'width="14" height="14"')}${hours(p.waterSec)} ${T('ч', 'h')}</span><span>${p.xpPerHour} XP/${T('ч', 'h')}</span></div>`;
  }

  function renderOwner() {
    const card = $('#mxp-card'); if (!card) return;
    const p = curPet();
    if (!p) { renderEmptyOwner(card); return; }
    const lvl = lvlOf(p);
    card.className = 'mxp-card ' + (lvl >= 80 ? 'l80' : '') + (lvl >= 100 ? ' l100' : '');
    card.innerHTML = `${headerHtml(true)}<div class="mxp-stage" id="mxp-stage">${sceneHtml(p, { owner: true })}${lvlPillHtml(p)}<div class="mxp-packlayer" id="mxp-packlayer"></div></div>
      <div class="mxp-foot"><div class="mxp-pill"><span class="mxp-pill-t">${footerMsg(p, true)}</span><span class="mxp-pill-h">${ICON.heart}</span></div>${chipsHtml(p)}</div>${actionsHtml(p)}`;
    bindCard(card, true);
  }
  function renderEmptyOwner(card) {
    card.className = 'mxp-card';
    card.innerHTML = `${headerHtml(true)}<div class="mxp-empty"><div class="mxp-empty-egg">${Art.eggSvg(0, 0)}</div><h3>${T('У тебя пока нет питомца', 'You have no pet yet')}</h3><p>${T('Выбери яйцо, дай питомцу имя — через 5 минут он вылупится.', 'Pick an egg, name your pet — it hatches in 5 minutes.')}</p><button class="mxp-primary" data-act="neweggflow">${T('Получить яйцо', 'Get an egg')}</button></div>`;
    bindCard(card, true);
  }
  function renderGuest() {
    const card = $('#mxp-card'); if (!card) return;
    const p = S.guest;
    if (!p) { card.className = 'mxp-card'; card.innerHTML = `${headerHtml(false)}<div class="mxp-empty"><div class="mxp-empty-egg dim">${Art.eggSvg(3, 0)}</div><h3>${T('Питомца пока нет', 'No pet yet')}</h3><p>${T('У этого пользователя ещё нет питомца со звёздочкой.', 'This user has no star pet yet.')}</p></div>`; bindCard(card, false); return; }
    p.id = p.id || 'g:' + p.name + p.species;
    const lvl = lvlOf(p);
    card.className = 'mxp-card ' + (lvl >= 80 ? 'l80' : '') + (lvl >= 100 ? ' l100' : '');
    card.innerHTML = `${headerHtml(false)}<div class="mxp-stage" id="mxp-stage">${sceneHtml(p, { owner: false })}${lvlPillHtml(p)}</div><div class="mxp-foot"><div class="mxp-pill"><span class="mxp-pill-t">${footerMsg(p, false)}</span><span class="mxp-pill-h">${ICON.heart}</span></div></div>`;
    bindCard(card, false);
    if (lvl >= 70 && p.status !== 'DEAD' && p.status !== 'EGG') setTimeout(() => burst($('#mxp-stage'), true), 450); // особый эффект при визите гостя
  }

  /* тап по питомцу + эффекты */
  function burst(stage, special) {
    const fx = stage && $('.mxp-fx', stage); if (!fx) return;
    const n = special ? 16 : 7;
    for (let i = 0; i < n; i++) {
      const b = document.createElement('i'); b.className = special && i % 2 ? 'mxp-conf' : 'mxp-hrt';
      b.style.left = 28 + Math.random() * 40 + '%'; b.style.setProperty('--dx', (Math.random() * 120 - 60).toFixed(0) + 'px'); b.style.animationDelay = (Math.random() * 0.25).toFixed(2) + 's';
      if (special && i % 2) b.style.background = ['#ffd23f', '#ff6a96', '#6ac8ff', '#7cf05a', '#c06ae8'][i % 5];
      fx.appendChild(b); setTimeout(() => b.remove(), 1700);
    }
    if (special) { const r = document.createElement('i'); r.className = 'mxp-ring'; fx.appendChild(r); setTimeout(() => r.remove(), 1200); }
  }
  function tapPet(stage, p) {
    const w = $('.mxp-petwrap', stage) || $('.mxp-egg', stage); if (!w) return;
    w.classList.remove('react'); void w.getBoundingClientRect(); w.classList.add('react'); setTimeout(() => w.classList.remove('react'), 700);
    burst(stage, lvlOf(p) >= 70); vibrate(12);
  }

  function bindCard(card, owner) {
    card.onclick = async (e) => {
      const t = e.target.closest('[data-act]'); if (!t || t.disabled) return;
      const act = t.dataset.act, p = owner ? curPet() : S.guest;
      try {
        if (act === 'close') return closeCard();
        if (act === 'pet') return tapPet($('#mxp-stage'), p);
        if (!owner) return;
        if (act === 'food' || act === 'water') return startPack(act, p);
        if (act === 'hib') { const r = await api('/' + p.id + '/hibernate', { method: 'POST', body: { on: p.status !== 'HIBERNATING' } }); await loadMe(); S.curId = r.pet.id; toast(r.pet.status === 'HIBERNATING' ? T('Питомец уснул. Еда и опыт на паузе', 'Pet is hibernating. Food and XP are paused') : T('Питомец проснулся!', 'Pet is awake!')); return renderOwner(); }
        if (act === 'star') { await api('/' + p.id + '/star', { method: 'POST' }); await loadMe(); toast(T('Теперь это твоя звёздочка ★', 'This is your star pet now ★')); return renderOwner(); }
        if (act === 'lay') { if (!p.eggReady) return toast(T('Курица снесёт яйцо раз в 24 часа', 'The chicken lays an egg every 24 hours')); const r = await api('/' + p.id + '/collect-egg', { method: 'POST' }); await loadMe(); toast(r.golden ? T(`✨ Золотое яйцо! +${r.coins} Mcoins`, `✨ Golden egg! +${r.coins} Mcoins`) : T(`🥚 Обычное яйцо: +${r.xp} XP`, `🥚 Regular egg: +${r.xp} XP`)); return renderOwner(); }
        if (act === 'slots') return openSlots();
        if (act === 'more') return openMore();
        if (act === 'heart') return openHeart(p);
        if (act === 'letters') return openLetters();
        if (act === 'coins') return toast(T('Mcoins нужны для новых видов и слотов', 'Mcoins buy new species and slots'));
        if (act === 'neweggflow') return openEgg();
        if (act === 'bury') { if (!confirm(T('Убрать могилу? Это освободит место.', 'Remove the grave? This frees the slot.'))) return; await api('/' + p.id, { method: 'DELETE' }); await loadMe(); S.curId = (S.me.pets.find((x) => x.isStar) || S.me.pets[0] || {}).id || null; return renderOwner(); }
      } catch (er) { toast(errText(er)); }
    };
    // сердечко и тап по питомцу — внутри SVG
    const st = $('#mxp-stage', card);
    if (st) st.addEventListener('click', (e) => { const t = e.target.closest('[data-act]'); if (t && (t.dataset.act === 'heart' || t.dataset.act === 'pet')) { e.stopPropagation(); card.onclick({ target: t }); } }, true);
  }

  /* живые обновления: яйцо, опыт, смена времени суток */
  function tick() {
    const stage = $('#mxp-stage'); if (!stage) return;
    const p = S.mode === 'guest' ? S.guest : curPet(); if (!p) return;
    if (p.status === 'EGG') {
      const left = new Date(p.hatchAt).getTime() - Date.now(), tot = 5 * 60 * 1000;
      const t = $('.mxp-egg-left', stage), b = $('.mxp-egg-bar', stage);
      if (t) t.textContent = left > 0 ? T('Вылупится через ', 'Hatches in ') + fmtLeft(left) : T('Вылупляется…', 'Hatching…');
      if (b) b.style.width = Math.min(100, Math.max(0, (1 - left / tot) * 100)) + '%';
      const w = $('.mxp-egg', stage); if (w) w.classList.toggle('shake', left < 60000 && left > 0);
      if (left <= 0 && Date.now() - (S.poll || 0) > 3000) { S.poll = Date.now(); refreshAfterHatch(); }
    } else if (p.status === 'ALIVE') {
      const L = liveXp(p), bar = $('.mxp-xp-bar', stage), tx = $('.mxp-xp-t', stage), n = $('.mxp-lv-n', stage);
      if (bar) bar.style.width = (L.level >= 100 ? 100 : (L.xp / L.need) * 100) + '%';
      if (tx) tx.textContent = L.level >= 100 ? 'MAX' : L.xp + ' / ' + L.need + ' XP';
      if (n) n.textContent = T('Уровень', 'Level') + ' ' + L.level;
    }
    const sc = $('.mxp-scene', stage);
    if (sc && phaseOf(new Date()) !== sc.dataset.phase) { if (S.mode === 'guest') renderGuest(); else renderOwner(); }
    if (S.mode === 'owner' && Date.now() - S.lastLoad > 60000) { S.lastLoad = Date.now(); loadMe().then(() => { if (S.mode === 'owner' && !document.querySelector('.mxp-sheet')) renderOwner(); }).catch(() => {}); }
  }
  async function refreshAfterHatch() {
    try {
      if (S.mode === 'guest') { const r = await api('/user/' + encodeURIComponent(S.guestUser)); S.guest = r.pet; return renderGuest(); }
      await loadMe(); const p = curPet();
      if (p && p.status !== 'EGG') { const st = $('#mxp-stage'); if (st) { const f = el('<div class="mxp-flash"></div>'); st.appendChild(f); setTimeout(() => f.remove(), 900); } toast(T(`🥚 ${p.name} вылупился!`, `🥚 ${p.name} has hatched!`)); renderOwner(); }
    } catch (e) { /* повторим */ }
  }
  function startTimer() { clearInterval(S.timer); S.timer = setInterval(tick, 1000); }

  /* ---------- вход: свой питомец / чужой ---------- */
  async function openOwn(petId) {
    const card = openShell(); S.mode = 'owner'; S.lastLoad = Date.now();
    card.innerHTML = headerHtml(true) + '<div class="mxp-loading"><i></i></div>'; bindCard(card, true);
    try {
      await loadMe();
      S.curId = petId || (S.me.pets.find((x) => x.isStar) || S.me.pets.find((x) => x.status !== 'DEAD') || S.me.pets[0] || {}).id || null;
      renderOwner(); startTimer();
    } catch (e) { toast(errText(e)); closeCard(); }
  }
  async function openGuest(username) {
    if (!username) { try { username = upViewedUsername; } catch (e) { /* нет */ } }
    if (!username) return;
    const card = openShell(); S.mode = 'guest'; S.guestUser = username;
    card.innerHTML = headerHtml(false) + '<div class="mxp-loading"><i></i></div>'; bindCard(card, false);
    try { const r = await api('/user/' + encodeURIComponent(username)); S.guest = r.pet; renderGuest(); startTimer(); }
    catch (e) { toast(errText(e)); closeCard(); }
  }

  /* ---------- нижние окна ---------- */
  function sheet(title, inner, cls) {
    const old = $('.mxp-sheet-wrap.' + (cls || 'x')); if (old) old.remove();
    const w = el(`<div class="mxp-sheet-wrap ${cls || 'x'}"><div class="mxp-sheet"><div class="mxp-grip"></div><div class="mxp-sheet-h"><b>${title}</b><button class="mxp-x sm" data-close>${ICON.close}</button></div><div class="mxp-sheet-b">${inner}</div></div></div>`);
    const close = () => { w.classList.add('out'); setTimeout(() => w.remove(), 180); };
    w.addEventListener('mousedown', (e) => { if (e.target === w) close(); });
    w.querySelector('[data-close]').onclick = close;
    document.body.appendChild(w); w.close = close;
    return w;
  }
  const thumb = (p, size) => p.status === 'EGG' ? Art.eggSvg(p.eggSkin || 0, 0, 'mxp-thumb-svg')
    : p.status === 'DEAD' ? '<div class="mxp-rip">R.I.P</div>'
      : Art.petSvg({ species: p.species, breed: p.breed, coat: p.coat, level: p.level, perks: p.perks, material: p.material, sleeping: p.status === 'HIBERNATING' });
  const statusTxt = (p) => p.isStar && p.status !== 'DEAD' ? '★ ' + T('Звёздочка', 'Star') + (p.status === 'HIBERNATING' ? ' · ' + T('спячка', 'sleeping') : '') : p.status === 'HIBERNATING' ? T('Спячка', 'Hibernating') : p.status === 'EGG' ? T('Яйцо', 'Egg') : p.status === 'DEAD' ? T('Умер', 'Died') : T('Активен', 'Active');

  /* слоты и список питомцев */
  function openSlots() {
    const m = S.me; if (!m) return;
    const rows = m.pets.map((p) => `<div class="mxp-row ${p.id === S.curId ? 'cur' : ''}" data-id="${p.id}"><div class="mxp-row-th">${thumb(p)}</div><div class="mxp-row-i"><b>${esc(p.name)}</b><small>${esc(specName(p.species))} · ${p.status === 'EGG' ? T('вылупится скоро', 'hatching soon') : T('ур.', 'lv') + ' ' + p.level}</small><em>${statusTxt(p)}</em></div><div class="mxp-row-b">${(p.status === 'ALIVE' || p.status === 'HIBERNATING') && !p.isStar ? `<button data-star="${p.id}">${ICON.star}</button>` : ''}<button data-open="${p.id}">${T('Открыть', 'Open')}</button></div></div>`).join('');
    const empties = Array.from({ length: Math.max(0, m.slots - m.used) }, () => `<div class="mxp-row empty" data-new>${T('Свободный слот — получить яйцо', 'Free slot — get an egg')}</div>`).join('');
    const buy = m.nextSlotPrice != null ? `<button class="mxp-primary sm" data-buy>${T('Открыть слот', 'Unlock slot')} · ${ICON.coin} ${m.nextSlotPrice}</button>` : `<div class="mxp-note">${T('Все слоты открыты', 'All slots unlocked')}</div>`;
    const w = sheet(T('Мои питомцы', 'My pets'), `<div class="mxp-slotsum">${T('Слоты', 'Slots')} <b>${m.used}/${m.slots}</b> <span>${T('из', 'of')} ${m.maxSlots}</span></div>${rows}${empties}${buy}<button class="mxp-ghost" data-promo>${T('У меня есть промокод', 'I have a promo code')}</button>`, 'slots');
    w.onclick = async (e) => {
      const t = e.target.closest('button,[data-new],.mxp-row'); if (!t) return;
      try {
        if (t.dataset.star) { await api('/' + t.dataset.star + '/star', { method: 'POST' }); await loadMe(); S.curId = t.dataset.star; toast(T('Звёздочка перешла к питомцу ★', 'Star moved ★')); w.close(); return renderOwner(); }
        if (t.dataset.open) { S.curId = t.dataset.open; w.close(); return renderOwner(); }
        if (t.dataset.buy !== undefined) { await api('/slots/buy', { method: 'POST' }); await loadMe(); toast(T('Слот открыт!', 'Slot unlocked!')); w.close(); return openSlots(); }
        if (t.dataset.new !== undefined) { w.close(); return openEgg(); }
        if (t.dataset.promo !== undefined) { w.close(); return openPromo(); }
      } catch (er) { toast(errText(er)); }
    };
  }

  /* настройки питомца: имя, подсветка (60), материал (100), сердечко (10), список даров уровней */
  const PERKS = [[10, 'Аксессуары в доме и секретное сердечко на будке', 'Home accessories and a secret heart on the house'], [20, 'Сияние и блёстки', 'Glow and sparkles'], [30, 'Улучшенный домик, большая миска и поилка', 'Upgraded house, bigger bowl and drinker'], [40, 'Особая анимация', 'Special animation'], [50, 'Постоянная аура и +25% к скорости фарма', 'Permanent aura and +25% farming speed'], [60, 'Подсветка сцены своим цветом', 'Custom scene lighting'], [70, 'Особый эффект при тапе и визитах гостей', 'Special effect on tap and guest visits'], [80, 'Статусный декор: трофей, знамя, золотая рамка', 'Status decor: trophy, banner, golden frame'], [90, 'Предфинальная форма: нимб и крылья света', 'Pre-final form: halo and wings of light'], [100, 'Белые светящиеся глаза и материал тела', 'White glowing eyes and body material']];
  function openMore() {
    const p = curPet(); if (!p) return;
    const lv = p.level, paid = p.perks;
    const glow = paid && lv >= 60 ? `<div class="mxp-sec"><label>${T('Подсветка сцены', 'Scene lighting')}</label><div class="mxp-colors">${['#ffd27a', '#7ec8ff', '#ff7aa8', '#8cf09a', '#c08cff', '#ffffff'].map((c) => `<button data-glow="${c}" style="background:${c}" class="${p.glowColor === c ? 'on' : ''}"></button>`).join('')}<input type="color" data-glowpick value="${p.glowColor || '#ffd27a'}"><button class="mxp-ghost sm" data-glow="">${T('Сбросить', 'Reset')}</button></div></div>` : '';
    const mat = paid && lv >= 100 ? `<div class="mxp-sec"><label>${T('Материал тела', 'Body material')}</label><div class="mxp-mats">${[['SILVER', 'Серебро', 'Silver', 'linear-gradient(135deg,#f4f7fb,#8d97a6)'], ['GOLD', 'Золото', 'Gold', 'linear-gradient(135deg,#fff1a8,#c9951a)'], ['DIAMOND', 'Бриллиант', 'Diamond', 'linear-gradient(135deg,#e6fbff,#a8c8ff 50%,#ffd0f4)']].map((m) => `<button data-mat="${m[0]}" class="${p.material === m[0] ? 'on' : ''}"><i style="background:${m[3]}"></i>${T(m[1], m[2])}</button>`).join('')}</div></div>` : '';
    const heart = paid && lv >= 10 ? `<div class="mxp-sec"><button class="mxp-ghost" data-heart>${ICON.heart} ${T('Секретное фото в сердечке', 'Secret photo in the heart')}</button></div>` : '';
    const perks = PERKS.map((k) => `<li class="${paid && lv >= k[0] ? 'ok' : ''}"><b>${k[0]}</b><span>${T(k[1], k[2])}</span></li>`).join('');
    const w = sheet(esc(p.name), `<div class="mxp-sec"><label>${T('Имя питомца', 'Pet name')}</label><div class="mxp-inline"><input class="mxp-input" id="mxp-rename" maxlength="20" value="${esc(p.name)}"><button class="mxp-primary sm" data-rename>${T('Сохранить', 'Save')}</button></div></div>${glow}${mat}${heart}
      <div class="mxp-sec"><label>${T('Что открывается на уровнях', 'Level rewards')}</label>${paid ? '' : `<div class="mxp-note">${T('Дары уровней доступны платным питомцам. У бесплатных (кошка, собака, попугай) копится только опыт.', 'Level rewards are for paid pets. Free pets (cat, dog, parrot) only gain XP.')}</div>`}<ul class="mxp-perks">${perks}</ul></div>`, 'more');
    w.onclick = async (e) => {
      const t = e.target.closest('button'); if (!t) return;
      try {
        let r = null;
        if (t.dataset.rename !== undefined) r = await api('/' + p.id + '/rename', { method: 'POST', body: { name: $('#mxp-rename', w).value } });
        else if (t.dataset.glow !== undefined) r = await api('/' + p.id + '/glow', { method: 'POST', body: { color: t.dataset.glow || null } });
        else if (t.dataset.mat) r = await api('/' + p.id + '/material', { method: 'POST', body: { material: t.dataset.mat } });
        else if (t.dataset.heart !== undefined) { w.close(); return openHeart(p); }
        if (r) { await loadMe(); w.close(); renderOwner(); toast(T('Готово', 'Done')); }
      } catch (er) { toast(errText(er)); }
    };
    const pick = $('[data-glowpick]', w);
    if (pick) pick.onchange = async () => { try { await api('/' + p.id + '/glow', { method: 'POST', body: { color: pick.value } }); await loadMe(); w.close(); renderOwner(); } catch (er) { toast(errText(er)); } };
  }

  /* секретное сердечко: фото видит только владелец */
  function openHeart(p) {
    if (!p) return;
    if (!p.perks || p.level < 10) return toast(T('Сердечко открывается с 10 уровня у платных питомцев', 'The heart unlocks at level 10 for paid pets'));
    const w = sheet(T('Секретное сердечко', 'Secret heart'), `<div class="mxp-heartbox">${p.heartUrl ? `<img src="${esc(p.heartUrl)}" alt="">` : `<div class="mxp-heartph">${ICON.heart}<span>${T('Здесь может быть твоё тайное фото', 'Your secret photo can live here')}</span></div>`}</div><div class="mxp-note">${T('Фото видишь только ты. Другие видят на будке обычную лапку.', 'Only you can see this photo. Others see a plain paw on the house.')}</div><input type="file" accept="image/*" id="mxp-file" hidden><button class="mxp-primary" data-pick>${T('Выбрать фото', 'Choose photo')}</button>${p.heartUrl ? `<button class="mxp-ghost" data-clear>${T('Убрать фото', 'Remove photo')}</button>` : ''}`, 'heart');
    const f = $('#mxp-file', w);
    w.onclick = async (e) => {
      const t = e.target.closest('button'); if (!t) return;
      try {
        if (t.dataset.pick !== undefined) return f.click();
        if (t.dataset.clear !== undefined) { await api('/' + p.id + '/heart', { method: 'POST', body: { mediaId: null } }); await loadMe(); w.close(); return renderOwner(); }
      } catch (er) { toast(errText(er)); }
    };
    f.onchange = async () => {
      const file = f.files && f.files[0]; if (!file) return;
      try {
        if (!window.MchatAPI || !MchatAPI.uploadMedia) throw new Error('no_upload');
        const media = await MchatAPI.uploadMedia('image', file, {});
        await api('/' + p.id + '/heart', { method: 'POST', body: { mediaId: media.id } });
        await loadMe(); w.close(); renderOwner(); toast(T('Фото спрятано в сердечке ♥', 'Photo hidden in the heart ♥'));
      } catch (er) { toast(er && er.code ? errText(er) : T('Не удалось загрузить фото', 'Could not upload the photo')); }
    };
  }

  /* письма от питомцев */
  const LETTER = [null, ['Привет! Это {n}. Тебя давно нет, и у меня опустела миска… Загляни, пожалуйста 🐾', 'Hi! It’s {n}. You’ve been away for a while and my bowl is empty… Please come by 🐾'], ['Хозяин, я очень голоден. Без еды и воды я долго не продержусь…', 'Owner, I am very hungry. I won’t last long without food and water…'], ['Это моё последнее письмо. Ещё немного — и я не дождусь тебя…', 'This is my last letter. A little longer and I won’t be able to wait for you…']];
  async function openLetters() {
    try {
      const r = await api('/letters');
      const items = r.letters.length ? r.letters.map((l) => `<div class="mxp-letter ${l.read ? '' : 'new'}"><div class="mxp-letter-h">${ICON.mail}<b>${esc(l.petName)}</b><small>${fmtDate(l.createdAt)}</small></div><p>${esc(T(LETTER[l.stage][0], LETTER[l.stage][1]).replace('{n}', l.petName))}</p></div>`).join('') : `<div class="mxp-note">${T('Писем пока нет. Питомец напишет, если проголодается.', 'No letters yet. Your pet writes when it gets hungry.')}</div>`;
      sheet(T('Письма от питомца', 'Letters from your pet'), items, 'letters');
      if (S.me && S.me.unreadLetters) { await api('/letters/read', { method: 'POST' }); S.me.unreadLetters = 0; const mb = $('.mxp-mail i'); if (mb) mb.remove(); }
    } catch (e) { toast(errText(e)); }
  }

  /* ---------- корм и вода: запечатанный пакет → распаковать → насыпать ---------- */
  const PACKC = { cat: ['#ff8fb0', '#b04a7a'], dog: ['#4a8dff', '#243f9a'], parrot: ['#5fd37a', '#1f7a3f'], fish: ['#4fd0e8', '#1a6f9a'], brown_bear: ['#b07a4a', '#5a3820'], polar_bear: ['#9fd0ff', '#3a6aa8'], owl: ['#b08a60', '#4a3220'], golden_eagle: ['#e0a83a', '#5a3a1a'], bald_eagle: ['#d8dde8', '#3a3f55'], peregrine_falcon: ['#8aa0b8', '#2a3548'], wolf: ['#8a93a8', '#2f3548'], tiger: ['#ff9a3c', '#8a3a10'], lion: ['#f0c060', '#8a5a14'], leopard: ['#e8c05a', '#5a3a14'], jaguar: ['#d8a040', '#2a1a10'], snow_leopard: ['#c8d8ee', '#4a5a78'], chicken: ['#f2d45a', '#b8402f'] };
  function packHtml(kind, p) {
    const c = PACKC[p.species] || ['#9a7af0', '#4a3ab0'], name = specName(p.species);
    if (kind === 'food') {
      return `<div class="mxp-pack food sealed" id="mxp-pack"><svg viewBox="0 0 140 180" width="170"><defs><linearGradient id="pg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient></defs>
        <path class="bag" d="M20 26 Q18 90 14 160 Q70 176 126 160 Q122 90 120 26Z" fill="url(#pg)"/><path d="M20 26 Q18 90 14 160 Q22 163 30 165 Q34 90 34 26Z" fill="#fff" opacity=".13"/>
        <g class="seal"><path d="M18 14 l8 12 l8 -12 l8 12 l8 -12 l8 12 l8 -12 l8 12 l8 -12 l8 12 l8 -12 V30 H18Z" fill="${c[0]}" stroke="#fff" stroke-opacity=".5"/><rect x="18" y="26" width="104" height="9" fill="#fff" opacity=".35"/></g>
        <circle cx="70" cy="92" r="34" fill="#fff" opacity=".92"/><text x="70" y="140" text-anchor="middle" font-family="Inter,Arial" font-weight="800" font-size="11" fill="#fff">${esc(name.toUpperCase().slice(0, 14))}</text></svg><div class="mxp-pack-pet">${Art.petSvg({ species: p.species, breed: p.breed, coat: p.coat, level: 1, perks: false })}</div><span class="kib"></span></div>`;
    }
    return `<div class="mxp-pack water sealed" id="mxp-pack"><svg viewBox="0 0 120 190" width="130"><defs><linearGradient id="wg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#bfe8ff"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#8fd0ff"/></linearGradient></defs><path d="M38 40 Q20 54 20 80 V170 Q20 182 34 182 H86 Q100 182 100 170 V80 Q100 54 82 40Z" fill="url(#wg)" stroke="#6ab8f0" stroke-width="2"/><path d="M24 110 H96 V170 Q96 178 86 178 H34 Q24 178 24 170Z" fill="#3aa0ff" opacity=".7"/><rect class="cap" x="40" y="20" width="40" height="22" rx="5" fill="#2f6fe0"/><rect x="40" y="30" width="40" height="3" fill="#fff" opacity=".4"/><text x="60" y="150" text-anchor="middle" font-family="Inter,Arial" font-weight="800" font-size="13" fill="#fff">H₂O</text></svg><span class="kib"></span></div>`;
  }
  function startPack(kind, p) {
    if (p.status !== 'ALIVE') return;
    if (kind === 'food' ? !p.foodReady : !p.waterReady) return toast(kind === 'food' ? T('Корм на сегодня уже насыпан. Новый пакет будет завтра', 'Today’s food is served. A new pack arrives tomorrow') : T('Воду на сегодня уже налили. Новая будет завтра', 'Today’s water is poured. More tomorrow'));
    const layer = $('#mxp-packlayer'); if (!layer) return;
    layer.innerHTML = `<div class="mxp-packbg"></div>${packHtml(kind, p)}<div class="mxp-packhint">${kind === 'food' ? T('Нажми на пакет, чтобы распаковать', 'Tap the pack to open it') : T('Нажми на бутылку, чтобы открыть', 'Tap the bottle to open it')}</div><button class="mxp-packcancel" data-x>${ICON.close}</button>`;
    layer.classList.add('on');
    const pack = $('#mxp-pack', layer), hint = $('.mxp-packhint', layer); let step = 0, busy = false;
    $('[data-x]', layer).onclick = () => { layer.classList.remove('on'); layer.innerHTML = ''; };
    pack.onclick = async () => {
      if (busy) return;
      if (step === 0) { step = 1; pack.classList.remove('sealed'); pack.classList.add('open'); vibrate(10); hint.textContent = kind === 'food' ? T('Теперь нажми, чтобы насыпать в миску', 'Now tap to pour into the bowl') : T('Теперь нажми, чтобы налить в поилку', 'Now tap to pour into the drinker'); return; }
      if (step === 1) {
        step = 2; busy = true; pack.classList.add('pour'); hint.textContent = '';
        const call = api('/' + p.id + '/feed', { method: 'POST', body: { what: kind } });
        const pieces = [];
        for (let i = 0; i < 18; i++) { const k = document.createElement('i'); k.className = 'drop ' + kind; k.style.animationDelay = (0.7 + i * 0.07).toFixed(2) + 's'; k.style.left = (13 + Math.random() * 7).toFixed(1) + '%'; layer.appendChild(k); pieces.push(k); }
        try { const r = await call; await new Promise((res) => setTimeout(res, 1500)); await loadMe(); S.curId = r.pet.id; layer.classList.remove('on'); layer.innerHTML = ''; renderOwner(); toast(kind === 'food' ? T('Миска полна. Приятного аппетита! 🍖', 'The bowl is full. Bon appétit! 🍖') : T('Поилка полна 💧', 'The drinker is full 💧')); }
        catch (er) { layer.classList.remove('on'); layer.innerHTML = ''; toast(errText(er)); }
      }
    };
  }

  /* ---------- «Получить яйцо» ---------- */
  function openEgg() {
    const run = async () => {
      if (!S.me) { try { await loadMe(); } catch (e) { return toast(errText(e)); } }
      const m = S.me; const F = { skin: 0, species: null, breed: '', coat: '', name: '' };
      const w = sheet(T('Получить яйцо', 'Get an egg'), '', 'egg'); const body = $('.mxp-sheet-b', w);
      const draw = () => {
        const sp = F.species ? m.catalog.find((c) => c.id === F.species) : null;
        const free = m.slots - m.used;
        const eggs = Array.from({ length: Art.EGG_COUNT }, (_, i) => `<button class="mxp-eggpick ${F.skin === i ? 'on' : ''}" data-skin="${i}">${Art.eggSvg(i, 0)}</button>`).join('');
        const cards = m.catalog.map((c) => {
          const price = c.free ? `<em class="free">${T('Бесплатно', 'Free')}</em>` : c.voucher ? `<em class="vch">${T('Открыт', 'Unlocked')}</em>` : `<em class="pr">${ICON.coin} ${c.price}</em>`;
          return `<button class="mxp-sp ${F.species === c.id ? 'on' : ''}" data-sp="${c.id}"><div class="mxp-sp-th">${Art.petSvg({ species: c.id, breed: c.defaultBreed, coat: c.defaultCoat === 'auto' ? 'spotted' : c.defaultCoat, level: 1, perks: false })}</div><b>${esc(T(c.ru, c.en))}</b>${price}</button>`;
        }).join('');
        let opts = '';
        if (sp) {
          const breeds = sp.breeds.length ? `<div class="mxp-sec"><label>${T('Порода', 'Breed')}</label><div class="mxp-chipsrow">${sp.breeds.map((b) => `<button class="${F.breed === b.id ? 'on' : ''}" data-breed="${b.id}">${esc(T(b.ru, b.en))}</button>`).join('')}</div></div>` : '';
          const coats = `<div class="mxp-sec"><label>${T('Цвет / окрас', 'Coat colour')}</label><div class="mxp-chipsrow">${sp.coats.filter((k) => !(sp.id === 'jaguar' && k.id === 'spotted')).map((k) => { const pal = Art.palFor(sp.id, k.id === 'auto' ? 'spotted' : k.id); return `<button class="${F.coat === k.id ? 'on' : ''} ${k.locked ? 'lock' : ''}" data-coat="${k.id}" ${k.locked ? 'data-locked="1"' : ''}><i style="background:${pal.base}"></i>${esc(T(k.ru, k.en))}${k.locked ? ICON.lock : ''}</button>`; }).join('')}</div>${sp.coats.some((k) => k.locked) ? `<div class="mxp-note">${ICON.lock} ${T('Замок — особый окрас, открывается промокодом', 'Lock — special coat unlocked by a promo code')}</div>` : ''}</div>`;
          const cost = sp.free ? T('Бесплатно', 'Free') : sp.voucher ? T('Бесплатно (открыт промокодом)', 'Free (unlocked by promo)') : `${sp.price} Mcoins`;
          const prev = Art.petSvg({ species: sp.id, breed: F.breed, coat: F.coat === 'auto' ? 'spotted' : F.coat, level: 1, perks: false }, 'mxp-prev-svg');
          opts = `<div class="mxp-prev">${prev}</div>${breeds}${coats}<div class="mxp-sec"><label>${T('Имя питомца', 'Pet name')}</label><input class="mxp-input" id="mxp-name" maxlength="20" placeholder="${T('Как назовёшь?', 'What will you name it?')}" value="${esc(F.name)}"></div>
            <div class="mxp-cost"><span>${T('Стоимость', 'Cost')}: <b>${cost}</b></span><span>${T('Слоты', 'Slots')}: <b>${m.used}/${m.slots}</b></span></div>
            <button class="mxp-primary" data-go ${free <= 0 ? 'disabled' : ''}>${free <= 0 ? T('Нет свободного слота', 'No free slot') : T('Положить яйцо в инкубатор · 5 мин', 'Put the egg in the incubator · 5 min')}</button>${free <= 0 ? `<button class="mxp-ghost" data-slots>${T('Открыть слот', 'Unlock a slot')}</button>` : ''}`;
        }
        body.innerHTML = `<div class="mxp-wallet">${ICON.coin}<b>${m.coins}</b> Mcoins<button class="mxp-ghost sm" data-promo>${T('Промокод', 'Promo code')}</button></div><div class="mxp-sec"><label>1. ${T('Выбери яйцо', 'Pick an egg')}</label><div class="mxp-eggrow">${eggs}</div></div><div class="mxp-sec"><label>2. ${T('Выбери вид', 'Pick a species')}</label><div class="mxp-spgrid">${cards}</div></div>${opts}`;
        if (sp) { const inp = $('#mxp-name', body); if (inp) inp.oninput = () => { F.name = inp.value; }; }
      };
      draw();
      body.onclick = async (e) => {
        const t = e.target.closest('button'); if (!t) return;
        if (t.dataset.skin !== undefined) { F.skin = +t.dataset.skin; return draw(); }
        if (t.dataset.sp) { F.species = t.dataset.sp; const c = m.catalog.find((x) => x.id === F.species); F.breed = c.defaultBreed; F.coat = c.defaultCoat; return draw(); }
        if (t.dataset.breed !== undefined) { F.breed = t.dataset.breed; return draw(); }
        if (t.dataset.coat) { if (t.dataset.locked) return toast(T('Этот окрас открывается промокодом', 'This coat is unlocked by a promo code')); F.coat = t.dataset.coat; return draw(); }
        if (t.dataset.promo !== undefined) { w.close(); return openPromo(); }
        if (t.dataset.slots !== undefined) { w.close(); return openSlots(); }
        if (t.dataset.go !== undefined) {
          const nm = ($('#mxp-name', body).value || '').trim(); F.name = nm;
          if (!nm) { toast(T('Сначала дай питомцу имя', 'Give your pet a name first')); return $('#mxp-name', body).focus(); }
          t.disabled = true;
          try {
            const r = await api('/egg', { method: 'POST', body: { species: F.species, breed: F.breed || undefined, coat: F.coat || undefined, name: nm, eggSkin: F.skin } });
            toast(T('🥚 Яйцо в инкубаторе! Вылупится через 5 минут', '🥚 Egg is in the incubator! It hatches in 5 minutes'));
            w.close(); openOwn(r.pet.id);
          } catch (er) { toast(errText(er)); t.disabled = false; }
        }
      };
    };
    run();
  }

  /* ---------- «Промокод» ---------- */
  function openPromo() {
    const admin = isAdmin();
    const w = sheet(T('Промокод', 'Promo code'), `<div class="mxp-promo"><div class="mxp-promo-ico">🎁</div><p>${T('Введи промокод — он откроет питомцев, окрасы или уровни.', 'Enter a promo code — it unlocks pets, coats or levels.')}</p><input class="mxp-input code" id="mxp-code" placeholder="MCH-XXXX-XXXX" maxlength="16" autocapitalize="characters" autocomplete="off" spellcheck="false"><button class="mxp-primary" data-go>${T('Активировать', 'Activate')}</button><div class="mxp-result" id="mxp-result"></div></div>${admin ? `<div class="mxp-admin"><label>${T('Админ: генератор промокодов', 'Admin: promo generator')}</label><button class="mxp-ghost" data-gen>${T('Сгенерировать полный набор (по 3 активации)', 'Generate full set (3 uses each)')}</button><button class="mxp-ghost" data-list>${T('Показать все коды и использования', 'Show all codes and usage')}</button><textarea class="mxp-gen" id="mxp-gen" readonly hidden></textarea><button class="mxp-ghost sm" data-copy hidden>${T('Скопировать', 'Copy')}</button></div>` : ''}`, 'promo');
    const code = $('#mxp-code', w), out = $('#mxp-result', w);
    code.oninput = () => { code.value = code.value.toUpperCase(); };
    const go = async () => {
      const v = code.value.trim(); if (!v) return;
      out.className = 'mxp-result'; out.textContent = '…';
      try { const r = await api('/promo/redeem', { method: 'POST', body: { code: v } }); S.me = r.state; S.me.pets.forEach((p) => { p._at = Date.now(); }); out.className = 'mxp-result ok'; out.innerHTML = `✨ ${esc(r.summary)}<small>${T('Осталось активаций у кода', 'Activations left for this code')}: ${r.left}</small>`; vibrate([20, 40, 20]); code.value = ''; if (S.mode === 'owner') renderOwner(); }
      catch (er) { out.className = 'mxp-result bad'; out.textContent = errText(er); }
    };
    w.onclick = async (e) => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.go !== undefined) return go();
      const ta = $('#mxp-gen', w);
      try {
        if (t.dataset.gen !== undefined) { if (!confirm(T('Создать новый набор кодов? Старые останутся рабочими.', 'Create a new set of codes? Old ones keep working.'))) return; const r = await api('/admin/promos/generate', { method: 'POST', body: { preset: 'full' } }); ta.value = r.promos.map((p) => p.code + '  —  ' + p.label).join('\n'); ta.hidden = false; $('[data-copy]', w).hidden = false; }
        if (t.dataset.list !== undefined) { const r = await api('/admin/promos'); ta.value = r.promos.map((p) => `${p.code}  ${p.usedCount}/${p.maxUses}${p.active ? '' : ' (неактивен)'}  —  ${p.label}`).join('\n'); ta.hidden = false; $('[data-copy]', w).hidden = false; }
        if (t.dataset.copy !== undefined) { ta.select(); try { await navigator.clipboard.writeText(ta.value); toast(T('Скопировано', 'Copied')); } catch (er) { document.execCommand('copy'); } }
      } catch (er) { toast(errText(er)); }
    };
    code.onkeydown = (e) => { if (e.key === 'Enter') go(); };
    setTimeout(() => code.focus(), 250);
  }

  /* ---------- уведомление о письме при запуске ---------- */
  async function checkMail() {
    try {
      if (typeof currentUser === 'undefined' || !currentUser) return;
      const m = await api('/me'); S.me = m; m.pets.forEach((p) => { p._at = Date.now(); });
      const tab = document.getElementById('ptab-pet'); if (tab) tab.classList.toggle('mxp-dot', m.unreadLetters > 0);
      if (m.unreadLetters > 0 && !sessionStorage.getItem('mxp_mail')) { sessionStorage.setItem('mxp_mail', '1'); toast(T('✉️ Тебе письмо от питомца', '✉️ You have a letter from your pet')); }
    } catch (e) { /* не вошёл — молчим */ }
  }
  setTimeout(checkMail, 6000);

  window.mxPets = { openOwn, openGuest, openEgg, openPromo, openSlots, refreshBadge: checkMail, close: closeCard };
})();
