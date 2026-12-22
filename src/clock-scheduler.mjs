// Durable work clocks for the Radar Durable Object.
// A clock is an absolute due time. After a long outage each clock runs once and
// advances from "now", so missed work never becomes a catch-up storm.
export const CLOCK_POLICY = Object.freeze({
  marketMs: 180000,      // 3 min; market evidence TTL remains 4 min
  deliveryMs: 60000,
  rankingMs: 300000,
  securityMs: 600000,    // bounded single-target audits
  researchMs: 900000,    // bounded shortlist research
  outcomesMs: 600000,
  maintenanceMs: 1200000, // full pass is stretched by measured write cost
});

export const CLOCK_ORDER = Object.freeze([
  "market", "delivery", "security", "ranking", "research", "outcomes", "maintenance",
]);

export function createClocks(now = Date.now(), existing = null, { stagger = true } = {}) {
  const base = existing && typeof existing === "object" ? existing : {};
  const due = { ...(base.due && typeof base.due === "object" ? base.due : {}) };
  const last = { ...(base.last && typeof base.last === "object" ? base.last : {}) };
  const runs = { ...(base.runs && typeof base.runs === "object" ? base.runs : {}) };
  // Existing due times survive restarts. Missing clocks are seeded once and
  // staggered on first install so one alarm does not run every provider at once.
  const offsets = { market: 0, delivery: 0, maintenance: 0, ranking: 15000, outcomes: 0, research: 60000, security: 120000 };
  for (const name of CLOCK_ORDER) {
    if (!Number.isFinite(due[name])) due[name] = now + (stagger ? (offsets[name] ?? 60000) : 0);
  }
  return {
    version: 1,
    epoch: Number.isSafeInteger(base.epoch) ? base.epoch : 0,
    lease: base.lease && typeof base.lease === "object" ? base.lease : { owner: null, until: 0 },
    due,
    last,
    runs,
  };
}

export function isDue(clocks, name, now = Date.now()) {
  const due = clocks?.due?.[name];
  return Number.isFinite(due) && due <= now;
}

export function dueClocks(clocks, now = Date.now(), order = CLOCK_ORDER) {
  return order.filter((name) => isDue(clocks, name, now));
}

// Advance from fire time, never from the previous due time.
export function advanceClock(clocks, name, now = Date.now(), intervalMs = CLOCK_POLICY[`${name}Ms`] ?? 60000) {
  const safeInterval = Number.isFinite(intervalMs) && intervalMs > 0 ? intervalMs : 60000;
  return {
    ...clocks,
    due: { ...(clocks.due ?? {}), [name]: now + safeInterval },
    last: { ...(clocks.last ?? {}), [name]: now },
    runs: { ...(clocks.runs ?? {}), [name]: (clocks.runs?.[name] ?? 0) + 1 },
  };
}

export function nextDueAt(clocks, now = Date.now(), names = CLOCK_ORDER) {
  let next = Infinity;
  for (const name of names) {
    const due = clocks?.due?.[name];
    if (Number.isFinite(due)) next = Math.min(next, due);
  }
  return Number.isFinite(next) ? next : now + 60000;
}

export function nextDelay(clocks, now = Date.now(), { min = 1000, max = 300000 } = {}) {
  return Math.max(min, Math.min(max, nextDueAt(clocks, now) - now));
}

// Lease fencing protects against overlapping alarms after an eviction. A lease
// expires naturally, so a crashed alarm cannot block the next one forever.
export function acquireLease(clocks, owner, now = Date.now(), ttlMs = 45000) {
  if (!clocks || typeof owner !== "string" || !owner) return null;
  const active = clocks.lease && clocks.lease.until > now && clocks.lease.owner !== owner;
  if (active) return null;
  return {
    ...clocks,
    epoch: (clocks.epoch ?? 0) + 1,
    lease: { owner, until: now + ttlMs },
  };
}

export function renewLease(clocks, owner, now = Date.now(), ttlMs = 45000) {
  if (!clocks || clocks.lease?.owner !== owner) return null;
  return { ...clocks, lease: { owner, until: now + ttlMs } };
}

export function releaseLease(clocks, owner) {
  if (!clocks || clocks.lease?.owner !== owner) return clocks;
  return { ...clocks, lease: { owner: null, until: 0 } };
}

export function clockSummary(clocks, now = Date.now()) {
  return Object.fromEntries(CLOCK_ORDER.map((name) => [name, {
    due: Number.isFinite(clocks?.due?.[name]) ? new Date(clocks.due[name]).toISOString() : null,
    dueInMs: Number.isFinite(clocks?.due?.[name]) ? clocks.due[name] - now : null,
    last: Number.isFinite(clocks?.last?.[name]) ? new Date(clocks.last[name]).toISOString() : null,
    runs: clocks?.runs?.[name] ?? 0,
  }]));
}
