import {currentPrice,researchState} from "./service.mjs";
import {decimalPrice} from "./upgrade.mjs";
const positive=v=>typeof v==="number"&&Number.isFinite(v)&&v>0;
export function freshResearch(e,now=Date.now()){const age=now-Date.parse(e.checkedAt??"");return Number.isFinite(age)&&age>=0&&age<=180000;}
export function selectCommand(rows,cmd,now=Date.now()){
 const all=[...new Map(rows.filter(e=>e?.mint).reverse().map(e=>[e.mint,e])).values()].reverse();
 if(cmd==="/gems")return all.filter(e=>freshResearch(e,now)&&e.utilityGate?.eligible===true).slice(0,5);
 if(cmd==="/trending")return all.filter(e=>freshResearch(e,now)&&e.signal&&e.transactionConfirmed===true&&Array.isArray(e.assessment?.flags)&&!e.assessment.flags.length).sort((a,b)=>(b.assessment?.momentumPct??-Infinity)-(a.assessment?.momentumPct??-Infinity)).slice(0,5);
 return all.filter(e=>e.kind==="create").slice(0,5);
}
export function tokenBrief(e,now=Date.now()){
 const f=freshResearch(e,now),m=e.market??{},v=e.curveValue??{};
 const usd=n=>"$"+n.toLocaleString("en-US",{maximumFractionDigits:2});
 const displayed=currentPrice(e),price=displayed?.usd;
 const cap=positive(m.marketCap)?usd(m.marketCap)+" (DEX)":positive(v.impliedSupplyValueUsd)?usd(v.impliedSupplyValueUsd)+" (implied supply)":positive(e.marketCapSol)?e.marketCapSol.toFixed(2)+" SOL (event)":"unknown";
 const date=Date.parse(e.chainBlockTime??e.observedAt??"");const h=e.priceRange;
 return [String(e.name||e.symbol||("Token "+String(e.mint??"").slice(0,6))).slice(0,60),e.mint,"Value: "+cap+" | Price: "+(positive(price)?decimalPrice(price):"unknown"),"Curve: "+(Number.isFinite(e.onChainCurve?.estimatedProgressPct)?e.onChainCurve.estimatedProgressPct+"%":"unknown")+" | Creator: "+(Number.isFinite(e.creatorHoldingPct)?e.creatorHoldingPct+"%":"unknown"),"Top 10 owner addresses: "+(Number.isFinite(e.holders?.top10OwnerPct)?e.holders.top10OwnerPct+"%":"unknown")+" | Evidence: "+(Number.isFinite(e.assessment?.coveragePct)?e.assessment.coveragePct+"%":"unknown"),"Observed low/high: "+(h?.samples>=2?(decimalPrice(h.low)+" / "+decimalPrice(h.high)+" ("+h.samples+" samples)"):"Insufficient history"),"From low / below high: "+(h?.samples>=2?h.fromLowPct.toFixed(2)+"% / "+h.belowHighPct.toFixed(2)+"%":"Insufficient history"),"Risk: "+(e.riskLabel??"unknown"),"Price time: "+(displayed?.at?new Date(displayed.at).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})+" IST":"Unavailable")+(displayed?.cached?" (last recorded)":"")+"\nResearch: "+researchState(e,now)+" | "+(f&&e.utilityGate?.eligible?"corroborated utility":"unverified utility"),"Event: "+(Number.isFinite(date)?new Date(date).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})+" IST":"unknown")].join("\n");
}
export function scanFallback(status,now=Date.now()){const stamp=Date.parse(status?.started??"");return !Number.isFinite(stamp)||now-stamp>=180000;}
