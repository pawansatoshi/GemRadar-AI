// All percentages are shares of total minted supply; only known curve-owned reserves are excluded.
export const SOL="So11111111111111111111111111111111111111112";
export const USDC="EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const zero="11111111111111111111111111111111";
const n=x=>typeof x==="number"&&Number.isFinite(x)&&x>=0?x:null;
function integer(x){if(typeof x==="number"&&!Number.isSafeInteger(x))throw Error("unsafe integer");if(!/^\d+$/.test(String(x)))throw Error("invalid amount");return BigInt(x);}
const pct=(a,b)=>Number(a*10000n/b)/100;
export function holderEvidence(data,supply,mint,curve,creator){
  try{
    const total=integer(supply?.value?.amount);if(total<=0n||!Array.isArray(data?.token_accounts)||!data.token_accounts.length)return null;
    const owners=new Map(),seen=new Set();let sum=0n,protocol=0n;
    for(const a of data.token_accounts){
      if(a.mint!==mint||typeof a.owner!=="string"||typeof a.address!=="string"||seen.has(a.address))return null;
      seen.add(a.address);const amount=integer(a.amount);sum+=amount;
      if(amount===0n)continue;
      if(curve&&a.owner===curve){protocol+=amount;continue;}
      owners.set(a.owner,(owners.get(a.owner)??0n)+amount);
    }
    if(sum>total)return null;
    const complete=sum===total;
    const top=[...owners.values()].sort((a,b)=>a>b?-1:a<b?1:0).slice(0,10).reduce((a,b)=>a+b,0n);
    return {complete,coveredSupplyPct:pct(sum,total),curveReservePct:curve?pct(protocol,total):null,holderCount:complete?owners.size:null,observedOwnerCount:owners.size,top10OwnerPct:complete?pct(top,total):null,observedTop10OwnerLowerBoundPct:pct(top,total),creatorHoldingPct:complete&&creator?pct(owners.get(creator)??0n,total):null,indexedSlot:data.last_indexed_slot??null,source:"Helius DAS token accounts; supply reconciliation; addresses not beneficial owners"};
  }catch{return null;}
}
export function solQuote(pairs,now=Date.now()){
  if(!Array.isArray(pairs))return null;
  const valid=pairs.filter(p=>p?.chainId==="solana"&&p.baseToken?.address===SOL&&p.quoteToken?.address===USDC&&n(p.liquidity?.usd)>=100000&&Number(p.priceUsd)>0&&Number.isFinite(Number(p.priceUsd))).sort((a,b)=>b.liquidity.usd-a.liquidity.usd);
  if(!valid.length)return null;
  const p=valid[0];return {usd:Number(p.priceUsd),pairAddress:p.pairAddress,checkedAt:new Date(now).toISOString(),source:"DEX Screener SOL/USDC pair"};
}
export function curveValuation(curve,supply,sol,now=Date.now()){
  try{
    const decimals=supply?.value?.decimals;
    if(!Number.isInteger(decimals)||decimals<0||decimals>18||curve?.complete!==false)return null;
    const quote=curve.quoteMint;
    const quoteDecimals=quote===zero||quote===SOL?9:quote===USDC?6:null;
    if(quoteDecimals===null)return null;
    const base=Number(integer(curve.virtualBaseRaw)),q=Number(integer(curve.virtualQuoteRaw)),real=Number(integer(curve.realQuoteRaw));
    const tokens=Number(integer(supply.value.amount))/10**decimals;
    if(!(base>0&&q>0&&tokens>0))return null;
    const priceQuote=q/base*10**(decimals-quoteDecimals);
    const age=now-Date.parse(sol?.checkedAt??"");
    const usdRate=quoteDecimals===6?1:Number.isFinite(age)&&age>=0&&age<=300000&&n(sol?.usd)>0?sol.usd:null;
    return {quoteAsset:quoteDecimals===6?"USDC":"SOL",priceQuote,priceUsd:usdRate===null?null:priceQuote*usdRate,impliedSupplyValueUsd:usdRate===null?null:priceQuote*usdRate*tokens,realQuoteReserves:real/10**quoteDecimals,realQuoteReservesUsd:usdRate===null?null:real/10**quoteDecimals*usdRate,checkedAt:new Date(now).toISOString(),source:"On-chain virtual reserve ratio × total minted supply; not executable price or circulating market cap",usdSource:quoteDecimals===6?"USDC assumed $1":sol?.source??null};
  }catch{return null;}
}
export function assess(e,now=Date.now()){
  const age=now-Date.parse(e.checkedAt??"");
  const fresh=Number.isFinite(age)&&age>=0&&age<=180000;
  const fields={chain:e.transactionConfirmed===true,authorities:e.authorities?.mintRevoked===true&&e.authorities?.freezeRevoked===true,holders:fresh&&e.holders?.complete===true,creator:fresh&&n(e.creatorHoldingPct)!==null,market:fresh&&(n(e.curveValue?.priceUsd)>0||n(e.market?.priceUsd)>0),momentum:fresh&&(n(e.curveMovement?.observedChangePct)!==null||Number.isFinite(e.market?.change5m)),identity:e.utilityVerified===true,insiders:n(e.insiderPct)!==null,snipers:n(e.sniperPct)!==null,bundlers:n(e.bundlerPct)!==null};
  const coverage=Object.values(fields).filter(Boolean).length*10;
  const flags=[];
  if(e.authorities&&(e.authorities.mintRevoked!==true||e.authorities.freezeRevoked!==true))flags.push("Active mint or freeze authority");
  if(n(e.holders?.top10OwnerPct)>20)flags.push("Concentrated top ten owner addresses");
  if(n(e.creatorHoldingPct)>5)flags.push("Creator share above 5%");
  if(/\bofficial\b|\bfoundation\b/i.test(e.name??"")&&!fields.identity)flags.push("Unverified official identity claim");
  if(!fresh)flags.push("Research evidence stale or missing");
  const candidate=fresh&&fields.chain&&fields.authorities&&fields.holders&&fields.creator&&fields.market&&!flags.length;
  const momentum=e.curveMovement?.observedChangePct??e.market?.change5m??null;
  return {coveragePct:coverage,fields,flags,classification:flags.length?"review":candidate?"preliminary evidence":"insufficient evidence",momentumPct:Number.isFinite(momentum)?momentum:null,verifiedUtility:false,scoreVersion:"evidence-v1",checkedAt:new Date(now).toISOString()};
}
export function reserveBudget(previous,cost,now=Date.now(),limit=20000){
  const day=new Date(now).toISOString().slice(0,10);
  const used=previous?.day===day&&Number.isFinite(previous.used)?previous.used:0;
  return {day,used:used+(used+cost<=limit?cost:0),limit,allowed:used+cost<=limit};
}
