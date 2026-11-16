---
name: e2e-testing
description: Use when a change has to be proven against Firm B's real Clio account — a live end-to-end pass, a manual check list, "test this for real", "verify live", or any work that creates test matters, tasks or webhook deliveries in Clio. Covers isolating the pass from the live deployment and from the separate automation server.
---

# End-to-end testing against real Clio

**Never run a live pass on a shared deployment.** Every pass gets three things of
its own: a throwaway Convex project, its own Clio webhook subscriptions, and its
own matter prefix. Firm B's Clio account is shared with the live deployment, a
separate automation server, and possibly another session's test pass running at
the same time.

## Routing — it is all in the matter description

Set every test matter's description to:

    <YOUR_PREFIX> ZZTASKFLOWTEST <what this matter is for>

Example: `ZZPHASE10TEST ZZTASKFLOWTEST stage change chain`

| Consumer                                  | Its gate                                                         | Sees the example?                   |
| ----------------------------------------- | ---------------------------------------------------------------- | ----------------------------------- |
| Live deployment `impressive-platypus-984` | accepts a description **starting with** `ZZTASKFLOWTEST`         | **no** — it starts with your prefix |
| The separate automation server            | **skips** a description **containing** `ZZTASKFLOWTEST` anywhere | **no** — it contains it             |
| Another session's test deployment         | their own prefix, `startsWith`                                   | **no**                              |
| **Your** deployment                       | `TEST_MATTER_PREFIX=<YOUR_PREFIX>`                               | **yes**                             |

Three rules follow, and each one has bitten a past pass:

- **Your prefix goes first.** That single fact is what excludes live and includes
  you. Put `ZZTASKFLOWTEST` first and live fires on your matter too.
- **`ZZTASKFLOWTEST` must appear somewhere.** Drop it and the separate automation
  server writes 20+ of its own tasks onto your matter.
- **Your prefix must be unique to this pass** (`ZZ<PHASE><WHAT>TEST`), never
  `ZZTASKFLOWTEST` itself. Another test deployment may be armed right now.

`isTestMatter` (`convex/runs.js`) matches `startsWith` against `[display_number,
description]`. Never loosen it to `includes`: Clio bakes the client's name into
`display_number`, so every matter of the "ZZTASKFLOWTEST Client" contact contains
the prefix mid-string. Unset prefix = no gate. Armed = fail-closed.

## Setup

```bash
# 1. A new Convex PROJECT — an account gets one dev deployment per project
npx convex dev --once --configure new --team mar-ang --project taskflow-<pass> --dev-deployment cloud

# 2. Copy env from live, then override the prefix.
npx convex env list --deployment dev:impressive-platypus-984
npx convex env set -- NAME "$value"        # the -- matters: JWT_PRIVATE_KEY starts with -----
npx convex env set TEST_MATTER_PREFIX ZZ<PASS>TEST

# 3. Data, minus three tables
npx convex export --deployment dev:impressive-platypus-984 --path snapshot.zip
unzip -l snapshot.zip | grep clioWebhooks   # strip these rows BEFORE importing
npx convex import --replace-all snapshot.zip

# 4. Your own Clio subscriptions — no OAuth needed
npx convex run webhooks:register '{"firmId":"k17513zs2kh44p6evn1rfqckd58c7brz"}'
```

**Excluding `clioWebhooks` from the import is not optional.** `beginRegister`
deletes `begun.oldHookId` after it registers, so importing live's hook rows makes
your registration destroy the live deployment's Clio subscriptions. Exclude `runs`
and `clioMatterStages` too, for a clean slate.

Step 4 needs no OAuth flow: the copied `clioConnections` row decrypts with the
copied `CLIO_TOKEN_KEY`, and the Clio app's redirect URI is only consulted during
OAuth. The new subscriptions point at your `CONVEX_SITE_URL`.

## Prove the isolation before creating anything

1. **Every `clioWebhooks` row has `sealed` set.** Accepted ≠ real — `sealed` means
   Clio completed the handshake and will actually deliver.
2. **The gate fires:**
   `npx convex run runs:start '{"firmId":"k175...","matterId":1,"matterNames":["Definitely Not A Test Matter"]}'`
   → logs `runs: skipped, not a test matter`.
3. **You are testing the code you think you are.** Call a function to confirm it
   exists; `npx convex function-spec` has reported a stale function set here.

## Creating test matters

The app has no matter-write path and must not grow one. Write a throwaway
`convex/spike.js` exporting an `internalAction` that reads the token via
`internal.clio.forFirm` and calls `clioFetch`, `npx convex dev --once`, then
`npx convex run spike:createTestMatter '{...}'`. Delete the file and re-push after.

A matter needs a client: reuse contact `2417596538` ("ZZTASKFLOWTEST Client").
A task needs an assignee — Clio rejects one without.

## During the pass

- **Hand-derive every expected date and write it down before the first fire.** A
  date computed by the code under test proves nothing about the code under test.
- **Task presence in Clio is not a signal.** The `runs` table and the log lines are.
- **Spike every new Clio write payload live.** A green suite proves nothing about
  what Clio accepts.
- **If tasks you did not write appear on your matter, stop and report it.** The
  Phase 9 pass got 21–35 strays per matter with a correctly formatted description
  and the cause was never found. Working around it hides the signal.

## Teardown — this is a real client account

- `npx convex run backfill:audit '{"firmId":"..."}'` then `backfill:purge`. It
  refuses unless `TEST_MATTER_PREFIX` is set, and re-reads each task's name and
  matter before deleting it.
- **Delete your Clio subscriptions** (spike a `DELETE /webhooks/{id}`), or they
  deliver forever from a deployment nobody watches.
- Delete `convex/spike.js`, re-push, then delete the Convex project.
- Record the pass in `PHASE-<N>-TEST-RESULTS.md`, including anything left behind.

## Common mistakes

| Symptom                                          | Cause                                                           |
| ------------------------------------------------ | --------------------------------------------------------------- |
| Live deployment writes tasks on your test matter | description starts with `ZZTASKFLOWTEST` instead of your prefix |
| 20–35 unexplained tasks per matter               | `ZZTASKFLOWTEST` missing from the description                   |
| Live's Clio subscription dies mid-pass           | `clioWebhooks` was included in the import                       |
| Gate looks armed but nothing is gated            | the gate is on a branch this deployment never deployed          |
| A matter you meant to exclude fires anyway       | prefix collides with another live pass                          |

One shared risk with no workaround: both deployments use the same Clio refresh
token and Clio rotates it on use. If one refreshes on a 401, the other may need a
manual Reconnect.
