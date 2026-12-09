import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { promisify } from 'node:util';
import type { RequestHandler } from 'express';

/**
 * Сжатие статики (brotli / gzip) без внешних зависимостей.
 * Зачем: клиент звонков /vendor/zego.js весит ≈2 МБ и раньше отдавался несжатым — на мобильном интернете это были секунды
 * ожидания после «Принять». Сжатая версия делается один раз и лежит в памяти, пока файл не изменится.
 */
const gzipAsync = promisify(zlib.gzip);
const brotliAsync = promisify(zlib.brotliCompress);

const TYPES: Record<string, string> = {
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

const MIN_SIZE = 1024;              // совсем маленькие файлы не сжимаем
const MAX_SIZE = 8 * 1024 * 1024;   // слишком большие отдаём как есть

interface Packed { mtimeMs: number; size: number; body: Buffer }
const cache = new Map<string, Packed>();
const pending = new Map<string, Promise<Packed>>();

async function pack(abs: string, enc: 'br' | 'gzip', mtimeMs: number, size: number): Promise<Packed> {
  const key = `${enc}:${abs}`;
  const hit = cache.get(key);
  if (hit && hit.mtimeMs === mtimeMs && hit.size === size) return hit;
  const running = pending.get(key);
  if (running) return running;
  const job = (async () => {
    const raw = await fs.promises.readFile(abs);
    const body = enc === 'br'
      ? await brotliAsync(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 6, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: raw.length } })
      : await gzipAsync(raw, { level: 9 });
    const packed: Packed = { mtimeMs, size, body };
    cache.set(key, packed);
    return packed;
  })().finally(() => pending.delete(key));
  pending.set(key, job);
  return job;
}

/**
 * @param root          папка со статикой (public)
 * @param cacheControl  значение Cache-Control для конкретного файла
 */
export function staticCompress(root: string, cacheControl: (abs: string) => string): RequestHandler {
  const rootAbs = path.resolve(root);
  return async (req, res, next) => {
    try {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next();
      const ext = path.extname(req.path).toLowerCase();
      const type = TYPES[ext];
      if (!type) return next();
      const accept = String(req.headers['accept-encoding'] || '');
      const enc: 'br' | 'gzip' | null = /\bbr\b/.test(accept) ? 'br' : /\bgzip\b/.test(accept) ? 'gzip' : null;
      if (!enc) return next();

      let rel: string;
      try { rel = decodeURIComponent(req.path); } catch { return next(); }
      const abs = path.join(rootAbs, rel);
      if (abs !== rootAbs && !abs.startsWith(rootAbs + path.sep)) return next(); // выход за пределы public
      if (path.basename(abs) === 'sw.js') return next();                          // у service worker свои заголовки (их ставит express.static)

      const st = await fs.promises.stat(abs).catch(() => null);
      if (!st || !st.isFile() || st.size < MIN_SIZE || st.size > MAX_SIZE) return next();

      const packed = await pack(abs, enc, st.mtimeMs, st.size);
      const etag = `W/"${st.size.toString(16)}-${Math.floor(st.mtimeMs).toString(16)}-${enc}"`;
      res.setHeader('ETag', etag);
      res.setHeader('Vary', 'Accept-Encoding');
      res.setHeader('Cache-Control', cacheControl(abs));
      res.setHeader('Last-Modified', st.mtime.toUTCString());
      if (req.headers['if-none-match'] === etag) { res.status(304).end(); return; }
      res.setHeader('Content-Type', type);
      res.setHeader('Content-Encoding', enc);
      res.setHeader('Content-Length', String(packed.body.length));
      if (req.method === 'HEAD') { res.end(); return; }
      res.end(packed.body);
    } catch {
      next(); // что-то пошло не так — express.static отдаст файл как раньше, без сжатия
    }
  };
}