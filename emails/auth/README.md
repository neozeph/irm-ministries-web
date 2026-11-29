# IRM authentication emails

Staging status: invitation/recovery bodies are user-confirmed saved; invitation/resend Gmail receipt and branding were confirmed in P3-10. Recovery delivery is untested and Magic link is not installed. Open [preview.html](preview.html) locally to compare them. Preview links are fictional and iframe navigation is sandboxed. Do not paste preview.html into an email template editor.

| File | Supabase Authentication > Emails template | Suggested subject |
| --- | --- | --- |
| invite.html | Invite user | You are invited to IRM Ministries Cupang |
| reset-password.html | Reset password | Reset your IRM Ministries Cupang password |
| magic-link.html | Magic link | Your IRM Ministries Cupang sign-in link |

For staging, prefix the subjects with [Staging]. These are Supabase templates; Brevo transports the resulting email. They are not Brevo campaign templates. The app currently exposes password login/recovery and invitation setup; including a magic-link design does not add a new login flow.

Use the complete corresponding HTML file in the intended Supabase template body and retain every {{ .ConfirmationURL }} placeholder exactly. Supabase generates the verification link and uses the configured allowed callback; do not replace it with a raw SiteURL or hand-written token URL. The invitation callback must remain /admin/setup and recovery /admin/reset-password. Preview replacements are never used in source templates. Reference: [Supabase email templates](https://supabase.com/docs/guides/auth/auth-email-templates).

The design inherits jade #023031, ivory #F7F5EF, sand #E7E1D4 and a restrained gold rule from the repository palette. Local templates now request Google Sans Flex with Black headings and Medium body text. Sans-serif fallback body text, inline styles, presentation tables, a 600px Outlook wrapper, preheaders and fallback links support email clients without web fonts or scripts. The text wordmark works without a hosted logo/domain or remote image requests. No personal data, real invitation links or credentials are embedded. The optional web-font faces reference Google Fonts CDN assets; unsupported clients use the fallback. These typography updates are local and have not replaced hosted template bodies.

Before installing, save the current bodies/subjects privately for rollback and review the exact staging target. Disable provider link tracking for Auth mail. Do not enable signup, alter MFA/callbacks or send tests as a side effect of installing templates. Installation is a separate action from this requested file delivery.

Browser rendering at desktop/mobile can be checked locally. Outlook/Gmail/iOS rendering, dark-mode transformations, link rewriting, preheader behavior and actual inbox delivery still require a controlled email-client check; browser screenshots do not prove those behaviors. No production deployment or SMTP authentication success is claimed.

Suggested dashboard mapping and subjects (prefix subjects with [Staging] for tests):

| Supabase template | HTML file | Subject |
| --- | --- | --- |
| Invite user | invite.html | You are invited to IRM Ministries Cupang |
| Reset password | reset-password.html | Reset your IRM Ministries Cupang password |
| Magic link | magic-link.html | Your IRM Ministries Cupang sign-in link |

Open preview.html for fictional-link previews. It is not an email body and must not be pasted into Supabase.
