import crypto from 'node:crypto';
import type { Pet, Prisma } from '@prisma/client';
import { SPECIAL_COATS, SPECIES, speciesOf } from './petCatalog';

/* Чистые правила игры (без базы и сети) — их проверяют тесты tests/pets.test.ts. */

/* ─────────────────────────── правила игры ─────────────────────────── */
export const EGG_MS = 5 * 60 * 1000;                 // инкубатор: 5 минут
export const FREE_SLOTS = 2;
export const MAX_SLOTS = 16;
export const MAX_LEVEL = 100;
export const DEATH_MS = 72 * 3600 * 1000;            // 3 дня с пустой миской → смерть
export const PACK_SEC = 24 * 3600;                   // один ежедневный пакет = 24 часа еды (или воды)
export const START_SEC = 12 * 3600;                  // стартовый запас в миске после вылупления
export const bowlCapSec = (level: number) => (level >= 30 ? 72 : 48) * 3600; // с 30 уровня миска/поилка больше
export const xpNeed = (level: number) => (level >= MAX_LEVEL ? 0 : 50 * level);   // как на референсе: 5 ур. → 250 XP
export const slotPrice = (slots: number) => 20 + (slots - FREE_SLOTS) * 10;       // 3-й слот 20, 4-й 30 … 16-й 150
const HUNGER_LETTERS_H = [6, 36, 60];                // через сколько часов голода уходит письмо №1, №2, №3
export const GOLD_EGG_PER_1000 = 5;                         // шанс золотого яйца 5/1000
export const GOLD_REWARDS = [15, 20, 30, 50];
const DAY_TZ_MIN = Number.isFinite(Number(process.env.PET_DAY_TZ_OFFSET_MIN)) && process.env.PET_DAY_TZ_OFFSET_MIN ? Number(process.env.PET_DAY_TZ_OFFSET_MIN) : 360; // «новый день» для пакетов корма: UTC+6 по умолчанию

/** День для выдачи пакетов корма и воды (YYYY-MM-DD) со сдвигом PET_DAY_TZ_OFFSET_MIN. */
export const dayKey = (d: Date) => new Date(d.getTime() + DAY_TZ_MIN * 60_000).toISOString().slice(0, 10);

/** Опыт в час: растёт с уровнем; у платных видов с 50 уровня +25% к скорости фарма. */
export function xpPerHour(level: number, species: string): number {
  const base = 12 + level * 1.5;
  const sp = speciesOf(species);
  return base * (sp && !sp.free && level >= 50 ? 1.25 : 1);
}

export function addXp(level: number, xp: number, amount: number) {
  let lv = level, x = xp + amount;
  while (lv < MAX_LEVEL && x >= xpNeed(lv)) { x -= xpNeed(lv); lv++; }
  if (lv >= MAX_LEVEL) { lv = MAX_LEVEL; x = 0; }
  return { level: lv, xp: x };
}

/* ─────────────────────────── расчёт времени ─────────────────────────── */
export type Patch = Prisma.PetUpdateManyMutationInput;
export interface Advance { patch: Patch; letter: number | null; died: boolean }

/**
 * Чистая функция: что произошло с живым питомцем с lastTickAt до now.
 * Пока в миске есть и еда, и вода — копится опыт (даже когда приложение закрыто). Когда любое из двух кончилось — запускается
 * отсчёт голода (hungerSince); 72 часа голода = смерть.
 */
export function advance(p: Pet, now: Date): Advance | null {
  if (p.status !== 'ALIVE') return null;
  const elapsed = Math.max(0, Math.floor((now.getTime() - p.lastTickAt.getTime()) / 1000));
  if (elapsed === 0) return null;
  const avail = Math.min(p.foodSec, p.waterSec);
  const active = Math.min(elapsed, avail);

  let level = p.level, xp = p.xp, rem = active, guard = 0;
  while (rem > 0 && level < MAX_LEVEL && guard++ < 200) {
    const rate = xpPerHour(level, p.species) / 3600;
    const t = (xpNeed(level) - xp) / rate;
    if (t <= rem) { rem -= t; level++; xp = 0; } else { xp += rem * rate; rem = 0; }
  }
  if (level >= MAX_LEVEL) { level = MAX_LEVEL; xp = 0; }

  let hungerSince = p.hungerSince;
  if (active < elapsed && !hungerSince) hungerSince = new Date(p.lastTickAt.getTime() + active * 1000);

  const patch: Patch = { level, xp, foodSec: p.foodSec - active, waterSec: p.waterSec - active, lastTickAt: now, hungerSince };
  let letter: number | null = null;
  let died = false;
  if (hungerSince) {
    const hungry = now.getTime() - hungerSince.getTime();
    if (hungry >= DEATH_MS) {
      died = true;
      patch.status = 'DEAD';
      patch.diedAt = new Date(hungerSince.getTime() + DEATH_MS);
      patch.manualHibernation = false;
    } else {
      let stage = 0;
      HUNGER_LETTERS_H.forEach((h, i) => { if (hungry >= h * 3600_000) stage = i + 1; });
      if (stage > p.letterStage) { patch.letterStage = stage; letter = stage; }
    }
  }
  return { patch, letter, died };
}

export const letterText = (name: string, stage: number) =>
  stage === 1 ? `${name}: тебя давно нет, и у меня опустела миска… Загляни, пожалуйста 🐾`
  : stage === 2 ? `${name}: я очень голоден. Без еды и воды я долго не продержусь…`
  : `${name}: это последнее письмо. Ещё немного — и я не дождусь тебя…`;


export function hibernatePatch(p: Pet, now: Date, manual: boolean): Patch {
  const carry = p.hungerSince ? Math.max(0, Math.floor((now.getTime() - p.hungerSince.getTime()) / 1000)) : 0;
  const eggCarry = p.nextEggAt ? Math.max(0, Math.floor((p.nextEggAt.getTime() - now.getTime()) / 1000)) : p.eggCarrySec;
  return { status: 'HIBERNATING', manualHibernation: manual, hungerSince: null, hungerCarrySec: carry, nextEggAt: null, eggCarrySec: eggCarry, lastTickAt: now };
}
export function wakePatch(p: Pet, now: Date): Patch {
  return {
    status: 'ALIVE', manualHibernation: false, lastTickAt: now,
    hungerSince: p.hungerCarrySec > 0 ? new Date(now.getTime() - p.hungerCarrySec * 1000) : null, hungerCarrySec: 0,
    nextEggAt: p.species === 'chicken' ? new Date(now.getTime() + (p.eggCarrySec > 0 ? p.eggCarrySec : 24 * 3600) * 1000) : null, eggCarrySec: 0,
  };
}


const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const rnd = (n: number) => Array.from({ length: n }, () => CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)]).join('');
export const newPromoCode = () => `MCH-${rnd(4)}-${rnd(4)}`;
export function normalizePromo(raw: string): string {
  const s = String(raw ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return /^MCH[A-Z0-9]{8}$/.test(s) ? `MCH-${s.slice(3, 7)}-${s.slice(7)}` : '';
}

export type PromoKind = 'ALL' | 'SPECIES' | 'COAT' | 'LEVEL_ADD' | 'LEVEL_TO' | 'COINS';
export interface PromoSpec { kind: PromoKind; species?: string; coat?: string; amount?: number; label: string }

/** Полный набор для выпуска: все животные сразу, каждый вид, окрасы, повышение уровней. (+ Mcoins — дополнительно.) */
export function fullPromoSpecs(): PromoSpec[] {
  const out: PromoSpec[] = [{ kind: 'ALL', label: `ВСЕ животные: ${MAX_SLOTS} слотов + доступ ко всем ${SPECIES.length} видам` }];
  for (const s of SPECIES) out.push({ kind: 'SPECIES', species: s.id, label: `Вид: ${s.ru} (${s.id})` });
  for (const k of SPECIAL_COATS) out.push({ kind: 'COAT', species: k.species, coat: k.coat, label: `Окрас: ${k.ru} (${k.species}:${k.coat})` });
  out.push({ kind: 'LEVEL_ADD', amount: 10, label: 'Уровень +10' }, { kind: 'LEVEL_ADD', amount: 20, label: 'Уровень +20' }, { kind: 'LEVEL_TO', amount: 100, label: 'Сразу 100 уровень' });
  out.push({ kind: 'COINS', amount: 50, label: '50 Mcoins' }, { kind: 'COINS', amount: 200, label: '200 Mcoins' });
  return out;
}

