# GemRadar AI V9 — Execution Checkpoint & Release Runbook

## 1. Pre-Fix Production Baseline (`https://gemradar-ai.pawansatoshi.workers.dev/health`)
Observed before V9 changes:
- `infrastructure`: `mode: "paced"`, `spentUnits: 22164/30000`, `alarmMs: 120000`, `rankingMs: 180000`.
- `telegram`: `mode: "polling"`, `webhookActive: false`, `latency: { count: 4, p50Ms: 88891, p95Ms: 92517, lastMs: 759 }`.
- `eventDiscovery`: `alchemy://bsc` & `alchemy://ethereum` -> `degraded` (`HTTP 400`); `providerHealth.alchemy-solana` -> `degraded` (`Transaction version (1) is not supported`); `providerHealth.goplus-*`: `null`.
- `top10`: `evaluated: 240, liveCount: 0, qualified: 0`; `stageTelemetry` omitted `marketFetched`, `securityChecked`, and `deepStarted`.

## 2. Implemented V9 Changes (Workspace Complete)
### New Modules
- `src/hybrid-intelligence.mjs` — Zero-LLM 12-skill engine, Welford z-score anomalies, Beta-Binomial calibration + 95% CI, walk-forward Brier gate + rollback, recovery planner.
- `src/ai-gateway.mjs` — Optional external LLM gateway (`AI_GATEWAY_ENABLED=false` default, `advisoryOnly: true`).
- `src/backup-restore.mjs` — SHA-256 checksum-verified SQLite backup/restore (`exportBackup`, `verifyBackupChecksum`, `restoreBackup`).
- `test/v9-hybrid-intelligence.test.mjs` — Regression coverage for all P0/P1/P2 fixes.
- `AGENTS.md`, `GEMINI.md`, `V9-ARCHITECTURE.md`, `V9-CHECKPOINT.md` — Multi-agent handover docs.

### Modified Modules & Workflows
- `src/evm-events.mjs` — Alchemy `eth_getLogs` 10-block chunk ceiling + HTTP status propagation.
- `src/provider-adapters.mjs` — `txVersionUnsupported` classification, GoPlus cached-token 4012/401 retry, multi-chain `chainStates` aggregation, Telegram webhook telemetry.
- `src/maintenance.mjs` — Bounded rolling `sampleHistory` in `coverage_v71`, `provider_health_alchemy-<chain>` logging, bounded 1-token authenticated GoPlus audit on full cycles.
- `src/worker.mjs` — Status-aware `json()` helper, `maxSupportedTransactionVersion: 1` retry, debounced DO write-budget persistence, `stageTelemetry` additions (`marketFetched`, `securityChecked`, `deepStarted`), fast `<2s` cached `/check` + `2s` webhook ack, V9 version/payload, admin export/import & advisory routes.
- `src/professional-report.mjs` — V9 copy & Hybrid Intelligence / stage counters.
- `src/dashboard.mjs` — V9 titles/badges, Dossier Bayesian credible interval, `renderHybridIntelligenceCard()`.
- `server.mjs` — Raised HTTP body limit to 4MB for backup restore payloads.
- `test/provider-adapters.test.mjs` — Updated assertions to V9 (`"v9"`, `"GemRadar Intelligence V9"`).
- `.github/workflows/connection-check.yml` — Added live 10-block `eth_getLogs` verification for ETH & BSC + Token API checks.
- `.github/workflows/telegram-setup.yml` — Added `mode: webhook` (default) + `worker_url` webhook setup.

## 3. Live Production Audit (`8f362d31`) & V9.1 GoPlus / Solana Slot Fixes
- **`Deploy discovery MVP` (`50261853053`)**: Succeeded; Cloudflare Worker & Vercel (`gemradar-ai.vercel.app`) both serve `version: "v9"` (`GemRadar Intelligence V9`).
- **Live Provider Verification (`50261853112` + `/api/events`)**:
  - `helius`: `ok` (`24ms`)
  - `alchemy-ethereum` & `alchemy-bsc`: `ok` (10-block `eth_getLogs` verified)
  - `bitget-web3`: `ok` (`231ms`)
  - `goplus`: Failed on `Ethereum: signature verification failure` (`code 4012`) because `goplusTokenSecurity()` previously sent `Authorization: Bearer <token>`, whereas official GoPlus OpenAPI / `@goplus/sdk-node@1.1.2` requires the raw `access_token` (`Authorization: <token>`, without `Bearer `). Fixed in `src/provider-adapters.mjs`, along with `[401, 4011, 4012, 4022]` token refresh handling and release-rollout stale cooldown cleanup in `src/worker.mjs`.
  - `alchemy-solana`: Marked `degraded` on historical Solana slot-pruning (`-32004: Block not available for slot`). Classified `slotUnavailable` alongside `txVersionUnsupported` in `src/provider-adapters.mjs` and `src/worker.mjs` so valid Solana RPC auth stays green.
  - `evmScan()`: Removed early exit on GeckoTerminal `429` cooldown so Bitget Web3, GoPlus, and Alchemy Token Metadata still enrich tracked `evm_pools`.
- **Telegram Mode**: Still `polling` (`webhookActive: false`) until `.github/workflows/telegram-setup.yml` (`mode: webhook`) is dispatched on GitHub.

## 4. Production Deployment Runbook (Run After Pushing Latest Fix to GitHub)
1. Push latest V9 changes to `https://github.com/pawansatoshi/GemRadar-AI` (`main` or PR -> merge).
2. Run **Connection check** (`.github/workflows/connection-check.yml`) to confirm Helius, Alchemy (ETH/BSC 10-block `eth_getLogs` + Token API + SOL), Bitget Web3, **GoPlus (ETH/BSC/SOL)**, and Telegram all report `PASS`.
3. Confirm **Deploy discovery MVP** (`.github/workflows/deploy-mvp.yml`) completes cleanly.
4. Dispatch **Telegram setup** (`.github/workflows/telegram-setup.yml`) with `mode = webhook` and `worker_url = https://gemradar-ai.pawansatoshi.workers.dev` to activate `<500ms` webhook replies.
5. Verify live `GET https://gemradar-ai.pawansatoshi.workers.dev/health` and `/api/events`:
   - `version === "v9"`
   - `providersMatrix` shows `helius`, `alchemy` (`ethereum`, `bsc`, `solana`), `bitget-web3`, and `goplus` all `authenticated: true`
   - `telegram.mode === "webhook"` and `telegram.webhookActive === true`
   - `hybridIntelligence.skillCount === 12` and `aiGateway.enabled === false`

