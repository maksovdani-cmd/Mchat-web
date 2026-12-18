import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Pet, Prisma } from '@prisma/client';
import { prisma } from '../db';
import { HttpError } from '../utils/errors';
import { sendPushToUser } from './push';
import { SPECIAL_COATS, SPECIES, catalogFor, speciesOf } from './petCatalog';
import {
  DEATH_MS, EGG_MS, FREE_SLOTS, GOLD_EGG_PER_1000, GOLD_REWARDS, MAX_LEVEL, MAX_SLOTS, PACK_SEC, START_SEC, addXp, advance, bowlCapSec, dayKey, hibernatePatch, letterText,
  newPromoCode, normalizePromo, slotPrice, wakePatch, xpNeed, xpPerHour, fullPromoSpecs, type Patch, type PromoKind, type PromoSpec,
} from './petRules';

export { EGG_MS, MAX_LEVEL, MAX_SLOTS, dayKey, slotPrice, xpNeed, xpPerHour, advance, normalizePromo, fullPromoSpecs };
export type { PromoSpec, PromoKind };

async function pushTo(userId: string, title: string, body: string, tag: string) {
  try {
    const u = await prisma.user.findUnique({ where: { id: userId }, select: { notifyMessages: true } });
    if (u && u.notifyMessages === false) return;
    await sendPushToUser(userId, { title, body, tag, ttl: 6 * 3600, urgency: 'normal', data: { url: '/', pet: true } });
  } catch { /* пуш не критичен */ }
}

/** Вылупление: яйцо → питомец. Если у человека уже есть звёздочка, новичок уходит в спячку. */
async function hatch(p: Pet) {
  const done = await prisma.$transaction(async (tx) => {
    const hasStar = (await tx.pet.count({ where: { userId: p.userId, isStar: true, status: { not: 'DEAD' }, id: { not: p.id } } })) > 0;
    const r = await tx.pet.updateMany({
      where: { id: p.id, status: 'EGG' },
      data: {
        status: hasStar ? 'HIBERNATING' : 'ALIVE', isStar: !hasStar, manualHibernation: false,
        hatchedAt: p.hatchAt, lastTickAt: p.hatchAt, foodSec: START_SEC, waterSec: START_SEC,
        nextEggAt: p.species === 'chicken' && !hasStar ? new Date(p.hatchAt.getTime() + 24 * 3600_000) : null,
        eggCarrySec: p.species === 'chicken' && hasStar ? 24 * 3600 : 0,
      },
    });
    return r.count > 0;
  });
  if (done) await pushTo(p.userId, p.name, `${p.name} вылупился! Заходи знакомиться 🥚✨`, `pet-hatch-${p.id}`);
}

/** Догоняет питомца до «сейчас»: вылупление, опыт, еда, голод, письма, смерть. Безопасно вызывать сколько угодно раз. */
export async function settlePet(id: string, now = new Date()): Promise<Pet | null> {
  for (let i = 0; i < 4; i++) {
    const p = await prisma.pet.findUnique({ where: { id } });
    if (!p) return null;
    if (p.status === 'EGG') {
      if (now < p.hatchAt) return p;
      await hatch(p);
      continue;
    }
    const r = advance(p, now);
    if (!r) return p;
    const res = await prisma.pet.updateMany({ where: { id, lastTickAt: p.lastTickAt, status: 'ALIVE' }, data: r.patch });
    if (res.count === 0) continue; // параллельный запрос успел раньше — читаем заново
    if (r.letter) {
      await prisma.petLetter.create({ data: { petId: p.id, userId: p.userId, stage: r.letter } });
      await pushTo(p.userId, p.name, letterText(p.name, r.letter), `pet-letter-${p.id}`);
    }
    if (r.died) await pushTo(p.userId, p.name, `${p.name} не дождался тебя… 🕯️`, `pet-dead-${p.id}`);
    return prisma.pet.findUnique({ where: { id } });
  }
  return prisma.pet.findUnique({ where: { id } });
}

/** Фоновая задача: пока владельцы офлайн, питомцы всё равно вылупляются, голодают, пишут письма и умирают вовремя. */
export async function tickAllPets(): Promise<void> {
  let cursor: string | undefined;
  for (;;) {
    const batch = await prisma.pet.findMany({
      where: { status: { in: ['EGG', 'ALIVE'] } }, select: { id: true }, orderBy: { id: 'asc' }, take: 200,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
    });
    if (!batch.length) break;
    for (const b of batch) { try { await settlePet(b.id); } catch (e) { console.error('pet tick', b.id, e); } }
    cursor = batch[batch.length - 1]!.id;
    if (batch.length < 200) break;
  }
}

/* ─────────────────────────── DTO ─────────────────────────── */
const iso = (d: Date | null) => (d ? d.toISOString() : null);

/** Для владельца: всё, включая миску, спячку и фото в сердечке. */
export function ownerDto(p: Pet, now = new Date()) {
  const sp = speciesOf(p.species);
  const today = dayKey(now);
  const alive = p.status === 'ALIVE';
  return {
    id: p.id, name: p.name, species: p.species, breed: p.breed, coat: p.coat, eggSkin: p.eggSkin,
    status: p.status, isStar: p.isStar, manualHibernation: p.manualHibernation,
    level: p.level, xp: Math.floor(p.xp), xpNeed: xpNeed(p.level), maxLevel: MAX_LEVEL,
    perks: !!sp && !sp.free,
    foodSec: p.foodSec, waterSec: p.waterSec, bowlCapSec: bowlCapSec(p.level),
    foodReady: alive && p.lastFoodDay !== today, waterReady: alive && p.lastWaterDay !== today,
    xpPerHour: Math.round(xpPerHour(p.level, p.species) * 10) / 10,
    hungerSince: iso(p.hungerSince), letterStage: p.letterStage,
    bornAt: iso(p.hatchedAt ?? p.bornAt), hatchAt: iso(p.hatchAt), diedAt: iso(p.diedAt),
    nextEggAt: iso(p.nextEggAt), eggReady: alive && p.species === 'chicken' && !!p.nextEggAt && p.nextEggAt <= now,
    material: p.material, glowColor: p.glowColor,
    heartUrl: p.heartMediaId ? `/api/media/${p.heartMediaId}` : null,
  };
}

/** Для гостя: только то, что видно в чужом профиле (без миски, без управления и без приватного фото). */
export function guestDto(p: Pet) {
  const sp = speciesOf(p.species);
  return {
    name: p.name, species: p.species, breed: p.breed, coat: p.coat, eggSkin: p.eggSkin, status: p.status,
    level: p.level, xp: Math.floor(p.xp), xpNeed: xpNeed(p.level), maxLevel: MAX_LEVEL,
    perks: !!sp && !sp.free, material: p.material, glowColor: p.glowColor,
    bornAt: iso(p.hatchedAt ?? p.bornAt), hatchAt: iso(p.hatchAt), diedAt: iso(p.diedAt),
  };
}

/* ─────────────────────────── чтение ─────────────────────────── */
export async function myPets(userId: string) {
  const ids = await prisma.pet.findMany({ where: { userId }, select: { id: true } });
  for (const { id } of ids) await settlePet(id);
  const [user, pets, grants, unread] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { mcoins: true, petSlots: true } }),
    prisma.pet.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } }),
    prisma.petGrant.findMany({ where: { userId } }),
    prisma.petLetter.count({ where: { userId, readAt: null } }),
  ]);
  const now = new Date();
  const slots = user?.petSlots ?? FREE_SLOTS;
  return {
    coins: user?.mcoins ?? 0,
    slots, maxSlots: MAX_SLOTS, used: pets.filter((p) => p.status !== 'DEAD').length,
    nextSlotPrice: slots >= MAX_SLOTS ? null : slotPrice(slots),
    unreadLetters: unread,
    pets: pets.map((p) => ownerDto(p, now)),
    catalog: catalogFor(
      new Set(grants.filter((g) => g.kind === 'SPECIES' && g.qty > 0).map((g) => g.key)),
      new Set(grants.filter((g) => g.kind === 'COAT').map((g) => g.key)),
    ),
  };
}

/** Чужой профиль: ровно один активный питомец со звёздочкой (или null). */
export async function guestPetOf(viewerId: string, username: string) {
  const owner = await prisma.user.findUnique({ where: { username: username.toLowerCase() }, select: { id: true, isSystem: true } });
  if (!owner || owner.isSystem) return null;
  if (owner.id !== viewerId) {
    const blocked = await prisma.block.findFirst({ where: { blockerId: owner.id, blockedId: viewerId }, select: { blockerId: true } });
    if (blocked) return null;
  }
  const star = await prisma.pet.findFirst({ where: { userId: owner.id, isStar: true }, select: { id: true } });
  if (!star) return null;
  const p = await settlePet(star.id);
  return p ? guestDto(p) : null;
}

/* ─────────────────────────── действия владельца ─────────────────────────── */
async function owned(userId: string, id: string): Promise<Pet> {
  const p = await prisma.pet.findUnique({ where: { id } });
  if (!p || p.userId !== userId) throw new HttpError(404, 'pet_not_found');
  return p;
}
async function fresh(userId: string, id: string): Promise<Pet> {
  await owned(userId, id);
  const p = await settlePet(id);
  if (!p) throw new HttpError(404, 'pet_not_found');
  return p;
}

const NAME_RE = /^[\p{L}\p{N}][\p{L}\p{N} _.'’-]{0,19}$/u;
export function cleanPetName(raw: string): string {
  const n = String(raw ?? '').replace(/\s+/g, ' ').trim();
  if (!NAME_RE.test(n)) throw new HttpError(400, 'bad_pet_name');
  return n;
}

export interface EggInput { species: string; breed?: string; coat?: string; name: string; eggSkin?: number }

/** «Получить яйцо»: вид, порода/окрас, имя. Платный вид оплачивается ваучером (промокод) или Mcoins. Вылупление через 5 минут. */
export async function createEgg(userId: string, input: EggInput) {
  const sp = speciesOf(input.species);
  if (!sp) throw new HttpError(400, 'bad_species');
  const name = cleanPetName(input.name);
  const skin = Math.min(5, Math.max(0, Math.floor(input.eggSkin ?? 0)));
  const breed = sp.breeds.length ? (input.breed && sp.breeds.some((b) => b.id === input.breed) ? input.breed : sp.defaultBreed) : '';
  const wanted = input.coat || sp.defaultCoat;
  const coatDef = sp.coats.find((k) => k.id === wanted);
  if (!coatDef) throw new HttpError(400, 'bad_coat');

  const pet = await prisma.$transaction(async (tx) => {
    const u = await tx.user.findUnique({ where: { id: userId }, select: { petSlots: true } });
    if (!u) throw new HttpError(401, 'unauthorized');
    const used = await tx.pet.count({ where: { userId, status: { not: 'DEAD' } } });
    if (used >= u.petSlots) throw new HttpError(409, 'no_free_slot');

    if (coatDef.special) {
      const g = await tx.petGrant.findUnique({ where: { userId_kind_key: { userId, kind: 'COAT', key: `${sp.id}:${coatDef.id}` } } });
      if (!g) throw new HttpError(403, 'coat_locked');
    }
    const coat = coatDef.random ? coatDef.random[crypto.randomInt(coatDef.random.length)]! : coatDef.id; // ягуар: 50/50

    if (!sp.free) {
      const v = await tx.petGrant.findUnique({ where: { userId_kind_key: { userId, kind: 'SPECIES', key: sp.id } } });
      if (v && v.qty > 0) {
        if (v.qty > 1) await tx.petGrant.update({ where: { id: v.id }, data: { qty: { decrement: 1 } } });
        else await tx.petGrant.delete({ where: { id: v.id } });
      } else {
        const paid = await tx.user.updateMany({ where: { id: userId, mcoins: { gte: sp.price } }, data: { mcoins: { decrement: sp.price } } });
        if (paid.count === 0) throw new HttpError(402, 'not_enough_mcoins');
      }
    }
    const now = new Date();
    return tx.pet.create({ data: { userId, name, species: sp.id, breed, coat, eggSkin: skin, status: 'EGG', hatchAt: new Date(now.getTime() + EGG_MS), lastTickAt: now } });
  });
  return ownerDto(pet);
}

export async function renamePet(userId: string, id: string, name: string) {
  await owned(userId, id);
  const p = await prisma.pet.update({ where: { id }, data: { name: cleanPetName(name) } });
  return ownerDto(p);
}

/** Звёздочка: только одному. Прежний питомец уходит в спячку, новый просыпается. */
export async function setStar(userId: string, id: string) {
  const target = await fresh(userId, id);
  if (target.status === 'EGG') throw new HttpError(409, 'egg_cant_be_star');
  if (target.status === 'DEAD') throw new HttpError(409, 'pet_dead');
  const others = await prisma.pet.findMany({ where: { userId, isStar: true, id: { not: id } }, select: { id: true } });
  for (const o of others) await settlePet(o.id);
  await prisma.$transaction(async (tx) => {
    const now = new Date();
    const cur = await tx.pet.findMany({ where: { userId, isStar: true, id: { not: id } } });
    for (const o of cur) {
      if (o.status === 'ALIVE') await tx.pet.update({ where: { id: o.id }, data: { ...hibernatePatch(o, now, false), isStar: false } });
      else await tx.pet.update({ where: { id: o.id }, data: { isStar: false } });
    }
    const t = await tx.pet.findUnique({ where: { id } });
    if (!t) throw new HttpError(404, 'pet_not_found');
    await tx.pet.update({ where: { id }, data: { isStar: true, ...(t.status === 'HIBERNATING' ? wakePatch(t, now) : {}) } });
  });
  return myPets(userId);
}

/** Кнопка «Спячка» (уезжаю без интернета). Включить и выключить можно в любой момент; только у питомца со звёздочкой. */
export async function setHibernation(userId: string, id: string, on: boolean) {
  const p = await fresh(userId, id);
  if (p.status === 'EGG' || p.status === 'DEAD') throw new HttpError(409, 'bad_status');
  if (!p.isStar) throw new HttpError(409, 'not_star'); // остальные и так спят; разбудить = поставить звёздочку
  const now = new Date();
  if (on && p.status === 'ALIVE') await prisma.pet.updateMany({ where: { id, status: 'ALIVE' }, data: hibernatePatch(p, now, true) });
  if (!on && p.status === 'HIBERNATING') await prisma.pet.updateMany({ where: { id, status: 'HIBERNATING' }, data: wakePatch(p, now) });
  return ownerDto((await owned(userId, id)));
}

/** Ежедневный пакет корма / воды: раз в день на каждого питомца. Миска вмещает ограниченный запас. */
export async function feedPet(userId: string, id: string, what: 'food' | 'water') {
  const p = await fresh(userId, id);
  if (p.status !== 'ALIVE') throw new HttpError(409, p.status === 'HIBERNATING' ? 'pet_hibernating' : p.status === 'DEAD' ? 'pet_dead' : 'pet_egg');
  const today = dayKey(new Date());
  const cap = bowlCapSec(p.level);
  const data: Patch = {};
  if (what === 'food') {
    if (p.lastFoodDay === today) throw new HttpError(409, 'already_fed_today');
    data.lastFoodDay = today; data.foodSec = Math.min(cap, p.foodSec + PACK_SEC);
  } else {
    if (p.lastWaterDay === today) throw new HttpError(409, 'already_watered_today');
    data.lastWaterDay = today; data.waterSec = Math.min(cap, p.waterSec + PACK_SEC);
  }
  const food = (data.foodSec as number | undefined) ?? p.foodSec;
  const water = (data.waterSec as number | undefined) ?? p.waterSec;
  if (food > 0 && water > 0) { data.hungerSince = null; data.letterStage = 0; } // миска снова полна — голод прошёл
  const r = await prisma.pet.updateMany({ where: { id, status: 'ALIVE', lastTickAt: p.lastTickAt }, data });
  if (r.count === 0) throw new HttpError(409, 'try_again');
  return ownerDto((await owned(userId, id)));
}

/** Курица: раз в 24 часа несёт яйцо. Золотое — 5/1000 (15/20/30/50 Mcoins), иначе обычное с бонусным опытом. */
export async function collectChickenEgg(userId: string, id: string) {
  const p = await fresh(userId, id);
  if (p.species !== 'chicken') throw new HttpError(400, 'not_a_chicken');
  if (p.status !== 'ALIVE') throw new HttpError(409, 'bad_status');
  const now = new Date();
  if (!p.nextEggAt || p.nextEggAt > now) throw new HttpError(409, 'egg_not_ready');
  const golden = crypto.randomInt(1000) < GOLD_EGG_PER_1000;
  const coins = golden ? GOLD_REWARDS[crypto.randomInt(GOLD_REWARDS.length)]! : 0;
  const bonusXp = golden ? 0 : 30 + p.level * 3;
  const next = addXp(p.level, p.xp, bonusXp);
  await prisma.$transaction(async (tx) => {
    const r = await tx.pet.updateMany({ where: { id, status: 'ALIVE', nextEggAt: p.nextEggAt }, data: { nextEggAt: new Date(now.getTime() + 24 * 3600_000), level: next.level, xp: next.xp } });
    if (r.count === 0) throw new HttpError(409, 'egg_not_ready');
    if (coins) await tx.user.update({ where: { id: userId }, data: { mcoins: { increment: coins } } });
  });
  return { golden, coins, xp: bonusXp, pet: ownerDto(await owned(userId, id)) };
}

/** Открыть следующий слот за Mcoins. */
export async function buySlot(userId: string) {
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { petSlots: true } });
  if (!u) throw new HttpError(401, 'unauthorized');
  if (u.petSlots >= MAX_SLOTS) throw new HttpError(409, 'slots_maxed');
  const price = slotPrice(u.petSlots);
  const r = await prisma.user.updateMany({ where: { id: userId, petSlots: u.petSlots, mcoins: { gte: price } }, data: { mcoins: { decrement: price }, petSlots: { increment: 1 } } });
  if (r.count === 0) throw new HttpError(402, 'not_enough_mcoins');
  return myPets(userId);
}

/** Убрать могилу (освобождает место). Живых питомцев удалять нельзя. */
export async function buryPet(userId: string, id: string) {
  const p = await owned(userId, id);
  if (p.status !== 'DEAD') throw new HttpError(409, 'pet_alive');
  await prisma.pet.delete({ where: { id } });
  return myPets(userId);
}

/* — перки уровней — */
const MATERIALS = ['SILVER', 'GOLD', 'DIAMOND'] as const;
async function perkPet(userId: string, id: string, minLevel: number) {
  const p = await fresh(userId, id);
  const sp = speciesOf(p.species);
  if (!sp || sp.free) throw new HttpError(403, 'paid_pets_only');
  if (p.status === 'EGG' || p.status === 'DEAD') throw new HttpError(409, 'bad_status');
  if (p.level < minLevel) throw new HttpError(403, 'level_too_low');
  return p;
}
/** 100 уровень: серебро, золото или прозрачный бриллиант. */
export async function setMaterial(userId: string, id: string, material: string) {
  await perkPet(userId, id, 100);
  if (!(MATERIALS as readonly string[]).includes(material)) throw new HttpError(400, 'bad_material');
  return ownerDto(await prisma.pet.update({ where: { id }, data: { material } }));
}
/** 60 уровень: цвет подсветки сцены. */
export async function setGlow(userId: string, id: string, color: string | null) {
  await perkPet(userId, id, 60);
  if (color !== null && !/^#[0-9a-fA-F]{6}$/.test(color)) throw new HttpError(400, 'bad_color');
  return ownerDto(await prisma.pet.update({ where: { id }, data: { glowColor: color } }));
}
/** 10 уровень: секретное фото в сердечке на будке (видит только владелец). */
export async function setHeart(userId: string, id: string, mediaId: string | null) {
  await perkPet(userId, id, 10);
  if (mediaId) {
    const m = await prisma.media.findUnique({ where: { id: mediaId }, select: { ownerId: true, kind: true } });
    if (!m || m.ownerId !== userId || m.kind !== 'IMAGE') throw new HttpError(400, 'bad_media');
  }
  return ownerDto(await prisma.pet.update({ where: { id }, data: { heartMediaId: mediaId } }));
}

/* ─────────────────────────── письма ─────────────────────────── */
export async function listLetters(userId: string) {
  const rows = await prisma.petLetter.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 30, include: { pet: { select: { name: true, species: true } } } });
  return rows.map((l) => ({ id: l.id, stage: l.stage, petName: l.pet.name, species: l.pet.species, read: !!l.readAt, createdAt: l.createdAt.toISOString() }));
}
export async function readLetters(userId: string) {
  await prisma.petLetter.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } });
}

/* ─────────────────────────── промокоды ─────────────────────────── */
function validateSpec(s: PromoSpec) {
  if (s.kind === 'SPECIES' && !speciesOf(s.species ?? '')) throw new HttpError(400, 'bad_species');
  if (s.kind === 'COAT') {
    const sp = speciesOf(s.species ?? '');
    if (!sp || !sp.coats.some((k) => k.id === s.coat)) throw new HttpError(400, 'bad_coat');
  }
  if ((s.kind === 'LEVEL_ADD' || s.kind === 'COINS') && !(Number(s.amount) >= 1 && Number(s.amount) <= 100_000)) throw new HttpError(400, 'bad_amount');
  if (s.kind === 'LEVEL_ADD' && Number(s.amount) > 99) throw new HttpError(400, 'bad_amount');
  if (s.kind === 'LEVEL_TO' && !(Number(s.amount) >= 2 && Number(s.amount) <= MAX_LEVEL)) throw new HttpError(400, 'bad_amount');
}

/** Создаёт промокоды (по 3 активации каждый). Возвращает готовый список. */
export async function createPromos(specs: PromoSpec[]) {
  const out: { code: string; label: string; kind: string; maxUses: number }[] = [];
  for (const s of specs) {
    validateSpec(s);
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = newPromoCode();
      try {
        await prisma.petPromo.create({ data: { code, kind: s.kind, species: s.species ?? null, coat: s.coat ?? null, amount: s.amount ?? null, label: s.label, maxUses: 3 } });
        out.push({ code, label: s.label, kind: s.kind, maxUses: 3 });
        break;
      } catch (e) { if (attempt === 4) throw e; }
    }
  }
  return out;
}

/** Заготовленный список из prisma/pet-promos.json заливается в базу при старте сервера (повторно ничего не дублирует). */
export async function seedPromosFromFile(): Promise<void> {
  const file = path.join(process.cwd(), 'prisma', 'pet-promos.json');
  if (!fs.existsSync(file)) return;
  const list = JSON.parse(fs.readFileSync(file, 'utf8')) as { code: string; kind: PromoKind; species?: string; coat?: string; amount?: number; label: string }[];
  let made = 0;
  for (const p of list) {
    if (!normalizePromo(p.code) || normalizePromo(p.code) !== p.code) continue;
    try { validateSpec(p); } catch { continue; }
    const r = await prisma.petPromo.createMany({ data: [{ code: p.code, kind: p.kind, species: p.species ?? null, coat: p.coat ?? null, amount: p.amount ?? null, label: p.label, maxUses: 3 }], skipDuplicates: true });
    made += r.count;
  }
  if (made) console.log(`🐾 промокоды питомцев: добавлено ${made}`);
}

export async function listPromos(limit = 500) {
  const rows = await prisma.petPromo.findMany({ orderBy: { createdAt: 'asc' }, take: limit });
  return rows.map((p) => ({ code: p.code, label: p.label, kind: p.kind, usedCount: p.usedCount, maxUses: p.maxUses, active: p.active && p.usedCount < p.maxUses }));
}

async function ensureFreeSlot(tx: Prisma.TransactionClient, userId: string) {
  const u = await tx.user.findUnique({ where: { id: userId }, select: { petSlots: true } });
  const used = await tx.pet.count({ where: { userId, status: { not: 'DEAD' } } });
  if (u && used >= u.petSlots && u.petSlots < MAX_SLOTS) await tx.user.update({ where: { id: userId }, data: { petSlots: { increment: 1 } } });
}
async function addVoucher(tx: Prisma.TransactionClient, userId: string, species: string) {
  await tx.petGrant.upsert({ where: { userId_kind_key: { userId, kind: 'SPECIES', key: species } }, create: { userId, kind: 'SPECIES', key: species, qty: 1 }, update: { qty: { increment: 1 } } });
}

/** Активация из Настроек → «Промокод». У кода 3 активации; один человек активирует код один раз; неудачная активация не тратит попытку. */
export async function redeemPromo(userId: string, raw: string) {
  const code = normalizePromo(raw);
  if (!code) throw new HttpError(404, 'promo_not_found');
  const starId = (await prisma.pet.findFirst({ where: { userId, isStar: true, status: { in: ['ALIVE', 'HIBERNATING'] } }, select: { id: true } }))?.id;
  if (starId) await settlePet(starId); // сначала догоняем время, чтобы уровень считался от актуального

  const result = await prisma.$transaction(async (tx) => {
    const promo = await tx.petPromo.findUnique({ where: { code } });
    if (!promo) throw new HttpError(404, 'promo_not_found');
    if (!promo.active || promo.usedCount >= promo.maxUses || (promo.expiresAt && promo.expiresAt < new Date())) throw new HttpError(410, 'promo_used_up');
    if (await tx.petPromoActivation.findUnique({ where: { promoId_userId: { promoId: promo.id, userId } } })) throw new HttpError(409, 'promo_already_used');

    let summary = '';
    if (promo.kind === 'ALL') {
      for (const s of SPECIES.filter((x) => !x.free)) await addVoucher(tx, userId, s.id);
      await tx.user.update({ where: { id: userId }, data: { petSlots: MAX_SLOTS } });
      summary = `Открыты все ${MAX_SLOTS} слотов и все ${SPECIES.length} видов — получай яйца в Настройках`;
    } else if (promo.kind === 'SPECIES') {
      const sp = speciesOf(promo.species ?? '');
      if (!sp) throw new HttpError(400, 'bad_species');
      if (!sp.free) await addVoucher(tx, userId, sp.id);
      await ensureFreeSlot(tx, userId);
      summary = `Открыт вид «${sp.ru}»: получи яйцо в Настройках`;
    } else if (promo.kind === 'COAT') {
      await tx.petGrant.upsert({ where: { userId_kind_key: { userId, kind: 'COAT', key: `${promo.species}:${promo.coat}` } }, create: { userId, kind: 'COAT', key: `${promo.species}:${promo.coat}` }, update: {} });
      const sp = speciesOf(promo.species ?? '');
      const k = sp?.coats.find((c) => c.id === promo.coat);
      summary = `Открыт окрас «${k?.ru ?? promo.coat}» (${sp?.ru ?? promo.species})`;
    } else if (promo.kind === 'LEVEL_ADD' || promo.kind === 'LEVEL_TO') {
      const star = await tx.pet.findFirst({ where: { userId, isStar: true, status: { in: ['ALIVE', 'HIBERNATING'] } } });
      if (!star) throw new HttpError(409, 'promo_needs_pet'); // нужен живой питомец со звёздочкой; код при этом не тратится
      const target = promo.kind === 'LEVEL_ADD' ? Math.min(MAX_LEVEL, star.level + (promo.amount ?? 0)) : Math.min(MAX_LEVEL, Math.max(star.level, promo.amount ?? star.level));
      if (target <= star.level) throw new HttpError(409, 'promo_no_effect');
      await tx.pet.update({ where: { id: star.id }, data: { level: target, xp: 0 } });
      summary = `${star.name}: теперь ${target} уровень`;
    } else if (promo.kind === 'COINS') {
      await tx.user.update({ where: { id: userId }, data: { mcoins: { increment: promo.amount ?? 0 } } });
      summary = `+${promo.amount} Mcoins`;
    }

    const upd = await tx.petPromo.updateMany({ where: { id: promo.id, active: true, usedCount: { lt: promo.maxUses } }, data: { usedCount: { increment: 1 } } });
    if (upd.count === 0) throw new HttpError(410, 'promo_used_up');
    if (promo.usedCount + 1 >= promo.maxUses) await tx.petPromo.update({ where: { id: promo.id }, data: { active: false } }); // 3 из 3 — код больше не работает
    await tx.petPromoActivation.create({ data: { promoId: promo.id, userId, result: summary.slice(0, 200) } });
    return { kind: promo.kind, summary, left: promo.maxUses - promo.usedCount - 1 };
  });
  return result;
}

/* ─────────────────────────── админ ─────────────────────────── */
export async function adminGrantCoins(username: string, amount: number) {
  const u = await prisma.user.findUnique({ where: { username: username.toLowerCase() }, select: { id: true } });
  if (!u) throw new HttpError(404, 'user_not_found');
  const r = await prisma.user.update({ where: { id: u.id }, data: { mcoins: { increment: amount } }, select: { mcoins: true } });
  return { coins: r.mcoins };
}
