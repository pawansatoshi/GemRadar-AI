# GemRadar V7.1 release checkpoint

Draft [PR 8](https://github.com/pawansatoshi/GemRadar-AI/pull/8) from main 7a76baf. Mission a1dc8d7. Hold production. Main deploys automatically. No schema, binding, namespace, subscription or scoring weight migration. No trading, signing, new provider, paid resource or public broadcast.

## Read-only production evidence · 17 Dec 2026 UTC

At 07:21 the Worker /health and /api/events and Vercel homepage returned 200. Vercel reported READY for dpl_73jou4LyNURAZ5ooRtb2CVk9VkvT. Worker and Vercel SHA was 7a76baf9f9918ac406e98c864116fd05c25030af. At 07:34 the [portal API](https://gemradar-ai.vercel.app/api/events) still returned 200 on that build. Both samples had 0 live, 0 strict and 240 missing fresh market observations. No V7 production comparison exists.

|Chain|Last reported UTC|State|Age at 07:34|Active|
|---|---|---|---|---|
|SOL|02:01:58|Partial PumpPortal sample|5h32m|238|
|BNB|01:35:06|HTTP 429|5h59m|0|
|ETH|01:04:53|HTTP 429|6h29m|2|

Registry backlog 240 of 240, oldest due 01:58:11, archived 585. Separate research queue 628. Last ranking cycle 02:01:58. Telegram poll 02:01:42, last reply 01:56:48 with 13s lag. No live send test. Exact comparable outcomes observed at 5m, 15m, 1h and 6h were 4/323, 1/323, 0/323 and 0/300. No 24h or 7d denominators. Insufficient for performance or calibration claims.

The local ledger reported 29,952 of 30,000 research units and recovery-only until 18 Dec 00:00 UTC. Total local ceiling 40,000. These are conservative estimates. Account usage and actual cause of provider throttling are unknown. A timestamp on a rendered response cannot establish a fresh scan. Independent project reviews are empty by design. Even full refresh cannot establish strict eligibility without authentic, current project evidence.

## Changes and evidence matrix

|Mission|Implementation and evidence|Remaining gate|
|---|---|---|
|0–2 · P0|464889d reuses f38ff7a. 4678048 and ca5cab7 update infra-budget, Worker, public-provider and core. SQL reservations precede writes. A successful idle checkpoint charges itself and releases only known unused units. Crashes retain the last lease. Clock reversal and invalid ledger days fail closed. SQLite restart, UTC, watchdog and interrupted delivery tests.|Measure actual Cloudflare rows, bytes, CPU, alarms, latency and account headroom over 24h. Validate provider recovery on deployed Worker.|
|3–5 · P0|Existing chain adapters and strict gates retained. Exact venue and aggregate fallback stored separately in refresh. Watch leads cannot enter strict views. Provider JSON bounded to 2 MiB. Existing adverse evidence and historical ranks retained. No verified KOL evidence. No attribution database or private tracking.|Real SOL, BNB and ETH fresh evidence, complete contract review and independent verification remain unavailable. Further reorg, quote identity and linked-wallet coverage review needed.|
|6–7 · P1|5996b85 and 9f54ef5 update dashboard, professional-report, notifications, Worker and browser tests. Both clients read server views. SQLite mocks cover durable claims, unknown sends, 429, chain/type controls and quiet windows. Screenshots below.|Physical Brave and Safari, assistive technology, field vitals, authenticated delivery, localized copy review and end-to-end outage recovery pending.|
|8, 11 · P1|core.mjs and competitive-alpha use versioned scheduling, decision, cohort, view and shadow evaluation skills with existing evidence, outcome and paper modules. Core and notification tests cover missing holders, vetoes, contradictory prices, capped responses, concurrent dispatch, restart and all-empty API.|Registry covers core functions only. Full capability audit, longitudinal drift validation, independent holdouts, prospective latency and resource benchmark, and reviewed promotion outstanding.|
|9–10 · P0|PR regression and local build. No deployment or release approval claimed.|Keep draft until release gates pass.|

## Operating notes

Use Top 10 for strict research, Gems for the first hour, Momentum for positive five-minute change increasing versus the previous comparable window. Queue shows incomplete and rejected research. Refresh Pending and History retain prior evidence. Personal watchlists remain separate. Refresh only reads the API. Telegram uses /top10, /best, /sol, /bnb, /eth, /gems, /momentum, /health and /settings. Examples for the authorized owner include `/settings chains solana ethereum`, `/settings types risk entry removal movement discovery`, `/settings quiet 22 7` (UTC), `/settings quiet off`, `/settings digest on`. Digest is opt-in at the first permitted quiet-free ranking cycle after noon UTC, bounded to retained history. An attempted or ambiguous delivery is never automatically replayed. Confirmed errors can lose a notification. No exactly-once guarantee.

Alarm coordinates work. Cron repairs missing alarms. Daily admission remains global. Reserve 128 units per lease, eight estimated units per row before settlement, at most 128 command units per maintenance poll. Public coordinator admits up to 14 normal or 8 reduced provider dispatches within 45s. This excludes other RPC, Telegram and socket work. Refresh rotates due chains and checkpoints a cursor before I/O. An interrupted task can defer that chain one turn. The 25% concurrent aggregate deviation rule only withholds a rank. No aggregate price can settle exact-pool outcomes. Shadow strata report descriptive Wilson intervals for comparable observations above a 2% paper cost assumption. Missing labels, overlapping windows and selection bias preclude inference about future returns.

## Verification and rollback

Node 24.22.3 local baseline 161 passing tests. Final local suite 181 passed, zero skipped. Run `node --test test/*.test.mjs`, `node --check` on each source, test and script module and `node scripts/build-dashboard.mjs`. No package manifest, standalone lint or typecheck target. With Playwright 1.51.1 and system Chromium run `CHROMIUM_PATH=/usr/bin/chromium node scripts/verify-alpha-browser.mjs`. The isolated social-only replay in test/core.test.mjs gave v6 ten watch leads, v6 strict zero, V7.1 live zero. This demonstrates presentation and abstention, not improved market detection.

Synthetic UI captures [360](docs/v71/360.png), [390](docs/v71/390.png), [tablet](docs/v71/768.png), [desktop](docs/v71/1440.png). Browser fixtures never enter the Worker build.

Next P0 task is a reviewed canary with account telemetry and existing bindings. Compare pre/post UTC days for scan ages, queue fairness, cost and fresh exact coverage. Verify /health, /api/events, deployment SHAs, alert cooldowns and command lag. Hold if account evidence is inaccessible, strict vetoes escape, or stale ranks appear. P2 work includes verified voluntary wallet provenance with expiration and removal procedures if reliable public evidence becomes available. Until then omit labels. For rollback restore both prior releases at 7a76baf, preserve the Radar namespace, ledger and history, and verify all three feeds and Telegram before resuming alerts. No production rollback needed for this branch.
