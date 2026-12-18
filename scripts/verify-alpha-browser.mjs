// Local CI browser test only. No fixture is ever deployed as production data.
import {chromium} from "playwright";
import {createServer} from "node:http";
import assert from "node:assert/strict";
import {page as html} from "../src/dashboard.mjs";
import {competitiveRank} from "../src/competitive-alpha.mjs";
const now=Date.now(),at=x=>new Date(x).toISOString(),mint="A".repeat(44),pair="B".repeat(44);
const row={network:"solana",mint,name:"Browser test research token with a long name",symbol:"FIX",kind:"profile-pool",observedAt:at(now-60000),checkedAt:at(now),poolCreatedAt:at(now-600000),market:{pairAddress:pair,source:"DEX Screener",priceUsd:.00000123456789,liquidityUsd:15000,marketCap:15000,change5m:8,checkedAt:at(now)},competitiveSamples:[{at:at(now-300000),price:.0000009,liquidity:10000,venue:"dex:"+pair,source:"DEX Screener"}],socialEvidence:{website:"https://example.org"}};
const top10=competitiveRank([row],[],now);assert.equal(top10.live.length,1);
top10.registry={active:1,archived:0,backlog:1};top10.summary={bsc:{tracked:1,freshMarket:0,marketMissing:1,live:0,verified:0,quarantined:0,thresholds:{growth:{below:1,minimum:30}},recent:[{name:"Unverified BNB fixture",mint:"0x"+"a".repeat(40),chain:"bsc",state:"DISCOVERED",lastSeen:at(now),priceUsd:null}]}};top10.live[0].walletIntelligence={at:at(now),sampledBuyers:3,matchedWallets:1,priorTokenObservations:1,positiveTokenObservations:1,scope:"Sampled wallet evidence"};top10.decisions=[{key:"solana:"+mint,code:"NEW_ELIGIBLE",at:at(now),view:"live:all",newRank:1,newComposite:top10.live[0].alpha.rankScore,reason:"Browser test fixture"}];
// UI-only synthetic verified snapshot, isolated from Worker scoring.
const candidate={...top10.live[0],lifecycle:"ELITE_ELIGIBLE",decisionReason:"Synthetic verified UI case",qualified:true,decision:{state:"eligible",expires:now+180000,source:"Fixture",at:at(now),reason:"STRICT_PASS",next:"Recheck",kol:"No verified KOL evidence"}};
top10.countsByChain.solana.WATCHLIST_ELIGIBLE=0;top10.countsByChain.solana.ELITE_ELIGIBLE=1;top10.qualified=1;top10.liveCount=1;top10.views={all:{live:[candidate],momentum:[{...candidate,momentumPct:8}],gems:[]},bsc:{live:[]}};
let fail=false;
const server=createServer((req,res)=>{if(req.url.startsWith("/api/events")){res.writeHead(fail?503:200,{"content-type":"application/json"});res.end(fail?"{}":JSON.stringify({events:[],evmEvents:[],infrastructure:{mode:"balanced",spentUnits:8000,researchLimit:30000,totalLimit:40000,reservedUnits:8192,reportedSqlRowsThisInstance:3000,resetAt:at(now+3600000),alarmMs:60000,rankingMs:120000},status:{state:"ok",finished:at(now)},top10,alerts:[],providerHealth:{},discoveryIntelligence:{solana:{state:"observed",stats:{measured:1,p95Ms:4000}},bsc:{state:"degraded"},ethereum:{state:"pending"}},recovery:{at:at(now),state:"degraded",chains:{solana:{marketFeed:"observed",eventFeed:"pending"},bsc:{marketFeed:"degraded",eventFeed:"pending"}},limited:["dex"],scope:"Fixture recovery evidence",actions:["Respect provider cooldown"]},alphaOutcomes:{tracking:1,horizons:[],aggregate:{tracking:2,limit:96,horizons:[{minutes:5,total:2,observed:1,coverage:.5}],scope:"Fixture aggregate research"},frozenDisagreements:[{minutes:60,report:{both:{total:1,observed:1,positive:1,negative:0,mean:8}}}],paper:{total:2,simulated:1,meanReturnPct:8,states:{simulated:1,unmeasured:1}}}}));}else{res.writeHead(200,{"content-type":"text/html"});res.end(html);}});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
try{for(const viewport of [{width:360,height:800},{width:390,height:844},{width:768,height:1024},{width:1440,height:900}]){
 const p=await browser.newPage({viewport});const errors=[];p.on("pageerror",e=>errors.push(e.message));
 await p.goto("http://127.0.0.1:"+server.address().port+"/");
 await p.getByRole("heading",{name:"GemRadar Intelligence v7.1"}).waitFor();
 await p.getByText("Browser test research token with a long name",{exact:false}).first().waitFor();
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true,"Horizontal overflow "+viewport.width);
 await p.getByRole("button",{name:"Show Solana research"}).waitFor();await p.getByText("p95 4.0s · 1 samples",{exact:true}).waitFor();await p.getByText("AI research reasoning",{exact:true}).click();await p.getByText("No verified KOL evidence",{exact:false}).first().waitFor();
 if(process.env.SHOTS){
   await p.evaluate(()=>{const b=document.createElement("div");b.textContent="LOCAL UI TEST · SYNTHETIC OBSERVATIONS";b.style.cssText="color:#ffda80;padding:8px";document.body.prepend(b)});
   await p.evaluate(()=>window.scrollTo(0,0));
   await p.screenshot({path:process.env.SHOTS+"/"+viewport.width+".png"});
 }
 await p.getByText("Wallet & developer evidence",{exact:true}).click();await p.getByText("Sampled buyers: 3",{exact:false}).waitFor();await p.getByText("Four-score breakdown",{exact:true}).click();await p.getByText("Evidence coverage",{exact:false}).first().waitFor();
 await p.getByText("Hypothetical upside scenarios",{exact:true}).click();await p.getByLabel("Hypothetical valuation multiple").selectOption("201");await p.getByText("Hypothetical gross position:",{exact:false}).waitFor();
 await p.getByRole("button",{name:"Momentum",exact:true}).last().click();await p.getByText("Observed 5m change: 8.00%",{exact:true}).waitFor();
 await p.getByRole("button",{name:"Elite Gems",exact:true}).click();await p.getByText("No token passes all mandatory security",{exact:false}).waitFor();
 await p.getByRole("button",{name:"Top 10",exact:true}).click();await p.getByRole("button",{name:"BNB",exact:true}).click();await p.getByText("No fresh qualifying observation",{exact:false}).waitFor();await p.getByRole("heading",{name:"Recent research — not picks"}).waitFor();await p.getByText("Unverified BNB fixture",{exact:true}).waitFor();
 await p.goBack();await p.getByText("Browser test research token",{exact:false}).first().waitFor();
 await p.goForward();await p.getByText("Unverified BNB fixture",{exact:true}).waitFor();await p.getByRole("button",{name:"All chains",exact:true}).click();
 await p.getByText("Advanced Research & History",{exact:true}).click();await p.getByText("Opportunity Disagreement Ledger",{exact:true}).click();await p.getByText("60m outcome window",{exact:true}).waitFor();await p.getByText("Delayed paper-trading research",{exact:true}).click();await p.getByText("Mean simulated return",{exact:true}).waitFor();await p.getByRole("button",{name:"Refresh Pending",exact:true}).click();await p.getByText("Refresh pending: retained research records",{exact:false}).waitFor();
 await p.getByRole("button",{name:"History",exact:true}).first().click();await p.getByText("NEW ELIGIBLE",{exact:true}).waitFor();
 await p.getByRole("button",{name:"Research Lab",exact:true}).first().click();await p.getByRole("heading",{name:"Research Lab",exact:true}).waitFor();await p.getByRole("button",{name:"System Health",exact:true}).first().click();await p.getByRole("heading",{name:"System Health",exact:true}).waitFor();await p.getByText("Infrastructure quota controller",{exact:true}).click();await p.getByText("Conservative budget used",{exact:true}).waitFor();await p.getByText("Autonomous recovery diagnostics",{exact:true}).click();await p.getByText("Recovery status: degraded",{exact:true}).waitFor();await p.getByText("Aggregate outcome coverage",{exact:true}).click();await p.getByText("5m · 1/2 observed · 50.0%",{exact:true}).waitFor();await p.getByRole("button",{name:"Top 10",exact:true}).click();fail=true;await p.locator("#refresh").click();await p.getByText("Cached ranking hidden",{exact:false}).waitFor();fail=false;
 assert.equal(errors.length,0,errors.join("; "));console.log("Rendered browser PASS "+viewport.width+"x"+viewport.height+" (local isolated CI data)");await p.close();
 }}finally{await browser.close();server.close();}
