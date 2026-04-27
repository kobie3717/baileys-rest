import { Router } from 'express';
import type { WASocket, WAMessage } from '@whiskeysockets/baileys';
import { normalizeJid } from '../jid.js';
import type { SendTextRequest, SendImageRequest, SendDocumentRequest } from '../types.js';

// In-memory message cache (last 100 messages per JID)
const messageCache = new Map<string, WAMessage[]>();
const MAX_CACHE_PER_JID = 100;

export function createMessagesRouter(getSocket: () => WASocket): Router {
  const router = Router();

  // Listen for incoming messages
  const socket = getSocket();
  socket.ev.on('messages.upsert', ({ messages }) => {
    messages.forEach((msg) => {
      if (!msg.key.remoteJid) return;

      const jid = msg.key.remoteJid;
      const cached = messageCache.get(jid) || [];
      cached.unshift(msg);

      // Keep only last 100
      if (cached.length > MAX_CACHE_PER_JID) {
        cached.pop();
      }

      messageCache.set(jid, cached);
    });
  });

  router.post('/messages/text', async (req, res) => {
    try {
      const body = req.body as SendTextRequest;

      if (!body.to || !body.text) {
        res.status(400).json({
          error: 'to and text are required',
          code: 'MISSING_REQUIRED_FIELDS'
        });
        return;
      }

      const jid = normalizeJid(body.to);
      const socket = getSocket();

      const result = await socket.sendMessage(jid, {
        text: body.text
      }, body.quoted ? { quoted: body.quoted as unknown as WAMessage } : undefined);

      res.json({
        key: result?.key,
        status: 'queued'
      });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to send message',
        code: 'SEND_FAILED'
      });
    }
  });

  router.post('/messages/image', async (req, res) => {
    try {
      const body = req.body as SendImageRequest;

      if (!body.to || (!body.imageUrl && !body.imageBase64)) {
        res.status(400).json({
          error: 'to and (imageUrl or imageBase64) are required',
          code: 'MISSING_REQUIRED_FIELDS'
        });
        return;
      }

      const jid = normalizeJid(body.to);
      const socket = getSocket();

      let imageBuffer: Buffer;

      if (body.imageBase64) {
        imageBuffer = Buffer.from(body.imageBase64, 'base64');
      } else if (body.imageUrl) {
        const response = await fetch(body.imageUrl);
        imageBuffer = Buffer.from(await response.arrayBuffer());
      } else {
        throw new Error('No image source provided');
      }

      const result = await socket.sendMessage(jid, {
        image: imageBuffer,
        caption: body.caption
      });

      res.json({
        key: result?.key,
        status: 'queued'
      });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to send image',
        code: 'SEND_FAILED'
      });
    }
  });

  router.post('/messages/document', async (req, res) => {
    try {
      const body = req.body as SendDocumentRequest;

      if (!body.to || (!body.documentUrl && !body.documentBase64) || !body.filename || !body.mimetype) {
        res.status(400).json({
          error: 'to, filename, mimetype, and (documentUrl or documentBase64) are required',
          code: 'MISSING_REQUIRED_FIELDS'
        });
        return;
      }

      const jid = normalizeJid(body.to);
      const socket = getSocket();

      let documentBuffer: Buffer;

      if (body.documentBase64) {
        documentBuffer = Buffer.from(body.documentBase64, 'base64');
      } else if (body.documentUrl) {
        const response = await fetch(body.documentUrl);
        documentBuffer = Buffer.from(await response.arrayBuffer());
      } else {
        throw new Error('No document source provided');
      }

      const result = await socket.sendMessage(jid, {
        document: documentBuffer,
        fileName: body.filename,
        mimetype: body.mimetype
      });

      res.json({
        key: result?.key,
        status: 'queued'
      });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to send document',
        code: 'SEND_FAILED'
      });
    }
  });

  router.get('/messages/:jid', (req, res) => {
    const jid = normalizeJid(req.params.jid);
    const limit = Math.min(parseInt(req.query.limit as string) || 100, 100);

    const cached = messageCache.get(jid) || [];
    const messages = cached.slice(0, limit).map((msg) => ({
      key: msg.key,
      message: msg.message,
      messageTimestamp: msg.messageTimestamp
    }));

    res.json({ messages });
  });

  return router;
}
