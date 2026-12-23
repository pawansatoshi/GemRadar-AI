import {selectWindow,observations} from './research-window.mjs';
// A bounded maintenance pass on the existing Radar alarm. No second scanner.
// It never promotes a token, refreshes an audit or changes a risk threshold.
import {hotBatchForMarket,hotBatchForAudit} from "./adaptive-tiers.mjs";
import {earlyRejection,isLowFrequencyObservation} from "./intelligence-modules.mjs";
import {reserveMark} from "./venue-coverage.mjs";
import {commitFinalizedScan,scanFinalizedPairs,selectEventProvider} from "./evm-events.mjs";
import {mergeCandidate,refreshFromPairs,validCandidate} from "./competitive-alpha.mjs";
import {bitgetBatchBaseInfo,bitgetMultiChainBatch} from "./provider-adapters.mjs";
import {marketSample} from "./early-alpha.mjs";
import {poolObservations} from "./multichain.mjs";
import {policy} from "./core.mjs";
import {key,EVIDENCE_TTLS} from "./ranking.mjs";
import {hasResolvedIdentity,isPoolMintMismatch,sanitizeIdentityLabel} from "./token-identity.mjs";
const iso=t=>new Date(t).toISOString();
const chains=["solana","bsc","ethereum"];
const time=e=>Date.parse(e?.liveMarket?.checkedAt??e?.curveValue?.checkedAt??"");
// Keep strict 180s curve/coverage freshness gate (covered by test/coverage.test.mjs);
// priorityDelay uses the owner-approved 240s market TTL (minus 30s margin) so affordable ticks do not fall off the cliff to heavyDelay.
const fresh=(t,now)=>t<=now&&now-t<180000;
const freshMarket=(t,now)=>t<=now&&now-t<EVIDENCE_TTLS.marketMs;
const backoffDelay=misses=>misses<2?0:Math.min(6*3600000,900000*2**(misses-2));
function mergeAuditFields(target,mark){
 const out={...target};
 if(mark.sellability&&(!out.sellability||out.sellability.state==="unknown"||Date.parse(mark.sellability.checkedAt??"")>=Date.parse(out.sellability.checkedAt??"")))out.sellability=mark.sellability;
 if(mark.thirdPartyRisk)out.thirdPartyRisk=mark.thirdPartyRisk;
 if(mark.evmContractAudit)out.evmContractAudit=mark.evmContractAudit;
 if(mark.top10OwnerPct!=null)out.top10OwnerPct=mark.top10OwnerPct;
 if(mark.devHolderPct!=null)out.devHolderPct=mark.devHolderPct;
 if(mark.holders!=null)out.holders=mark.holders;
 if(mark.securityEvidence)out.securityEvidence=mark.securityEvidence;
 if(mark.providerWarningAt)out.providerWarningAt=mark.providerWarningAt;
 if(mark.authorities)out.authorities=mark.authorities;
 if(!sanitizeIdentityLabel(out.name,out.mint)&&sanitizeIdentityLabel(mark.name,out.mint))out.name=mark.name;
 if(!sanitizeIdentityLabel(out.symbol,out.mint)&&sanitizeIdentityLabel(mark.symbol,out.mint))out.symbol=mark.symbol;
 if(mark.isPoolContract)out.isPoolContract=true;
 if(mark.identityStatus)out.identityStatus=mark.identityStatus;
 return out;
}
export function applyMark(token,mark,now){
 if(!mark||key(token)!==key(mark))return token;
 if(!fresh(time(mark),now)){
  const hasMeta=Boolean((mark.name&&!token?.name)||(mark.symbol&&!token?.symbol)||mark.isPoolContract||mark.identityStatus||mark.sellability||mark.thirdPartyRisk||mark.evmContractAudit||mark.top10OwnerPct!=null||mark.devHolderPct!=null||mark.holders!=null||mark.authorities);
  if(!hasMeta||mark.liveMarket)return token;
  return mergeAuditFields(token,mark);
 }
 if(mark.curveValue&&(!token.transactionConfirmed||mark.curveAddress!==token.curveAddress||token.onChainCurve?.complete===true))return token;
 let workingMark=mark;
 if(mark.liveMarket){
  const prior=[token.liveMarket,token.market].find(m=>m?.pairAddress&&!/aggregate/i.test(m.source));
  const syntheticBitget=typeof mark.liveMarket.pairAddress==="string"&&mark.liveMarket.pairAddress.startsWith("bitget:");
  if(prior&&prior.pairAddress!==mark.liveMarket.pairAddress){
   if(!syntheticBitget)return token;
   workingMark={...mark,liveMarket:{...mark.liveMarket,pairAddress:prior.pairAddress}};
  }
 }
 const priorSamples=Array.isArray(token.competitiveSamples)?token.competitiveSamples:[];
 const hist=Array.isArray(workingMark.sampleHistory)?workingMark.sampleHistory.filter(s=>s?.at&&s?.venue&&s?.source&&Number.isFinite(s?.price)&&s.price>0&&now-Date.parse(s.at)<=3600000):[];
 const seeded=hist.length?{...token,competitiveSamples:[...priorSamples,...hist].filter((s,i,a)=>a.findIndex(x=>x.at===s.at&&x.venue===s.venue&&x.source===s.source)===i).slice(-48)}:token;
 // No discovery timestamp or positive security facts may come from a market mark.
 const {sampleHistory:_sh,...cleanMark}=workingMark;
 const next=mergeAuditFields(mergeCandidate(seeded,{...cleanMark,firstObserved:token.firstObserved??token.observedAt},now),workingMark);
 next.lastSeen=token.lastSeen;
 return next;
}
export function coverageSummary(rows,now){
 return Object.fromEntries(chains.map(chain=>{
  const group=rows.filter(e=>e.network===chain);
  const marks=group.map(e=>marketSample(e,now)).filter(m=>m?.venue&&m.source&&!/aggregate/i.test(m.source)&&fresh(Date.parse(m.at),now));
  const latest=marks.sort((a,b)=>Date.parse(b.at)-Date.parse(a.at))[0];
  return [chain,{tracked:group.length,fresh:marks.length,provisional:marks.filter(m=>/provisional/i.test(m.source)).length,
   latestAt:latest?.at??null,source:latest?.source??null}];
 }));
}
function marketMark(e,m,extra=null){
 const {socialClaims,...market}=m;
 const providerSocial=socialClaims?.socials?.length||socialClaims?.websites?.length
  ?{links:[...(socialClaims.websites??[]).map(x=>x?.url),...(socialClaims.socials??[]).map(x=>x?.url)].filter(x=>typeof x==="string"&&x.trim()).slice(0,10),source:market.source??"Bitget Web3",checkedAt:market.checkedAt??new Date().toISOString()}
  :null;
 return {
  network:e.network,mint:e.mint,liveMarket:market,
  ...(socialClaims?{listed:{website:socialClaims.websites?.[0]?.url,
   twitter:socialClaims.socials?.find(x=>x.type==="twitter")?.url,
   telegram:socialClaims.socials?.find(x=>x.type==="telegram")?.url}}:{}),
  ...(providerSocial?{providerSocial}:{}),
  ...(/Bitget/i.test(m.source??"")?{providerShares:{at:market.checkedAt,top10:extra?.top10HolderPct??null,
    dev:extra?.devHolderPct??null,insider:extra?.insiderPct??null,sniper:extra?.sniperPct??null}}:{}),
  ...(extra?.facts?{facts:extra.facts}:{}),
  ...(extra?.warningAt?{warningAt:extra.warningAt}:{}),
  ...(extra?.providerWarningAt?{providerWarningAt:extra.providerWarningAt}:{}),
  ...(extra?.securityEvidence?{securityEvidence:extra.securityEvidence}:{}),
  ...(extra?.insiderPct!=null?{insiderPct:extra.insiderPct}:{}),
  ...(extra?.sniperPct!=null?{sniperPct:extra.sniperPct}:{}),
  ...(extra?.name?{name:extra.name}:{}),
  ...(extra?.symbol?{symbol:extra.symbol}:{}),
  ...(extra?.top10HolderPct!=null?{top10OwnerPct:extra.top10HolderPct}:{}),
  ...(extra?.devHolderPct!=null?{devHolderPct:extra.devHolderPct}:{}),
  ...(extra?.holders!=null?{holders:extra.holders}:{})
 };
}
async function evm(radar,chain,now,records,venueOnly){
 const sources=radar.eventSources(chain),provider=selectEventProvider(chain,sources,now,radar.env);
 if(!provider)return {state:"cooldown",retryAt:Math.min(...Object.values(sources).map(s=>s.retryAt??Infinity))};
 const cursor=radar.get("evm_event_cursor_"+chain);
 const candidate=records.find(e=>e.market?.pairAddress&&(
  e.poolEvent?.pairAddress===e.market.pairAddress||e.market.provisional===true));
 if(venueOnly&&!candidate)return {state:"pending",reason:"Awaiting factory pool"};
 const result=await scanFinalizedPairs(chain,cursor,{provider,venueOnly,gap:venueOnly?null:radar.get("evm_gaps_"+chain)?.[0],env:radar.env,observe:read=>reserveMark(chain,read,candidate)});
 const {rows=[],mark,recoveredRows,...info}=result;
 sources[provider]={lastAttempt:now,retryAt:info.retryAt??0,state:result.ok?"ok":"degraded",reason:result.reason??null};
 if(provider.startsWith("alchemy://")&&typeof radar.put==="function"){
  radar.put("provider_health_alchemy-"+chain,{ok:Boolean(result.ok),state:result.ok?"ok":info.retryAt?"cooldown":"degraded",reason:result.reason??null,http:info.httpStatus??null,retryAt:info.retryAt??null,at:iso(now)});
 }
 if(!venueOnly||info.retryAt)radar.put("evm_event_sources_"+chain,sources);
 if(venueOnly)return {state:result.ok?"ok":"degraded",reason:result.reason,retryAt:info.retryAt,mark,candidate};
 // Advance a finalized cursor only after the selected events have been durably retained.
 const ingested=rows.slice(-8);
 for(const ev of ingested)radar.sql.exec("INSERT OR IGNORE INTO evm_pools VALUES(?,?,?,?)",chain,ev.mint,ev.observedAt,JSON.stringify(ev));
 const event=rows.at(-1);
 if(result.ok)info.pendingBlocks=commitFinalizedScan(radar,chain,result);
 const status={...info,provider,sources,received:rows.length,sampled:ingested.length,partial:info.partial||rows.length>ingested.length,state:result.ok?"ok":"degraded",at:iso(Date.now())};
 radar.put("evm_event_status_"+chain,status);
 return {state:status.state,reason:status.reason,at:status.at,received:rows.length,retryAt:info.retryAt,mark,event,rows:rows.slice(-6),candidate};
}
async function dex(radar,chain,batch,{skipBitget=false}={}){
 if(!batch.length)return {state:"empty",marks:[]};
 const r=await radar.providerJSON("competitive-"+chain,"https://api.dexscreener.com/tokens/v1/"+chain+"/"+batch.map(e=>e.mint).join(","),Array.isArray);
 const t=Date.parse(r.at);
 const marks=[];
 if(r.ok&&fresh(t,Date.now()))for(const e of batch){
  const m=refreshFromPairs(e,r.data,t)?.liveMarket;
  if(m&&validCandidate({network:chain,mint:m.pairAddress}))marks.push(marketMark(e,m));
 }
 const bgCooling=(radar.get?.("provider_cooldown_bopenapi.bgwapi.io")?.retryAt??0)>Date.now();
 if(!skipBitget&&!bgCooling&&(!r.ok||!marks.length)&&radar.env?.BITGET_WEB3_API_KEY&&radar.env?.BITGET_WEB3_API_SECRET&&!radar.env?.PREVIEW_MODE&&typeof radar.runAdapter==="function"){
  const bg=await radar.runAdapter("bitget-web3","bopenapi.bgwapi.io",({now,prior})=>bitgetBatchBaseInfo(chain,batch.map(e=>e.mint),radar.env,{now,prior}));
  if(bg.ok&&bg.items?.length){
   const byMint=new Map(bg.items.map(x=>[chain==="solana"?x.mint:x.mint.toLowerCase(),x]));
   for(const e of batch){
    if(marks.some(x=>key(x)===key(e)))continue;
    const hit=byMint.get(chain==="solana"?e.mint:e.mint.toLowerCase());
    if(hit?.liveMarket?.priceUsd>0)marks.push(marketMark(e,hit.liveMarket,hit));
   }
   if(marks.length)return {chain,state:"ok",reason:null,retryAt:null,requested:batch.length,marks};
  }
 }
 return {chain,state:r.state,reason:r.reason,retryAt:r.retryAt,requested:batch.length,marks};
}
export function geckoNetworkId(chain){
 return chain==="bsc"?"bsc":chain==="solana"?"solana":chain==="ethereum"?"eth":null;
}
export function chunkDexAddresses(records,{maxPerRequest=30,maxRequestsPerChain=null}={}){
 const cap=Math.max(1,Math.min(30,Number(maxPerRequest)||30));
 const grouped={solana:[],bsc:[],ethereum:[]};
 const seen={solana:new Set(),bsc:new Set(),ethereum:new Set()};
 for(const item of Array.isArray(records)?records:[]){
  const chain=item?.network;
  if(!grouped[chain]||!validCandidate(item))continue;
  const norm=chain==="solana"?item.mint:item.mint.toLowerCase();
  if(seen[chain].has(norm))continue;
  seen[chain].add(norm);
  grouped[chain].push(item);
 }
 const batches=[];
 for(const chain of chains){
  const list=grouped[chain];
  let count=0;
  for(let i=0;i<list.length;i+=cap){
   if(maxRequestsPerChain!=null&&count>=maxRequestsPerChain)break;
   batches.push({chain,items:list.slice(i,i+cap)});
   count++;
  }
 }
 return batches;
}
async function gecko(radar,chain){
 const network=geckoNetworkId(chain);
 if(!network)return {chain,state:"unsupported",reason:"Unsupported GeckoTerminal network",rows:[]};
 const r=await radar.providerJSON("gecko-"+chain,"https://api.geckoterminal.com/api/v2/networks/"+network+"/new_pools?include=base_token",x=>Array.isArray(x?.data));
 const rows=r.ok&&fresh(Date.parse(r.at),Date.now())?poolObservations(r.data,chain,Date.parse(r.at)):[];
 return {chain,state:r.state,reason:r.reason,retryAt:r.retryAt,rows};
}
async function guarded(run){
 try{return await run();}catch{return {state:"degraded",reason:"Maintenance source unavailable"};}
}
export async function maintain(radar,release,now=Date.now()){
 const previous=radar.get("coverage_v71")??{};
 if(now-(previous.started??0)<90000||radar.settings().paused)return;
 const sequence=(previous.sequence??0)+1;
 const id=policy+"/maintenance/"+sequence;
 const stride=radar.infra.pace().stride;
 const venueOnly=previous.release===release&&Number.isSafeInteger(previous.lastFull)&&
  sequence-previous.lastFull<stride;
 // Full scan rotation is independent of the interleaving ratio.
 const scan=(previous.scan??previous.sequence??0)+(venueOnly?0:1);
 const plan={sequence,started:now,id,policy,state:"started",release,venueOnly,scan,
  lastFull:venueOnly?previous.lastFull:sequence,stride};
 let at,checkpoint;
 try{
  const raw=[...radar.sql.exec("SELECT k,payload,due FROM competitive_candidates WHERE state!='ARCHIVED' ORDER BY due,k LIMIT 260")];
  const byKey=new Map(raw.map(r=>[r.k,JSON.parse(r.payload)]));
  const hasBitget=Boolean(radar.env?.BITGET_WEB3_API_KEY&&radar.env?.BITGET_WEB3_API_SECRET&&!radar.env?.PREVIEW_MODE&&typeof radar.runAdapter==="function");
  const bitgetCooling=(radar.get("provider_cooldown_bopenapi.bgwapi.io")?.retryAt??0)>now;
  const saved=previous.marks??{},attempts=previous.attempts??{},savedBackoff=previous.assetBackoff??{};
  const ranked=radar.protectedCandidates();
  const isBackedOff=k=>Number.isFinite(savedBackoff[k]?.retryAt)&&savedBackoff[k].retryAt>now;
  const order=(a,b)=>Number(ranked.has(key(b)))-Number(ranked.has(key(a)))||(attempts[key(a)]??0)-(attempts[key(b)]??0);
  const records=[...byKey.values()].filter(e=>validCandidate(e)&&!isPoolMintMismatch(e)).sort(order);
  const lowFrequency=new Set(records.filter(e=>isLowFrequencyObservation(e,now)).map(key));
  const needFresh=e=>{const k=key(e);const minAge=lowFrequency.has(k)?1800000:90000;return !(now-time(saved[k])<minAge)&&!isBackedOff(k);};
  // Single consolidated Bitget multi-chain batch runs on BOTH full and venueOnly passes when healthy/not cooling
  // (1 FullInfo call covers up to 50 SOL/BNB/ETH assets with per-chain floor + cold rotation).
  let bitgetRes={state:"skipped",marks:[],requested:0,returnedCount:0,pricedCount:0,holdersCount:0,socialCount:0,byChain:{},schemaSample:null,missedKeys:[]};
  let bitgetAttempted=false;
  if(hasBitget&&!bitgetCooling){
   const window=selectWindow(records.filter(needFresh),saved,attempts,now,key,ranked);
   const bgBatch=window.rows;
   if(bgBatch.length){
    bitgetAttempted=true;
    const reqEntries=bgBatch.map(e=>({chain:e.network,mint:e.mint}));
    const bg=await guarded(()=>typeof radar.bitgetBatchShared==="function"?radar.bitgetBatchShared(reqEntries,now,30000,9000,true):radar.runAdapter("bitget-web3","bopenapi.bgwapi.io",({now:bgNow,prior})=>bitgetMultiChainBatch(reqEntries,radar.env,{now:bgNow,prior})));
    if(bg.ok&&Array.isArray(bg.items)){
     const byK=new Map(bg.items.map(x=>[key({network:x.network??x.chain??"solana",mint:x.mint}),x]));
     const bgMarks=[],missed=[];
     for(const e of bgBatch){
      const k=key(e),hit=byK.get(k);
      if(hit?.liveMarket?.priceUsd>0)bgMarks.push(marketMark(e,hit.liveMarket,hit));
      else missed.push(k);
     }
     plan.slots=window.slots;
     bitgetRes={state:"ok",reason:null,retryAt:null,requested:bgBatch.length,returnedCount:bg.returnedCount??bg.items.length,pricedCount:bg.pricedCount??bgMarks.length,holdersCount:bg.holdersCount??0,socialCount:bg.socialCount??0,byChain:bg.byChain??{},schemaSample:bg.schemaSample??null,marks:bgMarks,missedKeys:missed};
    }else{
     bitgetRes={state:bg.state??"degraded",reason:bg.reason??null,retryAt:bg.retryAt??null,requested:bgBatch.length,returnedCount:0,pricedCount:0,holdersCount:0,socialCount:0,byChain:{},schemaSample:null,marks:[],missedKeys:[]};
    }
   }
  }
  const refreshedByBg=new Set(bitgetRes.marks.map(m=>key(m)));
  const turn=chains[(scan-1)%3],geckoChain=chains[(scan-1)%3];
  const dexCooling=(radar.get("provider_cooldown_api.dexscreener.com")?.retryAt??0)>now;
  const dexEligible=c=>{
   const pool=records.filter(e=>e.network===c&&!refreshedByBg.has(key(e))&&needFresh(e)&&earlyRejection(e,now).tier==="research"
     &&(!hasBitget||bitgetRes.missedKeys.includes(key(e))||ranked.has(key(e))));
   return hotBatchForMarket(pool,now,{limit:30,savedMarks:saved,backedOffKeys:new Set(Object.keys(savedBackoff).filter(isBackedOff))});
  };
  const batch=dexEligible(turn).slice(0,30);
  // Conservative DEX Screener policy: never burst 3 parallel DEX calls against a shared egress IP when DEX is cooling/429.
  // Run at most 1 secondary catch-up batch sequentially only if Bitget is unavailable AND DEX is not cooling.
  const bgUnavailable=!hasBitget||bitgetCooling||bitgetRes.state!=="ok";
  const secondaryChain=turn==="solana"?(scan%2?"bsc":"ethereum"):chains[(scan)%3];
  const catchupPlans=(!dexCooling&&bgUnavailable&&secondaryChain!==turn)
   ?[{chain:secondaryChain,items:dexEligible(secondaryChain).slice(0,20)}].filter(p=>p.items.length)
   :(!dexCooling&&turn==="solana"?[{chain:scan%2?"bsc":"ethereum",items:dexEligible(scan%2?"bsc":"ethereum").slice(0,20)}].filter(p=>p.items.length):[]);
  const curves=records.filter(e=>e.network==="solana"&&e.transactionConfirmed&&e.curveAddress&&e.curveTokenAccount&&!e.onChainCurve?.complete).slice(0,29);
  const skipBgInDex=bitgetAttempted||bitgetCooling;

  const [sol,bsc,ethereum,pairs,pools]=await Promise.all([
   guarded(()=>venueOnly?radar.venueSol(curves):radar.maintenanceSol(curves,now)),
   ...["bsc","ethereum"].map(c=>guarded(()=>evm(radar,c,now,records.filter(e=>e.network===c),venueOnly))),
   venueOnly||!batch.length?{state:venueOnly?"deferred":"empty",marks:[]}:guarded(()=>dex(radar,turn,batch,{skipBitget:skipBgInDex})),
   venueOnly||hasBitget?{state:"deferred"}:guarded(()=>gecko(radar,geckoChain))
  ]);
  const catchupResults=[];
  if(!venueOnly&&catchupPlans.length&&(radar.get("provider_cooldown_api.dexscreener.com")?.retryAt??0)<=Date.now()){
   for(const p of catchupPlans){
    const res=await guarded(()=>dex(radar,p.chain,p.items,{skipBitget:true}));
    catchupResults.push({...res,chain:p.chain,requestedItems:p.items});
    if(res.state==="cooldown"||res.reason==="HTTP 429")break;
   }
  }
  const marks={},tried={},assetBackoff={};
  for(const [k] of byKey){
   if(saved[k]&&now-time(saved[k])<86400000)marks[k]=saved[k];
   if(attempts[k])tried[k]=attempts[k];
   if(savedBackoff[k]&&(savedBackoff[k].retryAt>now||(savedBackoff[k].misses>=1&&now-(savedBackoff[k].at??0)<3600000)))assetBackoff[k]=savedBackoff[k];
  }
  if(bitgetRes.state==="ok")for(const m of bitgetRes.marks){tried[key(m)]=now;delete assetBackoff[key(m)];}
  if(pairs.state==="ok"){
   const got=new Set((pairs.marks??[]).map(m=>key(m)));
   for(const e of batch){
    const k=key(e);tried[k]=now;
    if(got.has(k)||refreshedByBg.has(k))delete assetBackoff[k];
    else{const misses=(savedBackoff[k]?.misses??0)+1,delay=backoffDelay(misses);assetBackoff[k]={misses,retryAt:delay?now+delay:0,at:now};}
   }
  }
  for(const cp of catchupResults){
   if(cp?.state!=="ok")continue;
   const got=new Set((cp.marks??[]).map(m=>key(m)));
   for(const e of cp.requestedItems??[]){
    const k=key(e);tried[k]=now;
    if(got.has(k)||refreshedByBg.has(k))delete assetBackoff[k];
    else{const misses=(savedBackoff[k]?.misses??0)+1,delay=backoffDelay(misses);assetBackoff[k]={misses,retryAt:delay?now+delay:0,at:now};}
   }
  }
  if(["observed","no comparable quote"].includes(sol.curveState))for(const e of curves)tried[key(e)]=now;
  const remember=m=>{
   const k=key(m);
   const existing=marks[k];
   const prevHist=Array.isArray(existing?.sampleHistory)?existing.sampleHistory:[];
   const mt=time(m);
   const samp=Number.isFinite(mt)?marketSample(m,mt):null;
   const nextHist=samp&&samp.venue&&samp.source&&samp.price>0
    ?[...prevHist.filter(x=>now-Date.parse(x.at)<=3600000),...(prevHist.some(x=>x.at===samp.at&&x.venue===samp.venue&&x.source===samp.source)?[]:[samp])].slice(-4)
    :prevHist.filter(x=>now-Date.parse(x.at)<=3600000).slice(-4);
   if(!existing||time(m)>time(existing)){
    const kept=existing?mergeAuditFields(existing,m):{};
    const baseMark=existing?{...(existing.warningAt?{warningAt:existing.warningAt}:{}),...m,...(kept.sellability?{sellability:kept.sellability}:{}),...(kept.thirdPartyRisk?{thirdPartyRisk:kept.thirdPartyRisk}:{}),...(kept.evmContractAudit?{evmContractAudit:kept.evmContractAudit}:{}),...(kept.top10OwnerPct!=null?{top10OwnerPct:kept.top10OwnerPct}:{}),...(kept.devHolderPct!=null?{devHolderPct:kept.devHolderPct}:{}),...(kept.holders!=null?{holders:kept.holders}:{}),...(kept.authorities?{authorities:kept.authorities}:{}),...(kept.name?{name:kept.name}:{}),...(kept.symbol?{symbol:kept.symbol}:{}),...(kept.isPoolContract?{isPoolContract:true}:{}),...(kept.identityStatus?{identityStatus:kept.identityStatus}:{})}:m;
    baseMark.observations=observations(existing?.observations,m.liveMarket);
    baseMark.discovery=existing?.discovery??(m.liveMarket?.priceUsd>0?{at:mt,price:m.liveMarket.priceUsd}:undefined);
    marks[k]=nextHist.length?{...baseMark,sampleHistory:nextHist}:baseMark;
   }else if(nextHist.length>prevHist.length){
    marks[k]={...existing,sampleHistory:nextHist};
   }
  };
  const catchupMarks=catchupResults.flatMap(cp=>cp?.marks??[]);
  for(const m of [...(bitgetRes.marks??[]),...(pairs.marks??[]),...catchupMarks,...(sol.marks??[])])remember(m);
  // Bounded identity resolution on full passes so unnamed tokens resolve cleanly across SOL/BNB/ETH
  if(!venueOnly&&typeof radar.resolveIdentity==="function"){
   const unresolved=[...records.filter(e=>!hasResolvedIdentity(e)&&!e.name&&!marks[key(e)]?.name)].sort((a,b)=>Number(a.network==="solana")-Number(b.network==="solana")).slice(0,3);
   for(const e of unresolved){
    try{
     const idRes=await radar.resolveIdentity(e.network,e.mint,e,{allowRemote:true});
     if(idRes&&(idRes.name||idRes.symbol||idRes.isPoolContract)){
      const mk=key(e),prevM=marks[mk]??{network:e.network,mint:e.mint};
      marks[mk]={...prevM,...(idRes.name?{name:idRes.name}:{}),...(idRes.symbol?{symbol:idRes.symbol}:{}),...(idRes.isPoolContract?{isPoolContract:true}:{}),identityStatus:idRes.status};
     }
    }catch{}
   }
  }
  const additions=[];
  for(const [c,source] of [["bsc",bsc],["ethereum",ethereum]]){
   const foundRows=pools.chain===c?(pools.rows??[]).filter(e=>e.market?.priceUsd>0).slice(0,4):[];
   if(source.candidate)tried[key(source.candidate)]=now;
   const chainPicks=foundRows.length?foundRows:(Array.isArray(source.rows)&&source.rows.length?source.rows.slice(0,4):[source.event??source.mark].filter(Boolean));
   for(const pick of chainPicks){
    additions.push(pick);
    if(pick?.market?.priceUsd>0)remember(marketMark(pick,pick.market));
   }
   if(source.mark)remember(marketMark(source.mark,source.mark.market));
   if(venueOnly)continue;
   const latest=Object.values(marks).filter(m=>m.network===c&&fresh(time(m),Date.now())).sort((a,b)=>time(b)-time(a))[0];
   radar.put("evm_status_"+c,{at:latest?iso(time(latest)):iso(Date.now()),state:latest?"ok":"degraded",
    received:latest?1:0,source:latest?.liveMarket.source??null,reason:latest?null:source.reason??"Exact pool pending",eventState:source.state});
  }
  if(pools.chain==="solana"){
   for(const pick of (pools.rows??[]).filter(e=>e.market?.priceUsd>0).slice(0,4)){
    additions.push(pick);
    remember(marketMark(pick,pick.market));
   }
  }
  if(sol.event)additions.push({...sol.event,network:"solana"});
  // Bounded multi-chain automated GoPlus audits on full maintenance passes (up to 3 Hot targets, dirty-written to competitive_candidates).
  const auditUpdates=[];
  if(!venueOnly&&!radar.env?.PREVIEW_MODE&&radar.env?.GOPLUS_APP_KEY&&radar.env?.GOPLUS_APP_SECRET&&typeof radar.auditGoPlus==="function"){
   const auditTargets=hotBatchForAudit(records.filter(e=>{
    const m=marks[key(e)];
    return !m?.warningAt&&!m?.thirdPartyRisk?.materialFlag&&
      !(Date.parse(m?.sellability?.checkedAt)>now-900000&&
        (e.network==="solana"?m.authorities:m.evmContractAudit));
   }),now,{limit:3});
   for(const auditTarget of auditTargets){
    try{
     const gp=await radar.auditGoPlus(auditTarget.network,auditTarget.mint);
     if(gp){
      const gk=key(auditTarget);
      const prevM=marks[gk]??{network:auditTarget.network,mint:auditTarget.mint};
      const patch={
       ...(gp.sellability?{sellability:gp.sellability}:{}),
       ...(gp.thirdPartyRisk?{thirdPartyRisk:gp.thirdPartyRisk}:{}),
       ...(gp.evmContractAudit?{evmContractAudit:gp.evmContractAudit}:{}),
       ...(gp.authorities?{authorities:gp.authorities}:{}),
       ...(gp.top10HolderPct!=null?{top10OwnerPct:gp.top10HolderPct}:{})
      };
      marks[gk]={...prevM,...patch};
      if(byKey.has(gk))auditUpdates.push({k:gk,base:byKey.get(gk),patch});
     }
    }catch{}
   }
  }
  // Keep writes bounded even if a provider returns hundreds of launches.
  if(!venueOnly){
   for(const u of auditUpdates){
    const merged=mergeAuditFields(u.base,u.patch);
    const nextJson=JSON.stringify(merged),prevJson=JSON.stringify(u.base);
    if(nextJson!==prevJson){
     radar.sql.exec("UPDATE competitive_candidates SET payload=? WHERE k=?",nextJson,u.k);
    }
   }
   radar.ingestCompetitive(additions,Date.now());
   radar.trimCompetitive(Date.now(),true);
  }
  // Durable price-only cache. A full risk job remains due even after a quote.
  const detail=x=>({state:x.state,reason:x.reason??null,retryAt:x.retryAt??null,received:x.received??null});
  const freshIngestedCount=(bitgetRes.marks?.length??0)+(pairs.marks?.length??0)+catchupMarks.length+(sol.marks?.length??0);
  at=iso(Date.now());
  const lastMarketIngestionAt=freshIngestedCount>0?at:(previous.lastMarketIngestionAt??null);
  checkpoint={...plan,slots:plan.slots??previous.slots,at,finishedAt:at,durationMs:Math.max(0,Date.now()-now),lastMarketIngestionAt,state:"completed",attempts:tried,marks,
   assetBackoff:Object.fromEntries(Object.entries(assetBackoff).filter(([,v])=>v?.retryAt>now||(v?.misses>=1&&now-(v?.at??0)<3600000)).slice(0,300)),
   sources:{solana:{...detail(sol),curves:sol.marks?.length??0,curveState:sol.curveState},bsc:detail(bsc),ethereum:detail(ethereum),
    bitget:{state:bitgetRes.state,reason:bitgetRes.reason??null,retryAt:bitgetRes.retryAt??null,requested:bitgetRes.requested,received:bitgetRes.marks.length,returnedCount:bitgetRes.returnedCount??0,pricedCount:bitgetRes.pricedCount??bitgetRes.marks.length,holdersCount:bitgetRes.holdersCount??0,socialCount:bitgetRes.socialCount??0,byChain:bitgetRes.byChain??{},schemaSample:bitgetRes.schemaSample??null},
    dex:venueOnly?previous.sources?.dex:{...detail(pairs),chain:turn,requested:batch.length,refreshed:pairs.marks?.length??0,catchup:catchupResults.map(cp=>({chain:cp.chain,state:cp.state,requested:cp.requestedItems?.length??0,refreshed:cp.marks?.length??0}))},gecko:venueOnly?previous.sources?.gecko:{...detail(pools),chain:geckoChain,received:pools.rows?.length??0}}};
  radar.put("coverage_v71",checkpoint);
 }catch(err){
  at=iso(Date.now());
  checkpoint={...previous,...plan,at,state:"failed",error:err?.message??"Maintenance pass failed"};
  try{radar.put("coverage_v71",checkpoint);}catch{}
  throw err;
 }
 const rank=radar.top10();
 const previousDecisions=radar.get("maintenance_decisions")??[];
 const infraNow=radar.infra.status();
 const priorSameDay=previousDecisions.find(d=>d?.day===infraNow.day&&Number.isFinite(d?.spentUnits));
 const deltaUnits=priorSameDay?Math.max(0,infraNow.spentUnits-priorSameDay.spentUnits):infraNow.lastCheckpoint?.units??null;
 const freshTotal=Object.values(rank.intelligence.coverage).reduce((n,v)=>n+(v?.fresh??0),0);
 const trackedTotal=Object.values(rank.intelligence.coverage).reduce((n,v)=>n+(v?.tracked??0),0);
 const cooldownCount=Object.values(checkpoint.sources??{}).filter(s=>s?.state==="cooldown"||(Number.isFinite(s?.retryAt)&&s.retryAt>Date.now())).length;
 const summary={id,policy,at,venueOnly,scan,stride,reason:rank.qualified?"STRICT_PASS":"ABSTAIN",eligible:rank.qualified,
  coverage:rank.intelligence.coverage,reasons:rank.intelligence.groups,day:infraNow.day,spentUnits:infraNow.spentUnits,
  deltaUnits,sqlRowsWritten:infraNow.reportedSqlRowsThisInstance,freshTotal,trackedTotal,cooldownCount};
 radar.put("maintenance_decisions",[summary,...previousDecisions].slice(0,24));
 radar.lastComputedRank=rank;
 radar.readSnapshot=null;
 return summary;
}

export function freshnessCostReport(decisions=[],infra=null,now=Date.now()){
 const list=Array.isArray(decisions)?decisions:[];
 const latest=list[0]??null;
 const fullPasses=list.filter(d=>d&&d.venueOnly===false).length;
 const venuePasses=list.filter(d=>d&&d.venueOnly===true).length;
 const stamps=list.map(d=>Date.parse(d?.at??"")).filter(Number.isFinite).sort((a,b)=>a-b);
 const intervals=[];
 for(let i=1;i<stamps.length;i++)intervals.push(stamps[i]-stamps[i-1]);
 const avgIntervalMs=intervals.length?intervals.reduce((a,b)=>a+b,0)/intervals.length:null;
 const maxIntervalMs=intervals.length?Math.max(...intervals):null;
 const units=list.map(d=>d?.deltaUnits).filter(x=>typeof x==="number"&&Number.isFinite(x)&&x>=0);
 const avgUnitsPerPass=units.length?units.reduce((a,b)=>a+b,0)/units.length:infra?.lastCheckpoint?.units??null;
 const freshTotal=typeof latest?.freshTotal==="number"?latest.freshTotal:null;
 const trackedTotal=typeof latest?.trackedTotal==="number"?latest.trackedTotal:null;
 const freshnessRatio=trackedTotal&&trackedTotal>0&&freshTotal!=null?freshTotal/trackedTotal:null;
 return {
  policy,
  at:new Date(now).toISOString(),
  samples:list.length,
  fullPasses,
  venuePasses,
  freshTotal,
  trackedTotal,
  freshnessRatio,
  avgIntervalMs,
  maxIntervalMs,
  withinFreshnessGate:maxIntervalMs!=null?maxIntervalMs<=180000:null,
  avgUnitsPerPass,
  cooldowns:typeof latest?.cooldownCount==="number"?latest.cooldownCount:null,
  respectingCooldowns:true,
  scope:"Observed maintenance cycles only; respects all host cooldowns and daily budget ceilings"
 };
}


// Reserve alarm + lease + checkpoint + measured SQL headroom per extra tick.
// Full maintenance stays on its existing clock. No access to the command reserve.
export function priorityDelay(infra, now, heavyDelay, start=now){
 const s=infra.status(),remaining=(s.mode==="paced"&&s.researchLimit?s.researchLimit:s.coverageLimit)-s.spentUnits-512;
 const untilReset=86400000-now%86400000;
 if(!["paced","recovery-only"].includes(s.mode)||s.overrun||!(remaining>0))return heavyDelay;
 const interval=Math.max(105000,Math.ceil(untilReset*40/remaining));
 if(interval>EVIDENCE_TTLS.marketMs-30000||interval>=heavyDelay)return heavyDelay;
 return Math.min(heavyDelay,Math.max(5000,start+interval-now));
}

export async function priorityMarket(radar,now,heavyDue){
 const previous=radar.get("coverage_v71")??{};
 if(now-(previous.priorityAt??0)<60000)return {skipped:"interval",updated:0};
 if((radar.get("provider_cooldown_bopenapi.bgwapi.io")?.retryAt??0)>now)return {skipped:"cooldown",updated:0};
 const marks={...previous.marks};
 const active=[...radar.sql.exec("SELECT k,payload,due FROM competitive_candidates WHERE state!='ARCHIVED' ORDER BY due,k LIMIT 260")];
 const rows=active.filter(r=>!(previous.assetBackoff?.[r.k]?.retryAt>now))
  .map(r=>{
   const token=JSON.parse(r.payload),mark=marks[r.k],applied=applyMark(token,mark,now);
   // Selection only: keep the last known market so high-liquidity assets stay in the
   // priority batch while their observation is stale. Ranking still enforces freshness.
   return mark?.liveMarket&&!applied.liveMarket&&Number.isFinite(mark.liveMarket.priceUsd)&&mark.liveMarket.priceUsd>0
    ?{...applied,liveMarket:mark.liveMarket}:applied;
  }).filter(e=>validCandidate(e)&&!isPoolMintMismatch(e));
 const researchRows=rows.filter(e=>earlyRejection(e,now).tier==="research");
 const observationCount=rows.length-researchRows.length;
 const batch=hotBatchForMarket(researchRows,now,{protectedKeys:radar.protectedCandidates(),limit:50,minPerChain:10,includeCold:8,windowMs:90000});
 if(!batch.length)return {ok:true,updated:0,requested:0,observationList:observationCount};
 const result=await radar.bitgetBatchShared(batch.map(e=>({chain:e.network,mint:e.mint})),now,30000,4000,true);
 // Discard late responses if a newer coverage pass has already committed.
 const current=radar.get("coverage_v71")??{};
 if(current.started!==previous.started||current.lastCollectorSeq!==previous.lastCollectorSeq||current.priorityAt!==previous.priorityAt)return {skipped:"stale",updated:0};
 const wanted=new Map(batch.map(e=>[key(e),e]));
 const bgItems=result.ok&&Array.isArray(result.items)?result.items:[];
 const pricedKeys=new Set(bgItems.filter(it=>it?.liveMarket?.priceUsd>0).map(it=>key({...it,network:it.network??it.chain})));
 // Replace unpriceable priority slots with supplementary DEX Screener quotes when
 // Bitget misses them. Bounded to two chain requests per priority tick.
 const dexItems=[];
 const missed=batch.filter(e=>!pricedKeys.has(key(e)));
 if(missed.length&&typeof radar.providerJSON==="function"&&(radar.get?.("provider_cooldown_api.dexscreener.com")?.retryAt??0)<=now){
  const byChain=new Map();
  for(const e of missed){const list=byChain.get(e.network)??[];if(list.length<30)list.push(e);byChain.set(e.network,list);}
  for(const [chain,list] of [...byChain.entries()].slice(0,2)){
   try{
    const res=await radar.providerJSON("dex-priority-"+chain,"https://api.dexscreener.com/tokens/v1/"+chain+"/"+list.map(e=>e.mint).join(","),Array.isArray);
    if(!res.ok||!Array.isArray(res.data))continue;
    const t=Date.parse(res.at);
    for(const e of list){
     const obs=refreshFromPairs(e,res.data,t)?.liveMarket;
     if(obs?.priceUsd>0)dexItems.push({network:chain,mint:e.mint,liveMarket:obs});
    }
   }catch{}
  }
 }
 let updated=0,newest=Date.parse(previous.lastMarketIngestionAt??"")||0;
 for(const item of [...bgItems,...dexItems]){
  const k=key({...item,network:item.network??item.chain}),e=wanted.get(k),at=time(item);
  if(!e||!freshMarket(at,Date.now())||!(item.liveMarket?.priceUsd>0)||at<=time(marks[k])||at<=time(e))continue;
  const mark=marketMark(e,item.liveMarket,item);
  const prior=marks[k]??{};
  const sample=marketSample(mark,at);
  const sampleHistory=[...(prior.sampleHistory??[]),...(sample?.venue?[sample]:[])].slice(-4);
  marks[k]={...prior,...mark,sampleHistory,observations:observations(prior.observations,mark.liveMarket)};
  newest=Math.max(newest,at);updated++;
 }
 const activeKeys=new Set(active.map(r=>r.k));
 for(const k of Object.keys(marks))if(!activeKeys.has(k))delete marks[k];
 radar.put("coverage_v71",{...previous,marks,priorityAt:now,heavyDue,priorityUpdated:updated,
  prioritySelection:{requested:batch.length,priced:batch.filter(e=>pricedKeys.has(key(e))||dexItems.some(d=>key(d)===key(e))).length,bitgetPriced:pricedKeys.size,dexPriced:dexItems.length,observationList:observationCount,researchEligible:researchRows.length},
  lastMarketIngestionAt:updated?iso(newest):previous.lastMarketIngestionAt??null});
 if(updated){radar.readSnapshot=null;radar.publicRankCache=null;radar.lastComputedRank=null;}
 return {ok:result.ok!==false,updated,requested:batch.length,items:bgItems.length,dexItems:dexItems.length,observationList:observationCount};
}
