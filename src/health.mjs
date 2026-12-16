export function scanStarting(last,release,started,persisted){
 const l=last??{};
 return {release,started,state:"sampling",finished:l.finished??null,previousRelease:l.release??null,source:l.source??null,lastSuccessfulScan:persisted??l.lastSuccessfulScan??(l.state==="ok"?l.finished:null),previousState:l.state??"unknown",mode:"Bounded scan in progress; previous completed scan retained"};
}
export function metadataName(asset,mint){
 if(asset?.id!==mint)return null;
 const name=asset?.content?.metadata?.name;
 return typeof name==="string"&&name.trim()?name.trim().slice(0,80):null;
}
