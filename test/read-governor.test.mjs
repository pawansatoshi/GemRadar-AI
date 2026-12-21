import test from "node:test";
import assert from "node:assert/strict";
import { ReadGovernor, READ_CAP_CORE } from "../src/read-governor.mjs";
const noon = Date.parse("2026-12-20T12:00:00Z"); // dayFraction 0.5, so projected = 2 x used
function gov(used) { const s = { now: noon, used }; const g = new ReadGovernor({ clock: () => s.now, getUsed: () => s.used }); return { g, s }; }
test("levels switch at 60/75/85% of the projected core share", () => {
  const { g, s } = gov(0); assert.equal(READ_CAP_CORE, 2500000);
  assert.equal(g.evaluate().level, 0);
  s.used = 749999; assert.equal(g.evaluate().level, 0);
  s.used = 750000; assert.equal(g.evaluate().level, 1);
  s.used = 937500; assert.equal(g.evaluate().level, 2);
  s.used = 1062500; assert.equal(g.evaluate().level, 3);
});
test("essential and interactive work is never refused; optional work is shed progressively", () => {
  const { g, s } = gov(750000);
  assert.equal(g.allowRead("outcomes"), false); assert.equal(g.allowRead("aggregates"), false); assert.equal(g.allowRead("research"), true);
  s.used = 937500; assert.equal(g.allowRead("research"), false); assert.equal(g.allowRead("audit"), false); assert.equal(g.cachedOnly("telegram"), true);
  s.used = 1100000;
  for (const w of ["market", "outbox", "webhook", "snapshot", "telegram", "public"]) assert.equal(g.allowRead(w), true, w);
  assert.equal(g.allowRead("whatever"), false);
});
test("hysteresis avoids flapping and a new instance restores the level from the ledger value", () => {
  const { g, s } = gov(750000); assert.equal(g.evaluate().level, 1);
  s.used = 700000; assert.equal(g.evaluate().level, 1, "0.56 stays at level 1 (relaxed threshold 0.55)");
  s.used = 650000; assert.equal(g.evaluate().level, 0);
  const restarted = new ReadGovernor({ clock: () => noon, getUsed: () => 1100000 }); assert.equal(restarted.evaluate().level, 3);
});
test("day rollover resets the level and early-day projection is floored", () => {
  const { g, s } = gov(1100000); assert.equal(g.evaluate().level, 3);
  s.now = Date.parse("2026-12-21T00:05:00Z"); s.used = 1000; const r = g.evaluate(); assert.equal(r.level, 0); assert.equal(r.projected, Math.round(1000 / 0.08));
});
