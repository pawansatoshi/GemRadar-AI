import {socialRows} from "./social.mjs";
export const SITE="https://gemradar-ai.vercel.app";
export const validMint=m=>typeof m==="string"&&/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(m);
const pos=n=>typeof n==="number"&&Number.isFinite(n)&&n>0;
export function tokenLinks(m){
 if(!validMint(m))return {};
 return {detail:SITE+"/?mint="+m,pump:"https://pump.fun/coin/"+m,dex:"https://dexscreener.com/solana/"+m,bitget:"https://web3.bitget.com/en/swap/sol/"+m,rug:"https://rugcheck.xyz/tokens/"+m,explorer:"https://solscan.io/token/"+m};
}
export function priceRange(rows){
 const a=rows.filter(x=>pos(x.price)&&Number.isFinite(Date.parse(x.at))&&typeof x.venue==="string").sort((x,y)=>Date.parse(x.at)-Date.parse(y.at));
 if(!a.length)return null;
 const venue=a.at(-1).venue,b=a.filter(x=>x.venue===venue),prices=b.map(x=>x.price),low=Math.min(...prices),high=Math.max(...prices),latest=b.at(-1).price;
 return {venue,samples:b.length,low,high,latest,first:b[0].price,fromLowPct:100*(latest/low-1),belowHighPct:100*(1-latest/high),firstAt:b[0].at,lastAt:b.at(-1).at,points:b.slice(-48).map(x=>({at:x.at,price:x.price}))};
}
export function riskLabel(e,now=Date.now()){
 const age=now-Date.parse(e.checkedAt??"");
 if(!Number.isFinite(age)||age<0||age>180000||e.enrichmentError)return "Unknown / stale";
 if(["no-route-returned","high-impact"].includes(e.sellability?.state)||e.jupiterAudit?.suspicious===true)return "High observed risk";
 if(e.authorities?.mintRevoked===false||e.authorities?.freezeRevoked===false||e.thirdPartyRisk?.materialFlag)return "High observed risk";
 if(e.assessment?.flags?.length)return "Review required";
 if(e.utilityGate?.eligible===true)return "Checks passed; high-risk asset";
 return "Incomplete evidence";
}
const cb=(text,callback_data)=>({text,callback_data});
export function homeKeyboard(){return {inline_keyboard:[
 [cb("🏆 AI Top 10","/top10"),cb("💎 Find Gems","/gems")],
 [cb("🔍 Discovery","/menu discovery"),cb("🧠 Research","/menu research")],
 [cb("⭐ Watchlist","/menu watchlist"),cb("🔔 Alerts","/menu alerts")],
 [cb("⚙ Settings","/menu settings"),cb("📊 Status","/status")],
 [cb("📈 Performance","/performance"),cb("📘 How to Use","/help")],
 [cb("🧮 P/L Calculator","/calc"),cb("🌐 Language","/lang")],
 [{text:"📱 Open Mini App",web_app:{url:SITE+"/?view=top10"}},{text:"🌐 Open website",url:SITE}]
 ]};}
export function sectionKeyboard(section="discovery"){
 const menus={
  discovery:[[cb("🚀 New Tokens","/new"),cb("⚡ Solana Launches","/scan")],[cb("🟡 BNB Chain","/bnb"),cb("🔵 Ethereum","/eth")],[cb("🔥 Momentum","/trending"),cb("🔄 Migration","/migration")],[cb("🛡 Security Check","/check"),cb("🐋 Wallet Activity","/whales")],[cb("🏠 Home","/start")]],
  research:[[cb("🏆 AI Top 10","/top10"),cb("⭐ Watchlist Cohort","/top10 all pending")],[cb("🔬 Research Lab","/research"),cb("📈 Performance","/performance")],[cb("♻ Refresh Queue","/top10 all refresh"),cb("💊 System Health","/health")],[cb("🛡 Security Check","/check"),cb("🏠 Home","/start")]],
  watchlist:[[cb("⭐ Open Watchlist","/watchlist"),cb("🏆 AI Top 10","/top10")],[cb("🔄 Refresh Queue","/top10 all refresh"),cb("🏠 Home","/start")]],
  alerts:[[cb("🔔 Alert History","/alerts"),cb("🔔 Test notification","/testalert")],[cb("Alerts on","/settings alerts_on"),cb("Alerts off","/settings alerts_off")],[cb("Verified only","/settings verified_only"),cb("Qualified research alerts","/settings preliminary_opt_in")],[cb("🏠 Home","/start")]],
  settings:[[cb("Pause","/settings pause"),cb("Resume","/settings resume")],[cb("Alerts on","/settings alerts_on"),cb("Alerts off","/settings alerts_off")],[cb("Verified only","/settings verified_only")],[cb("Qualified research alerts","/settings preliminary_opt_in")],[cb("🌐 Language","/lang"),cb("📊 Status","/status")],[cb("🏠 Home","/start")]]
 };
 return {inline_keyboard:menus[section]??menus.discovery};
}
export function tokenKeyboard(e){const l=tokenLinks(e.mint);if(!l.detail)return homeKeyboard();return {inline_keyboard:[
 [{text:"📱 Mini App",web_app:{url:l.detail}},{text:"Full research",url:l.detail}],
 [{text:"Copy contract",copy_text:{text:e.mint}},{text:"Pump.fun",url:l.pump}],
 [{text:"DEX Screener",url:l.dex},{text:"Bitget Wallet",url:l.bitget}],
 [{text:"RugCheck",url:l.rug},{text:"Solscan",url:l.explorer}],
 [cb("⭐ Watch","/watch "+e.mint),cb("Remove watch","/unwatch "+e.mint)],[cb("🔄 Refresh research","/refresh "+e.mint)],[cb("🧮 P/L Calculator","/calc")],
 ...socialRows(e).map(b=>[b]),[cb("🏠 Home","/start")]
 ]};}
export function listKeyboard(rows){return {inline_keyboard:[...rows.filter(e=>validMint(e.mint)).slice(0,5).map(e=>[cb("View "+String(e.name||e.symbol||"token").slice(0,35),"/detail "+e.mint)]),[{text:"📱 Mini App",web_app:{url:SITE+"/?view=top10"}},{text:"Website",url:SITE}],[cb("🏠 Home","/start")]]};}
export function settingsKeyboard(){return sectionKeyboard("settings");}
export function ownerUpdate(u,chat){
 const q=u.callback_query,m=q?.message??u.message;
 if(String(m?.chat?.id)!==chat||m?.chat?.type!=="private"||String((q?.from??m?.from)?.id)!==chat)return null;
 if(q){if(typeof q.data!=="string"||new TextEncoder().encode(q.data).length>64)return null;return {text:q.data,callbackId:q.id,messageId:m.message_id,date:null};}
 return {text:m.text??"",date:m.date};
}
