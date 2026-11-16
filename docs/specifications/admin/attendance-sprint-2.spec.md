# Sprint 2 ? Attendance frontend workflow

## Modal and manual member-entry extension

Session creation and subject corrections now use shared dialogs. Member attendance also supports manual recording and reasoned editing of member/service/status, with a read-only date from its selected session and present/absent/excused statuses. Records without an explicit status mean present. Duplicate subject/session entries are forbidden, identity is retained on edit, and before/after snapshots are appended. This is an owner-requested in-memory UI extension, not approval of hosted storage. See [modal acceptance specification](modal-forms.spec.md).

Status: PROTOTYPE implemented and automated behavior tests verified; no attendance tables or public intake endpoint are approved by this document.

Scope: create dated sessions with start time/check-in window; open/close sessions; review fictional pending claims; explicitly match a claimed member or accept a visitor; reject with a reason; prevent duplicate session/subject attendance; correct an attendance subject with a required reason and immutable previous/new values, fictional reviewer, and timestamp. Claims are not identity proof. Public check-in stays disconnected and cannot browse members.

Session validation: trimmed title 2?100 characters, valid calendar date, valid HH:mm time fields, opening time no later than closing time. Same-day windows only in this prototype; overnight sessions are deferred. Reviews can occur after a session closes. Member matching uses only the fictional directory, never the connected Members database. Exactly one member or accepted visitor-submission subject per record. A submission can create at most one record. Duplicate member/session or submission/session acceptance is rejected without silently changing the claim.

Every operation is in memory and resets on reload. The reviewer is explicitly a demo administrator, not a claimed real audit identity. Dashboard/reports read the same demonstration attendance snapshot. No real member/contact info, hosted fixtures, attendance schema, email, or backend writes.

Acceptance: session create validation and open/close; accepted visitor and member matching; rejection with reason; repeat/duplicate prevention; correction reason and history; safe errors, cancellation, filtered record/session views. Test domain invariants before implementation; test primary UI interactions. Browser responsive/overflow review remains separate.

## Verification

Domain tests were written before implementation. Tests pass for session validation/opening, explicit matching, visitor acceptance once, duplicate-member prevention, rejection reasons, and correction history. UI tests pass for session creation/opening and visitor acceptance. Existing filters/empty states remain covered. The sprint supports same-day windows and subject corrections to another demo member; overnight scheduling, visitor-subject replacement, backend intake/rate limiting, real audit identity, and production attendance migrations remain outside this prototype.
