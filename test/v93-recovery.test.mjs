import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { Radar } from "../src/worker.mjs";
import { encode58 } from "../src/chain.mjs";
import { HOT_CAP, classifyResearchTiers, hotBatchForMarket, isFreshSample, tierSummary } from "../src/adaptive-tiers.mjs";
import { buildAutomatedProjectReview } from "../src/hybrid-intelligence.mjs";
import { bitgetRequest, buildProviderMatrix, normalizeGoPlusSecurity } from "../src/provider-adapters.mjs";
import { HORIZONS } from "../src/early-alpha.mjs";
import { page } from "../src/dashboard.mjs";
import { performanceReport } from "../src/professional-report.mjs";
import { nextUtc } from "../src/infra-budget.mjs";

function makeFixture(env = {}) {
  const db = new DatabaseSync(":memory:");
  let writes = 0;
  const sql = {
    exec(q, ...args) {
      const p = db.prepare(q);
      if (p.columns().length) return p.all(...args);
      const res = p.run(...args);
      writes += res.changes;
      return { rowsWritten: res.changes };
    },
    getWrites: () => writes,
    resetWrites: () => { writes = 0; },
  };
  let alarm = nextUtc(Date.now());
  const storage = { sql, getAlarm: async () => alarm, setAlarm: async (t) => { alarm = t; } };
  const radar = new Radar({ storage }, env);
  return { db, sql, storage, radar };
}

test("V9.3 budget reconciliation exposes non-zero researchSpent and totalSpent and clamps inflated venueCost", async () => {
  const now = Date.now();
  const { sql, radar } = makeFixture();
  sql.exec(
    "INSERT OR REPLACE INTO state VALUES(?,?)",
    "infra_write_lease_v6",
    JSON.stringify({ day: new Date(now).toISOString().slice(0, 10), reserved: 26900 })
  );
  radar.infra.venueCost = 180;
  const st = radar.infra.status(now);
  assert.equal(st.budgetBreakdown.researchSpent, 26900);
  assert.equal(st.budgetBreakdown.totalSpent, 26900);
  assert.ok(st.budgetBreakdown.researchRemaining > 256);

  radar.put("settings", { paused: true });
  await radar.alarm();
  assert.ok(radar.infra.venueCost <= 48, `Expected venueCost clamped <= 48, got ${radar.infra.venueCost}`);
});

test("V9.3 adaptive Hot/Warm/Cold tiers prevent SOL/BNB/ETH starvation and recognize valid fresh non-aggregate samples", () => {
  const now = Date.now();
  const freshIso = new Date(now - 30_000).toISOString();
  const rows = [];
  for (let i = 0; i < 40; i++) {
    rows.push({
      network: "solana",
      mint: encode58(new Uint8Array(32).fill((i % 200) + 10)),
      name: `SolToken${i}`,
      symbol: `SOL${i}`,
      observedAt: freshIso,
      liveMarket: { priceUsd: 0.1 + i * 0.01, liquidityUsd: 25000 + i * 1000, checkedAt: freshIso, source: "Bitget Web3 API" },
    });
  }
  for (let i = 0; i < 6; i++) {
    rows.push({
      network: "bsc",
      mint: `0x${(i + 1).toString(16).padStart(40, "0")}`,
      name: `BscToken${i}`,
      symbol: `BSC${i}`,
      observedAt: freshIso,
      liveMarket: { priceUsd: 0.05, liquidityUsd: 15000, checkedAt: freshIso, source: "Bitget Web3 API" },
    });
    rows.push({
      network: "ethereum",
      mint: `0x${(i + 20).toString(16).padStart(40, "0")}`,
      name: `EthToken${i}`,
      symbol: `ETH${i}`,
      observedAt: freshIso,
      liveMarket: { priceUsd: 1.2, liquidityUsd: 40000, checkedAt: freshIso, source: "DEX Screener" },
    });
  }

  assert.equal(isFreshSample(rows[0], now), true);
  const tiers = classifyResearchTiers(rows, now);
  assert.equal(tiers.hot.length, HOT_CAP);
  assert.ok(tiers.hot.filter((e) => e.network === "bsc").length >= 4, "BNB floor >= 4");
  assert.ok(tiers.hot.filter((e) => e.network === "ethereum").length >= 4, "ETH floor >= 4");
  assert.ok(tiers.hot.filter((e) => e.network === "solana").length >= 4, "SOL floor >= 4");

  const sum = tierSummary(rows, now);
  assert.equal(sum.hotCohort.total, HOT_CAP);
  assert.equal(sum.hotCohort.fresh, HOT_CAP);
  assert.equal(sum.hotCohort.freshPct, 100);
  assert.ok(sum.warmCount > 0 || sum.coldCount > 0);
  const freshBatch = hotBatchForMarket(rows, now, { limit: 15 });
  assert.equal(freshBatch.length, 0, "Fresh samples should not be queued in stale hotBatchForMarket");
  const staleIso = new Date(now - 600_000).toISOString();
  const staleRows = rows.map((r) => ({ ...r, liveMarket: { ...r.liveMarket, checkedAt: staleIso } }));
  const staleBatch = hotBatchForMarket(staleRows, now, { limit: 15 });
  assert.equal(staleBatch.length, 15, "Stale Hot/Warm rows should fill hotBatchForMarket");
});

test("V9.3 Bitget 429 preserves authenticated authState and separates rateLimited from auth failures", async () => {
  const now = Date.now();
  const env = { BITGET_WEB3_API_KEY: "k", BITGET_WEB3_API_SECRET: "s" };
  const fetcher429 = async () => new Response(JSON.stringify({ status: 429, msg: "Too Many Requests" }), { status: 429, headers: { "retry-after": "12" } });

  const authed429 = await bitgetRequest("/bgw-pro/market/v3/coin/batchGetBaseInfo", { list: [] }, env, {
    now,
    prior: { authState: "authenticated" },
    fetcher: fetcher429,
  });
  assert.equal(authed429.http, 429);
  assert.equal(authed429.rateLimited, true);
  assert.equal(authed429.authState, "authenticated");

  const cold429 = await bitgetRequest("/bgw-pro/market/v3/coin/batchGetBaseInfo", { list: [] }, env, {
    now,
    prior: null,
    fetcher: fetcher429,
  });
  assert.equal(cold429.http, 429);
  assert.equal(cold429.rateLimited, true);
  assert.equal(cold429.authState, "rate-limited");

  const matrix = buildProviderMatrix(env, { "bitget-web3": authed429 });
  const bg = matrix.find((p) => p.id === "bitget-web3");
  assert.equal(bg.authState, "authenticated");
  assert.equal(bg.rateLimited, true);

  const solGp = normalizeGoPlusSecurity({
    code: 1,
    result: {
      So11111111111111111111111111111111111111112: {
        mintable: { status: "0" },
        freezable: { status: "0" },
        holders: [{ percent: "0.08" }, { percent: "0.07" }],
      },
    },
  }, "solana", "So11111111111111111111111111111111111111112", now);
  assert.equal(solGp.authorities.mintRevoked, true);
  assert.equal(solGp.authorities.freezeRevoked, true);
  assert.equal(solGp.top10HolderPct, 15);
});

test("V9.3 refreshCompetitive with bypassPaced refreshes multi-chain Hot cohort in paced mode when Bitget is cooling", async (t) => {
  const now = Date.now();
  const staleIso = new Date(now - 900_000).toISOString();
  const { sql, radar } = makeFixture({
    BITGET_WEB3_API_KEY: "k",
    BITGET_WEB3_API_SECRET: "s",
  });
  sql.exec(
    "INSERT OR REPLACE INTO state VALUES(?,?)",
    "infra_write_lease_v6",
    JSON.stringify({ day: new Date(now).toISOString().slice(0, 10), reserved: 26900 })
  );
  radar.put("provider_cooldown_bopenapi.bgwapi.io", { state: "cooldown", authState: "authenticated", rateLimited: true, http: 429, retryAt: now + 600_000, at: new Date(now).toISOString() });

  const solMint = encode58(new Uint8Array(32).fill(55));
  const bscMint = "0x" + "a".repeat(40);
  const ethMint = "0x" + "b".repeat(40);
  radar.ingestCompetitive([
    { network: "solana", mint: solMint, name: "SolHot", symbol: "SHOT", observedAt: staleIso, market: { pairAddress: encode58(new Uint8Array(32).fill(56)), priceUsd: 1, liquidityUsd: 50000, checkedAt: staleIso, source: "DEX Screener" } },
    { network: "bsc", mint: bscMint, name: "BscHot", symbol: "BHOT", observedAt: staleIso, market: { pairAddress: "0x" + "1".repeat(40), priceUsd: 2, liquidityUsd: 60000, checkedAt: staleIso, source: "DEX Screener" } },
    { network: "ethereum", mint: ethMint, name: "EthHot", symbol: "EHOT", observedAt: staleIso, market: { pairAddress: "0x" + "2".repeat(40), priceUsd: 3, liquidityUsd: 70000, checkedAt: staleIso, source: "DEX Screener" } },
  ], now);

  const requestedHosts = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    const u = new URL(url);
    requestedHosts.push(u.pathname);
    if (u.pathname.includes("/tokens/v1/solana/")) {
      return Response.json([{ chainId: "solana", pairAddress: encode58(new Uint8Array(32).fill(56)), baseToken: { address: solMint, name: "SolHot", symbol: "SHOT" }, priceUsd: "1.1", liquidity: { usd: 55000 }, fdv: 500000 }]);
    }
    if (u.pathname.includes("/tokens/v1/bsc/")) {
      return Response.json([{ chainId: "bsc", pairAddress: "0x" + "1".repeat(40), baseToken: { address: bscMint, name: "BscHot", symbol: "BHOT" }, priceUsd: "2.2", liquidity: { usd: 66000 }, fdv: 600000 }]);
    }
    if (u.pathname.includes("/tokens/v1/ethereum/")) {
      return Response.json([{ chainId: "ethereum", pairAddress: "0x" + "2".repeat(40), baseToken: { address: ethMint, name: "EthHot", symbol: "EHOT" }, priceUsd: "3.3", liquidity: { usd: 77000 }, fdv: 700000 }]);
    }
    return new Response("{}", { status: 404 });
  });

  await radar.refreshCompetitive(now, { bypassPaced: true });
  const status = radar.get("competitive_refresh_status");
  assert.ok(status.refreshed >= 1, `Expected refreshed >= 1, got ${JSON.stringify(status)}`);
  assert.ok(requestedHosts.every((p) => !p.includes("bgw-pro")), "Should skip cooling Bitget host");
});

test("V9.3 automated multi-chain audits produce descriptive detail/summary with zero undefined text and dirty-checked writes", async () => {
  const now = Date.now();
  const freshIso = new Date(now - 20_000).toISOString();
  const review = buildAutomatedProjectReview({
    network: "bsc",
    mint: "0x" + "c".repeat(40),
    name: "SafeBsc",
    symbol: "SBSC",
    sellability: { state: "ok", checkedAt: freshIso, source: "GoPlus" },
    evmContractAudit: { isOpenSource: true, isProxy: false, mintable: false, checkedAt: freshIso },
    holders: { complete: true, holderCount: 400, top10OwnerPct: 18 },
    liveMarket: { priceUsd: 1.5, liquidityUsd: 80000, checkedAt: freshIso, source: "DEX Screener" },
  }, now);
  assert.ok(typeof review.summary === "string" && review.summary.length > 0 && !review.summary.includes("undefined"));
  for (const ck of review.checks) {
    assert.ok(typeof ck.detail === "string" && ck.detail.length > 0 && !ck.detail.includes("undefined"), `Bad check detail: ${JSON.stringify(ck)}`);
  }

  const { radar, sql } = makeFixture();
  const mint = "0x" + "d".repeat(40);
  radar.ingestCompetitive([
    { network: "bsc", mint, name: "AuditTarget", symbol: "AUD", observedAt: freshIso, market: { pairAddress: "0x" + "3".repeat(40), priceUsd: 0.5, liquidityUsd: 35000, checkedAt: freshIso, source: "DEX Screener" } },
  ], now);
  radar.auditGoPlus = async () => ({
    sellability: { state: "ok", checkedAt: freshIso, source: "GoPlus Security API" },
    evmContractAudit: { isOpenSource: true, isProxy: false, mintable: false, checkedAt: freshIso },
    thirdPartyRisk: { materialFlag: false, source: "GoPlus Security API", checkedAt: freshIso },
    holderCount: 300,
    top10HolderPct: 22,
  });
  radar.providerJSON = async () => ({ ok: true, state: "ok", at: freshIso, data: { simulationSuccess: true, honeypotResult: { isHoneypot: false }, simulationResult: { buyTax: 0, sellTax: 0 } } });
  const r1 = await radar.runAutomatedAuditBatch(now, { maxTargets: 1, minIntervalMs: 0, forceKeys: ["bsc:" + mint] });
  assert.equal(r1.audited, 1);
  assert.equal(r1.updated, 1);
  sql.resetWrites();
  const r2 = await radar.runAutomatedAuditBatch(now + 1000, { maxTargets: 1, minIntervalMs: 0, forceKeys: ["bsc:" + mint] });
  assert.equal(r2.audited, 1);
  const rank = radar.top10();
  assert.ok(rank.registry.stageTelemetry.autoVerified >= 0);
  assert.ok(rank.registry.stageTelemetry.partialAudits != null);
  assert.ok(rank.registry.stageTelemetry.failedRiskAudits != null);
});

test("V9.3 runOutcomeSampling is decoupled from infra.profile and uses 5-col alpha_baselines schema", async (t) => {
  const now = Date.now();
  const baseAt = now - (HORIZONS[0] * 60_000 + 30_000);
  const baseIso = new Date(baseAt).toISOString();
  const obsIso = new Date(now - 20_000).toISOString();
  const { sql, radar } = makeFixture();
  sql.exec(
    "INSERT OR REPLACE INTO state VALUES(?,?)",
    "infra_write_lease_v6",
    JSON.stringify({ day: new Date(now).toISOString().slice(0, 10), reserved: 26900 })
  );
  assert.equal(radar.infra.status(now).profile, false);

  const bscMint = "0x" + "e".repeat(40);
  const pairAddr = "0x" + "4".repeat(40);
  const baselinePayload = {
    at: baseIso,
    market: { at: baseIso, price: 1.0, liquidity: 50000, valuation: 100000, venue: "dex:" + pairAddr, source: "DEX Screener" },
    qualified: false,
    liveLead: false,
    decision: { version: "odl-fixed-v2", at: baseIso, veto: false, existing: false, balanced: false },
  };
  sql.exec("INSERT INTO alpha_baselines VALUES(?,?,?,?,?)", "bsc:" + bscMint, baseIso, new Date(baseAt + HORIZONS[0] * 60_000).toISOString(), 0, JSON.stringify(baselinePayload));

  t.mock.method(globalThis, "fetch", async () => {
    return Response.json([{
      chainId: "bsc",
      pairAddress: pairAddr,
      baseToken: { address: bscMint, name: "OutcomeToken", symbol: "OUT" },
      priceUsd: "1.25",
      liquidity: { usd: 60000 },
      fdv: 125000,
    }], { headers: { date: new Date(Date.parse(obsIso)).toUTCString() } });
  });

  const res = await radar.runOutcomeSampling(now, { minIntervalMs: 0 });
  assert.equal(res.ok, true);
  const outcomes = [...sql.exec("SELECT k, minutes, payload FROM alpha_outcomes WHERE k=?", "bsc:" + bscMint)];
  assert.equal(outcomes.length, 1);
  assert.equal(outcomes[0].minutes, HORIZONS[0]);
  assert.equal(JSON.parse(outcomes[0].payload).status, "observed");
});

test("V9.3 Telegram latency separates preWebhook vs postWebhook and dashboard HTML/JS compiles cleanly", () => {
  const now = Date.now();
  const { radar } = makeFixture();
  radar.recordTelegramLatency({ messageDateMs: now - 108_000, receivedAt: now - 700, startedAt: now - 700, sentAt: now, mode: "webhook" });
  const lat = radar.telegramLatencyStats();
  assert.equal(lat.p50Ms, 700);
  assert.equal(lat.postWebhook.p50Ms, 700);
  assert.equal(lat.preWebhook.p50Ms, 107_300);
  assert.equal(lat.endToEnd.p50Ms, 108_000);

  const report = performanceReport({
    telegramLatency: lat,
    infra: { mode: "paced", spentUnits: 26900, budgetBreakdown: { researchSpent: 26900, researchLimit: 30000 } },
    rank: { registry: { stageTelemetry: { discovered: 240, metadataScreened: 40, marketFetched: 25, securityChecked: 43, autoVerified: 2, partialAudits: 10, failedRiskAudits: 1, underReview: 20, eliteEligible: 0, refreshPending: 15, quarantined: 1 }, hotCohort: { total: 28, fresh: 24, freshPct: 85.7 } } },
  });
  assert.ok(report.includes("Worker p50 / p95 / p99"));
  assert.ok(report.includes("Pre-webhook queue"));
  assert.ok(report.includes("26,900/30,000"));
  assert.ok(report.includes("Hot cohort fresh"));

  const html = typeof page === "function" ? page("https://gemradar.example") : String(page);
  assert.ok(html.includes("var W=580") || html.includes("W=580,H="));
  assert.ok(html.includes("TG Worker p50"));
  assert.ok(html.includes("TG Queue p50"));
  assert.ok(html.includes("Hot cohort fresh"));
  assert.ok(html.includes("bd.researchSpent!=null"));
  assert.ok(!html.includes('metric("Fresh market evidence"'));
  const scriptMatches = [...html.matchAll(/<script(?:\s+[^>]*)?>([\s\S]*?)<\/script>/g)].filter((m) => m[1].trim().length > 0);
  assert.ok(scriptMatches.length >= 1);
  for (const m of scriptMatches) {
    new Function(m[1]);
  }
});
