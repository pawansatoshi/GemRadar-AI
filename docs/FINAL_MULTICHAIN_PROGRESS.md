# GemRadar AI — Final multi-chain recovery progress

Branch: `freebuff/final-multichain-recovery` (PR #21; base `origin/mission/final-multichain-recovery`, mission commit `ea6293c`, main code `f5417f4`).
Owner authorization: `docs/FINAL_PRODUCTION_EXECUTION.md` supersedes preview-only limits. Direct edits, CI, merge to main and deployment to existing production are authorized.

> Note: sections written before 22 Dec 2026 11:20 UTC record historical preview-only state. See "Production mission execution" at the end for the current active work.

## Commits on this branch

| Commit | Scope |
|---|---|
| `b786b2a` | Durable split clocks, alarm integration, market heartbeat every 3 minutes, lease fencing and tests |
| `21a91e2` | Independent chart admission cap/per-token cooldown, 7-day real OHLCV aggregation, Base support, warning wording, Gems/Momentum semantics, feed ETag/pagination |
| `fe937a1` | Priority Explore split, compact paginated lower list, collapsed risk archive, chart table/fullscreen/7d, Telegram Top 10/Momentum cohort alignment |
| `2503d74` | Merge final production mission directive |
| `9329af1`, `d7eb981` | Keep CI browser logs compact and print failure tails |
| `86a8cb8` | Fix archive browser assertion for content-visibility; probe logs sanitized FullInfo values |
| `4931b7e` | Use real Bitget FullInfo distribution and safety evidence; separate confirmed adverse findings from advisory warnings |

## Baseline (22 Dec 2026, 08:24–08:50 UTC)

- Vercel production `dpl_eQ1x…` READY from `f5417f4`; Worker release `f5417f4`.
- `/api/snapshot`: 240 evaluated, 0 fresh, 0 qualified, 0 Top 10, 0 watchlist.
- Last market ingestion 07:41:41 UTC; next alarm 08:47 → 09:08 UTC (66-minute class gap).
- `/api/markets`: 245 rows, 0 fresh, 0 pass; `/api/markets` is 40.4 KB gzip, `/api/snapshot` 986 B gzip.
- Bitget was healthy but returned prices for only 28 of 50 requested; local write ledger spent 21,394 of 40,000 with mode `paced`.
- `/api/candles` returned `ok:false`, `state:"deferred"`, `candles:[]`.
- Baseline local checks: `npm run lint`, `npm test` (369/369), `npm run build` passed.
- Cloudflare account-level telemetry remains unavailable; no account quota number is claimed.

## Implemented and verified

### Scheduling and quota
- Persisted clocks (`clocks_v1`) for market, delivery/security, research, outcomes and maintenance. Market runs one bounded Bitget batch every 180 s independent of research spend, with a 5–300 s watchdog cap and an alarm lease to reject overlapping writers.
- A long outage runs each overdue clock once from "now" and skips missed intervals. Overall readings now expose clock due/last/run state.
- Chart calls use their own daily cap (10% of the daily limit, max 96) and per-token cooldown, and do not wait for the released burst curve that smooths scheduled calls.
- `npm run lint`, `npm test` (383/383) and `npm run build` pass at `fe937a1`.

### Ranking and data truth
- Provider risk warnings are labelled "Provider risk warning recorded — sellability not confirmed"; they are not called confirmed honeypots. The hard fail gate and risk exclusion remain.
- Gems stay reviewed-only. Momentum uses the risk-cleared autonomous-qualified pool. Strict Public Top 10 and Telegram `/top10` use the autonomous public cohort; `overall` remains independently reviewed Elite Gems.
- Base is accepted as an observation-only chain in market feed and charts; ranking gates for Solana/BNB/Ethereum are unchanged.
- `/api/markets`, `/api/feed`, `/api/v1/feed` and `/api/v1/markets` return `page` metadata (`total`, `limit`, `offset`, `hasMore`, `nextCursor`) and ETag/304; local check returned 200 then 304 with the same ETag.
- `/api/candles` supports `1d` and `7d`; `7d` requests real daily Bitget OHLCV and aggregates real weekly bars. No synthetic bars are created.

### UI and Telegram
- Explore defaults to strongest-first and splits tokens into a priority list, a compact paginated lower-priority vertical list, and a collapsed risk archive for rejected tokens.
- Token chart supports 1m, 5m, 15m, 1h, 4h, 1d and 7d; table view; fullscreen view; retry; and an honest fallback when no genuine OHLCV is available.
- Telegram ranking report titles and empty-state messages now explain Public Top 10, reviewed Gems, risk-cleared Momentum and the separate compact/risk archive policy.

## Browser verification evidence

- Cloud browser (Chromium) against the local preview server at 360, 390, 768, 1024 and 1440 px with real production `/api/markets` rows (249 real rows: 13 missing, 56 warn, 180 fail):
  - default sort `priority`, Base chain chip present, 18 compact rows initially, "Show more" loaded 42 rows, risk archive collapsed then opened, no horizontal overflow at any width, no page errors;
  - token chart loaded 20 mocked OHLCV bars, all 7 timeframe controls present, 7d request sent, table view showed 20 rows, fullscreen filled the viewport at 390×844, Escape closed it.
- Local Playwright launcher is blocked by missing system libraries (`libglib-2.0-0t64`, `libnss3`, and others) and no sudo. The cloud browser above was used instead.
- CI workflow still installs Playwright and runs `scripts/verify-product.mjs` across Chromium, Firefox and WebKit after this branch is pushed.

## Read-only production recheck (22 Dec 2026, 10:16 UTC)

- Production still serves release `f5417f4ba28cd5126480638bae2bbe01118fdcc9` (not deployed from this branch).
- `/api/snapshot` `snapshotAt` 10:16:39 UTC, `lastMarketIngestionAt` 10:16:09 UTC, counts evaluated 240 / autonomous 0 / live 0 / qualified 0 / publicTop10 0.
- `/api/markets` had 249 rows (13 missing, 56 warn, 180 fail), confirming stale/blocked evidence remains on production.
- `/api/candles` for wrapped SOL returned `ok:false`, `state:"deferred"`, `reason:"No cached bars available for this interval"`. The new admission/cache code is not active until a separately approved deployment.

## External blockers

1. Production merge/deploy requires separate owner approval. Nothing was merged or deployed.
2. Cloudflare connector authentication/quota telemetry remains unavailable; actual daily vendor quota and Durable Object costs cannot be independently read from this environment.
3. Local headed/headless Playwright cannot launch here because OS libraries are missing and sudo is unavailable. Cloud-browser checks and CI remain the browser evidence.
4. Real signed Bitget getKline verification against production has not run because this branch is not deployed and production has no cached bars.

## Rollback

Revert commits `fe937a1`, `21a91e2`, then `b786b2a` (reverse order) on this branch. `clocks_v1` and `bitget_requests_v1` state rows are additive; old code ignores them. No production data or deployment was changed.

## Next action

Push `fe937a1` and this checkpoint, open an implementation PR, verify CI (lint, unit tests, build, Chromium/Firefox/WebKit product and alpha browser checks), then request separate production deployment approval. After approved deployment, verify live market freshness for 30+ minutes and run a real signed chart check before claiming production recovery.

## Production mission execution (22 Dec 2026, 11:20 UTC onward)

- `docs/FINAL_PRODUCTION_EXECUTION.md` merged into PR #21 (`2503d74`). No preview seeding continues.
- Signed Bitget probe run `51048871353` succeeded on `86a8cb8`: FullInfo returns real holder shares, dev/insider/sniper shares, LP lock percent, dev rug/launch counts, and security fields (`highRisk`, `riskCount`, `warnCount`, `sellTax`, `buyTax`, `freezeAuth`, `mintAuth`, `token2022`, `lpLock`, `topSupport`, `checkStatus`). `lowChecks` are informational and non-empty even for wrapped SOL/WETH/WBNB. Kline returns 10 real `ts/open/high/low/close/turnover/...` bars.
- `4931b7e` changes ranking evidence without relaxing gates:
  - Bitget FullInfo confirmed material findings (`highRisk`, `riskCount>0`, honeypot, `sellTax>=20`) stay blocking. Advisory `warnCount`/`warnChecks` and tax 5–20% are stored separately as warnings, not material flags. Legacy `warningAt` marks without new security evidence are downgraded to warnings.
  - Real Bitget top-10/dev shares and holder count are mapped into holder evidence (`source: Bitget Web3 FullInfo`). Real `devHolderPct` is used as creator holding where creator data is absent.
  - Missing `assessment.flags` is initialized as an empty list only after existing confirmed adverse gates are checked; `isRiskInvalidated` still overrides it.
  - Solana autonomous control now needs revoked mint/freeze authorities from chain/provider evidence; it no longer requires a Pump creation event. EVM still requires complete GoPlus owner-control audit.
  - Queue mark acceptance for priority market uses the approved 4-minute market TTL; coverage freshness stays strict under 180 s.
  - `scripts/verify-product.mjs` asserts archive text with `textContent` because `content-visibility:auto` makes offscreen `innerText` empty.
- Local checks at `4931b7e`: `npm run lint` exit 0; `npm test` 384 pass / 0 fail; `npm run build` exit 0.
- Pending: GitHub Actions CI run on `4931b7e`, merge to `main`, production Worker/Vercel deploy, live API/chart/browser/freshness verification, 24–48h soak.

Rollback for this phase: revert merge commit on `main` (or `git revert 4931b7e 86a8cb8`) and redeploy. Previous production release: `f5417f4ba28cd5126480638bae2bbe01118fdcc9`.
