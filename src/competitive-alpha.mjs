import {assess,summarize,views} from "./core.mjs";
// Persistent competitive research. All inputs are existing observed records.
import {assessPick,key} from "./ranking.mjs";
import {alphaScores,alphaSnapshot,marketSample,retainAdverseSell} from "./early-alpha.mjs";
import {socialProfile} from "./social.mjs";
import {priceRange} from "./ui.mjs";
import {hasResolvedIdentity,isPoolMintMismatch,sanitizeIdentityLabel} from "./token-identity.mjs";
export const V4="persistent-alpha-v4";
export const V4_CONFIG=Object.freeze({watch:{growth:30,entry:30,confidence:40},elite:{security:85,growth:75,entry:75,confidence:85},activeCap:240,archiveCap:1200,retentionDays:7,archiveDays:30,batch:30,refreshMs:120000,margin:3,confirmations:2,largeAdvantage:8});
export const chains=["solana","bsc","ethereum"];
const finite=Number.isFinite,stamp=x=>Date.parse(x??""),iso=x=>new Date(x).toISOString();
const newer=(a,b)=>finite(stamp(a))&&(!finite(stamp(b))||stamp(a)>stamp(b));
export function validCandidate(e){const c=e?.network??"solana",m=e?.mint;return chains.includes(c)&&typeof m==="string"&&(c==="solana"?/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(m):/^0x[0-9a-fA-F]{40}$/.test(m));}
const dated=(x,t)=>{const a=stamp(x);return finite(a)&&a<=t;};
const marketTime=e=>Math.max(0,...[e?.market?.checkedAt,e?.liveMarket?.checkedAt,e?.curveValue?.checkedAt].map(stamp).filter(finite));
const badSell=x=>["blocked","no-route-returned","high-impact"].includes(x?.state);
const profile=e=>["profile-pool","provider-pool"].includes(e.kind);
export function mergeCandidate(old,incoming,now=Date.now()){
 if(!validCandidate(incoming)||old&&key(old)!==key(incoming))return old??null;
 const n={...incoming,network:incoming.network??"solana",mint:(incoming.network??"solana")==="solana"?incoming.mint:incoming.mint.toLowerCase()};
 const out=old?{...old}:{...n};
 const observed=[n.observedAt,n.checkedAt,n.market?.checkedAt,n.liveMarket?.checkedAt].filter(x=>dated(x,now)).sort((a,b)=>stamp(a)-stamp(b)).at(-1);
 const first=[old?.firstObserved,n.firstObserved,n.observedAt,n.checkedAt,n.market?.checkedAt].filter(x=>dated(x,now)).sort((a,b)=>stamp(a)-stamp(b))[0]??null;
 if(!first)return old??null;
 out.firstObserved=first;out.lastSeen=old?newer(observed,old.lastSeen)?observed:old.lastSeen??observed??first:n.lastSeen??observed??first;
 // Discovery metadata cannot advance security freshness or erase evidence.
 if(!old||(!profile(n)&&newer(n.checkedAt,old.checkedAt))){
   for(const [k,v] of Object.entries(n))if(v!==undefined&&v!==null&&!["market","liveMarket","sellability","jupiterAudit","thirdPartyRisk","assessment","authorities","evmContractAudit","holders","creatorHoldingPct","insiderPct","sniperPct","bundlerPct","priceRange","priceHistory"].includes(k))out[k]=v;
   for(const k of ["authorities","evmContractAudit","holders","creatorHoldingPct","insiderPct","sniperPct","bundlerPct","assessment"]){
     if(n[k]!=null)out[k]=n[k];
   }
   // A chain refresh with unknown controls or incomplete holders is not clearance.
   if(old?.authorities?.mintRevoked===false&&n.authorities?.mintRevoked!==true)out.authorities={...out.authorities,mintRevoked:false};
   if(old?.authorities?.freezeRevoked===false&&n.authorities?.freezeRevoked!==true)out.authorities={...out.authorities,freezeRevoked:false};
   if(old?.evmContractAudit?.ownerControlsClear===false&&!(n.evmContractAudit?.complete&&n.evmContractAudit.ownerControlsClear===true))out.evmContractAudit=old.evmContractAudit;
   if(old?.holders?.top10OwnerPct>20&&!(n.holders?.complete&&finite(n.holders.top10OwnerPct)))out.holders=old.holders;
   if(old?.creatorHoldingPct>5&&!finite(n.creatorHoldingPct))out.creatorHoldingPct=old.creatorHoldingPct;
   if(old?.assessment?.flags?.length){const freshFull=n.transactionConfirmed===true&&n.authorities?.mintRevoked===true&&n.authorities?.freezeRevoked===true&&n.holders?.complete===true&&finite(n.creatorHoldingPct)&&Array.isArray(n.assessment?.flags)&&!n.enrichmentError;if(!freshFull)out.assessment={...out.assessment,flags:[...new Set([...(old.assessment.flags??[]),...(out.assessment?.flags??[])])]};}
 }
 for(const k of ["market","liveMarket","curveValue","onChainCurve","curveMovement"]){const v=n[k];if(v&&(!out[k]||newer(v.checkedAt,out[k]?.checkedAt)||(k==="onChainCurve"||k==="curveMovement")&&!profile(n)&&newer(n.checkedAt,old?.checkedAt)))out[k]=v;}
 for(const k of ["publicSocial","providerSocial","metadataClaims","metadataJsonClaims"]){if(n[k]&&(!out[k]||newer(n[k].checkedAt,out[k]?.checkedAt)))out[k]=n[k];}
 if(n.socialEvidence&&!out.socialEvidence)out.socialEvidence=n.socialEvidence;
 if(n.sellability&&(badSell(n.sellability)||newer(n.sellability.checkedAt,out.sellability?.checkedAt))){const prior=out.sellability,sameSource=prior?.source===n.sellability.source;out.sellability=badSell(prior)&&!badSell(n.sellability)&&(!sameSource||!newer(n.sellability.checkedAt,prior.checkedAt))?prior:retainAdverseSell(prior,n.sellability);}
 if(n.jupiterAudit&&(n.jupiterAudit.suspicious===true||newer(n.jupiterAudit.checkedAt,out.jupiterAudit?.checkedAt))){if(out.jupiterAudit?.suspicious!==true||n.jupiterAudit.suspicious===false||n.jupiterAudit.suspicious===true)out.jupiterAudit=n.jupiterAudit;}
 if(n.thirdPartyRisk&&(n.thirdPartyRisk.materialFlag===true||newer(n.thirdPartyRisk.fetchedAt,out.thirdPartyRisk?.fetchedAt)))if(out.thirdPartyRisk?.materialFlag!==true||typeof n.thirdPartyRisk.materialFlag==="boolean")out.thirdPartyRisk=n.thirdPartyRisk;
 out.links={...out.links,...n.links};out.poolCreatedAt=out.poolCreatedAt??n.poolCreatedAt??null;
 const m=marketSample(out,now);const prior=old?.competitiveSamples??n.competitiveSamples??[];
 const samples=[...prior];if(m?.venue&&m.source&&m.price>0&&!samples.some(x=>x.at===m.at&&x.venue===m.venue&&x.source===m.source))samples.push(m);
 out.competitiveSamples=samples.sort((a,b)=>stamp(a.at)-stamp(b.at)).filter(x=>now-stamp(x.at)<=86400000).slice(-48);
 const same=m?out.competitiveSamples.filter(x=>x.venue===m.venue&&x.source===m.source):[];
 if(same.length>=2)out.priceRange=priceRange(same.map(x=>({at:x.at,venue:x.venue,price:x.price})));else if(n.priceRange&&!old)out.priceRange=n.priceRange;
 return out;
}
// Exact original venue; only establish a new venue when no pair-specific baseline exists.
export function refreshFromPairs(e,pairs,now=Date.now()){
 if(!validCandidate(e)||!Array.isArray(pairs))return null;
 const c=e.network??"solana",norm=x=>c==="solana"?x:String(x??"").toLowerCase();
 const old=[e.liveMarket,e.market].filter(x=>x?.pairAddress&&!String(x.source??"").includes("aggregate liquidity")).sort((a,b)=>stamp(b.checkedAt)-stamp(a.checkedAt))[0];
 const usable=pairs.filter(p=>p?.chainId===c&&norm(p.baseToken?.address)===norm(e.mint)&&typeof p.pairAddress==="string"&&(!old||norm(p.pairAddress)===norm(old.pairAddress))&&p.pairAddress.length>0&&["string","number"].includes(typeof p.priceUsd)&&Number.isFinite(Number(p.priceUsd))&&Number(p.priceUsd)>0&&(!p.volume||Object.values(p.volume).every(x=>finite(x)&&x>=0))&&finite(p.liquidity?.usd)&&p.liquidity.usd>=0);
 const p=usable.sort((a,b)=>b.liquidity.usd-a.liquidity.usd)[0];if(!p)return null;
 const n=x=>finite(x)?x:null;
 return {...e,...(!sanitizeIdentityLabel(e.name,e.mint)&&sanitizeIdentityLabel(p.baseToken?.name,e.mint)?{name:sanitizeIdentityLabel(p.baseToken.name,e.mint).slice(0,80)}:{}),...(!sanitizeIdentityLabel(e.symbol,e.mint)&&sanitizeIdentityLabel(p.baseToken?.symbol,e.mint)?{symbol:sanitizeIdentityLabel(p.baseToken.symbol,e.mint).slice(0,24)}:{}),liveMarket:{pairAddress:p.pairAddress,source:old&&["DEX Screener","DEX Screener batched market observation"].includes(old.source)?old.source:"DEX Screener batched market observation",checkedAt:iso(now),priceUsd:Number(p.priceUsd),liquidityUsd:p.liquidity.usd,marketCap:n(p.marketCap),fdv:n(p.fdv),volume5m:n(p.volume?.m5),buys5m:n(p.txns?.m5?.buys),sells5m:n(p.txns?.m5?.sells),change5m:n(p.priceChange?.m5),socialClaims:{websites:p.info?.websites??[],socials:p.info?.socials??[]}},poolCreatedAt:e.poolCreatedAt??(finite(p.pairCreatedAt)&&p.pairCreatedAt<=now?iso(p.pairCreatedAt):null)};
}
export function refreshSelection(rows,now,protectedKeys,limit=30){
 const due=rows.filter(x=>stamp(x.due)<=now),order=(a,b)=>stamp(a.due)-stamp(b.due)||stamp(a.lastAttempt)-stamp(b.lastAttempt);
 const leaders=due.filter(x=>protectedKeys.has(x.k)).sort(order),other=due.filter(x=>!protectedKeys.has(x.k)).sort(order);
 return [...leaders.slice(0,Math.ceil(limit/2)),...other.slice(0,Math.floor(limit/2)),...leaders.slice(Math.ceil(limit/2)),...other.slice(Math.floor(limit/2))].slice(0,limit);
}
export function evictionPlan(rows,protectedKeys,now,cfg=V4_CONFIG){
 const active=rows.filter(x=>x.state!=="ARCHIVED"),eligible=active.filter(x=>!protectedKeys.has(x.k)).sort((a,b)=>stamp(a.lastSeen)-stamp(b.lastSeen)),out=[];
 for(const x of eligible)if(now-stamp(x.lastSeen)>cfg.retentionDays*86400000)out.push({k:x.k,reason:"RETENTION_EXPIRED"});
 const seen=new Set(out.map(x=>x.k));let excess=active.length-out.length-cfg.activeCap;
 // Reserve up to 12 active positions per chain for discovery, never for live ranks.
 const counts=new Map();
 for(const r of active)if(!seen.has(r.k))counts.set(r.chain,(counts.get(r.chain)??0)+1);
 const floor=Math.min(12,Math.floor(cfg.activeCap/3));
 for(const x of eligible)if(excess>0&&!seen.has(x.k)&&(!x.chain||counts.get(x.chain)>floor)){
  out.push({k:x.k,reason:"ARCHIVED_CAPACITY"});counts.set(x.chain,counts.get(x.chain)-1);excess--;
 }
 return out;
}
const scoresOf=a=>Object.fromEntries(Object.entries(a?.scores??{}).map(([k,v])=>[k,v.score]));
const meet=(s,t)=>Object.entries(t).every(([k,v])=>finite(s[k])&&s[k]>=v);
const compare=(a,b)=>b.alpha.rankScore-a.alpha.rankScore||b.alpha.scores.confidence.score-a.alpha.scores.confidence.score||b.alpha.scores.security.score-a.alpha.scores.security.score||b.alpha.scores.growth.score-a.alpha.scores.growth.score;
export function competitiveRank(rows,reviews=[],now=Date.now(),previous={},cfg=V4_CONFIG){
 const unique=new Map();for(const e of rows)if(validCandidate(e))unique.set(key(e),mergeCandidate(unique.get(key(e)),e,now));
 const rmap=new Map(reviews.map(r=>[key(r),r])),all=[];
 for(const [k,e] of unique){if(!e)continue;const base=assessPick(e,rmap.get(k),now),prior=previous[k]??e.competitiveRiskMemory,m=marketSample(e,now);
 // Use earlier comparable observation, not arrival order. Keep liquidity decline reference.
 const older=e.competitiveSamples?.filter(x=>m?.venue===x.venue&&m?.source===x.source&&stamp(x.at)<stamp(m.at)&&now-stamp(x.at)<=3600000).at(0);
 const a=alphaScores(e,base,{...prior,market:older??prior?.market},now);
 const s=scoresOf(a),critical=a.critical.length>0,liq=m?.venue?.startsWith("curve:")?500:5000,p=socialProfile(e);
 const identityResolved=hasResolvedIdentity(e),poolMismatch=isPoolMintMismatch(e);
 const watch=identityResolved&&!poolMismatch&&!!m&&finite(m.liquidity)&&m.liquidity>=liq&&[p.website,p.x,p.telegram,p.discord,p.github].some(Boolean)&&meet(s,cfg.watch)&&!critical;
 const eligible=identityResolved&&!poolMismatch&&base.qualified&&meet(s,cfg.elite)&&!critical;
 const decision=assess({base,market:m,critical:a.critical,eligible,now,token:e});
 const elite=cfg.strict?decision.state==="eligible"&&identityResolved&&!poolMismatch:eligible;
 const priorWindow=e.competitiveSamples?.find(x=>m?.venue&&m.venue===x.venue&&x.source===m.source&&stamp(m.at)-stamp(x.at)>=300000&&stamp(m.at)-stamp(x.at)<=360000&&finite(x.change5m));
 const acceleration=priorWindow&&finite(m.change5m)?m.change5m-priorWindow.change5m:null;
 const lifecycle=critical?"QUARANTINED":elite?"ELITE_ELIGIBLE":watch?"WATCHLIST_ELIGIBLE":!m&&(prior?.market||marketTime(e))?"REFRESH_PENDING":marketTime(e)?"RESEARCH_PENDING":"DISCOVERED";
 const reason=poolMismatch?"Contract is a liquidity pool/pair rather than a token":!identityResolved?"Token identity resolution pending (diagnostic queue)":critical?a.critical.join("; "):cfg.strict&&!elite?decision.next:!m?"Fresh market observation unavailable; refresh scheduled":elite?"All original strict gates and v4 thresholds passed":watch?"Fresh market, liquidity, social claim and v4 thresholds met":"Below threshold or incomplete evidence";
 const thresholdReasons=[...Object.entries(cfg.watch).filter(([k,v])=>s[k]<v).map(([k,v])=>k+" "+s[k]+"/"+v+" watchlist minimum"),...(!m?["Fresh market observation missing"]:[]),...(!identityResolved?["Token identity pending"]:[]),...(poolMismatch?["Pool contract mismatch"]:[])];
 const lastRank=prior?.ranks?.["live:all"]?.rank??prior?.ranks?.["verified:all"]?.rank??prior?.lastRank??null;
 all.push({...base,autonomousQualified:base.autonomousQualified&&!critical&&!poolMismatch&&identityResolved&&base.publicExpiresAt>now&&!["PRICE_CONFLICT","CONFLICT"].includes(decision.reason),decision,acceleration,identityResolved,isPoolContract:poolMismatch,identityStatus:poolMismatch?"pool-mismatch":identityResolved?"resolved":(e.identityStatus??"pending"),createdAt:e.network==="solana"?e.chainBlockTime:e.tokenCreatedAt,alpha:{...a,policy:V4},lifecycle,decisionReason:reason,lastRank,previousRank:lastRank,qualified:elite,liveLead:!cfg.strict&&watch&&!elite,watchlistEligible:watch,priceUsd:m?.price??null,priceAt:m?.at??null,lastKnownPrice:e.liveMarket?.priceUsd??e.market?.priceUsd??e.curveValue?.priceUsd??null,lastKnownPriceAt:e.liveMarket?.checkedAt??e.market?.checkedAt??e.curveValue?.checkedAt??null,liquidityUsd:m?.liquidity??null,marketCap:m?.valuationKind==="market cap"?m.valuation:null,impliedValue:m?.valuationKind!=="market cap"?m?.valuation??null:null,valuationKind:m?.valuationKind??null,firstObserved:e.firstObserved,lastSeen:e.lastSeen,liveReasons:thresholdReasons,reasons:[...new Set([...base.reasons,...thresholdReasons,...a.critical])],riskState:critical?"Quarantined — adverse evidence":base.riskState,symbol:e.symbol??null,socials:{...base.socials,discord:p.discord,github:p.github},socialObservations:p.observations??{},walletIntelligence:e.walletIntelligence??null,creatorIntelligence:e.creatorIntelligence??null});
 }
 const streaks={};
 function rank(input,view){
   const eligible=input.slice().sort((a,b)=>compare(a,b)||a.key.localeCompare(b.key)),incumbents=eligible.filter(e=>previous[e.key]?.ranks?.[view]).sort(compare).slice(0,10);
   const selected=[...incumbents];
   for(const ch of eligible.filter(e=>!incumbents.includes(e))){
     if(selected.length<10){selected.push(ch);continue;}
     selected.sort(compare);const weak=selected.at(-1),diff=ch.alpha.rankScore-weak.alpha.rankScore,id=view+"|"+weak.key;
     const old=previous[ch.key]?.streaks?.[id],a=ch.alpha.market?.at,b=weak.alpha.market?.at;
     const distinct=!!a&&!!b&&newer(a,old?.challengerAt)&&newer(b,old?.incumbentAt);
     const count=diff>=cfg.margin?(old?.count??0)+(distinct?1:0):0;
     (streaks[ch.key]??={})[id]={count,challengerAt:distinct?a:old?.challengerAt,incumbentAt:distinct?b:old?.incumbentAt};
     if(diff>=cfg.largeAdvantage||diff>=cfg.margin&&count>=cfg.confirmations){selected.pop();selected.push(ch);}
   }
   const list=selected.sort(compare);let pos=0;
   return list.map((e,i)=>{if(!i||compare(e,list[i-1])!==0)pos=i+1;const prev=previous[e.key]?.ranks?.[view];return {...e,rank:pos,previousRank:prev?.rank===pos?prev.previousRank??pos:prev?.rank??e.lastRank,newEntry:!prev,tied:!!(i&&compare(e,list[i-1])===0)||!!(list[i+1]&&compare(e,list[i+1])===0)};});
 }
 const live=all.filter(x=>x.liveLead),elite=all.filter(x=>x.qualified),watchlistAll=all.filter(x=>x.watchlistEligible&&!x.qualified),diagnosticQueue=all.filter(x=>!x.identityResolved||x.isPoolContract).sort(compare),refresh=all.filter(x=>x.lifecycle==="REFRESH_PENDING"&&x.identityResolved&&!x.isPoolContract),pending=all.filter(x=>!x.liveLead&&!x.qualified&&x.lifecycle!=="REFRESH_PENDING").sort(compare);
 const result={policy:V4,config:cfg,at:iso(now),evaluated:all.length,liveCount:live.length,qualified:elite.length,watchlistCount:watchlistAll.length,watchlist:rank(watchlistAll,"watchlist:all"),watchlistByChain:Object.fromEntries(chains.map(c=>[c,rank(watchlistAll.filter(x=>x.network===c),"watchlist:"+c)])),diagnosticQueue:diagnosticQueue.slice(0,50),live:rank(live,"live:all"),overall:rank(elite,"verified:all"),liveByChain:Object.fromEntries(chains.map(c=>[c,rank(live.filter(x=>x.network===c),"live:"+c)])),chains:Object.fromEntries(chains.map(c=>[c,rank(elite.filter(x=>x.network===c),"verified:"+c)])),refresh:refresh.slice(0,30),refreshByChain:Object.fromEntries(chains.map(c=>[c,refresh.filter(x=>x.network===c).slice(0,30)])),pending:pending.slice(0,30),pendingByChain:Object.fromEntries(chains.map(c=>[c,pending.filter(x=>x.network===c).slice(0,30)])),countsByChain:Object.fromEntries(chains.map(c=>[c,Object.fromEntries(["DISCOVERED","RESEARCH_PENDING","WATCHLIST_ELIGIBLE","ELITE_ELIGIBLE","REFRESH_PENDING","QUARANTINED"].map(s=>[s,all.filter(x=>x.network===c&&x.lifecycle===s).length]))])),diagnostics:{},warning:"Unverified research, not investment picks. No guarantee of returns. Elite retains original 24h gate."};
 const snapshots=Object.fromEntries(all.map(e=>[e.key,{...alphaSnapshot(e),decision:e.decision,policy:V4,lifecycle:e.lifecycle,reason:e.decisionReason,rankScore:e.alpha.rankScore,lastRank:e.lastRank,ranks:{},streaks:streaks[e.key]??{}}]));
 for(const [view,list] of [["live:all",result.live],["verified:all",result.overall],...chains.flatMap(c=>[["live:"+c,result.liveByChain[c]],["verified:"+c,result.chains[c]]])])for(const e of list){snapshots[e.key].ranks[view]={rank:e.rank,previousRank:e.previousRank};snapshots[e.key].lastRank=e.rank;}
 for(const e of all)for(const reason of e.liveReasons)result.diagnostics[reason]=(result.diagnostics[reason]??0)+1;
 if(cfg.strict){
  // Public research and reviewed alerts use distinct cohorts and rank histories.
  const research=all.filter(x=>x.autonomousQualified).map(x=>({...x,
   priceUsd:x.livePriceUsd,priceAt:x.livePriceAt,liquidityUsd:x.liveLiquidityUsd,marketCap:x.liveMarketCap}));
  result.autonomousCount=research.length;
  result.publicTop10ByChain={};
  for(const chain of ["all",...chains]){
   const view="autonomous:"+chain;
   const ranked=rank(chain==="all"?research:research.filter(x=>x.network===chain),view);
   if(chain==="all")result.publicTop10=ranked;
   else result.publicTop10ByChain[chain]=ranked;
   for(const e of ranked)snapshots[e.key].ranks[view]={rank:e.rank,previousRank:e.previousRank};
  }
  result.intelligence=summarize(all);
  const momentumPool=all.filter(x=>x.autonomousQualified&&!x.isPoolContract);
  result.views=Object.fromEntries(["all",...chains].map(c=>[c,views(c==="all"?result.overall:result.chains[c],now,c==="all"?momentumPool:momentumPool.filter(x=>x.network===c))]));
  // Public Top 10 and Telegram /top10 use the autonomous public cohort. Gems
  // and overall remain independently reviewed elite rows.
  for(const c of ["all",...chains])result.views[c].live=c==="all"?result.publicTop10:result.publicTop10ByChain[c];
  result.live=result.publicTop10;
  result.liveByChain=result.publicTop10ByChain;
  result.liveCount=result.publicTop10.length;
 }
 Object.defineProperty(result,"alphaObservations",{value:snapshots,enumerable:false});Object.defineProperty(result,"allCandidates",{value:all,enumerable:false});return result;
}
export function decisionEvents(before,after,at){
 const out=[];
 for(const [k,n] of Object.entries(after)){const p=before[k],views=new Set([...Object.keys(p?.ranks??{}),...Object.keys(n.ranks??{})]);if(!views.size)views.add("cohort");
 for(const view of views){const old=p?.ranks?.[view]?.rank??null,next=n.ranks?.[view]?.rank??null,delta=n.rankScore-(p?.rankScore??n.rankScore);
 if(p&&old===next&&p.lifecycle===n.lifecycle&&Math.abs(delta)<3&&JSON.stringify(p.critical)===JSON.stringify(n.critical))continue;
 const comparable=p?.market?.venue&&p.market.venue===n.market?.venue&&p.market.source===n.market?.source;
 let code=n.lifecycle==="QUARANTINED"?(n.critical?.some(x=>x.includes("liquidity declined"))?"LIQUIDITY_COLLAPSE":"CRITICAL_RISK"):p?.lifecycle==="QUARANTINED"?"RISK_RESOLVED":n.lifecycle==="REFRESH_PENDING"?"DATA_STALE":old!=null&&next==null?["WATCHLIST_ELIGIBLE","ELITE_ELIGIBLE"].includes(n.lifecycle)?"OUTRANKED_BY_STRONGER_CANDIDATE":"BELOW_THRESHOLD":next!=null&&old==null?p?"RESEARCH_RECOVERED":"NEW_ELIGIBLE":delta>0?"SCORE_IMPROVEMENT":delta<0?"SCORE_DETERIORATION":"UNKNOWN";
 const challenger=code==="OUTRANKED_BY_STRONGER_CANDIDATE"?Object.entries(after).filter(([id,x])=>id!==k&&x.ranks?.[view]&&!before[id]?.ranks?.[view]&&x.rankScore>n.rankScore).sort((a,b)=>b[1].rankScore-a[1].rankScore)[0]:null;
 if(code==="OUTRANKED_BY_STRONGER_CANDIDATE"&&!challenger)code="UNKNOWN";
 out.push({policy:V4,at,key:k,view,code,reason:n.reason,oldRank:old,newRank:next,oldScores:p?.scores??null,newScores:n.scores,oldComposite:p?.rankScore??null,newComposite:n.rankScore,oldMarket:comparable?p.market:null,newMarket:n.market??null,challenger:challenger?{key:challenger[0],score:challenger[1].rankScore}:null});
 }}
 return out;
}
