# Staging email template installation

November 16, 2026 (Asia/Manila). Target only: afzxkbamwjmrvnhgfozs. **Two subjects independently verified; invitation/recovery bodies user-confirmed saved. The later explicitly controlled invitation/resend test passed with Gmail receipt/branding confirmation (P3-10).** Production HOLD.

## Completed

The reviewed sparse config declared only the invitation and recovery subjects. Its CLI diff did not include HTML bodies even though content_path was supplied. Only the two supported subject updates were applied. A fresh diff returned zero subject drift; all nineteen undeclared settings compared equal before/after, including SMTP, rate limit, signup, callbacks and MFA. No provider email endpoint, account command, deployment or migration ran. No HTML installation is claimed.

Installed subjects:

- Invite user: [Staging] You are invited to IRM Ministries Cupang
- Reset password: [Staging] Reset your IRM Ministries Cupang password

The prior subjects and sanitized verification result are retained in ignored .staging/email-template-subject-backup.json and .staging/email-template-subject-result.json. No SMTP credentials were printed or saved by this task.

## Manual HTML installation

1. Open [the staging dashboard](https://supabase.com/dashboard/project/afzxkbamwjmrvnhgfozs), verify the reference, then Authentication > Emails > Templates (labels may vary).
2. Open Invite user. Save a private copy of its current HTML body for rollback. Replace the body with the complete [invite.html](../../emails/auth/invite.html) file. Keep the installed subject and save.
3. Open Reset password. Privately back up the current body, paste the complete [reset-password.html](../../emails/auth/reset-password.html) file, keep the installed subject and save.
4. Retain the exact {{ .ConfirmationURL }} placeholders. Do not paste preview.html or replace verification links with SiteURL. Leave Magic link and all other settings unchanged.
5. Confirm both bodies saved. Do not press test-send: the user cannot currently access the disposable recipient and explicitly deferred sending. No replacement mailbox is inferred.

Source SHA-256:

- invite.html: 1034d7164d27cfe273e40775434f1b52d92a7596179ffb8850a6840823459561
- reset-password.html: face988d2c26720ab41d06848663b3e595dd6a584ad9ad0925c1bd6dba60a694

For rollback, restore only the saved body and subject for the affected template. Never restore an entire Auth config snapshot or SMTP credential file. Template installation does not verify credentials, delivery or email-client rendering. The user controls the authenticated dashboard; no browser session or password is requested by the assistant.

## Acceptance and roadmap

The approved reconciliation remains complete (P3-09). SMTP credential correctness, real reissue/resend, delivery, cooldown/idempotency and final pending-fixture cancellation remain open. Defer is not pass. After manual HTML confirmation, retain the evidence for PM review and proceed with source/operational review preparation without claiming staging sign-off or hosted CI. Resume email testing only after an explicitly controlled recipient is available and a new guarded checkpoint is prepared; preserve the original stopped checkpoint. No stage/commit/push is authorized by this installation task.

The earlier deferral/manual-install notes above describe the pre-test state. The user subsequently supplied a new controlled recipient and confirmed saving both bodies; invitation/resend delivery passed as documented in [P3-10](../reports/P3_10_STAGING_EMAIL_ACCEPTANCE.md). Recovery email delivery is still untested. Magic link was not installed. No further message is authorized implicitly by completion.
