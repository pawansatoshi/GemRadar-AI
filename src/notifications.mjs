// Owner-only preferences, UTC hours. Defaults preserve existing subscriptions.
const networks=["solana","bsc","ethereum"];
export function preferences(previous,[action,...args]){
 const next={...previous};
 if(action==="chains"&&args.length&&args.every(x=>networks.includes(x)))next.chains=[...new Set(args)];
 if(action==="types"&&args.length&&args.every(x=>["risk","entry","removal","movement","discovery"].includes(x)))next.types=[...new Set(args)];
 if(action==="quiet"){
  if(args[0]==="off")delete next.quiet;
  else if(args.length===2&&args.every(x=>/^(?:[01]?\d|2[0-3])$/.test(x)))next.quiet=args.map(Number);
 }
 if(action==="digest"&&["on","off"].includes(args[0]))next.digest=args[0]==="on";
 return next;
}
export function allowed(settings,network,type,now=Date.now()){
 if(settings.paused||!settings.alerts)return false;
 if(network&&settings.chains&&!settings.chains.includes(network))return false;
 if(type!=="digest"&&settings.types&&!settings.types.includes(type))return false;
 const hour=new Date(now).getUTCHours(),[start,end]=settings.quiet??[0,0];
 if(start===end)return true;
 return start<end?hour<start||hour>=end:hour>=end&&hour<start;
}
export function material(settings,changes,risks,now){
 const accepts=(e,type)=>allowed(settings,e.network??e.key?.split(":")[0],type,now);
 return [
  ...risks.filter(e=>accepts(e,"risk")).map(e=>"Critical risk · "+e.key+" · "+e.reason),
  ...changes.removed.filter(e=>accepts(e,"removal")).map(e=>"Removed · "+e.key+" · "+e.reason),
  ...changes.entered.filter(e=>accepts(e,"entry")&&e.decision?.expires>now).map(e=>"Entered #"+e.rank+" · "+e.key+" · "+e.decision.reason),
  ...changes.moved.filter(e=>accepts(e,"movement")&&(Math.abs(e.from-e.to)>=3||e.to===1)).map(e=>e.key+" · #"+e.from+" → #"+e.to+" · relative evidence rank changed")
 ].slice(0,12);
}
export function digest(settings,rank,history,outcomes,recovery,now){
 const recent=history.filter(h=>Date.parse(h.at)<=now&&now-Date.parse(h.at)<86400000);
 const selected=settings.chains??networks;
 const count=k=>recent.flatMap(h=>h[k]??[]).filter(e=>selected.includes(e.network)).length;
 const window=outcomes.horizons.find(x=>x.minutes===60);
 return ["Daily research · UTC "+new Date(now).toISOString().slice(0,10),
  "Last 24h in retained history · "+count("entered")+" entered · "+count("removed")+" removed · "+count("moved")+" moved",
  ...selected.map(c=>c+" · "+rank.summary[c].freshMarket+"/"+rank.summary[c].tracked+" fresh · "+rank.views[c].live.length+" ranked · "+(recovery.chains[c]?.state??"unknown")),
  "Provider coverage · "+recovery.state+" since "+recovery.changedAt,
  "All-chain 1h outcomes · "+(window?.observed??0)+"/"+(window?.total??0)+" observed · research only"].join("\n");
}
