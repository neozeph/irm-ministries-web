-- Staging postflight. Explicit target required. PostgreSQL enforces read-only.
-- CLI --read-only uses a restricted role that cannot execute this admin RPC.
-- Returns counts and contract booleans only, never identities or giving amounts.
begin transaction read only;

with caller as materialized (
  select set_config('request.jwt.claim.sub',coalesce((
    select auth_user_id::text from public.profiles where is_active
    order by auth_user_id limit 1
  ),''),true) as id
), payload as materialized (
  select public.church_dashboard() as d from caller where id<>''
)
select
  exists(select 1 from supabase_migrations.schema_migrations where version='20261124001900') as migration_recorded,
  (select count(*) from public.members) as members,
  (select count(*) from public.services) as services,
  (select count(*) from public.service_attendance) as attendance,
  (select count(*) from public.giving_records) as giving,
  (select count(*) from public.audit_logs) as audit_logs,
  has_function_privilege('anon','public.church_dashboard()','execute') as anon_execute,
  has_function_privilege('authenticated','public.church_dashboard()','execute') as authenticated_execute,
  (select prosecdef from pg_proc where oid='public.church_dashboard()'::regprocedure) as security_definer,
  exists(select 1 from payload) as approved_caller_checked,
  (select d ?& array['attendanceComparison','givingComparison','monthlyVisitors','latestSunday','givingTrend'] from payload) as response_fields_present,
  (select (d->'attendanceComparison') ?& array['date','previousDate','current','previous','change'] from payload) as attendance_fields_present,
  (select (d->'givingComparison') ?& array['from','to','previousFrom','previousTo','current','previous','change'] from payload) as giving_fields_present,
  (select (d->'givingComparison'->>'to')::date=(now() at time zone 'Asia/Manila')::date from payload) as giving_ends_today,
  (select case when d->'attendanceComparison'->>'date' is null then true else
    (d->'attendanceComparison'->>'date')::date-(d->'attendanceComparison'->>'previousDate')::date=7 end from payload) as sunday_dates_seven_days_apart;

commit;
