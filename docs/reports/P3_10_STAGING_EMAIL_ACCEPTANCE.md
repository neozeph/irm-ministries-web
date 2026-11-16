# P3-10 - Controlled staging email acceptance

November 16, 2026 (Asia/Manila). Target only: afzxkbamwjmrvnhgfozs. **Controlled invitation/resend/cancellation passed; the user confirmed both Gmail messages arrived with correct branding.** Production HOLD.

The user supplied a different mailbox they control and confirmed saving both invitation and password-reset HTML bodies in the staging dashboard. Body installation is user-confirmed, not independently fetched through the CLI. Two subject values were independently applied/verified earlier. The prior deferral is superseded only for this explicit new controlled recipient. The previous failed/reconciled recipient and its checkpoints are preserved.

Added scripts/verify-staging-delivery.mjs as a separate fresh-recipient drill. It reuses the verified runtime/API pattern, pins the staging target, requires an explicit write flag and runtime-only recipient, checks absence of any invitation/Auth identity, uses only the run-owned synthetic operator, and records operation IDs before sends. It refuses checkpoint reruns. It does not change application/migration/dependency/configuration source or call Auth invite outside the reviewed Edge workflow. Privileged keys/sessions remain in memory. No mailbox address, credential or live link is stored in this report.

Initial provider invitation succeeded. Repeating its UUID returned recorded success, and read-only inspection confirmed an inactive pending profile. Immediate resend was denied by the actual cooldown. The script waits the configured interval without rewriting timestamps, then attempts exactly one resend and cancels only this new invitation if all required assertions succeed. Receipt/visual checks require the user's confirmation and will not be inferred from provider success.

New drill source SHA-256: cc39e3b8db41ad2b623181079c64c0af9039db2712b79b6dd8879b69033e206c.

## Final actual results

The guarded checkpoint completed with all ten assertions passed: actual provider invite success, identical invite UUID recorded success, inactive pending profile, actual immediate-cooldown denial, one successful resend after waiting the configured interval, identical resend UUID recorded success, one durable resend ledger operation, same bound inactive identity retained, successful cancellation of only the new test invitation and final cancelled/inactive state. No time/expiry fields were rewritten to accelerate the drill. The user confirmed both messages arrived and showed the jade header, IRM Ministries Cupang branding and Set up your account button. No invitation links, passwords or user sessions were requested. Gmail receipt/rendering is manual evidence, not an automated mailbox trace.

The original preflight confirmed no prior invitation or Auth identity for the explicitly supplied new recipient. This was a fresh authorized test, not a new UUID used to bypass the old reconciliation or a regression of an accepted account. Old stopped and repair checkpoints remain preserved.

Read-only postflight confirms exactly three successful operations (invite, resend, cancel) for this new invitation, cancelled state and inactive profile. Total staging counts: nine Auth users, seven profiles, seven invitations, twenty operations and one designated operator. Two profiles remain active, unchanged from before the drill. The prior repaired invitation remains failed/unbound. One intentionally injected reconciliation operation remains; it is not this live test. All eight public tables retain RLS and restricted grants, all thirteen migrations remain installed, business member/service/attendance/Giving counts remain zero, categories five. No record was deleted and no account was activated.

## Scope and limitations

Provider acceptance now demonstrates working staging SMTP for the tested invitation/resend, and user-confirmed Gmail receipt closes delivery/branding evidence for these two messages. The invitation and reset-password HTML bodies were saved by the user; only the invitation message was actually delivered/visually checked. Recovery email delivery/link completion, magic-link installation, Outlook/iOS/dark-mode rendering and provider tracking settings were not independently tested. Cancellation blocks application acceptance/activation; it does not revoke already emailed provider links. Keep the test invitation links unopened.

A successful hosted reissue of the earlier failed recipient after repair was not run because that mailbox is no longer controlled. Local reissue coverage, the deployed stale-revision rejection, the earlier competing reissue reservation and SMTP-failure reconciliation remain the P3-08/P3-09 evidence. Success of a fresh invite/resend does not prove that separate recovery use case. PM should explicitly accept or retain that limitation.

Idempotency evidence is the recorded repeated result, single durable operation and previously verified handler non-replay behavior. No global exactly-once provider delivery guarantee is claimed. The two received messages correspond to the intended invite and resend; no further sends were made.

The new drill was syntax checked and executed against the actual deployed Edge/Auth/SQL boundary. No new application, migration, dependency or deployment change was made, and no full local regression rerun is claimed for this acceptance-only step. The old checkpoint was never reset or rerun. Privileged values stayed in memory; the report/source contain no recipient address or live token. No files were staged/committed and unrelated work remains preserved.

## PM handoff

The previously open successful live resend and Gmail delivery/branding check is now passed for this controlled scenario. Review this report together with P3-06/P3-08/P3-09 for staging sign-off and explicit disposition of the remaining limitations. Next is review of the exact intended source scope and separate commit/push authorization before hosted GitHub CI, followed by operational release gates. Neither staging sign-off nor production approval is inferred from the mailbox confirmation. Production remains HOLD.
