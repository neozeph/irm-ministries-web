// @vitest-environment node
import { afterEach, beforeEach, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const operator = id(1), peer = id(2), inactive = id(3), unapproved = id(4);
const member = id(31), service = id(32), receipt = id(33), attendance = id(34);
let db: PGlite;
async function caller(user: string, role = 'authenticated') {
  await db.exec('reset role');
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [user]);
  await db.exec(`set role ${role}`);
}
beforeEach(async () => {
  db = new PGlite();
  await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
    create schema auth;create table auth.users(id uuid primary key,email text,invited_at timestamptz,email_confirmed_at timestamptz);
    create function auth.uid() returns uuid language sql stable as $fn$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$fn$;
    create function auth.jwt() returns jsonb language sql stable as $fn$select '{}'::jsonb$fn$;
    grant usage on schema auth to authenticated;grant execute on all functions in schema auth to authenticated;`);
  for (const file of readdirSync('supabase/migrations').filter(f => f.endsWith('.sql')).sort())
    await db.exec(readFileSync(`supabase/migrations/${file}`, 'utf8'));
  await db.exec(`insert into auth.users(id,email)values
    ('${operator}','operator@example.test'),('${peer}','peer@example.test'),
    ('${inactive}','inactive@example.test'),('${unapproved}','unapproved@example.test');
    select set_config('app.audit_reason','Fictional local approval fixture',false);
    insert into public.profiles(id,auth_user_id,display_name,is_active)values
    ('${id(11)}','${operator}','Fictional Operator',true),
    ('${id(12)}','${peer}','Fictional Administrator',true),
    ('${id(13)}','${inactive}','Fictional Inactive',false);
    insert into private.system_operator(auth_user_id)values('${operator}');`);
  await caller(operator);
  await db.query('insert into public.members(id,full_name,category_code)values($1,$2,$3)', [member, 'Fictional Shared Member', 'YWAP']);
  await db.query("insert into public.services(id,service_date,service_time)values($1,'2026-01-01','08:00')", [service]);
  await db.query('insert into public.service_attendance(id,service_id,member_id,is_present)values($1,$2,$3,false)', [attendance, service, member]);
  await db.query("select public.save_giving_v2($1,null,$2,'2026-01-01',$3,'Tithe',100,'Cash')", [receipt, service, member]);
}, 30000);
afterEach(async () => { await db.close(); });

it('lets a non-operator active administrator read and edit records created by another administrator', async () => {
  await caller(peer);
  expect((await db.query<{ value: boolean }>('select public.user_management_access() value')).rows[0].value).toBe(false);
  const members = (await db.query<{ value: { total: number; rows: { id: string }[] } }>('select public.list_member_page() value')).rows[0].value;
  expect(members.total).toBe(1); expect(members.rows[0].id).toBe(member);
  expect((await db.query<{ value: { total: number } }>('select public.list_service_page() value')).rows[0].value.total).toBe(1);
  expect((await db.query<{ value: { total: number; summary: { total: number } } }>('select public.list_giving() value')).rows[0].value).toMatchObject({ total: 1, summary: { total: 100 } });
  expect((await db.query('select id from public.service_attendance where id=$1', [attendance])).rows).toHaveLength(1);
  expect((await db.query('update public.members set full_name=$1 where id=$2 returning id', ['Fictional Peer Edit', member])).rows).toHaveLength(1);
  expect((await db.query('update public.service_attendance set is_present=true where id=$1 returning id', [attendance])).rows).toHaveLength(1);
  const revision = (await db.query<{ revision: string }>('select updated_at::text revision from public.giving_records where id=$1', [receipt])).rows[0].revision;
  await db.query("select public.save_giving_v2($1,$2,$3,'2026-01-01',$4,'Tithe',125,'Cash')", [receipt, revision, service, member]);
  // Account-management authority remains separate from shared record permissions.
  await expect(db.query("select public.begin_admin_command($1,$2,'deactivate',$3,now(),null,null,'Forbidden management',3600,60)", [peer, id(40), operator])).rejects.toThrow(/permission denied/);
  await caller(operator);
  expect((await db.query<{ full_name: string }>('select full_name from public.members where id=$1', [member])).rows[0].full_name).toBe('Fictional Peer Edit');
  expect((await db.query<{ is_present: boolean }>('select is_present from public.service_attendance where id=$1', [attendance])).rows[0].is_present).toBe(true);
  expect((await db.query<{ value: { summary: { total: number } } }>('select public.list_giving() value')).rows[0].value.summary.total).toBe(125);
  await db.exec('reset role');
  expect((await db.query("select id from public.audit_logs where actor_profile_id=$1 and action in ('member.updated','giving.updated')", [id(12)])).rows).toHaveLength(2);
});

it.each([inactive, unapproved])('denies shared records and mutations to unapproved/inactive identity %s', async user => {
  await caller(user);
  expect((await db.query('select id from public.members')).rows).toHaveLength(0);
  expect((await db.query('update public.members set full_name=$1 where id=$2 returning id', ['Forbidden Edit', member])).rows).toHaveLength(0);
  await expect(db.query('select public.list_member_page()')).rejects.toThrow(/Active administrator/);
  await expect(db.query("select public.save_giving_v2($1,null,null,'2026-01-01',null,'Offering',1,'Cash')", [id(50)])).rejects.toThrow(/Active administrator/);
});

it('denies anonymous shared-record reads and writes', async () => {
  await caller('', 'anon');
  await expect(db.query('select id from public.members')).rejects.toThrow(/permission denied/);
  await expect(db.query('select public.list_giving()')).rejects.toThrow(/permission denied/);
  await expect(db.query('update public.service_attendance set is_present=true')).rejects.toThrow(/permission denied/);
});
