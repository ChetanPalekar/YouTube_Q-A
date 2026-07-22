import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { createSession, listSessions, getSessionMessages } from '../services/chatService.js';

const router = express.Router();

router.post('/chats', requireAuth, async (req, res) => {
  try {
    const session = await createSession(req.userId);
    res.status(201).json(session);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create chat session.' });
  }
});

router.get('/chats', requireAuth, async (req, res) => {
  try {
    const sessions = await listSessions(req.userId);
    res.status(200).json(sessions);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to list chat sessions.' });
  }
});

router.get('/chats/:sessionId/messages', requireAuth, async (req, res) => {
  try {
    const messages = await getSessionMessages(Number(req.params.sessionId), req.userId);
    res.status(200).json(messages);
  } catch (err) {
    console.error(err);
    res.status(404).json({ error: err.message });
  }
});

export default router;