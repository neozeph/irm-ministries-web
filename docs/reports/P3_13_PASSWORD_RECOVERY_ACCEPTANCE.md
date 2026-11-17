# P3-13 - Post-merge password-recovery acceptance

November 16, 2026 (Asia/Manila). **Functional recovery flow passed by user confirmation: new reset email, password change, new-password sign-in, expected inactive-account denial and final sign-out. Approval state verified read-only.** Production HOLD. This is a staging verification task, not a new feature or account activation.

## Source baseline

Read-only fetch confirms origin/main contains merge commit 394ada1 (PR #1) and the tested source commit 7c011a1. The origin/main and local dev trees compare equal; dev was not switched, rebased or reset. The merge itself is verified through Git, not an inferred PR state. Post-merge main CI status has not been independently verified; the earlier branch-green result was user-reported. The user retains PR/push control. No commit, stage or push was performed.

## Prepared recovery check

The existing fixed staging launcher validated project afzxkbamwjmrvnhgfozs and started at http://localhost:5173. The request route is /admin/forgot-password and the approved callback is /admin/reset-password. Read-only preflight targeted only the account bound to the completed P3-10 controlled-delivery checkpoint. It remains bound, inactive and its invitation cancelled; its Auth email is confirmed and no previous recovery_sent_at timestamp was present. No password, password hash, token, reset link or browser session was read. The non-secret timestamp/state baseline is saved under ignored .staging/password-recovery-preflight.json.

Ask the user to perform exactly one request through the staging forgot-password form using the same controlled mailbox. The user opens the newest reset email and sets a password privately, observes the completion/approval-required message and signs out. Then the user may explicitly sign in to verify the new password works but administrator workspace access remains denied. Never reopen or accept the old cancelled invitation to manufacture approval. Do not automatically repeat a request on delay/failure.

Acceptance evidence required:

1. User confirms one branded reset email arrived and the reset link opens the correct local reset page.
2. User changes the password without sharing it or the live link, observes completion and confirms sign-out.
3. User confirms explicit sign-in accepts the new password but the inactive account cannot enter /admin; signs out again.
4. Read-only postflight confirms the recovery timestamp advanced while the invitation remains cancelled and profile inactive. Do not inspect password material to verify a password change; use user-confirmed completion/sign-in evidence.

A delivered link or provider acceptance alone does not pass all steps. If the user is not ready, defer email and prepare the separate fictional business-data walkthrough plan without seeding staging implicitly. Current business data remains zero as recorded in P3-11. No new email, reset, account mutation, migration or deployment was performed in this preparation.

The user must enter credentials themselves under docs/feature-workflow.md's browser boundary. No browser automation authenticates as this account. Keep the manual-test server running while the user completes the check; stop it afterward. No other staging browser runner should claim/reuse port 5173 during the manual check.

## Password/login and approval postflight

The user initially reported no reset email, then reported changing the password, seeing Access denied and successfully signing in with the new password. These statements confirm a working new-password sign-in and the expected inactive-account denial. They do not yet identify whether the link used was the new recovery email or the original invitation, so recovery email delivery/branding/callback is not marked passed. The assistant requested only the email type and final sign-out status, never the URL or password.

Fresh read-only postflight confirms the invitation remains cancelled, the profile inactive, active-profile count two and management-operation count twenty. Auth updated_at is later than preflight; recovery_sent_at is still null at observation. No password material was inspected. A current null recovery timestamp alone is not used to infer which link was consumed or to claim failure/success of email delivery. No application, policy or account write was made by the assistant. The prior no-mail observation remains historical; no repeat send was triggered by the assistant.

Keep the server available until the user confirms final sign-out. If the original invitation was used, record that separately and leave recovery-email acceptance open rather than re-labelling the path. No activation or invitation reopening is authorized by password success.

## Final user confirmation

The user explicitly confirmed using the new password-reset email, not the original invitation, and confirmed final sign-out after Access denied. This closes the ambiguity in the earlier observations. Functional recovery email receipt/link use, password change, successful explicit new-password sign-in and inactive-account denial are passed as manual user evidence. The latest read-only postflight still shows cancelled invitation, inactive profile, two active profiles and twenty management operations. No administrator activation or invitation reopening occurred.

The reset email visual branding and exact callback URL were not separately inspected or explicitly confirmed. A recovery_sent_at advance was not observed (the field remained null); no metadata-only send proof is claimed. The user-confirmed new-reset-email use and new-password login support the functional result without reading password material. This is not an automated authenticated-browser trace or a blanket staging sign-off.

After the user confirmed sign-out, the assistant stopped only the temporary staging frontend it had launched. No account, Auth policy, migration or production change was made. No additional email or reset request was sent by the assistant. No application/test/dependency change or new regression run was needed for documenting these manual results. No files were staged, committed or pushed.

Next roadmap item: prepare the minimal fictional business-data/two-account staging walkthrough and its verification/retention scope before any hosted business-data creation. Preserve remaining hosted reissue, post-merge main CI and operational release gates. Production HOLD.
