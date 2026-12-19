# Independent audit — full extracted report

Source: owner-provided 17-page Claude PDF, text transcription; findings are the auditor's, not independently confirmed by ChatGPT.

<PARSED TEXT FOR PAGE: 1 / 17>
GemRadar AI: Independent Root-Cause
Audit and Implementation Specification
Date: 2026-12-19. Scope: read-only audit. No production change, deployment, broadcast or
secret access was performed.

Evidence tags: [V] verified in repository code or official documentation. [I] inference from
verified facts. [U] could not be verified (access limit).

Section map (your 14 required items): 1 Executive summary, 2 Verified status, 3 Root
causes ranked with files and functions, 4 Provider audit, 5 Eligibility trace, 6 Fix
verification, 7 Budget verification, 8 Telegram latency, 9 Scheduler, 10 Architecture
(current vs recommended), 11 Resource calculations, 12 File-by-file plan, 13 Migration and
rollback, 14 Acceptance and security, 15 Roadmap, 16 Launch verdict and owner actions.


0. Access limits (reported honestly)
 • [U] Cloudflare is not connected. I could not read Worker logs, Durable Object metrics,
    the SQLite row counters, GitHub Actions run results, or the live /api/events payload
    (my fetch tool refuses URLs not seen in results, and the website is a static shell).
 • [U] Vercel runtime logs returned zero records. Hobby retains 1 hour, and Vercel only
    rewrites to the Worker, so no function logs exist for these routes [I].
 • [U] I could not run the 269 tests (no network or checkout in my sandbox).
 • [U] I could not call Telegram getWebhookInfo, so I do not know which URL is
    registered or the real latency.
 • [V] I read: provider-adapters, maintenance, ranking, competitive-alpha, social,
    research-priority, adaptive-tiers, infra-budget, reviewed-projects, worker.mjs (full),
    vercel.json, wrangler.jsonc, both deploy workflows, the full diff of commit f758627,
    and the dashboard source. I did not read token-identity, early-alpha, multichain, evm-
    events or the older commit diffs in full.


1. Executive summary
Verdict: GemRadar AI is not ready for the GRADAR launch. Targeted refactor, not a
rewrite, is the right path. Data, subscribers, Admin Panel, languages and brand can all be
preserved.

 1. Zero ranked tokens is partly by design, not a bug [V]. src/reviewed-projects.mjs
    exports REVIEWED_PROJECTS=[] . In ranking.mjs , assessPick() only sets
     identity when a maintainer-reviewed record with an X badge and 2+ independent




                                                                                         1 / 17
<PARSED TEXT FOR PAGE: 2 / 17>
   source domains exists, and qualified requires identity . So the strict Top 10 and
   Elite lists cannot be populated by any provider fix.
 2. The strict gate also demands simultaneous 180-second freshness of five
    independent evidence timestamps [V] ( e.checkedAt , sellability.checkedAt ,
     evmContractAudit.checkedAt , jupiterAudit.checkedAt , market). Audits are
    scheduled on minutes-to-hours cadences ( needsAudit age limit 6 h; GoPlus audits
   limited to 3 per full pass). The gate is mathematically unreachable at scale.
 3. The 3-minute freshness requirement contradicts the scheduler [V].
     coveragePace() enforces a 125 s minimum alarm delay that grows to about 295 s
    (venue passes) or about 970 s (full passes) as the daily budget drains, and market
    refresh is a 1-in-5 step in paced mode. This produces the observed 10-25 minute gaps.
 4. The write budget throttles at about 15-20% of the real Cloudflare quota and counts
    inaccurately in both directions [V/I]. Cloudflare Free allows 100,000 rows written per
    day. The ledger caps at 40,000 units, counts each written row as 2 units (documented
    billing already includes index rows), leaks leases on restart, and is bypassed by 37 raw
     ctx.storage.sql call sites.
 5. Healthy Bitget is under-used and partly mis-keyed [V]. Before f758627 Bitget ran
    only on full passes (stride up to 8). f758627 fixes that in maintain() but leaves the
    same chain-key bug at worker.mjs lines ~434 and ~668 ( item.chain??chain ;
    normalized items carry network ).
 6. Social-account tokens are starved by design [V]. researchPriority() marks
    tokens with no stored social claim NO_SOCIAL : no deep research and a 60-minute
    market recheck. priorityBatch() reads the raw payload, ignoring Bitget social data
    that lives in coverage_v71 marks.
 7. One Durable Object ( idFromName('solana') ) runs the webhook, dashboard API,
    admin, cron tick, alarms, scanning and ranking [V]. The webhook awaits the whole
    command, including Telegram send and live RPC races, before returning 200.


2. Independently verified production status

 Item                                 Result

 Vercel project                       gemradar-ai, Hobby plan, team pawansatoshis-
                                      projects [V]

 Latest production deployment         dpl_3XuZrXb5YEUkjV9un4Kk71yLTTLF, READY,
                                      commit f758627b (HEAD of main) [V]

 Previous 7 production deployments    all READY: 93cda86, 7ef41ee, 38b3330, c184e40,
                                      76b9327, 7bd5fa3, 02852a1 [V]




                                                                                            2 / 17
<PARSED TEXT FOR PAGE: 3 / 17>
 Item                                   Result

 What Vercel deploys                    static dashboard plus rewrites only. It says nothing
                                        about the Worker [V]

 Worker deploy path                     GitHub Actions deploy-mvp.yml on push touching
                                        src/**, runs node --test then wrangler deploy .
                                        f758627 touched src/ so it should have triggered
                                        [I]. Run result [U]

 How to confirm Worker has the fix       /api/events field release must equal f758627b...
                                        (build embeds the SHA) [V design, U result]

 Live market/eligibility counts         [U]


Correction to my earlier message: I said Telegram reaches the Worker through a Vercel
rewrite. The setup workflow registers the webhook directly at the workers.dev URL by
default [V], and vercel.json also contains a rewrite for it. Which one is registered is [U].
Check with getWebhookInfo.


3. Root causes ranked by severity

 #       Severity    Root cause                        Where

 RC1     P0          Strict ranking unreachable:       reviewed-projects.mjs ;
                     empty review list plus 180 s      ranking.mjs assessPick() gates
                     concurrent-evidence gates         identity , market , control , exit ,
                                                       activity ; competitive-alpha.mjs
                                                       competitiveRank() ( eligible needs
                                                       base.qualified )

 RC2     P0          Market refresh cadence            infra-budget.mjs coveragePace() ,
                     incompatible with 3-minute        cadence() ; worker.mjs alarm()
                     freshness                         paced branch ( paced_step_cursor );
                                                       maintenance.mjs maintain() 120 s
                                                       guard

 RC3     P0          Budget policy and accounting      infra-budget.mjs INFRA_POLICY ,
                     wrong                             InfraBudget.exec() , checkpoint() ;
                                                       raw ctx.storage.sql use in
                                                       worker.mjs




                                                                                               3 / 17
<PARSED TEXT FOR PAGE: 4 / 17>
 #        Severity   Root cause                         Where

 RC4      P0         Telegram handler is                worker.mjs fetch()
                     synchronous and shares one         /telegram/webhook ,
                     DO                                 handleTelegramUpdate() , alarm()
                                                        calling pollCommands()

 RC5      P1         Bitget chain-key bug in two        worker.mjs ~434 ( evmScan ), ~668
                     call sites; 4 independent          ( refreshCompetitive ), ~343, ~564;
                     Bitget callers, no shared result   maintenance.mjs maintain()
                     cache

 RC6      P1         NO_SOCIAL gating and social        research-priority.mjs
                     provenance                         researchPriority() ,
                                                        priorityBatch() ; maintenance.mjs
                                                        marketMark() ; social.mjs
                                                        socialProfile()

 RC7      P1         Cron every minute plus long        wrangler.jsonc crons * * * * * ;
                     alarms keep the DO warm; 50-       worker.mjs scheduled()
                     subrequest cap risk

 RC8      P1         Announcement delivery              worker.mjs alarm() calls
                     throughput tied to paced           sendAnnouncementOutbox(15) once
                     alarm cadence                      per alarm

 RC9      P2          tierSummary() reports global      adaptive-tiers.mjs
                      hotFresh per chain
                     (computed chainHotFresh is
                     unused)

 RC10     P2         Bitget social stored as            social.mjs line for providerSocial
                      providerSocial but labelled
                     ‘Jupiter token metadata’

 RC11     P2         Tests use fabricated provider      test/p0-pipeline-
                     payloads and a mocked Radar        recovery.test.mjs



Why healthy providers do not yield usable fresh observations
 • Bitget only ran on 1 of every stride passes before f758627 (stride up to 8). Skipping
     19 of 24 cycles matches a stride of about 4-8 [I]. Fixed in maintain() , still gated by
     the 125 s+ alarm pacing.
 • Even when Bitget returns data, normalizeBitgetMarketItem() drops any item
     without a positive price, and the real Bitget response shape has never been captured.
     The tests use invented shapes ( data.items , top-level price ) [V]. Telemetry now



                                                                                               4 / 17
<PARSED TEXT FOR PAGE: 5 / 17>
   records returnedCount and pricedCount : if returned>0 and priced=0, it is a parser
   or entitlement problem [I].
 • Hot+warm tiers are capped at 28+72 = 100 tokens. The remaining roughly 140 cold
   tokens are never refreshed by the Bitget batch [V].
 • DEX Screener/GeckoTerminal 429s trigger exponential cooldowns up to 30 minutes
   ( 180000*2^(strikes-1) ) per host [V]. All market fetches are blocked for that period
   if Bitget is also skipped.


4. Provider audit

 Provider           Implementation finding                       Verdict

 Bitget Web3        HMAC-SHA256/Base64 signing,                  Works in principle; needs
                     batchGetBaseInfo up to 100 contracts        one shared client with result
                    per call, cooldown honoured. Parser          cache and a captured real
                    tolerant of chain tags after f758627.        sample [U]
                    Real payload unverified. Four call sites
                    issue separate batches

 DEX Screener       tokens/v1/{chain}/{addrs} with up            Efficient (8 calls cover 240
 batch              to 30 mints in dex() and                     tokens). 429 policy too
                     refreshCompetitive() ; exact-pair           punitive. Rate limits: confirm
                    matching in refreshFromPairs()               in DEX Screener docs [U]

 GeckoTerminal      new_pools per network, one chain per         Discovery only, not market
                    pass                                         refresh. Fine for discovery

 Jupiter            api.jup.ag/tokens/v2/search                  Current free/auth terms [U].
                    fallback and organic-score audit used        Verify the endpoint still
                    by the Solana activity gate                  works without a key

 Helius / Alchemy   Slot-unavailable and tx-version errors       Sound. EVM skipped blocks
                    classified; Alchemy eth_getLogs              recorded as gapRange but
                    capped at 10 blocks                          never back-filled (telemetry
                                                                 only)

 GoPlus             OAuth token cached, retry on 4012/401;       Audit throughput is the real
                    3 audits per full pass                       limit on research volume

 Honeypot.is        Not found in any file I read; only appears   Unverified, possibly not
                    as failover text in                          implemented
                    buildProviderMatrix()




                                                                                               5 / 17
<PARSED TEXT FOR PAGE: 6 / 17>
5. Eligibility and ranking trace
Discovery (ingest into competitive_candidates , cap 240) -> Identity
( hasResolvedIdentity , resolved only 3 tokens per full pass, none on venue-only passes)
-> Social ( socialProfile ) -> Market (needs fresh mark <=180/240 s) -> Security
(GoPlus/Bitget/Jupiter) -> Eligibility -> Ranking -> Alerts.


 Gate                         Condition                        Blocks genuine projects?

 Deep research                priority not NO_SOCIAL (needs    Yes: Bitget/other claims in
                              a social claim in the stored     marks are ignored by
                              payload)                         priorityBatch() [V]

 Identity                     name/symbol resolved, not a      Slow (3 per full pass at stride
                              pool contract                    up to 8 is about 260/day max)
                                                               [I]

 WATCHLIST_ELIGIBLE           resolved identity, fresh         Needs fresh market, so
                              market, liquidity >=5000 (500    blocked while RC2 persists
                              curve), >=1 social link,
                              growth>=30, entry>=30,
                              confidence>=40, no critical

 ELITE_ELIGIBLE / strict      all of the above plus reviewed   Never true today (RC1)
 qualified                    record, token <24 h old, all
                              three links, holders
                              top10<=20%, creator<=5%,
                              insider/sniper<=5%,
                              bundler<=10%, controls, sell
                              simulation, organic activity,
                              score>=85, every evidence
                              timestamp <=180 s


Security gates are correct in intent and must not be weakened. What is wrong is coupling:
(a) a manual review requirement with an empty list, and (b) a single 180 s TTL for slow-
moving security facts. Proposal (owner sign-off required, no threshold changes): per-field
TTLs: market 3-4 min; sell simulation 15 min; contract controls/audit 1-6 h with adverse-
evidence latching (any adverse result wins until a fresh clean full audit); re-audit
triggered by liquidity drop, owner/mint events or holder concentration change.

Owner decision needed: either (A) populate REVIEWED_PROJECTS with sourced reviews
for genuine projects, or (B) define the public Top 10 as the existing live/watchlist tier and
relabel strict Elite as ‘maintainer-reviewed’. Do not auto-fill rankings.




                                                                                             6 / 17
<PARSED TEXT FOR PAGE: 7 / 17>
6. Verification of Gemini’s reported fixes

 Claim                        Finding                             Status

 269/269 tests                Not run by me. The new test file    Unverified; weak
                              uses fabricated Bitget payloads     evidence
                              and an in-memory Radar mock

 Bitget chain matching        Fixed in provider-adapters.mjs      Partial
                              and maintain() ; not in
                               worker.mjs ~434/~668

 Social evidence              marketMark() now stores             Partial
 preserved                    providerSocial ,
                              mergeCandidate() keeps it; but
                              mislabelled, and
                              priorityBatch() ignores it

 Bitget skipped 19/24         Real cause was !venueOnly           Fixed, but cadence still
 cycles                       condition; removed in f758627       limited by RC2

 DEX Screener batch           Present and sound (30 per call)     Genuine

 GeckoTerminal multichain     new_pools for 3 networks,           Genuine, discovery only
                              rotating

 Sequential fallback, rate-   At most 1 sequential catch-up       Genuine but
 limit recovery               batch, stops on 429; cooldowns      conservative
                              still up to 30 min

 Solana unavailable-slot      One finalized retry, then returns   Genuine patch
                              no mark

 EVM gap tracking             gapRange returned in result only;   Telemetry, not a fix
                              no backfill

 Zero-HTTP outcome            snapshotOnly skips HTTP, still      Genuine; ‘zero-write’ it is
 sampling                     writes rows through                 not
                              recordAlpha()

 Scheduler telemetry          Adds lag, last ingestion, overdue   Observability only
                              labels

 Budget exhaustion fixed      Not addressed: policy, 2x           Open
                              multiplier, leases unchanged


Verdict: mostly symptom-level patches plus telemetry. The root causes (RC1-RC4) are
untouched.



                                                                                             7 / 17
<PARSED TEXT FOR PAGE: 8 / 17>
7. Database budget verification
Official quotas, Workers Free [V]: DO SQLite 100,000 rows written/day, 5 million rows
read/day, 5 GB storage; DO 100,000 requests/day (includes alarm invocations) and 13,000
GB-s/day; Workers 100,000 requests/day, 50 subrequests per invocation, 10 ms CPU per
HTTP request. Exceeding any limit makes further operations of that type fail; resets 00:00
UTC. Each setAlarm() is one row written, deletes count as rows written, and every index
row update counts as an additional row.

Does rowsWritten already include index writes? Almost certainly yes. Cloudflare
states the final rowsWritten value is used for billing and that index updates count as
rows written. So actual = 2 * rowsWritten in InfraBudget.exec() double counts [V
docs, I conclusion]. Confirm against the dashboard.

Reconciliation of Gemini’s numbers: 13,296 rows x 2 = 26,592 units versus 33,450
reported: 6,858 extra units (25.8%). Source: lease/checkpoint overhead; the code
comment states unused lease capacity is never recovered after a restart, and cron plus
alarms restart the instance often [V comment, I]. At 13,296 actual rows, only about 13% of
the real quota was used when recovery-only mode triggered.

Accounting bypass [V]: 37 uses of raw this.ctx.storage.sql (subscribers,
announcements, audit log, admin sessions, telegram consent) bypass the ledger. So the
ledger over-counts guarded writes and under-counts others. Only the Cloudflare
dashboard is authoritative.

Do not simply raise limits. Replace the model: count cursor.rowsWritten after the fact
(no 2x), route all writes through one wrapper, persist the ledger once per alarm (not per
lease), and reconcile daily with the dashboard figure. Set ceilings by workload class
(section 11).

Write amplification hotspots [V/I]: coverage_v71 rewritten as one blob per pass (cheap
in rows, large in bytes and JSON parse CPU: get() re-parses the string on every call);
per-lease ledger upserts; per-command inserts plus subscriber touch; outcome rows per
horizon; retention deletes (count as writes).


8. Telegram latency analysis
Ranked bottlenecks:

 1. Ack coupled to work [V]. The webhook handler awaits handleTelegramUpdate()
    fully (callback ack, Telegram send, optional live RPC race of 1.2-1.3 s) before returning
    200.




                                                                                           8 / 17
<PARSED TEXT FOR PAGE: 9 / 17>
 2. Same-thread contention [V/I]. The alarm cycle runs up to 45 s and parses up to 260
   payloads plus a large coverage_v71 blob. CPU-bound sections block webhook
   processing; awaits interleave.
 3. Shared mutable commandBudget=128 [V]. Set before a command and reset in
    finally ; concurrent webhook/alarm work sees each other’s value.
 4. Duplicate inbound paths [V]. pollCommands() runs inside the alarm;
    isWebhookActive() calls getWebhookInfo with a 5 s timeout.
 5. Cron every minute keeps the DO warm [I], which also drives duration cost (RC7).
 6. Hops and placement [U]. Vercel rewrite if registered there; DO region placement
    relative to Telegram servers is unmeasured.
 7. Telegram limits [I]. About 1 message/s per chat, about 30/s overall; 429 carries
     retry_after .

Baseline: not measurable by me. The code already records timestamps in
telegram_updates (received_at, started_at, acked_at, sent_at) and a 60-sample ring in
telegramLatencyStats() . Export those before changing anything.

Targets (to be confirmed against measured baseline; do not treat as results):


 Metric                                             p50          p95           p99

 Webhook acknowledgement (Worker receives ->        <=150 ms     <=400 ms      <=800 ms
 200), excluding Telegram network time

 Cached command reply (receipt -> sendMessage       <=600        <=1,000 ms    <=2,000
 resolved)                                          ms                         ms

 Standard research summary from snapshot            <=900        <=2,000       <=3,500 ms
                                                    ms           ms

 Heavy contract research: placeholder reply         <=700        <=1,500 ms    <=2,500
                                                    ms                         ms

 Heavy research completion                          <=12 s       <=25 s        <=45 s

 Duplicate replies / alerts                         0            0             0


Production verification method: (1) baseline export from telegram_updates for 7 days;
(2) scripted probe from the owner chat: 30 x /top10 at 20 s intervals during idle and
during a scheduled scan, same for /check ; (3) compare getWebhookInfo
 pending_update_count , last_error_date ; (4) after each phase, repeat and compute
p50/p95/p99 from SQL; (5) 24 h soak, no step regression above 10%.




                                                                                          9 / 17
<PARSED TEXT FOR PAGE: 10 / 17>
9. Scheduler redesign
Principle: market cost is per API call, not per token (Bitget 100 per call, DEX 30 per call).
Refreshing all 240 tokens costs 3 Bitget calls. Throttling market refresh by research
budget makes no sense.

 • Market clock (own alarm, every 90-120 s, target <=8 s, <=12 subrequests, <=6 rows):
    Bitget batch with per-chain floor (>=20 per chain, remainder by tier score), cold
    tokens every 10 min, DEX fallback only for misses and only when DEX is not cooling.
    Exempt from research budget; protected by its own hard row cap.
 • Research clock (alarm every 5 min, bounded: <=3 GoPlus audits, <=3 identity
    resolutions, <=25 subrequests): value-ordered with aging (priority +=
    overdue/interval, capped) so no queue starves; NO_SOCIAL tokens get market-only
    refresh at the normal cadence, research only on aging slots.
 • Discovery clocks per chain (Solana events, BSC/ETH log cursors with bounded catch-
    up of gapRange ).
 • Overdue recovery: if lag > 2x interval run one market-only catch-up, never stack runs;
    watchdog cron every 5 min re-arms a missing or stale alarm ( getAlarm() null or older
    than 3x interval).
 • Fairness: deficit round-robin per chain; per-chain minimums in every batch.
 • Degradation order when a daily ceiling is approached: stop outcome sampling ->
    stop research -> slow discovery -> keep market refresh and bot (about 8k rows/day).


10. Architecture: current vs recommended
Current: Telegram/Vercel/Worker -> single DO solana (webhook, API, admin, cron tick,
alarm, discovery, market, research, ranking, announcements, subscribers) with data in one
SQLite.

Recommended (migration-safe, data stays put):


 Component         Instance                Responsibility                      Writes

 Core              existing solana         system of record: subscribers,      existing tables
                   (keep name)             announcements, admin, history,
                                           candidates; interactive bot;
                                           public snapshot server; ranking
                                           computed on schedule




                                                                                                10 / 17
<PARSED TEXT FOR PAGE: 11 / 17>
 Component        Instance               Responsibility                     Writes

 Collector        new market             market clock + discovery           marks blob (1
                                         polling; owns provider health      row/pass)
                                         and cooldowns; pushes
                                         compact marks deltas

 Research         new research           bounded audits and identity;       small
                  (phase 3, optional)    pushes audit results

 Worker           n/a                    verify webhook secret in           none
 (stateless)                             constant time, ack-first
                                         forwarding, public reads with
                                         Cache-Control


Why not move data first: DO instances have separate SQLite, so
subscribers/announcements/history would need copying. Split network-bound work first
(it is what blocks the thread); measure; only then consider moving ranking or candidates
(existing backup-restore.mjs with SHA-256 checksum supports verified
merge/replace).

Duration warning [I]: Free allows 13,000 GB-s/day; one always-warm 128 MB DO uses 0.128
x 86,400 = 11,059 GB-s. Several always-active instances would exceed the quota. Each
instance must idle between alarms; the per-minute cron must go.

Immutable snapshots: the collector/core builds snapshot_vN = {seq, builtAt, validUntil,
top10 live/watchlist/strict, per-chain coverage, freshness}. Stored in memory plus one row
per 5 min. Monotonic seq ; receivers ignore stale seq; every user-visible payload shows
 builtAt .

Ack-first Telegram with durable inbox (do not rely on waitUntil):

 1. Worker verifies X-Telegram-Bot-Api-Secret-Token (constant-time), forwards
    {update_id, raw} to core /ingest .
 2. Core inserts into tg_inbox(update_id PK, payload, status='pending',
    attempts, received_at) and arms setAlarm(now) . Durable Object output gating
    holds the response until the write commits, so 200 is returned only after durability [I].
    Duplicate update_id -> 200 and skip.
 3. Processing (alarm or immediate ctx.waitUntil as an optimisation only): pending ->
    processing -> replied . Commands read the snapshot in memory; no upstream
    calls.
 4. Reply sending writes a sending marker with attempt id before sendMessage ; on 429
    sleep retry_after ; on recovery any processing/sending older than 60 s is re-
    queued for commands (duplicate reply is harmless) but marked uncertain for alerts



                                                                                            11 / 17
<PARSED TEXT FOR PAGE: 12 / 17>
    and broadcasts (no automatic resend; shown to the owner).
 5. Heavy /check : send immediate ‘researching’ reply, create
    research_jobs(job_id=update_id) , run with concurrency 1-2 and per-user 20 s
    cooldown, deliver result by editing or sending; retries <=3 with backoff.
 6. Remove pollCommands() when a webhook is active; persist a single tg_mode .
 7. Broadcast outbox: unique (announcement_id, chat_id) , drained at <=15 msgs/s in
    batches of <=40 per invocation (50-subrequest cap), re-arming alarm after 1-2 s.
    Current sendAnnouncementOutbox(15) once per 125-300 s alarm would take 2.3-5.5
    hours for 1,000 subscribers [V arithmetic].

Public caching (strict):

 • Add a separate /api/snapshot endpoint containing only public market data and
    published announcements; Cache-Control: public, s-maxage=30, stale-while-
    revalidate=60 , ETag , body field builtAt . Cache key = path only; no cookies,
    Authorization or X-Telegram-Init-Data forwarded.
 • Keep /api/events (it accepts Telegram init data and can include owner-specific
    fields), /api/admin/* , /api/miniapp/* , /api/telegram/* , wallet-related routes:
     Cache-Control: no-store , never cached. Today vercel.json sets no-store on all
     /api/(.*) ; change it route by route.
 • The Worker lives on workers.dev, where the Cache API is not functional, so use
    Vercel’s edge cache via s-maxage on the rewrite and verify with the x-vercel-cache
    header [I; U on exact behaviour for external rewrites].
 • Invalidation: TTL only (30 s); no manual purge; announcements use a short TTL plus
    builtAt check.



11. Resource calculations (estimates; assumptions stated)
Assumptions: 240 tracked tokens; 500 Telegram commands/day (normal), 2,500 (peak);
about 150 new candidates/day; market pass every 120 s; SQLite rows counted incl. index
(about 2 per indexed write); DO idle linger of 10 s per activation (assumption).

Rows written per day, proposed design:


 Source                                    Normal     Peak        Failure (provider
                                                                  outage)

 Market pass (blob upsert 2 + alarm 1) x   2,160      2,160       2,160
 720

 Snapshot persist                          1,440      1,440       1,440




                                                                                        12 / 17
<PARSED TEXT FOR PAGE: 13 / 17>
 Source                                    Normal       Peak        Failure (provider
                                                                    outage)

 Telegram inbox/outbox/touch (about 8      4,000        20,000      4,000 (rate-limited
 per command)                                                       per user)

 Research/audits (<=3 per 5 min)           1,730        1,730       1,000

 Outcome ledger (horizon rows only)        1,800        3,000       0 (shed first)

 Discovery and cursors                     1,650        3,300       1,000

 Telemetry (state-change only)             580          580         1,200

 Retention deletes                         1,500        3,000       1,500

 Total                                     about        about       about 12k
                                           14.9k        35k

 Share of 100k quota                       about        about       about 12%
                                           15%          35%


Hard stop at 85,000 with the degradation order in section 9. Today: 13,296 real rows were
recorded in the reported period against 33,450 ledger units, so the ledger cap, not
Cloudflare, is the limiter.

Requests/day: cron 1,440 -> 288 (5-minute watchdog); alarms about 720 market + 288
research; webhook 2 per command; public reads capped by CDN TTL at <=2,880 origin
hits per CDN region per endpoint (uncached today: proportional to visitors; poll interval
not verified [U]). Estimated Worker total about 6-10k/day against 100k; DO requests about
5-8k against 100k.

DO duration (estimate): before about 11,000 GB-s if warm all day (85% of 13,000) [I]; after
about 4,000-5,000 GB-s (about 35%) with idle gaps. Measure in the Cloudflare
dashboard.

External calls/day: Bitget about 1,000 (hot+warm every 2 min, cold every 10 min), DEX
fallback <=720, Gecko discovery 864, GoPlus about 1,700, RPC about 1,700. Total about 6k.
Provider quotas for Bitget/Jupiter are [U]; owner must confirm.

Subrequests per invocation: hard cap design <=30 per alarm against the Free limit of 50.
Current alarm (scan + maintenance + 3 audits + Telegram sends) can approach the cap [I];
check logs for ‘Too many subrequests’.

Storage growth: 240 active candidates + 1,200 archived cap + outcome ledger about 1,800
rows/day x about 1 KB = about 2 MB/day (about 0.7 GB/year) before retention; well under
5 GB with the 30-day outcome retention already present.




                                                                                          13 / 17
<PARSED TEXT FOR PAGE: 14 / 17>
Capacity limits: about 1,500 commands/day at peak-safe rows, about 5,000 subscribers
per broadcast at 15 msg/s (about 5.5 min per broadcast), 240 tracked tokens at 2-3 min
freshness. Growth beyond this needs the Paid plan ($5/month) or archival; the plan stays
at zero additional cost.


12. File-by-file implementation plan

 File                                      Change

  src/worker.mjs                           Fix item.chain??chain (lines ~434, ~668) to
                                            item.network??item.chain??chain ; webhook
                                           ack-first via tg_inbox ; remove commandBudget
                                           shared state (pass budget as argument); stop
                                            pollCommands() when webhook mode;
                                           compute ranking on schedule, not on read; split
                                            scheduled() cron to 5-minute watchdog;
                                           route public reads to snapshot

  src/infra-budget.mjs                     Remove 2x; count rowsWritten ; one ledger
                                           write per alarm; separate market ceiling;
                                           degradation order; daily reconciliation field;
                                           wrapper for raw handles

  src/maintenance.mjs                      Split maintain() into marketPass() and
                                            researchPass() ; per-chain floors; remove 120
                                           s guard in favour of the market clock; persist
                                           social claims into candidate payload on first
                                           sighting

  src/provider-adapters.mjs                Single shared Bitget client with per-pass result
                                           cache; log redacted real response shape once
                                           (keys only); keep signing unchanged

  src/research-priority.mjs                Compute priority from applyMark -merged
                                           candidate; NO_SOCIAL market recheck 15 min,
                                           not 60

  src/social.mjs                           Label Bitget claims correctly (‘Bitget token
                                           metadata’)

  src/ranking.mjs , competitive-           Per-field evidence TTLs (needs owner sign-off);
 alpha.mjs                                 adverse-evidence latching retained; keep
                                           reviewed-record requirement for ‘Elite’ label
                                           only

  src/adaptive-tiers.mjs                   Fix chainHotFresh ; add cold-tier slow refresh



                                                                                            14 / 17
<PARSED TEXT FOR PAGE: 15 / 17>
 File                                       Change

  src/announcements.mjs                     Outbox drain independent of research alarm,
                                            <=40 per invocation

  vercel.json                               Route-specific headers; /api/snapshot
                                            cacheable; all auth/admin/telegram/miniapp
                                             no-store

  wrangler.jsonc                            Cron */5 * * * * ; add DO binding names
                                            MARKET (and later RESEARCH ) with new
                                            migration tag

  test/                                     Contract tests from a real redacted Bitget
                                            sample; webhook idempotency/crash tests;
                                            budget accounting tests; cache-header tests




13. Migration and rollback
Phase 0 (no behaviour change): export via /api/admin/export (SHA-256 checksum),
record a DO point-in-time-recovery bookmark (30-day PITR is available for SQLite DOs),
export telegram_updates latency, confirm release equals HEAD.

Phase 1 (same instance, additive): chain-key fix, budget accounting, cron 5 min, tg_inbox
table (new table, no schema break). Feature flag TG_ACK_FIRST=off|shadow|on ; shadow
logs both paths without sending twice.

Phase 2: add market instance via new migration tag; flag MARKET_SPLIT=off|shadow|on ;
in shadow the old maintenance still writes, collector only logs diffs for 24 h; switch when
freshness >= target for 24 h; old path kept behind flag for 7 days.

Phase 3 (optional): move ranking/research only if core is still contended.

Rollback: every phase is a flag flip plus redeploy of the previous commit; new tables are
additive and ignored by old code; no data deleted. Subscribers, announcements, wallet
info and research records never move in phases 1-2.


14. Production acceptance criteria and security regression
Acceptance (24 h window, measured):

 • Market freshness: >=95% of hot+warm tokens with a mark <=180 s old; max gap
    <=240 s; all three chains each >=90%.
 • Telegram targets in section 8 met; zero duplicate replies/alerts ( update_id and
    broadcast unique keys).



                                                                                          15 / 17
<PARSED TEXT FOR PAGE: 16 / 17>
 • Rows written <=40% of quota (normal), hard stop never reached; DO duration <=50%
    of quota; no ‘Too many subrequests’.
 • Missed-alarm recovery: kill/delay test returns to schedule within 2 intervals.
 • Rollback rehearsed once.
Security regression (must all pass before any phase ships):

 • Webhook secret check unchanged: missing/short/mismatched -> 401, constant-time
    compare.
 • Admin session/token endpoints never cached; Cache-Control: no-store asserted
    in tests; no Set-Cookie , Authorization or init data reaches cached routes.
 • Public snapshot contains no subscriber ids, wallet data, admin fields or secrets
    (schema allow-list test).
 • Internal DO routes ( /internal/* ) not reachable from the public Worker handler;
    inter-instance calls signed (HMAC with seq).
 • Mint/freeze authority, honeypot, sell-tax (>=20%), holder/insider/sniper/bundler
    limits and adverse-evidence latching unchanged; tests for each.
 • No trading, broadcasting or token launch code paths added; secrets never logged
    (existing redaction tests kept).


15. Prioritized roadmap
P0 (before any launch): RC1 decision (reviews vs relabel) and evidence TTL policy sign-
off; budget accounting fix; market clock decoupled from research budget; ack-first
Telegram with inbox; chain-key fix; baseline measurements.

P1: collector instance; NO_SOCIAL fix and social persistence; announcement outbox
pacing; public snapshot caching; cron to 5 minutes; shared Bitget client; captured real
Bitget sample and contract tests.

P2: research instance if needed; tierSummary and label fixes; outcome ledger
compaction; EVM gap back-fill; Honeypot.is implementation if intended; documentation
cleanup (about 20 overlapping mission/status files).


16. GRADAR launch readiness and owner actions
Verdict: not ready. Blocking: strict Top 10/Elite cannot populate (RC1); freshness target
unattainable (RC2); Telegram latency unmeasured and structurally coupled (RC4); admin
Error 1010 fix and Worker deploy of HEAD unconfirmed; no measured production
evidence.




                                                                                          16 / 17
<PARSED TEXT FOR PAGE: 17 / 17>
Owner actions (no code needed): (1) share Cloudflare dashboard figures: rows written,
DO requests, GB-s for the last 3 days; (2) run getWebhookInfo and tell me the registered
URL plus last_error_message ; (3) confirm the GitHub Actions run for f758627 passed
and /api/events release equals it; (4) export telegram_updates timings; (5) provide
one redacted raw Bitget batchGetBaseInfo response; (6) check Bitget and Jupiter plan
quotas and terms; (7) decide RC1 option A or B; (8) approve the per-field evidence TTL
policy before it touches ranking.




                                                                                      17 / 17