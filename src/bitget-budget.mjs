// Shared by every active Bitget path in the single Radar DO. Reserve before I/O.
// A restart forfeits any unspent slots, so replay cannot overspend the day.
const DAY=86400000, KEY='bitget_requests_v1';
export function dailyLimit(env){
  const configured=Number(env?.BITGET_DAILY_CALLS??1008);
  return Number.isSafeInteger(configured)&&configured>=0?Math.min(1008,configured):0;
}
export function usage(radar,now=Date.now()){
  const limit=dailyLimit(radar.env);
  const day=Math.floor(now/DAY),stored=radar.get(KEY);
  const resetAt=(day+1)*DAY;
  // A first installation mid-day cannot know what the previous release spent.
  const reserved=stored?.day===day?stored.reserved:stored?0:Math.floor(limit*(now%DAY)/DAY);
  const credit=radar.bitgetLease?.day===day?radar.bitgetLease.left:0;
  return {day,limit,resetAt,reserved,charged:reserved-credit,provisional:true};
}
export function admitBitget(radar,now){
  const {day,limit,resetAt,reserved,charged}=usage(radar,now);
  const burst=Math.min(6,limit);
  const released=Math.min(limit,burst+Math.floor(limit*(now%DAY)/DAY));
  if(charged>=released){
    return {ok:false,state:'deferred',reason:'Local Bitget budget',retryAt:
      charged>=limit?resetAt:day*DAY+Math.ceil((charged-burst+1)*DAY/limit)};
  }
  if(charged===reserved){
    // The isolated maintenance pass makes one batch call. Reserving eight
    // before eviction would charge seven unused requests on every restart.
    const isolated=radar.infra?.status?.().mode==="recovery-only";
    const left=Math.min(isolated?1:8,limit-reserved);
    radar.put(KEY,{day,reserved:reserved+left,chartNext:radar.get(KEY)?.chartNext??0});
    radar.bitgetLease={day,left};
  }
  radar.bitgetLease.left--;
  return {ok:true};
}

// An inspector request can arrive on a cold object. Reserve exactly one call
// durably, preserving the alarm's separate in-memory credit and its next slots.
export function admitChart(radar,now){
  const {day,limit,charged,reserved}=usage(radar,now);
  const released=Math.min(limit,6+Math.floor(limit*(now%DAY)/DAY));
  const infra=radar.infra, status=infra.status();
  const next=radar.get(KEY)?.chartNext??0;
  if(next>now||reserved>=limit||charged+3>released||radar.alarmRunning||
    status.spentUnits+1512>=status.coverageLimit||!infra.startCoverage())
    return {ok:false,state:'deferred',reason:'Chart refresh deferred to protect scheduled observations'};
  try{
    const interval=status.mode==='recovery-only'?900000:300000;
    radar.put(KEY,{day,reserved:reserved+1,chartNext:now+interval});
    return {ok:true};
  }finally{
    infra.coverageLeft=null;
    // Synchronous reservation only. Never leave an open lease for a cold read.
    if(!radar.alarmRunning&&!infra.commandDepth)infra.checkpoint();
  }
}
