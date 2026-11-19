// P3-21: pin disposable staging and reject-only probes. Never use a real user's session.
import { createClient } from '@supabase/supabase-js';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createHash, randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, unlinkSync } from 'node:fs';
import { resolve } from 'node:path';

const ref='afzxkbamwjmrvnhgfozs',url=`https://${ref}.supabase.co`;
const phase=process.argv.find(v=>v.startsWith('--phase='))?.slice(8);
const checkpoint='.staging/p3-21-giving-errors.json';
const migration='supabase/migrations/20261119001300_giving_save_error_codes.sql';
const reviewedHash='18824e125897b768980a6d509efa382bac3ec91c692523958a8b1311f71a87fd';
const signature='public.save_giving_v2(uuid,timestamptz,uuid,date,uuid,text,numeric,text)';
const exec=promisify(execFile),uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const hash=(s,algorithm='sha256')=>createHash(algorithm).update(s).digest('hex');
const q=s=>`'${String(s).replaceAll("'","''")}'`;
const body=s=>s.slice(s.indexOf('as $$')+5,s.indexOf('$$;',s.indexOf('as $$'))).replaceAll(String.fromCharCode(13),'');
async function cli(args){return JSON.parse((await exec(process.execPath,[resolve('node_modules/supabase/dist/supabase.js'),...args],{maxBuffer:4e6})).stdout);}
async function sql(query){const file=resolve('.staging',`p321-${randomUUID()}.sql`);writeFileSync(file,query,{flag:'wx'});try{return(await cli(['db','query',`--remote=${ref}`,'--read-only','--file',file,'--output','json'])).rows;}finally{unlinkSync(file);}}
let state,owner,accounts,business;
const save=()=>writeFileSync(checkpoint,JSON.stringify(state,null,2));
async function capture(){
 const tables=['members','services','service_attendance','giving_records','profiles','member_categories','church_settings','audit_logs'];
 const fingerprints=tables.flatMap(t=>[q(t),`(select md5(coalesce(jsonb_agg(to_jsonb(r) order by r.id)::text,'[]')) from public.${t} r)`]);
 // Categories have a code PK, not id.
 fingerprints[fingerprints.indexOf(q('member_categories'))+1]="(select md5(coalesce(jsonb_agg(to_jsonb(r) order by r.code)::text,'[]')) from public.member_categories r)";
 fingerprints.push(q('auth_identity_ids'),"(select md5(coalesce(jsonb_agg(id order by id)::text,'[]')) from auth.users)");
 fingerprints.push(q('management_operations'),"(select md5(coalesce(jsonb_agg(jsonb_build_array(id,actor,command,target,status,updated_at) order by id)::text,'[]')) from private.admin_operations)");
 fingerprints.push(q('invitations'),"(select md5(coalesce(jsonb_agg(jsonb_build_array(id,auth_user_id,state,expires_at,updated_at) order by id)::text,'[]')) from private.admin_invitations)");
 fingerprints.push(q('operator'),"(select md5(coalesce(jsonb_agg(auth_user_id order by auth_user_id)::text,'[]')) from private.system_operator)");
 return(await sql(`select
 (select count(*) from supabase_migrations.schema_migrations) migrations,
 exists(select 1 from supabase_migrations.schema_migrations where version='20261119001300') installed,
 (select md5(replace(prosrc,chr(13),'')) from pg_proc where oid=${q(signature)}::regprocedure) function_body,
 (select prosecdef from pg_proc where oid=${q(signature)}::regprocedure) security_definer,
 (select array_to_string(proconfig,',') from pg_proc where oid=${q(signature)}::regprocedure) function_config,
 has_function_privilege('authenticated',${q(signature)},'execute') authenticated_execute,
 has_function_privilege('anon',${q(signature)},'execute') anonymous_execute,
 exists(select 1 from private.system_operator s join public.profiles p on p.auth_user_id=s.auth_user_id where s.auth_user_id=${q(owner.fixtures.operator.userId)} and p.is_active) actor_valid,
 (select count(*) from private.admin_invitations i join public.profiles p on p.auth_user_id=i.auth_user_id where i.id in (${Object.values(accounts.accounts).map(a=>q(a.invitationId)).join(',')}) and i.state='accepted' and not p.is_active and not exists(select 1 from private.system_operator s where s.auth_user_id=p.auth_user_id)) inactive_test_accounts,
 (select count(*) from public.members) members,(select count(*) from public.services) services,
 (select count(*) from public.service_attendance) attendance,(select count(*) from public.giving_records) receipts,
 (select amount::text from public.giving_records where id=${q(business.receipt_id)}) amount,
 (select updated_at::text from public.giving_records where id=${q(business.receipt_id)}) revision,
 (select service_id is null and member_id=${q(business.member_id)} and giving_date='2026-11-16' and giving_type='Offering' and giving_method='Cash' from public.giving_records where id=${q(business.receipt_id)}) fixture_matches,
 (select count(*)=8 and bool_and(c.relrowsecurity) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname in (${tables.map(q).join(',')})) rls,
 jsonb_build_object(${fingerprints.join(',')}) fingerprints`))[0];
}
function validate(r,installed){
 if(!r||r.installed!==installed||Number(r.migrations)!==(installed?15:14)||!r.security_definer||r.function_config!=='search_path=""'||!r.authenticated_execute||r.anonymous_execute||!r.actor_valid||Number(r.inactive_test_accounts)!==2||!r.rls||!r.fixture_matches||r.amount!=='125.00'||r.revision!==business.postB.receipt_revision||['members','services','attendance','receipts'].some(k=>Number(r[k])!==1))throw Error('Preconditions changed');
 const source=readFileSync(installed?migration:'supabase/migrations/20261111000500_reporting_settings.sql','utf8');
 if(r.function_body!==hash(body(source),'md5'))throw Error('Unreviewed hosted function');
 if(installed&&JSON.stringify(r.fingerprints)!==JSON.stringify(state.baseline.fingerprints))throw Error('Preservation mismatch');
}
async function main(){
 if(!['baseline','postflight','probe'].includes(phase))throw Error('Explicit phase required');
 if(phase==='probe'&&!process.argv.includes('--allow-staging-probe'))throw Error('Explicit probe flag required');
 if(hash(readFileSync(migration))!==reviewedHash)throw Error('Migration changed after review');
 owner=JSON.parse(readFileSync('.staging/acceptance-fixtures.json','utf8'));
 accounts=JSON.parse(readFileSync('.staging/p3-14-accounts.json','utf8'));
 business=JSON.parse(readFileSync('.staging/p3-14-business.json','utf8'));
 if(owner.projectRef!==ref||!owner.complete||accounts.projectRef!==ref||accounts.ownerRun!==owner.run||!accounts.deactivated||business.projectRef!==ref||!business.postB||![owner.fixtures.operator.userId,business.receipt_id,business.member_id,...Object.values(accounts.accounts).map(a=>a.invitationId)].every(v=>uuid.test(v)))throw Error('Owned staging checkpoint required');
 if(phase==='baseline'){
  if(existsSync(checkpoint))throw Error('Baseline already exists; inspect instead of replaying');
  const baseline=await capture();validate(baseline,false);
  state={projectRef:ref,ownerRun:owner.run,migrationSha256:reviewedHash,baseline,attempted:false,complete:false};
  writeFileSync(checkpoint,JSON.stringify(state,null,2),{flag:'wx'});
  console.log('PASS baseline: reviewed old function, four records, inactive A/B, restricted grants and hashed preservation state');return;
 }
 state=JSON.parse(readFileSync(checkpoint,'utf8'));
 if(state.projectRef!==ref||state.ownerRun!==owner.run||state.migrationSha256!==reviewedHash)throw Error('Baseline mismatch');
 const before=await capture();validate(before,true);
 if(phase==='postflight'){console.log('PASS postflight: reviewed new function, fifteen migrations, data/audits/identity IDs preserved');return;}
 if(state.attempted||state.complete)throw Error('Probe checkpoint requires inspection; no automatic repeat');
 // Owned artificial operator only. Keys, generated link and session never leave process memory.
 const keys=await cli(['projects','api-keys',`--remote=${ref}`,'--output','json']);const list=Array.isArray(keys)?keys:keys.api_keys;
 const service=list.find(k=>k.name==='service_role')?.api_key,pub=list.find(k=>k.type==='publishable')?.api_key;
 if(!service||!pub)throw Error('Staging credentials unavailable');
 const options={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
 const admin=createClient(url,service,options),client=createClient(url,pub,options);
 const actor=await admin.auth.admin.getUserById(owner.fixtures.operator.userId);
 if(actor.error||actor.data.user?.user_metadata?.staging_run!==owner.run)throw Error('Owned artificial operator mismatch');
 const link=await admin.auth.admin.generateLink({type:'magiclink',email:actor.data.user.email});if(link.error)throw Error('Fixture session unavailable');
 const session=await client.auth.verifyOtp({type:'magiclink',token_hash:link.data.properties.hashed_token});if(session.error||session.data.user?.id!==owner.fixtures.operator.userId)throw Error('Fixture session unavailable');
 try{
  if(business.receipt_initial_revision===before.revision)throw Error('An actually stale revision is required');
  state.attempted=true;save();
  const payload={p_id:business.receipt_id,p_expected_updated_at:business.receipt_initial_revision,p_service_id:null,p_giving_date:'2026-11-16',p_member_id:business.member_id,p_giving_type:'Offering',p_giving_method:'Cash'};
  for(const [label,amount,status,code] of [['stale',130,409,'PT409'],['invalid',0,400,'22023']]){
   state[label]={started:true};save();
   const r=await fetch(`${url}/rest/v1/rpc/save_giving_v2`,{method:'POST',headers:{apikey:pub,Authorization:`Bearer ${session.data.session.access_token}`,'Content-Type':'application/json'},body:JSON.stringify({...payload,p_amount:amount}),signal:AbortSignal.timeout(30000)});
   const result=await r.json();state[label]={http:r.status,code:['PT409','22023','42501'].includes(result?.code)?result.code:'unrecognized'};save();
   if(r.status!==status||result?.code!==code)throw Error('Unexpected probe result');
   console.log(`PASS ${label}: HTTP ${status}, ${code}`);
  }
  const after=await capture();validate(after,true);state.after=after;state.complete=true;save();
  console.log('PASS reject-only probe: PHP 125/revision/audits/data unchanged; A/B remain inactive');
 }finally{await client.auth.signOut({scope:'local'});}
}
main().catch(()=>{console.error('P3-21 stopped. Inspect sanitized checkpoints; do not automatically retry or repair.');process.exitCode=1;});
