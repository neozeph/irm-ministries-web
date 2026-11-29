-- First verified setup accepts and activates atomically; retries never restore revoked access.
begin;
create or replace function public.confirm_admin_invitation() returns boolean
language plpgsql security definer set search_path='' as $$
declare inv private.admin_invitations; prof public.profiles;
begin
 lock table public.profiles in share row exclusive mode;
 select * into inv from private.admin_invitations where auth_user_id=auth.uid() for update;
 if not found then
  if exists(select 1 from private.admin_invitations i join auth.users u on lower(u.email)=i.email where u.id=auth.uid()) then raise exception 'Invitation provisioning requires confirmation';end if;
  return private.is_active_admin();
 end if;
 select * into prof from public.profiles where auth_user_id=auth.uid() for update;
 if not found then raise exception 'Administrator profile required';end if;
 if inv.state='accepted' then
  if not prof.is_active then raise exception 'Account inactive. Ask the System Operator';end if;
  return true;
 end if;
 if inv.state<>'provider_accepted' or inv.expires_at<=clock_timestamp() or not exists(
  select 1 from auth.users where id=auth.uid() and lower(email)=inv.email
   and email_confirmed_at is not null and invited_at is not null and coalesce(encrypted_password,'')<>''
 ) then raise exception 'Valid invitation session and password setup required';end if;
 if exists(select 1 from private.admin_operations where target=prof.id and command='deactivate' and status='succeeded') then raise exception 'Account inactive. Ask the System Operator';end if;
 update private.admin_invitations set state='accepted',updated_at=clock_timestamp() where id=inv.id;
 perform private.log_user_operation(auth.uid(),inv.id,'accept','accepted');
 perform set_config('app.audit_reason','Verified invited administrator completed password setup',true);
 update public.profiles set is_active=true where id=prof.id and not is_active;
 return true;
end;$$;
commit;
