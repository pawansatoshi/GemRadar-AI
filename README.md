# GemRadar AI

Read-only Solana token discovery, risk research and Telegram intelligence by Pawansatoshi.

**Status:** development scaffold; not deployed, no live alerts yet. No wallet keys or automatic trading.

## Goals
- Detect Pump.fun creation and migration events independently of hourly ChatGPT tasks.
- Separate Genesis, Momentum, Migration, Utility and Smart Money research tracks.
- Maintain a persistent event ledger, source timestamps, risk evidence, alert deduplication and outcome tracking.
- Mobile-first dashboard and Telegram notifications in Hindi/Hinglish.
- Free-tier-first, no paid AI, VPS or GPU. Continuous operation is a target, not a guarantee.

## Architecture
PumpPortal free creation/migration WebSocket -> validated event ingest -> durable storage -> quota-aware read-only RPC enrichment -> risk and momentum evaluation -> Telegram delivery outbox -> mobile dashboard.

Official provider documentation:
- https://pumpportal.fun/data-api/real-time/
- https://pumpportal.fun/fees/
- https://www.helius.dev/pricing
- https://developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle/
- https://core.telegram.org/bots/api

Paid trading streams must remain disabled. Long-lived outbound sockets may exhaust free hosting quotas; evaluate a minute-based incremental polling fallback with durable cursors, and report detection latency honestly. Never represent missing metrics as zero or unknown tokens as verified.

See [implementation mission](IMPLEMENTATION.md) for acceptance criteria.
