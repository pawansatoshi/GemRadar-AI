// Pure selection over existing candidate records. Never changes eligibility.
export function selectWindow(records,marks,attempts,now,key,protectedKeys=new Set()){
 const stamp=e=>Date.parse(e.firstObserved??e.observedAt??e.createdAt)||0;
 const pool=[...new Map(records.map(e=>[key(e),e])).values()];
 const used=new Set(), groups={};
 function pick(label,list,size){
  const selected=list.filter(e=>!used.has(key(e))).slice(0,size);
  for(const e of selected)used.add(key(e));
  groups[label]=selected.length;
  return selected;
 }
 const merit=e=>{
  const k=key(e),mark=marks[k],m=mark?.liveMarket??e.liveMarket??e.market;
  if(protectedKeys.has(k))return 1000;
  if(mark?.warningAt||e.thirdPartyRisk?.materialFlag||e.tier==='rejected')return -1;
  const liq=m?.liquidityUsd??0;
  return (liq>=5000?30:0)+Math.log1p(Math.max(0,liq))+Math.log1p(Math.max(0,m?.volume24h??0))+
    (mark?.listed?2:0)+(now-stamp(e)<86400000?1:0);
 };
 const scores=new Map(pool.map(e=>[e,merit(e)]));
 const priority=pick('priority',pool.slice().sort((a,b)=>scores.get(b)-scores.get(a)),20);
 const recent=pick('newlyDiscovered',pool.filter(e=>stamp(e)>0&&stamp(e)<=now).sort((a,b)=>stamp(b)-stamp(a)),15);
 const rotate=pick('rotating',pool.slice().sort((a,b)=>(attempts[key(a)]??0)-(attempts[key(b)]??0)),50-used.size);
 const rows=[...priority,...recent,...rotate];
 return {rows,slots:{...groups,total:rows.length,at:now,keys:rows.map(key)}};
}

// Retain comparable observations for one-hour deltas, without additional SQL.
export function observations(old,market){
 const at=Date.parse(market?.checkedAt);
 if(!Number.isFinite(at)||!(market.priceUsd>0))return old??[];
 const history=(old??[]).filter(p=>p.venue===market.pairAddress&&p.source===market.source&&p.at<at&&at-p.at<=4500000);
 return [...history,{at,venue:market.pairAddress,source:market.source,price:market.priceUsd,
   liquidity:market.liquidityUsd,holders:market.holders}].slice(-48);
}
