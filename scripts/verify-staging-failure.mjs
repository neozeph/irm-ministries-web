// Target-scoped audit rollback/reconciliation drill; no real mail or credentials logged.
import { createClient } from '@supabase/supabase-js';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, unlinkSync } from 'node:fs';
import { resolve } from 'node:path';
const ref = 'afzxkbamwjmrvnhgfozs', url = `https://${ref}.supabase.co`;
const manifestPath = '.staging/acceptance-fixtures.json';
const state = JSON.parse(readFileSync(manifestPath, 'utf8'));
const exec = promisify(execFile), cliPath = resolve('node_modules/supabase/dist/supabase.js');
const results = [];
let started = false;
const q = s => `'${String(s).replaceAll("'", "''")}'`;
function check(ok, name) { results.push({ name, status: ok ? 'passed' : 'failed' }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); if (!ok) throw new Error(name); }
async function cli(args) { const r = await exec(process.execPath, [cliPath, ...args], { maxBuffer: 2 * 1024 * 1024 }); return JSON.parse(r.stdout); }
async function sql(text, readonly = false) {
  const file = resolve('.staging', `query-${randomUUID()}.sql`); writeFileSync(file, text, { flag: 'wx' });
  try { return (await cli(['db', 'query', `--remote=${ref}`, ...(readonly ? ['--read-only'] : ['--yes']), '--file', file, '--output', 'json'])).rows; }
  finally { unlinkSync(file); }
}
async function main() {
  if (!process.argv.includes('--allow-staging-writes') || state.projectRef !== ref || !state.complete || state.failureOperation) throw new Error('Failure drill checkpoint refused');
  started = true;
  const actor = state.fixtures.operator.userId;
  if (!/^[\da-f-]{36}$/i.test(actor)) throw new Error('Fixture id invalid');
  const keys = await cli(['projects', 'api-keys', `--remote=${ref}`, '--output', 'json']);
  const rows = Array.isArray(keys) ? keys : keys.api_keys;
  const key = rows.find(k => k.name === 'service_role')?.api_key;
  if (!key) throw new Error('Staging runtime credential unavailable');
  const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const owner = await admin.auth.admin.getUserById(actor);
  check(!owner.error && owner.data.user?.user_metadata?.staging_run === state.run, 'failure drill uses only the owned fictional operator');
  for (;;) {
    const rate = (await sql(`select count(*)::int n,extract(epoch from min(created_at)+interval '61 seconds')*1000 deadline from private.admin_operations where actor=${q(actor)} and created_at>clock_timestamp()-interval '1 minute'`, true))[0];
    if (Number(rate.n) < 10) break;
    console.log('Waiting for the real management rate window; no timestamp rewrite.');
    await new Promise(resolve => setTimeout(resolve, Math.max(50, Math.min(60000, Number(rate.deadline) - Date.now()))));
  }
  const operation = randomUUID(), suffix = randomUUID().replaceAll('-', '');
  const helper = `staging_probe_${suffix}`, email = `irm-${state.run.slice(0, 8)}-reconciliation@example.test`;
  state.failureOperation = operation; state.failureProbe = helper;
  writeFileSync(manifestPath, JSON.stringify(state, null, 2));
  const reserve = await sql(`select public.begin_admin_command(${q(actor)},${q(operation)},'invite',null,null,'Staging Reconciliation Fixture',${q(email)},null,3600,60) as outcome;`);
  check(reserve[0].outcome.execute === true, 'drill reserves durable work before provider fixture generation');
  const generated = await admin.auth.admin.generateLink({ type: 'invite', email, options: { data: { staging_run: state.run, fixture_role: 'reconciliation' } } });
  check(!generated.error && generated.data.user, 'provider creates only a no-email reconciliation fixture');
  const target = generated.data.user.id;
  if (!/^[\da-f-]{36}$/i.test(target)) throw new Error('Provider fixture id invalid');
  state.fixtures.reconciliation = { userId: target, invitationId: operation };
  writeFileSync(manifestPath, JSON.stringify(state, null, 2));
  const before = (await sql(`select count(*)::int n from public.audit_logs where entity_id=${q(operation)}`, true))[0].n;
  // The trigger can reject only this drill's operation UUID. It is created and
  // dropped in one transaction, so other sessions never observe it. A failure
  // aborts the transaction and rolls back the helper objects as well.
  await sql(`begin;
create function private.${helper}() returns trigger language plpgsql set search_path='' as $fn$ begin if new.entity_id=${q(operation)}::uuid then raise exception 'Intentional staging audit probe';end if;return new;end;$fn$;
create trigger ${helper} before insert on public.audit_logs for each row execute function private.${helper}();
do $probe$ begin begin perform public.finish_admin_invitation(${q(actor)},${q(operation)},'succeeded',${q(target)});raise exception 'Expected injected audit failure';exception when raise_exception then if SQLERRM<>'Intentional staging audit probe' then raise;end if;end;end;$probe$;
drop trigger ${helper} on public.audit_logs;drop function private.${helper}();commit;`);
  const atomic = (await sql(`select (select count(*) from public.profiles where auth_user_id=${q(target)})::int profiles,(select status from private.admin_operations where id=${q(operation)}) status,(select count(*) from public.audit_logs where entity_id=${q(operation)})::int audits,(select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='private' and p.proname=${q(helper)})::int helpers;`, true))[0];
  check(atomic.profiles === 0 && atomic.status === 'pending' && atomic.audits === before, 'audit failure rolls profile, completion and audit changes back atomically');
  check(atomic.helpers === 0, 'scoped fault-injection helper removed by the same transaction');
  await sql(`select public.finish_admin_invitation(${q(actor)},${q(operation)},'reconciliation',null);`);
  const repeated = (await sql(`select public.begin_admin_command(${q(actor)},${q(operation)},'invite',null,null,'Staging Reconciliation Fixture',${q(email)},null,3600,60) outcome;`))[0].outcome;
  check(repeated.execute === false && repeated.status === 'reconciliation', 'repeating uncertain work cannot replay a provider invitation');
  await sql(`do $probe$ begin begin perform public.begin_admin_command(${q(actor)},${q(randomUUID())},'resend',${q(operation)},(select updated_at from private.admin_invitations where id=${q(operation)}),null,null,null,3600,60);raise exception 'Unexpected resend acceptance';exception when raise_exception then if SQLERRM not like '%not pending%' and SQLERRM not like '%Reconcile%' then raise;end if;end;end;$probe$;`);
  check(true, 'reconciliation blocks a fresh resend without altering the ledger');
  const final = (await sql(`select (select count(*) from public.profiles where auth_user_id=${q(target)})::int profiles,(select status from private.admin_operations where id=${q(operation)}) status,(select state from private.admin_invitations where id=${q(operation)}) invitation;`, true))[0];
  check(final.profiles === 0 && final.status === 'reconciliation' && final.invitation === 'reconciliation', 'uncertain provider fixture never acquires application approval');
}
main().catch(() => { console.error('Staging fault drill stopped; raw errors withheld. Inspect recorded state before retry.'); process.exitCode = 1; })
  .finally(() => { if (started) { mkdirSync('.staging', { recursive: true }); writeFileSync('.staging/failure-results.json', JSON.stringify({ projectRef: ref, results }, null, 2)); } });
