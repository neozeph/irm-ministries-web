begin;

-- Spec 003: aggregate before sending data, and bound the ranked-member payload.
-- The older church_report(date) contract remains available to existing clients.
create function public.church_report_page(p_month date, p_page integer default 1, p_size integer default 10)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  start_date date;
  end_date date;
  today date = (now() at time zone 'Asia/Manila')::date;
  result jsonb;
begin
  if not private.is_active_admin() then
    raise exception using errcode = '42501', message = 'Active administrator required';
  end if;
  if p_month is null or p_page is null or p_page < 1 or p_size is null or p_size < 1 or p_size > 100 then
    raise exception using errcode = '22023', message = 'Invalid report filters';
  end if;
  start_date = date_trunc('month', p_month)::date;
  end_date = (start_date + interval '1 month')::date;

  with period_services as (
    select id, service_date, service_time from public.services
    where service_date >= start_date and service_date < end_date and service_date <= today
  ), presence as (
    select a.service_id,a.member_id from public.service_attendance a
      join period_services s on s.id = a.service_id where a.is_present
  ), receipts as (
    select giving_date,giving_type,giving_method,amount from public.giving_records
      where giving_date >= start_date and giving_date < end_date
  ), ranked as (
    select m.id,m.full_name as name,m.category_code as "group",count(distinct a.service_id) as count
    from public.members m join presence a on a.member_id = m.id group by m.id
  ), ranking_totals as (
    select count(*) as total,least(p_page::bigint,greatest(1,(count(*) + p_size - 1) / p_size)) as page from ranked
  ), ranking_page as (
    select * from ranked order by count desc,name,id
      offset (select (page - 1) * p_size from ranking_totals) limit p_size
  ), calendar as (
    select d::date as day from generate_series(start_date::timestamp, (end_date - 1)::timestamp, interval '1 day')d
  ), daily_giving as (
    select giving_date,sum(amount) as amount from receipts group by giving_date
  ), weeks as (
    select min(c.day) as first_day,max(c.day) as last_day,coalesce(sum(g.amount),0) as amount
    from calendar c left join daily_giving g on g.giving_date = c.day
    group by date_trunc('week',c.day::timestamp)
  )
  select jsonb_build_object(
    'month',start_date,'church',(select to_jsonb(c) from public.church_settings c),
    'totalGiving',(select coalesce(sum(amount),0) from receipts),
    'averageAttendance',(select case when count(*) = 0 then 0
      else round((select count(*) from presence)::numeric / count(*),1) end from period_services),
    'newMembers',(select count(*) from public.members where added_on >= start_date and added_on < end_date),
    'servicesHeld',(select count(*) from period_services),
    'byType',(select jsonb_agg(jsonb_build_object('label',t,'value',coalesce((select sum(amount) from receipts where giving_type=t),0)) order by ord)
      from unnest(array['Tithe','Offering','Love Gift','Pledge']) with ordinality types(t,ord)),
    'byMethod',(select jsonb_agg(jsonb_build_object('label',t,'value',coalesce((select sum(amount) from receipts where coalesce(giving_method,'Not recorded')=t),0)) order by ord)
      from unnest(array['Cash','GCash','Bank Transfer','Check','Not recorded']) with ordinality methods(t,ord)),
    'services',(select coalesce(jsonb_agg(to_jsonb(rows) order by rows.date,rows.time,rows.id),'[]'::jsonb) from (
      select s.id,s.service_date as date,to_char(s.service_time,'HH24:MI') as time,count(distinct a.member_id) as count
      from period_services s left join presence a on a.service_id=s.id group by s.id,s.service_date,s.service_time)rows),
    'weeklyGiving',(select jsonb_agg(jsonb_build_object(
      'label',extract(day from first_day)::integer::text ||
        case when first_day=last_day then '' else '–'||extract(day from last_day)::integer::text end ||' '||to_char(start_date,'Mon YYYY'),
      'value',amount) order by first_day) from weeks),
    'topAttendees',(select coalesce(jsonb_agg(to_jsonb(r) order by r.count desc,r.name,r.id),'[]'::jsonb) from ranking_page r),
    'attendeeTotal',t.total,'attendeePage',t.page
  ) into result from ranking_totals t;
  return result;
end;
$$;

revoke all on function public.church_report_page(date,integer,integer) from public,anon;
grant execute on function public.church_report_page(date,integer,integer) to authenticated;
commit;
