import type { LiveProfile, LiveStream } from '@prisma/client';
import { prisma } from '../db';
import { config } from '../config';
import { emitToRoom, emitToUser, joinUserToRoom, leaveUserFromRoom } from '../realtime/hub';
import { HttpError } from '../utils/errors';
import { callsEnabled, generateToken04 } from './calls';
import { sendPushToUser } from './push';
import {
  CHAT_GAP_MS, CHAT_KEEP, HOST_STALE_MS, LIKE_GAP_MS, MAX_LIKES_PER_REQUEST, MAX_LIVE_PROFILES, VIEWER_STALE_MS,
  cleanChatText, cleanNick, cleanTitle, liveTokenPayload, secondsBetween, totalsOf,
} from './liveRules';

/* ─────────── состояние идущих эфиров (в памяти: эфир короткий, после перезапуска сервера он завершается) ─────────── */
interface ChatMsg { id: number; pid: string; nick: string; text: string; t: number; host: boolean }
interface Rt {
  id: string; hostProfileId: string; hostUserId: string; roomId: string; hostStreamId: string;
  viewers: Map<string, { userId: string; seen: number }>;
  likes: number; likesBurst: number; messages: number; newFollowers: number; peak: number; unique: number;
  chat: ChatMsg[]; chatSeq: number;
  lastHostPing: number; startedAt: number; dirty: boolean; lastFlush: number;
  lastSent: { v: number; l: number };
  lastChatAt: Map<string, number>; lastLikeAt: Map<string, number>;
}
const live = new Map<string, Rt>();
const room = (id: string) => `live:${id}`;
const TOKEN_TTL = 2 * 3600;

/* ─────────── профили ─────────── */
const profileDto = (p: LiveProfile, followers = 0) => ({ id: p.id, nick: p.nick, mode: p.mode, followers, createdAt: p.createdAt.toISOString() });

async function activeProfile(userId: string): Promise<LiveProfile | null> {
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { liveProfileId: true } });
  if (!u?.liveProfileId) return null;
  const p = await prisma.liveProfile.findUnique({ where: { id: u.liveProfileId } });
  return p && p.userId === userId ? p : null;
}
async function needProfile(userId: string): Promise<LiveProfile> {
  const p = await activeProfile(userId);
  if (!p) throw new HttpError(409, 'live_no_profile');
  return p;
}

export async function liveState(userId: string) {
  const [all, me] = await Promise.all([
    prisma.liveProfile.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } }),
    prisma.user.findUnique({ where: { id: userId }, select: { liveProfileId: true } }),
  ]);
  const act = all.find((p) => p.id === me?.liveProfileId) ?? null;
  const followers = act ? await prisma.liveFollow.count({ where: { hostId: act.id } }) : 0;
  const rt = act ? [...live.values()].find((r) => r.hostProfileId === act.id) : undefined;
  return {
    enabled: callsEnabled(),
    profile: act ? profileDto(act, followers) : null,
    profiles: all.map((p) => ({ id: p.id, nick: p.nick, mode: p.mode })),
    maxProfiles: MAX_LIVE_PROFILES,
    myStreamId: rt?.id ?? null,
  };
}

export async function createProfile(userId: string, nick: string, mode: 'VIEWER' | 'STREAMER') {
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
  const n = cleanNick(nick, u?.role === 'ADMIN');
  const count = await prisma.liveProfile.count({ where: { userId } });
  if (count >= MAX_LIVE_PROFILES) throw new HttpError(409, 'live_too_many_profiles');
  try {
    const p = await prisma.liveProfile.create({ data: { userId, nick: n, nickLower: n.toLowerCase(), mode } });
    await prisma.user.update({ where: { id: userId }, data: { liveProfileId: p.id } });
  } catch (e) {
    if ((e as { code?: string }).code === 'P2002') throw new HttpError(409, 'live_nick_taken');
    throw e;
  }
  return liveState(userId);
}

export async function switchProfile(userId: string, profileId: string) {
  const p = await prisma.liveProfile.findUnique({ where: { id: profileId } });
  if (!p || p.userId !== userId) throw new HttpError(404, 'live_no_profile');
  await prisma.user.update({ where: { id: userId }, data: { liveProfileId: p.id } });
  return liveState(userId);
}

/** «Выйти из MLive»: аккаунты остаются сохранёнными, при следующем входе снова спросят ник и роль. */
export async function liveLogout(userId: string) {
  const p = await activeProfile(userId);
  if (p) {
    for (const r of live.values()) {
      if (r.hostProfileId === p.id) await finishStream(r.id, 'logout');
      else if (r.viewers.has(p.id)) await leaveStream(userId, r.id);
    }
  }
  await prisma.user.update({ where: { id: userId }, data: { liveProfileId: null } });
  return liveState(userId);
}

/** Режим стримера / зрителя (в настройках можно выйти из режима стримера и зайти зрителем, и наоборот). */
export async function setMode(userId: string, mode: 'VIEWER' | 'STREAMER') {
  const p = await needProfile(userId);
  if (mode === 'VIEWER') for (const r of live.values()) if (r.hostProfileId === p.id) await finishStream(r.id, 'mode');
  await prisma.liveProfile.update({ where: { id: p.id }, data: { mode } });
  return liveState(userId);
}

/* ─────────── токены ZEGO ─────────── */
function zegoFor(profileId: string, rt: Rt, host: boolean) {
  if (!callsEnabled()) throw new HttpError(503, 'live_disabled');
  const appId = config.ZEGO_APP_ID!;
  const userId = (host ? 'lh_' : 'lv_') + profileId;
  const token = generateToken04(appId, userId, config.ZEGO_SERVER_SECRET!, TOKEN_TTL, JSON.stringify(liveTokenPayload(rt.roomId, host, rt.hostStreamId)));
  return { token, appId, roomId: rt.roomId, userId, streamId: rt.hostStreamId, server: config.ZEGO_SERVER || `wss://webliveroom${appId}-api.zegocloud.com/ws` };
}

/* ─────────── эфир ─────────── */
const rowDto = (s: LiveStream) => ({
  id: s.id, title: s.title, status: s.status, startedAt: s.startedAt.toISOString(), endedAt: s.endedAt ? s.endedAt.toISOString() : null,
  durationSec: s.status === 'LIVE' ? secondsBetween(s.startedAt, new Date()) : s.durationSec,
  peakViewers: s.peakViewers, uniqueViewers: s.uniqueViewers, likes: s.likes, messages: s.messages, newFollowers: s.newFollowers,
});

export async function startStream(userId: string, titleRaw: string) {
  const p = await needProfile(userId);
  if (p.mode !== 'STREAMER') throw new HttpError(403, 'live_not_streamer');
  const title = cleanTitle(titleRaw);
  if (!callsEnabled()) throw new HttpError(503, 'live_disabled');
  for (const r of [...live.values()]) if (r.hostProfileId === p.id) await finishStream(r.id, 'restart');
  const row = await prisma.liveStream.create({ data: { hostId: p.id, title, roomId: 'tmp' } });
  const roomId = `live_${row.id}`;
  await prisma.liveStream.update({ where: { id: row.id }, data: { roomId } });
  const now = Date.now();
  const rt: Rt = {
    id: row.id, hostProfileId: p.id, hostUserId: userId, roomId, hostStreamId: `${roomId}_host`,
    viewers: new Map(), likes: 0, likesBurst: 0, messages: 0, newFollowers: 0, peak: 0, unique: 0, chat: [], chatSeq: 0,
    lastHostPing: now, startedAt: now, dirty: false, lastFlush: now, lastSent: { v: -1, l: -1 }, lastChatAt: new Map(), lastLikeAt: new Map(),
  };
  live.set(row.id, rt);
  joinUserToRoom(userId, room(row.id));
  notifyFollowers(p, title, row.id).catch(() => { /* пуш не критичен */ });
  return { stream: { id: row.id, title, startedAt: row.startedAt.toISOString() }, zego: zegoFor(p.id, rt, true), host: profileDto(p) };
}

async function notifyFollowers(p: LiveProfile, title: string, streamId: string) {
  const f = await prisma.liveFollow.findMany({ where: { hostId: p.id }, take: 500, select: { follower: { select: { userId: true } } } });
  const ids = [...new Set(f.map((x) => x.follower.userId))];
  for (const uid of ids) {
    try { await sendPushToUser(uid, { title: `🔴 ${p.nick} в эфире`, body: title, tag: `live-${streamId}`, ttl: 1800, urgency: 'normal', data: { url: '/', live: streamId } }); } catch { /* ignore */ }
  }
}

function getRt(id: string): Rt {
  const r = live.get(id);
  if (!r) throw new HttpError(404, 'live_not_found');
  return r;
}

export async function listLive(userId: string) {
  const me = await activeProfile(userId);
  const items = [...live.values()];
  if (!items.length) return { streams: [] };
  const hosts = await prisma.liveProfile.findMany({ where: { id: { in: items.map((r) => r.hostProfileId) } } });
  const [counts, follows, rows] = await Promise.all([
    prisma.liveFollow.groupBy({ by: ['hostId'], where: { hostId: { in: hosts.map((h) => h.id) } }, _count: { _all: true } }),
    me ? prisma.liveFollow.findMany({ where: { followerId: me.id, hostId: { in: hosts.map((h) => h.id) } }, select: { hostId: true } }) : Promise.resolve([]),
    prisma.liveStream.findMany({ where: { id: { in: items.map((r) => r.id) } }, select: { id: true, title: true, startedAt: true } }),
  ]);
  const cnt = new Map(counts.map((c) => [c.hostId, c._count._all]));
  const fol = new Set(follows.map((f) => f.hostId));
  const meta = new Map(rows.map((r) => [r.id, r]));
  const out = items.map((r) => {
    const h = hosts.find((x) => x.id === r.hostProfileId)!;
    const m = meta.get(r.id);
    return { id: r.id, title: m?.title ?? '', startedAt: (m?.startedAt ?? new Date(r.startedAt)).toISOString(), viewers: r.viewers.size, likes: r.likes, mine: r.hostProfileId === me?.id, following: fol.has(h.id), host: { id: h.id, nick: h.nick, followers: cnt.get(h.id) ?? 0 } };
  });
  out.sort((a, b) => Number(b.following) - Number(a.following) || b.viewers - a.viewers);
  return { streams: out };
}

/** Зритель заходит в эфир: уникальный просмотр считается один раз на аккаунт; сокет подписывается на события эфира. */
export async function joinStream(userId: string, id: string) {
  const p = await needProfile(userId);
  const rt = getRt(id);
  const host = await prisma.liveProfile.findUniqueOrThrow({ where: { id: rt.hostProfileId } });
  const isHost = host.id === p.id;
  const first = !rt.viewers.has(p.id);
  if (!isHost) {
    rt.viewers.set(p.id, { userId, seen: Date.now() });
    if (first) {
      const created = await prisma.liveView.createMany({ data: [{ streamId: id, profileId: p.id }], skipDuplicates: true });
      if (created.count > 0) rt.unique++;
    }
    rt.peak = Math.max(rt.peak, rt.viewers.size);
    rt.dirty = true;
  }
  joinUserToRoom(userId, room(id));
  const [followers, following, row] = await Promise.all([
    prisma.liveFollow.count({ where: { hostId: host.id } }),
    prisma.liveFollow.findUnique({ where: { followerId_hostId: { followerId: p.id, hostId: host.id } } }),
    prisma.liveStream.findUniqueOrThrow({ where: { id } }),
  ]);
  return {
    stream: { id, title: row.title, startedAt: row.startedAt.toISOString(), viewers: rt.viewers.size, likes: rt.likes },
    host: { id: host.id, nick: host.nick, followers, following: !!following, isMe: isHost },
    chat: rt.chat.slice(-30),
    zego: zegoFor(p.id, rt, isHost),
  };
}

export async function renewToken(userId: string, id: string) {
  const p = await needProfile(userId);
  const rt = getRt(id);
  return zegoFor(p.id, rt, rt.hostProfileId === p.id);
}

export async function leaveStream(userId: string, id: string) {
  const p = await activeProfile(userId);
  const rt = live.get(id);
  if (p && rt && rt.hostProfileId !== p.id) { rt.viewers.delete(p.id); rt.dirty = true; }
  leaveUserFromRoom(userId, room(id));
  return { ok: true };
}

/** Раз в ~15 секунд: зритель и стример подтверждают, что на месте. Без ping эфир стримера через 45 с завершается сам. */
export async function pingStream(userId: string, id: string) {
  const p = await activeProfile(userId);
  const rt = live.get(id);
  if (!p || !rt) return { ok: false, ended: !rt };
  if (rt.hostProfileId === p.id) rt.lastHostPing = Date.now();
  else { const v = rt.viewers.get(p.id); if (v) v.seen = Date.now(); else rt.viewers.set(p.id, { userId, seen: Date.now() }); }
  return { ok: true, ended: false };
}

export async function likeStream(userId: string, id: string, n: number) {
  const p = await needProfile(userId);
  const rt = getRt(id);
  const now = Date.now();
  if (now - (rt.lastLikeAt.get(p.id) ?? 0) < LIKE_GAP_MS) return { ok: true, skipped: true };
  rt.lastLikeAt.set(p.id, now);
  const k = Math.max(1, Math.min(MAX_LIKES_PER_REQUEST, Math.floor(n) || 1));
  rt.likes += k; rt.likesBurst += k; rt.dirty = true;
  return { ok: true, likes: rt.likes };
}

export async function chatStream(userId: string, id: string, textRaw: string) {
  const p = await needProfile(userId);
  const rt = getRt(id);
  const isHost = rt.hostProfileId === p.id;
  if (!isHost && !rt.viewers.has(p.id)) throw new HttpError(409, 'live_not_joined');
  const text = cleanChatText(textRaw);
  const now = Date.now();
  if (now - (rt.lastChatAt.get(p.id) ?? 0) < CHAT_GAP_MS) throw new HttpError(429, 'live_rate');
  rt.lastChatAt.set(p.id, now);
  const msg: ChatMsg = { id: ++rt.chatSeq, pid: p.id, nick: p.nick, text, t: now, host: isHost };
  rt.chat.push(msg); if (rt.chat.length > CHAT_KEEP) rt.chat.shift();
  rt.messages++; rt.dirty = true;
  emitToRoom(room(id), 'live:chat', { id, msg });
  return { ok: true, msg };
}

export async function followHost(userId: string, hostId: string, on: boolean) {
  const p = await needProfile(userId);
  if (p.id === hostId) throw new HttpError(400, 'live_self_follow');
  const host = await prisma.liveProfile.findUnique({ where: { id: hostId } });
  if (!host) throw new HttpError(404, 'live_not_found');
  if (on) {
    const r = await prisma.liveFollow.createMany({ data: [{ followerId: p.id, hostId }], skipDuplicates: true });
    if (r.count > 0) {
      const rt = [...live.values()].find((x) => x.hostProfileId === hostId);
      if (rt) { rt.newFollowers++; rt.dirty = true; emitToUser(rt.hostUserId, 'live:follow', { id: rt.id, nick: p.nick }); }
    }
  } else await prisma.liveFollow.deleteMany({ where: { followerId: p.id, hostId } });
  return { following: on, followers: await prisma.liveFollow.count({ where: { hostId } }) };
}

async function flush(rt: Rt) {
  rt.dirty = false; rt.lastFlush = Date.now();
  await prisma.liveStream.updateMany({ where: { id: rt.id, status: 'LIVE' }, data: { likes: rt.likes, peakViewers: rt.peak, uniqueViewers: rt.unique, messages: rt.messages, newFollowers: rt.newFollowers, lastPingAt: new Date(rt.lastHostPing) } });
}

/** Завершает эфир, сохраняет итоги и сообщает всем зрителям. */
export async function finishStream(id: string, reason: string) {
  const rt = live.get(id);
  if (!rt) return null;
  live.delete(id);
  const end = new Date();
  const row = await prisma.liveStream.findUnique({ where: { id } });
  const upd = await prisma.liveStream.update({
    where: { id },
    data: { status: 'ENDED', endedAt: end, durationSec: row ? secondsBetween(row.startedAt, end) : 0, likes: rt.likes, peakViewers: rt.peak, uniqueViewers: rt.unique, messages: rt.messages, newFollowers: rt.newFollowers },
  });
  emitToRoom(room(id), 'live:ended', { id, reason });
  for (const v of rt.viewers.values()) leaveUserFromRoom(v.userId, room(id));
  leaveUserFromRoom(rt.hostUserId, room(id));
  return rowDto(upd);
}

export async function endStream(userId: string, id: string) {
  const p = await needProfile(userId);
  const rt = getRt(id);
  if (rt.hostProfileId !== p.id) throw new HttpError(403, 'live_not_host');
  return { summary: await finishStream(id, 'host') };
}

/* ─────────── аналитика стримера ─────────── */
export async function analytics(userId: string) {
  const p = await needProfile(userId);
  const [rows, followers] = await Promise.all([
    prisma.liveStream.findMany({ where: { hostId: p.id }, orderBy: { startedAt: 'desc' }, take: 100 }),
    prisma.liveFollow.count({ where: { hostId: p.id } }),
  ]);
  const live1 = rows.map((r) => { const rt = live.get(r.id); return rt ? { ...r, likes: rt.likes, peakViewers: rt.peak, uniqueViewers: rt.unique, messages: rt.messages, newFollowers: rt.newFollowers } : r; });
  const dtos = live1.map(rowDto);
  return { followers, totals: totalsOf(dtos.map((d) => ({ ...d, startedAt: new Date(d.startedAt), endedAt: d.endedAt ? new Date(d.endedAt) : null }))), streams: dtos };
}

/* ─────────── фоновая работа ─────────── */
let ticking = false;
async function tick() {
  if (ticking) return; ticking = true;
  try {
    const now = Date.now();
    for (const rt of [...live.values()]) {
      for (const [pid, v] of rt.viewers) if (now - v.seen > VIEWER_STALE_MS) { rt.viewers.delete(pid); rt.dirty = true; }
      if (now - rt.lastHostPing > HOST_STALE_MS) { await finishStream(rt.id, 'timeout'); continue; }
      const v = rt.viewers.size;
      if (v !== rt.lastSent.v || rt.likes !== rt.lastSent.l) {
        emitToRoom(room(rt.id), 'live:stats', { id: rt.id, viewers: v, likes: rt.likes, burst: rt.likesBurst });
        rt.lastSent = { v, l: rt.likes }; rt.likesBurst = 0;
      }
      if (rt.dirty && now - rt.lastFlush > 5000) await flush(rt).catch((e) => console.error('live flush', e));
    }
  } finally { ticking = false; }
}

/** Запуск при старте сервера: незавершённые эфиры прошлого запуска закрываются, включается 1-секундный таймер. */
export async function liveBoot() {
  const stale = await prisma.liveStream.findMany({ where: { status: 'LIVE' } });
  for (const s of stale) {
    const end = s.lastPingAt > s.startedAt ? s.lastPingAt : s.startedAt;
    await prisma.liveStream.update({ where: { id: s.id }, data: { status: 'ENDED', endedAt: end, durationSec: secondsBetween(s.startedAt, end) } });
  }
  setInterval(() => { tick().catch((e) => console.error('live tick', e)); }, 1000).unref();
}
