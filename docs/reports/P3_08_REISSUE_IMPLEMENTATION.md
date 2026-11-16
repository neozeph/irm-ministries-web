# P3-08 - Audited failed-invitation reissue

Status: implemented and deployed to disposable staging. The controlled live reissue was attempted and is blocked in reconciliation by SMTP authentication failure. No resend or cancellation ran. Authorized staging target: afzxkbamwjmrvnhgfozs only. Production HOLD.

Plan: add red database/handler/UI tests, implement a forward migration and strict reissue command, preserve failed operation history and link new attempts by their existing invitation target, require current revision and reason, refresh only the failed invitation's lifetime, and retain inactive account creation/acceptance/activation separation. Persist only allowlisted provider failure categories. Reuse the Users confirmation modal. Run local regressions and review before staging migration/deployment. The live drill requires renewed confirmation that the disposable mailbox is still controlled; no blind email or direct ledger repair is allowed.

No dependency upgrades or unrelated cleanup. The workflow's named superpowers/ponytail skills are unavailable in this session; apply its TDD, mutation-check and review principles directly.

## Reviewed staging rollout

Local checks: 374 tests across 68 files, 21 isolated browser scenarios, both typechecks and build passed. New handler/SQL/UI tests failed before implementation, and targeted identity/parser/reason/provider-category/browser-control mutations were detected and restored. Audit failure injection confirmed atomic reissue reservation rollback. No production target or live email was used.

Read-only staging dry run lists only migration 20261115001100_failed_invitation_reissue.sql, no seeds/roles. Vault updates excluded. Reviewed source hashes are in P3_08_REISSUE_SOURCE.sha256. Apply that one forward migration, then deploy only user-management with JWT verification enabled. Four-argument SQL completion calls remain compatible through a default fifth argument; the old signature is replaced rather than overloaded. Check all grants, schema and failure-history invariants afterward. This changes no account or invitation until the explicit drill runs.

Recovery: pause management commands if deployment or verification fails. A migration is transactional. Do not reverse ledger history or downgrade functions once reissue operations exist. Prefer a reviewed forward correction. A function rollback must be checked for compatibility with the current SQL completion signature and command set. Preserve fixture state and diagnose any ambiguous result before another operation.

Mailbox control confirmation remains pending before sending. The test script is target-pinned, requires an explicit write flag and matching recorded recipient, refuses checkpoint reruns and stores only sanitized IDs/results. No existing reconciliation fixture or accepted account is in its write scope.

## Implementation evidence

| Location | Behavior |
| --- | --- |
| supabase/migrations/20261115001100_failed_invitation_reissue.sql:26 | Reissue locks the invitation, checks revision/reason, failed/unbound state, Auth identity absence, uncertain operations, lifetime and cooldown. |
| Same migration:60 | New operation records command, original invitation target, request/revision/reason and pending state. Original failed operation is never rewritten. The invitation lifecycle advances to pending with an explicit fresh configured lifetime. |
| Same migration:68 | Completion accepts reissue, creates only an inactive profile, preserves accepted state, records terminal outcome and allowlisted diagnostic category atomically with audit. |
| Same migration:94 | Extended completion remains service-only; browser and public execution revoked. Existing begin function grants remain restricted. |
| supabase/functions/user-management/handler.ts:28 | Strict command parser accepts reissue only with target, revision and reason; verified active operator authority is checked before privileged work. |
| supabase/functions/user-management/index.ts:42 | Existing provider boundary sends only the server-reserved recipient and fixed callback. Rejections map to rate_limited, invalid_email or provider_rejected; raw provider text is not stored or returned. |
| src/features/users/UsersPage.tsx:69 | Failed invitations with a failed last operation expose explicit operator-only Reissue invitation. Existing modal requires reason, supports cancellation and preserves loading/error behavior. No email is exposed by the list. |
| src/test/database/userManagement.test.ts:216 | Failure-history, new lifetime, inactive profile, stale/identity/uncertain-state denial, rate/cooldown, actor/grant checks, diagnostic allowlist and audit rollback coverage. |
| scripts/verify-staging-reissue.mjs:62 | Guarded live drill records UUIDs before remote commands, overlaps two reissue requests against one revision, checks one winner, cooldown, resend/idempotent result, then cancellation without activation. Refuses an existing checkpoint. Not yet executed. |

## Actual staging result

Migration 011 applied successfully, bringing staging to thirteen migrations. Only user-management was deployed, now version 2 ACTIVE with verify_jwt=true. No seeds, role configuration, vault secrets, SMTP configuration, MFA or production changes were applied. The first deploy invocation required the CLI confirmation flag and made no change; the subsequent authorized --yes invocation succeeded.

Read-only postflight: eight public tables with RLS, no anonymous account-list call, no browser management/completion execution, no broad profile read/write or operator-table read. Service-only RPC grants and acceptance preservation remain installed. Counts remain eight Auth users, six profiles, one designated operator, six invitations and sixteen operations. Business member/service/attendance/Giving counts remain zero, predefined categories five.

An owned fictional operator session exercised the real deployed reissue command with an intentionally stale revision: HTTP409. Read-only checks proved no operation was inserted and the failed/unbound invitation was unchanged. This invokes no provider invite endpoint. Public staging types were generated into ignored files, and a TypeScript contract verified the extended completion argument and legacy default arguments. Production-generated application types were preserved.

## Verification

- Full local suite: 374 passed across 68 files in 105.15 seconds. A subsequently added queued competing-reissue test passed separately (one passed, forty skipped). This is PGlite queue/state coverage, not independent PostgreSQL connection evidence.
- Full mocked browser suite: 21 passed in 28.8 seconds. The two reissue scenarios were subsequently rerun successfully with desktop and 390px mobile dialog screenshots and viewport bounds checks. Both screenshots were visually inspected. They contain fictional data only.
- Source/browser and trusted runtime typechecks passed. Production build passed (2,431 modules, Vite stage 7.88 seconds). Guarded drill syntax passed.
- Anonymous/read-only real-staging suite: three passed in 6.7 seconds after deployment.
- Parser, database identity guard, UI reason validation, provider-category mapping and browser-control mutations were detected and exact original contents restored. SQL audit rollback test initially had a test-only dollar-quoting syntax error, which was corrected before the full passing run.
- Complexity review retained one command path, one forward migration, existing UI primitives and no dependency additions. Correctness/security review confirmed same-UUID non-replay, revision/row locking, service-only grants, original failure retention and separate activation. No unreviewed automatic repair or recipient substitution was introduced.

## Remaining acceptance limits

No new email has been sent in this task. The user must confirm the second disposable mailbox is still controlled before the prepared live drill runs. The concurrent HTTP drill, successful Brevo reissue/resend and mailbox receipt are pending. SMTP acceptance must not be labelled delivery proof. The synthetic operator is an isolated fixture, not a production authority decision.

Provider calls and PostgreSQL transactions cannot be made one atomic transaction. External identity creation outside the reviewed workflow can race with provider execution; identity checks, binding validation and reconciliation handle observed conflicts conservatively. There is no claim of global exactly-once email delivery. Provider timeouts and ambiguous completions remain reconciliation and never automatically retry. Only fixed error categories are persisted; no provider retry deadline or automatic quota reset is inferred.

Brevo transactional activation, click-tracking behavior, sender rewriting and inbox/spam placement are not independently proven by saved SMTP settings. The 10/hour Supabase limit is not a hard account-wide 300/day budget across all Brevo usage. Hosted GitHub CI, PM sign-off and operational release gates remain open. Production HOLD. No files were staged, committed, reset or discarded.

The earlier P3-07 candidate inventory predates these source changes and is historical, not a current release freeze. New changed-source hashes are in P3_08_REISSUE_SOURCE.sha256. Existing design sidecar metadata is stale and an unrelated dashboard brief points to a removed path; refreshing that metadata is separate and was not performed.

## Controlled live attempt after mailbox confirmation

The user reconfirmed mailbox control. At November 15, 2026, 20:49:53 Manila time, the guarded drill submitted two overlapping reissues against the exact failed invitation/revision. Read-only inspection found exactly one new reissue operation, preserved original invite failure and no competing-operation insertion. The provider result was classified reconciliation. The harness stopped at its first success assertion, so resend, idempotency replay and cancellation did not run. These are not passed acceptance items.

Sanitized Auth log aggregates for 12:49:50-12:50:30 UTC contained one SMTP 535 signature and one authentication-failed signature. Brevo documents this as rejected SMTP login/password verification. See [Brevo SMTP troubleshooting](https://help.brevo.com/hc/en-us/articles/115000188150-Troubleshooting-Issues-with-Brevo-SMTP). Raw log text and credential values were never displayed. Application classification remains conservative because a provider server error is not intrinsically a definitive rejection at the HTTP boundary. No state was rewritten to force a retry.

Exact read-only inspection: target invitation remains reconciliation and unbound, with no matching Auth identity. Counts are eight Auth users, six profiles, six invitations and seventeen operations. RLS/grants, thirteen migrations, business zero counts and five categories remain intact. The new real reconciliation operation is distinct from the earlier intentionally injected reconciliation fixture. Preserve both histories. No account was activated.

Next required user action: re-enter the exact SMTP login displayed in Brevo and a valid SMTP key directly into staging Supabase; verify the key is active and transactional sending enabled. The sender address is a separate field. Do not send credentials through chat. After configuration correction, inspect this exact operation/provider evidence and prepare an individually scoped reconciliation proposal before any repair or retry. Do not rerun the checkpoint, change UUIDs, delete the invitation or send through Auth directly. Successful SMTP configuration save is not delivery proof.

The first stopped drill did not persist both sanitized HTTP outcomes before its assertion. The harness now checkpoints those fixed status/outcome fields immediately after the requests, improving future diagnosis. This tooling-only change was syntax checked and was not rerun against staging. It does not change the deployed function/migration hashes or retroactively supply unavailable response evidence.

November 16 recovery follow-up: [P3-09](P3_09_SCOPED_SMTP_RECOVERY.md) records fresh read-only evidence after the user-reported credential correction and a five-test verified, exact-record recovery proposal. No hosted repair or retry has occurred.

November 16: the user separately approved the exact P3-09 recovery, which is now applied and verified. The SMTP-authentication attempt/invitation are failed with an attributed reconciliation audit entry; no matching identity exists. No resend or email was attempted. See P3-09 for current execution evidence and branded template files.

November 16 live email follow-up: [P3-10](P3_10_STAGING_EMAIL_ACCEPTANCE.md) closes the successful controlled invite/resend and Gmail receipt/branding check using a new explicitly supplied controlled recipient. Cooldown and recorded idempotent results passed; its invitation is cancelled and account inactive. Prior failure/repair history is preserved. Successful hosted reissue of the earlier recipient and other documented limitations remain for PM disposition. Source review, hosted CI and production approval remain separate.
