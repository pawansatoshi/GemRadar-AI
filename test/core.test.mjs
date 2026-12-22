import test from "node:test";
import assert from "node:assert/strict";
import {skills,assess,plan,views} from "../src/core.mjs";
import {competitiveRank,V4_CONFIG,refreshFromPairs} from "../src/competitive-alpha.mjs";
import {publicJSON} from "../src/public-provider.mjs";
const now=Date.parse("2026-12-17T01:00Z"),at=t=>new Date(t).toISOString();
const fixture=(letter,liquidity=15000,base=10000,t=now)=>({network:"solana",mint:letter.repeat(44),name:"Same name",kind:"profile-pool",observedAt:at(t-60000),checkedAt:at(t),poolCreatedAt:at(t-600000),market:{pairAddress:"Z".repeat(44),source:"DEX Screener",priceUsd:.001,liquidityUsd:liquidity,marketCap:15000,checkedAt:at(t)},competitiveSamples:[{at:at(t-300000),price:.0009,liquidity:base,venue:"dex:"+"Z".repeat(44),source:"DEX Screener"}],socialEvidence:{website:"https://example.org"}});
test("replay identical social-only observations across v6 and strict Worker policy",()=>{
 const rows=[..."ABCDEFGHJK"].map(x=>({...fixture(x),name:"<img onerror=buy>",kol:"rumor"}));
 const baseline=competitiveRank(rows,[],now);
 const replay=r=>competitiveRank(r,[],now,{}, {...V4_CONFIG,strict:true});
 const strict=replay(rows);
 assert.equal(baseline.live.length,10);
 assert.equal(strict.views.all.live.length,0);
 assert.equal(strict.pending.length,10);
 assert.equal(strict.intelligence.groups.solana.reasons.HOLDERS_UNKNOWN,10);
 assert.deepEqual(strict.views,replay(rows.reverse()).views);
 assert.equal(strict.pending[0].decision.kol,"No verified KOL evidence");
 assert.equal(strict.pending[0].decision.state,"watch");
});
test("bounded planner rotates after restart and admits only available sources",()=>{
 const input={now,due:()=>true,dex:true,jupiter:true,budget:{mode:"normal",researchLimit:30000,spentUnits:1000}};
 let cursor=0;
 const attempts=Array.from({length:6},()=>{
  const task=plan({...input,cursor});
  cursor=JSON.parse(JSON.stringify(task)).next;
  assert.ok(task.requests<=2&&task.limit<=18);
  return task.chain;
 });
 assert.deepEqual(attempts,["solana","bsc","ethereum","solana","bsc","ethereum"]);
 assert.equal(plan({...input,cursor:1,dex:false}).chain,"solana");
 assert.equal(plan({...input,cursor,dex:false,jupiter:false}).requests,0);
 assert.equal(plan({...input,cursor,paused:true}).requests,0);
 assert.equal(plan({...input,cursor,budget:{...input.budget,spentUnits:29952}}).requests,0);
 for(const skill of Object.values(skills))assert.equal(typeof skill.run,"function");
});
test("exact hydration rejects wrong identity, impossible prices and volume",()=>{
 const e=fixture("A"),p={chainId:e.network,pairAddress:e.market.pairAddress,baseToken:{address:e.mint},priceUsd:"2",liquidity:{usd:15000}};
 assert.ok(refreshFromPairs(e,[p],now));
 for(const bad of [{chainId:"bsc"},{pairAddress:"bad"},{priceUsd:"Infinity"},{priceUsd:true},{volume:{m5:-1}}])assert.equal(refreshFromPairs(e,[{...p,...bad}],now),null);
});
test("strict Public Top 10 and Telegram live use autonomous-qualified rows while Gems stay reviewed-only",()=>{
 const mint="C".repeat(44),t=now;
 const row={network:"solana",mint,name:"Auto Public",symbol:"AUTO",kind:"profile-pool",observedAt:at(t-1000),checkedAt:at(t),chainBlockTime:at(t-60000),poolCreatedAt:at(t-60000),transactionConfirmed:true,authorities:{mintRevoked:true,freezeRevoked:true,checkedAt:at(t)},holders:{complete:true,top10OwnerPct:10},creatorHoldingPct:2,insiderPct:1,sniperPct:1,assessment:{flags:[]},sellability:{state:"route-quoted",checkedAt:at(t),priceImpactPct:1,source:"Jupiter sim"},liveMarket:{priceUsd:.01,liquidityUsd:20000,checkedAt:at(t),pairAddress:"Z".repeat(44),source:"Bitget Web3"},socialEvidence:{website:"https://example.org"}};
 const r=competitiveRank([row],[],t,{}, {...V4_CONFIG,strict:true});
 assert.equal(r.autonomousCount,1);
 assert.equal(r.publicTop10.length,1);
 assert.equal(r.live.length,1,'strict live must expose the Public Top 10 autonomous cohort');
 assert.equal(r.views.all.live[0].mint,mint);
 assert.equal(r.overall.length,0,'independent review is still required for Elite Gems');
 assert.equal(r.views.all.gems.length,0);
});

test("Gems remain reviewed-only while Momentum includes risk-cleared autonomous names",()=>{
 const base={createdAt:new Date(now-60000).toISOString(),alpha:{market:{change5m:3}},rank:1};
 const reviewed={...base,key:"solana:reviewed",qualified:true,autonomousQualified:true,acceleration:1,decision:{state:"eligible",expires:now+60000}};
 const auto={...base,key:"solana:auto",qualified:false,autonomousQualified:true,acceleration:5,decision:{state:"watch",expires:0},publicExpiresAt:now+60000};
 const result=views([reviewed],now,[reviewed,auto]);
 assert.deepEqual(result.gems.map(x=>x.key),["solana:reviewed"]);
 assert.deepEqual(result.momentum.map(x=>x.key),["solana:auto","solana:reviewed"]);
});

test("veto and expiry override rank, momentum and project claims",()=>{
 const t=at(now),base={qualified:true,top10OwnerPct:3,checkedAt:t,priceAt:t,sellCheckedAt:t};
 const market={at:t,venue:"dex:A",price:1,liquidity:9000,source:"DEX Screener",change5m:5};
 const args={base,market,now,critical:[],eligible:true,token:{holders:{complete:true}}};
 const decision=assess(args);
 assert.equal(assess({...args,token:{...args.token,aggregateObservation:{priceUsd:10,source:"Jupiter",checkedAt:t}}}).reason,"PRICE_CONFLICT");
 assert.equal(decision.state,"eligible");
 for(const bad of [{source:"Jupiter aggregate"},{at:at(now+1)},{at:at(now-180000)},{price:Infinity},{venue:null}])assert.equal(assess({...args,market:{...market,...bad}}).state,"watch");
 assert.equal(assess({...args,critical:["Liquidity collapse"]}).state,"rejected");
 assert.equal(assess({...args,base:{...base,socialConflicts:["X"]}}).reason,"CONFLICT");
 const rows=[{qualified:true,alpha:{market},acceleration:2,createdAt:t,decision}];
 assert.equal(views(rows,now).momentum.length,1);
 assert.equal(views(rows,now+180001).gems.length,0);
});
test("provider caps streamed JSON even without Content-Length",async()=>{
 const r=await publicJSON("https://api.dexscreener.com/tokens/v1/solana/A",{fetcher:async()=>Response.json("a".repeat(2100000))});
 assert.equal(r.reason,"response-too-large");
});
test("prospective strata censor missing or premature labels and exclude vetoes",()=>{
 const baseline={tokenAgeMinutes:12,market:{venue:"dex:A"},gate:{policy:"7.1.0",state:"eligible"},decision:{balanced:true}};
 const r={key:"bsc:token",minutes:5,baselineAt:at(now),baseline,outcome:{status:"observed",at:at(now+300000),returnPct:4}};
 const report=skills.evaluate.run([r,{...r,outcome:{...r.outcome,at:at(now)}},{...r,baseline:{...baseline,decision:{veto:true}}}],5);
 const strict=report.strata[0];
 assert.equal(strict.wins,1);assert.equal(strict.total,2);assert.equal(strict.missing,1);
 assert.ok(strict.interval95[0]<0.3);
 assert.equal(report.reason,"SHADOW_ONLY");
});
