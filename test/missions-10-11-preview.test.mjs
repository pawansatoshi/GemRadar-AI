import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import worker, { Radar } from "../src/worker.mjs";
import { auditCapabilities, driftAudit, promotionGate, resourceBenchmark } from "../src/core.mjs";
import { freshnessCostReport } from "../src/maintenance.mjs";

const now = Date.parse("2026-12-17T12:00:00Z");
const iso = (t) => new Date(t).toISOString();

function createRadar(env = {}) {
  const db = new DatabaseSync(":memory:");
  const sql = {
    exec(q, ...args) {
      const stmt = db.prepare(q);
      return stmt.columns().length ? stmt.all(...args) : { rowsWritten: stmt.run(...args).changes };
    },
  };
  let alarmAt = null;
  let setCount = 0;
  const storage = {
    sql,
    getAlarm: async () => alarmAt,
    setAlarm: async (t) => {
      alarmAt = t;
      setCount++;
    },
  };
  const radar = new Radar({ storage }, env);
  return { radar, storage, getAlarmSets: () => setCount };
}

test("preview mode disables scheduled ticks, alarms, and Telegram delivery without fabricating data", async (t) => {
  const fetcher = t.mock.method(globalThis, "fetch", async () => {
    throw new Error("network call should not happen in preview mode");
  });
  const { radar, getAlarmSets } = createRadar({
    PREVIEW_MODE: true,
    TELEGRAM_BOT_TOKEN: "secret-token",
    TELEGRAM_CHAT_ID: "123456",
  });

  await radar.tick();
  await radar.alarm();
  await radar.pollCommands();
  assert.equal(await radar.sendReport("id-1", "digest", "test"), "disabled");
  assert.equal(await radar.notify({ mint: "A".repeat(44), signal: "momentum" }), false);
  await radar.verifyDelivery(radar.top10(), "a".repeat(40));
  await worker.scheduled(null, { PREVIEW_MODE: true, RADAR: { idFromName: () => "x", get: () => radar } }, {});

  assert.equal(getAlarmSets(), 0);
  assert.equal(fetcher.mock.callCount(), 0);

  const stateRes = await radar.fetch(new Request("https://internal/state"));
  const body = await stateRes.json();
  assert.equal(body.previewMode, true);
  assert.equal(body.status.state, "preview");
  assert.equal(body.telegram.state, "disabled");
  assert.equal(body.events.length, 0);
  assert.equal(body.top10.views.all.live.length, 0);
  assert.equal(body.top10.intelligence.freshnessCost.samples, 0);
  assert.equal(body.alphaOutcomes.promotionGate.eligible, false);
  assert.equal(body.alphaOutcomes.promotionGate.autoPromote, false);

  const tickRes = await radar.fetch(new Request("https://internal/tick", { method: "POST" }));
  const tickBody = await tickRes.json();
  assert.equal(tickBody.previewMode, true);
  assert.equal(tickBody.telegram.state, "disabled");
});

test("Mission 10 freshnessCostReport compares sustained freshness and cost while respecting cooldowns", () => {
  const empty = freshnessCostReport([], { lastCheckpoint: null }, now);
  assert.equal(empty.samples, 0);
  assert.equal(empty.freshnessRatio, null);
  assert.equal(empty.withinFreshnessGate, null);
  assert.equal(empty.respectingCooldowns, true);

  const decisions = [
    { at: iso(now), venueOnly: true, deltaUnits: 42, freshTotal: 25, trackedTotal: 100, cooldownCount: 1 },
    { at: iso(now - 140000), venueOnly: false, deltaUnits: 118, freshTotal: 20, trackedTotal: 100, cooldownCount: 2 },
    { at: iso(now - 290000), venueOnly: true, deltaUnits: 40, freshTotal: 15, trackedTotal: 100, cooldownCount: 2 },
  ];
  const report = freshnessCostReport(decisions, null, now);
  assert.equal(report.samples, 3);
  assert.equal(report.fullPasses, 1);
  assert.equal(report.venuePasses, 2);
  assert.equal(report.freshnessRatio, 0.25);
  assert.equal(report.avgIntervalMs, 145000);
  assert.equal(report.maxIntervalMs, 150000);
  assert.equal(report.withinFreshnessGate, true);
  assert.equal(Math.round(report.avgUnitsPerPass * 100) / 100, 66.67);
  assert.equal(report.cooldowns, 1);
  assert.equal(report.respectingCooldowns, true);
});

test("Mission 11 capability audit, longitudinal drift validation, resource benchmark, and promotion gate fail closed", () => {
  const audit = auditCapabilities(now);
  assert.ok(audit.total >= 10);
  assert.equal(audit.compliant, audit.total);
  assert.equal(audit.allFailClosed, true);

  const mkRow = (offsetMin, returnPct, observed = true) => ({
    key: "solana:mint" + offsetMin,
    minutes: 60,
    baselineAt: iso(now + offsetMin * 60000),
    baseline: { market: { venue: "dex:pair" }, decision: { veto: false } },
    outcome: observed
      ? { status: "observed", at: iso(now + (offsetMin + 65) * 60000), returnPct }
      : { status: "missing", at: iso(now + (offsetMin + 70) * 60000) },
  });

  // Below minimum sample gate -> insufficient-evidence (fail closed)
  const smallDrift = driftAudit(Array.from({ length: 10 }, (_, i) => mkRow(i, 5)), 60);
  assert.equal(smallDrift.ready, false);
  assert.equal(smallDrift.status, "insufficient-evidence");
  assert.equal(smallDrift.driftAlert, null);

  // Stable longitudinal cohort
  const stableRows = [
    ...Array.from({ length: 20 }, (_, i) => mkRow(i, i % 2 === 0 ? 8 : -1)),
    ...Array.from({ length: 20 }, (_, i) => mkRow(20 + i, i % 2 === 0 ? 7 : -1)),
  ];
  const stable = driftAudit(stableRows, 60);
  assert.equal(stable.ready, true);
  assert.equal(stable.status, "stable");
  assert.equal(stable.driftAlert, false);

  // Sharp win-rate degradation triggers drift-detected
  const degradedRows = [
    ...Array.from({ length: 20 }, (_, i) => mkRow(i, 10)),
    ...Array.from({ length: 20 }, (_, i) => mkRow(20 + i, -5)),
  ];
  const drifted = driftAudit(degradedRows, 60);
  assert.equal(drifted.ready, true);
  assert.equal(drifted.status, "drift-detected");
  assert.equal(drifted.driftAlert, true);

  const bench = resourceBenchmark(
    [{ deltaUnits: 50 }, { deltaUnits: 70 }],
    { researchLimit: 30000, spentUnits: 12000, overrun: false, mode: "balanced" },
    { solana: { stats: { measured: 3, p50Ms: 1200, p95Ms: 2400 } }, bsc: { stats: { measured: 0 } } }
  );
  assert.equal(bench.avgUnitsPerPass, 60);
  assert.equal(bench.researchHeadroom, 18000);
  assert.equal(bench.chainLatencies.solana.p95Ms, 2400);
  assert.equal(bench.chainLatencies.bsc.p95Ms, null);

  const blocked = promotionGate({
    calibration: { ready: false },
    drift: smallDrift,
    disagreement: { ready: false },
    paper: { simulated: 0, meanReturnPct: null },
    benchmark: bench,
  });
  assert.equal(blocked.eligible, false);
  assert.equal(blocked.status, "ABSTAIN");
  assert.equal(blocked.autoPromote, false);
  assert.ok(blocked.blockingGates.length >= 4);

  const ready = promotionGate({
    calibration: { ready: true, brier: 0.14, baselineBrier: 0.22 },
    drift: stable,
    disagreement: { ready: true, report: { balanced: { meanCostAdjustedPct: 4.5 }, existing: { meanCostAdjustedPct: 2.1 } } },
    paper: { simulated: 35, meanReturnPct: 3.2 },
    benchmark: bench,
  });
  assert.equal(ready.eligible, true);
  assert.equal(ready.status, "REVIEW_READY");
  assert.equal(ready.autoPromote, false);
  assert.equal(ready.requiresManualReview, true);
  assert.deepEqual(ready.blockingGates, []);
});
