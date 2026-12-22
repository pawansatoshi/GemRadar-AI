import test from "node:test";
import assert from "node:assert/strict";
import {
  CLOCK_POLICY, CLOCK_ORDER, createClocks, isDue, dueClocks, advanceClock, nextDelay,
  acquireLease, renewLease, releaseLease, clockSummary,
} from "../src/clock-scheduler.mjs";
const futureClocks = (now) => CLOCK_ORDER.reduce((clocks, name) => advanceClock(clocks, name, now), createClocks(now, null, { stagger: false }));

test("clock creation seeds each clock once and preserves persisted due times across restart", () => {
  const now = 10_000_000;
  const initial = createClocks(now);
  assert.equal(initial.due.market, now);
  assert.equal(initial.due.maintenance, now, "the first alarm bootstraps maintenance with the market clock");
  assert.ok(initial.due.security > now, "security clock is staggered on first install");
  assert.ok(initial.due.research > now);
  const advanced = advanceClock(initial, "market", now, 180000);
  assert.equal(advanced.due.market, now + 180000);
  assert.equal(advanced.runs.market, 1);
  const restarted = createClocks(now + 5000, JSON.parse(JSON.stringify(advanced)));
  assert.equal(restarted.due.market, now + 180000);
  assert.equal(restarted.runs.market, 1);
});

test("an hour-long outage runs an overdue clock once and skips missed intervals", () => {
  const start = 1_000_000;
  let clocks = createClocks(start, { due: { ...createClocks(start, null, { stagger: false }).due, market: start } }, { stagger: false });
  const afterOutage = start + 3_600_000;
  assert.equal(isDue(clocks, "market", afterOutage), true);
  assert.deepEqual(dueClocks(clocks, afterOutage), ["market", "delivery", "security", "ranking", "research", "outcomes", "maintenance"]);
  clocks = advanceClock(clocks, "market", afterOutage, CLOCK_POLICY.marketMs);
  assert.equal(clocks.due.market, afterOutage + 180000);
  assert.equal(isDue(clocks, "market", afterOutage + 179999), false);
  assert.equal(clocks.runs.market, 1);
});

test("next alarm picks the earliest clock and stays within the watchdog cap", () => {
  const now = 5_000_000;
  let clocks = futureClocks(now);
  clocks = advanceClock(clocks, "market", now, 180000);
  clocks = advanceClock(clocks, "delivery", now, 60000);
  clocks = advanceClock(clocks, "maintenance", now, 1200000);
  assert.equal(nextDelay(clocks, now, { max: 300000 }), 60000);
  const fire = now + 60000;
  clocks = advanceClock(clocks, "delivery", fire, 60000);
  assert.equal(nextDelay(clocks, fire), 60000);
  assert.equal(nextDelay(clocks, fire, { max: 30000 }), 30000, "watchdog cap remains bounded");
});

test("lease contention rejects overlap and an expired lease allows recovery", () => {
  const now = 2_000_000;
  const clocks = createClocks(now);
  const first = acquireLease(clocks, "alarm-a", now, 45000);
  assert.ok(first);
  assert.equal(first.epoch, 1);
  assert.equal(acquireLease(first, "alarm-b", now + 1000, 45000), null, "active lease rejects a second writer");
  assert.equal(acquireLease(first, "alarm-a", now + 1000, 45000)?.epoch, 2, "same owner can renew");
  const renewed = renewLease(first, "alarm-a", now + 1000, 45000);
  assert.equal(renewed.lease.until, now + 46000);
  assert.equal(renewLease(first, "alarm-b", now + 1000), null);
  const expired = acquireLease(first, "alarm-b", now + 60000, 45000);
  assert.ok(expired, "expired lease cannot block recovery");
  assert.equal(expired.epoch, 2);
  assert.equal(releaseLease(expired, "alarm-a"), expired, "non-owner release is ignored");
  const released = releaseLease(expired, "alarm-b");
  assert.equal(released.lease.owner, null);
});

test("clock summary exposes real due, last-run and run counters for telemetry", () => {
  const now = 9_000_000;
  let clocks = futureClocks(now);
  clocks = advanceClock(clocks, "market", now, 180000);
  const summary = clockSummary(clocks, now + 1000);
  assert.equal(summary.market.dueInMs, 179000);
  assert.equal(summary.market.runs, 2, "seeded run plus the advanced tick");
  assert.equal(summary.market.last, new Date(now).toISOString());
  assert.ok(summary.maintenance.dueInMs >= 0);
});

test("market clock policy is within the 4-minute evidence TTL and independent of research intervals", () => {
  assert.ok(CLOCK_POLICY.marketMs <= 240000 - 30000, "leave a margin below the 240s TTL");
  assert.notEqual(CLOCK_POLICY.marketMs, CLOCK_POLICY.researchMs);
  assert.ok(CLOCK_POLICY.securityMs >= 300000, "security work stays bounded");
});
