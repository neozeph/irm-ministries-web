# Brevo SMTP for disposable staging

Prepared November 15, 2026 (Asia/Manila). Status: **user saved Brevo SMTP configuration; non-secret staging settings verified read-only**. The user confirmed sender verification and dashboard save. No delivery test has run.

Target only: [irm-ministries-staging](https://supabase.com/dashboard/project/afzxkbamwjmrvnhgfozs). Verify reference afzxkbamwjmrvnhgfozs before saving. Production remains untouched.

## User setup

1. Create/sign in to Brevo and ensure transactional sending is enabled. Verify a sender address you control and authenticate its domain when you control DNS. Do not use a disposable recipient as the sender.
2. In Brevo's SMTP settings, obtain the displayed SMTP login and create a dedicated staging SMTP key. Use an SMTP key, not a Brevo API key or account password. Enter it only into Supabase's password field. Never paste it into chat, source files, env templates or reports.
3. In the staging Supabase dashboard, open Authentication > Emails > SMTP settings (labels can vary). Enable custom SMTP and enter:

| Setting | Value |
| --- | --- |
| Host | smtp-relay.brevo.com |
| Port | 587 (STARTTLS) |
| Username | Exact SMTP login displayed by Brevo |
| Password | Dedicated Brevo staging SMTP key |
| Sender email | Your Brevo-verified sender |
| Sender name | IRM Ministries Staging |

4. Disable click/link tracking for Auth messages in Brevo. Rewritten invitation/recovery links can break authentication. Keep email confirmation, MFA, signup-disabled policy and current localhost callbacks unchanged.
5. Under Authentication > Rate Limits, set the email-send limit to **10 per hour** for staging. Keep the application resend cooldown at **60 seconds**. These are separate controls. Do not replace the repository's full Supabase configuration or push it to achieve this change.
6. Report only that setup is complete and the non-secret sender address if needed. Do not send keys, screenshots containing credentials, invitation URLs or passwords.

## Free-tier budget

Brevo currently advertises 300 sends/day on its free plan, shared with other traffic in that account. A 10/hour staging limit gives a nominal 240 sends over 24 hours, but is not a strict provider-day budget or a guarantee against boundary bursts, account-wide usage, additional provider restrictions or delayed/queued messages. Prefer an account used only for this testing, monitor its actual daily usage and stop further tests before exhausting quota. No application-wide daily budget or Brevo quota integration has been implemented here. A strict combined daily budget requires additional enforcement across every sending source.

## Verification after setup

Read only allowlisted settings: SMTP enabled, expected host/port, email limit, signup-disabled policy and unchanged callbacks/MFA. Never dump the whole Auth configuration because it may contain credentials. Configuration success is not delivery proof.

Do not press send-test buttons repeatedly. Plan one controlled message and confirm remaining quota first. Existing failed invitations cannot be retried by changing SMTP alone. Follow [the audited reissue proposal](../reports/P3_07_INVITATION_RETRY_PLAN.md) before using the already-failed controlled recipient. No direct Auth invite, ledger deletion/state rewrite or fresh recipient substitution bypasses that requirement. Successful resend remains open until the actual reviewed flow passes and receipt is confirmed without exposing links.

If settings are rejected or delivery fails, capture only sanitized error codes/timestamps. Stop instead of retrying automatically. For rollback, pause email tests and restore only the previous SMTP/rate settings through the dashboard. Do not undo invitation/audit history or assume the old provider can deliver.

## References

- [Brevo SMTP instructions](https://help.brevo.com/hc/en-us/articles/7924908994450-Send-transactional-emails-using-Brevo-SMTP)
- [Brevo free-plan limits](https://help.brevo.com/hc/en-us/articles/208589409-About-Brevo-s-pricing-plans)
- [Supabase custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp)
- [Supabase Auth link tracking](https://supabase.com/docs/guides/auth/auth-email-templates)

## Saved configuration verification

November 15, 2026: explicitly targeted read-only CLI config diff against staging afzxkbamwjmrvnhgfozs confirmed custom SMTP enabled, host smtp-relay.brevo.com, port 587 and Auth email-send limit 10/hour. TOTP enrollment and verification remain enabled. The sparse staging configuration has zero declared-setting drift, confirming unchanged signup-disabled policy, site URL and callback list. Raw configuration was captured privately in memory and only allowlisted values were displayed. Credentials and sender identities were not printed or persisted. No settings were pushed, email sent or account changed by this verification.

User-confirmed sender verification is not independently verified Brevo account activation, tracking configuration or mailbox delivery. Successful live resend remains blocked by the existing failed-invitation recovery policy. Next: implement and locally verify the audited reissue workflow before the controlled staging delivery/resend drill.

Reissue implementation: [P3-08](../reports/P3_08_REISSUE_IMPLEMENTATION.md) is deployed to staging. The controlled email drill still awaits renewed mailbox-control confirmation; no delivery is claimed.

Latest live result: the user confirmed mailbox control and the P3-08 reissue drill ran once. SMTP authentication failed (535 signature); the application retained reconciliation and stopped before resend/cancellation. No matching Auth identity was created. Correct SMTP login/key privately, then review a scoped recovery before retrying. See P3-08 for actual evidence and current counts.

November 16: user reports credentials corrected; non-secret host/port/rate/security settings were reverified. Authentication/delivery is not yet proven. [P3-09](../reports/P3_09_SCOPED_SMTP_RECOVERY.md) prepares an exact locally tested reconciliation repair, awaiting separate approval before any hosted write or subsequent email test.
