// UNEXECUTED LOCALLY (needs the full repo). Run in CI / by the verifier: node --test test/worker-entry.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import * as entry from "../src/worker-entry.mjs";
import * as base from "../src/worker.mjs";
function ctx() {
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE state(k TEXT PRIMARY KEY,v TEXT NOT NULL)");
  const sql = { exec(q, ...args) { const stmt = db.prepare(q); if (/^\s*SELECT/i.test(q)) return stmt.all(...args); const r = stmt.run(...args); return { rowsWritten: Number(r.changes) }; } };
  return { db, ctx: { storage: { sql, getAlarm: async () => null, setAlarm: async () => {} } } };
}
test("entry re-exports worker.mjs and replaces only Radar", () => {
  assert.equal(entry.default, base.default);
  assert.equal(entry.MarketCollector, base.MarketCollector);
  assert.notEqual(entry.Radar, base.Radar);
  assert.ok(entry.Radar.prototype instanceof base.Radar);
});
test("Radar subclass installs the read guard and budgeted writes keep working", () => {
  const { db, ctx: c } = ctx(); const r = new entry.Radar(c, {});
  assert.equal(r.readGuardError, undefined); assert.equal(r.readGuard.installed, true);
  r.put("settings", { paused: false });
  const s = r.infra.status();
  assert.equal(s.readGuard.installed, true); assert.equal(s.readGovernor.level, 0);
  assert.ok(db.prepare("SELECT 1 FROM sqlite_master WHERE type='index' AND name='cc_active_due'").get());
  assert.equal(r.get("settings").paused, false);
});
test("READ_GUARD=off leaves the stock behaviour", () => {
  const { db, ctx: c } = ctx(); const r = new entry.Radar(c, { READ_GUARD: "off" });
  assert.equal(r.readGuard.installed, false);
  assert.equal(db.prepare("SELECT 1 FROM sqlite_master WHERE type='index' AND name='cc_active_due'").get(), undefined);
});
