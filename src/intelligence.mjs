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
