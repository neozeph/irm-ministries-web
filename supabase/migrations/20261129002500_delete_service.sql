begin;
alter table public.audit_logs drop constraint audit_logs_action_check;
alter table public.audit_logs add constraint audit_logs_action_check check(action in
 ('profile.created','profile.updated','member.created','member.updated','member.deleted','giving.created','giving.updated','giving.deleted','settings.updated','data.restored','data.erased','data.backup','users.operation','service.deleted'));
alter table public.audit_logs drop constraint audit_logs_entity_type_check;
alter table public.audit_logs add constraint audit_logs_entity_type_check check(entity_type in ('profile','member','giving','settings','data','user_management','service'));

-- Direct table deletion remains denied. The service and its roster are removed atomically.
create function public.delete_service(p_service_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare existing public.services; actor uuid; removed_count integer;
begin
 select id into actor from public.profiles where auth_user_id=auth.uid() and is_active for share;
 if actor is null then raise exception 'Administrator access required'; end if;
 -- Prevent concurrent roster inserts from recreating attendance while deletion runs.
 select * into existing from public.services where id=p_service_id for update;
 if not found then raise exception 'Service unavailable; refresh the services list'; end if;
 if exists(select 1 from public.giving_records where service_id=p_service_id) then
  raise exception 'This service has giving records. Reassign or remove them before deleting the service.';
 end if;
 delete from public.service_attendance where service_id=p_service_id;
 get diagnostics removed_count = row_count;
 delete from public.services where id=p_service_id;
 insert into public.audit_logs(actor_profile_id,actor_kind,action,entity_type,entity_id,reason,change_details)
 values(actor,'administrator','service.deleted','service',p_service_id,'Administrator confirmed service deletion',
 jsonb_build_object('before',to_jsonb(existing),'attendance_records_deleted',removed_count,'after',null));
 return true;
end;
$$;
revoke all on function public.delete_service(uuid) from public,anon;
grant execute on function public.delete_service(uuid) to authenticated;
commit;
