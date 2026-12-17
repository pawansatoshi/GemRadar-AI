import test from "node:test";
import assert from "node:assert/strict";
import {cohortSummary,combinedTop10,rankingReport,rankDetailReport,plainReport,researchReport} from "../src/professional-report.mjs";
const mint="A".repeat(44),when="2026-12-17T02:00:00Z";
const entry={name:"<b>Fake & token</b>",mint,network:"solana",alpha:{market:null,rankScore:7,scores:{growth:{score:0},entry:{score:25},confidence:{score:2}}},lifecycle:"DISCOVERED",lastSeen:when,qualified:false,liveLead:false,riskState:"Unknown"};
const rank={at:when,config:{watch:{growth:30,entry:30,confidence:40}},allCandidates:[entry,{...entry,network:"bsc",mint:"0x"+"a".repeat(40),lifecycle:"QUARANTINED"}]};
test("group counts once per metric, scope to selected chain, exclude quarantined previews",()=>{
 const a=cohortSummary(rank,"all"),b=cohortSummary(rank,"bsc");assert.equal(a.marketMissing,2);assert.equal(a.thresholds.growth.below,2);assert.equal(b.tracked,1);assert.equal(b.quarantined,1);assert.equal(b.recent.length,0);
});
test("empty report identifies blocked evidence, distinguishes preview, escapes metadata",()=>{
 const text=rankingReport(rank,{view:"solana"});
 assert.match(text,/NO QUALIFYING RESULTS/);assert.match(text,/Fresh market missing<\/b>: 1 \/ 1/);assert.match(text,/RECENT RESEARCH · NOT PICKS/);
 assert.match(text,/&lt;b&gt;Fake &amp; token&lt;\/b&gt;/);assert.ok(!text.includes("<b>Fake & token</b>"));assert.ok(text.includes("<code>"+mint+"</code>"));
});
test("rank details and localized plaintext cannot inject markup",()=>{
 assert.ok(rankDetailReport(entry).includes("&lt;b&gt;Fake &amp; token&lt;/b&gt;"));
 assert.equal(plainReport("<a href=x>Title</a>\n"+mint),"<b>&lt;a href=x&gt;Title&lt;/a&gt;</b>\n<code>"+mint+"</code>");
});
test("large ranking message remains within Telegram limit after entity decoding, tags balanced",()=>{
 const rows=Array.from({length:10},(_,i)=>({...entry,name:"🚀<&>".repeat(50),rank:i+1,lifecycle:"WATCHLIST_ELIGIBLE"}));
 const text=rankingReport(rank,{rows});const visible=text.replace(/<\/?(?:b|code|i)>/g,"").replace(/&(?:amp|lt|gt);/g,"&");
 assert.ok(visible.length<=4096);assert.equal((text.match(/<b>/g)??[]).length,(text.match(/<\/b>/g)??[]).length);assert.equal((text.match(/<code>/g)??[]).length,(text.match(/<\/code>/g)??[]).length);
});
test("research lab no raw JSON payload",()=>{const s=researchReport({counts:{matured:2,missing:1},baseline:{mean:2},model:{status:"shadow",train:4,test:1}});assert.ok(s.includes("SHADOW MODEL"));assert.ok(!s.includes('{"mean":'));});

test("combined Telegram Top 10 matches website ordering with no duplicate or pending records",()=>{
 const strict={...entry,key:"s",qualified:true,alpha:{rankScore:85}},live={...entry,key:"l",liveLead:true,alpha:{rankScore:90}};
 const r={live:[live],overall:[strict,strict],pending:[entry],liveByChain:{solana:[live]},chains:{solana:[strict]}};
 for(const view of ["all","solana"])assert.deepEqual(combinedTop10(r,view).map(x=>[x.key,x.rank]),[["l",1],["s",2]]);
});
