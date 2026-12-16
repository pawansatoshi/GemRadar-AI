// Research observations, not safety certifications or investment advice.
export const isMint = x => typeof x==="string"&&/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(x);
const positive=x=>typeof x==="number"&&Number.isFinite(x)&&x>0?x:null;
export function curveEvidence(raw){
  const sol=positive(raw?.vSolInBondingCurve), tokens=positive(raw?.vTokensInBondingCurve);
  return {virtualSol:sol,virtualTokens:tokens,indicativePriceSol:sol&&tokens?sol/tokens:null,source:"PumpPortal event; virtual reserves, not DEX liquidity"};
}
export function socialEvidence(claims){
  const urls=[...(Array.isArray(claims?.websites)?claims.websites:[]),...(Array.isArray(claims?.socials)?claims.socials.map(x=>x?.url):[])];
  const result={x:null,telegram:null,website:null,verified:false};
  for(const value of urls){try{const u=new URL(value);if(u.protocol!=="https:"||u.username||u.password)continue;const host=u.hostname.toLowerCase();if(["x.com","twitter.com","www.x.com","www.twitter.com"].includes(host)){if(u.pathname.length>1)result.x??=u.href;}else if(["t.me","telegram.me"].includes(host)){if(u.pathname.length>1)result.telegram??=u.href;}else if(host.includes("."))result.website??=u.href;}catch{}}
  return result;
}
export function summary(e){
  const m=e.market??{},a=e.authorities;
  return [String(e.name||e.symbol||"Token").slice(0,60),e.mint,"Observed market cap: "+(m.marketCap!=null?"$"+m.marketCap:e.marketCapSol!=null?e.marketCapSol+" SOL":"unknown"),"Top 10 token accounts: "+(e.top10TokenAccountsPct??"unknown")+"% (not holder concentration)","Mint/freeze revoked: "+(a?String(a.mintRevoked)+"/"+String(a.freezeRevoked):"unknown"),"5m buys/sells: "+(m.buys5m??"?")+"/"+(m.sells5m??"?"),"Insider/sniper/bundler: unknown; utility not independently verified.","Observed: "+e.observedAt].join("\n");
}
export function outcome(rows){
  const usable=rows.filter(x=>Number.isFinite(x.price)&&x.price>0);
  if(usable.length<2)return null;
  const first=usable[0].price,last=usable.at(-1).price;let high=first,drawdown=0;
  for(const row of usable){high=Math.max(high,row.price);drawdown=Math.max(drawdown,1-row.price/high);}
  return {observations:usable.length,firstPrice:first,lastPrice:last,changePct:100*(last/first-1),maxObservedDrawdownPct:100*drawdown};
}

export function creatorShare(owned,supply){
  try{
    if(!Array.isArray(owned?.value)||!Number.isInteger(supply?.value?.decimals))return null;
    const total=BigInt(supply.value.amount);if(total<=0n)return null;
    let balance=0n;for(const x of owned.value){const a=x?.account?.data?.parsed?.info?.tokenAmount?.amount;if(typeof a!=="string"||!/^\d+$/.test(a))return null;balance+=BigInt(a);}
    return balance<=total?Number(balance*10000n/total)/100:null;
  }catch{return null;}
}
// Excludes only the identified curve token account, not all protocol accounts.
// This is the concentration of observed token accounts, not top beneficial owners.
export function nonCurveAccountShare(largest,supply,curveToken){
  try{
    if(!Array.isArray(largest?.value)||!isMint(curveToken))return null;
    const total=BigInt(supply.value.amount);if(total<=0n)return null;
    const rows=largest.value.filter(x=>x.address!==curveToken);
    if(!rows.length||rows.some(x=>typeof x.amount!=="string"||!/^\d+$/.test(x.amount)))return null;
    const balances=rows.map(x=>BigInt(x.amount)).sort((a,b)=>a>b?-1:a<b?1:0);
    const sum=balances.slice(0,10).reduce((a,b)=>a+b,0n);
    return sum<=total?Number(sum*10000n/total)/100:null;
  }catch{return null;}
}
export function earlySignal(e,now=Date.now()){
  const c=e.onChainCurve,p=e.curveMovement,age=now-Date.parse(e.chainBlockTime??"");
  if(e.kind!=="create"||e.transactionConfirmed!==true||!Number.isFinite(age)||age<0||age>1800000)return null;
  if(e.authorities?.mintRevoked!==true||e.authorities?.freezeRevoked!==true||c?.complete!==false)return null;
  if(!Number.isFinite(c.estimatedProgressPct)||c.estimatedProgressPct<10||c.estimatedProgressPct>85)return null;
  if(!Number.isFinite(e.creatorHoldingPct)||e.creatorHoldingPct>5||!Number.isFinite(e.top10NonCurveAccountsPct)||e.top10NonCurveAccountsPct>20)return null;
  if(!p||!Number.isFinite(p.observedChangePct)||p.observedChangePct<5||!Number.isFinite(Date.parse(p.previousAt))||!Number.isFinite(Date.parse(p.observedAt))||now-Date.parse(p.previousAt)>900000||now-Date.parse(p.observedAt)>120000||Date.parse(p.previousAt)>Date.parse(p.observedAt)||Date.parse(p.observedAt)>now)return null;
  return "preliminary-curve-momentum";
}
export function earlyAlert(e){
  return ["GemRadar AI | Early bonding curve research (VERY HIGH RISK)","यह verified utility या buy recommendation नहीं है।",String(e.name||e.symbol||"Token").slice(0,80),e.mint,"Launch IST: "+new Date(e.chainBlockTime).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})+" IST","Curve progress estimate: "+e.onChainCurve.estimatedProgressPct+"%","Observed curve price movement: "+e.curveMovement.observedChangePct.toFixed(2)+"%","Creator wallet holdings: "+e.creatorHoldingPct+"%","Largest non-curve token accounts: "+e.top10NonCurveAccountsPct+"% of total supply (not unique holders)","Top 10 owner addresses: "+(e.holders?.top10OwnerPct??"unknown")+"% (reconciled snapshot)","Holders: "+(e.holders?.holderCount??"unknown"),"USD price estimate: "+(e.curveValue?.priceUsd??"unknown"),"Implied supply value USD: "+(e.curveValue?.impliedSupplyValueUsd??"unknown"),"Real quote reserves: "+(e.curveValue?e.curveValue.realQuoteReserves+" "+e.curveValue.quoteAsset:"unknown"),"Mint/freeze revoked; team, insider, sniper, bundler and product verification remain unknown.","https://pump.fun/coin/"+e.mint].join("\n");
}
