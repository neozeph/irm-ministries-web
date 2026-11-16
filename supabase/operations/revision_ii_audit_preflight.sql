-- Preparation artifact only: do not execute against any remote project as part
-- of this task. A separately authorized operator must confirm the target first.
-- Expected result: ZERO rows. Any returned row blocks migration 005 approval.
-- Do not delete, rewrite or truncate audit history to make this query pass.
-- Lists identities/event names only; deliberately excludes audit payload/PII.
begin read only;
with proposed as (
  select
    array[
      'profile.created', 'profile.updated',
      'member.created', 'member.updated', 'member.deleted',
      'giving.created', 'giving.updated', 'giving.deleted',
      'settings.updated', 'data.restored', 'data.erased', 'data.backup'
    ]::text[] as actions,
    array['profile', 'member', 'giving', 'settings', 'data']::text[] as entities
)
select a.id, a.action, a.entity_type,
       (a.action is null or not (a.action = any(p.actions))) as unsupported_action,
       (a.entity_type is null or not (a.entity_type = any(p.entities))) as unsupported_entity_type
from public.audit_logs a cross join proposed p
where a.action is null or not (a.action = any(p.actions))
   or a.entity_type is null or not (a.entity_type = any(p.entities))
order by a.id;
commit;
