# Reports charts and admin export placement

Implemented locally without migrations, hosted writes, authentication configuration changes or deployment.

- Added the access-check spinner with accessible status text and reduced-motion support.
- Giving Total Giving uses medium jade/ivory emphasis.
- Added MobileExportAction and a shared phone header export dock. One export appears directly at top right beside the hamburger; multiple exports are grouped into one Export menu. ExportDropdown, monthly report PDF and Settings backup controls reuse it. Desktop/tablet placement remains unchanged.
- Reports: compact currency/count metrics; light colored surfaces; two square phone columns; positive-value-only pie legends with hover/focus amounts; equal paired chart heights; weekly giving before attendance; renamed Faithful Attendees below both chart rows, with internal scrolling and no ten-person cap.
- PDF monthly report excludes attendee names/table. The generic PDF generator now supports summary/chart-only sheets without drawing an empty table.
- Settings containers have equal heights.

Data changes: apiReportSeries reads existing giving_records and service_attendance joined to members/services, after active-admin verification, using 500-row pages. Weekly sums use integer minor amounts and Monday-Sunday weeks clipped to the selected month, including zero weeks. Attendee ranking counts distinct services per member and returns all ranked people, excluding future service dates. apiAnalytics.report enriches the existing RPC; existing SQL/schema and aggregate report contract remain otherwise intact. Reads are separate requests rather than a single database snapshot.

Modified areas: AdminGuard, AdminLayout, shared mobile export context/ExportDropdown, Charts pie component, ChurchReportsPage, report types/series helpers/API, SettingsPage, PDF export utility and admin CSS. New/updated tests cover weekly boundaries/precision, paginated data reads, ranking beyond ten, zero legends/tooltip access, report PDF omission, chart-only PDF generation, spinner state and mobile export actions.

Verification: 280 tests across 61 files pass (`--configLoader runner --maxWorkers=2`); typecheck, production build and whitespace checks pass. Local Edge checks at 1440/768/390/360px verified chart alignment/heights, positive legends/tooltips, square phone metrics, internally scrolling 35-person fixture table, equal Settings panels, and mobile export alignment across Reports/Giving/Members/attendance details/Settings. Screenshots were inspected. No browser errors or page overflow. Fixtures used fictional repositories with production requests blocked and were removed afterward. PDF payload omission and actual PDF generation were tested; no visual PDF inspection is claimed. Connected hosted verification and other browser engines remain unverified. Lint is unavailable because no lint configuration exists.

Report giving breakdowns now use donut charts (55% inner radius), with vertically arranged legends to the right at desktop and mobile widths. Hover/focus values and positive-only legends are preserved. Local Edge checks at 1440/390/360px confirmed right-side placement and no overflow; mobile screenshot inspected. Eleven relevant chart/report tests and typecheck pass.
