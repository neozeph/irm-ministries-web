begin;
alter table public.giving_records add column giving_method text check(giving_method in ('Cash','GCash','Bank Transfer','Check'));
-- Historical null means unknown; never guess a payment method.
-- Keep migration 003 save_giving unchanged for already-open legacy clients.
-- Legacy creates retain NULL (unknown) method; legacy updates never erase a known method.
create function public.save_giving_v2(p_id uuid,p_expected_updated_at timestamptz default null,p_service_id uuid default null,p_giving_date date default null,p_member_id uuid default null,p_giving_type text default null,p_amount numeric default null,p_giving_method text default null)
returns public.giving_records language plpgsql security definer set search_path='' as $$
declare receipt public.giving_records;
begin
 if not private.is_active_admin() then raise exception 'Active administrator required';end if;
 if p_amount is null or p_amount<=0 or p_amount>=10000000000 or scale(p_amount)>2 then raise exception 'Invalid amount';end if;
 if p_giving_method is null or p_giving_method not in ('Cash','GCash','Bank Transfer','Check') then raise exception 'Giving method required';end if;
 if p_expected_updated_at is null then
 insert into public.giving_records(id,service_id,giving_date,member_id,giving_type,amount,giving_method)values(p_id,p_service_id,p_giving_date,p_member_id,p_giving_type,p_amount,p_giving_method) on conflict(id) do nothing returning * into receipt;
 if receipt.id is null then select * into receipt from public.giving_records where id=p_id;
 if receipt.service_id is distinct from p_service_id or receipt.giving_date is distinct from p_giving_date or receipt.member_id is distinct from p_member_id or receipt.giving_type is distinct from p_giving_type or receipt.amount is distinct from p_amount or receipt.giving_method is distinct from p_giving_method then raise exception 'Receipt changed; reload';end if;end if;
 else update public.giving_records set service_id=p_service_id,giving_date=p_giving_date,member_id=p_member_id,giving_type=p_giving_type,amount=p_amount,giving_method=p_giving_method where id=p_id and updated_at=p_expected_updated_at returning * into receipt;
 if receipt.id is null then raise exception 'Receipt changed or unavailable; reload';end if;end if;
 return receipt;
end;$$;
revoke all on function public.save_giving_v2(uuid,timestamptz,uuid,date,uuid,text,numeric,text) from public,anon;
grant execute on function public.save_giving_v2(uuid,timestamptz,uuid,date,uuid,text,numeric,text) to authenticated;

create table public.church_settings(id boolean primary key default true check(id),church_name text not null check(char_length(church_name) between 1 and 150),pastor text not null default '' check(char_length(pastor)<=150),address text not null check(char_length(address) between 1 and 500),updated_at timestamptz not null default now());
insert into public.church_settings(church_name,address)values('IRM Ministries - Cupang','Cupang, Pandi, Bulacan');
alter table public.church_settings enable row level security;
revoke all on public.church_settings from public,anon,authenticated;
grant select on public.church_settings to authenticated;
grant all on public.church_settings to service_role;
create policy church_settings_read on public.church_settings for select to authenticated using((select private.is_active_admin()));
alter table public.audit_logs drop constraint audit_logs_action_check;
alter table public.audit_logs add constraint audit_logs_action_check check(action in ('profile.created','profile.updated','member.created','member.updated','member.deleted','giving.created','giving.updated','giving.deleted','settings.updated','data.restored','data.erased','data.backup'));
alter table public.audit_logs drop constraint audit_logs_entity_type_check;
alter table public.audit_logs add constraint audit_logs_entity_type_check check(entity_type in ('profile','member','giving','settings','data'));
create function private.log_admin_operation(p_action text,p_entity text,p_details jsonb) returns void language plpgsql security definer set search_path='' as $$
declare actor uuid;
begin
 select id into actor from public.profiles where auth_user_id=auth.uid() and is_active;
 if actor is null then raise exception 'Active administrator required';end if;
 insert into public.audit_logs(actor_profile_id,actor_kind,action,entity_type,entity_id,reason,change_details)values(actor,'administrator',p_action,p_entity,gen_random_uuid(),'Administrator confirmed operation',p_details);
end;$$;
revoke all on function private.log_admin_operation(text,text,jsonb) from public,anon,authenticated;
create function public.save_church_settings(p_name text,p_pastor text,p_address text,p_revision timestamptz) returns public.church_settings language plpgsql security definer set search_path='' as $$
declare result public.church_settings;
begin
 if not private.is_active_admin() then raise exception 'Active administrator required';end if;
 if nullif(trim(p_name),'') is null or nullif(trim(p_pastor),'') is null or nullif(trim(p_address),'') is null then raise exception 'All profile fields required';end if;
 update public.church_settings set church_name=trim(p_name),pastor=trim(p_pastor),address=trim(p_address),updated_at=clock_timestamp() where id and updated_at=p_revision returning * into result;
 if result.id is null then raise exception 'Church profile changed; reload';end if;
 perform private.log_admin_operation('settings.updated','settings',jsonb_build_object('changed',true));return result;
end;$$;
revoke all on function public.save_church_settings(text,text,text,timestamptz) from public,anon;
grant execute on function public.save_church_settings(text,text,text,timestamptz) to authenticated;

create function public.church_report(p_month date) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare start_date date;end_date date;service_count bigint;att_total bigint;giving_tot numeric;new_count bigint;by_type jsonb;by_method jsonb;services_json jsonb;top_json jsonb;
begin
 if not private.is_active_admin() then raise exception 'Active administrator required';end if;
 if p_month is null or not isfinite(p_month) then raise exception 'Invalid month';end if;
 start_date=date_trunc('month',p_month)::date;end_date=(start_date+interval '1 month')::date;
 select count(*) into service_count from public.services where service_date>=start_date and service_date<end_date and service_date<=(now() at time zone 'Asia/Manila')::date;
 select count(*) into att_total from public.service_attendance a join public.services s on s.id=a.service_id where a.is_present and s.service_date>=start_date and s.service_date<end_date and s.service_date<=(now() at time zone 'Asia/Manila')::date;
 select coalesce(sum(amount),0) into giving_tot from public.giving_records where giving_date>=start_date and giving_date<end_date;
 select count(*) into new_count from public.members where added_on>=start_date and added_on<end_date;
 select jsonb_agg(jsonb_build_object('label',t,'value',coalesce((select sum(amount) from public.giving_records where giving_type=t and giving_date>=start_date and giving_date<end_date),0))) into by_type from unnest(array['Tithe','Offering','Love Gift','Pledge'])t;
 select jsonb_agg(jsonb_build_object('label',t,'value',coalesce((select sum(amount) from public.giving_records where coalesce(giving_method,'Not recorded')=t and giving_date>=start_date and giving_date<end_date),0))) into by_method from unnest(array['Cash','GCash','Bank Transfer','Check','Not recorded'])t;
 select coalesce(jsonb_agg(to_jsonb(rows)),'[]'::jsonb) into services_json from(select s.id,s.service_date as date,to_char(s.service_time,'HH24:MI') as time,count(distinct a.member_id)filter(where a.is_present) as count from public.services s left join public.service_attendance a on a.service_id=s.id where s.service_date>=start_date and s.service_date<end_date and s.service_date<=(now() at time zone 'Asia/Manila')::date group by s.id order by s.service_date,s.service_time,s.id)rows;
 select coalesce(jsonb_agg(to_jsonb(rows)),'[]'::jsonb) into top_json from(select m.id,m.full_name as name,m.category_code as "group",count(distinct a.service_id) as count from public.members m join public.service_attendance a on a.member_id=m.id and a.is_present join public.services s on s.id=a.service_id where s.service_date>=start_date and s.service_date<end_date and s.service_date<=(now() at time zone 'Asia/Manila')::date group by m.id order by count(distinct a.service_id) desc,m.full_name,m.id limit 10)rows;
 return jsonb_build_object('month',start_date,'totalGiving',giving_tot,'averageAttendance',case when service_count=0 then 0 else round(att_total::numeric/service_count,1)end,'newMembers',new_count,'servicesHeld',service_count,'byType',by_type,'byMethod',by_method,'services',services_json,'topAttendees',top_json,'church',(select to_jsonb(c) from public.church_settings c));
end;$$;
create function public.church_dashboard() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare today date=(now() at time zone 'Asia/Manila')::date;month_start date;week_start date;recent jsonb;trend jsonb;giving_trend jsonb;latest_count bigint;previous_count bigint;weekly bigint;
begin
 if not private.is_active_admin() then raise exception 'Active administrator required';end if;
 month_start=date_trunc('month',today)::date;week_start=date_trunc('week',today)::date;
 select coalesce(jsonb_agg(to_jsonb(rows)),'[]'::jsonb) into recent from(select id,full_name as name,category_code as "group",added_on as date from public.members order by added_on desc,created_at desc,id limit 5)rows;
 select coalesce(jsonb_agg(to_jsonb(rows)),'[]'::jsonb) into trend from(select s.id,s.service_date as date,to_char(s.service_time,'HH24:MI') as time,count(distinct a.member_id)filter(where a.is_present) as count from public.services s left join public.service_attendance a on a.service_id=s.id where s.service_date<=today group by s.id order by s.service_date desc,s.service_time desc,s.id limit 8)rows;
 latest_count=coalesce((trend->0->>'count')::bigint,0);previous_count=(trend->1->>'count')::bigint;
 select count(*) into weekly from public.service_attendance a join public.services s on s.id=a.service_id where a.is_present and s.service_date>=week_start and s.service_date<=today;
 select jsonb_agg(jsonb_build_object('label',to_char(d,'Mon YYYY'),'value',coalesce((select sum(amount) from public.giving_records g where g.giving_date>=d::date and g.giving_date<(d+interval '1 month')::date),0))) into giving_trend from generate_series(month_start-interval '5 months',month_start,interval '1 month')d;
 return jsonb_build_object('date',today,'church',(select to_jsonb(c) from public.church_settings c),'members',(select count(*) from public.members),'activeMembers',(select count(*) from public.members where status='active'),'weekAttendance',weekly,'attendanceChange',case when previous_count is null then null else latest_count-previous_count end,'monthGiving',coalesce((select sum(amount) from public.giving_records where giving_date>=month_start and giving_date<(month_start+interval '1 month')::date),0),'lastMonthGiving',coalesce((select sum(amount) from public.giving_records where giving_date>=(month_start-interval '1 month')::date and giving_date<month_start),0),'recentMembers',recent,'attendanceTrend',trend,'givingTrend',giving_trend);
end;$$;
revoke all on function public.church_report(date),public.church_dashboard() from public,anon;
grant execute on function public.church_report(date),public.church_dashboard() to authenticated;
commit;
