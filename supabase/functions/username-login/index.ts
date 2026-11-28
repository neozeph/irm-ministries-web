import { createUsernameLoginHandler } from './handler.ts';
const required = (name: string) => { const value = Deno.env.get(name)?.trim(); if (!value) throw new Error('Missing login configuration'); return value; };
const url = required('SUPABASE_URL'), service = required('SUPABASE_SERVICE_ROLE_KEY'), key = required('SUPABASE_ANON_KEY'), origin = required('USER_MANAGEMENT_ORIGIN');
if (new URL(origin).origin !== origin) throw new Error('Invalid login origin');
Deno.serve(createUsernameLoginHandler({
  origin,
  async resolve(username) {
    const r = await fetch(`${url}/rest/v1/rpc/resolve_admin_username_login`, { method: 'POST', headers: { apikey: service, Authorization: `Bearer ${service}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_username: username }), signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw new Error('Login unavailable');
    return r.json();
  },
  async signIn(email, password) {
    const r = await fetch(`${url}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }), signal: AbortSignal.timeout(10000) });
    if (!r.ok) return null;
    const data = await r.json();
    return typeof data.access_token === 'string' && typeof data.refresh_token === 'string' ? { access_token: data.access_token, refresh_token: data.refresh_token } : null;
  },
}));
