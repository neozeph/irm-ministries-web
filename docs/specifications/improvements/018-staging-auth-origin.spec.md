# 018: Official staging authentication origin

November 26, 2026. User authorized `https://irm-ministries-staging.vercel.app/` as the official staging app and requested authentication email/redirect corrections. Target: `afzxkbamwjmrvnhgfozs` only.

- [x] Public deployed assets reference the staging Supabase project.
- [x] Hosted Site URL is `https://irm-ministries-staging.vercel.app`. Exact hosted `/admin/setup` and `/admin/reset-password` callbacks are allowed. Existing exact localhost development callbacks are retained. No ChatGPT origin is in this allowlist. These URL settings already matched at inspection.
- [x] Set `USER_MANAGEMENT_ORIGIN` to the official origin and `USER_MANAGEMENT_INVITE_REDIRECT` to its `/admin/setup` path. Both saved values independently verified by SHA-256 against CLI secret-list hashes. No secret value was printed.
- [x] Changed the generic magic-link subject to `[Staging] Your IRM Ministries Cupang sign-in link` using a sparse config push. Invitation and recovery subjects already use the approved staging branding.
- [x] Verified all three saved email-body previews in the authenticated staging Supabase dashboard: invitation, password recovery and magic link. Bodies already use IRM branding and `{{ .ConfirmationURL }}` placeholders. No HTML replacement was necessary or claimed.
- [x] Fresh config diff has zero declared-setting drift. All seventeen unrelated remote-only settings compared equal before/after, including SMTP, signup and MFA settings.
- [x] Live invitation-service OPTIONS request from the official origin returned HTTP 204 with the correct Access-Control-Allow-Origin header. No account operation or email send was invoked.
- [x] Updated the durable sparse staging URL configuration in `docs/setup/STAGING_AUTH_CONFIG.toml`.
- [ ] Fresh delivered-email click-through acceptance. Existing received emails retain their originally generated links; configuration updates do not rewrite them.

No production settings, credentials, accounts, schema, records or frontend code were changed. Supabase labels this project's main branch “production”; the explicitly selected project is the user's staging project.
