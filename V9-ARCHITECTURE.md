# GemRadar AI V9 — Hybrid Intelligence & Recovery Architecture

## 1. System Topology
```
[Client / Browser / Telegram Mini App]
   ├── Vercel / Static Bundle (dist/index.html) ──> [Cloudflare Worker / RadarAgent DO]
   └── Telegram Webhook (POST /api/telegram/webhook) ──┘
                                                       │
        ┌──────────────────────────────────────────────┼───────────────────────────────────────┐
        ▼                                              ▼                                       ▼
 [Provider Adapters]                      [Hybrid Intelligence Core]                   [DO SQLite Storage]
  • Helius (Solana RPC)                    • 12 Autonomous Skills                       • state, alerts
  • Alchemy (ETH/BSC 10-blk, SOL v1)       • Welford Online Z-Score Anomaly             • competitive_candidates
  • GoPlus (SHA-1 OAuth2 Security)         • Beta-Binomial Posterior + 95% CI           • alpha_baselines / outcomes
  • Bitget Web3 (HMAC-SHA256 / Failover)   • Walk-Forward Brier Gate + Rollback         • competitive_decisions
  • DEX Screener / GeckoTerminal / Jupiter • Bounded Recovery Planner                   • evm_pools, curve_samples
                                                       │
                                          [Optional AI Gateway (OFF)]
                                           (AI_GATEWAY_ENABLED=false)
```

## 2. Production Root-Cause Fixes Implemented in V9
1. **Alchemy EVM `eth_getLogs` HTTP 400 (`src/evm-events.mjs`)**:
   - Alchemy free tier restricts `eth_getLogs` block ranges to 10 blocks max per call.
   - `chunkScanRange()` enforces `alchemyMaxChunk = 10` (`alchemyMaxChunks = 2`) whenever `isAlchemy === true` and propagates `httpStatus` cleanly.
2. **Alchemy Solana `"Transaction version (1) is not supported"` (`src/provider-adapters.mjs`, `src/worker.mjs`)**:
   - `solanaRpc()` retries `getTransaction` once with `maxSupportedTransactionVersion: 1` when `-32015` occurs.
   - `isTxVersionError()` classifies unsupported tx-version RPC messages as `txVersionUnsupported: true` with `authState: "authenticated"` so valid API credentials are never marked degraded or cooled down.
3. **GoPlus Health Visibility & Token Retry (`src/provider-adapters.mjs`, `src/maintenance.mjs`)**:
   - Added cached OAuth2 token eviction + one automatic retry on payload `code 4012` / `401`.
   - Added a bounded 1-token authenticated GoPlus check during full maintenance cycles (`!venueOnly && !PREVIEW_MODE`) so GoPlus health updates even while DO writes are in `paced` mode.
   - `buildProviderMatrix()` aggregates multi-chain `alchemy-*` and `goplus-*` sub-states cleanly into `chainStates`.
4. **DO SQLite Write Starvation (`src/worker.mjs`, `src/maintenance.mjs`)**:
   - `dispatchProvider()` debounces `adaptive_budget_*` and `provider_last_request_*` SQLite state writes in memory (flushing on cooldown or `>= 60s` interval) instead of burning write budget on every single RPC request.
   - `applyMark()` retains rolling 1h comparable `sampleHistory` (last 4 marks) inside `coverage_v71` without extra DB table writes.
   - `top10()` populates `stageTelemetry.marketFetched`, `stageTelemetry.securityChecked`, and `stageTelemetry.deepStarted`.
5. **Telegram Webhook Latency (`src/worker.mjs`, `.github/workflows/telegram-setup.yml`)**:
   - Added `mode: "webhook"` (`default: "webhook"`) and `worker_url` inputs to `.github/workflows/telegram-setup.yml` registering `POST /api/telegram/webhook` with `grwh_<sha256>` secret verification.
   - Enforced `2s` webhook callback answer timeout and `60s` cached `/check` short-circuit (`1.5s` RPC race) for sub-second interactive responses.

## 3. Zero-LLM Hybrid Intelligence (`src/hybrid-intelligence.mjs`)
- **12 Autonomous Skills (`HYBRID_SKILLS`)**:
  1. `chain_discovery` — Multi-chain pool & pair ingestion (`SOL`, `BSC`, `ETH`)
  2. `market_microstructure` — Liquidity, volume/MCap turnover, slippage & depth telemetry
  3. `wallet_graph` — Holder concentration, deployer history & smart-wallet flow
  4. `risk_firewall` — Deterministic safety gates (mint/freeze/honeypot/liquidity floor)
  5. `social_verification` — Website/X/Telegram domain & link verification
  6. `kol_evidence` — Signal provenance & independent source cross-checks
  7. `statistical_reasoning` — Welford online mean/variance & anomaly flags (`LIQUIDITY_SHOCK`, `EXTREME_PUMP_ANOMALY`, `THIN_DEPTH_RATIO`)
  8. `research_prioritization` — Queue scoring & bounded chain fairness
  9. `prediction_calibration` — Beta-Binomial Bayesian win posterior (`mean`, `ci95Low`, `ci95High`)
  10. `outcome_tracking` — Survivorship-adjusted `5m/15m/1h/6h/24h/7d` outcome ledger (including `censored`/`removed`)
  11. `resource_management` — Adaptive DO write-budget & RPC quota pacing
  12. `bounded_recovery` — Known-error playbook planner (`planRecoveryActions`) without infinite loops
- **Model Promotion & Drift Rollback (`evaluateAndGateModel`)**:
  - Splits observations chronologically (`70%` train / `30%` walk-forward holdout).
  - Measures Brier score against baseline; promotes only on verified improvement with minimum sample count; automatically rolls back to the prior snapshot ring-buffer model on validation drift.

## 4. Portable Backup & Restore (`src/backup-restore.mjs`)
- Routes `POST/GET /api/admin/export` and `POST /api/admin/import` guarded by constant-time `X-GemRadar-Admin-Token` (`401` unauthorized, `403` in `PREVIEW_MODE`).
- Covers `state`, `competitive_candidates`, `alpha_baselines`, `alpha_outcomes`, `alerts`, and `competitive_decisions` with canonical SHA-256 checksum (`gemradar-backup-v9`), supporting `merge` and `replace` modes.
