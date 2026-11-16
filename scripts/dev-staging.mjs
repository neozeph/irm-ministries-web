import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

const target = 'https://afzxkbamwjmrvnhgfozs.supabase.co';
let config;
try {
  config = parseEnv(readFileSync('.env.staging.local', 'utf8'));
} catch {
  console.error('Create .env.staging.local from .env.staging.example first.');
  process.exit(1);
}
if (config.VITE_SUPABASE_URL?.trim() !== target) {
  console.error('Staging URL must match the approved staging project afzxkbamwjmrvnhgfozs.');
  process.exit(1);
}
const key = config.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
if (!key?.startsWith('sb_publishable_') || /replace|placeholder/i.test(key)) {
  console.error('Provide the staging publishable key, never a secret or service-role key.');
  process.exit(1);
}
if (process.argv.includes('--check-config')) {
  console.log('Staging configuration valid: afzxkbamwjmrvnhgfozs at http://localhost:5173');
} else {
  const { createServer } = await import('vite');
  const server = await createServer({
    mode: 'staging',
    envDir: false,
    define: {
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(target),
      'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify(key),
    },
    server: {
      host: 'localhost', port: 5173, strictPort: true,
      watch: { ignored: ['**/playwright-report/**', '**/test-results/**', '**/.staging/**'] },
    },
  });
  await server.listen();
  console.log('Staging frontend: http://localhost:5173 (afzxkbamwjmrvnhgfozs)');
  for (const signal of ['SIGINT', 'SIGTERM'])
    process.on(signal, async () => { await server.close(); process.exit(0); });
}
