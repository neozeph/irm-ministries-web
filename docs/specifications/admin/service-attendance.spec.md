# Administrator service attendance

Owner brief supersedes the production demo session/review/correction workflow. Flow: Create Service (Date, Time) → open service → all registered members → check Present, automatically save. No service types, check-in windows, visitor claims, corrections, history editor or self-service.

## Storage and preservation

Inspect hosted attendance/service tables before migration. Current local migrations contain none; earlier attendance lives only in an explicitly fictional in-memory repository. Do not seed or upload those fixtures. Retain legacy demo source/tests isolated from production routes; no existing hosted attendance may be discarded. Add services and service_attendance tables only. Preserve members, profiles and Auth users.

Services have UUID ID, service_date, service_time, created_at, unique date/time. Attendance has UUID ID, service/member foreign keys, is_present default false, timestamps and unique(service_id,member_id). Restrict foreign-key deletion so recorded attendance is not silently lost. Use current active-admin RLS for read/create services and read/insert/update attendance; no anonymous/unapproved access or delete permission. Update triggers preserve attendance identity/service/member/created_at and maintain updated_at. No Auth settings or profile changes.

## UI and data flow

Use existing Modal, controls, DataTable, group avatars, toolbar, query/toast providers and feature-based services/hooks. New protected detail route /admin/attendance/:serviceId. Service list sorts latest date/time first and includes present/current-directory total. Complete paginated API reads prevent truncated counts/lists. Details combine every authorized Members row (all statuses) with service-specific records; missing row means absent. New members therefore appear in old/new services without preinitialization.

Checkboxes reflect confirmed server state; disable only the member currently saving and announce saving/success/error. Upsert the explicit desired boolean by unique pair; no automatic write retries, no optimistic false success, and no lost service separation. Failed writes retain last confirmed checkbox value and provide per-row retry instructions. Prevent same-row concurrent submissions; permit independent members. Cache writes/toasts must not restore private data after account-cache clearing. Invalidate list counts after confirmed updates. Do not expose IDs as member information.

## Verification

Tests before/alongside: form required/calendar/time validation; pending/duplicate create; list order/empty/error/open links; complete member list and absent defaults; filtering; check/uncheck confirmed persistence; failed writes; same-row duplicate suppression; service isolation; late-result suppression; repository paging; database uniqueness/RLS/identity/timestamps and preservation. Dry-run only reviewed migration, verify hosted schema/grants/counts, regenerate types, run full suite/typecheck/build. Browser review uses fictional injected repositories; real mail/passwords/hosted member writes are unnecessary.

## Service list and roster refinement — November 12, 2026

Services support inclusive month/year date filters across all paged records. Default unfiltered RPC paging is preserved; filtered Supabase reads use date bounds before paging and exact member/service totals. Time appears below the date in AM/PM form. The colored Open action is compact on phones; row double-click, Enter and Space navigate to the service. No notice or refresh action remains.

The roster is headed Sunday Service with date and AM/PM time. Back to Services has an arrow and aligns with Export. The present/member total is emphasized. Group badges are omitted per row. Saving is a green indeterminate row fill with hidden accessible status, reduced-motion fallback, and existing confirmation/error behavior. The filtered CSV/PDF export contract remains intact; its control is portaled to the navigation bar without losing filter state. No migrations, hosted writes, or auth changes are required.
