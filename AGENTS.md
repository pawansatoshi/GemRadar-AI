# AGENTS.md — GemRadar AI V9 Multi-Agent Engineering Contract

Repository: `https://github.com/pawansatoshi/GemRadar-AI`
Runtime: Cloudflare Worker + Durable Object (`RadarAgent` / `RADAR` SQLite DO) + Node local preview (`server.mjs`).

## 1. Core Architectural Invariants (Non-Negotiable)
1. **Zero Mandatory External LLM**: The core discovery, scoring, risk firewall, ranking, calibration, anomaly detection, scheduling, Telegram formatting, and recovery engine (`src/hybrid-intelligence.mjs`, `src/worker.mjs`, `src/maintenance.mjs`, `src/ranking.mjs`, `src/early-alpha.mjs`) MUST run 100% deterministically/statistically with zero external LLM calls.
2. **Optional AI Gateway Disabled by Default**: `src/ai-gateway.mjs` is strictly advisory-only (`AI_GATEWAY_ENABLED=false` default, `advisoryOnly: true`, `coreDependency: false`). Never block ranking, discovery, risk checks, or Telegram replies on an LLM API.
3. **Risk Firewall Takes Precedence**: Never weaken eligibility gates (`30/30/40` Early Alpha scoring, safety floors, liquidity/LP/rug/mint/freeze/honeypot checks) to populate empty Top 10 / Best / Gems / Momentum sections. Unknown risk is never treated as safe.
4. **No Fabricated Data**: Missing prices, OHLC candles, provider metrics, or security checks must be shown explicitly as `unknown` / `unavailable` / `degraded` — never mocked or interpolated.

## 2. Production Secrets & Preview Boundary
- All 10 production credentials live exclusively in GitHub Actions repository secrets and Cloudflare Worker secrets (`HELIUS_API_KEY`, `ALCHEMY_API_KEY`, `BITGET_WEB3_API_KEY`, `BITGET_WEB3_API_SECRET`, `GOPLUS_APP_KEY`, `GOPLUS_APP_SECRET`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, plus optional `TELEGRAM_WEBHOOK_SECRET`, `ADMIN_API_TOKEN`).
- Never hardcode secrets, log raw tokens/chat IDs, or commit `.env` secrets.
- In local/preview (`PREVIEW_MODE=true`), scheduled alarms, write bursts, Telegram delivery, and `/api/admin/*` endpoints stay safely disabled or guarded (`403`).

## 3. Storage & Budget Guardrails (Cloudflare DO SQLite)
- DO SQLite write budget is strictly paced (`src/infra-budget.mjs`). Debounce high-frequency writes (`adaptive_budget_*`, `provider_last_request_*`) in memory before flushing (`src/worker.mjs`).
- Interactive HTTP reads and Telegram commands must read shared snapshots / cached state rather than triggering duplicate heavy research.
- Preserve existing SQLite tables (`state`, `competitive_candidates`, `alpha_baselines`, `alpha_outcomes`, `alerts`, `competitive_decisions`, `events`, `evm_pools`, `snapshots`, `curve_samples`, `lab_observations`, `research_queue`, `wallet_observed_buy`, `telegram_updates`, `alert_outbox`). Use `src/backup-restore.mjs` (`exportBackup` / `restoreBackup`) for portable migrations.

## 4. Provider Contracts
- **Alchemy EVM**: Free-tier `eth_getLogs` strictly requires `<= 10` block range per request (`src/evm-events.mjs`: `alchemyMaxChunk: 10`).
- **Alchemy Solana**: Pass `maxSupportedTransactionVersion: 1` when calling `getTransaction`; classify `-32015` / `"Transaction version (X) is not supported"` as `txVersionUnsupported` (`authState: "authenticated"`), never as an auth failure or outage cooldown (`src/provider-adapters.mjs`, `src/worker.mjs`).
- **GoPlus**: SHA-1 OAuth2 token cached and retried on `4012` / `401` payload expiration. Distinguish `auth-failed` vs security findings.
- **Bitget Web3**: HMAC-SHA256 signed calls; if account-level HTTP `403` occurs, keep provider isolated with explicit degraded state and active DEX Screener / Jupiter / GoPlus failover.
- **Telegram**: Prefer `webhook` mode (`POST /api/telegram/webhook`) with `<500ms` callback ack and `<2s` cached `/check` responses via `.github/workflows/telegram-setup.yml` (`mode: webhook`).

## 5. Verification Commands Before Push / PR
```bash
npm run lint
npm test
npm run build
```
Never merge or deploy without all unit/regression/lint/build checks passing, and verify live workflows via GitHub Actions (`.github/workflows/connection-check.yml`, `deploy-mvp.yml`, `telegram-setup.yml`).

## 6. Mandatory cross-agent resume protocol (Claude, Gemini, Codex)
At the start of every session read [lead mission](CLAUDE-FINAL-ENGINEERING-MISSION.md), [checkpoint](docs/ENGINEERING-CHECKPOINT.md), [implementation guide](docs/GEMINI-FINAL-IMPLEMENTATION-GUIDE.md), and the existing branch `claude/p0-read-amplification-and-pipeline` (or its successor recorded in the checkpoint). Original Claude artifacts: [patch](docs/claude-handoff/0001-read-amplification-worker.patch), [module](docs/claude-handoff/read-optimizations.mjs), [tests](docs/claude-handoff/read-plans.test.mjs). Read the checkpoint on the working branch as well as main; inspect HEAD, open PRs, CI and diffs. Treat old access failures and unpushed claims as historical, reverify. Do not recreate the branch or reapply patches blindly. Reconcile current main without force-push or overwriting another agent's work. One active writer at a time.
Before lengthy work record the next atomic task in the working-branch checkpoint. After each small change run targeted tests, commit/push code and checkpoint together; record task ID, base/head references, exact files, commands/results, pending work, blockers, rollback and next action. Record unverified work explicitly. Keep the Gemini guide current. Do not wait for the full mission to finish before saving. On interruption the next agent resumes the first incomplete task from GitHub, not chat memory. No secrets in handoffs. Preserve approval boundaries and zero additional budget. Do not bypass service quotas; a new session must be started by the owner when available. Full CI and authorized live verification remain mandatory.
