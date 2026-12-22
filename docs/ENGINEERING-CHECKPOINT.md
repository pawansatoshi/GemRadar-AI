# GemRadar engineering handoff · PR #12 · 21 December 2026

## Checkpoint 13 · Final multichain recovery branch · 22 December 2026

Branch `freebuff/final-multichain-recovery`. Commits `b786b2a` (durable split clocks, 3-minute market heartbeat, alarm lease), `21a91e2` (independent chart admission cap and per-token cooldown, 7-day OHLCV aggregation, Base observation support, warning wording, Gems/Momentum semantics, feed ETag/pagination) and `fe937a1` (priority Explore split, compact lower-priority list, collapsed risk archive, chart table/fullscreen/7d, Telegram cohort alignment). Local `npm run lint`, `npm test` (383/383) and `npm run build` pass. Cloud browser checks with 249 real production market rows passed at 360, 390, 768, 1024 and 1440 px with no overflow or page errors; chart table/fullscreen/7d and compact pagination passed with mocked OHLCV. Local Playwright binary cannot launch due to missing OS libraries; CI must run Chromium/Firefox/WebKit product checks. Production remains on `f5417f4` and candles still return deferred because no deployment was approved. Next: push, open PR, verify CI, then request separate deploy approval. Rollback: revert `fe937a1`, `21a91e2`, `b786b2a`. No merge, deploy or flag change.

## Checkpoint 12

Run 50704744103 passed all Chromium and Firefox sizes plus six WebKit sizes, then timed out opening the inspector at 844×390. Keep the action column visible during horizontal scroll and reserve layout space. Test the table action explicitly and require the inspector to open.

SQLite tests now cover a cumulative daily estimate for staged index builds across restarts, duplicate-safe creator lookups with both indexes, and dashboard read reuse. A 20-token fixture issued 20 history queries on first load, zero additional queries on an immediate rebuild and 20 after 61 seconds. These are local query counts. Cloudflare billed reads remain unverified. A fresh alarm is read when serving the public snapshot.

## Checkpoint 11

Local Node 24 lint, 324 tests, dashboard build and service worker syntax passed. GitHub run 50663173847 passed 11 Chromium sizes before the 2560px dossier selector matched both the card chart and the inspector. Scoped all dossier chart controls to the inspector, preserving assertions. Check the newest run for Chromium, Firefox and WebKit before proceeding.

The Android web foundation includes the existing manifest, install control, deep links, a typed public snapshot reader and schema, privacy information and an offline screen. Offline storage is restricted to a dated coverage count, never cached rankings or API responses. Device installation, Lighthouse and independent TypeScript compilation remain unverified.

## Next verification

1. Keep this branch as the sole writer. Run npm run lint, npm test, npm run build and scripts/verify-alpha-browser.mjs in all three engines. Inspect the actual failed step before editing.
2. Before any release, verify the Worker bundle, index migration headroom and resource accounting against Cloudflare. Check the priority-only schedule under real loads and trace representative candidates across all chains. Full independent task clocks, production status and creator read costs, mobile performance and language parity remain open.
3. No merge, deployment or flag activation without owner approval. Shadow transport is not provider parity. Require 24 hours of parity before considering collector activation. Verify live freshness for 30 minutes and stability for 24–48 hours. No production recovery claim.

## Checkpoint 10 · bounded recovery and collector isolation
BNB and Ethereum persist gaps before cursor advance. One extra ten-block request per progressing scan can recover a prior range. Failed scans leave it queued. Audit selection now merges market marks. Shadow uses the existing batch, signs a redacted transport probe and records delivery metadata only in the collector. No independent 24h parity data. Live delta ingestion requires explicit on mode. Browser run 50662839427 reached System Health. The test must open the Advanced Diagnostics disclosure before checking the matrix. All prior assertions retained.

## Checkpoint 9 · priority cadence and browser flow
Run 50662461473 passed 320px, then the BNB filter locator targeted a button instead of the existing tab. Verify actual tab selection and add a compact snapshot browser case. In paced and recovery modes a protected Bitget-only alarm can run between heavy passes. Projected 40 units per extra tick, six guarded write attempts maximum, 105–120 seconds only when affordable. Telegram inbox metrics use metered SQL with 15s cache. No production evidence yet.

## Checkpoint 8 · Option B
Run 50662101343 passed navigation and timed out waiting for the heading. Snapshot returned HTML, parse failed and prevented events fallback. Fixed fallback. Strict competitiveRank now builds a separate public list, with the earliest mandatory expiry, and the dashboard consumes it. Targeted tests passed. Awaiting browser verification.

## Checkpoint 7 · PR #12 · Codex
Run 50659185776 timed out at goto line 105. Dynamic artwork, thumbnail and loading handlers now detach before a fallback. Local shell tests passed. GitHub CI must verify the full browser flow. Next inspect snapshot expiry, Option B rendering and paced refresh. No merge, deployment or flag change.

## Historical notes through checkpoint 6 (superseded above)

Checkpoint 6 — 2026-12-20. Branch `claude/p0-read-amplification-and-pipeline`, draft PR #12. Commits: batch 1 `676ae5f`, batch 2 `5167064`, browser fix part 1 `3a7d83a`, browser fix part 2 `4a1210e`. Owner authorized pushing to this branch before full local tests. **Nothing merges to `main` or deploys without green CI + verifier run + owner approval** (deploy workflows run only on push to `main`; Vercel builds only `main`).
Companion: `docs/GEMINI-FINAL-IMPLEMENTATION-GUIDE.md`. Newest decisions in these two files govern; safety rules never relax.

## 0. Environment limits (verified)
- GitHub read/write from the Claude chat session works, except `.github/workflows/*` (403). Claude cannot read Actions logs, only check-run conclusions. Owner-verified log for run 50600486904 (batch 2): all unit tests passed; only `scripts/verify-alpha-browser.mjs:99` failed (`page.goto` 30 s timeout waiting for `load`). The run on `3a7d83a`/`94af2ff` (run 50658517821) also ended `failure` after ~1m50s, i.e. same symptom; the log was not read by Claude.
- No repo checkout/network in the sandbox; Node 22, `node:sqlite` and Playwright Chromium are available, so modules and browser behavior were executed locally. `get_file_contents` truncates large files at 100,000 chars (worker.mjs 226 KB, dashboard.mjs 195 KB): the second half of both was not readable.

## 1. Browser navigation timeout — TWO independent root causes, both reproduced in real Chromium
`page.goto` waits for the window `load` event. Anything that keeps a subresource pending keeps it open.
1. **Blocking third-party head resources.** `src/dashboard.mjs` `<head>` has `<script src="https://telegram.org/js/telegram-web-app.js">` (parser-blocking) and the Google Fonts `<link rel="stylesheet">`. If those hosts are slow/filtered/unreachable the page never finishes loading (also a real user-facing defect: Vercel serves `dist/index.html` built from the same `page`). Repro with those hosts blackholed: raw head → `Timeout 8000ms exceeded`; with the shell → loaded in 42 ms.
2. **Infinite image-fallback loop (found after CI still failed on 3a7d83a).** The brand `<img>` tags use `onerror="this.src='/favicon.svg'"` (and webp→png). The verifier's tiny server answers HTML (200) for every non-API path, so the fallback also fails to decode; `onerror` fires again and re-assigns `src` forever. Repro: 1,450–1,600 asset requests in 8 s and `goto` timeout, even with the third-party fix and no network involved; this started with the brand commit that added those images (Dec 19), which explains why PR #7 (Dec 17) was green. With single-shot handlers: loaded in 64–84 ms with 4–7 asset requests. Production is not looping only because the real assets exist; a missing asset would loop there too.
**Fix (no test disabled, timeout unchanged, no assertion weakened).**
- `src/dashboard-shell.mjs` `nonBlockingShell(page)`: (a) Telegram SDK loaded synchronously only for Mini App launches (`tgWebApp*` launch params or `window.TelegramWebviewProxy`), skipped elsewhere; (b) Google Fonts requested after the window `load` event; (c) every `onerror="this.src=…"` becomes `onerror="this.onerror=null;this.src=…"` (same fallback chain, terminates). `assertNonBlocking()` fails closed on any load-blocking external script/stylesheet/`@import` in `<head>` or any looping fallback.
- `scripts/build-dashboard.mjs` writes `assertNonBlocking(nonBlockingShell(page))` (deployed page == verified page).
- `scripts/verify-alpha-browser.mjs`: verifies the shell output and blackholes every non-local request (route that never answers), so CI egress no longer matters; all existing assertions unchanged.
- `test/dashboard-shell.test.mjs` (7 tests; executed locally 7/7 against a stub containing the real head and img lines, loader run in a `vm` sandbox).
- `dashboard.mjs` is not edited (API cannot patch it); the existing `provider-adapters.test.mjs` assertion on the raw page still holds.
**Executed locally:** shell tests 7/7; build script; Chromium repros (`repro*.mjs`, not committed). **Not executed locally:** full `verify-alpha-browser.mjs` and the shell tests against the real 195 KB page (needs the real repo) — CI decides. If CI still fails, the next suspects are in the unreadable second half of `dashboard.mjs` (e.g. other pending subresources or startup `fetch`/`img` handlers); request the log line.
**Trade-offs:** Chrome's document.write intervention may skip the SDK on 2G inside a Mini App; fonts swap in after load; server.mjs/Worker preview still serves the raw page.

## 2. Read-amplification work (R1–R4)
Implemented via `src/worker-entry.mjs` (wrangler `main`) + `read-guard.mjs` + `read-governor.mjs` + `read-optimizations.mjs`; `worker.mjs` untouched. R1 stage-1 indexes, hourly archived count, 5-min stall probes, known-alpha-keys cache, 9 partial-index rewrites; R2 TTL-cached telemetry aggregates and active-only identity lookup; R3 governor 60/75/85 % with outcome/audit gating; R4 DML rowsRead accounting. All unit tests (existing + new) passed in owner-verified CI for batch 2. Rollback: env `READ_GUARD=off` or `main` back to `src/worker.mjs`. Still open in R2: status-builder rebuild frequency, `tgInboxStats()` (raw storage), creator-history OR query — need a real `worker.mjs` edit with a checkout.

## G14 · integration/netlify-pr12-reconciled
Base and main d0c5e93. Next task is to reconcile the verified Gemini dashboard, reports, tests and PWA with PR #12 while keeping the existing worker and safety gates.

G14 changes cover src/{dashboard,professional-report}.mjs, server.mjs, vercel.json, brand-assets/manifest.webmanifest, scripts/verify-alpha-browser.mjs, test/{dashboard,v10-netlify-and-pwa}.test.mjs and docs/{ENGINEERING-CHECKPOINT,GEMINI-FINAL-IMPLEMENTATION-GUIDE,NETLIFY-RECOVERY,UNIFIED-EXECUTION-STATUS}.md. See the unified status for verification and rollback. No production action.

## G15 · Netlify and Bitget
Start from 85839aa. Validate live evidence, port the published shell and integrate bounded PR #13 discovery without replacing existing data or alert gates.

G15a · src/bitget-scanner.mjs reuses PR #13 registry and link validation. The watchdog adds at most one scheduled call per five minutes and pauses at the read/write gates. src/markets.mjs projects a public feed from the existing cohort and separate observation-only rows, wired in src/worker.mjs. src/gradar-token.mjs retains observed same-mint and same-pool points. test/bitget-scanner.test.mjs and full Node 24 tests passed 341/341. scripts/check-bitget.mjs probes two read-only endpoints using existing credentials. Next verify live limits and Netlify client. Disable additional discovery with BITGET_DISCOVERY=off. No release yet.

G15b · integration/netlify-bitget from 85839aa. Reuse cc10dd6 and e41d2f7. web/index.html, web/assets/{base.css,app.css,app.js}, web/owner/{index.html,owner.js}, scripts/{build-dashboard,verify-product}.mjs, server.mjs, src/client/privacy.html, vercel.json and the regression workflow implement the Vercel client. src/{worker,maintenance,markets,bitget-budget,bitget-scanner}.mjs and test/{worker-entry,bitget-scanner}.test.mjs implement shared pacing, snapshots, social evidence and expiry. The authenticated coverage workflow is now manual. See docs/UNIFIED-EXECUTION-STATUS.md for evidence, operations and rollback. Next verify CI and production. Never use the Netlify demo data or parallel trial infrastructure.

G15b local verification passed lint, 347/347 individual tests, 60/60 test files and the production build. Compared phone and desktop screenshots with both Netlify references using archived observations. Check the PR workflow for the final cross-browser results.

G16 · release/p0 from ddffe12. Compare PR #17 and 573b251 with main. Baseline 16:01 UTC ledger 33122/40000, 12973 measured rows and research exhausted. First verify signed FullInfo and Kline field coverage in scripts/probe-bitget.mjs through .github/workflows/bitget-coverage.yml. No raw responses or credentials.
Local npm run lint, npm test (60 files) and npm run build passed. Run the manual workflow on this branch. Rollback via revert.

G16b · Base ddffe12, probe 4954095. scripts/verify-runtime.py, src/{bitget-scanner,dashboard,gradar-token,infra-budget,maintenance,markets,provider-adapters,worker}.mjs, web/assets/app.{js,css}, test/{bitget-scanner,branding-token,infra-budget}.test.mjs and the status/guide updated. Local npm run lint, npm test (60 files), npm run build, node --test --test-isolation=none test/*.test.mjs (362/362) passed. CI and runtime checks next. Revert G16 changes to roll back. Leave the active ledger intact.

G16c · Baseline correction on 72a9a55. Count case-sensitive Website, X and Telegram keys. 12 distinct assets had links. No code changes. Prior verification still applies.

G16d · 9a63800 live follow-up. Normalize Bitget holder fractions before applying percentage thresholds. Preserve historical records, avoid scaling native percentage-point values or normalizing the same field twice.
G16d · src/{bitget-budget,infra-budget,maintenance,markets,provider-adapters,worker}.mjs and test/{bitget-scanner,infra-budget}.test.mjs. Local node --test --test-isolation=none test/*.test.mjs passed 365/365, npm run lint, npm test (60 files) and npm run build passed. See status for deferred chart and budget findings. Verify CI then the deployed inspector. Revert this follow-up to roll back without modifying the ledger.

G16e · f818971 follow-up in src/bitget-budget.mjs and test/bitget-scanner.test.mjs. Run 50843496078 confirmed 696 local charges including forfeited reservations. Isolated recovery now reserves one request instead of eight. No credits reset. Local lint, 366/366 individual tests, 60 test files and build passed. Verify the PR head, then runtime. Roll back with a revert.

G17 · 788fbac. Verify cold Explore and token pages, retain genuine cached histories, recover scheduled investigations and expose reasons without changing qualification rules.

G17 implementation · src/{maintenance,markets,provider-adapters,research-window,worker}.mjs, web/{index.html,assets/app.js,assets/app.css}, scripts/verify-product.mjs and test/product-utility.test.mjs. 369 individual tests passed, lint, all 61 test files and build passed. Chromium checked 360, 390, 768, 1024 and 1440. Widened phone price column after screenshot review. Next verify CI, release SHA, automatic bars, cold and cached Explore, then the natural UTC ledger rollover. To roll back revert G17 and restore Vercel dpl_B3ageW7AxbxgbYcpdRTnW5yC4hkE. Preserve leases, subscribers, history and accounting.

G18 · Owner-approved production mission (docs/FINAL_PRODUCTION_EXECUTION.md). Base PR #21 head d7eb981; branch `freebuff/final-multichain-recovery`; task ID `G18-production-evidence`. Commits: `86a8cb8` (browser archive test uses textContent because content-visibility hides offscreen innerText; probe logs sanitized FullInfo fields), `4931b7e` (Bitget FullInfo security evidence separates confirmed material findings from advisory warnings; maps real holders/dev shares and security fields into ranking input; Solana authority control no longer requires a pump event; queue audit TTL uses 4 min market TTL). Files: src/{provider-adapters,maintenance,ranking,early-alpha,bitget-scanner,worker,markets}.mjs, scripts/{verify-product,probe-bitget}.mjs, test/bitget-scanner.test.mjs, docs work in progress. Local `npm run lint` 0, `node --test test/*.test.mjs` 384/384, `npm run build` 0. Next: verify CI run on 4931b7e, merge PR #21 into main, deploy Worker/Vercel, test production APIs/charts/browser/freshness. Rollback: revert G18 merge commit or `git revert 4931b7e 86a8cb8` and redeploy f5417f4. Do not alter historical ledger rows.
