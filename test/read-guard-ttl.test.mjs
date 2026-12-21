import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { InfraBudget } from "../src/infra-budget.mjs";
import { installReadGuard, TTL_CACHED, TOKEN_IDS } from "../src/read-guard.mjs";
const T0 = Date.parse("2026-12-20T06:00:00Z"), iso = (t) => new Date(t).toISOString();
function fixture() {
  const db = new DatabaseSync(":memory:");
  for (const s of [
    "CREATE TABLE state(k TEXT PRIMARY KEY,v TEXT NOT NULL)",
    "CREATE TABLE events(signature TEXT NOT NULL,kind TEXT NOT NULL,observed TEXT NOT NULL,payload TEXT NOT NULL,PRIMARY KEY(signature,kind))",
    "CREATE TABLE snapshots(mint TEXT NOT NULL,at TEXT NOT NULL,price REAL,cap REAL,liquidity REAL,PRIMARY KEY(mint,at))",
    "CREATE TABLE alert_outbox(id TEXT PRIMARY KEY,status TEXT NOT NULL)",
    "CREATE TABLE alpha_outcomes(k TEXT NOT NULL,minutes INTEGER NOT NULL,at TEXT NOT NULL,payload TEXT NOT NULL,PRIMARY KEY(k,minutes))",
    "CREATE TABLE alpha_baselines(k TEXT PRIMARY KEY,at TEXT NOT NULL,due TEXT NOT NULL,step INTEGER NOT NULL,payload TEXT NOT NULL)",
    "CREATE TABLE research_queue(mint TEXT PRIMARY KEY,signature TEXT NOT NULL,kind TEXT NOT NULL,created TEXT NOT NULL,next TEXT NOT NULL,tries INTEGER NOT NULL DEFAULT 0)",
    "CREATE TABLE competitive_candidates(k TEXT PRIMARY KEY,chain TEXT NOT NULL,state TEXT NOT NULL,firstSeen TEXT NOT NULL,lastSeen TEXT NOT NULL,due TEXT NOT NULL,lastAttempt TEXT,retries INTEGER NOT NULL DEFAULT 0,payload TEXT NOT NULL)",
    "CREATE TABLE token_identities(k TEXT PRIMARY KEY,chain TEXT NOT NULL,mint TEXT NOT NULL,status TEXT NOT NULL,name TEXT,symbol TEXT,decimals INTEGER,is_pool INTEGER NOT NULL DEFAULT 0,source TEXT,reason TEXT,tries INTEGER NOT NULL DEFAULT 0,updated_at TEXT NOT NULL,retry_at INTEGER NOT NULL)",
  ]) db.exec(s);
  let now = T0; const clock = () => now;
  const sql = { exec(q, ...a) {
    const st = db.prepare(q);
    if (/^\s*SELECT/i.test(q)) { const rows = st.all(...a); rows.rowsRead = rows.length; return rows; }
    const r = st.run(...a); return { rowsWritten: Number(r.changes), rowsRead: 0 };
  } };
  const infra = new InfraBudget(sql, { clock });
  const guard = installReadGuard(infra, sql, { clock, stage: 1 });
  return { db, sql, infra, guard, advance: (ms) => { now += ms; } };
}
const [EVENTS, SNAPS, OUTBOX, OUTCOMES] = Object.keys(TTL_CACHED);
test("aggregate queries are cached for their TTL and return copies", () => {
  const f = fixture();
  f.sql.exec("INSERT INTO events VALUES(?,?,?,?)", "s1", "create", iso(T0), "{}");
  assert.equal(f.infra.exec(EVENTS)[0].n, 1);
  f.sql.exec("INSERT INTO events VALUES(?,?,?,?)", "s2", "create", iso(T0), "{}");
  const cached = f.infra.exec(EVENTS); assert.equal(cached[0].n, 1); cached[0].n = 99;
  assert.equal(f.infra.exec(EVENTS)[0].n, 1, "mutating a returned row must not corrupt the cache");
  f.advance(300001); assert.equal(f.infra.exec(EVENTS)[0].n, 2);
  assert.ok(f.guard.hits.ttlCache >= 2);
});
test("cache TTL grows with the read-governor level", () => {
  const f = fixture(); f.infra.roll(); f.infra.dayRowsRead = 400000; // 06:00 UTC: projected 1.6M of 2.5M = level 1 (x3)
  assert.equal(f.infra.status().readGovernor.level, 1);
  f.infra.exec(EVENTS); f.sql.exec("INSERT INTO events VALUES(?,?,?,?)", "s1", "create", iso(T0), "{}");
  f.advance(600000); assert.equal(f.infra.exec(EVENTS)[0].n, 0, "10 min later still cached at level 1 (x3 = 15 min)");
  f.advance(400000); assert.equal(f.infra.exec(EVENTS)[0].n, 1);
});
test("every cached aggregate returns the same rows as the direct query on first call", () => {
  const f = fixture();
  for (let i = 0; i < 3; i++) { f.sql.exec("INSERT INTO snapshots VALUES(?,?,?,?,?)", "m1", iso(T0 + i), 1, 1, 1); f.sql.exec("INSERT INTO alert_outbox VALUES(?,?)", "a" + i, i ? "sent" : "queued"); f.sql.exec("INSERT INTO alpha_outcomes VALUES(?,?,?,?)", "k" + i, 5, iso(T0), JSON.stringify({ status: i ? "observed" : "missing" })); }
  for (const q of [SNAPS, OUTBOX, OUTCOMES]) assert.deepEqual(JSON.parse(JSON.stringify(f.infra.exec(q))), JSON.parse(JSON.stringify(f.db.prepare(q).all())), q);
});
test("top10 identity lookup is restricted to active candidates without losing any key it will look up", () => {
  const f = fixture(), ins = "INSERT INTO competitive_candidates VALUES(?,?,?,?,?,?,?,?,?)", idq = "INSERT INTO token_identities VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)";
  for (let i = 0; i < 30; i++) {
    const k = "bsc:0x" + String(i).padStart(40, "a"); // lower-cased EVM key, as top10() builds it
    f.sql.exec(ins, k, "bsc", i < 10 ? "RESEARCH_PENDING" : "ARCHIVED", iso(T0), iso(T0), iso(T0), null, 0, "{}");
    f.sql.exec(idq, k, "bsc", k.slice(4), "resolved", "N" + i, "S" + i, 18, 0, "x", null, 0, iso(T0), 0);
  }
  f.sql.exec(idq, "solana:orphan", "solana", "orphan", "resolved", "O", "O", 6, 0, "x", null, 0, iso(T0), 0);
  const guarded = f.infra.exec(TOKEN_IDS), full = f.db.prepare(TOKEN_IDS).all();
  const active = new Set(f.db.prepare("SELECT k FROM competitive_candidates WHERE state!='ARCHIVED'").all().map((r) => r.k));
  assert.equal(guarded.length, 10); assert.ok(full.length > guarded.length);
  assert.deepEqual(guarded.map((r) => r.k).sort(), full.filter((r) => active.has(r.k)).map((r) => r.k).sort());
  assert.equal(f.guard.hits.tokenIdsActive, 1);
});
