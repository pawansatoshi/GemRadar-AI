import test from "node:test";
import assert from "node:assert/strict";
import {MarketCache,requestMetrics,disagreementAudit} from "../src/adaptive-intelligence.mjs";
const now=Date.parse("2026-12-16T12:00:00Z"),a="0x"+"a".repeat(40),b="0x"+"b".repeat(40);
const url=(chain,...mints)=>"https://api.dexscreener.com/tokens/v1/"+chain+"/"+mints.join(",");
const pair=(chain,address)=>({chainId:chain,baseToken:{address}});
test("reuse exact and subset batches without re-dating, cross-chain reuse or stale data",()=>{
 const c=new MarketCache(),r={ok:true,at:new Date(now).toISOString(),data:[pair("bsc",a),pair("bsc",b),pair("ethereum",a)]};
 c.write(url("bsc",a,b),r,now);
 const hit=c.read(url("bsc",a),now+1000);assert.equal(hit.at,r.at);assert.equal(hit.cacheHit,true);assert.deepEqual(hit.data,[pair("bsc",a)]);
 assert.equal(c.read(url("ethereum",a),now+1000),null);
 assert.equal(c.read(url("bsc",a),now+45001),null);
});
test("failed responses and security endpoints cannot populate cache",()=>{
 const c=new MarketCache();c.write(url("bsc",a),{ok:false,at:new Date(now).toISOString(),data:[]},now);
 assert.equal(c.read(url("bsc",a),now),null);
 const risk="https://api.honeypot.is/v2/IsHoneypot?address="+a;c.write(risk,{ok:true,at:new Date(now).toISOString(),data:[]},now);assert.equal(c.read(risk,now),null);
});
test("metrics distinguish HTTP requests, 429, cache hits and deferrals",()=>{
 let m=requestMetrics(null,"discovery",{http:429},true,now);
 m=requestMetrics(m,"history",{cacheHit:true},false,now);
 m=requestMetrics(m,"history",{state:"cooldown"},false,now);
 assert.deepEqual([m.requests,m.rateLimits,m.cacheHits,m.deferred],[1,1,1,1]);
 assert.equal(requestMetrics(m,"discovery",{ok:true},true,now+3600000).requests,1);
});
test("disagreement audit is chronological, cost-adjusted, and counts missing outcomes",()=>{
 const rows=Array.from({length:10},(_,i)=>({minutes:60,baselineAt:new Date(now+i*60000).toISOString(),baseline:{market:{price:1},scores:{security:70,growth:70,entry:70,confidence:70},liveLead:i%2===0,critical:[]},outcome:{status:i===9?"missing":"observed",returnPct:10,at:new Date(now+(i+60)*60000).toISOString()}}));
 const r=disagreementAudit(rows,60);assert.equal(r.holdout,3);assert.equal(r.disagreements,2);assert.equal(r.report.balanced.missing,1);assert.equal(r.report.balanced.observed,2);assert.ok(Math.abs(r.report.balanced.meanCostAdjustedPct-7.8)<1e-9);assert.equal(r.ready,false);
});
test("critical findings cannot qualify either shadow policy",()=>{
 const r=disagreementAudit([{minutes:60,baselineAt:new Date(now).toISOString(),baseline:{market:{price:1},critical:["blocked"],scores:{security:100,growth:100,entry:100,confidence:100},qualified:true}}]);assert.equal(r.holdout,0);assert.equal(r.ready,false);
});
