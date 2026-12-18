import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { Radar } from "../src/worker.mjs";
import { publicJSON } from "../src/public-provider.mjs";
import { bitgetTokenSecurity, goplusTokenSecurity, buildProviderMatrix } from "../src/provider-adapters.mjs";
import { PUMP, parsePumpTransaction, encode58 } from "../src/chain.mjs";
import { InfraBudget } from "../src/infra-budget.mjs";
import { tr, languages, localTopic } from "../src/locale.mjs";
import { homeKeyboard, sectionKeyboard } from "../src/ui.mjs";
import { performanceReport } from "../src/professional-report.mjs";
import { page as dashboardHtml } from "../src/dashboard.mjs";

function makeRadar(extraEnv = {}) {
  const db = new DatabaseSync(":memory:");
  const sql = {
    exec(q, ...args) {
      const stmt = db.prepare(q);
      return stmt.columns().length ? stmt.all(...args) : { rowsWritten: stmt.run(...args).changes };
    }
  };
  const env = {
    TELEGRAM_BOT_TOKEN: "12345:TEST_TOKEN",
    TELEGRAM_CHAT_ID: "999999",
    HELIUS_API_KEY: "test-helius",
    ALCHEMY_API_KEY: "test-alchemy",
    GOPLUS_APP_KEY: "gp-key",
    GOPLUS_APP_SECRET: "gp-sec",
    BITGET_WEB3_API_KEY: "bg-key",
    BITGET_WEB3_API_SECRET: "bg-sec",
    ...extraEnv
  };
  return { radar: new Radar({ storage: { sql } }, env), db, env };
}

test("honeypot 404 classifies as unsupported without triggering outage cooldown", async () => {
  const prevFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ message: "Not found" }), { status: 404 });
  try {
    const res = await publicJSON("https://api.honeypot.is/v2/IsHoneypot?address=0x" + "1".repeat(40) + "&chainID=56");
    assert.equal(res.ok, false);
    assert.equal(res.state, "unsupported");
    assert.equal(res.notIndexed, true);
    assert.equal(res.retryAt, null);
  } finally {
    globalThis.fetch = prevFetch;
  }
});

test("bitget 403 isolates authState and goplus 401/4012 handles expired bearer token cleanly", async () => {
  const prevFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () => new Response("Forbidden", { status: 403 });
    const bg = await bitgetTokenSecurity("bsc", "0x" + "2".repeat(40), {
      BITGET_WEB3_API_KEY: "k",
      BITGET_WEB3_API_SECRET: "s"
    });
    assert.equal(bg.ok, false);
    assert.equal(bg.authState, "blocked-403");
    assert.equal(bg.http, 403);

    let gpTokenCalls = 0;
    let gpSecCalls = 0;
    globalThis.fetch = async (url) => {
      if (String(url).endsWith("/api/v1/token")) {
        gpTokenCalls++;
        return new Response(JSON.stringify({ code: 1, result: { access_token: "tok-" + gpTokenCalls, expires_in: 3600 } }), { status: 200 });
      }
      gpSecCalls++;
      if (gpSecCalls === 1) {
        return new Response(JSON.stringify({ code: 4012, message: "invalid token" }), { status: 200 });
      }
      return new Response(JSON.stringify({ code: 1, result: { ["0x" + "3".repeat(40)]: { is_honeypot: "0" } } }), { status: 200 });
    };
    const gpEnv = { GOPLUS_APP_KEY: "gp-k-" + Math.random(), GOPLUS_APP_SECRET: "gp-s" };
    const first = await goplusTokenSecurity("bsc", "0x" + "3".repeat(40), gpEnv);
    assert.equal(first.ok, false);
    assert.equal(first.tokenCache, null);
    const second = await goplusTokenSecurity("bsc", "0x" + "3".repeat(40), gpEnv, { tokenCache: first.tokenCache });
    assert.equal(second.ok, true);
    assert.equal(gpTokenCalls, 2);
    assert.equal(gpSecCalls, 2);
  } finally {
    globalThis.fetch = prevFetch;
  }
});

test("provider matrix exposes category, authenticated, and reason fields", () => {
  const matrix = buildProviderMatrix({ HELIUS_API_KEY: "h" }, { "helius-rpc": { ok: true, state: "ok", latencyMs: 85 } });
  const bg = matrix.find((x) => x.id === "bitget-web3");
  assert.ok(bg);
  assert.equal(bg.authenticated, false);
  assert.equal(bg.category, "unconfigured");
  const he = matrix.find((x) => x.id === "helius");
  assert.equal(he.authenticated, true);
  assert.equal(he.category, "live");
  assert.equal(he.latencyMs, 85);
});

test("parsePumpTransaction decodes Solana v0 loadedAddresses and programIdIndex", () => {
  const mint = "Mint111111111111111111111111111111111111111";
  const auth = "Auth111111111111111111111111111111111111111";
  const curve = "Curv111111111111111111111111111111111111111";
  const curveToken = "CTok111111111111111111111111111111111111111";
  const globalAddr = "G1ob111111111111111111111111111111111111111";
  const encStr = (s) => {
    const b = new TextEncoder().encode(s);
    const out = new Uint8Array(4 + b.length);
    new DataView(out.buffer).setUint32(0, b.length, true);
    out.set(b, 4);
    return out;
  };
  const disc = new Uint8Array([24, 30, 200, 40, 5, 28, 7, 119]);
  const parts = [disc, encStr("VZeroToken"), encStr("VZERO"), encStr("https://ipfs.io/ipfs/QmV0")];
  const raw = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let off = 0;
  for (const p of parts) { raw.set(p, off); off += p.length; }
  const nowSec = Math.floor(Date.now() / 1000) - 30;
  const tx = {
    blockTime: nowSec,
    transaction: {
      message: {
        accountKeys: [mint, auth, curve],
        instructions: [{ programIdIndex: 5, accounts: [0, 1, 2, 3, 4], data: encode58(raw) }]
      }
    },
    meta: {
      err: null,
      loadedAddresses: {
        writable: [curveToken],
        readonly: [globalAddr, PUMP]
      }
    }
  };
  const parsed = parsePumpTransaction(tx, "sigV0Test");
  assert.ok(Array.isArray(parsed));
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].mint, mint);
  assert.equal(parsed[0].kind, "create");
  assert.equal(parsed[0].name, "VZeroToken");
  assert.equal(parsed[0].curveTokenAccount, curveToken);
  assert.equal(parsed[0].globalAddress, globalAddr);
});

test("InfraBudget status includes accurate 30k budgetBreakdown", () => {
  const db = new DatabaseSync(":memory:");
  const sql = { exec(q, ...args) { const s = db.prepare(q); return s.columns().length ? s.all(...args) : { rowsWritten: s.run(...args).changes }; } };
  sql.exec("CREATE TABLE IF NOT EXISTS state(k TEXT PRIMARY KEY,v TEXT NOT NULL)");
  const b = new InfraBudget(sql);
  b.roll();
  b.reserved = 5000;
  b.remaining = 0;
  const st = b.status(Date.now());
  assert.equal(st.researchLimit, 30000);
  assert.ok(st.budgetBreakdown);
  assert.equal(st.spentUnits, 5000);
  assert.equal(st.budgetBreakdown.researchRemaining, 25000);
  assert.equal(st.budgetBreakdown.strictProtectedReserve, 2000);
});

test("7 languages include tr & id and ui keyboards have bounded callbacks", () => {
  assert.equal(languages.length, 7);
  for (const lang of ["en", "hi", "es", "pt", "ar", "tr", "id"]) {
    assert.notEqual(tr(lang, "discoveryMenu"), "discoveryMenu");
    assert.ok(localTopic(lang, "best").body.includes("20%"));
  }
  const home = homeKeyboard();
  for (const btn of home.inline_keyboard.flat()) {
    if (btn.callback_data) assert.ok(new TextEncoder().encode(btn.callback_data).length <= 64);
  }
  const sec = sectionKeyboard("discovery");
  assert.ok(sec.inline_keyboard.flat().some((b) => b.callback_data === "/start"));
  const perf = performanceReport({ telegramLatency: { p50Ms: 120, p95Ms: 250, p99Ms: 300, count: 5 } });
  assert.ok(perf.includes("120ms"));
});

test("Telegram webhook rejects wrong secret, deduplicates repeat updates, and tracks latency + editMessageText", async () => {
  const { radar } = makeRadar();
  const prevFetch = globalThis.fetch;
  const tgCalls = [];
  globalThis.fetch = async (url, init) => {
    if (String(url).includes("api.telegram.org")) {
      tgCalls.push({ url: String(url), body: init?.body ? JSON.parse(init.body) : {} });
      return new Response(JSON.stringify({ ok: true, result: { message_id: 777 } }), { status: 200 });
    }
    return new Response("{}", { status: 200 });
  };
  try {
    const reqBad = new Request("https://internal/telegram/webhook", {
      method: "POST",
      headers: { "X-Telegram-Bot-Api-Secret-Token": "wrong" },
      body: JSON.stringify({ update_id: 1 })
    });
    const badRes = await radar.fetch(reqBad);
    assert.equal(badRes.status, 401);

    const secret = await radar.telegramWebhookSecret();
    const update = {
      update_id: 9001,
      callback_query: {
        id: "cb-1",
        from: { id: 999999 },
        message: { chat: { id: 999999, type: "private" }, message_id: 55, date: Math.floor(Date.now() / 1000) },
        data: "/menu discovery"
      }
    };
    const reqOk1 = new Request("https://internal/telegram/webhook", {
      method: "POST",
      headers: { "X-Telegram-Bot-Api-Secret-Token": secret },
      body: JSON.stringify(update)
    });
    const okRes1 = await radar.fetch(reqOk1);
    assert.equal(okRes1.status, 200);
    const body1 = await okRes1.json();
    assert.equal(body1.ok, true);
    assert.equal(body1.handled, true);
    assert.ok(tgCalls.some((c) => c.url.includes("answerCallbackQuery")));
    assert.ok(tgCalls.some((c) => c.url.includes("editMessageText")));

    const countBefore = tgCalls.length;
    const reqDup = new Request("https://internal/telegram/webhook", {
      method: "POST",
      headers: { "X-Telegram-Bot-Api-Secret-Token": secret },
      body: JSON.stringify(update)
    });
    const dupRes = await radar.fetch(reqDup);
    assert.equal(dupRes.status, 200);
    const body2 = await dupRes.json();
    assert.equal(body2.skipped, true);
    assert.equal(body2.reason, "duplicate");
    assert.equal(tgCalls.length, countBefore);
    const stats = radar.telegramLatencyStats();
    assert.equal(stats.count, 1);
    assert.equal(stats.webhookActive, true);
  } finally {
    globalThis.fetch = prevFetch;
  }
});

test("dashboard HTML includes interactive chart engine, RTL Arabic CSS, and Mini App link hiding", () => {
  assert.ok(dashboardHtml.includes("interactiveChart"));
  assert.ok(dashboardHtml.includes("Sampled price line (OHLC unavailable)"));
  assert.ok(dashboardHtml.includes('html[dir="rtl"]'));
  assert.ok(dashboardHtml.includes('data-miniapp="true"'));
  assert.ok(dashboardHtml.includes('data-external-tg="true"'));
  assert.ok(dashboardHtml.includes('document.visibilityState==="visible"'));
});
