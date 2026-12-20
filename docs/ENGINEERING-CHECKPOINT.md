# Engineering checkpoint (Claude lead engineer) — update after every verified change

Checkpoint 1 — 2026-12-20. Base: `main` @ `bce5898d91caa3b81f2a4d8d0c0857aae2355d22`. Intended branch: `claude/p0-read-amplification-and-pipeline`.
Companion file: `docs/GEMINI-FINAL-IMPLEMENTATION-GUIDE.md` (algorithms and patch-level instructions). Newest verified decisions in these two files govern over older mission docs; safety rules never relax.

## 0. Access state (verified, read this first)
| Capability | State |
|---|---|
| GitHub read | works |
| GitHub write (create branch, commit, PR) | **blocked: HTTP 403 "Resource not accessible by integration"** (create_ref and contents PUT). Nothing from this checkpoint is on GitHub yet. Owner must commit the bundle (section 3) or grant the connector write scope |
| Vercel | connected; project `gemradar-ai` (prj_L7E6tL5eFgI77cVeNC7ad6WB2YBJ), Hobby, serves static site + rewrites only; runtime logs empty (1 h retention) |
| Cloudflare | not connected; no Worker logs, no dashboard metrics, no deploys possible |
| Live Worker `/health`, `/api/events` | not fetchable from my tool (URL not previously surfaced) → **no live measurements exist in this checkpoint** |
| Node tests of the full repo | not run (no checkout). Only the new standalone test was run (4/4 pass, node 22, node:sqlite) |

## 1. Done and verified (evidence = command + result)
- [x] Read mission file, HEAD log, schema, every SQL read at HEAD `worker.mjs` (126 statements inventoried), `infra-budget.mjs`.
- [x] Read-amplification suspects ranked from code + schema (section 2). **Inferred, not measured.**
- [x] `src/read-optimizations.mjs` (new): 7 additive indexes in 3 stages, size-gated build, 6 rewritten queries.
- [x] `test/read-plans.test.mjs` (new): `node --test test/read-plans.test.mjs` → `# pass 4 # fail 0`. Proves on a 240-active/1,200-archived/40k-events/4.5k-baselines/27k-outcomes cohort: old plans are full SCANs; new plans are SEARCH/index; rewritten queries return identical result sets; index builds are skipped when a table is too large.
- [x] `patches/0001-read-amplification-worker.patch` against `bce5898`: `patch --dry-run` clean, `node --check` OK. Edits: stage-1 index build in constructor (env `READ_INDEX_STAGE`, default 1), `top10()` row load, registry counts (3 queries → 1 + hourly cached archived count), `recordAlpha` known-key lookup bounded to ≤240 keys, hourly retention deletes, stall probes every 5 min and index-friendly.
- Benchmark (SQLite VM instructions, a proxy; NOT Cloudflare rowsRead), old → new: stalled-probe 4,417→26; top10 load 7,452→1,693; registry counts 5,533→2,527; archived probe 738→19; alpha_outcomes retention scan 81,008→12; alpha_baselines retention 14,794→1,941; known-keys 13,506→2,898.

## 2. Suspect ranking for the 4.5M rows_read (hypotheses; calibrate before trusting)
1. `alpha_outcomes`/`alpha_baselines` retention DELETEs in `recordAlpha()` — no index on `at`/`step` (full scan per run). Table size dependent: up to ~31k rows per run.
2. Existence probes with no matching rows scan `competitive_candidates` (≤1,440 rows) every scan: `tick` stall probes (L1304/1307), `trimCompetitive` (L541-544).
3. `json_extract(payload,'$.mint')` lookups on `events` (L1446, 1463, 1775, 1963): full scan of up to 7 days of launches per lookup.
4. `/api/events` status builder (L2365-2410): COUNT(*) events, `snapshots GROUP BY mint HAVING`, `alpha_outcomes GROUP BY json_extract` — full scans, rebuilt whenever `readSnapshot` is nulled (every maintenance pass nulls it).
5. `top10()` per maintenance pass: 260 payload rows + unbounded `token_identities` + 3 count queries.
6. Ledger blind spot: `InfraBudget.exec` counts `rowsRead` only for SELECT; UPDATE/DELETE scans are not counted, so `daySqlReads` understates reads.
Calibration source available to the owner today: `/api/events` → `infrastructure.daySqlReads` (SELECT-only) and the Cloudflare dashboard (account-wide, includes other workloads).

## 3. Apply (owner or Gemini)
```
git checkout main && git pull && git rev-parse HEAD        # expect bce5898 or newer; if newer run git apply --check first
git checkout -b claude/p0-read-amplification-and-pipeline
cp <bundle>/src/read-optimizations.mjs src/ && cp <bundle>/test/read-plans.test.mjs test/
git apply --check <bundle>/patches/0001-read-amplification-worker.patch && git apply <bundle>/patches/0001-read-amplification-worker.patch
node --test test/*.test.mjs            # expect all pass; fix any import/name collision (RQ alias) before proceeding
git add -A && git commit -m "perf: read amplification fixes (indexes, bounded queries, throttled probes)" && git push -u origin HEAD   # open PR, do not merge to main untested
```
Rollback: revert the commit. Indexes are additive and harmless if unused; `DROP INDEX IF EXISTS <name>` for each (names in the module).
Deploy/flag activation needs owner approval. First deploy only stage 1 (~6k one-time rows written). Do not set `READ_INDEX_STAGE` above 1 until `SELECT MAX(rowid)-MIN(rowid) FROM alpha_outcomes` ≤ 30,000 (stage 2) and the same for `events` (stage 3); the module also refuses oversized builds.

## 4. Task board
| ID | Task | Status | Next action |
|---|---|---|---|
| R1 | Indexes + query rewrites (patch 0001) | code+tests done, **not pushed** | apply, run full tests, PR |
| R2 | Remaining read paths (status builder caching, snapshots/outcome aggregates, identities, creator OR query) | pending | Guide §3 |
| R3 | Read governor 60/75/85% | pending | Guide §4 |
| R4 | Count DML rowsRead in `InfraBudget.exec` | pending, snippet in Guide §5 (unverified) | apply + test |
| S1 | Independent persisted due clocks; paced 1-in-5 market fix; budget multiplier/lease reconciliation | pending | Guide §6; re-read HEAD `worker.mjs`, `infra-budget.mjs`, `market-collector` first |
| S2 | MARKET_SPLIT shadow parity | pending | Guide §7 |
| T1 | Top 10 / research trace per chain (Option B) | pending | Guide §8; needs live data |
| U1 | Mobile UI/UX + perf budget | not started | Guide §9 |
| A1 | Android readiness (PWA first) | not started | Guide §10 |
| V1 | Production verification ≥30 min then 24–48 h | blocked: needs deploy + Cloudflare/`/api/events` access | owner |

## 5. Open blockers for owner
1. Grant GitHub write (or commit the bundle) — see §0.
2. Provide `/api/events` JSON (`infrastructure`, `scheduler`, `coverage`, `refreshSchedule`) and Cloudflare rows_read/written/duration for the last 3 days.
3. Approve deploy of patch 0001 stage 1 after PR tests pass.
