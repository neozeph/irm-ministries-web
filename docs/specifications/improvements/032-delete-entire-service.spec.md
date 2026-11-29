# 032 — Delete an entire service

Approved scope: active administrators may permanently delete a selected service and all its attendance records. Individual attendance deletion is outside scope.

## Implementation plan and verification

- [x] Add a narrowly scoped database function. Require active administrator access, lock the service, delete its attendance and service in one transaction, and preserve an audit entry. Direct table deletion remains denied.
- [x] Preserve members, other services, and giving records. Block deletion of services linked to giving with an actionable message.
- [x] Reuse the accessible confirmation modal with date/time, irreversible consequence, Cancel, and explicit Delete service action. Disable while attendance saves or deletion runs. Keep failed-deletion feedback visible.
- [x] Refresh service lists, dashboard and reports. Clear the deleted service's cached roster. Suppress late cache writes and navigation after logout.
- [x] 24 focused repository, UI and database checks passed. Browser workflows passed at 390px and 1440px. Mobile screenshot reviewed without overflow.
- [x] Typecheck and production build passed.
- [x] Migration 20261129002500 applied to staging afzxkbamwjmrvnhgfozs on November 29, 2026. Before/after counts unchanged: services 3, attendance 7, members 6, giving 3. Anonymous execution denied. No hosted service deleted during verification.
- [ ] Frontend deployment by project owner, followed by a staging acceptance check using a disposable service.

Workflow: Attendance → Open service → Delete service → review service date/time → Delete service. Success returns to the services list with a toast. A service with giving records must first have those records reassigned or intentionally removed through Giving.
