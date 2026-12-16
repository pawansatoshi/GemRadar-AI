// Recovery controller: observed health and bounded prospective aggregate marks.
// Aggregate token data never substitutes for an exact pool, and never establishes executable profit.
const STAMP=x=>Date.parse(x??""),finite=x=>typeof x==="number"&&Number.isFinite(x);
export const RECOVERY_HORIZONS=[5,15,60,360,1440,10080];
export const AGGREGATE_SOURCE="Jupiter token data; aggregate liquidity";
export const AGGREGATE_LIMIT=96;
export function aggregateMark(raw,mint,now=Date.now()){
 const r=Array.isArray(raw)?raw.find(x=>x?.id===mint):null,t=STAMP(r?.updatedAt);
 if(!r||!finite(t)||t>now||now-t>240000||!finite(r.usdPrice)||r.usdPrice<=0||!finite(r.liquidity)||r.liquidity<0)return null;
 return {at:new Date(t).toISOString(),price:r.usdPrice,liquidity:r.liquidity,source:AGGREGATE_SOURCE};
}
export function advanceAggregate(previous,samples,now=Date.now()){
 const state=structuredClone(previous??{cohorts:[]}),cohorts=state.cohorts.filter(c=>now-STAMP(c.at)<=8*86400000);
 const known=new Set(cohorts.map(c=>c.key));
 // Bounded prospective admission, independent of live ranking; no price-history rewriting.
 const candidates=Object.entries(samples??{}).filter(([k,s])=>k.startsWith("solana:")&&s.market?.source===AGGREGATE_SOURCE&&finite(s.market.price)&&s.market.price>0&&STAMP(s.market.at)<=now&&now-STAMP(s.market.at)<=240000&&!known.has(k)).sort(([a],[b])=>a.localeCompare(b));
 for(const [key,s] of candidates.slice(0,Math.min(8,Math.max(0,AGGREGATE_LIMIT-cohorts.length)))){
  cohorts.push({key,at:new Date(now).toISOString(),baseline:s.market,decision:{eligible:!!(s.qualified||s.liveLead),veto:!!s.critical?.length,scores:s.scores??null},outcomes:{}});
 }
 for(const c of cohorts){
  const m=samples?.[c.key]?.market;
  for(const minutes of RECOVERY_HORIZONS){
   if(c.outcomes[minutes])continue;
   const due=STAMP(c.at)+minutes*60000,tolerance=Math.max(5,Math.min(60,Math.ceil(minutes*.1)))*60000,t=STAMP(m?.at);
   if(now<due)continue;
   if(m?.source===AGGREGATE_SOURCE&&finite(m.price)&&m.price>0&&t>=due&&t<=due+tolerance&&t<=now)c.outcomes[minutes]={state:"observed",at:m.at,returnPct:100*(m.price/c.baseline.price-1),liquidity:finite(m.liquidity)?m.liquidity:null,executionVerified:false};
   else if(now>due+tolerance)c.outcomes[minutes]={state:"missing",at:new Date(now).toISOString(),reason:"No comparable aggregate mark in window"};
  }
 }
 return {cohorts};
}
export function aggregateDue(state,now=Date.now(),limit=30,samples={}){
 const candidates=[];
 for(const c of state?.cohorts??[]){for(const minutes of RECOVERY_HORIZONS){if(c.outcomes[minutes])continue;const due=STAMP(c.at)+minutes*60000,deadline=due+Math.max(5,Math.min(60,Math.ceil(minutes*.1)))*60000;if(due<=now&&now<=deadline){const m=samples[c.key]?.market,t=STAMP(m?.at);if(!(m?.source===AGGREGATE_SOURCE&&finite(m.price)&&m.price>0&&t>=due&&t<=deadline&&t<=now)){candidates.push({key:c.key,deadline});break;}}}}
 return [...new Set(candidates.sort((a,b)=>a.deadline-b.deadline).map(x=>x.key))].slice(0,limit);
}
export function aggregateSummary(state){
 const cohorts=state?.cohorts??[];
 return {tracking:cohorts.length,limit:AGGREGATE_LIMIT,horizons:RECOVERY_HORIZONS.map(minutes=>{const a=cohorts.map(c=>c.outcomes[minutes]).filter(Boolean),observed=a.filter(x=>x.state==="observed");return {minutes,total:a.length,observed:observed.length,missing:a.length-observed.length,coverage:a.length?observed.length/a.length:null};}),scope:"Exact-mint Jupiter aggregate marks only; independent cohort, not pair prices, executable returns or model activation"};
}
export function recoveryReport({providers={},network={},events={},metrics=null,outcomes=[],aggregate=null,previous=null,now=Date.now()}={}){
 const chains=Object.fromEntries(["solana","bsc","ethereum"].map(c=>{const s=network[c],ev=events[c],age=now-STAMP(s?.lastSuccessfulScan??s?.finished??s?.at),ea=now-STAMP(ev?.at);const market=s?.state==="ok"&&age>=0&&age<=240000,event=ev?.state==="ok"&&ea>=0&&ea<=480000;return [c,{marketFeed:market?"observed":s?.state??"pending",eventFeed:event?"observed":ev?.state??"pending",state:market?"observed":event?"discovery-only":"degraded"}];}));
 const limited=Object.entries(providers).filter(([,p])=>p?.http===429||p?.state==="cooldown").map(([k])=>k);
 const totals=outcomes.reduce((a,x)=>({total:a.total+(x.total??0),observed:a.observed+(x.observed??0)}),{total:0,observed:0});
 const state=Object.values(chains).every(x=>x.state==="observed")&&!limited.length?"observed":"degraded";
 return {at:new Date(now).toISOString(),state,changedAt:previous?.state===state?previous.changedAt:new Date(now).toISOString(),chains,limited,transport:metrics,exactOutcomeCoverage:totals.total?totals.observed/totals.total:null,aggregate,actions:["Respect provider cooldown and local quota","Prioritize due evidence windows; preserve source identity","Keep unsupported predictions in shadow mode"],scope:"Operational observation, not complete provider coverage or uptime guarantee"};
}
