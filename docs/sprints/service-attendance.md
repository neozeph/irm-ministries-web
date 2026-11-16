# Sprint: administrator service attendance

Completed November 11, 2026. Specification: [service attendance](../specifications/admin/service-attendance.spec.md).

## Delivered workflow

Create Service → open service → view all registered members → check those present → attendance saves automatically.

- Services list uses saved services ordered by date/time descending, with present/current-member counts, refresh, empty/error states and direct attendance links.
- Shared modal creation form contains only Date and Time (Philippine time), required/calendar/time validation, pending cancellation protection, duplicate-submit protection and safe feedback. Date/time uniqueness prevents duplicate service creation across clients.
- `/admin/attendance/:serviceId` shows date/time, Back to Services, present/all-member summary, initials/name/group and accessible controlled checkboxes. All registered Members statuses appear; filters/pagination do not change the service-wide summary.
- Missing attendance records mean absent. New members appear automatically in every service because the table starts from the complete current directory, not only existing attendance rows.
- Check/uncheck upserts an explicit boolean for the unique service/member pair. State changes only after confirmation; per-member saving/errors prevent duplicate submissions while allowing other members to be marked independently. Failed writes retain last-confirmed state and advise refresh before retry. Writes do not automatically retry.
- Query keys include repository and service ID. Successful writes update only their service cache and invalidate list counts. Cancel in-flight reads before mutations; cache generations suppress late success/private-data restoration after account changes.

## Database and deployment

Hosted inspection found no attendance/service tables before this migration. The earlier implementation was fictional in-memory data only; none was uploaded or silently converted to real records. Legacy demo UI/source/tests remain isolated in AttendanceDemoPage and are not routed in production. Correction/review/history-editing/self-service controls are absent from the production attendance feature. The pre-existing public check-in prototype remains disconnected and writes nothing.

Applied `20261111000200_service_attendance.sql` after PGlite RLS tests and a dry run listing only that migration. No seeds, roles, vault, Auth settings or profiles changed. Added services and service_attendance with foreign keys, unique date/time and service/member constraints, indexes, administrator-only RLS and immutable attendance identity/timestamps. No browser DELETE grant. Foreign-key RESTRICT preserves attendance if a referenced member is later targeted for deletion; archive that member instead.

Hosted verification confirmed both tables have RLS, one unique service/member pair constraint, anonymous read/write denial and authenticated attendance-delete denial. Preservation counts remained 3 members, 1 administrator profile and 1 Auth user. Both new tables contain zero records. Generated public-schema TypeScript types were refreshed from the hosted schema. No real service/member attendance was written during verification.

## Verification and remaining checks

106 tests across 36 files pass; TypeScript and production build pass. Fifteen new tests cover Date/Time creation/validation, pending/failure states, list/detail navigation, all-status member inclusion/absent defaults, name/group filtering, checked/unchecked persistence, row duplicate suppression, service isolation, paging, access denial, SQL uniqueness/FKs/RLS/identity and late-result cache protection.

Rendered local fictional service list, creation dialog and desktop/mobile attendance views in isolated Chrome. A fixture checkbox click produced the saved state and updated count; no page-level horizontal overflow was measured. Mobile rows retain accessible checkbox targets. The ignored temporary harness was removed after review.

Remaining manual check: while signed in as an approved administrator, create an actual intended service, mark/unmark a member, reload, and verify another service stays unchanged. Do not use existing members for destructive testing. Visual/unit/database tests do not substitute for this authenticated hosted browser check. No correction/history editor, attendance exports, service deletion, public intake, financial integration or authentication troubleshooting is introduced.
