begin;
create function public.member_group_summary() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
  if not private.is_active_admin() then raise exception 'Active administrator required' using errcode='42501'; end if;
  select jsonb_agg(jsonb_build_object('category',g.code,
    'total',(select count(*) from public.members m where m.category_code=g.code),
    'active',(select count(*) from public.members m where m.category_code=g.code and m.status='active'),
    'sample',(select coalesce(jsonb_agg(jsonb_build_object('id',s.id,'name',s.full_name,'category',g.code) order by s.full_name,s.id),'[]'::jsonb)
      from(select id,full_name from public.members m where m.category_code=g.code order by full_name,id limit 4)s)
    ) order by g.position) into result
  from unnest(array['Kalalakihan','Kababaihan','YMO','YWAP','Kidz']) with ordinality as g(code,position);
  return result;
end;$$;
revoke all on function public.member_group_summary() from public,anon;
grant execute on function public.member_group_summary() to authenticated;
commit;
