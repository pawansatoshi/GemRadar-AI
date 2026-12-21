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
test("production pacing reserves a full pass while targeting observations inside the freshness window",()=>{
 const f=fixture(),start=Date.parse("2026-12-18T01:45:00Z");
 f.setTime(start);
 f.sql.exec("INSERT INTO state VALUES(?,?)","infra_write_lease_v6",JSON.stringify({day:"2026-12-18",reserved:14976,cost:112}));
 const radar=new InfraBudget(f.sql,{clock:f.clock});
 assert.equal(radar.pace().stride,8);
 assert.ok(radar.delay()>=125000&&radar.delay()<165000);
 const used=radar.status().spentUnits;
 radar.startCoverage();
 for(let n=0;n<5;n++)radar.exec("INSERT INTO samples VALUES(?,?)",n,1);
 radar.finishCoverage(used,true);
 radar.alarm();radar.checkpoint();
 const next=new InfraBudget(f.sql,{clock:f.clock});
 assert.equal(next.status().estimatedVenueUnits,34);
 assert.equal(next.status().estimatedCycleUnits,112);
 assert.equal(next.status().spentUnits,used+34);
 f.setTime(nextUtc(start));
 assert.equal(next.status().spentUnits,0);
 assert.equal(next.canResearch(),true);
});
test("paced rotation with cold starts keeps the command reserve and slows down if writes increase",()=>{
 const f=fixture(),start=Date.parse("2026-12-18T01:45:00Z");
 f.setTime(start);
 f.sql.exec("INSERT INTO state VALUES(?,?)","infra_write_lease_v6",JSON.stringify({day:"2026-12-18",reserved:14976,cost:112}));
 let n=0,full=0,last=0;
 while(f.clock()<nextUtc(start)&&n<800){
  const meter=new InfraBudget(f.sql,{clock:f.clock}),before=meter.status().spentUnits;
  if(!meter.startCoverage())break;
  const venue=n>0&&n-last<meter.pace().stride;
  if(!venue){full++;last=n;}
  for(let x=0;x<(venue?5:44);x++)meter.exec("INSERT INTO samples VALUES(?,?)",100*n+x,x);
  meter.finishCoverage(before,venue);
  const delay=meter.delay();
  meter.alarm();meter.checkpoint();
  assert.ok(meter.status().reservedUnits<=38000&&!meter.status().overrun);
  f.setTime(f.clock()+delay+6000);n++;
 }
 assert.ok(n>450&&n<600&&full>=55);
 const g=fixture();
 g.sql.exec("INSERT INTO state VALUES(?,?)","infra_write_lease_v6",JSON.stringify({day:"2026-12-17",reserved:34000,cost:160,venueCost:48}));
 assert.ok(new InfraBudget(g.sql,{clock:g.clock}).delay()>180000);
});
test("last reconciled alarm usage survives a restart, excludes lease SQL and expires at reset",()=>{
 const f=fixture(),a=new InfraBudget(f.sql,{clock:f.clock}),start=a.status();
 a.exec("INSERT INTO samples VALUES(?,?)",1,1);
 a.alarm();
 assert.ok(a.checkpoint(start));
 const b=new InfraBudget(f.sql,{clock:f.clock});
 assert.deepEqual(b.status().lastCheckpoint,{at:new Date(base).toISOString(),units:26,sqlReads:null,sqlRowsWritten:1});
 assert.equal(b.status().reportedSqlRowsThisInstance,0);
 assert.equal(b.status().daySqlRowsWritten,1);
 f.setTime(nextUtc(base));
 assert.equal(b.status().lastCheckpoint,null);
 assert.equal(b.status().daySqlRowsWritten,0);
});
test("daySqlRowsWritten and daySqlReads accumulate across multiple instances within same UTC day",()=>{
 const f=fixture();
 const first=new InfraBudget(f.sql,{clock:f.clock});
 first.exec("INSERT INTO samples VALUES(?,?)",10,1);
 first.exec("INSERT INTO samples VALUES(?,?)",11,1);
 first.exec("SELECT * FROM samples");
 assert.equal(first.status().daySqlRowsWritten,2);
 first.checkpoint();
 const second=new InfraBudget(f.sql,{clock:f.clock});
 assert.equal(second.status().reportedSqlRowsThisInstance,0);
 assert.equal(second.status().daySqlRowsWritten,2);
 second.exec("INSERT INTO samples VALUES(?,?)",12,1);
 assert.equal(second.status().daySqlRowsWritten,3);
});


test("full alarm cost paces repeated research through the UTC day without touching emergency reserves",()=>{
 const f=fixture();
 f.setTime(base-43200000);
 const m=new InfraBudget(f.sql,{clock:f.clock});
 let passes=0;
 while(f.clock()<nextUtc(base)&&passes<1200){
   const start=m.status();
   if(!m.canResearch()&&!m.startCoverage())break;
   for(let i=0;i<(passes%5?5:42);i++)m.exec("INSERT INTO samples VALUES(?,?)",passes*100+i,i);
   if(m.coverageLeft!=null)m.finishCoverage(start.spentUnits,true);
   const wait=m.workDelay(start);
   m.alarm();m.checkpoint(start);
   if(f.clock()<base+36000000)assert.ok(m.status().spentUnits<29488);
   assert.ok(m.status().spentUnits<=38000&&!m.overrun);
   f.setTime(f.clock()+wait);passes++;
 }
 assert.ok(passes>250&&f.clock()>=nextUtc(base));
});

test("an expensive recovery pass uses the existing mixed coverage pace exactly once",()=>{
 const f=fixture();
 f.setTime(Date.parse('2026-12-17T16:17:00Z'));
 f.sql.exec("INSERT INTO state VALUES(?,?)","infra_write_lease_v6",JSON.stringify({day:"2026-12-17",reserved:33384,cost:182,venueCost:43}));
 const m=new InfraBudget(f.sql,{clock:f.clock}),s=m.status();
 assert.equal(s.mode,"recovery-only");
 assert.equal(m.workDelay({...s,spentUnits:s.spentUnits-178}),m.pace().delayMs);
 assert.ok(m.workDelay(s)>300000&&m.workDelay(s)<480000);
});
