begin;
create function public.list_member_page(p_search text default '',p_group text default '',p_status text default '',p_page integer default 1,p_size integer default 10)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb; records_count bigint; safe_page integer;
begin
 if not private.is_active_admin() then raise exception 'Active administrator required';end if;
 if p_size is null or p_size<1 or p_size>100 or p_page is null or p_page<1 then raise exception 'Invalid page';end if;
 select count(*) into records_count from public.members m where (coalesce(p_group,'')='' or category_code=p_group) and(coalesce(p_status,'')='' or status=p_status) and (strpos(lower(full_name),lower(trim(coalesce(p_search,''))))>0 or strpos(lower(coalesce(address,'')),lower(trim(coalesce(p_search,''))))>0 or strpos(coalesce(contact_number,''),regexp_replace(trim(coalesce(p_search,'')),'[[:space:]()-]','','g'))>0);
 safe_page=least(p_page,greatest(1,ceil(records_count::numeric/p_size)::integer));
 select coalesce(jsonb_agg(to_jsonb(rows)),'[]'::jsonb) into result from(select id,full_name,category_code,status,contact_number,address,added_on,updated_at from public.members m where(coalesce(p_group,'')='' or category_code=p_group) and(coalesce(p_status,'')='' or status=p_status) and (strpos(lower(full_name),lower(trim(coalesce(p_search,''))))>0 or strpos(lower(coalesce(address,'')),lower(trim(coalesce(p_search,''))))>0 or strpos(coalesce(contact_number,''),regexp_replace(trim(coalesce(p_search,'')),'[[:space:]()-]','','g'))>0) order by full_name,id offset(safe_page-1)*p_size limit p_size)rows;
 return jsonb_build_object('rows',result,'total',records_count,'page',safe_page);
end;$$;
create function public.list_service_page(p_page integer default 1,p_size integer default 10)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb; records_count bigint; safe_page integer;
begin
 if not private.is_active_admin() then raise exception 'Active administrator required';end if;
 if p_size is null or p_size<1 or p_size>100 or p_page is null or p_page<1 then raise exception 'Invalid page';end if;
 select count(*) into records_count from public.services;
 safe_page=least(p_page,greatest(1,ceil(records_count::numeric/p_size)::integer));
 select coalesce(jsonb_agg(to_jsonb(rows)),'[]'::jsonb) into result from(select s.*,(select count(*) from public.service_attendance a where a.service_id=s.id and a.is_present) present_count from public.services s order by service_date desc,service_time desc,id offset(safe_page-1)*p_size limit p_size)rows;
 return jsonb_build_object('rows',result,'total',records_count,'page',safe_page,'memberTotal',(select count(*) from public.members));
end;$$;
revoke all on function public.list_member_page(text,text,text,integer,integer),public.list_service_page(integer,integer) from public,anon;
grant execute on function public.list_member_page(text,text,text,integer,integer),public.list_service_page(integer,integer) to authenticated;
commit;
