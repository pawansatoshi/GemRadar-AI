// Metadata-first scheduling policy. This is research priority, never token verification.
import {socialProfile} from "./social.mjs";
import {informationPriority} from "./adaptive-intelligence.mjs";
export const PRIORITY_POLICY="adaptive-research-v4.1";
const MIN=60000, stamp=v=>Date.parse(v??""),fresh=(v,now,ms)=>Number.isFinite(stamp(v))&&stamp(v)<=now&&now-stamp(v)<ms;
export function hydrateCandidateForPriority(e,mark=null){
 if(!mark||typeof mark!=="object")return e;
 const mergedSocial=mark.providerSocial?.links?.length&&!(e?.providerSocial?.links?.length)?mark.providerSocial:e?.providerSocial;
 const mergedLive=mark.liveMarket?.checkedAt&&(!e?.liveMarket?.checkedAt||stamp(mark.liveMarket.checkedAt)>=stamp(e.liveMarket.checkedAt))?mark.liveMarket:e?.liveMarket;
 return mergedSocial===e?.providerSocial&&mergedLive===e?.liveMarket?e:{...e,...(mergedSocial?{providerSocial:mergedSocial}:{}),...(mergedLive?{liveMarket:mergedLive}:{})};
}
export function researchPriority(e,now=Date.now(),{protectedCandidate=false,ownerWatched=false,adverse=false,noSocialMarketMs=60*MIN}={}){
 const p=socialProfile(e),count=p.availableCount??0;
 const priority=protectedCandidate||ownerWatched?"INCUMBENT":adverse?"RISK_REVIEW":count===0?"NO_SOCIAL":p.website&&p.x&&p.telegram?"HIGH":count>=2?"MEDIUM":"LOW";
 const marketMinutes=priority==="INCUMBENT"?2:priority==="RISK_REVIEW"?15:priority==="NO_SOCIAL"?Math.max(1,Math.round(noSocialMarketMs/MIN)):priority==="HIGH"?3:priority==="MEDIUM"?5:10;
 const deepMinutes=priority==="INCUMBENT"?2:priority==="RISK_REVIEW"?15:priority==="NO_SOCIAL"?60:priority==="HIGH"?3:priority==="MEDIUM"?10:20;
 return {policy:PRIORITY_POLICY,priority,claims:count,marketMs:marketMinutes*MIN,deepMs:deepMinutes*MIN,deepAllowed:priority!=="NO_SOCIAL",reason:priority==="NO_SOCIAL"?"No project social claim discovered; metadata and market recheck only":priority==="INCUMBENT"?"Existing ranked or owner-watched candidate":priority==="RISK_REVIEW"?"Known adverse finding requires controlled follow-up":"Project claims available; identity remains unverified"};
}
export function priorityBatch(rows,now,protectedKeys,limit=30,{marks=null,noSocialMarketMs=60*MIN}={}){
 const due=rows.filter(r=>stamp(r.due)<=now).map(r=>{const parsed=hydrateCandidateForPriority(JSON.parse(r.payload),marks?.[r.k]);return {...r,parsedPayload:parsed,priorityInfo:researchPriority(parsed,now,{protectedCandidate:protectedKeys.has(r.k),adverse:r.state==="QUARANTINED",noSocialMarketMs})};});
 const order=(a,b)=>stamp(a.due)-stamp(b.due)||((stamp(a.lastAttempt)||0)-(stamp(b.lastAttempt)||0));
 const top=due.filter(r=>r.priorityInfo.priority==="INCUMBENT").sort(order);
 const other=due.filter(r=>!["INCUMBENT","NO_SOCIAL"].includes(r.priorityInfo.priority)).sort((a,b)=>{const overdueA=now-stamp(a.due),overdueB=now-stamp(b.due);if(Math.max(overdueA,overdueB)>=900000)return order(a,b);return informationPriority(b.parsedPayload,now)-informationPriority(a.parsedPayload,now)||order(a,b);});
 const low=due.filter(r=>r.priorityInfo.priority==="NO_SOCIAL").sort(order);
 // Reserve at least one exploration slot when possible; unused capacity is recycled.
 const a=top.slice(0,Math.ceil(limit/2)),b=other.slice(0,Math.max(0,limit-a.length-(low.length&&limit>1?Math.max(1,Math.floor(limit/6)):0))),c=low.slice(0,Math.max(0,limit-a.length-b.length));
 return [...a,...b,...c,...top.slice(a.length),...other.slice(b.length),...low.slice(c.length)].slice(0,limit).map(({parsedPayload:_,...r})=>r);
}
export function riskDue(e,now,options={}){
 const p=researchPriority(e,now,options);
 if(!p.deepAllowed)return false;
 if(fresh(e.lastRiskAttempt,now,p.deepMs))return false;
 const state=e.sellability?.state;
 if(["route-quoted","simulation-passed"].includes(state)&&fresh(e.sellability?.checkedAt,now,Math.min(p.deepMs,150000)))return false;
 return true;
}
export function priorityCounts(rows,now,protectedKeys){
 const counts={INCUMBENT:0,RISK_REVIEW:0,HIGH:0,MEDIUM:0,LOW:0,NO_SOCIAL:0},byChain={solana:{...counts},bsc:{...counts},ethereum:{...counts}};
 for(const e of rows){const c=e.network??"solana",k=c+":"+(c==="solana"?e.mint:String(e.mint).toLowerCase()),p=researchPriority(e,now,{protectedCandidate:protectedKeys.has(k),adverse:e.competitiveRiskMemory?.critical?.length>0||["blocked","high-impact","no-route-returned"].includes(e.sellability?.state)||e.thirdPartyRisk?.materialFlag===true||e.assessment?.flags?.length>0});counts[p.priority]++;if(byChain[c])byChain[c][p.priority]++;}
 return {policy:PRIORITY_POLICY,counts,byChain};
}
