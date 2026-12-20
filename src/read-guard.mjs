// Read guard (R1 wiring, R3 exposure, R4 accounting) without editing the 226 KB src/worker.mjs.
// installReadGuard() wraps InfraBudget.exec/status of one Radar instance. Each rule matches ONE exact SQL string issued by worker.mjs
// (copied from HEAD); any other statement passes through untouched, so a worker.mjs change that alters a string simply disables that rule.
import { ensureReadIndexes, Q, withActiveIndex } from "./read-optimizations.mjs";
import { ReadGovernor } from "./read-governor.mjs";
const HOUR = 3600000, PROBE_MS = 300000;
export const GUARDED = Object.freeze({
  archivedCount: "SELECT COUNT(*) AS n FROM competitive_candidates WHERE state='ARCHIVED'",
  stallQueue: "SELECT 1 FROM research_queue WHERE tries=0 AND next<? AND created>=? LIMIT 1",
  stallDiscovered: "SELECT 1 FROM competitive_candidates WHERE state='DISCOVERED' AND retries=0 AND due<? LIMIT 1",
  alphaKnown: "SELECT k FROM alpha_baselines",
  insBaseline: "INSERT OR IGNORE INTO alpha_baselines VALUES(?,?,?,?,?)",
  delOutcomes: "DELETE FROM alpha_outcomes WHERE at<?",
  delBaselines: "DELETE FROM alpha_baselines WHERE step>=? AND at<?",
});
// Exact worker.mjs SELECTs over ACTIVE candidates; rewritten to INDEXED BY cc_active_due when that index exists (same rows, no archived-row scan).
export const ACTIVE_SELECTS = Object.freeze(new Set([
  "SELECT COUNT(*) AS n FROM competitive_candidates WHERE state!='ARCHIVED' AND due<=?",
  "SELECT MIN(due) AS at FROM competitive_candidates WHERE state!='ARCHIVED'",
  "SELECT k FROM competitive_candidates WHERE state!='ARCHIVED' AND due<=?",
  "SELECT k,due,payload FROM competitive_candidates WHERE state!='ARCHIVED' ORDER BY lastSeen DESC,k LIMIT 260",
  "SELECT k,chain,state,lastSeen FROM competitive_candidates WHERE state!='ARCHIVED'",
]));
const isSelect = (q) => /^\s*SELECT\b/i.test(q);
export function installReadGuard(infra, rawSql, opts = {}) {
  const clock = opts.clock ?? Date.now;
  const stage = Number.isInteger(opts.stage) && opts.stage >= 0 ? opts.stage : 1;
  const state = { installed: false, stage, indexes: { built: [], skipped: [] }, error: null, hits: Object.create(null) };
  if (opts.enabled === false) return state;
  const hit = (n) => { state.hits[n] = (state.hits[n] ?? 0) + 1; };
  // DDL goes through raw storage (the budget guard rejects unclassified mutations); its writes are recorded as raw writes.
  const ddl = { exec(q, ...a) { const c = rawSql.exec(q, ...a); if (!isSelect(q)) { try { infra.recordRawWrite(c); } catch { /* ledger problems must not block startup */ } } return c; } };
  try { state.indexes = ensureReadIndexes(ddl, stage); } catch (e) { state.error = String(e?.message ?? e).slice(0, 200); }
  let have = new Set();
  try { have = new Set([...rawSql.exec("SELECT name FROM sqlite_master WHERE type='index'")].map((r) => r.name)); } catch { /* rules fall back to throttling */ }
  const activeIdx = have.has("cc_active_due");
  const governor = new ReadGovernor({ cap: opts.readCap, clock, getUsed: () => { infra.roll(); return infra.dayRowsRead; } });
  const base = infra.exec.bind(infra), baseStatus = infra.status.bind(infra);
  const last = new Map();
  const due = (key, ms) => clock() - (last.get(key) ?? -Infinity) >= ms;
  const mark = (key) => last.set(key, clock());
  let archived = null, known = null, knownAt = 0;
  // R4: UPDATE/INSERT/DELETE cursors report rowsRead too; the stock ledger only counted SELECT.
  const track = (cursor) => {
    if (cursor && !Array.isArray(cursor) && Number.isSafeInteger(cursor.rowsRead)) { infra.rowsRead = (infra.rowsRead ?? 0) + cursor.rowsRead; infra.dayRowsRead += cursor.rowsRead; }
    return cursor;
  };
  infra.exec = function guardedExec(query, ...args) {
    const q = typeof query === "string" ? query : "";
    switch (q) {
      case GUARDED.archivedCount: {
        const t = clock();
        if (archived && t - archived.at < HOUR) { hit("archivedCount"); return [{ n: archived.n }]; }
        const rows = base(q, ...args); archived = { at: t, n: rows[0]?.n ?? 0 }; return rows;
      }
      case GUARDED.stallQueue:
        if (!due("stall", PROBE_MS)) { hit("stallQueue"); return []; }
        { const rows = base(q, ...args); mark("stall"); return rows; }
      case GUARDED.stallDiscovered:
        if (!due("stallCc", PROBE_MS)) { hit("stallDiscovered"); return []; }
        { const rows = base(Q.discoveredStalled, ...args); mark("stallCc"); return rows; }
      case GUARDED.alphaKnown: {
        const t = clock();
        if (!known || t - knownAt >= HOUR) { known = new Set(base(q, ...args).map((r) => r.k)); knownAt = t; } else hit("alphaKnown");
        return [...known].map((k) => ({ k }));
      }
      case GUARDED.insBaseline: {
        const c = track(base(q, ...args));
        if (known && typeof args[0] === "string") known.add(args[0]);
        return c;
      }
      case GUARDED.delBaselines:
      case GUARDED.delOutcomes: {
        const out = q === GUARDED.delOutcomes, idx = out ? "alpha_outcomes_at" : "alpha_baselines_step_at", key = out ? "delOut" : "delBase";
        if (!out) known = null;
        // With the index the delete is a bounded range read; without it (table too large to index safely) fall back to an hourly pass.
        if (!have.has(idx) && !due(key, HOUR)) { hit(key); return []; }
        const c = track(base(q, ...args)); mark(key); return c;
      }
      default: {
        if (isSelect(q)) {
          if (activeIdx && ACTIVE_SELECTS.has(q)) { hit("activeIndexed"); return base(withActiveIndex(q), ...args); }
          return base(query, ...args);
        }
        if (/alpha_baselines/i.test(q) && /^\s*(DELETE|REPLACE|INSERT)\b/i.test(q)) known = null;
        return track(base(query, ...args));
      }
    }
  };
  infra.status = function guardedStatus() {
    const s = baseStatus();
    s.readGovernor = governor.evaluate();
    s.readGuard = { installed: true, stage, indexes: state.indexes, error: state.error, hits: { ...state.hits }, caches: { archivedCountAt: archived ? new Date(archived.at).toISOString() : null, alphaKnownKeys: known ? known.size : null } };
    return s;
  };
  state.installed = true; state.governor = governor; state.allowRead = (w) => governor.allowRead(w); state.cachedOnly = (w) => governor.cachedOnly(w);
  return state;
}
