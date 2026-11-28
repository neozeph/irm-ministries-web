# IRM Ministries Cupang — Project Summary

For current launch requirements and November 28 staging evidence, use [Launch status](setup/LAUNCH_STATUS.md). The dated summary below preserves earlier implementation context.

**As of November 17, 2026 (Asia/Manila).**

The project has grown from a website and management prototype into a connected church administration app. Members, attendance, Giving, reports, settings and administrator management have implementations. The latest controlled staging walkthrough is complete with documented limits. **Production release remains on hold.**

This document summarizes repository evidence and the completed work in this conversation. It is not a fresh security audit, test run or production inspection. Older reports preserve their historical state; later execution results supersede their pending/prototype statements.

## 1. Purpose and current scope

The app combines a public church website with a private workspace for invited, active administrators.

| Area | Current implementation |
| --- | --- |
| Public website | Church photography and branding, welcome hero, mission, vision, core values, worship information, visit section and footer. Public content remains source-managed. |
| Dashboard | Connected membership, attendance and Giving summaries, trends, recent members and useful navigation. |
| Members | Create, view, search, filter, edit and delete with confirmation. Five fixed categories, statuses, optional contact/address, revision checks and audits. |
| Groups | Read-only overview of the five categories, with links into filtered Members. No separate group-management system. |
| Attendance | Create services, open a roster, search/filter members and save present/not-present states. |
| Giving | Record and edit contributions, giver, date, type, method and amount. Revision-aware saves, confirmed deletion and audits. New UI entries are date-based. |
| Reports and exports | Connected summaries and CSV/PDF exports for supported datasets, with authorization and validation. |
| Settings | Church profile plus application-data backup, previewed merge restore and confirmed erase workflows. Destructive hosted acceptance is not complete. |
| User Management | Operator-controlled invitations, resend, failed-delivery reissue, expired-invitation renewal, cancellation, activation and deactivation. |
| Authentication | Password login, invitation setup, recovery, protected routes and sign-out. |

Public visitor/member check-in was explicitly removed from this release. Private attendance remains. There is no public registration portal, role hierarchy such as Treasurer/Pastor/Secretary, online payment processing or public content editor.

## 2. Technical foundation

- React 18, TypeScript, Vite, Tailwind CSS and Lucide icons.
- React Router 7.18.5, TanStack Query and React Hook Form.
- Supabase PostgreSQL/Auth, row-level security (RLS), protected database functions and a trusted User Management Edge Function.
- Recharts for charts and jsPDF for PDF exports.
- Vitest, React Testing Library, disposable PGlite databases and Playwright.
- Node 24 and GitHub Actions verification.

Routes live in [App.tsx](../src/App.tsx), features in `src/features/`, connected adapters in `src/services/`, shared controls in `src/ui/`, and forward migrations in `supabase/migrations/`.

## 3. How the project progressed

| Phase | Main outcome |
| --- | --- |
| Initial foundation | Established the public site, administrator shell, authentication and member storage. Password-only login superseded mandatory MFA requirements. |
| Management implementation | Connected attendance and Giving, member details/actions, filters, groups and exports. |
| Revisions II–IV | Expanded dashboard/report aggregation, settings, backup/restore, charts, mobile layouts and the jade/ivory visual system. |
| P1 audit and baseline | Reviewed the actual source, identified stale documentation and separated implementation from release readiness. Removed public check-in and prioritized User Management. |
| UM-01 and P3-01 | Implemented account lifecycle enforcement and reproducible isolated E2E infrastructure. |
| P3-02–04 | PM review found acceptance-race, logout-privacy, fixture/assertion and CI gaps. Corrections followed, including the Router dependency remediation. |
| P3-05–10 | Initialized isolated staging, deployed User Management, investigated mail failures, configured Brevo, preserved reconciliation history and verified invitation/resend/cancellation and invitation branding. |
| P3-11–13 | Confirmed shared administrator permissions, prepared source review, recorded the earlier PR merge and verified password recovery manually. |
| P3-14–15 | Renewed expired test invitations, completed a two-account business walkthrough, corrected setup UI issues and deactivated the test accounts afterward. |
| Latest refinements | Updated mobile public navigation, hero copy, core-value columns and the User Management recovery container. |

Historical revisions applied some database migrations to the original hosted project under separate authorization. That does not mean the latest frontend, User Management or renewal changes have been released there. The recent staging work did not deploy to production. See [historical database execution](setup/REVISION_II_DEPLOYMENT.md).

## 4. Security and account rules

Only the designated **active System Operator** can manage accounts. Ordinary active administrators share existing business read/edit permissions and can view the restricted account list, but cannot manage other accounts. Emails are omitted from that list.

Invitation delivery, user acceptance and operator activation are separate steps. Password setup or recovery never activates an account. Protected database operations check current active status, independently of the browser interface.

Management commands use recorded operation IDs, revision checks, rate limits, cooldowns and audits. Ambiguous provider outcomes require reconciliation rather than automatic retries. Self-deactivation is blocked; final-active-administrator protection is enforced. Deactivation blocks subsequent protected requests but does not promise global provider-session revocation or removal of downloaded data.

The original PM review found two moderate **production dependency entries**, `react-router-dom` and `react-router`, tied to two Router advisories. P3-04 upgraded Router to 7.18.5 and recorded a zero-vulnerability audit. That is historical evidence, not a new audit today. CI retains the moderate-or-higher audit gate. See [review](reports/P3_02_PM_REVIEW.md) and [remediation](reports/P3_04_ROUTER_AND_CLEAN_CI.md).

## 5. Staging and email work

The disposable staging project is `afzxkbamwjmrvnhgfozs`. Its manual frontend runs locally at `http://localhost:5173`; this is not a public production deployment.

The last verified staging state has **14 migrations** and `user-management` **version 3**, active with JWT verification enabled. Migration 010 preserves acceptance during late completion, 011 adds failed-invitation reissue, and 012 adds explicit expired-invitation renewal.

Email work encountered rate/provider failures and an SMTP authentication failure. Brevo SMTP credentials were configured privately. Scoped reconciliation preserved the earlier failed attempts and audit history. Limits were retained rather than bypassed.

Branded templates are in [emails/auth](../emails/auth/README.md). Invite and reset templates were installed manually in staging. Invitation/resend receipt and branding were user-confirmed. Recovery was also completed using the new reset email: the password worked, the inactive account was denied access, and the user signed out. Recovery branding and the exact callback URL were not separately verified, and no recovery timestamp advance was observed.

## 6. Two-administrator walkthrough

Two explicitly approved test identities, A and B, were invited. Their original invitations expired before acceptance. Renewal was implemented through the reviewed operator workflow, not direct database expiry edits. The user set passwords privately, acceptance was verified, and both were activated as ordinary administrators.

The walkthrough established:

1. A created a fictional member, service, attendance row and PHP 100 receipt.
2. B could see A's records and changed the member name, marked attendance present and updated the receipt to PHP 125.
3. Database inspection verified exact counts and B's member/Giving audit attribution.
4. A's old form attempted PHP 130 and showed an unconfirmed-save error. PHP 125 and its revision remained unchanged.
5. A refreshed and saw B's changes.
6. Both account lists were read-only for management. Both sign-outs redirected protected access to login.
7. A and B were deactivated through the operator workflow. The user confirmed both subsequently received Access denied and signed out.

**Retained result:** one member, one service, one attendance row and one receipt, with present attendance, B's edited name and PHP 125. Both test accounts are inactive. Audit history remains. Two pre-existing active profiles and the designated operator were preserved at final inspection.

Evidence limits:

- The user entered 08:00 instead of the fixture's planned 08:14. This was confirmed as input variation.
- The receipt is date-based with no service link. The plan/local validator's linked-receipt scenario was not established by the hosted UI test.
- The stale-save message was generic and no request trace was captured. Hosted preservation passed; the precise stale-revision error was verified locally, not independently captured from that browser attempt.
- A SQL-role denial probe was unavailable because the connection could not assume the authenticated role. It was not counted as passed. Final denied access was verified manually.

Full record: [P3-14](reports/P3_14_TWO_ADMIN_WALKTHROUGH_PLAN.md) and [P3-15](reports/P3_15_EXPIRED_INVITATION_RENEWAL.md).

## 7. Latest interface changes

- Setup: top-aligned full-width header, opposite-side navigation, password visibility controls, twelve-character hint and green feedback for matching valid passwords. Removed the authenticator notice, improved safe errors and blocked failed callbacks from falling back to a retained session. Fixed the success container's split text layout.
- Homepage: borderless mobile menu/close icons, “Welcome to IRM Cupang!”, “To God be the Glory”, and two-column core values on mobile.
- User Management: removed Retry, retained a useful load error, and moved Password recovery into a separate Account help panel below the accounts table.

## 8. Verification and source status

| Evidence | Recorded result |
| --- | --- |
| Renewal full regression | 417 tests across 70 files passed. |
| Full browser run before later UI refinements | 29 scenarios passed. |
| Setup container refinement | 10 component tests and 8 setup browser scenarios passed. |
| Homepage refinement | 5 route/navigation tests and 3 responsive browser scenarios passed. |
| User Management help panel | 10 component tests and 2 responsive browser scenarios passed. |
| Typechecks/build | Passed at the recorded implementation checkpoints. These are not a fresh run against today's HEAD. |
| Clean installation | Earlier Windows and local Ubuntu/WSL reproductions passed, as recorded in P3-04. |

These overlapping totals must not be added together or presented as one final combined run. Later source edits and the current commit still need exact-version CI review.

The workflow performs clean install, dependency audit, Chromium setup, tests, application/E2E and runtime typechecks, build and browser tests. Failure artifacts are retained. Mocked E2E isolates network traffic and uses fictional data; it does not prove hosted email or authenticated staging behavior.

At summary creation, local branch `dev` points to **`0ba93ea`** and the working tree was clean before adding this document. The local `origin/dev` tracking ref matches it, but no live remote/CI check was performed for this summary. The latest commit includes the renewal, setup, homepage and Users refinements. Earlier PR #1 merge is recorded; latest-commit PR/CI approval is not established here. This summary itself is a new file awaiting the user's commit.

## 9. What remains

1. Review the latest commit and refresh the handoff. The old P3-12 file/hash selection predates this work.
2. Verify CI against the exact proposed merge SHA. The user controls commits, pushes, PR creation and merging.
3. Resolve or explicitly accept the documented staging limits, especially service-linked Giving coverage and the untraced stale response.
4. Complete operational readiness: backup/restore rehearsal, retention/privacy decisions, monitoring, recovery procedure and an explicit deployment/rollback plan. Hosted destructive restore/erase is not accepted by this walkthrough.
5. Confirm public schedules, location, contacts and other church content with the owner. Existing content is not independently validated by software tests.
6. Reconcile historical documentation that still describes prototypes, absent integrations or superseded policies.
7. Obtain explicit production release approval and verify schema/frontend compatibility before deploying.

**Next practical step: exact-version source and CI review. The staging exercise is complete within its recorded limits; a production release is not.**
