# Revision II — project manager delivery report

Subsequent scoped authorization: migrations 005?007 were applied to the existing project after explicit user approval. See the [database execution record](../setup/REVISION_II_DEPLOYMENT.md). Public types were regenerated and existing accounts/business records preserved. This report retains its earlier evidence and staging limits; frontend deployment and hosted restore/erase were not performed, and full release certification remains HOLD.


**Review update — deployment on hold:** the subsequent [deployment-readiness review](../setup/REVISION_II_READINESS_REVIEW.md) reproduced backend backup-validation/amount-coercion defects and identified a breaking Giving-client rollout gate. The implementation/build results below do not constitute deployment sign-off. No production deployment or destructive operation is authorized.

Status: implementation and local verification complete; production migrations await explicit deployment approval. The application now expects migrations 005–007; deploy the frontend together with that schema, not independently.

## Scope delivered

| Phase | Result |
| --- | --- |
| Dashboard/sidebar | Removed navigation classifications, planned pseudo-items and Public Website link. Kept small logo/collapse/profile/sign-out. Photo welcome card opens Attendance or the existing Add Member modal. Three actual-data metrics, eight-service attendance chart, five recent members and six-month giving trend use centralized server aggregation. |
| Attendance | Date is the sole page heading. Confirmed present/member summary and time remain visible. Reusable member items form two desktop columns/one mobile column, with group tags, larger checkboxes, pending/error states, filters and scoped CSV/PDF export. Supabase persistence/isolation remains intact. |
| Exports | Shared accessible Export dropdown for Members, Attendance, Giving and Reports data. Members now respects active filters. Backend exports are authorized, bounded in pages and audited. CSV escapes quotes/newlines/formulas. jsPDF generates text/vector PDFs with local DM Sans, wrapped/paginated rows, repeated headers and page numbers; printable currency uses explicit PHP where the font lacks a peso glyph. |
| Access | Persistent guard/context shares resolved administrator state. Duplicate same-user sign-in events and route navigation do not restart access checks. Token/user updates, expiry, sign-out, foreground stale checks and explicit refresh still revalidate. API approval checks share a one-minute session cache; account/cache clearing resets it. Every protected database operation retains active-admin RLS/RPC checks. No hosted Auth settings or recovery/MFA changes. |
| Reports/Giving | Selected month/year drives Total Giving, Average Attendance (including zero-attendance services), New Members and Services Held. Type and Method are separate; new/edited receipts require Cash/GCash/Bank Transfer/Check. Historical null methods display Not recorded. Reports include breakdown charts, all held services, top ten attendees and data-based PDF/CSV exports. |
| Settings | Protected singleton church profile with revision-aware validation/save. Versioned application-only backup; validated, previewed merge restore with explicit confirmation, conflict rejection and optional profile restore. Typed ERASE CHURCH RECORDS confirmation recommends backup and preserves accounts, profiles, church settings, fixed groups and append-only audits. No destructive hosted operation was executed. |

## Decisions and definitions

- Fourth report metric is **Services Held**.
- Weekly attendance sums present members across held services from Monday to today in Asia/Manila. Comparison is latest versus previous held service, not versus last week; no prior service displays no comparison.
- Most Faithful Attendees counts **distinct service IDs** with present=true, ties by name then ID. Future service dates are not counted as held. Months with no services average zero.
- Backup excludes Auth users, administrator profiles, tokens, API/service-role keys and audit contents. Necessary application IDs/FKs remain for restore. Files contain private church information and must be stored privately.
- Restore is merge-only: identical IDs skip; conflicting records/unique pairs block the whole transaction. Validation repeats under table locks. Transactions roll back errors. Legacy incompatible contacts may require explicit correction before importing as new records; they are never silently normalized to a different number. Restore files are capped at 20 MB in the UI and 50,000 rows per collection on the server. This is an application recovery format, not a substitute for hosted infrastructure/database backups.
- Church defaults use the existing approved name/location (Cupang, Pandi, Bulacan). Pastor starts unconfigured; no pastor name was invented.

## Verification

130 tests passed across 47 files; strict TypeScript checks and the production build passed. Coverage includes existing functionality, SQL aggregates/empty periods/unknown methods, filtered exports, backup roundtrip/idempotent merge/conflicts/FKs, account preservation, typed confirmation, profile validation, PDF creation, keyboard menus, duplicate navigation events, token refresh and session expiry.

Isolated Chrome reviewed 1440px desktop and 390px mobile using fictional injected repositories. Attendance columns measured two/one respectively. No page-level horizontal overflow after correcting the hidden file input. Monthly PDF opened in Chrome as a readable two-page document with charts, Unicode names and repeated table headers. Temporary review source was removed; ignored local screenshots/sample PDF remain available for review.

jsPDF is the sole added application dependency, loaded only for PDF generation. Existing npm audit findings: three moderate advisories in React Router/Vite, none attributed to jsPDF. A separate dependency upgrade should address these; no force/major upgrade was included.

## Production status and release dependency

Read-only preflight found 6 members, 1 active administrator profile/Auth account, 1 service, 2 attendance rows and 1 giving receipt. This revision has not changed hosted records. Migrations 005–007 passed local PostgreSQL tests and a dry run listing only these migrations, no seeds/roles/vault changes. Public types include explicitly marked pending local declarations; regenerate after approved deployment.

Automatic approval review rejected production deployment because it installs authenticated administrator-executable privileged restore and whole-record erase capabilities. No workaround was attempted. Approval to deploy those reviewed capabilities is required; deployment itself will not execute restore/erase. See [deployment handoff](../setup/REVISION_II_DEPLOYMENT.md).

After deployment: verify preserved counts/RLS/method-null receipt, refresh generated types, complete signed-in dashboard/report/Giving/profile/export smoke tests, and test backup/restore only in an isolated environment. Do not erase production records for verification. Recovery/email 429 remains deferred.
