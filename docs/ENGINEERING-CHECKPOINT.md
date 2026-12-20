## Checkpoint 10 · bounded recovery and collector isolation
BNB and Ethereum persist gaps before cursor advance. One extra ten-block request per progressing scan can recover a prior range. Failed scans leave it queued. Audit selection now merges market marks. Shadow uses the existing batch, signs a redacted transport probe and records delivery metadata only in the collector. No independent 24h parity data. Live delta ingestion requires explicit on mode. Browser run 50662839427 reached System Health. The test must open the Advanced Diagnostics disclosure before checking the matrix. All prior assertions retained.

## Checkpoint 9 · priority cadence and browser flow
Run 50662461473 passed 320px, then the BNB filter locator targeted a button instead of the existing tab. Verify actual tab selection and add a compact snapshot browser case. In paced and recovery modes a protected Bitget-only alarm can run between heavy passes. Projected 40 units per extra tick, six guarded write attempts maximum, 105–120 seconds only when affordable. Telegram inbox metrics use metered SQL with 15s cache. No production evidence yet.

## Checkpoint 8 · Option B
Run 50662101343 passed navigation and timed out waiting for the heading. Snapshot returned HTML, parse failed and prevented events fallback. Fixed fallback. Strict competitiveRank now builds a separate public list, with the earliest mandatory expiry, and the dashboard consumes it. Targeted tests passed. Awaiting browser verification.

## Checkpoint 7 · PR #12 · Codex
Run 50659185776 timed out at goto line 105. Dynamic artwork, thumbnail and loading handlers now detach before a fallback. Local shell tests passed. GitHub CI must verify the full browser flow. Next inspect snapshot expiry, Option B rendering and paced refresh. No merge, deployment or flag change.

# Engineering checkpoint (Claude lead engineer) — update after every verified change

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

## 3. Remaining mission tasks — honest status
| ID | Status | Why / next |
|---|---|---|
| S1 scheduler clocks, S2 MARKET_SPLIT shadow parity | NOT started | need edits inside `worker.mjs`/`collector.mjs` (API cannot patch a 226 KB file; no test environment); do in Claude Code/Codex/local (Guide §6–7) |
| T1 Top 10 trace per chain (Option B) | NOT started | needs live `/api/events` data and the unreadable parts of `worker.mjs` |
| U1 mobile UI/UX | load-time defects fixed (section 1); layout work needs `dashboard.mjs` edits | with a checkout |
| A1 Android readiness | NOT started | plan: audit `brand-assets/manifest.webmanifest` (start_url, 192/512 icons, display), network-first/no-`/api` service worker registered post-load via the shell, TWA wrapper later (₹0); not implemented because an untested service worker can serve stale rankings |
| V1 production verification | blocked | needs deploy approval and live data |

## 4. Verification-only handoff (Gemini / Google AI Studio / Claude Code / local)
Do not redesign or rewrite; verify, then report exact output. On the branch:
```
git fetch && git checkout claude/p0-read-amplification-and-pipeline && git pull
npm run lint && npm test && npm run build
node scripts/verify-alpha-browser.mjs              # needs: npm i playwright && npx playwright install chromium (BROWSER=firefox|webkit also)
grep -c "telegram-web-app" dist/index.html          # expect 1 (inside the conditional loader only)
grep -c "<link[^>]*fonts.googleapis" dist/index.html # expect 0
grep -c 'onerror="this.src=' dist/index.html         # expect 0
npx wrangler@4 deploy --dry-run --outdir /tmp/gemradar-bundle
```
Also open `dist/index.html` with the network blocked: it must reach `load` immediately. Report pass/fail counts and the first failing assertion verbatim.

## 5. Open blockers for owner
1. CI result of `4a1210e` on PR #12; if it fails, paste the failing log line (Claude cannot read logs).
2. A checkout-capable agent for S1, S2, T1, U1, A1 and the remaining R2 edits in `worker.mjs`/`dashboard.mjs`.
3. `/api/events` JSON + Cloudflare 3-day rows_read/written for calibration; approval before any merge/deploy.
