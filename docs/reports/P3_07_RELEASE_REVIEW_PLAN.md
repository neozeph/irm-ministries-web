# P3-07 — Roadmap Continuation and Release Review Preparation

November 15, 2026 (Asia/Manila). **Prepared for review, not a production release or final source freeze.** This continues the authorized roadmap work while preserving the explicit staging and release-review gates.

## Current sequence

| Step | Status / next action |
| --- | --- |
| User Management implementation and local corrections | Implemented; evidence in UM-01 and P3-01–P3-04 reports. |
| Hosted staging core acceptance | Passed as documented in P3-06, including real Auth/Edge/SQL, concurrency, rollback and user-confirmed ordinary-admin UI/logout. |
| Successful live resend | **Passed for the controlled fresh-recipient scenario.** P3-10 records provider success, actual cooldown, recorded idempotent results, cancellation and user-confirmed Gmail receipt/branding. Successful hosted recovery reissue of the prior recipient remains a separate documented limitation. |
| Staging sign-off | PM reviews the completed evidence and explicitly accepts or leaves open each limitation. A deferred test is not a pass. |
| Source/CI review | Review the candidate input snapshot and exact intended commit scope. Commit/push and hosted CI execution are still separately gated. |
| Operational release gates | Set actual operator/recovery ownership, backup/restore custody, retention/privacy and target-specific rollout/rollback responsibilities before considering release. |
| Production release | **HOLD.** A separate concrete authorization is required. |

The P3-01–P3-07 report sequence here is the user-directed User Management/testing lane. Some similarly numbered rows in the older project audit refer to different work, such as report/export consistency. Those unrelated items are not completed or waived by these reports. Public intake remains removed, and RBAC/public content editing are not automatically the next implementation task.

## Candidate source snapshot

Recorded SHA-256 hashes for the current non-secret application, assets, tests, scripts, migration/function/operation source, dependencies and relevant configuration in [P3_07_CANDIDATE_SOURCE.sha256](P3_07_CANDIDATE_SOURCE.sha256).

This is a working-tree candidate inventory, not an approved commit allowlist. It includes existing source that predates this task and must be reviewed before selecting release scope. Environment templates contain placeholders; actual env files, `.staging/` fixture state, credentials, Git internals, dependencies, build outputs and failure artifacts are excluded. Documentation is reviewed separately and excluded from the hash input to avoid a self-referential manifest.

Observed branch: `dev`. Observed HEAD: `ca7fe46b5f64ed33481d4645bdd693319e72220c`. `git diff --cached --name-only` returned no staged paths. The working tree contains extensive existing modified/deleted/untracked work; it was not reset, cleaned, stashed, staged or committed. This snapshot does not turn untracked files into committed release inputs.

Before a real freeze, regenerate/compare hashes after the final resend result and any authorized fixes. Review changed, deleted and newly required files against the feature evidence. Select only the approved commit scope while preserving unrelated work. Do not use a blanket add/reset/cleanup to manufacture a clean tree.

## Required release-review evidence

1. Diagnose the failed controlled-recipient invitation using sanitized provider evidence, agree exact retry/reissue steps, then close live resend or obtain explicit deferral. Keep staging acceptance conditional.
2. Review P3-06's distinctions: actual provider transport outage was not induced; the database failure drill was scoped and intentional; ordinary authenticated UI is user-confirmed; operator UI and live delayed-response browser races were not automatically driven against real sessions.
3. Confirm retention/disposal ownership for the fictional operator, controlled-mailbox account, other test identities and intentional reconciliation/audit fixtures. Do not delete records or bypass self-deactivation/operator-rotation policy as an implicit cleanup step.
4. Review and, only when authorized, commit the complete intended source. Run hosted GitHub Actions from that reviewed commit and record checkout, tests, audit gate, build and failure-artifact behavior. Local Linux reproduction is valuable evidence but not a hosted run.
5. Name the real operator and recovery authority, approved production origin/callbacks, invitation window/cooldown, backup/restore custodian and privacy/retention owner. Staging fixture identities and proposed test settings do not settle these decisions.
6. Prepare a concrete production change/verification/recovery plan against an independently verified target and current migration history. Do not apply a staging baseline blindly to an existing database. Review privileged restore/erase exposure separately from invoking those functions.

## Work performed in this continuation

Read the current acceptance/roadmap state, corrected obsolete UM-03/UM-04 statuses, prepared the candidate source inventory and this checklist. The user supplied the controlled mailbox. One authorized initial invitation was recorded failed/unbound, adding one invitation and operation but no Auth user or profile. No resend ran. Read-only aggregate logs contained a rate-limit signature without exposing message contents. Updated P3-06 with counts and the unresolved correlation. No application/test/dependency/configuration change, deployment, commit or push was performed in this continuation. No full regression rerun is claimed for documentation and a read-only hash inventory.

Candidate inventory: 276 files. Manifest SHA-256: `24f3ca7610fa28f96ddcbd448e80c8f403930559ad6ceaf8943def3d1daed0ed`. Documentation and staging-only changes do not alter these source inputs.

Follow-up diagnosis: [invitation failure and retry plan](P3_07_INVITATION_RETRY_PLAN.md) correlates the failed operation and provider rate-limit signature to the same second. Rate limiting is the likely cause. Existing terminal/duplicate guards prevent a safe retry through current commands. Recommended next implementation is an explicit audited reissue workflow, followed by one controlled live resend drill. No retry or mail-policy change was made.

Brevo staging setup is authorized and [the credential-free setup guide](../setup/STAGING_BREVO_SMTP.md) is prepared. Account/sender readiness and user-entered SMTP credentials are pending. No provider switch, quota change or delivery verification is claimed. SMTP capacity does not remove the failed-invitation reissue requirement.

Implementation follow-up: [P3-08](P3_08_REISSUE_IMPLEMENTATION.md) implements the audited reissue workflow and deploys migration 011/function version 2 to staging. Its verification supersedes the earlier proposed-only reissue status and twelve-migration baseline. No new email has been sent; live resend and receipt remain pending mailbox-control confirmation. The P3-07 source inventory is historical after these changes.

Latest live result: the user confirmed mailbox control and the P3-08 reissue drill ran once. SMTP authentication failed (535 signature); the application retained reconciliation and stopped before resend/cancellation. No matching Auth identity was created. Correct SMTP login/key privately, then review a scoped recovery before retrying. See P3-08 for actual evidence and current counts.

November 16 status: P3-09 reconciliation is applied and verified. Email sending is explicitly deferred by the user due to lost access to the test mailbox. Invitation/recovery subjects are installed; [HTML body installation](../setup/STAGING_EMAIL_INSTALLATION.md) needs the authenticated dashboard. Live resend/delivery remains open, not passed. Do not infer staging sign-off from the deferral.

November 16 live email follow-up: [P3-10](P3_10_STAGING_EMAIL_ACCEPTANCE.md) closes the successful controlled invite/resend and Gmail receipt/branding check using a new explicitly supplied controlled recipient. Cooldown and recorded idempotent results passed; its invitation is cancelled and account inactive. Prior failure/repair history is preserved. Successful hosted reissue of the earlier recipient and other documented limitations remain for PM disposition. Source review, hosted CI and production approval remain separate.

P3-11 PM follow-up: the empty-screen report is explained by the disposable staging dataset containing no business records. Four new actual-SQL checks verify shared non-operator administrator reads/edits without broader authority. Current complete suite passes 384 tests/70 files plus 21 browser scenarios, typechecks/build and zero-vulnerability audit. Recommend advancing exact source-scope review; hosted business walkthrough/recovery/email-client limits remain explicit.
