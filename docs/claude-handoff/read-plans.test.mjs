import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { READ_INDEXES, ensureReadIndexes, Q } from "../src/read-optimizations.mjs";

const SCHEMA = [
 "CREATE TABLE events(signature TEXT NOT NULL,kind TEXT NOT NULL,observed TEXT NOT NULL,payload TEXT NOT NULL,PRIMARY KEY(signature,kind))",
 "CREATE INDEX events_observed ON events(observed)",
 "CREATE TABLE competitive_candidates(k TEXT PRIMARY KEY,chain TEXT NOT NULL,state TEXT NOT NULL,firstSeen TEXT NOT NULL,lastSeen TEXT NOT NULL,due TEXT NOT NULL,lastAttempt TEXT,retries INTEGER NOT NULL DEFAULT 0,payload TEXT NOT NULL)",
 "CREATE INDEX competitive_due ON competitive_candidates(chain,state,due)",
 "CREATE TABLE alpha_baselines(k TEXT PRIMARY KEY,at TEXT NOT NULL,due TEXT NOT NULL,step INTEGER NOT NULL,payload TEXT NOT NULL)",
 "CREATE INDEX alpha_due ON alpha_baselines(due)",
 "CREATE TABLE alpha_outcomes(k TEXT NOT NULL,minutes INTEGER NOT NULL,at TEXT NOT NULL,payload TEXT NOT NULL,PRIMARY KEY(k,minutes))",
];
const iso = (t) => new Date(t).toISOString();
const NOW = Date.parse("2026-12-20T06:00:00Z");
function build() {
  const db = new DatabaseSync(":memory:");
  for (const s of SCHEMA) db.exec(s);
  const ins = (q, rows) => { const st = db.prepare(q); db.exec("BEGIN"); for (const r of rows) st.run(...r); db.exec("COMMIT"); };
  const chains = ["solana", "bsc", "ethereum"];
  ins("INSERT INTO competitive_candidates VALUES(?,?,?,?,?,?,?,?,?)",
    Array.from({ length: 1440 }, (_, i) => {
      const active = i < 240, chain = chains[i % 3];
      return [`${chain}:t${i}`, chain, active ? (i % 7 === 0 ? "DISCOVERED" : "RESEARCH_PENDING") : "ARCHIVED", iso(NOW - 9e8), iso(NOW - (active ? i * 6e4 : 9e8 + i * 6e4)), iso(NOW + (i % 50 - 25) * 6e4), null, i % 5 === 0 ? 0 : 1, JSON.stringify({ mint: `t${i}` })];
    }));
  ins("INSERT INTO events VALUES(?,?,?,?)",
    Array.from({ length: 40000 }, (_, i) => [`sig${i}`, "create", iso(NOW - i * 15000), JSON.stringify({ mint: `m${i % 20000}`, creator: `c${i % 9000}`, onChainCurve: { creator: `c${i % 9000}` } })]));
  ins("INSERT INTO alpha_baselines VALUES(?,?,?,?,?)", Array.from({ length: 4500 }, (_, i) => [`solana:m${i}`, iso(NOW - i * 6e5), iso(NOW + (i % 90) * 6e4), i % 7, "{}"]));
  ins("INSERT INTO alpha_outcomes VALUES(?,?,?,?)", Array.from({ length: 27000 }, (_, i) => [`solana:m${i % 4500}`, [5, 15, 60, 360, 1440, 10080][Math.floor(i / 4500)], iso(NOW - i * 6e4), "{}"]));
  return db;
}
// DatabaseSync.exec has no cursor; adapt to the Durable Object sql.exec shape used by the module.
const doSql = (db) => ({ exec(q, ...a) { const st = db.prepare(q); return /^\s*SELECT/i.test(q) ? st.all(...a) : (st.run(...a), []); } });
const plan = (db, q, ...a) => db.prepare("EXPLAIN QUERY PLAN " + q).all(...a).map((r) => r.detail).join(" | ");
const rows = (db, q, ...a) => db.prepare(q).all(...a);

test("hot queries use index SEARCH, not full SCAN, after read indexes", () => {
  const db = build();
  const cut = iso(NOW - 900000);
  const old = {
    disc: plan(db, "SELECT 1 FROM competitive_candidates WHERE state='DISCOVERED' AND retries=0 AND due<? LIMIT 1", cut),
    top: plan(db, "SELECT k,due,payload FROM competitive_candidates WHERE state!='ARCHIVED' ORDER BY lastSeen DESC,k LIMIT 260"),
    mint: plan(db, "SELECT payload FROM events WHERE json_extract(payload,'$.mint')=? ORDER BY observed DESC LIMIT 1", "m5"),
    outDel: plan(db, "DELETE FROM alpha_outcomes WHERE at<?", cut),
    baseDel: plan(db, "DELETE FROM alpha_baselines WHERE step>=? AND at<?", 6, cut),
  };
  for (const [k, v] of Object.entries(old)) assert.match(v, /SCAN/, "baseline " + k + " should be a scan: " + v);
  ensureReadIndexes(doSql(db), 3, { maxBuildRows: 1e9 });
  ensureReadIndexes(doSql(db), 3, { maxBuildRows: 1e9 }); // idempotent
  const now = {
    disc: plan(db, Q.discoveredStalled, cut),
    active: plan(db, Q.activeRows),
    counts: plan(db, Q.activeCounts, iso(NOW)),
    arch: plan(db, Q.archivedStale, cut),
    mint: plan(db, Q.eventsByMint, "m5"),
    outDel: plan(db, "DELETE FROM alpha_outcomes WHERE at<?", cut),
    baseDel: plan(db, "DELETE FROM alpha_baselines WHERE step>=? AND at<?", 6, cut),
    known: plan(db, Q.alphaKnown, JSON.stringify(["solana:m1"])),
  };
  const expect = { disc: "cc_active_due", active: "cc_active_due", counts: "USING INDEX cc_active_due", arch: "cc_archived_seen", mint: "events_mint", outDel: "alpha_outcomes_at", baseDel: "alpha_baselines_step_at", known: "sqlite_autoindex_alpha_baselines_1" };
  for (const [k, v] of Object.entries(now)) {
    console.log(k.padEnd(8), v);
    assert.ok(v.includes(expect[k]), k + " must use " + expect[k] + ": " + v);
    assert.doesNotMatch(v, /SCAN (competitive_candidates|events|alpha_baselines|alpha_outcomes)\b(?! USING)/, k + ": " + v);
  }
});

test("rewritten queries return identical result sets", () => {
  const db = build(); const cut = iso(NOW - 900000);
  const a = rows(db, "SELECT 1 FROM competitive_candidates WHERE state='DISCOVERED' AND retries=0 AND due<? LIMIT 1", cut).length;
  ensureReadIndexes(doSql(db), 3, { maxBuildRows: 1e9 });
  assert.equal(rows(db, Q.discoveredStalled, cut).length, a);
  const oldTop = rows(db, "SELECT k,due,payload FROM competitive_candidates WHERE state!='ARCHIVED' ORDER BY lastSeen DESC,k LIMIT 260").map((r) => r.k);
  const newTop = rows(db, Q.activeRows).sort((x, y) => (y.lastSeen ?? 0) - (x.lastSeen ?? 0)).map((r) => r.k).sort();
  assert.deepEqual([...oldTop].sort(), newTop, "same set (JS re-sorts by lastSeen)");
  const c = rows(db, Q.activeCounts, iso(NOW))[0];
  assert.equal(c.active, rows(db, "SELECT COUNT(*) n FROM competitive_candidates WHERE state!='ARCHIVED'")[0].n);
  assert.equal(c.nextDue, rows(db, "SELECT MIN(due) n FROM competitive_candidates WHERE state!='ARCHIVED'")[0].n);
  assert.equal(c.dueNow, rows(db, "SELECT COUNT(*) n FROM competitive_candidates WHERE state!='ARCHIVED' AND due<=?", iso(NOW))[0].n);
  assert.equal(rows(db, Q.eventsByMint, "m5").length, 1);
  assert.equal(rows(db, "SELECT payload FROM events WHERE json_extract(payload,'$.mint')=? ORDER BY observed DESC LIMIT 1", "m5")[0].payload, rows(db, Q.eventsByMint, "m5")[0].payload);
  const keys = ["solana:m1", "solana:m2", "solana:nope"];
  const known = rows(db, Q.alphaKnown, JSON.stringify(keys)).map((r) => r.k).sort();
  assert.deepEqual(known, ["solana:m1", "solana:m2"]);
});

test("index count and write-overhead budget are explicit", () => {
  assert.equal(READ_INDEXES.length, 7);
  assert.deepEqual([...new Set(READ_INDEXES.map((i) => i.stage))].sort(), [1, 2, 3]);
});

test("index build is skipped when the table is too large for one day of write quota", () => {
  const db = build();
  const r = ensureReadIndexes(doSql(db), 3, { maxBuildRows: 10000 });
  assert.ok(r.skipped.some((x) => x.name === "events_mint"), JSON.stringify(r));
  assert.ok(r.skipped.some((x) => x.name === "alpha_outcomes_at"));
  assert.ok(r.built.some((x) => x.name === "cc_active_due"));
  assert.equal(ensureReadIndexes(doSql(db), 3, { maxBuildRows: 10000 }).built.length, 0, "already-built indexes are not rebuilt");
});
