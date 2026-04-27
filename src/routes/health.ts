import { Router } from 'express';
import type { WASocket } from '@whiskeysockets/baileys';
import { getVersion } from '../version.js';
import type { HealthResponse } from '../types.js';

const startTime = Date.now();

export function createHealthRouter(getSocket: () => WASocket): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    const socket = getSocket();
    const connectionState = socket.user ? 'open' : 'close';

    const response: HealthResponse = {
      status: connectionState === 'open' ? 'healthy' : 'degraded',
      version: getVersion(),
      uptime: Math.floor((Date.now() - startTime) / 1000),
      connection: connectionState
    };

    res.json(response);
  });

  return router;
}
