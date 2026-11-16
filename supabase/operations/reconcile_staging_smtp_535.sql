-- PROPOSAL ONLY: separate PM approval required before remote execution.
-- Target ONLY afzxkbamwjmrvnhgfozs through an explicitly pinned CLI invocation.
-- Does not send mail, create identities, activate profiles or authorize another send.
begin;
do $repair$
declare
 inv private.admin_invitations;
 op private.admin_operations;
 actor_profile uuid;
begin
 lock table public.profiles in share row exclusive mode;
 select * into inv from private.admin_invitations
 where id='92b6303b-f2f7-495c-9d42-0f950a395fa6' for update;
 if not found or inv.state<>'reconciliation' or inv.auth_user_id is not null
  or inv.updated_at<>'2026-11-15 12:49:55.586355+00'::timestamptz then
  raise exception 'Invitation checkpoint changed; inspect before repair';
 end if;
 select * into op from private.admin_operations
 where id='d5a8e5ee-8181-443f-b111-3de70fb8012b' for update;
 if not found or op.command<>'reissue' or op.status<>'reconciliation'
  or op.target<>inv.id or op.actor<>'50f6fdc2-2ee2-49cd-9eb0-9be00b9d1d4f'::uuid
  or op.updated_at<>'2026-11-15 12:49:55.586715+00'::timestamptz then
  raise exception 'Operation checkpoint changed; inspect before repair';
 end if;
 select p.id into actor_profile from private.system_operator s
 join public.profiles p on p.auth_user_id=s.auth_user_id
 where s.auth_user_id=op.actor and p.is_active;
 if actor_profile is null then raise exception 'Active designated operator required';end if;
 if exists(select 1 from auth.users where lower(email)=inv.email)
  or (select count(*) from private.admin_operations where target=inv.id and status in ('pending','reconciliation'))<>1
  or exists(select 1 from private.admin_operations where id='991539d2-a557-4d73-92c1-9b7bef861be3')
  or (select count(*) from public.audit_logs where entity_id=op.id and action='users.operation')<>2
  or not exists(select 1 from private.admin_operations where id=inv.id and command='invite' and status='failed') then
  raise exception 'Identity or operation evidence changed; inspect before repair';
 end if;
 update private.admin_operations set status='failed',provider_error_code='provider_rejected',updated_at=clock_timestamp()
 where id=op.id;
 update private.admin_invitations set state='failed',updated_at=clock_timestamp() where id=inv.id;
 insert into public.audit_logs(actor_profile_id,actor_kind,action,entity_type,entity_id,reason,change_details)
 values(actor_profile,'administrator','users.operation','user_management',op.id,
  'Staging reconciliation: SMTP AUTH 535 rejection and no provider identity',
  jsonb_build_object('command','reconcile','outcome','failed','prior_outcome','reconciliation',
   'invitation_id',inv.id,'evidence','smtp_auth_535_identity_absent'));
end;
$repair$;
commit;
