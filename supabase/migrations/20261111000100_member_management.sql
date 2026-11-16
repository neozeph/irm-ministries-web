-- Additive member fields and owner-approved statuses. Existing identities stay intact.
begin;
alter table public.members add column contact_number text,
                          add column address text;
alter table public.members add constraint members_contact_number_check check
 (contact_number is null or (char_length(contact_number) <= 40 and contact_number ~ '^[0-9+(). /-]*$')),
 add constraint members_address_check check (address is null or char_length(address) <= 500);
alter table public.members drop constraint members_status_check;
alter table public.members add constraint members_status_check check (status in ('active','inactive','archived','visitor'));
alter table public.audit_logs drop constraint audit_logs_action_check;
alter table public.audit_logs add constraint audit_logs_action_check check (action in ('profile.created','profile.updated','member.created','member.updated','member.deleted'));

-- Keep direct DELETE denied. Only this narrowly scoped operation can remove a member.
create function public.delete_member(p_member_id uuid, p_expected_updated_at timestamptz)
returns void language plpgsql security definer set search_path = '' as $$
declare existing public.members; actor uuid;
begin
 if not private.is_active_admin() then raise exception 'Administrator access required'; end if;
 select * into existing from public.members where id=p_member_id for update;
 if not found or p_expected_updated_at is null or existing.updated_at <> p_expected_updated_at then
   raise exception 'Member changed or unavailable; reload before deleting';
 end if;
 select id into actor from public.profiles where auth_user_id=auth.uid() and is_active;
 delete from public.members where id=p_member_id;
 insert into public.audit_logs(actor_profile_id,actor_kind,action,entity_type,entity_id,reason,change_details)
 values(actor,'administrator','member.deleted','member',p_member_id,'Administrator confirmed member deletion',
 jsonb_build_object('before',to_jsonb(existing)-'contact_number'-'address','after',null));
end;
$$;
revoke all on function public.delete_member(uuid,timestamptz) from public,anon;
grant execute on function public.delete_member(uuid,timestamptz) to authenticated;
commit;
