import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import * as entry from "../src/worker-entry.mjs";
import * as base from "../src/worker.mjs";
function ctx() {
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE state(k TEXT PRIMARY KEY,v TEXT NOT NULL)");
  const sql = { exec(q, ...args) { const stmt = db.prepare(q); if (/^\s*SELECT/i.test(q)) return stmt.all(...args); const r = stmt.run(...args); return { rowsWritten: Number(r.changes) }; } };
  return { db, ctx: { storage: { sql, getAlarm: async () => null, setAlarm: async () => {} } } };
}
test("entry re-exports worker.mjs and replaces only Radar", () => {
  assert.equal(entry.default, base.default);
  assert.equal(entry.MarketCollector, base.MarketCollector);
  assert.notEqual(entry.Radar, base.Radar);
  assert.ok(entry.Radar.prototype instanceof base.Radar);
});
test("Radar subclass installs the read guard and budgeted writes keep working", () => {
  const { db, ctx: c } = ctx(); const r = new entry.Radar(c, {});
  assert.equal(r.readGuardError, undefined); assert.equal(r.readGuard.installed, true);
  r.put("settings", { paused: false });
  const s = r.infra.status();
  assert.equal(s.readGuard.installed, true); assert.equal(s.readGovernor.level, 0);
  assert.ok(db.prepare("SELECT 1 FROM sqlite_master WHERE type='index' AND name='cc_active_due'").get());
  assert.equal(r.get("settings").paused, false);
});
test("READ_GUARD=off leaves the stock behaviour", () => {
  const { db, ctx: c } = ctx(); const r = new entry.Radar(c, { READ_GUARD: "off" });
  assert.equal(r.readGuard.installed, false);
  assert.equal(db.prepare("SELECT 1 FROM sqlite_master WHERE type='index' AND name='cc_active_due'").get(), undefined);
});
test("R3 enforcement: governor-denied outcome sampling and audit batches skip with the base return shapes; allowed calls reach the base class", async () => {
  const { ctx: c } = ctx(); const r = new entry.Radar(c, {});
  const real = r.readGuard.allowRead;
  r.readGuard.allowRead = () => false;
  assert.deepEqual(await r.runOutcomeSampling(), { ok: false, skipped: "read-governor" });
  assert.deepEqual(await r.runAutomatedAuditBatch(), { audited: 0, skipped: "read-governor" });
  r.readGuard.allowRead = real;
  const out = await r.runOutcomeSampling(); // base behaviour with a fresh fixture: not paused, budget fields absent -> must not be the governor skip
  assert.notEqual(out?.skipped, "read-governor");
});

test("guarded status rebuilds reuse descriptive histories without freezing the next alarm", async()=>{
  const {db,ctx:c}=ctx();
  const radar=new entry.Radar(c,{});
  const insert=db.prepare("INSERT INTO snapshots VALUES (?,?,?,NULL,NULL)");
  for(let i=0;i<20;i++) for(let j=0;j<2;j++)insert.run("token"+i,new Date(Date.now()-j*60000).toISOString(),1+j);
  const exec=c.storage.sql.exec.bind(c.storage.sql);
  let reads=0;
  c.storage.sql.exec=(q,...args)=>{
    if(q.startsWith("SELECT price,at FROM snapshots WHERE mint="))reads++;
    return exec(q,...args);
  };
  const load=()=>radar.fetch(new Request("https://internal/state"));
  await load();
  assert.equal(reads,20);
  radar.readSnapshot=null;
  await load();
  assert.equal(reads,20);
  const next=Date.now()+100000;
  c.storage.getAlarm=async()=>next;
  const response=await radar.fetch(new Request("https://internal/snapshot"));
  assert.equal((await response.json()).nextAlarm,next);
  radar.trackedCache.at-=61000;
  radar.readSnapshot=null;
  await load();
  assert.equal(reads,40);
});

test("markets is a read-only shared projection with no private state, credentials or technical diagnostics",async()=>{
  const {ctx:c}=ctx();
  const radar=new entry.Radar(c,{PREVIEW_MODE:true,ADMIN_API_TOKEN:"must-never-appear"});
  const now=Date.now();
  radar.put("bitget_explore_v1",{rows:[{chain:"base",contract:"abc",symbol:"ONE",points:[[now,1]]}],calls:9});
  const env={RADAR:{get:()=>({fetch:url=>radar.fetch(new Request(url))}),idFromName:x=>x}};
  const url="https://gemradar-ai.vercel.app/api/markets";
  const response=await entry.default.fetch(new Request(url),env);
  assert.equal(response.status,200);
  const feed=await response.json();
  assert.equal(feed.rows[0].symbol,"ONE");
  assert.equal(feed.networks.length,36);
  assert.doesNotMatch(JSON.stringify(feed),/must-never-appear|providerHealth|telegram_updates|chat_id|infrastructure|scanner|budget/i);
  radar.top10=()=>assert.fail("A second browser must reuse the same feed");
  assert.deepEqual(await (await entry.default.fetch(new Request(url),env)).json(),feed);
  assert.equal((await entry.default.fetch(new Request(url,{method:"POST"}),env)).status,405);
});
