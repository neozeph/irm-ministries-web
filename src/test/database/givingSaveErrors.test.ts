// @vitest-environment node
import { afterEach, beforeEach, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
let db: PGlite;
const id=(n:number)=>`20000000-0000-4000-8000-${String(n).padStart(12,"0")}`;
const a=id(1),b=id(2),inactive=id(3),receipt=id(10);
async function caller(user:string,role="authenticated") {
 await db.exec("reset role");await db.query("select set_config('request.jwt.claim.sub',$1,false)",[user]);await db.exec(`set role ${role}`);
}
async function save(amount=100,revision:string|null=null,target=receipt,method="Cash") {
 return db.query('select public.save_giving_v2($1,$2,null,$3,null,$4,$5,$6)',[target,revision,"2026-11-16","Offering",amount,method]);
}
async function state(){await db.exec('reset role');return(await db.query<{amount:string;revision:string;service_id:string|null}>('select amount::text amount,updated_at::text revision,service_id from public.giving_records where id=$1',[receipt])).rows[0];}
beforeEach(async()=>{
 db=new PGlite();await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key,email text,invited_at timestamptz,email_confirmed_at timestamptz);create function auth.uid()returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;create function auth.jwt()returns jsonb language sql as $$select '{}'::jsonb$$;grant usage on schema auth to authenticated;grant execute on all functions in schema auth to authenticated;`);
 for(const file of readdirSync('supabase/migrations').filter(f=>f.endsWith('.sql')).sort())await db.exec(readFileSync(`supabase/migrations/${file}`,'utf8'));
 await db.exec(`insert into auth.users(id)values('${a}'),('${b}'),('${inactive}');select set_config('app.audit_reason','Fictional local test setup',false);insert into public.profiles(auth_user_id,display_name,is_active)values('${a}','Fictional A',true),('${b}','Fictional B',true),('${inactive}','Fictional Inactive',false)`);
 await caller(a);
},30000);
afterEach(async()=>{await db.close();});
it('returns a stable conflict code and preserves B values, revision and audit after A stale save',async()=>{
 await save();const initial=await state();expect(initial.service_id).toBeNull();
 await caller(b);await save(125,initial.revision);const updated=await state();await caller(a);
 await expect(save(130,initial.revision)).rejects.toMatchObject({code:'PT409'});
 expect(await state()).toEqual(updated);expect(updated.amount).toBe('125.00');
 expect((await db.query<{count:number}>("select count(*)::int count from public.audit_logs where entity_id=$1 and action in ('giving.created','giving.updated')",[receipt])).rows[0].count).toBe(2);
});
it('preserves idempotent creates and rejects mismatched reuse without another audit',async()=>{
 await save();const initial=await state();await caller(a);await save();expect(await state()).toEqual(initial);await caller(a);
 await expect(save(130)).rejects.toMatchObject({code:'PT409'});expect(await state()).toEqual(initial);
 expect((await db.query<{count:number}>('select count(*)::int count from public.audit_logs where entity_id=$1',[receipt])).rows[0].count).toBe(1);
});
it('does not distinguish a missing receipt from another unavailable revision',async()=>{
 await expect(save(125,'2026-11-16T00:00:00Z',id(99))).rejects.toMatchObject({code:'PT409'});
 await db.exec('reset role');expect((await db.query('select id from public.giving_records')).rows).toHaveLength(0);
});
it.each([[inactive,'authenticated'],['','anon']])('denies %s before exposing a conflict',async(user,role)=>{
 await caller(user,role);await expect(save(125,'2026-11-16T00:00:00Z')).rejects.toMatchObject({code:'42501'});
});
it.each([[0,'Cash'],[100.001,'Cash'],[100,'Unknown']] as const)('rejects invalid amount/method %s/%s with a validation code',async(amount,method)=>{
 await expect(save(amount,null,receipt,method)).rejects.toMatchObject({code:'22023'});
});
it('rolls back an update if auditing fails and does not mislabel that failure as conflict',async()=>{
 await save();const initial=await state();await db.exec("create function public.reject_test_audit()returns trigger language plpgsql as $$begin raise exception 'Fictional audit unavailable';end;$$;create trigger reject_test_audit before insert on public.audit_logs for each row execute function public.reject_test_audit()");
 await caller(a);await expect(save(125,initial.revision)).rejects.toMatchObject({code:'P0001'});expect(await state()).toEqual(initial);
});
