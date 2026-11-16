# P1-03 — Public Check-In Removal and User Management Priority

Current follow-up: [P3-06](P3_06_STAGING_ACCEPTANCE.md) completes core hosted staging checks. The supplied fresh recipient was provider-rejected before account creation. Resolve delivery diagnosis/reissue before live resend and final staging acceptance. Production remains HOLD.

November 15 follow-up: [P3-03](P3_03_LOCAL_REVIEW_CORRECTIONS.md) implements local PM-review corrections; [P3-04](P3_04_ROUTER_AND_CLEAN_CI.md) records Router remediation and clean local CI verification. Next is PM review and a separate staging decision. UM-01 stays pending isolated staging acceptance; production HOLD remains.

Completed: November 15, 2026 (Asia/Manila); work and PM scope update began November 14. Status: **Public removal completed and locally verified; User Management proposal awaiting PM approval. Production remains HOLD.**

## 1. Summary of changes

Removed the public visitor/member check-in preview page, its lazy import and `/attendance` route, and its desktop, mobile and visit-section entry points. The old URL now uses the existing unknown-route fallback to `/`; it no longer renders a form. No redirect route or replacement intake endpoint was added. Public church content, schedules, identity and navigation remain.

User Management is elevated to the next core feature. This task assessed its architecture and prepared the concrete proposal below; no account-management implementation, permissions, roles, schema or Auth changes were made. Public content management remains separate. Original P1 reports and delivery records are retained as historical evidence; current scope notices explain the changed decision without rewriting those records.

## 2. Files added, modified and removed

### Runtime and tests

| File | Action and purpose |
| --- | --- |
| `src/App.tsx` | Modified: remove public Attendance lazy import and route; preserve all private/auth routes and existing fallback. |
| `src/pages/Attendance.tsx` | Removed: the complete public-only form, member/visitor choices, name/mobile state, preview acknowledgement, submit/reset and completion-focus logic. It had no backend persistence. |
| `src/components/layout/Header.tsx` | Modified: remove desktop Check-in link and unused ButtonLink import. |
| `src/components/layout/MobileNavigation.tsx` | Modified: remove mobile Check-in link and unused ButtonLink import; preserve section navigation and menu behavior. |
| `src/components/sections/PlanYourVisitSection.tsx` | Modified: remove Check-in action and unused ArrowRight import; preserve location, schedule link and schedule content. |
| `src/App.test.tsx` | Added: four regression cases for homepage/navigation, legacy public URL fallback, private service list route and private roster route. |

No standalone public-page test existed in the entry inventory, so none was deleted. New route tests mock the guard/layout and private page views only to isolate route wiring; existing authorization, service workflow, API and SQL suites verify their respective behavior. They do not claim genuine hosted access.

### Documentation

| File | Change |
| --- | --- |
| `README.md` | Current-scope notice, remove public route from route inventory, replace disconnected-preview status with removed status. |
| `docs/PROJECT.md` | Replace public intake objective/access/scope; prioritize User Management and identify historical implementation notes. |
| `docs/REQUIREMENTS.md` | Explicit PM scope supersession, removed public feature row and no-public-submission completion rule. |
| `docs/ARCHITECTURE.md` | Document public route removal, retained private/analytics boundaries and assessment-only User Management scope. |
| `docs/DESIGN.md` | Current scope notice and operational composition update; preserve existing design system. |
| `docs/SECURITY.md` | Current scope notice: no public intake or authorization changes; account-management policy approval required. |
| `docs/ADMIN_ACCESS.md` | Elevate priority without approving new manager/role authority; link proposal and required decisions. |
| `docs/DATABASE.md` | Mark historical public intake proposals outside current scope; preserve schema/migrations and require separately approved account-management storage work. |
| `docs/reports/P1_03_CHECKIN_REMOVAL_USER_MANAGEMENT.md` | Added: delivery evidence, assessment, proposal and updated roadmap. |

Local ignored browser screenshots were generated under `.impeccable/p1-03/1440.png` and `390.png`; production build regenerated ignored `dist/` and build metadata. No dependency, lockfile, environment, Auth source, admin attendance source, analytics source, SQL or historical report was intentionally changed. Final hash comparison records the exact changed-file set in section 10.

## 3. Public references removed

- Removed `App.tsx` import of `pages/Attendance` and public `/attendance` route.
- Removed `/attendance` links from Header, MobileNavigation and PlanYourVisitSection.
- Removed the entire public form and its validation/submit/completion state with its page file.
- Removed unused imported UI/icon dependencies from affected public components. No package became removable solely because of this page; shared React/router/Lucide/UI controls are used elsewhere.
- Updated current product/readme/specification summaries so public intake is excluded, not queued for development.

Source search found no remaining production import of `pages/Attendance` or link target to public `/attendance`. New tests intentionally name the removed URL to prevent reintroduction. Historical reports/specifications and isolated legacy attendance demos retain descriptive references; current-scope notices supersede them. Generic shared form styles were not broadly refactored as part of this route removal. Public visitors see no check-in interface.

## 4. Features intentionally retained

- `/admin/attendance` and `/admin/attendance/:serviceId`, protected by the existing guard, with services, rosters, presence autosaves and exports.
- All services/attendance records, foreign keys, database tables, functions, policies, migrations and tests.
- Dashboard visitor analytics: `apiVisitorAnalytics.ts` reads authorized members with current `status=visitor` and `added_on` in the current Manila month. It does not use the removed public page or attendance submissions. Its helpers, API, dashboard enrichment, reporting definitions and tests remain.
- Member Visitor status and member/profile workflows; a visitor-status record is not a public check-in.
- Legacy fictional administrator attendance session/review/correction demos and their tests, which are separate from the removed public page and are not public routes.
- Login, invitation setup, recovery/reset, private caches, roles policy and current password-only owner decision.
- Homepage mission/vision/values, photography, worship schedule, visit information, Facebook destination and public section links.

## 5. Authentication and authorization findings

| Area | Verified local implementation and implications |
| --- | --- |
| Supabase client | `services/supabase.ts` lazily creates the typed browser client from URL/publishable configuration. No privileged browser credential is introduced. |
| Login | `apiAuth.signIn` uses password authentication. Auth identity alone does not grant administrator approval. |
| Setup | `AdminSetupPage` checks a verified-email user session, validates password length/confirmation and updates the password. It does not create/activate a profile or prove a new invitation-management lifecycle. Setup currently accepts a qualifying session, rather than maintaining an application invitation-status record. |
| Recovery/reset | Existing request/reset routes use the provider recovery flow, neutral request feedback, verified user session, minimum 12-character update and local sign-out. Do not issue passwords or reset tokens through User Management. Session verification is not evidence of an invitation being accepted. |
| AdminGuard | Verifies Auth user and `get_admin_access`, renders the private subtree only after active approval, rechecks on relevant auth events/foreground expiry and clears private state on denial/account changes. Foreground rechecks can retain the previous allowed UI while pending; current database checks remain the enforcement boundary. |
| Active-admin helper | Foundation helper initially required aal2; `20261110000200` explicitly replaces it with the owner-approved password-only active-profile check. Later table policies and scoped RPCs rely on this boundary. No new MFA assumption is appropriate. |
| Profiles | Foundation defines `id`, unique `auth_user_id`, `display_name`, `is_active` default false and timestamps. There is no role, permission, manager flag or fellowship ownership column. Auth user/member/profile are distinct concepts. |
| Profile/audit grants | Browser roles have no general profile reads/writes or audit writes. Self-status and own-name RPCs are narrow exceptions. Authenticated callers cannot list all administrators through the current contract. Do not broaden profile grants just to populate a UI. |
| Business authorization | Members, Services, attendance, Giving, settings, exports and restore/erase share the active-admin boundary. All active admins have substantial sensitive/destructive authority; no Treasurer/Leader restriction exists. |
| Audit/provisioning | Profile changes use database triggers and require audit context. Operator-only bootstrap SQL exists and refuses use after an active admin exists. It is not a general invitation service or last-admin lifecycle guard. |
| Cache behavior | Application query caches clear on sign-out/account change/denial; generation checks suppress late private feedback/downloads. Access-check caching does not replace live database status enforcement. |

Sources: `features/auth/*`, `services/apiAuth.ts`, `services/adminAccess.ts`, `services/queryClient.ts`, `layouts/admin/navigation.ts`, ten migrations, `operations/provision_first_admin.sql`, `docs/ADMIN_ACCESS.md`, `docs/SECURITY.md`, `docs/setup/SUPABASE.md` and `MFA_RECOVERY.md`. Later recorded password-only decisions supersede early mandatory-MFA clauses.

No remote settings/account inspection was performed. Historical recovery note says the owner reported removing legacy factors; independent factor verification and successful email/recovery acceptance remain open. Local signup/password settings are not proof of hosted invite-only configuration. No current staging/production identity, session or delivery state is certified here.

## 6. Current User Management capabilities

| Proposed capability | Current status |
| --- | --- |
| View registered administrators | **Not implemented**: no route, feature, list API or permitted profile listing. Sidebar item is planned/non-navigable. |
| Invite administrator | **Not implemented** as an application workflow. Historical operator invitation and setup UI exist; they do not supply dashboard invitation authority/status/retries. |
| Assign/update role | **Not implemented; blocked by missing decisions**. No role field or role-aware policies. |
| Activate/deactivate account | Trusted operator profile changes are technically possible; **no supported application endpoint/UI**, no concurrent last-admin guard or approved manager authority. |
| Manage invitation status | **Not implemented**: no application invitation store, state machine, resend/cancel/reconciliation flow or status API. |
| Password recovery | **Implemented existing self-service flow**, with hosted delivery/reset verification still needed. User managers must not see passwords/session links or directly reset another user's password. |

## 7. Concrete proposed User Management architecture

**Proposal only — requires PM approval and a separate implementation task.** Start with trusted administrators only if the church accepts that every activated account receives all existing financial/export/recovery authority. Do not invite a Treasurer, Leader, Pastor or Secretary into this boundary under the assumption that the title restricts access. If restricted staff access is required now, complete approved RBAC before invitations.

### Frontend and API boundaries

- Add a thin `pages/Users.tsx` route selecting a feature under `features/users/`, with typed account/invitation view models, list/invite/status components, query/mutation hooks and colocated tests. A proposed URL is `/admin/users`; leave the sidebar disabled until the end-to-end authorized feature is approved and ready.
- Use `services/apiUsers.ts` as the typed client boundary, shared Query/cache-generation controls, React Hook Form and existing Modal/Confirmation/Table/Pagination/error primitives. Lists must be server-paged and return only approved identity/status fields. Do not return provider user objects wholesale.
- Proposed commands: list accounts/invitations; invite with display name/email and idempotency key; resend/cancel invitation; activate/deactivate with expected revision/reason. No role-assignment command ships in the trusted-admin-only phase. No password-management command is proposed; offer the existing self-service recovery destination instead.
- All calls require actual server authorization. Client visibility and AdminGuard alone are insufficient, especially where a server credential can bypass RLS.

### Trusted server boundary

Use a reviewed trusted backend, for example a Supabase Edge Function, for provider account/invitation operations. The browser supplies its user token and command data, never a service-role key. The server verifies the token with the provider, checks the current active profile and separately approved account-manager authority, validates inputs, fixes allowed redirect URLs server-side, rate-limits privileged actions and records sanitized outcomes. Do not trust editable Auth metadata, client role names or a client-supplied acting user ID.

**Account-manager authority is unresolved.** Options are retaining operator-only provisioning initially, allowing all current trusted admins to manage peers, or approving a distinct server-enforced management permission. None is selected or implemented by this proposal. Retaining operator-only writes may permit an approved account-list UI before self-service management, but still requires a narrow authorized listing endpoint. Any new manager permission is itself a security-model change requiring approval.

Existing profile and audit table grants remain closed. Future SQL changes should be a new reviewed forward migration with narrow listing/mutation contracts, current-actor checks, pinned search paths and tested denial of direct writes. A privileged server connection must establish trustworthy actor/audit context through a reviewed contract, never assume browser RLS will constrain a bypass credential.

### Invitation and lifecycle data contract

Propose a server-owned invitation ledger with operation ID/idempotency key, normalized invited email, display name, provider user reference when known, inviter, timestamps, outcome and sanitized error category. No raw invitation/reset links, provider tokens or passwords are stored in application logs/audits/UI. Exact fields, retention and email visibility require PM approval.

Keep distinct states: request pending, provider accepted request, acceptance confirmed, active approval, deactivated, cancelled/expired and failed/reconciliation-needed. Exact transition names are proposed, not an existing schema. A provider accepting an invitation request is not email delivery or user acceptance. Do not infer acceptance from profile creation or activate a public signup automatically.

Auth/email operations and PostgreSQL profile/audit transactions are not one atomic transaction. Use a durable operation record, idempotency and explicit reconciliation for provider-success/database-failure or database-success/email-failure. Ambiguous failures must be inspected before retry; never delete/recreate accounts as an automatic rollback. Existing-email cases need an explicit policy and must not silently grant active approval to an existing unapproved user.

Activation should be explicit, audited and conditional on approved identity/acceptance rules. Deactivation must transactionally check expected profile revision, current manager authority and the approved last-admin rule, then change status plus audit together. Serialize competing changes so two managers cannot both remove the final active administrator. Decide separately whether self-deactivation is allowed and what emergency operator recovery requires.

Current RLS denies new business operations after profile deactivation commits even when a user retains a valid token. It cannot erase downloaded data or guarantee cancellation of already-running operations. Session revocation, frontend cache closure, invitation cancellation and reinstatement are separate outcomes requiring explicit policy and tests. Provider-side operations should be reconciled rather than claimed as immediately atomic with application status changes.

### Required verification before acceptance

Anonymous, missing-profile, inactive, ordinary active admin without manager authority and approved manager must each be tested against every server command, not merely navigation. Cover direct profile/audit writes, self-escalation, forged actor/role, stale revision, last-admin concurrent changes, double-click/retry idempotency, invitation resend/cancel/expiry/duplicate email, provider/DB partial failure, revocation failure, audit rollback, rate limits, secret-free error/log handling, logout races, recovery redirects and accessibility. Use disposable local/staging identities only after explicit environment approval.

## 8. Missing PM decisions and security considerations

| Decision | Required approval / consequence |
| --- | --- |
| UM-D01 Initial account scope | Trusted admins only with full current access, or restricted staff now? Restricted staff requires RBAC before invitations. |
| UM-D02 Management authority | Operator only, every trusted admin, or a distinct enforced management permission? Who can list emails, invite, activate, deactivate and resend/cancel? |
| UM-D03 Activation/invitations | Invitation lifetime, acceptance evidence, explicit approver, resend frequency, allowed destinations, existing Auth identities and duplicate/pending invitations. |
| UM-D04 Deactivation safety | Last active admin/manager protection, self-action, concurrent changes, session revocation, audit reason, emergency recovery and reactivation. |
| UM-D05 Identity/privacy | Minimum visible account fields, email visibility, invitation/audit retention, account deletion exclusions and recovery ownership. |
| UM-D06 RBAC matrix | Admin/Treasurer/Fellowship Leader/Pastor/Secretary operations and row boundaries for members, attendance, Giving, reports, exports, settings, backup/restore/erase and account management. Titles alone grant nothing. Fellowship ownership itself is undefined. |
| UM-D07 Verification environment | Approved isolated project, frontend origin, fictional accounts, server credential custody and allowed test mutations; production remains HOLD. |

Recommend approving trusted-admin-only scope with narrowly defined management authority first, rather than creating placeholder roles that misleadingly imply finance or group isolation. This recommendation is **not authorization**. Mandatory MFA remains the existing owner decision; no Auth/MFA changes are included here.

## 9. Updated roadmap and recommended next tasks

This is the current PM-directed scope/priority update. It supersedes the public-intake task in the original audit's proposed next steps; it does not rewrite the original audit or baseline manifest.

| Order / task | State | Deliverable and dependencies |
| --- | --- | --- |
| P1-01 green verification baseline | Completed/accepted previously | Prior 280-case baseline; new inventory is 284 after four route regressions. |
| P1-02 source inventory | Report delivered | Historical hashes remain a record of that snapshot; this task intentionally changes the approved public scope. Source freeze/commit still requires separate approval. |
| P1-03 public removal | **Completed** locally | No public page/links; administrator attendance/visitor analytics retained and regression-verified. |
| UM-01 User Management | **Implemented; final staging sign-off pending** | See [implementation](USER_MANAGEMENT_IMPLEMENTATION.md), [P3-06 hosted evidence](P3_06_STAGING_ACCEPTANCE.md) and [release-review preparation](P3_07_RELEASE_REVIEW_PLAN.md). Successful live resend remains open. Production readiness is not approved. |
| UM-02 reviewed API/schema/server specification | **Implemented; core contracts verified on staging** | P3-05 applied the approved baseline to the separate staging target; P3-06 verifies real Auth/Edge/SQL behavior and bounded fault/concurrency checks. |
| UM-03 implementation and local verification | **Implemented and locally verified** | Latest full evidence: 348 unit/integration tests, 19 mocked browser tests, typechecks and build passed. No partial business-role model was added. |
| UM-04 isolated staging acceptance | **Core checks passed; live resend and PM sign-off pending** | P3-06 records real provider sessions, controlled-mailbox setup, manual read-only UI/logout, lifecycle, concurrency, audit rollback and remaining limitations. |
| Release source freeze and operational gates | **Requires PM approval** | Reviewed new manifest/commit scope, privacy/recovery ownership, staging/security acceptance and independent release authorization. Production HOLD persists. |
| Public visitor/member intake | **Removed from current scope** | Not available, not an upcoming implementation task. Reintroduction would need a new explicit PM decision. |
| Administrator attendance | **Retained** | Continue protected Services/rosters; no deletion of records/schema or feature redesign. |
| Multi-role RBAC | **Requires approved permission model** | Sequence before restricted staff invitations; otherwise separately scheduled after trusted-admin lifecycle. |
| Public content management | **Separate; not implemented here** | No scope expansion into homepage publishing/CMS. |

Next is delivery diagnosis and approved retry/reissue for the blocked live resend check, then PM staging sign-off and source/operational release review under [P3-07](P3_07_RELEASE_REVIEW_PLAN.md). Current active-admin business permissions remain unchanged. No production release or new feature expansion is implied.

## 10. Verification and preservation results

| Check | Actual result |
| --- | --- |
| Focused `npm.cmd test -- src/App.test.tsx src/features/attendance/ServiceAttendance.test.tsx src/services/apiAttendance.test.ts src/services/apiVisitorAnalytics.test.ts --maxWorkers=2` | **24/24 passed across 4 files**, exit 0, 4.57 seconds. |
| Full `npm.cmd test -- --maxWorkers=2` | **284/284 passed across 62 files**, exit 0, 64.24 seconds; no skips reported. |
| `npm.cmd run typecheck` | **Passed**, exit 0. |
| `npm.cmd run build` | **Passed**, exit 0; Vite 6.4.5, 2,417 transformed modules, 8.66-second Vite stage. Removed public Attendance bundle no longer emitted. |
| Local Edge/Playwright, existing installed harness | **Passed** at 1440px and 390px: no public check-in links/actions, no horizontal overflow; mobile menu opened; direct `/attendance` redirected to `/`; no page errors. All external requests blocked. |
| Visual inspection | Desktop/mobile full-page screenshots reviewed: retained navigation, content, visit section/schedule action and responsive geometry. External font loading and other browsers not certified. |
| Source reference search | No remaining production public-page import or `/attendance` link. Test and historical references intentionally remain. |

Initial focused run had 23 passes/1 failure because the new test expected `/#worship`; the shared ButtonLink correctly emits the existing `#worship` anchor. Corrected the test to the actual preserved anchor contract and reran successfully without changing navigation behavior. An initial development render also emitted the existing React 18 `fetchPriority` prop warning from HeroSection; no unrelated hero edit or warning suppression was made. This did not fail the final focused/full runs or browser page-error check.

Local tests include meaningful service workflow/API, visitor pagination and SQL/auth regression coverage. Route-isolation tests do not independently prove admin authorization; the existing guard/database suites remain enabled. Browser checks were public-only with external requests blocked, not signed-in hosted acceptance. No live attendance/account/Giving records were created or changed.

Preservation comparison: checked all 315 task-entry eligible paths against raw-byte SHA-256/presence snapshots. Exactly the 12 modified files and one public-page deletion listed in section 2 changed; the only additions are this report and `src/App.test.tsx`. All other eligible paths retain their previous contents/absence, including every migration, Auth/configuration file, attendance/analytics source, prior report, dependency file and unrelated modified/untracked file. HEAD and the Git index-listing fingerprint are unchanged. `git diff --check` for affected tracked paths passed, with only existing LF/CRLF normalization notices. Ignored build output/screenshots are outside this source comparison.

No deployments, migrations, remote Supabase/settings operations, real-account operations, dependency installation, staging or commits were performed. The loopback verification server is stopped after inspection. Stop for PM review before User Management implementation or further remediation.
