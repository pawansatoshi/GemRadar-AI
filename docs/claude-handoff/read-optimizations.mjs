// Read-amplification fixes (additive, idempotent). Applied from the Radar constructor, before `this.sql=this.infra`.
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
  const r = [...sql.exec(`SELECT MAX(rowid) AS hi,MIN(rowid) AS lo FROM ${table}`)][0];
  return r && r.hi != null ? r.hi - r.lo + 1 : 0;
}
export function ensureReadIndexes(sql, maxStage = 1, { maxBuildRows = 30000 } = {}) {
  const built = [], skipped = [];
  for (const { table, stage, sql: stmt } of READ_INDEXES) {
    if (stage > maxStage) continue;
    const name = /IF NOT EXISTS (\w+)/.exec(stmt)[1];
    if ([...sql.exec("SELECT 1 FROM sqlite_master WHERE type='index' AND name=?", name)].length) continue;
    const est = estimateRows(sql, table);
    if (est > maxBuildRows) { skipped.push({ name, estimatedRows: est }); continue; }
    sql.exec(stmt); built.push({ name, estimatedRows: est });
  }
  return { built, skipped };
}
// Rewritten queries (same result sets as the originals; equivalence is asserted in the test).
export const Q = Object.freeze({
  // tick(): stall repair probe. The extra state!='ARCHIVED' term lets SQLite use the partial index.
  discoveredStalled: "SELECT 1 FROM competitive_candidates WHERE state!='ARCHIVED' AND state='DISCOVERED' AND retries=0 AND due<? LIMIT 1",
  // top10(): load active rows via the partial index; caller re-sorts by lastSeen DESC,k in JS (<=240 rows).
  activeRows: "SELECT k,due,payload FROM competitive_candidates WHERE state!='ARCHIVED' ORDER BY due,k LIMIT 260",
  // registry counts: one pass over active entries replaces three queries (one of which scanned archived rows).
  activeCounts: "SELECT COUNT(*) AS active,MIN(due) AS nextDue,COALESCE(SUM(due<=?),0) AS dueNow FROM competitive_candidates INDEXED BY cc_active_due WHERE state!='ARCHIVED'",
  archivedStale: "SELECT 1 FROM competitive_candidates WHERE state='ARCHIVED' AND lastSeen<? LIMIT 1",
  eventsByMint: "SELECT payload FROM events WHERE json_extract(payload,'$.mint')=? ORDER BY observed DESC LIMIT 1",
  alphaKnown: "SELECT k FROM alpha_baselines WHERE k IN (SELECT value FROM json_each(?))",
});
