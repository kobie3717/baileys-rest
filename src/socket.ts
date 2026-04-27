import makeWASocket, {
  DisconnectReason,
  useMultiFileAuthState,
  type WASocket,
  type ConnectionState
} from '@whiskeysockets/baileys';
import pino from 'pino';
import type { BaileysRestConfig } from './types.js';

const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

export class SocketManager {
  private socket: WASocket | null = null;
  private config: BaileysRestConfig;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  constructor(config: BaileysRestConfig) {
    this.config = config;
  }

  async connect(): Promise<WASocket> {
    const { state, saveCreds } = await useMultiFileAuthState(this.config.authDir);

    let socketInstance = makeWASocket({
      auth: state,
      printQRInTerminal: false,
      logger: pino({ level: 'silent' })
    });

    // Optionally wrap with baileys-antiban
    if (this.config.withAntiban) {
      try {
        // Dynamic import to avoid peer dependency errors
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const antibanModule = await import('baileys-antiban' as any) as { wrapSocket: (socket: WASocket, config: { preset: string }) => WASocket };
        const preset = this.config.antibanPreset || 'moderate';
        socketInstance = antibanModule.wrapSocket(socketInstance, { preset });
        logger.info({ preset }, 'Wrapped socket with baileys-antiban');
      } catch (error) {
        logger.warn('baileys-antiban not installed, continuing without anti-ban protection');
      }
    }

    // Handle connection updates
    socketInstance.ev.on('connection.update', (update) => {
      this.handleConnectionUpdate(update);
    });

    // Save credentials when updated
    socketInstance.ev.on('creds.update', saveCreds);

    this.socket = socketInstance;
    return socketInstance;
  }

  private handleConnectionUpdate(update: Partial<ConnectionState>): void {
    const { connection, lastDisconnect } = update;

    if (connection === 'close') {
      const shouldReconnect =
        (lastDisconnect?.error as unknown as { output?: { statusCode?: number } })?.output?.statusCode !==
        DisconnectReason.loggedOut;

      logger.info({ shouldReconnect, lastDisconnect }, 'Connection closed');

      if (shouldReconnect && this.reconnectAttempts < this.maxReconnectAttempts) {
        this.reconnectAttempts++;
        setTimeout(() => {
          logger.info({ attempt: this.reconnectAttempts }, 'Attempting reconnect');
          this.connect();
        }, 5000);
      } else if (!shouldReconnect) {
        logger.warn('Logged out, manual re-authentication required');
      }
    } else if (connection === 'open') {
      this.reconnectAttempts = 0;
      logger.info('Connection opened successfully');
    }
  }

  getSocket(): WASocket {
    if (!this.socket) {
      throw new Error('Socket not initialized. Call connect() first.');
    }
    return this.socket;
  }

  async close(): Promise<void> {
    if (this.socket) {
      this.socket.end(undefined);
      this.socket = null;
      logger.info('Socket closed');
    }
  }
}
