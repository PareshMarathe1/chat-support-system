import express from 'express';
import { chatStore } from '../services/chatStore.js';

export const messagesRouter = express.Router();

messagesRouter.get('/messages/:sessionId', (req, res) => {
  const { sessionId } = req.params;
  const msgs = chatStore.getMessages(sessionId);
  if (!msgs) return res.status(404).json({ error: 'Session not found' });
  res.json({ sessionId, messages: msgs });
});
