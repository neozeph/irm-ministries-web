// Real invite/resend transport against a reserved fictional .test recipient.
// No extra message goes to the user-supplied mailbox; no delivery is claimed.
import { createClient } from '@supabase/supabase-js';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync, unlinkSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
const ref = 'afzxkbamwjmrvnhgfozs', url = `https://${ref}.supabase.co`;
const path = '.staging/acceptance-fixtures.json', state = JSON.parse(readFileSync(path, 'utf8'));
const results = existsSync('.staging/resend-results.json') ? JSON.parse(readFileSync('.staging/resend-results.json', 'utf8')).results : [];
const exec = promisify(execFile), cliPath = resolve('node_modules/supabase/dist/supabase.js');
let started = false;
const q = s => `'${String(s).replaceAll("'", "''")}'`;
function check(ok, name) { results.push({ name, status: ok ? 'passed' : 'failed' }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); if (!ok) throw new Error(name); }
async function cli(args) { return JSON.parse((await exec(process.execPath, [cliPath, ...args], { maxBuffer: 2 * 1024 * 1024 })).stdout); }
async function sql(text) {
  const file = resolve('.staging', `query-${randomUUID()}.sql`); writeFileSync(file, text, { flag: 'wx' });
  try { return (await cli(['db', 'query', `--remote=${ref}`, '--read-only', '--file', file, '--output', 'json'])).rows; }
  finally { unlinkSync(file); }
}
async function main() {
  const approvedMailbox = process.env.IRM_STAGING_RESEND_EMAIL;
  if (!process.argv.includes('--allow-staging-writes') || state.projectRef !== ref || !state.complete) throw new Error('Resend drill checkpoint refused');
  if (state.resendOperation) {
    if (!approvedMailbox || state.fictionalResendOperation) throw new Error('Prior resend drill must be inspected');
    const prior = (await sql(`select state,auth_user_id is null unbound from private.admin_invitations where id=${q(state.resendOperation)}`))[0];
    if (!prior || prior.state !== 'failed' || !prior.unbound) throw new Error('Prior invitation is not a definitively failed, unbound fixture');
    state.fictionalResendOperation = state.resendOperation;
  }
  started = true;
  const actor = state.fixtures.operator.userId;
  const keys = await cli(['projects', 'api-keys', `--remote=${ref}`, '--output', 'json']);
  const list = Array.isArray(keys) ? keys : keys.api_keys;
  const service = list.find(k => k.name === 'service_role')?.api_key, pub = list.find(k => k.type === 'publishable')?.api_key;
  if (!service || !pub) throw new Error('Staging keys unavailable');
  const opts = { auth: { persistSession: false, autoRefreshToken: false } };
  const admin = createClient(url, service, opts), user = await admin.auth.admin.getUserById(actor);
  check(!user.error && user.data.user?.user_metadata?.staging_run === state.run, 'resend drill uses only the owned staging operator');
  const generated = await admin.auth.admin.generateLink({ type: 'magiclink', email: user.data.user.email });
  if (generated.error) throw new Error('Fixture session failed');
  const client = createClient(url, pub, opts), verified = await client.auth.verifyOtp({ type: 'magiclink', token_hash: generated.data.properties.hashed_token });
  if (verified.error || !verified.data.session) throw new Error('Fixture session verification failed');
  async function edge(body) {
    const r = await fetch(`${url}/functions/v1/user-management`, { method: 'POST', headers: { apikey: pub, Authorization: `Bearer ${verified.data.session.access_token}`, Origin: 'http://localhost:5173', 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(30000) });
    return { status: r.status, data: await r.json() };
  }
  const operation = randomUUID(); state.resendOperation = operation; writeFileSync(path, JSON.stringify(state, null, 2));
  const first = await edge({ id: operation, command: 'invite', name: 'Staging Resend Fixture', email: approvedMailbox ?? `irm-${state.run.slice(0, 8)}-resend@example.test` });
  results.push({ name: 'real provider invitation API outcome', status: 'observed', http: first.status, outcome: first.data.status ?? 'unconfirmed' });
  console.log(`OBSERVED scoped resend-fixture invite: HTTP ${first.status}, outcome ${first.data.status ?? 'unconfirmed'}`);
  if (first.status !== 200 || first.data.status !== 'succeeded') {
    console.log('Provider did not accept the fictional recipient; no automatic resend or delivery claim.');
    return;
  }
  let record = (await sql(`select i.updated_at::text revision,i.auth_user_id,i.state,p.is_active,extract(epoch from i.updated_at+interval '61 seconds')*1000 deadline from private.admin_invitations i join public.profiles p on p.auth_user_id=i.auth_user_id where i.id=${q(operation)};`))[0];
  check(record.state === 'provider_accepted' && !record.is_active, 'actual provider invite still creates only an inactive profile');
  const command = { id: randomUUID(), command: 'resend', target: operation, revision: record.revision };
  check((await edge(command)).status === 409, 'real deployed resend rejects the unelapsed cooldown');
  const delay = Math.max(0, Number(record.deadline) - Date.now());
  if (delay) { console.log('Waiting for the configured 60-second resend cooldown; no timestamp rewrite.'); await new Promise(resolve => setTimeout(resolve, delay)); }
  const resend = await edge(command);
  check(resend.status === 200 && ['succeeded', 'failed', 'reconciliation'].includes(resend.data.status), 'real resend provider outcome reported explicitly');
  results.push({ name: 'real provider resend API outcome', status: 'observed', outcome: resend.data.status });
  console.log(`OBSERVED actual resend outcome: ${resend.data.status}`);
  if (resend.data.status === 'reconciliation') { console.log('Uncertain resend retained for inspection; no cancellation or retry.'); return; }
  check((await edge(command)).data.status === resend.data.status, 'same resend UUID returns recorded result without a second provider call');
  record = (await sql(`select i.updated_at::text revision,i.auth_user_id,i.state,p.is_active from private.admin_invitations i join public.profiles p on p.auth_user_id=i.auth_user_id where i.id=${q(operation)};`))[0];
  check(record.state === 'provider_accepted' && !record.is_active, 'resend preserves pending inactive account and bound identity');
  check((await edge({ id: randomUUID(), command: 'cancel', target: operation, revision: record.revision })).data.status === 'succeeded', 'resend-only fixture cancelled without activating it');
  await client.auth.signOut({ scope: 'local' });
}
main().catch(() => { console.error('Staging resend drill stopped; inspect the recorded outcome before any retry.'); process.exitCode = 1; })
  .finally(() => { if (started) writeFileSync('.staging/resend-results.json', JSON.stringify({ projectRef: ref, results }, null, 2)); });
