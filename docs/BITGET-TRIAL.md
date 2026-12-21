# GemRadar markets — isolated Bitget trial

The trial has its own Worker, hostname, SQLite Durable Object and configuration. Production still uses the multi-provider system. The trial never sends Telegram messages, places orders or publishes qualified rankings.

```mermaid
flowchart TD
  Cron[Two minute schedule] --> Guard{Enabled and due?}
  Guard -->|Yes| Discovery[Refresh discovery every 10 min]
  Discovery --> Mix[Deduplicate by network and contract]
  Mix --> Prices[Batch prices for up to 100 tokens]
  Prices --> Audit[Rotate 10 checks every 10 min]
  Audit --> Cache[Store bounded price history and risk flags]
  Cache --> API[Read only markets API]
  API --> UI[Network filter, search and price chart]
  Guard -->|No| Wait[Wait until next cycle]
```

## What users see

All markets, Top 10 movers and locally saved tokens share one search box and network filter. Selecting a token opens its USD chart, observation time, holder count, risk status and full contract. The browser checks the shared snapshot near the next expected observation, every 30–120 seconds while visible. Sampling runs every two minutes when the provider is available. The chart keeps 60 observations per retained token and breaks the line across gaps. The timestamps show collection time. No synthetic candles or extrapolation. A token leaving the rotating trial set loses its trial history. Legacy history stays untouched.

## Trial limits and validation

The [network registry](https://web3.bitget.com/en/docs/authentication/supported-chains) describes market eligibility only. The scanner accepts 36 network codes from one global discovery page. It does not guarantee a sample from each network. Confirm [token endpoint](https://web3.bitget.com/en/docs/market/token) timestamp direction, pagination, chain identifiers, account access and field units with authenticated observations before rollout. Verify that changes to the discovery window and queue do not starve less active chains.

The isolated config defaults to off. Use the separate wrangler.bitget.jsonc config and dedicated secret bindings for BITGET_WEB3_API_KEY and BITGET_WEB3_API_SECRET. Never copy credentials into source or the browser. Confirm shared free allowance before activating BITGET_ONLY=true on the trial only. At default pace 720 price batches, 144 discovery pages and 144 audit batches total 1,008 upstream calls per UTC day in addition to production. BITGET_DAILY_CALLS is a trial ceiling, not an account entitlement. Smaller budgets stretch the schedule in two-minute increments. Zero pauses requests. Timeouts, failed calls and cooldowns can leave gaps. The cap counts attempted calls in saved cycles and does not cover crashes before persistence, provider billing weights or other applications sharing the key. Measure actual quota and storage use. Rollback by disabling BITGET_ONLY on the trial. No main Worker migration.

Check 401, 403, 429, missing rows, chain mismatches and old prices. Compare per-chain market coverage and audit responses over at least 30 minutes. No buy/sell certification follows from an audit. Integrating with the existing ranking engine requires verified ownership, exit simulations or supported quotes, social evidence, controls and all existing risk gates. Keep unverified rows out of Top 10. Defer any production switch until coverage, quota and ranking parity are demonstrated.


## What gets removed from the trial

No news fetch, wallet scripts, admin polling, full events feed, browser-side API credentials, per-token social lookups or external chart scripts. Market reads share a 30-second edge cache. Search, chart windows, favorites and network changes use the same in-memory snapshot. Favorites store only network and contract in browser storage. Entries appear as long as the rotating set still contains them.

The price leaderboard filters out stale rows and recorded warnings and compares samples 9–11 minutes apart. It shows up to ten positive changes, with no minimum count. New and unaudited listings may appear. The leaderboard is descriptive and cannot authorize alerts. Social links are unverified HTTPS claims. Reject credentials and restrict X and Telegram to their native hosts.
