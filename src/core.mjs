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
 const expires=Math.min(...[at,base.checkedAt,base.priceAt,base.sellCheckedAt].map(x=>Date.parse(x)+180000));
 if(!m?.venue||/aggregate|unknown/i.test(source)||!(m.price>0&&Number.isFinite(m.price)&&Number.isFinite(m.liquidity)&&m.liquidity>0)||
    !(expires>now&&expires<=now+180000)||Date.parse(at)>now)return result("watch","EXACT_REFRESH","Refresh exact venue and risk observations");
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
 [plan,"due queues + ledger","batch",60000,2],[assess,"strict audit + venue","decision",180000,0],
 [summarize,"candidate decisions","distribution",180000,0],[views,"verified ranks","shortlists",180000,0]
].map(([run,input,output,freshMs,requests])=>[run.name,Object.freeze({run,policy,input,output,evidence:input,freshMs,requests,timeoutMs:requests?16000:100,confidence:"rule-based",failure:"abstain"})])));
