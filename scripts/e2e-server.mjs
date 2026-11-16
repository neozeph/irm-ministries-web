import { createServer } from 'vite';

// Inline defines override even an existing .env.local. No real project is used.
const server = await createServer({
  mode: 'e2e',
  define: {
    'import.meta.env.VITE_SUPABASE_URL': JSON.stringify('http://127.0.0.1:54329'),
    'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify('fictional-e2e-key'),
  },
  server: { host: '127.0.0.1', port: 4178, strictPort: true },
});
await server.listen();
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => { await server.close(); process.exit(0); });
}
