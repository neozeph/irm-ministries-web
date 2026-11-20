# P3-17 — Exact-source review and PR/CI handoff

**Superseded candidate scope:** subsequent [P3-18 performance/SEO](P3_18_PERFORMANCE_AND_SEO.md) and [P3-19 administrator performance](P3_19_ADMIN_READ_PERFORMANCE.md) change application source and add assets/tests. The 26-file manifest below still correctly pins historical commit `0ba93ea`, but the five-path documentation-only handoff is no longer sufficient for the proposed release. Refresh selection/hashes and require CI for the final new commit. Do not treat this report as approval of the new working-tree delta.

[P3-20 Giving quality](P3_20_GIVING_SAVE_CONFLICTS.md) subsequently adds application/tests and a new unapplied migration 013. Include that coordinated database/client contract in the refreshed review; no remote migration approval or production release is implied by the earlier handoff.

November 19, 2026 (Asia/Manila).

**Local source review complete. Hosted CI and merge approval remain pending. Production remains HOLD.** The user controls staging files, commits, pushes, PR creation and merging. No such action was performed by the assistant.

## Candidate and refreshed remote state

Normal authenticated `git fetch origin` succeeded without reading credentials. At inspection:

| Item | Value |
| --- | --- |
| Candidate / `dev` / `origin/dev` | `0ba93ea543ac81eadba4e2623c4781de6dea70c2` |
| Target / `origin/main` | `394ada1`, merge of PR #1 |
| Shared base | `7c011a194a8a2cc43d096ab75dc0c75279598184` |
| Commits in `origin/main..dev` | One: `0ba93ea` |
| PR content delta | 26 files, 1,018 insertions and 89 deletions, including one image change. |

The shared base and `origin/main` have identical content trees. Therefore this snapshot contains no competing target-side content changes. This is not a promise that GitHub will remain conflict-free after future updates. Local `main` is older; it was not checked out, reset or updated.

[P3_17_CANDIDATE_SOURCE.sha256](P3_17_CANDIDATE_SOURCE.sha256) pins the exact committed bytes of all 26 changed files. It hashes Git blobs, including the binary image, so Windows working-copy line endings do not alter the manifest. The manifest covers the committed candidate delta, not itself or later documentation.

## Source review result

The reviewed scope is consistent with the implemented work and local verification. No additional merge-blocking code defect was established in this pass. This does not replace independent PR review, hosted CI or the P3-16 operational release gates.

| Area | Review outcome |
| --- | --- |
| Migration 012 | Explicit `renew`, active designated operator, exact target/revision, required reason, rate/cooldown/lifetime checks, expired bound unconfirmed inactive identity, no operator target and no unresolved prior operation. Reservation precedes provider work. Late acceptance is preserved. Existing functions are replaced without broadening browser grants. |
| Server and UI contract | Handler/types validate `renew` and its reason. Users sends invitation ID/revision with explicit confirmation. Ordinary administrators remain read-only. No automatic account activation or mutation retry was introduced. |
| Setup | Failed query/fragment callbacks stop before retained-session lookup. Password update uses the existing safe mapper. Visibility buttons are non-submit controls. Password acceptance and activation remain separate. Success text is grouped correctly. |
| Public and Users UI | Icon-only accessible menu/close controls, welcome punctuation/subtext, two-column mobile values, changed hero overlay and worship image, no Users Retry, contained recovery link. The changed image was visually inspected. |
| Shared TextField | Optional end adornment retains labels, refs and error/hint associations. Unadorned fields preserve their prior structure. |
| Test/tooling | Renewal database/server and responsive browser coverage, failed-callback/session cases, setup/container checks and guarded staging scripts are included. Live write phases require explicit flags and run ownership/checkpoints. Normal CI does not execute those hosted write drills. |
| Scope/integrity | No dependency/workflow change in this commit, no previous migration edits, no committed staging checkpoints or env files in the delta. Secrets were not inspected. Local `.staging/` evidence remains ignored. |

The date-based Giving/service-linked fixture mismatch and generic stale-save response remain documented P3-18 work. This handoff does not silently accept those as fully verified hosted scenarios. The staging scripts preserve the one-run checkpoint contract; do not replay old invite commands merely to test them.

## Verification already completed for this candidate

P3-16 ran against this same application commit on November 19:

- 417 unit/component/database tests across 70 files passed.
- All 36 isolated browser scenarios passed.
- Application/E2E and trusted runtime typechecks passed.
- Production build passed.
- Read-only dependency audit returned zero known vulnerabilities.

This handoff made documentation changes only. It also checked both staging-tool script syntaxes and `git diff --check origin/main...dev`. No unnecessary second full test run was performed. A clean install and GitHub runner/artifact behavior are not proven by local success.

## Remaining documentation commit

Before this handoff, the only pending work was the modified project index plus the existing project summary and P3-16 report. The review added this handoff and its source manifest. Review exactly these five paths:

```text
docs/PROJECT.md
docs/PROJECT_SUMMARY.md
docs/reports/P3_16_CODEBASE_AND_ROADMAP_REVIEW.md
docs/reports/P3_17_SOURCE_AND_CI_HANDOFF.md
docs/reports/P3_17_CANDIDATE_SOURCE.sha256
```

The P3-12 path/hash list is historical and must not be used for this commit. Do not add generated test outputs, env files or ignored staging evidence. If your current working tree has additional changes, review them separately rather than using `git add .`.

Suggested documentation commit message: `docs: record current codebase review and release-candidate handoff`.

The following commands are instructions for the user, not actions already performed:

```powershell
$reviewPaths = @(
  'docs/PROJECT.md'
  'docs/PROJECT_SUMMARY.md'
  'docs/reports/P3_16_CODEBASE_AND_ROADMAP_REVIEW.md'
  'docs/reports/P3_17_SOURCE_AND_CI_HANDOFF.md'
  'docs/reports/P3_17_CANDIDATE_SOURCE.sha256'
)
git add -- $reviewPaths
git diff --cached --stat
git diff --cached --check
```

Inspect the staged contents, then commit and push `dev` yourself. Confirm that only the intended documentation changed relative to `0ba93ea`. A new documentation commit produces a new SHA that also needs its own passing CI run. Do not reuse an old green badge as evidence for the final PR head.

## PR draft

**Base:** `main`. **Compare:** `dev`.

**Title:** Support expired-invitation renewal and refine account/public UI

**Description:**

> Expired administrator invitations previously had no recovery path through ordinary resend or failed-delivery reissue. Add an explicit audited operator-only renewal command requiring the original unconfirmed inactive identity, current revision, reason and configured limits. Provider acceptance, application acceptance and activation remain separate.
>
> Improve setup password controls and failed-callback handling, correct the completion layout, group password recovery under Account help, remove the Users Retry button, and refine the public hero/mobile navigation/core values. Include guarded staging tooling, responsive regression coverage and the latest staging/release assessment.
>
> Local verification on candidate 0ba93ea: 417 tests, 36 isolated browser scenarios, both typechecks, build and zero known dependency vulnerabilities. Migration 012 and User Management version 3 were previously applied to disposable staging only. Both walkthrough test accounts are now inactive, with fictional data/audit history retained. Hosted CI for the final PR head is required. Production remains HOLD; date-based Giving and hosted stale-response evidence limits are documented.

## Hosted CI gate

Git access is available, but no GitHub connector or `gh` CLI is installed in this session. The unauthenticated web tool could not access the Actions API for this repository. No token was requested, read or extracted. The user has been asked for the Actions run URL and displayed status for the candidate.

Once the run is accessible, verify all of the following rather than relying on a green screenshot alone:

1. The run belongs to this repository and the intended branch/PR. Record URL, full run head SHA, event, status and conclusion.
2. For a PR merge-ref checkout, record how its tested merge SHA relates to the current PR head and `main`. A push run on `dev` alone does not establish the final PR merge result.
3. The workflow ran clean install, advisory audit, Chromium setup, unit/database tests, both typechecks, build and E2E. Confirm no gate was skipped or allowed to fail.
4. If a job failed, inspect its specific failure and browser artifacts. Do not trigger live staging scripts or suppress the audit gate as a workaround.
5. After the documentation commit/push, require the latest run again. Recheck the final PR diff and conflict status before the user merges.

**Current hosted run URL/status:** not supplied or independently verified at report creation. This is an open gate, not a failure or a pass. P3-17 is locally prepared but not fully accepted until the final exact-version hosted evidence is recorded.

No Supabase connection, deployment, migration application, email or account change occurred during P3-17. Do not redeploy staging or promote production merely to merge source. After source/CI review, proceed to P3-18 and the separately scoped operational acceptance work.
