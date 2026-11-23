# IRM Ministries Cupang

November 20 staging verification: [P3-21](reports/P3_21_STAGING_GIVING_ERRORS.md) applies only migration 013 and confirms live HTTP 409/PT409 for a stale Giving save and 400/22023 for invalid input. PHP 125, its revision, application data and audit fingerprints are unchanged. Both test administrators remain inactive. Staging now has 15 migrations. Next is combined source review and exact-revision hosted CI. Production remains HOLD.

November 19 Giving quality: [P3-20](reports/P3_20_GIVING_SAVE_CONFLICTS.md) adds strict save-error categories, retained stale drafts, blocked blind resaves and explicit close-and-refresh. The date-based local acceptance fixture passes. Full local checks pass 442 tests and 45 browser scenarios, typecheck and build. Forward migration 013 is local/unapplied; hosted conflict-code acceptance and the combined source/CI review remain pending. Production remains HOLD.

November 19 admin performance: [P3-19](reports/P3_19_ADMIN_READ_PERFORMANCE.md) replaces visitor row downloads with an exact count, overlaps independent report reads, paginates attendee rendering and fixes member-search focus loss with debounced server filtering. Local fictional-workload measurements verify the reductions without hosted writes. Full checks pass 424 tests and 38 browser scenarios, typecheck and build. Combined source/CI review and operational release gates remain open. Production remains HOLD.

November 19 implementation update: [P3-18 performance/SEO](reports/P3_18_PERFORMANCE_AND_SEO.md) adds optimized hero variants, local heading font, removal of an unused preload, public metadata and private-route indexing hints. The measured mobile resource bodies are 78.6% smaller. Final local suites pass 417 tests and 37 browser scenarios. No final domain exists yet, so domain-specific SEO and hosting verification remain open. This new source delta requires a refreshed PR/CI handoff. Production remains HOLD.

November 19 source handoff: [P3-17](reports/P3_17_SOURCE_AND_CI_HANDOFF.md) reviews the 26-file candidate delta from `origin/main` to `dev` at `0ba93ea`, pins committed source hashes and provides the exact documentation/PR handoff. Local checks pass; the final hosted Actions run and PR-head review are still required. The user retains commit/push/PR/merge control. Production remains HOLD.

November 19 source assessment: [P3-16 codebase and roadmap review](reports/P3_16_CODEBASE_AND_ROADMAP_REVIEW.md) confirms connected core modules and records fresh local verification of commit `0ba93ea`: 417 tests, 36 isolated browser scenarios, both typechecks, build and zero known dependency vulnerabilities. Next is exact-source PR/CI review, then Giving acceptance clarity and scoped operational staging checks. No new Supabase connection or deployment occurred in this review. Production remains HOLD.

Current staging result: the [P3-14 walkthrough](reports/P3_14_TWO_ADMIN_WALKTHROUGH_PLAN.md) concluded with shared reads/edits, audit attribution, retained B values after A's failed save, read-only account controls, logout and manual denied access after deactivation. Both test accounts remain inactive; four fictional records and audit history are retained. Receipt-link and stale-response evidence limits remain documented. Next is updated source/PR/CI review of the local delta. [P3-15](reports/P3_15_EXPIRED_INVITATION_RENEWAL.md) records staging renewal deployment. Production remains HOLD.

Password recovery result: [P3-13](reports/P3_13_PASSWORD_RECOVERY_ACCEPTANCE.md) records user-confirmed new reset email, password change, new-password sign-in, expected inactive-account denial and final sign-out. Approval remained unchanged. Functional recovery passes; separate metadata/branding and other staging limits remain documented. Next is the fictional two-account business walkthrough plan. Production HOLD.

Post-merge continuation: [P3-13](reports/P3_13_PASSWORD_RECOVERY_ACCEPTANCE.md) prepares controlled password-recovery acceptance. PR #1 merge is verified and source trees match; reset delivery/completion and post-merge main CI remain unverified. No production or account-activation approval is implied.

Source review handoff: [P3-12](reports/P3_12_SOURCE_SCOPE_REVIEW.md) proposes an exact 374-path integrated commit selection, with generated/local/unrelated artifacts excluded. The user will push. No stage/commit/push or production approval has occurred.

November 16 PM review: [P3-11](reports/P3_11_PM_STAGING_REVIEW.md) explains empty local staging as zero business records and verifies that active non-operator administrators share read/edit permissions. Current checks: 384 tests, 21 browser scenarios, typechecks/build passed. Proceed to source/CI scope review with recorded staging limits; no permission fix, production access or release approval is implied.

November 16 email acceptance: [P3-10](reports/P3_10_STAGING_EMAIL_ACCEPTANCE.md) passes controlled live invite/resend, cooldown, recorded idempotent results and cancellation with an inactive account. The user confirmed both Gmail messages and correct branding. Recovery-email delivery and successful hosted reissue of the prior recipient remain untested. PM staging sign-off and hosted CI are still open. Production HOLD.

Current reissue update: [P3-08](reports/P3_08_REISSUE_IMPLEMENTATION.md) implements audited failed-invitation reissue and applies migration 011 plus function version 2 to disposable staging only. Brevo host/rate settings are verified and credentials are user-reported corrected. The approved [P3-09 recovery](reports/P3_09_SCOPED_SMTP_RECOVERY.md) is applied: the failed SMTP attempt is reconciled with audit history preserved. Successful live delivery/resend remains open. Earlier counts/deployment notes below are historical. Production HOLD.

Roadmap continuation: [P3-07 release-review preparation](reports/P3_07_RELEASE_REVIEW_PLAN.md) records the candidate source inventory and remaining gates. Resolve the provider-rejected controlled invitation and complete live resend, then obtain PM staging sign-off before source/hosted-CI and operational release review. Production remains HOLD.

Current staging status, November 15: [P3-06](reports/P3_06_STAGING_ACCEPTANCE.md) completed configuration and core hosted/API/manual User Management checks on the separate staging project. The supplied second recipient was provider-rejected before account creation. Live resend remains blocked pending delivery diagnosis and approved retry/reissue. Production remains HOLD.

Staging update, November 15: [P3-05 database initialization](reports/P3_05_STAGING_DATABASE_EXECUTION.md) completed the approved schema setup on the separate staging project and verified baseline access grants. Next is staging Edge Function configuration/deployment review, followed by controlled account acceptance tests. Production HOLD remains.

PM follow-up, November 15: [P3-03 local review corrections](reports/P3_03_LOCAL_REVIEW_CORRECTIONS.md) adds unapplied migration 010, failed-logout privacy, stricter E2E contracts and runtime CI checks. [P3-04](reports/P3_04_ROUTER_AND_CLEAN_CI.md) addresses the Router advisories and clean local CI verification. Next is PM review of that evidence and a separate staging decision. Production HOLD remains.

## Approved User Management policy and local implementation — November 15, 2026

Only a privately designated, currently active System Operator may invite/resend/cancel or activate/deactivate administrators. Other active administrators may view a narrow paged account list; list email visibility is not approved, so no email is returned. All activated accounts remain trusted administrators with existing permissions; no Treasurer/Leader/Pastor/Secretary roles or MFA changes are introduced. The local `/admin/users` feature, service-only Edge boundary and forward migration `20261115000900_user_management.sql` implement this policy locally. Provider request success, invitation acceptance and explicit activation are separate. Self-deactivation remains blocked pending a separate decision. Deactivation denies subsequent protected database requests but does not revoke provider sessions; cancellation blocks application acceptance/activation, not already emailed provider links. Historical proposals and priority-only notices below are superseded for this scope. Separate staging deployment and migrations are documented in P3-06; production remains HOLD. See [implementation, bootstrap, limitations and staging handoff](reports/USER_MANAGEMENT_IMPLEMENTATION.md).

Current scope decision — November 15, 2026: **Public visitor/member check-in is removed from the current release and is not available. Administrator attendance is retained. UM-01 is locally implemented, pending PM review and isolated staging acceptance. The local E2E foundation is implemented; hosted verification is pending. Role permissions require an approved backend enforcement model. Public content management remains separate. Production remains HOLD.** See [roadmap and proposal](reports/P1_03_CHECKIN_REMOVAL_USER_MANAGEMENT.md) and [E2E foundation report](reports/P3_01_E2E_TESTING_FOUNDATION.md).

Historical implementation notes below were reviewed November 10, 2026; use the current audit and subsequent P1 reports for implementation evidence.

## Overview and purpose

Build a welcoming public church website and a simple Church Management System (ChMS) for a small number of authorized administrators. Help visitors find confirmed church information and help administrators maintain membership, attendance, and giving records.

## Main objectives

- Publish accurate church information, schedules, activities, location, and contact details.
- Provide public church information without public check-in or attendance submission.
- Keep membership organized, with exactly one primary category per member.
- Record attendance and giving accurately and provide useful reports.
- Protect personal and financial information and retain an audit history.

## Intended users

| User | Intended access |
| --- | --- |
| Public visitors and church members | Public information only; no account required and no public check-in |
| Invited, authorized administrators | Private dashboard and approved management functions |

Members do not need system accounts. Being a member does not grant dashboard access.

## Technology stack

React, Vite, TypeScript, React Router, Tailwind CSS, and Lucide icons provide the frontend. TanStack Query, React Hook Form, and React Hot Toast support feature workflows. Connected services use Supabase Auth, PostgreSQL tables/RPCs, and the trusted account-management Edge Function. Supabase Storage is not required by the current workflows. Production hosting and release approval are separate from local implementation. See [Architecture](ARCHITECTURE.md).

## Scope

The public homepage and connected administrator modules exist, including User Management. Public check-in is excluded from the current release; public content management remains separate. Superseded demo screens have been removed and retained member fixtures are test-only. See [Requirements](REQUIREMENTS.md) and the dated delivery reports above for implementation and staging evidence. Local implementation does not imply production release approval.

## Out of scope for the initial system

- Public account registration and a member login portal.
- Fellowship-group management or multiple staff-role structures.
- Online payment processing, payroll, and full accounting.
- Native mobile apps and multiple-church tenancy.

Existing fellowship labels do not establish a requirement or a working module. The five member categories are not fellowship groups.

## Documentation and decisions

This document is the canonical project and product brief. Visual guidance and implemented tokens are consolidated in [Design](DESIGN.md). The earlier Task 004 architecture proposal and Task 003 frontend constraints are historical context, not current implementation approvals.

Church history, ministry details, activities, service times, address, contacts, and social links remain pending confirmation. Approval is also needed for category assignment rules, collected member fields, administrator responsibilities, financial correction rules, retention, backups, and deployment. Details belong in the relevant documents below.

- [Requirements](REQUIREMENTS.md): features and completion status.
- [Design](DESIGN.md): visual direction and current differences.
- [Architecture](ARCHITECTURE.md): code structure and planned connections.
- [Database](DATABASE.md): proposed entities and relationships.
- [Security](SECURITY.md): intended access and protection.

## Product and brand commitments

Platform: web. Preserve the IRM Ministries Cupang identity, original church photography, warm visual direction, and familiar navigation. Public content should welcome visitors with clear next steps; workspace interfaces should support efficient administration. Never fabricate church facts or present preview data as real records.

Use `/images/irm-logo.png` and `/images/church-hero.png` for runtime assets, with graceful fallbacks. Retain supplied originals unless their removal is separately justified. Fonts and licenses are maintained in `public/fonts/`. Preserve keyboard access, readable text, visible focus, and responsive layouts.

Frontend development can proceed while administrator provisioning is deferred. No frontend milestone establishes backend completion or waives production security requirements. See [Administrator access](ADMIN_ACCESS.md) for the proposed access contract.
