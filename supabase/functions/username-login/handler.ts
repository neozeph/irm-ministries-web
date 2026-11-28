export function createUsernameLoginHandler(deps: {
  origin: string;
  resolve(username: string): Promise<{ allowed: boolean; email?: string | null }>;
  signIn(email: string, password: string): Promise<{ access_token: string; refresh_token: string } | null>;
}) {
  return async (request: Request): Promise<Response> => {
    const headers = { 'Access-Control-Allow-Origin': deps.origin, 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Cache-Control': 'no-store', 'Content-Type': 'application/json', Vary: 'Origin' };
    const reply = (status: number, data: unknown) => new Response(JSON.stringify(data), { status, headers });
    if (request.headers.get('origin') !== deps.origin) return reply(403, { error: 'Sign-in unavailable.' });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.method !== 'POST') return reply(405, { error: 'Sign-in unavailable.' });
    try {
      // Bound actual bytes, not an untrusted Content-Length header.
      const reader = request.body?.getReader();
      if (!reader) return reply(401, { error: 'Unable to sign in.' });
      let size = 0;
      const parts: Uint8Array[] = [];
      while (true) {
        const part = await reader.read();
        if (part.done) break;
        size += part.value.byteLength;
        if (size > 4096) { await reader.cancel(); return reply(413, { error: 'Unable to sign in.' }); }
        parts.push(part.value);
      }
      const bytes = new Uint8Array(size); let offset = 0;
      for (const part of parts) { bytes.set(part, offset); offset += part.length; }
      const body = JSON.parse(new TextDecoder().decode(bytes));
      if (!body || typeof body.username !== 'string' || typeof body.password !== 'string' || !body.password || body.password.length > 1024 || Object.keys(body).some(k => !['username','password'].includes(k))) return reply(401, { error: 'Unable to sign in.' });
      const username = body.username.trim().toLowerCase();
      if (!/^[a-z][a-z0-9._-]{2,29}$/.test(username)) return reply(401, { error: 'Unable to sign in.' });
      const lookup = await deps.resolve(username);
      if (!lookup.allowed) return reply(401, { error: 'Unable to sign in.' });
      // Unknown/inactive usernames still use the provider's password-check path.
      const session = await deps.signIn(lookup.email ?? 'unavailable@invalid.example', body.password);
      if (!lookup.email || !session) return reply(401, { error: 'Unable to sign in.' });
      return reply(200, session);
    } catch { return reply(401, { error: 'Unable to sign in.' }); }
  };
}
