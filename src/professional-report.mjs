// Read-only presentation: HTML is escaped, no ranking gate is changed.
const LABELS={solana:"Solana",bsc:"BNB Chain",ethereum:"Ethereum",all:"All chains"};
const STATES={DISCOVERED:"Discovered",RESEARCH_PENDING:"Research pending",REFRESH_PENDING:"Refresh pending",QUARANTINED:"Risk excluded",WATCHLIST_ELIGIBLE:"Watchlist only",ELITE_ELIGIBLE:"Strict verified"};
const esc=v=>String(v??"Unknown").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
const clip=(v,n=140)=>Array.from(String(v??"Unknown")).slice(0,n).join("");
const bold=v=>"<b>"+esc(v)+"</b>",code=v=>"<code>"+esc(v)+"</code>";
const num=v=>Number.isFinite(v)?v.toLocaleString("en-US"):"Unknown";
const usd=v=>Number.isFinite(v)&&v>=0?"$"+v.toLocaleString("en-US",{maximumSignificantDigits:7,maximumFractionDigits:20}):"Unavailable";
const date=v=>Number.isFinite(Date.parse(v??""))?new Date(v).toLocaleString("en-IN",{timeZone:"Asia/Kolkata",hour12:true})+" IST":"Unavailable";
const addr=v=>typeof v==="string"&&/^(?:0x[a-fA-F0-9]{40}|[1-9A-HJ-NP-Za-km-z]{32,44})$/.test(v);
const title=v=>bold("GEMRADAR AI")+"\n"+bold(v);
const field=(k,v)=>bold(k)+": "+esc(v);
const visible=s=>s.replace(/<\/?(?:b|code|i)>/g,"").replace(/&(?:amp|lt|gt);/g,"&").length;
function bounded(blocks,footer=""){
 const safe=[];let count=visible(footer)+4;
 for(const block of blocks){if(count+visible(block)+2>3650)break;safe.push(block);count+=visible(block)+2;}
 return [...safe,footer].filter(Boolean).join("\n\n");
}
export function cohortSummary(rank,view="all"){
 const rows=(rank?.allCandidates??[]).filter(e=>view==="all"||e.network===view),watch=rank?.config?.watch??{growth:30,entry:30,confidence:40};
 const reasons=Object.fromEntries(Object.entries(watch).map(([k,v])=>[k,{below:rows.filter(e=>Number.isFinite(e.alpha?.scores?.[k]?.score)&&e.alpha.scores[k].score<v).length,minimum:v}]));
 const hasId=e=>Boolean((e.name&&!/^Unnamed/i.test(e.name))||(e.symbol&&e.symbol.trim()))&&!e.isPoolContract;
 const candidates=rows.filter(e=>!e.qualified&&!e.liveLead&&e.lifecycle!=="QUARANTINED"&&!e.isPoolContract).sort((a,b)=>Number(hasId(b))-Number(hasId(a))||Date.parse(b.lastSeen??b.firstObserved??"")-Date.parse(a.lastSeen??a.firstObserved??""));
 const groups=rank.intelligence?.coverage;
 const freshMarket=groups?(view==="all"?Object.values(groups).reduce((n,c)=>n+c.fresh,0):groups[view]?.fresh??0):rows.filter(e=>!!e.alpha?.market).length;
 return {tracked:rows.length,freshMarket,marketMissing:rows.length-freshMarket,live:rows.filter(e=>rank.views?e.qualified:e.liveLead).length,verified:rows.filter(e=>e.qualified).length,watchlistEligible:rows.filter(e=>e.lifecycle==="WATCHLIST_ELIGIBLE").length,quarantined:rows.filter(e=>e.lifecycle==="QUARANTINED").length,refresh:rows.filter(e=>e.lifecycle==="REFRESH_PENDING").length,thresholds:reasons,recent:candidates.slice(0,3).map(e=>({name:clip(e.name??e.symbol??"Unnamed token",70),mint:e.mint,chain:e.network,lastSeen:e.lastSeen??e.firstObserved??null,priceUsd:e.alpha?.market?e.priceUsd:null,priceAt:e.priceAt??null,state:e.lifecycle}))};
}
// Match the dashboard's combined Top 10 without modifying persistent rankings.
export function combinedTop10(rank,view="all"){
 const live=view==="all"?rank.live:rank.liveByChain?.[view],elite=view==="all"?rank.overall:rank.chains?.[view];
 const unique=new Map();for(const e of [...(live??[]),...(elite??[])])unique.set(e.key??e.network+":"+e.mint,e);
 const score=e=>e.alpha?.rankScore??e.score??-1;
 const sorted=[...unique.values()].sort((a,b)=>score(b)-score(a)||Number(b.qualified)-Number(a.qualified)||String(a.key??a.mint).localeCompare(String(b.key??b.mint))).slice(0,10);
 let pos=0;return sorted.map((e,i)=>{if(!i||score(e)!==score(sorted[i-1]))pos=i+1;return {...e,rank:pos,sourceRank:e.rank,tied:!!(i&&score(e)===score(sorted[i-1])||i+1<sorted.length&&score(e)===score(sorted[i+1]))};});
}
export function rankingReport(rank,{view="all",mode="live",rows=[],health={},infra=null}={}){
 const s=rank.summary?.[view]??cohortSummary(rank,view),modeTitle={gems:"Gems · reviewed first hour",momentum:"Momentum • risk-cleared autonomous pool",live:"Public Top 10 • autonomous evidence ranking",verified:"Elite Gems • Strict Verification",pending:"Research Queue • Not ranked",refresh:"Refresh Queue • Stale evidence"}[mode]??"Research";
 const idStat=rank.registry?.identityResolution;
 const blocks=[title("V9 · "+modeTitle),field("Network",LABELS[view]??"All chains")+"\n"+field("Evaluated",date(rank.registry?.lastCycle?.at??rank.at))+"\n"+field("Tracked",num(s.tracked))+" · "+field("Fresh market",num(s.freshMarket))+"\n"+field("Live eligible",num(s.live))+" · "+field("Strict verified",num(s.verified))+(s.watchlistEligible?" · "+field("Watchlist",num(s.watchlistEligible)):"")+(idStat?"\n"+field("Identities",num(idStat.resolved)+"/"+num(idStat.total)+" ("+idStat.pct+"%"+(idStat.poolMismatch?", "+idStat.poolMismatch+" pool-mismatch":"")+")"):"")];
 const coverage=Object.entries(rank.intelligence?.coverage??{}).filter(([c])=>view==="all"||view===c);
 if(coverage.length)blocks.push(bold("VENUE COVERAGE")+"\n"+coverage.map(([c,x])=>field(LABELS[c],x.fresh+"/"+x.tracked+" fresh"+(x.provisional?" · "+x.provisional+" provisional":""))).join("\n"));
 if(rows.length){
  const shown=rows.slice(0,10);blocks.push(bold("RESULTS · Up to "+shown.length+" shown"));
  for(const [i,e] of shown.entries()){
   const score=e.alpha?.rankScore,rankLabel=mode==="pending"||mode==="refresh"?"":e.rank?"#"+e.rank+" · ":"";
   const metrics=Object.entries(e.alpha?.scores??{}).map(([k,v])=>k+" "+num(v.score)).join(" · ");
   blocks.push(bold(rankLabel+clip(e.name??e.symbol??"Unnamed token",64))+"  "+esc(LABELS[e.network]??e.network)+"\n"+field("Status",STATES[e.lifecycle]??"Research only")+(Number.isFinite(score)?" · "+field("Evidence",score+"/100"):"")+"\n"+field("Fresh price",usd(e.priceUsd))+" · "+field("Liquidity",usd(e.liquidityUsd))+"\n"+(metrics?esc(metrics)+"\n":"")+field("Risk",clip(e.riskState??e.decisionReason,100))+(e.discoverySource?"\n"+field("Source",clip(e.discoverySource,80)):"")+(addr(e.mint)?"\n"+code(e.mint):""));
  }
 }else{
  blocks.push(bold(mode==="live"||mode==="verified"?"NO QUALIFYING RESULTS":"NO MATCHING RECORDS")+"\n"+esc(mode==="live"?"Public Top 10 stays open until a token clears every mandatory security and market gate. Lower-priority tokens stay in the compact Explore list; rejected tokens stay in the risk archive.":"No token is being promoted without the required evidence."));
  if(rank.intelligence?.reviewCount===0){
   if((rank.intelligence?.automatedReviewCount??0)>0)blocks.push(field("Project reviews","Manual X-badge: 0 · Automated multi-provider audits active ("+num(rank.intelligence.automatedReviewCount)+") · Public Top 10 is autonomous research-qualified (no manual review required); Elite Gems additionally require independent review."));
   else blocks.push(esc("Public Top 10 is autonomous research-qualified (no manual review required). Elite Gems additionally require independent project review. No verified KOL evidence."));
  }
  const lines=[field("Fresh market missing",num(s.marketMissing)+" / "+num(s.tracked)),...Object.entries(s.thresholds??{}).map(([k,v])=>field(k[0].toUpperCase()+k.slice(1)+" below "+v.minimum,num(v.below))),field("Risk excluded",num(s.quarantined))];
  blocks.push(bold("WHY THIS VIEW IS EMPTY")+"\n"+lines.join("\n")+"\n"+esc("Reasons overlap; counts are not additive."));
  if(s.recent?.length){blocks.push(bold("RECENT RESEARCH · NOT PICKS")+"\n"+s.recent.map(e=>bold(clip(e.name,55))+" · "+esc(LABELS[e.chain]??e.chain)+"\n"+esc(STATES[e.state]??"Unverified")+" · "+field("Price",usd(e.priceUsd))+"\n"+(addr(e.mint)?code(e.mint):"Address unavailable")).join("\n\n"));}
 }
 const feeds=Object.entries(health).filter(([k])=>view==="all"||k===view).map(([k,v])=>field((LABELS[k]??k)+(k==="solana"?" discovery":""),clip(v?.reason??v?.state??"Pending",80)));
 const fc=rank.intelligence?.freshnessCost;
 const fcLine=fc&&fc.samples>0?field("Freshness budget",fc.fullPasses+" full / "+fc.venuePasses+" venue · "+(fc.freshnessRatio!=null?(fc.freshnessRatio*100).toFixed(1)+"%":"Unavailable")):null;
 if(feeds.length||infra||fcLine)blocks.push(bold("DATA & SYSTEM STATUS")+"\n"+[...feeds,...(fcLine?[fcLine]:[]),...(infra?[field("Quota mode",infra.mode??"Unknown"),field("UTC budget reset",infra.resetAt??"Unknown")]:[])].join("\n"));
 return bounded(blocks,esc("Research only · No guaranteed safety or returns. Open Mini App for full evidence."));
}
export function rankDetailReport(e,lang="en"){
 const hi=lang==="hi";
 const scores=Object.entries(e.alpha?.scores??{}).map(([k,v])=>field(hi?({security:"सुरक्षा साक्ष्य",growth:"ग्रोथ अवसर",entry:"एंट्री अवसर",confidence:"विश्वास स्कोर"}[k]??k):k[0].toUpperCase()+k.slice(1),num(v.score)+"/100"));
 const positives=(e.positives??[]).slice(0,4).map(x=>"• "+esc(clip(x,120)));const missing=(e.reasons??[]).slice(0,6).map(x=>"• "+esc(clip(x,120)));
 const ageMins=Number.isFinite(e.alpha?.tokenAgeMinutes)?e.alpha.tokenAgeMinutes:Number.isFinite(e.alpha?.poolAgeMinutes)?e.alpha.poolAgeMinutes:null;
 const ageText=ageMins!==null?(ageMins>=60?Math.floor(ageMins/60)+"h "+(ageMins%60)+"m":ageMins+"m"):e.poolCreatedAt?date(e.poolCreatedAt):"Unknown";
 const c5m=Number.isFinite(e.alpha?.market?.change5m)?(e.alpha.market.change5m>=0?"+":"")+e.alpha.market.change5m.toFixed(2)+"%":"Unavailable";
 const mcap=e.marketCap??e.liveMarketCap??null,fdv=e.impliedValue??null;
 const socialPairs=[["Website",e.socials?.website],["X",e.socials?.x],["Telegram",e.socials?.telegram],["Discord",e.socials?.discord]].filter(([,u])=>typeof u==="string"&&u.trim()).map(([k,u])=>field(k,clip(u,90)));
 if(hi){
  const hiMarket=[field("ताज़ा भाव",usd(e.priceUsd)),field("मार्केट कैप",usd(mcap))+" · "+field("FDV/अनुमानित",usd(fdv)),field("लिक्विडिटी",usd(e.liquidityUsd))+" · "+field("5m बदलाव",c5m),field("टोकन / पूल उम्र",ageText),field("दर्ज समय",date(e.priceAt))];
  const hiAudit=[field("जोखिम स्थिति",clip(e.riskState,150)),field("बिक्री जांच",e.sellState??"unknown"),...(e.automatedReview?[field("स्वचालित ऑडिट",e.automatedReview.status+" ("+e.automatedReview.checksPassed+"/"+e.automatedReview.checksTotal+")")]:[]),...(e.discoverySource?[field("स्रोत",clip(e.discoverySource,80))]:[]),...missing];
  return bounded([title("V9 · टोकन रिसर्च रिपोर्ट"),field("AI रिसर्च निष्कर्ष",e.decision?[e.decision.reason,e.decision.source,e.decision.next,e.decision.kol].filter(Boolean).join(" · "):"डेटा उपलब्ध नहीं"),bold(clip(e.name??e.symbol??"अनाम टोकन",70))+" · "+esc(LABELS[e.network]??e.network)+"\n"+(addr(e.mint)?code(e.mint):"कॉन्ट्रैक्ट उपलब्ध नहीं")+"\n"+field("स्थिति",STATES[e.lifecycle]??"केवल रिसर्च"),bold("मार्केट डेटा")+"\n"+hiMarket.join("\n"),bold("रिसर्च स्कोर (गेट: 30 / 30 / 40)")+"\n"+field("कुल स्कोर",num(e.alpha?.rankScore)+"/100")+"\n"+scores.join("\n"),bold("सोशल व एंट्री (असत्यापित दावे)")+"\n"+(socialPairs.length?socialPairs.join("\n"):esc("कोई सोशल लिंक दर्ज नहीं"))+(e.decision?.next?"\n"+field("आकलन",clip(e.decision.next,140)):""),bold("जोखिम व अधूरी जांच")+"\n"+hiAudit.join("\n"),bold("सकारात्मक बिंदु")+"\n"+(positives.join("\n")||"कोई दर्ज नहीं")],esc("चेतावनी: यह केवल ऑन-चेन डेटा विश्लेषण है, निवेश सलाह नहीं।"));
 }
 const marketLines=[field("Fresh price",usd(e.priceUsd)),field("Market cap",usd(mcap))+" · "+field("FDV/Implied",usd(fdv)),field("Liquidity",usd(e.liquidityUsd))+" · "+field("5m change",c5m),field("Token / Pool age",ageText),field("Price time",date(e.priceAt))];
 const auditLines=[field("Risk",clip(e.riskState,150)),field("Sell check",e.sellState??"unknown"),...(e.automatedReview?[field("Auto-audit",e.automatedReview.status+" ("+e.automatedReview.checksPassed+"/"+e.automatedReview.checksTotal+")")]:[]),...(e.discoverySource?[field("Source",clip(e.discoverySource,80))]:[]),...missing];
 return bounded([title("V9 · Token research"),field("AI research reasoning",e.decision?[e.decision.reason,e.decision.source,e.decision.next,e.decision.kol].filter(Boolean).join(" · "):"Evidence unavailable"),bold(clip(e.name??e.symbol??"Unnamed token",70))+" · "+esc(LABELS[e.network]??e.network)+"\n"+(addr(e.mint)?code(e.mint):"Address unavailable")+"\n"+field("Status",STATES[e.lifecycle]??"Research only"),bold("MARKET OBSERVATION")+"\n"+marketLines.join("\n"),bold("EVIDENCE SCORE")+"\n"+field("Composite",num(e.alpha?.rankScore)+"/100")+"\n"+scores.join("\n"),bold("SOCIAL & ENTRY")+"\n"+(socialPairs.length?socialPairs.join("\n"):esc("No claimed social links recorded"))+(e.decision?.next?"\n"+field("Assessment",clip(e.decision.next,140)):""),bold("RISK & MISSING EVIDENCE")+"\n"+auditLines.join("\n"),bold("POSITIVE OBSERVATIONS")+"\n"+(positives.join("\n")||"None recorded")],esc("Observation only · Not a buy signal."));
}
// The remaining localized messages keep their original meaning; never treat a token name as markup.
export function plainReport(raw){
 const text=String(raw??"").slice(0,3500).replace(/[\uD800-\uDBFF]$/,""),lines=text.split("\n"),out=[];let first=true;
 for(const line of lines){if(!line.trim()){out.push("");continue;}const safe=clip(line,500);if(first){out.push(bold(safe));first=false;continue;}
  if(addr(safe.trim())){out.push(code(safe.trim()));continue;}
  const p=safe.match(/^([^:|]{1,35}):\s*(.+)$/);out.push(p?field(p[1],p[2]):esc(safe));
 }
 return out.join("\n");
}
export function tokenListReport(heading,rows,{lastScan=null,network="solana",empty="No matching observations",note="Unverified observations · No trading recommendation."}={}){
 const blocks=[title("V9 · "+heading),field("Network",LABELS[network]??network)+"\n"+field("Last scan",date(lastScan))+"\n"+field("Shown",rows.length)];
 if(!rows.length)blocks.push(esc(empty));
 for(const e of rows.slice(0,10)){const now=Date.now(),p=[e.liveMarket,e.market,e.curveValue].filter(x=>Number.isFinite(x?.priceUsd)&&x.priceUsd>0&&Date.parse(x.checkedAt)<=now&&now-Date.parse(x.checkedAt)<=240000).sort((a,b)=>Date.parse(b.checkedAt)-Date.parse(a.checkedAt))[0];
 blocks.push(bold(clip(e.name??e.symbol??"Unnamed token",70))+"\n"+field("Fresh price",usd(p?.priceUsd))+" · "+field("Risk",clip(e.riskLabel??e.sellability?.state??"Incomplete evidence",85))+"\n"+(addr(e.mint)?code(e.mint):"Address unavailable"));}
 return bounded(blocks,esc(note));
}
export function researchReport(r){
 if(!r)return bounded([title("V9 · Research lab"),"No historical evaluation available."]);
 const blocks=[title("V9 · Research lab • Historical evidence"),field("Matured",num(r.counts?.matured))+" · "+field("Missing",num(r.counts?.missing)),bold("SHADOW MODEL")+"\n"+field("Status",r.model?.status??"Unknown")+"\n"+field("Training samples",num(r.model?.train))+" · "+field("Test samples",num(r.model?.test))];
 function readable(label,value){if(!value||typeof value!=="object")return;const lines=Object.entries(value).filter(([,v])=>typeof v==="number"||typeof v==="string").slice(0,8).map(([k,v])=>field(k.replace(/([a-z])([A-Z])/g,"$1 $2"),typeof v==="number"?num(v):clip(v,100)));if(lines.length)blocks.push(bold(label)+"\n"+lines.join("\n"));}
 readable("BASELINE",r.baseline);readable("SIGNALS",r.signals);
 if(r.promotionGate)blocks.push(bold("PROMOTION GATE")+"\n"+field("Status",r.promotionGate.status??"ABSTAIN")+" · "+field("Auto-promote",String(Boolean(r.promotionGate.autoPromote))));
 return bounded(blocks,esc("Missing observations are not losses or wins. Results are not executable returns."));
}
export function performanceReport({alphaOutcomes=null,rank=null,telegramLatency=null,infra=null,hybridIntelligence=null}={}){
 const horizons=(alphaOutcomes?.horizons??[]).map(h=>field(h.minutes+"m",num(h.observed)+"/"+num(h.total)+" observed")).join("\n");
 const stages=rank?.registry?.stageTelemetry;
 const hot=rank?.registry?.hotCohort;
 const stageLines=stages?[
  field("Discovered",num(stages.discovered)),
  field("Metadata screened",num(stages.metadataScreened)),
  field("Market fetched",num(stages.marketFetched)),
  ...(hot?[field("Hot cohort fresh",num(hot.fresh)+"/"+num(hot.total)+" ("+hot.freshPct+"%)")]:[]),
  field("Security checked",num(stages.securityChecked)),
  field("Auto-audits (verified/partial/risk)",num(stages.autoVerified??stages.automatedAudited??0)+" / "+num(stages.partialAudits??0)+" / "+num(stages.failedRiskAudits??0)),
  field("Under review",num(stages.underReview)),
  field("Strict eligible",num(stages.eliteEligible)),
  field("Refresh pending",num(stages.refreshPending)),
  field("Risk excluded",num(stages.quarantined))
 ].join("\n"):"Stage telemetry unavailable";
 const lat=telegramLatency;
 const latLines=lat&&lat.count>0?[
  field("Mode",lat.mode??"polling"),
  field("Samples",num(lat.count)),
  field("Worker p50 / p95 / p99",(lat.postWebhook?.p50Ms??lat.p50Ms)+"ms / "+(lat.postWebhook?.p95Ms??lat.p95Ms)+"ms / "+(lat.postWebhook?.p99Ms??lat.p99Ms)+"ms"),
  ...(lat.preWebhook?.count>0?[field("Pre-webhook queue p50 / p95",lat.preWebhook.p50Ms+"ms / "+lat.preWebhook.p95Ms+"ms")]:[])
 ].join("\n"):"No command latency samples recorded yet";
 const cal=alphaOutcomes?.calibration?.find(c=>c?.minutes===60)??alphaOutcomes?.calibration?.[0]??null;
 const calLines=cal?[field("Horizon",cal.minutes+"m"),field("Sampled",num(cal.samples)),field("Brier score",Number.isFinite(cal.brier)?cal.brier.toFixed(4):"Unavailable")].join("\n"):"Insufficient prospective calibration samples";
 const hybridLine=hybridIntelligence?[field("Core mode","Zero-LLM Autonomous ("+num(hybridIntelligence.skillCount)+" skills)"),field("Validation",hybridIntelligence.validation?.status??"pending"),field("Anomalies",num(hybridIntelligence.anomalies?.count))].join("\n"):null;
 const spent=infra?.budgetBreakdown?.researchSpent??infra?.spentUnits;
 const limit=infra?.budgetBreakdown?.researchLimit??infra?.limit??30000;
 const blocks=[
  title("V9 · Research & Delivery Performance"),
  bold("STAGE PROGRESSION")+"\n"+stageLines,
  ...(hybridLine?[bold("HYBRID INTELLIGENCE CORE")+"\n"+hybridLine]:[]),
  bold("PROSPECTIVE OUTCOME HORIZONS")+"\n"+(horizons||"No outcome horizons recorded yet"),
  bold("CALIBRATION & PROMOTION GATE")+"\n"+calLines+"\n"+field("Gate",alphaOutcomes?.promotionGate?.status??"ABSTAIN"),
  bold("TELEGRAM COMMAND LATENCY")+"\n"+latLines,
  bold("INFRASTRUCTURE BUDGET")+"\n"+field("Mode",infra?.mode??"Unknown")+" · "+field("Spent",num(spent)+"/"+num(limit))+(infra?.daySqlRowsWritten!=null?"\n"+field("Daily SQL writes / reads",num(infra.daySqlRowsWritten)+" / "+num(infra.daySqlReads)):"")
 ];
 return bounded(blocks,esc("Observed evidence only. Missing horizons are explicit; no simulated returns."));
}

