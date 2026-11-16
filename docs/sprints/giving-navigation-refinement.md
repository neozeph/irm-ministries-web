# Giving controls and navigation refinement

Removed manual refresh/reload controls from Members, Groups and Giving. Mobile sidebar branding keeps IRM Cupang directly beside its logo. Giving metrics use light type colors and compact K/M amounts in two square mobile columns; desktop amounts remain full. Responsive giving filters keep both dates and the clear icon together. Error/retry controls are preserved.

The restructured giving form is date-only and no longer queries service options. New records have an empty serviceId; existing associations survive unchanged dates. Editing the date clears the old association, which would otherwise override the entered date in the database. The existing optional-service RPC contract is preserved; no schema change. A regression found during screenshot review is also fixed: the saved giver remains selected as asynchronous options arrive.

Modified: MembersPage, GroupsPage, GivingPage, GivingForm, shared StatCard, AdminSidebar, admin CSS and giving tests/specifications. Added tests cover editable dates, no service controls/queries, preservation/clearing of historical links, compact metric values/type classes, removed refresh and asynchronous giver selection.

Verification: 272 tests across 59 files pass using two workers. Type checking and production build pass. Real local Edge admin-layout checks passed at 1440/768/390/360px for metric colors/square dimensions, date/clear alignment, compact amounts, sidebar brand alignment, simplified form and selected-giver preservation; screenshots were visually inspected. No page errors or horizontal page overflow. Fictional fixtures were used with production requests blocked and removed afterward. Lint is unavailable because the repository has no lint configuration.

No hosted migration, production record write, authentication change or deployment. Connected hosted behavior was not exercised.
