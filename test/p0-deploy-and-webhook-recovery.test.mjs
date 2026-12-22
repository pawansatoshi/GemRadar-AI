import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { Radar } from "../src/worker.mjs";
import { utcDay } from "../src/infra-budget.mjs";
import { signInternalDelta } from "../src/collector.mjs";

function makeRealSql() {
  const db = new DatabaseSync(":memory:");
  const sql = {
    databaseSize: 1024,
    exec(query, ...args) {
      if (/^\s*SELECT\b/i.test(query)) {
        const rows = db.prepare(query).all(...args);
        rows.rowsRead = rows.length;
        return rows;
      }
      const res = db.prepare(query).run(...args);
      const out = [];
      out.rowsWritten = Number(res.changes ?? 0);
      out.rowsRead = 0;
      return out;
    },
  };
  return { db, sql };
}

function seedRecoveryOnlyBudget(sql, spent = 34818) {
  const day = utcDay(Date.now());
  sql.exec(
    "INSERT INTO state(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v",
    "infra_write_lease_v6",
    JSON.stringify({ day, reserved: spent, cost: 112, venueCost: 34, lastCheckpoint: null, dayRowsWritten: 13664, dayRawRowsWritten: 0, dayRowsRead: 1000 })
  );
}

test("P0 Telegram recovery-only: stale webhook_info and TG_ACK_FIRST=shadow reply to /start without BudgetExhausted", async () => {
  const { sql } = makeRealSql();
  const env = {
    TELEGRAM_BOT_TOKEN: "123456:TESTTOKEN",
    TELEGRAM_CHAT_ID: "999999",
    TELEGRAM_WEBHOOK_SECRET: "wh-secret-32-chars-minimum-value!!",
    TG_ACK_FIRST: "shadow",
  };
  const radar = new Radar({ storage: { sql, getAlarm: async () => null, setAlarm: async () => {} } }, env);
  seedRecoveryOnlyBudget(sql, 34818);
  assert.equal(radar.infra.status().mode, "recovery-only");
  assert.equal(radar.infra.status().budgetBreakdown.researchRemaining, 0);

  // Seed stale telegram_webhook_info (>10m old) mirroring production state
  sql.exec(
    "INSERT INTO state(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v",
    "telegram_webhook_info",
    JSON.stringify({ active: true, urlHost: "gemradar-ai.pawansatoshi.workers.dev", pending: 2, lastError: "Wrong response from the webhook: 500", checkedAt: Date.now() - 1800_000 })
  );

  const sent = [];
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    if (String(url).includes("api.telegram.org/bot") && String(url).endsWith("/sendMessage")) {
      sent.push(JSON.parse(init.body));
      return new Response(JSON.stringify({ ok: true, result: { message_id: 77, chat: { id: 999999, type: "private" } } }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    return new Response("unexpected", { status: 500 });
  };
  try {
    // 1. Bad secret increments webhookDiag.unauthorized without leaking secret
    const bad = await radar.fetch(new Request("https://internal/telegram/webhook", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Telegram-Bot-Api-Secret-Token": "bad-token" },
      body: JSON.stringify({ update_id: 5000 }),
    }));
    assert.equal(bad.status, 401);
    assert.equal(radar.webhookDiag.unauthorized, 1);

    // 2. Valid /start update in recovery-only mode MUST succeed (previously threw BudgetExhausted HTTP 500 on line 2171)
    const nowSec = Math.floor(Date.now() / 1000);
    const res = await radar.fetch(new Request("https://internal/telegram/webhook", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Telegram-Bot-Api-Secret-Token": env.TELEGRAM_WEBHOOK_SECRET },
      body: JSON.stringify({
        update_id: 5001,
        message: { message_id: 10, date: nowSec, from: { id: 999999, is_bot: false, first_name: "Owner" }, chat: { id: 999999, type: "private" }, text: "/start" },
      }),
    }));
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.handled, true);

    // Reply delivered to Telegram
    assert.equal(sent.length, 1);
    assert.equal(String(sent[0].chat_id), "999999");
    assert.match(sent[0].text, /GemRadar AI/);

    // Shadow inbox recorded the update
    assert.equal(radar.tgInboxStats().counts.shadow, 1);

    // Webhook metadata refreshed safely, preserving pending count and clearing stale error
    const wh = radar.get("telegram_webhook_info");
    assert.equal(wh.active, true);
    assert.equal(wh.pending, 2);
    assert.equal(wh.lastError, null);

    // /state exposes accurate webhookActive in providersMatrix + webhookDiagnostics
    const stateRes = await radar.fetch(new Request("https://internal/state"));
    const stateBody = await stateRes.json();
    const tgMatrix = stateBody.providersMatrix.find((p) => p.id === "telegram");
    assert.equal(tgMatrix.webhookActive, true);
    assert.equal(stateBody.telegram.webhookDiagnostics.received, 1);
    assert.equal(stateBody.telegram.webhookDiagnostics.unauthorized, 1);
    assert.equal(stateBody.telegram.webhookDiagnostics.budgetErrors, 0);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("P0 Telegram recovery-only: TG_ACK_FIRST=on queues and drains /start without BudgetExhausted", async () => {
  const { sql } = makeRealSql();
  const env = {
    TELEGRAM_BOT_TOKEN: "123456:TESTTOKEN",
    TELEGRAM_CHAT_ID: "999999",
    TELEGRAM_WEBHOOK_SECRET: "wh-secret-32-chars-minimum-value!!",
    TG_ACK_FIRST: "on",
  };
  const waitPromises = [];
  const radar = new Radar({
    waitUntil: (p) => waitPromises.push(p),
    storage: { sql, getAlarm: async () => null, setAlarm: async () => {} },
  }, env);
  seedRecoveryOnlyBudget(sql, 34818);

  const sent = [];
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    if (String(url).includes("api.telegram.org/bot") && String(url).endsWith("/sendMessage")) {
      sent.push(JSON.parse(init.body));
      return new Response(JSON.stringify({ ok: true, result: { message_id: 88, chat: { id: 999999, type: "private" } } }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    return new Response("unexpected", { status: 500 });
  };
  try {
    const nowSec = Math.floor(Date.now() / 1000);
    const res = await radar.fetch(new Request("https://internal/telegram/webhook", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Telegram-Bot-Api-Secret-Token": env.TELEGRAM_WEBHOOK_SECRET },
      body: JSON.stringify({
        update_id: 6001,
        message: { message_id: 11, date: nowSec, from: { id: 999999, is_bot: false, first_name: "Owner" }, chat: { id: 999999, type: "private" }, text: "/start" },
      }),
    }));
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.mode, "ack-first");
    assert.equal(body.queued, true);
    await Promise.all(waitPromises);
    assert.equal(sent.length, 1);
    assert.equal(radar.tgInboxStats().counts.done, 1);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("P0 collector-delta defers safely when budget reserve is protected instead of throwing 500", async () => {
  const { sql } = makeRealSql();
  const secret = "internal-hmac-secret-32-chars-minimum!!";
  const radar = new Radar({ storage: { sql, getAlarm: async () => null, setAlarm: async () => {} } }, { MARKET_SPLIT: "on", INTERNAL_DELTA_SECRET: secret });
  seedRecoveryOnlyBudget(sql, 57800); // production coverageCeiling is 58000, so 57800 + 512 > 58000

  const now = Date.now();
  const signed = await signInternalDelta(secret, { seq: 1, at: new Date(now).toISOString(), marks: [] }, now);
  const res = await radar.fetch(new Request("https://internal/collector-delta", { method: "POST", headers: signed.headers, body: signed.body }));
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(body.deferred, true);
  assert.equal(body.reason, "budget-reserve-protected");
});

test("P0 deploy hygiene: keep_vars enabled, DO bindings/migrations intact, verify-runtime covers 5-min cron", () => {
  const wrangler = fs.readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8");
  const cfg = JSON.parse(wrangler);
  assert.equal(cfg.keep_vars, true);
  assert.deepEqual(cfg.triggers.crons, ["*/5 * * * *"]);
  assert.ok(cfg.durable_objects.bindings.some((b) => b.name === "RADAR" && b.class_name === "Radar"));
  assert.ok(cfg.durable_objects.bindings.some((b) => b.name === "COLLECTOR" && b.class_name === "MarketCollector"));
  assert.ok(cfg.migrations.some((m) => m.tag === "v1" && m.new_sqlite_classes.includes("Radar")));
  assert.ok(cfg.migrations.some((m) => m.tag === "v2" && m.new_sqlite_classes.includes("MarketCollector")));

  const workflow = fs.readFileSync(new URL("../.github/workflows/deploy-mvp.yml", import.meta.url), "utf8");
  assert.match(workflow, /--keep-vars/);
  assert.match(workflow, /--secrets-file/);

  const verifyPy = fs.readFileSync(new URL("../scripts/verify-runtime.py", import.meta.url), "utf8");
  const m = /deadline=time\.monotonic\(\)\+(\d+)/.exec(verifyPy);
  assert.ok(m && Number(m[1]) >= 360, `Expected verify-runtime deadline >= 360s for */5 cron, got ${m?.[1]}`);
  assert.match(verifyPy, /recovery-only/);
});
