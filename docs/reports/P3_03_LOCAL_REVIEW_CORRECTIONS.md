# P3-03 — Local PM Review Corrections

Follow-up: [P3-04](P3_04_ROUTER_AND_CLEAN_CI.md) supersedes this milestone's temporary Router risk disposition with targeted remediation and clean-verification evidence. Original findings and test counts below remain historical.

November 15, 2026 (Asia/Manila). Implements the authorized follow-up to [P3-02](P3_02_PM_REVIEW.md). **Local corrections only. UM-01 remains pending isolated staging acceptance. Production HOLD remains.**

## Decisions and changes

| Review item | Action |
| --- | --- |
| M1: acceptance lost during resend | Added unapplied forward migration `20261115001000_preserve_invitation_acceptance.sql`. Completion preserves an already accepted invitation while recording the independent provider operation outcome. Migration 009 is unchanged. Three new real-SQL regressions verify success/failure/reconciliation, inactive profile, ledger result and cancellation denial. |
| M2: unrealistic browser contracts | `e2e/fixtures.ts` now uses valid UUIDs and the actual handler command parser. It rejects stale revisions, advances profile/invitation revisions, and models search/status/page results. The lifecycle browser test verifies that the next command uses the refreshed revision. |
| M3: weak assertions/session fixtures | Exact status-cell and control assertions replace substring matching. Initial session is seeded once per tab. Successful logout checks SDK storage removal and protected navigation after reload. Delayed checks await the response body and render frames. The test sets mock provider state before publishing cross-tab logout to remove an event-order race exposed by the full run. |
| M4: failed logout privacy | `src/services/localLogout.ts` stores a non-secret browser access lock. Sidebar and denied-screen logout lock access and clear private data before awaiting provider logout. Login reports provider failure honestly; AdminGuard blocks retained-session re-entry, including reload and cross-tab storage events. Only successful explicit password login removes the lock. Pending logout disables login to avoid racing an unfinished sign-out. Tests cover failed logout/re-entry and successful explicit login unlocking. |
| M5: Router advisories | No dependency upgrade. Temporary disposition permits local fictional-data verification only. It does not accept production risk or authorize staging. Router remediation/compatibility review is a separate release gate, with review due before any staging-acceptance decision or November 22, 2026, whichever comes first. |
| L1: runtime absent from routine checks | Added `npm run typecheck:runtime` to CI and mocked-fetch tests loading the actual Deno entry module. Tests verify incoming-user versus service credentials, reserved email, configured callback, RPC payloads, 422 rejection, 503 reconciliation and bad-configuration refusal. No actual HTTP request is made. |
| L2: documentation drift | Corrected Giving status, labelled the historical access-priority heading, documented retained same-user UI during revalidation, and linked the original reports to this follow-up. P3-02 remains the historical review rather than being rewritten to erase findings. |
| I1: reconciliation ownership | Prepared the procedure below. Operator identity/target designation and any actual repair remain subject to separate authorization. No automated repair, account recreation or new operator authority was added. |

The browser lock is a local privacy safeguard, not an authorization mechanism. Removing browser storage cannot bypass server/SQL approval. It does not revoke sessions on other devices. Login is disabled while this tab's provider logout is in flight. After reload or interruption the persisted lock still blocks private routes, but the login form allows explicit fresh authentication and reports the unconfirmed logout. A working retained token never clears the lock automatically.

## Reconciliation procedure prepared for the staging operator

1. Stop retries/resends for the affected operation. Preserve its ID, command, invitation/profile revisions and recorded outcome. Use the approved isolated target only and keep identities, email addresses, links and credentials out of shared evidence.
2. Under separately authorized read-only access, inspect the operation/invitation/profile/audit chain and the provider identity state. Determine whether the provider call and database completion each happened. A timeout or pending record is not proof that no email/account was created.
3. If outcome remains uncertain, leave it blocked and escalate to the designated System Operator and PM. Do not reuse a different operation UUID to work around the block, adopt an existing identity, delete/recreate an account, or activate on email matching alone.
4. Prepare a concrete repair proposal with the observed state, intended invariant, exact affected records, transaction/rollback plan and sanitized verification checks. Obtain separate approval before any write. This procedure deliberately supplies no generic repair SQL because the correct repair depends on the observed partial failure.
5. After an approved repair, verify acceptance remains distinct from activation, no duplicate provider request occurred, current approval still gates database access, and an audit trail remains. Record the result before any retry.

If the designated operator is unavailable, stop management work and obtain a reviewed rotation/recovery procedure. Bootstrap still refuses silent replacement. Retention, provider/full-database recovery ownership and custody remain release decisions.

## Verification

The three new SQL race cases were observed failing before migration 010: two returned `provider_accepted`, one returned `reconciliation`, all instead of `accepted`. After the correction, the focused SQL/authentication run passed **45 tests in 6 files**. The runtime/re-login run passed **6 tests in 2 files**.

The first expanded browser run passed 17 of 18 cases and exposed a fixture race: the test published cross-tab sign-out before changing the mock provider's session state. Provider state now changes first; the assertion and timeout were preserved. This was a harness-order correction, not an application authorization exception.

| Verification | Result |
| --- | --- |
| Full unit/integration suite | **345 passed, 67 files**, 106.29 seconds. |
| Final focused auth/runtime suite after interrupted-logout handling | **25 passed, 6 files**, 13.29 seconds. |
| Final browser suite | **19 passed**, 24.3 seconds. |
| Application/browser typecheck | Passed. |
| Trusted runtime typecheck | Passed. |
| Final production build | Passed, 2,423 modules, 9.17-second Vite stage. |
| Logout negative control | Temporarily disabled the actual logout-status read; both new failure/interruption browser tests failed. Restored exact source in `finally`, then reran all 19 browser scenarios successfully. |
| Diff whitespace | `git diff --check` passed. |

Existing prior reports' 338/16 counts are historical. The full suite passed before the small interrupted-logout refinement; affected auth/runtime tests, all browser tests, all typechecks and the build were rerun after that refinement. CI is configured but its first hosted run remains pending. No clean-checkout or hosted verification is claimed.

Files changed: new migration 010; `src/services/localLogout.ts`; `src/layouts/admin/SidebarAccount.tsx`; `src/features/auth/AdminGuard.tsx`, `useLogin.ts`, `Login.test.tsx`; `src/pages/Login.tsx`; `src/test/database/userManagement.test.ts`; new `src/test/server/userManagementRuntime.test.ts`; `e2e/fixtures.ts`, `users.spec.ts`; `package.json`; `.github/workflows/test.yml`; current architecture/access/security/database/project/testing documentation and follow-up notices in the relevant reports. No dependency versions or lockfile changes were needed for this correction task.

Commands:

```sh
npm test -- --maxWorkers=2
npm run test:e2e
npm run typecheck
npm run typecheck:runtime
npm run build
```

## Remaining gates and next task

Review the local correction evidence, then scope **P3-04 — Router advisory remediation and clean CI verification**. Keep the two production Router package findings open until a targeted change or explicit release-risk decision is reviewed. The prior advisory analysis remains in P3-02; this task neither changes the installed versions nor assumes the browser-only architecture eliminates every risk.

Only after PM review should separately authorized disposable staging verify migrations 009–010, actual Deno/gateway/Auth behavior, invitation delivery/acceptance, provider/database partial failures, genuinely concurrent PostgreSQL connections and retained-token database denial. No deployment, remote migration, real invitation/account action, MFA change, staging/commit or unrelated-work discard occurred in this task.
