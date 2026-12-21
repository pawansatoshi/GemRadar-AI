# GemRadar engineering handoff · PR #12 · 21 December 2026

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

## BG1 — base d0c5e93
Implement isolated Bitget-only scanner and mobile price history without switching production or migrating existing tables.
BG1 branch feat/bitget-simple. Separate wrangler.bitget.jsonc, src/bitget-scanner.mjs, src/bitget-trial.mjs, src/simple-page.mjs, test/bitget-trial.test.mjs and docs/BITGET-TRIAL.md. Lint, 335 Node tests and build passed. Chromium fixture smoke passed 360/412/1280 px. No authenticated trial or production cutover. Next validate quota and discovery ordering in isolation. Rollback by keeping trial flag off.

## BG2 — base 26b379b
Reduce upstream and browser reads, expose social links and observed movers, validate mobile and desktop.
BG2 changes in src/bitget-scanner.mjs, src/bitget-trial.mjs, src/simple-page.mjs, wrangler.bitget.jsonc, test/bitget-trial.test.mjs and docs/BITGET-TRIAL.md. Local npm run lint, npm test (337/337), npm run build and Wrangler 4.50 dry run passed. Chromium checks with fixtures and archived observations at 320, 360, 412, 768 and 1280 px passed. UTC day simulation used 1,008 calls. No live account quota, security coverage or 24h uptime verified. Production unchanged. Keep flag disabled pending shared quota validation. Next check production key allowance before trial.

## BG3 — base ca50a1c
Rebuild project link visibility and brand presentation on the isolated trial.
BG3 updated src/simple-page.mjs, src/bitget-scanner.mjs and test/bitget-trial.test.mjs. Branded explorer distinguishes reported URLs, empty fields, unavailable metadata and excluded links. The local offline preview reconstructed links only from matching Bitget source records by chain and contract. Local npm run lint, 338/338 tests, npm run build and trial Wrangler dry run passed. Chromium 320, 360, 412, 768 and 1280 px passed with snapshot and fixtures. No ownership or reachability verification. Production unchanged. Rollback to ca50a1c in the isolated trial if needed. Next verify live Bitget coverage before rollout.

## BG4 — PR 13 base 0f2c7f6 (local tree c1cdf03)
Next: harden trial risk retention and field coverage, integrate a mobile market board into the original dashboard using shared snapshots. No production switch.
Scanner phase: src/bitget-scanner.mjs, src/simple-page.mjs, test/bitget-trial.test.mjs. Targeted 10/10 passed including UTC simulation and 401/403. Revert this commit to undo. Next original UI and shared snapshot. No live trial.
