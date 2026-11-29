-- Username-only administrator listings; historical names remain private.
-- The display_name response alias carries only a username/reference for older deployed clients.
begin;
create or replace function public.list_admin_accounts(p_search text default '',p_status text default '',p_page integer default 1,p_size integer default 10)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare total bigint; safe_page integer; result jsonb; operator boolean;
begin
 if not private.is_active_admin() then raise exception 'Administrator access required';end if;
 if p_page is null or p_page<1 or p_size is null or p_size<1 or p_size>50 or p_search is null or char_length(p_search)>100
 or p_status is null or p_status not in ('','active','inactive','deactivated','pending','provider_accepted','accepted','cancelled','expired','failed','reconciliation','group:inactive','group:invited') then raise exception 'Invalid list filters';end if;
 operator=private.is_system_operator();
 with accounts as (
 select p.id,n.username,p.is_active,p.created_at,p.updated_at,
 case when p.is_active then 'active' when exists(select 1 from private.admin_operations o where o.target=p.id and o.command='deactivate' and o.status='succeeded') then 'deactivated' when i.state in ('cancelled','failed','reconciliation') then i.state
 when i.state<>'accepted' and i.expires_at<=now() then 'expired' when i.state is not null then i.state else 'inactive' end state,
 i.id invitation_id,i.updated_at invitation_revision from public.profiles p left join private.admin_usernames n on n.auth_user_id=p.auth_user_id left join private.admin_invitations i on i.auth_user_id=p.auth_user_id
 union all
 select i.id,null::text username,false,i.created_at,i.updated_at,case when i.state in ('cancelled','failed','reconciliation') then i.state when i.expires_at<=now() then 'expired' else i.state end,i.id,i.updated_at
 from private.admin_invitations i where operator and not exists(select 1 from public.profiles p where p.auth_user_id=i.auth_user_id)
 ) select count(*) into total from accounts where strpos(lower(coalesce(username,'')),lower(btrim(p_search)))>0 and (p_status='' or state=p_status or (p_status='group:invited' and state in ('pending','provider_accepted','accepted')) or (p_status='group:inactive' and state in ('inactive','deactivated','cancelled','expired','failed','reconciliation')));
 safe_page=least(p_page,greatest(1,ceil(total::numeric/p_size)::integer));
 with accounts as (
 select p.id,n.username,p.is_active,p.created_at,p.updated_at,
 case when p.is_active then 'active' when exists(select 1 from private.admin_operations o where o.target=p.id and o.command='deactivate' and o.status='succeeded') then 'deactivated' when i.state in ('cancelled','failed','reconciliation') then i.state
 when i.state<>'accepted' and i.expires_at<=now() then 'expired' when i.state is not null then i.state else 'inactive' end state,
 i.id invitation_id,i.updated_at invitation_revision from public.profiles p left join private.admin_usernames n on n.auth_user_id=p.auth_user_id left join private.admin_invitations i on i.auth_user_id=p.auth_user_id
 union all
 select i.id,null::text username,false,i.created_at,i.updated_at,case when i.state in ('cancelled','failed','reconciliation') then i.state when i.expires_at<=now() then 'expired' else i.state end,i.id,i.updated_at
 from private.admin_invitations i where operator and not exists(select 1 from public.profiles p where p.auth_user_id=i.auth_user_id)
 ) select coalesce(jsonb_agg(to_jsonb(rows)||jsonb_build_object('display_name',coalesce(rows.username,'Username not set · '||left(rows.id::text,8)),'last_operation',case when operator then
 (select o.status from private.admin_operations o where o.target=rows.id or o.target=rows.invitation_id order by o.created_at desc,o.id limit 1) else null end)),'[]'::jsonb) into result from
 (select * from accounts where strpos(lower(coalesce(username,'')),lower(btrim(p_search)))>0 and (p_status='' or state=p_status or (p_status='group:invited' and state in ('pending','provider_accepted','accepted')) or (p_status='group:inactive' and state in ('inactive','deactivated','cancelled','expired','failed','reconciliation'))) order by created_at desc,id offset(safe_page-1)*p_size limit p_size) rows;
 return jsonb_build_object('rows',result,'total',total,'page',safe_page,'operator',operator);
end;$$;
-- Keep the caller's sidebar identity consistent with the account table.
create or replace function public.get_my_admin_profile() returns text language sql stable security definer set search_path='' as $$
 select coalesce(n.username,'Username not set') from public.profiles p
 left join private.admin_usernames n on n.auth_user_id=p.auth_user_id
 where p.auth_user_id=auth.uid() and p.is_active;
$$;
commit;
