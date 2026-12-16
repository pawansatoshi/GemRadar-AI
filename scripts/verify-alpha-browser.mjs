// Local CI browser test only. No fixture is ever deployed as production data.
import {chromium} from "playwright";
import {createServer} from "node:http";
import assert from "node:assert/strict";
import {page as html} from "../src/dashboard.mjs";
import {competitiveRank} from "../src/competitive-alpha.mjs";
const now=Date.now(),at=x=>new Date(x).toISOString(),mint="A".repeat(44),pair="B".repeat(44);
const row={network:"solana",mint,name:"Browser test research token with a long name",symbol:"FIX",kind:"profile-pool",observedAt:at(now-60000),checkedAt:at(now),poolCreatedAt:at(now-600000),market:{pairAddress:pair,source:"DEX Screener",priceUsd:.00000123456789,liquidityUsd:15000,marketCap:15000,change5m:8,checkedAt:at(now)},competitiveSamples:[{at:at(now-300000),price:.0000009,liquidity:10000,venue:"dex:"+pair,source:"DEX Screener"}],socialEvidence:{website:"https://example.org"}};
const top10=competitiveRank([row],[],now);assert.equal(top10.live.length,1);
top10.registry={active:1,archived:0,backlog:1};top10.live[0].walletIntelligence={at:at(now),sampledBuyers:3,matchedWallets:1,priorTokenObservations:1,positiveTokenObservations:1,scope:"Sampled wallet evidence"};top10.decisions=[{key:"solana:"+mint,code:"NEW_ELIGIBLE",at:at(now),view:"live:all",newRank:1,newComposite:top10.live[0].alpha.rankScore,reason:"Browser test fixture"}];
let fail=false;
const server=createServer((req,res)=>{if(req.url.startsWith("/api/events")){res.writeHead(fail?503:200,{"content-type":"application/json"});res.end(fail?"{}":JSON.stringify({events:[],evmEvents:[],status:{state:"ok",finished:at(now)},top10,alerts:[],providerHealth:{},discoveryIntelligence:{solana:{state:"observed",stats:{measured:1,p95Ms:4000}},bsc:{state:"degraded"},ethereum:{state:"pending"}},recovery:{at:at(now),state:"degraded",chains:{solana:{marketFeed:"observed",eventFeed:"pending"},bsc:{marketFeed:"degraded",eventFeed:"pending"}},limited:["dex"],scope:"Fixture recovery evidence",actions:["Respect provider cooldown"]},alphaOutcomes:{tracking:1,horizons:[],aggregate:{tracking:2,limit:96,horizons:[{minutes:5,total:2,observed:1,coverage:.5}],scope:"Fixture aggregate research"},frozenDisagreements:[{minutes:60,report:{both:{total:1,observed:1,positive:1,negative:0,mean:8}}}],paper:{total:2,simulated:1,meanReturnPct:8,states:{simulated:1,unmeasured:1}}}}));}else{res.writeHead(200,{"content-type":"text/html"});res.end(html);}});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const browser=await chromium.launch({headless:true});
try{for(const viewport of [{width:360,height:800},{width:390,height:844},{width:1440,height:900}]){
 const p=await browser.newPage({viewport});const errors=[];p.on("pageerror",e=>errors.push(e.message));
 await p.goto("http://127.0.0.1:"+server.address().port+"/");
 await p.getByRole("heading",{name:"GemRadar Intelligence v5"}).waitFor();
 await p.getByText("Browser test research token with a long name",{exact:false}).first().waitFor();
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true,"Horizontal overflow "+viewport.width);
 await p.getByRole("button",{name:"Show Solana research"}).waitFor();await p.getByText("p95 4.0s · 1 samples",{exact:true}).waitFor();await p.getByText("Wallet & developer evidence",{exact:true}).click();await p.getByText("Sampled buyers: 3",{exact:false}).waitFor();await p.getByText("Four-score breakdown",{exact:true}).click();await p.getByText("Evidence coverage",{exact:false}).first().waitFor();
 await p.getByText("Hypothetical upside scenarios",{exact:true}).click();await p.getByLabel("Hypothetical valuation multiple").selectOption("201");await p.getByText("Hypothetical gross position:",{exact:false}).waitFor();
 await p.getByRole("button",{name:"Momentum",exact:true}).last().click();await p.getByText("Observed 5m change: 8.00%",{exact:true}).waitFor();
 await p.getByRole("button",{name:"Elite Gems",exact:true}).click();await p.getByText("No token passes all mandatory security",{exact:false}).waitFor();
 await p.getByRole("button",{name:"Top 10",exact:true}).click();await p.getByRole("button",{name:"BNB",exact:true}).click();await p.getByText("No fresh qualifying observation",{exact:false}).waitFor();await p.getByRole("button",{name:"All chains",exact:true}).click();
 await p.getByText("Advanced Research & History",{exact:true}).click();await p.getByText("Opportunity Disagreement Ledger",{exact:true}).click();await p.getByText("60m outcome window",{exact:true}).waitFor();await p.getByText("Delayed paper-trading research",{exact:true}).click();await p.getByText("Mean simulated return",{exact:true}).waitFor();await p.getByRole("button",{name:"Refresh Pending",exact:true}).click();await p.getByText("Refresh pending: retained research records",{exact:false}).waitFor();
 await p.getByRole("button",{name:"History",exact:true}).click();await p.getByText("NEW ELIGIBLE",{exact:true}).waitFor();
 await p.getByRole("button",{name:"Research Lab",exact:true}).first().click();await p.getByRole("heading",{name:"Research Lab",exact:true}).waitFor();await p.getByRole("button",{name:"System Health",exact:true}).first().click();await p.getByRole("heading",{name:"System Health",exact:true}).waitFor();await p.getByText("Autonomous recovery diagnostics",{exact:true}).click();await p.getByText("Recovery status: degraded",{exact:true}).waitFor();await p.getByText("Aggregate outcome coverage",{exact:true}).click();await p.getByText("5m · 1/2 observed · 50.0%",{exact:true}).waitFor();await p.getByRole("button",{name:"Top 10",exact:true}).click();fail=true;await p.locator("#refresh").click();await p.getByText("Cached ranking hidden",{exact:false}).waitFor();fail=false;
 assert.equal(errors.length,0,errors.join("; "));console.log("Rendered browser PASS "+viewport.width+"x"+viewport.height+" (local isolated CI data)");await p.close();
 }}finally{await browser.close();server.close();}
