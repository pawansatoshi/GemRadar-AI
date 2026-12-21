import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { bitgetMultiChainBatch } from "../src/provider-adapters.mjs";
import { maintain } from "../src/maintenance.mjs";
import { curveBatch } from "../src/venue-coverage.mjs";
import { scanFinalizedPairs } from "../src/evm-events.mjs";
import { buildRefreshSchedule } from "../src/schedule-telemetry.mjs";

const SOL_MINT = "So11111111111111111111111111111111111111112";
const BSC_MINT = "0x55d398326f99059ff775485246999027b3197955";
const ETH_MINT = "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48";

test("bitgetMultiChainBatch parses short tags, canonical names, chainId, and missing chain via contract fallback", async () => {
  const now = Date.parse("2026-12-19T16:40:00Z");
  const env = { BITGET_WEB3_API_KEY: "test-key", BITGET_WEB3_API_SECRET: "test-secret" };
  const fetcher = async () =>
    new Response(
      JSON.stringify({
        status: 0,
        data: {
          items: [
            // Missing chain tag -> resolved from requestedByContract!
            { contract: SOL_MINT, name: "Wrapped SOL", symbol: "SOL", price: "145.2", liquidity: "900000", holders: 50000, twitter: "https://x.com/solana" },
            // Numeric chainId -> resolved to bsc
            { chainId: 56, contract: BSC_MINT, name: "Tether BSC", symbol: "USDT", price: "1.0", liquidity: "5000000", top10_holder_percent: 12.5 },
            // Canonical chain name -> resolved to ethereum
            { chain: "ethereum", contract: ETH_MINT, name: "USD Coin", symbol: "USDC", price: "1.0", liquidity: "8000000" },
          ],
        },
      }),
      { status: 200, headers: { "content-type": "application/json" } }
    );
  const res = await bitgetMultiChainBatch(
    [
      { chain: "solana", mint: SOL_MINT },
      { chain: "bsc", mint: BSC_MINT },
      { chain: "ethereum", mint: ETH_MINT },
    ],
    env,
    { fetcher, now }
  );
  assert.equal(res.ok, true);
  assert.equal(res.requestedCount, 3);
  assert.equal(res.returnedCount, 3);
  assert.equal(res.pricedCount, 3);
  assert.equal(res.holdersCount, 2);
  assert.equal(res.socialCount, 1);
  assert.deepEqual(res.byChain, { solana: 1, bsc: 1, ethereum: 1 });
  assert.equal("requestedKeys" in res, false);
});

test("maintain() runs consolidated Bitget batch even on venueOnly passes and preserves socialClaims + lastMarketIngestionAt", async () => {
  const now = Date.parse("2026-12-19T16:40:00Z");
  const db = new DatabaseSync(":memory:");
  db.exec(
    "CREATE TABLE state(k TEXT PRIMARY KEY,v TEXT NOT NULL);" +
      "CREATE TABLE competitive_candidates(k TEXT PRIMARY KEY,chain TEXT NOT NULL,state TEXT NOT NULL,firstSeen TEXT NOT NULL,lastSeen TEXT NOT NULL,due TEXT NOT NULL,lastAttempt TEXT,retries INTEGER NOT NULL DEFAULT 0,payload TEXT NOT NULL);" +
      "CREATE TABLE evm_pools(network TEXT NOT NULL,mint TEXT NOT NULL,observed TEXT NOT NULL,payload TEXT NOT NULL,PRIMARY KEY(network,mint));"
  );
  const cand = {
    network: "solana",
    mint: SOL_MINT,
    name: "Wrapped SOL",
    symbol: "SOL",
    observedAt: new Date(now - 600_000).toISOString(),
    firstObserved: new Date(now - 600_000).toISOString(),
    lastSeen: new Date(now - 60_000).toISOString(),
  };
  db.prepare("INSERT INTO competitive_candidates VALUES(?,?,?,?,?,?,?,?,?)").run(
    `solana:${SOL_MINT}`, "solana", "RESEARCH_PENDING", cand.firstObserved, cand.lastSeen, new Date(now - 1000).toISOString(), null, 0, JSON.stringify(cand)
  );
  const store = new Map();
  // Seed a prior full pass on the SAME release so this pass is strictly venueOnly: true!
  store.set("coverage_v71", {
    release: "rel-test",
    sequence: 1,
    lastFull: 1,
    scan: 1,
    started: now - 300_000,
    marks: {},
    attempts: {},
    assetBackoff: {},
    sources: {},
  });
  store.set("provider_cooldown_api.dexscreener.com", { retryAt: now + 600_000, reason: "HTTP 429" });
  let bitgetCalls = 0;
  let dexCalls = 0;
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.includes("bopenapi.bgwapi.io")) {
      bitgetCalls++;
      return new Response(
        JSON.stringify({
          status: 0,
          data: [
            { chain: "sol", contract: SOL_MINT, name: "Wrapped SOL", symbol: "SOL", price: "145.5", liquidity: "1200000", twitter: "https://x.com/solana", website: "https://solana.com" },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    }
    if (u.includes("api.dexscreener.com")) {
      dexCalls++;
      return new Response("Too Many Requests", { status: 429 });
    }
    return new Response("{}", { status: 200, headers: { "content-type": "application/json" } });
  };
  try {
    const radar = {
      env: { BITGET_WEB3_API_KEY: "k", BITGET_WEB3_API_SECRET: "s", PREVIEW_MODE: false },
      sql: {
        exec(q, ...args) {
          const stmt = db.prepare(q);
          return /^\s*SELECT/i.test(q) ? stmt.all(...args) : stmt.run(...args);
        },
      },
      infra: {
        pace: () => ({ stride: 8, delayMs: 125_000 }),
        status: () => ({ day: "2026-12-19", spentUnits: 12000, reportedSqlRowsThisInstance: 4, lastCheckpoint: { units: 40 } }),
      },
      settings: () => ({ paused: false }),
      get: (k) => store.get(k) ?? null,
      put: (k, v) => store.set(k, v),
      protectedCandidates: () => new Set(),
      eventSources: () => ({}),
      providerJSON: async () => { dexCalls++; return { ok: false, state: "cooldown", reason: "HTTP 429" }; },
      runAdapter: async (_key, _host, exec) => exec({ now, prior: null }),
      venueSol: async () => ({ state: "ok", marks: [], curveState: "no comparable quote" }),
      maintenanceSol: async () => ({ state: "ok", marks: [], curveState: "no comparable quote" }),
      ingestCompetitive: () => {},
      trimCompetitive: () => {},
      top10: () => ({
        qualified: 0,
        intelligence: {
          coverage: {
            solana: { tracked: 1, fresh: 1, provisional: 0 },
            bsc: { tracked: 0, fresh: 0, provisional: 0 },
            ethereum: { tracked: 0, fresh: 0, provisional: 0 },
          },
          groups: {},
        },
      }),
    };
    await maintain(radar, "rel-test", now);
    const cov = store.get("coverage_v71");
    assert.equal(cov.venueOnly, true);
    assert.equal(bitgetCalls, 1, "Bitget must still execute on venueOnly passes");
    assert.equal(dexCalls, 0, "DEX Screener must not be called while cooling");
    assert.equal(cov.sources.bitget.state, "ok");
    assert.equal(cov.sources.bitget.pricedCount, 1);
    assert.equal(cov.sources.bitget.socialCount, 1);
    assert.ok(cov.lastMarketIngestionAt, "lastMarketIngestionAt must be recorded");
    const mark = cov.marks[`solana:${SOL_MINT}`];
    assert.ok(mark.providerSocial?.links?.includes("https://x.com/solana"), "Bitget socialClaims must be preserved");
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("curveBatch recovers gracefully from slotUnavailable confirmed slot via single finalized fallback", async () => {
  const methods = [];
  const read = async (method, params) => {
    methods.push({ method, params });
    if (method === "getMultipleAccounts") {
      return { context: { slot: params[1].commitment === "finalized" ? 483469600 : 483469674 }, value: [null, null, null] };
    }
    if (method === "getBlockTime" && params[0] === 483469674) {
      const err = new Error("Block not available for slot 483469674");
      err.slotUnavailable = true;
      throw err;
    }
    if (method === "getBlockTime" && params[0] === 483469600) {
      return Math.floor(Date.now() / 1000) - 10;
    }
    return null;
  };
  const marks = await curveBatch(
    [{ transactionConfirmed: true, curveTokenAccount: SOL_MINT, curveAddress: SOL_MINT, mint: SOL_MINT }],
    read,
    { usd: 150, observedAt: new Date().toISOString() }
  );
  assert.deepEqual(marks, []);
  const multiCalls = methods.filter((m) => m.method === "getMultipleAccounts");
  assert.equal(multiCalls.length, 2);
  assert.equal(multiCalls[1].params[1].commitment, "finalized");
});

test("buildRefreshSchedule handles recovery-only, reads coverage fallback, and never reports overdue as recent", () => {
  const now = Date.parse("2026-12-19T16:40:00Z");
  const overdue = buildRefreshSchedule({
    previewMode: false,
    now,
    nextAlarm: now - 45_000,
    infrastructure: { mode: "recovery-only" },
    top10: {
      at: new Date(now - 60_000).toISOString(),
      intelligence: {
        coverage: {
          solana: { tracked: 135, fresh: 1, latestAt: new Date(now - 30_000).toISOString() },
          bsc: { tracked: 58, fresh: 0, latestAt: null },
          ethereum: { tracked: 47, fresh: 0, latestAt: null },
        },
      },
    },
    scheduler: {
      actualStartAt: new Date(now - 10_000).toISOString(),
      actualEndAt: new Date(now - 5_000).toISOString(),
      schedulerLagMs: 12_345,
      lastMarketIngestionAt: new Date(now - 30_000).toISOString(),
    },
  });
  assert.equal(overdue.recoveryMode, true);
  assert.equal(overdue.paced, true);
  assert.equal(overdue.nextCheckState, "overdue");
  assert.equal(overdue.overdueMs, 45_000);
  assert.equal(overdue.overallLabel, "Update overdue — recovery scheduled");
  assert.equal(overdue.chains.solana.total, 135);
  assert.equal(overdue.chains.solana.fresh, 1);
  assert.equal(overdue.chains.bsc.total, 58);
  assert.equal(overdue.chains.ethereum.total, 47);
  assert.equal(overdue.schedulerLagMs, 12_345);
});

test("scanFinalizedPairs records gapRange and sampled-head coverageMode while enforcing Alchemy 10-block chunk cap", async () => {
  const chunksSeen = [];
  const fetcher = async (_url, init) => {
    const body = JSON.parse(init.body);
    if (body.method === "eth_chainId") return new Response(JSON.stringify({ id: 1, result: "0x38" }), { status: 200 });
    if (body.method === "eth_getBlockByNumber") return new Response(JSON.stringify({ id: 1, result: { number: "0x1000", hash: "0x" + "a".repeat(64) } }), { status: 200 });
    if (body.method === "eth_getLogs") {
      const f = Number.parseInt(body.params[0].fromBlock, 16);
      const t = Number.parseInt(body.params[0].toBlock, 16);
      chunksSeen.push(t - f + 1);
      return new Response(JSON.stringify({ id: 1, result: [] }), { status: 200 });
    }
    return new Response("{}", { status: 200 });
  };
  const res = await scanFinalizedPairs("bsc", 100, {
    provider: "alchemy://bsc",
    env: { ALCHEMY_API_KEY: "test-key" },
    fetcher,
  });
  assert.equal(res.ok, true);
  assert.equal(res.coverageMode, "sampled-head");
  assert.ok(res.skipped > 0);
  assert.ok(res.gapRange && res.gapRange.from === 101 && res.gapRange.to > 101);
  assert.ok(chunksSeen.every((size) => size <= 10), "Alchemy eth_getLogs chunk must stay <= 10 blocks");
});

import {priorityDelay,priorityMarket} from "../src/maintenance.mjs";
test("priority alarm schedules ahead of a 536s heavy clock only with sufficient reserve",()=>{
 const infra={status:()=>({coverageLimit:38000,spentUnits:30000,mode:"recovery-only"})};
 assert.equal(priorityDelay(infra,22*3600000,536000),105000);
 assert.equal(priorityDelay(infra,22*3600000,50000),50000);
 assert.equal(priorityDelay(infra,0,536000),536000);
 infra.status=()=>({coverageLimit:38000,spentUnits:37500,mode:"recovery-only"});
 assert.equal(priorityDelay(infra,22*3600000,536000),536000);
});
test("one priority call refreshes three chains, preserves expiry and skips immediate replay",async()=>{
 const now=Date.now(),rows=[SOL_MINT,BSC_MINT,ETH_MINT].map((mint,i)=>{
  const network=["solana","bsc","ethereum"][i];
  return {k:network+":"+mint,payload:JSON.stringify({network,mint,kind:"provider-pool",name:"Token"})};
 });
 let cov={started:now-105000,marks:{}},calls=0;
 const radar={get:k=>k==="coverage_v71"?cov:null,put:(k,v)=>{cov=v},sql:{exec:()=>rows},
  protectedCandidates:()=>new Set(rows.map(x=>x.k)),bitgetBatchShared:async entries=>{
   calls++;
   return {ok:true,items:entries.map(({chain,mint})=>({network:chain,mint,liveMarket:{priceUsd:1,source:"Bitget",checkedAt:new Date(now-1000).toISOString()}}))};
  }};
 await priorityMarket(radar,now,now+430000);
 assert.equal(cov.priorityUpdated,3);
 assert.equal(cov.lastMarketIngestionAt,new Date(now-1000).toISOString());
 await priorityMarket(radar,now+1000,now+430000);
 assert.equal(calls,1);
});

import {pendingRanges,commitFinalizedScan} from "../src/evm-events.mjs";
test("bounded finalized recovery leaves failed ranges intact and retains new gaps before advancing",async()=>{
 const gap={from:101,to:158};
 let failed=true;
 const fetcher=async(_,init)=>{
  const {method,params}=JSON.parse(init.body);
  if(method==="eth_chainId")return Response.json({id:1,result:"0x38"});
  if(method==="eth_getBlockByNumber")return Response.json({id:1,result:{number:"0x1000",hash:"0x"+"a".repeat(64)}});
  if(params[0].fromBlock==="0x65"&&failed)return new Response("",{status:429});
  return Response.json({id:1,result:[]});
 };
 const scan=()=>scanFinalizedPairs("bsc",200,{gap,fetcher});
 const first=await scan();
 assert.equal(first.recoveredRange,null);
 assert.ok(first.retryAt>0);
 failed=false;
 const next=await scan();
 assert.deepEqual(next.recoveredRange,{from:101,to:110});
 const state=new Map([["evm_gaps_bsc",[gap]]]);
 commitFinalizedScan({get:k=>state.get(k),put:(k,v)=>state.set(k,v)},"bsc",next);
 assert.deepEqual(state.get("evm_gaps_bsc"),[{from:111,to:158},next.gapRange]);
 assert.equal(state.get("evm_event_cursor_bsc"),4096);
 const many=Array.from({length:80},(_,i)=>({from:i*4,to:i*4+1}));
 const compact=pendingRanges(many);
 assert.equal(compact.length,64);
 assert.ok(many.every(x=>compact.some(y=>y.from<=x.from&&y.to>=x.to)));
});

import { applyMark as applyMaintMark, coverageSummary as maintCoverageSummary, freshnessCostReport as maintFreshnessCostReport } from "../src/maintenance.mjs";

test("maintenance coverage freshness stays strictly <180s while priorityDelay bridges 121s-210s inside 240s market TTL", () => {
  const now = Date.parse("2026-12-21T10:50:19.000Z");
  const at179 = new Date(now - 179000).toISOString();
  const at181 = new Date(now - 181000).toISOString();
  const base = { network: "solana", mint: SOL_MINT, kind: "provider-pool", name: "Test", observedAt: new Date(now - 600000).toISOString() };
  const row179 = applyMaintMark(base, { network: "solana", mint: SOL_MINT, kind: "provider-pool", liveMarket: { priceUsd: 1, liquidityUsd: 5000, pairAddress: "pair-1", venue: "Raydium", source: "Bitget Web3", checkedAt: at179 } }, now);
  const row181 = applyMaintMark(base, { network: "solana", mint: SOL_MINT, kind: "provider-pool", liveMarket: { priceUsd: 1, liquidityUsd: 5000, pairAddress: "pair-1", venue: "Raydium", source: "Bitget Web3", checkedAt: at181 } }, now);
  assert.equal(row179.liveMarket?.checkedAt, at179);
  assert.equal(row181.liveMarket, undefined);
  assert.equal(maintCoverageSummary([row179], now).solana.fresh, 1);
  assert.equal(maintCoverageSummary([row181], now).solana.fresh, 0);
});

test("priorityDelay schedules affordable 121s-210s refreshes inside 240s TTL while respecting reserve and ceiling", () => {
  const untilReset = 3600000; // 1h remaining in UTC day
  const now = 86400000 - untilReset;
  // remaining = 800 => ceil(3600000 * 40 / 800) = 180000ms (>120s old cliff, <=210s new gate)
  const infraOk = { status: () => ({ coverageLimit: 38000, spentUnits: 38000 - 512 - 800, mode: "recovery-only" }) };
  assert.equal(priorityDelay(infraOk, now, 386000), 180000);
  // Over 210s (remaining = 600 => 240000ms) must still fall back to heavyDelay to protect free-tier quota
  const infraTight = { status: () => ({ coverageLimit: 38000, spentUnits: 38000 - 512 - 600, mode: "recovery-only" }) };
  assert.equal(priorityDelay(infraTight, now, 386000), 386000);
  // Overrun or exhausted reserve must fall back to heavyDelay
  const infraOverrun = { status: () => ({ coverageLimit: 38000, spentUnits: 30000, mode: "recovery-only", overrun: true }) };
  assert.equal(priorityDelay(infraOverrun, now, 386000), 386000);
  const infraEmpty = { status: () => ({ coverageLimit: 38000, spentUnits: 37500, mode: "recovery-only" }) };
  assert.equal(priorityDelay(infraEmpty, now, 386000), 386000);
});

test("freshnessCostReport keeps strict 180s gate honest", () => {
  const now = Date.parse("2026-12-21T10:50:19.000Z");
  const iso = (t) => new Date(t).toISOString();
  const ok180 = maintFreshnessCostReport([
    { at: iso(now), venueOnly: true, deltaUnits: 40, freshTotal: 20, trackedTotal: 100 },
    { at: iso(now - 180000), venueOnly: true, deltaUnits: 40, freshTotal: 18, trackedTotal: 100 },
  ], null, now);
  assert.equal(ok180.maxIntervalMs, 180000);
  assert.equal(ok180.withinFreshnessGate, true);
  const over210 = maintFreshnessCostReport([
    { at: iso(now), venueOnly: true, deltaUnits: 40, freshTotal: 0, trackedTotal: 100 },
    { at: iso(now - 210000), venueOnly: true, deltaUnits: 40, freshTotal: 18, trackedTotal: 100 },
  ], null, now);
  assert.equal(over210.maxIntervalMs, 210000);
  assert.equal(over210.withinFreshnessGate, false);
});
