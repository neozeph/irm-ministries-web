// @vitest-environment node
import { expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
it("integrates completed Sundays, record states, newest ten and continuous six-month giving", async () => {
 const db=new PGlite();
 try {
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);create function auth.uid()returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;create function auth.jwt()returns jsonb language sql as $$select '{}'::jsonb$$;grant usage on schema auth to authenticated;grant execute on all functions in schema auth to authenticated;`);
 for(const f of readdirSync('supabase/migrations').filter(f=>f.endsWith('.sql')).sort()) await db.exec(readFileSync('supabase/migrations/'+f,'utf8'));
 await db.exec(`insert into auth.users values('11111111-1111-4111-8111-111111111111');select set_config('app.audit_reason','Test approval',false);insert into public.profiles(auth_user_id,display_name,is_active)values('11111111-1111-4111-8111-111111111111','Admin',true);select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',false);`);
 const dashboard=async()=> (await db.query<{d:any}>('select public.church_dashboard() d')).rows[0].d;
 let d=await dashboard();
 expect(d.latestSunday).toBeNull(); expect(d.weekAttendance).toBeNull();
 expect(d.givingTrend).toHaveLength(6); expect(d.givingTrend.every((x:any)=>x.value===0)).toBe(true);
 await db.exec(`insert into public.members(full_name,category_code,added_on,created_at) select 'Member '||n,'YWAP',current_date,now()-n*interval '1 day' from generate_series(1,12)n;
 insert into public.services(service_date,service_time) values ((date_trunc('week',(now() at time zone 'Asia/Manila')::date)::date-1),'08:00');`);
 d=await dashboard(); expect(d.latestSunday.records).toBe(0); expect(d.weekAttendance).toBe(0);
 expect(d.recentMembers).toHaveLength(10); expect(d.recentMembers[0].name).toBe('Member 1'); expect(d.recentMembers[9].name).toBe('Member 10');
 await db.exec(`insert into public.service_attendance(service_id,member_id,is_present) select s.id,m.id,m.full_name<>'Member 3' from public.services s cross join public.members m where m.full_name in ('Member 1','Member 2','Member 3');
 insert into public.services(service_date,service_time) values ((now() at time zone 'Asia/Manila')::date+7,'08:00');
 insert into public.giving_records(id,giving_date,member_id,giving_type,amount) select gen_random_uuid(),date_trunc('month',now() at time zone 'Asia/Manila')::date,id,'Tithe',100 from public.members where full_name in ('Member 1','Member 2');`);
 d=await dashboard(); expect(d.latestSunday.records).toBe(3); expect(d.weekAttendance).toBe(2); expect(d.attendanceTrend).toHaveLength(1);
 expect(d.givingTrend[5].value).toBe(200); expect(d.givingTrend.slice(0,5).every((x:any)=>x.value===0)).toBe(true);
 const months=(await db.query<{labels:string[]}> (`select array_agg(to_char(d,'Mon YYYY') order by d) labels from generate_series(date_trunc('month',now() at time zone 'Asia/Manila')-interval '5 months',date_trunc('month',now() at time zone 'Asia/Manila'),interval '1 month')d`)).rows[0].labels;
 expect(d.givingTrend.map((x:any)=>x.label)).toEqual(months);
 await db.exec("update public.service_attendance set is_present=false");
 d=await dashboard(); expect(d.weekAttendance).toBe(0); expect(d.latestSunday.records).toBe(3);
 await db.exec(`insert into public.services(service_date,service_time) values(date_trunc('week',(now() at time zone 'Asia/Manila')::date)::date-7,'09:00');`);
 d=await dashboard(); expect(d.latestSunday.records).toBe(3); expect(d.weekAttendance).toBe(0);
 } finally {await db.close();}
},30000);
