begin;

-- Spec 002: return only the roster page being viewed, plus authoritative totals.
create function public.list_service_roster(
  p_service_id uuid, p_search text default '', p_group text default '',
  p_page integer default 1, p_size integer default 20
) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare result jsonb;
begin
  if not private.is_active_admin() then
    raise exception using errcode = '42501', message = 'Active administrator required';
  end if;
  if p_service_id is null or p_page is null or p_page < 1 or p_size is null or p_size < 1 or p_size > 100
    or length(coalesce(p_search,'')) > 200
    or (coalesce(p_group,'') <> '' and not exists(select 1 from public.member_categories where code = p_group)) then
    raise exception using errcode = '22023', message = 'Invalid roster filters';
  end if;
  if not exists(select 1 from public.services where id = p_service_id) then
    raise exception using errcode = '22023', message = 'Service unavailable';
  end if;

  with matches as (
    select m.id, m.full_name as name, m.category_code as category, m.status,
      m.added_on as "addedOn", m.updated_at as "updatedAt"
    from public.members m
    where (coalesce(p_group,'') = '' or m.category_code = p_group)
      and strpos(lower(m.full_name), lower(btrim(coalesce(p_search,'')))) > 0
  ), totals as (
    select count(*) as total, least(p_page::bigint, greatest(1, (count(*) + p_size - 1) / p_size)) as page from matches
  ), page_rows as (
    select * from matches order by name, id
      offset (select (page - 1) * p_size from totals) limit p_size
  )
  select jsonb_build_object(
    'members', (select coalesce(jsonb_agg(to_jsonb(m) order by m.name,m.id),'[]'::jsonb) from page_rows m),
    'records', (select coalesce(jsonb_agg(jsonb_build_object(
      'id',a.id,'serviceId',a.service_id,'memberId',a.member_id,
      'isPresent',a.is_present,'updatedAt',a.updated_at) order by a.member_id),'[]'::jsonb)
      from public.service_attendance a join page_rows m on m.id = a.member_id where a.service_id = p_service_id),
    'total',t.total,'page',t.page,
    'memberTotal',(select count(*) from public.members),
    'presentTotal',(select count(*) from public.service_attendance where service_id = p_service_id and is_present)
  ) into result from totals t;
  return result;
end;
$$;

revoke all on function public.list_service_roster(uuid,text,text,integer,integer) from public,anon;
grant execute on function public.list_service_roster(uuid,text,text,integer,integer) to authenticated;
commit;
