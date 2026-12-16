// Read-only intelligence derived from bounded, timestamped observations.
const finite=x=>typeof x==="number"&&Number.isFinite(x),stamp=x=>Date.parse(x??"");
const validWallet=x=>typeof x==="string"&&/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(x);
export function sampledBuyers(trades,now=Date.now()){
 return [...new Set((trades??[]).filter(t=>t.side==="buy"&&validWallet(t.owner)&&stamp(t.at)<=now&&now-stamp(t.at)<=300000).map(t=>t.owner))].slice(0,8);
}
export function walletCohort(buyers,records,now=Date.now()){
 const unique=new Map();
 for(const r of records??[]){
  if(!buyers.includes(r.wallet)||!validWallet(r.wallet)||!validWallet(r.mint)||!finite(r.returnPct)||!(stamp(r.firstAt)<stamp(r.outcomeAt)&&stamp(r.outcomeAt)<now))continue;
  unique.set(r.wallet+"|"+r.mint,r);
 }
 const a=[...unique.values()],wallets=new Set(a.map(r=>r.wallet)),tokens=new Set(a.map(r=>r.mint));
 return {at:new Date(now).toISOString(),sampledBuyers:buyers.length,matchedWallets:wallets.size,priorTokenObservations:tokens.size,positiveTokenObservations:new Set(a.filter(r=>r.returnPct>0).map(r=>r.mint)).size,scope:"Bounded wallet participation in previously observed tokens; not realized wallet P&L, identity, or a buy signal"};
}
export function creatorCohort(current,rows,now=Date.now()){
 const creator=current?.onChainCurve?.creator??current?.creator;
 if(current?.transactionConfirmed!==true||!validWallet(creator))return null;
 const t=stamp(current.chainBlockTime);if(!Number.isFinite(t)||t>now)return null;
 const matches=new Set();
 for(const e of rows??[]){if(e?.transactionConfirmed===true&&e.kind==="create"&&validWallet(e.mint)&&e.mint!==current.mint&&(e.onChainCurve?.creator??e.creator)===creator&&stamp(e.chainBlockTime)<t)matches.add(e.mint);}
 return {at:new Date(now).toISOString(),priorObservedLaunches:matches.size,scope:"Confirmed creations in retained local sample; not full developer history or identity"};
}
export function discoveryStats(rows,kind,now=Date.now()){
 const valid=(rows??[]).map(r=>({seen:stamp(kind==="pool"?r.firstPoolObserved??r.observedAt:r.observedAt),born:stamp(kind==="token"?r.chainBlockTime:r.poolCreatedAt),confirmed:r.transactionConfirmed===true})).filter(r=>Number.isFinite(r.seen)&&Number.isFinite(r.born)&&r.seen<=now&&r.seen>=r.born&&(kind!=="token"||r.confirmed));
 const times=valid.map(r=>r.seen-r.born).sort((a,b)=>a-b),q=p=>times.length?times[Math.ceil(times.length*p)-1]:null;
 return {kind,sampled:rows?.length??0,measured:times.length,p50Ms:q(.5),p95Ms:q(.95),scope:kind==="token"?"Confirmed token creation to first recorded observation":"Pool creation to observation; not token birth"};
}
export function chainCoverage(status,stats,now=Date.now()){
 return Object.fromEntries(["solana","bsc","ethereum"].map(c=>{const s=status[c],at=s?.lastSuccessfulScan??s?.finished??s?.at,age=now-stamp(at);
 return [c,{state:!s?"pending":s.state!=="ok"?"degraded":!Number.isFinite(age)||age<0||age>240000?"stale":"observed",at:at??null,stats:stats[c]??null,received:s?.received??null}];}));
}
export function researchPlan({now=Date.now(),solDue=false,evmDue=false,profileDue=false,eventDue=false,previous=null}={}){
 const due=[["solana",solDue],["evm",evmDue],["profile",profileDue],["event",eventDue]].filter(([,v])=>v).map(([k])=>k);
 if(!due.length)return null;
 const ring=["solana","evm","profile","event"],start=(ring.indexOf(previous)+1)%ring.length;
 for(let i=0;i<ring.length;i++){const k=ring[(start+i)%ring.length];if(due.includes(k))return k;}
 return null;
}

 // Compare claimed links across the bounded registry. A collision is a research lead, not proof of impersonation.
import {socialProfile} from "./social.mjs";
function claimKey(url){
 try{const u=new URL(url);let h=u.hostname.toLowerCase().replace(/^www\./,"");if(h==="twitter.com")h="x.com";if(h==="telegram.me")h="t.me";return h+u.pathname.replace(/\/$/,"").toLowerCase();}catch{return null;}
}
export function socialCohort(rows,now=Date.now()){
 const claims=new Map(),profiles=new Map();
 for(const e of rows??[]){const chain=e.network??"solana",key=chain+":"+(chain==="solana"?e.mint:String(e.mint).toLowerCase());if(profiles.has(key))continue;
  const p=socialProfile(e);profiles.set(key,p);
  for(const platform of ["website","x","telegram","discord","github"]){const c=claimKey(p[platform]);if(!c)continue;const k=platform+"|"+c;if(!claims.has(k))claims.set(k,new Set());claims.get(k).add(key);}
 }
 return Object.fromEntries([...profiles].map(([key,p])=>{
  const shared=[];for(const platform of ["website","x","telegram","discord","github"]){const c=claimKey(p[platform]),count=claims.get(platform+"|"+c)?.size??0;if(count>1)shared.push({platform,count});}
  return [key,{at:new Date(now).toISOString(),claimedPlatforms:p.availableCount,conflicts:p.conflicts,shared,organicGrowth:null,communitySize:null,narrative:null,scope:"Observed project claims across retained registry; shared links may be legitimate multi-chain projects; identity and growth unverified"}];
 }));
}
