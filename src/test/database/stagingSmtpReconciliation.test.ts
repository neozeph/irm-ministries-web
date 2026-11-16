// @vitest-environment node
import { afterEach, beforeEach, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
let db: PGlite;
const actor='50f6fdc2-2ee2-49cd-9eb0-9be00b9d1d4f', target='92b6303b-f2f7-495c-9d42-0f950a395fa6', operation='d5a8e5ee-8181-443f-b111-3de70fb8012b';
const profile='00000000-0000-4000-8000-000000000070';
const repair=()=>readFileSync('supabase/operations/reconcile_staging_smtp_535.sql','utf8');
beforeEach(async()=>{
 db=new PGlite();
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;
 create table auth.users(id uuid primary key,email text,invited_at timestamptz,email_confirmed_at timestamptz);
 create function auth.uid()returns uuid language sql as $fn$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$fn$;
 create function auth.jwt()returns jsonb language sql as $fn$select '{}'::jsonb$fn$;grant usage on schema auth to authenticated;grant execute on all functions in schema auth to authenticated;`);
 for(const file of readdirSync('supabase/migrations').filter(f=>f.endsWith('.sql')).sort())await db.exec(readFileSync('supabase/migrations/'+file,'utf8'));
 await db.exec(`insert into auth.users(id,email)values('${actor}','operator@example.test');select set_config('app.audit_reason','Fictional reconciliation fixture',false);
 insert into public.profiles(id,auth_user_id,display_name,is_active)values('${profile}','${actor}','Fictional Operator',true);
 insert into private.system_operator(auth_user_id)values('${actor}');
 insert into private.admin_invitations(id,display_name,email,state,expires_at,updated_at)values('${target}','Fictional Recipient','recipient@example.test','reconciliation',now(),'2026-11-15 12:49:55.586355+00');
 insert into private.admin_operations(id,actor,command,target,request,status,updated_at)values
 ('${target}','${actor}','invite','${target}','{}','failed',now()),
 ('${operation}','${actor}','reissue','${target}','{}','reconciliation','2026-11-15 12:49:55.586715+00'),
 ('00000000-0000-4000-8000-000000000099','${actor}','invite',null,'{}','reconciliation',now());
 select private.log_user_operation('${actor}','${operation}','reissue','pending');
 select private.log_user_operation('${actor}','${operation}','reissue','reconciliation');`);
},30000);
afterEach(async()=>{await db.close();});
it('changes only the exact blocked attempt and invitation, retaining history and adding reconciliation audit',async()=>{
 await db.exec(repair());
 expect((await db.query<{status:string;provider_error_code:string}>('select status,provider_error_code from private.admin_operations where id=$1',[operation])).rows[0]).toEqual({status:'failed',provider_error_code:'provider_rejected'});
 expect((await db.query<{state:string}>('select state from private.admin_invitations where id=$1',[target])).rows[0].state).toBe('failed');
 expect((await db.query<{status:string}>('select status from private.admin_operations where id=$1',[target])).rows[0].status).toBe('failed');
 expect((await db.query<{status:string}>("select status from private.admin_operations where id='00000000-0000-4000-8000-000000000099'")).rows[0].status).toBe('reconciliation');
 const audit=(await db.query<{actor_profile_id:string;change_details:{command:string;outcome:string}}>("select actor_profile_id,change_details from public.audit_logs where entity_id=$1 and change_details->>'command'='reconcile'",[operation])).rows;
 expect(audit).toHaveLength(1);expect(audit[0].actor_profile_id).toBe(profile);expect(audit[0].change_details).toMatchObject({command:'reconcile',outcome:'failed'});
 expect((await db.query('select id from auth.users')).rows).toHaveLength(1);expect((await db.query('select id from public.profiles')).rows).toHaveLength(1);
 await expect(db.exec(repair())).rejects.toThrow(/checkpoint changed/);await db.exec('rollback');
});
it('refuses repair if a provider identity now exists',async()=>{
 await db.exec("insert into auth.users(id,email)values('00000000-0000-4000-8000-000000000020','recipient@example.test')");
 await expect(db.exec(repair())).rejects.toThrow(/evidence changed/);await db.exec('rollback');
 expect((await db.query<{status:string}>('select status from private.admin_operations where id=$1',[operation])).rows[0].status).toBe('reconciliation');
});
it('refuses stale invitation revisions',async()=>{
 await db.query('update private.admin_invitations set updated_at=now() where id=$1',[target]);
 await expect(db.exec(repair())).rejects.toThrow(/checkpoint changed/);await db.exec('rollback');
 await db.exec("update private.admin_invitations set updated_at='2026-11-15 12:49:55.586355+00' where id='"+target+"'");
 await db.exec(repair());await expect(db.exec(repair())).rejects.toThrow(/checkpoint changed/);await db.exec('rollback');
});
it('rolls back both status changes when the reconciliation audit insert fails',async()=>{
 await db.exec(`create function public.fail_repair_audit()returns trigger language plpgsql as $audit$begin if new.change_details->>'command'='reconcile' then raise exception 'Repair audit unavailable';end if;return new;end;$audit$;
 create trigger fail_repair before insert on public.audit_logs for each row execute function public.fail_repair_audit();`);
 await expect(db.exec(repair())).rejects.toThrow(/audit unavailable/);await db.exec('rollback');
 expect((await db.query<{status:string}>('select status from private.admin_operations where id=$1',[operation])).rows[0].status).toBe('reconciliation');
 expect((await db.query<{state:string}>('select state from private.admin_invitations where id=$1',[target])).rows[0].state).toBe('reconciliation');
});

it('refuses recovery if the recorded operator is no longer designated and active',async()=>{
 await db.query('update public.profiles set is_active=false where auth_user_id=$1',[actor]);
 await expect(db.exec(repair())).rejects.toThrow(/Active designated operator/);await db.exec('rollback');
});
