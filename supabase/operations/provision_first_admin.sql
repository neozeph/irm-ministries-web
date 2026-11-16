-- Run only in the trusted project SQL editor after creating your Auth user.
-- Replace BOTH placeholders. Never paste a password or token into this file.
-- This script provisions an existing verified Auth identity; it never signs up a public caller.
begin;
select set_config('app.audit_reason','Owner-approved initial administrator provisioning',true);
do $$
declare target_user uuid := 'REPLACE_WITH_AUTH_USER_UUID';
target_name text := 'REPLACE_WITH_APPROVED_DISPLAY_NAME';
begin
 if target_name like 'REPLACE_%' then raise exception 'Replace the display-name placeholder';end if;
 if not exists(select 1 from auth.users where id=target_user and email_confirmed_at is not null) then
  raise exception 'Create and verify the intended Auth user first';
 end if;
 if exists(select 1 from public.profiles where is_active) then
  raise exception 'An active administrator already exists; use the reviewed later-account process';
 end if;
 insert into public.profiles(auth_user_id,display_name,is_active) values(target_user,target_name,true);
end;
$$;
commit;
