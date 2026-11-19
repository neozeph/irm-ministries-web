-- Stable save errors only. Preserve validation, idempotency, revision checks, audit and grants.
-- PT409 is PostgREST's explicit HTTP-409 SQLSTATE; unknown failures remain unconfirmed.
begin;
create or replace function public.save_giving_v2(p_id uuid,p_expected_updated_at timestamptz default null,p_service_id uuid default null,p_giving_date date default null,p_member_id uuid default null,p_giving_type text default null,p_amount numeric default null,p_giving_method text default null)
returns public.giving_records language plpgsql security definer set search_path='' as $$
declare receipt public.giving_records;
begin
 if not private.is_active_admin() then raise exception using errcode='42501',message='Active administrator required';end if;
 if p_amount is null or p_amount<=0 or p_amount>=10000000000 or scale(p_amount)>2 then raise exception using errcode='22023',message='Invalid amount';end if;
 if p_giving_method is null or p_giving_method not in ('Cash','GCash','Bank Transfer','Check') then raise exception using errcode='22023',message='Giving method required';end if;
 if p_expected_updated_at is null then
 insert into public.giving_records(id,service_id,giving_date,member_id,giving_type,amount,giving_method)values(p_id,p_service_id,p_giving_date,p_member_id,p_giving_type,p_amount,p_giving_method) on conflict(id) do nothing returning * into receipt;
 if receipt.id is null then select * into receipt from public.giving_records where id=p_id;
 if receipt.service_id is distinct from p_service_id or receipt.giving_date is distinct from p_giving_date or receipt.member_id is distinct from p_member_id or receipt.giving_type is distinct from p_giving_type or receipt.amount is distinct from p_amount or receipt.giving_method is distinct from p_giving_method then raise exception using errcode='PT409',message='Receipt changed; reload';end if;end if;
 else update public.giving_records set service_id=p_service_id,giving_date=p_giving_date,member_id=p_member_id,giving_type=p_giving_type,amount=p_amount,giving_method=p_giving_method where id=p_id and updated_at=p_expected_updated_at returning * into receipt;
 if receipt.id is null then raise exception using errcode='PT409',message='Receipt changed or unavailable; reload';end if;end if;
 return receipt;
end;$$;
revoke all on function public.save_giving_v2(uuid,timestamptz,uuid,date,uuid,text,numeric,text) from public,anon;
grant execute on function public.save_giving_v2(uuid,timestamptz,uuid,date,uuid,text,numeric,text) to authenticated;

commit;
