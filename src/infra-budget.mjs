// GemRadar infrastructure budget. A reservation is persisted BEFORE any metered mutation.
// This guards one Radar object, not the entire Cloudflare account. The provider is authoritative.
export const INFRA_POLICY = Object.freeze({ researchLimit:30000, totalLimit:40000, lease:128, rowCost:8, rowMultiplier:2, cleanupBatch:32, cleanupInterval:300000 });
// Production keeps the 30,000 research ceiling but raises the maintenance/command
// reserve so 3-minute market, ranking and security clocks survive a full UTC day
// without the alarm overhead starving coverage. Conservative units, not a plan upgrade.
export const PRODUCTION_INFRA_POLICY = Object.freeze({...INFRA_POLICY,totalLimit:60000});
const KEY="infra_write_lease_v6", DAY=86400000;
export const utcDay=now=>new Date(now).toISOString().slice(0,10);
export const nextUtc=now=>Math.floor(now/DAY)*DAY+DAY;
export class BudgetExhausted extends Error { constructor(){super("Infrastructure write budget exhausted");this.name="BudgetExhausted";} }
export function cadence(used,now=Date.now(),policy=INFRA_POLICY){
 const dayFraction=Math.max(.08,(now%DAY)/DAY),projected=used/dayFraction;
 if(used>=policy.researchLimit-512)return {mode:"recovery-only",alarmMs:300000,rankingMs:180000,profile:false};
 if(used>Math.max(1500,1000+(now%DAY)/DAY*policy.researchLimit))return {mode:"paced",alarmMs:120000,rankingMs:180000,profile:false};
 if(used>=policy.researchLimit*.7||projected>policy.researchLimit*1.8)return {mode:"conservation",alarmMs:90000,rankingMs:180000,profile:false};
 if(used>=policy.researchLimit*.3||projected>policy.researchLimit)return {mode:"balanced",alarmMs:60000,rankingMs:120000,profile:true};
 return {mode:"normal",alarmMs:30000,rankingMs:60000,profile:true};
}
// During pacing, spend the same daily envelope on a mix of discovery and
// cheaper venue-only passes. Reserve a full admission window for the last pass.
// The 150s target leaves 30s for RPC lag. Cost wins over the target.
export function coveragePace(remainingMs,units,discovery,venue){
 const capacity=Math.max(1,units-512);
 const affordable=capacity*150000/remainingMs;
 const stride=discovery<=affordable||discovery<=venue?1:Math.min(8,Math.max(2,
   Math.ceil((discovery-venue)/Math.max(1,affordable-venue))));
 const average=(discovery+(stride-1)*venue)/stride;
 return {stride,delayMs:Math.min(remainingMs,Math.ceil(Math.max(125000,remainingMs*average/capacity)))};
}
export class InfraBudget {
 constructor(sql,{clock=Date.now,policy=INFRA_POLICY}={}){this.raw=sql;this.clock=clock;this.policy=policy;this.day=null;this.remaining=0;this.reserved=0;this.rowsWritten=0;this.rawRowsWritten=0;this.dayRowsWritten=0;this.dayRawRowsWritten=0;this.dayRowsRead=0;this.estimatedUnits=0;this.skipped=0;this.cleanups=new Map();this.overrun=false;this.commandDepth=0;this.commandBudget=null;}
 async runCommandScope(budget,fn){
  const prevDepth=this.commandDepth,prevBudget=this.commandBudget;
  this.commandDepth=prevDepth+1;
  this.commandBudget=prevBudget!=null?prevBudget+budget:budget;
  try{return await fn();}
  finally{
   this.commandDepth=Math.max(0,this.commandDepth-1);
   if(this.commandDepth===0)this.commandBudget=null;
  }
 }
 recordRawWrite(cursor){
  this.roll();
  const written=cursor?.rowsWritten;
  if(Number.isSafeInteger(written)&&written>0){this.rawRowsWritten+=written;this.dayRawRowsWritten+=written;}
  return cursor;
 }
 roll(){
  const day=utcDay(this.clock());if(day===this.day)return;
  const row=[...this.raw.exec("SELECT v FROM state WHERE k=?",KEY)][0];
  let old;try{old=row?JSON.parse(row.v):null;}catch{throw Error("Infrastructure ledger unreadable");}
  if(row&&(!/^\d{4}-\d{2}-\d{2}$/.test(old?.day)||old.day>day||!Number.isFinite(Date.parse(old.day))||new Date(old.day).toISOString().slice(0,10)!==old.day))throw Error("Infrastructure ledger invalid");
  if(old?.day===day&&(!Number.isSafeInteger(old.reserved)||old.reserved<0))throw Error("Infrastructure ledger invalid");
  this.cost=old?.day===day&&Number.isFinite(old.cost)?Math.max(32,Math.min(old.cost,512)):112;
  this.lastCheckpoint=old?.day===day?old.lastCheckpoint??null:null;
  this.venueCost=old?.day===day&&Number.isFinite(old.venueCost)?Math.max(32,Math.min(old.venueCost,512)):34;
  this.day=day;this.reserved=old?.day===day?old.reserved:0;this.remaining=0;this.rowsWritten=0;this.rawRowsWritten=0;this.dayRowsWritten=old?.day===day&&Number.isSafeInteger(old.dayRowsWritten)&&old.dayRowsWritten>=0?old.dayRowsWritten:0;this.dayRawRowsWritten=old?.day===day&&Number.isSafeInteger(old.dayRawRowsWritten)&&old.dayRawRowsWritten>=0?old.dayRawRowsWritten:0;this.dayRowsRead=old?.day===day&&Number.isSafeInteger(old.dayRowsRead)&&old.dayRowsRead>=0?old.dayRowsRead:0;this.estimatedUnits=0;this.skipped=0;this.cleanups.clear();this.overrun=false;
 }
 take(units,maintenance=false){
  this.roll();const ceiling=maintenance?this.policy.totalLimit:this.coverageLeft!=null?this.coverageCeiling():this.policy.researchLimit;
  // Do not let a research operation draw from the separately reserved alarm capacity.
  if(this.overrun||this.reserved-this.remaining+units>ceiling)throw new BudgetExhausted();
  if(this.remaining<units){
   const amount=Math.min(Math.max(this.policy.lease,units-this.remaining+this.policy.rowCost),ceiling-this.reserved);
   if(amount+this.remaining<units+this.policy.rowCost)throw new BudgetExhausted();
   const reserved=this.reserved+amount;
   // One row plus index headroom for each persistent reservation; only a confirmed idle-boundary checkpoint releases unused in-memory capacity.
   this.raw.exec("INSERT INTO state(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v",KEY,JSON.stringify({day:this.day,reserved,cost:this.cost,venueCost:this.venueCost,lastCheckpoint:this.lastCheckpoint,dayRowsWritten:this.dayRowsWritten,dayRawRowsWritten:this.dayRawRowsWritten,dayRowsRead:this.dayRowsRead}));
   this.reserved=reserved;this.remaining+=amount-this.policy.rowCost;this.estimatedUnits+=this.policy.rowCost;
  }
  this.remaining-=units;
 }
 settle(estimated,actual){
  this.estimatedUnits+=actual;
  const diff=estimated-actual;
  if(diff>=0)this.remaining+=diff;else if(this.remaining>=-diff)this.remaining+=diff;else{this.remaining=0;this.overrun=true;}
 }
 exec(query,...args){
  if(/^\s*SELECT\b/i.test(query)){
   const cursor=this.raw.exec(query,...args);
   // Materialize once, so SQLite has finished counting reads.
   const rows=[...cursor];
   if(Number.isSafeInteger(cursor.rowsRead)){this.rowsRead=(this.rowsRead??0)+cursor.rowsRead;this.dayRowsRead+=cursor.rowsRead;}
   return rows;
  }
  let statement=query,rows=1;
  // All existing DELETE statements are retention cleanup, never a user action. Limit deleted rows per pass.
  const del=/^DELETE FROM ([a-z_]+) WHERE (.+)$/i.exec(query);
  if(del){
   const now=this.clock(),last=this.cleanups.get(query)??-Infinity;if(now-last<this.policy.cleanupInterval){this.skipped++;return [];}
   rows=this.policy.cleanupBatch;statement="DELETE FROM "+del[1]+" WHERE rowid IN (SELECT rowid FROM "+del[1]+" WHERE ("+del[2]+") LIMIT "+rows+")";
  }else if(!/^\s*(?:INSERT|UPDATE)\b/i.test(query))throw Error("Unclassified mutation; infrastructure budget guard");
  const estimate=rows*this.policy.rowCost;
  const maintenance=this.commandBudget!=null;if(maintenance){if(this.commandBudget<estimate)throw new BudgetExhausted();this.commandBudget-=estimate;}
  if(!maintenance&&this.coverageLeft!=null){
   if(estimate>this.coverageLeft)throw new BudgetExhausted();
   this.coverageLeft-=estimate;
  }
  this.take(estimate,maintenance);
  // If SQL throws, reservation remains debited conservatively.
  const cursor=this.raw.exec(statement,...args);
  // These statements have no RETURNING clause; cursor counters are complete.
  const written=cursor.rowsWritten;
  const mult=Number.isFinite(this.policy.rowMultiplier)&&this.policy.rowMultiplier>=1?this.policy.rowMultiplier:2;
  const actual=Number.isSafeInteger(written)&&written>=0?Math.min(Number.MAX_SAFE_INTEGER,mult*written):estimate;
  if(Number.isSafeInteger(written)&&written>=0){this.rowsWritten+=written;this.dayRowsWritten+=written;}
  this.settle(estimate,actual);
  if(del)this.cleanups.set(query,this.clock());
  return cursor;
 }
 checkpoint(start=null){
  this.roll();if(this.overrun||this.remaining<2*this.policy.rowCost)return false;
  // Only call when all asynchronous work is settled. Charge the checkpoint itself. A crash before the
  // commit leaves the larger reservation intact; never recover unused capacity after a restart.
  const reserved=this.reserved-this.remaining+this.policy.rowCost;
  // Aggregate counters for the alarm interval, including concurrent reads.
  // SQL counters exclude the raw lease and checkpoint. The unit delta charges both.
  if(start?.day===this.day&&reserved>=start.spentUnits){
   this.lastCheckpoint={at:new Date(this.clock()).toISOString(),units:reserved-start.spentUnits,
    sqlReads:this.rowsRead==null?null:this.rowsRead-(start.reportedSqlReadsThisInstance??0),
    sqlRowsWritten:this.rowsWritten-start.reportedSqlRowsThisInstance};
  }
  this.raw.exec("INSERT INTO state(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v",KEY,JSON.stringify({day:this.day,reserved,cost:this.cost,venueCost:this.venueCost,lastCheckpoint:this.lastCheckpoint,dayRowsWritten:this.dayRowsWritten,dayRawRowsWritten:this.dayRawRowsWritten,dayRowsRead:this.dayRowsRead}));
  this.reserved=reserved;this.remaining=0;this.estimatedUnits+=this.policy.rowCost;return true;
 }
 // Optional research still stops at 30k. Minimum feed maintenance and
 // Telegram share the remaining reserve, with the last 2k strictly protected.
 coverageCeiling(){return Math.max(this.policy.researchLimit,this.policy.totalLimit-2000);}
 startCoverage(){
  const s=this.status();
  if(this.overrun||this.coverageLeft!=null||this.commandBudget!=null||s.spentUnits+512>this.coverageCeiling())return false;
  this.coverageLeft=480;
  return true;
 }
 pace(){
  const s=this.status(),now=this.clock();
  return coveragePace(nextUtc(now)-now+1000,this.coverageCeiling()-s.spentUnits,this.cost,this.venueCost);
 }
 finishCoverage(start,venueOnly=false){
  this.coverageLeft=null;
  const used=this.status().spentUnits-start;
  // used includes any lease opening. Allow for the alarm and idle checkpoint.
  const key=venueOnly?"venueCost":"cost";
  if(used>=0)this[key]=Math.min(512,Math.max(32,Math.ceil(.6*this[key]+.4*(used+16))));
 }
 canCommand(){const s=this.status();return !this.overrun&&s.spentUnits<this.policy.totalLimit-512;}
 alarm(){this.take(this.policy.rowCost,true);this.estimatedUnits+=this.policy.rowCost;}
 status(){
  this.roll();const used=this.reserved-this.remaining;
  const researchSpent=Math.min(this.policy.researchLimit,used);
  const researchRemaining=Math.max(0,this.policy.researchLimit-used);
  const maintenanceReserve=Math.max(0,this.policy.totalLimit-this.policy.researchLimit);
  const commandAlertHeadroom=Math.max(0,this.policy.totalLimit-used);
  const mult=Number.isFinite(this.policy.rowMultiplier)&&this.policy.rowMultiplier>=1?this.policy.rowMultiplier:2;
  const totalMeasured=this.dayRowsWritten+this.dayRawRowsWritten;
  return {policy:"v6-reserved-write-budget",day:this.day,reservedUnits:this.reserved,spentUnits:used,researchLimit:this.policy.researchLimit,totalLimit:this.policy.totalLimit,coverageLimit:this.coverageCeiling(),rowMultiplier:mult,budgetBreakdown:{researchLimit:this.policy.researchLimit,researchSpent,totalSpent:used,researchRemaining,maintenanceAndCommandReserve:maintenanceReserve,commandAlertHeadroom,strictProtectedReserve:2000},reconciliation:{ledgerUnits:used,guardedSqlRowsWritten:this.dayRowsWritten,rawSqlRowsWritten:this.dayRawRowsWritten,totalMeasuredRowsWritten:totalMeasured,overheadUnits:Math.max(0,used-this.dayRowsWritten*mult),dashboardVerificationRequired:true},estimatedCycleUnits:this.cost,estimatedVenueUnits:this.venueCost,lastCheckpoint:this.lastCheckpoint,daySqlReads:this.dayRowsRead,daySqlRowsWritten:this.dayRowsWritten,dayRawSqlRowsWritten:this.dayRawRowsWritten,reportedSqlReadsThisInstance:this.rowsRead??null,databaseBytes:this.raw.databaseSize??null,reportedSqlRowsThisInstance:this.rowsWritten,estimatedUnitsThisInstance:this.estimatedUnits,skippedCleanupThisInstance:this.skipped,resetAt:new Date(nextUtc(this.clock())).toISOString(),...cadence(used,this.clock(),this.policy),accountQuotaKnown:false,overrun:this.overrun};
 }
 canResearch(){const s=this.status();return !this.overrun&&s.mode!=="recovery-only"&&s.mode!=="paced";}
 // Price the entire alarm, including paced tasks, checkpoint and next alarm.
 // Let an expensive pass earn its cost back before starting another one.
 workDelay(start,elapsed=0){
  const s=this.status(),now=this.clock(),base=this.delay();
  if(!start||start.day!==s.day||s.overrun||!this.canCommand())return base;
  // During recovery, delay() already prices the full/venue rotation.
  // Charging a second full discovery interval here would starve cheap passes.
  if(s.mode==="recovery-only")return base;
  const ceiling=this.policy.researchLimit;
  const available=ceiling-s.spentUnits-512;
  if(available<=0)return base;
  const remaining=nextUtc(now)-now;
  const cost=Math.max(0,s.spentUnits-start.spentUnits)+2*this.policy.rowCost;
  // Cap the gap at the time required to return to the daily trajectory.
  const target=(now%DAY)/DAY*(ceiling-512);
  const deficit=Math.max(0,s.spentUnits+2*this.policy.rowCost-target);
  const earned=Math.ceil(DAY*deficit/(ceiling-512));
  const price=Math.ceil(cost*remaining/available);
  return Math.min(remaining+1000,Math.max(base,Math.min(earned,price)-elapsed));
 }
 delay(){
  const s=this.status(),now=this.clock(),reset=nextUtc(now)-now+1000;
  if(this.overrun||!this.canCommand())return Math.max(1000,reset);
  if(s.mode==="recovery-only"||s.mode==="paced"){
   const coverage=s.spentUnits+512<=this.coverageCeiling();
   const remaining=(coverage?this.coverageCeiling():s.totalLimit)-s.spentUnits;
   // Pace to the UTC boundary rather than spending every lease after a cold start.
   if(coverage)return this.pace().delayMs;
   const interval=reset*32/remaining;
   return Math.min(reset,Math.ceil(Math.max(s.alarmMs,interval)));
  }
  return s.alarmMs;
 }
}
