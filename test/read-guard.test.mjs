import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { InfraBudget } from "../src/infra-budget.mjs";
import { installReadGuard, GUARDED, ACTIVE_SELECTS } from "../src/read-guard.mjs";
const T0 = Date.parse("2026-12-20T06:00:00Z"), iso = (t) => new Date(t).toISOString();
function fixture(stage = 1) {
  const db = new DatabaseSync(":memory:");
  for (const s of [
    "CREATE TABLE state(k TEXT PRIMARY KEY,v TEXT NOT NULL)",
    "CREATE TABLE events(signature TEXT NOT NULL,kind TEXT NOT NULL,observed TEXT NOT NULL,payload TEXT NOT NULL,PRIMARY KEY(signature,kind))",
    "CREATE TABLE research_queue(mint TEXT PRIMARY KEY,signature TEXT NOT NULL,kind TEXT NOT NULL,created TEXT NOT NULL,next TEXT NOT NULL,tries INTEGER NOT NULL DEFAULT 0)",
    "CREATE TABLE competitive_candidates(k TEXT PRIMARY KEY,chain TEXT NOT NULL,state TEXT NOT NULL,firstSeen TEXT NOT NULL,lastSeen TEXT NOT NULL,due TEXT NOT NULL,lastAttempt TEXT,retries INTEGER NOT NULL DEFAULT 0,payload TEXT NOT NULL)",
    "CREATE TABLE alpha_baselines(k TEXT PRIMARY KEY,at TEXT NOT NULL,due TEXT NOT NULL,step INTEGER NOT NULL,payload TEXT NOT NULL)",
    "CREATE TABLE alpha_outcomes(k TEXT NOT NULL,minutes INTEGER NOT NULL,at TEXT NOT NULL,payload TEXT NOT NULL,PRIMARY KEY(k,minutes))",
  ]) db.exec(s);
  let now = T0; const clock = () => now;
  // Mimics the Durable Object cursor shape: SELECT rows carry rowsRead; mutations report rowsWritten and a fixed rowsRead of 7.
  const sql = { exec(q, ...a) {
    const st = db.prepare(q);
    if (/^\s*SELECT/i.test(q)) { const rows = st.all(...a); rows.rowsRead = rows.length; return rows; }
    const r = st.run(...a); return { rowsWritten: Number(r.changes), rowsRead: 7 };
  } };
  const infra = new InfraBudget(sql, { clock });
  const guard = installReadGuard(infra, sql, { clock, stage });
  return { db, sql, infra, guard, clock, set: (t) => { now = t; }, advance: (ms) => { now += ms; } };
}
const count = (db, q, ...a) => db.prepare(q).get(...a).n;
test("installs stage-1 indexes through raw storage and is idempotent", () => {
  const f = fixture();
  assert.equal(f.guard.installed, true); assert.equal(f.guard.error, null);
  assert.deepEqual(f.guard.indexes.built.map((x) => x.name).sort(), ["alpha_baselines_step_at", "cc_active_due", "cc_archived_seen"]);
  const again = installReadGuard(f.infra, f.sql, { clock: f.clock, stage: 1 });
  assert.equal(again.indexes.built.length, 0);
  assert.equal(fixture(2).guard.indexes.built.some((x) => x.name === "alpha_outcomes_at"), true);
});
test("disabled guard changes nothing", () => {
  const f = fixture(); const db2 = f.db; const infra = new InfraBudget(f.sql, { clock: f.clock }); const before = infra.exec;
  const g = installReadGuard(infra, f.sql, { clock: f.clock, enabled: false });
  assert.equal(g.installed, false); assert.equal(infra.exec, before); assert.ok(db2);
});
test("archived count is cached for one hour and then refreshed", () => {
  const f = fixture(); const ins = "INSERT INTO competitive_candidates VALUES(?,?,?,?,?,?,?,?,?)";
  for (let i = 0; i < 3; i++) f.infra.exec(ins, "solana:a" + i, "solana", "ARCHIVED", iso(T0), iso(T0), iso(T0), null, 0, "{}");
  assert.equal(f.infra.exec(GUARDED.archivedCount)[0].n, 3);
  f.infra.exec(ins, "solana:a9", "solana", "ARCHIVED", iso(T0), iso(T0), iso(T0), null, 0, "{}");
  assert.equal(f.infra.exec(GUARDED.archivedCount)[0].n, 3, "served from cache");
  assert.equal(f.guard.hits.archivedCount, 1);
  f.advance(3600001); assert.equal(f.infra.exec(GUARDED.archivedCount)[0].n, 4);
});
test("stall probes run at most every 5 minutes and keep original semantics", () => {
  const f = fixture(); const stalledAt = iso(T0 - 20 * 60000), cut = iso(T0 - 15 * 60000), day = iso(T0 - 86400000);
  f.infra.exec("INSERT INTO research_queue VALUES(?,?,?,?,?,?)", "m1", "s", "create", stalledAt, stalledAt, 0);
  assert.equal(f.infra.exec(GUARDED.stallQueue, cut, day).length, 1);
  assert.equal(f.infra.exec(GUARDED.stallQueue, cut, day).length, 0, "throttled");
  f.advance(300000); assert.equal(f.infra.exec(GUARDED.stallQueue, cut, day).length, 1);
  const ins = "INSERT INTO competitive_candidates VALUES(?,?,?,?,?,?,?,?,?)";
  f.infra.exec(ins, "solana:d1", "solana", "DISCOVERED", stalledAt, stalledAt, stalledAt, null, 0, "{}");
  f.infra.exec(ins, "solana:arch", "solana", "ARCHIVED", stalledAt, stalledAt, stalledAt, null, 0, "{}");
  const cut2 = iso(f.clock() - 15 * 60000);
  const original = f.db.prepare(GUARDED.stallDiscovered).all(cut2).length;
  assert.equal(f.infra.exec(GUARDED.stallDiscovered, cut2).length, original);
  assert.equal(f.infra.exec(GUARDED.stallDiscovered, cut2).length, 0, "throttled");
});
test("alpha known-key cache equals the table, tracks inserts and is invalidated by deletes", () => {
  const f = fixture(); const ins = GUARDED.insBaseline;
  for (let i = 0; i < 5; i++) f.infra.exec(ins, "solana:m" + i, iso(T0), iso(T0), 0, "{}");
  const direct = () => f.db.prepare("SELECT k FROM alpha_baselines").all().map((r) => r.k).sort();
  assert.deepEqual(f.infra.exec(GUARDED.alphaKnown).map((r) => r.k).sort(), direct());
  f.infra.exec(ins, "solana:new", iso(T0), iso(T0), 0, "{}");
  assert.deepEqual(f.infra.exec(GUARDED.alphaKnown).map((r) => r.k).sort(), direct());
  assert.ok(f.guard.hits.alphaKnown >= 1);
  f.infra.exec("UPDATE alpha_baselines SET step=9 WHERE k=?", "solana:m1");
  f.infra.exec(GUARDED.delBaselines, 9, iso(T0 + 1));
  assert.equal(f.db.prepare("SELECT COUNT(*) n FROM alpha_baselines").get().n, 5);
  assert.deepEqual(f.infra.exec(GUARDED.alphaKnown).map((r) => r.k).sort(), direct(), "re-read after delete");
});
test("R4: mutation cursors add their rowsRead to the ledger", () => {
  const f = fixture(); const before = f.infra.status().daySqlReads;
  f.infra.exec("INSERT OR IGNORE INTO alpha_baselines VALUES(?,?,?,?,?)", "x", iso(T0), iso(T0), 0, "{}");
  assert.equal(f.infra.status().daySqlReads, before + 7);
  f.infra.exec("UPDATE alpha_baselines SET step=1 WHERE k=?", "x");
  assert.equal(f.infra.status().daySqlReads, before + 14);
});
test("retention deletes: hourly fallback without the index, unthrottled by the guard with it", () => {
  const f = fixture(1), ins = "INSERT INTO alpha_outcomes VALUES(?,?,?,?)";
  for (let i = 0; i < 100; i++) f.sql.exec(ins, "k" + i, 5, iso(T0 - 40 * 86400000), "{}");
  f.infra.exec(GUARDED.delOutcomes, iso(T0 - 30 * 86400000));
  assert.equal(count(f.db, "SELECT COUNT(*) n FROM alpha_outcomes"), 68);
  f.advance(300000); f.infra.exec(GUARDED.delOutcomes, iso(T0));
  assert.equal(count(f.db, "SELECT COUNT(*) n FROM alpha_outcomes"), 68, "guard throttle holds for an hour when the index is missing");
  f.advance(3600000); f.infra.exec(GUARDED.delOutcomes, iso(T0 + 9e9));
  assert.equal(count(f.db, "SELECT COUNT(*) n FROM alpha_outcomes"), 36);
  const g = fixture(2); for (let i = 0; i < 100; i++) g.sql.exec(ins, "k" + i, 5, iso(T0 - 40 * 86400000), "{}");
  g.infra.exec(GUARDED.delOutcomes, iso(T0 - 30 * 86400000)); g.advance(300000); g.infra.exec(GUARDED.delOutcomes, iso(T0));
  assert.equal(count(g.db, "SELECT COUNT(*) n FROM alpha_outcomes"), 36, "budget's own 5-minute cooldown is the only limiter with the index");
});
test("status exposes the guard and governor; unclassified mutations still fail closed", () => {
  const f = fixture(); const s = f.infra.status();
  assert.equal(s.readGovernor.level, 0); assert.equal(s.readGuard.installed, true); assert.equal(s.readGuard.stage, 1);
  assert.throws(() => f.infra.exec("DROP TABLE events"), /Unclassified/);
});
test("active-candidate SELECTs are rewritten to the partial index and return exactly the original rows", () => {
  const f = fixture(), ins = "INSERT INTO competitive_candidates VALUES(?,?,?,?,?,?,?,?,?)", chains = ["solana", "bsc", "ethereum"];
  f.db.exec("BEGIN");
  for (let i = 0; i < 600; i++) f.sql.exec(ins, chains[i % 3] + ":t" + i, chains[i % 3], i < 120 ? "RESEARCH_PENDING" : "ARCHIVED", iso(T0), iso(T0 - i * 60000), iso(T0 + (i % 40 - 20) * 60000), null, 0, "{}");
  f.db.exec("COMMIT");
  for (const q of ACTIVE_SELECTS) {
    const n = (q.match(/\?/g) ?? []).length, a = n === 2 ? ["solana", iso(T0)] : n === 1 ? [iso(T0)] : [];
    const guarded = f.infra.exec(q, ...a), direct = f.db.prepare(q).all(...a);
    const norm = (xs) => xs.map((r) => JSON.stringify(r)); assert.deepEqual(/ORDER BY/.test(q) ? norm(guarded) : norm(guarded).sort(), /ORDER BY/.test(q) ? norm(direct) : norm(direct).sort(), q);
  }
  assert.equal(f.guard.hits.activeIndexed, ACTIVE_SELECTS.size);
});

test("read index reservation is cumulative across indexes and cold starts, then resets at UTC midnight",()=>{
 const f=fixture(0);
 f.db.prepare("INSERT INTO state VALUES(?,?)").run("read_index_reservation",JSON.stringify({day:iso(T0).slice(0,10),rows:29999}));
 f.db.exec("INSERT INTO competitive_candidates VALUES('x','solana','DISCOVERED','1','2','3',NULL,0,'{}')");
 const install=()=>installReadGuard(new InfraBudget(f.sql,{clock:f.clock}),f.sql,{clock:f.clock,stage:1});
 const first=install();
 assert.ok(first.indexes.built.some(x=>x.name==="cc_active_due"));
 assert.ok(first.indexes.skipped.some(x=>x.name==="cc_archived_seen"));
 assert.ok(install().indexes.skipped.some(x=>x.name==="cc_archived_seen"));
 f.advance(86400000);
 assert.ok(install().indexes.built.some(x=>x.name==="cc_archived_seen"));
});

test("creator history deduplicates both matching keys and works before and after stage 3",()=>{
 for(const stage of [1,3]){
  const f=fixture(stage);
  const insert=f.db.prepare("INSERT INTO events VALUES(?,?,?,?)");
  for(let i=0;i<125;i++)insert.run(String(i),"create",iso(T0+i),JSON.stringify({i,creator:i%2?"k":"other",onChainCurve:{creator:i%3?"k":"other"}}));
  const args=[GUARDED.creatorHistory,"k","k"];
  const direct=f.db.prepare(args[0]).all("k","k");
  assert.deepEqual([...f.infra.exec(...args)],direct);
  assert.equal(f.guard.hits.creatorIndex??0,stage===3?1:0);
 }
});
