// GemRadar infrastructure budget. A reservation is persisted BEFORE any metered mutation.
// This guards one Radar object, not the entire Cloudflare account. The provider is authoritative.
export const INFRA_POLICY = Object.freeze({ researchLimit:30000, totalLimit:40000, lease:128, rowCost:8, cleanupBatch:32, cleanupInterval:300000 });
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
export class InfraBudget {
 constructor(sql,{clock=Date.now,policy=INFRA_POLICY}={}){this.raw=sql;this.clock=clock;this.policy=policy;this.day=null;this.remaining=0;this.reserved=0;this.rowsWritten=0;this.estimatedUnits=0;this.skipped=0;this.cleanups=new Map();this.overrun=false;}
 roll(){
  const day=utcDay(this.clock());if(day===this.day)return;
  const row=[...this.raw.exec("SELECT v FROM state WHERE k=?",KEY)][0];
  let old;try{old=row?JSON.parse(row.v):null;}catch{throw Error("Infrastructure ledger unreadable");}
  if(row&&(!/^\d{4}-\d{2}-\d{2}$/.test(old?.day)||old.day>day||!Number.isFinite(Date.parse(old.day))||new Date(old.day).toISOString().slice(0,10)!==old.day))throw Error("Infrastructure ledger invalid");
  if(old?.day===day&&(!Number.isSafeInteger(old.reserved)||old.reserved<0))throw Error("Infrastructure ledger invalid");
  this.day=day;this.reserved=old?.day===day?old.reserved:0;this.remaining=0;this.rowsWritten=0;this.estimatedUnits=0;this.skipped=0;this.cleanups.clear();this.overrun=false;
 }
 take(units,maintenance=false){
  this.roll();const ceiling=maintenance?this.policy.totalLimit:this.policy.researchLimit;
  // Do not let a research operation draw from the separately reserved alarm capacity.
  if(this.overrun||this.reserved-this.remaining+units>ceiling)throw new BudgetExhausted();
  if(this.remaining<units){
   const amount=Math.min(Math.max(this.policy.lease,units-this.remaining+this.policy.rowCost),ceiling-this.reserved);
   if(amount+this.remaining<units+this.policy.rowCost)throw new BudgetExhausted();
   const reserved=this.reserved+amount;
   // One row plus index headroom for each persistent reservation; only a confirmed idle-boundary checkpoint releases unused in-memory capacity.
   this.raw.exec("INSERT INTO state(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v",KEY,JSON.stringify({day:this.day,reserved}));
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
  if(/^\s*SELECT\b/i.test(query))return this.raw.exec(query,...args);
  let statement=query,rows=1;
  // All existing DELETE statements are retention cleanup, never a user action. Limit deleted rows per pass.
  const del=/^DELETE FROM ([a-z_]+) WHERE (.+)$/i.exec(query);
  if(del){
   const now=this.clock(),last=this.cleanups.get(query)??-Infinity;if(now-last<this.policy.cleanupInterval){this.skipped++;return [];}
   rows=this.policy.cleanupBatch;statement="DELETE FROM "+del[1]+" WHERE rowid IN (SELECT rowid FROM "+del[1]+" WHERE ("+del[2]+") LIMIT "+rows+")";
  }else if(!/^\s*(?:INSERT|UPDATE)\b/i.test(query))throw Error("Unclassified mutation; infrastructure budget guard");
  const estimate=rows*this.policy.rowCost;
  const maintenance=this.commandBudget!=null;if(maintenance){if(this.commandBudget<estimate)throw new BudgetExhausted();this.commandBudget-=estimate;}
  this.take(estimate,maintenance);
  // If SQL throws, reservation remains debited conservatively.
  const cursor=this.raw.exec(statement,...args);
  // These statements have no RETURNING clause; cursor counters are complete.
  const written=cursor.rowsWritten;
  const actual=Number.isSafeInteger(written)&&written>=0?Math.min(Number.MAX_SAFE_INTEGER,2*written):estimate;
  if(Number.isSafeInteger(written)&&written>=0)this.rowsWritten+=written;
  this.settle(estimate,actual);
  if(del)this.cleanups.set(query,this.clock());
  return cursor;
 }
 checkpoint(){
  this.roll();if(this.overrun||this.remaining<2*this.policy.rowCost)return false;
  // Only call when all asynchronous work is settled. Charge the checkpoint itself. A crash before the
  // commit leaves the larger reservation intact; never recover unused capacity after a restart.
  const reserved=this.reserved-this.remaining+this.policy.rowCost;
  this.raw.exec("INSERT INTO state(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v",KEY,JSON.stringify({day:this.day,reserved}));
  this.reserved=reserved;this.remaining=0;this.estimatedUnits+=this.policy.rowCost;return true;
 }
 canCommand(){const s=this.status();return !this.overrun&&s.spentUnits<this.policy.totalLimit-512;}
 alarm(){this.take(this.policy.rowCost,true);this.estimatedUnits+=this.policy.rowCost;}
 status(){
  this.roll();const used=this.reserved-this.remaining;
  return {policy:"v6-reserved-write-budget",day:this.day,reservedUnits:this.reserved,spentUnits:used,researchLimit:this.policy.researchLimit,totalLimit:this.policy.totalLimit,reportedSqlRowsThisInstance:this.rowsWritten,estimatedUnitsThisInstance:this.estimatedUnits,skippedCleanupThisInstance:this.skipped,resetAt:new Date(nextUtc(this.clock())).toISOString(),...cadence(used,this.clock(),this.policy),accountQuotaKnown:false,overrun:this.overrun};
 }
 canResearch(){const s=this.status();return !this.overrun&&s.mode!=="recovery-only"&&s.mode!=="paced";}
 delay(){const s=this.status();return s.mode==="recovery-only"||this.overrun?Math.max(1000,Math.min(this.canCommand()?300000:Infinity,nextUtc(this.clock())-this.clock()+1000)):s.alarmMs;}
}
