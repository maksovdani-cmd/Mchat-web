import { Router } from 'express';
import { authOf, requireAuth } from '../middleware/auth';
import { resolveLoginAlert } from '../services/security';
import { wrap } from '../utils/errors';

export const securityRouter = Router();

securityRouter.post('/alerts/:id/confirm', requireAuth, wrap(async (req, res) => {
  const { userId, sessionId, deviceId } = authOf(req);
  res.json(await resolveLoginAlert(userId, { sessionId, deviceId }, req.params.id, 'CONFIRM'));
}));

securityRouter.post('/alerts/:id/deny', requireAuth, wrap(async (req, res) => {
  const { userId, sessionId, deviceId } = authOf(req);
  res.json(await resolveLoginAlert(userId, { sessionId, deviceId }, req.params.id, 'DENY'));
}));
