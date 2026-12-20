# Engineering checkpoint (Claude lead engineer) — update after every verified change

Checkpoint 4 — 2026-12-20. Branch `claude/p0-read-amplification-and-pipeline`, draft PR #12. Commits: batch 1 `676ae5f`, checkpoint 3 `cce2abf`, batch 2 `5167064`. Owner authorized a controlled exception: push to this branch before full local tests. **Nothing merges to `main` or deploys without green CI + verifier run + owner approval** (deploy workflow runs only on push to `main`).
Companion: `docs/GEMINI-FINAL-IMPLEMENTATION-GUIDE.md`. Newest decisions in these two files govern; safety rules never relax.

## 0. Environment limits (verified)
- GitHub read/write works from the Claude chat session, EXCEPT writing `.github/workflows/*` (403: the integration lacks the `workflows` permission). I therefore cannot add CI diagnostics.
- The chat tools cannot read Actions logs or annotations: only check-run status/conclusion. **CI run on `cce2abf` (batch 1) concluded `failure`; the failing step/test is UNKNOWN to Claude.** The verifier must paste the first failing assertion (section 5) or the owner can paste the Actions log.
- No repo checkout / network in the sandbox; Node 22 + `node:sqlite` exist, so standalone modules run against real SQLite.
- Fetching `worker.mjs` via the tool truncates at 100,000 of 226,466 characters; later regions are inspected via code search fragments only.

## 1. Design (why no `worker.mjs` edit)
`worker.mjs` is 226 KB of long lines and the API can only replace whole files; retyping risks corrupting working Telegram/ranking code.
- `src/worker-entry.mjs` (now `main` in `wrangler.jsonc`) re-exports `worker.mjs`, replaces only `Radar` with a subclass that installs `src/read-guard.mjs` and gates two methods with the read governor.
- `read-guard.mjs` wraps one instance's `InfraBudget.exec/status`. Every rule matches ONE exact SQL string copied from `worker.mjs` HEAD; unmatched statements pass through, so a future edit of a string just disables that rule.
- Rollback: env `READ_GUARD=off`; or `wrangler.jsonc` `main` back to `src/worker.mjs`; or revert. Indexes are additive (`DROP INDEX IF EXISTS <name>`).

## 2. Implemented (code on branch)
| ID | Change | Executed tests |
|---|---|---|
| R1 | Stage-1 indexes (`cc_active_due`, `cc_archived_seen`, `alpha_baselines_step_at`; stage 2 `alpha_outcomes_at`; stage 3 events indexes, size-gated; env `READ_INDEX_STAGE`, default 1). Archived count cached 1 h. Stall probes ≤ every 5 min. Known-alpha-keys read replaced by in-memory set. 9 active-candidate SELECTs forced onto the partial index via `INDEXED BY` only when it exists. Retention deletes: hourly fallback only when their index is missing | local: read-plans (4), read-guard (9) |
| R2 | TTL cache (scaled ×1/×3/×6/×12 by governor level) for 4 telemetry aggregates that full-scan growing tables: `COUNT(*) FROM events` (5 min), `snapshots GROUP BY mint HAVING` (10 min), `alert_outbox GROUP BY status` (1 min), `alpha_outcomes GROUP BY minutes` incl. `json_extract` (5 min). `top10()` identity map restricted to active candidates (same lookups, fewer rows) | local: read-guard-ttl (4) |
| R3 | `read-governor.mjs` levels 60/75/85 % of projected core share (2.5 M), hysteresis, day reset; exposed as `infrastructure.readGovernor`. Enforcement: level ≥1 pauses `runOutcomeSampling` (`{ok:false,skipped:"read-governor"}`), level ≥2 also `runAutomatedAuditBatch` (`{audited:0,skipped:"read-governor"}`); market refresh, outbox, webhook, Telegram never gated | local: read-governor (4); enforcement test is in `worker-entry.test.mjs` (UNEXECUTED) |
| R4 | DML `rowsRead` added to `daySqlReads` (guard wrapper) | local (1) |
Local total: 21 tests pass (`node --test` on the 5 standalone files, against a simplified copy of `infra-budget.mjs`).

## 3. NOT done / unverified
- **CI failed on batch 1; cause unknown** (see section 0). Latest run on `5167064` was still pending at checkpoint time.
- Unexecuted: `test/worker-entry.test.mjs` (real `worker.mjs`), all guard tests against the REAL `infra-budget.mjs`, full suite, `wrangler deploy --dry-run`, production behavior.
- Status-builder rebuild frequency (`readSnapshot=null` after every maintenance pass, `maintenance.mjs` end) NOT changed: its TTL logic sits in the truncated part of `worker.mjs`; needs a real edit in an environment with a checkout. `tgInboxStats()` uses raw `ctx.storage.sql` (bypasses the budget wrapper, not countable/cacheable by the guard). Creator-history OR query (`json_extract`) and `events` mint lookups unchanged (stage-3 indexes exist but no rewrite is wired).
- Staleness introduced: events count ≤5 min, tracked-snapshots ≤10 min, outbox counts ≤1 min, outcome summary ≤5 min (×3/6/12 under read pressure), archived count ≤1 h.
- Not started: S1 scheduler clocks, S2 MARKET_SPLIT shadow parity, T1 Top 10 trace (needs live data), U1 mobile UI/UX, A1 Android/PWA, V1 production verification. These need `worker.mjs`/dashboard edits that cannot be done safely through whole-file API writes and cannot be tested without a checkout; do them in Claude Code/Codex/local with this branch.

## 4. Task board
| ID | Status | Next action |
|---|---|---|
| R1/R2/R3/R4 | code pushed, partly tested, **CI red on batch 1** | verifier: section 5; fix first failure |
| R2b | status-builder TTL + `tgInboxStats` + creator OR query | needs checkout (real `worker.mjs` edit) |
| S1, S2, T1 | pending | Guide §6–8, checkout required |
| U1, A1 | not started | Guide §9–10, checkout required |
| V1 | blocked | needs deploy approval + live `/api/events` JSON and Cloudflare rows_read/written (3 days) |

## 5. Verification-only handoff (Gemini / Google AI Studio / Claude Code / local)
Do not redesign or rewrite; verify, then report exact output. On the branch:
```
git fetch && git checkout claude/p0-read-amplification-and-pipeline && git pull
for f in src/*.mjs test/*.mjs; do node --check "$f"; done
node --test test/read-governor.test.mjs test/read-guard.test.mjs test/read-guard-ttl.test.mjs test/read-plans.test.mjs test/worker-entry.test.mjs
node --test test/*.test.mjs 2>&1 | grep -E "^(not ok|# (pass|fail))" 
npm run lint && npm run build
npx wrangler@4 deploy --dry-run --outdir /tmp/gemradar-bundle   # entry bundles; exports Radar, MarketCollector, default
```
Report: pass/fail counts and the first failing assertion verbatim with its stack. Fix only the failing test or the one-line cause; if a guard rule is wrong, disable that rule instead of widening the change.

## 6. Open blockers for owner
1. The failing step/assertion of the PR #12 `regression` job (paste log excerpt) or a verifier run of section 5.
2. A checkout-capable agent for the `worker.mjs`, dashboard, scheduler and Android work.
3. `/api/events` JSON + Cloudflare 3-day rows_read/written for calibration; approval before any merge/deploy.
