-- Read-only counts/capabilities for a newly initialized disposable staging project.
-- Execute with an explicit approved staging target and --read-only.
-- No identities, email addresses, credentials or business records are returned.
select jsonb_build_object(
 'migration_count', (select count(*) from supabase_migrations.schema_migrations),
 'applied_versions', (select jsonb_agg(version order by version) from supabase_migrations.schema_migrations),
 'public_table_count', (select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind in ('r','p')),
 'public_tables_without_rls', (select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind in ('r','p') and not c.relrowsecurity),
 'anonymous_list_allowed', has_function_privilege('anon','public.list_admin_accounts(text,text,integer,integer)','execute'),
 'authenticated_list_callable', has_function_privilege('authenticated','public.list_admin_accounts(text,text,integer,integer)','execute'),
 'browser_management_allowed', has_function_privilege('authenticated','public.begin_admin_command(uuid,uuid,text,uuid,timestamptz,text,text,text,integer,integer)','execute'),
 'browser_completion_allowed', has_function_privilege('authenticated','public.finish_admin_invitation(uuid,uuid,text,uuid,text)','execute'),
 'trusted_management_callable', has_function_privilege('service_role','public.begin_admin_command(uuid,uuid,text,uuid,timestamptz,text,text,text,integer,integer)','execute'),
 'trusted_completion_callable', has_function_privilege('service_role','public.finish_admin_invitation(uuid,uuid,text,uuid,text)','execute'),
 'broad_profile_read_allowed', has_table_privilege('authenticated','public.profiles','select'),
 'browser_profile_write_allowed', has_table_privilege('authenticated','public.profiles','update'),
 'operator_table_read_allowed', has_table_privilege('authenticated','private.system_operator','select'),
 'acceptance_preservation_installed', strpos(pg_get_functiondef('public.finish_admin_invitation(uuid,uuid,text,uuid,text)'::regprocedure), 'inv.state=''accepted''')>0,
 'auth_user_count', (select count(*) from auth.users),
 'profile_count', (select count(*) from public.profiles),
 'operator_count', (select count(*) from private.system_operator),
 'invitation_count', (select count(*) from private.admin_invitations),
 'operation_count', (select count(*) from private.admin_operations),
 'member_count', (select count(*) from public.members),
 'service_count', (select count(*) from public.services),
 'attendance_count', (select count(*) from public.service_attendance),
 'giving_count', (select count(*) from public.giving_records),
 'category_count', (select count(*) from public.member_categories)
) as verification;
