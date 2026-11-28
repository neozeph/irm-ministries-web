# 019: Administrator username or email login

November 28, 2026. User requested username/email plus password and password-eye controls. User chose administrator-owned usernames during invitation setup. Migration 020 is now applied and checked on staging under subsequent explicit authorization. Login-function deployment, account workflow acceptance and frontend release remain pending.

## Behavior

- Login accepts a username or email with the existing password. Email login continues through Supabase Auth directly.
- During invitation setup, an administrator may choose an optional username. Skipping it preserves email-only sign-in. Password update, invitation acceptance and operator activation remain separate. Username conflicts can be retried without changing the password again.
- Existing active administrators choose their own username through User Management → Account help → Choose my username. Operator authority is not required to set your own username.
- Usernames have 3–30 characters, start with a letter, and allow letters, digits, dots, underscores and hyphens. They are trimmed, stored lowercase, unique and immutable through this initial UI. Saving the same username again is idempotent. No public signup or password/permission change is introduced.
- Recovery continues to use the account's email. Login, new-password and confirmation-password fields have independent eye buttons. Existing shared eye controls were retained; a direct reset-form regression now verifies them.

## Private authentication boundary

Migration `20261128002000_admin_usernames.sql` stores usernames in a private table with no browser read/write grants. The authenticated setter derives ownership from `auth.uid()` and requires a verified active administrator or accepted invitation. It records an audited username choice. Callers cannot supply another user's ID.

The new `username-login` Edge Function accepts username/password only. Its service-only database resolver returns an email only for a verified active account. The server checks the password with Supabase Auth using the public key, then returns only access/refresh tokens; the frontend installs the provider session through `setSession`. No email lookup result, service key, provider error body or password is logged or returned.

The login function intentionally has `verify_jwt=false`: a new sign-in has no authenticated session yet. Password verification is the authentication boundary. It enforces the configured origin, restricts methods/body size, uses generic failure responses and counts known/unknown username attempts alike. An unknown username takes the provider password-check path without creating an account.

Independent review identified shared provider IP capacity. The final database limits are 3 attempts per username per minute and 5 attempts globally per minute, including successes. They protect the small church deployment's shared edge egress and keep its own requests below documented default provider limits. Email sign-in remains an independent fallback. Before increasing capacity, implement supported, trusted client-IP forwarding and verify the target project's actual provider rate settings. Do not trust a browser-supplied IP header.

## Verification

Final local results: **461 tests across 64 files**, **107 browser scenarios**, application/browser typecheck, runtime typecheck, production build and diff whitespace checks pass. Mobile login/setup screenshots inspected. Independent review's shared-egress rate-limit finding was addressed with the documented low-capacity throttle; final review found no further important issue. These are local results, not a hosted login acceptance claim.

- Focused database checks cover uniqueness, lowercase normalization, own-account assignment, immutability, denied browser mapping reads, inactive login denial and durable per-name/global throttles.
- Server checks cover normalized lookup, unchanged passwords, token-only success responses, unknown/inactive/wrong-password failures, origin enforcement, forged fields and oversized bodies.
- Frontend checks cover username sign-in, email compatibility, administrator-selected setup usernames and password-eye independence.
- Browser checks cover mobile username login, invited username setup, existing non-operator self-service and unchanged activation/account permissions.
- Typecheck:runtime now includes both the new login handler and Deno entry point. Application/browser typecheck and production build are part of final verification.

## Staging rollout required

1. Review the exact pending migration dry run on staging and apply only migration 020 after rollout authorization.
2. Deploy `username-login` with its intended public gateway configuration from `supabase/config.toml`. Existing server environment supplies SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ANON_KEY and USER_MANAGEMENT_ORIGIN; do not copy these secrets into frontend variables.
3. Check the hosted origin and actual provider throttles. Verify wrong-password, inactive, unknown-name and rate-limited requests fail without exposing emails.
4. Release the matching frontend. Have existing administrators choose their own usernames and verify username/email/password login and email recovery with controlled accounts. Invitation acceptance still requires separate operator activation.
5. Verify the exact deployed commit and green CI before production rollout. Existing email sign-in remains compatible with the previous schema; username selection/login requires this new migration and function.

## Staging migration application — November 28

The user requested the migration first, followed by administrator workflow testing. Target: `afzxkbamwjmrvnhgfozs` only. The dry run listed only `20261128002000_admin_usernames.sql` with no seeds or roles. Application succeeded, and a follow-up dry run reported no pending migrations. Migration SHA-256: `f4fb63422095f95ed5fd5777b4c3834b6b425c7a55f72737d1bb81ed419e397f`.

Pre/post counts match: 12 Auth users, 10 profiles, 1 operator, 2 members, 1 service, 2 attendance rows, 1 giving row and 81 audit rows. The new username and rate-limit tables are empty. No username was assigned and no account or business record was changed.

Hosted grants verified: anonymous callers cannot execute the setter or lookup; authenticated callers can execute the own-account setter but cannot execute the lookup or read the private username table; only the service role has lookup execution. These are schema/grant checks, not completed browser login acceptance. The new function and matching frontend are still required before testing username login on the official staging app. Production is unchanged.
