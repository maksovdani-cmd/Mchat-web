/* Чистые правила MLive (без базы и сети) — их проверяют тесты tests/live.test.ts. */
import { HttpError } from '../utils/errors';

export const MAX_LIVE_PROFILES = 3;
export const VIEWER_STALE_MS = 70_000;   // зритель не присылал ping — считаем, что вышел
export const HOST_STALE_MS = 45_000;     // стример пропал — эфир завершается сам
export const CHAT_KEEP = 50;
export const CHAT_GAP_MS = 1200;         // не чаще одного сообщения в 1,2 с от одного человека
export const LIKE_GAP_MS = 600;
export const MAX_LIKES_PER_REQUEST = 25;

const RESERVED = new Set(['mchat', 'mlive', 'admin', 'administrator', 'support', 'official', 'moderator', 'system', 'live', 'staff', 'поддержка', 'админ', 'администратор', 'система', 'модератор']);

/** Публичный ник MLive: 3–20 символов, буквы любых языков, цифры, «_» и «.»; не только цифры; не зарезервирован. */
export function cleanNick(raw: string, isAdmin = false): string {
  const n = String(raw ?? '').normalize('NFKC').trim();
  if (!/^[\p{L}\p{N}_.]{3,20}$/u.test(n) || /^[\d_.]+$/.test(n)) throw new HttpError(400, 'live_bad_nick');
  if (!isAdmin && RESERVED.has(n.toLowerCase())) throw new HttpError(400, 'live_nick_reserved');
  return n;
}

const CTRL = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g;
/** Текст сообщения чата: без управляющих и невидимых символов, пробелы сжаты, до 200 символов. */
export function cleanChatText(raw: string): string {
  const t = String(raw ?? '').replace(CTRL, ' ').replace(/\s+/g, ' ').trim();
  if (!t) throw new HttpError(400, 'live_empty_message');
  return t.length > 200 ? t.slice(0, 200) : t;
}
/** Название эфира: 1–60 символов. */
export function cleanTitle(raw: string): string {
  const t = String(raw ?? '').replace(CTRL, ' ').replace(/\s+/g, ' ').trim();
  if (!t) throw new HttpError(400, 'live_title_required');
  return t.length > 60 ? t.slice(0, 60) : t;
}

/**
 * Что можно делать с токеном ZEGO (token04, поле payload):
 * стример входит в комнату и публикует ТОЛЬКО свой поток; зритель — только входит и смотрит (публиковать не может).
 */
export function liveTokenPayload(roomId: string, host: boolean, hostStreamId: string) {
  return host
    ? { room_id: roomId, privilege: { 1: 1, 2: 1 }, stream_id_list: [hostStreamId] }
    : { room_id: roomId, privilege: { 1: 1, 2: 0 }, stream_id_list: null };
}

export interface StreamRow { id: string; title: string; startedAt: Date; endedAt: Date | null; durationSec: number; peakViewers: number; uniqueViewers: number; likes: number; messages: number; newFollowers: number; status: string }
/** Итоги по всем эфирам стримера для вкладки «Аналитика». */
export function totalsOf(rows: StreamRow[]) {
  return rows.reduce((t, r) => ({
    streams: t.streams + 1, seconds: t.seconds + r.durationSec, likes: t.likes + r.likes, uniqueViewers: t.uniqueViewers + r.uniqueViewers,
    peakViewers: Math.max(t.peakViewers, r.peakViewers), newFollowers: t.newFollowers + r.newFollowers, messages: t.messages + r.messages,
  }), { streams: 0, seconds: 0, likes: 0, uniqueViewers: 0, peakViewers: 0, newFollowers: 0, messages: 0 });
}
export const secondsBetween = (a: Date, b: Date) => Math.max(0, Math.round((b.getTime() - a.getTime()) / 1000));
