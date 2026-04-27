import { Router } from 'express';
import type { WASocket } from '@whiskeysockets/baileys';
import { normalizeJid } from '../jid.js';

export function createGroupsRouter(getSocket: () => WASocket): Router {
  const router = Router();

  router.get('/groups', async (_req, res) => {
    try {
      const socket = getSocket();
      const groups = await socket.groupFetchAllParticipating();

      const groupsList = Object.values(groups).map((group) => ({
        id: group.id,
        subject: group.subject,
        participantCount: group.participants.length
      }));

      res.json({ groups: groupsList });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to fetch groups',
        code: 'GROUPS_FETCH_FAILED'
      });
    }
  });

  router.get('/groups/:id', async (req, res) => {
    try {
      const jid = normalizeJid(req.params.id);
      const socket = getSocket();
      const metadata = await socket.groupMetadata(jid);

      res.json(metadata);
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to fetch group metadata',
        code: 'GROUP_FETCH_FAILED'
      });
    }
  });

  router.post('/groups/:id/messages', async (req, res) => {
    try {
      const jid = normalizeJid(req.params.id);
      const { text } = req.body;

      if (!text) {
        res.status(400).json({
          error: 'text is required',
          code: 'MISSING_TEXT'
        });
        return;
      }

      const socket = getSocket();
      const result = await socket.sendMessage(jid, { text });

      res.json({
        key: result?.key,
        status: 'queued'
      });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to send group message',
        code: 'SEND_FAILED'
      });
    }
  });

  return router;
}
