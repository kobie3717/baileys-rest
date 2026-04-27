import { Router } from 'express';
import type { WebhookConfig } from '../types.js';

// In-memory webhook storage
const webhooks = new Map<string, WebhookConfig & { id: string }>();
let nextId = 1;

export function createWebhooksRouter(): Router {
  const router = Router();

  router.post('/webhooks', (req, res) => {
    try {
      const body = req.body as WebhookConfig;

      if (!body.url || !body.events) {
        res.status(400).json({
          error: 'url and events are required',
          code: 'MISSING_REQUIRED_FIELDS'
        });
        return;
      }

      const id = `wh_${nextId++}`;
      const webhook = { id, ...body };
      webhooks.set(id, webhook);

      res.status(201).json(webhook);
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to register webhook',
        code: 'WEBHOOK_REGISTER_FAILED'
      });
    }
  });

  router.get('/webhooks', (_req, res) => {
    const webhookList = Array.from(webhooks.values());
    res.json({ webhooks: webhookList });
  });

  router.delete('/webhooks/:id', (req, res) => {
    const { id } = req.params;

    if (!webhooks.has(id)) {
      res.status(404).json({
        error: 'Webhook not found',
        code: 'WEBHOOK_NOT_FOUND'
      });
      return;
    }

    webhooks.delete(id);
    res.status(204).send();
  });

  return router;
}
