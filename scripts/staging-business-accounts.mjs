// Approved P3-14 identities only. No business seed, password entry or browser session access.
import { createClient } from '@supabase/supabase-js';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, unlinkSync } from 'node:fs';
import { resolve } from 'node:path';

const ref = 'afzxkbamwjmrvnhgfozs', url = `https://${ref}.supabase.co`;
const path = '.staging/p3-14-accounts.json', exec = promisify(execFile);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const phase = process.argv.find(v => v.startsWith('--phase='))?.slice(8);
const renewalLabel = process.argv.find(v => v.startsWith('--account='))?.slice(10);
const q = value => `'${String(value).replaceAll("'", "''")}'`;
let state;
const save = () => writeFileSync(path, JSON.stringify(state, null, 2));
async function cli(args) {
  return JSON.parse((await exec(process.execPath, [resolve('node_modules/supabase/dist/supabase.js'), ...args], { maxBuffer: 4e6 })).stdout);
}
async function sql(query) {
  const file = resolve('.staging', `query-${randomUUID()}.sql`);
  writeFileSync(file, query, { flag: 'wx' });
  try { return (await cli(['db', 'query', `--remote=${ref}`, '--read-only', '--file', file, '--output', 'json'])).rows; }
  finally { unlinkSync(file); }
}
async function inspect() {
  const ids = Object.values(state.accounts).map(a => a.invitationId);
  if (ids.length !== 2 || ids.some(id => !uuid.test(id))) throw new Error('Invalid owned checkpoint');
  return sql(`select i.id invitation_id,i.state,i.expires_at<=now() expired,i.updated_at::text invitation_revision,
    u.email_confirmed_at is not null confirmed,p.id profile_id,p.auth_user_id,p.is_active,p.updated_at::text revision,
    exists(select 1 from private.system_operator s where s.auth_user_id=p.auth_user_id) is_operator
    from private.admin_invitations i left join public.profiles p on p.auth_user_id=i.auth_user_id left join auth.users u on u.id=i.auth_user_id
    where i.id in (${ids.map(q).join(',')})`);
}
async function main() {
  if (!['invite', 'status', 'renew', 'activate', 'deactivate'].includes(phase)) throw new Error('Explicit phase required');
  if (phase !== 'status' && !process.argv.includes('--allow-staging-writes')) throw new Error('Explicit write flag required');
  if (phase === 'renew' && !['A', 'B'].includes(renewalLabel)) throw new Error('Renew exactly one owned account');
  const owner = JSON.parse(readFileSync('.staging/acceptance-fixtures.json', 'utf8'));
  if (owner.projectRef !== ref || !owner.complete || !uuid.test(owner.fixtures.operator.userId)) throw new Error('Owned staging operator required');
  let emails;
  if (phase === 'invite') {
    if (existsSync(path)) throw new Error('Prior invitation checkpoint must be inspected, never replayed');
    emails = { A: process.env.IRM_P314_EMAIL_A, B: process.env.IRM_P314_EMAIL_B };
    if (!emails.A?.endsWith('+irm-a@gmail.com') || !emails.B?.endsWith('+irm-b@gmail.com') ||
        emails.A.replace('+irm-a', '') !== emails.B.replace('+irm-b', '') ||
        Object.values(emails).some(e => e !== e.trim().toLowerCase() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))) throw new Error('Exact approved alias pair required');
    const [preflight] = await sql(`select
      not exists(select 1 from auth.users where lower(email) in (${q(emails.A)},${q(emails.B)})) identity_absent,
      not exists(select 1 from private.admin_invitations where email in (${q(emails.A)},${q(emails.B)})) invitation_absent,
      (select count(*) from public.members)+(select count(*) from public.services)+(select count(*) from public.service_attendance)+(select count(*) from public.giving_records) business_count,
      (select count(*) from supabase_migrations.schema_migrations) migration_count`);
    if (!preflight?.identity_absent || !preflight.invitation_absent || Number(preflight.business_count) !== 0 || Number(preflight.migration_count) !== 13) throw new Error('Staging baseline changed');
    const fixture = JSON.parse(readFileSync('docs/testing/p3-14/business-fixture.json', 'utf8'));
    state = { projectRef: ref, ownerRun: owner.run, actor: owner.fixtures.operator.userId, accounts: {
      A: { name: fixture.accountA, invitationId: randomUUID() }, B: { name: fixture.accountB, invitationId: randomUUID() },
    }, invited: false, activated: false, deactivated: false };
  } else {
    state = JSON.parse(readFileSync(path, 'utf8'));
    if (state.projectRef !== ref || state.ownerRun !== owner.run || state.actor !== owner.fixtures.operator.userId) throw new Error('Checkpoint ownership mismatch');
  }
  if (phase === 'status') {
    const rows = await inspect();
    console.log(JSON.stringify({ projectRef: ref, accounts: Object.entries(state.accounts).map(([label, a]) => {
      const row = rows.find(r => r.invitation_id === a.invitationId);
      return { label, state: row?.expired && ['pending','provider_accepted'].includes(row.state) ? 'expired' : row?.state ?? 'not_created', confirmed: row?.confirmed ?? false, active: row?.is_active ?? null, operator: row?.is_operator ?? false };
    }) }));
    return;
  }
  if (phase === 'renew') {
    const account = state.accounts[renewalLabel];
    if (!state.invited || state.activated || state.deactivated || account.renewOperation) throw new Error('Prior phase requires inspection');
    const rows = await inspect(), row = rows.find(r => r.invitation_id === account.invitationId);
    if (!row?.auth_user_id || row.is_operator || row.is_active || row.confirmed || !row.expired || row.state !== 'provider_accepted') throw new Error('Renewal precondition failed');
    const [migration] = await sql("select exists(select 1 from supabase_migrations.schema_migrations where version='20261117001200') installed");
    if (!migration?.installed) throw new Error('Reviewed renewal migration not installed');
  } else if (phase !== 'invite') {
    if (!state.invited || state.deactivated || (phase === 'activate' && state.activated) || (phase === 'deactivate' && !state.activated)) throw new Error('Phase checkpoint refused');
    const rows = await inspect();
    if (rows.length !== 2 || new Set(rows.map(r => r.auth_user_id)).size !== 2 || rows.some(r => !r.auth_user_id || r.is_operator || r.state !== 'accepted' || r.is_active !== (phase === 'deactivate'))) throw new Error('Acceptance/approval precondition failed');
    if (Object.values(state.accounts).some(a => a[`${phase}Operation`])) throw new Error('Prior phase operation requires inspection');
  }
  // Provider credentials and the owned fictional operator's session remain in memory only.
  const keys = await cli(['projects', 'api-keys', `--remote=${ref}`, '--output', 'json']);
  const list = Array.isArray(keys) ? keys : keys.api_keys;
  const service = list.find(k => k.name === 'service_role')?.api_key, pub = list.find(k => k.type === 'publishable')?.api_key;
  if (!service || !pub) throw new Error('Staging credentials unavailable');
  const options = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };
  const admin = createClient(url, service, options), client = createClient(url, pub, options);
  const actor = await admin.auth.admin.getUserById(state.actor);
  if (actor.error || actor.data.user?.user_metadata?.staging_run !== owner.run) throw new Error('Owned operator mismatch');
  const link = await admin.auth.admin.generateLink({ type: 'magiclink', email: actor.data.user.email });
  if (link.error) throw new Error('Fixture session unavailable');
  const session = await client.auth.verifyOtp({ type: 'magiclink', token_hash: link.data.properties.hashed_token });
  if (session.error || !session.data.session) throw new Error('Fixture session unavailable');
  if (phase === 'invite') writeFileSync(path, JSON.stringify(state, null, 2), { flag: 'wx' });
  for (const [label, account] of Object.entries(state.accounts)) {
    if (phase === 'renew' && label !== renewalLabel) continue;
    let command;
    if (phase === 'invite') command = { id: account.invitationId, command: 'invite', name: account.name, email: emails[label] };
    else {
      const rows = await inspect(), row = rows.find(r => r.invitation_id === account.invitationId);
      if (!row || row.is_operator || (phase === 'renew'
        ? row.state !== 'provider_accepted' || !row.expired || row.confirmed || row.is_active
        : row.state !== 'accepted' || row.is_active !== (phase === 'deactivate'))) throw new Error('Account changed');
      account[`${phase}Operation`] = randomUUID();
      command = { id: account[`${phase}Operation`], command: phase, target: phase === 'renew' ? account.invitationId : row.profile_id, revision: phase === 'renew' ? row.invitation_revision : row.revision,
        ...(phase === 'deactivate' ? { reason: 'P3-14 walkthrough complete' } : phase === 'renew' ? { reason: 'P3-14 recipient ready after invitation expiry' } : {}) };
    }
    save();
    const response = await fetch(`${url}/functions/v1/user-management`, { method: 'POST',
      headers: { apikey: pub, Authorization: `Bearer ${session.data.session.access_token}`, Origin: 'http://localhost:5173', 'Content-Type': 'application/json' },
      body: JSON.stringify(command), signal: AbortSignal.timeout(30000) });
    const body = await response.json();
    account[`${phase}Result`] = { http: response.status, outcome: ['succeeded', 'failed', 'reconciliation'].includes(body.status) ? body.status : 'unconfirmed' };
    save();
    if (response.status !== 200 || body.status !== 'succeeded') throw new Error('Recorded phase outcome requires inspection');
    console.log(`PASS ${phase} account ${label}`);
  }
  const rows = await inspect();
  if (phase === 'renew') {
    const row = rows.find(r => r.invitation_id === state.accounts[renewalLabel].invitationId);
    if (!row || row.is_operator || row.is_active || row.expired || !['provider_accepted', 'accepted'].includes(row.state)) throw new Error('Renewal postflight mismatch');
    await client.auth.signOut({ scope: 'local' });
    console.log(`PASS renew account ${renewalLabel}: fresh window, no activation`);
    return;
  }
  if (rows.length !== 2 || new Set(rows.map(r => r.auth_user_id)).size !== 2 || rows.some(r => !r.auth_user_id || r.is_operator || r.is_active !== (phase === 'activate') || (phase !== 'invite' && r.state !== 'accepted'))) throw new Error('Postflight mismatch');
  if (phase === 'invite' && rows.some(r => !['provider_accepted', 'accepted'].includes(r.state))) throw new Error('Unexpected invitation state');
  state[phase === 'invite' ? 'invited' : phase === 'activate' ? 'activated' : 'deactivated'] = true;
  save();
  await client.auth.signOut({ scope: 'local' });
  console.log(`PASS ${phase} postflight: distinct ordinary test identities, scoped state verified`);
}
main().catch(() => {
  console.error('P3-14 account phase stopped. Inspect the existing checkpoint; no automatic retry.');
  process.exitCode = 1;
});
