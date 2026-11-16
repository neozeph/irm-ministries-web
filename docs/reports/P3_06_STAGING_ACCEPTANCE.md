# P3-06 — Hosted Staging Setup and User Management Acceptance

November 15, 2026 (Asia/Manila). Target: **`irm-ministries-staging` / `afzxkbamwjmrvnhgfozs` only**. The user authorized the whole staging process and supplied dedicated test mailboxes. **Core hosted checks passed. Successful live resend remains blocked after the supplied second controlled recipient was provider-rejected. Production remains HOLD.**

## Configuration completed

- Database baseline: all 12 approved migrations through 010, matching the P3-05 manifest. No new migration or schema fix was needed.
- Deployed only `user-management`, version 1, with **`verify_jwt: true`**. Function metadata reports deployment checksum `f2de5838a8b74af3b807ebbdc32f0f665d01e20b852e41e4af95733370f44914`.
- Set four staging runtime values: origin `http://localhost:5173`, setup callback `/admin/setup` on that origin, invitation lifetime 3600 seconds and resend cooldown 60 seconds. Reserved provider runtime credentials were not overwritten.
- Applied exactly three Auth changes through a sparse, isolated config: site URL, the two exact setup/reset callbacks, and public signup disabled. [Reviewed sparse config](../setup/STAGING_AUTH_CONFIG.toml). A second diff reported zero declared updates. Nine unrelated remote-only properties were retained, including both TOTP enrollment/verification settings. No MFA policy change occurred.
- Created ignored `.env.staging.local` with only the staging URL and publishable browser key. Existing `.env.local`, generated production-schema types and `supabase/config.toml` were preserved.
- The provider calls standalone projects' main environments “production” in some CLI output. Every request explicitly named the separately verified staging reference above. The existing church project's database, configuration, accounts and deployment were not accessed or changed by these tests.

## Hosted acceptance evidence

| Area | Actual result |
| --- | --- |
| Provider identity and gateway | A real fictional operator's provider-issued session passed gateway JWT validation and handler authorization; a forged extra field then received the expected handler 400. Gateway verification was never disabled. |
| Anonymous/inactive/unapproved access | Actual RPC/Edge requests denied access. Active administrator list returned narrow fields without email addresses. |
| Ordinary administrator authority | All five management commands were denied before provider work. A direct service RPC with a forged operator actor was denied. |
| Origin | A different Origin was denied; localhost origin worked. |
| Invitation separation | Durable reservation preceded provider fixture generation; provisioned profile remained inactive. Activation before application acceptance was rejected. |
| Auth invitation and password | Provider-generated test links were verified through Auth API without email delivery for synthetic fixtures. The real controlled mailbox separately received its actual invitation; the user confirmed password setup and approval-required UI. Machine verification found that invitation accepted and still inactive before activation. |
| Activation/deactivation | Actual deployed Edge activation succeeded; deactivation required a reason and succeeded. A retained session could no longer list accounts after deactivation. The controlled mailbox was activated only after its accepted state and exact identity were verified. |
| Idempotency/staleness | Repeating the activation UUID returned recorded success. A new stale operation was rejected without false success. |
| Cancellation | Pending invitation cancellation succeeded. Its provider link remained usable at Auth, but application acceptance was denied. No provider-link revocation was claimed. |
| Resend/acceptance race | Waited for the actual configured cooldown without rewriting timestamps, reserved a resend, accepted the invitation, then injected a failed completion through the real SQL contract. Invitation remained accepted; the independent resend ledger recorded failed. This is an injected completion result, not a real provider outage. |
| Concurrent deactivation | Two distinct PostgreSQL backend PIDs had overlapping transaction intervals. Exactly one competing deactivation succeeded, the other was stale, and the retained peer token lost access. The actual profile lock/transaction code executed; PGlite queueing was not used for this evidence. |
| Final operator protection | The operator's self-deactivation was rejected. Removing the peer preserved the designated active operator. No guard was bypassed to manufacture an otherwise unreachable final-admin transition. |
| Rate limit | Real Edge fixture operations filled the real one-minute window. The next request received 409 without success; SQL confirmed exactly ten recorded operations. No clock/timestamp rewrite or policy change was used. |
| Audit/partial failure | An audit trigger scoped to one synthetic operation was created and dropped inside one transaction. Its injected failure rolled back profile creation, completion and new audit writes. Helper removal was verified. |
| Reconciliation | The deliberately uncertain fixture remained unapproved. Recording reconciliation prevented provider replay with the same UUID and blocked a fresh resend. The intentional reconciliation fixture was retained for evidence; it is not an unexplained production failure. |
| Public signup | The actual staging Auth endpoint returned `signup_disabled` and created no user. |
| Session/browser | Provider API sign-out succeeded. Separately, the user confirmed manual sign-in, the real account list, disabled management controls, logout and protected-route redirection. The assistant never read or entered the user's password/session. Live delayed-browser/session races remain covered by the mocked browser suite rather than asserted from this manual check. |
| Schema/type parity | Generated staging public types to ignored `.staging/database.staging.generated.ts`; a separate TypeScript contract checked the five User Management RPC arguments/return shapes. Existing application-generated types were not overwritten. |

The invitation to the user's first controlled mailbox was attempted once, provider-accepted, then confirmed received/setup by the user. No provider-acceptance response was labelled delivery proof before that confirmation. A later attempt to a reserved fictional `.test` recipient returned a recorded provider failure; it was not blindly retried. The user supplied a second controlled mailbox. One authorized initial invitation returned HTTP 200 with application outcome `failed`, before account binding. No resend ran. Read-only checks confirmed both failed invitations were unbound. Aggregate Auth logs contained one `over_email_send_rate_limit` signature and one invalid-email signature across available records. These suggest a delivery limit but do not conclusively correlate an error to this attempt. No raw messages or mailbox addresses are recorded here. No mail limits, SMTP configuration or invitation states were changed. The accepted account was not regressed or modified to manufacture a pending invitation.

## Tooling and recovery evidence

Added explicit, target-pinned staging tools:

- `scripts/verify-staging-acceptance.mjs`: controlled fixture provisioning, actual Auth/Edge/RPC lifecycle, concurrency and rate-limit checks.
- `scripts/verify-staging-failure.mjs`: scoped transactional audit failure and reconciliation drill.
- `scripts/verify-staging-resend.mjs`: provider resend/cooldown drill, with no automatic retry of uncertain work.
- `scripts/activate-staging-mailbox.mjs`: activation of only this run's accepted controlled-mailbox invitation; never reads the user's password/browser session.
- `playwright.staging.config.ts`, `staging-e2e/anonymous.spec.ts`, `npm run test:staging:browser`: separate anonymous/read-only real-staging browser checks, without internal mocks. Contexts block unexpected HTTP origins. They are not included in default CI or the mocked suite.

Hosted scripts require explicit write flags, use a fixed staging reference, check owned synthetic fixture metadata, and retain sanitized ignored manifests/results under `.staging/`. Privileged keys, generated passwords, sessions and link tokens are processed in memory and never printed or persisted. No credential was requested from the user's chat. Do not rerun a pass blindly: recorded fixture or operation state deliberately prevents automatic repetition.

Three harness stops were reconciled before continuation: CLI parsing of a comment-leading SQL argument, parsing an empty `void` RPC response, and expecting 200 where that successful `void` call returned 204. SQL input now uses files; empty successful responses are handled correctly. Read-only checks identified exactly which work committed before each guarded continuation. No duplicate identity, repeat invitation, database reset or history repair was used. These were harness defects, not evidence that application transactions failed. Sanitized checkpoint history is retained locally.

## Verification results

| Check | Result |
| --- | --- |
| Full unit/integration suite | **348 passed, 68 files**, 89.92 seconds |
| Mocked repository E2E | **19 passed**, 25.4 seconds |
| Real-staging anonymous browser/API checks | **3 passed**, final rerun 5.9 seconds |
| Application/browser and trusted-runtime typechecks | Passed |
| Staging-generated RPC type contract | Passed |
| Production build (no deployment) | Passed, 2,431 modules, 13.08-second Vite stage |
| Staging fault drill | All 8 assertions passed |
| Hosted schema/grants | RLS on all eight public tables; no browser profile writes, broad profile read, operator-table read or browser execution of service-only management/completion RPCs |

The backend pass contains resumed preflight assertions; its raw assertion-label count is not treated as a count of independent user stories. The user's browser confirmations are manual evidence, not an automated authenticated-browser trace. No screenshot/trace captured a real password, invitation token or authenticated user session.

The temporary manual-test server was stopped after the user confirmed logout. A final anonymous suite started/stopped its own server successfully. The staging launcher now ignores generated report/result/state files so report generation does not reload a manual-test page. To reopen the app, use `npm run dev:staging`.

## Retained fixtures, limitations and handoff

The staging project now contains synthetic Auth/profile/invitation/operation/audit fixtures and the user-controlled test-mailbox account. Member, service, attendance and Giving business records remain zero. Five predefined categories remain. No fixture account/audit history was deleted and no restore/erase function was invoked.

Postflight snapshot after the second controlled-recipient attempt: **8 Auth users, 6 profiles, 1 designated operator, 6 invitation records, 16 operations**. Read-only baseline verification confirmed all twelve migrations, eight RLS-protected public tables and unchanged restricted grants. Two profiles are active: the isolated fictional operator and the user-controlled test account. Invitation states are two accepted, one cancelled, two definitively failed unbound attempts (fictional and controlled recipients), and one intentionally injected reconciliation fixture. There are **zero residual fault-injection helpers**. The single reconciliation operation is a deliberately retained test artifact; do not retry or repair it as though it were unexplained live work. All eight public tables retain RLS and the original restricted grants.

Known limits: successful live resend is blocked pending delivery diagnosis and an approved retry/reissue procedure; actual provider transport outage/timeout was not induced; operator-only authenticated browser interactions and live delayed-response races were not automated against real sessions. Multi-connection locking, hosted Auth, real Edge permissions, ordinary authenticated UI and deliberately injected database failure were verified as described. Wider financial/data-recovery/privacy gates are outside this User Management pass. Hosted GitHub CI and artifact-upload execution remain pending without a commit/push.

PM should review this evidence and the remaining limits before signing off staging acceptance. Production changes, deployment, real administrator provisioning, operator rotation and destructive cleanup remain separate decisions. No files were staged/committed and unrelated work was preserved.

Next task: correlate sanitized provider errors/timestamps with the failed operation, establish a permitted delivery window or approved mail configuration, then propose exact retry/reissue steps before another message. Duplicate-email records remain rejected even after failure. Do not delete ledger history, replay terminal operations or replace recipients blindly. A failed initial invitation is not successful resend evidence.

Follow-up diagnosis: [invitation failure and retry plan](P3_07_INVITATION_RETRY_PLAN.md) correlates the failed operation and provider rate-limit signature to the same second. Rate limiting is the likely cause. Existing terminal/duplicate guards prevent a safe retry through current commands. Recommended next implementation is an explicit audited reissue workflow, followed by one controlled live resend drill. No retry or mail-policy change was made.

Implementation follow-up: [P3-08](P3_08_REISSUE_IMPLEMENTATION.md) implements the audited reissue workflow and deploys migration 011/function version 2 to staging. Its verification supersedes the earlier proposed-only reissue status and twelve-migration baseline. No new email has been sent; live resend and receipt remain pending mailbox-control confirmation. The P3-07 source inventory is historical after these changes.

Latest live result: the user confirmed mailbox control and the P3-08 reissue drill ran once. SMTP authentication failed (535 signature); the application retained reconciliation and stopped before resend/cancellation. No matching Auth identity was created. Correct SMTP login/key privately, then review a scoped recovery before retrying. See P3-08 for actual evidence and current counts.

November 16 live email follow-up: [P3-10](P3_10_STAGING_EMAIL_ACCEPTANCE.md) closes the successful controlled invite/resend and Gmail receipt/branding check using a new explicitly supplied controlled recipient. Cooldown and recorded idempotent results passed; its invitation is cancelled and account inactive. Prior failure/repair history is preserved. Successful hosted reissue of the earlier recipient and other documented limitations remain for PM disposition. Source review, hosted CI and production approval remain separate.
