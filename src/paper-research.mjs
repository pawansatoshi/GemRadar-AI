// Prospective, read-only paper research. No execution, quotes or invented fills.
const finite=x=>typeof x==="number"&&Number.isFinite(x),pos=x=>finite(x)&&x>0,stamp=x=>Date.parse(x??"");
export const PAPER_POLICY=Object.freeze({version:"paper-v1",positionUsd:25,feeBps:100,spreadBps:50,networkFeeUsd:0.25,maxParticipation:0.005,minLiquidityUsd:5000,entryMinutes:5,exitMinutes:60});
export function paperRoundTrip(base,entry,exit,policy=PAPER_POLICY){
 const p={...PAPER_POLICY,...policy},unknown=reason=>({state:"unmeasured",reason,netUsd:null,returnPct:null,executionVerified:false});
 if(base?.decision?.veto||!base?.decision?.existing)return {...unknown("Not admitted by frozen research policy"),state:"excluded"};
 const at=stamp(base.at),t1=stamp(entry?.at),t2=stamp(exit?.at);
 if(!Number.isFinite(at)||entry?.status!=="observed"||exit?.status!=="observed"||!(t1>=at+p.entryMinutes*60000&&t2>=at+p.exitMinutes*60000&&t2>t1))return unknown("Missing ordered delayed entry/exit observations");
 if(!base.market?.venue||entry.venue!==base.market.venue||exit.venue!==base.market.venue||entry.source!==base.market.source||exit.source!==base.market.source)return unknown("Comparable source/pair not established");
 if(!pos(entry.price)||!pos(exit.price)||!pos(entry.liquidity)||!pos(exit.liquidity))return unknown("Market price or liquidity unavailable");
 if(!Array.isArray(entry.critical)||!Array.isArray(exit.critical))return unknown("Independent risk evidence unavailable at entry/exit");
 if(entry.critical.length||exit.critical.length)return {...unknown("Adverse evidence at entry or exit"),state:"risk-blocked"};
 if(entry.exitFeasibility!=="observed-pass"||exit.exitFeasibility!=="observed-pass")return unknown("Fresh sell route evidence unavailable; no assumed fill");
 if(!pos(p.positionUsd)||!finite(p.feeBps)||p.feeBps<0||!finite(p.spreadBps)||p.spreadBps<0||!finite(p.networkFeeUsd)||p.networkFeeUsd<0||!pos(p.maxParticipation)||p.maxParticipation>0.01)return unknown("Invalid simulation assumptions");
 const size=p.positionUsd,exitMark=size*exit.price/entry.price;
 if(Math.min(entry.liquidity,exit.liquidity)<p.minLiquidityUsd||size/entry.liquidity>p.maxParticipation||exitMark/exit.liquidity>p.maxParticipation)return {...unknown("Position exceeds liquidity participation limit"),state:"liquidity-blocked"};
 // Conservative proxy impact: twice position / displayed aggregate USD liquidity.
 // Not an AMM quote, not executable P&L.
 const entryCost=(p.feeBps+p.spreadBps)/10000+2*size/entry.liquidity,exitCost=(p.feeBps+p.spreadBps)/10000+2*exitMark/exit.liquidity;
 const deployable=size*(1-entryCost)-p.networkFeeUsd;
 if(!(deployable>0)||exitCost>=1)return {...unknown("Assumed costs exceed position"),state:"liquidity-blocked"};
 const proceeds=deployable*(exit.price/entry.price)*(1-exitCost)-p.networkFeeUsd,net=proceeds-size;
 return {state:"simulated",entryAt:entry.at,exitAt:exit.at,positionUsd:size,netUsd:net,returnPct:100*net/size,entryCostPct:entryCost*100,exitCostPct:exitCost*100,executionVerified:false,scope:"Cost-adjusted delayed mark simulation; not executable fills"};
}
export function paperSummary(rows,policy=PAPER_POLICY){
 const groups=new Map();for(const r of rows??[]){if(!r.key||!r.baseline)continue;const item=groups.get(r.key)??{base:r.baseline,outcomes:new Map()};item.outcomes.set(r.minutes,r.outcome);groups.set(r.key,item);}
 const states={},results=[];
 for(const {base,outcomes} of groups.values()){if(!base.decision?.existing||base.decision?.veto)continue;const r=paperRoundTrip(base,outcomes.get(policy.entryMinutes),outcomes.get(policy.exitMinutes),policy);states[r.state]=(states[r.state]??0)+1;if(r.state==="simulated")results.push(r);}
 return {policy,total:Object.values(states).reduce((s,n)=>s+n,0),states,simulated:results.length,positive:results.filter(r=>r.netUsd>0).length,meanReturnPct:results.length?results.reduce((s,r)=>s+r.returnPct,0)/results.length:null,sumIndependentNetUsd:results.length?results.reduce((s,r)=>s+r.netUsd,0):null,scope:"Independent hypothetical positions, not a funded portfolio; unmeasured and blocked positions remain explicit"};
}
export function walletRealizedLedger(events,{historyComplete=false}={}){
 // FIFO for explicitly normalized, reconciled trades only. Transfers/unknown basis invalidate attribution.
 if(!historyComplete)return {state:"unknown",reason:"Complete cost-basis history unavailable",realized:null};
 const lots=[];let realized=0,closed=0,prior=-Infinity;
 for(const e of events??[]){
  const t=stamp(e.at);
  if(!Number.isFinite(t)||t<prior||e.reconciled!==true||!["buy","sell"].includes(e.side)||!pos(e.quantity)||!finite(e.quoteAmount)||e.quoteAmount<0||!finite(e.fee)||e.fee<0)return {state:"unknown",reason:"Unreconciled transfer, fee or trade history",realized:null};
  prior=t;
  if(e.side==="buy"){lots.push({q:e.quantity,cost:e.quoteAmount+e.fee});continue;}
  let remain=e.quantity,cost=0;while(remain>1e-10&&lots.length){const l=lots[0],take=Math.min(remain,l.q),c=l.cost*take/l.q;cost+=c;l.cost-=c;l.q-=take;remain-=take;if(l.q<1e-10)lots.shift();}
  if(remain>1e-10)return {state:"unknown",reason:"Unknown acquisition cost",realized:null};
  realized+=e.quoteAmount-e.fee-cost;closed++;
 }
 return {state:"reconciled",realized,closed,openQuantity:lots.reduce((s,l)=>s+l.q,0),scope:"Single asset and quote currency; normalized complete trades only"};
}
