-- Spec 007: include visitor registrations in the authorized dashboard snapshot.
begin;
create or replace function public.church_dashboard() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare today date=(now() at time zone 'Asia/Manila')::date;month_start date;recent jsonb;trend jsonb;giving_trend jsonb;latest_count bigint;previous_count bigint;latest_service jsonb;
begin
 if not private.is_active_admin() then raise exception 'Active administrator required';end if;
 month_start=date_trunc('month',today)::date;
 select coalesce(jsonb_agg(to_jsonb(rows)),'[]'::jsonb) into recent from(select id,full_name as name,category_code as "group",status,added_on as date from public.members order by created_at desc,id limit 10)rows;
 select coalesce(jsonb_agg(to_jsonb(rows)),'[]'::jsonb) into trend from(select s.id,s.service_date as date,to_char(s.service_time,'HH24:MI') as time,count(distinct a.member_id)filter(where a.is_present) as count,count(a.id) as records from public.services s left join public.service_attendance a on a.service_id=s.id where (s.service_date+s.service_time)<=(now() at time zone 'Asia/Manila') group by s.id order by s.service_date desc,s.service_time desc,s.id limit 8)rows;
 select to_jsonb(rows) into latest_service from (
 select s.id,s.service_date as date,to_char(s.service_time,'HH24:MI') as time,
 count(a.id) as records,count(a.id) filter(where a.is_present) as count
 from public.services s left join public.service_attendance a on a.service_id=s.id
 where extract(dow from s.service_date)=0 and s.service_date<today
 group by s.id order by s.service_date desc,s.service_time desc,s.id limit 1)rows;
 latest_count=(latest_service->>'count')::bigint;
 select count(a.id) filter(where a.is_present) into previous_count
 from public.services s left join public.service_attendance a on a.service_id=s.id
 where extract(dow from s.service_date)=0 and s.service_date<today
 group by s.id order by s.service_date desc,s.service_time desc,s.id offset 1 limit 1;
 select jsonb_agg(jsonb_build_object('label',to_char(d,'Mon YYYY'),'value',coalesce((select sum(amount) from public.giving_records g where g.giving_date>=d::date and g.giving_date<(d+interval '1 month')::date),0)) order by d) into giving_trend from generate_series(month_start-interval '5 months',month_start,interval '1 month')d;
 return jsonb_build_object('date',today,'church',(select to_jsonb(c) from public.church_settings c),'members',(select count(*) from public.members),'activeMembers',(select count(*) from public.members where status='active'),'monthlyVisitors',(select count(*) from public.members where status='visitor' and added_on between month_start and today),'weekAttendance',latest_count,'latestSunday',latest_service,'attendanceChange',case when previous_count is null then null else latest_count-previous_count end,'monthGiving',coalesce((select sum(amount) from public.giving_records where giving_date>=month_start and giving_date<(month_start+interval '1 month')::date),0),'lastMonthGiving',coalesce((select sum(amount) from public.giving_records where giving_date>=(month_start-interval '1 month')::date and giving_date<month_start),0),'recentMembers',recent,'attendanceTrend',trend,'givingTrend',giving_trend);
end;$$;
commit;
