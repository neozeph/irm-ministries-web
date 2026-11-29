# 022: Email-only invitations and password matching

November 29, 2026.

## Behavior

- Invitation form asks only for an email address. No display name is collected or submitted by the frontend.
- The recipient chooses their own username during setup. Until then, account rows and confirmations show “Username not set” and a short account reference. Historical display names are never used as a fallback.
- Account search uses usernames. The sidebar uses the current administrator's username.
- Password reset shows neutral guidance before confirmation is entered, then green “Passwords match.” or red “Passwords don’t match.” Feedback updates when either field changes and is associated with the confirmation input for screen readers. Password-length and submit-time validation remain separate.

## Compatibility

Migration 023 returns a nullable `username`. Its legacy `display_name` response alias contains only that username or the short reference, allowing the previously deployed frontend to continue working. The new frontend explicitly strips that alias from its cache. Existing stored names and audit history are preserved.

The Edge Function accepts email-only invitations. It accepts older clients' name fields for compatibility, but the runtime supplies a fixed internal placeholder to the existing database command. This avoids an unnecessary rewrite of invitation recovery, audit and authorization functions. The user-facing workflow contains no display-name field.

## Hosted verification

- Reviewed dry run contained only `20261129002300_username_only_accounts.sql`; applied it to staging project `afzxkbamwjmrvnhgfozs`.
- Deployed staging `user-management` through the Supabase API. No real invitation emails were sent during verification.
- Read-only postflight confirms username-only labels, current operator username `admin`, exactly two active admins, anonymous account/profile RPC execution denied and migration recorded.
- Business counts unchanged: 2 members, 1 service, 2 attendance and 1 giving record. Audit rows 97 and operations 35 are unchanged from the previous cleanup. No accounts were changed by this task.
- Matching frontend deployment remains pending. Production untouched.

## Local verification

- Focused SQL, API, Edge Function and form tests: 64 passed.
- Application/browser and Edge Function typechecks passed. Production build passed.
- Existing account search/administrator browser checks: 29 passed. New phone/desktop form checks: 2 passed after correcting their missing synthetic-auth fixture initialization.
- Inspected rendered phone password-reset and desktop invitation screenshots. No horizontal overflow in the new phone/desktop form checks.
- Full regression run passed 463 of 465 tests; its two failures were obsolete invitation display-name searches. Updated those assertions to select the intended failed/expired status. Final database rerun result is recorded below.
- Final database/server/API rerun: all 77 tests across 3 files passed, including all 65 database account-management scenarios. The two obsolete full-suite assertions are resolved.
