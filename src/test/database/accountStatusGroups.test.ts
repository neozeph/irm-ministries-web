// @vitest-environment node
import { expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
it('filters visible account groups before pagination while retaining legacy states', async () => {
  const db = new PGlite();
  const a='11111111-1111-4111-8111-111111111111', b='22222222-2222-4222-8222-222222222222';
  try {
    await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);
      create function auth.uid()returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      create function auth.jwt()returns jsonb language sql as $$select '{}'::jsonb$$;
      grant usage on schema auth to authenticated;grant execute on all functions in schema auth to authenticated;`);
    for(const f of readdirSync('supabase/migrations').filter(f=>f.endsWith('.sql')).sort()) await db.exec(readFileSync('supabase/migrations/'+f,'utf8'));
    await db.exec(`insert into auth.users values('${a}'),('${b}');select set_config('app.audit_reason','Disposable status group test',false);
      insert into public.profiles(auth_user_id,display_name,is_active)values('${a}','Test Active',true),('${b}','Test Inactive',false);
      insert into private.admin_usernames(auth_user_id,username)values('${a}','chosen.admin');
      insert into private.system_operator(auth_user_id)values('${a}');
      insert into private.admin_invitations(id,display_name,email,state,expires_at)
        select gen_random_uuid(),'Test '||state,state||'@example.test',state,now()+interval '1 day' from unnest(array['pending','provider_accepted','failed','cancelled','reconciliation'])state;
      insert into private.admin_invitations(id,display_name,email,state,expires_at)values(gen_random_uuid(),'Test Expired','expired@example.test','pending',now()-interval '1 day');
      select set_config('request.jwt.claim.sub','${a}',false);set role authenticated;`);
    const list=async(status:string,page=1,size=10)=>(await db.query<{d:{total:number;rows:{state:string}[]}}>('select public.list_admin_accounts($1,$2,$3,$4) d',['',status,page,size])).rows[0].d;
    const invited=await list('group:invited');expect(invited.total).toBe(2);expect(invited.rows.map(a=>a.state).sort()).toEqual(['pending','provider_accepted']);
    expect((await list('group:inactive',1,2)).total).toBe(5);
    expect((await list('group:inactive',3,2)).rows).toHaveLength(1);
    expect((await list('inactive')).total).toBe(1);
    const unnamed=(await db.query<{d:{rows:Record<string,unknown>[]}}>(`select public.list_admin_accounts('', 'inactive', 1, 10) d`)).rows[0].d.rows[0];
    expect(unnamed.username).toBeNull();expect(unnamed.display_name).toMatch(/^Username not set/);expect(JSON.stringify(unnamed)).not.toContain('Test Inactive');
    expect((await list('active')).total).toBe(1);
    const named=(await db.query<{d:{total:number;rows:{username:string | null}[]}}>('select public.list_admin_accounts($1,$2,$3,$4) d',['chosen.admin','',1,10])).rows[0].d;
    expect(named.total).toBe(1);expect(named.rows[0].username).toBe('chosen.admin');
  } finally { await db.close(); }
},30000);
