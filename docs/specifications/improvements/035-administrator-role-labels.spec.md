# 035 — Administrator role labels

Owner-approved scope: show System Operator versus Administrator beside the signed-in username and in account listings. Keep role separate from Active/Invited/Inactive status. No permission changes or account deletion.

- [x] Add an additive is_system_operator boolean to the allowlisted account-list response. Do not expose private Auth identifiers or operator table access. Existing callers remain compatible.
- [x] Verify the signed-in role through the existing user_management_access RPC. Show an unavailable state on verification failure.
- [x] Show a desktop Role column and phone role text under usernames. Keep actions right aligned and compact rows. Update phone date-column selectors.
- [x] Focused account/sidebar and database tests passed. Responsive account checks passed at 360/390/768/1440px.
- [x] Migration 20261202002700 applied only to staging. No account, history, designation or permission mutations.
- [x] Final typecheck/build passed. 22 focused account/sidebar tests and the new database designation test passed. Full existing account database suite had passed before the added designation assertion. All 7 responsive account/dashboard browser checks passed.
- [ ] Frontend deployment by owner.

Direct Supabase Auth deletion can be blocked by the intentional restrictive relationships from profiles, invitations and operator designation, and by audit references to profiles. The dashboard does not override these constraints. Earlier owner policy preserves history through deactivation. No deletion attempted. The exact latest dashboard error was not provided; do not claim a particular failed constraint was observed.
