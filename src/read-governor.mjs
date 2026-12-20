// Read governor (R3). Pure and clock-injected. Levels are a function of the projected daily rows_read of THIS Durable Object
// relative to its share of the platform limit (core share 2.5M of 5M; the rest is reserved for the collector and other workloads).
// The account-wide Cloudflare metric stays authoritative; this only reacts to what the ledger can measure (daySqlReads).
// Essential and interactive workloads are never refused; at higher levels interactive ones are told to serve cached data.
export const READ_CAP_CORE = 2500000;
export const READ_LEVELS = Object.freeze([{ level: 0, at: 0 }, { level: 1, at: 0.60 }, { level: 2, at: 0.75 }, { level: 3, at: 0.85 }]);
const DAY = 86400000, HYST = 0.05;
const ESSENTIAL = new Set(["market", "outbox", "webhook", "snapshot"]);
const INTERACTIVE = new Set(["telegram", "public"]);
const OPTIONAL_L1 = new Set(["outcomes", "aggregates"]);
export class ReadGovernor {
  constructor({ cap = READ_CAP_CORE, clock = Date.now, getUsed }) {
    this.cap = Number.isFinite(cap) && cap > 0 ? cap : READ_CAP_CORE; this.clock = clock; this.getUsed = getUsed;
    this.level = 0; this.since = null; this.transitions = 0; this.day = null;
  }
  evaluate() {
    const now = this.clock(), day = Math.floor(now / DAY);
    if (day !== this.day) { this.day = day; this.level = 0; this.since = null; }
    const used = Math.max(0, Number(this.getUsed()) || 0);
    const dayFraction = Math.max(0.08, (now % DAY) / DAY), projected = used / dayFraction, fraction = projected / this.cap;
    let target = 0;
    for (const l of READ_LEVELS) if (fraction >= l.at - (l.level > 0 && l.level <= this.level ? HYST : 0)) target = l.level;
    if (target !== this.level) { this.level = target; this.since = new Date(now).toISOString(); this.transitions++; }
    return { level: this.level, used, projected: Math.round(projected), fraction: Math.round(fraction * 10000) / 10000, cap: this.cap, since: this.since, transitions: this.transitions, statusTtlMs: [15000, 60000, 60000, 300000][this.level] };
  }
  allowRead(workload) {
    if (ESSENTIAL.has(workload) || INTERACTIVE.has(workload)) return true;
    const l = this.evaluate().level;
    if (l >= 2) return false;
    if (l >= 1) return !OPTIONAL_L1.has(workload);
    return true;
  }
  // Interactive reads are never blocked, only degraded to cached snapshots from level 2.
  cachedOnly(workload) { return INTERACTIVE.has(workload) && this.evaluate().level >= 2; }
}
