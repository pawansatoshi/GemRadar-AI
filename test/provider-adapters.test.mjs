import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import {
  heliusRpc,
  alchemyEndpoint,
  alchemyRedactedId,
  redactProviderMessage,
  alchemyRpc,
  alchemyTokenMetadata,
  signBitgetRequest,
  bitgetBatchBaseInfo,
  bitgetTokenSecurity,
  normalizeBitgetMarketItem,
  goplusSignature,
  goplusAccessToken,
  normalizeGoPlusSecurity,
  goplusTokenSecurity,
  verifyTelegramInitData,
  buildProviderMatrix,
} from "../src/provider-adapters.mjs";
import { selectEventProvider, scanFinalizedPairs } from "../src/evm-events.mjs";
import { Radar } from "../src/worker.mjs";
import worker from "../src/worker.mjs";
import { page } from "../src/dashboard.mjs";
import { rankDetailReport } from "../src/professional-report.mjs";
import { rankingDetailKeyboard } from "../src/ranking.mjs";

const now = Date.parse("2026-12-17T12:00:00Z");
const SECRET_ENV = {
  PREVIEW_MODE: false,
  HELIUS_API_KEY: "helius_test_key_12345",
  ALCHEMY_API_KEY: "alchemy_test_key_67890",
  BITGET_WEB3_API_KEY: "bgw_key_abc",
  BITGET_WEB3_API_SECRET: "bgw_secret_xyz_123",
  GOPLUS_APP_KEY: "gp_app_key_111",
  GOPLUS_APP_SECRET: "gp_app_secret_222",
  TELEGRAM_BOT_TOKEN: "123456:TEST_BOT_TOKEN_SECRET",
  TELEGRAM_CHAT_ID: "987654321",
};

function makeRadar(envOverrides = {}) {
  const db = new DatabaseSync(":memory:");
  const sql = {
    databaseSize: null,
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
      const result = stmt.run(...args);
      return { rowsWritten: Number(result.changes), *[Symbol.iterator]() {} };
    },
  };
  const ctx = { storage: { sql, getAlarm: async () => null, setAlarm: async () => {} } };
  const env = { ...SECRET_ENV, ...envOverrides };
  return { radar: new Radar(ctx, env), db };
}

test("Helius RPC authenticates, handles 429 cooldown, and redacts API key on errors", async () => {
  const disabled = await heliusRpc({ PREVIEW_MODE: true, HELIUS_API_KEY: "k" }, "getSlot");
  assert.equal(disabled.ok, false);
  assert.equal(disabled.state, "preview-disabled");

  const unconfigured = await heliusRpc({ PREVIEW_MODE: false }, "getSlot");
  assert.equal(unconfigured.state, "unconfigured");

  let seenUrl = "";
  const ok = await heliusRpc(SECRET_ENV, "getSlot", [], {
    now,
    fetcher: async (url) => {
      seenUrl = url;
      return new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: 333444 }), { status: 200 });
    },
  });
  assert.equal(ok.ok, true);
  assert.equal(ok.result, 333444);
  assert.ok(seenUrl.includes("mainnet.helius-rpc.com/?api-key=helius_test_key_12345"));

  const rateLimited = await heliusRpc(SECRET_ENV, "getSlot", [], {
    now,
    fetcher: async () => new Response("rate limited", { status: 429, headers: { "Retry-After": "45" } }),
  });
  assert.equal(rateLimited.ok, false);
  assert.equal(rateLimited.http, 429);
  assert.equal(rateLimited.retryAt, now + 180000);

  const errLeak = await heliusRpc(SECRET_ENV, "getSlot", [], {
    now,
    fetcher: async () =>
      new Response(
        JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          error: { message: "Denied at ?api-key=helius_test_key_12345 for helius_test_key_12345" },
        }),
        { status: 200 }
      ),
  });
  assert.equal(errLeak.ok, false);
  assert.ok(!errLeak.reason.includes(SECRET_ENV.HELIUS_API_KEY));
  assert.ok(errLeak.reason.includes("[redacted]"));
});

test("Alchemy multi-chain RPC & Token API validate chain IDs and never leak endpoint secrets", async () => {
  assert.equal(alchemyEndpoint("ethereum", "k"), "https://eth-mainnet.g.alchemy.com/v2/k");
  assert.equal(alchemyEndpoint("bsc", "k"), "https://bnb-mainnet.g.alchemy.com/v2/k");
  assert.equal(alchemyEndpoint("solana", "k"), "https://solana-mainnet.g.alchemy.com/v2/k");
  assert.equal(alchemyRedactedId("bsc"), "alchemy://bsc");
  assert.ok(!redactProviderMessage("failed https://eth-mainnet.g.alchemy.com/v2/my_secret_key", ["my_secret_key"]).includes("my_secret_key"));

  const mismatch = await alchemyRpc("bsc", SECRET_ENV, "eth_chainId", [], {
    now,
    fetcher: async () => new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: "0x1" }), { status: 200 }),
  });
  assert.equal(mismatch.ok, false);
  assert.equal(mismatch.reason, "Unexpected chain ID");

  const md = await alchemyTokenMetadata("ethereum", SECRET_ENV, "0x" + "A".repeat(40), {
    now,
    fetcher: async (url, init) => {
      assert.ok(url.startsWith("https://eth-mainnet.g.alchemy.com/v2/"));
      assert.equal(JSON.parse(init.body).method, "alchemy_getTokenMetadata");
      return new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: { name: "USD Coin", symbol: "USDC", decimals: 6 } }), { status: 200 });
    },
  });
  assert.equal(md.ok, true);
  assert.equal(md.data.symbol, "USDC");
  assert.equal(md.data.decimals, 6);
});

test("Bitget Web3 matches official @bitget-wallet/api canonical string body signing and normalizes market & batchGetFullInfo security", async () => {
  const payload = { list: [{ chain: "sol", contract: "Mint1" }] };
  const s1 = await signBitgetRequest({
    apiKey: "k1",
    apiSecret: "s1",
    apiPath: "/bgw-pro/market/v3/coin/batchGetBaseInfo",
    body: payload,
    timestamp: 1700000000000,
  });
  const officialBodyStr = JSON.stringify(payload);
  const officialCanonical = JSON.stringify({
    apiPath: "/bgw-pro/market/v3/coin/batchGetBaseInfo",
    body: officialBodyStr,
    "x-api-key": "k1",
    "x-api-timestamp": "1700000000000",
  });
  const expectedSig = crypto.createHmac("sha256", "s1").update(officialCanonical).digest("base64");
  assert.equal(s1.bodyStr, officialBodyStr);
  assert.equal(s1.canonical, officialCanonical);
  assert.equal(s1.headers["x-api-signature"], expectedSig);
  assert.equal(typeof JSON.parse(s1.canonical).body, "string");

  const emptySig = await signBitgetRequest({
    apiKey: "k1",
    apiSecret: "s1",
    apiPath: "/bgw-pro/market/v3/coin/getBaseInfo",
    timestamp: 1700000000000,
  });
  assert.equal(JSON.parse(emptySig.canonical).body, "");

  const batch = await bitgetBatchBaseInfo("bsc", ["0x" + "1".repeat(40), "0x" + "2".repeat(40)], SECRET_ENV, {
    now,
    fetcher: async (url, init) => {
      assert.ok(url.endsWith("/bgw-pro/market/v3/coin/batchGetBaseInfo"));
      assert.ok(init.headers["x-api-signature"]);
      assert.equal(typeof init.body, "string");
      return new Response(
        JSON.stringify({
          status: 0,
          data: [
            { contract: "0x" + "1".repeat(40), name: "Token One", symbol: "ONE", price: "0.012", liquidity: "45000", marketCap: "120000", change5m: "4.5" },
          ],
        }),
        { status: 200 }
      );
    },
  });
  assert.equal(batch.ok, true);
  assert.equal(batch.items.length, 1);
  assert.equal(batch.items[0].liveMarket.priceUsd, 0.012);
  assert.equal(batch.items[0].liveMarket.liquidityUsd, 45000);
  assert.equal(batch.items[0].liveMarket.source, "Bitget Web3 authenticated market feed");

  const fullItem = normalizeBitgetMarketItem(
    {
      contract: "MintFull",
      name: "FullInfo",
      symbol: "FULL",
      holders: 450,
      top10_holder_percent: 12.5,
      twitter: "https://x.com/fullinfo",
      market: {
        price: 0.04,
        liquidity: 65000,
        market_cap: 40000,
        fdv: 80000,
        volume_usd_5m: 3200,
        change_5m: 18.2,
        pairs: [{ pair_address: "pair_full_1" }],
      },
    },
    "solana",
    now
  );
  assert.equal(fullItem.liveMarket.marketCap, 40000);
  assert.equal(fullItem.liveMarket.fdv, 80000);
  assert.equal(fullItem.liveMarket.volume5m, 3200);
  assert.equal(fullItem.liveMarket.change5m, 18.2);
  assert.equal(fullItem.liveMarket.pairAddress, "pair_full_1");
  assert.equal(fullItem.top10HolderPct, 12.5);

  const sec = await bitgetTokenSecurity("solana", "A".repeat(44), SECRET_ENV, {
    now,
    fetcher: async (url) => {
      assert.ok(url.endsWith("/bgw-pro/market/v3/coin/batchGetFullInfo"));
      return new Response(
        JSON.stringify({
          status: 0,
          data: {
            list: [
              {
                contract: "A".repeat(44),
                holders: 110,
                top10_holder_percent: 14,
                security: { isHoneypot: false, sellTax: 2, buyTax: 1, highRisk: false, riskCount: 0, warnCount: 1, lpLock: true },
              },
            ],
          },
        }),
        { status: 200 }
      );
    },
  });
  assert.equal(sec.ok, true);
  assert.equal(sec.risk.isHoneypot, false);
  assert.equal(sec.risk.highRisk, false);
  assert.equal(sec.risk.lpLock, true);
  assert.equal(sec.risk.top10HolderPct, 14);
});

test("Bitget HTTP 403 triggers cooldown isolation without breaking Radar or failover", async () => {
  const { radar } = makeRadar();
  const res = await radar.runAdapter("bitget-web3", "bopenapi.bgwapi.io", ({ now: tNow, prior }) =>
    bitgetBatchBaseInfo("solana", ["So11111111111111111111111111111111111111112"], SECRET_ENV, {
      now: tNow,
      prior,
      fetcher: async () => new Response(JSON.stringify({ status: 403, msg: "Forbidden" }), { status: 403 }),
    })
  );
  assert.equal(res.ok, false);
  assert.equal(res.http, 403);
  assert.ok(res.retryAt > Date.now());
  assert.equal(radar.get("provider_health_bitget-web3").state, "degraded");
  const cooled = await radar.runAdapter("bitget-web3", "bopenapi.bgwapi.io", async () => assert.fail("should be in cooldown"));
  assert.equal(cooled.state, "cooldown");
});

test("GoPlus OAuth2 SHA-1 token caches properly and normalizes EVM + Solana security checks", async () => {
  const sig = await goplusSignature("appKey", "appSecret", 1700000000);
  assert.match(sig, /^[0-9a-f]{40}$/);

  let tokenCalls = 0;
  const fetcher = async (url, init) => {
    if (url.endsWith("/api/v1/token")) {
      tokenCalls++;
      const body = JSON.parse(init.body);
      assert.equal(body.app_key, SECRET_ENV.GOPLUS_APP_KEY);
      assert.match(body.sign, /^[0-9a-f]{40}$/);
      return new Response(JSON.stringify({ code: 1, result: { access_token: "gp_bearer_1", expires_in: 3600 } }), { status: 200 });
    }
    if (url.includes("/token_security/56")) {
      assert.equal(init.headers.Authorization, "gp_bearer_1");
      const addr = "0x" + "b".repeat(40);
      return new Response(
        JSON.stringify({
          code: 1,
          result: {
            [addr]: {
              is_honeypot: "0",
              cannot_sell_all: "0",
              is_open_source: "1",
              is_mintable: "0",
              owner_change_balance: "0",
              is_proxy: "0",
              hidden_owner: "0",
              sell_tax: "0.02",
              buy_tax: "0.01",
              holder_count: "120",
              holders: [{ percent: "0.05" }, { percent: "0.03" }],
            },
          },
        }),
        { status: 200 }
      );
    }
    throw new Error("Unexpected URL: " + url);
  };

  const first = await goplusTokenSecurity("bsc", "0x" + "B".repeat(40), SECRET_ENV, { now, fetcher });
  assert.equal(first.ok, true);
  assert.equal(first.normalized.sellability.state, "simulation-passed");
  assert.equal(first.normalized.sellability.sellTax, 2);
  assert.equal(first.normalized.evmContractAudit.ownerControlsClear, true);
  assert.equal(first.normalized.top10HolderPct, 8);
  assert.equal(tokenCalls, 1);

  const second = await goplusTokenSecurity("bsc", "0x" + "B".repeat(40), SECRET_ENV, {
    now: now + 60000,
    tokenCache: first.tokenCache,
    fetcher,
  });
  assert.equal(second.ok, true);
  assert.equal(tokenCalls, 1);

  const solNorm = normalizeGoPlusSecurity(
    {
      code: 1,
      result: {
        ["S".repeat(44)]: {
          non_transferable: "1",
          mintable: { status: "1" },
          holder_count: "40",
        },
      },
    },
    "solana",
    "S".repeat(44),
    now
  );
  assert.equal(solNorm.sellability.state, "blocked");
  assert.ok(solNorm.thirdPartyRisk.risks.some((r) => r.name.includes("Non-transferable")));
});

test("EVM finalized log scanner selects Alchemy first and fails over to public RPCs on cooldown", async () => {
  const health = {};
  const first = selectEventProvider("bsc", health, now, SECRET_ENV);
  assert.equal(first, "alchemy://bsc");

  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (String(url).includes("alchemy.com")) {
      return new Response("too many requests", { status: 429, headers: { "retry-after": "60" } });
    }
    return new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: "0x100" }), { status: 200 });
  };
  try {
    const scan = await scanFinalizedPairs("bsc", null, { now, provider: first, env: SECRET_ENV });
    assert.equal(scan.ok, false);
    assert.ok(scan.retryAt > now);
    health[first] = { retryAt: scan.retryAt, lastAttempt: now };
    const second = selectEventProvider("bsc", health, now + 1000, SECRET_ENV);
    assert.ok(typeof second === "string" && !second.startsWith("alchemy://"));
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("Radar fails over from Helius to Alchemy Solana RPC and uses Bitget/GoPlus in refreshCompetitive", async () => {
  const origFetch = globalThis.fetch;
  const mint = "C".repeat(44);
  const { radar } = makeRadar();
  const liveNow = Date.now();
  try {
    const k = "solana:" + mint;
    const dueIso = new Date(liveNow - 60000).toISOString();
    radar.sql.exec(
      "INSERT OR REPLACE INTO competitive_candidates(k,chain,state,firstSeen,lastSeen,due,lastAttempt,retries,payload) VALUES(?,?,?,?,?,?,?,?,?)",
      k,
      "solana",
      "WATCHLIST_ELIGIBLE",
      dueIso,
      dueIso,
      dueIso,
      null,
      0,
      JSON.stringify({
        mint,
        network: "solana",
        name: "FailoverToken",
        symbol: "FOV",
        kind: "create",
        observedAt: dueIso,
        checkedAt: dueIso,
        lastSeen: dueIso,
        socialEvidence: { website: "https://example.org" },
      })
    );

    const calledUrls = [];
    globalThis.fetch = async (url) => {
      const u = String(url);
      calledUrls.push(u);
      if (u.includes("mainnet.helius-rpc.com")) {
        return new Response("rate limit", { status: 429, headers: { "Retry-After": "120" } });
      }
      if (u.includes("solana-mainnet.g.alchemy.com")) {
        return new Response(
          JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            result: {
              value: {
                amount: "1000000000",
                decimals: 6,
                data: { parsed: { info: { mintAuthority: null, freezeAuthority: null, supply: "1000000000", decimals: 6 } } },
              },
            },
          }),
          { status: 200 }
        );
      }
      if (u.includes("api.dexscreener.com")) {
        return new Response("busy", { status: 429, headers: { "Retry-After": "60" } });
      }
      if (u.includes("bopenapi.bgwapi.io/bgw-pro/market/v3/coin/getBaseInfo") || u.includes("bopenapi.bgwapi.io/bgw-pro/market/v3/coin/batchGetBaseInfo")) {
        return new Response(
          JSON.stringify({
            status: 0,
            data: [{ contract: mint, price: "0.025", liquidity: "18000", marketCap: "25000", holders: 95 }],
          }),
          { status: 200 }
        );
      }
      if (u.includes("api.gopluslabs.io/api/v1/token")) {
        return new Response(JSON.stringify({ code: 1, result: { access_token: "gp_live_tok", expires_in: 3600 } }), { status: 200 });
      }
      if (u.includes("api.gopluslabs.io/api/v1/solana/token_security")) {
        return new Response(
          JSON.stringify({ code: 1, result: { [mint]: { non_transferable: "0", holder_count: "95" } } }),
          { status: 200 }
        );
      }
      if (u.includes("api.rugcheck.xyz")) {
        return new Response(JSON.stringify({ score: 1, risks: [] }), { status: 200 });
      }
      return new Response(JSON.stringify({}), { status: 200 });
    };

    const rpcRes = await radar.solanaRpc("getAccountInfo", [mint, { encoding: "jsonParsed" }]);
    assert.equal(rpcRes.value.decimals, 6);
    assert.equal(radar.get("provider_health_helius-rpc").state, "degraded");
    assert.equal(radar.get("provider_health_alchemy-solana").state, "ok");
    assert.ok(calledUrls.some((u) => u.includes("mainnet.helius-rpc.com")));
    assert.ok(calledUrls.some((u) => u.includes("solana-mainnet.g.alchemy.com")));

    await radar.refreshCompetitive(liveNow);
    const stored = JSON.parse([...radar.sql.exec("SELECT payload FROM competitive_candidates WHERE k=?", k)][0].payload);
    assert.equal(stored.liveMarket.priceUsd, 0.025);
    assert.equal(stored.liveMarket.source, "Bitget Web3 authenticated market feed");
    assert.equal(stored.thirdPartyRisk.source, "GoPlus Security API");
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("Telegram Mini App HMAC-SHA256 initData verification & worker routes work and never leak secrets", async () => {
  const botToken = SECRET_ENV.TELEGRAM_BOT_TOKEN;
  const liveClock = Date.now();
  const authDate = Math.floor(liveClock / 1000);
  const enc = new TextEncoder();
  const params = new URLSearchParams({
    auth_date: String(authDate),
    query_id: "AAEAAAE",
    start_param: "top10",
    user: JSON.stringify({ id: 987654321, first_name: "Pawan", username: "pawansatoshi", language_code: "en" }),
  });
  const check = [...params.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([k, v]) => `${k}=${v}`)
    .join("\n");
  const secretKey = await globalThis.crypto.subtle.sign(
    "HMAC",
    await globalThis.crypto.subtle.importKey("raw", enc.encode("WebAppData"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]),
    enc.encode(botToken)
  );
  const sigBytes = await globalThis.crypto.subtle.sign(
    "HMAC",
    await globalThis.crypto.subtle.importKey("raw", secretKey, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]),
    enc.encode(check)
  );
  const hash = Array.from(new Uint8Array(sigBytes), (b) => b.toString(16).padStart(2, "0")).join("");
  params.set("hash", hash);
  const initData = params.toString();

  const validRes = await verifyTelegramInitData(initData, botToken, { now: liveClock });
  assert.equal(validRes.valid, true);
  assert.equal(validRes.user.id, 987654321);
  assert.equal(validRes.startParam, "top10");

  const tampered = await verifyTelegramInitData(initData.replace("pawansatoshi", "attacker"), botToken, { now: liveClock });
  assert.equal(tampered.valid, false);
  assert.equal(tampered.reason, "Telegram initData signature mismatch");

  const expired = await verifyTelegramInitData(initData, botToken, { now: liveClock + 90000 * 1000 });
  assert.equal(expired.valid, false);
  assert.equal(expired.reason, "Telegram initData expired");

  const { radar } = makeRadar();
  const verifyRes = await radar.fetch(new Request("https://internal/miniapp/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ initData }),
  }));
  const verifyJson = await verifyRes.json();
  assert.equal(verifyJson.verified, true);
  assert.equal(verifyJson.isOwner, true);
  assert.equal(verifyJson.user.username, "pawansatoshi");

  const { radar: previewRadar } = makeRadar({ PREVIEW_MODE: true });
  const previewVerify = await (await previewRadar.fetch(new Request("https://internal/miniapp/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ initData }),
  }))).json();
  assert.equal(previewVerify.verified, false);
  assert.equal(previewVerify.previewMode, true);

  const stateRes = await radar.fetch(new Request("https://internal/state", {
    headers: { "X-Telegram-Init-Data": initData },
  }));
  const stateJson = await stateRes.json();
  assert.equal(stateJson.version, "v9");
  assert.equal(stateJson.miniApp.verified, true);
  assert.equal(Array.isArray(stateJson.providersMatrix), true);
  assert.equal(stateJson.providersMatrix.length, 5);
  const serialized = JSON.stringify(stateJson);
  for (const k of ["HELIUS_API_KEY", "ALCHEMY_API_KEY", "BITGET_WEB3_API_KEY", "BITGET_WEB3_API_SECRET", "GOPLUS_APP_KEY", "GOPLUS_APP_SECRET", "TELEGRAM_BOT_TOKEN"]) {
    assert.equal(serialized.includes(SECRET_ENV[k]), false, `Secret ${k} leaked in /state payload`);
  }
});

test("buildProviderMatrix & V8 dashboard expose adaptive themes, Mini App SDK, and provider matrix", () => {
  const previewMatrix = buildProviderMatrix({ PREVIEW_MODE: true });
  assert.equal(previewMatrix.length, 5);
  assert.ok(previewMatrix.filter((p) => p.id !== "telegram").every((p) => p.state === "preview-disabled"));
  assert.equal(previewMatrix.find((p) => p.id === "telegram").state, "disabled");

  const liveMatrix = buildProviderMatrix(SECRET_ENV, {
    "helius-rpc": { state: "ok" },
    "alchemy-ethereum": { state: "ok" },
    "bitget-web3": { state: "ok" },
    "goplus-bsc": { state: "ok" },
  });
  assert.ok(liveMatrix.every((p) => p.configured === true));

  assert.ok(page.includes("GemRadar Intelligence V9"));
  assert.ok(page.includes("https://telegram.org/js/telegram-web-app.js"));
  assert.ok(page.includes("Provider implementation matrix"));
  assert.ok(page.includes('id="theme"'));
  assert.ok(page.includes("prefers-color-scheme: dark") || page.includes("prefers-color-scheme:dark"));
  const script = page.match(/<script>([\s\S]*?)<\/script>/)[1];
  assert.doesNotThrow(() => new Function(script));
  assert.ok(typeof worker.fetch === "function");
});

test("Radar sends rich HTML private owner alert on newly ELITE_ELIGIBLE candidate without duplicates and handles /language /new /check EVM", async () => {
  const origFetch = globalThis.fetch;
  const { radar } = makeRadar();
  const liveNow = Date.now();
  const freshIso = new Date(liveNow - 30000).toISOString();
  const evmAddr = "0x" + "e".repeat(40);
  const sentMessages = [];
  let updateId = 1;

  try {
    // Seed an eligible watchlist candidate with 2 comparable market samples for growth >= 30 & WATCHLIST_ELIGIBLE transition
    const solMint = "D".repeat(44);
    const earlierIso = new Date(liveNow - 120000).toISOString();
    radar.ingestCompetitive(
      [
        {
          network: "solana",
          mint: solMint,
          name: "AlphaGem",
          symbol: "AGEM",
          observedAt: earlierIso,
          checkedAt: earlierIso,
          chainBlockTime: earlierIso,
          poolCreatedAt: earlierIso,
          transactionConfirmed: true,
          authorities: { mintRevoked: true, freezeRevoked: true },
          holders: { complete: true, top10OwnerPct: 11 },
          creatorHoldingPct: 1.5,
          assessment: { flags: [] },
          sellability: { state: "route-quoted", checkedAt: earlierIso, priceImpactPct: 1.2 },
          jupiterAudit: { checkedAt: earlierIso, organicScore: 84, suspicious: false },
          market: {
            pairAddress: "P".repeat(44),
            priceUsd: 0.012,
            marketCap: 20000,
            fdv: 40000,
            liquidityUsd: 8000,
            change5m: 5.0,
            checkedAt: earlierIso,
            source: "DEX Screener",
          },
          socialEvidence: { website: "https://alphagem.example", x: "https://x.com/alphagem", telegram: "https://t.me/alphagem" },
        },
      ],
      liveNow - 100000
    );
    radar.ingestCompetitive(
      [
        {
          network: "solana",
          mint: solMint,
          name: "AlphaGem",
          symbol: "AGEM",
          observedAt: freshIso,
          checkedAt: freshIso,
          chainBlockTime: earlierIso,
          poolCreatedAt: earlierIso,
          transactionConfirmed: true,
          authorities: { mintRevoked: true, freezeRevoked: true },
          holders: { complete: true, top10OwnerPct: 11 },
          creatorHoldingPct: 1.5,
          assessment: { flags: [] },
          sellability: { state: "route-quoted", checkedAt: freshIso, priceImpactPct: 1.2 },
          jupiterAudit: { checkedAt: freshIso, organicScore: 84, suspicious: false },
          market: {
            pairAddress: "P".repeat(44),
            priceUsd: 0.015,
            marketCap: 25000,
            fdv: 50000,
            liquidityUsd: 14000,
            change5m: 22.5,
            checkedAt: freshIso,
            source: "DEX Screener",
          },
          socialEvidence: { website: "https://alphagem.example", x: "https://x.com/alphagem", telegram: "https://t.me/alphagem" },
        },
      ],
      liveNow
    );
    radar.put("settings", { paused: false, alerts: true, alertMode: "qualified-research", policyRevision: 2 });

    const rank = radar.top10();
    const candidateRow = rank.allCandidates.find((x) => x.mint === solMint);
    assert.ok(candidateRow);
    const reportHtml = rankDetailReport(candidateRow);
    assert.ok(reportHtml.includes("Market cap"));
    assert.ok(reportHtml.includes("FDV/Implied"));
    assert.ok(reportHtml.includes("+22.50%"));
    assert.ok(reportHtml.includes("https://alphagem.example"));
    const reportHi = rankDetailReport(candidateRow, "hi");
    assert.ok(reportHi.includes("टोकन रिसर्च रिपोर्ट"));
    assert.ok(reportHi.includes("30 / 30 / 40"));
    const kb = rankingDetailKeyboard(candidateRow);
    for (const btn of kb.inline_keyboard.flat()) {
      if (btn.callback_data) assert.ok(new TextEncoder().encode(btn.callback_data).length <= 64);
    }

    globalThis.fetch = async (url, init) => {
      const u = String(url);
      if (u.includes("/sendMessage")) {
        const body = JSON.parse(init.body);
        sentMessages.push(body);
        return new Response(JSON.stringify({ ok: true, result: { message_id: sentMessages.length, chat: { id: 987654321, type: "private" } } }), { status: 200 });
      }
      if (u.includes("/getUpdates")) {
        const updates = [
          { update_id: updateId++, message: { chat: { id: 987654321, type: "private" }, from: { id: 987654321 }, date: Math.floor(Date.now() / 1000), text: "/language hi" } },
          { update_id: updateId++, message: { chat: { id: 987654321, type: "private" }, from: { id: 987654321 }, date: Math.floor(Date.now() / 1000), text: "/new" } },
          { update_id: updateId++, message: { chat: { id: 987654321, type: "private" }, from: { id: 987654321 }, date: Math.floor(Date.now() / 1000), text: `/check ${evmAddr} ethereum` } },
        ];
        return new Response(JSON.stringify({ ok: true, result: updates }), { status: 200 });
      }
      if (u.includes("api.gopluslabs.io/api/v1/token")) {
        return new Response(JSON.stringify({ code: 1, result: { access_token: "gp_tok", expires_in: 3600 } }), { status: 200 });
      }
      if (u.includes("api.gopluslabs.io/api/v1/token_security/1")) {
        return new Response(JSON.stringify({ code: 1, result: { [evmAddr]: { is_honeypot: "0", cannot_sell_all: "0", is_open_source: "1", is_mintable: "0", owner_change_balance: "0", sell_tax: "0.01", holder_count: "80" } } }), { status: 200 });
      }
      if (u.includes("eth-mainnet.g.alchemy.com")) {
        return new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: { name: "EvmGem", symbol: "EGEM", decimals: 18 } }), { status: 200 });
      }
      return new Response(JSON.stringify([]), { status: 200 });
    };

    // Trigger updateTop10() directly to verify automatic WATCHLIST_ELIGIBLE + momentum-surge alert emission & idempotency
    radar.refreshCompetitive = async () => {};
    await radar.updateTop10();
    const afterUpdateCount = sentMessages.length;
    assert.ok(sentMessages.some((m) => m.parse_mode === "HTML" && m.text.includes("AlphaGem") && m.reply_markup?.inline_keyboard?.length > 0));
    await radar.updateTop10();
    assert.equal(sentMessages.length, afterUpdateCount, "Idempotent alert keys prevent duplicate alerts on repeat cycles");

    await radar.pollCommands();
    assert.equal(radar.get("bot_language"), "hi");
    assert.ok(sentMessages.some((m) => m.text.includes("हिन्दी") || m.text.includes("भाषा")));
    assert.ok(sentMessages.some((m) => m.text.includes("EvmGem") && m.text.includes(evmAddr)));
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("GoPlus probeAuthFormats recovers when raw header fails 4012 and caches winning headerMode without exposing secrets", async () => {
  const seenAuth = [];
  const gpEnv = { GOPLUS_APP_KEY: "gp_secret_key_xyz", GOPLUS_APP_SECRET: "gp_secret_val_999" };
  const fetcher = async (url, init) => {
    if (String(url).endsWith("/api/v1/token")) {
      return new Response(JSON.stringify({ code: 1, result: { access_token: "gp_super_secret_token_abc", expires_in: 3600 } }), { status: 200 });
    }
    seenAuth.push(init.headers.Authorization);
    if (!String(init.headers.Authorization).startsWith("Bearer ")) {
      return new Response(JSON.stringify({ code: 4012, message: "signature verification failure" }), { status: 200 });
    }
    return new Response(
      JSON.stringify({
        code: 1,
        result: {
          "0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2": {
            is_honeypot: "0",
            cannot_sell_all: "0",
            is_open_source: "1",
            is_mintable: "0",
            owner_change_balance: "0",
            sell_tax: "0",
          },
        },
      }),
      { status: 200 }
    );
  };

  const res = await goplusTokenSecurity("ethereum", "0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2", gpEnv, {
    fetcher,
    now,
    probeAuthFormats: true,
  });
  assert.equal(res.ok, true);
  assert.equal(res.headerMode, "bearer");
  assert.equal(res.tokenCache.headerMode, "bearer");
  assert.deepEqual(seenAuth, ["gp_super_secret_token_abc", "Bearer gp_super_secret_token_abc"]);

  // Second call reuses cached bearer headerMode directly without sending raw first
  const res2 = await goplusTokenSecurity("ethereum", "0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2", gpEnv, {
    fetcher,
    now: now + 10000,
    tokenCache: res.tokenCache,
  });
  assert.equal(res2.ok, true);
  assert.equal(seenAuth.length, 3);
  assert.equal(seenAuth[2], "Bearer gp_super_secret_token_abc");

  // Hard failure emits zero-secret authDiagnostics
  const failRes = await goplusTokenSecurity("ethereum", "0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2", gpEnv, {
    now,
    probeAuthFormats: true,
    fetcher: async (url) => {
      if (String(url).endsWith("/api/v1/token")) {
        return new Response(JSON.stringify({ code: 1, result: { access_token: "gp_super_secret_token_abc", expires_in: 3600 } }), { status: 200 });
      }
      return new Response(JSON.stringify({ code: 4012, message: "signature verification failure" }), { status: 401 });
    },
  });
  assert.equal(failRes.ok, false);
  assert.equal(failRes.authDiagnostics.code, 4012);
  assert.equal(failRes.authDiagnostics.tokenLength, "gp_super_secret_token_abc".length);
  const serializedDiag = JSON.stringify(failRes);
  assert.equal(serializedDiag.includes("gp_super_secret_token_abc"), false);
  assert.equal(serializedDiag.includes(gpEnv.GOPLUS_APP_SECRET), false);
});

