// One explicitly approved fresh-recipient invite/resend drill. Preserve prior checkpoints.
import { createClient } from '@supabase/supabase-js';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync, unlinkSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const ref = 'afzxkbamwjmrvnhgfozs', url = `https://${ref}.supabase.co`;
const output = '.staging/controlled-delivery-results.json', exec = promisify(execFile);
const q = value => `'${String(value).replaceAll("'", "''")}'`;
let result;
async function cli(args) {
  return JSON.parse((await exec(process.execPath, [resolve('node_modules/supabase/dist/supabase.js'), ...args], { maxBuffer: 4e6 })).stdout);
}
async function sql(query) {
  const file = resolve('.staging', `query-${randomUUID()}.sql`);
  writeFileSync(file, query, { flag: 'wx' });
  try { return (await cli(['db', 'query', `--remote=${ref}`, '--read-only', '--file', file, '--output', 'json'])).rows; }
  finally { unlinkSync(file); }
}
function check(ok, name) {
  result.checks.push({ name, passed: !!ok });
  writeFileSync(output, JSON.stringify(result, null, 2));
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  if (!ok) throw new Error('Staging assertion failed');
}
async function main() {
  const email = process.env.IRM_STAGING_DELIVERY_EMAIL;
  const state = JSON.parse(readFileSync('.staging/acceptance-fixtures.json', 'utf8'));
  if (!process.argv.includes('--allow-staging-writes') || state.projectRef !== ref || !state.complete ||
      !email || email !== email.trim().toLowerCase() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      existsSync(output)) throw new Error('Checkpoint refused');
  const target = randomUUID(), actor = state.fixtures.operator.userId;
  if (!/^[0-9a-f-]{36}$/.test(actor)) throw new Error('Actor checkpoint refused');
  const [before] = await sql(`select not exists(select 1 from private.admin_invitations where email=${q(email)}) invitation_absent,
    not exists(select 1 from auth.users where lower(email)=${q(email)}) identity_absent`);
  if (!before?.invitation_absent || !before.identity_absent) throw new Error('Fresh controlled recipient required');
  // Credentials, links and sessions stay in memory. No user browser is accessed.
  const keys = await cli(['projects', 'api-keys', `--remote=${ref}`, '--output', 'json']);
  const list = Array.isArray(keys) ? keys : keys.api_keys;
  const service = list.find(k => k.name === 'service_role')?.api_key, pub = list.find(k => k.type === 'publishable')?.api_key;
  if (!service || !pub) throw new Error('Staging keys unavailable');
  const opts = { auth: { persistSession: false, autoRefreshToken: false } };
  const admin = createClient(url, service, opts), client = createClient(url, pub, opts);
  const user = await admin.auth.admin.getUserById(actor);
  if (user.error || user.data.user?.user_metadata?.staging_run !== state.run) throw new Error('Owned actor required');
  const link = await admin.auth.admin.generateLink({ type: 'magiclink', email: user.data.user.email });
  if (link.error) throw new Error('Fixture session failed');
  const verified = await client.auth.verifyOtp({ type: 'magiclink', token_hash: link.data.properties.hashed_token });
  if (verified.error || !verified.data.session) throw new Error('Fixture session failed');
  async function edge(command) {
    const response = await fetch(`${url}/functions/v1/user-management`, {
      method: 'POST', headers: { apikey: pub, Authorization: `Bearer ${verified.data.session.access_token}`, Origin: 'http://localhost:5173', 'Content-Type': 'application/json' },
      body: JSON.stringify(command), signal: AbortSignal.timeout(30000),
    });
    return { http: response.status, data: await response.json() };
  }
  result = { projectRef: ref, target, inviteOperation: target, checks: [], complete: false };
  writeFileSync(output, JSON.stringify(result, null, 2), { flag: 'wx' });
  const invitation = { id: target, command: 'invite', name: 'Staging Delivery Fixture', email };
  const initial = await edge(invitation);
  result.initialResponse = { http: initial.http, outcome: ['succeeded', 'failed', 'reconciliation'].includes(initial.data.status) ? initial.data.status : 'unconfirmed' };
  check(initial.http === 200 && initial.data.status === 'succeeded', 'real provider accepts fresh controlled invitation');
  check((await edge(invitation)).data.status === 'succeeded', 'invite UUID returns recorded success');
  const inspect = async () => (await sql(`select i.updated_at::text revision,i.auth_user_id,i.state,p.is_active,
    extract(epoch from i.updated_at+interval '61 seconds')*1000 deadline,
    (select status from private.admin_operations where id=${q(target)}) original_status
    from private.admin_invitations i join public.profiles p on p.auth_user_id=i.auth_user_id where i.id=${q(target)}`))[0];
  let record = await inspect();
  check(record?.state === 'provider_accepted' && record.is_active === false && record.original_status === 'succeeded', 'controlled invitation creates only an inactive pending account');
  const boundIdentity = record.auth_user_id;
  result.resendOperation = randomUUID();
  writeFileSync(output, JSON.stringify(result, null, 2));
  const resend = { id: result.resendOperation, command: 'resend', target, revision: record.revision };
  check((await edge(resend)).http === 409, 'immediate resend is denied by actual cooldown');
  const wait = Math.max(0, Number(record.deadline) - Date.now());
  if (wait) { console.log('Waiting for actual resend cooldown; no timestamp rewrite.'); await new Promise(resolve => setTimeout(resolve, wait)); }
  const sent = await edge(resend);
  result.resendOutcome = ['succeeded', 'failed', 'reconciliation'].includes(sent.data.status) ? sent.data.status : 'unconfirmed';
  check(sent.http === 200 && sent.data.status === 'succeeded', 'real provider accepts resend through Brevo');
  check((await edge(resend)).data.status === 'succeeded', 'resend UUID returns recorded success');
  const [ledger] = await sql(`select count(*) operation_count from private.admin_operations where id=${q(resend.id)}`);
  check(Number(ledger.operation_count) === 1, 'one durable resend operation recorded');
  record = await inspect();
  check(record.state === 'provider_accepted' && record.auth_user_id === boundIdentity && !record.is_active, 'resend retains the same inactive pending identity');
  result.cancelOperation = randomUUID();
  writeFileSync(output, JSON.stringify(result, null, 2));
  const cancelled = await edge({ id: result.cancelOperation, command: 'cancel', target, revision: record.revision });
  check(cancelled.http === 200 && cancelled.data.status === 'succeeded', 'only this pending test invitation is cancelled');
  record = await inspect();
  check(record.state === 'cancelled' && !record.is_active, 'cancelled fixture remains inactive');
  await client.auth.signOut({ scope: 'local' });
  result.complete = true;
  writeFileSync(output, JSON.stringify(result, null, 2));
}
main().catch(() => {
  console.error('Controlled staging delivery drill stopped. Inspect the checkpoint; no automatic retry.');
  process.exitCode = 1;
}).finally(() => { if (result) writeFileSync(output, JSON.stringify(result, null, 2)); });
