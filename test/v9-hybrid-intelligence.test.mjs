import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { Radar } from "../src/worker.mjs";
import { scanFinalizedPairs, chunkScanRange } from "../src/evm-events.mjs";
import { buildProviderMatrix, alchemyRpc, goplusTokenSecurity } from "../src/provider-adapters.mjs";
import { applyMark, maintain } from "../src/maintenance.mjs";
import {
  HYBRID_SKILLS,
  detectAnomalies,
  bayesianScore,
  evaluateAndGateModel,
  buildHybridIntelligenceSummary,
} from "../src/hybrid-intelligence.mjs";
import { aiGatewayStatus, requestAdvisoryNote } from "../src/ai-gateway.mjs";
import { exportBackup, verifyBackupChecksum, restoreBackup } from "../src/backup-restore.mjs";
import { page as dashboardHtml } from "../src/dashboard.mjs";

function makeDb() {
  const db = new DatabaseSync(":memory:");
  const sql = {
    exec(q, ...args) {
      const stmt = db.prepare(q);
      return stmt.columns().length ? stmt.all(...args) : { rowsWritten: stmt.run(...args).changes };
    },
  };
  return { db, sql };
}

function makeRadar(extraEnv = {}) {
  const { db, sql } = makeDb();
  const env = {
    TELEGRAM_BOT_TOKEN: "12345:V9_TEST_TOKEN",
    TELEGRAM_CHAT_ID: "999999",
    HELIUS_API_KEY: "test-helius",
    ALCHEMY_API_KEY: "test-alchemy",
    GOPLUS_APP_KEY: "gp-key",
    GOPLUS_APP_SECRET: "gp-sec",
    BITGET_WEB3_API_KEY: "bg-key",
    BITGET_WEB3_API_SECRET: "bg-sec",
    ...extraEnv,
  };
  return { radar: new Radar({ storage: { sql } }, env), db, sql, env };
}

test("Alchemy EVM eth_getLogs strictly chunks block range to <= 10 blocks per request (eliminating HTTP 400)", async () => {
  assert.deepEqual(chunkScanRange({ from: 100, to: 119 }, 10), [
    { from: 100, to: 109 },
    { from: 110, to: 119 },
  ]);

  const seenRanges = [];
  const fetcher = async (_url, init) => {
    const body = JSON.parse(init.body);
    if (body.method === "eth_chainId") return Response.json({ id: 1, result: "0x38" });
    if (body.method === "eth_getBlockByNumber") {
      return Response.json({
        id: 1,
        result: { number: "0x" + (200).toString(16), timestamp: "0x" + Math.floor(Date.now() / 1000).toString(16), hash: "0x" + "a".repeat(64) },
      });
    }
    if (body.method === "eth_getLogs") {
      const f = Number.parseInt(body.params[0].fromBlock, 16);
      const t = Number.parseInt(body.params[0].toBlock, 16);
      seenRanges.push(t - f + 1);
      if (t - f + 1 > 10) return new Response("Free tier block range limit exceeded", { status: 400 });
      return Response.json({ id: 1, result: [] });
    }
    throw Error("Unexpected method: " + body.method);
  };

  const res = await scanFinalizedPairs("bsc", 150, {
    provider: "alchemy://bsc",
    env: { ALCHEMY_API_KEY: "test-alchemy" },
    fetcher,
  });
  assert.equal(res.ok, true);
  assert.ok(seenRanges.length >= 1);
  assert.ok(seenRanges.every((span) => span <= 10));
});

test("Solana unsupported transaction version (v1) does not mark Alchemy unauthenticated or degraded", async () => {
  const res = await alchemyRpc("solana", { ALCHEMY_API_KEY: "test-alchemy" }, "getTransaction", ["sig", { maxSupportedTransactionVersion: 0 }], {
    fetcher: async () => Response.json({ jsonrpc: "2.0", id: 1, error: { code: -32015, message: "Transaction version (1) is not supported" } }),
  });
  assert.equal(res.ok, false);
  assert.equal(res.state, "unsupported-tx-version");
  assert.equal(res.txVersionUnsupported, true);
  assert.equal(res.authState, "authenticated");

  const matrix = buildProviderMatrix(
    { ALCHEMY_API_KEY: "test-alchemy", GOPLUS_APP_KEY: "k", GOPLUS_APP_SECRET: "s" },
    {
      "alchemy-solana": { state: "unsupported-tx-version", authState: "authenticated", reason: "Transaction version (1) is not supported", at: new Date().toISOString() },
      "alchemy-ethereum": { state: "ok", authState: "authenticated", latencyMs: 38, at: new Date().toISOString() },
      "goplus-solana": { state: "ok", authState: "authenticated", latencyMs: 91, at: new Date().toISOString() },
    }
  );
  const al = matrix.find((p) => p.id === "alchemy");
  assert.equal(al.state, "ok");
  assert.equal(al.authenticated, true);
  assert.equal(al.chainStates.ethereum, "ok");
  const gp = matrix.find((p) => p.id === "goplus");
  assert.equal(gp.state, "ok");
  assert.ok(gp.lastCheckedAt);
});

test("Maintenance sampleHistory + applyMark preserves multi-cycle comparable marks for genuine liquidity growth", () => {
  const now = Date.now();
  const mint = "0x" + "7".repeat(40);
  const pair = "0x" + "8".repeat(40);
  const oldAt = new Date(now - 900000).toISOString();
  const newAt = new Date(now - 15000).toISOString();
  const baseToken = {
    network: "bsc",
    mint,
    observedAt: oldAt,
    checkedAt: oldAt,
    market: { pairAddress: pair, source: "DEX Screener", checkedAt: oldAt, priceUsd: 0.01, liquidityUsd: 8000 },
  };
  const mark = {
    network: "bsc",
    mint,
    liveMarket: { pairAddress: pair, source: "DEX Screener", checkedAt: newAt, priceUsd: 0.015, liquidityUsd: 16000 },
    sampleHistory: [
      { at: oldAt, venue: "dex:" + pair, source: "DEX Screener", price: 0.01, liquidity: 8000 },
      { at: newAt, venue: "dex:" + pair, source: "DEX Screener", price: 0.015, liquidity: 16000 },
    ],
  };
  const applied = applyMark(baseToken, mark, now);
  assert.ok(Array.isArray(applied.competitiveSamples));
  assert.ok(applied.competitiveSamples.length >= 2);
  assert.equal(applied.liveMarket.liquidityUsd, 16000);
});

test("Worker stageTelemetry includes marketFetched, securityChecked, and deepStarted and exposes zero-LLM Hybrid Intelligence", async () => {
  const { radar, sql } = makeRadar();
  const now = Date.now();
  const fresh = new Date(now - 30000).toISOString();
  const tok = {
    network: "bsc",
    mint: "0x" + "4".repeat(40),
    name: "HybridAlpha",
    symbol: "HYB",
    observedAt: fresh,
    checkedAt: fresh,
    market: { pairAddress: "0x" + "5".repeat(40), source: "DEX Screener", checkedAt: fresh, priceUsd: 0.05, liquidityUsd: 25000, marketCap: 90000 },
    evmContractAudit: { complete: true, ownerControlsClear: true, checkedAt: fresh },
    sellability: { state: "simulation-passed", checkedAt: fresh },
  };
  sql.exec("INSERT INTO competitive_candidates VALUES(?,?,?,?,?,?,?,?,?)", "bsc:" + tok.mint, "bsc", "RESEARCH_PENDING", fresh, fresh, fresh, null, 0, JSON.stringify(tok));

  const res = await radar.fetch(new Request("https://internal/state"));
  const body = await res.json();
  assert.equal(body.version, "v9");
  assert.ok(body.top10.registry.stageTelemetry.marketFetched >= 1);
  assert.ok(body.top10.registry.stageTelemetry.securityChecked >= 1);
  assert.equal(typeof body.top10.registry.stageTelemetry.deepStarted, "number");
  assert.equal(body.hybridIntelligence.requiresExternalLlm, false);
  assert.equal(body.hybridIntelligence.skillCount, HYBRID_SKILLS.length);
  assert.equal(body.aiGateway.enabled, false);
  assert.equal(body.aiGateway.coreDependency, false);
  assert.ok(dashboardHtml.includes("GemRadar Intelligence V9"));
  assert.ok(dashboardHtml.includes("Autonomous Hybrid Intelligence Core"));
});

test("Hybrid Intelligence: Welford anomalies, Bayesian credible intervals, walk-forward promotion gate, and drift rollback", () => {
  const normalPool = Array.from({ length: 10 }, (_, i) => ({
    key: "solana:Normal" + i,
    symbol: "N" + i,
    network: "solana",
    market: { liquidityUsd: 20000 + i * 500, marketCap: 60000, change5m: 4 + (i % 3) },
  }));
  const outlier = {
    key: "solana:Outlier",
    symbol: "OUT",
    network: "solana",
    market: { liquidityUsd: 500, marketCap: 400000, change5m: 320 },
  };
  const anomalyRes = detectAnomalies([...normalPool, outlier]);
  assert.ok(anomalyRes.anomalyCount >= 1);
  const flagged = anomalyRes.alerts.find((a) => a.key === "solana:Outlier");
  assert.ok(flagged);
  assert.ok(flagged.flags.includes("LIQUIDITY_SHOCK"));
  assert.ok(flagged.flags.includes("EXTREME_PUMP_ANOMALY"));
  assert.ok(flagged.flags.includes("THIN_DEPTH_RATIO"));

  const cleanBayes = bayesianScore({ totalScore: 82, breakdown: { security: 28, growth: 26, momentum: 28 } });
  const blockedBayes = bayesianScore({ totalScore: 82, hardBlocked: true });
  assert.ok(cleanBayes.posteriorWinProb > blockedBayes.posteriorWinProb);
  assert.ok(cleanBayes.ciLow >= 0 && cleanBayes.ciLow <= cleanBayes.posteriorWinProb && cleanBayes.posteriorWinProb <= cleanBayes.ciHigh);

  const now = Date.now();
  const goodOutcomes = Array.from({ length: 10 }, (_, i) => ({
    key: "k" + i,
    checkedAt: new Date(now - (20 - i) * 60000).toISOString(),
    score: i % 3 === 0 ? 35 : 85,
    outcome: i % 3 === 0 ? "removed" : "win",
  }));
  const promoted = evaluateAndGateModel(goodOutcomes, null, now);
  assert.equal(promoted.survivorshipAdjusted, true);
  assert.equal(promoted.censoredCount, 4);
  assert.ok(promoted.promoted || promoted.status === "champion-retained");

  // Trigger automatic drift rollback against an artificially optimistic prior champion.
  const priorStrong = {
    activeModel: { version: "v9-strong", alpha: 8, beta: 2, holdoutBrier: 0.04, trainedAt: new Date(now - 7200000).toISOString() },
    snapshots: [{ version: "v9-safe-prev", alpha: 3, beta: 5, holdoutBrier: 0.14 }],
  };
  const driftedOutcomes = Array.from({ length: 12 }, (_, i) => ({
    key: "d" + i,
    checkedAt: new Date(now - (12 - i) * 60000).toISOString(),
    score: 90,
    outcome: i >= 8 ? "loss" : "win",
  }));
  const rolledBack = evaluateAndGateModel(driftedOutcomes, priorStrong, now);
  assert.equal(rolledBack.rollbackTriggered, true);
  assert.equal(rolledBack.status, "rolled-back-on-drift");
  assert.equal(rolledBack.activeModel.version, "v9-safe-prev");
});

test("Optional AI Gateway stays disabled by default, enforces budget/timeout, and never affects core", async () => {
  const defaultStatus = aiGatewayStatus({});
  assert.equal(defaultStatus.enabled, false);
  assert.equal(defaultStatus.active, false);
  assert.equal(defaultStatus.advisoryOnly, true);
  assert.equal(defaultStatus.coreDependency, false);

  const disabledNote = await requestAdvisoryNote({ env: {}, prompt: "Summarize candidate" });
  assert.equal(disabledNote.ok, false);
  assert.equal(disabledNote.used, false);
  assert.equal(disabledNote.coreAffected, false);

  const envWithBudget = {
    AI_GATEWAY_ENABLED: "true",
    AI_GATEWAY_PROVIDER: "openai",
    AI_GATEWAY_API_KEY: "sk-test-secret",
    AI_GATEWAY_DAILY_CALLS: 1,
  };
  const timedOut = await requestAdvisoryNote({
    env: envWithBudget,
    prompt: "Summarize token risk",
    fetcher: async () => { const e = Error("aborted"); e.name = "TimeoutError"; throw e; },
  });
  assert.equal(timedOut.ok, false);
  assert.equal(timedOut.coreAffected, false);
  assert.equal(timedOut.nextUsage.callsUsed, 1);

  const capped = await requestAdvisoryNote({
    env: envWithBudget,
    usage: timedOut.nextUsage,
    prompt: "Second request",
    fetcher: async () => assert.fail("Budget cap should prevent fetch"),
  });
  assert.equal(capped.ok, false);
  assert.match(capped.reason, /budget/i);
});

test("Portable backup export, SHA-256 verification, SQLite restore, and admin route auth work fail-closed", async () => {
  const { radar, sql } = makeRadar();
  const now = Date.now();
  const ts = new Date(now).toISOString();
  sql.exec("INSERT OR REPLACE INTO state VALUES(?,?)", "watchlist", JSON.stringify(["solana:MintA"]));
  sql.exec("INSERT OR REPLACE INTO competitive_candidates VALUES(?,?,?,?,?,?,?,?,?)", "solana:MintA", "solana", "RESEARCH_PENDING", ts, ts, ts, null, 0, JSON.stringify({ network: "solana", mint: "MintA", observedAt: ts }));

  // Unauthenticated export/import must reject 401
  assert.equal((await radar.fetch(new Request("https://internal/admin/export"))).status, 401);
  assert.equal((await radar.fetch(new Request("https://internal/admin/import", { method: "POST", body: "{}" }))).status, 401);

  const adminToken = await radar.telegramWebhookSecret();
  const expRes = await radar.fetch(new Request("https://internal/admin/export", { headers: { "X-GemRadar-Admin-Token": adminToken } }));
  assert.equal(expRes.status, 200);
  const bundle = await expRes.json();
  assert.equal((await verifyBackupChecksum(bundle)).valid, true);

  // Tampered checksum rejected
  const tampered = { ...bundle, stateEntries: [...bundle.stateEntries, { k: "evil", v: "1" }] };
  assert.equal((await verifyBackupChecksum(tampered)).valid, false);
  const badImport = await radar.fetch(new Request("https://internal/admin/import", {
    method: "POST",
    headers: { "X-GemRadar-Admin-Token": adminToken, "Content-Type": "application/json" },
    body: JSON.stringify(tampered),
  }));
  assert.equal(badImport.status, 400);

  // Wipe a fresh radar instance and restore from verified bundle
  const { radar: freshRadar, sql: freshSql } = makeRadar();
  const freshToken = await freshRadar.telegramWebhookSecret();
  const impRes = await freshRadar.fetch(new Request("https://internal/admin/import?mode=replace", {
    method: "POST",
    headers: { "X-GemRadar-Admin-Token": freshToken, "Content-Type": "application/json" },
    body: JSON.stringify(bundle),
  }));
  assert.equal(impRes.status, 200);
  const impBody = await impRes.json();
  assert.equal(impBody.ok, true);
  assert.deepEqual(freshRadar.get("watchlist"), ["solana:MintA"]);
  assert.equal([...freshSql.exec("SELECT k FROM competitive_candidates")].length, 1);

  // Preview mode disables admin backup export/import
  const { radar: prevRadar } = makeRadar({ PREVIEW_MODE: true });
  assert.equal((await prevRadar.fetch(new Request("https://internal/admin/export"))).status, 403);
});

test("GoPlus sends raw Authorization token without Bearer prefix and Solana slotUnavailable preserves authenticated status", async () => {
  const seenHeaders = [];
  let tokenFetches = 0;
  let secCalls = 0;
  const gpEnv = { GOPLUS_APP_KEY: "gp_key", GOPLUS_APP_SECRET: "gp_secret" };
  const fetcher = async (url, init) => {
    if (String(url).endsWith("/api/v1/token")) {
      tokenFetches++;
      return new Response(JSON.stringify({ code: 1, result: { access_token: "raw_tok_" + tokenFetches, expires_in: 3600 } }), { status: 200 });
    }
    seenHeaders.push(init.headers.Authorization);
    secCalls++;
    if (secCalls === 1) {
      return new Response(JSON.stringify({ code: 4012, message: "signature verification failure" }), { status: 200 });
    }
    return new Response(JSON.stringify({ code: 1, result: { "0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2": { is_honeypot: "0", cannot_sell_all: "0", is_open_source: "1", is_mintable: "0", owner_change_balance: "0", sell_tax: "0" } } }), { status: 200 });
  };

  // Cached token rejected with 4012 -> refreshes once and sends raw access_token (no Bearer)
  const res = await goplusTokenSecurity("ethereum", "0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2", gpEnv, {
    fetcher,
    now: 1700000000000,
    tokenCache: { token: "Bearer stale_tok", expiresAt: 1700003600000 },
  });
  assert.equal(res.ok, true);
  assert.equal(seenHeaders[0], "stale_tok");
  assert.equal(seenHeaders[1], "raw_tok_1");
  assert.ok(seenHeaders.every((h) => !h.startsWith("Bearer ")));

  // Solana pruned/skipped slot (-32004) keeps Alchemy authenticated
  const solSlot = await alchemyRpc("solana", { ALCHEMY_API_KEY: "test" }, "getBlock", [482951612], {
    fetcher: async () => new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, error: { code: -32004, message: "Block not available for slot 482951612" } }), { status: 200 }),
  });
  assert.equal(solSlot.ok, false);
  assert.equal(solSlot.slotUnavailable, true);
  assert.equal(solSlot.authState, "authenticated");
  const matrix = buildProviderMatrix({ ALCHEMY_API_KEY: "test" }, { "alchemy-solana": solSlot });
  const al = matrix.find((p) => p.id === "alchemy");
  assert.equal(al.authenticated, true);
  assert.equal(al.chainStates.solana, "ok");
});

test("buildAutomatedProjectReview computes deterministic 6-check Zero-LLM audit and wires into Worker top10", async () => {
  const { buildAutomatedProjectReview } = await import("../src/hybrid-intelligence.mjs");
  const { radar, sql } = makeRadar();
  const now = Date.now();
  const fresh = new Date(now - 20000).toISOString();
  const tok = {
    network: "ethereum",
    mint: "0x" + "6".repeat(40),
    name: "AutoVerifyCoin",
    symbol: "AVC",
    observedAt: fresh,
    checkedAt: fresh,
    market: { pairAddress: "0x" + "7".repeat(40), source: "DEX Screener", checkedAt: fresh, priceUsd: 0.02, liquidityUsd: 24000, marketCap: 80000 },
    evmContractAudit: { complete: true, ownerControlsClear: true, isProxy: false, isMintable: false, checkedAt: fresh },
    sellability: { state: "simulation-passed", checkedAt: fresh, sellTax: 1 },
    holders: { complete: true, top10OwnerPct: 12 },
    creatorHoldingPct: 1,
    assessment: { flags: [] },
    socialEvidence: { website: "https://autoverify.example", x: "https://x.com/autoverify" },
  };
  const rev = buildAutomatedProjectReview(tok, now);
  assert.equal(rev.status, "AUTO_VERIFIED");
  assert.equal(rev.checksPassed, 6);
  assert.equal(rev.manualXBadgeVerified, false);

  const risky = buildAutomatedProjectReview({ ...tok, riskFlags: ["honeypot detected"] }, now);
  assert.equal(risky.status, "FAIL_RISK");

  sql.exec("INSERT INTO competitive_candidates VALUES(?,?,?,?,?,?,?,?,?)", "ethereum:" + tok.mint, "ethereum", "WATCHLIST_ELIGIBLE", fresh, fresh, fresh, null, 0, JSON.stringify(tok));
  const rank = radar.top10();
  assert.ok(rank.intelligence.automatedReviewCount >= 1);
  assert.equal(rank.allCandidates[0].automatedReview.status, "AUTO_VERIFIED");
});

test("Paced mode runs bounded recordAlpha and recordAggregate after maintain without dropping outcome tracking", async () => {
  const { radar, sql } = makeRadar();
  const origFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({}), { status: 200 });
  try {
    const day = new Date().toISOString().slice(0, 10);
    const fixedNow = Date.parse(day + "T10:00:00Z");
    radar.infra.clock = () => fixedNow;
    // Seed lease inside paced band (spentUnits = 25600 < 29488)
    sql.exec("INSERT OR REPLACE INTO state VALUES(?,?)", "infra_write_lease_v6", JSON.stringify({ day, reserved: 25600, cost: 112 }));
    let alphas = 0, aggregates = 0;
    radar.pollCommands = async () => {};
    radar.recordAlpha = () => { alphas++; };
    radar.recordAggregate = () => { aggregates++; };
    radar.evmScan = async () => {};
    radar.profileScan = async () => {};
    radar.scan = async () => {};
    radar.updateTop10 = async () => {};
    await radar.alarm();
    assert.equal(alphas, 1);
    assert.equal(aggregates, 1);
  } finally {
    globalThis.fetch = origFetch;
  }
});


