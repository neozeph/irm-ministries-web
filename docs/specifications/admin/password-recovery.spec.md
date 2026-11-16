# Administrator password recovery

Implemented November 11, 2026. Hosted email delivery and browser end-to-end verification remain pending.

## Workflow

The sign-in page links to `/admin/forgot-password`. A valid email submits one Supabase reset request with an exact same-origin `/admin/reset-password` destination. The confirmation does not reveal whether an account exists. Transport/rate-limit errors remain generic and inline; requests are never automatically retried.

The reset page checks the Auth user before showing password fields and rechecks before updating. Supabase handles the recovery link and session; the application never parses, displays, or logs its credentials. A valid existing authenticated session may also change its password here. Missing/expired sessions receive a new-link action. Auth recovery/sign-in events trigger verification outside the Auth callback lock; sign-out disables the form.

Require at least twelve characters and matching confirmation. Retain fields on an uncertain update failure; clear them after confirmed success. Confirmed success remains visible if subsequent local sign-out fails, with a dedicated retry that never repeats the password update. Existing sessions on other devices are not claimed to be revoked.

Clear private caches on entry to the reset flow and after password changes. Use React Hook Form, feature mutation hooks, and the existing semantic controls/login layout. Password mutations use no automatic retries or retained inactive mutation data. Account recovery never creates an account, activates a profile, or bypasses RLS/administrator approval.

## Deployment requirements

For the remaining hosted operation and identity/access checks, follow the [targeted MFA recovery runbook](../../setup/MFA_RECOVERY.md). No project secret retrieval or global Auth-policy change is required.

### Password-only policy

The owner requested complete removal of authenticator setup and verification. All enrollment and recovery challenge components and browser MFA API calls are removed. A legacy insufficient_aal response explains that the project operator must remove the existing factor in Supabase Authentication; the frontend cannot bypass this server requirement. Hosted factor removal has not been performed because credential retrieval was blocked by automatic approval review.

To finish: open Supabase Authentication ? Users ? filesofjosef@gmail.com and remove the existing MFA factor using the account's factor controls. Verify the factor list is empty, then request a fresh password-reset email. Disabling enrollment alone does not remove an existing factor. Do not delete the user or its administrator profile.

Session/JWT, password-policy, and reauthentication errors retain their specific safe instructions. No raw backend messages or credentials are shown.

Allowlist `http://localhost:5173/admin/reset-password` in Supabase Auth URL Configuration for local development. Add the exact deployed HTTPS equivalent before release, and confirm the deployed origin/site URL and recovery email template. Do not use a broad wildcard for production. This implementation does not change hosted Auth configuration or send a test email automatically.

## Acceptance evidence

Ten recovery workflow tests cover validation, reset request and redirect, session denial and expiry, password updates, independent sign-out retry, legacy factor guidance without code UI, unauthorized sessions, and same-password errors.

Still required: request a real reset email after allowlisting the destination, open it in the intended browser, set a new password, verify new-password login and old-password denial, verify expired/reused links, and review keyboard/mobile presentation. Email delivery, hosted redirect behavior, and cross-device session behavior are not established by mocked component tests.

API reference: [Supabase password recovery](https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail).
