// Public-chain research only. Sampling is not attribution, a trading system, or proof of safety.
import {PUMP,decode58} from "./chain.mjs";
const patterns=[
 [[102,6,61,18,1,218,235,234],"buy",2,3,6],
 [[56,252,116,8,158,223,205,95],"buy",2,3,6],
 [[51,230,133,164,1,127,131,173],"sell",2,3,6],
 [[225,247,80,30,213,179,132,136],"buy",1,5,8],
 [[7,5,29,196,245,23,101,80],"buy",1,5,8],
 [[28,146,222,119,38,196,105,213],"sell",1,5,8]
];
const key=x=>typeof x==="string"&&/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(x);
const finite=x=>typeof x==="number"&&Number.isFinite(x);
function fresh(s,now,max){const t=Date.parse(s??"");return Number.isFinite(t)&&t<=now&&now-t<=max;}
export function tradeEvents(tx,mint,curve,signature){
  if(tx?.meta?.err!==null||!Number.isSafeInteger(tx.slot)||!Number.isFinite(tx.blockTime)||!key(mint)||!key(curve)||typeof signature!=="string")return [];
  const instructions=[...(tx.transaction?.message?.instructions??[]),...(tx.meta.innerInstructions??[]).flatMap(x=>x.instructions??[])];
  const out=[];
  for(const ix of instructions){
    if(ix.programId!==PUMP||!Array.isArray(ix.accounts)||typeof ix.data!=="string")continue;
    try{
      const b=decode58(ix.data),p=patterns.find(x=>x[0].every((v,i)=>b[i]===v));
      if(!p||ix.accounts[p[2]]!==mint||ix.accounts[p[3]]!==curve||!key(ix.accounts[p[4]]))continue;
      out.push({side:p[1],owner:ix.accounts[p[4]],slot:tx.slot,at:new Date(tx.blockTime*1000).toISOString(),signature});
    }catch{}
  }
  return out;
}
export function activitySample(trades,requested,inspected,now=Date.now()){
  const unique=new Map();
  for(const t of trades??[])if(key(t.owner)&&["buy","sell"].includes(t.side)&&fresh(t.at,now,300000))unique.set(t.signature+"|"+t.owner+"|"+t.side,t);
  const a=[...unique.values()],buyers=new Set(),sellers=new Set(),counts=new Map();
  for(const t of a){(t.side==="buy"?buyers:sellers).add(t.owner);counts.set(t.owner,(counts.get(t.owner)??0)+1);}
  const buys=a.filter(t=>t.side==="buy").length,sells=a.length-buys;
  const buySlots=new Map();for(const t of a)if(t.side==="buy"){if(!buySlots.has(t.slot))buySlots.set(t.slot,new Set());buySlots.get(t.slot).add(t.owner);}
  const largestSameSlotBuyers=Math.max(0,...[...buySlots.values()].map(v=>v.size));
  return {sampledTransactions:inspected,requestedTransactions:requested,observedBuys:buys,observedSells:sells,distinctBuyers:buyers.size,distinctSellers:sellers.size,repeatedBuyerSellerAddresses:[...buyers].filter(x=>sellers.has(x)).length,largestSameSlotBuyers,maxObservedAddressActivityPct:a.length?100*Math.max(...counts.values())/a.length:null,coverage:"Bounded recent transactions; unknown instruction variants omitted; same-slot activity is NOT evidence of bundling",complete:false,checkedAt:new Date(now).toISOString()};
}
export function creatorHistory(rows,now=Date.now()){
  if(!Array.isArray(rows))return null;
  const valid=rows.filter(x=>typeof x.signature==="string"&&finite(x.blockTime)&&x.blockTime*1000<=now);
  if(!valid.length)return {sampledTransactions:0,oldestObservedAt:null,historyComplete:false,checkedAt:new Date(now).toISOString()};
  return {sampledTransactions:valid.length,successful:valid.filter(x=>x.err===null).length,oldestObservedAt:new Date(Math.min(...valid.map(x=>x.blockTime))*1000).toISOString(),historyComplete:false,checkedAt:new Date(now).toISOString(),note:"Recent signature history only; not developer identity, full account age, realized profit or insider attribution."};
}
// Strict notification policy: missing independent evidence never qualifies.
export function utilityGate(e,now=Date.now()){
  const reasons=[];
  const age=now-Date.parse(e.chainBlockTime??"");
  if(e.kind!=="create"||e.transactionConfirmed!==true||!finite(age)||age<0||age>3600000)reasons.push("Fresh confirmed creation missing");
  if(!fresh(e.checkedAt,now,180000))reasons.push("Research data stale");
  if(e.onChainCurve?.complete!==false)reasons.push("Pre-DEX curve not confirmed");
  const cap=e.curveValue?.impliedSupplyValueUsd;
  if(!finite(cap)||cap<3000||cap>20000)reasons.push("USD implied value outside $3k-$20k or missing");
  if(e.authorities?.mintRevoked!==true||e.authorities?.freezeRevoked!==true)reasons.push("Authorities not verified revoked");
  if(e.holders?.complete!==true||!finite(e.holders?.top10OwnerPct)||e.holders.top10OwnerPct>=20)reasons.push("Holder concentration unverified or high");
  if(!finite(e.creatorHoldingPct)||e.creatorHoldingPct>=5)reasons.push("Creator holdings unverified or high");
  for(const [field,limit] of [["insiderPct",5],["sniperPct",5],["bundlerPct",10]])if(!finite(e[field])||e[field]<0||e[field]>=limit)reasons.push(field+" unverified or high");
  const review=e.independentReview;
  // A reviewed record is never produced from untrusted project metadata or a model guess.
  if(!review||review.mint!==e.mint||review.status!=="corroborated"||!fresh(review.checkedAt,now,3600000)||review.productVerified!==true||review.teamVerified!==true||review.walletHistoryVerified!==true||review.socialsVerified!==true||review.riskVerified!==true||!Array.isArray(review.sources)||new Set(review.sources.map(x=>x.publisher).filter(Boolean)).size<2)reasons.push("Independent identity, product, team and risk corroboration missing");
  if(!e.socialEvidence?.x||!e.socialEvidence?.telegram||!e.socialEvidence?.website)reasons.push("All three claimed channels required");
  if(!Array.isArray(e.assessment?.flags)||e.assessment.flags.length)reasons.push("Risk flags or assessment missing");
  return {eligible:reasons.length===0,reasons,checkedAt:new Date(now).toISOString(),version:"utility-v1"};
}
export function utilityAlert(e){
  const v=e.curveValue,r=e.independentReview;
  return ["GemRadar AI | Independently corroborated utility research — high risk",e.name??e.mint,e.mint,"Launch IST: "+new Date(e.chainBlockTime).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"}),"Estimated supply value USD: "+v.impliedSupplyValueUsd,"Indicative price USD: "+v.priceUsd,"Curve progress estimate: "+(e.onChainCurve.estimatedProgressPct??"unknown"),"Curve reserves: "+v.realQuoteReserves+" "+v.quoteAsset,"Holders: "+e.holders.holderCount,"Top 10 addresses: "+e.holders.top10OwnerPct+"%","Creator: "+e.creatorHoldingPct+"% | insiders: "+e.insiderPct+"% | snipers: "+e.sniperPct+"% | bundlers: "+e.bundlerPct+"%","Observed trades (bounded sample, not total volume): "+(e.activity?.observedBuys??"unknown")+"/"+(e.activity?.observedSells??"unknown"),e.socialEvidence.x,e.socialEvidence.telegram,e.socialEvidence.website,"Sources: "+r.sources.map(x=>x.url).join(" "), "High-risk research; returns are not guaranteed. No trade executed."].join("\n").slice(0,3900);
}
export function observation(e,now=Date.now()){
  if(e.transactionConfirmed!==true||!fresh(e.checkedAt,now,180000))return null;
  const curve=e.onChainCurve?.complete===false&&finite(e.curveValue?.priceUsd)&&e.curveValue.priceUsd>0;
  const price=curve?e.curveValue.priceUsd:e.market?.priceUsd;
  const venue=curve?"curve:"+(e.curveValue.quoteAsset??"unknown"):"dex:"+(e.market?.pairAddress??"unknown");
  if(!finite(price)||price<=0||venue.endsWith("unknown"))return null;
  return {mint:e.mint,at:new Date(now).toISOString(),price,venue,signal:!!e.signal,features:[finite(e.assessment?.coveragePct)?e.assessment.coveragePct/100:0,finite(e.curveMovement?.observedChangePct)?Math.max(-1,Math.min(1,e.curveMovement.observedChangePct/100)):0,finite(e.holders?.top10OwnerPct)?e.holders.top10OwnerPct/100:1,finite(e.creatorHoldingPct)?e.creatorHoldingPct/100:1],featureVersion:"shadow-v1"};
}
// One baseline per mint; same venue only. Missing 60-minute outcomes are not assumed to be zero.
export function evaluateOutcomes(rows,now=Date.now()){
  const by=new Map();
  for(const r of rows){if(!r||!finite(r.price)||r.price<=0||!finite(Date.parse(r.at))||Date.parse(r.at)>now)continue;if(!by.has(r.mint))by.set(r.mint,[]);by.get(r.mint).push(r);}
  const evaluated=[],counts={matured:0,missing:0,immature:0};
  for(const a of by.values()){
    a.sort((x,y)=>Date.parse(x.at)-Date.parse(y.at));
    const start=a[0],t=Date.parse(start.at);
    if(now<t+75*60000){counts.immature++;continue;}
    counts.matured++;
    const end=a.filter(x=>x.venue===start.venue&&Date.parse(x.at)>=t+60*60000&&Date.parse(x.at)<=t+75*60000)[0];
    if(!end){counts.missing++;continue;}
    evaluated.push({...start,endAt:end.at,returnPct:100*(end.price/start.price-1),label:end.price/start.price>=1.1?1:0});
  }
  evaluated.sort((a,b)=>Date.parse(a.at)-Date.parse(b.at));
  const aggregate=a=>({n:a.length,meanObservedReturnPct:a.length?a.reduce((s,x)=>s+x.returnPct,0)/a.length:null,hit10Pct:a.length?100*a.filter(x=>x.label===1).length/a.length:null});
  return {counts,baseline:aggregate(evaluated),signals:aggregate(evaluated.filter(x=>x.signal)),evaluated,horizonMinutes:60,toleranceMinutes:15,warning:"Observed mark-price changes, not executable returns; missing outcomes and selection bias remain."};
}
// Train chronological shadow logistic classifier only with adequate disjoint time windows.
// Never deploy weights into the alert decision. No performance claim from fixtures.
export function shadowModel(rows){
  const valid=rows.filter(x=>x.featureVersion==="shadow-v1"&&Array.isArray(x.features)&&x.features.length===4&&x.features.every(finite)&&[0,1].includes(x.label)&&finite(Date.parse(x.endAt))).sort((a,b)=>Date.parse(a.at)-Date.parse(b.at));
  const split=Math.floor(valid.length*.7),test=valid.slice(split);
  const cutoff=test.length?Date.parse(test[0].at):0;
  const train=valid.slice(0,split).filter(x=>Date.parse(x.endAt)<cutoff);
  const base={version:"shadow-v1",train:train.length,test:test.length,activated:false};
  if(train.length<100||test.length<30||new Set(train.map(x=>x.label)).size<2||new Set(test.map(x=>x.label)).size<2)return {...base,status:"insufficient-data"};
  const weights=[0,0,0,0,0],sig=z=>1/(1+Math.exp(-Math.max(-30,Math.min(30,z))));
  const predict=x=>sig(weights[0]+x.features.reduce((s,v,i)=>s+v*weights[i+1],0));
  for(let epoch=0;epoch<40;epoch++){const g=[0,0,0,0,0];for(const x of train){const err=predict(x)-x.label;g[0]+=err;for(let i=0;i<4;i++)g[i+1]+=err*x.features[i];}for(let i=0;i<5;i++)weights[i]-=.1*(g[i]/train.length+(i?0.01*weights[i]:0));}
  const prior=train.reduce((s,x)=>s+x.label,0)/train.length;
  const brier=test.reduce((s,x)=>s+(predict(x)-x.label)**2,0)/test.length;
  const baseline=test.reduce((s,x)=>s+(prior-x.label)**2,0)/test.length;
  return {...base,status:"evaluated-shadow-only",brier,baselineBrier:baseline,betterThanBaseline:brier<baseline,weights};
}
