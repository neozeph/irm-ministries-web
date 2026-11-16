-- Approved initial scope: administrator profiles, categories, members, audit.
-- No demo people or giving/attendance records are inserted.
begin;
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table public.profiles (
 id uuid primary key default gen_random_uuid(),
 auth_user_id uuid not null unique references auth.users(id) on delete restrict,
 display_name text not null check (display_name = btrim(display_name) and char_length(display_name) between 2 and 100),
 is_active boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table public.member_categories (
 code text primary key,
 display_name text not null unique,
 constraint approved_category check (code in ('Kalalakihan','Kababaihan','YMO','YWAP','Kidz'))
);
insert into public.member_categories(code,display_name) values
 ('Kalalakihan','Kalalakihan'),('Kababaihan','Kababaihan'),('YMO','YMO'),('YWAP','YWAP'),('Kidz','Kidz');
create table public.members (
 id uuid primary key default gen_random_uuid(),
 full_name text not null check (full_name = btrim(full_name) and char_length(full_name) between 2 and 100),
 category_code text not null references public.member_categories(code) on delete restrict,
 status text not null default 'active' check (status in ('active','archived')),
 added_on date not null default ((now() at time zone 'Asia/Manila')::date)
   check (added_on <= (now() at time zone 'Asia/Manila')::date),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index members_category_status_idx on public.members(category_code,status);
create index members_name_idx on public.members(lower(full_name));
create table public.audit_logs (
 id uuid primary key default gen_random_uuid(),
 occurred_at timestamptz not null default now(),
 actor_profile_id uuid references public.profiles(id) on delete restrict,
 actor_kind text not null check (actor_kind in ('administrator','operator')),
 operator_reference text,
 action text not null check (action in ('profile.created','profile.updated','member.created','member.updated')),
 entity_type text not null check (entity_type in ('profile','member')),
 entity_id uuid not null,
 operation_id uuid not null default gen_random_uuid(),
 reason text,
 change_details jsonb not null,
 check (actor_kind <> 'operator' or nullif(btrim(operator_reference),'') is not null),
 check (entity_type <> 'profile' or nullif(btrim(reason),'') is not null)
);
create index audit_logs_entity_time_idx on public.audit_logs(entity_type,entity_id,occurred_at desc);

alter table public.profiles enable row level security;
alter table public.member_categories enable row level security;
alter table public.members enable row level security;
alter table public.audit_logs enable row level security;
revoke all on public.profiles,public.member_categories,public.members,public.audit_logs from public,anon,authenticated;
grant select on public.member_categories to authenticated;
grant select,insert,update on public.members to authenticated;
-- Server operations remain explicit. Browser roles never receive profile/audit writes.
grant all on public.profiles,public.member_categories,public.members,public.audit_logs to service_role;

create function private.is_active_admin() returns boolean
language sql stable security definer set search_path = '' as $$
 select coalesce((select auth.jwt()->>'aal')='aal2',false)
 and exists(select 1 from public.profiles p where p.auth_user_id=(select auth.uid()) and p.is_active);
$$;
revoke all on function private.is_active_admin() from public,anon;
grant execute on function private.is_active_admin() to authenticated;
create policy category_read on public.member_categories for select to authenticated using ((select private.is_active_admin()));
create policy member_read on public.members for select to authenticated using ((select private.is_active_admin()));
create policy member_insert on public.members for insert to authenticated with check ((select private.is_active_admin()));
create policy member_update on public.members for update to authenticated using ((select private.is_active_admin())) with check ((select private.is_active_admin()));

-- Narrow self-status exception supports MFA enrollment/denial screens at aal1.
create function public.get_admin_access() returns table(profile_id uuid,is_active boolean)
language sql stable security definer set search_path = '' as $$
 select p.id,p.is_active from public.profiles p where p.auth_user_id=(select auth.uid());
$$;
revoke all on function public.get_admin_access() from public,anon;
grant execute on function public.get_admin_access() to authenticated;

create function private.before_record_update() returns trigger
language plpgsql set search_path = '' as $$
begin
 if new.id is distinct from old.id or new.created_at is distinct from old.created_at then
   raise exception 'Record identity and creation time cannot change';
 end if;
 if tg_table_name='profiles' and (to_jsonb(new)->'auth_user_id') is distinct from (to_jsonb(old)->'auth_user_id') then
   raise exception 'Auth identity cannot change';
 end if;
 new.updated_at=clock_timestamp(); return new;
end;
$$;
create trigger members_before_update before update on public.members for each row execute function private.before_record_update();
create trigger profiles_before_update before update on public.profiles for each row execute function private.before_record_update();

create function private.audit_record_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
 actor uuid; kind text; entity text; verb text; reason text;
begin
 select id into actor from public.profiles where auth_user_id=auth.uid() and is_active;
 kind=case when actor is null then 'operator' else 'administrator' end;
 entity=case when tg_table_name='profiles' then 'profile' else 'member' end;
 verb=case when tg_op='INSERT' then 'created' else 'updated' end;
 reason=nullif(btrim(current_setting('app.audit_reason',true)),'');
 if entity='profile' and reason is null then raise exception 'Profile changes require an operator audit reason';end if;
 insert into public.audit_logs(actor_profile_id,actor_kind,operator_reference,action,entity_type,entity_id,reason,change_details)
 values(actor,kind,case when actor is null then session_user::text else null end,entity||'.'||verb,entity,new.id,reason,
 jsonb_build_object('before',case when tg_op='UPDATE' then to_jsonb(old)-'updated_at' else null end,'after',to_jsonb(new)-'updated_at'));
 return new;
end;
$$;
create trigger members_audit after insert or update on public.members for each row execute function private.audit_record_change();
create trigger profiles_audit after insert or update on public.profiles for each row execute function private.audit_record_change();

create function private.reject_audit_change() returns trigger
language plpgsql set search_path = '' as $$begin raise exception 'Audit records are append-only';end;$$;
create trigger audit_append_only before update or delete or truncate on public.audit_logs for each statement execute function private.reject_audit_change();
revoke all on all functions in schema private from public,anon,authenticated;
grant execute on function private.is_active_admin() to authenticated;
commit;
