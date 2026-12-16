# GemRadar AI — implementation mission

Build and deploy a genuinely read-only, independently operating Solana discovery service and responsive dashboard. Do not claim a deployment or live signal until validated end to end.

## Owner constraints
Android-friendly administration; free-tier-first; no paid AI, VPS, GPU, wallet signing or automatic trading. Secrets in server-side platform secret stores only. Never expose Telegram or RPC keys. Do not purchase paid services without owner permission.

## Phase 1: discovery and persistence
- Subscribe once to PumpPortal free subscribeNewToken and subscribeMigration events; never enable paid trade subscriptions. Validate schemas against captured real events; use exact mint and signatures, source/received timestamps, chain finality, reconnect backoff and heartbeat.
- Persist idempotently by event identity, preserve original detection price when actually available, track migration state and gap recovery using incremental Solana RPC queries. Bound all requests by provider budgets; implement cursors, backpressure, quota telemetry and stale-data flags.
- Evaluate Cloudflare Worker/D1 or SQLite Durable Object deployment with measured free quota consumption. Outbound WebSocket uptime is not guaranteed under free quotas. If necessary use bounded minute polling with durable cursors and show coverage limitations. Use Vercel for dashboard only; no fake production data.

## Phase 2: research engines
- Genesis: new mint, ideally 0–60 min, $1K–$25K indicative market cap, both meme and utility; report incomplete evidence as preliminary.
- Momentum: $5K–$150K indicative cap; assess time-window changes in unique independent buyers, buy/sell volume, net flow, holders, reserves and migration. Detect concentration, linked-wallet activity and potential wash trading; never infer risk metrics from name or ticker.
- Migration: track pool creation and post-migration liquidity; distinguish bonding curve reserves from DEX liquidity.
- Utility: $3K–$100K indicative cap; corroborate mint-linked official X, Telegram, website, working product, token utility and team background. Only use verified label when supporting evidence is available.
- Smart Money: public wallet history, realized returns adjusted for transfers and fees, sample size, risk and concentration. No promise of profit.
- Common security screening: prefer top 10 below 20% excluding identified protocol accounts, developer and insider below 5%, sniper below 5%, bundler below 10%, disabled mint/freeze authorities, no material manipulation flags. Missing metrics are unknown, never zero. Clearly distinguish estimates and independently corroborated data.
- Treat scores as research rankings, not buy instructions or probability of profit. Separate data confidence from opportunity and risk; store reasons and timestamped sources.

## Phase 3: Telegram and dashboard
- Telegram owner-only alert destination, Hindi/Hinglish; escaped content, mint, observed launch time IST, detection latency, price, cap, volume, reserves/liquidity, holders, risk fields, links and evidence age. Alert stages: preliminary, verified utility, material momentum change, migration and risk deterioration. Suppress duplicate/no-result notifications. Rate limits, retry/backoff and durable delivery state; handle ambiguous delivery without claiming exactly-once guarantees.
- Responsive dashboard: live state, data freshness, strategy tabs, token detail, evidence, historical alerts, uptime, quota and coverage; authenticated pause/resume and test alert. Public views never expose keys or owner controls.
- Telegram bot setup via BotFather, server secret TELEGRAM_BOT_TOKEN, destination TELEGRAM_CHAT_ID; RPC credential server-side only. Never ask owner to paste credentials into a chat or public repository.

## Phase 4: outcome research
Record observations at detection, 1m/5m/15m/1h/6h/24h subject to quota and coverage. Include failed tokens, liquidity/slippage, fees and survivorship bias. Evaluate precision, false positives, alert latency and drawdowns with chronological train/test split. Version score weights; require out-of-sample evidence before promoting changes.

## Acceptance tests
- Deterministic fixtures for create/migrate, invalid payloads, duplicates, reconnect, restart and missing fields.
- Independent chain checks for sample mints and actual price units; never fabricate market metrics.
- Test verified-utility gate with missing and contradictory evidence; no false verified alerts.
- Test Telegram delivery with owner credentials, retry and failure recovery; no secret leakage.
- Test Android viewport, authentication and pause/resume.
- Run CI, demonstrate actual fresh events and one owner-authorized test notification; record observed latency and free-tier consumption. Document all remaining blockers. Keep prototype and deployed state explicitly distinct.

## Delivery
Work on a feature branch, open a PR with tests and deployment instructions. Do not merge or activate services requiring credentials before checks pass. Supply owner with direct setup links and minimal Android steps. No trading, no paid upgrades.
