# GemRadar markets — isolated Bitget trial

The trial has its own Worker, hostname, SQLite Durable Object and configuration. Production still uses the multi-provider system. The trial never sends Telegram messages, places orders or publishes qualified rankings.

```mermaid
flowchart TD
  Cron[Two minute schedule] --> Guard{Enabled and due?}
  Guard -->|Yes| Discovery[Bitget historical coins]
  Discovery --> Mix[Deduplicate by network and contract]
  Mix --> Prices[Batch prices for up to 100 tokens]
  Prices --> Audit[Rotate up to 10 security checks]
  Audit --> Cache[Store bounded price history and risk flags]
  Cache --> API[Read only markets API]
  API --> UI[Network filter, search and price chart]
  Guard -->|No| Wait[Wait until next cycle]
```

## What users see

One market list, one network filter and one search box. Selecting a token opens its USD chart, observation time, holder count, risk status and full contract. The browser checks the shared snapshot every 30 seconds while visible. Sampling runs every two minutes when the provider is available. The chart keeps 60 observations per retained token and breaks the line across gaps. The timestamps show collection time. No synthetic candles or extrapolation. A token leaving the rotating trial set loses its trial history. Legacy history stays untouched.

## Trial limits and validation

The [network registry](https://web3.bitget.com/en/docs/authentication/supported-chains) describes market eligibility only. The scanner accepts 36 network codes from one global discovery page. It does not guarantee a sample from each network. Confirm [token endpoint](https://web3.bitget.com/en/docs/market/token) timestamp direction, pagination, chain identifiers, account access and field units with authenticated observations before rollout. Verify that changes to the discovery window and queue do not starve less active chains.

The isolated config defaults to off. Use the separate wrangler.bitget.jsonc config and dedicated secret bindings for BITGET_WEB3_API_KEY and BITGET_WEB3_API_SECRET. Never copy credentials into source or the browser. Confirm shared free allowance before activating BITGET_ONLY=true on the trial only. At three requests per successful two-minute cycle the theoretical daily volume is 2,160 calls in addition to production. Measure actual quota and storage use. Rollback by disabling BITGET_ONLY on the trial. No main Worker migration.

Check 401, 403, 429, missing rows, chain mismatches and old prices. Compare per-chain market coverage and audit responses over at least 30 minutes. No buy/sell certification follows from an audit. Integrating with the existing ranking engine requires verified ownership, exit simulations or supported quotes, social evidence, controls and all existing risk gates. Keep unverified rows out of Top 10. Defer any production switch until coverage, quota and ranking parity are demonstrated.
