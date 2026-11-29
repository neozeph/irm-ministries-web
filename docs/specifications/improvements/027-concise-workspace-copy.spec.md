# 027: Concise workspace messages

November 29, 2026. Frontend copy cleanup requested by the owner; no backend or account changes.

## Changes

- Removed the long User Management introduction below the page heading. Read-only administrators receive one short permission message inside the account panel; operators go directly to the table.
- Shortened Account help, invitation guidance, recovery confirmations and uncertain-request messages. Invitation success says it was requested and asks the recipient to check their inbox; it does not claim delivery. Unknown outcomes still explicitly prohibit repeating the request without operator review.
- Activation/full-access guidance remains in the invitation form and expandable guide. Deactivation/cancellation dialogs retain relevant consequences, without internal database/provider/policy terminology.
- Groups has a one-line assignment hint. Removed the generic connected-directory explanation from the member form. Shortened username syntax guidance while retaining valid characters, case-insensitivity, permanence and optional-email fallback.
- Reviewed attendance, giving, reports and settings help. Kept already-concise period/empty-state guidance and consequential backup/restore/erase warnings. Public church facts and mission text are unchanged.

## Verification

- All 28 focused account/group/setup/username unit tests passed.
- Application/browser typechecking and production build passed.
- Final account-workflow/responsive browser results recorded below.
- Existing outcome assertions now use the shorter copy; no authorization, validation, request or mutation behavior changed.

## Release

Local development changes only. Hosted frontend deployment remains pending; no migration or function deployment is required.
- Browser evidence: initial combined run passed 28/30 scenarios; the two failures were old error-copy assertions. After updating those expectations, all five targeted error/layout reruns passed. Inspected the cleaned phone User Management screenshot; the account panel follows the heading directly. No behavior changes were made to address those stale assertions.
