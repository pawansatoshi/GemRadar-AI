# GemRadar Early Alpha v4 — Persistent Competitive Intelligence
## Owner execution mandate

Repository: https://github.com/pawansatoshi/GemRadar-AI
Production: https://gemradar-ai.vercel.app/?view=top10
Telegram: https://t.me/GemRadarPawanBot
Audited v3 baseline: 0b7603ec5f26d6d86a3a124d8ac1b306cf76518b

Act as a senior blockchain data architect, quantitative research engineer, defensive smart-contract risk analyst, full-stack engineer, SRE and mobile UX specialist. Continue the latest main branch; inspect intervening commits before editing. Preserve v3's four scores, security gates, historical lab, provider restrictions, data, credentials and existing functionality. Implement, test, deploy and verify; do not merely produce a plan. Use a feature branch and PR with atomic commits and regression checks.

## 1. Verified architectural defect and intended behavior

In audited v3, Worker top10() ranks recent events (bounded 60 unique Solana observations), recent EVM rows, and profile_discovery_rows filtered to market age <240 seconds. profileScan() also drops rows after 240 seconds. New feeds do not necessarily repeat existing leaders. recordAlpha() follows some historical DEX pairs at due horizons, but its samples do not maintain the competitive live research cohort. The rank function can select weak leaders because the live list lacks minimum four-score requirements. Existing hysteresis only holds effective rank score for differences <2; history often says "evidence may have expired or been outranked". These are structural findings, not proof of why any specific token disappeared.

Desired behavior: persistent existing leaders compete with fresh challengers. Newness alone is not a promotion. A stronger eligible candidate displaces a weaker candidate only after comparative research. Never keep stale or unsafe candidates in the active verified view merely to preserve continuity. Temporary provider failure must not erase a candidate or imply risk clearance. Never fill ten slots artificially.

## 2. Durable competitive candidate universe

Create a bounded persistent SQLite candidate registry keyed by canonical chain + exact mint/contract (case-sensitive Solana; normalized EVM). Store first observed, confirmed creation time if known, pool time separately, last seen, last successful research, source/venue, timestamped market and security observations, score versions, positive/adverse findings, last eligible state, refresh due time, retry status, prior rank, and last eligibility decision. Migrate safely without deleting old tables or resetting historical ledgers. Seed from existing verified/live candidates and existing observations without falsifying time or evidence. Deduplicate by exact chain+contract, not name.

Separate discovery from research refresh. Discovery adds/updates candidates, not the whole universe. Incumbent and challenger research queues refresh exact contracts and original pools, even when absent from latest profile feed. Prioritize existing ranked candidates, near-cutoff challengers, expiring evidence and due risk checks. Use fair round-robin scheduling, bounded queue, documented batch sizes (e.g. DEX Screener <=30 per supported request), independent provider freshness, adaptive cooldown and budget accounting. Keep backlog age, coverage and per-chain health visible. Configure retention e.g. active research cohort up to 7 days subject to budget, archive history >=30 days subject to free quotas. Do not imply all archived tokens are actively refreshed. Define caps and eviction policy with explicit reason; never evict protected ranked candidates without recording decision. No arbitrary URL fetching, no scraping restricted services, no proxying around rate limits. Reuse existing authenticated Helius and permitted public endpoints; no new paid credentials. Pool observations are not token creation proof. Maintain separate timestamp for every evidence category.

## 3. Candidate lifecycle and eligibility

Use explicit states: DISCOVERED, RESEARCH_PENDING, WATCHLIST_ELIGIBLE, ELITE_ELIGIBLE, REFRESH_PENDING, QUARANTINED, ARCHIVED. Distinguish lifecycle state from rank. A stale candidate must leave current eligible ranking, retain its last-known score/time and prior position in a clearly marked refresh-pending view, and receive scheduled bounded follow-up. Do not display stale price as live. Do not treat a failed HTTP request as evidence a token deteriorated. Keep adverse findings sticky until appropriate fresh positive evidence resolves that particular issue; never overwrite with unknown. Critical risk overrides scores immediately, including credible blocked exit, dangerous authority, severe concentration, comparable liquidity collapse or material provider risk. Reinstatement requires fresh matching evidence and explicit resolution record. Unknown is not safe. Never sign or execute transactions; use read-only quotes/simulations. No automatic trading.

Preserve strict v3 mandatory gates. Initial configurable heuristic qualification:
- Raw discovery/research queue: all observed candidates including incomplete evidence; not investment picks.
- Discovery Watchlist (unverified research, not a buy list): no known critical adverse evidence, fresh observed market, qualifying liquidity, at least one exact-contract social claim, Growth >=30, Entry >=30, Evidence Confidence >=40. No minimum security score here, but always show incomplete security and no verified label.
- Elite Top 10: Security >=85, Growth >=75, Entry >=75, Evidence Confidence >=85, all original strict gates, fresh appropriate exit evidence, independently corroborated utility/team/social identity. Never lower criteria just to populate slots. No artificial verification from self-claims. X blue tick is not identity proof. Missing team/badge review registry remains explicit; automate permitted evidence gathering where possible, not fake verification.
- Maintain separate early-entry priority (confirmed age 0–60 minutes; initial valuation research range $5k–$50k) versus broader persistent cohort. Expiry of early-stage window may change entry score or view eligibility, not erase the token. Audit whether v3's 24h gate makes older candidates ineligible in a particular view; keep this explicit. Never silently relax strict eligibility.

These thresholds are research heuristics, not empirically validated buy rules. Make configuration versioned, auditable, and adjustable by owner, with safe defaults. Keep historical score versions. Do not retroactively rewrite historical rankings.

## 4. Competitive ranking and stability

Recompute the four scores from fresh underlying evidence, not from discovery arrival time. Inspect v3 score coverage and weights; missing points are not proof of safety. Keep composite rank score transparent (v3 currently 45% growth, 35% entry, 10% security, 10% confidence); apply eligibility before sorting. Consider security-weight sensitivity and document any changes using historical comparisons; no unsupported claim of an optimal formula. Display composite rank score separately from legacy research evidence score. Include per-category points, source/time and missing reasons. Do not treat score as pump probability or statistical confidence.

Rank across persistent eligible cohorts, overall and by chain. Use exact numeric score and meaningful evidence tie-breaks; equivalent candidates share rank, not alphabetical contract order. Maintain incumbents and compare challengers on compatible fresh data. For near-boundary fluctuations, implement deterministic configurable hysteresis (e.g. challenger advantage >=3 points sustained over two genuinely fresh evaluations). Larger differences can trigger faster promotion; calibrate in shadow research, disclose policy. Never delay exclusion of stale/critical-risk candidates. A challenger must pass eligibility, not merely be newer. Separate ranking order from the refresh-pending list. Recompute on new evidence and scheduled cycles; avoid duplicate writes and infinite loops. Expose freshness and actual observed cycle intervals, not guaranteed realtime.

## 5. Decision ledger — explain every change

Persist structured decision events with policy version, exact identity, timestamp, old/new rank, old/new four scores and composite score, old/new price and liquidity if comparable, relevant source/timestamps, reason code and human explanation. Distinguish:
- NEW_ELIGIBLE / RESEARCH_RECOVERED
- OUTRANKED_BY_STRONGER_CANDIDATE (include challenger identity and comparable scores)
- SCORE_DETERIORATION / SCORE_IMPROVEMENT
- DATA_STALE / PROVIDER_UNAVAILABLE (not a risk verdict)
- BELOW_THRESHOLD / AGE_WINDOW_CHANGED
- CRITICAL_RISK / LIQUIDITY_COLLAPSE / RISK_RESOLVED
- ARCHIVED_CAPACITY / RETENTION_EXPIRED
Do not invent price changes across different pools or times. When cause cannot be established, record UNKNOWN with evidence gap. History must show unique contracts for duplicate names, and exact per-chain/overall transitions. Retain ledger bounded by documented quota. Integrate existing alert budget, owner authorization, dedup and pause controls; notify qualifying elite entries and material risk changes without spamming unverified new listings. Never recommend a trade solely on a ranking.

## 6. Historical outcome and research integrity

Extend v3 historical tracking (5m, 15m, 1h, 6h, 24h, 7d). Separate persistent live refresh from historical due queue. Continue bounded follow-up of removed and quarantined candidates for research, when provider permits. Track actual comparable source/pair observations, liquidity, sampled drawdown, risk changes, coverage and missing observations. Record baseline before outcomes; prevent look-ahead, survivorship bias, venue mismatch, duplicate baselines and training/test leakage. Preserve shadow-only strategy experiments; do not auto-promote unvalidated weights. Report chronological holdout and simple baselines with sample size and missingness. No claim of 201x probability; hypothetical valuation scenario only, with constant-supply, fees, slippage and exit-liquidity caveats. Do not block deployment on unmatured 7-day outcomes.

## 7. Mobile-first UI and Telegram

Keep existing functionality and languages; improve actual mobile UX. Tabs: Elite Top 10, Discovery Watchlist, Refresh Pending, Under Research/Rejected, History. Distinguish active eligible count, tracked universe, refresh backlog, quarantined and strict verified counts. Show current/previous rank, rank movement, new/recovered badge, four independent scores, actual composite rank score, token vs pool age, price and timestamp, valuation kind, liquidity, comparable chart/high/low, sellability status, social sources and badge status. Explain Why ranked / Why removed in concise cards with expandable evidence details. No misleading green safe labels or duplicate score clutter. Preserve expanded details across refresh. Direct exact-contract links and copy button. History timeline with reason, prior/new score and freshness labels. Provider health and cooldown indicators. Clearly label cached/stale observations; prevent old API response from being shown as new after failure. Test mobile and desktop rendered browser, not only static HTML. Telegram /alpha and /rank should expose the same eligibility policy and reasons; provide refresh-pending and history navigation; preserve existing bot commands and security boundaries.

## 8. Tests and acceptance

Implement deterministic tests for:
1. Existing stronger candidate remains when a weaker new candidate arrives and when discovery stops repeating it, provided its independently refreshed evidence remains eligible.
2. Stronger fresh eligible challenger replaces weaker incumbent according to stability policy; lower-scoring challenger cannot displace leader merely by newness.
3. Critical adverse evidence causes immediate exclusion even with high growth; adverse findings survive provider errors and restart.
4. Stale candidate is excluded from live/elite, retained and queued for refresh, restored only after valid fresh evidence; reason differentiates stale vs outranked.
5. Persistent chain+mint dedup, exact source/pair matching, duplicate names, identical-score ties, quotas, fair scheduler, cooldown, missing data, restart/migration and snapshot recovery.
6. No weak token can enter Elite; no forced filler; no synthetic records in production.
7. Real historical observations after removal; missing and venue mismatch outcomes; 7-day immature state.
8. Score composition and versioning, rank-change ledger, real reasons, alert dedup, paused mode, privacy, existing regressions.
9. Mobile browser layout, controls, stale UI, accessibility, desktop and Telegram detail consistency.
10. Actual provider health, bounded requests, budgets and release matching.

Use CI on PR; inspect final head and required checks before merge. Run pre-deployment checks, deploy production through existing workflows only if authorized and checks pass, then verify production-only behavior using real observations and authorized runtime telemetry. Do not weaken acceptance just to make CI green. If a critical regression cannot be safely fixed, roll back using existing approved deployment workflow without losing durable data. No paid services, no secret exposure, no provider restriction bypass, no wallet custody or transactions.

## 9. Delivery

Report exact commit and PR, CI results, production Cloudflare/Vercel releases, actual candidate registry counts by chain and state, real before/after rank decision samples with evidence, actual refresh of at least one incumbent absent from discovery if observed, current elite/watchlist counts, provider recovery status, historical tracking counts and missingness, Telegram and mobile/desktop verification. If a real challenger or adverse event has not occurred, distinguish deterministic test coverage from unobserved production behavior. Explicitly identify unresolved blockers and owner actions only when genuinely necessary. Preserve previous work; do not restart v3, invent results or claim successful runtime if unavailable.

Mission: a persistent competitive research engine where the strongest eligible fresh candidates retain their place until legitimately displaced, not a rotating latest-token feed. Execute now within available resources.
