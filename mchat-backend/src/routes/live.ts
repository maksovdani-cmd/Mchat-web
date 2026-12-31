import { Router } from 'express';
import { z } from 'zod';
import { authOf, requireAuth } from '../middleware/auth';
import {
  analytics, chatStream, createProfile, endStream, followHost, joinStream, leaveStream, likeStream, listLive, liveLogout, liveState,
  pingStream, renewToken, setMode, startStream, switchProfile,
} from '../services/live';
import { wrap } from '../utils/errors';

/** MLive — стримы: аккаунт-ник, режимы зритель/стример, эфиры, лайки, чат, подписки, аналитика. */
export const liveRouter = Router();
liveRouter.use(requireAuth);

const id = z.string().min(1).max(40);
const mode = z.enum(['VIEWER', 'STREAMER']);

liveRouter.get('/me', wrap(async (req, res) => res.json(await liveState(authOf(req).userId))));
liveRouter.post('/profile', wrap(async (req, res) => {
  const b = z.object({ nick: z.string().min(1).max(40), mode }).strict().parse(req.body);
  res.json(await createProfile(authOf(req).userId, b.nick, b.mode));
}));
liveRouter.post('/profile/switch', wrap(async (req, res) => {
  const b = z.object({ profileId: id }).strict().parse(req.body);
  res.json(await switchProfile(authOf(req).userId, b.profileId));
}));
liveRouter.post('/mode', wrap(async (req, res) => {
  const b = z.object({ mode }).strict().parse(req.body);
  res.json(await setMode(authOf(req).userId, b.mode));
}));
liveRouter.post('/logout', wrap(async (req, res) => res.json(await liveLogout(authOf(req).userId))));

liveRouter.get('/streams', wrap(async (req, res) => res.json(await listLive(authOf(req).userId))));
liveRouter.post('/streams', wrap(async (req, res) => {
  const b = z.object({ title: z.string().min(1).max(120) }).strict().parse(req.body);
  res.json(await startStream(authOf(req).userId, b.title));
}));
liveRouter.post('/streams/:id/join', wrap(async (req, res) => res.json(await joinStream(authOf(req).userId, id.parse(req.params.id)))));
liveRouter.post('/streams/:id/token', wrap(async (req, res) => res.json(await renewToken(authOf(req).userId, id.parse(req.params.id)))));
liveRouter.post('/streams/:id/leave', wrap(async (req, res) => res.json(await leaveStream(authOf(req).userId, id.parse(req.params.id)))));
liveRouter.post('/streams/:id/ping', wrap(async (req, res) => res.json(await pingStream(authOf(req).userId, id.parse(req.params.id)))));
liveRouter.post('/streams/:id/like', wrap(async (req, res) => {
  const b = z.object({ n: z.number().int().min(1).max(100) }).strict().parse(req.body);
  res.json(await likeStream(authOf(req).userId, id.parse(req.params.id), b.n));
}));
liveRouter.post('/streams/:id/chat', wrap(async (req, res) => {
  const b = z.object({ text: z.string().min(1).max(600) }).strict().parse(req.body);
  res.json(await chatStream(authOf(req).userId, id.parse(req.params.id), b.text));
}));
liveRouter.post('/streams/:id/end', wrap(async (req, res) => res.json(await endStream(authOf(req).userId, id.parse(req.params.id)))));

liveRouter.post('/follow/:hostId', wrap(async (req, res) => res.json(await followHost(authOf(req).userId, id.parse(req.params.hostId), true))));
liveRouter.delete('/follow/:hostId', wrap(async (req, res) => res.json(await followHost(authOf(req).userId, id.parse(req.params.hostId), false))));

liveRouter.get('/analytics', wrap(async (req, res) => res.json(await analytics(authOf(req).userId))));
