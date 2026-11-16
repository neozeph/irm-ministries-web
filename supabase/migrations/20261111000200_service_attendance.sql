-- Add administrator-only service attendance. No legacy hosted tables are renamed/dropped.
begin;
create table public.services (
 id uuid primary key default gen_random_uuid(),
 service_date date not null check (isfinite(service_date)),
 service_time time without time zone not null check (service_time < time '24:00' and extract(second from service_time)=0),
 created_at timestamptz not null default now(),
 constraint services_date_time_key unique(service_date,service_time)
);
create index services_recent_idx on public.services(service_date desc,service_time desc,id);
create table public.service_attendance (
 id uuid primary key default gen_random_uuid(),
 service_id uuid not null references public.services(id) on delete restrict,
 member_id uuid not null references public.members(id) on delete restrict,
 is_present boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint service_attendance_service_member_key unique(service_id,member_id)
);
create index service_attendance_member_idx on public.service_attendance(member_id);
create index service_attendance_present_idx on public.service_attendance(service_id) where is_present;
alter table public.services enable row level security;
alter table public.service_attendance enable row level security;
revoke all on public.services,public.service_attendance from public,anon,authenticated;
grant select,insert on public.services to authenticated;
grant select,insert,update on public.service_attendance to authenticated;
grant all on public.services,public.service_attendance to service_role;
create policy services_admin_read on public.services for select to authenticated using ((select private.is_active_admin()));
create policy services_admin_create on public.services for insert to authenticated with check ((select private.is_active_admin()));
create policy attendance_admin_read on public.service_attendance for select to authenticated using ((select private.is_active_admin()));
create policy attendance_admin_insert on public.service_attendance for insert to authenticated with check ((select private.is_active_admin()));
create policy attendance_admin_update on public.service_attendance for update to authenticated using ((select private.is_active_admin())) with check ((select private.is_active_admin()));
create function private.before_attendance_update() returns trigger
language plpgsql set search_path = '' as $$
begin
 if new.id is distinct from old.id or new.service_id is distinct from old.service_id
 or new.member_id is distinct from old.member_id or new.created_at is distinct from old.created_at then
   raise exception 'Attendance identity cannot change';
 end if;
 new.updated_at=clock_timestamp(); return new;
end;
$$;
revoke all on function private.before_attendance_update() from public,anon,authenticated;
create trigger service_attendance_before_update before update on public.service_attendance for each row execute function private.before_attendance_update();
commit;
