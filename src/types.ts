import type { WASocket } from '@whiskeysockets/baileys';
import type { Application } from 'express';

export interface BaileysRestConfig {
  authDir: string;
  apiKey: string;
  withAntiban?: boolean;
  antibanPreset?: 'conservative' | 'moderate' | 'aggressive';
  port?: number;
  corsOrigin?: string;
}

export interface BaileysRestServer {
  app: Application;
  socket: WASocket;
  listen: () => Promise<void>;
  close: () => Promise<void>;
}

export interface SendTextRequest {
  to: string;
  text: string;
  quoted?: {
    remoteJid: string;
    fromMe: boolean;
    id: string;
  };
}

export interface SendImageRequest {
  to: string;
  imageUrl?: string;
  imageBase64?: string;
  caption?: string;
}

export interface SendDocumentRequest {
  to: string;
  documentUrl?: string;
  documentBase64?: string;
  filename: string;
  mimetype: string;
}

export interface WebhookConfig {
  url: string;
  events: string[] | '*';
  secret?: string;
}

export interface HealthResponse {
  status: 'healthy' | 'degraded' | 'down';
  version: string;
  uptime: number;
  connection: 'open' | 'connecting' | 'close';
}

export interface AuthStatusResponse {
  connected: boolean;
  jid: string | null;
}

export interface ErrorResponse {
  error: string;
  code: string;
}
