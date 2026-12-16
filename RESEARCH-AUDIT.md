# GemRadar research upgrade — 2026-12-16

## Findings
- PumpPortal observations need exact on-chain instruction enrichment before curve or creator data is interpreted. Do not use names as identity.
- Solana getTokenLargestAccounts returns token accounts, not owners. DAS getTokenAccounts is paginated; report exact owner count only when distinct returned account balances reconcile to supply; indexing lag is possible. Exclude only documented curve owner, not guessed wallets. All percentages use total supply.
- Pump curves may use SOL, USDC or another token. Normalize raw decimals; only supported quote assets receive USD estimates. Implied supply value is not circulating market capitalization, real reserves are not virtual reserves, and marginal prices do not account for slippage.
- Helius standard RPC typically costs 1 credit, DAS 10, filtered scan 10 + 1 per 1,000 transactions. Reserve conservatively against a local 20,000-credit UTC-day ceiling, not a provider billing guarantee. A 31-day month at this ceiling implies 620,000 estimated credits. Other API users and provider changes are not tracked. No paid upgrades.
- Bounded sampling cannot guarantee complete discovery. Trade clustering, sniper and bundler detection, insider linkage, independent identity/working product verification, and trained predictive model remain open research. No verified utility alert until independent evidence exists. Momentum alerts remain preliminary.
- A 403 / Error 1010 in CI is an access restriction, not proof of scanner failure; use authorized Cloudflare observability and owner dashboard to verify. Do not circumvent it. Runtime acceptance still requires real ingested events and owner Telegram delivery.

## Sources
- https://github.com/pump-fun/pump-public-docs/blob/main/docs/PUMP_PROGRAM_README.md
- https://solana.com/developers/docs/rpc/http/gettokenlargestaccounts
- https://www.helius.dev/docs/api-reference/das/gettokenaccounts
- https://www.helius.dev/pricing
- https://www.helius.dev/blog/parsed-events-scan
- https://docs.dexscreener.com/api/reference
- https://developers.cloudflare.com/workers/observability/logs/workers-logs/
