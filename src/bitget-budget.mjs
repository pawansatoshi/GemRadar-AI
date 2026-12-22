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
  const charts=stored?.day===day?(stored.charts??0):0;
  const chartLimit=Math.max(8,Math.min(96,Math.floor(limit*0.1)));
  return {day,limit,resetAt,reserved,charged:reserved-credit,charts,chartLimit,provisional:true};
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
    radar.put(KEY,{...(radar.get(KEY)??{}),day,reserved:reserved+left});
    radar.bitgetLease={day,left};
  }
  radar.bitgetLease.left--;
  return {ok:true};
}

// An inspector request can arrive on a cold object. Reserve exactly one call
// durably, preserving the alarm's separate in-memory credit and its next slots.
export function admitChart(radar,now,key=null){
  const {day,limit,charged,reserved,charts,chartLimit}=usage(radar,now);
  const store=radar.get(KEY)??{};
  const infra=radar.infra, status=infra.status();
  const requestKey=key??radar.chartRequestKey??'global';
  const nextByKey=store.day===day&&store.chartNextByKey&&typeof store.chartNextByKey==='object'?store.chartNextByKey:{};
  const legacyNext=store.day===day?(store.chartNext??0):0;
  const next=requestKey==='global'?Math.max(legacyNext,nextByKey.global??0):(nextByKey[requestKey]??0);
  // Charts have their own daily cap and do not wait for the burst curve that
  // smooths scheduled market/research calls. Total daily limit still wins.
  if(next>now||reserved>=limit||charged>=limit||charts>=chartLimit||
    status.overrun||status.spentUnits+1512>=status.coverageLimit)
    return {ok:false,state:'deferred',reason:charts>=chartLimit?'Chart daily refresh cap reached; cached bars unavailable':'Chart refresh deferred to protect scheduled observations'};
  try{
    const interval=status.mode==='recovery-only'?900000:300000;
    const nextByKeyClean=Object.fromEntries([...Object.entries(nextByKey).filter(([k,v])=>typeof v==='number'&&v>now-3600000),[requestKey,now+interval]].slice(-64));
    const nextState={...store,day,reserved:reserved+1,charts:charts+1,chartNextByKey:nextByKeyClean};
    if(requestKey==='global')nextState.chartNext=now+interval;
    radar.put(KEY,nextState);
    return {ok:true};
  }finally{
    infra.coverageLeft=null;
    // Synchronous reservation only. Never leave an open lease for a cold read.
    if(!radar.alarmRunning&&!infra.commandDepth)infra.checkpoint();
  }
}
