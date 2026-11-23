# Spec 015: Release checklist and handoff

**Status:** Handoff complete locally, uncommitted. Hosted release remains pending the gates below.

**Beginner explanation:** Releasing means putting the matching database and app changes into a shared environment. The database must understand the new requests before the app sends them. A release checklist records the order, checks and recovery plan so a working local app is not mistaken for a verified hosted release.

## Spec deliverables

- [x] 015.1 Inventory the five pending migrations and record their exact hashes.
- [x] 015.2 Document database-before-frontend ordering, generated types and target checks.
- [x] 015.3 Provide hosted acceptance, monitoring and recovery checklists with clear evidence boundaries.
- [x] 015.4 Link final combined verification and review evidence, update the spec tracker, and leave all changes uncommitted and undeployed.

## Release candidate boundary

Prepared November 22, 2026, Asia/Manila. Base HEAD: e6a8cd170fd06766fa9f0265401c3513c23e6882.

The candidate is the entire reviewed working tree for Specs 001–014, including untracked source/tests/migrations and the existing tracked WebP assets. It is not yet an immutable commit or release artifact. Do not release only the tracked diff: new files would be omitted. Review the full status before deliberately staging an eventual candidate. Existing unrelated work must be identified and preserved. No dependency or Edge Function deployment is introduced by this improvement round.

Local declarations in src/types/database.generated.ts include forward RPC contracts. They are not proof of the currently hosted schema. Historical staging reports describe earlier authorized work, not current migration status or authorization for this release.

## Pending migration manifest

Apply only after independently checking the chosen target's current history and approving its exact migration plan. The five files below are expected additions for this round, not an assertion that every target has the earlier baseline.

| File | SHA-256 |
| --- | --- |
| 20261122001400_attendance_roster_page.sql | 5c4dfb159981b5c4a344e010a3e041a77137c191921354f3aecebec7babd9f65 |
| 20261122001500_report_page.sql | 6d04c8a018757f267edec0a7bd9dd24c225bdc159c0ed6cd4f5844dce1a6b67d |
| 20261122001600_service_period_page.sql | 2b4d926f468a0afda5da681d03a1e080efacec8d3794c36af37028df787e07af |
| 20261122001700_dashboard_visitor_summary.sql | f6ba4700624150729f668a3827c1c6182343c503be7eeff4b0adcc4f40418f10 |
| 20261122001800_member_group_summary.sql | 9579a10399b74000847bb2ba7c42800cd00ddbe767148b7e159ad6c425331fc4 |

| Order | Spec | Database contract |
| --- | --- | --- |
| 014 | 002 | list_service_roster: bounded attendance roster |
| 015 | 003 | church_report_page: aggregates and ranking pages |
| 016 | 006 | list_service_period_page: bounded filtered services |
| 017 | 007 | church_dashboard: visitor count included in summary |
| 018 | 008 | member_group_summary: bounded group counts and samples |

## Release gates (not executed)

- [x] Staging target reconfirmed with current project metadata, migration history and preservation counts; user approved the target-pinned five-migration action. Production target selection remains separate.
- [ ] Review/freeze the complete candidate and record its commit and built artifact identity. Check manifest hashes again. Exclude local env files, real exports, credentials and temporary traces.
- [ ] Confirm a current recoverable database backup and the owner responsible for recovery. Record a maintenance/rollback decision before shared writes.
- [x] Staging dry run matched exactly the five reviewed files with no seeds/roles or unexpected history. No reset or historical replay was performed.
- [x] Applied all five migrations to staging in timestamp order. Verified history, signatures, grants and active-admin enforcement. The retained report contract reconciled through the actual gateway. No production migration or frontend deployment was performed.
- [x] Generated staging public-schema types, reviewed differences and replaced forward declarations. The staging RPC contract, both typechecks, 452 tests, 90 browser scenarios and production build passed. Production-schema parity remains separate.
- [ ] Deploy the matching frontend only after database and hosted staging acceptance pass. Record the deployment artifact/version and target, then perform post-deploy smoke checks.
- [ ] Record hosted CI execution and artifact results separately. Local passing runs do not certify hosted runners.

No hosted commands were executed by this spec. Use the established target-aware procedure in ../../reports/P3_05_STAGING_SETUP.md and its follow-ups only after fresh target review and authorization. A previous approval for earlier migrations does not approve these five.

## Hosted acceptance checklist (not executed)

Use a disposable staging environment and explicitly owned fictional fixture records. The local browser harness must remain loopback-only. For a real authenticated browser session, the user performs login/MFA. Do not extract or enter stored credentials. Any account/email/destructive recovery drill needs its own scoped authorization.

- [ ] Through the real gateway, confirm anonymous, inactive and unapproved users cannot read the new RPCs. Check an approved administrator can read them and loses access after revocation.
- [ ] Confirm roster search/group filters, page boundaries, whole-service counts, save results and complete exports with a directory larger than one gateway page.
- [ ] Reconcile report month totals and ranking pages against hand-calculated fixture values, including empty periods and dates at month boundaries.
- [ ] Verify service month/year pages, dashboard visitor/Sunday figures and all five group summaries through actual hosted RPC responses. Record request count and payload size separately from measured latency.
- [ ] Verify member archive/restore/delete and service creation update already-open cached dashboard/report/selector views without a reload. Keep existing foreign-key deletion restrictions.
- [ ] Verify rapid account search, stale responses, failure/retry, logout during export and identity switching reveal no prior private data or partial download.
- [ ] Smoke-test phone/desktop navigation, keyboard controls, errors, CSV completeness and PDF download. Existing PDF tests do not certify its entire contents/layout.
- [ ] Record preservation counts, fixture cleanup disposition, sanitized errors and final target/version evidence. Do not erase data as routine cleanup.

## Monitoring and recovery

After deployment, inspect sanitized RPC failures, authorization denials, incorrect totals and client errors. Measure real hosted latency on representative data before making timing claims. A missing RPC or changed contract is a stop/rollback signal, not a reason to fall back to full private-data downloads.

If the frontend fails, stop rollout and restore the prior known-good frontend artifact after checking its compatibility with the additive schema. Do not reverse migrations or restore a whole database automatically. These read-oriented migrations do not require deleting business data. A schema correction should use a separately reviewed forward migration. Database restoration requires explicit approval, a verified backup and a plan for preserving writes made since the backup.

## Local evidence

See [Spec 014](014-combined-verification.spec.md) for this candidate's final combined checks and independent review. This handoff is documentation; hosted release gates remain open until executed and recorded by the release owner.

Final local evidence: 452 tests across 61 files, 90 browser scenarios, both typechecks and production build passed. Independent source/handoff review found no actionable issues. All relative spec links and migration hashes were checked. These results complete the handoff deliverable, not the unexecuted hosted release gates.

## Hosted acceptance follow-up

[November 22 acceptance results](015-acceptance-results.md): three real-staging anonymous browser/API checks passed. Staging identity, migration history, table RLS and business preservation baseline verified. The exact five-migration dry run is ready; applying it and the remaining authenticated acceptance checks are pending. This partial pass does not close the hosted release gates.

Migration follow-up: the user subsequently authorized staging application. All five migrations are installed on afzxkbamwjmrvnhgfozs; 41 hosted read/API assertions and generated-type contract checks passed. See the linked acceptance results for preservation, scoped recovery limits and remaining authenticated/large-data gates. Production, full recovery readiness, frontend deployment and hosted CI remain pending.
