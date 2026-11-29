# 021: Username labels and staging admin access

November 29, 2026.

## Requested behavior

Display name is an account's descriptive label. Username is its unique sign-in identifier. Administrator lists, searches and confirmations now prefer the chosen username. Accounts without a username retain their invitation name so unfinished setup remains identifiable. No username or password was changed.

The account-list RPC retains its existing response contract, using the preferred label in `display_name`. Migration 022 joins the private username mapping inside the existing authorized function and filters the preferred label before pagination. It exposes no email addresses and changes no grants.

## Staging changes

- Applied only `20261129002200_account_username_labels.sql` after reviewing its dry run and passing SQL/UI regressions.
- User initially requested permanent deletion, then chose to keep history and deactivate other admins after inspection found 58 audit and 30 operation references.
- Preserved the exact shipjoe67@gmail.com and filesofjosef@gmail.com accounts. The former remains the sole System Operator. No plus-address fixture was treated as one of the preserved identities.
- Used the existing audited `begin_admin_command` deactivation path for the three other active accounts, with current revisions and an explicit reason. Nine other profiles are now inactive; no account, invitation or history was deleted.
- Postflight account listing returns exactly two active labels: `admin` and `admin-test`. Old inactive/test accounts remain visible under Inactive or All statuses.
- Business counts unchanged: 2 members, 1 service, 2 attendance and 1 giving record. Auth users 13, profiles 11, invitations 11 and operators 1 are unchanged. Audit rows increased 91→97 and operations 32→35, recording the three deactivations. Anonymous listing remains denied; authenticated listing retains its existing authorization checks.
- Production untouched. Database labels are live on staging. Updated frontend column/help/search wording requires frontend deployment.

## Verification

- Focused account SQL/UI suite: 14 tests passed, including search by a username different from the original display name.
- Application and browser typechecking passed.
- Hosted read-only checks verified active usernames, grouped status totals, preserved records and grants.
- All 29 account-search and administrator workflow browser scenarios passed. Staging dry run reports no pending migrations.
- Complete regression suite: all 463 tests across 65 files passed.
