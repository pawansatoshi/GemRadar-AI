# GemRadar infrastructure sustainability (v6 foundation)

This change addresses the December 16/17 Durable Objects rows-written warning, not market-provider or Vercel limits. It keeps the existing Radar namespace, SQL schema, historical evidence, and strict eligibility rules.

- One alarm coordinator schedules discovery, command polling and ranking; the existing one-minute cron only repairs a missing alarm.
- A persistent, UTC-dated conservative write reservation is charged before mutations, including bounded retention, and before alarm scheduling. A restart cannot reclaim the unused part of a reservation. The local research ceiling is 30,000 estimated units/day. Production uses a 60,000 total reserve (58,000 coverage ceiling) so the 3-minute market, 5-minute ranking and 10-minute security clocks can run for a full UTC day after the delivery-clock spin fix; the default 40,000 policy remains for unit tests. These are conservative estimated units, not a plan upgrade. SQL cursor rowsWritten is counted separately within the current instance; index/ledger overhead is conservatively estimated. The account-wide meter is not available to the Worker and other services may consume the remaining quota.
- Pace adapts to usage: 30s normal, 60s balanced, 90s conservation, or a temporary 120s pacing delay. At the self-imposed ceiling, research is deferred until after UTC midnight. Coverage and command response latency may decrease. Risk eligibility and observation timestamps are not weakened.
- State is cached by serialized value and identical writes skipped. Public request metrics are flushed at most every five minutes (recent buffered metrics can be lost on a restart; durable provider admission/cooldown remain immediate). Empty Telegram heartbeats are limited to two minutes. Dashboard responses are cached for up to 15 seconds and existing stale evidence rules remain in effect.
- Bounded retention deletes at most 32 rows per statement per five minutes, using the existing retention predicates. Deletion counts as a write. Monitor retention backlog and stored bytes; no user data is manually deleted or migrated.
- Vercel Git branch configuration disables auto-deployments outside main. Test with local/browser CI before production merge. Confirm the deployment settings after merging.
- No external object storage, paid service, new namespace or secrets are required.

## Acceptance gates

1. Node unit and integration tests, repository regression CI and browser viewport tests pass.
2. Deploy one consolidated, reviewed release only, preserving current rollback.
3. Observe at least 24 hours of actual Cloudflare account metrics, including rows written, rows read, database bytes, error rates, detection lag, per-chain coverage and stale rankings; compare to a pre-release day.
4. Target 10,000–20,000 actual rows/day on comparable workload, not guaranteed by this change. Local telemetry is not an account usage measurement. Investigate pacing if it meaningfully reduces coverage and tune the workload rather than weakening safety or exceeding limits.
5. Verify Telegram command lag and proper recovery at UTC midnight; verify production commit and live health. If actual account quota is already exhausted, recovery may need to wait for Cloudflare's reset.

Free-only indefinite availability cannot be guaranteed. This foundation is a local guard and scheduler, not a full provider migration or an unlimited storage solution.
