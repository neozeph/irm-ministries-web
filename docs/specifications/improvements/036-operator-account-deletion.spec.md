# 036 — System Operator account deletion

Approved December 2, 2026: add permanent operator-only account deletion and remove the other staging test Auth accounts. Preserve shipjoe67@gmail.com, filesofjosef@gmail.com, all audit/account-operation history and church records. Production excluded.

## Design and implementation plan

- Preserve historical profile identities independently from live Auth identities. Copy the original Auth UUID to an immutable historical key. Retarget operation-history attribution to that key. A deleted profile becomes an inactive archived identity; do not delete history or allow it to regain access.
- Keep live profiles linked to Auth through a nullable foreign key. Only a prepared, audited deletion may detach that link. Preserve the operator designation's restrictive foreign key. Protect the acting operator and every designated operator in the database.
- Operator must first deactivate a profile, provide a reason and type DELETE ACCOUNT. Server validates target/revision and records a durable deletion operation before contacting the Auth provider. Historical invitation rows remain cancelled. No keys or Auth identifiers enter the browser response.
- Delete through the server-side Auth Admin API with hard deletion. No direct SQL deletion of Auth users. Verify Auth absence before confirming success. Ambiguous failures remain reconciliation; do not replay provider calls automatically.
- Hide archived profiles and cancelled historical invitations from account lists after deletion. Deletion does not erase church records or audit attribution. Historical invitation email reservations remain intact. Re-inviting a deleted address is outside this cleanup workflow; no old access is reused.
- Add database/handler/UI tests for authorization, confirmation, revision conflicts, protected operator, atomic history preservation and uncertain provider outcomes. Verify mobile/desktop rendering, typechecks, build and regressions.
- Inventory staging targets and Storage dependencies privately. Apply only reviewed migration/function. Remove exactly the accounts outside the two-email preservation list, stop on ambiguity, verify preserved identities/business/history afterwards. No real invitation emails or production changes.

## Verified delivery

- Full regression suite: 496 tests passed across 68 files. Restored the preexisting sidebar sign-out/collapsed-profile regression alongside the three new role tests; all four sidebar tests passed separately. 115 focused account UI/handler/database tests and 27 focused UI/runtime tests passed. Both typechecks and production build passed.
- Three deletion browser scenarios passed: phone/desktop confirmation and cancellation, plus no deletion action for ordinary administrators. Screenshots reviewed. Self/designated operator, active account, stale revision, missing confirmation, forged actor and unresolved outcome are guarded server-side. A database trigger and disabled activation control prevent reactivation during unresolved deletion.
- Independent security review identified the activation race; it was fixed and rechecked with no remaining must-fix findings.
- Migration 20261202002800 and updated user-management function deployed only to staging afzxkbamwjmrvnhgfozs on December 2, 2026.
- User explicitly confirmed deleting all other staging test accounts while keeping shipjoe67@gmail.com and filesofjosef@gmail.com and all history. Inventory found 10 other accounts, all inactive, no operator, no Storage objects and no unresolved invitation operations.
- All 10 were hard-deleted through the Auth Admin API, with per-account durable prepare/finish operations, verified provider identity and no automatic retry. Only the two preserved active Auth users remain. Their complete Auth record fingerprints are unchanged.
- Prior 127 audit entries and all 36 account-operation records remain byte-equivalent by database fingerprints. Audit count is now 169, adding 12 historical-key initialization entries plus 30 deletion prepare/profile-archive/completion entries. Profiles remain 12, with 10 archived and two live. Members 6, services 3, attendance 10 and giving 3 unchanged, with full business/settings/group fingerprints matching the baseline.
- Server credential used only in process memory for the authorized staging operations, never printed or persisted. No production change, invitation email, history deletion, or church-record deletion.

Frontend deployment remains pending: push the local frontend to expose the operator Delete account action. Workflow: deactivate the account, choose Delete account, enter reason and DELETE ACCOUNT, confirm. Archived identities are intentionally retained solely for attribution and cannot be reactivated.

