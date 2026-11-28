import { expect, it, vi } from 'vitest';
import { createUsernameLoginHandler } from '../../../supabase/functions/username-login/handler';
const origin = 'https://staging.example';
const request = (body: unknown, from = origin) => new Request(origin, { method: 'POST', headers: { Origin: from }, body: JSON.stringify(body) });
it('normalizes usernames and returns only provider session tokens after password verification', async () => {
  const resolve = vi.fn(async () => ({ allowed: true, email: 'private@example.test' }));
  const signIn = vi.fn(async () => ({ access_token: 'test-access', refresh_token: 'test-refresh' }));
  const handler = createUsernameLoginHandler({ origin, resolve, signIn });
  const response = await handler(request({ username: ' Ana.Santos ', password: 'NotTrimmed! ' }));
  expect(resolve).toHaveBeenCalledWith('ana.santos');
  expect(signIn).toHaveBeenCalledWith('private@example.test', 'NotTrimmed! ');
  expect(await response.json()).toEqual({ access_token: 'test-access', refresh_token: 'test-refresh' });
  expect(response.headers.get('Cache-Control')).toBe('no-store');
});
it('does not disclose lookup state, provider details, emails or inactive accounts', async () => {
  for (const lookup of [{ allowed: false }, { allowed: true, email: null }, { allowed: true, email: 'private@example.test' }]) {
    const handler = createUsernameLoginHandler({ origin, resolve: async () => lookup, signIn: async () => null });
    const response = await handler(request({ username: 'ana', password: 'wrong' }));
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: 'Unable to sign in.' });
  }
});
it('rejects other origins, malformed/oversized requests and forged extra fields before lookup', async () => {
  const resolve = vi.fn();
  const handler = createUsernameLoginHandler({ origin, resolve, signIn: vi.fn() });
  expect((await handler(request({ username: 'ana', password: 'wrong' }, 'https://other.example'))).status).toBe(403);
  expect((await handler(request({ username: 'ana', password: 'x'.repeat(5000) }))).status).toBe(413);
  expect((await handler(request({ username: 'ana', password: 'wrong', email: 'injected@example.test' }))).status).toBe(401);
  expect(resolve).not.toHaveBeenCalled();
});
