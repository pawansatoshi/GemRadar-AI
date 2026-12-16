import test from "node:test";
import assert from "node:assert/strict";
import {MarketCache,requestMetrics,disagreementAudit,admitRequest,informationPriority,freezeDecision,shadowCalibration,frozenDisagreementReport} from "../src/adaptive-intelligence.mjs";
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

test("durable sliding provider budget preserves discovery reserve",()=>{
 let state=null;
 for(let i=0;i<8;i++){const x=admitRequest(state,"api.dexscreener.com","alpha-history-solana",now+i);assert.equal(x.allowed,true);state=x.state;}
 const blocked=admitRequest(state,"api.dexscreener.com","competitive-solana",now+9);assert.equal(blocked.allowed,false);assert.equal(blocked.retryAt,now+60000);
 for(let i=0;i<4;i++){const x=admitRequest(state,"api.dexscreener.com","dex-profiles",now+10+i);assert.equal(x.allowed,true);state=x.state;}
 assert.equal(admitRequest(state,"api.dexscreener.com","dex-profiles",now+20).allowed,false);
 assert.equal(admitRequest(state,"api.dexscreener.com","dex-profiles",now+60000).allowed,true);
});
test("information priority is bounded and prefers evidence-rich candidates",()=>{
 assert.ok(informationPriority({publicSocial:{links:[1,2,3]},market:{priceUsd:1,liquidityUsd:5}},now)>informationPriority({},now));
 assert.ok(informationPriority({},now)<=100);
});
const baseline=(at,critical=[])=>({market:{at,price:1,liquidity:5000,venue:"dex:a"},scores:{security:80,growth:80,entry:80,confidence:80},liveLead:true,critical});
test("fingerprint retains unknowns and independent veto; future price cannot qualify",()=>{
 const at=new Date(now).toISOString(),d=freezeDecision(baseline(at),at);assert.equal(d.existing,true);assert.equal(d.balanced,true);assert.equal(d.fingerprint.features.distinctBuyers,null);
 const veto=freezeDecision(baseline(at,["blocked"]),at);assert.equal(veto.veto,true);assert.equal(veto.balanced,false);assert.equal(veto.existing,false);
 assert.equal(freezeDecision(baseline(new Date(now+1).toISOString()),at).balanced,false);
});
test("shadow calibration excludes future training outcomes and legacy decisions",()=>{
 const rows=Array.from({length:100},(_,i)=>{const at=new Date(now+i*3600000).toISOString();return {minutes:60,baselineAt:at,baseline:{decision:freezeDecision(baseline(at),at)},outcome:{status:"observed",returnPct:20,at:new Date(now+(i+1)*3600000).toISOString()}}});
 const r=shadowCalibration(rows,60,{minTrain:20,minTest:20});assert.equal(r.train,69);assert.equal(r.holdout,30);assert.equal(r.ready,true);assert.equal(r.activated,false);assert.ok(r.brier<.01);
 rows[0].baseline={};assert.equal(shadowCalibration(rows,60).train,68);
});

test("frozen disagreement outcome report excludes legacy and separates veto and missing outcomes",()=>{
 const at=new Date(now).toISOString(),outcome={status:"observed",returnPct:20,at:new Date(now+3600000).toISOString()};
 const rows=[{minutes:60,baselineAt:at,baseline:{decision:freezeDecision(baseline(at),at)},outcome},{minutes:60,baselineAt:at,baseline:{decision:freezeDecision(baseline(at,["blocked"]),at)},outcome},{minutes:60,baselineAt:at,baseline:{},outcome},{minutes:60,baselineAt:at,baseline:{decision:freezeDecision(baseline(at),at)},outcome:{status:"missing"}}];
 const r=frozenDisagreementReport(rows,60);assert.equal(r.cohort,3);assert.equal(r.report.both.positive,1);assert.equal(r.report.both.missing,1);assert.equal(r.report.veto.observed,1);
});

test("controlled replay: identical/subset batches reuse observations without changing data or acquisition time",()=>{
 const cache=new MarketCache(),tokens=[a,b],full=url("bsc",...tokens),single=url("bsc",a),r={ok:true,at:new Date(now).toISOString(),data:[pair("bsc",a),pair("bsc",b)]};
 const requests=[full,single,full,single,full,single];let dispatched=0;
 for(let i=0;i<requests.length;i++){let x=cache.read(requests[i],now+i*1000);if(!x){dispatched++;cache.write(requests[i],r,now+i*1000);x=cache.read(requests[i],now+i*1000);}assert.equal(x.at,r.at);assert.equal(x.data.length,requests[i]===full?2:1);}
 assert.equal(dispatched,1);assert.equal(requests.length-dispatched,5);
});
