// Pure, bounded skills. Network effects stay in Radar's provider coordinator.
export const policy="7.1.0";
const chains=["solana","bsc","ethereum"];
export function plan({now,cursor,due,dex,jupiter,budget,paused=false}){
 const headroom=budget.researchLimit-budget.spentUnits;
 const limit=Math.min(budget.mode==="normal"?18:8,Math.floor((headroom-256)/16));
 const stop=reason=>({policy,reason,source:"infra",requests:0,limit:0});
 if(paused||budget.overrun||!Number.isFinite(limit)||limit<1||["paced","recovery-only"].includes(budget.mode))return stop("DEFER");
 for(let i=0;i<3;i++){
  const index=(cursor+i)%3,chain=chains[index];
  if(!dex&&!(chain==="solana"&&jupiter))continue;
  if(!due(chain))continue;
  return {policy,id:[policy,chain,Math.floor(now/60000)].join("/"),chain,next:(index+1)%3,
   limit,requests:chain==="solana"&&dex&&jupiter?2:1,deadline:now+16000,
   source:dex?"DEX Screener":"Jupiter aggregate",reason:"DUE_ROTATION"};
 }
 return stop("NO_READY_QUEUE");
}
export function assess({base,market:m,critical,eligible,now,token}){
 const source=m?.source??"unknown",at=m?.at??null;
 const result=(state,reason,next,expires=null)=>({policy,state,source,at,reason,next,expires,kol:"No verified KOL evidence"});
 if(critical.length)return result("rejected","RISK_VETO","Recheck "+critical[0]);
 if(!token.holders?.complete||!Number.isFinite(base.top10OwnerPct))return result("watch","HOLDERS_UNKNOWN","Verify holder and creator distribution");
 if(base.socialConflicts?.length)return result("watch","CONFLICT","Verify project links independently");
 const other=token.aggregateObservation;
 if(other&&other.source!==source&&Number.isFinite(other.priceUsd)&&other.priceUsd>0&&
    Date.parse(other.checkedAt)<=now&&Math.abs(Date.parse(other.checkedAt)-Date.parse(at))<=60000&&
    Math.abs(m.price/other.priceUsd-1)>0.25)return result("watch","PRICE_CONFLICT","Recheck the exact pool against the aggregate");
 const stamps=[at,base.checkedAt,base.priceAt,base.sellCheckedAt];
 if(token.network)stamps.push(token.network==="solana"?token.jupiterAudit?.checkedAt:token.evmContractAudit?.checkedAt);
 const expires=Math.min(...stamps.map(x=>Date.parse(x)+180000));
 if(!m?.venue||/aggregate|unknown|provisional/i.test(source)||!(m.price>0&&Number.isFinite(m.price)&&Number.isFinite(m.liquidity)&&m.liquidity>0)||
    !(expires>now&&expires<=now+180000)||stamps.some(x=>Date.parse(x)>now))return result("watch","EXACT_REFRESH","Refresh exact venue and risk observations");
 if(!eligible||!base.qualified)return result("watch","STRICT_GATES",base.reasons[0]??"Recheck score thresholds");
 return result("eligible","STRICT_PASS","Recheck before evidence expires",expires);
}
export function summarize(rows){
 const groups={};
 for(const chain of chains){
  const cohort=rows.filter(x=>x.network===chain),values=cohort.map(x=>x.liquidityUsd).filter(x=>Number.isFinite(x)&&x>0).sort((a,b)=>a-b);
  const mid=values.length>>1,median=values.length?(values[mid]+values[(values.length-1)>>1])/2:null;
  const reasons={};
  for(const x of cohort)reasons[x.decision.reason]=(reasons[x.decision.reason]??0)+1;
  groups[chain]={n:cohort.length,median,missing:cohort.length-values.length,reasons};
 }
 return {policy,source:"registry",reason:"DESCRIPTIVE_ONLY",groups};
}
export function views(rows,now,momentumPool=rows){
 const live=rows.filter(x=>x.qualified&&x.decision?.state==="eligible"&&x.decision.expires>now);
 // Gems stay reviewed-only. Momentum uses the risk-cleared autonomous pool
 // when supplied, so observed acceleration is not hidden behind manual review.
 const gems=live.filter(x=>now-Date.parse(x.createdAt)>=0&&now-Date.parse(x.createdAt)<=3600000);
 const pool=(Array.isArray(momentumPool)?momentumPool:rows).filter(x=>x.autonomousQualified!==false&&!x.isPoolContract);
 const momentum=pool.filter(x=>x.acceleration>0&&x.alpha?.market?.change5m>0)
  .sort((a,b)=>b.acceleration-a.acceleration||a.rank-b.rank)
  .map((x,i)=>({...x,rank:i+1,momentumPct:x.alpha.market.change5m}));
 return {policy,reason:"STRICT_SUBSETS",source:"competitive",live,gems,momentum};
}
export const skills=Object.freeze(Object.fromEntries([
 [evaluate,"frozen decisions and outcomes","strata",3600000,0],[plan,"due queues + ledger","batch",60000,2],[assess,"strict audit + venue","decision",180000,0],
 [summarize,"candidate decisions","distribution",180000,0],[views,"verified ranks","shortlists",180000,0]
].map(([run,input,output,freshMs,requests])=>[run.name,Object.freeze({run,policy,input,output,evidence:input,freshMs,requests,timeoutMs:requests?16000:100,confidence:"rule-based",failure:"abstain"})])));

export const capabilities=Object.freeze([
 {id:"plan",module:"core",version:policy,input:"due queues + ledger",output:"batch",freshMs:60000,maxRequests:2,promotion:"read-only",failure:"abstain"},
 {id:"assess",module:"core",version:policy,input:"strict audit + venue",output:"decision",freshMs:180000,maxRequests:0,promotion:"read-only",failure:"abstain"},
 {id:"summarize",module:"core",version:policy,input:"candidate decisions",output:"distribution",freshMs:180000,maxRequests:0,promotion:"read-only",failure:"abstain"},
 {id:"views",module:"core",version:policy,input:"verified ranks",output:"shortlists",freshMs:180000,maxRequests:0,promotion:"read-only",failure:"abstain"},
 {id:"evaluate",module:"core",version:policy,input:"frozen decisions and outcomes",output:"strata",freshMs:3600000,maxRequests:0,promotion:"shadow-only",failure:"abstain"},
 {id:"disagreementAudit",module:"adaptive-intelligence",version:"prospective-disagreement-audit-v1",input:"chronological holdout outcomes",output:"policy disagreement report",freshMs:3600000,maxRequests:0,promotion:"shadow-only",failure:"abstain"},
 {id:"shadowCalibration",module:"adaptive-intelligence",version:"shadow-calibration-v1",input:"purged training and holdout outcomes",output:"calibrated brier comparison",freshMs:3600000,maxRequests:0,promotion:"shadow-only",failure:"abstain"},
 {id:"driftAudit",module:"core",version:"drift-audit-v1",input:"chronological observed outcome windows",output:"longitudinal drift report",freshMs:3600000,maxRequests:0,promotion:"shadow-only",failure:"abstain"},
 {id:"paperSummary",module:"paper-research",version:"paper-v1",input:"ordered delayed entry/exit observations",output:"hypothetical cost-adjusted simulation",freshMs:3600000,maxRequests:0,promotion:"shadow-only",failure:"abstain"},
 {id:"freshnessCostReport",module:"maintenance",version:policy,input:"maintenance decisions and infra ledger",output:"freshness vs cost telemetry",freshMs:180000,maxRequests:0,promotion:"read-only",failure:"abstain"},
 {id:"promotionGate",module:"core",version:"promotion-gate-v1",input:"calibration, drift, disagreement, paper, infra",output:"manual review readiness",freshMs:3600000,maxRequests:0,promotion:"shadow-only",failure:"abstain"}
]);

export function auditCapabilities(now=Date.now()){
 const list=capabilities.map(c=>({...c,compliant:Boolean(c.version&&c.failure==="abstain"&&Number.isSafeInteger(c.maxRequests)&&c.maxRequests>=0&&Number.isFinite(c.freshMs)&&c.freshMs>0&&["read-only","shadow-only"].includes(c.promotion))}));
 return {version:"capability-audit-v1",policy,at:new Date(now).toISOString(),total:list.length,compliant:list.filter(c=>c.compliant).length,allFailClosed:list.every(c=>c.compliant),capabilities:list};
}

// Descriptive uncertainty conditional on comparable follow-up. Never a promotion trigger.
export function interval(wins,n){
 if(!n)return null;
 const p=wins/n,z=1.96,d=1+z*z/n,c=(p+z*z/(2*n))/d;
 const spread=z*Math.sqrt((p*(1-p)+z*z/(4*n))/n)/d;
 return [Math.max(0,c-spread),Math.min(1,c+spread)];
}
export function evaluate(rows,minutes){
 const groups=new Map();
 for(const r of rows.slice(0,2500)){
  const b=r.baseline,chain=r.key.split(":")[0];
  if(r.minutes!==minutes||!chains.includes(chain)||b.gate?.policy!==policy||!b.market?.venue)continue;
  const age=b.tokenAgeMinutes,stage=!Number.isFinite(age)?"unknown":age<=60?"first-hour":"later";
  const key=chain+"/"+stage;
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(r);
 }
 const strata=[];
 for(const [key,cohort] of groups){
  for(const model of ["strict","balanced","all-observed"]){
   const selected=cohort.filter(({baseline:b})=>model==="all-observed"||
    (!b.decision.veto&&b.gate.state==="eligible"&&(model==="strict"||b.decision.balanced)));
   const outcomes=selected.filter(r=>r.outcome.status==="observed"&&Number.isFinite(r.outcome.returnPct)&&
    Date.parse(r.outcome.at)>=Date.parse(r.baselineAt)+minutes*60000);
   const wins=outcomes.filter(r=>r.outcome.returnPct>2).length;
   strata.push({key,model,total:selected.length,missing:selected.length-outcomes.length,wins,interval95:interval(wins,outcomes.length)});
  }
 }
 return {policy,minutes,source:"alpha_outcomes",reason:"SHADOW_ONLY",strata,costPct:2};
}

export function driftAudit(rows,minutes=60,{minWindowSamples=20,maxWinRateShift=0.2,maxMissingShift=0.25}={}){
 const ordered=(rows??[]).filter(r=>r.minutes===minutes&&Number.isFinite(Date.parse(r.baselineAt))&&r.baseline?.market?.venue&&!r.baseline?.decision?.veto)
  .sort((a,b)=>Date.parse(a.baselineAt)-Date.parse(b.baselineAt));
 const mid=Math.floor(ordered.length/2);
 const summarizeWindow=window=>{
  const total=window.length;
  const observed=window.filter(r=>r.outcome?.status==="observed"&&Number.isFinite(r.outcome.returnPct)&&Date.parse(r.outcome.at)>=Date.parse(r.baselineAt)+minutes*60000);
  const wins=observed.filter(r=>r.outcome.returnPct>2).length;
  const missingRate=total?(total-observed.length)/total:null;
  const winRate=observed.length?wins/observed.length:null;
  const returns=observed.map(r=>r.outcome.returnPct);
  const meanReturnPct=returns.length?returns.reduce((a,b)=>a+b,0)/returns.length:null;
  return {total,observed:observed.length,missing:total-observed.length,missingRate,wins,winRate,meanReturnPct};
 };
 const early=summarizeWindow(ordered.slice(0,mid)),recent=summarizeWindow(ordered.slice(mid));
 const ready=early.observed>=minWindowSamples&&recent.observed>=minWindowSamples;
 if(!ready){
  return {version:"drift-audit-v1",minutes,ready:false,status:"insufficient-evidence",driftAlert:null,winRateShift:null,missingRateShift:null,early,recent,scope:"Longitudinal holdout drift check; abstains below minimum sample gate"};
 }
 const winRateShift=recent.winRate-early.winRate;
 const missingRateShift=recent.missingRate-early.missingRate;
 const driftAlert=Math.abs(winRateShift)>maxWinRateShift||Math.abs(missingRateShift)>maxMissingShift;
 return {version:"drift-audit-v1",minutes,ready:true,status:driftAlert?"drift-detected":"stable",driftAlert,winRateShift,missingRateShift,early,recent,scope:"Sequential chronological windows; descriptive stability check only, never auto-promotes"};
}

export function resourceBenchmark(decisions=[],infra=null,discovery={}){
 const list=Array.isArray(decisions)?decisions:[];
 const units=list.map(d=>d?.deltaUnits).filter(x=>typeof x==="number"&&Number.isFinite(x)&&x>=0);
 const avgUnitsPerPass=units.length?units.reduce((a,b)=>a+b,0)/units.length:infra?.lastCheckpoint?.units??null;
 const chainLatencies=Object.fromEntries(chains.map(c=>{
  const st=discovery?.[c]?.stats;
  return [c,{measured:st?.measured??0,p50Ms:st?.measured>0&&Number.isFinite(st.p50Ms)?st.p50Ms:null,p95Ms:st?.measured>0&&Number.isFinite(st.p95Ms)?st.p95Ms:null}];
 }));
 const researchHeadroom=infra&&Number.isFinite(infra.researchLimit)&&Number.isFinite(infra.spentUnits)?Math.max(0,infra.researchLimit-infra.spentUnits):null;
 return {version:"resource-benchmark-v1",policy,passes:list.length,avgUnitsPerPass,researchHeadroom,overrun:infra?.overrun??null,mode:infra?.mode??null,chainLatencies,scope:"Measured discovery latencies and write-unit overhead; missing metrics remain null"};
}

export function promotionGate({calibration=null,drift=null,disagreement=null,paper=null,benchmark=null}={}){
 const blockingGates=[];
 if(!calibration?.ready)blockingGates.push("Shadow calibration holdout sample gate unmet");
 else if(!(Number.isFinite(calibration.brier)&&Number.isFinite(calibration.baselineBrier)&&calibration.brier<calibration.baselineBrier))blockingGates.push("Shadow calibration Brier does not beat baseline");
 if(!drift?.ready)blockingGates.push("Longitudinal drift validation sample gate unmet");
 else if(drift.driftAlert)blockingGates.push("Longitudinal drift detected across chronological windows");
 if(!disagreement?.ready)blockingGates.push("Prospective disagreement holdout gate unmet");
 else if(!(Number.isFinite(disagreement.report?.balanced?.meanCostAdjustedPct)&&Number.isFinite(disagreement.report?.existing?.meanCostAdjustedPct)&&disagreement.report.balanced.meanCostAdjustedPct>disagreement.report.existing.meanCostAdjustedPct))blockingGates.push("Challenger policy does not beat existing cost-adjusted holdout");
 if(!(Number.isFinite(paper?.simulated)&&paper.simulated>=30&&Number.isFinite(paper?.meanReturnPct)&&paper.meanReturnPct>0))blockingGates.push("Delayed paper simulation sample or net return gate unmet");
 if(benchmark?.overrun===true)blockingGates.push("Infrastructure write budget overrun active");
 const eligible=blockingGates.length===0;
 return {version:"promotion-gate-v1",policy,eligible,status:eligible?"REVIEW_READY":"ABSTAIN",autoPromote:false,requiresManualReview:true,blockingGates,scope:"Fail-closed human review gate; never auto-promotes shadow models or relaxes risk thresholds"};
}

