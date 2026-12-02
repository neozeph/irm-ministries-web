// @vitest-environment node
/// <reference path="../../../supabase/functions/user-management/runtime.d.ts" />
import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });
const actor = '11111111-1111-4111-8111-111111111111';
async function runtime(providerStatus = 200, overrides: Record<string, string> = {}, providerBody: unknown = { id: actor }) {
  vi.resetModules();
  const config: Record<string, string> = {
    SUPABASE_URL: 'https://fictional.example.test', SUPABASE_SERVICE_ROLE_KEY: 'fictional-service', SUPABASE_ANON_KEY: 'fictional-public',
    USER_MANAGEMENT_ORIGIN: 'https://app.example.test', USER_MANAGEMENT_INVITE_REDIRECT: 'https://app.example.test/admin/setup',
    USER_MANAGEMENT_INVITE_LIFETIME_SECONDS: '3600', USER_MANAGEMENT_RESEND_COOLDOWN_SECONDS: '60', ...overrides,
  };
  let handle!: (r: Request) => Promise<Response>;
  const calls: { path: string; body: Record<string, unknown>; authorization: string | null }[] = [];
  vi.stubGlobal('Deno', { env: { get: (k: string) => config[k] }, serve: (fn: typeof handle) => { handle = fn; } });
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    const parsed = new URL(url), path = parsed.pathname;
    calls.push({ path: path + parsed.search, body: init?.body ? JSON.parse(String(init.body)) : {}, authorization: new Headers(init?.headers).get('Authorization') });
    let data: unknown;
    let status = 200;
    if (path === '/auth/v1/user') data = { id: actor };
    else if (path.endsWith('/get_admin_access')) data = [{ is_active: true }];
    else if (path.endsWith('/user_management_access')) data = true;
    else if (path.endsWith('/begin_admin_command')) data = { execute: true, status: 'pending', email: 'reserved@example.test' };
    else if (path.endsWith('/begin_admin_deletion')) data = { execute: true, status: 'pending', auth_user_id: '22222222-2222-4222-8222-222222222222' };
    else if (path.endsWith('/finish_admin_deletion')) data = null;
    else if (path.startsWith('/auth/v1/admin/users/')) { data = providerBody; status = providerStatus; }
    else if (path === '/auth/v1/invite') { data = providerBody; status = providerStatus; }
    else if (path.endsWith('/finish_admin_invitation')) data = null;
    else throw new Error('Unexpected endpoint');
    return new Response(JSON.stringify(data), { status });
  }));
  await import('../../../supabase/functions/user-management/index');
  return { calls, send: (body: unknown = { id: actor, command: 'invite', email: 'input@example.test' }) => handle(new Request('https://edge.example.test', {
    method: 'POST', headers: { Authorization: 'Bearer fictional-user', Origin: config.USER_MANAGEMENT_ORIGIN },
    body: JSON.stringify(body),
  })) };
}
it('wires verified user tokens, reserved email, fixed callback and service-only RPC payloads', async () => {
  const { calls, send } = await runtime();
  expect(await (await send()).json()).toEqual({ status: 'succeeded' });
  expect(calls.find(c => c.path === '/auth/v1/user')?.authorization).toBe('Bearer fictional-user');
  expect(calls.find(c => c.path.endsWith('/begin_admin_command'))).toMatchObject({ authorization: 'Bearer fictional-service', body: { p_actor: actor, p_name: 'Administrator', p_lifetime_seconds: 3600, p_cooldown_seconds: 60 } });
  expect(calls.find(c => c.path.startsWith('/auth/v1/invite'))).toMatchObject({ path: '/auth/v1/invite?redirect_to=https%3A%2F%2Fapp.example.test%2Fadmin%2Fsetup', body: { email: 'reserved@example.test' } });
  expect(calls.find(c => c.path.endsWith('/finish_admin_invitation'))?.body).toEqual({ p_actor: actor, p_id: actor, p_outcome: 'succeeded', p_auth_user_id: actor });
});
it.each([[422, 'failed'], [503, 'reconciliation']] as const)('classifies provider HTTP %s as %s', async (code, outcome) => {
  const { calls, send } = await runtime(code);
  expect(await (await send()).json()).toEqual({ status: outcome });
  expect(calls.find(c => c.path.endsWith('/finish_admin_invitation'))?.body.p_outcome).toBe(outcome);
});
it('rejects an unapproved callback configuration before serving', async () => {
  await expect(runtime(200, { USER_MANAGEMENT_INVITE_REDIRECT: 'https://other.example.test/admin/setup' })).rejects.toThrow('Invalid server invitation configuration');
});

it.each([[429,'over_email_send_rate_limit','rate_limited'],[422,'email_address_invalid','invalid_email'],[422,'unknown_sensitive_value','provider_rejected']] as const)('stores only an allowlisted category for provider %s/%s',async(status,code,category)=>{
 const {calls,send}=await runtime(status,{}, {code,message:'secret raw message'});
 expect(await(await send()).json()).toEqual({status:'failed'});
 expect(calls.find(c=>c.path.endsWith('/finish_admin_invitation'))?.body).toEqual({p_actor:actor,p_id:actor,p_outcome:'failed',p_auth_user_id:null,p_error_code:category});
});

it.each([[200,'succeeded'],[404,'succeeded'],[422,'failed'],[503,'reconciliation']] as const)('wires hard Auth deletion HTTP %s as %s',async(status,outcome)=>{
 const {calls,send}=await runtime(status);
 const command={id:actor,command:'delete',target:actor,revision:'2026-12-02T00:00:00Z',reason:'Remove test account',confirmation:'DELETE ACCOUNT'};
 expect(await(await send(command)).json()).toEqual({status:outcome});
 expect(calls.find(c=>c.path==='/auth/v1/admin/users/22222222-2222-4222-8222-222222222222')).toMatchObject({authorization:'Bearer fictional-service',body:{should_soft_delete:false}});
 expect(calls.find(c=>c.path.endsWith('/finish_admin_deletion'))?.body).toEqual({p_actor:actor,p_id:actor,p_outcome:outcome});
 expect(calls.some(c=>c.path.startsWith('/auth/v1/invite'))).toBe(false);
});
