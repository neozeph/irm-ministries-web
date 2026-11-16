begin;
-- Presentation only: do not change Auth or the existing access-verification RPC.
create function public.get_my_admin_profile() returns text language sql stable security definer set search_path='' as $$
 select p.display_name from public.profiles p where p.auth_user_id=auth.uid() and p.is_active;
$$;
revoke all on function public.get_my_admin_profile() from public,anon;
grant execute on function public.get_my_admin_profile() to authenticated;

-- Normalize compatible historical contacts; retain all other historical values.
update public.members set contact_number=regexp_replace(contact_number,'[[:space:]()-]','','g')
where contact_number ~ '^[0-9[:space:]()-]+$' and regexp_replace(contact_number,'[[:space:]()-]','','g') ~ '^09[0-9]{9}$'
and contact_number <> regexp_replace(contact_number,'[[:space:]()-]','','g');
create function private.validate_mobile_change() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='UPDATE' and new.contact_number is not distinct from old.contact_number then return new; end if;
 if new.contact_number is not null then
   new.contact_number=nullif(regexp_replace(new.contact_number,'[[:space:]()-]','','g'),'');
   if new.contact_number is not null and new.contact_number !~ '^09[0-9]{9}$' then raise exception 'Invalid Philippine mobile number'; end if;
 end if;
 return new;
end;$$;
revoke all on function private.validate_mobile_change() from public,anon,authenticated;
create trigger members_validate_mobile before insert or update of contact_number on public.members for each row execute function private.validate_mobile_change();

create table public.giving_records(
 id uuid primary key,
 service_id uuid references public.services(id) on delete restrict,
 giving_date date not null check(isfinite(giving_date)),
 member_id uuid references public.members(id) on delete restrict,
 giving_type text not null check(giving_type in ('Tithe','Offering','Love Gift','Pledge')),
 amount numeric(12,2) not null check(amount>0 and amount<10000000000),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index giving_date_order on public.giving_records(giving_date desc,created_at desc,id);
create index giving_member on public.giving_records(member_id);
create index giving_service on public.giving_records(service_id);
alter table public.giving_records enable row level security;
revoke all on public.giving_records from public,anon,authenticated;
grant select on public.giving_records to authenticated;
grant all on public.giving_records to service_role;
create policy giving_admin_read on public.giving_records for select to authenticated using((select private.is_active_admin()));

create function private.validate_giving() returns trigger language plpgsql set search_path='' as $$
declare reference_date date;
begin
 if new.service_id is not null then
   select service_date into reference_date from public.services where id=new.service_id;
   if reference_date is null or reference_date<>new.giving_date then raise exception 'Giving date must match the selected service'; end if;
 end if;
 if tg_op='UPDATE' then
   if new.id<>old.id or new.created_at<>old.created_at then raise exception 'Receipt identity cannot change'; end if;
   new.updated_at=clock_timestamp();
 end if;
 return new;
end;$$;
revoke all on function private.validate_giving() from public,anon,authenticated;
create trigger giving_validate before insert or update on public.giving_records for each row execute function private.validate_giving();

alter table public.audit_logs drop constraint audit_logs_action_check;
alter table public.audit_logs drop constraint audit_logs_entity_type_check;
alter table public.audit_logs add constraint audit_logs_entity_type_check check(entity_type in ('profile','member','giving'));
alter table public.audit_logs add constraint audit_logs_action_check check(action in ('profile.created','profile.updated','member.created','member.updated','member.deleted','giving.created','giving.updated','giving.deleted'));
create function private.audit_giving() returns trigger language plpgsql security definer set search_path='' as $$
declare actor uuid; before_row jsonb; after_row jsonb; receipt uuid;
begin
 select id into actor from public.profiles where auth_user_id=auth.uid() and is_active;
 if actor is null then raise exception 'Active administrator required'; end if;
 if tg_op<>'INSERT' then before_row=to_jsonb(old);receipt=old.id;end if;
 if tg_op<>'DELETE' then after_row=to_jsonb(new);receipt=new.id;end if;
 insert into public.audit_logs(actor_profile_id,actor_kind,action,entity_type,entity_id,reason,change_details)
 values(actor,'administrator',case tg_op when 'INSERT' then 'giving.created' when 'UPDATE' then 'giving.updated' else 'giving.deleted' end,'giving',receipt,'Administrator confirmed receipt operation',jsonb_build_object('before',before_row,'after',after_row));
 return null;
end;$$;
revoke all on function private.audit_giving() from public,anon,authenticated;
create trigger giving_audit after insert or update or delete on public.giving_records for each row execute function private.audit_giving();

create function public.save_giving(p_id uuid,p_expected_updated_at timestamptz default null,p_service_id uuid default null,p_giving_date date default null,p_member_id uuid default null,p_giving_type text default null,p_amount numeric default null)
returns public.giving_records language plpgsql security definer set search_path='' as $$
declare receipt public.giving_records;
begin
 if not private.is_active_admin() then raise exception 'Active administrator required';end if;
 if p_amount is null or p_amount<=0 or p_amount>=10000000000 or p_amount<>round(p_amount,2) then raise exception 'Invalid amount';end if;
 if p_expected_updated_at is null then
   insert into public.giving_records(id,service_id,giving_date,member_id,giving_type,amount) values(p_id,p_service_id,p_giving_date,p_member_id,p_giving_type,p_amount)
   on conflict(id) do nothing returning * into receipt;
   if receipt.id is null then
     select * into receipt from public.giving_records where id=p_id;
     if receipt.service_id is distinct from p_service_id or receipt.giving_date is distinct from p_giving_date or receipt.member_id is distinct from p_member_id or receipt.giving_type is distinct from p_giving_type or receipt.amount is distinct from p_amount then raise exception 'Receipt changed; reload';end if;
   end if;
 else
   update public.giving_records set service_id=p_service_id,giving_date=p_giving_date,member_id=p_member_id,giving_type=p_giving_type,amount=p_amount where id=p_id and updated_at=p_expected_updated_at returning * into receipt;
   if receipt.id is null then raise exception 'Receipt changed or unavailable; reload';end if;
 end if;
 return receipt;
end;$$;
create function public.delete_giving(p_id uuid,p_expected_updated_at timestamptz) returns void language plpgsql security definer set search_path='' as $$
begin
 if not private.is_active_admin() then raise exception 'Active administrator required';end if;
 delete from public.giving_records where id=p_id and updated_at=p_expected_updated_at;
 if not found then raise exception 'Receipt changed or unavailable; reload';end if;
end;$$;
create function public.list_giving(p_search text default '',p_from date default null,p_to date default null,p_page integer default 1,p_size integer default 10)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb; totals jsonb; records_count bigint; safe_page integer;
begin
 if not private.is_active_admin() then raise exception 'Active administrator required';end if;
 if p_size is null or p_size<1 or p_size>100 or p_page is null or p_page<1 or (p_from is not null and p_to is not null and p_from>p_to) then raise exception 'Invalid filters';end if;
 select jsonb_build_object('total',coalesce(sum(amount),0),'tithe',coalesce(sum(amount) filter(where giving_type='Tithe'),0),'offering',coalesce(sum(amount) filter(where giving_type='Offering'),0),'loveGift',coalesce(sum(amount) filter(where giving_type='Love Gift'),0)) into totals from public.giving_records where (p_from is null or giving_date>=p_from) and(p_to is null or giving_date<=p_to);
 select count(*) into records_count from public.giving_records g left join public.members m on m.id=g.member_id where (p_from is null or g.giving_date>=p_from) and(p_to is null or g.giving_date<=p_to) and strpos(lower(coalesce(m.full_name,'Anonymous')),lower(trim(coalesce(p_search,''))))>0;
 safe_page=least(p_page,greatest(1,ceil(records_count::numeric/p_size)::integer));
 select coalesce(jsonb_agg(to_jsonb(rows)),'[]'::jsonb) into result from (
 select g.*,coalesce(m.full_name,'Anonymous') giver_name from public.giving_records g left join public.members m on m.id=g.member_id
 where(p_from is null or g.giving_date>=p_from) and(p_to is null or g.giving_date<=p_to) and strpos(lower(coalesce(m.full_name,'Anonymous')),lower(trim(coalesce(p_search,''))))>0
 order by g.giving_date desc,g.created_at desc,g.id offset (safe_page-1)*p_size limit p_size) rows;
 return jsonb_build_object('rows',result,'total',records_count,'page',safe_page,'summary',totals);
end;$$;
-- Bounded selectors: never load all members or attendance merely to fill Giving inputs.
create function public.giving_options(p_kind text,p_search text default '') returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if not private.is_active_admin() then raise exception 'Active administrator required';end if;
 if p_kind='member' then
 select coalesce(jsonb_agg(to_jsonb(rows)),'[]'::jsonb) into result from(select id,full_name as label from public.members where strpos(lower(full_name),lower(trim(coalesce(p_search,''))))>0 order by full_name,id limit 50) rows;
 elsif p_kind='service' then
 select coalesce(jsonb_agg(to_jsonb(rows)),'[]'::jsonb) into result from(select id,service_date::text||' · '||to_char(service_time,'HH24:MI') as label,service_date as date from public.services where strpos(service_date::text,trim(coalesce(p_search,'')))>0 order by service_date desc,service_time desc,id limit 50) rows;
 else raise exception 'Invalid selector';end if;
 return result;
end;$$;
revoke all on function public.save_giving(uuid,timestamptz,uuid,date,uuid,text,numeric),public.delete_giving(uuid,timestamptz),public.list_giving(text,date,date,integer,integer),public.giving_options(text,text) from public,anon;
grant execute on function public.save_giving(uuid,timestamptz,uuid,date,uuid,text,numeric),public.delete_giving(uuid,timestamptz),public.list_giving(text,date,date,integer,integer),public.giving_options(text,text) to authenticated;
commit;
