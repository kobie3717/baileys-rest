import { Router } from 'express';
import QRCode from 'qrcode';
import type { WASocket } from '@whiskeysockets/baileys';
import type { AuthStatusResponse } from '../types.js';

export function createAuthRouter(getSocket: () => WASocket): Router {
  const router = Router();

  let latestQR: string | null = null;

  // Listen for QR code updates
  const socket = getSocket();
  socket.ev.on('connection.update', async (update) => {
    if (update.qr) {
      latestQR = await QRCode.toDataURL(update.qr);
    } else if (update.connection === 'open') {
      latestQR = null;
    }
  });

  router.get('/auth/qr', async (_req, res) => {
    if (!latestQR) {
      res.status(204).send();
      return;
    }

    res.json({ qr: latestQR });
  });

  router.get('/auth/status', (_req, res) => {
    const socket = getSocket();
    const response: AuthStatusResponse = {
      connected: !!socket.user,
      jid: socket.user?.id || null
    };

    res.json(response);
  });

  router.post('/auth/pair', async (req, res) => {
    try {
      const { phoneNumber } = req.body;

      if (!phoneNumber || typeof phoneNumber !== 'string') {
        res.status(400).json({
          error: 'phoneNumber is required',
          code: 'MISSING_PHONE_NUMBER'
        });
        return;
      }

      const socket = getSocket();
      const code = await socket.requestPairingCode(phoneNumber);

      res.json({ pairingCode: code });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to generate pairing code',
        code: 'PAIRING_FAILED'
      });
    }
  });

  router.post('/auth/logout', async (_req, res) => {
    try {
      const socket = getSocket();
      await socket.logout();
      res.status(204).send();
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Logout failed',
        code: 'LOGOUT_FAILED'
      });
    }
  });

  return router;
}
