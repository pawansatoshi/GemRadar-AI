# Engineering checkpoint (Claude lead engineer) — update after every verified change

Checkpoint 3 — 2026-12-20. Branch `claude/p0-read-amplification-and-pipeline`. Batch 1 commit: `676ae5f` (on top of checkpoint 2 `a427a34`). Owner authorized a controlled exception: code may be pushed to this branch before full local tests; **nothing merges to `main` or deploys without CI green + owner approval** (deploy workflow only runs on push to `main`).
Companion: `docs/GEMINI-FINAL-IMPLEMENTATION-GUIDE.md`. Newest decisions in these two files govern; safety rules never relax.

## 0. Access / environment (verified)
GitHub read+write OK from Claude chat. No repo checkout, no network in the chat sandbox, so the full suite (`npm test`) was NOT run. Node 22 with `node:sqlite` exists in the sandbox, so standalone modules were executed against real SQLite.

## 1. Design decision (why no `worker.mjs` edit)
`src/worker.mjs` is 226 KB of long lines and the GitHub tool can only replace whole files. A retyped rewrite risks silent corruption of working Telegram/ranking code. Instead:
- `src/worker-entry.mjs` (new, now `main` in `wrangler.jsonc`) re-exports everything from `worker.mjs` and replaces only the `Radar` class with a subclass whose constructor calls `installReadGuard(this.infra, ctx.storage.sql, …)`.
- `src/read-guard.mjs` wraps `InfraBudget.exec/status` of that instance. Each rule matches ONE exact SQL string copied from `worker.mjs` HEAD; unmatched statements pass through unchanged, so a future `worker.mjs` edit that changes a string only disables that rule.
- Rollback options: set env `READ_GUARD=off` (no wrapping, no index build); or set `wrangler.jsonc` `main` back to `src/worker.mjs`; or revert the commit. Indexes are additive (`DROP INDEX IF EXISTS <name>`).

## 2. Done in batch 1 (commit 676ae5f)
| ID | What | Test evidence |
|---|---|---|
| R1 | Stage-1 indexes (`cc_active_due`, `cc_archived_seen`, `alpha_baselines_step_at`) built via raw storage (DDL bypasses the budget guard; rows recorded with `recordRawWrite`); `READ_INDEX_STAGE` env (default 1; stage 2 `alpha_outcomes_at`, stage 3 events indexes, size-gated). Archived count cached 1 h. Stall probes (research_queue, DISCOVERED) at most every 5 min. Known-alpha-keys full-table read replaced by an in-memory set (insert-tracked, invalidated by deletes, 1 h TTL). Five active-candidate SELECTs forced onto the partial index with `INDEXED BY` only when the index exists (same rows). Retention DELETEs: with their index no extra guard throttle (budget's 5 min / 32-row batch applies); without it hourly fallback | **executed locally**: `node --test` on `read-governor`, `read-guard`, `read-plans` → 17 pass / 0 fail |
| R3 | `src/read-governor.mjs`: levels at 60/75/85 % of projected daily reads vs 2.5 M core share, hysteresis 5 %, day reset, essential/interactive never refused, `cachedOnly()` from L2. Exposed as `readGovernor` (and `readGuard`) in `infra.status()` → `/api/events` `infrastructure` | executed locally (4 tests) |
| R4 | UPDATE/INSERT/DELETE cursor `rowsRead` added to `rowsRead`/`dayRowsRead` in the guard wrapper (`daySqlReads` now includes them) | executed locally (1 test) |
Note: local guard tests ran against a **simplified copy** of `infra-budget.mjs` (same `exec`/`roll`/`recordRawWrite` paths); CI runs them against the real file.

## 3. NOT executed / unverified (verifier must run)
- `test/worker-entry.test.mjs` (3 tests): imports real `worker.mjs`; **unexecuted**.
- `test/read-guard.test.mjs` and `test/read-governor.test.mjs` against the REAL `src/infra-budget.mjs`: unexecuted.
- Entire existing suite after `wrangler.jsonc` `main` change. Possible failure: a test in `test/p0-deploy-and-webhook-recovery.test.mjs` may assert `wrangler.jsonc` contents (reads files with `fs`); if it pins `"main": "src/worker.mjs"` update the assertion to `src/worker-entry.mjs`.
- Production behavior: real Durable Object `cursor.rowsRead` for DML, `export *` + local class override in the Cloudflare bundler (wrangler 4 esbuild; spec-compliant, but verify with a `wrangler deploy --dry-run` in CI/locally), index build cost (~6k rows written once), rows_read reduction (no live measurement exists).
- Behavior changes to review: archived count may be up to 1 h stale; stall repair may start up to 5 min later (threshold itself is 15 min).

## 4. Task board
| ID | Task | Status | Next action |
|---|---|---|---|
| R1 | Indexes + bounded reads | **code pushed**, partly tested | verifier runs section 5 |
| R2 | Remaining read paths (status builder caching, snapshot/outcome aggregates, token_identities in `top10()`, creator OR query) | pending: needs exact SQL strings from `worker.mjs` (L2365-2410, L927, L1446, L2044, L2383, L2392) | batch 2: read those regions, add exact-string rules + plan tests |
| R3 | Read governor | module + status exposure **pushed**; enforcement not wired | batch 2: gate `runOutcomeSampling`/aggregates through `readGuard.allowRead`, status TTL by level |
| R4 | DML read accounting | **pushed** (in guard) | verify against dashboard |
| S1 | Scheduler clocks | pending | Guide §6 |
| S2 | MARKET_SPLIT shadow parity | pending | Guide §7 |
| T1 | Top 10 trace / Option B | pending, needs live data | Guide §8 |
| U1 | Mobile UI/UX | not started | Guide §9 |
| A1 | Android/PWA | not started | Guide §10 |
| V1 | Production verification | blocked on deploy approval | owner |

## 5. Verification-only handoff (Gemini / Google AI Studio / Claude Code / local)
Do not redesign or rewrite; verify, then report exact output. On branch `claude/p0-read-amplification-and-pipeline`:
```
git fetch && git checkout claude/p0-read-amplification-and-pipeline && git pull
for f in src/*.mjs test/*.mjs; do node --check "$f"; done
node --test test/read-governor.test.mjs test/read-guard.test.mjs test/read-plans.test.mjs test/worker-entry.test.mjs
node --test test/*.test.mjs
npm run lint && npm run build
npx wrangler@4 deploy --dry-run --outdir /tmp/gemradar-bundle   # confirms src/worker-entry.mjs bundles and exports Radar + MarketCollector + default
```
Report per command: pass/fail counts and the first failing assertion verbatim. If only `wrangler.jsonc` pinning tests fail, change the expected `main` string and re-run. Any other failure: record it here, do not patch around it.

## 6. Open blockers for owner
1. CI result of the draft PR (workflow "Early Alpha regression" runs `node --test test/*.test.mjs`) or a verifier run of section 5.
2. `/api/events` JSON and 3 days of Cloudflare rows_read/written (calibration, V1).
3. Approval before any merge/deploy; first deploy stage 1 only.
