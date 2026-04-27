import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createBaileysRest } from '../src/server.js';
import { normalizeJid } from '../src/jid.js';
import type { BaileysRestServer } from '../src/types.js';

// Mock Baileys
vi.mock('@whiskeysockets/baileys', () => ({
  default: vi.fn(() => ({
    user: { id: '27821234567@s.whatsapp.net' },
    ev: {
      on: vi.fn()
    },
    end: vi.fn(),
    sendMessage: vi.fn().mockResolvedValue({
      key: {
        remoteJid: '27821234567@s.whatsapp.net',
        fromMe: true,
        id: 'test-message-id'
      }
    }),
    groupFetchAllParticipating: vi.fn().mockResolvedValue({}),
    groupMetadata: vi.fn().mockResolvedValue({
      id: 'test-group@g.us',
      subject: 'Test Group',
      participants: []
    }),
    requestPairingCode: vi.fn().mockResolvedValue('12345678'),
    logout: vi.fn().mockResolvedValue(undefined)
  })),
  useMultiFileAuthState: vi.fn().mockResolvedValue({
    state: {},
    saveCreds: vi.fn()
  }),
  DisconnectReason: {}
}));

describe('Baileys REST API', () => {
  let server: BaileysRestServer;

  beforeAll(async () => {
    server = await createBaileysRest({
      authDir: './test-auth',
      apiKey: 'test-api-key',
      withAntiban: false
    });
  });

  afterAll(async () => {
    await server.close();
  });

  describe('GET /health', () => {
    it('should return health status without auth', async () => {
      const res = await request(server.app).get('/health');

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('status');
      expect(res.body).toHaveProperty('version');
      expect(res.body).toHaveProperty('uptime');
      expect(res.body).toHaveProperty('connection');
    });
  });

  describe('Auth middleware', () => {
    it('should return 401 without API key', async () => {
      const res = await request(server.app).get('/auth/status');

      expect(res.status).toBe(401);
      expect(res.body).toHaveProperty('error', 'Unauthorized');
      expect(res.body).toHaveProperty('code', 'INVALID_API_KEY');
    });

    it('should return 401 with wrong API key', async () => {
      const res = await request(server.app)
        .get('/auth/status')
        .set('X-API-Key', 'wrong-key');

      expect(res.status).toBe(401);
      expect(res.body).toHaveProperty('error', 'Unauthorized');
    });

    it('should allow access with correct API key', async () => {
      const res = await request(server.app)
        .get('/auth/status')
        .set('X-API-Key', 'test-api-key');

      expect(res.status).toBe(200);
    });
  });

  describe('POST /messages/text', () => {
    it('should send text message with valid auth', async () => {
      const res = await request(server.app)
        .post('/messages/text')
        .set('X-API-Key', 'test-api-key')
        .send({
          to: '27821234567',
          text: 'Hello, World!'
        });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('key');
      expect(res.body).toHaveProperty('status', 'queued');
    });

    it('should return 400 when missing required fields', async () => {
      const res = await request(server.app)
        .post('/messages/text')
        .set('X-API-Key', 'test-api-key')
        .send({
          to: '27821234567'
        });

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty('error');
      expect(res.body).toHaveProperty('code', 'MISSING_REQUIRED_FIELDS');
    });
  });

  describe('JID normalization', () => {
    it('should normalize phone number to JID', () => {
      expect(normalizeJid('27821234567')).toBe('27821234567@s.whatsapp.net');
    });

    it('should pass through already-normalized JID', () => {
      expect(normalizeJid('27821234567@s.whatsapp.net')).toBe('27821234567@s.whatsapp.net');
    });
  });

  describe('GET /auth/status', () => {
    it('should return auth status with valid key', async () => {
      const res = await request(server.app)
        .get('/auth/status')
        .set('X-API-Key', 'test-api-key');

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('connected');
      expect(res.body).toHaveProperty('jid');
    });
  });
});
