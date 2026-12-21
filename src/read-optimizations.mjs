// Read-amplification fixes (additive, idempotent). Applied by src/read-guard.mjs from the Radar subclass constructor, using raw storage
// (DDL bypasses the budget guard on purpose; its writes are recorded as raw writes).
// Every index makes a hot query a SEARCH or bounded scan instead of a full-table SCAN (proof: test/read-plans.test.mjs).
// Building an index writes one row per existing table row; ensureReadIndexes() therefore gates by table size and stage so one deploy
// can never burn the 100,000 rows/day write quota. Stage 1 is cheap (~6k rows), stage 2 up to ~27k, stage 3 (events) only when small.
export const READ_INDEXES = Object.freeze([
  { table: "competitive_candidates", stage: 1, sql: "CREATE INDEX IF NOT EXISTS cc_active_due ON competitive_candidates(due,k) WHERE state!='ARCHIVED'" },
  { table: "competitive_candidates", stage: 1, sql: "CREATE INDEX IF NOT EXISTS cc_archived_seen ON competitive_candidates(lastSeen) WHERE state='ARCHIVED'" },
  { table: "alpha_baselines", stage: 1, sql: "CREATE INDEX IF NOT EXISTS alpha_baselines_step_at ON alpha_baselines(step,at)" },
  { table: "alpha_outcomes", stage: 2, sql: "CREATE INDEX IF NOT EXISTS alpha_outcomes_at ON alpha_outcomes(at)" },
  { table: "events", stage: 3, sql: "CREATE INDEX IF NOT EXISTS events_mint ON events(json_extract(payload,'$.mint'),observed)" },
  { table: "events", stage: 3, sql: "CREATE INDEX IF NOT EXISTS events_creator ON events(json_extract(payload,'$.creator')) WHERE kind='create'" },
  { table: "events", stage: 3, sql: "CREATE INDEX IF NOT EXISTS events_curve_creator ON events(json_extract(payload,'$.onChainCurve.creator')) WHERE kind='create'" },
]);
// Row estimate uses MAX(rowid)-MIN(rowid): O(log n), no table scan.
export function estimateRows(sql, table) {
  const r = [...sql.exec(`SELECT (SELECT MAX(rowid) FROM ${table}) AS hi,(SELECT MIN(rowid) FROM ${table}) AS lo`)][0];
  return r && r.hi != null ? r.hi - r.lo + 1 : 0;
}
export function ensureReadIndexes(sql, maxStage = 1, { maxBuildRows = 30000, reserve = () => true } = {}) {
  const built = [], skipped = [];
  for (const { table, stage, sql: stmt } of READ_INDEXES) {
    if (stage > maxStage) continue;
    const name = /IF NOT EXISTS (\w+)/.exec(stmt)[1];
    if ([...sql.exec("SELECT 1 FROM sqlite_master WHERE type='index' AND name=?", name)].length) continue;
    const est = estimateRows(sql, table);
    if (est > maxBuildRows || !reserve(est)) { skipped.push({ name, estimatedRows: est }); continue; }
    maxBuildRows -= est;
    sql.exec(stmt); built.push({ name, estimatedRows: est });
  }
  return { built, skipped };
}
// Rewritten queries (same result sets as the originals; equivalence is asserted in the tests).
// Differences from handoff v1: activeCounts no longer uses INDEXED BY (it throws if the index is absent, e.g. build skipped or DDL failed).
export const Q = Object.freeze({
  // tick(): stall repair probe. The extra state!='ARCHIVED' term lets SQLite use the partial index (implied by state='DISCOVERED').
  discoveredStalled: "SELECT 1 FROM competitive_candidates WHERE state!='ARCHIVED' AND state='DISCOVERED' AND retries=0 AND due<? LIMIT 1",
  // top10(): active rows via the partial index. Equivalent to the original only while active rows <= 260 (trimCompetitive caps at ~240); not wired in batch 1.
  activeRows: "SELECT k,due,payload FROM competitive_candidates WHERE state!='ARCHIVED' ORDER BY due,k LIMIT 260",
  // registry counts: one pass over active entries replaces three queries.
  activeCounts: "SELECT COUNT(*) AS active,MIN(due) AS nextDue,COALESCE(SUM(due<=?),0) AS dueNow FROM competitive_candidates WHERE state!='ARCHIVED'",
  archivedStale: "SELECT 1 FROM competitive_candidates WHERE state='ARCHIVED' AND lastSeen<? LIMIT 1",
  creatorHistory: "SELECT payload FROM events WHERE rowid IN (SELECT rowid FROM events INDEXED BY events_creator WHERE kind='create' AND json_extract(payload,'$.creator')=? UNION SELECT rowid FROM events INDEXED BY events_curve_creator WHERE kind='create' AND json_extract(payload,'$.onChainCurve.creator')=?) ORDER BY observed DESC,rowid LIMIT 100",
  eventsByMint: "SELECT payload FROM events WHERE json_extract(payload,'$.mint')=? ORDER BY observed DESC LIMIT 1",
  alphaKnown: "SELECT k FROM alpha_baselines WHERE k IN (SELECT value FROM json_each(?))",
});
// Forces the partial index for queries whose WHERE contains state!='ARCHIVED' (the planner otherwise prefers a covering scan of competitive_due
// that walks archived rows too). Only safe when cc_active_due exists; callers must check (read-guard does).
export const withActiveIndex = (q) => q.replace("FROM competitive_candidates WHERE", "FROM competitive_candidates INDEXED BY cc_active_due WHERE");
