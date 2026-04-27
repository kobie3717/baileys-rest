import express from 'express';
import cors from 'cors';
import { SocketManager } from './socket.js';
import { createAuthMiddleware } from './auth.js';
import { createHealthRouter } from './routes/health.js';
import { createAuthRouter } from './routes/auth.js';
import { createMessagesRouter } from './routes/messages.js';
import { createGroupsRouter } from './routes/groups.js';
import { createWebhooksRouter } from './routes/webhooks.js';
import type { BaileysRestConfig, BaileysRestServer } from './types.js';

export async function createBaileysRest(config: BaileysRestConfig): Promise<BaileysRestServer> {
  const app = express();

  // Middleware
  app.use(cors({ origin: config.corsOrigin || '*' }));
  app.use(express.json({ limit: '10mb' }));

  // Initialize socket
  const socketManager = new SocketManager(config);
  const socket = await socketManager.connect();

  const getSocket = () => socketManager.getSocket();

  // Public routes (no auth required)
  app.use(createHealthRouter(getSocket));

  // Protected routes (require API key)
  const authMiddleware = createAuthMiddleware(config.apiKey);
  app.use(authMiddleware);

  app.use(createAuthRouter(getSocket));
  app.use(createMessagesRouter(getSocket));
  app.use(createGroupsRouter(getSocket));
  app.use(createWebhooksRouter());

  // 404 handler
  app.use((_req, res) => {
    res.status(404).json({
      error: 'Not found',
      code: 'NOT_FOUND'
    });
  });

  // Error handler
  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('Error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Internal server error',
      code: 'INTERNAL_ERROR'
    });
  });

  // Listen helper
  const listen = async (): Promise<void> => {
    if (!config.port) {
      throw new Error('Port is required to start server');
    }

    return new Promise((resolve) => {
      app.listen(config.port, () => {
        console.log(`Baileys REST API listening on port ${config.port}`);
        resolve();
      });
    });
  };

  // Close helper
  const close = async (): Promise<void> => {
    await socketManager.close();
  };

  // Graceful shutdown
  process.on('SIGTERM', async () => {
    console.log('SIGTERM received, closing gracefully');
    await close();
    process.exit(0);
  });

  process.on('SIGINT', async () => {
    console.log('SIGINT received, closing gracefully');
    await close();
    process.exit(0);
  });

  return {
    app,
    socket,
    listen,
    close
  };
}
