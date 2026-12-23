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

## Production launch and post-merge verification (22 Dec 2026, 12:13–13:20 UTC)

### Deployed commits
- PR #21 merged to `main` as `90dfe3c` after CI run `51053911064` passed (lint, 384 unit tests, build, Chromium/Firefox/WebKit browser checks at `ab5c924`).
- Follow-up fixes on `main`: `ead68f4` (market clock coverage cap and Hot tier selection), `98a6038` (chart coverage scope and retained ranking clock), `fbfc4c9` (advance delivery clock; cheap retained ranking refresh), `ebdbdcb` (production 60,000 total / 58,000 coverage reserve; research cap stays 30,000).
- Deploy workflow `deploy-mvp.yml` runs succeeded for `90dfe3c` (`51054578577`), `ead68f4` (`51057217788`), `98a6038` (`51060175410`), `fbfc4c9` (`51062159776`) and `ebdbdcb` (`51063992436`).
- Vercel production alias `gemradar-ai.vercel.app` was moved to the new `main` deployments (`dpl_7o…` → `dpl_Cn…` → `dpl_BQnoM7sFvUfiwCQfmtF3kLYZrCNy` for `ebdbdcb`). Vercel does not promote the custom alias automatically; each release was assigned explicitly.

### Live production evidence (Worker release `ebdbdcb`)
- Market clock resumed after the 5-second delivery-clock spin fix. `/api/snapshot` `lastMarketIngestionAt` moved from 12:43 to 13:05, 13:07 and 13:11 UTC; `activeFreshness` reached 45/240 with real Bitget feed marks; first 50-row batch returned 50 fresh priced rows at 12:28 UTC.
- `/api/candles` for tracked Solana token Light (`C1qyL1Q6eDgiABxk2GVXHCzdHWbZqjXZZnQkqpCVpump`) returned genuine Bitget getKline OHLCV: 15m 36 bars, 1h 10 bars, 4h 3 bars (for example 15m last bar 13:00 UTC O 0.00004161 H 0.00004529 L 0.00003823 C 0.00004477 V 1826.14). `1d` returned honest `fewer than 2 OHLCV bars`; `7d` returned honest `deferred` after the local chart request budget was used.
- Production browser (cloud Chromium, 390×844) loaded `#/token/sol:C1qy…pump`; it fetched `/api/candles?…period=15m` (200, 4.2 KB), rendered 133 SVG chart elements with no sampled-price fallback, showed all seven timeframes, no horizontal overflow (scrollWidth = clientWidth = 375), and no console errors. Explore at 360 px had no page overflow and showed `Priority opportunities · 1` (Light), 72 lower-priority rows, `Risk archive · 185 rejected`, and Base chain support.
- `/api/markets` ETag returned `W/"eb4fbd…"` then HTTP 304 with `If-None-Match`.

### Honest ranking near misses
- Public Top 10 remains 0. This is not a data failure: the fresh high-liquidity candidates fail real gates. Light has `sniperPct 7.5%` above the 5% threshold plus unverified sellability and Solana mint/freeze authority; Qntn has 0% LP locked/burned; MOONCAT has confirmed Bitget material risk and 0% LP locked; the other fresh rows have less than $5,000 liquidity.
- Bitget advisory warnings are shown as warnings; confirmed adverse fields remain blocking. No gate was weakened to populate Top 10.

### Budget and remaining pending work
- Root cause of the budget exhaust: the `delivery` clock was never advanced, so the alarm re-armed every 5 seconds and burned the 40,000-unit ledger by 12:44 UTC. Fixed in `fbfc4c9`. At 13:11 UTC the ledger read 40,368 of 58,000 coverage units (mode `recovery-only`, research cap 30,000 unchanged); the day resets at 00:00 UTC.
- Pending: 30-minute continuous freshness observation (started 13:12 UTC; sample log), 24–48 hour stability soak, real Android/POCO and Telegram host checks, account-level Cloudflare telemetry (still unavailable), and ranking evaluation telemetry showing the retained 5-minute refresh.
- Rollback: previous Worker release `f5417f4ba28cd5126480638bae2bbe01118fdcc9` (also Vercel production deployment `dpl_eQ1xB2WQRdcmBNuiGkVH3nT9u9j9`). To roll back code, revert `ebdbdcb`, `fbfc4c9`, `98a6038`, `ead68f4` and redeploy; no historical ledger rows or candidate data were deleted.

### Release `c29f313` — 3-minute market clock and 30-minute observation (23 Dec 2026, 02:28–03:11 UTC)
- Commits: `25554e0` (retained ranking telemetry, week-boundary test), `77ce0c9` (health exposes scheduler clocks, Bitget/coverage budget, `coverageLeft`, `commandDepth`), `c29f313` (reserve one Bitget call at a time; updated budget test). Local checks at `c29f313`: `npm run lint` 0, `npm test` 384/384, `npm run build` 0. Deploy runs `51229160777` (`c29f313`) and `51228327732` (`77ce0c9`) succeeded. Vercel production `dpl_hGeAsnwE8Vw4TbVmeyf2oCztg15b` (`c29f313`) READY; alias `gemradar-ai.vercel.app` assigned explicitly.
- Root cause of the post-02:12 market stalls: `admitBitget` reserved 8 calls per top-up while released slots grow linearly at 1008/day; once the lease drained, charged stayed ahead of released and the 3-minute clock deferred about 11 minutes (ticks 02:12:30, 02:24:30). `c29f313` reserves one call per admission.
- Market clock verified live at `c29f313`: `lastMarketIngestionAt` 02:39:31, 02:42:31, 02:45:31, 02:48:32, 02:51:31, 02:54:32, 02:57:33, 03:00:33, 03:03:33, 03:06:33 and 03:09:34 UTC — continuous 3-minute cadence for 30 minutes. Ranking evaluations: 02:55:41, 03:00:43, 03:05:43 and 03:10:43 UTC (5-minute cadence). At 03:11 UTC the ledger read 18,530/58,000 units, mode `paced`, Bitget 136/1,008 charged.
- Candles at 02:49 UTC through `gemradar-ai.vercel.app`: Light (`sol`, `C1qyL1Q6eDgiABxk2GVXHCzdHWbZqjXZZnQkqpCVpump`) returned real Bitget getKline 15m 60 bars, 1h 23 bars, 4h 6 bars, 1d 2 bars; 7d returned honest `fewer than 2 OHLCV bars`. Base sample Cheese (`0xf05f27c93040154763d7b07cfa70104f36be5207`) 15m returned honest `fewer than 2 OHLCV bars` because its Base market mark is missing.
- Freshness measured over the 30-minute window: 36 priced priority rows fresh at each tick (36/36 within the 4-minute ranking TTL = 100% of priced priority rows); 95 rows fresh at the 02:45 and 03:00 combined passes (94 fail, 1 warn). Whole 240-row registry: 36/240 = 15%. Warn rows total 82; best fresh warn count was 1, and pass fresh count was 0. Therefore the ≥80% rankable (pass/warn) freshness criterion is **NOT met**: only 36 of 50 requested priority slots return priced Bitget items, and priority rotation still refreshes many failed microcap rows. Needs priority weighting toward warn/pass candidates and a larger priceable batch.
- Public Top 10, Gems and Momentum remain 0 at 03:11 UTC. Light is now fresh again but fails top-ten owner concentration; the other near misses are unchanged. No gate was weakened.
- Pending: 24–48 h stability soak with quota headroom; ≥80% rankable freshness; real Android/POCO and Telegram host checks; account-level Cloudflare telemetry. Rollback: previous Worker `f5417f4ba28cd5126480638bae2bbe01118fdcc9`, previous Vercel alias `dpl_BQnoM7sFvUfiwCQfmtF3kLYZrCNy`; revert `c29f313 77ce0c9 25554e0 ebdbdcb fbfc4c9 98a6038 ead68f4` if needed; no ledger rows or candidate data were deleted.

### G18d — Intelligent candidate selection and universal lookup (23 Dec 2026)
- Added eight deterministic intelligence modules, an independent early-rejection engine, priceable-first priority selection, a low-frequency observation list, separate freshness denominators (registry, priceable priority pool, ranking candidates), `/api/lookup` universal contract/name/ticker search with local → Bitget FullInfo → DEX Screener reuse, `/api/radar`, Base chain mapping (`base`/`8453`) and Base warning mapping, and 10-minute alternate discovery/enrichment cadence.
- Local checks: `npm run lint` 0, `npm test` 392/392, `npm run build` 0. Strict ranking and security gates, and the 3-minute market clock, are unchanged.
- Pending live evidence: deploy, test `/api/radar` freshness segments over 30 minutes, Base market mark and chart sample, real `/api/lookup` contract/name searches, and the remaining 24–48h soak, Android, Telegram and Cloudflare telemetry checks.
