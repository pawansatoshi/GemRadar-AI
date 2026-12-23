import test from "node:test";
import assert from "node:assert/strict";
import { INTELLIGENCE_MODULES, intelligenceModules, earlyRejection, selectionScore, freshnessSegments, virtualPortfolio, matchLocalToken } from "../src/intelligence-modules.mjs";
import { hotBatchForMarket } from "../src/adaptive-tiers.mjs";
import { bitgetMultiChainBatch } from "../src/provider-adapters.mjs";
import { priorityMarket } from "../src/maintenance.mjs";
import { encode58 } from "../src/chain.mjs";

const now = Date.now();
const iso = (t) => new Date(t).toISOString();
const solMint = (n) => encode58(new Uint8Array(32).fill(n));
const bscMint = (n) => "0x" + n.toString(16).padStart(40, "a");
const fresh = iso(now - 60000);

const healthy = (n = 10, opts = {}) => ({
  network: "solana",
  mint: solMint(n),
  name: `Healthy${n}`,
  symbol: `H${n}`,
  kind: "provider-pool",
  authorities: { mintRevoked: true, freezeRevoked: true, checkedAt: fresh },
  sellability: { state: "passed", honeypot: false, sellTax: 0, checkedAt: fresh, source: "Jupiter" },
  holders: { complete: true, holderCount: 800, top10OwnerPct: 12 },
  creatorHoldingPct: 2,
  devHistory: { rugs: 0, launches: 2, checkedAt: fresh },
  liveMarket: {
    priceUsd: 0.12, liquidityUsd: 80000, volume24h: 250000, volume5m: 4200,
    buys24h: 300, sells24h: 180, change5m: 6.5, change1h: 18, change24h: 42,
    holders: 800, checkedAt: fresh, source: "Bitget Web3 authenticated market feed",
    pairAddress: "Pair" + n, socialClaims: { websites: [{ url: "https://example.org" }], socials: [{ type: "twitter", url: "https://x.com/example" }, { type: "telegram", url: "https://t.me/example" }] },
  },
  ...opts,
});

test("eight lightweight intelligence modules expose scores, states and honest missing evidence", () => {
  const out = intelligenceModules(healthy(), now);
  assert.deepEqual(out.modules.map((m) => m.id), [...INTELLIGENCE_MODULES]);
  assert.equal(out.modules.length, 8);
  for (const m of out.modules) {
    assert.ok(m.score === null || (m.score >= 0 && m.score <= 100), `${m.id} score in range`);
    assert.ok(["pass", "warn", "fail", "unknown"].includes(m.state));
    assert.ok(Array.isArray(m.evidence));
  }
  assert.ok(out.radar.score !== null && out.radar.knownModules >= 6);
  const unknown = intelligenceModules({ network: "solana", mint: solMint(2), liveMarket: { priceUsd: 1, checkedAt: fresh } }, now);
  const sell = unknown.modules.find((m) => m.id === "sellability");
  assert.equal(sell.state, "unknown", "missing sell evidence stays unknown, never pass");
  assert.ok(sell.missing.length > 0);
});

test("early rejection removes confirmed high-risk rows from priority research but never weakens gates", () => {
  const bad = healthy(11, { thirdPartyRisk: { materialFlag: true, checkedAt: fresh, source: "Bitget" } });
  assert.equal(earlyRejection(bad, now).tier, "reject");
  assert.equal(earlyRejection(bad, now).lowFrequency, true);
  assert.ok(selectionScore(bad, now) < 0);
  const advisory = healthy(12, { providerWarnings: ["Bitget provider warning recorded"], warningAt: fresh });
  assert.equal(earlyRejection(advisory, now).tier, "research", "advisory warnings alone do not reject");
  const unpriced = healthy(13, { liveMarket: undefined, marketMisses: 2 });
  assert.equal(earlyRejection(unpriced, now).tier, "observe");
  const good = healthy(14);
  assert.equal(earlyRejection(good, now).tier, "research");
  assert.ok(selectionScore(good, now) > selectionScore(unpriced, now));
});

test("hotBatchForMarket prefers priceable candidates and drops high-risk rows", () => {
  const rows = [];
  for (let i = 0; i < 12; i++) rows.push(healthy(30 + i));
  for (let i = 0; i < 8; i++) rows.push({ ...healthy(60 + i), liveMarket: { priceUsd: 0, checkedAt: fresh, source: "none" } });
  rows.push(healthy(90, { thirdPartyRisk: { materialFlag: true, checkedAt: fresh, source: "Bitget" } }));
  for (const r of rows) r.liveMarket.checkedAt = iso(now - 600000);
  const batch = hotBatchForMarket(rows, now, { limit: 12, windowMs: 90000 });
  assert.equal(batch.length, 12);
  assert.ok(!batch.some((e) => e.thirdPartyRisk?.materialFlag), "high-risk candidate excluded");
  assert.equal(batch.slice(0, 12).filter((e) => e.liveMarket.priceUsd > 0).length, 12, "priceable rows fill all slots first");
});

test("freshnessSegments reports registry, priceable priority pool and ranking candidates separately", () => {
  const rows = [
    { ...healthy(100), key: "solana:" + solMint(100) },
    { ...healthy(101), key: "solana:" + solMint(101), liveMarket: { ...healthy(101).liveMarket, checkedAt: iso(now - 300000) } },
    { ...healthy(102), key: "solana:" + solMint(102), thirdPartyRisk: { materialFlag: true, checkedAt: fresh } },
    { ...healthy(103), key: "solana:" + solMint(103), liveMarket: undefined, marketMisses: 3 },
  ];
  const seg = freshnessSegments(rows, now, { rankingKeys: new Set(["solana:" + solMint(100)]) });
  assert.equal(seg.registry.total, 4);
  assert.equal(seg.registry.fresh, 2, "Fresh rows are counted strictly within 240s, including a rejected row's fresh market observation");
  assert.equal(seg.priceablePriorityPool.total, 2, "rejected/observed rows are not in priority pool");
  assert.equal(seg.priceablePriorityPool.fresh, 1);
  assert.equal(seg.rankingCandidates.total, 2);
  assert.equal(seg.rankingCandidates.fresh, 1);
  assert.equal(seg.observationList.total, 2);
  assert.equal(seg.observationList.confirmedRejected, 1);
  const allFresh = freshnessSegments([{ ...healthy(104), key: "k" }], now);
  assert.equal(allFresh.registry.pct, 100);
});

test("virtual portfolio exposes genuine delayed paper tracking without inventing fills", () => {
  const vp = virtualPortfolio({ total: 4, simulated: 2, positive: 1, meanReturnPct: 3.5, sumIndependentNetUsd: 1.75, states: { simulated: 2, unmeasured: 2 }, policy: { positionUsd: 25 } });
  assert.equal(vp.state, "tracking");
  assert.equal(vp.simulated, 2);
  assert.equal(vp.positive, 1);
  assert.equal(virtualPortfolio(null).state, "unavailable");
});

test("matchLocalToken finds contracts, names and tickers across chains", () => {
  const rows = [healthy(110), { ...healthy(111), network: "base", mint: "0x" + "b".repeat(40), name: "Base Cheese", symbol: "CHEESE" }];
  assert.equal(matchLocalToken(rows, solMint(110))[0].mint, solMint(110));
  assert.equal(matchLocalToken(rows, "cheese")[0].network, "base");
  assert.equal(matchLocalToken(rows, "CHEESE")[0].symbol, "CHEESE");
  assert.equal(matchLocalToken(rows, "zzzz").length, 0);
});

test("Base chain mapping is preserved in multi-chain Bitget batches", async () => {
  const base = "0x" + "c".repeat(40);
  const fetcher = async () => Response.json({ status: 0, data: { items: [{ chain: "base", contract: base, name: "Base Token", symbol: "BASE", price: "0.5", liquidity: "20000" }] } });
  const res = await bitgetMultiChainBatch([{ chain: "base", mint: base }], { BITGET_WEB3_API_KEY: "k", BITGET_WEB3_API_SECRET: "s" }, { fetcher, now });
  assert.equal(res.ok, true);
  assert.equal(res.items.length, 1);
  assert.equal(res.items[0].network, "base");
  assert.equal(res.byChain.base, 1);
});

test("priorityMarket replaces unpriceable slots with supplementary DEX quotes and keeps observation list", async () => {
  const staleIso = iso(now - 600000);
  const priceable = [healthy(120), healthy(121), healthy(122)].map((e) => ({ ...e, liveMarket: { ...e.liveMarket, checkedAt: staleIso } }));
  const unpriced = [
    { network: "solana", mint: solMint(130), name: "NoBitget", kind: "provider-pool" },
    { network: "bsc", mint: bscMint(131), name: "NoBitgetBsc", kind: "provider-pool" },
  ];
  const risky = healthy(140, { thirdPartyRisk: { materialFlag: true, checkedAt: fresh, source: "Bitget" } });
  const rows = [...priceable, ...unpriced, risky].map((e) => ({ k: e.network + ":" + e.mint, payload: JSON.stringify(e) }));
  let cov = { started: now - 105000, marks: {} };
  let calls = 0;
  const radar = {
    get: (k) => (k === "coverage_v71" ? cov : null),
    put: (k, v) => { if (k === "coverage_v71") cov = v; },
    sql: { exec: () => rows },
    protectedCandidates: () => new Set(rows.map((r) => r.k)),
    bitgetBatchShared: async (entries) => {
      calls++;
      return { ok: true, items: entries.filter((en) => en.chain === "solana" && en.mint !== solMint(130)).map(({ chain, mint }) => ({ network: chain, mint, liveMarket: { priceUsd: 1.5, liquidityUsd: 90000, checkedAt: iso(now - 1000), source: "Bitget Web3", pairAddress: "bitget:" + chain + ":" + mint } })) };
    },
    providerJSON: async (key, url) => {
      if (!url.includes("/tokens/v1/solana/")) return { ok: false, state: "cooldown", data: null };
      return { ok: true, state: "ok", at: iso(now - 500), data: [{ chainId: "solana", pairAddress: "DexPair130", baseToken: { address: solMint(130), name: "NoBitget", symbol: "NB" }, priceUsd: "0.25", liquidity: { usd: 18000 }, volume: { h24: 45000, m5: 900 }, txns: { h24: { buys: 40, sells: 25 } } }] };
    },
  };
  const res = await priorityMarket(radar, now, now + 430000);
  assert.equal(calls, 1, "one Bitget batch only");
  assert.equal(res.dexItems, 1, "DEX fallback priced one missed token");
  assert.equal(res.observationList, 1, "confirmed high-risk candidate counted in observation list");
  assert.ok(Object.keys(cov.marks).some((k) => k === "solana:" + solMint(130)), "DEX quote applied to previously unpriceable slot");
  assert.equal(cov.prioritySelection.bitgetPriced, 3);
  assert.equal(cov.prioritySelection.dexPriced, 1);
});
