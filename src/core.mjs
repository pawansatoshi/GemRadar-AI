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
export function views(rows,now){
 const live=rows.filter(x=>x.qualified&&x.decision?.state==="eligible"&&x.decision.expires>now);
 const gems=live.filter(x=>now-Date.parse(x.createdAt)>=0&&now-Date.parse(x.createdAt)<=3600000);
 const momentum=live.filter(x=>x.acceleration>0&&x.alpha.market.change5m>0)
  .sort((a,b)=>b.acceleration-a.acceleration||a.rank-b.rank)
  .map((x,i)=>({...x,rank:i+1,momentumPct:x.alpha.market.change5m}));
 return {policy,reason:"STRICT_SUBSETS",source:"competitive",live,gems,momentum};
}
export const skills=Object.freeze(Object.fromEntries([
 [evaluate,"frozen decisions and outcomes","strata",3600000,0],[plan,"due queues + ledger","batch",60000,2],[assess,"strict audit + venue","decision",180000,0],
 [summarize,"candidate decisions","distribution",180000,0],[views,"verified ranks","shortlists",180000,0]
].map(([run,input,output,freshMs,requests])=>[run.name,Object.freeze({run,policy,input,output,evidence:input,freshMs,requests,timeoutMs:requests?16000:100,confidence:"rule-based",failure:"abstain"})])));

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
