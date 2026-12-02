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
| [031](031-uncluttered-dashboard-metrics.spec.md) | Exact member-save toast and uncluttered larger dashboard values | Verified locally; frontend deployment pending |
| [030](030-invitation-activation-toasts.spec.md) | Invitation setup activates access; toast feedback | Staging migration applied and checked; frontend/email publication pending |
| [029](029-staging-ui-deployment-check.spec.md) | Verify user-pushed staging UI and authentication entry points | Hosted public smoke checks passed; exact CI/SHA and authenticated acceptance pending |
| [028](028-comfortable-tables-member-layout.spec.md) | Comfortable rows, mobile member details, group borders and sidebar spacing | Verified locally; hosted frontend deployment pending |
| [027](027-concise-workspace-copy.spec.md) | Concise workspace guidance and account messages | Verified locally; hosted frontend deployment pending |
| [026](026-neutral-hero-login-brand.spec.md) | Uniform neutral hero, Learn more CTA and live login font fix | Verified locally; localhost server refreshed; hosted deployment pending |
| [025](025-google-sans-typography.spec.md) | Google Sans Flex throughout with Medium-to-Black weights and old font cleanup | Local typography/export verification; frontend/email publication pending |
| [024](024-mobile-workspace-account-help.spec.md) | Aligned mobile headers, square dashboard metrics and clearer account help | Local responsive verification; frontend deployment pending |
| [023](023-dense-member-attendance-rows.spec.md) | Denser member/service/attendance rows and current requirements review | Local responsive verification; frontend deployment pending |
| [022](022-email-only-invitations.spec.md) | Email-only invitations, username-only labels and live password matching | Staging migration/function applied and checked; frontend release pending |
| [021](021-admin-usernames-cleanup.spec.md) | Username labels and staging administrator cleanup | Staging migration applied; other admins deactivated with history preserved; frontend wording pending |
| [020](020-compact-tables-accounts.spec.md) | Compact rows, direct account actions and three visible statuses | Verified locally; staging grouped-filter migration applied/checked; frontend release pending |

Each implemented spec includes a short beginner explanation. All 15 specs in this improvement round have completed their local deliverables and remain uncommitted. Spec 014 records combined review and verification; Spec 015 contains the release/acceptance handoff. All five migrations are applied to staging and hosted read/API checks passed. Authenticated/large-data acceptance, full recovery readiness, production migrations, hosted CI and frontend deployment remain pending. Further work is added for a demonstrated issue or a new request.

- [032 — Delete an entire service](032-delete-entire-service.spec.md)

- [033 — Dashboard test expectations](033-dashboard-test-expectations.spec.md)

- [034 — PDF reports and erase feedback](034-pdf-reports-and-erase-feedback.spec.md)

- [035 — Administrator role labels](035-administrator-role-labels.spec.md)

- [036 — Operator account deletion](036-operator-account-deletion.spec.md)

- [037 — ws security patch](037-ws-security-patch.spec.md)

- [038 — Typecheck and CI warnings](038-typecheck-and-ci-warnings.spec.md)

- [039 — Account browser selectors](039-account-browser-selectors.spec.md)
