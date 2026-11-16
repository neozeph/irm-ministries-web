# Staging invitation failure diagnosis and retry plan

November 15, 2026 (Asia/Manila). Target: staging afzxkbamwjmrvnhgfozs only. Diagnosis and proposed recovery procedure. No new email, deployment, account write or mail configuration change was performed in this follow-up.

## Assessment

The second controlled-recipient invitation most likely hit the provider email-send rate limit. Read-only operation inspection found invitation creation at 2026-11-15 11:33:32.644036 UTC, operation creation at 11:33:32.663836 UTC and failed completion at 11:33:32.829641 UTC. The Auth log matching the fixed signature over_email_send_rate_limit was timestamped 11:33:32 UTC, the same second (19:33:32 Manila time). The log API exposes second-resolution timestamps for this record. This is strong temporal correlation, not request-ID correlation or proof of delivery history. No raw log message, email address, token or credential was exposed.

The invitation and operation are both failed, and the invitation is unbound. The earlier read-only baseline remains eight Auth users and six profiles. No provider acceptance, successful resend or mailbox delivery is claimed.

Supabase documents a project-wide built-in-provider limit of two emails per hour and additional built-in delivery restrictions. These are provider defaults, not a measurement of this project's current SMTP configuration or remaining quota. Waiting one hour is not proof that sending is now permitted. References: [Auth rate limits](https://supabase.com/docs/guides/auth/rate-limits), [SMTP restrictions](https://supabase.com/docs/guides/auth/auth-smtp).

## Existing recovery constraints

- supabase/migrations/20261115000900_user_management.sql:94-98 returns the existing result for the identical operation UUID, without another provider request.
- The same file:103 rejects an email with any existing invitation or Auth identity, including failed invitations.
- The same file:108-111 permits resend only for an unexpired pending/provider-accepted invitation, with a current revision and cooldown.
- supabase/functions/user-management/index.ts:42-45 classifies a provider 4xx other than 408 as a definitive rejection. It does not persist an allowlisted provider error code or retry deadline.
- scripts/verify-staging-resend.mjs:25-29 deliberately stops repeated fixture runs. Removing this guard would not solve the database policy.

Practical impact: waiting for quota recovery alone cannot retry this failed invitation through the existing application. Changing its state, deleting history, calling Auth directly or switching operation IDs would bypass the reviewed workflow. None was done.

## Recommended next roadmap task

Implement an explicit, reviewed failed-invitation reissue workflow before another live test. Keep it separate from ordinary resend. This is a proposal, not an applied repair or an approved production policy.

1. Permit only the designated active System Operator. Require the exact failed invitation and current revision, a new operation UUID and a reason. Preserve the original terminal operation and invitation history.
2. Permit reissue only after a definitive provider rejection, no bound Auth identity, no provider identity with the email, and no pending/reconciliation operation. Ambiguous failures remain reconciliation cases. Revalidate identity absence at execution and treat races conservatively.
3. Reserve the new attempt transactionally before provider work. Record its relationship to the original invitation, enforce application rate limits, and audit request and outcome. Choose an explicit new invitation lifetime. Acceptance and activation remain separate.
4. Persist only allowlisted provider error categories and an optional validated retry deadline in trusted diagnostics. Keep raw provider messages and recipient data out of browser errors/logs. A rate-limit response must not trigger an automatic retry.
5. Test operator/ordinary/inactive/anonymous authority, stale revisions, concurrent reissues, same-UUID replay, duplicate identity races, expiry, provider rejection/timeout, completion rollback and accepted-state preservation. Use local mocks/contracts first, then review the forward migration and runtime changes before staging deployment.
6. Before the live test, verify the actual staging mail mode and quota without exposing credentials. If SMTP changes are necessary, prepare the exact staging-only configuration separately. Do not alter MFA, signup policy or production. Reconfirm the test mailbox is still controlled and unexpired.
7. Run one approved reissue through the deployed command. Stop on failure or uncertainty. If provider-accepted, leave links unopened, assert inactive/pending state, verify immediate resend is rejected, wait the actual cooldown and send one resend. Replay that resend UUID once and prove no second provider execution. Ask the user to confirm receipt without sharing links, then cancel only this pending fixture and verify access remains denied.

Alternative: PM may explicitly defer successful live resend and retain conditional staging acceptance. This is not a pass. Do not request more recipient addresses as a substitute for fixing recovery policy.

## Verification and release status

Read-only hosted SQL and sanitized log timestamps support this diagnosis. Local code inspection supports the recovery constraints. No application code changed, so no new regression-suite pass is claimed. Existing 348 unit/integration, 19 mocked E2E and 3 anonymous staging checks remain prior evidence. Successful live resend, PM staging sign-off and hosted CI remain open. Production remains HOLD.

Implementation follow-up: [P3-08](P3_08_REISSUE_IMPLEMENTATION.md) implements the audited reissue workflow and deploys migration 011/function version 2 to staging. Its verification supersedes the earlier proposed-only reissue status and twelve-migration baseline. No new email has been sent; live resend and receipt remain pending mailbox-control confirmation. The P3-07 source inventory is historical after these changes.

Latest live result: the user confirmed mailbox control and the P3-08 reissue drill ran once. SMTP authentication failed (535 signature); the application retained reconciliation and stopped before resend/cancellation. No matching Auth identity was created. Correct SMTP login/key privately, then review a scoped recovery before retrying. See P3-08 for actual evidence and current counts.
