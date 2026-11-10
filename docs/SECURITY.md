# Security approach

Status: **Planned controls; the current application is an unsecured frontend preview.**

## Verified current state

- Admin routes have no authentication guards. The login form only displays a notice.
- Check-in stores nothing and sends nothing. No page currently uses the Supabase client.
- The client expects a project URL and publishable key; no credential values are recorded here.
- Environment files are excluded by `.gitignore`, except the example file. Git tracking could not be verified because usable repository metadata was absent.
- No application RLS policies or migrations were found locally. Hosted controls were not verified.
- Local `supabase/config.toml` enables signup, disables email confirmations, and sets a six-character minimum password length. These local settings do not satisfy the intended invite-only approach and do not establish hosted settings.

Do not collect real member, visitor, or financial information in the current preview.

## Planned account access

The [administrator access specification](ADMIN_ACCESS.md) defines the proposed implementation sequence, access matrix, provisioning/recovery behavior, and acceptance tests. Decisions A1–A7 remain pending; no controls in that specification are implemented by this documentation milestone.

Only a small number of church-approved administrators will have dashboard access initially. Accounts are invite-only; public registration is not part of the system. Members and visitors do not need accounts. No staff multi-role model is required for the initial scope.

A trusted project operator will provision the first administrator. Later invitations must verify the acting administrator on the server. Never make the first public signup an administrator or infer access from user-editable profile metadata. The exact administrator list and financial responsibilities require church approval.

## Planned authentication and sessions

Use Supabase Auth for login, password recovery, session renewal, and logout. Load an active internal administrator profile before rendering private pages. Missing or inactive profiles receive no protected access. Clear private cached data on logout or account changes; show a clear access-denied state.

Use HTTPS, approved invitation/recovery redirects, strong passwords, and MFA for administrators. Check current account status on protected database operations so deactivation does not depend only on token expiry. Verify these behaviors before production; none is implemented by the current login prototype.

## Planned database protection

Row Level Security (RLS) is a database rule system that limits which records a caller can read or change. Enable it on every protected table and grant only necessary access. Frontend route guards are for navigation; they are not the security boundary.

| Caller | Intended access |
| --- | --- |
| Public visitor | Approved public content and narrowly validated check-in submission only |
| Authenticated account without active administrator approval | No protected records |
| Active authorized administrator | Approved dashboard functions and records; financial authority must be confirmed before enabling giving |
| Trusted server process | Only the specific provisioning or intake operation it is responsible for |

Public check-in must not expose member lists or allow direct writes to verified attendance. Validate and rate-limit a dedicated intake endpoint; administrators review claims before acceptance. Separate approved public content from drafts and personal data.

Never place service-role or secret credentials in browser code, `VITE_` variables, documentation, or logs. Use narrowly scoped server operations; review any function that bypasses ordinary RLS. Test direct API access as well as page navigation.

## Member and financial information

Collect only approved necessary fields, limit exports, and avoid putting personal details in URLs or logs. Define privacy notices, retention, and handling of children's information before collection.

Giving data must not appear in public pages or unrestricted summaries. Confirm who may view, post, export, and correct financial records. Preserve posted entries and record reversals/corrections with reasons. Full accounting and online payments are outside initial scope.

## Audit, backup, and recovery

Plan append-only audit entries for account activation/deactivation, administrator access changes, member edits, attendance reviews/corrections, financial adjustments, and sensitive exports. Couple data changes and their audit entries so neither silently succeeds alone. Exclude passwords, tokens, and unnecessary personal data.

Choose a Supabase backup plan, retention, restore owner, acceptable data-loss window, and recovery-time target. Check whether optional Storage files need a separate backup process. Test restoring to an isolated environment before production and after major changes. Backups, recovery tests, monitoring, and audit logging are not verified or implemented here.

## Approval and release checks

Confirm administrators, financial permissions, MFA/recovery ownership, privacy and retention, backup arrangements, and hosted configuration. Before real data is accepted, verify public access denial, inactive-account denial, protected exports, safe recovery, and an actual restore. The [proposed database](DATABASE.md) must be reviewed before migrations; this document authorizes no configuration changes.
