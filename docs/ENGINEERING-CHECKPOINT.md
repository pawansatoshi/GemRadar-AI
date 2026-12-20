# Engineering checkpoint (Claude lead engineer) — update after every verified change

Checkpoint 5 — 2026-12-20. Branch `claude/p0-read-amplification-and-pipeline`, draft PR #12. Commits: batch 1 `676ae5f`, batch 2 `5167064`, browser-timeout fix `3a7d83a`. Owner authorized pushing to this branch before full local tests. **Nothing merges to `main` or deploys without green CI + verifier run + owner approval** (deploy workflows run only on push to `main`; Vercel builds only `main`).
Companion: `docs/GEMINI-FINAL-IMPLEMENTATION-GUIDE.md`. Newest decisions in these two files govern; safety rules never relax.

## 0. Environment limits (verified)
- GitHub read/write from the Claude chat session works, except `.github/workflows/*` (403). Actions logs are not readable by Claude; the owner supplied the verified failure for run 50600486904: all unit tests passed (batch 1 + 2), only `scripts/verify-alpha-browser.mjs:99` failed with `page.goto: Timeout 30000ms exceeded` on `http://127.0.0.1:<port>/` (waiting for `load`).
- No repo checkout/network in the sandbox; Node 22, `node:sqlite` and Playwright Chromium (`/opt/pw-browsers`) are available, so modules and browser behavior were executed locally against real engines. `get_file_contents` truncates at 100,000 of 226,466 (worker.mjs) / 195,543 (dashboard.mjs) chars; the second half of those files was not readable.

## 1. Browser navigation timeout — root cause and fix (commit 3a7d83a)
**Root cause (reproduced, not assumed).** `src/dashboard.mjs` `<head>` loads two third-party resources that gate the window `load` event and first render:
1. `<script src="https://telegram.org/js/telegram-web-app.js">` (parser-blocking; only needed inside a Telegram Mini App)
2. `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?...">` (render-blocking; cosmetic)
The verifier's local server only serves local content; `page.goto` waits for `load`, so when either host is slow/filtered/unreachable (CI egress, or users in regions that block telegram.org / Google Fonts) the page never finishes loading. Reproduction in real Chromium with those two hosts blackholed: raw head → `Timeout 8000ms exceeded`, pending requests exactly those two URLs; with the fix → loaded in 42 ms, no pending external requests. Production is affected too: Vercel serves `dist/index.html` built from the same `page` (`scripts/build-dashboard.mjs`), so users on blocked/slow networks saw a blank or stalled dashboard.
**Fix (nothing disabled, no timeout change, no assertion weakened).**
- `src/dashboard-shell.mjs` `nonBlockingShell(page)`: removes both blocking tags; injects a tiny loader that (a) loads the Telegram SDK synchronously ONLY for Mini App launches (`tgWebApp*` launch params in the hash/search, or `window.TelegramWebviewProxy`) — same behavior as before for those users; (b) requests Google Fonts after the window `load` event (`display=swap` already in the URL, CSS has system-font fallbacks). `assertNonBlocking()` fails closed if a load-blocking external script/stylesheet/`@import` is ever added to `<head>`.
- `scripts/build-dashboard.mjs` now writes `assertNonBlocking(nonBlockingShell(page))`, so the deployed page equals the verified page.
- `scripts/verify-alpha-browser.mjs`: verifies the shell output, and now **blackholes every non-local request** (route handler that never answers) so `goto` succeeds only if no third party gates `load`; result no longer depends on CI egress. All existing assertions are unchanged. (Only changed lines: imports, `const html=...`, the `p.route(...)` line.)
- `test/dashboard-shell.test.mjs` (6 tests): no blocking resources after the shell, idempotence, rest of document untouched, loader executed in a `vm` sandbox (no SDK outside Telegram, fonts only after `load`, SDK still written for hash launch params / webview proxy).
- `dashboard.mjs` itself is NOT edited (API cannot patch a 195 KB file); the existing `provider-adapters.test.mjs` assertion on the raw page (`telegram-web-app.js` present) still holds.
**Executed locally:** shell tests 6/6 against a stub with the real head lines; build script run; Chromium reproduction above. **Not executed locally:** the full `verify-alpha-browser.mjs` (needs real `competitive-alpha.mjs`/dashboard body) and the shell tests against the real 195 KB `page` — CI decides.
**Known trade-offs:** Chrome may skip a `document.write` SDK on 2G inside a Mini App (then the page runs as standalone, as it does today when the SDK is unavailable); fonts swap in after load (minor layout shift). The Worker/`server.mjs` preview route still serves the raw page (production dashboard is the Vercel build; not changed).

## 2. Read-amplification work (R1–R4), unchanged by this fix
Implemented via `src/worker-entry.mjs` (wrangler `main`) + `read-guard.mjs` + `read-governor.mjs` + `read-optimizations.mjs`; `worker.mjs` untouched. R1 stage-1 indexes, hourly archived count, 5-min stall probes, known-alpha-keys cache, 9 partial-index rewrites; R2 TTL-cached telemetry aggregates and active-only identity lookup; R3 governor levels 60/75/85 % with outcome/audit gating; R4 DML rowsRead accounting. CI result for batch 2: **all unit tests (existing + new) and syntax checks passed** (owner-verified); rollback: env `READ_GUARD=off` or `main` back to `src/worker.mjs`. Details of rules/staleness are in git history of this file (checkpoints 3–4) and the source comments.
Still open inside R2: status-builder rebuild frequency (code in the unreadable half of `worker.mjs`), `tgInboxStats()` (raw storage, bypasses the wrapper), creator-history OR query. These need a real `worker.mjs` edit with a checkout.

## 3. Remaining mission tasks — honest status
| ID | Status | Why / next |
|---|---|---|
| S1 scheduler clocks, S2 MARKET_SPLIT shadow parity | NOT started | require edits inside `worker.mjs`/`collector.mjs` scheduler code that the API cannot patch safely (whole-file rewrite of a 226 KB file) and cannot be tested without the real repo checkout; do in Claude Code/Codex/local (Guide §6–7) |
| T1 Top 10 trace per chain (Option B) | NOT started | needs live `/api/events` data and the unreadable parts of `worker.mjs` |
| U1 mobile UI/UX | first-load performance defect fixed (section 1); further UI work needs edits in `dashboard.mjs` (195 KB) | do with a checkout; no layout changes were made |
| A1 Android readiness | NOT started | feasible additive plan (needs a checkout to test): audit `brand-assets/manifest.webmanifest` (name, start_url, 192/512 icons, `display`), add a network-first/no-`/api` service worker registered post-load via the shell, then a TWA wrapper later (₹0). Not implemented because an untested service worker can serve stale rankings |
| V1 production verification | blocked | needs deploy approval and live data |

## 4. Verification-only handoff (Gemini / Google AI Studio / Claude Code / local)
Do not redesign or rewrite; verify, then report exact output. On the branch:
```
git fetch && git checkout claude/p0-read-amplification-and-pipeline && git pull
npm run lint && npm test && npm run build
node scripts/verify-alpha-browser.mjs              # needs: npm i playwright && npx playwright install chromium (BROWSER=firefox|webkit also)
grep -c "telegram-web-app" dist/index.html          # expect 1 (inside the conditional loader only)
grep -c "<link[^>]*fonts.googleapis" dist/index.html # expect 0
npx wrangler@4 deploy --dry-run --outdir /tmp/gemradar-bundle
```
Also open `dist/index.html` in a browser with the network blocked: it must reach `load` immediately. Report pass/fail counts and the first failing assertion verbatim.

## 5. Open blockers for owner
1. CI result of commit `3a7d83a` on PR #12 (browser verification). If it fails, paste the new log line.
2. A checkout-capable agent for S1, S2, T1, U1, A1 and the remaining R2 edits in `worker.mjs`/`dashboard.mjs`.
3. `/api/events` JSON + Cloudflare 3-day rows_read/written for calibration; approval before any merge/deploy.
