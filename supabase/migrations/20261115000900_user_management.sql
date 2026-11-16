-- Trusted-administrator-only account management. Review locally; do not replay remotely.
begin;
create table private.system_operator (
 singleton boolean primary key default true check(singleton),
 auth_user_id uuid not null unique references auth.users(id) on delete restrict
);
create table private.admin_invitations (
 id uuid primary key,
 display_name text not null check(char_length(display_name) between 2 and 100),
 email text not null unique check(email=lower(btrim(email)) and char_length(email)<=254),
 auth_user_id uuid unique references auth.users(id) on delete restrict,
 state text not null check(state in ('pending','provider_accepted','accepted','cancelled','failed','reconciliation')),
 expires_at timestamptz not null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default clock_timestamp()
);
create table private.admin_operations (
 id uuid primary key,
 actor uuid not null references public.profiles(auth_user_id),
 command text not null check(command in ('invite','resend','cancel','activate','deactivate')),
 target uuid,
 request jsonb not null,
 status text not null check(status in ('pending','succeeded','failed','reconciliation')),
 created_at timestamptz not null default clock_timestamp(),
 updated_at timestamptz not null default clock_timestamp()
);
revoke all on private.system_operator,private.admin_invitations,private.admin_operations from public,anon,authenticated;
grant usage on schema private to service_role;
-- No general service table write grants: access is through reviewed RPC contracts.

alter table public.audit_logs drop constraint audit_logs_action_check;
alter table public.audit_logs add constraint audit_logs_action_check check(action in
 ('profile.created','profile.updated','member.created','member.updated','member.deleted','giving.created','giving.updated','giving.deleted','settings.updated','data.restored','data.erased','data.backup','users.operation'));
alter table public.audit_logs drop constraint audit_logs_entity_type_check;
alter table public.audit_logs add constraint audit_logs_entity_type_check check(entity_type in ('profile','member','giving','settings','data','user_management'));

create function private.is_system_operator() returns boolean language sql stable security definer set search_path='' as $$
 select private.is_active_admin() and exists(select 1 from private.system_operator s where s.auth_user_id=auth.uid());
$$;
create function public.user_management_access() returns boolean language sql stable security definer set search_path='' as $$
 select private.is_system_operator();
$$;

create function private.log_user_operation(p_actor uuid,p_id uuid,p_command text,p_status text)
returns void language plpgsql security definer set search_path='' as $$
declare actor_profile uuid;
begin
 select id into actor_profile from public.profiles where auth_user_id=p_actor;
 insert into public.audit_logs(actor_profile_id,actor_kind,action,entity_type,entity_id,reason,change_details)
 values(actor_profile,'administrator','users.operation','user_management',p_id,'Account management operation',jsonb_build_object('command',p_command,'outcome',p_status));
end;$$;

create function public.list_admin_accounts(p_search text default '',p_status text default '',p_page integer default 1,p_size integer default 10)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare total bigint; safe_page integer; result jsonb; operator boolean;
begin
 if not private.is_active_admin() then raise exception 'Administrator access required';end if;
 if p_page is null or p_page<1 or p_size is null or p_size<1 or p_size>50 or p_search is null or char_length(p_search)>100
 or p_status is null or p_status not in ('','active','inactive','deactivated','pending','provider_accepted','accepted','cancelled','expired','failed','reconciliation') then raise exception 'Invalid list filters';end if;
 operator=private.is_system_operator();
 with accounts as (
 select p.id,p.display_name,p.is_active,p.created_at,p.updated_at,
 case when p.is_active then 'active' when exists(select 1 from private.admin_operations o where o.target=p.id and o.command='deactivate' and o.status='succeeded') then 'deactivated' when i.state in ('cancelled','failed','reconciliation') then i.state
 when i.state<>'accepted' and i.expires_at<=now() then 'expired' when i.state is not null then i.state else 'inactive' end state,
 i.id invitation_id,i.updated_at invitation_revision from public.profiles p left join private.admin_invitations i on i.auth_user_id=p.auth_user_id
 union all
 select i.id,i.display_name,false,i.created_at,i.updated_at,case when i.state in ('cancelled','failed','reconciliation') then i.state when i.expires_at<=now() then 'expired' else i.state end,i.id,i.updated_at
 from private.admin_invitations i where operator and not exists(select 1 from public.profiles p where p.auth_user_id=i.auth_user_id)
 ) select count(*) into total from accounts where strpos(lower(display_name),lower(btrim(p_search)))>0 and (p_status='' or state=p_status);
 safe_page=least(p_page,greatest(1,ceil(total::numeric/p_size)::integer));
 with accounts as (
 select p.id,p.display_name,p.is_active,p.created_at,p.updated_at,
 case when p.is_active then 'active' when exists(select 1 from private.admin_operations o where o.target=p.id and o.command='deactivate' and o.status='succeeded') then 'deactivated' when i.state in ('cancelled','failed','reconciliation') then i.state
 when i.state<>'accepted' and i.expires_at<=now() then 'expired' when i.state is not null then i.state else 'inactive' end state,
 i.id invitation_id,i.updated_at invitation_revision from public.profiles p left join private.admin_invitations i on i.auth_user_id=p.auth_user_id
 union all
 select i.id,i.display_name,false,i.created_at,i.updated_at,case when i.state in ('cancelled','failed','reconciliation') then i.state when i.expires_at<=now() then 'expired' else i.state end,i.id,i.updated_at
 from private.admin_invitations i where operator and not exists(select 1 from public.profiles p where p.auth_user_id=i.auth_user_id)
 ) select coalesce(jsonb_agg(to_jsonb(rows)||jsonb_build_object('last_operation',case when operator then
 (select o.status from private.admin_operations o where o.target=rows.id or o.target=rows.invitation_id order by o.created_at desc,o.id limit 1) else null end)),'[]'::jsonb) into result from
 (select * from accounts where strpos(lower(display_name),lower(btrim(p_search)))>0 and (p_status='' or state=p_status) order by created_at desc,id offset(safe_page-1)*p_size limit p_size) rows;
 return jsonb_build_object('rows',result,'total',total,'page',safe_page,'operator',operator);
end;$$;

-- Service-only: p_actor comes exclusively from provider-verified getUser at the trusted edge.
create function public.begin_admin_command(p_actor uuid,p_id uuid,p_command text,p_target uuid default null,p_revision timestamptz default null,p_name text default null,p_email text default null,p_reason text default null,p_lifetime_seconds integer default null,p_cooldown_seconds integer default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare op private.admin_operations; inv private.admin_invitations; prof public.profiles; request jsonb; existing private.admin_operations;
begin
 lock table public.profiles in share row exclusive mode;
 if not exists(select 1 from private.system_operator s join public.profiles p on p.auth_user_id=s.auth_user_id where s.auth_user_id=p_actor and p.is_active) then raise exception 'System Operator required';end if;
 if p_id is null or p_command is null or p_command not in ('invite','resend','cancel','activate','deactivate') then raise exception 'Invalid command';end if;
 request=jsonb_build_object('target',p_target,'revision',p_revision,'name',p_name,'email',p_email,'reason',p_reason);
 select * into existing from private.admin_operations where id=p_id;
 if found then
  if existing.actor<>p_actor or existing.command<>p_command or existing.request<>request then raise exception 'Operation identifier conflict';end if;
  return jsonb_build_object('execute',false,'status',case when existing.status='pending' then 'reconciliation' else existing.status end);
 end if;
 if (select count(*) from private.admin_operations where actor=p_actor and created_at>clock_timestamp()-interval '1 minute')>=10 then raise exception 'Management rate limit reached';end if;
 if p_command='invite' then
  if p_name is null or p_name<>btrim(p_name) or char_length(p_name) not between 2 and 100 or p_email is null or p_email<>lower(btrim(p_email)) or char_length(p_email)>254 or p_email!~'^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
   or p_lifetime_seconds is null or p_lifetime_seconds not between 60 and 604800 then raise exception 'Invalid invitation';end if;
  if exists(select 1 from private.admin_invitations where email=p_email) or exists(select 1 from auth.users where lower(email)=p_email) then raise exception 'Existing identity or invitation requires operator review';end if;
  insert into private.admin_invitations(id,display_name,email,state,expires_at) values(p_id,p_name,p_email,'pending',clock_timestamp()+make_interval(secs=>p_lifetime_seconds)) returning * into inv;
  p_target=inv.id;
 elsif p_command in ('resend','cancel') then
  select * into inv from private.admin_invitations where id=p_target for update;
  if not found or p_revision is null or inv.updated_at<>p_revision then raise exception 'Invitation changed; reload';end if;
  if inv.state not in ('provider_accepted','pending') or inv.expires_at<=now() then raise exception 'Invitation is not pending';end if;
  if exists(select 1 from private.admin_operations where target=inv.id and status in ('pending','reconciliation')) then raise exception 'Reconcile the previous operation first';end if;
  if p_command='resend' and (p_cooldown_seconds is null or p_cooldown_seconds not between 60 and 86400 or inv.updated_at>clock_timestamp()-make_interval(secs=>p_cooldown_seconds)) then raise exception 'Resend cooldown required';end if;
  if p_command='cancel' then update private.admin_invitations set state='cancelled',updated_at=clock_timestamp() where id=inv.id;end if;
 else
  select * into prof from public.profiles where id=p_target for update;
  if not found or p_revision is null or prof.updated_at<>p_revision then raise exception 'Account changed; reload';end if;
  if p_command='deactivate' then
   if prof.auth_user_id=p_actor then raise exception 'Self-deactivation requires separate policy approval';end if;
   if p_reason is null or char_length(btrim(p_reason)) not between 3 and 500 then raise exception 'Deactivation reason required';end if;
   if not prof.is_active then raise exception 'Account is already inactive';end if;
   if (select count(*) from public.profiles where is_active)<=1 then raise exception 'Final active administrator cannot be deactivated';end if;
  else
   if prof.is_active then raise exception 'Account is already active';end if;
   if not exists(select 1 from private.admin_invitations where auth_user_id=prof.auth_user_id and state='accepted')
    and not exists(select 1 from private.admin_operations where target=prof.id and command='deactivate' and status='succeeded') then raise exception 'Confirmed invitation acceptance required';end if;
  end if;
  perform set_config('app.audit_reason',case when p_command='deactivate' then btrim(p_reason) else 'Operator activated accepted administrator' end,true);
  update public.profiles set is_active=(p_command='activate') where id=prof.id;
 end if;
 insert into private.admin_operations(id,actor,command,target,request,status) values(p_id,p_actor,p_command,p_target,request,case when p_command in ('invite','resend') then 'pending' else 'succeeded' end) returning * into op;
 perform private.log_user_operation(p_actor,p_id,p_command,op.status);
 return jsonb_build_object('execute',op.status='pending','status',op.status,'email',case when op.status='pending' then inv.email else null end,'auth_user_id',inv.auth_user_id);
end;$$;

create function public.finish_admin_invitation(p_actor uuid,p_id uuid,p_outcome text,p_auth_user_id uuid default null)
returns void language plpgsql security definer set search_path='' as $$
declare op private.admin_operations; inv private.admin_invitations;
begin
 lock table public.profiles in share row exclusive mode;
 if not exists(select 1 from private.system_operator s join public.profiles p on p.auth_user_id=s.auth_user_id where s.auth_user_id=p_actor and p.is_active) then raise exception 'System Operator required';end if;
 select * into op from private.admin_operations where id=p_id and actor=p_actor for update;
 if not found or op.command not in ('invite','resend') or p_outcome is null or p_outcome not in ('succeeded','failed','reconciliation') then raise exception 'Invalid completion';end if;
 if op.status<>'pending' then return;end if;
 select * into inv from private.admin_invitations where id=op.target for update;
 if p_outcome='succeeded' then
  if p_auth_user_id is null or not exists(select 1 from auth.users where id=p_auth_user_id and lower(email)=inv.email and invited_at is not null)
   or (inv.auth_user_id is not null and inv.auth_user_id<>p_auth_user_id) then raise exception 'Provider identity mismatch';end if;
  perform set_config('app.audit_reason','Operator invitation created inactive administrator',true);
  insert into public.profiles(auth_user_id,display_name,is_active) values(p_auth_user_id,inv.display_name,false)
   on conflict(auth_user_id) do nothing;
 end if;
 update private.admin_invitations set state=case when p_outcome='succeeded' then 'provider_accepted' when p_outcome='failed' then case when op.command='resend' then 'provider_accepted' else 'failed' end else 'reconciliation' end,
 auth_user_id=case when p_outcome='succeeded' then p_auth_user_id else auth_user_id end,updated_at=clock_timestamp() where id=inv.id;
 update private.admin_operations set status=p_outcome,updated_at=clock_timestamp() where id=p_id;
 perform private.log_user_operation(p_actor,p_id,op.command,p_outcome);
end;$$;

-- Called by the invited identity after password setup. This records acceptance, never activation.
create function public.confirm_admin_invitation() returns boolean language plpgsql security definer set search_path='' as $$
declare inv private.admin_invitations;
begin
 select * into inv from private.admin_invitations where auth_user_id=auth.uid() for update;
 if not found then
  -- Email can arrive before provider completion commits the identity binding.
  if exists(select 1 from private.admin_invitations i join auth.users u on lower(u.email)=i.email where u.id=auth.uid()) then raise exception 'Invitation provisioning requires confirmation';end if;
  return false; -- Existing bootstrap accounts without an invitation keep their setup path.
 end if;
 if inv.state='accepted' then return true;end if;
 if inv.state<>'provider_accepted' or inv.expires_at<=now() or not exists(select 1 from auth.users where id=auth.uid() and email_confirmed_at is not null and invited_at is not null) then raise exception 'Valid accepted invitation session required';end if;
 update private.admin_invitations set state='accepted',updated_at=clock_timestamp() where id=inv.id;
 perform private.log_user_operation(auth.uid(),inv.id,'accept','accepted');
 return true;
end;$$;

revoke all on function private.is_system_operator(),private.log_user_operation(uuid,uuid,text,text) from public,anon,authenticated;
revoke all on function public.user_management_access(),public.list_admin_accounts(text,text,integer,integer),public.confirm_admin_invitation() from public,anon;
grant execute on function public.user_management_access(),public.list_admin_accounts(text,text,integer,integer),public.confirm_admin_invitation() to authenticated;
revoke all on function public.begin_admin_command(uuid,uuid,text,uuid,timestamptz,text,text,text,integer,integer),public.finish_admin_invitation(uuid,uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.begin_admin_command(uuid,uuid,text,uuid,timestamptz,text,text,text,integer,integer),public.finish_admin_invitation(uuid,uuid,text,uuid) to service_role;
commit;
