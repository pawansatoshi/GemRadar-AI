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

## 3. Local Verification Evidence
- Unit & integration suite (`npm test`): **223 / 223 passed, 0 failed, 0 skipped** across 42 test files.
- Dashboard bundle (`npm run build`): `dist/index.html` built cleanly.
- External boundary in AI Studio container: no `.git`, `GITHUB_TOKEN`, `CLOUDFLARE_API_TOKEN`, or `VERCEL_TOKEN` are present in the container, so live GitHub push and remote Cloudflare/Vercel/Telegram webhook deployments must be executed via the GitHub connection + GitHub Actions workflows.

## 4. Production Deployment Runbook (Run After Pushing to GitHub)
1. Push V9 branch to `https://github.com/pawansatoshi/GemRadar-AI`, open PR, confirm CI passes (`early-alpha-ci.yml`).
2. Trigger **Connection check** (`.github/workflows/connection-check.yml`) to verify Helius, Alchemy (ETH/BSC 10-block `eth_getLogs` + Token API + SOL), GoPlus OAuth2, Bitget Web3, and Telegram private delivery with repository secrets.
3. Trigger or merge to `main` to run **Deploy discovery MVP** (`.github/workflows/deploy-mvp.yml`) for Cloudflare Worker + Durable Object deployment + `scripts/verify-runtime.py`.
4. Trigger **Telegram setup** (`.github/workflows/telegram-setup.yml`) with `mode = webhook` and `worker_url = https://gemradar-ai.pawansatoshi.workers.dev`.
5. Confirm live `GET https://gemradar-ai.pawansatoshi.workers.dev/health` reports:
   - `version === "v9"`
   - `telegram.mode === "webhook"` and `telegram.webhookActive === true`
   - `eventDiscovery` clean (no Alchemy HTTP 400 / tx-version degradation)
   - `providerHealth.goplus` active and `top10.stageTelemetry` populated
   - `hybridIntelligence.skillCount === 12` and `aiGateway.enabled === false`
