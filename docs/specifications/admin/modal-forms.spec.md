# Modal management forms

## Contract

Shared UI Modal uses a native dialog in a body portal: title/optional description, sm/md/lg sizing, close control, Escape and backdrop dismissal, focus containment/restoration, native background inertness and reference-counted body scroll lock. Prevent every dismissal while a submission is pending. Preserve page scroll and a usable focused control on close. Render forms/actions inside the modal; do not nest panel cards or duplicate visible headings.

Members add/edit in directory and detail pages use the same dialog and existing MemberForm/React Hook Form validation, repository and revision-aware mutation hooks. Errors stay inside the dialog and failed saves preserve drafts. Success closes it; cancel discards only the draft. No authentication or schema change.

Attendance remains a labeled in-memory demonstration. Session create and subject correction forms move into dialogs. Add/edit member attendance uses session/service selection, the selected session's read-only date, explicit member selection, and present/absent/excused status. Existing records without a status mean present. No arbitrary record dates separate from their session. Prevent duplicate subject/session entries regardless of status. Editing needs a reason, preserves record identity, and appends before/after correction history. Existing reviewed visitor claims remain subject to their established correction workflow. No public intake or database writes.

## Acceptance tests

Dialog labeling, sizes, initial focus, Tab/Shift+Tab, Escape/backdrop/close, content-click safety, busy dismissal prevention, scroll restoration and focus return. Member modal populated edits, required fields, confirmed save, error draft retention, pending behavior and cancellation. Attendance modal creation/edit, session date/status, required fields, duplicate protection and correction history. Run existing suite/typecheck/build; manual native browser/mobile review remains separate.
