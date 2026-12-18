# GemRadar V7.1 production observations

18 December 2026 UTC · [Portal](https://gemradar-ai.vercel.app/) · [Worker](https://gemradar-ai.pawansatoshi.workers.dev/health) · [Portal API](https://gemradar-ai.vercel.app/api/events)

## What changed

[PR 8](https://github.com/pawansatoshi/GemRadar-AI/pull/8) continued 3097588. The [first rollout](https://github.com/pawansatoshi/GemRadar-AI/actions/runs/50203016512) restored sampled observations while paced. The first two maintenance decisions were 439 seconds apart. The live list correctly stayed empty after all 27 observations expired. [PR 9](https://github.com/pawansatoshi/GemRadar-AI/pull/9) separated venue refresh from full discovery on the same alarm. [Regression](https://github.com/pawansatoshi/GemRadar-AI/actions/runs/50204656397) and [deployment](https://github.com/pawansatoshi/GemRadar-AI/actions/runs/50204835712) passed. The deployed Worker and portal API reported [3383727](https://github.com/pawansatoshi/GemRadar-AI/commit/3383727ead730e6d25681eae617ab5c24b10790f). Vercel reported production deployment dpl_5KyETyr4zybKRN1DfXVbrjKB9uS3 ready.

## Evidence

[Timestamped samples](samples.json) contain selected public API fields. Each sample records current observations separately from the last completed decision. The pre-release baseline uses the count of missing fresh observations reported by v6. SOL curve marks describe reserves. EVM estimates use provisional block data and a stablecoin reference. Neither measurement proves sellability, owner distribution, project quality or independent endorsement.

A full verification job remains due even when a price was updated. The 180-second limit is unchanged. Hard vetoes and critical unknowns still block ranking. Independent project reviews and verified KOL evidence were unavailable. The occasional refresh of a price does not count as a completed audit.

## Telegram

The private release check was accepted once. The delivery record at 01:42:08.602 was unchanged across both versions. The server requires the configured private chat, a matching response destination and a message ID. Human receipt and delivery of a genuine qualifying alert remain unverified.

The following is an illustrative excerpt from the server's Telegram formatter using the 01:54:32 production API sample. It was rendered locally and was never sent as an alert.

```text
GEMRADAR AI
Overall Top 10 • Evidence ranking

Network: All chains
Evaluated: 18/12/2026, 7:24:24 am IST
Tracked: 240 · Fresh market: 25
Live eligible: 0 · Strict verified: 0

VENUE COVERAGE
Solana: 24/236 fresh
BNB Chain: 0/1 fresh
Ethereum: 1/3 fresh · 1 provisional

NO QUALIFYING RESULTS
No token is being promoted without the required evidence.
```

## Limits and recovery

The local budget reserves 30,000 units for research and allows feed maintenance through 38,000, leaving 2,000 for commands and alarms. Units are conservative estimates. SQL counters exclude raw ledger writes and can include concurrent public reads. The Cloudflare account meter was unavailable. The samples do not establish day-long sustainability, investment performance or scientific improvement. No shadow scoring policy was promoted.

Continue measuring at provider recovery and across the UTC reset. Compare current fresh counts, last checkpoint, backlog, delivery state and provider cooldowns over 24 hours. Restore 092cbea for a cadence rollback or 7a76baf for the original baseline. Preserve the existing Radar storage and history in either case.

## Live portal screenshots

Captured with Chromium using the public production site at 01:57:24 UTC. Times on screen are IST. These are browser viewports. A physical Android or iOS device was not tested.

[Mobile home](prod-360.png) · [Mobile coverage](coverage-360.png) · [Mobile health](health-360.png) · [Desktop](prod-1440.png)

![GemRadar production chain observations and ranking explanations](coverage-360.png)

![GemRadar production desktop home](prod-1440.png)

[All three chains at 02:13 UTC on mobile](all-chains-mobile.png) · [Desktop](all-chains-desktop.png)

The all-chain captures at 02:13:55 show fresh venue measurements alongside stale or degraded discovery. These represent different jobs. The smaller passes update prices for known contracts. They cannot establish that a new launch was observed or that all required checks passed.

## Measured after the follow-up

From 01:54:24 through 02:15:59 UTC, the Worker completed nine consecutive maintenance decisions on 3383727. Each recorded ABSTAIN and an unchanged private receipt. Completion intervals ranged from 157 to 166 seconds. The two full discovery passes were 21 minutes 35 seconds apart. The seven smaller passes used 246 local units combined and reported 39 SQL rows written. The two full passes each used 104–110 local units. The last sample showed 15,554 local units spent, 40 of 20,000 local RPC credits, 9,703,424 database bytes, no ledger overrun and 591 archived candidates.

|Sample UTC|Fresh SOL|Provisional BNB|Provisional ETH|Missing current venue|Eligible|
|---|---:|---:|---:|---:|---:|
|01:54:32|24|0|1|215|0|
|01:57:24|24|0|1|215|0|
|02:00:06|24|0|0|216|0|
|02:02:49|24|0|1|215|0|
|02:05:35|0|0|1|239|0|
|02:08:18|24|0|1|215|0|
|02:10:58|24|0|1|215|0|
|02:13:41|24|1|1|214|0|
|02:16:21|23|1|1|215|0|

At 02:16:21, 234 candidates lacked complete holder evidence and six hit a risk veto. All 240 remained due for full verification. The last discovery pass recorded no new Solana launches and one Ethereum event. BNB discovery returned HTTP 400 although its reserve read succeeded. DEX Screener and GeckoTerminal returned HTTP 429 again after their cooldowns. Recorded retry windows reopened no earlier than 02:45:55 and 02:46:00 respectively. These are earliest allowed times, not guarantees of availability.
