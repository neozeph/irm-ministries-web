-- Trusted SQL editor only. Review target; replace placeholder with the approved existing Auth UUID.
-- No passwords, email addresses or provider keys belong in this script.
begin;
do $$
declare target uuid := 'REPLACE_WITH_APPROVED_AUTH_USER_UUID';
begin
 lock table public.profiles in share row exclusive mode;
 if exists(select 1 from private.system_operator) then raise exception 'Operator already designated; rotation requires separate review';end if;
 if not exists(select 1 from public.profiles where auth_user_id=target and is_active) then raise exception 'Existing active administrator required';end if;
 insert into private.system_operator(auth_user_id) values(target);
 perform private.log_user_operation(target,gen_random_uuid(),'operator.designated','succeeded');
end;$$;
commit;
