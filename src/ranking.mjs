// Transparent rule-based ranking, not a price forecast or safety guarantee.
import {socialProfile,safeClaim} from "./social.mjs";
import {solAlertGate} from "./multichain.mjs";
import {currentPrice} from "./service.mjs";
export const POLICY="top10-v1";
const CHAINS=["solana","bsc","ethereum"];
const finite=x=>typeof x==="number"&&Number.isFinite(x);
const between=(x,a,b)=>finite(x)&&x>=a&&x<=b;
const fresh=(at,now,ms)=>{const a=now-Date.parse(at??"");return finite(a)&&a>=0&&a<=ms;};
const host=x=>{try{return new URL(x).hostname.toLowerCase().replace(/^www\./,"");}catch{return "";}};
const norm=x=>{const u=safeClaim(x);if(!u)return null;const p=new URL(u);let h=p.hostname.toLowerCase().replace(/^www\./,"");if(h==="twitter.com")h="x.com";if(h==="telegram.me")h="t.me";return h+p.pathname.replace(/\/$/,"").toLowerCase();};
export const key=e=>(e.network??"solana")+":"+(e.network&&e.network!=="solana"?String(e.mint).toLowerCase():e.mint);
function valid(e){return CHAINS.includes(e.network??"solana")&&typeof e.mint==="string"&&((e.network??"solana")==="solana"?/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(e.mint):/^0x[0-9a-fA-F]{40}$/.test(e.mint));}
function evidence(review,e,p,now){
 if(!review||review.status!=="reviewed"||review.network!==(e.network??"solana")||review.mint!==e.mint||!fresh(review.checkedAt,now,86400000))return null;
 if(!["blue","gold"].includes(review.xBadge)||!fresh(review.xBadgeCheckedAt,now,86400000))return null;
 if(!p.website||!p.x||!p.telegram||!["website","x","telegram"].every(k=>norm(review.socials?.[k])===norm(p[k])))return null;
 if(!review.teamVerified||!review.productVerified||!review.socialsVerified||!review.walletHistoryVerified||!review.contractMatchVerified||!review.telegramActive)return null;
 const links=Array.isArray(review.sources)?review.sources.filter(x=>typeof x?.publisher==="string"&&safeClaim(x.url)&&typeof x.kind==="string"):[],domains=new Set(links.map(x=>host(x.url)).filter(h=>h&&h!==host(p.website)&&h!==host(p.x)&&h!==host(p.telegram)));
 if(domains.size<2||!["team","product","badge","contract","wallet-history","community"].every(k=>links.some(x=>x.kind===k)))return null;
 return {xBadge:review.xBadge,checkedAt:review.checkedAt,sources:links.slice(0,12).map(x=>({publisher:x.publisher.slice(0,80),kind:x.kind,url:safeClaim(x.url)})),reviewMethod:"Maintainer-reviewed source record (not automatic badge lookup)"};
}
export function assessPick(e,review,now=Date.now()){
 const chain=e.network??"solana",p=socialProfile(e),r=evidence(review,e,p,now),m=e.market??{},v=e.curveValue??{},price=currentPrice(e),reasons=[];
 const gate=(ok,why)=>{if(!ok)reasons.push(why);return !!ok;};
 const age=chain==="solana"?e.chainBlockTime:e.tokenCreatedAt;
 const recent=gate(fresh(age,now,86400000),"Verified token creation within 24h missing");
 const market=gate(!!price&&!price.cached&&fresh(price.at,now,180000)&&!e.enrichmentError&&fresh(e.checkedAt,now,180000),"Fresh price or research missing");
 const links=gate(!!(p.website&&p.x&&p.telegram),"Website, X or Telegram link missing");
 const identity=gate(!!r,"Independent team, product, exact contract, active Telegram and X badge evidence missing or expired");
 const distribution=gate(e.holders?.complete===true&&between(e.holders.top10OwnerPct,0,20)&&between(e.creatorHoldingPct,0,5),"Holder/creator concentration not verified or too high");
 const attribution=gate(between(e.insiderPct,0,5)&&between(e.sniperPct,0,5)&&between(e.bundlerPct,0,10),"Insider/sniper/bundler evidence missing or high");
 const risk=gate(Array.isArray(e.assessment?.flags)&&e.assessment.flags.length===0&&!e.thirdPartyRisk?.materialFlag,"Risk flags present or not assessed");
 const control=gate(chain==="solana"?e.transactionConfirmed===true&&e.authorities?.mintRevoked===true&&e.authorities?.freezeRevoked===true:e.evmContractAudit?.complete===true&&fresh(e.evmContractAudit.checkedAt,now,180000)&&e.evmContractAudit.ownerControlsClear===true,"Chain-specific contract controls not verified");
 const exit=gate(chain==="solana"?solAlertGate(e,now):e.sellability?.state==="simulation-passed"&&fresh(e.sellability.checkedAt,now,180000)&&between(e.sellability.sellTax,0,5)&&e.evmContractAudit?.complete===true,"Fresh exit evidence or organic-risk checks missing");
 const dex=finite(m.liquidityUsd)&&m.liquidityUsd>=5000&&fresh(m.checkedAt,now,180000),curve=chain==="solana"&&e.onChainCurve?.complete===false&&finite(v.realQuoteReservesUsd)&&v.realQuoteReservesUsd>=500&&fresh(v.checkedAt,now,180000);
 const liquidity=gate(dex||curve,"Insufficient fresh liquidity / curve reserves");
 const activity=gate(chain==="solana"?finite(e.jupiterAudit?.organicScore)&&e.jupiterAudit.organicScore>=50:e.evmContractAudit?.organicActivityVerified===true,"Organic activity not corroborated");
 const movement=e.curveMovement?.observedChangePct??m.change5m;
 const score= (control?10:0)+(distribution?8:0)+(attribution&&risk?6:0)+(exit?6:0)+(identity?25:0)+(liquidity?12:0)+(activity?8:0)+(links?5:0)+(identity&&links?10:0)+(market?5:0)+(finite(movement)?Math.min(5,Math.max(0,movement/4)):0);
 const rounded=Math.floor(score);
 // A live research lead is not a qualified pick: price and liquidity must be fresh, at least one social claim must exist, and known adverse evidence excludes it.
 const adverse=e.authorities?.mintRevoked===false||e.authorities?.freezeRevoked===false||e.thirdPartyRisk?.materialFlag||e.jupiterAudit?.suspicious===true||["blocked","no-route-returned","high-impact"].includes(e.sellability?.state)||(finite(e.creatorHoldingPct)&&e.creatorHoldingPct>5)||(finite(e.holders?.top10OwnerPct)&&e.holders.top10OwnerPct>20)||(Array.isArray(e.assessment?.flags)&&e.assessment.flags.length>0);
 const socialCount=[p.website,p.x,p.telegram].filter(Boolean).length;
 const lm=e.liveMarket;
 const lmFresh=finite(lm?.priceUsd)&&lm.priceUsd>0&&fresh(lm.checkedAt,now,240000);
 const observedPrice=lmFresh?{usd:lm.priceUsd,at:lm.checkedAt}:price;
 const livePrice=!!observedPrice&&!observedPrice.cached&&fresh(observedPrice.at,now,240000);
 const liveLiquidity=(lmFresh&&finite(lm.liquidityUsd)&&lm.liquidityUsd>=5000)||(finite(m.liquidityUsd)&&m.liquidityUsd>=5000&&fresh(m.checkedAt,now,240000))||curve;
 const liveReasons=[];
 if(!livePrice)liveReasons.push("Fresh observed price missing");
 if(!liveLiquidity)liveReasons.push("Fresh liquidity below threshold or missing");
 if(!socialCount)liveReasons.push("No project social link found");
 if(adverse)liveReasons.push("Known risk flag or excessive concentration");
 if(!fresh(chain==="solana"?(e.chainBlockTime??e.poolCreatedAt):e.poolCreatedAt,now,86400000))liveReasons.push("Recent confirmed event or pool timestamp missing");
 const liveLead=liveReasons.length===0;
 return {key:key(e),network:chain,mint:e.mint,name:e.name??e.symbol??"Unnamed token",score:rounded,liveLead,liveReasons,socialCount,discoverySource:e.source??"Stored chain observation",poolCreatedAt:e.poolCreatedAt??null,livePriceUsd:observedPrice?.usd??null,livePriceAt:observedPrice?.at??null,liveLiquidityUsd:lmFresh?lm.liquidityUsd:m.liquidityUsd??v.realQuoteReservesUsd??null,qualified:recent&&market&&links&&identity&&distribution&&attribution&&risk&&control&&exit&&liquidity&&activity&&rounded>=85,reasons,review:r,checksPassed:11-reasons.length,priceUsd:price?.usd??null,priceAt:price?.at??null,marketCap:m.marketCap??null,impliedValue:v.impliedSupplyValueUsd??m.fdv??null,liquidityUsd:m.liquidityUsd??v.realQuoteReservesUsd??null,low:e.priceRange?.samples>=2?e.priceRange.low:null,high:e.priceRange?.samples>=2?e.priceRange.high:null,socials:{website:p.website,x:p.x,telegram:p.telegram},links:e.links??{},checkedAt:e.checkedAt??null};
}
export function rankPicks(rows,reviews=[],now=Date.now()){
 const unique=new Map();for(const e of rows){if(!valid(e))continue;const k=key(e),old=unique.get(k);if(!old||Date.parse(e.checkedAt??e.observedAt??0)>Date.parse(old.checkedAt??old.observedAt??0))unique.set(k,e);}
 const records=new Map(reviews.map(r=>[key(r),r])),evaluated=[...unique.values()].map(e=>assessPick(e,records.get(key(e)),now));
 const live=evaluated.filter(e=>e.liveLead&&!e.qualified).sort((a,b)=>b.checksPassed-a.checksPassed||b.score-a.score||b.socialCount-a.socialCount||a.key.localeCompare(b.key));
 const sorted=evaluated.filter(e=>e.qualified).sort((a,b)=>b.score-a.score||a.key.localeCompare(b.key));
 const rank=a=>a.slice(0,10).map((e,i)=>({...e,rank:i+1}));
 const liveRank=a=>rank(a).map(e=>({...e,priceUsd:e.livePriceUsd,priceAt:e.livePriceAt,liquidityUsd:e.liveLiquidityUsd}));
 const diagnostics={};for(const e of evaluated)for(const reason of e.liveReasons)diagnostics[reason]=(diagnostics[reason]??0)+1;
 const pending=evaluated.filter(e=>!e.qualified).sort((a,b)=>b.checksPassed-a.checksPassed||a.key.localeCompare(b.key));
 return {policy:POLICY,at:new Date(now).toISOString(),evaluated:evaluated.length,qualified:sorted.length,liveCount:live.length,diagnostics,live:liveRank(live),liveByChain:Object.fromEntries(CHAINS.map(c=>[c,liveRank(live.filter(e=>e.network===c))])),overall:rank(sorted),chains:Object.fromEntries(CHAINS.map(c=>[c,rank(sorted.filter(e=>e.network===c))])),pending:pending.slice(0,10),pendingByChain:Object.fromEntries(CHAINS.map(c=>[c,pending.filter(e=>e.network===c).slice(0,10)])),warning:"Evidence ranking only; no guarantee of safety or returns. Pending projects are not recommendations."};
}
export function rankingChanges(previous,next){
 const a=new Map((previous?.overall??[]).map(e=>[e.key,e])),b=new Map(next.overall.map(e=>[e.key,e]));
 return {at:next.at,entered:[...b.values()].filter(e=>!a.has(e.key)),removed:[...a.values()].filter(e=>!b.has(e.key)).map(e=>({...e,reason:"No longer in overall top 10; evidence may have expired, deteriorated or been outranked"})),moved:[...b.values()].filter(e=>a.has(e.key)&&a.get(e.key).rank!==e.rank).map(e=>({key:e.key,name:e.name,from:a.get(e.key).rank,to:e.rank}))};
}
export function rankingKeyboard(view="all",mode="live",rows=[]){
 const buttons=rows.slice(0,10).map(e=>[{text:(e.rank?"#"+e.rank+" ":"")+String(e.name).slice(0,36),callback_data:e.network==="solana"?"/detail "+e.mint:"/evm "+(e.network==="bsc"?"b":"e")+" "+e.mint}]);
 return {inline_keyboard:[[{text:"Overall Top 10",callback_data:"/top10 all"},{text:"Solana",callback_data:"/top10 solana"}],[{text:"BNB Chain",callback_data:"/top10 bsc"},{text:"Ethereum",callback_data:"/top10 ethereum"}],[{text:"Live research",callback_data:"/top10 "+view+" live"},{text:"Strict verified",callback_data:"/top10 "+view+" verified"}],[{text:"Research queue",callback_data:"/top10 "+view+" pending"},{text:"Ranking history",callback_data:"/top10 history"}],...buttons,[{text:"Website",url:"https://gemradar-ai.vercel.app/?view=top10"},{text:"Home",callback_data:"/start"}]]};
}
export function demoResult(){
 // Pure synthetic test, never stored, never sent as a live pick, no token addresses or links returned.
 const now=Date.parse("2026-01-01T00:00:00Z"),at=new Date(now).toISOString(),mk=(mint,name,move)=>({mint,name,chainBlockTime:at,checkedAt:at,transactionConfirmed:true,authorities:{mintRevoked:true,freezeRevoked:true},holders:{complete:true,top10OwnerPct:10},creatorHoldingPct:1,insiderPct:1,sniperPct:1,bundlerPct:1,assessment:{flags:[]},sellability:{state:"route-quoted",checkedAt:at,priceImpactPct:1},jupiterAudit:{checkedAt:at,organicScore:80,suspicious:false},market:{priceUsd:1,checkedAt:at,liquidityUsd:10000,change5m:move},socialEvidence:{website:"https://example.org",x:"https://x.com/example",telegram:"https://t.me/examplegroup"}});
 const A=mk("A".repeat(44),"DEMO A",12),B=mk("B".repeat(44),"DEMO B",20),C=mk("C".repeat(44),"DEMO C",30);
 const review=e=>({status:"reviewed",network:"solana",mint:e.mint,checkedAt:at,xBadge:"blue",xBadgeCheckedAt:at,teamVerified:true,productVerified:true,socialsVerified:true,walletHistoryVerified:true,contractMatchVerified:true,telegramActive:true,socials:e.socialEvidence,sources:["team","product","badge","contract","wallet-history","community"].map((kind,i)=>({kind,publisher:"Synthetic fixture",url:"https://"+(i%2?"example.net":"example.com")+"/"+kind}))});
 const first=rankPicks([A,B,C],[review(A),review(B)],now),second=rankPicks([{...A,sellability:{state:"no-route-returned"}},B,C],[review(A),review(B),review(C)],now),change=rankingChanges(first,second);
 return {first:first.overall.map(e=>e.name+" "+e.score),second:second.overall.map(e=>e.name+" "+e.score),entered:change.entered.map(e=>e.name),removed:change.removed.map(e=>e.name),rejected:first.pending.map(e=>e.name)};
}
