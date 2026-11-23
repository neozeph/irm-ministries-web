begin;
-- Inclusive period page. Attendance counts never leave PostgreSQL as individual rows.
create function public.list_service_period_page(p_from date,p_to date,p_page integer default 1,p_size integer default 10)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare records_count bigint; safe_page integer; result jsonb;
begin
  if not private.is_active_admin() then raise exception 'Active administrator required' using errcode='42501'; end if;
  if p_from is null or p_to is null or not isfinite(p_from) or not isfinite(p_to) or p_from>p_to
    or p_page is null or p_page<1 or p_size is null or p_size<1 or p_size>100 then
    raise exception 'Invalid service period or page' using errcode='22023';
  end if;
  select count(*) into records_count from public.services where service_date between p_from and p_to;
  safe_page=least(p_page,greatest(1,ceil(records_count::numeric/p_size)::integer));
  select coalesce(jsonb_agg(to_jsonb(rows) order by rows.service_date desc,rows.service_time desc,rows.id),'[]'::jsonb)
    into result from (
      select s.*,(select count(*) from public.service_attendance a where a.service_id=s.id and a.is_present) present_count
      from public.services s where service_date between p_from and p_to
      order by service_date desc,service_time desc,id offset(safe_page-1)*p_size limit p_size
    ) rows;
  return jsonb_build_object('rows',result,'total',records_count,'page',safe_page,'memberTotal',(select count(*) from public.members));
end;$$;
revoke all on function public.list_service_period_page(date,date,integer,integer) from public,anon;
grant execute on function public.list_service_period_page(date,date,integer,integer) to authenticated;
commit;
