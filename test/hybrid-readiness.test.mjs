import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { chunkDexAddresses, geckoNetworkId } from "../src/maintenance.mjs";
import { poolObservations } from "../src/multichain.mjs";
import { retryDelay, publicJSON } from "../src/public-provider.mjs";
import {
  ensureAnnouncementSchema,
  createAnnouncementDraft,
  formatTelegramAnnouncementMessage,
  listPublishedAnnouncements,
  validateOfficialXUrl,
} from "../src/announcements.mjs";
import { page } from "../src/dashboard.mjs";

const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
function fakeSol(seed) {
  let out = "";
  let n = seed + 100000;
  for (let i = 0; i < 44; i++) {
    out += B58[(n + i * 17) % B58.length];
    n = Math.floor((n * 31 + 7) % 1000000007);
  }
  return out;
}
function fakeEvm(seed) {
  return "0x" + seed.toString(16).padStart(40, "0");
}

function makeSql() {
  const db = new DatabaseSync(":memory:");
  return {
    exec(sql, ...params) {
      const stmt = db.prepare(sql);
      if (/^\s*(SELECT|PRAGMA|WITH)/i.test(sql)) return stmt.all(...params);
      stmt.run(...params);
      return [];
    },
    confirmForTest(id, at) {
      db.prepare("UPDATE announcements SET status = 'completed', confirmed_at = ? WHERE id = ?").run(at, id);
    },
  };
}

test("cloudflare-diagnostics.yml sets honest non-browser User-Agent and distinguishes Error 1010", () => {
  const wf = fs.readFileSync(".github/workflows/cloudflare-diagnostics.yml", "utf8");
  assert.match(wf, /GemRadar-Diagnostics\/1\.0/);
  assert.doesNotMatch(wf, /Mozilla\/5\.0/i);
  assert.match(wf, /error code: 1010/);
  assert.match(wf, /"layer":"edge" if is_edge_block else "app"/);
  assert.match(wf, /"User-Agent":diag_ua/);
  // Must not print secret tokens
  assert.doesNotMatch(wf, /print\(.*token/i);
});

test("chunkDexAddresses batches 144 SOL + 53 BNB + 45 ETH into 5 + 2 + 2 = 9 requests <= 30 each", () => {
  const records = [];
  for (let i = 1; i <= 144; i++) records.push({ network: "solana", mint: fakeSol(i) });
  // Duplicate Solana mint should be deduped
  records.push({ network: "solana", mint: fakeSol(1) });
  for (let i = 1; i <= 53; i++) records.push({ network: "bsc", mint: fakeEvm(i) });
  // Case-insensitive EVM duplicate should be deduped
  records.push({ network: "bsc", mint: fakeEvm(1).toUpperCase().replace("0X", "0x") });
  for (let i = 1; i <= 45; i++) records.push({ network: "ethereum", mint: fakeEvm(1000 + i) });
  // Invalid addresses should be filtered out
  records.push({ network: "solana", mint: "not-a-valid-mint" });
  records.push({ network: "bsc", mint: "0x123" });
  records.push({ network: "polygon", mint: fakeEvm(9999) });

  const batches = chunkDexAddresses(records, { maxPerRequest: 30 });
  const byChain = { solana: [], bsc: [], ethereum: [] };
  for (const b of batches) {
    assert.ok(b.items.length > 0 && b.items.length <= 30);
    byChain[b.chain].push(b.items.length);
  }
  assert.deepEqual(byChain.solana, [30, 30, 30, 30, 24]);
  assert.deepEqual(byChain.bsc, [30, 23]);
  assert.deepEqual(byChain.ethereum, [30, 15]);
  assert.equal(batches.length, 9);
});

test("geckoNetworkId and poolObservations support Solana alongside BNB and Ethereum", () => {
  assert.equal(geckoNetworkId("solana"), "solana");
  assert.equal(geckoNetworkId("bsc"), "bsc");
  assert.equal(geckoNetworkId("ethereum"), "eth");
  assert.equal(geckoNetworkId("unknown"), null);

  const now = Date.parse("2026-12-19T12:00:00Z");
  const mint = fakeSol(777);
  const pool = fakeSol(888);
  const raw = {
    data: [
      {
        id: `solana_${pool}`,
        attributes: {
          address: pool,
          name: "TEST / SOL",
          pool_created_at: new Date(now - 600_000).toISOString(),
          base_token_price_usd: "0.025",
          reserve_in_usd: "42000",
          fdv_usd: "250000",
          volume_usd: { m5: "1500" },
          transactions: { m5: { buys: 12, sells: 4 } },
          price_change_percentage: { m5: "7.5" },
        },
        relationships: { base_token: { data: { id: `solana_${mint}` } } },
      },
    ],
    included: [
      { id: `solana_${mint}`, type: "token", attributes: { address: mint, name: "Test Sol", symbol: "TSOL" } },
    ],
  };
  const rows = poolObservations(raw, "solana", now);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].network, "solana");
  assert.equal(rows[0].mint, mint);
  assert.equal(rows[0].market.priceUsd, 0.025);
  assert.equal(rows[0].market.liquidityUsd, 42000);
  assert.match(rows[0].links.explorer, /solscan\.io\/token\//);
  assert.equal(rows[0].riskLabel, "Incomplete evidence");
  // Wrong chain must not leak Solana pool
  assert.equal(poolObservations(raw, "ethereum", now).length, 0);
  assert.equal(poolObservations(raw, "bsc", now).length, 0);
});

test("retryDelay supports Retry-After with optional bounded jitter and publicJSON handles drift/timeout", async () => {
  const now = Date.parse("2026-12-19T12:00:00Z");
  assert.equal(retryDelay(429, "240", now), 240_000);
  assert.equal(retryDelay(429, "240", now, { jitterRatio: 0.15, random: () => 1 }), 276_000);
  assert.equal(retryDelay(429, "240", now, { jitterRatio: 0.15, random: () => 0 }), 240_000);
  assert.equal(retryDelay(503, null, now, { jitterRatio: 0.2, random: () => 0.5 }), 66_000);

  const schemaDrift = await publicJSON("https://api.dexscreener.com/tokens/v1/solana/" + fakeSol(1), {
    now,
    validate: Array.isArray,
    fetcher: async () => new Response(JSON.stringify({ unexpected: true }), { status: 200, headers: { "content-type": "application/json" } }),
  });
  assert.equal(schemaDrift.ok, false);
  assert.equal(schemaDrift.reason, "invalid-schema");

  const timedOut = await publicJSON("https://api.dexscreener.com/tokens/v1/solana/" + fakeSol(2), {
    now,
    fetcher: async () => {
      const err = new Error("timed out");
      err.name = "TimeoutError";
      throw err;
    },
  });
  assert.equal(timedOut.ok, false);
  assert.equal(timedOut.reason, "timeout");
});

test("standalone text-only and image+caption announcements work with null xPostUrl", () => {
  assert.deepEqual(validateOfficialXUrl(""), { ok: true, url: null });
  assert.deepEqual(validateOfficialXUrl(null), { ok: true, url: null });

  const sql = makeSql();
  ensureAnnouncementSchema(sql);

  const textOnly = createAnnouncementDraft(
    sql,
    { title: "Scheduled Upgrade", body: "Maintenance window complete with zero data loss.", xPostUrl: "" },
    { actor: "owner-test" }
  );
  assert.equal(textOnly.ok, true);
  assert.equal(textOnly.announcement.xPostUrl, null);
  const tgText = formatTelegramAnnouncementMessage(textOnly.announcement);
  assert.doesNotMatch(tgText.html, /Official X post:/);
  assert.ok(!tgText.keyboard.inline_keyboard.flat().some((b) => b.text === "View on X"));

  const withImg = createAnnouncementDraft(
    sql,
    {
      title: "Brand Identity Update",
      body: "Official GemRadar AI titanium visual kit is now ready.",
      xPostUrl: null,
      imageUrl: "/brand/GemRadarAI-OG-Image.webp",
    },
    { actor: "owner-test" }
  );
  assert.equal(withImg.ok, true);
  assert.equal(withImg.announcement.xPostUrl, null);
  assert.equal(withImg.announcement.imageUrl, "/brand/GemRadarAI-OG-Image.webp");
  sql.confirmForTest(withImg.announcement.id, "2026-12-19T12:00:00Z");
  const pub = listPublishedAnnouncements(sql, 10);
  assert.equal(pub.length, 1);
  assert.equal(pub[0].xPostUrl, null);
  assert.equal(pub[0].imageUrl, "/brand/GemRadarAI-OG-Image.webp");
});

test("dashboard pre-launch $GRADAR hides live market metrics and fixes News & footer UX", () => {
  assert.match(page, /Live market metrics \(price, market cap, FDV, liquidity, volume, holders, and bonding curve\) are intentionally hidden until a verified on-chain launch exists\./);
  assert.match(page, /No announcements published yet\. Subscribe to receive official updates via @GemRadarPawanBot \(\/subscribe\)\. Posts are published manually by the owner—there is no automatic X sync\./);
  assert.doesNotMatch(page, /Future confirmed updates from @GemRadar_AI will appear here automatically\./);
  assert.match(page, /<a href="\?view=brand">Media Kit<\/a>/);
  assert.match(page, /const PLAIN_STATUS=/);
});
