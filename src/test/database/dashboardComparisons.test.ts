// @vitest-environment node
import { expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';

it('compares complete Sunday dates and elapsed giving periods without inventing missing data', async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
      create schema auth;create table auth.users(id uuid primary key);
      create function auth.uid()returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      create function auth.jwt()returns jsonb language sql as $$select '{}'::jsonb$$;
      grant usage on schema auth to authenticated;grant execute on all functions in schema auth to authenticated;`);
    for (const file of readdirSync('supabase/migrations').filter(f => f.endsWith('.sql')).sort()) {
      const sql = readFileSync(`supabase/migrations/${file}`, 'utf8');
      await db.exec(file.includes('dashboard_comparisons') ? sql.split('now()').join("'2026-03-31T08:00:00Z'::timestamptz") : sql);
    }
    await db.exec(`insert into auth.users values('11111111-1111-4111-8111-111111111111');
      select set_config('app.audit_reason','Disposable comparison test',false);
      insert into public.profiles(auth_user_id,display_name,is_active)values('11111111-1111-4111-8111-111111111111','Test Admin',true);
      select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',false);
      insert into public.members(full_name,category_code)values('Test Member','YWAP');`);
    const summary = async () => (await db.query<{d: any}>('select public.church_dashboard() d')).rows[0].d;
    let d = await summary();
    expect(d.attendanceComparison).toMatchObject({ current: null, previous: null, change: null });
    expect(d.givingComparison).toMatchObject({ current: null, previous: null, change: null, from: '2026-03-01', to: '2026-03-31', previousFrom: '2026-02-01', previousTo: '2026-02-28' });
    await db.exec(`insert into public.services(service_date,service_time)values
      ('2026-03-29','08:00'),('2026-03-29','16:00'),('2026-03-22','08:00'),('2026-03-08','08:00'),('2026-04-05','08:00');
      insert into public.service_attendance(service_id,member_id,is_present)
        select s.id,m.id,true from public.services s cross join public.members m;
      insert into public.giving_records(id,giving_date,giving_type,amount)values
        (gen_random_uuid(),'2026-03-01','Offering',120.10),
        (gen_random_uuid(),'2026-02-28','Offering',100.05),
        (gen_random_uuid(),'2026-04-01','Offering',999);`);
    d = await summary();
    expect(d.attendanceComparison).toMatchObject({ date: '2026-03-29', previousDate: '2026-03-22', current: 2, previous: 1, change: 1 });
    expect(d.givingComparison).toMatchObject({ current: 120.10, previous: 100.05, change: 20.05 });
    await db.exec(`update public.service_attendance set is_present=false where service_id in(select id from public.services where service_date='2026-03-29');`);
    expect((await summary()).attendanceComparison).toMatchObject({ current: 0, previous: 1, change: -1 });
    await db.exec(`delete from public.service_attendance where service_id in(select id from public.services where service_date='2026-03-22');`);
    expect((await summary()).attendanceComparison).toMatchObject({ current: 0, previous: null, change: null });
    await db.exec(`delete from public.service_attendance where service_id in(select id from public.services where service_date='2026-03-29' and service_time='16:00');`);
    expect((await summary()).attendanceComparison).toMatchObject({ current: null, previous: null, change: null });
    // A mid-month comparison excludes receipts later in either period.
    const migration = readFileSync('supabase/migrations/20261124001900_dashboard_comparisons.sql', 'utf8');
    await db.exec(migration.split('now()').join("'2026-03-15T08:00:00Z'::timestamptz"));
    await db.exec(`insert into public.giving_records(id,giving_date,giving_type,amount)values
      (gen_random_uuid(),'2026-02-14','Offering',20.05),
      (gen_random_uuid(),'2026-03-20','Offering',500);`);
    expect((await summary()).givingComparison).toMatchObject({ current: 120.10, previous: 20.05, change: 100.05, to: '2026-03-15', previousTo: '2026-02-15' });
    await db.exec(`select set_config('request.jwt.claim.sub','22222222-2222-4222-8222-222222222222',false);set role authenticated;`);
    await expect(summary()).rejects.toThrow(/Active administrator/);
  } finally { await db.close(); }
}, 30000);
