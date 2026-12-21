// Local & CI browser verification only. No fixture is ever deployed as production data.
import {chromium, firefox, webkit} from "playwright";
import {createServer} from "node:http";
import assert from "node:assert/strict";
import {page as rawHtml} from "../src/dashboard.mjs";
import {nonBlockingShell, assertNonBlocking} from "../src/dashboard-shell.mjs";
import {competitiveRank} from "../src/competitive-alpha.mjs";

// Verify the page exactly as scripts/build-dashboard.mjs deploys it (third-party scripts/fonts must not gate `load`).
const html=assertNonBlocking(nonBlockingShell(rawHtml));
const now=Date.now(),at=x=>new Date(x).toISOString(),mint="A".repeat(44),pair="B".repeat(44);
const row={
  network:"solana",mint,name:"Browser test research token with a long name",symbol:"FIX",kind:"profile-pool",
  observedAt:at(now-60000),checkedAt:at(now),poolCreatedAt:at(now-600000),
  market:{pairAddress:pair,source:"DEX Screener",priceUsd:0.00000123456789,liquidityUsd:15000,marketCap:15000,change5m:8,checkedAt:at(now)},
  competitiveSamples:[
    {at:at(now-1800000),price:0.0000007,liquidity:8000,venue:"dex:"+pair,source:"DEX Screener"},
    {at:at(now-300000),price:0.0000009,liquidity:10000,venue:"dex:"+pair,source:"DEX Screener"}
  ],
  socialEvidence:{website:"https://example.org"}
};
const top10=competitiveRank([row],[],now);
assert.equal(top10.live.length,1);
top10.registry={
  active:1,archived:0,backlog:1,
  stageTelemetry:{discovered:4,metadataProbed:2,marketFetched:3,securityChecked:2,scored:1,deepStarted:1},
  researchPriority:{counts:{NO_SOCIAL:2,FAST:1,INCUMBENT:1}},
  lastPrefilter:{deepStarted:1}
};
top10.summary={
  solana:{tracked:1,freshMarket:1,marketMissing:0,live:1,verified:1,quarantined:0,thresholds:{growth:{below:0,minimum:30}}},
  bsc:{tracked:1,freshMarket:0,marketMissing:1,live:0,verified:0,quarantined:0,thresholds:{growth:{below:1,minimum:30}},recent:[{name:"Unverified BNB fixture",mint:"0x"+"a".repeat(40),chain:"bsc",state:"DISCOVERED",lastSeen:at(now),priceUsd:null}]}
};
top10.live[0].walletIntelligence={at:at(now),sampledBuyers:3,matchedWallets:1,priorTokenObservations:1,positiveTokenObservations:1,scope:"Sampled wallet evidence"};
top10.live[0].series=[
  {at:at(now-1800000),price:0.0000007,liquidity:8000},
  {at:at(now-300000),price:0.0000009,liquidity:10000},
  {at:at(now),price:0.00000123456789,liquidity:15000}
];
top10.decisions=[
  {key:"solana:"+mint,code:"NEW_ELIGIBLE",at:at(now-600000),view:"live:all",newRank:2,newComposite:55,reason:"Initial observation"},
  {key:"solana:"+mint,code:"NEW_ELIGIBLE",at:at(now),view:"live:all",newRank:1,newComposite:top10.live[0].alpha.rankScore,reason:"Browser test fixture"}
];
const candidate={...top10.live[0],lifecycle:"ELITE_ELIGIBLE",decisionReason:"Synthetic verified UI case",qualified:true,decision:{state:"eligible",expires:now+180000,source:"Fixture",at:at(now),reason:"STRICT_PASS",next:"Recheck",kol:"No verified KOL evidence"}};
top10.countsByChain.solana.WATCHLIST_ELIGIBLE=0;
top10.countsByChain.solana.ELITE_ELIGIBLE=1;
top10.qualified=1;top10.liveCount=1;
top10.views={all:{live:[candidate,{...candidate,key:"expired",name:"Expired legacy row",decision:{state:"eligible",expires:now-1}},{...candidate,key:"missing",name:"Missing decision row",decision:null}],momentum:[{...candidate,momentumPct:8}],gems:[]},bsc:{live:[]}};

let fail=false;
const server=createServer((req,res)=>{
  if(req.url.startsWith("/api/events")){
    res.writeHead(fail?503:200,{"content-type":"application/json"});
    res.end(fail?"{}":JSON.stringify({
      version:"v9",events:[],evmEvents:[],
      activeFreshness:{fresh:1,total:2,pct:50},
      telegram:{state:"ready",latency:{p50Ms:210,p95Ms:480,p99Ms:620,count:12}},
      infrastructure:{mode:"balanced",spentUnits:8000,researchLimit:30000,totalLimit:40000,reservedUnits:8192,reportedSqlRowsThisInstance:3000,resetAt:at(now+3600000),alarmMs:60000,rankingMs:120000,budgetBreakdown:{researchSpent:8000,researchLimit:30000,strictProtectedReserve:2000}},
      status:{state:"ok",finished:at(now)},top10,alerts:[],providerHealth:{},
      providersMatrix:[
        {id:"helius",name:"Helius Solana RPC",category:"active",authenticated:true,latencyMs:140,role:"Primary Solana discovery & RPC",chains:["solana"],auth:"HELIUS_API_KEY",configured:true,state:"ok",failover:"Alchemy Solana RPC",retryAt:null},
        {id:"alchemy",name:"Alchemy Multi-Chain RPC & Token API",category:"active",authenticated:true,latencyMs:180,role:"ETH/BSC logs, Token API & Solana failover",chains:["solana","bsc","ethereum"],auth:"ALCHEMY_API_KEY",configured:true,state:"ok",failover:"PublicNode & dRPC",retryAt:null},
        {id:"bitget-web3",name:"Bitget Web3 OpenAPI",category:"ready",authenticated:true,role:"Multi-chain market & security fallback",chains:["solana","bsc","ethereum"],auth:"BITGET_WEB3_API_KEY + SECRET",configured:true,state:"ready",failover:"DEX Screener",retryAt:null},
        {id:"goplus",name:"GoPlus Security API",category:"active",authenticated:true,role:"EVM/Solana token security audit",chains:["solana","bsc","ethereum"],auth:"GOPLUS_APP_KEY + SECRET",configured:true,state:"ok",failover:"Honeypot.is / RugCheck",retryAt:null},
        {id:"telegram",name:"Telegram Bot & Mini App",category:"ready",authenticated:true,role:"Alerts & WebApp verification",chains:["solana","bsc","ethereum"],auth:"TELEGRAM_BOT_TOKEN + CHAT_ID",configured:true,state:"ready",failover:"Bounded retry-after cooldown",retryAt:null}
      ],
      discoveryIntelligence:{solana:{state:"observed",stats:{measured:1,p95Ms:4000}},bsc:{state:"degraded"},ethereum:{state:"pending"}},
      recovery:{at:at(now),state:"degraded",chains:{solana:{marketFeed:"observed",eventFeed:"pending"},bsc:{marketFeed:"degraded",eventFeed:"pending"}},limited:["dex"],scope:"Fixture recovery evidence",actions:["Respect provider cooldown"]},
      alphaOutcomes:{tracking:1,horizons:[],aggregate:{tracking:2,limit:96,horizons:[{minutes:5,total:2,observed:1,coverage:0.5}],scope:"Fixture aggregate research"},frozenDisagreements:[{minutes:60,report:{both:{total:1,observed:1,positive:1,negative:0,mean:8}}}],paper:{total:2,simulated:1,meanReturnPct:8,states:{simulated:1,unmeasured:1}}}
    }));
  }else{
    res.writeHead(200,{"content-type":"text/html"});
    res.end(html);
  }
});

const browserName=(process.env.BROWSER||"chromium").toLowerCase();
const launcher=browserName==="firefox"?firefox:browserName==="webkit"?webkit:chromium;
const viewports=[
  {width:320,height:640},
  {width:360,height:800},
  {width:375,height:812},
  {width:390,height:844},
  {width:412,height:915},
  {width:768,height:1024},
  {width:844,height:390},
  {width:1024,height:768},
  {width:1280,height:800},
  {width:1440,height:900},
  {width:1920,height:1080},
  {width:2560,height:1440}
];

await new Promise(r=>server.listen(0,"127.0.0.1",r));
const browser=await launcher.launch({headless:true,...(browserName==="chromium"&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
try{
  // Check the deployed compact contract separately from the full events flow.
  const compact=await browser.newPage({viewport:{width:390,height:844}});
  await compact.route(u=>u.hostname!=="127.0.0.1",route=>route.abort());
  await compact.route("**/api/snapshot",route=>route.fulfill({json:{
    version:"v10-snapshot",snapshotAt:at(now),counts:{evaluated:2,autonomousCount:1},
    publicTop10:[{name:"Autonomous fixture",network:"solana",mint,rank:1,autonomousQualified:true,publicExpiresAt:now+90000,priceUsd:1,priceAt:at(now)},
      {name:"Expired fixture",network:"solana",mint,rank:2,autonomousQualified:true,publicExpiresAt:now-1}]
  }}));
  await compact.goto("http://127.0.0.1:"+server.address().port+"/");
  await compact.getByText("Autonomous fixture",{exact:false}).waitFor();
  assert.equal(await compact.getByText("Expired fixture",{exact:false}).count(),0);
  assert.ok(await compact.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  await compact.close();
  const primarySet=new Set([320,360,390,768,1440,2560,844]);
  for(const viewport of viewports){
    const p=await browser.newPage({viewport});
    const errors=[];
    p.on("pageerror",e=>{errors.push(e.message);console.error(e.stack);});
    // Blackhole every non-local request: it never completes, like an unreachable telegram.org / fonts.googleapis.com. The dashboard must still reach
    // `load` within the default timeout (regression guard for the blocking third-party <head> resources); result no longer depends on CI egress.
    await p.route(u=>u.protocol.startsWith("http")&&u.hostname!=="127.0.0.1",()=>{});
    await p.goto("http://127.0.0.1:"+server.address().port+"/");
    await p.getByRole("heading",{name:"GemRadar Intelligence V9"}).waitFor();
    await p.getByText("Browser test research token with a long name",{exact:false}).first().waitFor();
    assert.equal(await p.getByText(/Expired legacy row|Missing decision row/).count(),0);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true,"Horizontal overflow "+viewport.width+"x"+viewport.height+" on "+browserName);

    if(primarySet.has(viewport.width)){
      await p.locator("#theme").click();assert.equal(await p.evaluate(()=>document.documentElement.dataset.theme),"light");
      await p.locator("#theme").click();assert.equal(await p.locator("#theme").textContent(),"Auto");
      await p.locator("#theme").click();assert.equal(await p.evaluate(()=>document.documentElement.dataset.theme),"dark");

      // Verify 7 languages & RTL Arabic switch
      await p.locator("#lang-select").selectOption("ar");
      assert.equal(await p.evaluate(()=>document.documentElement.dir),"rtl");
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true,"RTL overflow "+viewport.width);
      await p.locator("#lang-select").selectOption("tr");
      await p.locator("#lang-select").selectOption("id");
      await p.locator("#lang-select").selectOption("en");
      assert.equal(await p.evaluate(()=>document.documentElement.dir),"ltr");

      // Open dossier and test interactive SVG chart + explicit sampled price line
      const inspect=p.locator(".intel-table").getByRole("button",{name:"Inspect",exact:true}).first();
      await inspect.scrollIntoViewIfNeeded();
      await inspect.click();
      await p.locator("#inspector").waitFor({state:"visible"});
      await p.locator("#inspector").getByText("Token Price & Liquidity Timeline").waitFor();
      await p.locator("#inspector").getByText("Sampled price line (OHLC unavailable)").waitFor();
      await p.locator("#inspector").getByRole("button",{name:"1H",exact:true}).click();
      await p.locator("#inspector").getByRole("button",{name:"Reset",exact:true}).click();
      await p.locator("#inspector").getByRole("button",{name:"✕ Close"}).click();
    }

    if(viewport.width===360||viewport.width===1440){
      await p.getByRole("button",{name:"Show Solana research"}).waitFor();
      await p.getByText("p95 4.0s · 1 samples",{exact:true}).waitFor();
      await p.getByText("AI research reasoning",{exact:true}).click();
      await p.getByText("No verified KOL evidence",{exact:false}).first().waitFor();
      await p.getByText("Wallet & developer evidence",{exact:true}).click();
      await p.getByText("Sampled buyers: 3",{exact:false}).waitFor();
      await p.getByText("Four-score breakdown",{exact:true}).click();
      await p.getByText("Evidence coverage",{exact:false}).first().waitFor();
      await p.getByText("Hypothetical upside scenarios",{exact:true}).click();
      await p.getByLabel("Hypothetical valuation multiple").selectOption("201");
      await p.getByText("Hypothetical gross position:",{exact:false}).waitFor();
      await p.getByRole("button",{name:"Momentum",exact:true}).last().click();
      await p.getByText("Observed 5m change: 8.00%",{exact:true}).waitFor();
      await p.getByRole("button",{name:"Elite Gems",exact:true}).click();
      await p.getByText("No token passes all mandatory security",{exact:false}).waitFor();
      await p.getByRole("button",{name:"Top 10",exact:true}).click();
      await p.getByRole("tab",{name:"BNB",exact:true}).click();
      assert.equal(await p.getByRole("tab",{name:"BNB",exact:true}).getAttribute("aria-selected"),"true");
      await p.getByText("No fresh qualifying observation",{exact:false}).waitFor();
      await p.getByRole("heading",{name:"Recent research — not picks"}).waitFor();
      await p.getByText("Unverified BNB fixture",{exact:true}).waitFor();
      await p.goBack();
      await p.getByText("Browser test research token",{exact:false}).first().waitFor();
      await p.goForward();
      await p.getByText("Unverified BNB fixture",{exact:true}).waitFor();
      await p.getByRole("tab",{name:"All chains",exact:true}).click();
      assert.equal(await p.getByRole("tab",{name:"All chains",exact:true}).getAttribute("aria-selected"),"true");
      await p.getByText("Advanced Research & History",{exact:true}).click();
      await p.getByText("Opportunity Disagreement Ledger",{exact:true}).click();
      await p.getByText("60m outcome window",{exact:true}).waitFor();
      await p.getByText("Delayed paper-trading research",{exact:true}).click();
      await p.getByText("Mean simulated return",{exact:true}).waitFor();
      await p.getByRole("button",{name:"Refresh Pending",exact:true}).click();
      await p.getByText("Refresh pending: retained research records",{exact:false}).waitFor();
      await p.getByRole("button",{name:"History",exact:true}).first().click();
      await p.getByText("NEW ELIGIBLE",{exact:true}).first().waitFor();
      await p.getByRole("button",{name:"Research Lab",exact:true}).first().click();
      await p.getByRole("heading",{name:"Research Lab",exact:true}).waitFor();
      await p.getByRole("button",{name:"System Health",exact:true}).first().click();
      await p.getByRole("heading",{name:"System Health",exact:true}).waitFor();
      await p.locator("details.adv-diag > summary").click();
      assert.equal(await p.locator("details.adv-diag").evaluate(el=>el.open),true);
      await p.getByRole("heading",{name:"Provider implementation matrix"}).waitFor();
      await p.getByText("Bitget Web3 OpenAPI",{exact:true}).waitFor();
      await p.getByText("Infrastructure quota controller",{exact:true}).click();
      await p.getByText("Conservative budget used",{exact:true}).waitFor();
      await p.getByText("Autonomous recovery diagnostics",{exact:true}).click();
      await p.getByText("Recovery status: degraded",{exact:true}).waitFor();
      await p.getByText("Aggregate outcome coverage",{exact:true}).click();
      await p.getByText("5m · 1/2 observed · 50.0%",{exact:true}).waitFor();
      await p.getByRole("button",{name:"Top 10",exact:true}).click();
      fail=true;
      await p.locator("#refresh").click();
      await p.getByText("Cached ranking hidden",{exact:false}).waitFor();
      fail=false;
    }

    assert.equal(errors.length,0,errors.join("; "));
    console.log("Rendered browser PASS ("+browserName+") "+viewport.width+"x"+viewport.height);
    await p.close();
  }
}finally{
  await browser.close();
  server.close();
}
