import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { authOf, requireAdmin, requireAuth } from '../middleware/auth';
import {
  adminGrantCoins, buryPet, buySlot, collectChickenEgg, createEgg, createPromos, feedPet, fullPromoSpecs, guestPetOf, listLetters, listPromos,
  myPets, readLetters, redeemPromo, renamePet, setGlow, setHeart, setHibernation, setMaterial, setStar, type PromoSpec,
} from '../services/pets';
import { wrap } from '../utils/errors';

export const petsRouter = Router();
petsRouter.use(requireAuth);

// Перебор промокодов: не больше 12 попыток за 10 минут на человека
const promoLimiter = rateLimit({
  windowMs: 10 * 60_000, limit: 12, standardHeaders: 'draft-7', legacyHeaders: false,
  keyGenerator: (req) => req.auth?.userId ?? req.ip ?? 'anon', message: { error: 'rate_limited' },
});
const id = z.string().min(1).max(40);

/** Всё про моих питомцев: монеты, слоты, список, каталог видов (с учётом открытого промокодами). */
petsRouter.get('/me', wrap(async (req, res) => res.json(await myPets(authOf(req).userId))));

/** Чужой профиль: только питомец со звёздочкой (или pet: null). */
petsRouter.get('/user/:username', wrap(async (req, res) => {
  const username = z.string().trim().min(1).max(40).parse(req.params.username);
  res.json({ pet: await guestPetOf(authOf(req).userId, username) });
}));

/** «Получить яйцо»: вид + порода/окрас + имя → яйцо, вылупится через 5 минут. */
petsRouter.post('/egg', wrap(async (req, res) => {
  const b = z.object({
    species: z.string().min(1).max(30), breed: z.string().max(30).optional(), coat: z.string().max(30).optional(),
    name: z.string().min(1).max(40), eggSkin: z.number().int().min(0).max(5).optional(),
  }).strict().parse(req.body);
  res.json({ pet: await createEgg(authOf(req).userId, b) });
}));

petsRouter.post('/slots/buy', wrap(async (req, res) => res.json(await buySlot(authOf(req).userId))));

petsRouter.post('/promo/redeem', promoLimiter, wrap(async (req, res) => {
  const { code } = z.object({ code: z.string().min(1).max(40) }).strict().parse(req.body);
  const r = await redeemPromo(authOf(req).userId, code);
  res.json({ ...r, state: await myPets(authOf(req).userId) });
}));

petsRouter.get('/letters', wrap(async (req, res) => res.json({ letters: await listLetters(authOf(req).userId) })));
petsRouter.post('/letters/read', wrap(async (req, res) => { await readLetters(authOf(req).userId); res.json({ ok: true }); }));

petsRouter.post('/:id/star', wrap(async (req, res) => res.json(await setStar(authOf(req).userId, id.parse(req.params.id)))));
petsRouter.post('/:id/hibernate', wrap(async (req, res) => {
  const { on } = z.object({ on: z.boolean() }).strict().parse(req.body);
  res.json({ pet: await setHibernation(authOf(req).userId, id.parse(req.params.id), on) });
}));
petsRouter.post('/:id/feed', wrap(async (req, res) => {
  const { what } = z.object({ what: z.enum(['food', 'water']) }).strict().parse(req.body);
  res.json({ pet: await feedPet(authOf(req).userId, id.parse(req.params.id), what) });
}));
petsRouter.post('/:id/collect-egg', wrap(async (req, res) => res.json(await collectChickenEgg(authOf(req).userId, id.parse(req.params.id)))));
petsRouter.post('/:id/rename', wrap(async (req, res) => {
  const { name } = z.object({ name: z.string().min(1).max(40) }).strict().parse(req.body);
  res.json({ pet: await renamePet(authOf(req).userId, id.parse(req.params.id), name) });
}));
petsRouter.post('/:id/material', wrap(async (req, res) => {
  const { material } = z.object({ material: z.string().max(12) }).strict().parse(req.body);
  res.json({ pet: await setMaterial(authOf(req).userId, id.parse(req.params.id), material) });
}));
petsRouter.post('/:id/glow', wrap(async (req, res) => {
  const { color } = z.object({ color: z.string().max(9).nullable() }).strict().parse(req.body);
  res.json({ pet: await setGlow(authOf(req).userId, id.parse(req.params.id), color) });
}));
petsRouter.post('/:id/heart', wrap(async (req, res) => {
  const { mediaId } = z.object({ mediaId: z.string().min(1).max(40).nullable() }).strict().parse(req.body);
  res.json({ pet: await setHeart(authOf(req).userId, id.parse(req.params.id), mediaId) });
}));
petsRouter.delete('/:id', wrap(async (req, res) => res.json(await buryPet(authOf(req).userId, id.parse(req.params.id)))));

// ───────── только администратор (роль берётся из БД при каждом запросе) ─────────
/** Генератор промокодов: preset «full» — весь набор; либо один тип с нужным количеством. По 3 активации на код. */
petsRouter.post('/admin/promos/generate', requireAdmin, wrap(async (req, res) => {
  const b = z.object({
    preset: z.literal('full').optional(),
    kind: z.enum(['ALL', 'SPECIES', 'COAT', 'LEVEL_ADD', 'LEVEL_TO', 'COINS']).optional(),
    species: z.string().max(30).optional(), coat: z.string().max(30).optional(), amount: z.number().int().optional(),
    count: z.number().int().min(1).max(50).optional(),
  }).strict().parse(req.body);
  let specs: PromoSpec[];
  if (b.preset === 'full') specs = fullPromoSpecs();
  else {
    if (!b.kind) throw new z.ZodError([]);
    const one: PromoSpec = { kind: b.kind, species: b.species, coat: b.coat, amount: b.amount, label: `${b.kind}${b.species ? ' ' + b.species : ''}${b.coat ? ':' + b.coat : ''}${b.amount ? ' ' + b.amount : ''}` };
    specs = Array.from({ length: b.count ?? 1 }, () => one);
  }
  res.json({ promos: await createPromos(specs) });
}));
petsRouter.get('/admin/promos', requireAdmin, wrap(async (_req, res) => res.json({ promos: await listPromos() })));
petsRouter.post('/admin/coins', requireAdmin, wrap(async (req, res) => {
  const b = z.object({ username: z.string().trim().min(1).max(40), amount: z.number().int().min(1).max(1_000_000) }).strict().parse(req.body);
  res.json(await adminGrantCoins(b.username, b.amount));
}));
