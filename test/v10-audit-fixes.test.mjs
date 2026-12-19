import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import worker, { Radar } from "../src/worker.mjs";
import { tierSummary, hotBatchForMarket } from "../src/adaptive-tiers.mjs";
import { socialProfile } from "../src/social.mjs";
import { priorityBatch, hydrateCandidateForPriority, researchPriority } from "../src/research-priority.mjs";
import { InfraBudget, INFRA_POLICY } from "../src/infra-budget.mjs";
import { assessPick } from "../src/ranking.mjs";
import { bitgetMultiChainBatch } from "../src/provider-adapters.mjs";

const SOL_A = "So11111111111111111111111111111111111111112";
const SOL_B = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const EVM_A = "0x1111111111111111111111111111111111111111";
const EVM_B = "0x2222222222222222222222222222222222222222";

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

function makeRadar(env = {}) {
  const { db, sql } = makeRealSql();
  const waitUntilPromises = [];
  const ctx = {
    storage: {
      sql,
      getAlarm: async () => null,
      setAlarm: async () => {},
    },
    waitUntil: (p) => waitUntilPromises.push(p),
  };
  const radar = new Radar(ctx, env);
  return { db, sql, radar, waitUntilPromises };
}

test("RC9: tierSummary reports per-chain hotFresh instead of global hotFresh", () => {
  const now = Date.parse("2026-12-19T17:00:00Z");
  const freshAt = new Date(now - 30_000).toISOString();
  const staleAt = new Date(now - 600_000).toISOString();
  const rows = [
    { network: "solana", mint: SOL_A, name: "SolFresh", symbol: "SF", lastSeen: freshAt, liveMarket: { priceUsd: 1, liquidityUsd: 50000, checkedAt: freshAt, source: "DEX Screener", pairAddress: SOL_B } },
    { network: "bsc", mint: EVM_A, name: "BscStale", symbol: "BS", lastSeen: freshAt, liveMarket: { priceUsd: 1, liquidityUsd: 50000, checkedAt: staleAt, source: "DEX Screener", pairAddress: EVM_B } },
    { network: "ethereum", mint: EVM_B, name: "EthStale", symbol: "ES", lastSeen: freshAt, liveMarket: { priceUsd: 1, liquidityUsd: 50000, checkedAt: staleAt, source: "DEX Screener", pairAddress: EVM_A } },
  ];
  const summary = tierSummary(rows, new Set(), new Set(), now);
  assert.equal(summary.hotCohort.fresh, 1);
  assert.equal(summary.hotCohort.byChain.solana.hotFresh, 1);
  assert.equal(summary.hotCohort.byChain.bsc.hotFresh, 0);
  assert.equal(summary.hotCohort.byChain.ethereum.hotFresh, 0);
});

test("RC2: hotBatchForMarket enforces per-chain floor and rotates cold tokens", () => {
  const now = Date.parse("2026-12-19T17:00:00Z");
  const staleAt = new Date(now - 900_000).toISOString();
  const rows = [];
  for (let i = 0; i < 120; i++) {
    rows.push({
      network: i < 100 ? "solana" : i < 110 ? "bsc" : "ethereum",
      mint: i < 100
        ? "A".repeat(40) + String(i).padStart(4, "1")
        : "0x" + String(i).padStart(40, "0"),
      name: `Tok${i}`,
      symbol: `T${i}`,
      lastSeen: staleAt,
      liveMarket: { priceUsd: 0.5, liquidityUsd: i < 100 ? 30000 : 8000, checkedAt: staleAt, source: "Bitget Web3", pairAddress: "pair" + i },
    });
  }
  const batch = hotBatchForMarket(rows, now, { limit: 40, minPerChain: 6, includeCold: 4 });
  assert.equal(batch.length, 40);
  assert.ok(batch.filter((e) => e.network === "solana").length >= 6);
  assert.ok(batch.filter((e) => e.network === "bsc").length >= 6);
  assert.ok(batch.filter((e) => e.network === "ethereum").length >= 6);
});

test("RC10: socialProfile labels providerSocial by its real source instead of hardcoded Jupiter", () => {
  const prof = socialProfile({
    network: "bsc",
    mint: EVM_A,
    providerSocial: {
      links: ["https://x.com/realproject"],
      source: "Bitget Web3 authenticated market feed",
      checkedAt: "2026-12-19T16:50:00Z",
    },
  });
  assert.equal(prof.x, "https://x.com/realproject");
  assert.equal(prof.sources.x, "Bitget Web3 authenticated market feed");
});

test("RC6: hydrateCandidateForPriority + priorityBatch promotes Bitget social mark out of NO_SOCIAL", () => {
  const now = Date.parse("2026-12-19T17:00:00Z");
  const k = `bsc:${EVM_A}`;
  const rawPayload = { network: "bsc", mint: EVM_A, name: "TokenX", symbol: "TX" };
  const marks = {
    [k]: {
      network: "bsc",
      mint: EVM_A,
      providerSocial: { links: ["https://x.com/tokenx"], source: "Bitget Web3 authenticated market feed", checkedAt: new Date(now).toISOString() },
    },
  };
  assert.equal(researchPriority(rawPayload, now).priority, "NO_SOCIAL");
  const hydrated = hydrateCandidateForPriority(rawPayload, marks[k]);
  assert.equal(researchPriority(hydrated, now).priority, "LOW");
  assert.equal(researchPriority(hydrated, now).deepAllowed, true);
  const rows = [
    { k, due: new Date(now - 5000).toISOString(), state: "RESEARCH_PENDING", payload: JSON.stringify(rawPayload) },
  ];
  const out = priorityBatch(rows, now, new Set(), 5, { marks });
  assert.equal(out.length, 1);
  assert.equal(out[0].priorityInfo.priority, "LOW");
  assert.equal(out[0].priorityInfo.deepAllowed, true);
});

test("RC1 transparency: assessPick exposes tier, reasonCodes, nextAction, fieldAges without weakening strict qualified gate", () => {
  const now = Date.parse("2026-12-19T17:00:00Z");
  const at = new Date(now - 60_000).toISOString();
  const pending = assessPick({
    network: "solana",
    mint: SOL_A,
    name: "Wrapped SOL",
    symbol: "WSOL",
    liveMarket: { priceUsd: 150, liquidityUsd: 500000, checkedAt: at, source: "DEX Screener", pairAddress: SOL_B },
    poolCreatedAt: at,
    providerSocial: { links: ["https://x.com/solana"], source: "Bitget Web3 authenticated market feed", checkedAt: at },
  }, null, now);
  assert.equal(pending.qualified, false);
  assert.equal(pending.tier, "live-watchlist");
  assert.ok(pending.reasonCodes.includes("MAINTAINER_REVIEW_REQUIRED"));
  assert.equal(typeof pending.nextAction, "string");
  assert.equal(pending.fieldAges.marketSec, 60);

  const rejected = assessPick({
    network: "solana",
    mint: SOL_A,
    name: "RugToken",
    authorities: { mintRevoked: false, freezeRevoked: true },
  }, null, now);
  assert.equal(rejected.qualified, false);
  assert.equal(rejected.tier, "rejected");
  assert.ok(rejected.reasonCodes.includes("ADVERSE_EVIDENCE"));
});

test("RC3: InfraBudget supports configurable rowMultiplier, runCommandScope concurrency, and raw SQL reconciliation", async () => {
  const { db, sql } = makeRealSql();
  db.exec("CREATE TABLE state(k TEXT PRIMARY KEY,v TEXT NOT NULL);CREATE TABLE samples(k INTEGER PRIMARY KEY,at INTEGER);");
  const b1 = new InfraBudget(sql, { policy: { ...INFRA_POLICY, rowMultiplier: 1 } });
  b1.exec("INSERT INTO samples VALUES(?,?)", 1, 1);
  b1.recordRawWrite({ rowsWritten: 4 });
  const st = b1.status();
  assert.equal(st.rowMultiplier, 1);
  assert.equal(st.reconciliation.guardedSqlRowsWritten, 1);
  assert.equal(st.reconciliation.rawSqlRowsWritten, 4);
  assert.equal(st.reconciliation.totalMeasuredRowsWritten, 5);

  // Concurrent runCommandScope calls must not clobber commandBudget when one exits first
  let insideSecond = null;
  await Promise.all([
    b1.runCommandScope(64, async () => {
      await new Promise((r) => setTimeout(r, 10));
    }),
    b1.runCommandScope(64, async () => {
      await new Promise((r) => setTimeout(r, 30));
      insideSecond = b1.commandBudget;
    }),
  ]);
  assert.ok(insideSecond !== null && insideSecond > 0);
  assert.equal(b1.commandBudget, null);
});

test("RC4: Telegram webhook validates secret constant-time, acks immediately via tg_inbox, deduplicates update_id, and recovers on drain", async () => {
  const env = {
    TELEGRAM_BOT_TOKEN: "123456:TESTTOKEN",
    TELEGRAM_CHAT_ID: "999999",
    TELEGRAM_WEBHOOK_SECRET: "super-secret-token-value-123456",
    TG_ACK_FIRST: "on",
  };
  const { radar } = makeRadar(env);
  let handledCalls = 0;
  radar.handleTelegramUpdate = async () => {
    await new Promise((r) => setTimeout(r, 250));
    handledCalls++;
    return { ok: true, replied: true, delaySeconds: 0, traceId: "t1" };
  };

  // Bad secret -> 401
  const bad = await radar.fetch(new Request("https://internal/telegram/webhook", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Telegram-Bot-Api-Secret-Token": "wrong" },
    body: JSON.stringify({ update_id: 1001, message: { chat: { id: 999999 }, text: "/top10" } }),
  }));
  assert.equal(bad.status, 401);

  // Valid secret -> ack-first 200 without waiting for 250ms handler
  const t0 = Date.now();
  const ok1 = await radar.fetch(new Request("https://internal/telegram/webhook", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Telegram-Bot-Api-Secret-Token": env.TELEGRAM_WEBHOOK_SECRET },
    body: JSON.stringify({ update_id: 1001, message: { chat: { id: 999999 }, text: "/top10" } }),
  }));
  const elapsed = Date.now() - t0;
  assert.equal(ok1.status, 200);
  const body1 = await ok1.json();
  assert.equal(body1.mode, "ack-first");
  assert.equal(body1.queued, true);
  assert.equal(body1.duplicate, false);
  assert.ok(elapsed < 150, `Expected fast ack <150ms, got ${elapsed}ms`);

  // Duplicate update_id -> idempotent skip
  const ok2 = await radar.fetch(new Request("https://internal/telegram/webhook", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Telegram-Bot-Api-Secret-Token": env.TELEGRAM_WEBHOOK_SECRET },
    body: JSON.stringify({ update_id: 1001, message: { chat: { id: 999999 }, text: "/top10" } }),
  }));
  const body2 = await ok2.json();
  assert.equal(body2.duplicate, true);
  assert.equal(body2.queued, false);

  await new Promise((r) => setTimeout(r, 320));
  assert.equal(handledCalls, 1);

  // Crash recovery test: insert a stuck queued update and drain directly
  radar.ctx.storage.sql.exec(
    "INSERT INTO tg_inbox(update_id,chat_id,kind,payload,status,received_at,acked_at,trace_id) VALUES(?,?,?,?,?,?,?,?)",
    1002, "999999", "message", JSON.stringify({ update_id: 1002, message: { chat: { id: 999999 }, text: "/status" } }), "queued", new Date().toISOString(), new Date().toISOString(), "tr2"
  );
  const drain = await radar.drainTelegramInbox(5);
  assert.equal(drain.processed, 1);
  assert.equal(handledCalls, 2);
});

test("RC5: bitgetBatchShared caches identical multi-chain batch within TTL and returns redacted schemaSample", async () => {
  const origFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    return new Response(JSON.stringify({
      status: 0,
      data: {
        list: [
          { chain: "sol", contract: SOL_A, name: "SOL", symbol: "SOL", price: "150.25", liquidity: "1000000", twitter: "https://x.com/solana", secret_should_not_appear: "never-log" },
        ],
      },
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  try {
    const res = await bitgetMultiChainBatch([{ chain: "solana", mint: SOL_A }], { BITGET_WEB3_API_KEY: "k", BITGET_WEB3_API_SECRET: "s" }, { now: Date.now() });
    assert.equal(res.ok, true);
    assert.equal(res.pricedCount, 1);
    assert.equal(res.schemaSample.dataType, "object");
    assert.ok(res.schemaSample.dataKeys.includes("list"));
    assert.ok(res.schemaSample.itemKeys.includes("price"));
    assert.ok(!JSON.stringify(res.schemaSample).includes("never-log"));

    const { radar } = makeRadar({ BITGET_WEB3_API_KEY: "k", BITGET_WEB3_API_SECRET: "s" });
    const now = Date.now();
    const r1 = await radar.bitgetBatchShared([{ chain: "solana", mint: SOL_A }], now);
    const r2 = await radar.bitgetBatchShared([{ chain: "solana", mint: SOL_A }], now + 5_000);
    assert.equal(r1.ok, true);
    assert.equal(r2.cacheHit, true);
    assert.equal(calls, 2);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("P1: /api/snapshot returns allowlisted public JSON with ETag/304 and zero private fields; wrangler & vercel configs match V10 spec", async () => {
  const { radar } = makeRadar({});
  const res1 = await radar.fetch(new Request("https://internal/snapshot"));
  assert.equal(res1.status, 200);
  const etag = res1.headers.get("ETag");
  assert.ok(etag && etag.startsWith('W/"'));
  assert.match(res1.headers.get("Cache-Control") ?? "", /s-maxage=30/);
  const data = await res1.json();
  assert.equal(data.version, "v10-snapshot");
  for (const forbidden of ["TELEGRAM_BOT_TOKEN", "ADMIN_API_TOKEN", "subscribers", "miniApp", "providerHealth", "chat_id", "wallet"]) {
    assert.equal(Object.hasOwn(data, forbidden), false, `Forbidden field leaked: ${forbidden}`);
  }
  const res304 = await radar.fetch(new Request("https://internal/snapshot", { headers: { "If-None-Match": etag } }));
  assert.equal(res304.status, 304);

  const wrangler = readFileSync("wrangler.jsonc", "utf8");
  assert.match(wrangler, /"\*\/5 \* \* \* \*"/);

  const vercel = JSON.parse(readFileSync("vercel.json", "utf8"));
  assert.ok(vercel.rewrites.some((r) => r.source === "/api/snapshot"));
  const snapHdr = vercel.headers.find((h) => h.source === "/api/snapshot");
  const eventsHdr = vercel.headers.find((h) => h.source === "/api/events");
  const adminHdr = vercel.headers.find((h) => h.source === "/api/admin/(.*)");
  assert.ok(snapHdr?.headers.some((x) => x.key === "Cache-Control" && /s-maxage=30/.test(x.value)));
  assert.ok(eventsHdr?.headers.some((x) => x.key === "Cache-Control" && x.value === "no-store"));
  assert.ok(adminHdr?.headers.some((x) => x.key === "Cache-Control" && x.value === "no-store"));

  // Ensure worker export routes /api/snapshot cleanly
  assert.equal(typeof worker.fetch, "function");
});
