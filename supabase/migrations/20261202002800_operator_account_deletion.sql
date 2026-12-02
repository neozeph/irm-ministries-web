begin;
alter table public.profiles add column historical_auth_user_id uuid, add column deleted_at timestamptz;
select set_config('app.audit_reason','Preserve administrator attribution independently from login identities',true);
update public.profiles set historical_auth_user_id=auth_user_id where historical_auth_user_id is null;
alter table public.profiles alter column historical_auth_user_id set not null;
alter table public.profiles add constraint profiles_historical_auth_key unique(historical_auth_user_id);
alter table private.admin_operations drop constraint admin_operations_actor_fkey;
alter table private.admin_operations add constraint admin_operations_actor_fkey foreign key(actor) references public.profiles(historical_auth_user_id) on delete restrict;
alter table public.profiles alter column auth_user_id drop not null;
alter table public.profiles drop constraint profiles_auth_user_id_fkey;
alter table public.profiles add constraint profiles_auth_user_id_fkey foreign key(auth_user_id) references auth.users(id) on delete set null;
alter table public.profiles add constraint profiles_live_identity_check check
 ((auth_user_id is not null and deleted_at is null) or (auth_user_id is null and deleted_at is not null and not is_active));
alter table private.admin_invitations drop constraint admin_invitations_auth_user_id_fkey;
alter table private.admin_invitations add constraint admin_invitations_auth_user_id_fkey foreign key(auth_user_id) references auth.users(id) on delete set null;

create table private.admin_deletions (
 id uuid primary key,
 actor uuid not null references public.profiles(historical_auth_user_id) on delete restrict,
 target_ref uuid not null,
 profile_id uuid not null references public.profiles(id) on delete restrict,
 auth_user_id uuid not null,
 invitation_id uuid references private.admin_invitations(id) on delete restrict,
 revision timestamptz not null,
 reason text not null check(char_length(btrim(reason)) between 3 and 500),
 status text not null check(status in ('pending','succeeded','failed','reconciliation')),
 created_at timestamptz not null default clock_timestamp(),
 updated_at timestamptz not null default clock_timestamp()
);
create unique index admin_deletions_unresolved on private.admin_deletions(auth_user_id) where status in ('pending','reconciliation');
revoke all on private.admin_deletions from public,anon,authenticated,service_role;

create function private.initialize_profile_history() returns trigger language plpgsql set search_path='' as $$
begin
 if new.auth_user_id is null or new.deleted_at is not null then raise exception 'A new administrator needs a live identity';end if;
 new.historical_auth_user_id=new.auth_user_id;
 return new;
end;$$;
revoke all on function private.initialize_profile_history() from public,anon,authenticated;
create trigger profiles_initialize_history before insert on public.profiles for each row execute function private.initialize_profile_history();

create or replace function private.before_record_update() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.id is distinct from old.id or new.created_at is distinct from old.created_at then raise exception 'Record identity and creation time cannot change';end if;
 if tg_table_name='profiles' then
  if new.is_active and exists(select 1 from private.admin_deletions d where d.profile_id=old.id and d.status in ('pending','reconciliation')) then raise exception 'Account deletion requires reconciliation before activation';end if;
  if new.historical_auth_user_id is distinct from old.historical_auth_user_id or new.deleted_at is distinct from old.deleted_at then raise exception 'Historical identity cannot change';end if;
  if new.auth_user_id is distinct from old.auth_user_id then
   if new.auth_user_id is not null or old.auth_user_id is null or new.is_active
    or exists(select 1 from auth.users where id=old.auth_user_id)
    or not exists(select 1 from private.admin_deletions d where d.auth_user_id=old.auth_user_id and d.profile_id=old.id and d.status in ('pending','reconciliation'))
    then raise exception 'Auth identity cannot change without confirmed account deletion';end if;
   new.deleted_at=clock_timestamp();
   perform set_config('app.audit_reason','System Operator confirmed permanent account deletion; historical identity preserved',true);
  end if;
 end if;
 new.updated_at=clock_timestamp();return new;
end;$$;

create function public.begin_admin_deletion(p_actor uuid,p_id uuid,p_target uuid,p_revision timestamptz,p_reason text,p_confirmation text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare prof public.profiles; target_auth uuid; invitation uuid; existing private.admin_deletions;
begin
 lock table public.profiles in share row exclusive mode;
 if not exists(select 1 from private.system_operator so join public.profiles p on p.auth_user_id=so.auth_user_id where so.auth_user_id=p_actor and p.is_active)
 then raise exception 'System Operator required';end if;
 if p_id is null or p_target is null or p_confirmation is distinct from 'DELETE ACCOUNT' or p_reason is null or char_length(btrim(p_reason)) not between 3 and 500 then raise exception 'Typed confirmation and reason required';end if;
 select * into existing from private.admin_deletions where id=p_id for update;
 if found then
  if existing.actor<>p_actor or existing.target_ref<>p_target or existing.revision is distinct from p_revision or existing.reason<>btrim(p_reason) then raise exception 'Operation identifier conflict';end if;
  return jsonb_build_object('execute',false,'status',existing.status);
 end if;
 if (select count(*) from private.admin_deletions where actor=p_actor and created_at>clock_timestamp()-interval '1 minute')>=10 then raise exception 'Management rate limit reached';end if;
 select * into prof from public.profiles where id=p_target for update;
 if found then
  if prof.deleted_at is not null or prof.auth_user_id is null or prof.is_active or p_revision is null or prof.updated_at<>p_revision then raise exception 'Deactivate the account and reload before deleting';end if;
  target_auth=prof.auth_user_id;
 else
  raise exception 'Account unavailable';
 end if;
 if target_auth=p_actor or exists(select 1 from private.system_operator where auth_user_id=target_auth) then raise exception 'The System Operator cannot be deleted';end if;
 if exists(select 1 from private.admin_deletions where auth_user_id=target_auth and status in ('pending','reconciliation')) then raise exception 'Deletion requires reconciliation; do not retry';end if;
 select id into invitation from private.admin_invitations where auth_user_id=target_auth for update;
 if invitation is not null then
  if exists(select 1 from private.admin_operations where target=invitation and status in ('pending','reconciliation')) then raise exception 'Invitation requires reconciliation before deletion';end if;
  update private.admin_invitations set state='cancelled',updated_at=clock_timestamp() where id=invitation;
 end if;
 insert into private.admin_deletions(id,actor,target_ref,profile_id,auth_user_id,invitation_id,revision,reason,status)
 values(p_id,p_actor,p_target,prof.id,target_auth,invitation,p_revision,btrim(p_reason),'pending');
 perform private.log_user_operation(p_actor,p_id,'delete','pending');
 return jsonb_build_object('execute',true,'status','pending','auth_user_id',target_auth);
end;$$;

create function public.finish_admin_deletion(p_actor uuid,p_id uuid,p_outcome text) returns void
language plpgsql security definer set search_path='' as $$
declare op private.admin_deletions;
begin
 lock table public.profiles in share row exclusive mode;
 if not exists(select 1 from private.system_operator so join public.profiles p on p.auth_user_id=so.auth_user_id where so.auth_user_id=p_actor and p.is_active) then raise exception 'System Operator required';end if;
 select * into op from private.admin_deletions where id=p_id and actor=p_actor for update;
 if not found or p_outcome not in ('succeeded','failed','reconciliation') then raise exception 'Deletion operation unavailable';end if;
 if op.status='succeeded' then return;end if;
 if op.status not in ('pending','reconciliation') then raise exception 'Deletion already finalized';end if;
 if p_outcome='succeeded' and exists(select 1 from auth.users where id=op.auth_user_id) then raise exception 'Auth deletion not confirmed';end if;
 if p_outcome='failed' and not exists(select 1 from auth.users where id=op.auth_user_id) then raise exception 'Auth outcome requires reconciliation';end if;
 update private.admin_deletions set status=p_outcome,updated_at=clock_timestamp() where id=p_id;
 perform private.log_user_operation(p_actor,p_id,'delete',p_outcome);
end;$$;
revoke all on function public.begin_admin_deletion(uuid,uuid,uuid,timestamptz,text,text),public.finish_admin_deletion(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.begin_admin_deletion(uuid,uuid,uuid,timestamptz,text,text),public.finish_admin_deletion(uuid,uuid,text) to service_role;
create or replace function public.list_admin_accounts(p_search text default '',p_status text default '',p_page integer default 1,p_size integer default 10)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare total bigint; safe_page integer; result jsonb; operator boolean;
begin
 if not private.is_active_admin() then raise exception 'Administrator access required';end if;
 if p_page is null or p_page<1 or p_size is null or p_size<1 or p_size>50 or p_search is null or char_length(p_search)>100
 or p_status is null or p_status not in ('','active','inactive','deactivated','pending','provider_accepted','accepted','cancelled','expired','failed','reconciliation','group:inactive','group:invited') then raise exception 'Invalid list filters';end if;
 operator=private.is_system_operator();
 with accounts as (
 select p.id,n.username,p.is_active,p.created_at,p.updated_at,
 case when p.is_active then 'active' when exists(select 1 from private.admin_operations o where o.target=p.id and o.command='deactivate' and o.status='succeeded') then 'deactivated' when i.state in ('cancelled','failed','reconciliation') then i.state
 when i.state<>'accepted' and i.expires_at<=now() then 'expired' when i.state is not null then i.state else 'inactive' end state,
 i.id invitation_id,i.updated_at invitation_revision from public.profiles p left join private.admin_usernames n on n.auth_user_id=p.auth_user_id left join private.admin_invitations i on i.auth_user_id=p.auth_user_id
 where p.deleted_at is null
 union all
 select i.id,null::text username,false,i.created_at,i.updated_at,case when i.state in ('cancelled','failed','reconciliation') then i.state when i.expires_at<=now() then 'expired' else i.state end,i.id,i.updated_at
 from private.admin_invitations i where operator and not exists(select 1 from private.admin_deletions d where d.invitation_id=i.id and d.status in ('pending','reconciliation','succeeded')) and not exists(select 1 from public.profiles p where p.auth_user_id=i.auth_user_id)
 ) select count(*) into total from accounts where strpos(lower(coalesce(username,'')),lower(btrim(p_search)))>0 and (p_status='' or state=p_status or (p_status='group:invited' and state in ('pending','provider_accepted','accepted')) or (p_status='group:inactive' and state in ('inactive','deactivated','cancelled','expired','failed','reconciliation')));
 safe_page=least(p_page,greatest(1,ceil(total::numeric/p_size)::integer));
 with accounts as (
 select p.id,n.username,p.is_active,p.created_at,p.updated_at,
 case when p.is_active then 'active' when exists(select 1 from private.admin_operations o where o.target=p.id and o.command='deactivate' and o.status='succeeded') then 'deactivated' when i.state in ('cancelled','failed','reconciliation') then i.state
 when i.state<>'accepted' and i.expires_at<=now() then 'expired' when i.state is not null then i.state else 'inactive' end state,
 i.id invitation_id,i.updated_at invitation_revision from public.profiles p left join private.admin_usernames n on n.auth_user_id=p.auth_user_id left join private.admin_invitations i on i.auth_user_id=p.auth_user_id
 where p.deleted_at is null
 union all
 select i.id,null::text username,false,i.created_at,i.updated_at,case when i.state in ('cancelled','failed','reconciliation') then i.state when i.expires_at<=now() then 'expired' else i.state end,i.id,i.updated_at
 from private.admin_invitations i where operator and not exists(select 1 from private.admin_deletions d where d.invitation_id=i.id and d.status in ('pending','reconciliation','succeeded')) and not exists(select 1 from public.profiles p where p.auth_user_id=i.auth_user_id)
 ) select coalesce(jsonb_agg(to_jsonb(rows)||jsonb_build_object('can_delete',exists(select 1 from public.profiles target where target.id=rows.id and not target.is_active and target.deleted_at is null and target.auth_user_id is not null and not exists(select 1 from private.system_operator so where so.auth_user_id=target.auth_user_id) and not exists(select 1 from private.admin_deletions d where d.auth_user_id=target.auth_user_id and d.status in ('pending','reconciliation'))),'is_system_operator',exists(select 1 from private.system_operator so join public.profiles profile on profile.auth_user_id=so.auth_user_id where profile.id=rows.id),'display_name',coalesce(rows.username,'Username not set · '||left(rows.id::text,8)),'last_operation',case when operator then
 coalesce((select d.status from private.admin_deletions d where d.profile_id=rows.id and d.status in ('pending','reconciliation') order by d.created_at desc,d.id limit 1),(select o.status from private.admin_operations o where o.target=rows.id or o.target=rows.invitation_id order by o.created_at desc,o.id limit 1)) else null end)),'[]'::jsonb) into result from
 (select * from accounts where strpos(lower(coalesce(username,'')),lower(btrim(p_search)))>0 and (p_status='' or state=p_status or (p_status='group:invited' and state in ('pending','provider_accepted','accepted')) or (p_status='group:inactive' and state in ('inactive','deactivated','cancelled','expired','failed','reconciliation'))) order by created_at desc,id offset(safe_page-1)*p_size limit p_size) rows;
 return jsonb_build_object('rows',result,'total',total,'page',safe_page,'operator',operator);
end;$$;

revoke all on function private.before_record_update() from public,anon,authenticated;
commit;
