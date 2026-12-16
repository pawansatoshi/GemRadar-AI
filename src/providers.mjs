// Published RugCheck summary schema. Cached third-party flags are not proof of safety.
export function riskSummary(raw,mint,now=Date.now()){
  if(!raw||typeof raw!=="object"||raw.error||!Array.isArray(raw.risks)||!Number.isFinite(raw.score_normalised)||raw.score_normalised<0||raw.score_normalised>100)return null;
  if(raw.mint!=null&&raw.mint!==mint)return null;
  if(raw.risks.some(x=>typeof x?.name!=="string"||typeof x?.level!=="string"))return null;
  const risks=raw.risks.slice(0,30).map(x=>({name:x.name.slice(0,100),level:x.level.slice(0,30),description:typeof x.description==="string"?x.description.slice(0,200):null}));
  return {source:"RugCheck public summary",mint,score:raw.score_normalised,risks,materialFlag:raw.risks.some(x=>["danger","critical","high"].includes(x.level.toLowerCase())),fetchedAt:new Date(now).toISOString(),reportAge:"unknown; cached response possible",url:"https://rugcheck.xyz/tokens/"+mint};
}
export function runtimeEvidence(tick,release,now=Date.now()){
  const s=tick?.status,t=tick?.telegram,age=v=>{const a=now-Date.parse(v??"");return Number.isFinite(a)&&a>=0&&a<180000;};
  return {event:"radar_native_tick",release,objectRelease:tick?.objectRelease??null,scanRelease:s?.release??null,releaseMatches:tick?.objectRelease!=null?tick.objectRelease===release&&s?.release===release:s?.release===release,scanner:s?.state??"unknown",scanFresh:age(s?.finished),telegram:t?.state??"unknown",telegramFresh:age(t?.finished),stored:Number.isSafeInteger(tick?.stored)?tick.stored:null,received:Number.isSafeInteger(s?.received)?s.received:null,added:Number.isSafeInteger(s?.added)?s.added:null,source:typeof s?.source==="string"?s.source.slice(0,80):null,verifiedAlerts:Number.isSafeInteger(s?.sent)?s.sent:null,ranking:tick?.ranking??null};
}
