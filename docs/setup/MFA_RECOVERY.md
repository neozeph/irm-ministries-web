# Remove the legacy administrator MFA factor

Target: project `ypkqhakxndqtmnfwdwqa`, application user `filesofjosef@gmail.com`. Owner authorized removal of this account's existing factor only. Do not change project-wide Auth settings, delete/recreate the user, edit its profile, or retrieve project secret keys.

## Why password recovery fails

Supabase Auth requires a higher-assurance session for password updates when an account has an enrolled MFA factor. A recovery email may establish a valid session without that assurance; getUser can succeed while updateUser returns HTTP 401 with insufficient_aal. Removing the application's MFA screens or disabling new enrollment does not remove the existing hosted factor.

Locally verified: no browser MFA calls or setup/verification components remain; local TOTP/phone enrollment and verification are disabled; the password-only migration's active-administrator helper does not require aal2. Local configuration is not evidence of hosted configuration. No hosted factor removal or configuration change was performed during this review; a Dashboard session is unavailable to the agent.

## Targeted Dashboard operation

1. Open [the project's Authentication Users page](https://supabase.com/dashboard/project/ypkqhakxndqtmnfwdwqa/auth/users) using your authorized project operator account. This is the application's user list, not your Supabase platform account's security settings.
2. Select exactly `filesofjosef@gmail.com`. Record its Auth user ID and inspect its existing MFA factors. Do not share reset URLs, session data, or secrets.
3. Use the user detail action **Remove MFA factors**, or the individual factor's remove action if the Dashboard presents factors separately. Confirm that the dialog concerns this user's factors only. Do not choose Delete user, ban/deactivate the user, or change global MFA controls. If this action is unavailable, have an authorized project owner perform the same targeted operation; do not substitute direct Auth-table deletes or broad credential retrieval.
4. Refresh the user details. Verify there are no enrolled factors and the Auth user ID is unchanged. Leave the administrator profile and application records untouched.

Dashboard labels may vary by version. Removing a factor is an account-level operation; it does not require weakening RLS or changing project-wide password/recovery policies.

## Preserve administrator access

Before and after factor removal, the operator can run this read-only SQL in Dashboard SQL Editor to compare only the affected identity/profile:

```sql
select u.id as auth_user_id, u.email, u.email_confirmed_at, u.banned_until,
       p.id as profile_id, p.display_name, p.is_active
from auth.users as u
left join public.profiles as p on p.auth_user_id = u.id
where lower(u.email) = 'filesofjosef@gmail.com';
```

Expect the same Auth user/profile IDs, confirmed email, no current ban, and is_active true. If approval differs, stop and investigate; do not activate a profile as a side effect of factor removal. Keep results private. After resetting the password, successful entry to `/admin` verifies that the live guard's get_admin_access call still confirms approval.

## Verify fresh recovery

1. Inspect Auth URL Configuration without changing it. For this local test, the exact `http://localhost:5173/admin/reset-password` destination must already be allowlisted. If missing, obtain authorization for that specific hosted configuration change before editing it.
2. Open `http://localhost:5173/admin/forgot-password`, enter the affected email, and submit once. A neutral confirmation alone does not prove email delivery or account existence.
3. Confirm receipt of a newly generated reset email and, when available, the corresponding recovery-request event in Auth audit logs. Do not paste the link into chat or logs. Open the latest link in the intended browser and confirm it reaches `/admin/reset-password`.
4. Set a new, different password meeting the password policy. Expect confirmed success and local sign-out without any authenticator prompt. Then sign in at `/admin/login` and verify administrator access. Verify the old password is rejected using a separate signed-out browser context.
5. Recheck the unchanged user/profile and empty factor list. Auth audit events can corroborate factor removal and recovery requests. Record only outcomes, not credentials, reset links, or personal record contents.

## Latest verification — November 11, 2026

The owner reports removing the hosted factors. The agent then requested a fresh recovery email once, using only the application publishable key and the exact local reset destination. Supabase returned HTTP 429 with over_email_send_rate_limit; the request was not accepted. No automatic retries or email-setting changes were made. Factor removal is owner-confirmed, not independently inspected. Email delivery, password change, and preserved live administrator access remain pending. Retry once the email rate-limit window clears, then complete the verification above.

References: [Supabase password-update enforcement](https://github.com/supabase/auth/blob/master/internal/api/user.go), [Auth error codes](https://supabase.com/docs/guides/auth/debugging/error-codes), [Auth audit logs](https://supabase.com/docs/guides/auth/audit-logs).
