import { createBaileysRest } from 'baileys-rest';

async function main() {
  // Create and start the server
  const server = await createBaileysRest({
    authDir: './auth',
    apiKey: process.env.WA_API_KEY || 'supersecret',
    withAntiban: true,         // Optional: enable baileys-antiban
    antibanPreset: 'moderate',
    port: 3000
  });

  await server.listen();

  console.log('Server started on port 3000');
  console.log('API Key:', process.env.WA_API_KEY || 'supersecret');
}

main().catch(console.error);
