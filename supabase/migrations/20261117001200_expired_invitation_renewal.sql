-- Explicit renewal of expired, provider-bound, unconfirmed inactive invitations.
-- Forward migration preserves existing failed reissue, acceptance, activation and service-only grants.
begin;
alter table private.admin_operations drop constraint admin_operations_command_check;
alter table private.admin_operations add constraint admin_operations_command_check check(command in ('invite','reissue','renew','resend','cancel','activate','deactivate'));
create or replace function public.begin_admin_command(p_actor uuid,p_id uuid,p_command text,p_target uuid default null,p_revision timestamptz default null,p_name text default null,p_email text default null,p_reason text default null,p_lifetime_seconds integer default null,p_cooldown_seconds integer default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare op private.admin_operations; inv private.admin_invitations; prof public.profiles; request jsonb; existing private.admin_operations;
begin
 lock table public.profiles in share row exclusive mode;
 if not exists(select 1 from private.system_operator s join public.profiles p on p.auth_user_id=s.auth_user_id where s.auth_user_id=p_actor and p.is_active) then raise exception 'System Operator required';end if;
 if p_id is null or p_command is null or p_command not in ('invite','reissue','renew','resend','cancel','activate','deactivate') then raise exception 'Invalid command';end if;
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
 elsif p_command='reissue' then
  select * into inv from private.admin_invitations where id=p_target for update;
  if not found or p_revision is null or inv.updated_at<>p_revision then raise exception 'Invitation changed; reload';end if;
  if p_reason is null or char_length(btrim(p_reason)) not between 3 and 500 then raise exception 'Reissue reason required';end if;
  if p_name is not null or p_email is not null or p_lifetime_seconds is null or p_lifetime_seconds not between 60 and 604800 then raise exception 'Invalid reissue';end if;
  if inv.state<>'failed' or inv.auth_user_id is not null then raise exception 'Definitively failed unbound invitation required';end if;
  if exists(select 1 from auth.users where lower(email)=inv.email) then raise exception 'Existing identity requires operator review';end if;
  if exists(select 1 from private.admin_operations where target=inv.id and status in ('pending','reconciliation')) then raise exception 'Reconcile the previous operation first';end if;
  if not exists(select 1 from private.admin_operations where target=inv.id and command in ('invite','reissue') and status='failed') then raise exception 'Recorded failed invitation required';end if;
  if inv.updated_at>clock_timestamp()-make_interval(secs=>p_cooldown_seconds) or p_cooldown_seconds is null or p_cooldown_seconds not between 60 and 86400 then raise exception 'Reissue cooldown required';end if;
  update private.admin_invitations set state='pending',expires_at=clock_timestamp()+make_interval(secs=>p_lifetime_seconds),updated_at=clock_timestamp() where id=inv.id;
 elsif p_command='renew' then
  select * into inv from private.admin_invitations where id=p_target for update;
  if not found or p_revision is null or inv.updated_at<>p_revision then raise exception 'Invitation changed; reload';end if;
  if p_reason is null or char_length(btrim(p_reason)) not between 3 and 500 then raise exception 'Renewal reason required';end if;
  if p_name is not null or p_email is not null or p_lifetime_seconds is null or p_lifetime_seconds not between 60 and 604800 then raise exception 'Invalid renewal';end if;
  if inv.state<>'provider_accepted' or inv.expires_at>clock_timestamp() or inv.auth_user_id is null then raise exception 'Expired bound invitation required';end if;
  if not exists(select 1 from auth.users u join public.profiles p on p.auth_user_id=u.id
    where u.id=inv.auth_user_id and lower(u.email)=inv.email and u.invited_at is not null and u.email_confirmed_at is null and not p.is_active)
    or exists(select 1 from private.system_operator where auth_user_id=inv.auth_user_id)
    or exists(select 1 from auth.users where lower(email)=inv.email and id<>inv.auth_user_id) then raise exception 'Unconfirmed inactive original identity required';end if;
  if exists(select 1 from private.admin_operations where target=inv.id and status in ('pending','reconciliation')) then raise exception 'Reconcile the previous operation first';end if;
  if p_cooldown_seconds is null or p_cooldown_seconds not between 60 and 86400 or inv.updated_at>clock_timestamp()-make_interval(secs=>p_cooldown_seconds) then raise exception 'Renewal cooldown required';end if;
  -- Keep the existing binding/provider state so a fast recipient can accept before finish commits.
  -- The separate pending operation blocks another provider request until completion/reconciliation.
  update private.admin_invitations set expires_at=clock_timestamp()+make_interval(secs=>p_lifetime_seconds),updated_at=clock_timestamp() where id=inv.id;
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
 insert into private.admin_operations(id,actor,command,target,request,status) values(p_id,p_actor,p_command,p_target,request,case when p_command in ('invite','reissue','renew','resend') then 'pending' else 'succeeded' end) returning * into op;
 perform private.log_user_operation(p_actor,p_id,p_command,op.status);
 return jsonb_build_object('execute',op.status='pending','status',op.status,'email',case when op.status='pending' then inv.email else null end,'auth_user_id',inv.auth_user_id);
end;$$;


create or replace function public.finish_admin_invitation(p_actor uuid,p_id uuid,p_outcome text,p_auth_user_id uuid default null,p_error_code text default null)
returns void language plpgsql security definer set search_path='' as $$
declare op private.admin_operations; inv private.admin_invitations;
begin
 lock table public.profiles in share row exclusive mode;
 if not exists(select 1 from private.system_operator s join public.profiles p on p.auth_user_id=s.auth_user_id where s.auth_user_id=p_actor and p.is_active) then raise exception 'System Operator required';end if;
 select * into op from private.admin_operations where id=p_id and actor=p_actor for update;
 if not found or op.command not in ('invite','reissue','renew','resend') or p_outcome is null or p_outcome not in ('succeeded','failed','reconciliation') then raise exception 'Invalid completion';end if;
 if p_error_code is not null and (p_outcome<>'failed' or p_error_code not in ('rate_limited','invalid_email','provider_rejected')) then raise exception 'Invalid provider error category';end if;
 if op.status<>'pending' then return;end if;
 select * into inv from private.admin_invitations where id=op.target for update;
 if p_outcome='succeeded' then
  if p_auth_user_id is null or not exists(select 1 from auth.users where id=p_auth_user_id and lower(email)=inv.email and invited_at is not null)
   or (inv.auth_user_id is not null and inv.auth_user_id<>p_auth_user_id) then raise exception 'Provider identity mismatch';end if;
  perform set_config('app.audit_reason','Operator invitation created inactive administrator',true);
  insert into public.profiles(auth_user_id,display_name,is_active) values(p_auth_user_id,inv.display_name,false)
   on conflict(auth_user_id) do nothing;
 end if;
 update private.admin_invitations set state=case when inv.state='accepted' then 'accepted' when p_outcome='succeeded' then 'provider_accepted' when p_outcome='failed' then case when op.command in ('resend','renew') then 'provider_accepted' else 'failed' end else 'reconciliation' end,
 auth_user_id=case when p_outcome='succeeded' then p_auth_user_id else auth_user_id end,updated_at=clock_timestamp() where id=inv.id;
 update private.admin_operations set status=p_outcome,provider_error_code=case when p_outcome='failed' then coalesce(p_error_code,'provider_rejected') else null end,updated_at=clock_timestamp() where id=p_id;
 perform private.log_user_operation(p_actor,p_id,op.command,p_outcome);
end;$$;


commit;
