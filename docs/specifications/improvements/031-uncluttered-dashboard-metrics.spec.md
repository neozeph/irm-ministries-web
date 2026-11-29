# 031: Uncluttered dashboard metrics

November 29, 2026. Local frontend refinement; no hosted/data changes.

- Connected member saves now toast exactly `Member saved to database`. The fictional demo message remains distinct and never claims persistence.
- Removed comparison date ranges from dashboard cards and the additional comparison-period disclosure. Detailed reporting retains its own dates.
- Attendance/giving comparison hints appear only when both periods and a computed change are present. Missing values remain missing; a real zero is valid comparison data. Removed missing-period explanatory subtext and the unmatched legacy full-previous-month giving fallback.
- Dashboard values use larger, heavier type: 36–48px desktop and 32–40px phones. Square paired phone cards and existing comparison colors are preserved.

## Verification

- Thirteen connected-member/query workflow unit tests passed with the exact new toast wording.
- Nineteen dashboard/loading/responsive browser checks passed; five giving-comparison cases then passed after adding an explicit zero-value regression and missing-attendance assertion.
- Application/browser typechecking and production build passed. Inspected the 320px dashboard screenshot with enlarged values and no missing-data comparison text or dates.
- Frontend deployment remains pending. No migrations or account changes.
