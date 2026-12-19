import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { Radar } from "../src/worker.mjs";
import {
  resolveTokenIdentity,
  decodeAbiStringResult,
  decodeAbiUint8Result,
  hasResolvedIdentity,
  isPoolMintMismatch,
} from "../src/token-identity.mjs";
import { bitgetMultiChainBatch } from "../src/provider-adapters.mjs";
import { applyMark, maintain } from "../src/maintenance.mjs";
import { assessPick } from "../src/ranking.mjs";
import { alphaScores } from "../src/early-alpha.mjs";
import { competitiveRank } from "../src/competitive-alpha.mjs";
import { page as dashboardHtml } from "../src/dashboard.mjs";

function makeDb() {
  const db = new DatabaseSync(":memory:");
  let writes = 0;
  const sql = {
    exec(q, ...args) {
      const stmt = db.prepare(q);
      if (stmt.columns().length) return stmt.all(...args);
      const res = stmt.run(...args);
      writes += res.changes ?? 0;
      return { rowsWritten: res.changes ?? 0 };
    },
    getWriteCount() {
      return writes;
    },
    resetWriteCount() {
      writes = 0;
    },
  };
  return { db, sql };
}

function makeRadar(extraEnv = {}) {
  const { db, sql } = makeDb();
  const env = {
    TELEGRAM_BOT_TOKEN: "12345:V92_TEST_TOKEN",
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

function encodeAbiString(str) {
  const bytes = Buffer.from(str, "utf8");
  const offset = Buffer.alloc(32);
  offset.writeUInt32BE(32, 28);
  const len = Buffer.alloc(32);
  len.writeUInt32BE(bytes.length, 28);
  const paddedLen = Math.ceil(bytes.length / 32) * 32 || 32;
  const data = Buffer.alloc(paddedLen);
  bytes.copy(data);
  return "0x" + Buffer.concat([offset, len, data]).toString("hex");
}

function encodeBytes32String(str) {
  const buf = Buffer.alloc(32);
  Buffer.from(str, "utf8").copy(buf);
  return "0x" + buf.toString("hex");
}

function encodeAddress(addr) {
  return "0x" + "0".repeat(24) + addr.replace(/^0x/, "").toLowerCase();
}

test("V9.2 Identity Engine decodes ERC-20 ABI/bytes32 metadata, rejects LP token0()/token1(), and caches Helius Solana assets", async () => {
  // 1. Dynamic ABI string + bytes32 fallback + decimals
  assert.equal(decodeAbiStringResult(encodeAbiString("Nova Protocol")), "Nova Protocol");
  assert.equal(decodeAbiStringResult(encodeBytes32String("MKR")), "MKR");
  assert.equal(decodeAbiUint8Result("0x" + "0".repeat(62) + "12"), 18);

  // 2. LP contract detection via token0() & token1()
  const lpAddr = "0x" + "a".repeat(40);
  const token0 = "0x" + "1".repeat(40);
  const token1 = "0x" + "2".repeat(40);
  const lpRes = await resolveTokenIdentity({
    chain: "bsc",
    mint: lpAddr,
    alchemyMetadataFn: async () => ({ ok: false, data: null }),
    evmRpcCallFn: async (_chain, _method, params) => {
      const sel = params?.[0]?.data;
      if (sel === "0x06fdde03") return encodeAbiString("Pancake LPs");
      if (sel === "0x95d89b41") return encodeAbiString("Cake-LP");
      if (sel === "0x313ce567") return "0x" + "0".repeat(62) + "12";
      if (sel === "0x0dfe1681") return encodeAddress(token0);
      if (sel === "0xd21220a7") return encodeAddress(token1);
      return "0x";
    },
  });
  assert.equal(lpRes.status, "pool-mismatch");
  assert.equal(lpRes.isPoolContract, true);
  assert.equal(lpRes.name, null);

  // 3. Solana Helius DAS resolution + SQLite cache reuse via Radar.resolveIdentity
  const origFetch = globalThis.fetch;
  let heliusCalls = 0;
  const solMint = "So11111111111111111111111111111111111111112";
  try {
    globalThis.fetch = async (_url, init) => {
      const body = JSON.parse(init.body);
      if (body.method === "getAsset") {
        heliusCalls++;
        return Response.json({
          jsonrpc: "2.0",
          id: 1,
          result: {
            id: solMint,
            content: {
              metadata: { name: "Wrapped Alpha", symbol: "WALPHA" },
              links: { website: "https://walpha.example", x: "https://x.com/walpha" },
            },
            token_info: { decimals: 9 },
          },
        });
      }
      return Response.json({ jsonrpc: "2.0", id: 1, result: null });
    };

    const { radar } = makeRadar();
    const first = await radar.resolveIdentity("solana", solMint, null, { allowRemote: true });
    assert.equal(first.status, "resolved");
    assert.equal(first.name, "Wrapped Alpha");
    assert.equal(first.symbol, "WALPHA");
    assert.equal(first.decimals, 9);
    assert.equal(first.fromCache, false);
    assert.equal(heliusCalls, 1);

    const second = await radar.resolveIdentity("solana", solMint, null, { allowRemote: true });
    assert.equal(second.status, "resolved");
    assert.equal(second.fromCache, true);
    assert.equal(heliusCalls, 1, "Resolved identity should serve from SQLite cache without repeat Helius RPC");

    // 4. Unresolved token enters bounded retry backoff
    const unknownMint = "UnknownMint11111111111111111111111111111111";
    const miss1 = await radar.resolveIdentity("solana", unknownMint, null, { allowRemote: true });
    assert.equal(miss1.status, "pending");
    assert.equal(miss1.tries, 1);
    const miss2 = await radar.resolveIdentity("solana", unknownMint, null, { allowRemote: true });
    assert.equal(miss2.status, "pending");
    assert.equal(miss2.fromCache, true, "Bounded retry window blocks immediate repeat remote probe");
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("V9.2 Bitget multi-chain batch recovers SOL/BNB/ETH quotes, preserves DEX pairAddress, and enforces asset backoff", async () => {
  const solMint = "BgSoMint11111111111111111111111111111111111";
  const bscMint = "0x" + "b".repeat(40);
  const ethMint = "0x" + "c".repeat(40);
  let capturedBody = null;
  const res = await bitgetMultiChainBatch(
    [
      { chain: "solana", mint: solMint },
      { chain: "bsc", mint: bscMint },
      { chain: "ethereum", mint: ethMint },
    ],
    { BITGET_WEB3_API_KEY: "k", BITGET_WEB3_API_SECRET: "s" },
    {
      fetcher: async (_url, init) => {
        capturedBody = JSON.parse(init.body);
        return Response.json({
          status: 0,
          data: [
            {
              chain: "sol",
              contract: solMint,
              name: "SolBitGem",
              symbol: "SBG",
              decimals: 9,
              price: 0.045,
              market_cap: 90000,
              liquidity: 18000,
              volume_5m: 6200,
              txs_5m: { buys: 24, sells: 6 },
              holders: 310,
            },
            {
              chain: "bnb",
              contract: bscMint,
              name: "BscBitGem",
              symbol: "BBG",
              decimals: 18,
              price: 0.12,
              market_cap: 110000,
              liquidity: 22000,
              volume_5m: 4100,
              holders: 215,
            },
          ],
        });
      },
    }
  );
  assert.equal(res.ok, true);
  assert.equal(capturedBody.list.length, 3);
  assert.deepEqual(
    capturedBody.list.map((x) => x.chain),
    ["sol", "bnb", "eth"]
  );
  assert.equal(res.items.length, 2);
  assert.equal(res.items[0].liveMarket.volume5m, 6200);
  assert.equal(res.items[0].liveMarket.buys5m, 24);
  assert.equal(res.items[0].liveMarket.holders, 310);

  // applyMark preserves existing DEX pairAddress when mark emits synthetic bitget:... pairAddress
  const markNow = Date.parse("2026-12-18T00:05:30.000Z");
  const realPair = "ReaDexPair111111111111111111111111111111111";
  const bitgetMarked = applyMark(
    {
      network: "solana",
      mint: solMint,
      firstObserved: "2026-12-18T00:00:00.000Z",
      market: { pairAddress: realPair, priceUsd: 0.02, liquidityUsd: 9000, source: "DEX Screener", checkedAt: "2026-12-18T00:00:00.000Z" },
    },
    {
      network: "solana",
      mint: solMint,
      liveMarket: {
        pairAddress: `bitget:solana:${solMint}`,
        priceUsd: 0.045,
        liquidityUsd: 18000,
        source: "Bitget Web3 Market API",
        checkedAt: "2026-12-18T00:05:00.000Z",
      },
    },
    markNow
  );
  assert.equal(bitgetMarked.liveMarket.pairAddress, realPair);
  assert.equal(bitgetMarked.liveMarket.priceUsd, 0.045);

  // applyMark fails closed on a conflicting real DEX pairAddress
  const mismatch = applyMark(
    {
      network: "solana",
      mint: solMint,
      firstObserved: "2026-12-18T00:00:00.000Z",
      market: { pairAddress: realPair, priceUsd: 0.02, source: "DEX Screener", checkedAt: "2026-12-18T00:00:00.000Z" },
    },
    {
      network: "solana",
      mint: solMint,
      liveMarket: {
        pairAddress: "DifferentPair222222222222222222222222222222",
        priceUsd: 0.099,
        source: "DEX Screener",
        checkedAt: "2026-12-18T00:05:00.000Z",
      },
    },
    markNow
  );
  assert.equal(mismatch.liveMarket, undefined);
});

test("V9.2 Storage write reduction skips identical evm_pools & unchanged provider health, and maintains assetBackoff", async () => {
  const origFetch = globalThis.fetch;
  const now = Date.now();
  const recentIso = new Date(now - 30000).toISOString();
  const staleIso = new Date(now - 3600_000).toISOString();
  const bscMint = "0x" + "1".repeat(40);
  const bscUnindexed = "0x" + "2".repeat(40);
  const poolAddr = "0x" + "9".repeat(40);

  try {
    let dexLookups = 0;
    let unindexedDexLookups = 0;
    globalThis.fetch = async (url, init) => {
      const u = String(url);
      if (u.includes("dexscreener.com")) {
        dexLookups++;
        if (u.includes(bscUnindexed)) unindexedDexLookups++;
        return Response.json([]);
      }
      if (u.includes("geckoterminal.com")) {
        return Response.json({
          data: [
            {
              id: "bsc_" + poolAddr,
              type: "pool",
              attributes: {
                address: poolAddr,
                name: "CleanBsc / WBNB",
                pool_created_at: recentIso,
                base_token_price_usd: "0.02",
                fdv_usd: "40000",
                market_cap_usd: "30000",
                reserve_in_usd: "12000",
              },
              relationships: {
                base_token: { data: { id: "bsc_" + bscMint } },
              },
            },
          ],
          included: [
            {
              id: "bsc_" + bscMint,
              type: "token",
              attributes: { address: bscMint, name: "CleanBsc", symbol: "CBSC", decimals: 18 },
            },
          ],
        });
      }
      if (u.includes("honeypot.is")) {
        return Response.json({
          simulationSuccess: true,
          honeypotResult: { isHoneypot: false },
          simulationResult: { sellTax: 1 },
          holderAnalysis: { holders: "120" },
        });
      }
      if (u.includes("gopluslabs.io/api/v1/token_security")) {
        return Response.json({ code: 1, result: { [bscMint]: { is_honeypot: "0", cannot_sell_all: "0", is_open_source: "1", is_mintable: "0", owner_change_balance: "0", sell_tax: "0.01", holder_count: "120" } } });
      }
      if (u.includes("gopluslabs.io/api/v1/token")) {
        return Response.json({ code: 1, result: { access_token: "gp", expires_in: 3600 } });
      }
      if (u.includes("bopenapi.bgwapi.io")) {
        return Response.json({
          status: 0,
          data: [{ chain: "bnb", contract: bscMint, price: 0.02, liquidity: 12000, market_cap: 30000 }],
        });
      }
      if (u.includes("helius-rpc.com")) {
        return Response.json({ jsonrpc: "2.0", id: 1, result: [] });
      }
      return Response.json([]);
    };

    const { radar, sql } = makeRadar();
    await radar.evmScan();
    const afterFirstWrites = sql.getWriteCount();
    assert.ok(afterFirstWrites > 0);

    // Force immediate repeat evmScan with unchanged payload — evm_pools should skip duplicate updates
    radar.put("evm_attempt", 0);
    radar.put("evm_discovery_cursor", "bsc");
    sql.resetWriteCount();
    await radar.evmScan();
    const secondRunWrites = sql.getWriteCount();
    // Only state key writes (evm_attempt, evm_discovery_cursor, evm_status_bsc) should occur, not a duplicate evm_pools rewrite
    assert.ok(secondRunWrites <= 6, `Expected dirty-checked repeat evmScan writes <= 6, got ${secondRunWrites}`);

    // Verify maintain records assetBackoff for unsupported DEX assets after 2 misses & suppresses repeat polling
    radar.ingestCompetitive(
      [
        {
          network: "bsc",
          mint: bscUnindexed,
          name: "GhostAsset",
          symbol: "GHOST",
          observedAt: staleIso,
          checkedAt: staleIso,
          market: { pairAddress: "0x" + "8".repeat(40), priceUsd: 0.01, liquidityUsd: 7000, checkedAt: staleIso, source: "DEX Screener" },
        },
      ],
      now
    );

    radar.infra.pace = () => ({ stride: 1, delayMs: 125000 });
    await maintain(radar, "v92-test", now); // scan=1: evmCatchupChain=bsc -> miss #1
    await maintain(radar, "v92-test", now + 130000); // scan=2: turn=bsc -> miss #2 -> enters 15m assetBackoff
    const cp = radar.get("coverage_v71");
    assert.ok(cp.sources.bitget, "Checkpoint should track Bitget batch telemetry");
    assert.ok(cp.assetBackoff?.["bsc:" + bscUnindexed]?.retryAt > now + 130000, "Missed DEX asset should enter assetBackoff after 2 misses");
    const unindexedBefore = unindexedDexLookups;
    // Advance scan=5 (turn=bsc) while bscUnindexed is backed off; backed-off asset must be skipped
    radar.put("coverage_v71", { ...cp, scan: 4 });
    await maintain(radar, "v92-test", now + 260000);
    assert.ok(dexLookups >= 1, "Initial DEX lookup should have occurred");
    assert.equal(unindexedDexLookups, unindexedBefore, "Backed-off unsupported assets must not trigger repeat DEX polling");
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("V9.2 Calibrated intelligence qualifies active audited DEX tokens (>=30 growth) while keeping ELITE fail-closed", () => {
  const now = Date.now();
  const isoNow = new Date(now - 20_000).toISOString();
  const mint = "0x" + "d".repeat(40);
  const candidate = {
    network: "bsc",
    mint,
    name: "CalibratedDex",
    symbol: "CDEX",
    observedAt: isoNow,
    checkedAt: isoNow,
    poolCreatedAt: new Date(now - 600_000).toISOString(),
    tokenCreatedAt: new Date(now - 600_000).toISOString(),
    evmContractAudit: {
      complete: true,
      checkedAt: isoNow,
      ownerControlsClear: true,
      sourceVerified: true,
      organicActivityVerified: false,
      sellTaxPct: 1,
    },
    thirdPartyRisk: { materialFlag: false, source: "GoPlus Security API" },
    holders: { complete: true, top10OwnerPct: 12, holderCount: 240 },
    creatorHoldingPct: 1.2,
    assessment: { flags: [] },
    sellability: { state: "simulation-passed", checkedAt: isoNow, sellTax: 1, sellTaxPct: 1 },
    socialEvidence: {
      website: "https://cdex.example",
      x: "https://x.com/cdex",
      telegram: "https://t.me/cdex",
    },
    market: {
      pairAddress: "0x" + "7".repeat(40),
      priceUsd: 0.05,
      marketCap: 45000,
      fdv: 45000,
      liquidityUsd: 16000,
      volume5m: 9500,
      buys5m: 32,
      sells5m: 7,
      change5m: 18,
      holders: 240,
      checkedAt: isoNow,
      source: "DEX Screener",
    },
  };

  const base = assessPick(candidate, null, now);
  const alpha = alphaScores(candidate, base, null, now);
  assert.ok(alpha.scores.growth.score >= 30, `Expected calibrated DEX growth >= 30, got ${alpha.scores.growth.score}`);
  assert.ok(alpha.scores.security.score >= 60);

  const ranked = competitiveRank([candidate], [], now);
  const row = ranked.allCandidates[0];
  assert.equal(row.lifecycle, "WATCHLIST_ELIGIBLE", "Audited active DEX candidate should enter WATCHLIST_ELIGIBLE");
  assert.equal(ranked.watchlistCount, 1);
  assert.equal(ranked.overall.length, 0, "Strict ELITE_ELIGIBLE must remain fail-closed without manual independent review");

  const { radar } = makeRadar();
  radar.ingestCompetitive([candidate], now);
  const top = radar.top10(now);
  const topRow = top.allCandidates.find((x) => x.mint === mint);
  assert.equal(topRow?.automatedReview?.status, "AUTO_VERIFIED");

  // Missing data stays null, never fabricated as zero
  const blankPick = { network: "bsc", mint: "0x" + "f".repeat(40) };
  const blank = alphaScores(blankPick, assessPick(blankPick, null, now), null, now);
  assert.equal(blank.scores.growth.score, 0);
  assert.equal(blank.scores.growth.coverage, 0);
  assert.equal(blank.market, null);
});

test("V9.2 Telegram /new /bsc & /api/events exclude unresolved/pool tokens, and dashboard script compiles", async () => {
  const { radar } = makeRadar();
  const nowIso = new Date().toISOString();
  const namedBsc = "0x" + "4".repeat(40);
  const unnamedBsc = "0x" + "5".repeat(40);
  const poolSelfBsc = "0x" + "6".repeat(40);

  radar.sql.exec(
    "INSERT OR REPLACE INTO evm_pools VALUES(?,?,?,?)",
    "bsc",
    namedBsc,
    nowIso,
    JSON.stringify({ network: "bsc", mint: namedBsc, name: "VerifiedBsc", symbol: "VBSC", observedAt: nowIso, market: { pairAddress: "0x" + "a".repeat(40), priceUsd: 0.01 } })
  );
  radar.sql.exec(
    "INSERT OR REPLACE INTO evm_pools VALUES(?,?,?,?)",
    "bsc",
    unnamedBsc,
    nowIso,
    JSON.stringify({ network: "bsc", mint: unnamedBsc, observedAt: nowIso, market: { pairAddress: "0x" + "b".repeat(40), priceUsd: 0.01 } })
  );
  radar.sql.exec(
    "INSERT OR REPLACE INTO evm_pools VALUES(?,?,?,?)",
    "bsc",
    poolSelfBsc,
    nowIso,
    JSON.stringify({ network: "bsc", mint: poolSelfBsc, name: "PoolToken", isPoolContract: true, observedAt: nowIso, market: { pairAddress: poolSelfBsc, priceUsd: 0.01 } })
  );

  assert.equal(hasResolvedIdentity({ network: "bsc", mint: unnamedBsc }), false);
  assert.equal(isPoolMintMismatch({ network: "bsc", mint: poolSelfBsc, market: { pairAddress: poolSelfBsc } }), true);

  const origFetch = globalThis.fetch;
  const sent = [];
  try {
    globalThis.fetch = async (url, init) => {
      if (String(url).includes("/sendMessage")) {
        sent.push(JSON.parse(init.body));
        return Response.json({ ok: true, result: { message_id: sent.length } });
      }
      return Response.json({ ok: true, result: [] });
    };
    const secret = await radar.telegramWebhookSecret();
    const mkUpdate = (id, text) =>
      new Request("https://radar.local/telegram/webhook", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Telegram-Bot-Api-Secret-Token": secret },
        body: JSON.stringify({ update_id: id, message: { chat: { id: 999999, type: "private" }, from: { id: 999999 }, date: Math.floor(Date.now() / 1000), text } }),
      });

    const r1 = await radar.fetch(mkUpdate(701, "/bsc"));
    assert.equal(r1.status, 200);
    const bscMsg = sent[sent.length - 1]?.text ?? "";
    assert.ok(bscMsg.includes("VerifiedBsc"));
    assert.ok(!bscMsg.includes(unnamedBsc));
    assert.ok(!bscMsg.includes(poolSelfBsc));
    assert.ok(bscMsg.includes("diagnostic queue"));

    const r2 = await radar.fetch(mkUpdate(702, "/new"));
    assert.equal(r2.status, 200);
    const newMsg = sent[sent.length - 1]?.text ?? "";
    assert.ok(newMsg.includes("VerifiedBsc"));
    assert.ok(!newMsg.includes(poolSelfBsc));
  } finally {
    globalThis.fetch = origFetch;
  }

  // /api/events exposes activeFreshness & identityResolution
  const evRes = await radar.fetch(new Request("https://radar.local/api/events"));
  assert.equal(evRes.status, 200);
  const evBody = await evRes.json();
  assert.ok(evBody.activeFreshness && typeof evBody.activeFreshness.pct === "number");
  assert.ok(evBody.identityResolution && typeof evBody.identityResolution.pct === "number");

  // Dashboard HTML includes Diagnostic queue filter + Identity Engine chart & valid JS syntax
  assert.ok(dashboardHtml.includes("Diagnostic queue"));
  assert.ok(dashboardHtml.includes("Identity Engine"));
  const m = dashboardHtml.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(m?.[1], "Dashboard inline script should exist");
  assert.doesNotThrow(() => new Function(m[1]));
});
