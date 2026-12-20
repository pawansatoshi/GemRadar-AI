# Engineering checkpoint (Claude lead engineer) — update after every verified change

Checkpoint 2 — 2026-12-20. Working branch `claude/p0-read-amplification-and-pipeline` @ `fbd6074` (one docs-only commit behind `main` @ `3d73bad`, which only updated AGENTS.md). Code base for patch 0001 is `bce5898`; no `src/` or `test/` change has landed since, so the patch should still apply.
Companion file: `docs/GEMINI-FINAL-IMPLEMENTATION-GUIDE.md` (algorithms and patch-level instructions). Newest verified decisions in these two files govern over older mission docs; safety rules never relax.

## 0. Access state (verified 2026-12-20, checkpoint 2; supersedes checkpoint 1)
| Capability | State |
|---|---|
| GitHub read (files, branches, commits, PRs) | works |
| GitHub write | branch exists (created by owner); this commit is the first write test from the Claude chat session. If this file is not at checkpoint 2 on the branch, write is still blocked |
| Repo checkout / `npm test` / `npm run lint` / `npm run build` | **unavailable in this chat session**: sandbox has no network and cannot clone; fetched files cannot be turned into a runnable tree without retyping. R1 cannot be applied and tested here |
| Vercel | connected (see checkpoint 1); not needed for R1 |
| Cloudflare / live Worker `/api/events` | not connected, no live measurements |
| Open PRs | #7 (`feat/v6-1-professional-research`, from 2026-12-17, untouched). No PR for this branch |

## 1. Done and verified
- [x] Mission, schema, 126 SQL statements, `infra-budget.mjs` audited (checkpoint 1). Do not repeat.
- [x] `docs/claude-handoff/`: `read-optimizations.mjs`, `read-plans.test.mjs`, `0001-read-amplification-worker.patch`, now on this branch. Standalone test result from checkpoint 1: 4/4 pass (node 22, node:sqlite).
- [x] Re-read patch on the branch: touches only `src/worker.mjs` (import, constructor `ensureReadIndexes`, `archivedCount()`, `top10()` queries, `recordAlpha` known-keys and hourly retention, 5-minute stall probes). Needs `src/read-optimizations.mjs` and `test/read-plans.test.mjs` copied from `docs/claude-handoff/`.
- Unverified: everything in the full repo test suite, CI, and all live behavior.

## 2. Suspect ranking for the 4.5M rows_read (hypotheses; calibrate before trusting)
1. `alpha_outcomes`/`alpha_baselines` retention DELETEs in `recordAlpha()` — no index on `at`/`step` (full scan per run), up to ~31k rows per run.
2. Existence probes with no matching rows scan `competitive_candidates` (≤1,440 rows) every scan: `tick` stall probes, `trimCompetitive`.
3. `json_extract(payload,'$.mint')` lookups on `events`: full scan of up to 7 days of launches per lookup.
4. `/api/events` status builder: COUNT(*) events, `snapshots GROUP BY mint HAVING`, `alpha_outcomes GROUP BY json_extract`, rebuilt whenever `readSnapshot` is nulled.
5. `top10()` per maintenance pass: 260 payload rows + unbounded `token_identities` + 3 count queries.
6. Ledger blind spot: `InfraBudget.exec` counts `rowsRead` only for SELECT; UPDATE/DELETE scans are not counted.
Calibration source: `/api/events` → `infrastructure.daySqlReads` (SELECT-only) and the Cloudflare dashboard.

## 3. Apply R1 (needs a real checkout: owner, Codex, Gemini CLI, or Claude Code)
```
git fetch && git checkout claude/p0-read-amplification-and-pipeline && git merge origin/main   # docs-only delta
cp docs/claude-handoff/read-optimizations.mjs src/ && cp docs/claude-handoff/read-plans.test.mjs test/
git apply --check docs/claude-handoff/0001-read-amplification-worker.patch && git apply docs/claude-handoff/0001-read-amplification-worker.patch
node --test test/read-plans.test.mjs && npm run lint && npm test && npm run build
git add -A && git commit -m "perf: read amplification fixes (indexes, bounded queries, throttled probes)" && git push
```
Then open a PR to `main`, wait for CI, do not merge or deploy before owner approval. Fix any `RQ` alias collision in `worker.mjs` first. Rollback: revert the commit; `DROP INDEX IF EXISTS <name>` for the indexes in the module.
Activation: deploy only stage 1 first (~6k one-time rows written). Do not set `READ_INDEX_STAGE` above 1 until `SELECT MAX(rowid)-MIN(rowid) FROM alpha_outcomes` ≤ 30,000 (stage 2) and the same for `events` (stage 3).

## 4. Task board
| ID | Task | Status | Next action |
|---|---|---|---|
| R1 | Indexes + query rewrites (patch 0001) | code+standalone tests done, on branch only as handoff files, **not applied to `src/`** | apply in a real checkout (section 3), full tests, PR |
| R2 | Remaining read paths (status builder caching, snapshot/outcome aggregates, identities, creator OR query) | pending | Guide §3, after R1 merges |
| R3 | Read governor 60/75/85% | pending | Guide §4 |
| R4 | Count DML rowsRead in `InfraBudget.exec` | pending, snippet in Guide §5 (unverified) | apply + test |
| S1 | Independent persisted due clocks; paced 1-in-5 market fix; budget multiplier/lease reconciliation | pending | Guide §6; re-read `worker.mjs`, `infra-budget.mjs`, `market-collector` first |
| S2 | MARKET_SPLIT shadow parity | pending | Guide §7 |
| T1 | Top 10 / research trace per chain (Option B) | pending | Guide §8; needs live data |
| U1 | Mobile UI/UX + perf budget | not started | Guide §9 |
| A1 | Android readiness (PWA first) | not started | Guide §10 |
| V1 | Production verification ≥30 min then 24–48 h | blocked: needs deploy + live access | owner |

## 5. Open blockers for owner
1. An environment with a repo checkout and network (Claude Code, Codex or local) to execute R1 section 3. Claude chat cannot run the repo's tests.
2. `/api/events` JSON (`infrastructure`, `scheduler`, `coverage`, `refreshSchedule`) and Cloudflare rows_read/written/duration for the last 3 days.
3. Approval to deploy patch 0001 stage 1 after PR tests pass.
