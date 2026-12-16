# V5 delivery ledger — 2026-12-16

Evidence-driven, read-only release. "Implemented" means code exists and is integrated; live performance is separately measured. No paid AI, signing or trading.

| Mission area | Evidence / current boundary |
|---|---|
| Multi-chain discovery | Existing bounded PumpPortal/Helius and Gecko scans; fair scheduler; independent finalized V2 wrapped-native pair log backfill for BSC and ETH, bounded cursors, skipped blocks and 429 deferrals; no always-on stream or exhaustive coverage. |
| API reliability | Shared same-chain DEX cache, durable sliding request budgets, cooldown, exact timestamps, independent Jupiter exact-mint aggregate fallback; actual reduction and recovery require deployed telemetry. |
| Central decision | Research priority and discovery scheduler with exploration/overdue fairness. VOI remains a heuristic, not learned information gain. |
| Wallet intelligence | Bounded SOL buyer participation and prior token outcomes; separate fail-closed FIFO accounting for complete reconciled normalized trades. Full cost-basis acquisition is not implemented; no live realized wallet P&L claim. |
| Developer intelligence | Exact confirmed earlier launches in retained SOL sample, prior activity and holdings. No complete cross-chain developer identity or history. |
| Social/narrative | Mint-bound claim sources, conflicts and cross-token shared claims; community growth, sentiment and narrative inference unavailable. No unsupported identity labels. |
| Risk | Existing gates retained; adverse findings sticky; shadow decisions vetoed; missing evidence not safety. |
| OBF | Immutable initial comparable market/evidence snapshot; not necessarily token birth; incomplete features remain null. |
| ODL | Frozen versioned existing/challenger decisions, outcomes at 5m/15m/1h/6h/24h/7d, explicit missing observations and veto groups. |
| Predictive | Chronological purged shadow calibration with observed sample gates; no validated probability yet. No automatic promotion. |
| Paper | Delayed entry/exit mark research with cost, liquidity and fresh sell-evidence requirements. No execution; portfolio-level risk and fills unverified. |
| Ranking | Persistent candidate comparison and refresh-pending/rejected states, existing gates unchanged. |
| UI | Mobile-first top 10/gems/momentum, direct Research Lab/System Health, chain status, source latency, wallet/social evidence, paper and disagreement views. Rendered CI uses isolated fixtures, not production tokens. |
| Telegram | Existing notifications retained; no new delivery guarantee or live provider-recovery alert. |
| Competitor research | GMGN documents new token, wallet and developer analytics; Nansen documents realized/unrealized wallet P&L; Birdeye documents new-listing streams, paid-tier limits; DEX Screener and GeckoTerminal document pool APIs and quotas. No comparable live timing or accuracy benchmark collected. |
| Production | Previous v4.2 snapshot: SOL scan ok, BSC/ETH HTTP 429, 240 active, zero eligible, 5m outcomes 4/270 observed, 60m 0/177. V5 release requires final CI and matching authenticated native scheduler evidence. |

## Controlled baseline and external constraints
Production snapshot was read on 2026-12-16 around 17:48 UTC. It is not a v5 result. DEX and Gecko cooldowns were observed; root cause shared provider transport/quotas is not proven. Jupiter recent and audit succeeded, its quote returned 400. Cache replay test covers repeated same-chain full/subset batches in a synthetic workload; no claim of 50% reduction on live production.

Provider sources:
- https://docs.dexscreener.com/api/reference
- https://api.geckoterminal.com/docs/index.html
- https://developers.jup.ag/docs/tokens/token-information.md
- https://ethereum.publicnode.com/
- https://bsc.publicnode.com/
- https://docs.bnbchain.org/bnb-smart-chain/developers/json_rpc/json-rpc-endpoint/
- https://developers.uniswap.org/docs/protocols/v2/deployments
- https://docs.pancakeswap.finance/trade/trading-faq/swap-faq
- https://papi.gmgn.ai/ai
- https://academy.nansen.ai/en/articles/2132837-smart-money-101
- https://birdeye.so/data-api/blog/detail/solana-new-token-sniper-api-birdeye-data

## Acceptance gates
Latest head must pass full unit, syntax, mobile and desktop browser CI and Vercel build before merging an incremental engineering release. Production requires matching Worker and dashboard release and fresh persisted events; record actual source coverage separately. Do not promote models until adequate independent prospective evidence exists. Existing database retained. No claim of world's best, fastest or profitable until measured comparative evidence exists.
