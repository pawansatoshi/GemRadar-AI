// Transparent rule-based ranking, not a price forecast or safety guarantee.
import {socialProfile,safeClaim} from "./social.mjs";
import {solAlertGate} from "./multichain.mjs";
import {currentPrice} from "./service.mjs";
import {alphaScores,alphaSnapshot} from "./early-alpha.mjs";
import {hasResolvedIdentity,isPoolMintMismatch,sanitizeIdentityLabel} from "./token-identity.mjs";
export const POLICY="option-b-v4";
export const EVIDENCE_TTLS=Object.freeze({
 marketMs:240000,      // 4 min (owner-approved 180-240s)
 sellabilityMs:900000, // 15 min
 controlsMs:21600000,  // 6 hours
 auditMs:21600000,     // 6 hours
 activityMs:900000,    // 15 min
 reviewMs:86400000,    // 24 hours (Elite Gems only)
});
const CHAINS=["solana","bsc","ethereum"];
const finite=x=>typeof x==="number"&&Number.isFinite(x);
const between=(x,a,b)=>finite(x)&&x>=a&&x<=b;
const fresh=(at,now,ms)=>{const a=now-Date.parse(at??"");return finite(a)&&a>=0&&a<=ms;};
const ageSeconds=(at,now)=>{const ms=Date.parse(at??"");return Number.isFinite(ms)&&now>=ms?Math.round((now-ms)/1000):null;};
export function isRiskInvalidated(e){
 if(!e||typeof e!=="object")return true;
 if(e.riskInvalidated===true)return true;
 if(e.authorities?.mintRevoked===false||e.authorities?.freezeRevoked===false)return true;
 if(e.thirdPartyRisk?.materialFlag===true||e.thirdPartyRisk?.isHoneypot===true)return true;
 if(e.jupiterAudit?.suspicious===true)return true;
 if(["blocked","no-route-returned","high-impact","honeypot"].includes(e.sellability?.state))return true;
 if(finite(e.sellability?.sellTax)&&e.sellability.sellTax>5)return true;
 if(finite(e.liquidityDropPct)&&e.liquidityDropPct>=40)return true;
 if(finite(e.creatorHoldingPct??e.devHolderPct)&&(e.creatorHoldingPct??e.devHolderPct)>5)return true;
 if(finite(e.holders?.top10OwnerPct)&&e.holders.top10OwnerPct>20)return true;
 if(Array.isArray(e.assessment?.flags)&&e.assessment.flags.length>0)return true;
 if(Array.isArray(e.competitiveRiskMemory?.critical)&&e.competitiveRiskMemory.critical.length>0)return true;
 return false;
}
export function evaluateFieldFreshness(e,now=Date.now()){
 const chain=e?.network??"solana";
 const marketAt=e?.liveMarket?.checkedAt??e?.market?.checkedAt??e?.curveValue?.checkedAt??null;
 const sellAt=e?.sellability?.checkedAt??null;
 const controlsAt=chain==="solana"?(e?.authorities?.checkedAt??e?.checkedAt??null):(e?.evmContractAudit?.checkedAt??null);
 const auditAt=e?.thirdPartyRisk?.fetchedAt??e?.evmContractAudit?.checkedAt??null;
 const activityAt=chain==="solana"?(e?.jupiterAudit?.checkedAt??null):(e?.evmContractAudit?.checkedAt??null);
 const invalidated=isRiskInvalidated(e);
 return {
  market:fresh(marketAt,now,EVIDENCE_TTLS.marketMs),
  sellability:!invalidated&&fresh(sellAt,now,EVIDENCE_TTLS.sellabilityMs),
  controls:!invalidated&&fresh(controlsAt,now,EVIDENCE_TTLS.controlsMs),
  audit:!invalidated&&fresh(auditAt,now,EVIDENCE_TTLS.auditMs),
  activity:!invalidated&&fresh(activityAt,now,EVIDENCE_TTLS.activityMs),
  riskInvalidated:invalidated,
  agesSec:{market:ageSeconds(marketAt,now),sellability:ageSeconds(sellAt,now),controls:ageSeconds(controlsAt,now),audit:ageSeconds(auditAt,now),activity:ageSeconds(activityAt,now)},
 };
}
const host=x=>{try{return new URL(x).hostname.toLowerCase().replace(/^www\./,"");}catch{return "";}};
const norm=x=>{const u=safeClaim(x);if(!u)return null;const p=new URL(u);let h=p.hostname.toLowerCase().replace(/^www\./,"");if(h==="twitter.com")h="x.com";if(h==="telegram.me")h="t.me";return h+p.pathname.replace(/\/$/,"").toLowerCase();};
export const key=e=>(e.network??"solana")+":"+(e.network&&e.network!=="solana"?String(e.mint).toLowerCase():e.mint);
function valid(e){return CHAINS.includes(e.network??"solana")&&typeof e.mint==="string"&&((e.network??"solana")==="solana"?/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(e.mint):/^0x[0-9a-fA-F]{40}$/.test(e.mint));}
function evidence(review,e,p,now){
 if(!review||review.status!=="reviewed"||review.network!==(e.network??"solana")||review.mint!==e.mint||!fresh(review.checkedAt,now,86400000))return null;
 if(!["blue","gold"].includes(review.xBadge)||!fresh(review.xBadgeCheckedAt,now,86400000))return null;
 if(!p.website||!p.x||!p.telegram||!["website","x","telegram"].every(k=>norm(review.socials?.[k])===norm(p[k])))return null;
 if(!review.teamVerified||!review.productVerified||!review.socialsVerified||!review.walletHistoryVerified||!review.contractMatchVerified||!review.telegramActive)return null;
 const links=Array.isArray(review.sources)?review.sources.filter(x=>typeof x?.publisher==="string"&&safeClaim(x.url)&&typeof x.kind==="string"):[],domains=new Set(links.map(x=>host(x.url)).filter(h=>h&&h!==host(p.website)&&h!==host(p.x)&&h!==host(p.telegram)));
 if(domains.size<2||!["team","product","badge","contract","wallet-history","community"].every(k=>links.some(x=>x.kind===k)))return null;
 return {xBadge:review.xBadge,checkedAt:review.checkedAt,sources:links.slice(0,12).map(x=>({publisher:x.publisher.slice(0,80),kind:x.kind,url:safeClaim(x.url)})),reviewMethod:"Maintainer-reviewed source record (not automatic badge lookup)"};
}
export function assessPick(e,review,now=Date.now()){
 const chain=e.network??"solana",p=socialProfile(e),r=evidence(review,e,p,now),m=e.market??{},v=e.curveValue??{},price=currentPrice(e),reasons=[];
 const gate=(ok,why)=>{if(!ok)reasons.push(why);return !!ok;};
 const age=chain==="solana"?e.chainBlockTime:e.tokenCreatedAt;
 const recent=gate(fresh(age,now,86400000),"Verified token creation within 24h missing");
 const market=gate(!!price&&!price.cached&&fresh(price.at,now,180000)&&!e.enrichmentError&&fresh(e.checkedAt,now,180000),"Fresh price or research missing");
 const links=gate(!!(p.website&&p.x&&p.telegram),"Website, X or Telegram link missing");
 const identity=gate(!!r,"Independent team, product, exact contract, active Telegram and X badge evidence missing or expired");
 const distribution=gate(e.holders?.complete===true&&between(e.holders.top10OwnerPct,0,20)&&between(e.creatorHoldingPct,0,5),"Holder/creator concentration not verified or too high");
 const attribution=gate(between(e.insiderPct,0,5)&&between(e.sniperPct,0,5)&&between(e.bundlerPct,0,10),"Insider/sniper/bundler evidence missing or high");
 const risk=gate(Array.isArray(e.assessment?.flags)&&e.assessment.flags.length===0&&!e.thirdPartyRisk?.materialFlag,"Risk flags present or not assessed");
 const control=gate(chain==="solana"?e.transactionConfirmed===true&&e.authorities?.mintRevoked===true&&e.authorities?.freezeRevoked===true:e.evmContractAudit?.complete===true&&fresh(e.evmContractAudit.checkedAt,now,180000)&&e.evmContractAudit.ownerControlsClear===true,"Chain-specific contract controls not verified");
 const exit=gate(chain==="solana"?solAlertGate(e,now):e.sellability?.state==="simulation-passed"&&fresh(e.sellability.checkedAt,now,180000)&&between(e.sellability.sellTax,0,5)&&e.evmContractAudit?.complete===true,"Fresh exit evidence or organic-risk checks missing");
 const dex=finite(m.liquidityUsd)&&m.liquidityUsd>=5000&&fresh(m.checkedAt,now,180000),curve=chain==="solana"&&e.onChainCurve?.complete===false&&finite(v.realQuoteReservesUsd)&&v.realQuoteReservesUsd>=500&&fresh(v.checkedAt,now,180000);
 const liquidity=gate(dex||curve,"Insufficient fresh liquidity / curve reserves");
 const activity=gate(chain==="solana"?fresh(e.jupiterAudit?.checkedAt,now,180000)&&finite(e.jupiterAudit?.organicScore)&&e.jupiterAudit.organicScore>=50&&e.jupiterAudit.suspicious===false:fresh(e.evmContractAudit?.checkedAt,now,180000)&&e.evmContractAudit?.organicActivityVerified===true,"Organic activity not corroborated");
 const movement=e.curveMovement?.observedChangePct??m.change5m;
 // A live research lead is not a qualified pick: price and liquidity must be fresh, at least one social claim must exist, and known adverse evidence excludes it.
 const creatorPct=finite(e.creatorHoldingPct)?e.creatorHoldingPct:finite(e.devHolderPct)?e.devHolderPct:null;
 const adverse=e.authorities?.mintRevoked===false||e.authorities?.freezeRevoked===false||e.thirdPartyRisk?.materialFlag||e.jupiterAudit?.suspicious===true||["blocked","no-route-returned","high-impact"].includes(e.sellability?.state)||(finite(creatorPct)&&creatorPct>5)||(finite(e.holders?.top10OwnerPct)&&e.holders.top10OwnerPct>20)||(Array.isArray(e.assessment?.flags)&&e.assessment.flags.length>0);
 const socialCount=[p.website,p.x,p.telegram].filter(Boolean).length;
 const lm=e.liveMarket;
 const lmFresh=finite(lm?.priceUsd)&&lm.priceUsd>0&&fresh(lm.checkedAt,now,240000);
 const observedPrice=lmFresh?{usd:lm.priceUsd,at:lm.checkedAt}:price;
 const livePrice=!!observedPrice&&!observedPrice.cached&&fresh(observedPrice.at,now,240000);
 const liveLiquidity=(lmFresh&&finite(lm.liquidityUsd)&&lm.liquidityUsd>=5000)||(finite(m.liquidityUsd)&&m.liquidityUsd>=5000&&fresh(m.checkedAt,now,240000))||curve;
 const liveReasons=[];
 if(!livePrice)liveReasons.push("Fresh observed price missing");
 if(!liveLiquidity)liveReasons.push("Fresh liquidity below threshold or missing");
 if(!socialCount)liveReasons.push("No project social link found");
 if(adverse)liveReasons.push("Known risk flag or excessive concentration");
 if(!fresh(chain==="solana"?(e.chainBlockTime??e.poolCreatedAt):e.poolCreatedAt,now,86400000))liveReasons.push("Recent confirmed event or pool timestamp missing");
 const liveLead=liveReasons.length===0;
 const actualLiquidity=lmFresh?lm.liquidityUsd:m.liquidityUsd??v.realQuoteReservesUsd??null;
 const actualCap=lmFresh?(lm.marketCap??m.marketCap??null):m.marketCap??null;
 const liqKind=lmFresh||finite(m.liquidityUsd)?"DEX liquidity":"Curve quote reserves";
 const history=e.priceRange?.samples>=2&&fresh(e.priceRange.lastAt,now,240000);
 const freshRisk=fresh(e.checkedAt,now,180000)&&risk&&control;
 const freshDist=fresh(e.checkedAt,now,180000)&&distribution;
 const freshAttr=fresh(e.checkedAt,now,180000)&&attribution;
 const liqScore=liveLiquidity?Math.min(15,Math.round(8+7*Math.min(1,Math.max(0,Math.log10(Math.max(1,actualLiquidity??0)/5000))))):0;
 const socialScore=p.conflicts.length?0:2*socialCount+(identity?4:0);
 const part=(id,label,max,points,detail)=>({id,label,max,points,detail});
 const breakdown=[part("security","Contract & sellability",25,(control?10:0)+(exit?10:0)+(freshRisk?5:0),[control?"Contract controls checked":"Contract controls unknown",exit?"Fresh sell check passed":"Sellability not established",freshRisk?"Risk assessment recorded":"Risk assessment incomplete"].join(" · ")),part("identity","Team & working utility",25,identity?25:0,identity?"Independent review on file":"Independent team/product review missing"),part("liquidity","Liquidity & exit depth",15,liqScore,liveLiquidity?liqKind+" above minimum; not an executable exit quote":"Fresh qualifying liquidity missing"),part("distribution","Holders & developer",15,(freshDist?10:0)+(freshAttr?5:0),[freshDist?"Holder/creator limits passed":"Holder/creator evidence incomplete",freshAttr?"Attribution limits passed":"Insider/sniper/bundler unknown"].join(" · ")),part("social","Social credibility",10,socialScore,p.conflicts.length?"Conflicting claimed links":socialCount+"/3 claimed links"+(identity?"; reviewed":"; ownership not verified")),part("activity","Organic activity",5,activity?5:0,activity?"Fresh organic-activity evidence":"Organic activity unverified"),part("entry","Entry data quality",5,(livePrice?3:0)+(history?2:0),[livePrice?"Fresh observed price":"Price unavailable or stale",history?"Comparable price history":"Insufficient price history"].join(" · "))];
 const rounded=breakdown.reduce((n,b)=>n+b.points,0);
 const positives=[livePrice?"Fresh observed price":null,liveLiquidity?liqKind+" meets minimum":null,socialCount?socialCount+"/3 claimed social links":null,control?"Contract controls checked":null,exit?"Fresh sell evidence":null,identity?"Independent team & utility review":null,freshDist?"Holder/creator limits passed":null,activity?"Organic activity evidence":null].filter(Boolean);
 const riskState=adverse?"Known adverse evidence":control&&exit&&freshRisk&&freshDist?"Core checks passed; still high risk":"Unverified / high risk";
 const cleanName=sanitizeIdentityLabel(e.name,e.mint)??sanitizeIdentityLabel(e.symbol,e.mint)??"Unnamed token";
 const identityResolved=hasResolvedIdentity(e),isPoolContract=isPoolMintMismatch(e);
 const qualified=recent&&market&&links&&identity&&distribution&&attribution&&risk&&control&&exit&&liquidity&&activity&&rounded>=85&&identityResolved&&!isPoolContract;
 const ff=evaluateFieldFreshness(e,now);
 // Option B Autonomous Public Top 10: no manual project review required, but ALL mandatory
 // security, liquidity, market, social, distribution, controls, and sellability checks MUST pass.
 // Adverse evidence or risk-triggered invalidation immediately fails closed.
 const autoControl=chain==="solana"
  ?e.authorities?.mintRevoked===true&&e.authorities?.freezeRevoked===true&&ff.controls
  :e.evmContractAudit?.complete===true&&e.evmContractAudit.ownerControlsClear===true&&ff.controls;
 const autoExit=chain==="solana"
  ?["route-quoted","simulation-passed"].includes(e.sellability?.state)&&ff.sellability&&(!finite(e.sellability?.priceImpactPct)||e.sellability.priceImpactPct<=10)
  :e.sellability?.state==="simulation-passed"&&ff.sellability&&between(e.sellability?.sellTax,0,5)&&e.evmContractAudit?.complete===true;
 const autoMarket=livePrice&&fresh(observedPrice?.at,now,EVIDENCE_TTLS.marketMs)&&liveLiquidity;
 const autoSocial=socialCount>=1&&p.conflicts.length===0;
 const autoDistribution=e.holders?.complete===true&&between(e.holders.top10OwnerPct,0,20)&&between(creatorPct,0,5);
 const autoRisk=Array.isArray(e.assessment?.flags)&&e.assessment.flags.length===0&&!e.thirdPartyRisk?.materialFlag&&!ff.riskInvalidated;
 const autonomousReasons=[];
 if(ff.riskInvalidated)autonomousReasons.push("Risk-triggered invalidation or adverse evidence");
 if(!identityResolved)autonomousReasons.push("Resolved token identity missing");
 if(isPoolContract)autonomousReasons.push("Pool contract cannot be ranked as token");
 if(!autoMarket)autonomousReasons.push("Fresh market price or minimum liquidity missing");
 if(!autoSocial)autonomousReasons.push("Non-conflicting social claim missing");
 if(!autoControl)autonomousReasons.push("Fresh contract control verification missing (<=6h)");
 if(!autoExit)autonomousReasons.push("Fresh passing sell simulation missing (<=15m)");
 if(!autoDistribution)autonomousReasons.push("Holder/creator concentration limits unverified");
 if(!autoRisk)autonomousReasons.push("Risk assessment incomplete or flagged");
 const autonomousQualified=identityResolved&&!isPoolContract&&autoMarket&&autoSocial&&autoControl&&autoExit&&autoDistribution&&autoRisk&&!adverse;
 const publicExpiresAt=autonomousQualified?Math.min(
  Date.parse(observedPrice.at)+EVIDENCE_TTLS.marketMs,
  Date.parse(e.sellability.checkedAt)+EVIDENCE_TTLS.sellabilityMs,
  Date.parse(chain==="solana"?(e.authorities?.checkedAt??e.checkedAt):e.evmContractAudit.checkedAt)+EVIDENCE_TTLS.controlsMs
 ):null;
 const fieldAges={marketSec:ff.agesSec.market,sellabilitySec:ff.agesSec.sellability,controlsSec:ff.agesSec.controls,auditSec:ff.agesSec.audit,activitySec:ff.agesSec.activity,reviewSec:ageSeconds(r?.checkedAt,now)};
 const reasonCodes=[];
 if(adverse||ff.riskInvalidated)reasonCodes.push("ADVERSE_EVIDENCE");
 if(isPoolContract)reasonCodes.push("POOL_CONTRACT_MISMATCH");
 if(!identityResolved)reasonCodes.push("IDENTITY_UNRESOLVED");
 if(!livePrice)reasonCodes.push("MARKET_STALE_OR_MISSING");
 if(!liveLiquidity)reasonCodes.push("LIQUIDITY_BELOW_MIN");
 if(!socialCount)reasonCodes.push("SOCIAL_LINKS_MISSING");
 if(p.conflicts.length)reasonCodes.push("SOCIAL_CONFLICT");
 if(!autoControl)reasonCodes.push("CONTROLS_UNVERIFIED");
 if(!autoExit)reasonCodes.push("SELLABILITY_UNVERIFIED");
 if(!autoDistribution)reasonCodes.push("HOLDERS_UNVERIFIED");
 if(!identity)reasonCodes.push("MAINTAINER_REVIEW_REQUIRED");
 if(!activity)reasonCodes.push("ORGANIC_ACTIVITY_UNVERIFIED");
 const tier=adverse||ff.riskInvalidated||isPoolContract?"rejected":qualified?"elite-reviewed":autonomousQualified?"autonomous-qualified":liveLead?"live-watchlist":"pending-verification";
 const nextAction=tier==="rejected"?"Excluded by risk firewall; adverse evidence latched":tier==="elite-reviewed"?"Eligible for Elite Gems (independently reviewed)":tier==="autonomous-qualified"?"Qualified in Public Top 10; awaiting independent review for Elite Gems":tier==="live-watchlist"?"Complete controls (<=6h), sell check (<=15m) & holder limits":!identityResolved?"Resolve token metadata/identity":!livePrice?"Refresh market observation":!socialCount?"Check provider/project social claims":!autoControl||!autoExit?"Run chain-specific security & sell check":"Complete remaining evidence checks";
 return {key:key(e),network:chain,mint:e.mint,name:cleanName,identityResolved,isPoolContract,tier,reasonCodes,nextAction,fieldAges,fieldFreshness:ff,score:rounded,breakdown,positives,riskState,liquidityKind:liqKind,socialSources:p.sources,socialConflicts:p.conflicts,organicScore:activity&&chain==="solana"?e.jupiterAudit.organicScore:null,sellState:ff.sellability?e.sellability.state:"unknown",sellCheckedAt:e.sellability?.checkedAt??null,creatorHoldingPct:autoDistribution?creatorPct:null,top10OwnerPct:autoDistribution?e.holders.top10OwnerPct:null,liveLead,liveReasons,socialCount,discoverySource:e.source??"Stored chain observation",poolCreatedAt:e.poolCreatedAt??null,livePriceUsd:observedPrice?.usd??null,livePriceAt:observedPrice?.at??null,liveLiquidityUsd:actualLiquidity,liveMarketCap:actualCap,qualified,autonomousQualified,publicExpiresAt,autonomousReasons,review:r,reasons,checksPassed:11-reasons.length,priceUsd:price?.usd??null,priceAt:price?.at??null,marketCap:m.marketCap??null,impliedValue:v.impliedSupplyValueUsd??m.fdv??null,liquidityUsd:m.liquidityUsd??v.realQuoteReservesUsd??null,low:e.priceRange?.samples>=2?e.priceRange.low:null,high:e.priceRange?.samples>=2?e.priceRange.high:null,socials:{website:p.website,x:p.x,telegram:p.telegram},links:e.links??{},checkedAt:e.checkedAt??null};
}
export function rankPicks(rows,reviews=[],now=Date.now(),previous={}){
 const unique=new Map();for(const e of rows){if(!valid(e))continue;const k=key(e),old=unique.get(k);if(!old||Date.parse(e.checkedAt??e.observedAt??0)>Date.parse(old.checkedAt??old.observedAt??0))unique.set(k,e);}
 const records=new Map(reviews.map(r=>[key(r),r])),evaluated=[...unique.values()].map(e=>{
 const base=assessPick(e,records.get(key(e)),now),alpha=alphaScores(e,base,previous[base.key],now);
 const blocked=alpha.critical.length>0;
 return {...base,symbol:e.symbol??null,alpha,qualified:base.qualified&&!blocked,autonomousQualified:base.autonomousQualified&&!blocked,liveLead:base.liveLead&&!blocked,riskState:blocked?"Quarantined — adverse evidence":base.riskState,reasons:[...new Set([...base.reasons,...alpha.critical])],autonomousReasons:[...new Set([...(base.autonomousReasons??[]),...alpha.critical])],liveReasons:[...new Set([...base.liveReasons,...alpha.critical])],socials:{...base.socials,discord:socialProfile(e).discord,github:socialProfile(e).github??null},socialObservations:socialProfile(e).observations??{}};
 });
 const cmp=(a,b)=>b.alpha.effectiveRankScore-a.alpha.effectiveRankScore||b.score-a.score||b.checksPassed-a.checksPassed||b.socialCount-a.socialCount||(b.liveLiquidityUsd??-1)-(a.liveLiquidityUsd??-1)||(Date.parse(b.livePriceAt??"1970-01-01")||0)-(Date.parse(a.livePriceAt??"1970-01-01")||0);
 const live=evaluated.filter(e=>e.liveLead&&!e.qualified).sort(cmp);
 const autoQualified=evaluated.filter(e=>e.autonomousQualified).sort(cmp);
 const sorted=evaluated.filter(e=>e.qualified).sort(cmp);
 const rank=(a,view)=>{let position=0;return a.slice(0,10).map((e,i)=>{if(i===0||cmp(e,a[i-1])!==0)position=i+1;const old=previous[e.key]?.ranks?.[view]??null;const prior=old?.rank===position?old.previousRank??position:old?.rank??null;return {...e,rank:position,previousRank:prior,newEntry:old==null,alpha:{...e.alpha,previousRank:prior},tied:(i>0&&cmp(e,a[i-1])===0)||(i+1<a.length&&cmp(e,a[i+1])===0)}});};
 const liveRank=(a,view)=>rank(a,view).map(e=>({...e,priceUsd:e.livePriceUsd,priceAt:e.livePriceAt,liquidityUsd:e.liveLiquidityUsd,marketCap:e.liveMarketCap??e.marketCap}));
 const diagnostics={};for(const e of evaluated)for(const reason of e.liveReasons)diagnostics[reason]=(diagnostics[reason]??0)+1;
 const pending=evaluated.filter(e=>!e.qualified).sort(cmp);
 const overall=rank(sorted,"verified:all");
 const chainsMap=Object.fromEntries(CHAINS.map(c=>[c,rank(sorted.filter(e=>e.network===c),"verified:"+c)]));
 const publicTop10=liveRank(autoQualified,"autonomous:all");
 const publicTop10ByChain=Object.fromEntries(CHAINS.map(c=>[c,liveRank(autoQualified.filter(e=>e.network===c),"autonomous:"+c)]));
 const result={policy:POLICY,evidenceTtls:EVIDENCE_TTLS,at:new Date(now).toISOString(),evaluated:evaluated.length,qualified:sorted.length,autonomousCount:autoQualified.length,liveCount:live.length,diagnostics,publicTop10,publicTop10ByChain,elite:overall,eliteByChain:chainsMap,live:liveRank(live,"live:all"),liveByChain:Object.fromEntries(CHAINS.map(c=>[c,liveRank(live.filter(e=>e.network===c),"live:"+c)])),overall,chains:chainsMap,pending:pending.slice(0,10),pendingByChain:Object.fromEntries(CHAINS.map(c=>[c,pending.filter(e=>e.network===c).slice(0,10)])),warning:"Evidence ranking only; no guarantee of safety or returns. Public Top 10 requires autonomous security, liquidity, market, distribution & sell checks. Elite Gems additionally require independent review."};
 const snapshots=Object.fromEntries(evaluated.map(e=>[e.key,{...alphaSnapshot(e),ranks:{}}]));
 for(const [view,rows] of [["autonomous:all",result.publicTop10],["live:all",result.live],["verified:all",result.overall],...CHAINS.flatMap(c=>[["autonomous:"+c,result.publicTop10ByChain[c]],["live:"+c,result.liveByChain[c]],["verified:"+c,result.chains[c]]])])for(const e of rows)snapshots[e.key].ranks[view]={rank:e.rank,previousRank:e.previousRank};
 // Private Worker persistence input; never included in JSON response.
 Object.defineProperty(result,"alphaObservations",{value:snapshots,enumerable:false});return result;
}
export function rankingChanges(previous,next){
 const a=new Map((previous?.overall??[]).map(e=>[e.key,e])),b=new Map(next.overall.map(e=>[e.key,e]));
 return {at:next.at,entered:[...b.values()].filter(e=>!a.has(e.key)),removed:[...a.values()].filter(e=>!b.has(e.key)).map(e=>({...e,reason:next.alphaObservations?.[e.key]?.critical?.length?"Quarantined: "+next.alphaObservations[e.key].critical.join("; "):"No longer in top 10; evidence may have expired or been outranked"})),moved:[...b.values()].filter(e=>a.has(e.key)&&a.get(e.key).rank!==e.rank).map(e=>({key:e.key,name:e.name,from:a.get(e.key).rank,to:e.rank}))};
}
export function rankingKeyboard(view="all",mode="live",rows=[]){
 const buttons=rows.slice(0,10).map(e=>[{text:((mode==="pending"||mode==="refresh")?"View ":(e.rank?"#"+e.rank+" ":""))+String(e.name).slice(0,36)+((mode==="pending"||mode==="refresh")?"":" · "+(e.alpha?.rankScore??e.score)+"/100"),callback_data:"/rank "+(e.network==="solana"?"s":e.network==="bsc"?"b":"e")+" "+e.mint}]);
 return {inline_keyboard:[[{text:"Overall Top 10",callback_data:"/top10 all"},{text:"Solana",callback_data:"/top10 solana"}],[{text:"BNB Chain",callback_data:"/top10 bsc"},{text:"Ethereum",callback_data:"/top10 ethereum"}],[{text:"Live research",callback_data:"/top10 "+view+" live"},{text:"Strict verified",callback_data:"/top10 "+view+" verified"}],[{text:"Refresh pending",callback_data:"/alpha "+view+" refresh"},{text:"Research queue",callback_data:"/alpha "+view+" pending"}],[{text:"Competitive history",callback_data:"/alpha history"}],...buttons,[{text:"📱 Open Mini App",web_app:{url:"https://gemradar-ai.vercel.app/?view=top10&network="+view}},{text:"Website",url:"https://gemradar-ai.vercel.app/?view=top10"}],[{text:"Home",callback_data:"/start"}]]};
}
export function rankingDetailKeyboard(e,lang="en"){const links=[["Website (claim)",e.socials?.website],["X (claim)",e.socials?.x],["Telegram (claim)",e.socials?.telegram],["DEX Screener",e.links?.dex],["Explorer",e.links?.explorer]].filter(([,url])=>safeClaim(url)).map(([text,url])=>({text,url}));const chain=e.network==="solana"?"s":e.network==="bsc"?"b":"e";const detailUrl="https://gemradar-ai.vercel.app/?view=top10&network="+(e.network??"solana")+"&mint="+(e.mint??"");const actions=[{text:lang==="hi"?"⭐ वॉचलिस्ट सेव":"⭐ Save Watchlist",callback_data:"/watch "+(e.mint??"")},{text:lang==="hi"?"🌐 English Report":"🌐 हिन्दी रिपोर्ट",callback_data:(lang==="hi"?"/rank ":"/rankhi ")+chain+" "+(e.mint??"")}];return {inline_keyboard:[...links.map(x=>[x]),actions,[{text:"📱 Open Mini App",web_app:{url:detailUrl}},{text:"Website",url:"https://gemradar-ai.vercel.app/?view=top10"}],[{text:"Top 10",callback_data:"/top10"}]]};}
export function demoResult(){
 // Pure synthetic test, never stored, never sent as a live pick, no token addresses or links returned.
 const now=Date.parse("2026-01-01T00:00:00Z"),at=new Date(now).toISOString(),mk=(mint,name,move)=>({mint,name,chainBlockTime:at,checkedAt:at,transactionConfirmed:true,authorities:{mintRevoked:true,freezeRevoked:true},holders:{complete:true,top10OwnerPct:10},creatorHoldingPct:1,insiderPct:1,sniperPct:1,bundlerPct:1,assessment:{flags:[]},sellability:{state:"route-quoted",checkedAt:at,priceImpactPct:1},jupiterAudit:{checkedAt:at,organicScore:80,suspicious:false},market:{priceUsd:1,checkedAt:at,liquidityUsd:10000,change5m:move},socialEvidence:{website:"https://example.org",x:"https://x.com/example",telegram:"https://t.me/examplegroup"}});
 const A=mk("A".repeat(44),"DEMO A",12),B=mk("B".repeat(44),"DEMO B",20),C=mk("C".repeat(44),"DEMO C",30);
 const review=e=>({status:"reviewed",network:"solana",mint:e.mint,checkedAt:at,xBadge:"blue",xBadgeCheckedAt:at,teamVerified:true,productVerified:true,socialsVerified:true,walletHistoryVerified:true,contractMatchVerified:true,telegramActive:true,socials:e.socialEvidence,sources:["team","product","badge","contract","wallet-history","community"].map((kind,i)=>({kind,publisher:"Synthetic fixture",url:"https://"+(i%2?"example.net":"example.com")+"/"+kind}))});
 const first=rankPicks([A,B,C],[review(A),review(B)],now),second=rankPicks([{...A,sellability:{state:"no-route-returned"}},B,C],[review(A),review(B),review(C)],now),change=rankingChanges(first,second);
 return {first:first.overall.map(e=>e.name+" "+e.score),second:second.overall.map(e=>e.name+" "+e.score),entered:change.entered.map(e=>e.name),removed:change.removed.map(e=>e.name),rejected:first.pending.map(e=>e.name)};
}
