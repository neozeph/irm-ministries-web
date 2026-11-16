# P3-02 — PM Review of UM-01 and P3-01

Date: November 15, 2026 (Asia/Manila). Review only. Application, tests, migrations, dependencies and configuration were not changed. No Supabase connection, deployment, account operation, secret inspection or Git index operation occurred.

## Executive assessment

**Request changes before staging acceptance.** The local authorization design is sound in the reviewed paths: management requires the active, privately designated System Operator at both the trusted server and SQL boundary. Ordinary active administrators receive a restricted account list, not management authority. Invitation provisioning, application acceptance and activation are separate operations. No Critical or High finding was confirmed.

One lifecycle defect was reproduced: a late resend result can erase acceptance recorded while the provider request was in flight. The browser foundation is useful, but its fixtures permit account-change commands that the real server rejects. Several assertions also provide weaker protection than their test names imply. Failed logout retains the private interface, and routine CI does not check the actual trusted runtime entry point.

UM-01 remains **locally implemented, with corrections required, pending isolated staging acceptance**. P3-01 is **conditionally accepted as local infrastructure, with test-quality corrections required**. Neither is hosted verification or production readiness. Production remains HOLD.

## Review scope and evidence method

Read `docs/AGENTS.md`, `docs/feature-workflow.md`, `docs/e2e-testing.md`, current architecture/security/access guidance, implementation reports, and the actual frontend, handler, Deno transport, migration, bootstrap, test and CI files. Root `AGENTS.md` does not exist. The supplied Clio/Convex instructions describe another project and do not authorize remote work here. Generic mutation instructions were not executed because this task explicitly forbids application/test changes.

This review used source inspection and two disposable local probes without editing source: the real command parser, transpiled in memory, and PGlite applying the existing migration chain to fictional in-memory identities. A read-only `npm.cmd audit --json --ignore-scripts` lookup and maintainer advisory pages supplied current dependency details. The initial restricted audit request failed; the permitted retry returned the advisory report with exit 1 because vulnerabilities were found. No package installation or upgrade occurred.

The previous full-suite results, 338 Vitest tests and 16 browser tests, are historical evidence from P3-01, not fresh runs claimed by this review. Full suites/build and hosted CI were not rerun. The local probes establish the two specific results below, not hosted behavior.

## Findings

Severity: Critical/High indicate confirmed severe exposure or major integrity failure. Medium indicates a material correctness, security-contract or verification gap. Low indicates narrower reliability/documentation issues. Informational records an explicit operational boundary.

### M1 — Medium: resend completion can overwrite confirmed acceptance

**Evidence:** `supabase/migrations/20261115000900_user_management.sql:106–112` reserves resend work, `:157–171` permits acceptance while that work is pending, and `:151–153` later sets the invitation state from the provider outcome without preserving a concurrently recorded `accepted` state. The operation-row check at `:142` only checks operation completion, not invitation-state progression.

**Reproduction:** provision a fictional inactive invitee, make the invitation eligible for resend, begin resend, confirm acceptance as that invitee, then finalize the resend as failed. Executing those existing SQL functions in PGlite produced:

```text
After acceptance during resend: state = accepted
After late resend failure:      state = provider_accepted
Profile remains inactive:      is_active = false
```

A successful late resend also unconditionally assigns `provider_accepted`; reconciliation assigns `reconciliation`. This interleaving does not require simultaneous database connections because the provider call creates a gap between reservation and completion.

**Practical impact:** an invitee can complete setup and acceptance successfully, then disappear from the activation-ready state. The operator sees a misleading lifecycle and may be unable to activate without another acceptance or manual repair. This is not an automatic-activation bypass. It can also invalidate the documented claim that an accepted invitation cannot subsequently be cancelled, because the state can regress to a cancellable state.

**Required correction:** make provider completion preserve or explicitly reconcile later lifecycle transitions. Add a local SQL regression for acceptance between resend reservation and each completion outcome. Existing tests at `src/test/database/userManagement.test.ts:83–96` cover sequential resend/cancel, and `:157–166` covers initial provisioning before acceptance; neither covers this interleaving.

### M2 — Medium: browser fixtures accept commands rejected by the real server

**Evidence:** `e2e/fixtures.ts:5–9,21` uses `Alex`, `Blair` and `Casey` as account/invitation IDs. `:49–61` accepts these targets without command validation and updates rows. `e2e/users.spec.ts:45` explicitly expects target `Casey`. The real parser requires UUID targets at `supabase/functions/user-management/handler.ts:19,32–35`.

**Reproduction:** invoking the existing `parseCommand` in memory with an otherwise valid operation UUID/revision rejected `activate/Blair`, `deactivate/Alex`, `resend/Casey` and `cancel/Casey` with `Invalid account change`.

The mock also leaves `updated_at` unchanged after lifecycle mutations, while the real profile trigger updates it (`supabase/migrations/20261110000100_member_foundation.sql:82–95`). It ignores list filters/page arguments (`e2e/fixtures.ts:44–47`). These simplifications prevent the suite from detecting invalid targets, revision-refresh mistakes and list-contract drift.

**Practical impact:** green browser tests currently demonstrate UI plumbing against a more permissive contract than the deployed endpoint. They cannot be used as evidence that those commands will pass server validation.

**Required correction:** use valid fictional UUIDs, maintain the revisions consumed by subsequent commands, and check outbound command shapes at the HTTP boundary. Keep mocks focused on the scenarios exercised rather than rebuilding the whole database. Add an adapter/handler contract check that would reject malformed targets. Clarify that filtering/pagination are currently covered elsewhere, not by these browser fixtures.

### M3 — Medium: session and final-admin assertions can miss their named regression

**Evidence:**

- `e2e/users.spec.ts:75–82` forces a generic 409 and checks that a whole row contains `active`. Both `inactive` and `deactivated` contain that substring. It does not check the exact status cell, absence of success, or unchanged management control.
- `e2e/users.spec.ts:100–105,150–154` waits for the HTTP response event, then immediately checks absence/presence. That event does not by itself establish that the SDK promise and React state updates have finished. An already-true negative assertion can pass before a late update occurs.
- `e2e/fixtures.ts:27–30` seeds the session on every document navigation. The post-logout navigation at `e2e/users.spec.ts:104` therefore creates a fresh fictional session; denial is obtained through the mock's `signedIn` flag rather than proving the original local session was removed persistently.

**Practical impact:** the suite may remain green while a status changes incorrectly or a stale response affects the interface after the assertion has completed. The logout tests are useful UI checks but do not prove persistent SDK-session removal across a reload.

**Required correction:** assert exact status/control outcomes and no false success, synchronize delayed-response assertions with completed application processing, and seed only the intended initial session. Cover subsequent entry as another fictional account and an actual absence of the old stored session. Add targeted negative controls when fixes are authorized. The earlier page-suppression mutation proves tests need the page, not that each security assertion detects its particular regression; P3-01 already acknowledges this distinction.

### M4 — Medium: failed sidebar logout leaves private account data visible

**Evidence:** `src/layouts/admin/SidebarAccount.tsx:33–40` awaits sign-out and throws on its error before clearing private cache or navigating. Its error path only sets feedback. `src/features/auth/AdminGuard.tsx:154–163` clears cache before sign-out on the denied screen, so the two logout paths differ. The session contract at `docs/ADMIN_ACCESS.md:88` requires clearing private state immediately on logout and reporting remote failure without restoring private UI. `src/layouts/admin/SidebarAccount.test.tsx:13–40` and `e2e/users.spec.ts:108–114` cover only successful logout.

**Practical impact:** someone trying to leave a shared workstation can click Sign out, encounter a provider/network failure, and leave the account list or other private data on screen. The UI accurately reports failure, but it does not meet the stated local privacy behavior. This is an inherited shell issue affecting UM-01, not proof of an authorization bypass.

**Required correction:** implement and test the documented local privacy behavior for unsuccessful logout, including preventing immediate private re-entry from a retained session. Preserve truthful feedback about remote/provider logout. If PM chooses a different behavior, explicitly resolve that policy before staging acceptance rather than silently treating the success-only test as complete.

### M5 — Medium: production Router dependencies have unresolved advisories

**Evidence:** `package.json:31` declares production `react-router-dom`; `package-lock.json:3860,3875` resolves `react-router` and `react-router-dom` to **6.30.6** without a development-only flag. The fresh npm audit reports both as moderate. Full assessment follows below.

**Practical impact:** shipped frontend dependencies remain affected even though current application usage substantially limits demonstrated exploitability. Calling these development-only Playwright issues would be incorrect.

**Disposition:** record PM risk ownership and a targeted dependency-remediation task. A major upgrade is not automatically authorized or required merely to inspect a disposable staging environment. Remediation or explicit time-bounded risk acceptance is required before accepting release readiness. No packages were changed.

### L1 — Low: CI omits the trusted runtime entry point's static/transport checks

**Evidence:** `.github/workflows/test.yml:15–18` runs unit tests, typecheck, build and browser tests. `package.json:15`, `tsconfig.json:16` and `e2e/tsconfig.json:12` cover application/browser sources. The server tests import `handler.ts` (`src/test/server/userManagement.test.ts:3–15`), but not `supabase/functions/user-management/index.ts`. The latter owns service RPC arguments, provider HTTP behavior and required configuration (`:9–51`). Its Deno declaration exists at `supabase/functions/user-management/runtime.d.ts:1–7`. The UM-01 report records a separate manual static check, not a routine CI step.

**Practical impact:** a later typo or transport mismatch in the privileged entry point can evade all routine green checks and first appear after deployment. This does not establish that today's entry point fails.

**Required correction before declaring staging-ready:** make the existing static runtime check reproducible and include it in routine verification. Add local mocked-fetch tests for entry-point configuration/RPC/provider wiring where practical. Real Deno/gateway/provider execution still belongs to separately authorized staging acceptance.

### L2 — Low: historical and current documentation remain easy to confuse

**Evidence:** `docs/ARCHITECTURE.md:19` describes Giving as a demonstration while its newer section at `:17` describes connected Giving. `docs/ADMIN_ACCESS.md:8` still says account management is not implemented, under a current-priority heading, although the top section supersedes it. `docs/SECURITY.md:47` says the guard clears access while rechecking, whereas `src/features/auth/AdminGuard.tsx:32–39,47–53` intentionally retains an already-resolved interface for same-user renewal/foreground checks. `docs/reports/USER_MANAGEMENT_IMPLEMENTATION.md:138,143–155` describes lifecycle guarantees without the resend race in M1.

**Practical impact:** PM or staging operators can mistake an old proposal for the current acceptance contract. Top-level supersession notices help, and both completion reports correctly retain production HOLD, but the wording still overstates some behavior.

**Correction:** after fixes are authorized, reconcile current-state statements and explain retained same-user UI during revalidation. Update the lifecycle report with the race resolution. No existing documentation was edited during this review.

### I1 — Informational: manual reconciliation and operator recovery remain policy gates

**Evidence:** migration 009 `:95–97,110,142` prevents automatic replay/overwriting completed operations; `supabase/operations/designate_system_operator.sql:7–10` refuses operator rotation. `docs/reports/USER_MANAGEMENT_IMPLEMENTATION.md:194–197,218–225` explicitly leaves repair/reissue, rotation, retention and recovery decisions open.

**Practical impact:** a stuck pending/reconciliation record, expired invitation, or unavailable designated operator can require privileged intervention. Fail-closed behavior is safer than blind reissue, but a staging operator needs a reviewed evidence/recovery procedure before intentionally injecting these failures. This report does not authorize a repair or require an unapproved recovery UI.

## UM-01 acceptance assessment

| Acceptance area | Assessment and implementation evidence |
| --- | --- |
| System Operator-only management | Supported locally. Provider-verified actor and current access checks: `supabase/functions/user-management/handler.ts:47–55,73`. SQL rechecks designation and active profile under lock: migration 009 `:90–91,138–139`. Actor/role/redirect injection rejected at handler `:23–35`. |
| Active administrator read-only list | Supported locally. Migration 009 `:53–82` requires current active approval, bounds inputs, omits emails and includes orphan invitations only for the operator. Browser roles cannot execute management RPCs (`:174–178`). UI controls use server operator state at `src/features/users/UsersPage.tsx:34,46,63–69`. |
| Invitation → acceptance → activation | Supported in the ordinary path, correction required for M1. Reservation precedes email; provider success creates an inactive profile (`:100–105,145–152`), own-session acceptance does not activate (`:157–171`), and activation checks acceptance/prior approved lifecycle (`:121–127`). Password setup invokes acceptance separately at `src/features/auth/AdminSetupPage.tsx:38–43,81–95`. |
| Deactivation and final-active-admin protection | Supported by source/local SQL tests, real concurrency pending. Reason, target revision, self-action denial and active count are checked inside the profile lock (migration 009 `:90,114–127`). Existing audit trigger makes profile mutation/audit atomic. Singleton operator plus self-deactivation denial also prevents this endpoint from removing its own final operator. |
| Server/database enforcement | Supported in reviewed local paths. Private-table access revoked and RPC grants narrowed (migration 009 `:27–29,174–178`), security-definer search paths pinned. Existing RLS uses current active profile, not editable metadata or token approval claims. Password-only helper remains unchanged (`supabase/migrations/20261110000200_password_only_admin.sql:4–9`). |
| Idempotency and stale revisions | Supported locally. Actor/command/request bound to operation ID (`:93–98`), stale invitation/profile revisions rejected (`:107–108,114–115`), no blind provider replay. Browser creates a new UUID per user submission (`src/features/users/UsersPage.tsx:38`); it is not a persisted cross-reload retry client. SQL restrictions contain unsafe duplicate invitation attempts. |
| Rate limits and reconciliation | Ten recorded operations/minute and configured resend cooldown exist (`:99,111`). This is an authenticated operator operation limit, not a general gateway/invalid-request rate limiter. Handler distinguishes provider rejection from ambiguity (`handler.ts:78–86`). Manual repair remains open, and M1 requires correction. |
| Session privacy | Successful sign-out, identity-change cache clearing and late-success epochs exist (`src/services/queryClient.ts:16–21`, `src/features/auth/AdminGuard.tsx:25–40`, `src/features/users/useUsers.ts:15–21`). Failure behavior needs M4; browser evidence needs M3. Deactivation does not revoke provider sessions or retract downloaded data, as documented. |

PGlite tests exercise real local SQL, but `src/test/database/userManagement.test.ts:139–149` explicitly notes that competing operations are queued on its connection. `:126–128` also inspects source for the lock/final-admin branch. These are useful evidence, not a certification of multi-connection scheduling or gateway enforcement.

## P3-01 acceptance assessment

| Area | Assessment |
| --- | --- |
| Repository ownership and separation | Accept. Exact Playwright 1.65.1 dependency/lockfile, root config and `e2e/` specs are separate from Vitest's `src/**/*.test.{ts,tsx}` selection (`vitest.config.ts:9`). No temporary import remains in the legacy probe. |
| Server lifecycle | Accept by configuration/source and prior local evidence. `playwright.config.ts:19–24` owns startup and refuses server reuse. `scripts/e2e-server.mjs:10–15` binds loopback/strict port and handles cleanup signals. Port availability, startup/shutdown and OS process behavior still need the first clean Linux CI run. |
| Isolation and fictional data | Accept for current app HTTP paths. Fixed inline Supabase URL/key overrides (`scripts/e2e-server.mjs:6–9`), service workers blocked (`playwright.config.ts:14`), strict HTTP origin interception (`e2e/fixtures.ts:32–64`), no real accounts/credentials. This is application-level HTTP isolation, not an OS network sandbox or certification of arbitrary future transports/proxies. |
| Reliability and assertion quality | Changes required: M2 and M3. Accessible selectors, per-test contexts/data, one worker, no arbitrary sleeps and zero retries are appropriate. Screenshots/traces retain useful fictional failure evidence. |
| Critical workflow coverage | Useful access, validation, confirmation, status and error-feedback coverage. It does not exercise browser setup/acceptance, actual handler/SQL enforcement, realistic stale revision evolution, token expiry, logout failure or a real second-account login. Some are locally testable gaps, not inherently staging-only work. |
| CI correctness/reproduction | The declared Node 24/npm-ci/Chromium-with-system-dependencies sequence and failure uploads are coherent (`.github/workflows/test.yml:8–26`). No secrets or deployment step is present. Runtime check gap L1 remains. Hosted execution and a genuinely fresh checkout install have not been observed; do not call either complete. Coverage baseline remains outside completed P3-01 scope. |

## Dependency vulnerability assessment

The audit returns **two affected package entries**, not two unrelated vulnerable tools: direct production `react-router-dom@6.30.6` inherits findings from production `react-router@6.30.6`, which has **two advisories**. Neither is marked development-only. No High/Critical advisory was returned by this lookup. An audit result is a known-advisory inventory, not proof of exploitation or a complete supply-chain review.

| Advisory | Severity, affected versions and fix | Application-specific assessment |
| --- | --- | --- |
| [GHSA-wrjc-x8rr-h8h6 / CVE-2026-53669](https://github.com/remix-run/react-router/security/advisories/GHSA-wrjc-x8rr-h8h6): unexpected external navigation through attacker-controlled paths, bypassing the earlier CVE-2025-68470 fix. | Moderate, CWE-601. Affected `>=6.0.0 <7.18.0`, patched `>=7.18.0`. GitHub's reviewed database reports CVSS v4 5.1; npm's returned record has no meaningful CVSS score. | Runtime package is affected. Reviewed navigation uses fixed local destinations or paths prefixed with `/admin/...`, for example `src/pages/Login.tsx:37`, `src/layouts/admin/SidebarAccount.tsx:38`, and `src/features/members/components/MemberProfileLink.tsx:16`. No attacker-controlled full return URL reaching navigation was identified. Exploitability is therefore not demonstrated here; future return-path handling could expose it. |
| [GHSA-337j-9hxr-rhxg / CVE-2026-53666](https://github.com/remix-run/react-router/security/advisories/GHSA-337j-9hxr-rhxg): unexpected client constructor execution through manipulated SSR error hydration. | Moderate, CVSS v3.1 6.1; npm classifies CWE-470. Affected `>=6.4.0 <7.18.0`, patched `>=7.18.0`. | Maintainer explicitly excludes Declarative Mode. This application uses `ReactDOM.createRoot` with `BrowserRouter` (`src/main.tsx:9–14`), not SSR error hydration. The advisory's documented triggering architecture is absent in the reviewed app. It remains an affected installed version, with this reachability limitation recorded. |

The [reviewed advisory database](https://github.com/advisories/GHSA-wrjc-x8rr-h8h6) provides the open-redirect CVSS score. Sources were checked during this review. npm suggests `react-router-dom@7.18.5` as an available **major** upgrade; that suggestion is not a compatibility assessment. Plan a targeted Router migration/regression review or record explicit temporary risk acceptance. Do not run a blanket force upgrade. No dependency was changed.

## Required work before staging acceptance

1. Correct M1 and add real-SQL interleaving regressions for resend success/failure/reconciliation after acceptance.
2. Correct M2 fixtures and add a test that catches invalid outbound commands and stale revision reuse.
3. Correct M3 exact-state/session synchronization assertions, and add failure/re-entry coverage. Resolve M4 failed-logout behavior against the documented privacy contract.
4. Make the trusted runtime static check repeatable and part of routine CI (L1). Exercise its transport wiring locally before calling it staging-ready.
5. Update affected completion/current-state claims after corrections. Agree on an operator-owned reconciliation/recovery procedure and record dependency risk disposition. Package upgrades require a separate authorized change.
6. Rerun affected suites, the full unit/integration and browser suites, both typecheck scopes, runtime static checks and production build. Obtain PM review of the corrected evidence before approving staging actions.

These are recommendations for a subsequent authorized task. No fixes or roadmap edits were made in this review.

## Items requiring isolated staging verification

- Actual target migration compatibility/history, PostgREST exposure and ACLs, service-role RPC access, provider-verified bearer identity, Edge gateway settings and Deno execution. Never weaken JWT checks to make deployment pass.
- Supabase invitation/resend behavior for the target version, real redirect allowlisting, application/provider expiry differences and mail-provider failures. Upstream [Auth invite source](https://github.com/supabase/auth/blob/master/internal/api/invite.go) re-invites unconfirmed users and rejects confirmed users; that is a transport assumption to verify against the selected target, not a remote check performed here.
- Disposable invite acceptance/password/session flow, confirmation before profile binding, resend/acceptance interleavings, independent activation and cancelled/expired-link denial. Local regression tests should precede these checks.
- Genuine separate-connection PostgreSQL locking, timeout/cancellation, stale target races and audit rollback under realistic concurrent requests. Retained valid tokens must lose database access after deactivation commits.
- Real provider/database partial failures and the reviewed manual reconciliation procedure. Verify no duplicate email/account creation from retries and preserve operation/audit evidence.
- Hosted email/setup/recovery/session behavior and regressions across existing protected modules. Use fictional identities and disposable data only. Do not use real administrator accounts or production as staging.

The first hosted Linux CI run and a clean-checkout installation are also pending, but require no Supabase environment and must not be confused with staging-only verification. Real-data retention, backup custody, provider recovery, operator rotation and eventual production release require separate PM decisions.

## Recommended next roadmap task

**P3-03 — Local UM-01 lifecycle and E2E contract corrections.** Scope it to M1–M4, the reproducible runtime check, focused regression evidence, documentation corrections and explicit dependency-risk disposition. Submit those results for PM review. Only after acceptance should a separately authorized disposable Supabase staging task begin. Production remains HOLD.
