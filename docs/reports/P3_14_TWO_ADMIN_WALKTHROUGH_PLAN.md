# P3-14 - Fictional two-administrator staging walkthrough

November 17, 2026 (Asia/Manila). **Walkthrough concluded with the documented evidence limits. Both deactivated accounts were manually denied access and signed out. Four fictional records and audit history are retained.** [P3-15](P3_15_EXPIRED_INVITATION_RENEWAL.md) records renewal and activation. Production HOLD. User retains push control.

## Purpose and target

Prove that two ordinary active administrators can use the actual browser UI to share and edit the same member, service-attendance and Giving records. This closes a P3-11 coverage gap; local cross-admin SQL tests alone do not establish this hosted interaction. Only staging afzxkbamwjmrvnhgfozs at http://localhost:5173 is in scope. The launcher must validate that exact project before starting.

Fresh read-only baseline: zero members/services/attendance/Giving records, five categories, nine Auth users, seven profiles, seven invitations, twenty management operations and one designated operator. Thirteen migrations and all eight public-table RLS controls remain installed. Recheck before executing; if the dataset/account evidence changes, inspect instead of resetting it.

November 17 walkthrough checkpoint: the user confirmed A's dashboard opens after sign-in. Read-only staging inspection verified fourteen migrations, four active profiles (the two existing accounts plus A/B), one designated operator, protected-table RLS and zero business records. The baseline counts above describe the earlier pre-invitation checkpoint. No manual business write or cross-account visibility is claimed yet. Next: A creates the single approved fictional member through the UI.

Member checkpoint: the user confirmed persistence after refresh. Read-only staging verified exactly one member matching the approved name/category/status/date and one creation audit attributed to A. Services, attendance and receipts remain zero. Next is service creation and an explicit not-present attendance row through A's UI. Cross-account behavior remains unverified.

Attendance checkpoint: the user confirmed unchecked after refresh. Hosted inspection found exactly one service and attendance row with `is_present=false`, and no receipts. The actual service is November 16 at 08:00, differing from the fixture's 08:14. The exact-time assertion failed and is not counted as passed. Retain this service for the walkthrough; whether the input changed remains a user question. No record was repaired or recreated. IDs are checkpointed locally for subsequent checks.

The user confirmed entering 08:00. This resolves the discrepancy as a manual fixture variation, with no evidence of an application defect. Subsequent checks use the existing service ID and its actual time. Giving creation is still pending user confirmation.

Giving checkpoint: the user confirmed persistence. Read-only inspection found exactly one member, service, attendance and receipt. The receipt matches the approved date/member/type/Cash/PHP 100 and has creation attribution to A. Its service ID is null. Code inspection shows new Giving entries are intentionally date-based (`GivingForm.tsx`), with no service selector; existing service links are only preserved on unchanged-date edits. This contradicts the plan's linked-receipt assumption and the local validator's linked fixture. No direct repair or application change was made. Continue testing shared access with the actual receipt; successful hosted service-linked coverage cannot be claimed. IDs/revision are retained in the ignored business checkpoint.

B checkpoint: the user confirmed seeing A's records and then completing edits. Read-only inspection verified the edited member name, present attendance and PHP 125 receipt, with one row in each table. Member and Giving update audits identify B, and both revisions advanced. The actual receipt remains date-based/unlinked. A's original dialog must remain open for the next stale-write attempt. No stale rejection or final A refresh is claimed yet.

Stale-attempt checkpoint: the user reported A's PHP 130 attempt returned “Save could not be confirmed. Refresh records before retrying; your draft has been retained.” Read-only postflight verified PHP 125, unchanged receipt/member revisions from B's checkpoint, present attendance and exact counts. No overwrite or duplicate occurred. The manual response is generic; no request trace was captured to independently distinguish a stale-revision rejection from another request failure. Specific stale-revision enforcement is established by the local tests; this hosted evidence establishes preservation after the reported attempt. A's refreshed view and logout checks remain pending.

The user then confirmed A's refreshed view shows all three B edits. Cross-account visibility/persistence passes. Remaining manual gates: read-only account controls in both sessions, sign-out and protected-route redirect. Deactivation is conditional on both sign-outs; it has not occurred.

## Cleanup checkpoint

The user explicitly confirmed both account lists loaded with disabled management controls, both sign-outs and both protected-route redirects. The approved deactivation command then succeeded for A and B, with fresh revisions and the scoped walkthrough-complete reason. Read-only status verified both inactive/non-operator. Final data retains one member/service/attendance/receipt, B's edited name, present attendance and PHP 125, with unchanged B revisions and retained audit attribution. Four business records, two pre-existing active profiles, one operator, fourteen migrations and enabled RLS remain. No records/accounts/audit history were deleted.

An attempted read-only authenticated-role postflight could not run because the CLI database connection lacks permission to assume that role. No grants were changed and no user sessions were generated. Hosted denial after deactivation remains pending a manual sign-in check for A and B; the user has been asked to verify Access denied and sign out. The date-based receipt and untraced generic stale-save response remain the limitations recorded above. Production, commit and push remain untouched.

## Final assessment and next task

The user confirmed both deactivated accounts showed Access denied and were signed out. Final read-only account status independently confirms both remain inactive and non-operator. This closes the manual denied-access gate; the unavailable SQL role probe is not reported as a pass.

Shared reads/edits, persistence, B's member/Giving audit attribution, preservation of PHP 125 after A's reported failed stale attempt, read-only account management, logout and deactivated-account denial pass within the stated evidence limits. The fixture used 08:00 by explicit user input. New Giving entries are date-based and unlinked, so the plan's linked-receipt scenario remains unverified. The generic save error and unchanged revision establish preservation, not a captured hosted stale-error response. No production acceptance is implied.

Next roadmap task: review the current renewal/setup/tooling/documentation delta, refresh the source handoff, and have the user commit/push it for PR and CI verification. The old P3-12 file/hash manifest predates this work and must not be reused as the current selection. Preserve existing changes and exclude ignored staging checkpoints and credentials. After CI review, PM should assess the recorded limitations and remaining operational release gates. Production remains HOLD.

## Exact proposed account scope

Two NEW test accounts labelled Fictional P3-14 Admin A and Fictional P3-14 Admin B, using two explicitly approved +irm-a and +irm-b aliases of the user's existing controlled Gmail inbox. Actual recipient addresses are runtime-only and will not be embedded in source or reports. [Google documents plus-addressing](https://support.google.com/a/users/answer/9282734?hl=en): adding a plus tag before @ routes to the same inbox. Provider acceptance/distinct identities must still be verified, not assumed.

The cancelled P3-10/P3-13 account remains cancelled/inactive. The earlier failed/reconciled and accepted accounts are untouched. These are new explicitly approved recipients, not a retry/repair bypass.

Account preparation, only after approval:

1. Verify both exact alias addresses have no existing Auth identity, profile or invitation. Check staging SMTP/rate settings without reading/displaying credentials and allow for exactly two invitation messages. Do not raise rate limits or automatically resend on failure.
2. Use the existing owned fictional System Operator through the reviewed deployed Edge workflow to invite each recipient once, each with a recorded operation UUID. Persist sanitized IDs before requests in a new ignored P3-14 manifest; refuse checkpoint reruns and stop on uncertain results.
3. The user opens each newest invitation, sets passwords privately and stops at approval-required. The assistant never enters passwords or reads links/browser sessions. Verify the two identities are distinct, invitations accepted and profiles inactive. Do not bypass or alter MFA/callback/signup settings.
4. Conditional on verified acceptance, activate only these two exact profiles through the reviewed operator command with their current revisions. They become ordinary active staging administrators with full existing business permissions, including existing settings/data functions. Neither becomes System Operator. The designation is unchanged.
5. The user signs into A and B in two isolated browser contexts (for example a normal window and an incognito window). Do not copy cookies, localStorage or tokens across contexts. Verify both can enter the workspace and both have read-only account-management controls.

This approval must cover both invitations, conditional activation after acceptance, and later scoped deactivation. No direct Auth creation/adoption or profile writes replace the invitation process.

## Exact fictional dataset

The reviewable [business-fixture.json](../testing/p3-14/business-fixture.json) defines the inputs. Create through the existing UI as account A, not a privileged bulk seed:

| Record | Values |
| --- | --- |
| One member | Fictional P3-14 Shared Member; YWAP; active; added on 2026-11-16; leave phone/address empty. |
| One service | 2026-11-16 at 08:14. This is a labelled fictional test, not a change to the church's worship schedule. |
| One attendance entry | That member in that service, initially not present. |
| One Giving entry | That service/date and member; Offering; Cash; PHP 100.00. |

Expected business counts after creation: one member, one service, one attendance entry and one receipt. Record IDs and revisions in the ignored run manifest; never recreate uncertain work using fresh UUIDs. If UI attendance editing creates the row only on selection, record the actual initial value and explicitly set not-present before the edit check. Stop on unexpected duplicates. No real names, contact details, addresses, donor details, production exports or real financial data are allowed.

## Manual walkthrough and expected assertions

1. A creates the four records once and observes PHP 100.00. A opens that receipt's edit dialog and keeps its old revision available while B edits it.
2. B refreshes and sees the same exact records, despite being neither creator nor operator. B changes the member name to Fictional P3-14 Shared Member - verified B, marks the member present, and updates the existing receipt to PHP 125.00. There is still exactly one receipt.
3. A tries PHP 130.00 from the stale receipt form. The request must be rejected without overwriting B's saved PHP 125.00. If it succeeds, stop and report a defect; do not conceal it by repairing the amount.
4. A closes the stale form and reloads each relevant page. Confirm B's member name, present attendance, one receipt and exact PHP 125.00 total/Offering total. Refresh is explicit; this does not assume real-time cross-browser updates.
5. Verify both account lists remain read-only for management. Sign out both contexts. Direct private-route access must redirect to login. User confirmations are manual evidence, not an automated trace.
6. Read-only hosted postflight targets only the recorded IDs: verify exact values/counts, changed revisions and member/Giving audit attribution to B. Attendance attribution is limited to the actual implemented audit contract; do not invent an attendance audit event. Verify unrelated account/invitation state and RLS/grants are unchanged.

The assistant should not inspect authenticated browser screenshots showing secrets. Optional visual evidence must contain only fictional records, never password inputs, reset links or session data.

## Retention and completion

After both sign-outs, use the existing operator command to deactivate only A and B with fresh revisions and reason P3-14 walkthrough complete. This is conditional cleanup included in the proposed scope, not deletion or operator rotation. Verify new business access is denied while the designated operator and other existing profiles are preserved. Account-management operations and all audit entries remain intact.

Retain the four clearly fictional business records and the two inactive test identities in disposable staging until PM retention/disposal review. Keep the final PHP 125.00/present/name values as evidence. Do not invoke restore/erase, truncate tables, delete Auth identities, strip audit history or attempt to return global counts to zero automatically. Future cleanup requires a separate concrete scope. No production dataset is touched.

## Local preparation evidence

[scripts/verify-business-fixture-local.mjs](../../scripts/verify-business-fixture-local.mjs) loads all actual migrations into disposable local PGlite, provisions two fictional ordinary-admin fixture profiles and verifies this exact dataset. B reads/edits A's records, A's stale receipt update is rejected, A sees B's changes, counts remain exact, no System Operator exists in the local scenario, and the actual member/Giving audit actor is B. No network/provider or hosted database client is used by this validator.

The validator passed. Removing B's member write made its final assertion fail; the exact source was restored and the validator passed again. Existing full-suite evidence remains 384 tests/70 files and 21 browser scenarios from P3-11; no fresh full regression run is claimed for this preparation. Application, migrations, dependencies and policy remain unchanged.

Fixture SHA-256: f679aeb6e72e4851d176418d842872d5a980dce23b038eeca89640c164949ec0

Local validator SHA-256: 0112165c7dade2ec98b969a4510f327b9102dcee843b5b74cd56836494906b0b

## Approval boundary and next action

P3-11 explicitly requires separately approved fictional records for the hosted walkthrough. Review the exact two-recipient/conditional-activation/deactivation scope and four records above before any hosted write. Once approved, prepare the target-pinned invitation checkpoint, invite the two approved aliases, and hand password setup to the user. No fixture is seeded by approving a document alone if the accounts/target are unavailable; stop and inspect changed evidence first. Production release, account-manager rotation and commit/push remain outside this task.

## Approved execution - invitation phase

The user explicitly approved the two-alias/four-record walkthrough, conditional activation after acceptance and scoped later deactivation. The fixed staging launcher was validated and started on localhost:5173. A read-only sparse config diff confirmed Brevo host/port, email limit 10/hour, preserved TOTP settings and no signup/callback drift. No configuration was pushed.

scripts/staging-business-accounts.mjs provides explicit invite/status/activate/deactivate phases for only this approved run. It pins staging, checks the existing run-owned fictional operator, validates the exact alias pair at runtime, requires fresh identities/invitations and a zero-business-data/thirteen-migration baseline before sending, records UUIDs before provider work and refuses invitation checkpoint replay. Acceptance and inactive-state checks precede later activation. Partial/uncertain outcomes stop for inspection; they never trigger automatic repeats. Emails, credentials, links and sessions are not written into source/reports/checkpoints.

Both reviewed Edge invitations succeeded once. Postflight verified two distinct bound ordinary test identities, both inactive with no System Operator designation. Provider success is not yet mailbox receipt or application acceptance. The user was asked to open A and B in isolated browser contexts, set passwords privately and stop at approval-required. No activation, business creation, policy/migration change, commit or push has occurred in this phase. The pre-existing cancelled account and prior failed/reconciled records were not reused or changed.

The new account-phase script passed syntax checking and rejected a no-write-flag invite invocation before any checkpoint or remote work. The successful live invitation phase is runtime evidence; no new full regression run is claimed for this guarded tooling step. Script SHA-256: 592b0b47338c1579adc3446a612423837cb0ccd4865ddfa6642b3f94f743090c. Sanitized checkpoints are retained in ignored .staging/p3-14-accounts.json.

## Setup blocker and local UI refinement, November 16

Read-only staging inspection at 09:35 UTC found both invitations expired (A at 07:26:34 UTC, B at 07:26:36 UTC). Neither Auth identity was email-confirmed. Both profiles remain inactive. This blocks acceptance and the business walkthrough. It does not establish the exact provider cause of the user's earlier generic password-update error. No invitations were renewed, accounts activated or business records created during this investigation.

The requested local setup UI now places the full-width header at the top with brand/public-site links at opposite sides, adds independent password visibility controls and a twelve-character hint, and shows green borders/shadows with text feedback only when valid passwords match. The authenticator notice is removed. Provider password errors use the existing safe error mapping. Failed invitation callbacks in either query or fragment now show an unavailable state before checking an existing session, preventing that session from being used as the failed invitation's identity. This guard is not a replacement for server-side acceptance or activation checks.

Focused component and browser checks cover visibility, matching, password errors, failed callbacks with retained sessions, and acceptance without activation. Browser layout checks pass at 1440, 390 and 320 pixels with fictional credentials and isolated provider fixtures. Full unit suite: 391 passed across 70 files. Full browser suite: 27 passed. Application/E2E typecheck, Edge runtime typecheck and production build passed. These are local checks, not successful hosted acceptance of the expired invitations. A separately reviewed renewal path is required before resuming account setup. Do not reuse the expired links or change their database expiry directly.
