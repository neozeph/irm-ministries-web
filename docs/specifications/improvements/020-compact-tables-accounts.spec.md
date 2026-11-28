# 020: Compact tables and three account statuses

November 29, 2026. Local refinement requested by the user. No hosted account or schema changes performed.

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
