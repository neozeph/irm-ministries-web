# Launch status — November 29, 2026

Current release checklist. Historical reports retain their original dates and are not the current status board. Production readiness is not yet established. No new hosted mutations were performed for this review.

## Current staging deployment — November 29

The user pushed the frontend to staging. Read-only checks confirm the recent font, hero and member-layout styles are served; public/login/setup/reset routes return 200, private-route headers remain correct, and both login/account-management functions respond to staging-origin preflights. Fresh phone homepage/login renders have no page errors or horizontal overflow. This supersedes the historical frontend-pending notes below for the staged UI.

Exact Vercel deployment SHA and GitHub CI result remain unverified: the GitHub CLI is unavailable and unauthenticated API access returned 404. This does not establish whether CI passed or failed. Local candidate HEAD was e51065c with a clean tree before documentation updates. Real owner sign-in, email click-through, authenticated workflows and production release gates remain open. See improvement 029.

November 29 access-policy follow-up: the owner approved automatic activation after first verified invitation/password setup, with account management still restricted to the System Operator. Migration 024 is applied to staging and grant/count preservation checked. Toast feedback and revised setup/email copy are local and require publication. Existing inactive/deactivated accounts were not backfilled. See improvement 030.

## Completed evidence

- Core scope exists: public church website, dashboard, members, fixed groups, service attendance, giving, reports/exports, settings and administrator management.
- Latest recorded complete local runs after username work: 461 unit/integration tests and 107 browser tests passed, alongside both typechecks and production build. Current local HEAD at this review is `2695b27`; current GitHub Actions/deployment SHA parity has not been checked.
- Official staging app: https://irm-ministries-staging.vercel.app/ . It uses the staging Supabase project, as checked November 26.
- Dashboard comparison migration applied and SQL-verified on staging. Latest Auth origins, invitation-service origin/callback, branded email previews and live CORS verified November 26. See improvement specs 017 and 018.
- Fresh public hosted checks November 28: `/`, `/admin/login`, `/admin/setup` and `/admin/reset-password` return 200. Admin routes return `X-Robots-Tag: noindex, nofollow` and `Cache-Control: private, no-store`. A nonexistent JavaScript asset returns 404.
- Username/email login and self-chosen usernames are implemented (improvement 019). Migration 020 was applied and grant/preservation-checked on staging November 28. Deploy the public password-verifying `username-login` function and matching frontend before hosted username acceptance. No usernames were assigned or accounts changed by migration application.
- November 28 access follow-up: the user explicitly requested making their supplied verified staging account the System Operator. Its existing profile was activated and the singleton operator designation transferred in one audited transaction. Postflight confirms the target is active and designated, exactly one operator remains, all 12 Auth users/10 profiles and business counts are preserved, and audit rows increased from 81 to 83 (activation and transfer). The previous account was preserved. Real owner sign-in and administrator workflow acceptance remain pending. Production is unchanged.

November 29 account follow-up: migration 022 makes account labels prefer usernames. Only the owner's two exact email accounts remain active; three other admins were deactivated through audited commands at the owner's request. No accounts or historical records were deleted. Spec 021 records verification. Frontend wording deployment remains pending.

November 29 form follow-up: improvement 022 removes display-name fields and fallbacks from administrator UI and adds live password-match feedback. Staging migration 023 and email-only invitation function are deployed and checked. Frontend deployment remains pending.

November 29 density follow-up: improvement 023 further reduces member/service/roster rows while preserving phone tap targets. All 15 focused browser geometry/workflow checks and production build passed. Local frontend change only, pending deployment.

November 29 mobile refinement: improvement 024 aligns page titles/actions with navigation, keeps drawer branding on one line, adds square paired phone dashboard cards and simplifies Account help. Complete local suites pass 467 unit/integration tests and all 116 browser scenarios, plus typechecking and production build. Responsive screenshots and geometry checked at 320/390/768px and desktop; frontend deployment remains pending.

November 29 typography follow-up: improvement 025 switches the website and PDF font to Google Sans Flex, with Medium 500 minimum and Black 900 main titles, and removes old font assets. Current font-change verification: 30 focused unit tests and 28 browser scenarios passed, plus typechecking/build. Local email templates are updated; frontend and hosted email-template publication remain pending.

## Requirements still open before launch

November 29 UI update: improvement 020 implements compact table rows, direct Activate/Deactivate buttons and three visible account statuses. All 463 unit/integration tests pass. Browser verification includes the full suite plus corrected search-filter/density reruns, documented in spec 020. Migration 021 (grouped account-list filtering) is applied and read-only verified on staging; no migrations remain pending there. Account records, permissions and lifecycle states are unchanged. Matching frontend deployment remains pending.

| Priority | Requirement | Completion evidence | Owner |
| --- | --- | --- | --- |
| 1 | Confirm real operator readiness | Intended owner signs in as active System Operator and can manage administrators. Existing fixture/operator records do not establish owner access. | Church owner + technical operator |
| 1 | Finish fresh-email acceptance on official staging origin | One controlled invite reaches `/admin/setup`; recipient accepts, operator activates, recipient signs in. Fresh password recovery reaches `/admin/reset-password` and completes. Record delivery and user confirmation. | Owner + tester |
| 1 | Finish final hosted business acceptance | On the deployed staging candidate, reconcile a controlled member/service/attendance/giving/report/export workflow against expected results. Previous API/manual walkthrough evidence exists; local fixture tests do not replace this final hosted pass. | Church tester + technical operator |
| 1 | Establish recovery readiness | Verified private backup covers database and the separately required Auth/Storage recovery scope. Successful isolated restore evidence, backup custodian and rollback procedure recorded. Application JSON alone is insufficient. | Technical operator |
| 1 | Confirm production destination and backend parity | Explicit production project and approved HTTPS origin; fresh inventory of migration history, functions, grants and configuration; reviewed exact pending migration plan. Never assume staging history matches production. | Owner + technical operator |
| 1 | Freeze and verify release candidate | Exact committed release SHA, green GitHub Actions for that SHA, Vercel build/environment identity and prior compatible artifact. Current uncommitted staging-config documentation must be accounted for. | Technical operator |
| 1 | Approve operational ownership and publishable information | Confirm schedules/contact/location/photos; approved data handling and recovery/restore/erase authority; named support/incident contact and error-monitoring destination. Every active administrator currently has broad workspace access. | Church owner |
| 1 | Execute production release and smoke checks | Apply reviewed backend changes, configure production callbacks/SMTP/origin, deploy matching frontend, verify sign-in/authorization/headers/direct routes and key read-only flows. Record owner acceptance. | Owner + technical operator |

## Work that can wait

Additional visual polish, richer dashboard interaction, member/visitor historical analytics, custom staff roles, public self-service/check-in and a public content editor are not prerequisites for the approved trusted-administrator release. Staff roles become a blocker only if the church requires restricted financial access at launch. A purchased custom domain is not inherently required if the approved production Vercel HTTPS address is acceptable.

## Execution order

1. Close owner/operator access and fresh-email acceptance on the official staging app.
2. Finish hosted business acceptance and isolated recovery evidence.
3. Pin the release SHA and green CI, inspect the production target, and prepare its exact change/rollback plan.
4. Obtain concrete production release approval, deploy backend then frontend, and record the smoke-check results.

Launch date is not yet agreed. Update this checklist after each completed milestone; do not mark a requirement complete from assumptions or from an older report's pending/completed label alone.
