// Early Alpha v3: evidence scores, not safety or return probabilities.
export const ALPHA_POLICY="early-alpha-v3";
export const DEFAULT_ALPHA=Object.freeze({priorityMinutes:60,minValuation:5000,maxValuation:50000,maxCreator:5,maxTop10:20,freshMs:180000,marketFreshMs:240000});
export const HORIZONS=[5,15,60,360,1440,10080];
const finite=x=>typeof x==="number"&&Number.isFinite(x);
const positive=x=>finite(x)&&x>0;
const between=(x,a,b)=>finite(x)&&x>=a&&x<=b;
const clamp=x=>Math.max(0,Math.min(1,x));
const age=(s,now)=>{const x=now-Date.parse(s??"");return finite(x)&&x>=0?x:null;};
const fresh=(s,now,max)=>{const a=age(s,now);return a!==null&&a<=max;};
const component=(label,max,fraction,detail)=>({label,max,points:fraction===null?0:Math.round(max*clamp(fraction)*100)/100,status:fraction===null?"unknown":fraction===0?"not-met":"observed",detail});
const score=(parts)=>({score:Math.round(parts.reduce((s,p)=>s+p.points,0)),parts,coverage:Math.round(parts.filter(p=>p.status!=="unknown").reduce((s,p)=>s+p.max,0))});
const bool=x=>typeof x==="boolean"?Number(x):null;
const safeWithin=(x,max)=>finite(x)?Number(between(x,0,max)):null;
export function marketSample(e,now=Date.now(),cfg=DEFAULT_ALPHA){
 const chain=e.network??"solana",m=e.market??{},l=e.liveMarket??{},v=e.curveValue??{};
 const p=[l,m].filter(x=>fresh(x.checkedAt,now,cfg.marketFreshMs)&&positive(x.priceUsd)).sort((a,b)=>Date.parse(b.checkedAt)-Date.parse(a.checkedAt))[0]??null;
 if(p){return {at:p.checkedAt,price:p.priceUsd,venue:p.pairAddress&&!String(p.source??"").includes("aggregate liquidity")?"dex:"+p.pairAddress:null,source:p.source??null,liquidity:finite(p.liquidityUsd)&&p.liquidityUsd>=0?p.liquidityUsd:null,valuation:positive(p.marketCap)?p.marketCap:positive(p.fdv)?p.fdv:null,valuationKind:positive(p.marketCap)?"market cap":positive(p.fdv)?"FDV":null,change5m:finite(p.change5m)?p.change5m:null};}
 if(chain==="solana"&&e.onChainCurve?.complete===false&&fresh(v.checkedAt,now,cfg.marketFreshMs)&&positive(v.priceUsd))return {at:v.checkedAt,price:v.priceUsd,venue:e.curveAddress&&v.quoteAsset?"curve:"+e.curveAddress+":"+v.quoteAsset:null,source:"On-chain curve",liquidity:finite(v.realQuoteReservesUsd)&&v.realQuoteReservesUsd>=0?v.realQuoteReservesUsd:null,valuation:positive(v.impliedSupplyValueUsd)?v.impliedSupplyValueUsd:null,valuationKind:"implied supply value",change5m:null};
 return null;
}
export function criticalFindings(e,s,previous,now=Date.now(),cfg=DEFAULT_ALPHA){
 const out=[],add=(ok,reason)=>{if(ok)out.push(reason);};
 add(e.authorities?.mintRevoked===false||e.authorities?.freezeRevoked===false,"Active mint/freeze authority");
 add(e.evmContractAudit?.ownerControlsClear===false,"Dangerous EVM owner controls");
 add(e.thirdPartyRisk?.materialFlag===true,"Material third-party risk");
 add(e.jupiterAudit?.suspicious===true,"Suspicious provider activity");
 add(["blocked","no-route-returned","high-impact"].includes(e.sellability?.state),"Blocked or high-impact sell route");
 add(finite(e.sellability?.sellTax)&&e.sellability.sellTax>=20,"Severe sell tax");
 const creatorPct=finite(e.creatorHoldingPct)?e.creatorHoldingPct:finite(e.devHolderPct)?e.devHolderPct:null;
 add(finite(creatorPct)&&creatorPct>cfg.maxCreator,"Creator concentration above threshold");
 add(finite(e.holders?.top10OwnerPct)&&e.holders.top10OwnerPct>cfg.maxTop10,"Top ten owner concentration above threshold");
 for(const [k,max] of [["insiderPct",5],["sniperPct",5],["bundlerPct",10]])add(finite(e[k])&&e[k]>max,k+" above threshold");
 if(Array.isArray(e.assessment?.flags))for(const flag of e.assessment.flags)if(typeof flag==="string")out.push(flag.slice(0,160));
 const ref=previous?.liquidityReference??previous?.market;
 add(s?.venue&&s.venue===ref?.venue&&s.source&&s.source===ref?.source&&fresh(ref.at,now,3600000)&&positive(ref.liquidity)&&finite(s.liquidity)&&s.liquidity<=ref.liquidity*.3&&Date.parse(s.at)>Date.parse(ref.at),"Observed liquidity declined at least 70% on comparable venue");
 if(previous?.critical?.includes("Observed liquidity declined at least 70% on comparable venue")&&previous.liquidityReference&&(!s||s.venue!==ref.venue||s.source!==ref.source||!finite(s.liquidity)||s.liquidity<ref.liquidity*.7))out.push("Observed liquidity declined at least 70% on comparable venue");
 return [...new Set(out)];
}
export function alphaScores(e,base,previous=null,now=Date.now(),config={}){
 const cfg={...DEFAULT_ALPHA,...config},s=marketSample(e,now,cfg),chain=e.network??"solana";
 const recent=fresh(e.checkedAt,now,cfg.freshMs),part=id=>base.breakdown?.find(p=>p.id===id),control=part("security")?.detail?.includes("Contract controls checked")===true,exit=part("security")?.detail?.includes("Fresh sell check passed")===true;
 const reviewed=!!base.review,flags=criticalFindings(e,s,previous,now,cfg);
 const verifiedAge=chain==="solana"&&e.transactionConfirmed===true?age(e.chainBlockTime,now):chain!=="solana"&&e.evmContractAudit?.complete===true?age(e.tokenCreatedAt,now):null;
 const poolAge=age(e.poolCreatedAt,now),valuation=s?.valuation??null,liq=s?.liquidity??null,minimum=s?.venue?.startsWith("curve:")?500:5000;
 const range=e.priceRange,history=!!s?.venue&&(range?.venue===s.venue||(s.venue.startsWith("curve:")&&range?.venue==="curve:"+e.curveValue?.quoteAsset&&e.transactionConfirmed===true))&&range.samples>=2&&fresh(range.lastAt,now,cfg.marketFreshMs);
 const prior=previous?.market,comparable=!!s?.venue&&s.venue===prior?.venue&&s.source&&s.source===prior?.source&&Date.parse(s.at)>Date.parse(prior.at)&&fresh(prior.at,now,3600000);
 const growth=(a,b)=>positive(b)&&finite(a)?clamp((a/b-1)/.5):null;
 const activity=fresh(e.activity?.checkedAt,now,300000)?e.activity:null;
 const buyerGrowth=activity&&previous?.activity&&fresh(previous.activity.checkedAt,now,900000)&&Date.parse(activity.checkedAt)>Date.parse(previous.activity.checkedAt)&&activity.requestedTransactions===previous.activity.requestedTransactions&&activity.sampledTransactions===previous.activity.sampledTransactions?growth(activity.distinctBuyers,previous.activity.distinctBuyers):null;
 const org=chain==="solana"&&fresh(e.jupiterAudit?.checkedAt,now,cfg.freshMs)&&e.jupiterAudit.suspicious===false&&between(e.jupiterAudit.organicScore,0,100)?e.jupiterAudit.organicScore/100:chain!=="solana"&&recent&&e.evmContractAudit?.organicActivityVerified===true?1:null;
 const mRaw=e.liveMarket&&fresh(e.liveMarket.checkedAt,now,cfg.marketFreshMs)?e.liveMarket:fresh(e.market?.checkedAt,now,cfg.marketFreshMs)?e.market:null;
 const vol5m=finite(mRaw?.volume5m)?mRaw.volume5m:null,buys5m=finite(mRaw?.buys5m)?mRaw.buys5m:null,sells5m=finite(mRaw?.sells5m)?mRaw.sells5m:null;
 const holderCount=finite(e.holders?.holderCount)?e.holders.holderCount:finite(mRaw?.holders)?mRaw.holders:null;
 const sellVerified=["route-quoted","simulation-passed"].includes(e.sellability?.state);
 const contractClean=chain==="solana"?Boolean(e.authorities?.mintRevoked&&e.authorities?.freezeRevoked):Boolean(e.evmContractAudit?.ownerControlsClear);
 const organicDexProxy=(positive(vol5m)&&vol5m>=1000)||(positive(buys5m)&&buys5m>=10&&(!finite(sells5m)||buys5m>=sells5m))?clamp(((positive(vol5m)?clamp(vol5m/10000)*0.5:0)+(positive(buys5m)&&buys5m>=10?clamp(buys5m/40)*0.5:0))*(sellVerified&&contractClean?0.85:0.55)):null;
 const capFit=valuation===null?null:valuation>=cfg.minValuation&&valuation<=cfg.maxValuation?1:valuation>cfg.maxValuation&&valuation<=150000?0.75:valuation>150000&&valuation<=500000?0.5:valuation>500000&&valuation<=2000000?0.25:valuation>=2000&&valuation<cfg.minValuation?0.5:0;
 const capFitStrict=valuation===null?null:valuation>=cfg.minValuation&&valuation<=cfg.maxValuation?1:0;
 const buyerDemand=(buyerGrowth!==null&&org!==null)?buyerGrowth*org:(positive(buys5m)&&buys5m>=5&&(!finite(sells5m)||buys5m>sells5m))?clamp((buys5m/Math.max(1,buys5m+(sells5m??0)))*clamp(buys5m/25)):(positive(holderCount)&&holderCount>=50)?clamp(Math.log10(holderCount/10)/2)*0.5:null;
 const socialLinksCount=[e.socialEvidence?.website,e.socialEvidence?.x,e.socialEvidence?.telegram,e.publicSocial?.website,e.publicSocial?.x,e.publicSocial?.telegram].filter(x=>typeof x==="string"&&x.trim().length>0).length;
 const communityProxy=(socialLinksCount>=2&&((positive(holderCount)&&holderCount>=100)||(positive(buys5m)&&buys5m>=15)))?clamp((socialLinksCount>=3?0.4:0.25)+clamp((holderCount??0)/500)*0.6):null;
 const c=(label,max,f,detail)=>component(label,max,f,detail);
 const security=score([
 c("Contract permissions",20,recent&&control?1:null,"Chain-specific positive controls; unknown otherwise"),
 c("Exit evidence",20,exit?1:null,"Fresh positive quote/simulation; not a guaranteed execution"),
 c("Holder concentration",15,recent&&e.holders?.complete===true?safeWithin(e.holders.top10OwnerPct,cfg.maxTop10):null,"Reconciled owner addresses"),
 c("Creator holdings",10,recent?safeWithin(e.creatorHoldingPct??e.devHolderPct,cfg.maxCreator):null,"Observed creator holdings"),
 c("Developer history",10,reviewed?1:null,"Independent wallet history review, not sampled signatures"),
 c("Liquidity",10,liq===null?null:clamp(liq/minimum),"Fresh observable reserves/depth, not guaranteed exit"),
 c("Material risk checks",15,flags.length?0:recent&&Array.isArray(e.assessment?.flags)&&e.thirdPartyRisk?.materialFlag===false?1:null,"Known adverse findings override scores")
 ]);
 const growthScore=score([
 c("Utility and demand",25,reviewed&&org!==null?org:org!==null?org*(sellVerified&&contractClean?0.85:0.45):organicDexProxy,"Independent review or corroborated on-chain organic activity proxy; no demand prediction"),
 c("Early valuation",20,capFit,"Initial valuation research range; FDV/implied value explicitly labelled"),
 c("Organic buyer growth",15,buyerDemand,"Comparable buyer sample, verified buy pressure, or holder depth"),
 c("Liquidity growth",15,comparable?growth(liq,prior.liquidity):null,"Same source and venue change"),
 c("Team credibility",10,reviewed?1:null,"Independent review on record"),
 c("Community growth",10,communityProxy,"Multi-channel social presence corroborated by on-chain holders/buyers"),
 c("Sustainable momentum",5,history&&finite(range.fromLowPct)&&finite(range.belowHighPct)?(range.fromLowPct<=100&&range.belowHighPct<=30?1:0):(!history&&finite(s?.change5m)&&s.change5m>0&&s.change5m<=80&&positive(vol5m)&&vol5m>=500?0.6:null),"Comparable observed price range; not a forecast")
 ]);
 const entry=score([
 c("Confirmed token age",25,verifiedAge===null?null:verifiedAge<=cfg.priorityMinutes*60000?1:0,"Token age, never inferred from pool age"),
 c("Pool age",10,poolAge===null?null:poolAge<=cfg.priorityMinutes*60000?1:0,"Separate pool timestamp"),
 c("Bonding curve",10,e.onChainCurve?.complete===false&&between(e.onChainCurve.estimatedProgressPct,0,100)?(between(e.onChainCurve.estimatedProgressPct,10,85)?1:0):null,"Observed pre-migration progress"),
 c("Valuation",20,capFitStrict,"Initial valuation band"),
 c("Liquidity",15,liq===null?null:clamp(liq/minimum),"Venue-specific liquidity minimum"),
 c("Comparable history",5,history?1:null,"Same venue with at least two observations"),
 c("Volatility",10,history&&positive(range.low)&&positive(range.high)?Number(range.high/range.low<=2):null,"Observed high/low range"),
 c("Distance from observed high",5,history&&finite(range.belowHighPct)?Number(between(range.belowHighPct,0,30)&&range.fromLowPct<=100):null,"Avoid rewarding extreme prior pumps")
 ]);
 const reliability=s?.source?1:null,sourceAgreement=base.socialConflicts?.length?0:reviewed?1:null;
 const confidence=score([
 c("Identified market source",20,reliability,"Named exact-chain market observation"),
 c("Freshness",25,s?recent?1:.5:null,"Market timestamp and separate research freshness"),
 c("Completeness",25,(security.coverage+growthScore.coverage+entry.coverage)/300,"Coverage of underlying checks, not positive results"),
 c("Independent corroboration",20,reviewed?1:null,"Independent reviewed record, not project claims"),
 c("Provider agreement",10,sourceAgreement,"Conflicts count against confidence; unreviewed claims unknown")
 ]);
 const scores={security,growth:growthScore,entry,confidence};
 const rankScore=Math.round(.45*growthScore.score+.35*entry.score+.10*security.score+.10*confidence.score);
 const effectiveRankScore=finite(previous?.effectiveRankScore)&&Math.abs(rankScore-previous.effectiveRankScore)<2?previous.effectiveRankScore:rankScore;
 return {policy:ALPHA_POLICY,scores,rankScore,effectiveRankScore,critical:flags,liquidityReference:flags.includes("Observed liquidity declined at least 70% on comparable venue")?(previous?.liquidityReference??previous?.market??null):null,market:s,activity:activity?{checkedAt:activity.checkedAt,distinctBuyers:activity.distinctBuyers,requestedTransactions:activity.requestedTransactions,sampledTransactions:activity.sampledTransactions}:null,tokenAgeMinutes:verifiedAge===null?null:Math.floor(verifiedAge/60000),poolAgeMinutes:poolAge===null?null:Math.floor(poolAge/60000),priceHistory:history?range.points?.slice(-48)??[]:[],previousRank:previous?.rank??null,previousScores:previous?.scores?Object.fromEntries(Object.entries(previous.scores).map(([k,v])=>[k,typeof v==="number"?v:v.score])):null,entryReason:flags.length?"Quarantined: "+flags.join("; "):base.qualified?"All existing strict gates passed":base.liveLead?"Fresh market evidence and social claim; strict checks incomplete":"Research incomplete"};
}
export function alphaSnapshot(e){const a=e.alpha;return a?{key:e.key,rank:e.rank??null,market:a.market,activity:a.activity,tokenAgeMinutes:a.tokenAgeMinutes,poolAgeMinutes:a.poolAgeMinutes,effectiveRankScore:a.effectiveRankScore,scores:Object.fromEntries(Object.entries(a.scores).map(([k,v])=>[k,v.score])),critical:a.critical,exitFeasibility:e.breakdown?.some(p=>p.id==="security"&&p.detail?.includes("Fresh sell check passed"))&&fresh(e.sellCheckedAt,Date.parse(a.market?.at??""),180000)?"observed-pass":null,liquidityReference:a.liquidityReference,qualified:e.qualified,liveLead:e.liveLead}:null;}
export function upsideScenario(valuation,position,multiple,{feePct=0,slippagePct=0}={}){
 if(!positive(valuation)||!finite(position)||position<0||![2,5,10,25,50,100,201].includes(multiple)||!between(feePct,0,100)||!between(slippagePct,0,100))return null;
 const futureValuation=valuation*multiple,gross=position*multiple,net=gross*(1-feePct/100)*(1-slippagePct/100);
 if(![futureValuation,gross,net].every(finite))return null;
 return {futureValuation,gross,net,profit:net-position,assumptions:"Constant token supply; hypothetical mark value, exit liquidity not established; fees/slippage estimates, taxes excluded."};
}
// Fixed baseline and per-horizon observations. No substitute for missing samples; venue/source changes are not compared.
export function horizonOutcome(base,current,minutes,now=Date.now()){
 const due=Date.parse(base.at)+minutes*60000,tolerance=Math.max(5,Math.min(60,Math.ceil(minutes*.1)))*60000;
 if(now<due)return null;
 const s=current?.market,b=base.market,at=Date.parse(s?.at??"");
 if(s&&b?.venue&&b.venue===s.venue&&b.source&&b.source===s.source&&positive(b.price)&&positive(s.price)&&at>=due&&at<=due+tolerance&&at<=now)return {status:"observed",at:s.at,returnPct:100*(s.price/b.price-1),liquidityChangePct:positive(b.liquidity)&&finite(s.liquidity)?100*(s.liquidity/b.liquidity-1):null,critical:current.critical??[],venue:s.venue};
 if(now>due+tolerance)return {status:"missing",at:new Date(now).toISOString(),reason:"No comparable source/venue observation in window",returnPct:null,liquidityChangePct:null,critical:current?.critical??[],venueChanged:!!(s?.venue&&b?.venue&&s.venue!==b.venue)};
 return null;
}

// Historical observations are matched to the original pair, never to a replacement pool.
export function exactDexOutcome(pairs,k,base,now=Date.now()){
 const [chain,mint]=k.split(":"),b=base.market;
 if(!["solana","bsc","ethereum"].includes(chain)||!b?.venue?.startsWith("dex:")||!["DEX Screener","DEX Screener batched market observation"].includes(b.source)||!Array.isArray(pairs))return null;
 const norm=x=>chain==="solana"?x:String(x??"").toLowerCase(),pair=b.venue.slice(4);
 const p=pairs.find(x=>x?.chainId===chain&&norm(x.baseToken?.address)===norm(mint)&&norm(x.pairAddress)===norm(pair));
 if(!p)return null;
 const price=Number(p.priceUsd);
 if(!positive(price))return null;
 return {market:{at:new Date(now).toISOString(),venue:b.venue,source:b.source,price,liquidity:finite(p.liquidity?.usd)&&p.liquidity.usd>=0?p.liquidity.usd:null},critical:[],historicalMarketOnly:true};
}
export function retainAdverseSell(previous,current){
 const bad=x=>["blocked","no-route-returned","high-impact"].includes(x?.state);
 return bad(previous)&&!bad(current)&&!["route-quoted","simulation-passed"].includes(current?.state)?previous:current;
}
// Chronological holdout, with coverage separately disclosed. No training or activation.
export function alphaHoldout(rows,minutes){
 const valid=rows.filter(x=>x.minutes===minutes&&Number.isFinite(Date.parse(x.baselineAt))).sort((a,b)=>Date.parse(a.baselineAt)-Date.parse(b.baselineAt));
 const cut=Math.floor(valid.length*.7),boundary=Date.parse(valid[cut]?.baselineAt??"");
 const train=valid.slice(0,cut).filter(x=>Date.parse(x.outcome?.at??"")<boundary),test=valid.slice(cut);
 const group=a=>{const observed=a.filter(x=>x.outcome?.status==="observed"&&finite(x.outcome.returnPct));return {total:a.length,observed:observed.length,missing:a.length-observed.length,meanReturnPct:observed.length?observed.reduce((s,x)=>s+x.outcome.returnPct,0)/observed.length:null};};
 return {minutes,train:group(train),holdout:group(test),watchlist:group(test.filter(x=>x.liveLead===true)),baseline:group(test),activated:false,status:train.length>=100&&test.length>=30?"descriptive-holdout":"insufficient-data",warning:"Bounded cohort; missing outcomes may be non-random. Observed mark prices, not executable returns."};
}
