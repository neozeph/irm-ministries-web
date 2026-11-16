# P3-09 - Scoped staging SMTP recovery proposal

November 16, 2026 (Asia/Manila). **Separately approved by the user and applied to staging; postflight passed.** Production HOLD. This approval covers record reconciliation only, not a new email or activation.

## Evidence

The user reports correcting the Brevo credentials. A fresh read-only configuration diff confirms custom SMTP enabled, smtp-relay.brevo.com:587, email limit 10/hour, TOTP enrollment/verification enabled and zero declared drift from the sparse signup/callback policy. Credentials were not inspected or printed. Their correctness remains unproven until controlled delivery succeeds.

The previous attempt's time-window Auth logs contained SMTP 535/authentication-failed signatures, as recorded in P3-08. Fresh read-only inspection finds the exact invitation still unbound, no matching provider identity, the designated actor still active, the original invitation operation failed and exactly one unresolved operation on this target. Its two existing operation audit records remain. The competing operation is absent. No retry occurred.

## Exact proposed scope

| Record | ID | Before | Proposed after |
| --- | --- | --- | --- |
| Invitation | 92b6303b-f2f7-495c-9d42-0f950a395fa6 | reconciliation, unbound; revision 2026-11-15 12:49:55.586355+00 | failed, still unbound; fresh revision |
| Reissue operation | d5a8e5ee-8181-443f-b111-3de70fb8012b | reconciliation; revision 2026-11-15 12:49:55.586715+00 | failed, provider_error_code=provider_rejected; fresh revision |
| Audit | new record for the same operation | two existing records | retain both and append one attributed reconciliation record with fixed SMTP-535/identity-absence evidence |

Actor: the existing designated staging fixture operator 50f6fdc2-2ee2-49cd-9eb0-9be00b9d1d4f. The repair requires that designation and active profile still match. It neither changes authority nor authenticates as the user.

The original failed invite operation, prior request/reason, invitation email/name/expiry, other accounts and the intentionally injected reconciliation fixture remain untouched. No records are deleted. No identity/profile is created or activated. No provider call is made. This is a reviewed manual disposition based on SMTP rejection evidence, not an automatic reinterpretation of every provider 500.

## Transaction and guards

Prepared SQL: [reconcile_staging_smtp_535.sql](../../supabase/operations/reconcile_staging_smtp_535.sql).

It runs one transaction with the same profile-table serialization lock used by management commands and row locks for the exact invitation and operation. It checks both revisions, target/actor/command, active operator, missing Auth identity, exactly one unresolved operation, competing-operation absence, original failure and expected audit count. Any changed evidence aborts. Only then are two statuses changed and one audit inserted. Audit failure rolls back both status changes. A second execution fails its checkpoint rather than writing again. The invocation must pin --remote=afzxkbamwjmrvnhgfozs; matching fixture IDs alone are not project-target verification.

After approval and execution, verify both failed statuses, absent identity/binding, three retained audit rows with the new attributed reconciliation entry, unchanged operation count and unrelated fixture status. Do not delete or reverse audit history. If an execution fails, inspect first; an aborted transaction should leave all rows unchanged. An unexpected committed result requires a new forward proposal, not an improvised reverse write.

## Local verification

Five focused PGlite tests passed (6.22 seconds): exact scope/audit attribution/rerun refusal, provider identity guard, stale revision guard, audit rollback and inactive-operator refusal. Removing the identity guard made its test fail, then exact SQL was restored. Test-only SQL quoting and an expected error-message regex were corrected during preparation. No hosted repair, email, migration, deployment or account action ran. No full regression rerun is claimed for this one-off repair proposal.

SQL SHA-256: 5181a67faa1a7c69a371c243b7580092ff5ea4b4ef76913148930cbdb304e65d

Test SHA-256: 65773c27cef732ccc4aec76301f23297a5aaef77ccc24348530ab1a2656167e0

## Required decision and next step

Approve only the two exact staging status changes plus the audit append above. The existing P3-03 recovery procedure explicitly requires separate approval before repair writes. Once executed and verified, reconfirm the disposable mailbox remains controlled, prepare a new guarded drill checkpoint linked to this disposition and perform the ordinary reissue/resend flow. Retain the previous checkpoint as evidence. Another message is not part of this approval request, and successful resend/delivery remains open.

## Approved execution and postflight - November 16, 2026

The user explicitly approved this exact repair. The SQL hash matched the proposed 5181a67faa1a7c69a371c243b7580092ff5ea4b4ef76913148930cbdb304e65d before the explicit staging-only invocation. The transaction applied successfully. No provider endpoint was invoked.

Read-only postflight verified invitation failed/unbound with no matching Auth identity, the reissue operation failed with provider_rejected, original invite failure preserved, and exactly three operation audit entries including one attributed reconciliation append. The actor-profile ID was verified through the actual profile-to-Auth relationship rather than assuming equal UUIDs. Auth/profile counts remain eight/six, operation count seventeen. One unrelated, intentionally injected reconciliation operation remains. No record deletion, activation, deployment, migration or email occurred.

The local verification harness initially assumed profile and Auth UUID equality; that postflight assertion was corrected without replaying the repair. The local fixture now uses distinct UUIDs and all five focused repair tests passed again (6.17 seconds). Updated test SHA-256: 8f9ec1b4343525d99674f5e09ab3bc77a69ee3c20b6fc243c8c5c321e44d41f4. The approved SQL did not change.

The accompanying user request for branded email files produced emails/auth/invite.html, reset-password.html and magic-link.html, plus a fictional-link preview and installation notes. Packaged as emails/irm-auth-email-templates.zip. The design follows the existing jade/ivory/sand palette, Georgia headings and system body fonts, with table layouts, inline styles, fallback links and no hosted asset dependency. Local browser checks passed at 880/390/320px for all three templates, including long-link wrapping and preserved ConfirmationURL placeholders. Desktop/mobile screenshots were visually inspected; no external requests were made. Real Outlook/Gmail/iOS rendering and inbox delivery are unverified. These files were not installed in Supabase/Brevo, and no template changes or emails were sent remotely.

Next: review/install the intended templates separately if desired, reconfirm mailbox control and prepare a new explicit reissue/resend checkpoint linked to this disposition. Preserve the old stopped checkpoint. SMTP credential correctness and successful live resend remain unproven. Production HOLD. Existing unrelated working-tree changes remain preserved, with no staging or commit.

Template installation follow-up: user authorized staging invitation/recovery installation but explicitly deferred sending because the disposable mailbox is no longer controlled. Two staging subjects were applied and read-only verified; the CLI did not expose HTML-body updates. [Installation handoff](../setup/STAGING_EMAIL_INSTALLATION.md) records the pending manual body step, exact source hashes and preserved rollback evidence. No email or new reissue operation ran.

November 16 live email follow-up: [P3-10](P3_10_STAGING_EMAIL_ACCEPTANCE.md) closes the successful controlled invite/resend and Gmail receipt/branding check using a new explicitly supplied controlled recipient. Cooldown and recorded idempotent results passed; its invitation is cancelled and account inactive. Prior failure/repair history is preserved. Successful hosted reissue of the earlier recipient and other documented limitations remain for PM disposition. Source review, hosted CI and production approval remain separate.
