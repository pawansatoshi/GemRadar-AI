import test from "node:test";
import assert from "node:assert/strict";
import {advanceAggregate,aggregateDue,aggregateMark,aggregateSummary,recoveryReport,AGGREGATE_SOURCE,AGGREGATE_LIMIT} from "../src/recovery-v51.mjs";
const now=Date.parse("2026-12-16T12:00:00Z"),at=n=>new Date(now+n*60000).toISOString(),key="solana:"+"A".repeat(44),mint=key.slice(7),sample=(m,price=1,source=AGGREGATE_SOURCE)=>({market:{at:at(m),price,liquidity:5000,source},critical:[],liveLead:true});
test("source-specific cohort preserves baseline and rejects noncomparable pool marks",()=>{
 let s=advanceAggregate(null,{[key]:sample(0)},now);assert.equal(s.cohorts.length,1);
 assert.deepEqual(aggregateDue(s,now+5*60000),[key]);
 s=advanceAggregate(s,{[key]:sample(5,100,"DEX Screener")},now+5*60000);assert.equal(s.cohorts[0].outcomes[5],undefined);
 s=advanceAggregate(s,{[key]:sample(6,2)},now+6*60000);assert.equal(s.cohorts[0].baseline.price,1);assert.equal(s.cohorts[0].outcomes[5].returnPct,100);assert.equal(s.cohorts[0].outcomes[5].executionVerified,false);
 s=advanceAggregate(s,{},now+21*60000);assert.equal(s.cohorts[0].outcomes[15].state,"missing");assert.equal(aggregateSummary(s).horizons[0].coverage,1);
});
test("aggregate observations reject stale future missing liquidity and wrong mint",()=>{
 const x={id:mint,updatedAt:at(0),usdPrice:1,liquidity:5000};
 assert.equal(aggregateMark([x],mint,now).price,1);
 for(const row of [{...x,updatedAt:at(1)},{...x,updatedAt:at(-5)},{...x,liquidity:null},{...x,id:"wrong"}])assert.equal(aggregateMark([row],mint,now),null);
});
test("admission bounded and failed outcomes remain explicit",()=>{
 const rows=Object.fromEntries(Array.from({length:200},(_,i)=>["solana:"+i,sample(0)]));let s=null;
 for(let i=0;i<20;i++)s=advanceAggregate(s,rows,now);
 assert.equal(s.cohorts.length,AGGREGATE_LIMIT);assert.equal(aggregateDue(s,now+6*60000).length,30);
 s=advanceAggregate(s,{},now+11*60000);assert.equal(aggregateSummary(s).horizons[0].missing,AGGREGATE_LIMIT);
});
test("recovery separates market outages from independent event success",()=>{
 const r=recoveryReport({network:{solana:{state:"ok",finished:at(0)},bsc:{state:"degraded"}},events:{ethereum:{state:"ok",at:at(0)}},providers:{dex:{http:429}},outcomes:[{total:10,observed:1}],now});
 assert.equal(r.chains.solana.state,"observed");assert.equal(r.chains.ethereum.state,"discovery-only");assert.equal(r.chains.bsc.state,"degraded");assert.equal(r.exactOutcomeCoverage,.1);assert.equal(r.state,"degraded");
});
