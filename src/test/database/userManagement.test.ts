// @vitest-environment node
import { afterEach, beforeEach, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
let db: PGlite;
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const actor = id(1), peer = id(2), inactive = id(3), stranger = id(4), invite = id(10), newUser = id(20);
async function caller(user: string, role = "authenticated") {
  await db.exec(`reset role;select set_config('request.jwt.claim.sub','${user}',false);set role ${role}`);
}
async function begin(command: string, op = invite, target: string | null = null, revision: string | null = null, name: string | null = null, email: string | null = null, reason: string | null = null) {
  return (await db.query<{ r: { execute: boolean; status: string } }>("select public.begin_admin_command($1,$2,$3,$4,$5,$6,$7,$8,3600,60) r", [actor, op, command, target, revision, name, email, reason])).rows[0].r;
}
async function revision(table: "profiles" | "admin_invitations", target: string) {
  await db.exec("reset role");
  const r = await db.query<{ revision: string }>(`select updated_at::text revision from ${table === "profiles" ? "public" : "private"}.${table} where id=$1`, [target]);
  await caller(actor, "service_role"); return r.rows[0].revision;
}
async function provision() {
  await caller(actor, "service_role");
  await begin("invite", invite, null, null, "Invited Person", "invited@example.test");
  await db.exec(`reset role;insert into auth.users(id,email,invited_at) values('${newUser}','invited@example.test',now());`);
  await caller(actor, "service_role");
  await db.query("select public.finish_admin_invitation($1,$2,'succeeded',$3)", [actor, invite, newUser]);
}
beforeEach(async () => {
  db = new PGlite();
  await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;
    create table auth.users(id uuid primary key,email text,invited_at timestamptz,email_confirmed_at timestamptz,encrypted_password text default 'fictional-password-hash');
    create function auth.uid()returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    create function auth.jwt()returns jsonb language sql as $$select '{}'::jsonb$$;grant usage on schema auth to authenticated;grant execute on all functions in schema auth to authenticated;`);
  for (const file of readdirSync("supabase/migrations").filter(f => f.endsWith(".sql")).sort()) await db.exec(readFileSync(`supabase/migrations/${file}`, "utf8"));
  await db.exec(`insert into auth.users(id,email) values('${actor}','operator@example.test'),('${peer}','peer@example.test'),('${inactive}','inactive@example.test'),('${stranger}','stranger@example.test');
    select set_config('app.audit_reason','Fictional test provisioning',false);
    insert into public.profiles(id,auth_user_id,display_name,is_active) values('${actor}','${actor}','Test Operator',true),('${peer}','${peer}','Test Peer',true),('${inactive}','${inactive}','Test Inactive',false);
    insert into private.system_operator(auth_user_id) values('${actor}');`);
}, 30000);
afterEach(async () => { await db.close(); });

async function expiredBoundInvitation() {
  await provision();
  await db.exec(`reset role;update private.admin_invitations set expires_at=now()-interval '1 hour',updated_at=now()-interval '2 minutes' where id='${invite}'`);
  return revision('admin_invitations', invite);
}
it('renews an expired bound invitation once without activating or replacing its identity', async () => {
  const rev=await expiredBoundInvitation();
  expect(await begin('renew',id(70),invite,rev,null,null,'Recipient ready for setup')).toEqual(expect.objectContaining({execute:true,status:'pending'}));
  expect(await begin('renew',id(70),invite,rev,null,null,'Recipient ready for setup')).toEqual({execute:false,status:'reconciliation'});
  await expect(begin('renew',id(71),invite,rev,null,null,'Recipient ready for setup')).rejects.toThrow();
  await db.query("select public.finish_admin_invitation($1,$2,'succeeded',$3)",[actor,id(70),newUser]);
  expect(await begin('renew',id(70),invite,rev,null,null,'Recipient ready for setup')).toEqual({execute:false,status:'succeeded'});
  await db.exec('reset role');
  expect((await db.query<{state:string;valid:boolean;auth_user_id:string}>('select state,expires_at>now() valid,auth_user_id from private.admin_invitations where id=$1',[invite])).rows[0]).toEqual({state:'provider_accepted',valid:true,auth_user_id:newUser});
  expect((await db.query<{is_active:boolean}>('select is_active from public.profiles where auth_user_id=$1',[newUser])).rows[0].is_active).toBe(false);
  expect((await db.query('select id from public.audit_logs where entity_id=$1',[id(70)])).rows).toHaveLength(2);
  expect((await db.query<{status:string}>('select status from private.admin_operations where id=$1',[invite])).rows[0].status).toBe('succeeded');
});
it.each(['confirmed','active','operator','unexpired','unbound','cancelled','accepted','reconciliation','pending-operation','stale','reason','cooldown','rate'])('refuses unsafe invitation renewal: %s',async condition=>{
  let rev=await expiredBoundInvitation();
  await db.exec('reset role');
  if(condition==='confirmed') await db.exec(`update auth.users set email_confirmed_at=now() where id='${newUser}'`);
  if(condition==='active') await db.exec(`update public.profiles set is_active=true where auth_user_id='${newUser}'`);
  if(condition==='operator') await db.exec(`update private.system_operator set auth_user_id='${newUser}'`);
  if(condition==='unexpired') await db.exec(`update private.admin_invitations set expires_at=now()+interval '1 hour' where id='${invite}'`);
  if(condition==='unbound') await db.exec(`update private.admin_invitations set auth_user_id=null where id='${invite}'`);
  if(['cancelled','accepted','reconciliation'].includes(condition)) await db.exec(`update private.admin_invitations set state='${condition}' where id='${invite}'`);
  if(condition==='pending-operation') await db.exec(`update private.admin_operations set status='reconciliation' where id='${invite}'`);
  if(condition==='cooldown') await db.exec(`update private.admin_invitations set updated_at=clock_timestamp() where id='${invite}'`);
  if(condition==='rate') await db.exec(`insert into private.admin_operations(id,actor,command,target,request,status) select ('00000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,'${actor}','cancel','${invite}','{}','succeeded' from generate_series(100,108)n`);
  rev=await revision('admin_invitations',invite);
  await expect(begin('renew',id(70),invite,condition==='stale'?'2000-01-01':rev,null,null,condition==='reason'?'':'Recipient ready')).rejects.toThrow();
  await db.exec('reset role');expect((await db.query('select id from private.admin_operations where id=$1',[id(70)])).rows).toHaveLength(0);
});
it.each(['failed','reconciliation'])('records renewal %s without granting access',async outcome=>{
 const rev=await expiredBoundInvitation();await begin('renew',id(70),invite,rev,null,null,'Recipient ready');
 await db.query('select public.finish_admin_invitation($1,$2,$3,null)',[actor,id(70),outcome]);await db.exec('reset role');
 expect((await db.query<{state:string}>('select state from private.admin_invitations where id=$1',[invite])).rows[0].state).toBe(outcome==='failed'?'provider_accepted':'reconciliation');
 expect((await db.query<{is_active:boolean}>('select is_active from public.profiles where auth_user_id=$1',[newUser])).rows[0].is_active).toBe(false);
});

it.each(['succeeded', 'failed', 'reconciliation'])("preserves acceptance when a late resend finishes as %s", async outcome => {
  await provision();
  await db.exec(`reset role;update private.admin_invitations set updated_at=now()-interval '2 minutes' where id='${invite}';`);
  await begin('resend', id(30), invite, await revision('admin_invitations', invite));
  await db.exec(`reset role;update auth.users set email_confirmed_at=now() where id='${newUser}';`);
  await caller(newUser);
  await db.query('select public.confirm_admin_invitation()');
  await caller(actor, 'service_role');
  await db.query('select public.finish_admin_invitation($1,$2,$3,$4)', [actor, id(30), outcome, outcome === 'succeeded' ? newUser : null]);
  await db.exec('reset role');
  expect((await db.query<{ state: string }>('select state from private.admin_invitations where id=$1', [invite])).rows[0].state).toBe('accepted');
  expect((await db.query<{ status: string }>('select status from private.admin_operations where id=$1', [id(30)])).rows[0].status).toBe(outcome);
  expect((await db.query<{ is_active: boolean }>('select is_active from public.profiles where auth_user_id=$1', [newUser])).rows[0].is_active).toBe(true);
  const rev = await revision('admin_invitations', invite);
  await expect(begin('cancel', id(31), invite, rev)).rejects.toThrow(/not pending/);
});

it.each([["", "anon"], [stranger, "authenticated"], [inactive, "authenticated"]])("denies list access to unapproved caller %s", async (user, role) => {
  await caller(user, role);
  await expect(db.query("select public.list_admin_accounts()" )).rejects.toThrow();
});
it("allows active administrators a paged allowlisted list without emails or direct table access", async () => {
  await caller(peer);
  const p = (await db.query<{ r: { rows: object[]; total: number; operator: boolean } }>("select public.list_admin_accounts('','',1,1) r")).rows[0].r;
  expect(p.total).toBe(3); expect(p.rows).toHaveLength(1); expect(p.operator).toBe(false);
  expect(JSON.stringify(p)).not.toMatch(/email|example\.test|token|auth_user_id/);
  await expect(db.query("select * from public.profiles")).rejects.toThrow();
  await expect(db.exec("update public.profiles set is_active=true")).rejects.toThrow();
  await expect(db.query("select * from private.system_operator")).rejects.toThrow();
});
it.each(["invite", "renew", "resend", "cancel", "activate", "deactivate"])("denies a direct forged operator %s RPC from an ordinary administrator", async command => {
  await caller(peer);
  await expect(begin(command)).rejects.toThrow(/permission denied/);
  await expect(db.query("select public.finish_admin_invitation($1,$2,'succeeded',$3)", [actor, invite, peer])).rejects.toThrow();
});
it("activates only after verified invitation setup", async () => {
  await provision();
  await db.exec("reset role");
  const target = (await db.query<{ id: string }>("select id from public.profiles where auth_user_id=$1", [newUser])).rows[0].id;
  const rev = await revision("profiles", target);
  await expect(begin("activate", id(11), target, rev)).rejects.toThrow(/acceptance/);
  await caller(newUser);
  await expect(db.query("select public.confirm_admin_invitation()")).rejects.toThrow(/session/);
  await db.exec(`reset role;update auth.users set email_confirmed_at=now() where id='${newUser}';`);
  await caller(newUser);
  expect((await db.query<{ r: boolean }>("select public.confirm_admin_invitation() r")).rows[0].r).toBe(true);
  expect((await db.query<{ is_active: boolean }>("select * from public.get_admin_access()")).rows[0].is_active).toBe(true);
  await caller(newUser);
  expect((await db.query<{ is_active: boolean }>("select * from public.get_admin_access()")).rows[0].is_active).toBe(true);
});
it('rejects acceptance without password setup and does not grant access', async () => {
  await provision();
  await db.exec(`reset role;update auth.users set email_confirmed_at=now(),encrypted_password='' where id='${newUser}';`);
  await caller(newUser);
  await expect(db.query('select public.confirm_admin_invitation()')).rejects.toThrow(/password setup/);
  await db.exec('reset role');
  expect((await db.query<{state:string}>('select state from private.admin_invitations where id=$1',[invite])).rows[0].state).toBe('provider_accepted');
  expect((await db.query<{is_active:boolean}>('select is_active from public.profiles where auth_user_id=$1',[newUser])).rows[0].is_active).toBe(false);
});
it('makes acceptance idempotent and never reactivates a subsequently deactivated admin', async () => {
  await provision();
  await db.exec(`reset role;update auth.users set email_confirmed_at=now() where id='${newUser}';`);
  await caller(newUser);
  await db.query('select public.confirm_admin_invitation()');
  await db.exec('reset role');
  const before=(await db.query<{n:number}>('select count(*)::int n from public.audit_logs')).rows[0].n;
  await caller(newUser);await db.query('select public.confirm_admin_invitation()');await db.exec('reset role');
  expect((await db.query<{n:number}>('select count(*)::int n from public.audit_logs')).rows[0].n).toBe(before);
  const target=(await db.query<{id:string}>('select id from public.profiles where auth_user_id=$1',[newUser])).rows[0].id;
  await begin('deactivate',id(60),target,await revision('profiles',target),null,null,'Owner removed access');
  await caller(newUser);
  await expect(db.query('select public.confirm_admin_invitation()')).rejects.toThrow(/Account inactive/);
  await db.exec('reset role');
  expect((await db.query<{is_active:boolean}>('select is_active from public.profiles where id=$1',[target])).rows[0].is_active).toBe(false);
});
it("does not repeat pending provider work or silently invite an existing identity", async () => {
  await caller(actor, "service_role");
  expect((await begin("invite", invite, null, null, "Invited Person", "invited@example.test")).execute).toBe(true);
  expect(await begin("invite", invite, null, null, "Invited Person", "invited@example.test")).toEqual({ execute: false, status: "reconciliation" });
  await expect(begin("invite", id(11), null, null, "Invited Person", "invited@example.test")).rejects.toThrow(/Existing/);
  await expect(begin("invite", id(12), null, null, "Existing Person", "stranger@example.test")).rejects.toThrow(/Existing/);
  await expect(begin("invite", invite, null, null, "Different Person", "different@example.test")).rejects.toThrow(/conflict/);
});
it("records resend, enforces cooldown and cancellation blocks acceptance even with a retained token", async () => {
  await provision();
  const initial = await revision("admin_invitations", invite);
  await expect(begin("resend", id(11), invite, initial)).rejects.toThrow(/cooldown/);
  await db.exec(`reset role;update private.admin_invitations set updated_at=now()-interval '2 minutes' where id='${invite}';`);
  const rev = await revision("admin_invitations", invite);
  expect((await begin("resend", id(12), invite, rev)).execute).toBe(true);
  await db.query("select public.finish_admin_invitation($1,$2,'succeeded',$3)", [actor, id(12), newUser]);
  const refreshed = await revision("admin_invitations", invite);
  expect((await begin("cancel", id(13), invite, refreshed)).status).toBe("succeeded");
  await db.exec(`reset role;update auth.users set email_confirmed_at=now() where id='${newUser}'`);
  await caller(newUser);
  await expect(db.query("select public.confirm_admin_invitation()")).rejects.toThrow();
});
it("records provider failure/reconciliation and does not grant active access", async () => {
  await caller(actor, "service_role");
  await begin("invite", invite, null, null, "Invited Person", "invited@example.test");
  await db.query("select public.finish_admin_invitation($1,$2,'failed',null)", [actor, invite]);
  await db.exec("reset role");
  expect((await db.query<{ state: string }>("select state from private.admin_invitations")).rows[0].state).toBe("failed");
  expect((await db.query("select * from public.profiles where display_name='Invited Person'")).rows).toHaveLength(0);
  await caller(actor);
  const listing = (await db.query<{ r: { operator: boolean; rows: { state: string; last_operation: string }[] } }>("select public.list_admin_accounts('','failed',1,10) r")).rows[0].r;
  expect(listing.operator).toBe(true);
  expect(listing.rows[0]).toMatchObject({ state: "failed", last_operation: "failed" });
  expect(JSON.stringify(listing)).not.toContain("invited@example.test");
  await caller(actor, "service_role");
  await begin("invite", id(11), null, null, "Another Person", "another@example.test");
  await db.query("select public.finish_admin_invitation($1,$2,'reconciliation',null)", [actor, id(11)]);
  await expect(begin("resend", id(12), id(11), await revision("admin_invitations", id(11)))).rejects.toThrow();
});
it("enforces stale revisions, self/final-admin safety, current-status denial and successful retry idempotency", async () => {
  const rev = await revision("profiles", peer);
  const outcome = await begin("deactivate", id(11), peer, rev, null, null, "Test removal");
  expect(outcome.status).toBe("succeeded");
  expect((await begin("deactivate", id(11), peer, rev, null, null, "Test removal")).status).toBe("succeeded");
  await expect(begin("deactivate", id(12), peer, rev, null, null, "Another removal")).rejects.toThrow(/changed/);
  await expect(begin("deactivate", id(13), actor, await revision("profiles", actor), null, null, "Self removal")).rejects.toThrow(/Self-deactivation/);
  await caller(peer);
  await expect(db.query("select public.list_admin_accounts()")).rejects.toThrow();
  expect((await db.query("select * from public.members")).rows).toHaveLength(0);
  await db.exec("reset role");
  expect((await db.query("select * from public.profiles where is_active")).rows).toHaveLength(1);
  const sql = (await db.query<{ source: string }>("select pg_get_functiondef('public.begin_admin_command(uuid,uuid,text,uuid,timestamptz,text,text,text,integer,integer)'::regprocedure) source")).rows[0].source;
  expect(sql).toMatch(/lock table public.profiles in share row exclusive mode/i);
  expect(sql).toMatch(/Final active administrator/);
});
it("rolls profile/operation changes back when append-only auditing cannot complete", async () => {
  const rev = await revision("profiles", peer);
  await db.exec("reset role;create function public.fail_user_audit() returns trigger language plpgsql as $$begin raise exception 'audit failed';end;$$;create trigger fail_user_audit before insert on public.audit_logs for each row execute function public.fail_user_audit();");
  await caller(actor, "service_role");
  await expect(begin("deactivate", id(11), peer, rev, null, null, "Test removal")).rejects.toThrow(/audit failed/);
  await db.exec("reset role");
  expect((await db.query<{ is_active: boolean }>("select is_active from public.profiles where id=$1", [peer])).rows[0].is_active).toBe(true);
  expect((await db.query("select * from private.admin_operations")).rows).toHaveLength(0);
});
it("serializes competing stale-target commands and leaves one active operator", async () => {
  const rev = await revision("profiles", peer);
  const results = await Promise.allSettled([
    begin("deactivate", id(11), peer, rev, null, null, "First removal"),
    begin("deactivate", id(12), peer, rev, null, null, "Second removal"),
  ]);
  expect(results.filter(r => r.status === "fulfilled")).toHaveLength(1);
  expect(results.filter(r => r.status === "rejected")).toHaveLength(1);
  await db.exec("reset role");
  expect((await db.query("select * from public.profiles where is_active")).rows).toHaveLength(1);
  // PGlite queues these requests. Real multi-connection lock scheduling remains a staging check.
});
it("enforces bounded management rate and SQL input validation", async () => {
  await caller(actor, "service_role");
  await expect(begin("invite", invite, null, null, "X", "invalid")).rejects.toThrow(/Invalid/);
  for (let n = 100; n < 110; n++) await begin("invite", id(n), null, null, "Test Person", `test${n}@example.test`);
  await expect(begin("invite", id(111), null, null, "Test Person", "another@example.test")).rejects.toThrow(/rate limit/);
});
it("does not lose acceptance when the emailed callback races provider/database completion", async () => {
  await caller(actor, "service_role");
  await begin("invite", invite, null, null, "Invited Person", "invited@example.test");
  await db.exec(`reset role;insert into auth.users(id,email,invited_at,email_confirmed_at)values('${newUser}','invited@example.test',now(),now());`);
  await caller(newUser);
  await expect(db.query("select public.confirm_admin_invitation()")).rejects.toThrow(/provisioning/);
  await caller(actor, "service_role");
  await db.query("select public.finish_admin_invitation($1,$2,'succeeded',$3)", [actor, invite, newUser]);
  await caller(newUser);
  expect((await db.query<{ r: boolean }>("select public.confirm_admin_invitation() r")).rows[0].r).toBe(true);
});
it("rejects a service command whose verified actor is active but not the designated operator", async () => {
  await caller(peer, "service_role");
  await expect(db.query("select public.begin_admin_command($1,$2,'invite',null,null,'Test Person','test@example.test',null,3600,60)", [peer, invite])).rejects.toThrow(/System Operator/);
});
it("executes the reviewed operator bootstrap and sanitized read-only verification script", async () => {
  const bootstrap = readFileSync("supabase/operations/designate_system_operator.sql", "utf8");
  await db.exec("reset role;delete from private.system_operator;");
  await expect(db.exec(bootstrap.replace("REPLACE_WITH_APPROVED_AUTH_USER_UUID", inactive))).rejects.toThrow(/Existing active/);
  await db.exec("rollback");
  await db.exec(bootstrap.replace("REPLACE_WITH_APPROVED_AUTH_USER_UUID", actor));
  const results = await db.exec(readFileSync("supabase/operations/verify_user_management.sql", "utf8"));
  const grants = results.flatMap(r => r.rows).find(r => "anonymous_list_allowed" in r);
  expect(grants).toEqual({ anonymous_list_allowed: false, authenticated_list_callable: true, browser_management_allowed: false,
    trusted_management_callable: true, broad_profile_read_allowed: false, browser_profile_write_allowed: false, operator_table_read_allowed: false });
  await expect(db.exec(bootstrap.replace("REPLACE_WITH_APPROVED_AUTH_USER_UUID", actor))).rejects.toThrow(/already designated/);
  await db.exec("rollback");
});
it("reports expired invitations and denies acceptance, activation and resend without changing profile approval", async () => {
  await provision();
  await db.exec(`reset role;update private.admin_invitations set expires_at=now()-interval '1 second' where id='${invite}';update auth.users set email_confirmed_at=now() where id='${newUser}';`);
  await caller(newUser);
  await expect(db.query("select public.confirm_admin_invitation()")).rejects.toThrow();
  await caller(actor);
  const listing = (await db.query<{ r: { rows: { id: string; state: string; is_active: boolean; updated_at: string; invitation_revision: string }[] } }>("select public.list_admin_accounts('','expired',1,10) r")).rows[0].r;
  expect(listing.rows[0]).toMatchObject({ state: "expired", is_active: false });
  const account = listing.rows[0];
  await caller(actor, "service_role");
  await expect(begin("activate", id(11), account.id, account.updated_at)).rejects.toThrow(/acceptance/);
  await expect(begin("resend", id(12), invite, account.invitation_revision)).rejects.toThrow(/not pending/);
});

async function failedInvitation() {
  await caller(actor, 'service_role');
  await begin('invite', invite, null, null, 'Invited Person', 'invited@example.test');
  await db.query("select public.finish_admin_invitation($1,$2,'failed',null)", [actor, invite]);
  await db.exec(`reset role;update private.admin_invitations set updated_at=now()-interval '2 minutes',expires_at=now()-interval '1 minute' where id='${invite}'`);
  return revision('admin_invitations', invite);
}
it.each([peer,inactive,stranger])('denies trusted renewal for non-operator %s',async other=>{
 const rev=await expiredBoundInvitation();
 await expect(db.query('select public.begin_admin_command($1,$2,$3,$4,$5,null,null,$6,3600,60)',[other,id(70),'renew',invite,rev,'Recipient ready'])).rejects.toThrow(/Operator/);
});
it('rolls back renewal expiry and reservation when audit insertion fails',async()=>{
 const rev=await expiredBoundInvitation();await db.exec(`reset role;create function public.fail_renew_audit() returns trigger language plpgsql as $audit$begin if new.entity_id='${id(70)}'::uuid then raise exception 'Renewal audit unavailable';end if;return new;end;$audit$;create trigger fail_renew before insert on public.audit_logs for each row execute function public.fail_renew_audit()`);
 await caller(actor,'service_role');await expect(begin('renew',id(70),invite,rev,null,null,'Recipient ready')).rejects.toThrow(/audit unavailable/);
 await db.exec('reset role');expect((await db.query<{state:string;revision:string;expired:boolean}>('select state,updated_at::text revision,expires_at<now() expired from private.admin_invitations where id=$1',[invite])).rows[0]).toEqual({state:'provider_accepted',revision:rev,expired:true});
 expect((await db.query('select id from private.admin_operations where id=$1',[id(70)])).rows).toHaveLength(0);
});
it.each(['succeeded','failed','reconciliation'])('preserves acceptance when renewal completion is late: %s',async outcome=>{
 const rev=await expiredBoundInvitation();await begin('renew',id(70),invite,rev,null,null,'Recipient ready');
 await db.exec(`reset role;update auth.users set email_confirmed_at=now() where id='${newUser}'`);await caller(newUser);await db.query('select public.confirm_admin_invitation()');
 await caller(actor,'service_role');await db.query('select public.finish_admin_invitation($1,$2,$3,$4)',[actor,id(70),outcome,outcome==='succeeded'?newUser:null]);
 await db.exec('reset role');expect((await db.query<{state:string}>('select state from private.admin_invitations where id=$1',[invite])).rows[0].state).toBe('accepted');
});
it('reissues a definitively failed unbound invitation with a fresh audited operation and lifetime', async () => {
  const rev = await failedInvitation();
  expect(await begin('reissue', id(60), invite, rev, null, null, 'Mail service recovered')).toMatchObject({ execute: true, status: 'pending' });
  expect(await begin('reissue', id(60), invite, rev, null, null, 'Mail service recovered')).toEqual({ execute: false, status: 'reconciliation' });
  await expect(begin('reissue', id(61), invite, rev, null, null, 'Another attempt')).rejects.toThrow();
  await db.exec('reset role');
  const original = (await db.query<{status: string}>('select status from private.admin_operations where id=$1', [invite])).rows[0];
  expect(original.status).toBe('failed');
  const op = (await db.query<{command: string; target: string; request: {reason: string}}>('select command,target,request from private.admin_operations where id=$1', [id(60)])).rows[0];
  expect(op).toMatchObject({command:'reissue', target:invite, request:{reason:'Mail service recovered'}});
  expect((await db.query<{state:string; valid:boolean}>('select state,expires_at>now() valid from private.admin_invitations where id=$1',[invite])).rows[0]).toEqual({state:'pending',valid:true});
  await db.exec(`insert into auth.users(id,email,invited_at) values('${newUser}','invited@example.test',now())`);
  await caller(actor,'service_role');
  await db.query("select public.finish_admin_invitation($1,$2,'succeeded',$3)",[actor,id(60),newUser]);
  await db.exec('reset role');
  expect((await db.query<{is_active:boolean}>('select is_active from public.profiles where auth_user_id=$1',[newUser])).rows[0].is_active).toBe(false);
  expect((await db.query("select * from public.audit_logs where entity_id=$1 and change_details->>'command'='reissue'",[id(60)])).rows).toHaveLength(2);
});
it.each(['', 'x'])('rejects a reissue without a sufficient reason: %s', async reason => {
  const rev=await failedInvitation();
  await expect(begin('reissue',id(60),invite,rev,null,null,reason)).rejects.toThrow(/reason/i);
});
it('rejects stale reissue, an existing identity and ambiguous prior work', async () => {
  const rev=await failedInvitation();
  await expect(begin('reissue',id(60),invite,'2000-01-01',null,null,'Mail recovered')).rejects.toThrow(/changed/i);
  await db.exec(`reset role;insert into auth.users(id,email) values('${newUser}','invited@example.test')`);
  await caller(actor,'service_role');
  await expect(begin('reissue',id(60),invite,rev,null,null,'Mail recovered')).rejects.toThrow(/identity/i);
  await db.exec(`reset role;delete from auth.users where id='${newUser}';update private.admin_operations set status='reconciliation' where id='${invite}'`);
  await caller(actor,'service_role');
  await expect(begin('reissue',id(60),invite,rev,null,null,'Mail recovered')).rejects.toThrow(/reconcil|failed/i);
});
it.each([peer,inactive,stranger])('denies reissue by non-operator %s even through trusted RPC', async other => {
  const rev=await failedInvitation();
  await expect(db.query('select public.begin_admin_command($1,$2,$3,$4,$5,null,null,$6,3600,60)',[other,id(60),'reissue',invite,rev,'Mail recovered'])).rejects.toThrow(/Operator/);
});
it('denies browser execution of reissue and extended completion', async () => {
  await caller(peer);
  await expect(begin('reissue',id(60),invite,'2026-11-15',null,null,'Mail recovered')).rejects.toThrow(/permission denied/);
  await expect(db.query("select public.finish_admin_invitation($1,$2,'failed',null,'rate_limited')",[actor,invite])).rejects.toThrow(/permission denied/);
});
it('persists only an allowlisted rejection category on the terminal attempt', async () => {
  const rev=await failedInvitation();
  await begin('reissue',id(60),invite,rev,null,null,'Mail recovered');
  await expect(db.query("select public.finish_admin_invitation($1,$2,'failed',null,'raw secret')",[actor,id(60)])).rejects.toThrow();
  await db.query("select public.finish_admin_invitation($1,$2,'failed',null,'rate_limited')",[actor,id(60)]);
  await db.exec('reset role');
  expect((await db.query<{provider_error_code:string}>('select provider_error_code from private.admin_operations where id=$1',[id(60)])).rows[0].provider_error_code).toBe('rate_limited');
  expect((await db.query<{state:string}>('select state from private.admin_invitations where id=$1',[invite])).rows[0].state).toBe('failed');
});

it('requires the real reissue cooldown and applies the existing operation rate limit',async()=>{
 let rev=await failedInvitation();await db.exec(`reset role;update private.admin_invitations set updated_at=clock_timestamp() where id='${invite}'`);rev=await revision('admin_invitations',invite);
 await expect(begin('reissue',id(60),invite,rev,null,null,'Mail recovered')).rejects.toThrow(/cooldown/);
 await db.exec(`reset role;update private.admin_invitations set updated_at=now()-interval '2 minutes' where id='${invite}';insert into private.admin_operations(id,actor,command,target,request,status) select ('00000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,'${actor}','cancel','${invite}','{}','succeeded' from generate_series(100,108)n`);
 rev=await revision('admin_invitations',invite);await expect(begin('reissue',id(60),invite,rev,null,null,'Mail recovered')).rejects.toThrow(/rate limit/);
});
it.each(['provider_accepted','accepted','cancelled','reconciliation','pending'])('cannot reissue invitation in %s state',async state=>{
 await failedInvitation();await db.exec(`reset role;update private.admin_invitations set state='${state}' where id='${invite}'`);
 await expect(begin('reissue',id(60),invite,await revision('admin_invitations',invite),null,null,'Mail recovered')).rejects.toThrow(/failed/);
});
it('rolls back reissue reservation and lifetime if its audit write fails',async()=>{
 const rev=await failedInvitation();await db.exec(`reset role;create function public.fail_reissue_audit() returns trigger language plpgsql as $audit$begin if new.entity_id='${id(60)}'::uuid then raise exception 'Reissue audit unavailable';end if;return new;end;$audit$;create trigger fail_reissue before insert on public.audit_logs for each row execute function public.fail_reissue_audit()`);
 await caller(actor,'service_role');await expect(begin('reissue',id(60),invite,rev,null,null,'Mail recovered')).rejects.toThrow(/audit unavailable/);
 await db.exec('reset role');expect((await db.query<{state:string;revision:string;expired:boolean}>('select state,updated_at::text revision,expires_at<now() expired from private.admin_invitations where id=$1',[invite])).rows[0]).toEqual({state:'failed',revision:rev,expired:true});expect((await db.query('select * from private.admin_operations where id=$1',[id(60)])).rows).toHaveLength(0);
});

it('reserves only one of two queued reissues with the same revision',async()=>{
 const rev=await failedInvitation();
 const attempts=await Promise.allSettled([begin('reissue',id(60),invite,rev,null,null,'Mail recovered'),begin('reissue',id(61),invite,rev,null,null,'Mail recovered')]);
 expect(attempts.filter(r=>r.status==='fulfilled')).toHaveLength(1);expect(attempts.filter(r=>r.status==='rejected')).toHaveLength(1);
 await db.exec('reset role');expect((await db.query("select id from private.admin_operations where command='reissue' and status='pending'")).rows).toHaveLength(1);
});

it("labels the designated operator without exposing private identifiers",async()=>{
 await caller(peer);
 const result=(await db.query<{r:{rows:{is_system_operator:boolean}[]}}>("select public.list_admin_accounts() r")).rows[0].r;
 expect(result.rows.filter(row=>row.is_system_operator)).toHaveLength(1);
 expect(result.rows.every(row=>typeof row.is_system_operator==="boolean")).toBe(true);
 expect(JSON.stringify(result)).not.toContain("auth_user_id");
});

it("hard-deletes a prepared inactive account while preserving attributed history",async()=>{
 await caller(peer);await db.exec("insert into public.members(full_name,category_code) values('Deletion history test','YWAP')");
 await db.exec("reset role");
 const profile=(await db.query<{id:string;revision:string}>("select id,updated_at::text revision from public.profiles where auth_user_id=$1",[peer])).rows[0];
 await db.exec("update public.profiles set is_active=false where id='"+profile.id+"'");
 const rev=(await db.query<{revision:string}>("select updated_at::text revision from public.profiles where id=$1",[profile.id])).rows[0].revision;
 await db.query("insert into private.admin_operations(id,actor,command,request,status)values($1,$2,'invite','{}','succeeded')",[id(90),peer]);
 const auditBefore=(await db.query("select id from public.audit_logs")).rows;
 await caller(actor,"service_role");
 const begun=(await db.query<{r:{execute:boolean;auth_user_id:string}}>("select public.begin_admin_deletion($1,$2,$3,$4,$5,$6) r",[actor,id(91),profile.id,rev,'Remove test account','DELETE ACCOUNT'])).rows[0].r;
 expect(begun).toMatchObject({execute:true,auth_user_id:peer});
 await db.exec("reset role");await db.query("delete from auth.users where id=$1",[peer]);
 await caller(actor,"service_role");await db.query("select public.finish_admin_deletion($1,$2,$3)",[actor,id(91),'succeeded']);
 await db.exec("reset role");
 expect((await db.query("select id from public.audit_logs")).rows).toEqual(expect.arrayContaining(auditBefore));
 expect((await db.query("select actor from private.admin_operations where id=$1",[id(90)])).rows).toEqual([{actor:peer}]);
 const archived=(await db.query<{auth_user_id:string|null;historical_auth_user_id:string;is_active:boolean;deleted_at:unknown}>("select auth_user_id,historical_auth_user_id,is_active,deleted_at from public.profiles where id=$1",[profile.id])).rows[0];
 expect(archived).toMatchObject({auth_user_id:null,historical_auth_user_id:peer,is_active:false});expect(archived.deleted_at).not.toBeNull();
 await caller(actor);const listing=(await db.query<{r:{rows:{id:string}[]}}>("select public.list_admin_accounts() r")).rows[0].r;
 expect(listing.rows.some(row=>row.id===profile.id)).toBe(false);
 await db.exec("reset role");await expect(db.query("update public.profiles set is_active=true where id=$1",[profile.id])).rejects.toThrow();
});
it("does not allow direct Auth deletion without a prepared operation",async()=>{
 await db.exec("reset role");await expect(db.query("delete from auth.users where id=$1",[peer])).rejects.toThrow();
});

it("denies unsafe deletion requests and verifies provider completion",async()=>{
 await db.exec("reset role");const profile=(await db.query<{id:string;revision:string}>("select id,updated_at::text revision from public.profiles where auth_user_id=$1",[peer])).rows[0];
 await caller(actor,'service_role');
 const sql="select public.begin_admin_deletion($1,$2,$3,$4,$5,$6) r";
 await expect(db.query(sql,[actor,id(93),profile.id,profile.revision,'Remove test','DELETE ACCOUNT'])).rejects.toThrow(/Deactivate/);
 await db.exec("reset role;update public.profiles set is_active=false where id='"+profile.id+"'");
 const rev=(await db.query<{revision:string}>("select updated_at::text revision from public.profiles where id=$1",[profile.id])).rows[0].revision;
 await caller(actor,'service_role');
 await expect(db.query(sql,[peer,id(93),profile.id,rev,'Remove test','DELETE ACCOUNT'])).rejects.toThrow(/System Operator/);
 await expect(db.query(sql,[actor,id(93),profile.id,rev,'Remove test','delete'])).rejects.toThrow(/confirmation/);
 await expect(db.query(sql,[actor,id(93),profile.id,profile.revision,'Remove test','DELETE ACCOUNT'])).rejects.toThrow(/reload/);
 const args=[actor,id(93),profile.id,rev,'Remove test','DELETE ACCOUNT'];await db.query(sql,args);
 expect((await db.query<{r:{execute:boolean;status:string}}>(sql,args)).rows[0].r).toEqual({execute:false,status:'pending'});
 await expect(db.query("select public.finish_admin_deletion($1,$2,'succeeded')",[actor,id(93)])).rejects.toThrow(/not confirmed/);
 await db.exec("reset role");await expect(db.query("update public.profiles set is_active=true where id=$1",[profile.id])).rejects.toThrow(/reconciliation/);
 await caller(actor);await expect(db.query(sql,args)).rejects.toThrow(/permission denied/);
});
