begin;
create function public.download_church_backup() returns jsonb language plpgsql security definer set search_path='' as $$
declare payload jsonb;
begin
 if not private.is_active_admin() then raise exception 'Active administrator required';end if;
 select jsonb_build_object('format','irm-church-backup','version',1,'exportedAt',clock_timestamp(),'church',(select to_jsonb(c) from public.church_settings c),'groups',(select jsonb_agg(to_jsonb(c) order by code) from public.member_categories c),'members',coalesce((select jsonb_agg(to_jsonb(m) order by id) from public.members m),'[]'::jsonb),'services',coalesce((select jsonb_agg(to_jsonb(s) order by id) from public.services s),'[]'::jsonb),'attendance',coalesce((select jsonb_agg(to_jsonb(a) order by id) from public.service_attendance a),'[]'::jsonb),'giving',coalesce((select jsonb_agg(to_jsonb(g) order by id) from public.giving_records g),'[]'::jsonb)) into payload;
 perform private.validate_backup_shape(payload);
 perform private.log_admin_operation('data.backup','data',jsonb_build_object('version',1));return payload;
end;$$;

-- Backup v1 uses canonical JSON field types, ISO calendar dates and RFC3339
-- timestamps with a mandatory timezone and at most six fractional digits.
create function private.validate_backup_date(p_value jsonb,p_field text,p_timestamp boolean default true)
returns void language plpgsql immutable set search_path='' as $$
declare value text; d date; stamp timestamptz;
begin
 if jsonb_typeof(p_value) is distinct from 'string' then raise exception 'invalid';end if;
 value=p_value#>>'{}';
 if p_timestamp then
   if value !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T([01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9](\.[0-9]{1,6})?(Z|[+-]((0[0-9]|1[0-3]):[0-5][0-9]|14:00))$' then raise exception 'invalid';end if;
 else if value !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then raise exception 'invalid';end if;end if;
 d=left(value,10)::date;
 if not isfinite(d) or to_char(d,'YYYY-MM-DD')<>left(value,10) then raise exception 'invalid';end if;
 if p_timestamp then stamp=value::timestamptz;if not isfinite(stamp)then raise exception 'invalid';end if;end if;
exception when others then
 raise exception using errcode='22023',message='Invalid backup field '||p_field;
end;$$;
revoke all on function private.validate_backup_date(jsonb,text,boolean) from public,anon,authenticated;

create function private.validate_backup_shape(p_payload jsonb)
returns void language plpgsql immutable set search_path='' as $$
declare section text;allowed text[];row_json jsonb;field text;kind text;location text;idx bigint;raw_amount text;
begin
 if jsonb_typeof(p_payload) is distinct from 'object' then raise exception using errcode='22023',message='Invalid backup field root';end if;
 if jsonb_typeof(p_payload->'format') is distinct from 'string' or p_payload->>'format' is distinct from 'irm-church-backup' then raise exception using errcode='22023',message='Invalid backup field format';end if;
 if jsonb_typeof(p_payload->'version') is distinct from 'number' or p_payload->'version' is distinct from '1'::jsonb then raise exception using errcode='22023',message='Invalid backup field version';end if;
 perform private.validate_backup_date(p_payload->'exportedAt','exportedAt');
 if octet_length(p_payload::text)>20971520 then raise exception using errcode='22023',message='Invalid backup field size';end if;
 foreach section in array array['church','groups','members','services','attendance','giving']loop
 if section='church' then
  if jsonb_typeof(p_payload->section) is distinct from 'object' then raise exception using errcode='22023',message='Invalid backup field church';end if;
 else
  if jsonb_typeof(p_payload->section) is distinct from 'array' then raise exception using errcode='22023',message='Invalid backup field '||section;end if;
  if jsonb_array_length(p_payload->section)>50000 then raise exception using errcode='22023',message='Invalid backup field '||section||'.size';end if;
 end if;
 allowed=case section when 'church' then array['id','church_name','pastor','address','updated_at'] when 'groups' then array['code','display_name'] when 'members' then array['id','full_name','category_code','status','contact_number','address','added_on','created_at','updated_at'] when 'services' then array['id','service_date','service_time','created_at'] when 'attendance' then array['id','service_id','member_id','is_present','created_at','updated_at'] else array['id','service_id','giving_date','member_id','giving_type','giving_method','amount','created_at','updated_at']end;
 for row_json,idx in select value,ordinality from jsonb_array_elements(case when section='church' then jsonb_build_array(p_payload->section)else p_payload->section end)with ordinality loop
  location=section||case when section='church'then '' else '['||idx||']'end;
  if jsonb_typeof(row_json) is distinct from 'object' then raise exception using errcode='22023',message='Invalid backup field '||location;end if;
  if row_json-allowed<>'{}'::jsonb then raise exception using errcode='22023',message='Invalid backup field '||location||'.fields';end if;
  foreach field in array allowed loop
   kind=jsonb_typeof(row_json->field);
   if kind is null then raise exception using errcode='22023',message='Invalid backup field '||location||'.'||field;end if;
   if kind='null' and((section='members'and field in ('contact_number','address'))or(section='giving'and field in ('service_id','member_id','giving_method')))then continue;end if;
   if field='amount' then
    -- Check the original JSON number BEFORE numeric(12,2) can round it.
    raw_amount=row_json->>field;
    if kind<>'number' or raw_amount !~ '^(0|[1-9][0-9]{0,9})(\.[0-9]{1,2})?$' then raise exception using errcode='22023',message='Invalid backup field '||location||'.amount';end if;
    if raw_amount::numeric<=0 or raw_amount::numeric>=10000000000 then raise exception using errcode='22023',message='Invalid backup field '||location||'.amount';end if;
   elsif field='is_present' or(section='church'and field='id')then
    if kind<>'boolean' then raise exception using errcode='22023',message='Invalid backup field '||location||'.'||field;end if;
   else
    if kind<>'string' then raise exception using errcode='22023',message='Invalid backup field '||location||'.'||field;end if;
    -- Match the HH:MM:SS emitted by to_jsonb(services); reject aliases before casts.
    if field='service_time' then
     if row_json->>field !~ '^([01][0-9]|2[0-3]):[0-5][0-9]:00$' then raise exception using errcode='22023',message='Invalid backup field '||location||'.'||field;end if;
    elsif field in ('created_at','updated_at')then perform private.validate_backup_date(row_json->field,location||'.'||field);
    elsif field in ('added_on','service_date','giving_date')then perform private.validate_backup_date(row_json->field,location||'.'||field,false);
    elsif field in ('id','member_id','service_id')then
     if row_json->>field !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then raise exception using errcode='22023',message='Invalid backup field '||location||'.'||field;end if;
    end if;
   end if;
  end loop;
 end loop;
 end loop;
end;$$;
revoke all on function private.validate_backup_shape(jsonb) from public,anon,authenticated;

create function public.preview_church_restore(p_payload jsonb) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare key text;table_name text;counts jsonb='{}';n bigint;conflicts bigint;row_json jsonb;normalized jsonb;existing jsonb;allowed text[];id_value uuid;seen uuid[];profile public.church_settings;
begin
 if not private.is_active_admin() then raise exception 'Active administrator required';end if;
 perform private.validate_backup_shape(p_payload);
 if p_payload->>'format'<>'irm-church-backup' or p_payload->>'version'<>'1' or p_payload->>'exportedAt' is null or jsonb_typeof(p_payload->'church') is distinct from 'object' then raise exception 'Unsupported backup';end if;
 if exists(select 1 from jsonb_object_keys(p_payload) k where k not in ('format','version','exportedAt','church','groups','members','services','attendance','giving')) then raise exception 'Unknown backup fields';end if;
 if jsonb_typeof(p_payload->'groups') is distinct from 'array' or jsonb_array_length(p_payload->'groups')<>5 or (select jsonb_agg(x order by x->>'code') from jsonb_array_elements(p_payload->'groups')x) is distinct from (select jsonb_agg(to_jsonb(c) order by code) from public.member_categories c) then raise exception 'Unsupported groups';end if;
 profile=jsonb_populate_record(null::public.church_settings,p_payload->'church');
 if profile.id is distinct from true or nullif(trim(profile.church_name),'') is null or char_length(profile.church_name)>150 or profile.pastor is null or char_length(profile.pastor)>150 or nullif(trim(profile.address),'') is null or char_length(profile.address)>500 or profile.updated_at is null or (p_payload->'church')-array['id','church_name','pastor','address','updated_at'] <> '{}'::jsonb then raise exception 'Invalid church profile';end if;
 foreach key in array array['members','services','attendance','giving'] loop
 if jsonb_typeof(p_payload->key) is distinct from 'array' or jsonb_array_length(p_payload->key)>50000 then raise exception 'Invalid backup records';end if;
 table_name=case key when 'attendance' then 'service_attendance' when 'giving' then 'giving_records' else key end;
 allowed=case key when 'members' then array['id','full_name','category_code','status','contact_number','address','added_on','created_at','updated_at'] when 'services' then array['id','service_date','service_time','created_at'] when 'attendance' then array['id','service_id','member_id','is_present','created_at','updated_at'] else array['id','service_id','giving_date','member_id','giving_type','giving_method','amount','created_at','updated_at'] end;
 seen='{}';n=0;conflicts=0;
 for row_json in select value from jsonb_array_elements(p_payload->key) loop
 if jsonb_typeof(row_json)<>'object' or row_json-allowed<>'{}'::jsonb then raise exception 'Invalid record fields';end if;
 id_value=(row_json->>'id')::uuid;
 if id_value is null or id_value=any(seen) then raise exception 'Missing or duplicate identity';end if;seen=array_append(seen,id_value);
 execute format('select to_jsonb(r) from jsonb_populate_record(null::public.%I,$1) r',table_name) into normalized using row_json;
 if normalized->>'created_at' is null or not isfinite((normalized->>'created_at')::timestamptz) or (key<>'services' and(normalized->>'updated_at' is null or not isfinite((normalized->>'updated_at')::timestamptz))) then raise exception 'Missing or invalid timestamps';end if;
 execute format('select to_jsonb(r) from public.%I r where id=$1',table_name) into existing using id_value;
 if existing is not null and existing is distinct from normalized then conflicts=conflicts+1;end if;
 if key='members' then
 if nullif(trim(normalized->>'full_name'),'') is null or char_length(normalized->>'full_name') not between 2 and 100 or normalized->>'full_name'<>trim(normalized->>'full_name') or normalized->>'category_code' is null or normalized->>'category_code' not in ('Kalalakihan','Kababaihan','YMO','YWAP','Kidz') or normalized->>'status' is null or normalized->>'status' not in ('active','inactive','archived','visitor') or (normalized->>'added_on')::date is null or not isfinite((normalized->>'added_on')::date) or (normalized->>'added_on')::date>(now() at time zone 'Asia/Manila')::date or char_length(normalized->>'address')>500 or (normalized->>'contact_number' is not null and normalized->>'contact_number' !~ '^09[0-9]{9}$' and existing is null) then raise exception 'Invalid member';end if;
 elsif key='services' then
 if (normalized->>'service_date')::date is null or not isfinite((normalized->>'service_date')::date) or (normalized->>'service_time')::time is null or (normalized->>'service_time')::time>='24:00'::time or extract(second from(normalized->>'service_time')::time)<>0 then raise exception 'Invalid service';end if;
 if exists(select 1 from public.services s where s.id<>id_value and s.service_date=(normalized->>'service_date')::date and s.service_time=(normalized->>'service_time')::time) then conflicts=conflicts+1;end if;
 elsif key='attendance' then
 if normalized->>'is_present' is null then raise exception 'Missing attendance status';end if;
 if exists(select 1 from public.service_attendance a where a.id<>id_value and a.service_id=(normalized->>'service_id')::uuid and a.member_id=(normalized->>'member_id')::uuid) then conflicts=conflicts+1;end if;
 else
 if (normalized->>'giving_date')::date is null or not isfinite((normalized->>'giving_date')::date) or normalized->>'giving_type' is null or normalized->>'giving_type' not in ('Tithe','Offering','Love Gift','Pledge') or (normalized->>'amount')::numeric is null or (normalized->>'amount')::numeric<=0 or(normalized->>'amount')::numeric>=10000000000 or(normalized->>'amount')::numeric<>round((normalized->>'amount')::numeric,2) or (normalized->>'giving_method' is not null and normalized->>'giving_method' not in ('Cash','GCash','Bank Transfer','Check')) then raise exception 'Invalid giving';end if;
 end if;
 if key in ('attendance','giving') then
 if key='attendance' and normalized->>'member_id' is null then raise exception 'Missing member reference';end if;
 if normalized->>'member_id' is not null and not exists(select 1 from jsonb_array_elements(p_payload->'members')m where m->>'id'=normalized->>'member_id') then raise exception 'Broken member relationship';end if;
 if key='attendance' and normalized->>'service_id' is null then raise exception 'Missing service reference';end if;
 if normalized->>'service_id' is not null and not exists(select 1 from jsonb_array_elements(p_payload->'services')s where s->>'id'=normalized->>'service_id' and(key='attendance' or (s->>'service_date')::date=(normalized->>'giving_date')::date)) then raise exception 'Broken service relationship';end if;
 end if;
 n=n+case when existing is null then 1 else 0 end;
 end loop;
 counts=counts||jsonb_build_object(key,jsonb_build_object('new',n,'existing',jsonb_array_length(p_payload->key)-n,'conflicts',conflicts));
 end loop;
 if exists(select 1 from jsonb_array_elements(p_payload->'services')s group by (s->>'service_date')::date,(s->>'service_time')::time having count(*)>1) or exists(select 1 from jsonb_array_elements(p_payload->'attendance')a group by a->>'service_id',a->>'member_id' having count(*)>1) then raise exception 'Duplicate service or attendance pair';end if;
 return counts;
end;$$;

create function public.restore_church_backup(p_payload jsonb,p_confirmation text,p_restore_profile boolean default false,p_profile_revision timestamptz default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare preview jsonb;key text;table_name text;row_json jsonb;conflicts bigint;
begin
 if not private.is_active_admin() or p_confirmation is distinct from 'RESTORE CHURCH BACKUP' then raise exception 'Restore confirmation required';end if;
 -- Lock all participating tables before revalidation; no partial merge or racing overwrites.
 lock table public.church_settings,public.members,public.services,public.service_attendance,public.giving_records in share row exclusive mode;
 preview=public.preview_church_restore(p_payload);
 select sum((value->>'conflicts')::bigint) into conflicts from jsonb_each(preview);
 if conflicts>0 then raise exception 'Backup conflicts with existing data; nothing restored';end if;
 foreach key in array array['members','services','attendance','giving'] loop
 table_name=case key when 'attendance' then 'service_attendance' when 'giving' then 'giving_records' else key end;
 for row_json in select value from jsonb_array_elements(p_payload->key) loop
 execute format('insert into public.%I select (jsonb_populate_record(null::public.%I,$1)).* on conflict(id) do nothing',table_name,table_name) using row_json;
 end loop;end loop;
 if p_restore_profile then
 update public.church_settings set church_name=p_payload->'church'->>'church_name',pastor=p_payload->'church'->>'pastor',address=p_payload->'church'->>'address',updated_at=clock_timestamp() where id and updated_at=p_profile_revision;
 if not found then raise exception 'Church profile changed; nothing restored';end if;end if;
 perform private.log_admin_operation('data.restored','data',preview);return preview;
end;$$;
create function public.erase_church_records(p_confirmation text) returns void language plpgsql security definer set search_path='' as $$
declare counts jsonb;
begin
 if not private.is_active_admin() or p_confirmation is distinct from 'ERASE CHURCH RECORDS' then raise exception 'Typed confirmation required';end if;
 lock table public.members,public.services,public.service_attendance,public.giving_records in share row exclusive mode;
 select jsonb_build_object('members',(select count(*) from public.members),'services',(select count(*) from public.services),'attendance',(select count(*) from public.service_attendance),'giving',(select count(*) from public.giving_records)) into counts;
 delete from public.giving_records;delete from public.service_attendance;delete from public.services;delete from public.members;
 perform private.log_admin_operation('data.erased','data',counts);
end;$$;
revoke all on function public.download_church_backup(),public.preview_church_restore(jsonb),public.restore_church_backup(jsonb,text,boolean,timestamptz),public.erase_church_records(text) from public,anon;
grant execute on function public.download_church_backup(),public.preview_church_restore(jsonb),public.restore_church_backup(jsonb,text,boolean,timestamptz),public.erase_church_records(text) to authenticated;
commit;
