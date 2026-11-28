// @vitest-environment node
import { expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
it('protects username ownership, uniqueness, active access and durable login limits', async () => {
  const db = new PGlite();
  const a='11111111-1111-4111-8111-111111111111', b='22222222-2222-4222-8222-222222222222';
  try {
    await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;
      create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
      create function auth.uid()returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      create function auth.jwt()returns jsonb language sql as $$select '{}'::jsonb$$;
      grant usage on schema auth to authenticated;grant execute on all functions in schema auth to authenticated;`);
    for(const file of readdirSync('supabase/migrations').filter(f=>f.endsWith('.sql')).sort()) await db.exec(readFileSync('supabase/migrations/'+file,'utf8'));
    await db.exec(`insert into auth.users values('${a}','a@example.test',now()),('${b}','b@example.test',now());
      select set_config('app.audit_reason','Disposable username test',false);
      insert into public.profiles(auth_user_id,display_name,is_active)values('${a}','Test A',true),('${b}','Test B',true);
      select set_config('request.jwt.claim.sub','${a}',false);set role authenticated;`);
    expect((await db.query<{name:string}>("select public.set_my_admin_username(' Ana.Santos ') name")).rows[0].name).toBe('ana.santos');
    await expect(db.query("select public.set_my_admin_username('renamed')")).rejects.toThrow(/already chosen/);
    await expect(db.query("select public.resolve_admin_username_login('ana.santos')")).rejects.toThrow(/permission denied/);
    await expect(db.query('select * from private.admin_usernames')).rejects.toThrow();
    await db.exec(`select set_config('request.jwt.claim.sub','${b}',false);`);
    await expect(db.query("select public.set_my_admin_username('ANA.SANTOS')")).rejects.toThrow(/unique/);
    await db.exec('reset role;set role service_role;');
    const lookup=async()=> (await db.query<{d:{allowed:boolean;email?:string|null}}>("select public.resolve_admin_username_login('ANA.SANTOS') d")).rows[0].d;
    expect(await lookup()).toMatchObject({allowed:true,email:'a@example.test'});
    await db.exec(`reset role;update public.profiles set is_active=false where auth_user_id='${a}';set role service_role;`);
    expect(await lookup()).toMatchObject({allowed:true,email:null});
    expect((await lookup()).allowed).toBe(true);
    expect(await lookup()).toEqual({allowed:false});
    expect((await db.query<{d:{allowed:boolean}}>("select public.resolve_admin_username_login('unknown-one') d")).rows[0].d.allowed).toBe(true);
    expect((await db.query<{d:{allowed:boolean}}>("select public.resolve_admin_username_login('unknown-two') d")).rows[0].d.allowed).toBe(false);
  } finally { await db.close(); }
},30000);
