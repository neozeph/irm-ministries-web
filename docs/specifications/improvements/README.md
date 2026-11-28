# Improvement specs

A spec records what a change must achieve and how we prove it works. Checkboxes track implementation and verification; hosted deployment is tracked separately.

| Spec | Change | Status |
| --- | --- | --- |
| [001](001-demo-cleanup.spec.md) | Remove obsolete demo code | Verified locally, uncommitted |
| [002](002-attendance-loading.spec.md) | Load attendance one page at a time | Verified locally; staging migration applied, production pending |
| [003](003-report-query-performance.spec.md) | Calculate report summaries in the database | Verified locally; staging migration applied, production pending |
| [004](004-dashboard-image.spec.md) | Reduce dashboard background image download | Verified locally, uncommitted |
| [005](005-core-workflows.spec.md) | Verify everyday church workflows in the browser | Verified locally, uncommitted |
| [006](006-filtered-service-loading.spec.md) | Keep filtered service reads bounded | Verified locally; staging migration applied, production pending |
| [007](007-dashboard-summary.spec.md) | Load dashboard visitor count with its summary | Verified locally; staging migration applied, production pending |
| [008](008-group-summary.spec.md) | Load bounded membership group summaries | Verified locally; staging migration applied, production pending |
| [009](009-export-cancellation.spec.md) | Stop export paging after session cancellation | Verified locally, uncommitted |
| [010](010-account-search.spec.md) | Reduce intermediate account-search requests | Verified locally, uncommitted |
| [011](011-attendance-cleanup.spec.md) | Remove obsolete full-download attendance code | Verified locally, uncommitted |
| [012](012-member-cache-consistency.spec.md) | Refresh summaries and selectors after member changes | Verified locally, uncommitted |
| [013](013-service-cache-consistency.spec.md) | Refresh analytics after service creation | Verified locally, uncommitted |
| [014](014-combined-verification.spec.md) | Combined source review and verification audit | Verified locally, uncommitted |
| [015](015-release-handoff.spec.md) | Release checklist and deployment handoff | Handoff complete; hosted release pending |
| [016](016-admin-ux.spec.md) | Password visibility, dashboard clarity, responsive actions and performance plan | Implemented locally; hosted release pending |
| [017](017-dashboard-comparisons.spec.md) | Comparable attendance/giving periods and independent chart loading | Verified locally; staging migration applied and checked; frontend/production pending |
| [018](018-staging-auth-origin.spec.md) | Official staging email and authentication origin | Hosted settings verified; fresh email click-through pending |
| [019](019-admin-username-login.spec.md) | Self-chosen administrator usernames and password visibility | Staging migration applied/checked; function/frontend and admin workflow acceptance pending |
| [020](020-compact-tables-accounts.spec.md) | Compact rows, direct account actions and three visible statuses | Local verification; grouped-filter migration and frontend release pending |

Each implemented spec includes a short beginner explanation. All 15 specs in this improvement round have completed their local deliverables and remain uncommitted. Spec 014 records combined review and verification; Spec 015 contains the release/acceptance handoff. All five migrations are applied to staging and hosted read/API checks passed. Authenticated/large-data acceptance, full recovery readiness, production migrations, hosted CI and frontend deployment remain pending. Further work is added for a demonstrated issue or a new request.
