import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {InfraBudget, BudgetExhausted, cadence, nextUtc, INFRA_POLICY} from "../src/infra-budget.mjs";
const base=Date.parse("2026-12-17T12:00:00Z");
function fixture(){
 const db=new DatabaseSync(":memory:");
 db.exec("CREATE TABLE state(k TEXT PRIMARY KEY,v TEXT NOT NULL);CREATE TABLE samples(k INTEGER PRIMARY KEY,at INTEGER);");
 const sql={exec(q,...args){const stmt=db.prepare(q);if(/^SELECT/i.test(q))return stmt.all(...args);const result=stmt.run(...args);return {rowsWritten:Number(result.changes)};}};
 let now=base;const clock=()=>now;return {db,sql,clock,setTime:v=>now=v};
}
test("durable reservations survive restart and never reclaim unused allocation",()=>{
 const f=fixture();const a=new InfraBudget(f.sql,{clock:f.clock});a.exec("INSERT INTO samples VALUES(?,?)",1,1);
 const before=a.status();assert.ok(before.reservedUnits>=before.spentUnits);assert.equal(before.reportedSqlRowsThisInstance,1);
 const b=new InfraBudget(f.sql,{clock:f.clock});assert.equal(b.status().spentUnits,before.reservedUnits);
 b.exec("INSERT INTO samples VALUES(?,?)",2,2);assert.ok(b.status().reservedUnits>before.reservedUnits);
});
test("bounded cleanup cannot delete more than policy batch or repeat within cooldown",()=>{
 const f=fixture();for(let i=0;i<100;i++)f.sql.exec("INSERT INTO samples VALUES(?,?)",i,0);
 const a=new InfraBudget(f.sql,{clock:f.clock});a.exec("DELETE FROM samples WHERE at<?",1);
 assert.equal(f.sql.exec("SELECT COUNT(*) AS n FROM samples")[0].n,68);
 a.exec("DELETE FROM samples WHERE at<?",1);assert.equal(f.sql.exec("SELECT COUNT(*) AS n FROM samples")[0].n,68);
 f.setTime(base+INFRA_POLICY.cleanupInterval);a.exec("DELETE FROM samples WHERE at<?",1);assert.equal(f.sql.exec("SELECT COUNT(*) AS n FROM samples")[0].n,36);
});
test("budget fails before mutation, reserves maintenance capacity, then resets in UTC",()=>{
 const f=fixture(),policy={...INFRA_POLICY,researchLimit:1024,totalLimit:2048,lease:64};
 const a=new InfraBudget(f.sql,{clock:f.clock,policy});let i=0;
 for(;i<2000;i++){try{a.exec("INSERT INTO samples VALUES(?,?)",i,1);}catch(e){assert.ok(e instanceof BudgetExhausted);break;}}
 assert.ok(i<2000);assert.equal(f.sql.exec("SELECT COUNT(*) AS n FROM samples")[0].n,i);
 assert.ok(a.status().reservedUnits<=policy.researchLimit);
 a.alarm();assert.ok(a.status().reservedUnits<=policy.totalLimit);
 f.setTime(nextUtc(base)+1000);assert.equal(a.status().spentUnits,0);
 a.exec("INSERT INTO samples VALUES(?,?)",99999,1);assert.ok(a.status().spentUnits>0);
});
test("read-only status does not consume writes, no-op cursor counts zero",()=>{
 const f=fixture(),a=new InfraBudget(f.sql,{clock:f.clock});assert.equal(a.status().reservedUnits,0);a.exec("SELECT * FROM samples");
 assert.equal(a.status().reservedUnits,0);a.exec("UPDATE samples SET at=? WHERE k=?",3,8);assert.equal(a.status().reportedSqlRowsThisInstance,0);
});
test("cadence progressively conserves and halts",()=>{
 assert.equal(cadence(0,base).mode,"normal");assert.equal(cadence(10000,base).mode,"balanced");assert.equal(cadence(22000,base).mode,"paced");assert.equal(cadence(22000,base+8*3600000).mode,"conservation");assert.equal(cadence(29900,base).mode,"recovery-only");
});
test("unknown mutation fails closed",()=>{const f=fixture(),a=new InfraBudget(f.sql,{clock:f.clock});assert.throws(()=>a.exec("DROP TABLE samples"),/Unclassified/);});
test("Radar watchdog never runs an overlapping scan and identical state writes are skipped",async()=>{
 const {Radar}=await import("../src/worker.mjs");
 const f=fixture();let alarmAt=null,sets=0,scans=0,commands=0,rankings=0,release;
 const radar=new Radar({storage:{sql:f.sql,getAlarm:async()=>alarmAt,setAlarm:async at=>{alarmAt=at;sets++;}}},{});
 radar.put("settings",{paused:false});const wrote=radar.infra.status().reportedSqlRowsThisInstance;radar.put("settings",{paused:false});assert.equal(radar.infra.status().reportedSqlRowsThisInstance,wrote);
 radar.pollCommands=async()=>{commands++;await new Promise(r=>{release=r;});};radar.scan=async()=>{scans++;};radar.updateTop10=async()=>{rankings++;};
 await radar.tick();assert.equal(sets,1);assert.equal(scans,0);
 alarmAt=null;const running=radar.alarm();while(!release)await new Promise(r=>setTimeout(r,1));
 await radar.tick();assert.equal(sets,1);release();await running;
 assert.equal(commands,1);assert.equal(scans,1);assert.equal(rankings,1);assert.equal(sets,2);
});
test("idle checkpoint releases only confirmed unused capacity, charges reconciliation and preserves across restart",()=>{
 const f=fixture(),a=new InfraBudget(f.sql,{clock:f.clock});
 a.exec("INSERT INTO samples VALUES(?,?)",1,1);const before=a.status();
 assert.ok(a.checkpoint());const after=a.status();
 assert.equal(after.reservedUnits,after.spentUnits);assert.equal(after.spentUnits,before.spentUnits+INFRA_POLICY.rowCost);
 assert.ok(after.reservedUnits<before.reservedUnits);assert.equal(new InfraBudget(f.sql,{clock:f.clock}).status().spentUnits,after.spentUnits);
});
test("paced commands can use maintenance headroom but remain separately bounded",()=>{
 const f=fixture(),a=new InfraBudget(f.sql,{clock:f.clock});a.commandBudget=8;
 a.exec("INSERT INTO samples VALUES(?,?)",1,1);assert.throws(()=>a.exec("INSERT INTO samples VALUES(?,?)",2,1),BudgetExhausted);
 a.commandBudget=null;assert.equal(f.sql.exec("SELECT COUNT(*) AS n FROM samples")[0].n,1);
});
test("malformed or future ledger never grants a fresh lease",()=>{
 for(const day of ["bad","2026-12-18","2026-02-31"]){
  const f=fixture();
  f.sql.exec("INSERT INTO state VALUES(?,?)","infra_write_lease_v6",JSON.stringify({day,reserved:256}));
  assert.throws(()=>new InfraBudget(f.sql,{clock:f.clock}).status(),/invalid/);
 }
});
