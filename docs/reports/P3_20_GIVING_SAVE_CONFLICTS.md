# P3-20 — Giving save conflicts and date-based acceptance

Subsequent execution: [P3-21](P3_21_STAGING_GIVING_ERRORS.md) records migration 013 applied to disposable staging and actual hosted error/preservation checks. The unapplied statements below describe this report's original local completion state.

November 19, 2026 (Asia/Manila). Implemented and verified locally. **New migration 013 is prepared, not applied to any remote environment. Production remains HOLD.**

## Result

Giving no longer needs to treat every recognized save error as an unknown failure. The local implementation distinguishes a changed/unavailable receipt, unverified access and invalid details using a strict code allowlist. Unknown/transport failures remain unconfirmed. Raw database/provider messages, details and hints are not displayed.

For a conflict, the form retains its draft, disables another stale save and offers **Close draft and refresh**. The message asks the user to copy any needed changes before closing. That explicit action discards the old editor and reads current records. It never silently changes the draft's revision or reapplies old values over another administrator's update.

## Implementation and database contract

| Layer | Change |
| --- | --- |
| `supabase/migrations/20261119001300_giving_save_error_codes.sql` | Forward replacement of `save_giving_v2` only. Same signature/result, authorization-first behavior, amount/method validation, idempotent create comparison, revision-aware update, audit triggers and execution grants. Adds specific SQLSTATEs to existing denial/validation/conflict branches. |
| `src/features/giving/types.ts` | `GivingSaveError` carries a small fixed reason/message set, with no raw provider text. |
| `src/services/apiGiving.ts` | Save maps only recognized string codes, sanitizes thrown transport failures and preserves uncertain outcomes. No automatic retry. List/delete/option error handling is unchanged. |
| `GivingPage.tsx` / `GivingForm.tsx` | Conflict state blocks save at the button, form-submit and page-command guards. The draft remains editable/copyable. Close-and-refresh is explicit; reopening uses the newly fetched revision. Error updates retain the private-cache epoch guard. |

| Code | Interpretation |
| --- | --- |
| `PT409` | Receipt changed or unavailable, including stale revision or mismatched idempotent reuse. Does not reveal whether a missing ID exists for another caller. |
| `42501`, `PGRST301`, `PGRST302`, `PGRST303` | Administrator access/session could not be verified. |
| `22023` | Invalid Giving details for the explicit amount/method checks. |
| Anything else, including legacy `P0001`, numeric lookalikes, missing code or thrown fetch failure | Save remains unconfirmed; retain the draft and require checking saved records before another attempt. |

The code does not classify errors by matching database message text or by assuming every HTTP 409 is a stale edit. PostgREST documents the custom `PTxyz` convention used to expose a specific HTTP status; see its [error reference](https://docs.postgrest.org/en/stable/references/errors.html). The real hosted translation remains an acceptance check, not a claim made by the local browser mocks.

## Date-based local acceptance

The historical [P3-14 fixture](../testing/p3-14/business-fixture.json) and recorded staging observations are preserved. A new [P3-20 fixture](../testing/p3-20/business-fixture.json) explicitly defines a date-based receipt with `serviceLinked=false` and a separate 08:00 service.

`scripts/verify-business-fixture-local.mjs` now uses this new fixture by default. In disposable PGlite it:

1. Applies the actual migration chain and provisions two fictional ordinary active administrators with no operator designation.
2. Creates one member, service, attendance row and date-based PHP 100 receipt. Asserts the receipt has no service association from creation onward.
3. Verifies B's shared reads, then B's member/attendance/PHP 125 edits and expected audits.
4. Attempts A's stale PHP 130 update and requires exact SQLSTATE `PT409`.
5. Verifies final PHP 125, exact row counts, present attendance and B's audit attribution.

The script passed. This aligns current local acceptance with the live UI contract. It does not retrofit a service link into the old hosted receipt or claim a new hosted walkthrough. No real account, email, environment key or remote database client is used by the validator.

## Verification

The new tests first failed against the previous behavior at database, adapter and browser levels. Final results:

| Check | Result |
| --- | --- |
| Full unit/component/database suite | **442 passed across 72 files**. |
| Full isolated browser suite | **45 passed**. |
| Application/E2E typecheck | Passed. |
| Production build | Passed. |
| New date-based local walkthrough | Passed. |
| Existing migration integrity | All 14 previously tracked migration files match HEAD. The chain has 15 local files with the new unapplied migration. |
| Whitespace / local validator syntax | Passed. |

Coverage includes stale/missing revisions, idempotent replay/mismatch, active/inactive/anonymous behavior, invalid amount/method, audit-failure rollback, strict error classification and raw-error hiding. Browser cases cover mobile/desktop conflict recovery, denied/invalid/legacy/unknown errors and an interrupted write with exactly one request. An existing test hook was corrected so it does not accidentally return the mocked RPC as a cleanup function.

The actual React app, SDK and query layer run in browser tests; only outgoing HTTP is fictional. The mobile and desktop conflict dialogs were visually inspected. No new dependency or trusted User Management runtime change occurred. The earlier same-day runtime typecheck and audit are prior evidence, not repeated checks for this slice.

## Deployment and remaining acceptance

No migration, frontend, Auth setting or function was deployed. No account was activated, no email was sent and no hosted business record was read or modified. The prior staging accounts remain outside this task. No Git staging, commit, push or PR action occurred.

The frontend is compatible with older databases: an old `P0001` result remains a cautious unconfirmed save. **Conflict-specific behavior requires migration 013 to be applied to the intended environment.** Do not claim the current staging database emits the new code before an approved migration execution and readback.

Next: review the combined uncommitted source/migration/assets delta and exact-version CI. Then prepare a scoped disposable staging verification that checks actual HTTP `409`/`PT409`, unchanged amount/revision/audits after a stale attempt, and explicit UI recovery. Do not reactivate old fixtures, repair history or deploy production implicitly. The existing backup/recovery, domain-specific SEO and operational release gates remain open.
