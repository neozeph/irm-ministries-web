begin;
create table private.admin_usernames (
  auth_user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check(username ~ '^[a-z][a-z0-9._-]{2,29}$')
);
create table private.username_login_limits (
  key text primary key,
  started_at timestamptz not null default clock_timestamp(),
  attempts integer not null default 1
);
revoke all on private.admin_usernames,private.username_login_limits from public,anon,authenticated;

create function public.set_my_admin_username(p_username text) returns text
language plpgsql security definer set search_path='' as $$
declare chosen text=lower(btrim(p_username)); existing text;
begin
  if auth.uid() is null or not exists(select 1 from auth.users where id=auth.uid() and email_confirmed_at is not null)
    or not (private.is_active_admin() or exists(select 1 from private.admin_invitations where auth_user_id=auth.uid() and state='accepted')) then
    raise exception 'Approved administrator or accepted invitation required';
  end if;
  if chosen is null or chosen !~ '^[a-z][a-z0-9._-]{2,29}$' then raise exception 'Invalid username'; end if;
  select username into existing from private.admin_usernames where auth_user_id=auth.uid();
  if existing=chosen then return chosen; end if;
  if existing is not null then raise exception 'Username already chosen'; end if;
  insert into private.admin_usernames(auth_user_id,username)values(auth.uid(),chosen);
  perform private.log_user_operation(auth.uid(),gen_random_uuid(),'username.chosen','succeeded');
  return chosen;
end $$;
revoke all on function public.set_my_admin_username(text) from public,anon;
grant execute on function public.set_my_admin_username(text) to authenticated;

-- Service-only lookup. The public login endpoint never returns a resolved email.
-- Count every attempt, including unknown names, before checking credentials.
create function public.resolve_admin_username_login(p_username text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare chosen text=lower(btrim(p_username)); n integer; bucket text; email text;
begin
  if chosen is null or chosen !~ '^[a-z][a-z0-9._-]{2,29}$' then return jsonb_build_object('allowed',false); end if;
  delete from private.username_login_limits where started_at<clock_timestamp()-interval '1 day';
  foreach bucket in array array['global','user:'||chosen] loop
    insert into private.username_login_limits(key)values(bucket)
    on conflict(key) do update set
      attempts=case when private.username_login_limits.started_at<clock_timestamp()-interval '1 minute' then 1 else private.username_login_limits.attempts+1 end,
      started_at=case when private.username_login_limits.started_at<clock_timestamp()-interval '1 minute' then clock_timestamp() else private.username_login_limits.started_at end
    returning attempts into n;
    -- ponytail: five attempts/minute globally protect shared Auth egress.
    -- Use supported, trusted client-IP forwarding before increasing capacity.
    if n>(case when bucket='global' then 5 else 3 end) then return jsonb_build_object('allowed',false); end if;
  end loop;
  select u.email into email from private.admin_usernames n
    join auth.users u on u.id=n.auth_user_id join public.profiles p on p.auth_user_id=u.id
    where n.username=chosen and p.is_active and u.email_confirmed_at is not null;
  return jsonb_build_object('allowed',true,'email',email);
end $$;
revoke all on function public.resolve_admin_username_login(text) from public,anon,authenticated;
grant execute on function public.resolve_admin_username_login(text) to service_role;
commit;
