-- Preserve the hosted safe-update guard and the existing confirmed erase scope.
begin;
create or replace function public.erase_church_records(p_confirmation text) returns void language plpgsql security definer set search_path='' as $$
declare counts jsonb;
begin
 if not private.is_active_admin() or p_confirmation is distinct from 'ERASE CHURCH RECORDS' then raise exception 'Typed confirmation required';end if;
 lock table public.members,public.services,public.service_attendance,public.giving_records in share row exclusive mode;
 select jsonb_build_object('members',(select count(*) from public.members),'services',(select count(*) from public.services),'attendance',(select count(*) from public.service_attendance),'giving',(select count(*) from public.giving_records)) into counts;
 delete from public.giving_records where id is not null;delete from public.service_attendance where id is not null;delete from public.services where id is not null;delete from public.members where id is not null;
 perform private.log_admin_operation('data.erased','data',counts);
end;$$;
commit;
