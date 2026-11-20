// Local disposable SQL only: no hosted client, email, credentials or environment files.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const fixture = JSON.parse(readFileSync('docs/testing/p3-20/business-fixture.json', 'utf8'));
assert.equal(fixture.giving.serviceLinked, false);
const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const a = id(1), b = id(2), member = id(31), service = id(32), receipt = id(33), attendance = id(34);
const db = new PGlite();
async function caller(user) {
  await db.exec('reset role');
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [user]);
  await db.exec('set role authenticated');
}
try {
  await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
    create schema auth;create table auth.users(id uuid primary key,email text,invited_at timestamptz,email_confirmed_at timestamptz);
    create function auth.uid()returns uuid language sql stable as $fn$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$fn$;
    create function auth.jwt()returns jsonb language sql stable as $fn$select '{}'::jsonb$fn$;
    grant usage on schema auth to authenticated;grant execute on all functions in schema auth to authenticated;`);
  for (const file of readdirSync('supabase/migrations').filter(f => f.endsWith('.sql')).sort())
    await db.exec(readFileSync(`supabase/migrations/${file}`, 'utf8'));
  await db.query('insert into auth.users(id,email)values($1,$2),($3,$4)', [a, 'a@example.test', b, 'b@example.test']);
  await db.exec("select set_config('app.audit_reason','Fictional local fixture validation',false)");
  await db.query('insert into public.profiles(id,auth_user_id,display_name,is_active)values($1,$2,$3,true),($4,$5,$6,true)',
    [id(11), a, fixture.accountA, id(12), b, fixture.accountB]);
  await caller(a);
  await db.query('insert into public.members(id,full_name,category_code,status,added_on)values($1,$2,$3,$4,$5)',
    [member, fixture.member.name, fixture.member.category, fixture.member.status, fixture.member.addedOn]);
  await db.query('insert into public.services(id,service_date,service_time)values($1,$2,$3)', [service, fixture.service.date, fixture.service.time]);
  await db.query('insert into public.service_attendance(id,service_id,member_id,is_present)values($1,$2,$3,$4)',
    [attendance, service, member, fixture.attendance.before]);
  await db.query('select public.save_giving_v2($1,null,$2,$3,$4,$5,$6,$7)',
    [receipt, null, fixture.giving.date, member, fixture.giving.type, fixture.giving.before, fixture.giving.method]);
  assert.equal((await db.query('select service_id from public.giving_records where id=$1', [receipt])).rows[0].service_id, null);
  await caller(b);
  assert.equal((await db.query('select public.user_management_access() allowed')).rows[0].allowed, false);
  assert.equal((await db.query('select public.list_member_page() page')).rows[0].page.total, fixture.expected.memberCount);
  assert.equal((await db.query('select public.list_service_page() page')).rows[0].page.total, fixture.expected.serviceCount);
  assert.equal((await db.query('select public.list_giving() page')).rows[0].page.summary.total, fixture.expected.givingTotalBefore);
  const revision = (await db.query('select updated_at::text revision from public.giving_records where id=$1', [receipt])).rows[0].revision;
  await db.query('update public.members set full_name=$1 where id=$2', [fixture.member.editedName, member]);
  await db.query('update public.service_attendance set is_present=$1 where id=$2', [fixture.attendance.after, attendance]);
  await db.query('select public.save_giving_v2($1,$2,$3,$4,$5,$6,$7,$8)',
    [receipt, revision, null, fixture.giving.date, member, fixture.giving.type, fixture.giving.after, fixture.giving.method]);
  await caller(a);
  await assert.rejects(db.query('select public.save_giving_v2($1,$2,$3,$4,$5,$6,$7,$8)',
    [receipt, revision, null, fixture.giving.date, member, fixture.giving.type, fixture.giving.staleAttempt, fixture.giving.method]), error => error.code === 'PT409');
  assert.equal((await db.query('select service_id from public.giving_records where id=$1', [receipt])).rows[0].service_id, null);
  assert.equal((await db.query('select full_name from public.members where id=$1', [member])).rows[0].full_name, fixture.member.editedName);
  assert.equal((await db.query('select is_present from public.service_attendance where id=$1', [attendance])).rows[0].is_present, fixture.attendance.after);
  assert.equal((await db.query('select public.list_giving() page')).rows[0].page.summary.total, fixture.expected.givingTotalAfter);
  await db.exec('reset role');
  const counts = (await db.query(`select (select count(*)::int from public.members) members,
    (select count(*)::int from public.services) services,(select count(*)::int from public.service_attendance) attendance,
    (select count(*)::int from public.giving_records) receipts,(select count(*)::int from public.profiles where is_active) active,
    (select count(*)::int from private.system_operator) operators`)).rows[0];
  assert.deepEqual(counts, { members: fixture.expected.memberCount, services: fixture.expected.serviceCount,
    attendance: fixture.expected.attendanceCount, receipts: fixture.expected.receiptCount,
    active: fixture.expected.activeAdministratorCount, operators: fixture.expected.operatorCount });
  assert.equal((await db.query("select count(*)::int n from public.audit_logs where actor_profile_id=$1 and action in ('member.updated','giving.updated')", [id(12)])).rows[0].n, 2);
  console.log('PASS local P3-20 fixture: two ordinary admins, date-based Giving, four fictional records, cross-admin edits, PT409 stale-write rejection, exact totals and audit attribution. No hosted writes.');
} finally {
  await db.close();
}
