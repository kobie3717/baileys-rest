#!/usr/bin/env node

import { createBaileysRest } from './server.js';
import { getVersion } from './version.js';

const args = process.argv.slice(2);

function showHelp(): void {
  console.log(`
baileys-rest v${getVersion()}
Lightweight MIT REST API for WhatsApp via Baileys

Usage:
  baileys-rest [options]

Options:
  --port <number>          Port to listen on (default: 3000)
  --auth-dir <path>        Directory for auth session (default: ./auth)
  --api-key <key>          API key for authentication (required)
  --with-antiban           Enable baileys-antiban if installed
  --antiban-preset <p>     Preset: conservative|moderate|aggressive (default: moderate)
  --cors-origin <origin>   CORS origin (default: *)
  --help                   Show this help message
  --version                Show version

Examples:
  baileys-rest --api-key supersecret
  baileys-rest --port 8080 --auth-dir ./sessions --api-key mykey --with-antiban
`);
}

function parseArgs(): {
  port: number;
  authDir: string;
  apiKey: string;
  withAntiban: boolean;
  antibanPreset: 'conservative' | 'moderate' | 'aggressive';
  corsOrigin: string;
} {
  const config: {
    port: number;
    authDir: string;
    apiKey: string;
    withAntiban: boolean;
    antibanPreset: 'conservative' | 'moderate' | 'aggressive';
    corsOrigin: string;
  } = {
    port: 3000,
    authDir: './auth',
    apiKey: '',
    withAntiban: false,
    antibanPreset: 'moderate',
    corsOrigin: '*'
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg === '--help') {
      showHelp();
      process.exit(0);
    }

    if (arg === '--version') {
      console.log(getVersion());
      process.exit(0);
    }

    if (arg === '--port') {
      config.port = parseInt(args[++i]);
    } else if (arg === '--auth-dir') {
      config.authDir = args[++i];
    } else if (arg === '--api-key') {
      config.apiKey = args[++i];
    } else if (arg === '--with-antiban') {
      config.withAntiban = true;
    } else if (arg === '--antiban-preset') {
      const preset = args[++i];
      if (preset === 'conservative' || preset === 'moderate' || preset === 'aggressive') {
        config.antibanPreset = preset;
      }
    } else if (arg === '--cors-origin') {
      config.corsOrigin = args[++i];
    }
  }

  if (!config.apiKey) {
    console.error('Error: --api-key is required\n');
    showHelp();
    process.exit(1);
  }

  return config;
}

async function main(): Promise<void> {
  const config = parseArgs();

  console.log('Starting Baileys REST API...');
  console.log(`Port: ${config.port}`);
  console.log(`Auth directory: ${config.authDir}`);
  console.log(`Anti-ban: ${config.withAntiban ? 'enabled' : 'disabled'}`);

  const server = await createBaileysRest(config);
  await server.listen();
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
