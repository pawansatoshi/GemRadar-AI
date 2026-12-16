// Deterministic, read-only evidence. Never infer insider or owner concentration from token accounts.
export function accountConcentration(largest,supply){
  try{
    if(!Array.isArray(largest?.value)||!largest.value.length||!/^\d+$/.test(supply?.value?.amount??""))return null;
    const total=BigInt(supply.value.amount);if(total<=0n)return null;
    const rows=largest.value;
    if(rows.some(x=>!/^\d+$/.test(x.amount??"")))return null;
    const amounts=rows.map(x=>BigInt(x.amount)).sort((a,b)=>a>b?-1:a<b?1:0);
    const sum=amounts.slice(0,10).reduce((a,b)=>a+b,0n);
    if(sum>total)return null;
    return Number(sum*10000n/total)/100;
  }catch{return null;}
}
const finite=x=>typeof x==="number"&&Number.isFinite(x)?x:null;
export function marketEvidence(pairs,mint,now=Date.now()){
  if(!Array.isArray(pairs))return null;
  const usable=pairs.filter(p=>p?.chainId==="solana"&&p.baseToken?.address===mint&&finite(p.liquidity?.usd)>0);
  const p=usable.sort((a,b)=>b.liquidity.usd-a.liquidity.usd)[0];if(!p)return null;
  const price=Number(p.priceUsd);return {pairAddress:p.pairAddress,priceUsd:Number.isFinite(price)&&price>0?price:null,marketCap:finite(p.marketCap),liquidityUsd:finite(p.liquidity.usd),volume5m:finite(p.volume?.m5),buys5m:finite(p.txns?.m5?.buys),sells5m:finite(p.txns?.m5?.sells),change5m:finite(p.priceChange?.m5),pairCreatedAt:finite(p.pairCreatedAt),checkedAt:new Date(now).toISOString(),source:"DEX Screener",socialClaims:{websites:(p.info?.websites??[]).slice(0,5).map(x=>String(x.url??"").slice(0,300)),socials:(p.info?.socials??[]).slice(0,5).map(x=>({type:String(x.type??x.platform??"").slice(0,30),platform:String(x.platform??x.type??"").slice(0,30),handle:String(x.handle??"").slice(0,80),url:String(x.url??"").slice(0,300)}))}};
}
export function signal(e,now=Date.now()){
  if(e.transactionConfirmed!==true||e.authorities?.mintRevoked!==true||e.authorities?.freezeRevoked!==true)return null;
  if(!e.chainBlockTime||!Number.isFinite(Date.parse(e.chainBlockTime)))return null;
  const age=now-Date.parse(e.chainBlockTime);if(age<0||age>3600000)return null;
  // Account-level concentration is a conservative screen, NOT a top-holder or insider metric.
  if(!Number.isFinite(e.top10TokenAccountsPct)||e.top10TokenAccountsPct>20)return null;
  const m=e.market;
  if(!m||!Number.isFinite(Date.parse(m.checkedAt))||now-Date.parse(m.checkedAt)>120000||Date.parse(m.checkedAt)>now||!Number.isFinite(m.marketCap)||m.marketCap<5000||m.marketCap>150000||m.liquidityUsd<5000||!Number.isFinite(m.volume5m)||m.volume5m<2000||!Number.isFinite(m.buys5m)||!Number.isFinite(m.sells5m)||m.buys5m<20||m.buys5m<1.5*Math.max(1,m.sells5m)||!Number.isFinite(m.change5m)||m.change5m<5)return null;
  return "preliminary-dex-momentum";
}
export function alertText(e){
  const m=e.market;
  return ["GemRadar AI | Preliminary momentum observation (High risk)","यह verified utility या खरीदने की सलाह नहीं है।",String(e.name||e.symbol||"Token").slice(0,80),e.mint,"Chain event: "+e.chainBlockTime,"Observed cap: $"+m.marketCap,"Liquidity: $"+m.liquidityUsd,"5m volume: $"+m.volume5m,"5m buys/sells: "+m.buys5m+"/"+m.sells5m,"5m price change: "+m.change5m+"%","Top 10 token accounts (protocol accounts included): "+e.top10TokenAccountsPct+"%","Mint/freeze authority: revoked","Insider, bundler, sniper, team, social and utility: unverified","Market snapshot: "+m.checkedAt,"https://pump.fun/coin/"+e.mint].join("\n");
}
