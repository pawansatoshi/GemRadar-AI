// Shared market observation reuse. Never cache security verdicts or manufacture fresh timestamps.
const chains=new Set(["solana","bsc","ethereum"]);
function request(url){
 const u=new URL(url),m=u.pathname.match(/^\/tokens\/v1\/([^/]+)\/([^/]+)$/);
 if(u.hostname!=="api.dexscreener.com"||u.protocol!=="https:"||u.search||!m||!chains.has(m[1]))return null;
 const chain=m[1],norm=x=>chain==="solana"?x:String(x).toLowerCase();
 const tokens=[...new Set(m[2].split(",").map(norm))];
 if(!tokens.length||tokens.length>30||tokens.some(x=>!(chain==="solana"?/^[1-9A-HJ-NP-Za-km-z]{32,44}$/:/^0x[0-9a-f]{40}$/).test(x)))return null;
 return {chain,tokens,norm};
}
export class MarketCache{
 constructor({ttl=45000,max=24}={}){this.ttl=ttl;this.max=max;this.batches=[];}
 read(url,now=Date.now()){
  const q=request(url);if(!q)return null;
  this.batches=this.batches.filter(b=>now>=b.time&&now-b.time<=this.ttl);
  const b=this.batches.find(b=>b.chain===q.chain&&q.tokens.every(t=>b.tokens.includes(t)));
  if(!b)return null;
  return {...b.result,data:b.result.data.filter(p=>p?.chainId===q.chain&&q.tokens.includes(q.norm(p.baseToken?.address))),cacheHit:true};
 }
 write(url,result,now=Date.now()){
  const q=request(url),time=Date.parse(result?.at??"");
  if(!q||!result?.ok||!Array.isArray(result.data)||!Number.isFinite(time)||time>now||now-time>this.ttl)return;
  this.batches.unshift({chain:q.chain,tokens:q.tokens,time,result:{...result,data:structuredClone(result.data)}});this.batches.length=Math.min(this.batches.length,this.max);
 }
}
export function requestMetrics(old,key,result,dispatched,now=Date.now()){
 const hour=Math.floor(now/3600000),m=old?.hour===hour?structuredClone(old):{hour,requests:0,cacheHits:0,rateLimits:0,deferred:0,paths:{}};
 const p=m.paths[key]??{requests:0,cacheHits:0,rateLimits:0,deferred:0};
 for(const row of [m,p]){if(dispatched)row.requests++;if(result.cacheHit)row.cacheHits++;if(dispatched&&result.http===429)row.rateLimits++;if(!dispatched&&!result.cacheHit)row.deferred++;}
 m.paths[key]=p;return m;
}
// Experimental research: compare fixed score policies on the same prospective cohort.
// No future outcomes enter the original score. Missing results remain missing.
export function disagreementAudit(rows,minutes=60,{costPct=2,minSamples=30}={}){
 const eligible=rows.filter(r=>r.minutes===minutes&&Number.isFinite(Date.parse(r.baselineAt))&&r.baseline?.market&&!(r.baseline.critical?.length)&&r.baseline.scores);
 const ordered=eligible.sort((a,b)=>Date.parse(a.baselineAt)-Date.parse(b.baselineAt));
 const boundary=Date.parse(ordered[Math.floor(ordered.length*.7)]?.baselineAt??"");
 const test=ordered.filter(r=>Date.parse(r.baselineAt)>=boundary);
 const policies={existing:r=>r.baseline.qualified===true||r.baseline.liveLead===true, balanced:r=>{const s=r.baseline.scores;return ["security","growth","entry","confidence"].every(k=>Number.isFinite(s[k])&&s[k]>=60);}};
 const report=Object.fromEntries(Object.entries(policies).map(([name,accept])=>{
  const selected=test.filter(accept),observed=selected.filter(r=>r.outcome?.status==="observed"&&Number.isFinite(r.outcome.returnPct)&&Date.parse(r.outcome.at)>Date.parse(r.baselineAt));
  const net=observed.map(r=>((1+r.outcome.returnPct/100)*(1-costPct/100)-1)*100);
  return [name,{selected:selected.length,observed:net.length,missing:selected.length-net.length,meanCostAdjustedPct:net.length?net.reduce((a,b)=>a+b,0)/net.length:null,positive:net.filter(x=>x>0).length}];
 }));
 return {policy:"prospective-disagreement-audit-v1",minutes,holdout:test.length,boundary:Number.isFinite(boundary)?new Date(boundary).toISOString():null,disagreements:test.filter(r=>policies.existing(r)!==policies.balanced(r)).length,report,ready:Object.values(report).every(r=>r.observed>=minSamples),mode:"shadow only; fixed hypothetical cost, not executable returns; no automatic model promotion"};
}

// Conservative internal budgets, not claims about provider quotas.
const HOST_BUDGETS={"api.dexscreener.com":{cap:12,reserve:4},"api.geckoterminal.com":{cap:5,reserve:3},"api.jup.ag":{cap:8,reserve:2},"api.honeypot.is":{cap:5,reserve:1},"bopenapi.bgwapi.io":{cap:6,reserve:1},"api.gopluslabs.io":{cap:10,reserve:2}};
export function requestClass(key){
 if(/^(dex-profiles|dex-market-|gecko-|jupiter-recent)/.test(key))return "discovery";
 if(/^(honeypot-|goplus-|jupiter-audit|jupiter-quote)/.test(key))return "risk";
 if(/^alpha-history-/.test(key))return "history";
 return "research";
}
export function admitRequest(old,host,key,now=Date.now()){
 const cfg=HOST_BUDGETS[host],kind=requestClass(key);
 if(!cfg)return {allowed:true,state:old??null,kind};
 // Sliding 60-second window, durable across worker restarts. Failures consume capacity.
 const events=(Array.isArray(old?.events)?old.events:[]).filter(e=>Number.isFinite(e.at)&&e.at<=now&&now-e.at<60000);
 const nonDiscovery=events.filter(e=>e.kind!=="discovery").length;
 const allowed=events.length<cfg.cap&&(kind==="discovery"||nonDiscovery<cfg.cap-cfg.reserve);
 return {allowed,kind,state:{events:allowed?[...events,{at:now,kind}]:events},reason:allowed?null:"local discovery-reserved request budget",retryAt:allowed?null:Math.min(...events.map(e=>e.at))+60000};
}
const num=x=>typeof x==="number"&&Number.isFinite(x)?x:null;
export function informationPriority(e,now=Date.now()){
 const time=Date.parse(e?.lastSuccessfulRefresh??e?.liveMarket?.checkedAt??e?.market?.checkedAt??"");
 const age=Number.isFinite(time)&&time<=now?Math.min(30,(now-time)/60000):30;
 const claimCount=e?.publicSocial?.links?.length??e?.metadataClaims?.links?.length??0;
 const market=e?.liveMarket??e?.market??{};
 const hasPrice=num(market.priceUsd)>0,hasLiquidity=num(market.liquidityUsd)>0;
 // Heuristic information gain proxy: not a learned probability or return estimate.
 return Math.min(100,age+Math.min(3,claimCount)*10+(hasPrice?10:0)+(hasLiquidity?10:0)+(e?.sellability?.state==="unknown"?10:0));
}
export const DECISION_VERSION="odl-fixed-v2";
export function birthFingerprint(s,at){
 const m=s?.market,activity=s?.activity,stamp=Date.parse(at),observed=Date.parse(m?.at??"");
 if(!Number.isFinite(stamp))return null;
 const marketValid=Number.isFinite(observed)&&observed<=stamp&&stamp-observed<=240000;
 const age=num(s?.tokenAgeMinutes),poolAge=num(s?.poolAgeMinutes);
 return {version:"obf-v1",at,marketAt:marketValid?m.at:null,tokenAgeMinutes:age,poolAgeMinutes:poolAge,
  features:{security:num(s?.scores?.security),growth:num(s?.scores?.growth),entry:num(s?.scores?.entry),confidence:num(s?.scores?.confidence),liquidity:marketValid?num(m.liquidity):null,valuation:marketValid?num(m.valuation):null,change5m:marketValid?num(m.change5m):null,distinctBuyers:Date.parse(activity?.checkedAt??"")<=stamp&&stamp-Date.parse(activity.checkedAt)<=300000?num(activity.distinctBuyers):null},
  scope:"first recorded research snapshot; not necessarily token birth; missing is null"};
}
export function freezeDecision(s,at){
 const f=birthFingerprint(s,at),veto=!!s?.critical?.length;
 const existing=!veto&&!!f?.marketAt&&(s.qualified===true||s.liveLead===true);
 const balanced=!veto&&!!f?.marketAt&&["security","growth","entry","confidence"].every(k=>Number.isFinite(s?.scores?.[k])&&s.scores[k]>=60);
 return {version:DECISION_VERSION,at,veto,existing,balanced,fingerprint:f};
}
// Fit a deliberately simple, smoothed baseline probability in shadow mode.
// Training outcomes must have been known strictly before the holdout starts.
export function shadowCalibration(rows,minutes=60,{minTrain=100,minTest=30,thresholdPct=10}={}){
 const eligible=rows.filter(r=>r.minutes===minutes&&r.baseline?.decision?.version===DECISION_VERSION&&!r.baseline.decision.veto&&r.baseline.decision.fingerprint?.marketAt&&Number.isFinite(Date.parse(r.baselineAt))).sort((a,b)=>Date.parse(a.baselineAt)-Date.parse(b.baselineAt));
 const boundary=Date.parse(eligible[Math.floor(eligible.length*.7)]?.baselineAt??"");
 const label=r=>r.outcome?.status==="observed"&&num(r.outcome.returnPct)!==null&&Date.parse(r.outcome.at)>=Date.parse(r.baselineAt)+minutes*60000?Number(r.outcome.returnPct>=thresholdPct):null;
 const train=eligible.filter(r=>Date.parse(r.baselineAt)<boundary&&Date.parse(r.outcome?.at??"")<boundary&&label(r)!==null);
 const test=eligible.filter(r=>Date.parse(r.baselineAt)>=boundary),observed=test.filter(r=>label(r)!==null);
 const ready=train.length>=minTrain&&observed.length>=minTest&&observed.length/test.length>=.8;
 const groups=[false,true].map(v=>{const a=train.filter(r=>r.baseline.decision.balanced===v);return {balanced:v,n:a.length,p:a.length>=20?(1+a.reduce((sum,r)=>sum+label(r),0))/(a.length+2):null};});
 const comparable=observed.filter(r=>groups.find(g=>g.balanced===r.baseline.decision.balanced)?.p!==null);
 const p0=train.length?(1+train.reduce((sum,r)=>sum+label(r),0))/(train.length+2):null;
 const brier=p=>comparable.length?comparable.reduce((sum,r)=>sum+(p(r)-label(r))**2,0)/comparable.length:null;
 return {version:"shadow-calibration-v1",minutes,thresholdPct,train:train.length,holdout:test.length,observed:observed.length,comparable:comparable.length,groups,ready:ready&&comparable.length>=minTest,brier:brier(r=>groups.find(g=>g.balanced===r.baseline.decision.balanced).p),baselineBrier:brier(()=>p0),activated:false,scope:"observed mark outcomes only; no execution or investment recommendation"};
}

// Immutable decisions only. No retrospective policy assignment for legacy rows.
export function frozenDisagreementReport(rows,minutes=60,{costPct=2}={}){
 const selected=rows.filter(r=>r.minutes===minutes&&r.baseline?.decision?.version===DECISION_VERSION&&Number.isFinite(Date.parse(r.baselineAt)));
 const groups={both:[],existingOnly:[],challengerOnly:[],neither:[],veto:[]};
 for(const r of selected){const d=r.baseline.decision;const group=d.veto?"veto":d.existing?(d.balanced?"both":"existingOnly"):(d.balanced?"challengerOnly":"neither");groups[group].push(r);}
 const report=Object.fromEntries(Object.entries(groups).map(([k,rs])=>{
  const net=rs.filter(r=>r.outcome?.status==="observed"&&num(r.outcome.returnPct)!==null&&Date.parse(r.outcome.at)>=Date.parse(r.baselineAt)+minutes*60000).map(r=>((1+r.outcome.returnPct/100)*(1-costPct/100)-1)*100);
  return [k,{total:rs.length,observed:net.length,missing:rs.length-net.length,positive:net.filter(x=>x>0).length,negative:net.filter(x=>x<0).length,mean:net.length?net.reduce((s,x)=>s+x,0)/net.length:null}];
 }));
 return {version:DECISION_VERSION,minutes,cohort:selected.length,report,scope:"immutable decisions; hypothetical cost-adjusted marks, not executable trades; veto never overridden"};
}
