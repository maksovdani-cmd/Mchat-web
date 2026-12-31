import http from 'node:http';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import express, { type ErrorRequestHandler } from 'express';
import helmet from 'helmet';
import { ZodError } from 'zod';
import { config } from './config';
import { prisma } from './db';
import { checkMediaIntegrity } from './services/media';
import { verifyZegoKeys } from './services/calls';
import { sanitizeStoredNames } from './utils/validate';
import { apiLimiter, noStore, originGuard } from './middleware/security';
import { staticCompress } from './middleware/staticCompress';
import { initSocket } from './realtime/socket';
import { authRouter } from './routes/auth';
import { chatsRouter } from './routes/chats';
import { friendsRouter } from './routes/friends';
import { mediaRouter } from './routes/media';
import { momentsRouter } from './routes/moments';
import { messagesRouter } from './routes/messages';
import { postsRouter, storiesRouter } from './routes/posts';
import { purgeExpiredAndBroadcast, purgeViewOnceAndBroadcast } from './services/messaging';
import { purgeExpiredStories } from './services/posts';
import { verificationRouter } from './routes/verification';
import { callsRouter } from './routes/calls';
import { supportRouter } from './routes/support';
import { stickersRouter } from './routes/stickers';
import { expireVerifications } from './services/verification';
import { pushRouter } from './routes/push';
import { titlesRouter } from './routes/titles';
import { usersRouter } from './routes/users';
import { securityRouter } from './routes/security';
import { newsRouter } from './routes/news';
import { petsRouter } from './routes/pets';
import { liveRouter } from './routes/live';
import { liveBoot } from './services/live';
import { seedPromosFromFile, tickAllPets } from './services/pets';
import { ensureSystemAccounts } from './services/system';
import { expireStaleAlerts } from './services/security';
import { ensureUploadDir, storageMode } from './services/storage';
import { HttpError } from './utils/errors';

const app = express();
app.set('trust proxy', config.TRUST_PROXY); // корректный req.ip и req.protocol за Caddy/nginx
app.disable('x-powered-by');

// В проде: только HTTPS (а значит, и только WSS)
app.use((req, res, next) => {
  if (config.isProd && req.path !== '/healthz' && req.path !== '/ping' && req.protocol !== 'https') {
    return res.redirect(301, `${config.appOrigin}${req.originalUrl}`);
  }
  next();
});

const wsOrigin = config.appOrigin.replace(/^http/, 'ws');
// ZEGOCLOUD (звонки): веб-клиент ходит на их серверы по https (проверка/логирование) и wss (сигналинг).
// Сам клиент грузится из /vendor или с cdn.jsdelivr.net; медиа идёт по WebRTC и CSP не затрагивается.
// SDK выбирает серверы из семейства доменов cool<буква>cloud.com (coolgcloud, coolbcloud, coolzcloud…), поэтому разрешаем все буквы.
const zegoDomains = [
  'zegocloud.com', 'zego.im',
  ...'abcdefghijklmnopqrstuvwxyz'.split('').map((c) => `cool${c}cloud.com`),
];
// происхождение публичного бакета (если задан S3_PUBLIC_URL) — чтобы браузер мог играть/скачивать файлы прямо из облака
const cloudOrigin: string[] = (() => { try { return config.s3PublicBase ? [new URL(config.s3PublicBase).origin] : []; } catch { return []; } })();
const zegoConnect = zegoDomains.flatMap((d) => [`https://*.${d}`, `wss://*.${d}`]);
app.use(
  helmet({
    hsts: config.isProd ? { maxAge: 63072000, includeSubDomains: true } : false,
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'self'"],
        // 'unsafe-inline' нужен, пока в вёрстке есть onclick="..." и <script> внутри HTML.
        // Когда перейдёшь на addEventListener — можно убрать и получить сильную защиту от XSS.
        // cdn.jsdelivr.net — запасной источник клиента ZEGOCLOUD, если локальный файл в /vendor не загрузился
        // 'wasm-unsafe-eval' — MediaPipe Face Landmarker (маски в видеозвонках) работает на WebAssembly
        scriptSrc: ["'self'", "'unsafe-inline'", "'wasm-unsafe-eval'", 'https://cdn.jsdelivr.net'],
        scriptSrcAttr: ["'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
        mediaSrc: ["'self'", 'data:', 'blob:', ...cloudOrigin],
        // data:/blob: нужны, чтобы превью видео и медиа историй из памяти браузера можно было загрузить на сервер
        // cdn.jsdelivr.net и storage.googleapis.com — файлы и модель MediaPipe (маски в видеозвонках)
        connectSrc: ["'self'", wsOrigin, 'data:', 'blob:', 'https://cdn.jsdelivr.net', 'https://storage.googleapis.com', ...cloudOrigin, ...zegoConnect],
        workerSrc: ["'self'", 'blob:'],
        frameSrc: ["'self'"],
        manifestSrc: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
        ...(config.isProd ? { upgradeInsecureRequests: [] } : {}),
      },
    },
  }),
);

// Браузерные возможности отдаём только своей странице: камера/микрофон (звонки, кружки), показ экрана; остальное закрыто
app.use((_req, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), display-capture=(self), geolocation=(), payment=(), usb=(), interest-cohort=()');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  next();
});

app.use(cookieParser());
app.use(express.json({ limit: '64kb' }));

// Лёгкий эндпоинт для «пинга»: не трогает базу, просто отвечает 200
app.get('/ping', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).send('ok');
});

app.get('/healthz', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ ok: true });
  } catch {
    res.status(503).json({ ok: false });
  }
});

// ── API ──
app.use('/api', (_req, res, next) => { res.setHeader('X-Robots-Tag', 'noindex, nofollow'); next(); }, noStore, apiLimiter, originGuard);
app.use('/api/auth', authRouter);
app.use('/api/push', pushRouter);
app.use('/api/chats', chatsRouter);
app.use('/api/messages', messagesRouter);
app.use('/api/friends', friendsRouter);
app.use('/api/media', mediaRouter);
app.use('/api/posts', postsRouter);
app.use('/api/stories', storiesRouter);
app.use('/api/moments', momentsRouter);
app.use('/api/verification', verificationRouter);
app.use('/api/calls', callsRouter);
app.use('/api/support', supportRouter);
app.use('/api/stickers', stickersRouter);
app.use('/api/titles', titlesRouter);
app.use('/api/security', securityRouter);
app.use('/api/news', newsRouter);
app.use('/api/pets', petsRouter);
app.use('/api/live', liveRouter);
app.use('/api', usersRouter); // /api/me, /api/users/*, /api/me/devices
app.use('/api', (_req, res) => res.status(404).json({ error: 'not_found' }));

// ── Фронтенд (твои HTML/CSS/JS лежат в public/) ──
const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const NO_CACHE_FILES = /(sw\.js|index\.html|mchat-textsplit\.js|mchat-drafts\.js|manifest\.webmanifest|mchat-api\.js|mchat-ext\.js|mchat-fixes\.js|mchat-fixes\.css|mchat-features\.js|mchat-features\.css|mchat-series[0-9]\.(js|css)|Mchat-series[0-9]\.(js|css)|mchat-player\.(js|css)|mchat-pets(-art|-scene)?\.(js|css)|mchat-live(-i18n|-ghost)?\.(js|css)|mchat-system\.(js|css)|i18n\.js|masks\.js|script\.js|style\.css)$/;
// Клиент звонков (/vendor/zego.js, ≈2 МБ): версия указана в адресе (?v=…), поэтому его можно кэшировать надолго.
// Заменяя файл, меняй MX_ZEGO_VERSION в script.js.
const isVendor = (abs: string) => abs.split(path.sep).includes('vendor');

// Сжатие (brotli/gzip) для js/css/html/json — раньше всё отдавалось как есть, а zego.js — это 2 МБ
app.use(staticCompress(PUBLIC_DIR, (abs) => (isVendor(abs) ? 'public, max-age=31536000, immutable' : NO_CACHE_FILES.test(abs) ? 'no-cache' : 'public, max-age=0')));
app.use(
  express.static(PUBLIC_DIR, {
    setHeaders(res, filePath) {
      if (isVendor(filePath)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      else if (NO_CACHE_FILES.test(filePath)) res.setHeader('Cache-Control', 'no-cache');
      if (filePath.endsWith('sw.js')) res.setHeader('Service-Worker-Allowed', '/');
    },
  }),
);

// Адреса вида /profile/anna и /join/abc123 открывают то же одностраничное приложение;
// дальше по адресу решает script.js (открыть профиль / вступить в группу).
app.get(['/profile/:username', '/join/:code'], (_req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow'); // профили и приглашения — приватные данные, в поиск не попадают
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

const onError: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) return void res.status(err.status).json({ error: err.code });
  if (err instanceof ZodError) return void res.status(400).json({ error: 'bad_request' });
  if ((err as { type?: string }).type === 'entity.parse.failed') return void res.status(400).json({ error: 'bad_json' });
  if ((err as { type?: string }).type === 'entity.too.large') return void res.status(413).json({ error: 'too_large' });
  console.error(err);
  res.status(500).json({ error: 'server_error' });
};
app.use(onError);

ensureUploadDir();
if (config.isProd && storageMode === 'disk') {
  console.warn('[storage] Файлы хранятся на диске сервера и пропадут при следующем деплое. Задай CLOUDINARY_* (рекомендуется) или S3_* (см. docs/STORAGE.md), чтобы они жили в облаке.');
}
sanitizeStoredNames(prisma as never).catch((e) => console.error('sanitize names', e));   // чистим «битые» имена, оставшиеся в базе
checkMediaIntegrity().catch((e) => console.error('media integrity', e));                 // все ли файлы из БД на месте
const server = http.createServer(app);
const io = initSocket(server);

// Официальные аккаунты Mchat (Безопасность и Новости): создаются/восстанавливаются при каждом старте
ensureSystemAccounts().catch((e) => console.error('system accounts', e));
setInterval(() => expireStaleAlerts().catch((e) => console.error('expire login alerts', e)), 60 * 1000).unref(); // неподтверждённые входы отменяются по таймеру

// Питомцы: вылупление яйца, голод, письма и смерть наступают вовремя, даже когда владелец не заходит в приложение
tickAllPets().catch((e) => console.error('pets tick', e));
setInterval(() => tickAllPets().catch((e) => console.error('pets tick', e)), 10 * 60 * 1000).unref();
liveBoot().catch((e) => console.error('live boot', e)); // MLive: закрыть «зависшие» эфиры прошлого запуска и включить таймер статистики
seedPromosFromFile().catch((e) => console.error('pet promos seed', e)); // готовые промокоды из prisma/pet-promos.json (повторно не дублируются)

const expireNow = () => expireVerifications().catch((e) => console.error('expire verifications', e));
expireNow();
setInterval(expireNow, 5 * 60 * 1000).unref(); // срок галочки вышел — она исчезает (проверка раз в 5 минут)
setInterval(() => purgeExpiredAndBroadcast().catch((e) => console.error('purge disappearing messages', e)), 60 * 1000).unref(); // «очистка чата через 24 часа»
setInterval(() => purgeViewOnceAndBroadcast().catch((e) => console.error('purge view-once', e)), 2 * 60 * 1000).unref(); // одноразовые медиа, которые открыли и бросили
setInterval(() => purgeExpiredStories().catch((e) => console.error('purge stories', e)), 60 * 60 * 1000).unref();

// Чтобы бесплатный Render не засыпал (он усыпляет сервис после ~15 минут без входящих запросов):
// сервер сам стучится на свой публичный /ping — запрос идёт через прокси Render и считается активностью.
// Интервал по умолчанию 5 минут (до порога сна успевает пройти несколько запросов, а не один); можно поменять переменной KEEPALIVE_MINUTES (1–14).
// ВАЖНО: самопинг только НЕ даёт заснуть. Если Render всё же усыпил сервис (перезапуск, лимит часов), разбудить его может лишь внешний
// запрос — поэтому дополнительно поставь бесплатный монитор (UptimeRobot / cron-job.org) на https://<твой-адрес>/ping раз в 5 минут.
// Адрес берём из RENDER_EXTERNAL_URL (его Render задаёт сам), иначе из APP_URL. Только в проде.
if (config.isProd || process.env.RENDER) {   // RENDER задаёт сам Render — самопинг работает, даже если NODE_ENV указан неверно
  const SERVER_URL = (process.env.RENDER_EXTERNAL_URL || config.appOrigin).replace(/\/+$/, '');
  const everyMin = Math.min(14, Math.max(1, Number(process.env.KEEPALIVE_MINUTES) || 5));
  if (/localhost|127\.0\.0\.1|\[::1\]/.test(SERVER_URL)) console.warn('⚠️ Самопинг стучится на', SERVER_URL, '— это не публичный адрес, Render он не удержит. Задай APP_URL=https://<твой-сервис>.onrender.com');
  const selfPing = (attempt = 1) => {
    const t0 = Date.now();
    const retry = () => { if (attempt < 3) setTimeout(() => selfPing(attempt + 1), 20_000).unref(); };
    fetch(`${SERVER_URL}/ping`, { cache: 'no-store', signal: AbortSignal.timeout(15_000), headers: { 'user-agent': 'mchat-keepalive' } })
      .then((r) => {
        console.log(`🏓 пинг ${r.status} за ${Date.now() - t0} мс (${SERVER_URL}/ping)`);
        if (!r.ok) retry();
      })
      .catch((e) => { console.error('🏓 пинг не прошёл:', e instanceof Error ? e.message : e, '→', SERVER_URL); retry(); });
  };
  console.log(`🏓 самопинг включён: каждые ${everyMin} мин → ${SERVER_URL}/ping`);
  setTimeout(() => selfPing(), 30_000).unref();
  setInterval(() => selfPing(), everyMin * 60 * 1000).unref();
} else {
  console.log('🏓 самопинг выключен: NODE_ENV не production');
}

// Через 5 секунд после запуска сервер сам спрашивает у ZEGO, подходят ли ключи, и пишет ответ в лог (видно в Render → Logs)
if (config.ZEGO_APP_ID && config.ZEGO_SERVER_SECRET) setTimeout(() => { verifyZegoKeys().then((m) => console.log(m)).catch(() => { /* не критично */ }); }, 5_000).unref();

// Звонки: показываем в логах, настроены ли ключи ZEGOCLOUD (сами ключи не печатаем)
console.log(config.ZEGO_APP_ID && config.ZEGO_SERVER_SECRET
  ? `📞 звонки ZEGO включены: AppID ${config.ZEGO_APP_ID}, ServerSecret ${config.ZEGO_SERVER_SECRET.length} символов`
  : '📞 звонки выключены: нет ZEGO_APP_ID или ZEGO_SERVER_SECRET');
setTimeout(() => { verifyZegoKeys().then((m) => console.log(m)).catch(() => {}); }, 5_000).unref();

server.listen(config.PORT, () => {
  console.log(`✅ Mchat запущен: ${config.appOrigin}  (порт ${config.PORT}, ${config.NODE_ENV})`);
});

const shutdown = async () => {
  console.log('Останавливаю сервер…');
  io.close();
  server.close();
  await prisma.$disconnect();
  process.exit(0);
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);