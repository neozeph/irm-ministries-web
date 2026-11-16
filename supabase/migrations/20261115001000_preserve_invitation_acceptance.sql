-- Preserve acceptance recorded while a provider resend is in flight.
begin;
create or replace function public.finish_admin_invitation(p_actor uuid,p_id uuid,p_outcome text,p_auth_user_id uuid default null)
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
 update private.admin_invitations set state=case when inv.state='accepted' then 'accepted' when p_outcome='succeeded' then 'provider_accepted' when p_outcome='failed' then case when op.command='resend' then 'provider_accepted' else 'failed' end else 'reconciliation' end,
 auth_user_id=case when p_outcome='succeeded' then p_auth_user_id else auth_user_id end,updated_at=clock_timestamp() where id=inv.id;
 update private.admin_operations set status=p_outcome,updated_at=clock_timestamp() where id=p_id;
 perform private.log_user_operation(p_actor,p_id,op.command,p_outcome);
end;$$;

commit;
