import test from "node:test";
import assert from "node:assert/strict";
import {sampledBuyers,walletCohort,creatorCohort,discoveryStats,chainCoverage,researchPlan,socialCohort} from "../src/intelligence-v5.mjs";
const now=Date.parse("2026-12-16T12:00:00Z"),at=n=>new Date(now+n).toISOString(),a="A".repeat(44),b="B".repeat(44),c="C".repeat(44);
test("wallet cohort uses only sampled prior observations and excludes future outcomes",()=>{
 const buyers=sampledBuyers([{owner:a,side:"buy",at:at(-1000)},{owner:a,side:"buy",at:at(-500)},{owner:b,side:"sell",at:at(-1000)},{owner:c,side:"buy",at:at(1)}],now);
 assert.deepEqual(buyers,[a]);
 const rows=[{wallet:a,mint:b,firstAt:at(-7200000),outcomeAt:at(-3600000),returnPct:20},{wallet:a,mint:c,firstAt:at(-7200000),outcomeAt:at(1),returnPct:1000},{wallet:b,mint:c,firstAt:at(-7200000),outcomeAt:at(-3600000),returnPct:100}];
 const r=walletCohort(buyers,rows,now);assert.equal(r.matchedWallets,1);assert.equal(r.priorTokenObservations,1);assert.equal(r.positiveTokenObservations,1);
});
test("creator cohort requires confirmed earlier creations by exact creator",()=>{
 const e={mint:b,creator:a,transactionConfirmed:true,chainBlockTime:at(-1000)};
 const prior={mint:c,creator:a,transactionConfirmed:true,kind:"create",chainBlockTime:at(-2000)};
 assert.equal(creatorCohort(e,[prior,prior,{...prior,mint:a,transactionConfirmed:false}],now).priorObservedLaunches,1);
 assert.equal(creatorCohort({...e,transactionConfirmed:false},[prior],now),null);
});
test("discovery latency distinguishes confirmed token and pool observations",()=>{
 const rows=[{observedAt:at(-1000),chainBlockTime:at(-5000),transactionConfirmed:true},{observedAt:at(-1000),chainBlockTime:at(-10000),transactionConfirmed:false}];
 const s=discoveryStats(rows,"token",now);assert.equal(s.measured,1);assert.equal(s.p95Ms,4000);
 assert.equal(discoveryStats([{observedAt:at(-1000),poolCreatedAt:at(-2000)}],"pool",now).p50Ms,1000);
 assert.equal(discoveryStats([],"pool",now).p95Ms,null);
});
test("coverage distinguishes stale and degraded independently by chain",()=>{
 const s=chainCoverage({solana:{state:"ok",finished:at(-1000)},bsc:{state:"ok",at:at(-300000)},ethereum:{state:"degraded",at:at(-1000)}},{},now);
 assert.equal(s.solana.state,"observed");assert.equal(s.bsc.state,"stale");assert.equal(s.ethereum.state,"degraded");
});
test("round-robin due planner prevents EVM or profile jobs starving Solana",()=>{
 const all={solDue:true,evmDue:true,profileDue:true};
 assert.equal(researchPlan(all),"solana");assert.equal(researchPlan({...all,previous:"solana"}),"evm");assert.equal(researchPlan({...all,previous:"evm"}),"profile");assert.equal(researchPlan({...all,previous:"profile"}),"solana");assert.equal(researchPlan({}),null);
});

test("social claim collisions are observations rather than identity or growth assertions",()=>{
 const a={network:"solana",mint:"A",socialEvidence:{website:"https://example.com"}},b={network:"bsc",mint:"0xabc",socialEvidence:{website:"https://example.com"}};
 const r=socialCohort([a,b],0);
 assert.equal(r["solana:A"].shared[0].count,2);assert.equal(r["solana:A"].organicGrowth,null);assert.equal(r["bsc:0xabc"].communitySize,null);
 assert.match(r["solana:A"].scope,/unverified/);
});
test("pool latency uses retained first observation where available",()=>{
 const s=discoveryStats([{observedAt:"2026-12-16T00:05:00Z",firstPoolObserved:"2026-12-16T00:00:05Z",poolCreatedAt:"2026-12-16T00:00:00Z"}],"pool",Date.parse("2026-12-16T00:10:00Z"));
 assert.equal(s.p95Ms,5000);
});
