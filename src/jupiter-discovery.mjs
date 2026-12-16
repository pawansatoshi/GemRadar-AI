import {socialProfile,safeClaim} from "./social.mjs";
import {tokenAudit} from "./multichain.mjs";
const num=x=>typeof x==="number"&&Number.isFinite(x)?x:null;
const mint=x=>typeof x==="string"&&/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(x);
export function jupiterRecent(raw,now=Date.now()){
 if(!Array.isArray(raw))return [];
 const rows=[];
 for(const x of raw.slice(0,50)){
  if(!mint(x?.id)||!mint(x.firstPool?.id))continue;
  const born=Date.parse(x.firstPool.createdAt??""),updated=Date.parse(x.updatedAt??"");
  if(!Number.isFinite(born)||born>now||now-born>86400000||!Number.isFinite(updated)||updated>now||now-updated>240000)continue;
  if(!(num(x.usdPrice)>0)||!(num(x.liquidity)>=5000))continue;
  const audit=tokenAudit([x],x.id,now);
  const links=[x.website,x.twitter,x.telegram,x.discord].map(safeClaim).filter(Boolean);
  const at=new Date(now).toISOString(),priceAt=new Date(updated).toISOString();
  const row={network:"solana",mint:x.id,kind:"provider-pool",name:String(x.name??x.symbol??"Unnamed token").slice(0,80),symbol:String(x.symbol??"").slice(0,24),poolCreatedAt:new Date(born).toISOString(),observedAt:at,checkedAt:priceAt,source:"Jupiter recent pools",market:{priceUsd:x.usdPrice,liquidityUsd:x.liquidity,marketCap:num(x.mcap),fdv:num(x.fdv),pairAddress:x.firstPool.id,checkedAt:priceAt,source:"Jupiter token data; aggregate liquidity",change5m:num(x.stats5m?.priceChange)},providerSocial:{links,source:"Jupiter token metadata",checkedAt:at},jupiterAudit:audit,riskLabel:"Incomplete evidence",sellability:{state:"unknown",source:"No sell quote yet"},links:{detail:"https://gemradar-ai.vercel.app/?view=top10",dex:"https://dexscreener.com/solana/"+x.firstPool.id,explorer:"https://solscan.io/token/"+x.id,bitget:"https://web3.bitget.com/en/swap/sol/"+x.id}};
  // Provider audit flags are evidence of risk, not proof of verified chain control.
  if(x.audit?.mintAuthorityDisabled===false||x.audit?.freezeAuthorityDisabled===false)row.assessment={flags:["Jupiter reports an active mint or freeze authority"]};
  row.socialEvidence=socialProfile(row);rows.push(row);
 }
 return rows;
}

// Exact-mint, fresh aggregate provider observation; never substitute a pair-level quote.
export function jupiterRefresh(e,raw,now=Date.now()){
 if((e.network??"solana")!=="solana"||!mint(e.mint)||!Array.isArray(raw))return null;
 const x=raw.find(y=>y?.id===e.mint),at=Date.parse(x?.updatedAt??"");
 if(!x||!Number.isFinite(at)||at>now||now-at>240000||!(num(x.usdPrice)>0)||num(x.liquidity)===null||x.liquidity<0)return null;
 const market={priceUsd:x.usdPrice,liquidityUsd:x.liquidity,marketCap:num(x.mcap),fdv:num(x.fdv),pairAddress:mint(x.firstPool?.id)?x.firstPool.id:null,checkedAt:new Date(at).toISOString(),source:"Jupiter token data; aggregate liquidity",change5m:num(x.stats5m?.priceChange)};
 const links=[x.website,x.twitter,x.telegram,x.discord].map(safeClaim).filter(Boolean);
 // Keep independent chain and sell evidence untouched. Audit observations are separately timestamped.
 const audit=tokenAudit([x],e.mint,at);
 return {...e,liveMarket:market,providerSocial:{links,source:"Jupiter token metadata",checkedAt:market.checkedAt},jupiterAudit:audit};
}
