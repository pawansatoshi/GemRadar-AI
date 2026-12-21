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
    const left=Math.min(8,limit-reserved);
    radar.put(KEY,{day,reserved:reserved+left});
    radar.bitgetLease={day,left};
  }
  radar.bitgetLease.left--;
  return {ok:true};
}
