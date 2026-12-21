import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import worker, { Radar, MarketCollector } from "../src/worker.mjs";
import { rankPicks, assessPick, EVIDENCE_TTLS, evaluateFieldFreshness, isRiskInvalidated } from "../src/ranking.mjs";
import { signInternalDelta, verifyInternalDelta } from "../src/collector.mjs";
import { bitgetMultiChainBatch } from "../src/provider-adapters.mjs";
import { page } from "../src/dashboard.mjs";

const SOL_MINT = "So11111111111111111111111111111111111111112";
const SOL_PAIR = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const EVM_MINT = "0x55d398326f99059ff775485246999027b3197955";
const EVM_PAIR = "0x1111111111111111111111111111111111111111";

function makeRealSql() {
  const db = new DatabaseSync(":memory:");
  const sql = {
    get databaseSize() { return 4096; },
    exec(query, ...args) {
      if (args.length === 0 && /^\s*(CREATE|PRAGMA)\b/i.test(query)) {
        db.exec(query);
        return { rowsWritten: 0, *[Symbol.iterator]() {} };
      }
      const stmt = db.prepare(query);
      if (/^\s*SELECT\b/i.test(query)) {
        const rows = stmt.all(...args);
        return Object.assign(rows, { rowsRead: rows.length });
      }
      const res = stmt.run(...args);
      return { rowsWritten: Number(res.changes), *[Symbol.iterator]() {} };
    },
  };
  return { db, sql };
}

function baseQualifiedSol(now) {
  const marketAt = new Date(now - 60_000).toISOString();      // 1m old (<=240s)
  const sellAt = new Date(now - 600_000).toISOString();       // 10m old (<=15m)
  const controlsAt = new Date(now - 4 * 3600_000).toISOString(); // 4h old (<=6h)
  return {
    network: "solana",
    mint: SOL_MINT,
    name: "AlphaToken",
    symbol: "ALPH",
    transactionConfirmed: true,
    poolCreatedAt: new Date(now - 3600_000).toISOString(),
    checkedAt: controlsAt,
    authorities: { mintRevoked: true, freezeRevoked: true, checkedAt: controlsAt },
    holders: { complete: true, top10OwnerPct: 12 },
    creatorHoldingPct: 2,
    assessment: { flags: [] },
    sellability: { state: "simulation-passed", checkedAt: sellAt, priceImpactPct: 1.5 },
    liveMarket: { priceUsd: 1.25, liquidityUsd: 75000, checkedAt: marketAt, source: "DEX Screener", pairAddress: SOL_PAIR },
    socialEvidence: { x: "https://x.com/alphatoken" },
  };
}

test("Option B: Public Top 10 accepts autonomous research-qualified token WITHOUT manual review while Elite Gems still requires independent review", () => {
  const now = Date.parse("2026-12-19T18:00:00Z");
  const candidate = baseQualifiedSol(now);
  const ranked = rankPicks([candidate], [], now);
  assert.equal(ranked.policy, "option-b-v4");
  assert.equal(ranked.publicTop10.length, 1);
  assert.equal(ranked.publicTop10[0].tier, "autonomous-qualified");
  assert.equal(ranked.publicTop10ByChain.solana.length, 1);
  assert.equal(ranked.elite.length, 0, "Elite Gems must still require independent maintainer review");
  assert.equal(ranked.overall.length, 0);
});

test("Option B: Mandatory safety gates fail closed (honeypot, high tax, missing sell/controls, stale market, liquidity drop, unverified watchlist)", () => {
  const now = Date.parse("2026-12-19T18:00:00Z");
  const good = baseQualifiedSol(now);

  // Market > 240s fails
  assert.equal(assessPick({ ...good, liveMarket: { ...good.liveMarket, checkedAt: new Date(now - 241_000).toISOString() } }, null, now).autonomousQualified, false);
  // Sell simulation > 15m fails
  assert.equal(assessPick({ ...good, sellability: { ...good.sellability, checkedAt: new Date(now - 901_000).toISOString() } }, null, now).autonomousQualified, false);
  // Controls > 6h fails
  const staleCtrl = new Date(now - 6 * 3600_000 - 1000).toISOString();
  assert.equal(assessPick({ ...good, checkedAt: staleCtrl, authorities: { ...good.authorities, checkedAt: staleCtrl } }, null, now).autonomousQualified, false);
  // Risk-triggered liquidity drop >= 40% invalidates immediately
  const dropped = assessPick({ ...good, liquidityDropPct: 45 }, null, now);
  assert.equal(dropped.autonomousQualified, false);
  assert.equal(dropped.tier, "rejected");
  assert.equal(isRiskInvalidated({ ...good, liquidityDropPct: 45 }), true);
  // High sell tax > 5% invalidates immediately
  assert.equal(assessPick({ ...good, sellability: { ...good.sellability, sellTax: 12 } }, null, now).autonomousQualified, false);
  // Honeypot / blocked sell invalidates immediately
  assert.equal(assessPick({ ...good, thirdPartyRisk: { isHoneypot: true } }, null, now).tier, "rejected");
  // Mint not revoked invalidates immediately
  assert.equal(assessPick({ ...good, authorities: { ...good.authorities, mintRevoked: false } }, null, now).tier, "rejected");
  // Unverified watchlist token (no controls, no sell sim, no holders) is NOT promoted into Public Top 10
  const watchlistOnly = {
    network: "solana",
    mint: SOL_MINT,
    name: "WatchlistOnly",
    poolCreatedAt: new Date(now - 60_000).toISOString(),
    liveMarket: good.liveMarket,
    socialEvidence: good.socialEvidence,
  };
  const wl = assessPick(watchlistOnly, null, now);
  assert.equal(wl.liveLead, true);
  assert.equal(wl.autonomousQualified, false);
  assert.equal(wl.tier, "live-watchlist");

  // EVM requires complete evmContractAudit & sellTax <= 5
  const evmGood = {
    network: "bsc",
    mint: EVM_MINT,
    name: "BscToken",
    symbol: "BT",
    poolCreatedAt: new Date(now - 3600_000).toISOString(),
    evmContractAudit: { complete: true, ownerControlsClear: true, checkedAt: new Date(now - 3600_000).toISOString() },
    sellability: { state: "simulation-passed", sellTax: 2, checkedAt: new Date(now - 300_000).toISOString() },
    holders: { complete: true, top10OwnerPct: 14 },
    creatorHoldingPct: 1,
    assessment: { flags: [] },
    liveMarket: { priceUsd: 2.5, liquidityUsd: 90000, checkedAt: new Date(now - 30_000).toISOString(), source: "DEX Screener", pairAddress: EVM_PAIR },
    socialEvidence: { website: "https://bsctoken.example" },
  };
  assert.equal(assessPick(evmGood, null, now).autonomousQualified, true);
  assert.equal(assessPick({ ...evmGood, sellability: { ...evmGood.sellability, sellTax: 8 } }, null, now).autonomousQualified, false);

  const ff = evaluateFieldFreshness(good, now);
  assert.equal(ff.market, true);
  assert.equal(ff.sellability, true);
  assert.equal(ff.controls, true);
  assert.equal(EVIDENCE_TTLS.marketMs, 240_000);
  assert.equal(EVIDENCE_TTLS.sellabilityMs, 900_000);
  assert.equal(EVIDENCE_TTLS.controlsMs, 21_600_000);
});

test("Workload isolation: MarketCollector HMAC-signed delta verifies signature, timestamp skew, monotonic seq, and blocks public /internal/* routes", async () => {
  const secret = "internal-hmac-secret-32-chars-minimum!!";
  const now = Date.now();
  const payload = { seq: 5, at: new Date(now).toISOString(), marks: [{ network: "solana", mint: SOL_MINT, liveMarket: { priceUsd: 150, checkedAt: new Date(now).toISOString(), source: "Bitget Web3" } }] };
  const signed = await signInternalDelta(secret, payload, now);

  // Valid signature accepted
  const ok = await verifyInternalDelta(secret, new Headers(signed.headers), signed.body, { now, lastSeq: 4 });
  assert.equal(ok.ok, true);
  assert.equal(ok.duplicate, false);
  assert.equal(ok.seq, 5);

  // Duplicate/stale seq rejected as idempotent skip
  const dup = await verifyInternalDelta(secret, new Headers(signed.headers), signed.body, { now, lastSeq: 5 });
  assert.equal(dup.ok, true);
  assert.equal(dup.duplicate, true);

  // Tampered body rejected 401
  const badSig = await verifyInternalDelta(secret, new Headers(signed.headers), signed.body.replace("150", "999"), { now, lastSeq: 0 });
  assert.equal(badSig.ok, false);
  assert.equal(badSig.status, 401);

  // Expired timestamp rejected 401
  const expired = await verifyInternalDelta(secret, new Headers(signed.headers), signed.body, { now: now + 300_000, lastSeq: 0 });
  assert.equal(expired.ok, false);
  assert.equal(expired.status, 401);

  // Public worker.fetch() MUST NOT expose /internal/* or /collector-delta
  const pubRes = await worker.fetch(new Request("https://gemradar-ai.pawansatoshi.workers.dev/internal/collector-delta", { method: "POST" }), {});
  assert.equal(pubRes.status, 405);
  const pubGet = await worker.fetch(new Request("https://gemradar-ai.pawansatoshi.workers.dev/collector-delta"), {});
  assert.equal(pubGet.status, 404);

  // End-to-end Radar DO accepts signed delta once and ignores replay
  const { sql } = makeRealSql();
  const radar = new Radar({ storage: { sql, getAlarm: async () => null, setAlarm: async () => {} } }, { MARKET_SPLIT: "on", INTERNAL_DELTA_SECRET: secret });
  const r1 = await radar.fetch(new Request("https://internal/collector-delta", { method: "POST", headers: signed.headers, body: signed.body }));
  assert.equal(r1.status, 200);
  const b1 = await r1.json();
  assert.equal(b1.applied, 1);
  assert.equal(b1.seq, 5);
  const r2 = await radar.fetch(new Request("https://internal/collector-delta", { method: "POST", headers: signed.headers, body: signed.body }));
  const b2 = await r2.json();
  assert.equal(b2.duplicate, true);
  assert.equal(typeof MarketCollector, "function");
});

test("RC11: Redacted Bitget contract fixtures test array/list/items shapes, missing price negative control, and HTTP 403 isolation", async () => {
  const origFetch = globalThis.fetch;
  const env = { BITGET_WEB3_API_KEY: "test-key", BITGET_WEB3_API_SECRET: "test-secret" };
  try {
    // Variant 1: code=0 with data.list, one valid item + one missing-price item (must be dropped)
    globalThis.fetch = async () => new Response(JSON.stringify({
      code: 0,
      data: {
        list: [
          { chain: "sol", contract: SOL_MINT, name: "SOL", symbol: "SOL", price: "145.5", liquidity: "5000000" },
          { chain: "bnb", contract: EVM_MINT, name: "NoPrice", symbol: "NP", liquidity: "1000" },
        ],
      },
    }), { status: 200 });
    const v1 = await bitgetMultiChainBatch([{ chain: "solana", mint: SOL_MINT }, { chain: "bsc", mint: EVM_MINT }], env, { now: Date.now() });
    assert.equal(v1.ok, true);
    assert.equal(v1.returnedCount, 2);
    assert.equal(v1.pricedCount, 1);
    assert.equal(v1.items.length, 1);
    assert.equal(v1.schemaSample.dataKeys.includes("list"), true);

    // Variant 2: HTTP 403 preserves explicit degraded/blocked-403 state with zero fabricated prices
    globalThis.fetch = async () => new Response("Forbidden", { status: 403 });
    const v2 = await bitgetMultiChainBatch([{ chain: "solana", mint: SOL_MINT }], env, { now: Date.now() });
    assert.equal(v2.ok, false);
    assert.equal(v2.http, 403);
    assert.equal(v2.authState, "blocked-403");
    assert.equal(v2.items.length, 0);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("Dashboard uses cached /api/snapshot for public polling and tgInboxStats reports shadow/ack metrics", () => {
  assert.ok(page.includes('fetch("/api/snapshot"'), "Public dashboard must fetch cached /api/snapshot");
  assert.ok(page.includes("If-None-Match"), "Public dashboard must send If-None-Match for 304 revalidation");
  assert.ok(page.includes("hydrateFromSnapshot"), "Public dashboard must hydrate UI state from /api/snapshot");

  const { sql } = makeRealSql();
  const radar = new Radar({ storage: { sql, getAlarm: async () => null, setAlarm: async () => {} } }, { TG_ACK_FIRST: "shadow" });
  const now = Date.now();
  radar.ctx.storage.sql.exec(
    "INSERT INTO tg_inbox(update_id,chat_id,kind,payload,status,received_at,acked_at,trace_id) VALUES(?,?,?,?,?,?,?,?)",
    501, "1", "message", "{}", "shadow", new Date(now - 25).toISOString(), new Date(now).toISOString(), "tr-s1"
  );
  const st = radar.tgInboxStats();
  assert.equal(st.mode, "shadow");
  assert.equal(st.counts.shadow, 1);
  assert.equal(st.sampleCount, 1);
  assert.ok(st.p50AckMs >= 20 && st.p50AckMs <= 100);
});

import { competitiveRank, V4_CONFIG } from "../src/competitive-alpha.mjs";
test("Worker strict competition exposes Option B separately and expires the earliest evidence", () => {
  const now = Date.now(), e = baseQualifiedSol(now);
  const rank = (token, at=now) => competitiveRank([token], [], at, {}, {...V4_CONFIG, strict:true});
  const r = rank(e);
  assert.equal(r.publicTop10.length, 1);
  assert.equal(r.publicTop10ByChain.solana[0].publicExpiresAt, now+180000);
  assert.equal(r.overall.length, 0);
  assert.equal(rank(e,now+180001).publicTop10.length, 0);
  assert.equal(rank({...e,sellability:null}).publicTop10.length, 0);
  assert.equal(rank({...e,thirdPartyRisk:{materialFlag:true}}).publicTop10.length, 0);
});

test("shadow mirrors one real batch through signed DO delivery without a second provider fetch or core mutation",async()=>{
 const env={MARKET_SPLIT:"shadow",INTERNAL_DELTA_SECRET:"test-only-local-internal-signing-key"};
 const core=new Radar({storage:{sql:makeRealSql().sql}},env);
 const before=core.get("coverage_v71");
 let calls=0;
 env.RADAR={idFromName:x=>x,get:()=>({fetch:(url,opts)=>{calls++;return core.fetch(new Request(url,opts));}})};
 const collector=new MarketCollector({storage:{sql:makeRealSql().sql}},env);
 const items=[baseQualifiedSol(Date.now())];
 const res=await collector.fetch(new Request("https://internal/mirror",{method:"POST",body:JSON.stringify({items})}));
 assert.equal((await res.json()).delivered,true);
 assert.equal(calls,1);
 assert.deepEqual(core.get("coverage_v71"),before);
 assert.equal(core.get("collector_last_seq"),null);
 assert.equal((await collector.collect([{chain:"solana",mint:SOL_MINT}])).state,"disabled");
});

test("signed deltas cannot activate the collector when MARKET_SPLIT is unset",async()=>{
 const secret="test-only-local-internal-signing-key";
 const radar=new Radar({storage:{sql:makeRealSql().sql}},{INTERNAL_DELTA_SECRET:secret});
 const signed=await signInternalDelta(secret,{seq:1,marks:[]});
 const res=await radar.fetch(new Request("https://internal/collector-delta",{method:"POST",headers:signed.headers,body:signed.body}));
 assert.equal(res.status,403);
 assert.equal(radar.get("collector_last_seq"),null);
});
