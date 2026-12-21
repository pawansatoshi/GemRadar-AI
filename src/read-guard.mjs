// Read guard (R1 wiring, R2 aggregates, R3 exposure, R4 accounting) without editing the 226 KB src/worker.mjs.
// installReadGuard() wraps InfraBudget.exec/status of one Radar instance. Each rule matches ONE exact SQL string issued by worker.mjs
// (copied from HEAD); any other statement passes through untouched, so a worker.mjs change that alters a string simply disables that rule.
import { ensureReadIndexes, Q, withActiveIndex } from "./read-optimizations.mjs";
import { ReadGovernor } from "./read-governor.mjs";
const HOUR = 3600000, PROBE_MS = 300000;
export const GUARDED = Object.freeze({
  creatorHistory: "SELECT payload FROM events WHERE kind='create' AND (json_extract(payload,'$.creator')=? OR json_extract(payload,'$.onChainCurve.creator')=?) ORDER BY observed DESC LIMIT 100",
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
  "SELECT k,chain,state,payload FROM competitive_candidates WHERE state!='ARCHIVED' ORDER BY due,k LIMIT 260",
  "SELECT * FROM competitive_candidates WHERE chain=? AND state!='ARCHIVED' AND due<=? ORDER BY due,k LIMIT 240",
  "SELECT * FROM competitive_candidates WHERE state!='ARCHIVED' AND due<=? ORDER BY due,k LIMIT 260",
  "SELECT k,payload FROM competitive_candidates WHERE state!='ARCHIVED' LIMIT 260",
]));
// Telemetry aggregates that full-scan growing tables on every status build. Cached by exact SQL text (no parameters); the TTL is multiplied by the
// read-governor level (x1/x3/x6/x12), so the cache gets stickier exactly when quota is under pressure. Values are display/diagnostic only.
export const TTL_CACHED = Object.freeze({
  "SELECT COUNT(*) AS n FROM events": 300000,
  "SELECT mint,COUNT(*) AS n FROM snapshots GROUP BY mint HAVING COUNT(*)>=2 ORDER BY MAX(at) DESC LIMIT 20": 600000,
  "SELECT status,COUNT(*) AS n FROM alert_outbox GROUP BY status": 60000,
  "SELECT minutes,COUNT(*) AS total,SUM(CASE WHEN json_extract(payload,'$.status')='observed' THEN 1 ELSE 0 END) AS observed FROM alpha_outcomes GROUP BY minutes": 300000,
});
const TTL_SCALE = [1, 3, 6, 12];
// top10() loads EVERY identity row but only looks up keys of active candidates (same key format), so restricting to them returns the same lookups.
export const TOKEN_IDS = "SELECT k,status,name,symbol,decimals,is_pool FROM token_identities";
const TOKEN_IDS_ACTIVE = TOKEN_IDS + " WHERE k IN (SELECT k FROM competitive_candidates WHERE state!='ARCHIVED')";
const isSelect = (q) => /^\s*SELECT\b/i.test(q);
export function installReadGuard(infra, rawSql, opts = {}) {
  const clock = opts.clock ?? Date.now;
  const stage = Number.isInteger(opts.stage) && opts.stage >= 0 ? opts.stage : 1;
  const state = { installed: false, stage, indexes: { built: [], skipped: [] }, error: null, hits: Object.create(null) };
  if (opts.enabled === false) return state;
  const hit = (n) => { state.hits[n] = (state.hits[n] ?? 0) + 1; };
  // DDL goes through raw storage (the budget guard rejects unclassified mutations); its writes are recorded as raw writes.
  const ddl = { exec(q, ...a) { const c = rawSql.exec(q, ...a); if (!isSelect(q)) { try { infra.recordRawWrite(c); } catch { /* ledger problems must not block startup */ } } return c; } };
  // Reserve the combined build estimate before each DDL. A cold start must not
  // spend a fresh 30k allowance on each previously deferred index.
  const reserve = (rows) => {
    if (!rows) return true;
    const day = new Date(clock()).toISOString().slice(0,10);
    const key = "read_index_reservation";
    const saved = JSON.parse([...rawSql.exec("SELECT v FROM state WHERE k=?",key)][0]?.v ?? "null");
    const used = saved?.day === day ? saved.rows : 0;
    if (!Number.isSafeInteger(used) || used < 0 || used + rows > 30000) return false;
    ddl.exec("INSERT INTO state(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v",
      key,JSON.stringify({day,rows:used+rows}));
    return true;
  };
  try { state.indexes = ensureReadIndexes(ddl, stage, {reserve}); } catch (e) { state.error = String(e?.message ?? e).slice(0, 200); }
  let have = new Set();
  try { have = new Set([...rawSql.exec("SELECT name FROM sqlite_master WHERE type='index'")].map((r) => r.name)); } catch { /* rules fall back to throttling */ }
  const activeIdx = have.has("cc_active_due");
  const governor = new ReadGovernor({ cap: opts.readCap, clock, getUsed: () => { infra.roll(); return infra.dayRowsRead; } });
  const base = infra.exec.bind(infra), baseStatus = infra.status.bind(infra);
  const last = new Map(), cache = new Map();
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
      case GUARDED.creatorHistory: {
        if (!have.has("events_creator") || !have.has("events_curve_creator")) return base(q,...args);
        hit("creatorIndex");
        // Deduplicate by event row, not payload. A single creation can match both branches.
        return base(Q.creatorHistory,...args);
      }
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
          const ttl = TTL_CACHED[q];
          if (ttl && args.length === 0) {
            const t = clock(), c = cache.get(q);
            if (c && t - c.at < ttl * TTL_SCALE[governor.evaluate().level]) { hit("ttlCache"); return c.rows.map((r) => ({ ...r })); }
            const rows = base(q); cache.set(q, { at: t, rows: rows.map((r) => ({ ...r })) }); return rows;
          }
          if (q === TOKEN_IDS) { hit("tokenIdsActive"); return base(activeIdx ? withActiveIndex(TOKEN_IDS_ACTIVE) : TOKEN_IDS_ACTIVE, ...args); }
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
