begin read only;
select set_config('request.jwt.claim.sub',(select auth_user_id::text from public.profiles where is_active limit 1),true) is not null as administrator_claim_available;
set local role authenticated;
select jsonb_build_object('dashboard_loaded',d is not null,'latest_sunday_contract',d ? 'latestSunday','giving_months',jsonb_array_length(d->'givingTrend'),'recent_members',jsonb_array_length(d->'recentMembers'),'member_status_contract',not exists(select 1 from jsonb_array_elements(d->'recentMembers')m where not(m ? 'status'))) as verification from (select public.church_dashboard()d)s;
rollback;
