# Member controls and attendance refinement

Updated mobile Members controls: Reload hidden; group/status/reset remain in one row below search; reset is an accessible icon; shared select arrows are inset; contacts never wrap and table text is smaller on phones.

Attendance list removes the notice and refresh action, adds inclusive month/year filters, places AM/PM time below the date, emphasizes Open (compact with icon on phones), and supports row double-click/keyboard navigation. Filtered live reads apply date bounds before server pagination using existing administrator-only tables. No migrations are required; unfiltered RPC paging remains intact. Tests cover filtered API bounds, totals, present counts, leap-year/date ranges and navigation.

Service details uses Sunday Service with date/time beneath, removes refresh and the Philippine-time label, aligns the arrow back link with Export, emphasizes the present/member total, and removes group badges per row. Saving uses an indeterminate green row fill, hidden screen-reader feedback and a static reduced-motion fallback. The confirmed-state checkbox, duplicate-write protection, filtered exports and failure handling remain intact.

Modified: MembersPage, AttendancePage, ServiceAttendancePage, MemberAttendanceItem, ServiceAttendanceTable, servicePresentation, apiAttendance, AttendanceRepository types, shared TableToolbar, admin CSS and relevant tests/specifications. Export is portaled from the filtered table to the service navigation without losing its filtering context.

Verification: **268 tests across 59 files pass** with two workers; typecheck and production build pass. Local Edge checks at 1440/390/360px passed for mobile filter alignment, contact nowrap, select-arrow spacing, month/year filtering, row navigation, fully visible Open actions, Back/Export alignment, saving/confirmed state and reduced motion. Mobile screenshots were visually inspected. No browser page errors; production requests were blocked and fixtures were fictional. Temporary QA sources were removed. Lint is unavailable because the repository has no lint configuration.

No production writes, hosted migrations, deployments, or authentication changes. Connected hosted verification was not performed.
