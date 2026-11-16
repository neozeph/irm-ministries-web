-- Owner requested password-only login on November 10, 2026.
-- Current account approval remains the authorization boundary; MFA is no longer mandatory.
begin;
create or replace function private.is_active_admin() returns boolean
language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.profiles p where p.auth_user_id=(select auth.uid()) and p.is_active);
$$;
revoke all on function private.is_active_admin() from public,anon;
grant execute on function private.is_active_admin() to authenticated;
commit;
