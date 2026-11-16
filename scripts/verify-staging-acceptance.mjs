// Single-pass hosted acceptance. Credentials and generated links stay in memory.
// Refuses reuse of a fixture manifest; inspect partial outcomes before any retry.
import { createClient } from '@supabase/supabase-js';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { randomUUID, randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, existsSync, unlinkSync } from 'node:fs';
import { resolve } from 'node:path';

const ref = 'afzxkbamwjmrvnhgfozs', url = `https://${ref}.supabase.co`;
const exec = promisify(execFile), cliPath = resolve('node_modules/supabase/dist/supabase.js');
const manifestPath = '.staging/acceptance-fixtures.json';
const resultPath = '.staging/acceptance-results.json';
const resumeBootstrap = process.argv.includes('--resume-bootstrap');
const resumeAfterBootstrap = process.argv.includes('--resume-after-bootstrap');
const resumeProvisioned = process.argv.includes('--resume-provisioned-invitation');
const resumeAccepted = process.argv.includes('--resume-accepted-invitation');
const resuming = resumeBootstrap || resumeAfterBootstrap || resumeProvisioned || resumeAccepted;
const state = resuming ? JSON.parse(readFileSync(manifestPath, 'utf8')) : { projectRef: ref, run: randomUUID(), fixtures: {}, operations: [], complete: false };
const run = state.run, prefix = `irm-${run.slice(0, 8)}`;
const results = resuming ? JSON.parse(readFileSync(resultPath, 'utf8')).results : [];
const opts = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };
let admin, anon, serviceKey, publicKey;
function save() {
  mkdirSync('.staging', { recursive: true });
  writeFileSync(manifestPath, JSON.stringify(state, null, 2));
  writeFileSync(resultPath, JSON.stringify({ projectRef: ref, run, results }, null, 2));
}
function check(ok, name) {
  results.push({ name, status: ok ? 'passed' : 'failed' });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  if (!ok) throw new Error(name);
}
function note(name, detail) { results.push({ name, status: 'observed', detail }); console.log(`OBSERVED ${name}: ${detail}`); }
function id(value) { if (!/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value)) throw new Error('Invalid fixture identifier'); return value; }
const q = value => `'${String(value).replace(/'/g, "''")}'`;
async function cli(args) {
  const r = await exec(process.execPath, [cliPath, ...args], { maxBuffer: 4 * 1024 * 1024 });
  return JSON.parse(r.stdout);
}
async function sql(query, readOnly = false) {
  mkdirSync('.staging', { recursive: true });
  const file = resolve('.staging', `query-${randomUUID()}.sql`);
  writeFileSync(file, query, { flag: 'wx' });
  try {
    const r = await cli(['db', 'query', `--remote=${ref}`, ...(readOnly ? ['--read-only'] : ['--yes']), '--file', file, '--output', 'json']);
    return r.rows;
  } finally { unlinkSync(file); }
}
async function rpc(name, token, body = {}, privileged = false) {
  const r = await fetch(`${url}/rest/v1/rpc/${name}`, { method: 'POST', headers: { apikey: privileged ? serviceKey : publicKey, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(30000) });
  const text = await r.text();
  return { status: r.status, data: text ? JSON.parse(text) : null };
}
async function edge(token, body, origin = 'http://localhost:5173') {
  const r = await fetch(`${url}/functions/v1/user-management`, { method: 'POST', headers: { apikey: publicKey, ...(token ? { Authorization: `Bearer ${token}` } : {}), Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(30000) });
  const text = await r.text();
  let data = {};
  try { data = JSON.parse(text); } catch { /* Never print gateway/provider raw bodies. */ }
  return { status: r.status, data };
}
async function fixture(role) {
  const email = `${prefix}-${role}@example.test`, password = randomBytes(32).toString('base64url');
  let made;
  if (resuming && state.fixtures[role]) {
    const existing = await admin.auth.admin.getUserById(state.fixtures[role].userId);
    check(!existing.error && existing.data.user?.email === email && existing.data.user.user_metadata?.staging_run === run, `resume ownership matches the exact fictional ${role}`);
    made = await admin.auth.admin.updateUserById(existing.data.user.id, { password });
  } else made = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { staging_run: run, fixture_role: role } });
  check(!made.error && made.data.user, `provider fictional ${role} fixture ready without sending mail`);
  const userId = id(made.data.user.id);
  state.fixtures[role] = { ...state.fixtures[role], userId, email }; save();
  const client = createClient(url, publicKey, opts);
  const signed = await client.auth.signInWithPassword({ email, password });
  check(!signed.error && signed.data.session, `provider password session for ${role} fixture (API only)`);
  return { id: userId, token: signed.data.session.access_token, client };
}
async function accounts(token) {
  const r = await rpc('list_admin_accounts', token, { p_search: '', p_status: '', p_page: 1, p_size: 50 });
  check(r.status === 200 && Array.isArray(r.data.rows), 'operator account listing succeeds');
  return r.data.rows;
}
async function begin(actor, command, target = null, revision = null, name = null, email = null) {
  const operation = randomUUID(); state.operations.push(operation); save();
  const r = await rpc('begin_admin_command', serviceKey, { p_actor: actor, p_id: operation, p_command: command, p_target: target, p_revision: revision, p_name: name, p_email: email, p_reason: null, p_lifetime_seconds: 3600, p_cooldown_seconds: 60 }, true);
  return { operation, ...r };
}
async function generatedInvitation(actor, role) {
  const email = `${prefix}-${role}@example.test`, name = `Staging ${role}`;
  const restoring = resumeProvisioned && role === 'accepted-target';
  const reserved = restoring ? { operation: state.fixtures[role].invitationId, status: 200, data: { execute: true } } : await begin(actor, 'invite', null, null, name, email);
  check(reserved.status === 200 && reserved.data.execute, `${role}: durable invitation reserved`);
  const generated = await admin.auth.admin.generateLink({ type: 'invite', email, options: { redirectTo: 'http://localhost:5173/admin/setup', data: { staging_run: run, fixture_role: role } } });
  check(!generated.error && generated.data.user && generated.data.properties?.hashed_token, `${role}: provider generates invitation without email delivery`);
  if (restoring) check(generated.data.user.id === state.fixtures[role].userId, 'regenerated no-email link retains the inspected fixture identity');
  state.fixtures[role] = { userId: id(generated.data.user.id), invitationId: reserved.operation }; save();
  if (!restoring) {
    const finished = await rpc('finish_admin_invitation', serviceKey, { p_actor: actor, p_id: reserved.operation, p_outcome: 'succeeded', p_auth_user_id: generated.data.user.id }, true);
    check(finished.status >= 200 && finished.status < 300, `${role}: inactive profile provisioning confirmed`);
  }
  return { operation: reserved.operation, hash: generated.data.properties.hashed_token, userId: generated.data.user.id, name };
}

async function capacity(actor, slots) {
  for (;;) {
    const rows = await sql(`select count(*)::int n, extract(epoch from min(created_at)+interval '61 seconds')*1000 deadline from private.admin_operations where actor=${q(actor)} and created_at>clock_timestamp()-interval '1 minute'`, true);
    if (Number(rows[0].n) <= 10 - slots) return;
    note('waiting for actual database rate window', 'No policy bypass or timestamp rewrite');
    await new Promise(resolve => setTimeout(resolve, Math.max(50, Math.min(60000, Number(rows[0].deadline) - Date.now()))));
  }
}

async function main() {
  if (!process.argv.includes('--allow-staging-writes')) throw new Error('Explicit --allow-staging-writes is required');
  if (existsSync(manifestPath) && !resuming) throw new Error('Fixture manifest exists; inspect partial state before any retry');
  if (resuming && (state.projectRef !== ref || state.complete)) throw new Error('Resume target refused');
  if (resuming && !resumeProvisioned && !resumeAccepted && (Object.keys(state.fixtures).join() !== 'operator' || state.operations.length)) throw new Error('Bootstrap-only resume refused');
  if ((resumeProvisioned || resumeAccepted) && (Object.keys(state.fixtures).length !== 5 || state.operations.length !== (resumeAccepted ? 2 : 1) || !state.fixtures['accepted-target'])) throw new Error('Invitation checkpoint refused');
  const baseline = await sql('select (select count(*) from auth.users) auth_count, (select count(*) from private.system_operator) operator_count, (select count(*) from public.profiles) profile_count', true);
  check(Number(baseline[0].auth_count) === (resumeProvisioned || resumeAccepted ? 5 : resuming ? 1 : 0) && Number(baseline[0].operator_count) === (resumeAfterBootstrap || resumeProvisioned || resumeAccepted ? 1 : 0) && Number(baseline[0].profile_count) === (resumeProvisioned || resumeAccepted ? 4 : resumeAfterBootstrap ? 1 : 0), 'staging baseline matches the exact inspected checkpoint');
  const keys = await cli(['projects', 'api-keys', `--remote=${ref}`, '--output', 'json']);
  const list = Array.isArray(keys) ? keys : keys.api_keys ?? keys.keys;
  serviceKey = list.find(k => k.name === 'service_role')?.api_key;
  publicKey = list.find(k => k.type === 'publishable')?.api_key;
  check(typeof serviceKey === 'string' && typeof publicKey === 'string', 'staging credentials obtained internally, values not logged');
  admin = createClient(url, serviceKey, opts); anon = createClient(url, publicKey, opts); save();
  const operator = await fixture('operator');
  if (!resumeAfterBootstrap && !resumeProvisioned && !resumeAccepted) {
    const provision = readFileSync('supabase/operations/provision_first_admin.sql', 'utf8').replace('REPLACE_WITH_AUTH_USER_UUID', operator.id).replace('REPLACE_WITH_APPROVED_DISPLAY_NAME', 'Staging Operator');
    await sql(provision);
    await sql(readFileSync('supabase/operations/designate_system_operator.sql', 'utf8').replace('REPLACE_WITH_APPROVED_AUTH_USER_UUID', operator.id));
  }
  check((await rpc('user_management_access', operator.token)).data === true, 'provider-authenticated operator designation enforced');
  const invalidBody = { id: randomUUID(), command: 'activate', target: randomUUID(), revision: '2026-11-15T00:00:00Z' };
  const probe = await edge(operator.token, { ...invalidBody, actor: 'forged' });
  note('authenticated gateway probe', `HTTP ${probe.status}`);
  // 400 from our strict parser proves the verified operator passed gateway + handler authorization.
  check(probe.status === 400 && probe.data.error === 'Invalid account command', 'valid user JWT passes gateway; operator reaches strict handler parser');
  check((await edge(null, invalidBody)).status === 401, 'anonymous Edge management denied');
  check((await edge(operator.token, invalidBody, 'https://unapproved.example.test')).status === 403, 'cross-origin Edge command denied');
  const peer = await fixture('peer'), inactive = await fixture('inactive'), stranger = await fixture('unapproved');
  if (!resumeProvisioned && !resumeAccepted) await sql(`begin;select set_config('app.audit_reason','Disposable staging fixture provisioning',true);insert into public.profiles(auth_user_id,display_name,is_active) values(${q(peer.id)},'Staging Peer',true),(${q(inactive.id)},'Staging Inactive',false);commit;`);
  const peerList = await rpc('list_admin_accounts', peer.token);
  check(peerList.status === 200 && peerList.data.operator === false && !JSON.stringify(peerList.data).includes('@'), 'ordinary active administrator gets narrow list without emails');
  for (const [role, token] of [['inactive', inactive.token], ['unapproved', stranger.token]]) {
    check((await rpc('list_admin_accounts', token)).status !== 200, `${role} identity denied account list`);
    check((await edge(token, invalidBody)).status === 403, `${role} identity denied Edge management`);
  }
  for (const command of ['invite', 'resend', 'cancel', 'activate', 'deactivate'])
    check((await edge(peer.token, { ...invalidBody, command })).status === 403, `ordinary administrator denied ${command} before provider work`);
  check((await rpc('begin_admin_command', peer.token, { p_actor: operator.id, p_id: randomUUID(), p_command: 'invite' })).status !== 200, 'ordinary administrator cannot forge actor in direct service RPC');
  let invitation, acceptedToken;
  if (resumeAccepted) {
    const existing = await fixture('accepted-target');
    acceptedToken = existing.token;
    invitation = { name: 'Staging accepted-target', operation: state.fixtures['accepted-target'].invitationId };
  } else {
  invitation = await generatedInvitation(operator.id, 'accepted-target');
  let row = (await accounts(operator.token)).find(a => a.display_name === invitation.name);
  check(row.state === 'provider_accepted' && row.is_active === false, 'provider invitation does not activate account');
  check((await edge(operator.token, { id: randomUUID(), command: 'activate', target: row.id, revision: row.updated_at })).status === 409, 'activation denied before acceptance');
  const remainingCooldown = await sql(`select greatest(0,extract(epoch from updated_at+interval '61 seconds'-clock_timestamp())*1000) ms from private.admin_invitations where id=${q(invitation.operation)}`, true);
  if (Number(remainingCooldown[0].ms) > 0) {
    note('waiting for actual resend cooldown', 'No clock or timestamp mutation');
    await new Promise(resolve => setTimeout(resolve, Number(remainingCooldown[0].ms)));
  }
  const resend = await begin(operator.id, 'resend', row.invitation_id, row.invitation_revision);
  check(resend.status === 200 && resend.data.execute, 'resend reserves after the real cooldown');
  const acceptedClient = createClient(url, publicKey, opts);
  const verified = await acceptedClient.auth.verifyOtp({ token_hash: invitation.hash, type: 'invite' });
  check(!verified.error && verified.data.session, 'provider invitation token accepted through Auth API (no mailbox claim)');
  check(!(await acceptedClient.auth.updateUser({ password: randomBytes(32).toString('base64url') })).error, 'invited identity sets password through Auth');
  acceptedToken = verified.data.session.access_token;
  check((await rpc('confirm_admin_invitation', acceptedToken)).data === true, 'separate application acceptance confirmed');
  const completion = await rpc('finish_admin_invitation', serviceKey, { p_actor: operator.id, p_id: resend.operation, p_outcome: 'failed', p_auth_user_id: null }, true);
  check(completion.status >= 200 && completion.status < 300, 'injected late resend failure recorded without another provider email');
  }
  let row = (await accounts(operator.token)).find(a => a.display_name === invitation.name);
  check(row.state === 'accepted' && row.is_active === false, 'accepted invitation remains inactive');
  const activation = { id: randomUUID(), command: 'activate', target: row.id, revision: row.updated_at };
  check((await edge(operator.token, activation)).data.status === 'succeeded', 'operator activation succeeds through deployed Edge');
  check((await edge(operator.token, activation)).data.status === 'succeeded', 'same idempotency key returns prior success');
  check((await edge(operator.token, { ...activation, id: randomUUID() })).status === 409, 'stale activation does not report success');
  row = (await accounts(operator.token)).find(a => a.id === row.id);
  const deactivate = { id: randomUUID(), command: 'deactivate', target: row.id, revision: row.updated_at, reason: 'Disposable staging lifecycle check' };
  check((await edge(operator.token, { ...deactivate, reason: '' })).status === 400, 'deactivation reason required at handler');
  check((await edge(operator.token, deactivate)).data.status === 'succeeded', 'operator deactivation succeeds with reason');
  check((await rpc('list_admin_accounts', acceptedToken)).status !== 200, 'retained provider token loses database list access after deactivation');
  const self = (await accounts(operator.token)).find(a => a.display_name === 'Staging Operator');
  check((await edge(operator.token, { id: randomUUID(), command: 'deactivate', target: self.id, revision: self.updated_at, reason: 'Test self removal denied' })).status === 409, 'operator cannot self-deactivate or remove its own final authority');
  const cancelled = await generatedInvitation(operator.id, 'cancelled-target');
  const pending = (await accounts(operator.token)).find(a => a.invitation_id === cancelled.operation);
  check((await edge(operator.token, { id: randomUUID(), command: 'cancel', target: pending.invitation_id, revision: pending.invitation_revision })).data.status === 'succeeded', 'pending invitation cancellation succeeds');
  const cancelledClient = createClient(url, publicKey, opts);
  const cancelledVerified = await cancelledClient.auth.verifyOtp({ token_hash: cancelled.hash, type: 'invite' });
  check(!cancelledVerified.error && cancelledVerified.data.session, 'provider link remains valid after application cancellation');
  check((await rpc('confirm_admin_invitation', cancelledVerified.data.session.access_token)).status !== 200, 'cancelled invitation cannot gain application acceptance');
  const recipient = process.env.IRM_STAGING_TEST_EMAIL;
  if (recipient) {
    const operation = randomUUID(); state.operations.push(operation); save();
    const sent = await edge(operator.token, { id: operation, command: 'invite', name: 'Staging Mailbox Test', email: recipient });
    note('real requested test-mailbox invitation', `HTTP ${sent.status}; outcome ${['succeeded', 'failed', 'reconciliation'].includes(sent.data.status) ? sent.data.status : 'unconfirmed'}`);
    // A provider acceptance is not a delivery claim. Never automatically repeat this operation.
    state.mailboxOperation = operation; save();
  }
  await capacity(operator.id, 2);
  const peerRow = (await accounts(operator.token)).find(a => a.display_name === 'Staging Peer');
  const concurrent = await Promise.all([0, 1].map(async () => {
    const operation = randomUUID(), table = `probe_${randomUUID().replaceAll('-', '')}`;
    state.operations.push(operation); save();
    const rows = await sql(`begin;create temporary table ${table}(payload jsonb);do $probe$ declare started timestamptz:=clock_timestamp();v jsonb;begin begin v:=public.begin_admin_command(${q(operator.id)},${q(operation)},'deactivate',${q(peerRow.id)},${q(peerRow.updated_at)},null,null,'Staging concurrency check',3600,60);perform pg_sleep(5);insert into ${table} values(jsonb_build_object('pid',pg_backend_pid(),'started',started,'ended',clock_timestamp(),'success',true));exception when others then insert into ${table} values(jsonb_build_object('pid',pg_backend_pid(),'started',started,'ended',clock_timestamp(),'success',false,'stale',strpos(SQLERRM,'Account changed')>0));end;end;$probe$;commit;select payload from ${table};`);
    return rows[0].payload;
  }));
  check(concurrent[0].pid !== concurrent[1].pid, 'concurrency uses genuinely different PostgreSQL connections');
  check(concurrent.filter(r => r.success).length === 1 && concurrent.some(r => r.stale), 'competing deactivations yield one success and one stale denial');
  check(Math.max(...concurrent.map(r => Date.parse(r.started))) < Math.min(...concurrent.map(r => Date.parse(r.ended))), 'independent PostgreSQL transaction intervals overlap');
  state.concurrency = concurrent; save();
  check((await rpc('list_admin_accounts', peer.token)).status !== 200, 'concurrently deactivated peer loses access with retained token');
  for (let n = 0; n < 12; n++) {
    const recent = await sql(`select count(*)::int n from private.admin_operations where actor=${q(operator.id)} and created_at>clock_timestamp()-interval '1 minute'`, true);
    if (Number(recent[0].n) >= 10) break;
    const rateTarget = (await accounts(operator.token)).find(a => a.id === row.id);
    const c = { id: randomUUID(), command: rateTarget.is_active ? 'deactivate' : 'activate', target: rateTarget.id, revision: rateTarget.updated_at, ...(rateTarget.is_active ? { reason: 'Disposable staging rate-limit check' } : {}) };
    check((await edge(operator.token, c)).data.status === 'succeeded', 'bounded rate-limit fixture operation confirmed');
  }
  const rateTarget = (await accounts(operator.token)).find(a => a.id === row.id);
  const limited = await edge(operator.token, { id: randomUUID(), command: rateTarget.is_active ? 'deactivate' : 'activate', target: rateTarget.id, revision: rateTarget.updated_at, ...(rateTarget.is_active ? { reason: 'Expected rate-limit denial' } : {}) });
  check(limited.status === 409 && limited.data.status !== 'succeeded', 'management rate limit rejects the next operation without false success');
  const countAfter = await sql(`select count(*)::int n from private.admin_operations where actor=${q(operator.id)} and created_at>clock_timestamp()-interval '1 minute'`, true);
  check(Number(countAfter[0].n) === 10, 'rate-limit denial leaves exactly ten recorded operations in the real window');
  check(!(await peer.client.auth.signOut({ scope: 'local' })).error, 'provider session logout succeeds (API only)');
  state.complete = true; save();
  note('remaining checks', 'Authenticated browser/manual mailbox verification and provider/database transport-failure injection remain separate acceptance items');
}
main().catch(error => {
  results.push({ name: 'run stopped', status: 'failed', detail: 'Inspect sanitized checkpoints; raw errors and credentials withheld. No automatic retry or cleanup.' });
  console.error(`Staging acceptance stopped (${error.name}; ${error.cause?.code ?? 'details withheld'}). See sanitized results; do not repeat blindly.`);
  process.exitCode = 1;
}).finally(() => { if (admin) save(); });
