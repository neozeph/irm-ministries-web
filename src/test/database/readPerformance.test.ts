// @vitest-environment node
import { afterAll, beforeAll, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
const db = new PGlite();
const id = (n: number) => `20000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const admin = id(1), outsider = id(2), inactive = id(3), service = id(10);
async function value(sql: string, args: unknown[] = []) {
  return (await db.query<{ data: any }>(`select ${sql} as data`, args)).rows[0].data;
}
async function asUser(user = admin) {
  await db.exec(`reset role;select set_config('request.jwt.claim.sub','${user}',false);set role authenticated;`);
}
beforeAll(async () => {
  await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
    create schema auth;create table auth.users(id uuid primary key);
    create function auth.uid()returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    create function auth.jwt()returns jsonb language sql as $$select '{}'::jsonb$$;
    grant usage on schema auth to authenticated;grant execute on all functions in schema auth to authenticated;`);
  for (const file of readdirSync("supabase/migrations").filter(f => f.endsWith(".sql")).sort())
    await db.exec(readFileSync(`supabase/migrations/${file}`, "utf8"));
  await db.exec(`insert into auth.users values('${admin}'),('${outsider}'),('${inactive}');
    select set_config('app.audit_reason','Disposable read performance test',false);
    insert into public.profiles(auth_user_id,display_name,is_active)values('${admin}','Test Admin',true),('${inactive}','Inactive Admin',false);
    select set_config('request.jwt.claim.sub','${admin}',false);
    insert into public.members(id,full_name,category_code,status,added_on)
      select ('20000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,'Test Member '||lpad((n-100)::text,3,'0'),
        case when n=121 then 'Kidz' else 'YWAP' end,'active','2020-01-01'::date from generate_series(101,125)n;
    insert into public.services(id,service_date,service_time)values('${service}','2020-11-01','08:00'),('${id(11)}','2020-11-08','08:00'),('${id(12)}','2099-11-01','08:00');
    insert into public.service_attendance(service_id,member_id,is_present)values
      ('${service}','${id(101)}',true),('${service}','${id(121)}',true),('${service}','${id(102)}',false),
      ('${id(11)}','${id(101)}',true),('${id(12)}','${id(101)}',true);
    insert into public.service_attendance(service_id,member_id,is_present)
      select '${id(11)}',('20000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,true from generate_series(102,112)n;
    insert into public.giving_records(id,giving_date,giving_type,amount)
      select gen_random_uuid(),d::date,t,a from (values
      ('2020-11-01','Offering',100),('2020-11-02','Offering',0.10),('2020-11-08','Offering',0.20),('2020-11-30','Tithe',50),('2020-12-01','Offering',999))v(d,t,a);`);
  await asUser();
}, 30000);
afterAll(async () => { await db.close(); });

it("002.1 returns only a bounded roster page with whole-service totals and missing attendance absent", async () => {
  const first = await value("public.list_service_roster($1,'','',1,20)", [service]);
  expect(first).toMatchObject({ total: 25, memberTotal: 25, presentTotal: 2, page: 1 });
  expect(first.members).toHaveLength(20);
  expect(first.members[0]).toMatchObject({ id: id(101), name: "Test Member 001", category: "YWAP" });
  expect(first.records).toHaveLength(2);
  expect(first.records.find((r: any) => r.memberId === id(102)).isPresent).toBe(false);
  const last = await value("public.list_service_roster($1,'','',99,20)", [service]);
  expect(last.page).toBe(2); expect(last.members).toHaveLength(5);
  expect(last.records).toHaveLength(1);
  expect(last.members[0].id).toBe(id(121));
});
it("002.2 filters safely without changing global counts or leaking another service", async () => {
  const result = await value("public.list_service_roster($1,'  021  ','Kidz',3,20)", [service]);
  expect(result).toMatchObject({ total: 1, memberTotal: 25, presentTotal: 2, page: 1 });
  expect(result.members.map((m: any) => m.id)).toEqual([id(121)]);
  const empty = await value("public.list_service_roster($1,'😇%_','',1,20)", [service]);
  expect(empty.members).toEqual([]); expect(empty.records).toEqual([]);
  expect(empty).toMatchObject({ total: 0, memberTotal: 25, presentTotal: 2, page: 1 });
  const other = await value("public.list_service_roster($1,'001','',1,20)", [id(11)]);
  expect(other.records[0].serviceId).toBe(id(11));
});
it("003.1 aggregates exact weekly totals and paginates all ranked attendees", async () => {
  const first = await value("public.church_report_page('2020-11-01',1,10)");
  expect(first).toMatchObject({ totalGiving: 150.3, servicesHeld: 2, attendeeTotal: 13, attendeePage: 1 });
  expect(first.weeklyGiving.map((w: any) => w.value)).toEqual([100, 0.3, 0, 0, 0, 50]);
  expect(first.weeklyGiving[0].label).toBe("1 Nov 2020");
  expect(first.weeklyGiving[5].label).toBe("30 Nov 2020");
  expect(first.topAttendees).toHaveLength(10);
  expect(first.topAttendees[0]).toMatchObject({ id: id(101), count: 2 });
  const last = await value("public.church_report_page('2020-11-01',99,10)");
  expect(last).toMatchObject({ attendeeTotal: 13, attendeePage: 2 });
  expect(last.topAttendees.map((m: any) => m.id)).toEqual([id(111), id(112), id(121)]);
  const old = await value("public.church_report('2020-11-01')");
  for (const key of ["totalGiving", "averageAttendance", "servicesHeld", "newMembers", "byType", "byMethod", "services", "church"])
    expect(first[key]).toEqual(old[key]);
});
it("003.2 handles empty, leap-year and future periods without invented attendance", async () => {
  const empty = await value("public.church_report_page('2020-02-01',1,10)");
  expect(empty.weeklyGiving).toHaveLength(5);
  expect(empty.weeklyGiving.every((w: any) => w.value === 0)).toBe(true);
  expect(empty).toMatchObject({ servicesHeld: 0, attendeeTotal: 0, attendeePage: 1, topAttendees: [] });
  const future = await value("public.church_report_page('2099-11-01',1,10)");
  expect(future).toMatchObject({ servicesHeld: 0, attendeeTotal: 0, topAttendees: [] });
});
it("002/003 reject malformed read filters and missing services", async () => {
  for (const args of [[service, "", "", 0, 20], [service, "", "", 1, 101], [service, "", "bogus", 1, 20], [null, "", "", 1, 20]])
    await expect(value("public.list_service_roster($1,$2,$3,$4,$5)", args)).rejects.toThrow();
  await expect(value("public.list_service_roster($1)", [id(999)])).rejects.toThrow(/Service/);
  for (const args of [[null, 1, 10], ["2020-11-01", 0, 10], ["2020-11-01", 1, 101]])
    await expect(value("public.church_report_page($1,$2,$3)", args)).rejects.toThrow();
});
it("002/003 deny anonymous, unapproved and inactive users", async () => {
  try {
    await db.exec("reset role;set role anon;");
    await expect(value("public.list_service_roster($1)", [service])).rejects.toThrow();
    await expect(value("public.church_report_page('2020-11-01')")).rejects.toThrow();
    for (const user of [outsider, inactive]) {
      await asUser(user);
      await expect(value("public.list_service_roster($1)", [service])).rejects.toThrow(/administrator/i);
      await expect(value("public.church_report_page('2020-11-01')")).rejects.toThrow(/administrator/i);
    }
  } finally { await asUser(); }
});

it("006 bounds inclusive service periods, clamps pages and preserves exact present/member totals", async () => {
  const first = await value("public.list_service_period_page('2020-11-01','2020-11-08',1,1)");
  expect(first).toMatchObject({total:2,page:1,memberTotal:25});
  expect(first.rows).toHaveLength(1);
  expect(first.rows[0]).toMatchObject({id:id(11),service_date:'2020-11-08',present_count:12});
  const last = await value("public.list_service_period_page('2020-11-01','2020-11-08',99,1)");
  expect(last).toMatchObject({total:2,page:2,memberTotal:25});
  expect(last.rows[0]).toMatchObject({id:service,present_count:2});
  expect(await value("public.list_service_period_page('2020-02-01','2020-02-29',1,10)")).toEqual({rows:[],total:0,page:1,memberTotal:25});
  const future = await value("public.list_service_period_page('2099-11-01','2099-11-01',1,10)");
  expect(future.rows[0]).toMatchObject({id:id(12),present_count:1});
  expect((await value("public.list_service_page(1,10)")).total).toBe(3);
});
it("006 rejects invalid periods/pages and denies anonymous, inactive and unapproved callers",async()=>{
  for(const args of [[null,'2020-11-01',1,10],['2020-11-01',null,1,10],['2020-11-02','2020-11-01',1,10],['2020-11-01','2020-11-02',0,10],['2020-11-01','2020-11-02',1,101],['2020-11-01','2020-11-02',1,null]])
    await expect(value('public.list_service_period_page($1,$2,$3,$4)',args)).rejects.toThrow();
  try {
    await db.exec('reset role;set role anon;');
    await expect(value("public.list_service_period_page('2020-11-01','2020-11-08')")).rejects.toThrow();
    for(const user of [outsider,inactive]) {
      await asUser(user);
      await expect(value("public.list_service_period_page('2020-11-01','2020-11-08')")).rejects.toThrow(/administrator/i);
    }
  } finally {await asUser();}
});

it("007 includes exact monthly visitors in the dashboard snapshot without changing existing metrics",async()=>{
 const before=await value('public.church_dashboard()');expect(before.monthlyVisitors).toBe(0);
 await db.exec(`insert into public.members(full_name,category_code,status,added_on)
   select 'Visitor Count Test '||n,'YWAP','visitor',date_trunc('month',now() at time zone 'Asia/Manila')::date from generate_series(1,1200)n;
   insert into public.members(full_name,category_code,status,added_on)values
   ('Visitor Today','YWAP','visitor',(now() at time zone 'Asia/Manila')::date),
   ('Visitor Prior Month','YWAP','visitor',date_trunc('month',now() at time zone 'Asia/Manila')::date-1),
   ('Active Today','YWAP','active',(now() at time zone 'Asia/Manila')::date),
   ('Archived Today','YWAP','archived',(now() at time zone 'Asia/Manila')::date);`);
 await expect(db.exec("insert into public.members(full_name,category_code,status,added_on)values('Future Visitor','YWAP','visitor',(now() at time zone 'Asia/Manila')::date+1)")).rejects.toThrow(/check constraint/i);
 const after=await value('public.church_dashboard()');
 expect(after.monthlyVisitors).toBe(1201);expect(after.members).toBe(before.members+1204);
 for(const key of ['date','church','weekAttendance','latestSunday','attendanceChange','monthGiving','lastMonthGiving','attendanceTrend','givingTrend'])expect(after[key]).toEqual(before[key]);
 expect(after.givingTrend).toHaveLength(6);
 expect(after.date).toBe((await db.query<{today:string}>("select to_char((now() at time zone 'Asia/Manila')::date,'YYYY-MM-DD') today")).rows[0].today);
});
it("007 denies dashboard counts to anonymous, unapproved and inactive callers",async()=>{
 try {
  await db.exec('reset role;set role anon;');await expect(value('public.church_dashboard()')).rejects.toThrow();
  for(const user of [outsider,inactive]){await asUser(user);await expect(value('public.church_dashboard()')).rejects.toThrow(/administrator/i);}
 }finally{await asUser();}
});

it('008 summarizes all groups beyond the row cap with bounded private-data-free avatars',async()=>{
 const summary=await value('public.member_group_summary()');
 expect(summary.map((g:any)=>g.category)).toEqual(['Kalalakihan','Kababaihan','YMO','YWAP','Kidz']);
 expect(summary.find((g:any)=>g.category==='YWAP')).toMatchObject({total:1228,active:25});
 expect(summary.find((g:any)=>g.category==='Kidz')).toMatchObject({total:1,active:1});
 expect(summary.find((g:any)=>g.category==='YMO')).toEqual({category:'YMO',total:0,active:0,sample:[]});
 const samples=summary.find((g:any)=>g.category==='YWAP').sample;
 expect(samples).toHaveLength(4);expect(samples.map((m:any)=>m.name)).toEqual(['Active Today','Archived Today','Test Member 001','Test Member 002']);
 expect(samples.every((m:any)=>Object.keys(m).sort().join(',')==='category,id,name')).toBe(true);
 await db.exec(`insert into public.members(id,full_name,category_code,status,added_on)values('${id(9002)}','Same Name','YMO','inactive','2020-01-01'),('${id(9001)}','Same Name','YMO','active','2020-01-01');`);
 const tied=(await value('public.member_group_summary()')).find((g:any)=>g.category==='YMO');
 expect(tied).toMatchObject({total:2,active:1});expect(tied.sample.map((m:any)=>m.id)).toEqual([id(9001),id(9002)]);
});
it('008 denies group summaries to anonymous, inactive and unapproved callers',async()=>{
 try {
  await db.exec('reset role;set role anon;');await expect(value('public.member_group_summary()')).rejects.toThrow();
  for(const user of [outsider,inactive]){await asUser(user);await expect(value('public.member_group_summary()')).rejects.toThrow(/administrator/i);}
 }finally{await asUser();}
});
