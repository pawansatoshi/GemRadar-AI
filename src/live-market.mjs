import {socialProfile} from "./social.mjs";
// Only exact chain/base mint matches. Preserve existing risk and research timestamps.
const n=x=>typeof x==="number"&&Number.isFinite(x)?x:null;
const norm=(x,c)=>c==="solana"?x:String(x??"").toLowerCase();
export function attachMarket(rows,pairs,chain,now=Date.now()){
 if(!Array.isArray(pairs))return rows;
 const grouped=new Map();
 for(const p of pairs){if(p?.chainId!==chain||typeof p.baseToken?.address!=="string"||typeof p.pairAddress!=="string")continue;const k=norm(p.baseToken.address,chain),price=Number(p.priceUsd),liq=n(p.liquidity?.usd);if(!Number.isFinite(price)||price<=0||liq===null||liq<0)continue;
 const old=grouped.get(k);if(!old||liq>old.liquidity.usd)grouped.set(k,p);}
 return rows.map(e=>{const p=grouped.get(norm(e.mint,chain));if(!p)return e;const socialClaims={websites:Array.isArray(p.info?.websites)?p.info.websites:[],socials:Array.isArray(p.info?.socials)?p.info.socials:[]};const liveMarket={priceUsd:Number(p.priceUsd),liquidityUsd:p.liquidity.usd,marketCap:n(p.marketCap),fdv:n(p.fdv),pairAddress:p.pairAddress,checkedAt:new Date(now).toISOString(),source:"DEX Screener batched market observation",socialClaims};const sp=socialProfile({...e,market:{...e.market,socialClaims}});return {...e,liveMarket,socialEvidence:sp};});
}
