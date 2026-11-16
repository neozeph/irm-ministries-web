# Sprint 1 ? Members workflow

Status: PROTOTYPE / VERIFIED by automated behavior tests; entirely fictional frontend data.

Scope: add, edit, archive, restore, directory search/filters, and read-only details. New records start active; status changes use explicit reversible archive/restore actions. Fields: name, one approved category, date added. No contact fields, authentication, destructive deletion, persistence, or Supabase operations.

Validation: trim name and collapse repeated whitespace; require 2?100 characters. Require explicit selection of a valid approved category. Date must be a real ISO calendar date, no later than today in Asia/Manila. IDs are generated, unique, and immutable. Same names are allowed because a name is not identity. Existing attendance/giving references retain the member ID through editing or archival.

Behavior: Add opens an inline labelled form; Edit opens it prefilled. Focus enters the name field. Cancel and Escape discard the draft. Invalid submission shows associated field errors and focuses the first invalid field. Save updates directory/details, resets filters to reveal the saved record, announces success, and focuses its details heading. Archive/restore update the directory/filter counts and selected details immediately. No record is deleted.

State: the Members repository owns an in-memory store, shared with Dashboard/Attendance/Giving/Reports reads. Changes survive route navigation and reset on browser reload. No localStorage/sessionStorage. Do not reload fixture data over a saved change. Existing error/loading behavior remains recoverable. Display a persistent reset-on-reload notice.

Acceptance tests: valid create; whitespace/category/date validation; edit with ID preservation; cancel and Escape with no mutation; archive and restore with active/archived filtering; search reflects renamed member; saved records visible despite prior filters; route remount retains changes; shared repository reads reflect changes; fixture relationships remain intact. Manual responsive shell/table/form review at 1440/1280/768/390/360px remains required separately from jsdom tests.

## Results

Add/edit/archive/restore, validation, cancellation, focus handling, stable identity, navigation retention, and shared dashboard reads pass automated tests. Names and dates normalize/validate at the repository boundary as well as the form. Fixture originals are never mutated. No backend or browser persistence exists. Browser responsive review remains pending; this is not a production-ready member system.
