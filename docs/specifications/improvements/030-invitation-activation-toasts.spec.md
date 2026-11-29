# 030: Invitation completes administrator setup

November 29, 2026. Owner approved: only the System Operator invites/deactivates administrators; a valid recipient becomes active after verified password setup; no second approval. Deactivation retains history. No permanent deletion or peer-admin authority added.

## Implementation plan

1. Keep success feedback in the existing global toast system; retain persistent uncertain-outcome errors and logout epoch suppression. Verify no success subtitle is rendered in page content.
2. Replace `confirm_admin_invitation` in a forward migration. Require a bound, nonexpired provider-accepted invitation, verified matching email and an established password. Atomically record acceptance and activate with audit reason. Preserve lock ordering, existing grants, denied states and operator-only management. Repeated acceptance must not reactivate deactivated profiles; migration itself changes no accounts.
3. Update setup completion, invitation/help copy and local email templates. Confirm RPC true means completed access; false cannot be reported as success. Retain explicit operator reactivation for previously deactivated/legacy accepted accounts.
4. Update database tests for new acceptance behavior and add idempotency/deactivation and missing-password checks. Update setup/browser fixtures and toast assertions; run appropriate SQL/UI/runtime checks.
5. Review exact staging migration plan, apply only the approved function change, compare account/business/grant baselines and record evidence. No emails or record workflows sent/run as a deployment side effect. Frontend/email publication remains separate.

## Verification and deployment

- Staging migration 20261129002400 applied after exact dry run; no pending migrations remain. No account backfill. Counts before/after: 12 profiles, 2 active admins, 14 Auth users, 12 invitations, 36 operations, 102 audit rows, 2 members, 1 service, 2 attendance records and 1 giving record. Acceptance execute remains denied to anon and granted to authenticated. No mail sent or account changed during deployment.
- Full regression run passed 468 of 469 tests. Its sole failure was a newly added toast assertion selecting pagination status text. Corrected the test selector; all 13 account-page tests then passed. All 67 database account tests (including missing-password and no-reactivation regressions) passed in the full run.
- All 36 account/setup/username browser scenarios passed. Application/browser typechecks and production build passed. Independent review reported no important security/correctness issue.
- Invitation success uses the global toast, not an inline subtitle. Persistent failed/uncertain messages remain visible and logout still removes/suppresses private notifications.
- Frontend and email-template publication remain pending. A sparse CLI email preview recognized subject changes but did not expose a reviewable body change; no Auth config push was performed. Updated local email source and fictional preview are ready for publication. Old received messages cannot be rewritten.
- Existing accepted-but-inactive legacy accounts are not mass activated. The operator can use the existing Activate action for an intentional one-time legacy approval or reactivation. Previously deactivated accounts stay inactive when setup is retried.
