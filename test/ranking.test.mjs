import test from "node:test";import assert from "node:assert/strict";import {rankPicks,assessPick,demoResult,rankingChanges,rankingKeyboard} from "../src/ranking.mjs";import {page} from "../src/dashboard.mjs";
const now=Date.parse("2026-12-16T10:00:00Z"),at=new Date(now).toISOString(),mint="A".repeat(44);
test("raw discovery cannot become a pick",()=>{const r=rankPicks([{mint,checkedAt:at,name:"Claim"}],[],now);assert.equal(r.overall.length,0);assert.equal(r.pending.length,1);assert.ok(r.pending[0].reasons.some(x=>x.includes("badge")));});
test("synthetic ranking replaces an unsafe candidate without fabricating live picks",()=>{const d=demoResult();assert.equal(d.first.length,2);assert.equal(d.second.length,2);assert.deepEqual(d.entered,["DEMO C"]);assert.deepEqual(d.removed,["DEMO A"]);assert.deepEqual(d.rejected,["DEMO C"]);});
test("dedup network and mint; stale observations remain pending",()=>{const e={mint,checkedAt:at};const r=rankPicks([e,e,{...e,network:"bsc"},{network:"bsc",mint:"0x"+"1".repeat(40),checkedAt:at}],[],now+86400001);assert.equal(r.evaluated,2);assert.equal(r.overall.length,0);assert.equal(r.pendingByChain.bsc.length,1);});
test("no qualifying changes for empty list",()=>{const r=rankPicks([],[],now);assert.equal(rankingChanges(null,r).entered.length,0);});
test("ranking callbacks bounded; portal supports live and separated demo views",()=>{for(const b of rankingKeyboard("all","live",[{network:"solana",mint,name:"X"}]).inline_keyboard.flat())if(b.callback_data)assert.ok(new TextEncoder().encode(b.callback_data).length<=64);assert.ok(page.includes("top10Screen"));assert.ok(page.includes("Live research shortlist"));assert.ok(!page.includes("Synthetic demonstration only"));});

test("live lead requires fresh price, liquidity and social claims without known adverse risk",()=>{
 const e={mint,kind:"create",name:"Live",chainBlockTime:at,checkedAt:at,market:{priceUsd:1,checkedAt:at,liquidityUsd:6000},socialEvidence:{website:"https://example.org"}};
 const a=rankPicks([e],[],now);assert.equal(a.live.length,1);assert.equal(a.overall.length,0);assert.equal(a.live[0].socialCount,1);
 assert.equal(rankPicks([{...e,sellability:{state:"no-route-returned"}}],[],now).live.length,0);
 assert.equal(rankPicks([{...e,creatorHoldingPct:96}],[],now).live.length,0);
 assert.equal(rankPicks([e],[],now+241000).live.length,0);
 assert.equal(rankPicks([{...e,socialEvidence:{}}],[],now).live.length,0);
});
test("public menus do not expose fixture demo",()=>{assert.ok(!rankingKeyboard().inline_keyboard.flat().some(b=>b.callback_data?.includes("demo")));});

test("fresh batched market does not turn unverified project into strict pick",()=>{const e={mint,chainBlockTime:at,checkedAt:at,socialEvidence:{website:"https://example.org"},liveMarket:{priceUsd:1,liquidityUsd:6000,checkedAt:at}};const x=rankPicks([e],[],now);assert.equal(x.live.length,1);assert.equal(x.overall.length,0);assert.equal(x.live[0].priceUsd,1);assert.ok(rankPicks([{mint}],[],now).diagnostics["No project social link found"]);});

test("evidence weights total 100 and missing identity earns zero",()=>{const e={mint,chainBlockTime:at,checkedAt:at,market:{priceUsd:1,checkedAt:at,liquidityUsd:6000},socialEvidence:{website:"https://example.org"}};const x=assessPick(e,null,now);assert.equal(x.breakdown.reduce((n,b)=>n+b.max,0),100);assert.equal(x.breakdown.reduce((n,b)=>n+b.points,0),x.score);assert.equal(x.breakdown.find(b=>b.id==="identity").points,0);assert.equal(x.qualified,false);assert.ok(x.positives.length);});
test("higher liquidity outranks lexicographically smaller address and ties share rank",()=>{const row=(m,liq)=>({mint:m,chainBlockTime:at,checkedAt:at,market:{priceUsd:1,checkedAt:at,liquidityUsd:liq},socialEvidence:{website:"https://example.org"}});const x=rankPicks([row("A".repeat(44),6000),row("Z".repeat(44),20000),row("B".repeat(44),20000)],[],now).live;assert.equal(x[0].liquidityUsd,20000);assert.equal(x[0].rank,1);assert.equal(x[1].rank,1);assert.equal(x[2].rank,3);});
test("dashboard script parses and score cards expose usable controls",()=>{const script=page.split("<script>").at(-1).split("</script>")[0];assert.doesNotThrow(()=>new Function(script));for(const x of ["Why ranked?","Score breakdown","Full research & missing checks","Live shortlist changes","rank-contract"])assert.ok(page.includes(x));});
