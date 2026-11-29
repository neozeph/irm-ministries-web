# 020: Compact tables and three account statuses

November 29, 2026. Refinement requested by the user. Migration 021 applied to staging on November 29; frontend deployment remains pending.

## Changes

- Shared administrator tables use 6px vertical body-cell padding and smaller desktop table buttons. Buttons keep a 44px minimum on phones/coarse-pointer devices. Controls outside tables retain their dimensions. Table avatars and badges are more compact.
- Attendance roster rows use 2px vertical padding while retaining 44px checkbox targets. Ordinary rows measure no more than 52px in the new phone/desktop fixture checks. Errors and long content may naturally increase a row's height.
- User Management displays Activate/Deactivate directly, with existing confirmation/reason, authorization, invitation-acceptance and last-admin protections retained. The Manage disclosure and redundant last-operation text were removed. Invitation recovery/cancellation actions remain available when relevant.
- Exactly three account statuses are visible: Active, Inactive and Invited. Internal lifecycle states remain intact. Accepted invitations stay Invited until activation. Cancelled/expired/failed/review-needed records appear Inactive. Uncertain requests retain a short operator-review instruction and cannot bypass acceptance/activation rules.
- Status filtering happens on the server before counting and pagination. The new `group:inactive` and `group:invited` filter values preserve the original raw state filters for older clients. Active filtering remains unchanged.

## Release dependency

Apply `supabase/migrations/20261129002100_account_status_groups.sql` before releasing the frontend. It only replaces the existing authorized account-list read function; it changes no records, lifecycle values or grants. The frontend requires grouped filter support for the new Inactive/Invited selections. No hosted application is claimed.

## Verification

- New account-table regression initially failed because Manage still existed. It now verifies three filter choices and direct activation/deactivation.
- SQL regression verifies grouped totals across multiple pages and compatibility of legacy raw filters.
- All 463 unit/integration tests pass. Application/browser typecheck and production build pass.
- Phone/tablet/desktop account-density checks and service/roster/member-row checks pass. Screenshots inspected for mobile/desktop administrator rows and mobile roster. Desktop dates no longer wrap and inflate tablet rows.
- Existing user-management browser scenarios passed after replacing obsolete Manage selectors and status wording. Two older search assertions were updated to the grouped filter contract; the final browser evidence is recorded below after verification.
- Independent review found no important actionable issue in the filter mapping, activation constraints or touch-target sizing.

Final browser evidence: the 109-scenario full run passed 107 scenarios; its only failures were two obsolete account-search assertions expecting `inactive` instead of `group:inactive`. After correcting those expectations, all 14 scenarios in account-search, responsive admin UX and compact-table suites passed. No application behavior changed to satisfy those two stale assertions. Final screenshots and row measurements cover 360/390/768/1440px account layouts and phone/desktop member/service/roster layouts. No hosted deployment has been performed.

## Staging migration verification — November 29, 2026

Applied only migration 20261129002100 to staging project afzxkbamwjmrvnhgfozs. SHA-256: 2496c6501972d2ff52460a5d3fe089422b9f7afcdb5003afa4c7c6a76453cdde. Migration history confirms installation; subsequent dry run reports up to date with no pending migrations.

Read-only checks under the existing operator identity return 14 accounts: 5 Active, 0 Invited and 9 Inactive. Every returned state matches its group; the legacy inactive filter still returns its one raw inactive record. Anonymous execution remains denied and authenticated execution remains granted.

Preflight/postflight counts match: 2 members, 1 service, 2 attendance records, 1 giving record, 91 audit rows, 11 profiles, 13 Auth users, 1 operator, 11 invitations and 32 operations. No account or permission changes. Production and frontend deployment were not part of this migration.
