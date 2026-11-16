# UM-01 — User Management Implementation

Hosted follow-up: [P3-06](P3_06_STAGING_ACCEPTANCE.md) records core live staging checks, controlled-mailbox setup and manual UI confirmation. Successful live resend and PM staging sign-off remain pending. Historical local-only statements below describe the implementation milestone; no production rollout is implied.

November 15 PM-review correction: [P3-03](P3_03_LOCAL_REVIEW_CORRECTIONS.md) supersedes lifecycle/session details below where noted. New **unapplied forward migration 010** preserves acceptance during late resend completion, without changing migration 009. Provider operation outcomes remain in the ledger independently. Logout privacy now also covers provider failure, and runtime transport tests/static checks are repeatable. Hosted acceptance and production release remain pending.

Local browser foundation: see [P3-01 report](P3_01_E2E_TESTING_FOUNDATION.md) and [reproduction guide](../testing/e2e.md). UM-01 remains locally implemented, pending isolated staging acceptance. Mock browser verification does not complete hosted verification.

Date: November 15, 2026 (Asia/Manila). **Implemented locally; requires PM review, configuration and isolated staging verification. Production remains HOLD.** No remote migration, deployment, real-account invitation or Auth setting change was performed.

## 1. Implemented capabilities

| Capability | Local result |
| --- | --- |
| Administrator account list | `/admin/users`, server-side name search, status filters, bounded pagination, display name/status/created/profile-updated dates, loading/empty/error/retry states. Active administrators can view; unapproved/inactive/anonymous callers are denied. |
| Operator-only management | Invite, resend, cancel, activate and deactivate commands go through a provider-verified trusted server and service-only SQL contracts. No browser profile writes. |
| Invitations | Durable pending operation before provider call, inactive profile after provider success, distinct acceptance confirmation, explicit operator activation. No automatic approval on Auth signup or invitation success. |
| Reliability | Exact idempotency keys/payload checks, stale revisions, management rate limit and configured resend cooldown. Provider rejection and ambiguous provider/database completion have distinct outcomes. Reconciliation is visible; uncertain calls do not automatically replay provider operations. |
| Deactivation | Required reason, exact revision, serialized profile writes, final-active-admin guard, self-deactivation blocked, transactional auditing. Subsequent protected database access is denied even with retained identity claims. |
| Recovery | Link to existing self-service recovery. Setup adds invitation acceptance after successful password update, with an independent acceptance retry if recording fails. No password/token exposed to managers. |
| Privacy | No emails or raw Auth objects returned by the account list; typed adapter allowlists fields before cache/view use. Invitation email is entered by the operator and held in restricted server-owned records. |

All activated accounts remain trusted administrators with **all existing active-administrator permissions**, including sensitive finance/export/restore/erase capabilities. No Treasurer, Fellowship Leader, Pastor, Secretary or partial business-role model was implemented. The existing password-only/MFA decision is unchanged.

## 2. Files added, modified and removed

### Added

- `src/features/users/types.ts`: local account, command and repository contracts.
- `src/features/users/useUsers.ts`: paged queries, single-flight commands and cache-generation protection.
- `src/features/users/UsersPage.tsx`: list/filters/pagination, invitation form and sensitive-action dialogs.
- `src/features/users/UsersPage.test.tsx`: UI, validation, confirmation, filters, outcomes and late-session checks.
- `src/pages/Users.tsx`: thin route boundary.
- `src/services/apiUsers.ts` and `apiUsers.test.ts`: narrow RPC/Edge adapter, response validation and field allowlist.
- `supabase/functions/user-management/handler.ts`: dependency-injected trusted request handler with bounded parsing, provider identity verification, authorization and durable command sequencing.
- `supabase/functions/user-management/index.ts`: Deno entry, fixed server configuration, Auth/REST transports. It uses built-in fetch; no dependency installation.
- `supabase/functions/user-management/runtime.d.ts`: minimal local type contract for the two Deno APIs used; not a hosted-runtime certification.
- `supabase/migrations/20261115000900_user_management.sql`: new forward migration only.
- `supabase/operations/designate_system_operator.sql`: placeholder-only trusted bootstrap, no account creation.
- `supabase/operations/verify_user_management.sql`: prepared read-only grants/count verification with no identity/token output.
- `src/test/database/userManagement.test.ts`: disposable SQL authorization/lifecycle/rollback/bootstrap checks.
- `src/test/server/userManagement.test.ts`: injected-server authorization, validation, idempotency and provider/database failure tests.
- This report.

### Modified

- `src/App.tsx`: lazy private `/admin/users` route within the existing guard/layout.
- `src/App.test.tsx`: private Users route-wiring regression.
- `src/layouts/admin/navigation.ts`: planned sidebar item becomes the Users link.
- `src/features/auth/AdminSetupPage.tsx` and its test: acceptance integration after password update and independent retry. Login, recovery/reset services and MFA enforcement were not changed.
- `README.md` and the six requested documents (`PROJECT`, `REQUIREMENTS`, `ARCHITECTURE`, `SECURITY`, `DATABASE`, `ADMIN_ACCESS`): dated current policy/implementation notices and report links, preserving historical sections.

No files were removed. No package/lockfile, environment file, Supabase configuration, historical migration, member/attendance/Giving/report implementation, previous report, staging state or Git index was intentionally changed. Ignored local fictional browser fixtures/screenshots were created under `.impeccable/um01/`; build output/cache was regenerated. They are not baseline source or hosted evidence.

## 3. Frontend architecture

The thin route selects `UsersPage`. The feature uses the existing WorkspacePage, Panel, toolbar, DataTable, Pagination, accessible Modal, TextField, SelectField, Button, React Hook Form and TanStack Query. It inherits the existing admin styles; no new UI framework or unrelated design changes.

The page lists profiles rather than a directory of every Auth user. Operator-only orphan/pending invitation rows are included without exposing email. Ordinary active admins see profile-backed accounts and disabled management controls. Search matches display name only. Page size is 10; SQL permits at most 50. Unexpected server fields cannot enter the view/cache through the adapter.

The operator boolean comes from the current server-side designation/profile check, not editable metadata. It governs UI availability only; all management requests are independently authorized on the server and in SQL. There is no role selector. No Auth user ID, acting-user field, password, provider invitation URL or recovery token is included in a browser management command.

Private cache generations prevent a command completing after logout/account-cache clearing from reporting stale success or invalidating new private data. Writes do not automatically retry. The existing AdminGuard remains the private-route boundary; SQL status checks remain the data boundary. Setup acceptance retries do not repeat a password update that already succeeded.

`apiUsers` contains explicitly local pending RPC declarations. Generated hosted `database.generated.ts` was preserved: this task did not claim hosted schema parity or regenerate remote types. Connected Users and acceptance RPCs require migration 009; a missing contract shows an error, never demo fallback.

## 4. Backend and authorization architecture

The browser calls the `user-management` Edge Function through the existing Supabase client. The function:

1. Enforces POST and an approved origin, caps request bytes at 4096 while reading, parses a strict command allowlist and rejects actor/role/redirect injection.
2. Calls provider `/auth/v1/user` using the incoming bearer token. It does not trust decoded JWT claims or browser session metadata as identity proof.
3. Calls current-user access/operator RPCs using that same token; requires active administrator **and** designated operator for every command.
4. Calls service-only SQL using the verified provider ID as actor. SQL rechecks current active designation under a profile table lock, closing the gap after the initial HTTP authorization check.
5. Reserves invitation work durably before calling the provider's invite endpoint. Uses the email returned from the reservation and the fixed configured redirect, not arbitrary browser data/URLs.
6. Finalizes the recorded operation without returning provider objects, bodies, links or secrets. Deterministic provider 4xx rejection is failed; transport/5xx/uncertain completion is reconciliation. No account deletion/recreation rollback exists.

Only the trusted runtime reads the provider server credential. It is never imported into browser source or returned by the function. The server bypass credential is constrained by reviewed service-only RPCs in application code; browser callers cannot invoke those RPCs even by supplying the real operator UUID. Database-owner and provider service credentials remain inherently privileged and require trusted custody.

The list RPC checks live active status and returns an approved subset. Profile/audit grants remain restricted; the private operator/invitation/operation tables grant nothing to anonymous or authenticated callers. Invalid/unapproved commands fail closed before provider work. Valid reserved operations and their outcomes are audited; denied HTTP requests receive sanitized responses rather than writes to the application operation ledger.

Official references used to check transport assumptions: [provider-verified getUser](https://supabase.com/docs/reference/javascript/auth-getuser), [admin invitations](https://supabase.com/docs/reference/javascript/auth-admin-inviteuserbyemail), [Supabase Auth invite implementation](https://github.com/supabase/auth/blob/master/internal/api/invite.go), and [Edge authentication boundaries](https://supabase.com/docs/guides/functions/auth). The provider invite implementation supports re-inviting unconfirmed users and rejects confirmed existing users; this is not the public resend API. Exact hosted version, mail behavior and redirects still need isolated verification.

## 5. System Operator identification and bootstrap

Operator authority is a **private singleton designation** bound to an existing Auth UUID and checked against a currently active application profile on every management command. The table is outside exposed public schemas and has no browser read/write grants. No email/domain match, frontend flag, hardcoded identity or user metadata grants authority.

Prepared bootstrap procedure, not executed remotely:

1. Obtain independent PM approval for the exact isolated target, source/migration hash and intended operator identity. Verify that identity outside the application; do not select an account from an untrusted browser-supplied value.
2. Confirm prerequisites through migration 008, actual schema/constraints/history and backups. Review/apply 009 only under a separate migration authorization.
3. In the trusted SQL editor, use `designate_system_operator.sql`, replacing only its Auth UUID placeholder with the approved existing active administrator. It neither creates an Auth user nor activates a profile.
4. The script serializes against profile mutations, rejects an inactive/missing profile, refuses a second designation and records an append-only user-management audit outcome. Save only sanitized results.
5. Use `verify_user_management.sql` under separately authorized read-only access: expected anonymous list false, authenticated list callable true (the function still checks approval), browser management false, trusted management callable true, broad profile read/write false and operator table read false. After bootstrap expect one designation and one active designated profile.

Rotation/recovery of the singleton is deliberately not automated. Existing designation prevents bootstrap reuse. A lost/deactivated operator requires a separately reviewed trusted recovery/rotation procedure, not a browser self-promotion endpoint.

### Required server configuration

The trusted Deno runtime requires the existing provider runtime URL, public/anon key and service-role key, plus:

| Variable name | Purpose / validation |
| --- | --- |
| `USER_MANAGEMENT_ORIGIN` | One explicitly approved frontend origin, no path. |
| `USER_MANAGEMENT_INVITE_REDIRECT` | Same-origin exact `/admin/setup`, no query/hash; HTTPS except loopback local development. |
| `USER_MANAGEMENT_INVITE_LIFETIME_SECONDS` | Explicitly configured application acceptance window, integer 60–604800; no invented production default. |
| `USER_MANAGEMENT_RESEND_COOLDOWN_SECONDS` | Explicitly configured resend interval, integer 60–86400; no invented production default. |

Use approved target-specific values through trusted secret configuration, never VITE variables, source, reports or chat. The application window does not replace provider OTP/link expiry. Missing/invalid settings stop function startup. No origin, expiry, provider Auth setting or actual secret value was configured by this task. The database additionally caps newly reserved management operations to 10 per operator per minute; idempotent replays perform no new work.

## 6. Database changes and migration

Forward version: **20261115000900**, `supabase/migrations/20261115000900_user_management.sql`.

SHA-256 of final raw local bytes: **250235dbd7f64c5a7b4d596a58e4a5c7f5d5df802c356e3c87721e362a6d8d63**.

Local status: exercised in disposable PGlite only. **Not applied to staging or production.** Prior migrations remain unchanged. SQL is transactional and uses empty pinned search paths/qualified application objects for privileged functions.

New storage:

- `private.system_operator`: one approved Auth identity, no browser authority to mutate.
- `private.admin_invitations`: minimal name/email/bound provider identity, lifecycle/revision/expiry.
- `private.admin_operations`: actor, idempotency UUID, strict command, target, exact request, outcome and timestamps. Holds necessary private identity input for idempotency/reconciliation, never credentials/links.

New contracts: active-admin list, current operator status and own invitation acceptance are narrow authenticated RPCs; begin/finalize management are service-role-only RPCs. Audit constraints are extended with `users.operation` / `user_management`, preserving existing allowlisted events and append-only protection. The private audit writer records actor/command/outcome; profile mutations retain their existing profile audit trigger and required reason.

Profile mutations acquire `SHARE ROW EXCLUSIVE` on profiles before authorization/status/count/revision decisions. Concurrent account-management transactions therefore cannot both remove the last active administrator. Self-deactivation is blocked, preserving the singleton operator under routine application commands. A trusted owner can still perform operations outside this boundary and must follow its own authorization procedures.

The old Revision II audit preflight describes the pre-005 allowlist; do not use it after 009 as a current allowlist audit or replay old migrations to remove new legitimate events. Use the version-specific manifest and new verification artifact. Existing application backups still exclude identities/profiles/audits; the new operator/invitation/operation records are also identity infrastructure outside that application JSON backup. Provider/database recovery ownership remains a release prerequisite.

## 7. Invitation lifecycle and reliability

| State / outcome | Meaning |
| --- | --- |
| pending | Durable reservation exists; provider work is not yet confirmed. A repeated operation ID returns reconciliation rather than repeating the provider call. |
| provider_accepted | Provider accepted the invite request; inactive profile exists. This does not prove delivery, acceptance or approval. |
| accepted | A matching provider-confirmed invited identity explicitly confirms the application invitation; still inactive. |
| active | Operator explicitly activates eligible accepted profile. |
| deactivated | A previously active administrator was explicitly disabled with reason/revision. Reactivation is allowed for this known prior approved lifecycle. |
| cancelled | Operator cancellation blocks application acceptance/activation. No deletion or provider-link revocation is claimed. |
| expired | Non-accepted application invitation is outside its configured window; computed by current time and rejected by commands/acceptance without a background write. |
| failed | Definitive provider rejection recorded; no automatic activation. Resend failure preserves a previously pending invitation while the failed operation outcome remains visible to the operator. |
| reconciliation | Provider/database outcome is uncertain; block automatic reissue. The operator can see this or a still-pending durable outcome and must inspect it before an approved repair. |

The exact request is bound to its operation UUID; changing actor, command or payload while reusing the UUID is rejected. New invitations reject duplicate ledger email and existing Auth identity instead of silently approving it. Successful repeats return the prior outcome without a new mutation/audit/email. There is no generic retry loop or public signup route.

Acceptance is separate from activation. The own-session acceptance RPC checks the bound provider identity, invited/confirmed provider state, current invitation state and application window. It cannot activate or edit another profile. The frontend calls it after successful password setup. If the email callback races the provider-completion transaction, a matching unbound invitation causes a retryable provisioning error rather than being treated as a legacy bootstrap account. After a successful password update, acceptance retry does not set the password again.

Provider operations and database commits cannot form one transaction. A durable pending reservation survives completion failure. An ambiguous response may conservatively require reconciliation even if a commit actually succeeded. Audit failure rolls database mutations back. No automatic account deletion/recreation, arbitrary existing-identity adoption or resetting of uncertain operations is implemented.

## 8. Activation, deactivation and sessions

Activation requires a current exact profile revision and recorded accepted invitation, or a recorded earlier successful deactivation of a previously trusted administrator. A profile merely existing or an Auth account being confirmed is insufficient. Every activation/deactivation rechecks the currently active designated actor under the profile lock and audits the result atomically.

Deactivation requires a reason of 3–500 trimmed characters, current revision and a target other than the operator's own account. Last-active-admin count is checked in the same serialized transaction. Self-deactivation remains **blocked pending separate PM policy**, rather than implementing an unapproved way to disable the management owner.

**Actual session behavior:** no provider sign-out, ban, account deletion, MFA change or session-revocation API is called. Existing JWTs/refresh sessions can remain valid at the identity provider. Existing RLS/RPC checks deny new protected database requests once profile deactivation commits. SQL tests retain the caller identity and demonstrate list/data denial. Previously downloaded data and already-running operations cannot be retracted. Frontend closure depends on the existing guard's auth/foreground rechecks; this work does not introduce instantaneous cross-tab remote logout. New account mutation feedback is suppressed after local private-cache clearing.

**Actual cancellation behavior:** it prevents application acceptance/activation, not opening an already sent provider link or setting a password. The inactive profile remains denied. Previously confirmed application acceptance cannot be cancelled through this pending-invitation command.

## 9. Security protections and intentionally blocked portions

- Separate active-admin and operator checks; server obtains actor from provider verification. Browser-supplied actor, role and redirect fields are rejected.
- Restricted private records; unchanged general profile/audit grants; explicit narrow RPC ACLs, pinned search paths and transactional audits.
- Bounded server list pages/search/status values, bounded 4096-byte management bodies, strict IDs/revisions/forms and no raw Auth object/secret responses.
- Configured fixed redirect/origin/expiry/cooldown plus database operation throttling; no changes to provider-wide Auth configuration.
- Exact revisions, serialized last-admin protection, idempotency, durable pending outcomes and reconciliation instead of unsafe retries.
- Email omitted from the general list pending wider visibility approval. No roles or partial business permissions; all active accounts remain fully trusted.
- Self-deactivation, operator rotation, adopting an existing unapproved Auth identity, automated repair/reissue of failed/expired/cancelled/uncertain invitations and provider token/session revocation are not enabled by guesswork. These need the decisions in section 13 where applicable.

## 10. Verification results

All test identities/data are fictional; SQL fixtures are disposable embedded PostgreSQL. Provider operations are injected stubs in server tests. No real email/account mutation or hosted RPC was used.

| Check | Result |
| --- | --- |
| Final focused Users/API/server/SQL/setup/route tests | **60/60 passed across 6 files**, 30.54 seconds. |
| Migration, policy, lifecycle and bootstrap tests | **21 passing SQL cases in the final focused run**; earlier isolated bootstrap-inclusive run was 20/20 in 19.46 seconds before expiry coverage was added. Covers full chain, denied callers, provider/acceptance/activation distinction, idempotency, resend/cancel/expiry checks, stale/self/final-admin guards, rate limit, rollback, queued competing commands and prepared SQL scripts. |
| Final full automated suite | **338/338 passed across 66 files**, exit 0, 86.99 seconds; no skipped tests reported. |
| `npm.cmd run typecheck` | **Passed**, exit 0, including final tests. |
| `npm.cmd run build` | Passed; Vite 6.4.5, 2,422 modules, 8.72-second Vite stage. |
| Trusted runtime static check | Passed with `tsc --noEmit --allowImportingTsExtensions --module esnext --moduleResolution bundler --target ES2020 --lib ES2020,DOM --strict --skipLibCheck` against runtime.d.ts, handler.ts and index.ts. This is a local TypeScript check, not an executed Deno server. |
| Browser checks | Local Edge using existing Playwright installation, real admin layout plus fictional repository: 1440/768/390/360px, no horizontal page overflow or page errors; invitation dialog opens, Escape closes/restores focus; search and pagination work. All external requests blocked. Screenshots inspected. |

Focused command: `npm.cmd test -- src/features/users src/services/apiUsers.test.ts src/test/server/userManagement.test.ts src/test/database/userManagement.test.ts src/features/auth/AdminSetupPage.test.tsx src/App.test.tsx --maxWorkers=2`. SQL command: `npm.cmd test -- src/test/database/userManagement.test.ts --maxWorkers=2`. Full command: `npm.cmd test -- --maxWorkers=2`.

An early typecheck caught unsupported ES2020 `replaceAll` and a widened test mock result; corrected locally without changing compiler settings. No assertions, timeouts or test configuration were weakened or skipped.

`git diff --check` passed with existing LF/CRLF normalization notices. All ten prior migration hashes, the Git index fingerprint and HEAD match the pre-UM baseline evidence; no old migration/dependency/environment/Auth policy was changed. A bounded source/build scan found no modern Supabase secret-key, private-key header or service-role JWT pattern in the new feature/server inputs and frontend JS bundles. This is pattern evidence, not an exhaustive secret or hosted-environment audit. No actual credentials or identity values were read into this report. Prior P1 reports remain unchanged.

### Concurrency evidence boundary

The SQL test checks the actual profile lock/count code and submits competing stale-target commands, allowing only one success while preserving an active operator. PGlite queues requests on its connection; this is not a real multi-connection PostgreSQL lock-scheduling test. Genuine simultaneous transactions, lock timeout/cancellation and provider/gateway behavior require isolated staging. No concurrency certification is inferred from source inspection or mocks.

## 11. Known limitations

1. Migration 009, operator designation and Edge Function are **not deployed/configured**. `/admin/users` fails closed against a target without matching contracts. Setup now depends on the new acceptance RPC; do not roll this frontend out before schema/Edge compatibility verification, including existing bootstrap setup.
2. Hosted schema/type parity, actual JWT/GoTrue/PostgREST/Edge behavior, email delivery, callback expiry/redirects and genuine provider resend are unverified. Deno entry was statically checked, not executed against a local provider runtime.
3. Provider/database uncertainty requires manual inspection. No automated reconciliation UI or blind resend of failed/expired/cancelled invitations exists. A stuck pending operation is not proof that no email or database commit occurred.
4. Cancellation and deactivation are application-access controls, not token/provider-link/session revocation. The UI and section 8 state those limits explicitly.
5. Widened email visibility, self-deactivation, invitation retention/rotation and existing-identity adoption remain unapproved. Safe denial/omission is implemented for those portions.
6. New private identity infrastructure is outside application JSON backups. Provider/full database recovery, retention, custody and audit-access ownership remain operational release work.
7. Browser verification uses fictional repositories and the real shell; it does not prove signed-in hosted writes or full cross-browser/assistive-technology compliance. No lint/coverage pass is claimed; no new tool/dependency was installed.

## 12. Staging verification instructions — prepared, not executed

Obtain separate target/action authorization. Never use production credentials/data as a staging substitute.

1. Freeze reviewed source and migration hashes; confirm isolated target history through 008 and current schema/audit definitions. Stop on drift. Preserve all identities/business/audit records; do not replay historical migrations.
2. Review/apply only pending 009 to the approved isolated target after explicit approval, then verify functions/ACLs using the prepared read-only script. Generate/compare target public types under separately authorized access; do not infer parity from local handwritten contracts.
3. Bootstrap the explicitly approved existing active operator through the prepared trusted script; verify exactly one active designation without publishing identity data.
4. Configure target-specific server credentials/origin/redirect/window/cooldown through trusted deployment controls. Confirm provider redirect allowlists and invitation settings independently without modifying them under this task's authorization. Review the Edge runtime/gateway JWT behavior; never disable authorization to bypass a configuration failure.
5. In disposable target identities, exercise anonymous, missing-profile, inactive, ordinary-active and operator cases with actual signed HTTP tokens. Include direct service-RPC denial, metadata/actor forgery, over-limit and cross-origin requests. Verify general lists never return emails/provider objects and ordinary admins cannot mutate.
6. Invite/resend a fictional target; distinguish provider acceptance, actual mail receipt, session confirmation, password setup, application acceptance and separate activation. Exercise callback-before-finalization race, duplicate/existing email, expired/cancelled links and safe denial.
7. Test provider success with database completion failure, provider rejection, network uncertainty and repeated idempotency keys. Inspect ledger/audits before retries. Do not delete/recreate accounts as recovery. Agree on a reviewed repair before resolving pending/reconciliation records.
8. Use genuinely separate database connections/tokens for simultaneous deactivations, stale revisions, table lock waits/timeouts and audit rollback. Verify last active administrator/operator protection and deny self-action. Check retained-token access after deactivation; do not claim provider session revocation.
9. Verify existing login/setup/recovery, directory/attendance/Giving/reports/settings/export regressions; run tests/typecheck/build, responsive keyboard/dialog checks and secure bundle/log review. Record sanitized outcomes, not emails/tokens/reset/invitation links.
10. Obtain independent PM acceptance of remaining limitations and operational policy. A passed isolated run does not itself authorize production release, remote changes or deployment.

## 13. Remaining PM decisions

The central authority/trusted-admin policy is approved and implemented locally. These narrower decisions remain:

- Designate the actual operator/isolated environment and approve concrete origin/redirect/application invitation window/resend cooldown before configuration. No identity or production value was inferred.
- Approve wider email visibility if wanted; currently omitted for everyone in the general list.
- Define whether and how self-deactivation/operator rotation/recovery may occur. Currently blocked/refused by the application/bootstrap.
- Approve manual reconciliation and retry/reissue policy for existing Auth identities and failed/expired/cancelled/uncertain invitations. Current behavior is fail-closed operator review, with no automatic reapproval or destructive rollback.
- Decide whether provider link/session revocation is required beyond current profile-based denial and authorize a specific tested design before adding it.
- Approve identity/invitation/operation/audit retention and provider/full-database backup ownership, then authorize isolated staging and eventual release independently.

No roles/MFA decision is reopened by this implementation. Do not deploy, apply remote SQL, manage real accounts, stage/commit or proceed to another feature without PM review. Production remains HOLD.
