# P3-15 — Expired invitation renewal

November 17, 2026 (Asia/Manila). Continuation of the approved P3-14 walkthrough. Production remains HOLD. The user retains commit, push and PR control.

## Scope and behavior

The two P3-14 invitations expired before email confirmation. Ordinary resend rejects expired invitations; failed-delivery reissue requires an unbound, definitively failed invitation. Neither can safely recover these bound identities. Renewal is a distinct operator command, not a direct expiry edit or a replacement account.

Forward migration [20261117001200_expired_invitation_renewal.sql](../../supabase/migrations/20261117001200_expired_invitation_renewal.sql) adds `renew` to the existing transaction boundary. It requires the active designated System Operator, exact invitation/current revision, new operation UUID, reason, configured lifetime/cooldown and available management rate quota. The invitation must be expired/provider-accepted and bound to its original invited, email-unconfirmed, inactive non-operator identity. Other matching identities and pending/reconciliation work block renewal. The new pending operation and expiry are reserved atomically with audit before provider work. Old operations remain recorded. Same-UUID replay cannot send another email.

The existing provider invite endpoint sends to the server-reserved original address. Successful completion must return the bound identity. Definitive rejection is recorded without activation; ambiguous outcomes require reconciliation. Late completion preserves application acceptance. Existing service-only grants and explicit acceptance/activation separation remain intact. Supabase's [Auth Invite implementation](https://github.com/supabase/auth/blob/master/internal/api/invite.go) permits an existing unconfirmed identity and rejects a confirmed identity; that upstream behavior is supporting evidence, not proof of the hosted version or mail delivery.

[handler.ts](../../supabase/functions/user-management/handler.ts) validates the explicit command and required reason. [UsersPage.tsx](../../src/features/users/UsersPage.tsx) reuses the confirmation dialog and reason field. Ordinary administrators see disabled controls; database enforcement remains authoritative. [staging-business-accounts.mjs](../../scripts/staging-business-accounts.mjs) renews exactly one checkpoint-owned A/B identity per invocation. It requires the write flag, exact account label, installed migration and unconfirmed/inactive/expired state, checkpoints the operation before the request and refuses automatic replay. Read-only status now reports expiry and confirmation accurately.

## Verification and staging handoff

New database/server tests first failed for the missing command; both new browser scenarios first failed for the missing action. Positive local checks then passed. Database coverage includes replay, stale revision, unsafe identities/states, authority, rate/cooldown, audit rollback, rejection/reconciliation and late acceptance. Browser coverage verifies operator-only confirmation, required reason, cancellation without a request, invitation revision and no activation. All network fixtures are fictional and isolated. The mobile confirmation was visually inspected.

Local full-suite and staging execution results are recorded below as they complete. The dry run targets only `afzxkbamwjmrvnhgfozs` and lists only migration 012, with no seeds or roles. Vault changes are explicitly skipped. Deploy only `user-management`, retaining JWT verification, configuration and other functions. No SMTP, MFA, signup or production changes are in scope.

The user reconfirmed control of the approved inbox and readiness. After deployment/postflight, send A once and ask the user to complete its newest invitation privately. Do not send B until A is confirmed accepted/inactive and the user is ready for B. Do not copy browser sessions or enter passwords. Activation and the four-record walkthrough remain conditional on verified acceptance of both identities. On uncertain outcomes, stop and inspect the recorded operation rather than sending again.

## Execution results

- Final regression: 417 tests across 70 files passed. All 29 isolated browser scenarios passed. Application/E2E and Edge runtime typechecks, production build, script syntax and diff whitespace checks passed. The renewal script rejects an invocation without the write flag before remote work.
- The full regression caught three late-acceptance race failures when reservation temporarily changed the invitation to pending. The final migration keeps the existing provider-accepted binding while a separate pending operation prevents another provider call. The three race cases and complete suite then passed. This correction was made before staging application.
- Staging migration 012 applied successfully with vault updates skipped and no seeds or roles. Migration SHA-256: `4d5dc8049cabb12c3068437856c5057f40c685c33521dbcd32a0e6104f0d135d`. Existing migrations were not edited.
- Only `user-management` deployed, version 3 ACTIVE, JWT verification true. Bundle SHA-256: `1d90fd1d07ba9bfffa8c2f69fecaf05bafd63ea0b83527da14b57f13bc7cf50c`.
- Read-only staging postflight verified fourteen migrations, renewal installed, two active existing profiles, one designated operator and zero business records. Protected-table RLS remains enabled. Anonymous/authenticated begin and authenticated completion execution are denied; service begin remains allowed. Both test identities were expired, unconfirmed, inactive and non-operator before sending.
- Account A renewed once through the deployed Edge command. HTTP/provider workflow succeeded and postflight verified a fresh window with no activation. The operation/result is checkpointed in the existing ignored run manifest. This proves provider acceptance, not mailbox receipt or password setup. Account B was not renewed. The user was asked to complete only A's newest invitation privately and report approval-required.
- The fixed staging frontend is running at http://localhost:5173. No production, SMTP, signup, MFA, business-record, commit or push changes occurred. Mail receipt, user password setup/acceptance, B's renewal/acceptance, activation and the business walkthrough remain pending.

### A accepted; B renewed

The user confirmed A's password setup reached approval-required. Read-only staging inspection verified A accepted, email-confirmed, inactive and non-operator, while B remained expired/unconfirmed/inactive. B was then renewed once through the deployed command; provider workflow and fresh-window/no-activation postflight passed. The user was asked to close A's private windows and complete B's newest invitation in a separate private session. B's receipt/setup/acceptance remains pending. Neither account has been activated and no business records have been created.

### Both accepted and activated; success-container correction

The user confirmed B's setup. Read-only staging status verified both accepted/email-confirmed/inactive/non-operator. The approved activation phase then activated only A and B through the deployed operator command with current revisions. Both operations and distinct ordinary-admin postflight passed. No business records were created. Next is manual authenticated browser access and the approved four-record shared-data walkthrough.

The user's success-state screenshot exposed a local layout defect: separate text/link children became separate flex items in the shared Notice. The setup page now groups two paragraphs and the sign-in link in one flexible child, with scoped spacing and no trailing notice margin. The shared Notice component is unchanged. The new browser layout assertion failed before the fix, then all eight setup browser cases passed, including success at 1440/390/320 pixels. Ten focused setup component tests and typechecks passed. Desktop/mobile renders were visually inspected. These focused checks supersede the earlier success-layout evidence; no new full-suite run is claimed for this small markup/CSS correction. The UI change is local and uncommitted.

Final lifecycle: [P3-14](P3_14_TWO_ADMIN_WALKTHROUGH_PLAN.md) records the concluded manual walkthrough, scoped deactivation of A/B, retained fictional data/audit history and user-confirmed denied access and final sign-out for both. Renewal and activation are historical steps; neither test account remains active. Source/CI review and production gates remain separate.
