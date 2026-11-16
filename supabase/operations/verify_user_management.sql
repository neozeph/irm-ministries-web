-- Read-only preparation artifact. Execute only on a separately authorized target.
-- Returns capabilities/counts, never account identities, emails or provider tokens.
begin read only;
select
 has_function_privilege('anon','public.list_admin_accounts(text,text,integer,integer)','execute') as anonymous_list_allowed,
 has_function_privilege('authenticated','public.list_admin_accounts(text,text,integer,integer)','execute') as authenticated_list_callable,
 has_function_privilege('authenticated','public.begin_admin_command(uuid,uuid,text,uuid,timestamptz,text,text,text,integer,integer)','execute') as browser_management_allowed,
 has_function_privilege('service_role','public.begin_admin_command(uuid,uuid,text,uuid,timestamptz,text,text,text,integer,integer)','execute') as trusted_management_callable,
 has_table_privilege('authenticated','public.profiles','select') as broad_profile_read_allowed,
 has_table_privilege('authenticated','public.profiles','update') as browser_profile_write_allowed,
 has_table_privilege('authenticated','private.system_operator','select') as operator_table_read_allowed;
select count(*) as operator_designations, count(*) filter(where p.is_active) as active_operator_designations
from private.system_operator s join public.profiles p on p.auth_user_id=s.auth_user_id;
select count(*) as pending_or_uncertain_operations from private.admin_operations where status in ('pending','reconciliation');
rollback;
