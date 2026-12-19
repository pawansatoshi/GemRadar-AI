// Independent public market observations; no wallet, no trade, no paid provider.
import {socialProfile,socialRows} from "./social.mjs";
import {decimalPrice,ist} from "./upgrade.mjs";
export const CHAINS={bsc:{label:"BNB Chain",id:56,explorer:"https://bscscan.com/token/"},ethereum:{label:"Ethereum",id:1,explorer:"https://etherscan.io/token/"}};
export const SOL="So11111111111111111111111111111111111111112";
const evm=x=>typeof x==="string"&&/^0x[0-9a-fA-F]{40}$/.test(x);
const sol=x=>typeof x==="string"&&/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(x);
const number=x=>typeof x==="number"&&Number.isFinite(x)?x:typeof x==="string"&&x.trim()!==""&&Number.isFinite(Number(x))?Number(x):null;
const pos=x=>number(x)>0?number(x):null;
const stamp=now=>new Date(now).toISOString();
export function poolObservations(raw,chain,now=Date.now()){
 const isSol=chain==="solana";
 if((!isSol&&!Object.hasOwn(CHAINS,chain))||!Array.isArray(raw?.data))return [];
 const prefix=isSol?"solana_":chain==="ethereum"?"eth_":"bsc_";
 const included=new Map((Array.isArray(raw.included)?raw.included:[]).filter(x=>x?.type==="token").map(x=>[x.id,x.attributes]));
 const rows=[];
 for(const p of raw.data.slice(0,20)){
  const a=p?.attributes??{},base=p?.relationships?.base_token?.data?.id,meta=included.get(base);
  const rawMint=typeof base==="string"&&base.startsWith(prefix)?base.slice(prefix.length):null;
  const mint=isSol?rawMint:rawMint?.toLowerCase()??null;
  const poolAddr=isSol?(typeof a.address==="string"?a.address:null):(typeof a.address==="string"?a.address.toLowerCase():null);
  if(isSol){
   if(!sol(mint)||!sol(poolAddr)||String(p.id??"")!==prefix+poolAddr||(meta?.address&&meta.address!==mint))continue;
  }else{
   if(!evm(mint)||!evm(poolAddr)||String(p.id??"").toLowerCase()!==prefix+poolAddr||(meta?.address&&meta.address.toLowerCase()!==mint))continue;
  }
  const born=Date.parse(a.pool_created_at??"");if(!Number.isFinite(born)||born>now||now-born>86400000)continue;
  const price=pos(a.base_token_price_usd),liquidity=pos(a.reserve_in_usd);
  const market={pairAddress:poolAddr,priceUsd:price,marketCap:pos(a.market_cap_usd),fdv:pos(a.fdv_usd),liquidityUsd:liquidity,volume5m:number(a.volume_usd?.m5),buys5m:number(a.transactions?.m5?.buys),sells5m:number(a.transactions?.m5?.sells),change5m:number(a.price_change_percentage?.m5),checkedAt:stamp(now),source:"GeckoTerminal new pools"};
  const links=isSol
   ?{detail:"https://gemradar-ai.vercel.app/?network=solana&mint="+mint,dex:"https://dexscreener.com/solana/"+poolAddr,explorer:"https://solscan.io/token/"+mint}
   :evmLinks(chain,mint,poolAddr);
  rows.push({network:chain,mint,kind:"new-pool",name:typeof meta?.name==="string"?meta.name.slice(0,80):typeof a.name==="string"?a.name.slice(0,80):null,symbol:typeof meta?.symbol==="string"?meta.symbol.slice(0,24):null,observedAt:stamp(now),poolCreatedAt:new Date(born).toISOString(),checkedAt:stamp(now),market,source:"GeckoTerminal new pools",riskLabel:"Incomplete evidence",sellability:{state:"unknown",source:"Not yet simulated"},utilityVerified:false,links,missingEvidence:["Pool age is not token launch age","Holder and owner contract controls not independently verified"],researchState:"Pool observation",socialProfile:{verified:false}});
 }
 // one latest comparable pool per token, prefer the highest known reserves
 const unique=new Map();for(const e of rows){const old=unique.get(e.mint);if(!old||(e.market.liquidityUsd??0)>(old.market.liquidityUsd??0))unique.set(e.mint,e);}
 return [...unique.values()].slice(0,12);
}
export function evmLinks(chain,mint,pair){
 if(!Object.hasOwn(CHAINS,chain)||!evm(mint))return {};
 return {detail:"https://gemradar-ai.vercel.app/?network="+chain+"&mint="+mint,dex:"https://dexscreener.com/"+chain+"/"+(evm(pair)?pair:mint),explorer:CHAINS[chain].explorer+mint,honeypot:"https://honeypot.is/"+(chain==="bsc"?"bnb":"ethereum")+"?address="+mint};
}
export function honeypotEvidence(raw,chain,mint,now=Date.now(),pair=null){
 const unknown={state:"unknown",source:"Honeypot.is",checkedAt:stamp(now)};
 if(!Object.hasOwn(CHAINS,chain)||!evm(mint)||raw?.token?.address?.toLowerCase()!==mint.toLowerCase()||Number(raw?.chain?.id)!==CHAINS[chain].id)return unknown;
 if(pair&&(!evm(raw.pairAddress)||raw.pairAddress.toLowerCase()!==pair.toLowerCase()))return unknown;
 const risk=number(raw.summary?.riskLevel),tax=number(raw.simulationResult?.sellTax);
 if(raw.honeypotResult?.isHoneypot===true||risk>=60||tax>=20)return {...unknown,state:"blocked",riskLevel:risk,sellTax:tax};
 if(raw.simulationSuccess!==true||raw.honeypotResult?.isHoneypot!==false||tax===null||tax<0||risk===null)return unknown;
 return {...unknown,state:"simulation-passed",riskLevel:risk,sellTax:tax,contractVerified:raw.contractCode?.openSource===true};
}
export function tokenAudit(raw,mint,now=Date.now()){
 const row=Array.isArray(raw)?raw.find(x=>x?.id===mint):null;if(!row)return null;
 const score=number(row.organicScore);
 return {source:"Jupiter Tokens API",checkedAt:stamp(now),verified:typeof row.isVerified==="boolean"?row.isVerified:null,organicScore:score!==null&&score>=0&&score<=100?score:null,organicLabel:typeof row.organicScoreLabel==="string"?row.organicScoreLabel.slice(0,30):null,suspicious:typeof row.audit?.isSus==="boolean"?row.audit.isSus:null,decimals:Number.isInteger(row.decimals)&&row.decimals>=0&&row.decimals<=18?row.decimals:null,priceUsd:pos(row.usdPrice),links:[row.website,row.twitter,row.telegram,row.discord].filter(x=>typeof x==="string")};
}
export function sellAmount(price,decimals){
 if(!(price>0)||!Number.isInteger(decimals)||decimals<0||decimals>18)return null;
 const n=Math.floor(5/price*10**decimals);
 return Number.isSafeInteger(n)&&n>0?String(n):null;
}
export function solQuoteEvidence(raw,mint,amount,now=Date.now()){
 const base={state:"unknown",source:"Jupiter sell quote (no wallet)",checkedAt:stamp(now),testInputRaw:amount};
 if(!sol(mint)||!raw||raw.inputMint!==mint||raw.outputMint!==SOL||raw.inAmount!==amount)return base;
 const impact=number(raw.priceImpact);
 if(raw.error||raw.errorCode!=null||!Array.isArray(raw.routePlan)||!raw.routePlan.length||!(/^[1-9]\d*$/.test(raw.outAmount??"")))return {...base,state:"no-route-returned"};
 if(impact===null)return base;
 return {...base,state:Math.abs(impact)>10?"high-impact":"route-quoted",priceImpactPct:Math.abs(impact),outputRaw:raw.outAmount};
}
export function solAlertGate(e,now=Date.now()){
 const q=e.sellability,a=e.jupiterAudit,age=x=>now-Date.parse(x??"");
 return Boolean(q?.state==="route-quoted"&&age(q.checkedAt)>=0&&age(q.checkedAt)<=180000&&Number.isFinite(q.priceImpactPct)&&q.priceImpactPct<=10&&!!a&&age(a.checkedAt)>=0&&age(a.checkedAt)<=180000&&a.suspicious===false&&Number.isFinite(a.organicScore)&&a.organicScore>=50);
}
export function evmDisplay(e){
 const p=socialProfile(e);return {...e,socialProfile:p,displayPrice:e.market?.priceUsd?{usd:e.market.priceUsd,at:e.market.checkedAt,source:e.market.source,cached:false}:null,riskLabel:e.sellability?.state==="blocked"?"High observed risk":Date.now()-Date.parse(e.checkedAt)>600000?"Unknown / stale":"Incomplete evidence",researchState:"DEX pool research only"};
}
export function evmBrief(e){const m=e.market??{},q=e.sellability??{};return [CHAINS[e.network]?.label+" | "+(e.name??e.mint),e.mint,"Price: "+decimalPrice(m.priceUsd),"Market cap: "+(m.marketCap==null?"Unknown":"$"+m.marketCap.toFixed(2))+" | FDV: "+(m.fdv==null?"Unknown":"$"+m.fdv.toFixed(2)),"Liquidity: "+(m.liquidityUsd==null?"Unknown":"$"+m.liquidityUsd.toFixed(2)),"Pool created: "+ist(e.poolCreatedAt),"Sell check: "+(q.state??"unknown")+" | Sell tax: "+(q.sellTax==null?"Unknown":q.sellTax+"%"),"Price time: "+ist(m.checkedAt),"Observed low/high: "+(e.priceRange?.samples>=2?decimalPrice(e.priceRange.low)+" / "+decimalPrice(e.priceRange.high):"Insufficient history"),"Social links: "+(socialProfile(e).availableCount??0)+" claimed; unverified","New pool does not prove a new token. Contract controls and holder evidence incomplete. No automatic qualified alert for this network yet."].join("\n");}
export function evmKeyboard(e){const l=e.links??evmLinks(e.network,e.mint);return {inline_keyboard:[[{text:"📱 Mini App",web_app:{url:l.detail}},{text:"Full research",url:l.detail}],[{text:"Copy contract",copy_text:{text:e.mint}},{text:"DEX Screener",url:l.dex}],[{text:"Explorer",url:l.explorer}],...socialRows(e).map(b=>[b]),[{text:"Networks",callback_data:"/networks"},{text:"Home",callback_data:"/start"}]]};}
