import { test as base, expect, type Route } from '@playwright/test';
import type { AdminAccount, AccountCommand } from '../src/features/users/types';
import { parseCommand } from '../supabase/functions/user-management/handler';

const stamp = '2026-11-15T00:00:00Z';
export const ids = { Alex: '00000000-0000-4000-8000-000000000001', Blair: '00000000-0000-4000-8000-000000000002', Casey: '00000000-0000-4000-8000-000000000003', Other: '00000000-0000-4000-8000-000000000004' };
export const account = (name: keyof typeof ids, state: AdminAccount['state']): AdminAccount => ({
  can_delete: name !== "Alex" && ["accepted", "inactive", "deactivated"].includes(state), is_system_operator: name === "Alex", id: ids[name], username: `Fictional ${name}`, state, is_active: state === 'active',
  invitation_id: state === 'provider_accepted' ? ids[name] : null,
  invitation_revision: state === 'provider_accepted' ? stamp : null,
  created_at: stamp, updated_at: stamp,
});
export const test = base.extend<{ api: {
  operator: boolean; active: boolean; approved: boolean; signedIn: boolean;
  userId: string;
  logoutFails: boolean;
  rows: AdminAccount[]; commands: AccountCommand[]; unexpected: string[];
  outcome: 'succeeded' | 'failed' | 'reconciliation' | 'denied';
  hold: Promise<void> | undefined;
} }>({
  api: async ({ context }, use) => {
    const api = { operator: true, active: true, approved: true, signedIn: true,
      userId: '11111111-1111-4111-8111-111111111111',
      logoutFails: false,
      rows: [account('Alex', 'active'), account('Blair', 'accepted'), account('Casey', 'provider_accepted')],
      commands: [] as AccountCommand[], unexpected: [] as string[],
      outcome: 'succeeded' as 'succeeded' | 'failed' | 'reconciliation' | 'denied',
      hold: undefined as Promise<void> | undefined };
    const user = { id: '11111111-1111-4111-8111-111111111111', aud: 'authenticated', role: 'authenticated', email: 'operator@example.test', created_at: stamp, app_metadata: {}, user_metadata: {} };
    // Entirely synthetic Auth session, never a captured credential.
    await context.addInitScript(({ user }) => {
      if (sessionStorage.getItem('e2e:seeded')) return;
      sessionStorage.setItem('e2e:seeded', 'true');
      localStorage.setItem('sb-127-auth-token', JSON.stringify({
      access_token: 'fictional-access-token', refresh_token: 'fictional-refresh-token',
      expires_at: Math.floor(Date.now() / 1000) + 3600, expires_in: 3600, token_type: 'bearer', user,
    })); }, { user });
    const reply = (route: Route, data: unknown, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(data) });
    await context.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin === 'http://127.0.0.1:4178') return route.continue();
      if (['fonts.googleapis.com', 'fonts.gstatic.com'].includes(url.hostname)) return route.abort();
      if (url.origin !== 'http://127.0.0.1:54329') {
        api.unexpected.push(url.origin + url.pathname); return route.abort();
      }
      switch (url.pathname) {
        case '/auth/v1/user': return reply(route, api.signedIn ? { ...user, id: api.userId } : { message: 'No session' }, api.signedIn ? 200 : 401);
        case '/auth/v1/logout':
          if (api.logoutFails) return reply(route, { message: 'Fictional provider failure' }, 500);
          api.signedIn = false; return reply(route, {});
        case '/auth/v1/token':
          api.signedIn = true;
          return reply(route, { access_token: 'fictional-access-token', refresh_token: 'fictional-refresh-token', expires_in: 3600, token_type: 'bearer', user: { ...user, id: api.userId } });
        case '/rest/v1/rpc/get_admin_access': return reply(route, api.approved ? [{ is_active: api.active }] : []);
        case '/rest/v1/rpc/user_management_access': return reply(route, api.operator && api.active && api.approved);
        case '/rest/v1/rpc/get_my_admin_profile': return reply(route, 'Fictional Operator');
        case '/rest/v1/rpc/list_admin_accounts': {
          const filters = route.request().postDataJSON();
          const matches = api.rows.filter(a => (a.username ?? "").toLowerCase().includes(filters.p_search.trim().toLowerCase()) && (!filters.p_status || a.state === filters.p_status || (filters.p_status === 'group:invited' && ['pending','provider_accepted','accepted'].includes(a.state)) || (filters.p_status === 'group:inactive' && ['inactive','deactivated','cancelled','expired','failed','reconciliation'].includes(a.state))));
          const total = matches.length;
          const current = Math.min(filters.p_page, Math.max(1, Math.ceil(total / filters.p_size)));
          const rows = structuredClone(matches.slice((current - 1) * filters.p_size, current * filters.p_size));
          if (api.hold) await api.hold;
          return reply(route, { rows, total, page: current, operator: api.operator });
        }
        case '/functions/v1/user-management': {
          let command: AccountCommand;
          try { command = parseCommand(route.request().postDataJSON()); }
          catch { api.unexpected.push('Invalid management command'); return reply(route, {}, 400); }
          api.commands.push(command);
          if (api.hold) await api.hold;
          if (api.outcome === 'denied') return reply(route, { message: 'Denied or stale revision' }, 409);
          if (api.outcome === 'succeeded') {
            const row = api.rows.find(a => a.id === command.target);
            if (command.command !== 'invite' && (!row || command.revision !== (['resend', 'cancel', 'reissue', 'renew'].includes(command.command) ? row.invitation_revision : row.updated_at)))
              return reply(route, { message: 'Stale revision' }, 409);
            if (command.command === 'invite') api.rows.push({ ...account('Other', 'provider_accepted'), id: command.id, invitation_id: command.id, username: null });
            if (row && command.command === 'delete') api.rows = api.rows.filter(account => account.id !== row.id);
            if (row && command.command === 'activate') { row.state = 'active'; row.is_active = true; }
            if (row && command.command === 'deactivate') { row.state = 'deactivated'; row.is_active = false; }
            if (row && ['reissue', 'renew'].includes(command.command)) { row.state = 'provider_accepted'; row.last_operation = 'succeeded'; }
            if (row && command.command === 'cancel') row.state = 'cancelled';
            if (row) {
              if (['resend', 'cancel', 'reissue', 'renew'].includes(command.command)) row.invitation_revision = new Date(Date.parse(row.invitation_revision!) + 1000).toISOString();
              else row.updated_at = new Date(Date.parse(row.updated_at) + 1000).toISOString();
            }
          }
          return reply(route, { status: api.outcome });
        }
        default: api.unexpected.push(url.pathname); return route.abort();
      }
    });
    await use(api);
    expect(api.unexpected, 'Unexpected network requests (all blocked)').toEqual([]);
  },
});
export { expect };
