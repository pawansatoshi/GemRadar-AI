# GEMINI.md — GemRadar AI V9 Canonical Project Brief

Read `AGENTS.md`, `V9-ARCHITECTURE.md`, and `V9-CHECKPOINT.md` before modifying code.

## Identity & Purpose
**GemRadar AI V9** is an autonomous multi-chain token discovery, risk auditing, early-alpha research, and statistical ranking intelligence platform covering **Solana**, **BNB Smart Chain**, and **Ethereum**, backed by a Cloudflare Worker + Durable Object (`RadarAgent`), interactive web dashboard, and Telegram Bot / Mini App.

## Key Design Rule: Zero-LLM Autonomy
- Core operation has **zero dependency on Gemini, OpenAI, Anthropic, or any external LLM**.
- All quantitative math lives in native JavaScript/TypeScript-compatible modules:
  - `src/hybrid-intelligence.mjs`: 12 specialized autonomous skills, Welford online z-score anomaly detection, Beta-Binomial Bayesian win posteriors (with 95% credible intervals), chronological walk-forward validation, survivorship-adjusted outcome calibration, Brier-gated model promotion, and automatic drift rollback.
  - `src/early-alpha.mjs` & `src/ranking.mjs`: Strict 4-pillar (`30/30/40`) scoring and risk firewall.
  - `src/ai-gateway.mjs`: Optional multi-provider LLM wrapper (`AI_GATEWAY_ENABLED=false` by default). External LLMs may optionally enrich narratives when explicitly enabled by an owner, never control availability or pass/fail thresholds.

## Primary File Map
- `src/worker.mjs` — Cloudflare Worker + `RadarAgent` Durable Object router, SQLite schema, Telegram webhook/polling handler, `/health`, `/api/events`, `/api/admin/export`, `/api/admin/import`.
- `src/maintenance.mjs` — Scheduled/bounded discovery, metadata, market/security refresh, comparable curve sampling (`coverage_v71`), and GoPlus audit scheduling.
- `src/provider-adapters.mjs` — Helius, Alchemy (ETH/BSC/SOL), Bitget Web3, GoPlus OAuth2, Telegram, and aggregated `buildProviderMatrix`.
- `src/evm-events.mjs` — Alchemy 10-block chunked `eth_getLogs` scanner + fallback EVM RPC rotation.
- `src/hybrid-intelligence.mjs` — Zero-LLM Hybrid Intelligence Core.
- `src/ai-gateway.mjs` — Disabled-by-default optional external AI Gateway.
- `src/backup-restore.mjs` — SHA-256 verified portable SQLite snapshot export & merge/replace restore.
- `src/dashboard.mjs` & `src/ui.mjs` — Responsive V9 Apple-inspired light/dark UI, charts, Dossier drawer, and Hybrid Intelligence telemetry card.
- `src/professional-report.mjs` — V9 7-language Telegram reports & Mini App formatting.
- `server.mjs` — Local Node.js preview server (`PORT=3000`, 4MB body cap, non-intrusive preview mode).

## Verification Workflow
1. Always run `npm run lint && npm test && npm run build`.
2. Push changes to GitHub via branch/PR.
3. Run GitHub Actions workflows in order:
   - `Connection check` (`.github/workflows/connection-check.yml`)
   - `Deploy discovery MVP` (`.github/workflows/deploy-mvp.yml`)
   - `Telegram setup` (`.github/workflows/telegram-setup.yml`, `mode=webhook`)
4. Check live Worker `/health` and Telegram webhook latency (`p50Ms`, `p95Ms`).
