# Members Supabase integration

Scope: use the existing Members screen with an injected repository; the routed Members page uses Supabase while other workspaces remain demonstrations. No fixtures are imported/uploaded, no new fields or tables, no contact details, no real-data release approval.

Repository contract: list, save and archive/restore return acknowledged rows. Validate input before network calls, check current administrator approval, and rely on RLS for each SQL operation. Map generated snake_case rows to feature types. Existing edits use updated_at for optimistic concurrency, preserve identity, and report a safe conflict if no row returns. Never fall back to demo data on a live error. Never log personal payloads or backend diagnostics.

UI: show connected/persistence notice and development-only restriction. Keep loading, retry, empty, filters, validation and details. Await writes before success; disable duplicate submits/cancel/status actions while pending; preserve drafts on failure. A network failure can mean a write committed without acknowledgement, so tell users to reload before retrying rather than automatically resubmit. Refresh re-reads database rows. Unmount/account changes discard local record state through the guard.

Tests: database row mapping, create payload excludes client identity/timestamps, validation stops requests, inactive/denied access, revision-filtered writes and conflict handling, loading/pending save behavior, error draft retention, and acknowledged save display. Existing demo workflows must stay green. Hosted smoke checks are read-only and must not seed fictional people. End-to-end real-session CRUD and release privacy/backup gates remain pending owner verification.

## Results

The routed Members page now uses the Supabase adapter and generated database types; its demo adapter remains available only to isolated prototype consumers/tests. Create/edit/archive/restore are asynchronous and revision-protected. Shared form controls disable while a save is pending; errors retain the draft. A reload action refreshes saved records. No hosted records were created to test this integration. A real anonymous REST request returned HTTP 401. Authenticated end-to-end writes in the owner browser and release privacy/backup approval remain pending.
