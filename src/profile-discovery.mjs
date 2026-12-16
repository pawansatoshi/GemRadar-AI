import {socialProfile} from "./social.mjs";
import {profileKey} from "./public-social.mjs";
const valid=(c,m)=>typeof m==="string"&&(c==="solana"?/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(m):/^0x[0-9a-fA-F]{40}$/.test(m));
const n=v=>typeof v==="number"&&Number.isFinite(v)?v:null;
// A recent pool with a public profile is a research observation only, never confirmed token creation.
export function profilePoolRows(chain,profiles,pairs,now=Date.now()){
 if(!["solana","bsc","ethereum"].includes(chain)||!Array.isArray(pairs))return [];
 const at=new Date(now).toISOString(),map=new Map();
 for(const p of pairs){
 const raw=p?.baseToken?.address;if(p?.chainId!==chain||!valid(chain,raw)||!valid(chain,p.pairAddress))continue;
 const mint=chain==="solana"?raw:raw.toLowerCase(),k=profileKey(chain,mint),profile=profiles[k],born=n(p.pairCreatedAt),liq=n(p.liquidity?.usd),price=Number(p.priceUsd);
 if(!profile||!Array.isArray(profile.links)||!profile.links.length||born===null||born>now||now-born>86400000||liq===null||liq<5000||!Number.isFinite(price)||price<=0)continue;
 const claims={websites:Array.isArray(p.info?.websites)?p.info.websites:[],socials:Array.isArray(p.info?.socials)?p.info.socials:[]};
 const e={network:chain,mint,kind:"profile-pool",name:String(p.baseToken.name??p.baseToken.symbol??"Unnamed token").slice(0,80),symbol:String(p.baseToken.symbol??"").slice(0,24),poolCreatedAt:new Date(born).toISOString(),observedAt:at,checkedAt:at,source:"DEX Screener public profile + recent pool",market:{pairAddress:p.pairAddress,priceUsd:price,marketCap:n(p.marketCap),fdv:n(p.fdv),liquidityUsd:liq,volume5m:n(p.volume?.m5),change5m:n(p.priceChange?.m5),checkedAt:at,source:"DEX Screener",socialClaims:claims},publicSocial:profile,riskLabel:"Incomplete evidence",sellability:{state:"unknown",source:"Not assessed"},links:{detail:"https://gemradar-ai.vercel.app/?view=top10",dex:"https://dexscreener.com/"+chain+"/"+p.pairAddress,explorer:(chain==="solana"?"https://solscan.io/token/":chain==="bsc"?"https://bscscan.com/token/":"https://etherscan.io/token/")+mint}};
 e.socialEvidence=socialProfile(e);if(![e.socialEvidence.website,e.socialEvidence.x,e.socialEvidence.telegram].some(Boolean))continue;
 const old=map.get(k);if(!old||liq>old.market.liquidityUsd)map.set(k,e);
 }return [...map.values()].slice(0,30);
}
// Do not replace a chain research record with a less complete profile observation.
export function mergeProfileRows(base,profiles){
 const map=new Map(base.map(e=>[profileKey(e.network??"solana",e.mint),e]));
 for(const e of profiles){const k=profileKey(e.network,e.mint),old=map.get(k);if(!old){map.set(k,e);continue;}const oldAt=Date.parse(old.liveMarket?.checkedAt??old.market?.checkedAt??"");map.set(k,{...old,publicSocial:e.publicSocial??old.publicSocial,providerSocial:e.providerSocial??old.providerSocial,poolCreatedAt:old.poolCreatedAt??e.poolCreatedAt,liveMarket:!Number.isFinite(oldAt)||Date.parse(e.market.checkedAt)>oldAt?e.market:old.liveMarket,assessment:e.assessment?.flags?.length?{...old.assessment,flags:[...new Set([...(old.assessment?.flags??[]),...e.assessment.flags])]}:old.assessment,jupiterAudit:old.jupiterAudit?.suspicious===true?old.jupiterAudit:e.jupiterAudit??old.jupiterAudit});}return [...map.values()];
}
