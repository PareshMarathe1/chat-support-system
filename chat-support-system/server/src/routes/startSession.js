import express from 'express';
import { chatStore } from '../services/chatStore.js';
import { logger } from '../utils/logger.js';

export const startSessionRouter = express.Router();

startSessionRouter.post('/start-session', (req, res) => {
  const { userId } = req.body || {};
  const session = chatStore.createSession(userId);
  if (!session) {
    logger.warn('All agents at capacity');
    return res.status(503).json({ error: 'All agents are currently busy. Please try again later.' });
  }
  logger.info('Session started', { sessionId: session.sessionId, agentId: session.agentId });
  res.status(201).json({ sessionId: session.sessionId, agentId: session.agentId });
});

startSessionRouter.post('/end-session/:sessionId', (req, res) => {
  const { sessionId } = req.params;
  const ok = chatStore.endSession(sessionId);
  if (!ok) return res.status(404).json({ error: 'Session not found or already ended' });
  logger.info('Session ended', { sessionId });
  res.json({ success: true });
});
