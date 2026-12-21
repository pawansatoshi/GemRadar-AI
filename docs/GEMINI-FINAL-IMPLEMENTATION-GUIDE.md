# Gemini final implementation guide (GemRadar AI)

Read order: this file, `docs/ENGINEERING-CHECKPOINT.md`, `CLAUDE-FINAL-ENGINEERING-MISSION.md`, then `git log -5` and the current HEAD of every file you touch. Resume at the **first task in the checkpoint board that is not done**. Never redo completed work: verify it with the stated command, then continue. After each verified change update the checkpoint (what, commit SHA, command, result).

## Non-negotiable rules
1. Budget ₹0, no plan upgrade, no new paid service, no trading, token launch, mass broadcast or secret exposure.
2. Work on a branch, open a PR, run `node --test test/*.test.mjs` before every commit. Never push untested code to `main` (deploy workflow triggers on `src/**`, `test/**`, `wrangler.jsonc`). Docs-only commits do not deploy.
3. Deployment, feature-flag activation (`MARKET_SPLIT`, `READ_INDEX_STAGE>1`) and policy changes need explicit owner approval.
4. Never weaken security gates (mint/freeze authority, honeypot/sell simulation, holder/insider/sniper/bundler limits, adverse-evidence latching). Never force ten ranked tokens, fabricate data, or treat social claims as verification. Field TTLs: market ≤240 s, sellability ≤15 min, security ≤6 h; adverse evidence invalidates immediately.
5. Distinguish measured vs inferred in every report. No fake measurements.
6. If HEAD moved since base `bce5898`, `git apply --check` the patch; if it fails, redo the edit by hand using the "before/after" below, do not force.

## R1 — Apply patch 0001 (code and tests exist)
Files: `src/read-optimizations.mjs`, `test/read-plans.test.mjs`, `patches/0001-read-amplification-worker.patch` (steps in checkpoint §3).
Expected: `node --test test/read-plans.test.mjs` → pass 4, fail 0. Full suite must stay green.
Failure modes: (a) name collision `RQ`/`ensureReadIndexes` → rename import; (b) a test mocks `ctx.storage.sql` without `sqlite_master` → give the mock `exec("SELECT 1 FROM sqlite_master…")` returning `[]`; (c) the constructor runs `ensureReadIndexes` before `this.sql=this.infra` on purpose (DDL must bypass the budget guard, which rejects unclassified statements).
Write cost (one time, rows written): stage 1 ≈ 240+1,200+≈4,500; stage 2 ≈ rows in `alpha_outcomes` (≤27k); stage 3 ≈ rows in `events` × 3 indexes. Ongoing overhead: `cc_active_due` +1 row per candidate update that changes `due` (estimate ≤ a few thousand/day), archived/event indexes only on archive/create. Check `daySqlRowsWritten` before and after one day; keep total writes ≤ 40% of 100,000.
Invariants: result sets identical (test proves); archived counts may be up to 1 h stale (cached) — label as such in UI.

## R2 — Remaining read paths (not patched yet)
Anchors are line numbers in HEAD `bce5898` `src/worker.mjs`; re-locate by the SQL text.
1. Status builder `/api/events` (≈L2365–2410): cached 15 s but `this.readSnapshot=null` is set after every maintenance pass (maintenance.mjs end) and several writes, so it rebuilds constantly. Algorithm: keep `readSnapshot` and add `snapshotVersion` (increment only when ranked output, coverage or schedule actually changes: compare the existing ETag source). Rebuild at most every 30 s unless version changed. Never call providers or run aggregates in the poll path.
2. Aggregates to move off the poll path (compute at most hourly in `alarm`, store small JSON in `state`, read from memory):
   - `SELECT COUNT(*) FROM events` (L1771, L2365) → `MAX(rowid)-MIN(rowid)+1` approximation or hourly cache.
   - `SELECT mint,COUNT(*) FROM snapshots GROUP BY mint HAVING COUNT(*)>=2 ORDER BY MAX(at) LIMIT 20` (L2383) → hourly cache, or add index `snapshots(at)` and query the last 450 rows only.
   - `alphaOutcomeSummary` GROUP BY `alpha_outcomes` with `json_extract` (L927) → maintain counters in `state` incremented where outcomes are inserted (`INSERT OR IGNORE` result `rowsWritten>0`), reset by retention.
   - `SELECT status,COUNT(*) FROM tg_inbox GROUP BY status` (L2044), `alert_outbox GROUP BY status` (L2392) → covered by existing status indexes but still O(n); cache 60 s.
3. `top10()` (≈L770): `SELECT … FROM token_identities` has no WHERE/LIMIT → restrict with `WHERE k IN (SELECT k FROM competitive_candidates WHERE state!='ARCHIVED')` or cache the id map in memory with a `identityVersion` bumped on identity writes. Memoize `top10()` per `(candidateVersion, marksSeq, floor(now/30s))`; call sites: end of `maintain()`, `runOutcomeSampling`, status builder.
4. Creator history (L1446) `WHERE kind='create' AND (json_extract creator=? OR json_extract onChainCurve.creator=?)` → after stage-3 indexes, rewrite as `SELECT payload FROM events WHERE kind='create' AND json_extract(payload,'$.creator')=? UNION ALL SELECT payload FROM events WHERE kind='create' AND json_extract(payload,'$.onChainCurve.creator')=? ORDER BY observed DESC LIMIT n` (verify with EXPLAIN QUERY PLAN; keep an in-memory 10-min cache per creator).
5. `lab_observations ORDER BY at DESC LIMIT 2500` (L1141) runs hourly and uses `lab_at` (fine). `alpha_baselines JOIN alpha_outcomes … LIMIT 2500` (L896) hourly: acceptable; verify plan.
6. Add a plan test for every new query: copy the pattern in `test/read-plans.test.mjs` (assert index name in `EXPLAIN QUERY PLAN`, assert identical results).

## R3 — Read governor
Contract: `ReadGovernor` inside `InfraBudget` (file `src/infra-budget.mjs`).
- State persisted in the existing ledger row (no new writes beyond the checkpoint): `dayRowsRead` (exists). Account-wide share: core cap 2.5M, collector DO cap 0.5M (report its `dayRowsRead` in the signed delta), 2.0M reserved for other workloads/headroom (5,000,000 platform limit; account metric is authoritative).
- Levels by fraction of 5M (projected = used / dayFraction, floor dayFraction at 0.08): L0 <60%; L1 ≥60%: pause outcome sampling and hourly aggregates, status TTL 60 s; L2 ≥75%: pause research/audit batches, serve Telegram and public reads from memory snapshots only; L3 ≥85%: essential only (market ingestion batch, alert outbox, webhook inbox, one snapshot rebuild per 5 min).
- API: `allowRead(workload, estimatedRows)` returns false when `workload` is optional and the level forbids it; interactive and essential workloads are never blocked, only degraded to cached data. Emit one state change per level transition (not per call) and expose `readGovernor:{level,used,projected,since}` in `/api/events` and System Health.
- Tests: inject clock and ledger; assert transitions at 60/75/85%, that essential paths still run at L3, that restart (new instance) restores level from the ledger, and day rollover resets at 00:00 UTC. Hard platform limits cannot be bypassed; at 100% Cloudflare rejects requests.

## R4 — Count DML reads (unverified snippet)
In `InfraBudget.exec`, after `const written=cursor.rowsWritten;` add:
`if(Number.isSafeInteger(cursor.rowsRead)){this.rowsRead=(this.rowsRead??0)+cursor.rowsRead;this.dayRowsRead+=cursor.rowsRead;}`
Test with a fake cursor `{rowsRead:5,rowsWritten:1}` → `status().daySqlReads` increases by 5 on INSERT/UPDATE/DELETE. Also reconcile: `dayRowsWritten*2` double counts (documented billing already includes index rows); change multiplier only after comparing `daySqlRowsWritten` with the Cloudflare dashboard for a full UTC day, never raise caps blindly.

## S1 — Scheduler (pending; re-read HEAD first)
Known from base `f758627` (verify unchanged): market refresh runs 1 of 5 paced alarms (`paced_step_cursor`), `coveragePace` min delay 125 s growing to ~295 s (venue) / ~970 s (full) as budget drains, `maintain()` 120 s guard. Target: priority refresh 90–120 s, TTL 240 s unchanged.
Algorithm: persist `due:{market,discovery,security,research,ranking,outcomes,maintenance,delivery}` (absolute ms) in one `state` row, written only when a clock fires. Alarm = `min(due)` (single `setAlarm`). Each fire: take lease `(owner, epoch++)`, run only clocks with `due<=now` in priority order market → delivery → discovery → security → ranking → research → outcomes → maintenance with per-clock deadline (market ≤8 s, ≤12 subrequests; whole alarm ≤30 subrequests, Workers Free limit is 50), then `due[c]=now+interval[c]` (never `due[c]+=interval` after a long outage: skip missed intervals, run once, no catch-up storm). Fencing: ignore a result whose epoch ≠ current. Market refresh must not depend on the research budget; it has its own row cap (≤6 rows/pass). Fair chain allocation: Bitget batch ≤100 with ≥20 per chain then tier score. Providers: shared cooldown with Retry-After, half-open probe (1 request) after cooldown, no evasion.
Tests: injected clock; restart mid-alarm; overdue 1 h → exactly one catch-up per clock; lease contention; chain fairness; no overlap.

## S2 — MARKET_SPLIT shadow parity
Verify (do not enable): signed deltas HMAC with monotonic `seq` and replay rejection; shadow mode performs no duplicate provider fetches or writes in core; parity = same mint set, price within provider tolerance, `checkedAt` ≤ 240 s, for ≥24 h; migration tag present in `wrangler.jsonc`; rollback = flag off. Activation needs owner approval and evidence table in the checkpoint.

## T1 — Top 10 / research trace (needs live data)
Procedure per chain, 5 sampled tokens (one per state): export `competitive_candidates.payload` via the admin export, then evaluate each stage and record **missing / pending / verified / rejected** with evidence age and next action: discovery → identity → social (`socialProfile`) → market (`liveMarket.checkedAt`) → security (`thirdPartyRisk`, `evmContractAudit`) → sellability → audit → ranking reason codes.
Known defects to re-verify at HEAD (from base `f758627` audit): `researchPriority()` returns `NO_SOCIAL` (no deep research, 60 min market recheck) using `socialProfile(e)` of the stored payload, while `priorityBatch()` parses the raw `payload` and ignores `providerSocial` held in `coverage_v71.marks` → fix by computing priority from the `applyMark`-merged candidate and by persisting first-seen social claims into the payload with one batched write; Bitget claims are labelled "Jupiter token metadata" in `social.mjs` → relabel "Bitget token metadata"; `tierSummary()` uses global `hotFresh` per chain; `item.chain??chain` at the Bitget hit maps in `worker.mjs` (~L434, ~L668) must be `item.network??item.chain??chain`. Option B (approved): public Top 10 = autonomous research-qualified with mandatory risk gates; Elite Gems additionally need independent review (`REVIEWED_PROJECTS` empty today); Momentum defined separately with the same risk gates. Remove obsolete "independent review" warning text from the public path. Acceptance: negative controls (adverse flag, expired TTL, social-only, missing sell evidence) never rank; fewer than ten is valid.

## U1 — Mobile UI/UX
Audit with real flows (390×844 and 1280×800). Plan: single compact header and bottom nav (New, Top 10, Elite, Momentum, Watchlist), token card ≤ 96 px tall with price, change, liquidity, risk badge, evidence age; remove repeated hero/stat blocks; diagnostics under System Health; honest freshness line ("last market ingestion HH:MM:SS, next check HH:MM"); pending/error/empty states with reason codes; clickable verified links only; 7-language key parity test (all keys present in all locales); lazy-load advanced views; keyed DOM updates (no full rebuild per poll); poll via `/api/snapshot` ETag/304, pause when hidden. Measure LCP/INP/CLS with Lighthouse on mobile emulation; targets LCP ≤2.5 s, INP ≤200 ms, CLS ≤0.1 (report measured values only). Existing admin auth, news, brand assets, token hub, disclosures must remain.

## A1 — Android readiness (no publishing now)
Decision: PWA first (manifest, service worker with last-known snapshot clearly marked stale, install prompt), then Trusted Web Activity or Capacitor wrapper only if push/deep links need it; native rewrite not justified for a read-mostly dashboard on free tier. Work: versioned public API `/api/v1/snapshot` with JSON schema + typed client (`src/client/`), deep links `/token/{chain}/{mint}`, notification opt-in via Telegram (no new backend), no secrets in the app, privacy page, permissions minimal. Future costs to disclose: Google Play developer fee (one-time) if published; signing key custody by owner. Tests: Lighthouse PWA audit, offline load, schema contract test.

## Acceptance protocol (before launch readiness)
Report real before/after rows per operation (use `daySqlReads`, `daySqlRowsWritten`, Cloudflare dashboard), per-chain freshness, provider calls and 429s, research progression, eligibility reasons, Telegram p50/p95 (cached replies <3 s) from `tg_inbox` timings, public API latency, web vitals. Production ≥30 min then 24–48 h stable. Avoid load tests near quota.

## Gemini paste prompt
"Continue the GemRadar AI mission. Read `docs/ENGINEERING-CHECKPOINT.md` and `docs/GEMINI-FINAL-IMPLEMENTATION-GUIDE.md` on the repo, then `git log -5` and current HEAD. Resume at the first task on the checkpoint board that is not done. Do not redo completed work; re-verify it with the listed command. Work on branch `claude/p0-read-amplification-and-pipeline`, run `node --test test/*.test.mjs` before each commit, open a PR, never push untested code to main, never deploy or enable flags without owner approval, keep ₹0 budget and all security gates. Update the checkpoint after every verified change."

## G14 · resume after PR #12

The historical instructions above predate the merged pipeline. Do not reapply the handoff patch. See [integration status](UNIFIED-EXECUTION-STATUS.md) for the reconciled export. Use the published Netlify theme and the single offline handler in src/client. Check the draft PR regression run before any further changes.

G15 replaces the public build source with web/ on the existing Vercel project. Use the current deployment notes in UNIFIED-EXECUTION-STATUS.md. Do not restore polling of full events, external charts, news requests, wallet scripts, public diagnostics or separate social requests.

G16 · Use the G16 section of UNIFIED-EXECUTION-STATUS for the verified schema, bounded market refresh, test evidence and rollback. Preserve wallet-free access and the existing production targets.

G16d · 9a63800. See G16d status for live evidence, the signed chart admission change and coverage pacing. Protect alarm headroom. Continue from fix/bitget-evidence.

### G17 · Product utility
Explore reads one shared snapshot independently of GRADAR. Device cache is for dated observations only. Revalidate before trusting decisions. Open an inspector to check automatic 15m OHLCV and change intervals to check cache and backoff. Distinguish sampled prices from candles. Compare same-source, same-venue observations for hourly trends. Keep unfinished Early Watchlist candidates out of qualified lists and Telegram rankings. The 20 priority, 15 newest and 15 rotating targets apply to available candidates. Never manufacture evidence to fill them.
