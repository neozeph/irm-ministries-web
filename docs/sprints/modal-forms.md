# Sprint: modal management forms

Completed November 11, 2026.

## Delivered

- Reusable `src/ui/Modal.tsx`: native dialog in a portal, configurable title/description, small/medium/large widths, close control, Escape/backdrop dismissal, focus containment/return, body scroll lock with restoration, pending-dismissal protection, and optional footer actions. Native dialog provides top-layer background inertness. Mobile sizing and internal scroll use the shared semantic theme.
- Member creation and editing use the same dialog/form in directory and dedicated detail views. Validation, fields, revision-aware Supabase mutations, loading, failure draft retention and success behavior are preserved. Request errors appear inside the active dialog. Authentication and account/profile data are unchanged.
- Attendance session creation and existing visitor/member subject corrections use dialogs. Member attendance can now be recorded or edited with explicit member, service/session, session-bound date, and present/absent/excused status. Legacy entries without a status display present.
- Edits require a reason, preserve record identity and keep before/after snapshots. Duplicate member/session entries remain forbidden regardless of status. Status/session/subject changes appear in correction history. Visitor claims retain the established review/subject-correction workflow.

## Boundaries

Attendance remains an explicitly labeled in-memory demonstration using fictional members. No hosted attendance tables exist; no public check-in or Supabase attendance writes were added. Selecting a service determines its attendance date; creating another date uses a new session rather than silently changing a session's date. Exports/financial reporting and authentication troubleshooting remain outside this sprint.

## Verification

78 tests across 28 files pass, including new dialog labeling/focus/scroll/dismissal/busy tests and attendance record/edit/duplicate/history tests. Existing member tests now also assert modal rendering, prefilled details, pending dismissal protection and inline safe errors. TypeScript and production build pass. Browser-native top-layer behavior, mobile geometry, scroll and keyboard presentation still need the owner's manual browser check; jsdom uses a small dialog API shim rather than pretending to verify browser rendering.

Next: manual member/session/attendance dialog review, then protected attendance persistence with a reviewed schema/RLS/audit contract. No dependencies, migrations, hosted settings, or credentials were introduced.

Acceptance specification: [modal forms](../specifications/admin/modal-forms.spec.md).
