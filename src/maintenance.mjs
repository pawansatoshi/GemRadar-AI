// A bounded maintenance pass on the existing Radar alarm. No second scanner.
// It never promotes a token, refreshes an audit or changes a risk threshold.
import {reserveMark} from "./venue-coverage.mjs";
import {scanFinalizedPairs,selectEventProvider} from "./evm-events.mjs";
import {mergeCandidate,refreshFromPairs,validCandidate} from "./competitive-alpha.mjs";
import {bitgetBatchBaseInfo} from "./provider-adapters.mjs";
import {marketSample} from "./early-alpha.mjs";
import {poolObservations} from "./multichain.mjs";
import {policy} from "./core.mjs";
import {key} from "./ranking.mjs";
const iso=t=>new Date(t).toISOString();
const chains=["solana","bsc","ethereum"];
const time=e=>Date.parse(e?.liveMarket?.checkedAt??e?.curveValue?.checkedAt??"");
const fresh=(t,now)=>t<=now&&now-t<180000;
export function applyMark(token,mark,now){
 if(!mark||key(token)!==key(mark)||!fresh(time(mark),now))return token;
 if(mark.curveValue&&(!token.transactionConfirmed||mark.curveAddress!==token.curveAddress||token.onChainCurve?.complete===true))return token;
 if(mark.liveMarket){
  const prior=[token.liveMarket,token.market].find(m=>m?.pairAddress&&!/aggregate/i.test(m.source));
  if(prior&&prior.pairAddress!==mark.liveMarket.pairAddress)return token;
 }
 const priorSamples=Array.isArray(token.competitiveSamples)?token.competitiveSamples:[];
 const hist=Array.isArray(mark.sampleHistory)?mark.sampleHistory.filter(s=>s?.at&&s?.venue&&s?.source&&Number.isFinite(s?.price)&&s.price>0&&now-Date.parse(s.at)<=3600000):[];
 const seeded=hist.length?{...token,competitiveSamples:[...priorSamples,...hist].filter((s,i,a)=>a.findIndex(x=>x.at===s.at&&x.venue===s.venue&&x.source===s.source)===i).slice(-48)}:token;
 // No discovery timestamp or positive security facts may come from a market mark.
 const {sampleHistory:_sh,...cleanMark}=mark;
 const next=mergeCandidate(seeded,{...cleanMark,firstObserved:token.firstObserved??token.observedAt},now);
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
function marketMark(e,m){
 const {socialClaims,...market}=m;
 return {network:e.network,mint:e.mint,liveMarket:market};
}
async function evm(radar,chain,now,records,venueOnly){
 const sources=radar.eventSources(chain),provider=selectEventProvider(chain,sources,now,radar.env);
 if(!provider)return {state:"cooldown",retryAt:Math.min(...Object.values(sources).map(s=>s.retryAt??Infinity))};
 const cursor=radar.get("evm_event_cursor_"+chain);
 const candidate=records.find(e=>e.market?.pairAddress&&(
  e.poolEvent?.pairAddress===e.market.pairAddress||e.market.provisional===true));
 if(venueOnly&&!candidate)return {state:"pending",reason:"Awaiting factory pool"};
 const result=await scanFinalizedPairs(chain,cursor,{provider,venueOnly,env:radar.env,observe:read=>reserveMark(chain,read,candidate)});
 const {rows=[],mark,...info}=result;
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
 if(result.ok)radar.put("evm_event_cursor_"+chain,result.cursor);
 const status={...info,provider,sources,received:rows.length,sampled:ingested.length,partial:info.partial||rows.length>ingested.length,state:result.ok?"ok":"degraded",at:iso(Date.now())};
 radar.put("evm_event_status_"+chain,status);
 return {state:status.state,reason:status.reason,at:status.at,received:rows.length,retryAt:info.retryAt,mark,event,rows:rows.slice(-6),candidate};
}
async function dex(radar,chain,batch){
 if(!batch.length)return {state:"empty",marks:[]};
 const r=await radar.providerJSON("competitive-"+chain,"https://api.dexscreener.com/tokens/v1/"+chain+"/"+batch.map(e=>e.mint).join(","),Array.isArray);
 const t=Date.parse(r.at);
 const marks=[];
 if(r.ok&&fresh(t,Date.now()))for(const e of batch){
  const m=refreshFromPairs(e,r.data,t)?.liveMarket;
  if(m&&validCandidate({network:chain,mint:m.pairAddress}))marks.push(marketMark(e,m));
 }
 if((!r.ok||!marks.length)&&radar.env?.BITGET_WEB3_API_KEY&&radar.env?.BITGET_WEB3_API_SECRET&&!radar.env?.PREVIEW_MODE&&typeof radar.runAdapter==="function"){
  const bg=await radar.runAdapter("bitget-web3","bopenapi.bgwapi.io",({now,prior})=>bitgetBatchBaseInfo(chain,batch.map(e=>e.mint),radar.env,{now,prior}));
  if(bg.ok&&bg.items?.length){
   const byMint=new Map(bg.items.map(x=>[chain==="solana"?x.mint:x.mint.toLowerCase(),x.liveMarket]));
   for(const e of batch){
    if(marks.some(x=>key(x)===key(e)))continue;
    const m=byMint.get(chain==="solana"?e.mint:e.mint.toLowerCase());
    if(m&&m.priceUsd>0)marks.push(marketMark(e,m));
   }
   if(marks.length)return {chain,state:"ok",reason:null,retryAt:null,requested:batch.length,marks};
  }
 }
 return {chain,state:r.state,reason:r.reason,retryAt:r.retryAt,requested:batch.length,marks};
}
async function gecko(radar,chain){
 const network=chain==="bsc"?"bsc":"eth";
 const r=await radar.providerJSON("gecko-"+chain,"https://api.geckoterminal.com/api/v2/networks/"+network+"/new_pools?include=base_token",x=>Array.isArray(x?.data));
 const rows=r.ok&&fresh(Date.parse(r.at),Date.now())?poolObservations(r.data,chain,Date.parse(r.at)):[];
 return {chain,state:r.state,reason:r.reason,retryAt:r.retryAt,rows};
}
async function guarded(run){
 try{return await run();}catch{return {state:"degraded",reason:"Maintenance source unavailable"};}
}
export async function maintain(radar,release,now=Date.now()){
 const previous=radar.get("coverage_v71")??{};
 if(now-(previous.started??0)<120000||radar.settings().paused)return;
 const sequence=(previous.sequence??0)+1;
 const id=policy+"/maintenance/"+sequence;
 const stride=radar.infra.pace().stride;
 const venueOnly=previous.release===release&&Number.isSafeInteger(previous.lastFull)&&
  sequence-previous.lastFull<stride;
 // Full scan rotation is independent of the interleaving ratio.
 const scan=(previous.scan??previous.sequence??0)+(venueOnly?0:1);
 const plan={sequence,started:now,id,policy,state:"started",release,venueOnly,scan,
  lastFull:venueOnly?previous.lastFull:sequence,stride};
 // Retain prior marks if interrupted. A restarted cycle advances the rotation.
 radar.put("coverage_v71",{...previous,...plan});
 const raw=[...radar.sql.exec("SELECT k,payload,due FROM competitive_candidates WHERE state!='ARCHIVED' ORDER BY due,k LIMIT 260")];
 const byKey=new Map(raw.map(r=>[r.k,JSON.parse(r.payload)]));
 const saved=previous.marks??{},attempts=previous.attempts??{};
 const ranked=radar.protectedCandidates();
 const order=(a,b)=>Number(ranked.has(key(b)))-Number(ranked.has(key(a)))||(attempts[key(a)]??0)-(attempts[key(b)]??0);
 const records=[...byKey.values()].filter(validCandidate).sort(order);
 const turn=chains[(scan-1)%3],network=scan%2?"bsc":"ethereum";
 const batch=records.filter(e=>e.network===turn&&!fresh(time(saved[key(e)]),now)).slice(0,30);
 const evmCatchupChain=turn==="solana"?network:null;
 const evmCatchupBatch=evmCatchupChain?records.filter(e=>e.network===evmCatchupChain&&!fresh(time(saved[key(e)]),now)).slice(0,20):[];
 const curves=records.filter(e=>e.network==="solana"&&e.transactionConfirmed&&e.curveAddress&&e.curveTokenAccount&&!e.onChainCurve?.complete).slice(0,29);

 const [sol,bsc,ethereum,pairs,evmCatchupPairs,pools]=await Promise.all([
  guarded(()=>venueOnly?radar.venueSol(curves):radar.maintenanceSol(curves,now)),
  ...["bsc","ethereum"].map(c=>guarded(()=>evm(radar,c,now,records.filter(e=>e.network===c),venueOnly))),
  venueOnly?{state:"deferred"}:guarded(()=>dex(radar,turn,batch)),
  venueOnly||!evmCatchupBatch.length?{state:"deferred",marks:[]}:guarded(()=>dex(radar,evmCatchupChain,evmCatchupBatch)),
  venueOnly?{state:"deferred"}:guarded(()=>gecko(radar,network))
 ]);
 const marks={},tried={};
 for(const [k] of byKey){
  if(saved[k]&&now-time(saved[k])<86400000)marks[k]=saved[k];
  if(attempts[k])tried[k]=attempts[k];
 }
 if(pairs.state==="ok")for(const e of batch)tried[key(e)]=now;
 if(evmCatchupPairs?.state==="ok")for(const e of evmCatchupBatch)tried[key(e)]=now;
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
   marks[k]=nextHist.length?{...m,sampleHistory:nextHist}:m;
  }else if(nextHist.length>prevHist.length){
   marks[k]={...existing,sampleHistory:nextHist};
  }
 };
 for(const m of [...(pairs.marks??[]),...(evmCatchupPairs?.marks??[]),...(sol.marks??[])])remember(m);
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
 if(sol.event)additions.push({...sol.event,network:"solana"});
 // Bounded 1-token authenticated GoPlus audit on full maintenance passes so security telemetry stays live under paced budgets.
 if(!venueOnly&&!radar.env?.PREVIEW_MODE&&radar.env?.GOPLUS_APP_KEY&&radar.env?.GOPLUS_APP_SECRET&&typeof radar.auditGoPlus==="function"){
  const auditTarget=records.find(e=>e.network===turn&&!e.evmContractAudit&&!e.thirdPartyRisk)??records.find(e=>e.network!=="solana"&&!e.evmContractAudit&&!e.thirdPartyRisk)??records.find(e=>!e.evmContractAudit&&!e.thirdPartyRisk)??records[0];
  if(auditTarget){
   try{
    const gp=await radar.auditGoPlus(auditTarget.network,auditTarget.mint);
    if(gp){
     const gk=key(auditTarget);
     const prevM=marks[gk]??{network:auditTarget.network,mint:auditTarget.mint};
     marks[gk]={...prevM,sellability:gp.sellability,thirdPartyRisk:gp.thirdPartyRisk??prevM.thirdPartyRisk,evmContractAudit:gp.evmContractAudit??prevM.evmContractAudit};
    }
   }catch{}
  }
 }
 // Keep writes bounded even if a provider returns hundreds of launches.
 if(!venueOnly){
  radar.ingestCompetitive(additions,Date.now());
  radar.trimCompetitive(Date.now(),true);
 }
 // Durable price-only cache. A full risk job remains due even after a quote.
 const detail=x=>({state:x.state,reason:x.reason??null,retryAt:x.retryAt??null,received:x.received??null});
 const at=iso(Date.now());
 const checkpoint={...plan,at,state:"completed",attempts:tried,marks,
  sources:{solana:{...detail(sol),curves:sol.marks?.length??0,curveState:sol.curveState},bsc:detail(bsc),ethereum:detail(ethereum),
   dex:venueOnly?previous.sources?.dex:{...detail(pairs),chain:turn,requested:batch.length,refreshed:pairs.marks?.length??0},gecko:venueOnly?previous.sources?.gecko:{...detail(pools),chain:network,received:pools.rows?.length??0}}};
 radar.put("coverage_v71",checkpoint);
 const rank=radar.top10();
 const previousDecisions=radar.get("maintenance_decisions")??[];
 const infraNow=radar.infra.status();
 const priorSameDay=previousDecisions.find(d=>d?.day===infraNow.day&&Number.isFinite(d?.spentUnits));
 const deltaUnits=priorSameDay?Math.max(0,infraNow.spentUnits-priorSameDay.spentUnits):infraNow.lastCheckpoint?.units??null;
 const freshTotal=Object.values(rank.intelligence.coverage).reduce((n,v)=>n+(v?.fresh??0),0);
 const trackedTotal=Object.values(rank.intelligence.coverage).reduce((n,v)=>n+(v?.tracked??0),0);
 const cooldownCount=Object.values(checkpoint.sources).filter(s=>s?.state==="cooldown"||(Number.isFinite(s?.retryAt)&&s.retryAt>Date.now())).length;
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

