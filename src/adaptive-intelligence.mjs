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
