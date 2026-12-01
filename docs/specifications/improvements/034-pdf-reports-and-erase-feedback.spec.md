# 034 — PDF reports and erase feedback

Approved scope: include charts with PDF export tables. Attendance PDFs split each service into Present and Absent tables with two name columns and date/time in the section heading. Settings operation feedback uses toasts. Fix the staging erase 400 without executing a hosted erase.

## Plan

- [x] Reproduce missing PDF sections with pure-data tests. Add PDF-only charts for Members, Giving and Attendance from all exported filtered rows. Preserve CSV columns, filters, pagination and cancellation.
- [x] Extend the existing PDF renderer to support multiple tables, repeated headers, long names, empty sections, and charts. Monthly report retains charts and includes data tables and the full attendee ranking.
- [x] Add a regression test for scoped erase DELETE statements. Staging error logs say DELETE requires a WHERE clause. Replace the legacy unfiltered statements with explicit record predicates in a new migration, preserving typed confirmation, permissions, transaction, locks, protected records and audit logging.
- [x] Replace duplicated Settings operation error labels with toast feedback and retain validation guidance. Preserve logout guards and uncertain-operation recovery instructions.
- [x] Run focused tests, full unit suite, typecheck/build and affected browser downloads. Render fictional PDF examples and inspect every page.
- [x] Apply only the reviewed staging migration, verify unchanged counts and grants. Never execute hosted erase for verification. Production remains untouched.

Verification: 481 unit/database tests passed across 68 files. All 22 affected browser scenarios passed (18 existing workflows plus four PDF/toast scenarios). Typecheck and production build passed. Fictional member, giving, attendance and monthly PDFs rendered with Poppler; every page inspected. Monthly text extraction confirms the last of 21 attendees is included. CSV pagination, cancellation and filter checks passed.

The December 1 full suite exposed existing November Giving fixtures depending on the real current month. Those tests now pin manilaToday to their fixture date; product month filtering is unchanged.

Staging migration 20261201002600 applied December 1, 2026. Before/after: members 6, services 4, attendance 12, giving 3, profiles 12, audit 111. Anonymous execution remains denied. No erase executed against staging; only function definition, predicates, grants and counts inspected. Production unchanged.

Frontend deployment remains pending. Push/deploy the local changes to publish the PDF and toast UI.
