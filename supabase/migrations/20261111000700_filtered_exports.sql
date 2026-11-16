begin;
create function public.export_church_rows(p_kind text,p_from date default null,p_to date default null,p_search text default '',p_group text default '',p_status text default '',p_service_id uuid default null,p_offset integer default 0,p_size integer default 500) returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 if not private.is_active_admin() then raise exception 'Active administrator required';end if;
 if p_offset is null or p_offset<0 or p_size is null or p_size<1 or p_size>500 or(p_from is not null and p_to is not null and p_from>p_to) then raise exception 'Invalid export filters';end if;
 if p_kind='members' then
 select coalesce(jsonb_agg(to_jsonb(rows)),'[]'::jsonb)into result from(select full_name as "Name",category_code as "Group",contact_number as "Contact Number",address as "Address",status as "Status",added_on as "Date Added" from public.members where(coalesce(p_group,'')='' or category_code=p_group)and(coalesce(p_status,'')='' or status=p_status)and(strpos(lower(full_name||' '||coalesce(contact_number,'')||' '||coalesce(address,'')),lower(trim(coalesce(p_search,''))))>0)order by full_name,id offset p_offset limit p_size)rows;
 elsif p_kind='giving' then
 select coalesce(jsonb_agg(to_jsonb(rows)),'[]'::jsonb)into result from(select g.giving_date as "Date",coalesce(m.full_name,'Anonymous')as "Giver",g.giving_type as "Type",coalesce(g.giving_method,'Not recorded')as "Method",g.amount as "Amount (PHP)" from public.giving_records g left join public.members m on m.id=g.member_id where(p_from is null or g.giving_date>=p_from)and(p_to is null or g.giving_date<=p_to)and strpos(lower(coalesce(m.full_name,'Anonymous')),lower(trim(coalesce(p_search,''))))>0 order by g.giving_date desc,g.created_at desc,g.id offset p_offset limit p_size)rows;
 elsif p_kind='attendance' then
 select coalesce(jsonb_agg(to_jsonb(rows)),'[]'::jsonb)into result from(select m.full_name as "Member",m.category_code as "Group",case when coalesce(a.is_present,false)then 'Present'else 'Absent'end as "Status",s.service_date as "Service Date",to_char(s.service_time,'HH24:MI')as "Service Time" from public.services s cross join public.members m left join public.service_attendance a on a.service_id=s.id and a.member_id=m.id where(p_service_id is null or s.id=p_service_id)and(p_from is null or s.service_date>=p_from)and(p_to is null or s.service_date<=p_to)and(coalesce(p_group,'')='' or m.category_code=p_group)and strpos(lower(m.full_name),lower(trim(coalesce(p_search,''))))>0 order by s.service_date,s.service_time,s.id,m.full_name,m.id offset p_offset limit p_size)rows;
 else raise exception 'Invalid export kind';end if;
 if p_offset=0 then perform private.log_admin_operation('data.backup','data',jsonb_build_object('export',p_kind,'from',p_from,'to',p_to));end if;
 return result;
end;$$;
revoke all on function public.export_church_rows(text,date,date,text,text,text,uuid,integer,integer) from public,anon;
grant execute on function public.export_church_rows(text,date,date,text,text,text,uuid,integer,integer) to authenticated;
commit;
