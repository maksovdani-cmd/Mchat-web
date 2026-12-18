import assert from 'node:assert/strict';
import test from 'node:test';
import type { Pet } from '@prisma/client';
import { SPECIES, SPECIAL_COATS } from '../src/services/petCatalog';
import { DEATH_MS, advance, bowlCapSec, hibernatePatch, normalizePromo, wakePatch, xpNeed, xpPerHour } from '../src/services/petRules';

const T0 = new Date('2026-12-18T10:00:00Z');
const mk = (o: Partial<Pet> = {}): Pet => ({
  id: 'p1', userId: 'u1', name: 'Рекс', species: 'dog', breed: 'husky', coat: 'bw', eggSkin: 0, status: 'ALIVE', isStar: true, manualHibernation: false,
  level: 1, xp: 0, foodSec: 12 * 3600, waterSec: 12 * 3600, lastFoodDay: null, lastWaterDay: null, lastTickAt: T0, hungerSince: null, hungerCarrySec: 0,
  letterStage: 0, bornAt: T0, hatchAt: T0, hatchedAt: T0, diedAt: null, nextEggAt: null, eggCarrySec: 0, material: null, glowColor: null, heartMediaId: null,
  createdAt: T0, updatedAt: T0, ...o,
} as Pet);
const after = (h: number) => new Date(T0.getTime() + h * 3600_000);

test('каталог: все названные в ТЗ виды (3 бесплатных + 14 платных), курица 40 Mcoins', () => {
  assert.equal(SPECIES.length, 17);
  assert.equal(SPECIES.filter((s) => !s.free).length, 14);
  assert.deepEqual(SPECIES.filter((s) => s.free).map((s) => s.id), ['cat', 'dog', 'parrot']);
  assert.equal(SPECIES.find((s) => s.id === 'chicken')!.price, 40);
  assert.ok(SPECIAL_COATS.some((c) => c.species === 'jaguar' && c.coat === 'melanist'));
});

test('уровень 5 → 250 XP (как на референсе)', () => assert.equal(xpNeed(5), 250));

test('офлайн-опыт копится, пока в миске есть еда и вода', () => {
  const r = advance(mk(), after(5))!;
  assert.ok((r.patch.xp as number) > 0 || (r.patch.level as number) > 1);
  assert.equal(r.patch.foodSec, 12 * 3600 - 5 * 3600);
  assert.equal(r.patch.hungerSince, null);
});

test('чем выше уровень, тем больше XP в час; платный вид с 50 ур. быстрее на 25%', () => {
  assert.ok(xpPerHour(40, 'dog') > xpPerHour(5, 'dog'));
  assert.equal(xpPerHour(50, 'tiger'), xpPerHour(50, 'dog') * 1.25);
  assert.equal(xpPerHour(49, 'tiger'), xpPerHour(49, 'dog'));
});

test('миска опустела → стартует голод, письма приходят по этапам', () => {
  const r1 = advance(mk(), after(12 + 7))!;
  assert.equal(r1.patch.foodSec, 0);
  assert.equal((r1.patch.hungerSince as Date).getTime(), after(12).getTime());
  assert.equal(r1.letter, 1);
  const r2 = advance(mk({ hungerSince: after(12), letterStage: 1, foodSec: 0, waterSec: 0, lastTickAt: after(19) }), after(12 + 40))!;
  assert.equal(r2.letter, 2);
  assert.equal(r2.died, false);
});

test('смерть ровно через 72 часа голода: DEAD + дата смерти', () => {
  const r = advance(mk({ foodSec: 0, waterSec: 0, hungerSince: T0, letterStage: 3 }), new Date(T0.getTime() + DEATH_MS + 1000))!;
  assert.equal(r.died, true);
  assert.equal(r.patch.status, 'DEAD');
  assert.equal((r.patch.diedAt as Date).getTime(), T0.getTime() + DEATH_MS);
  assert.equal(advance(mk({ foodSec: 0, waterSec: 0, hungerSince: T0 }), new Date(T0.getTime() + DEATH_MS - 60_000))!.died, false);
});

test('спячка не тратит еду и не убивает; голод продолжается после пробуждения', () => {
  assert.equal(advance(mk({ status: 'HIBERNATING' }), after(100)), null);
  const hp = hibernatePatch(mk({ hungerSince: after(0), foodSec: 0, waterSec: 0 }), after(10), true);
  assert.equal(hp.hungerCarrySec, 10 * 3600);
  const wake = wakePatch(mk({ status: 'HIBERNATING', hungerCarrySec: 10 * 3600 }), after(500));
  assert.equal((wake.hungerSince as Date).getTime(), after(500 - 10).getTime());
});

test('уровень 100 — потолок, лишний опыт не копится', () => {
  const r = advance(mk({ level: 99, xp: 4949 }), after(24))!;
  assert.equal(r.patch.level, 100);
  assert.equal(r.patch.xp, 0);
});

test('миска/поилка с 30 уровня больше', () => assert.ok(bowlCapSec(30) > bowlCapSec(29)));

test('промокод: формат и нормализация', () => {
  assert.equal(normalizePromo('mch-ab12-cd34'), 'MCH-AB12-CD34');
  assert.equal(normalizePromo(' mchab12cd34 '), 'MCH-AB12-CD34');
  assert.equal(normalizePromo('hello'), '');
});
