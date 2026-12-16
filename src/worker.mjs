import {accountConcentration,marketEvidence,signal,alertText} from "./research.mjs";
// Read-only discovery MVP. No trading subscriptions or wallet credentials.
const BASE58 = /^[1-9A-HJ-NP-Za-km-z]+$/;
export function normalize(raw, now = Date.now()) {
  if (!raw || typeof raw !== "object" || !["create","migration","migrate"].includes(raw.txType)) return null;
  if (typeof raw.mint !== "string" || raw.mint.length < 32 || raw.mint.length > 44 || !BASE58.test(raw.mint)) return null;
  if (typeof raw.signature !== "string" || raw.signature.length < 64 || raw.signature.length > 90 || !BASE58.test(raw.signature)) return null;
  const num = v => typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null;
  return {mint:raw.mint,signature:raw.signature,kind:raw.txType==="create"?"create":"migration",name:typeof raw.name==="string"?raw.name.slice(0,80):null,symbol:typeof raw.symbol==="string"?raw.symbol.slice(0,20):null,marketCapSol:num(raw.marketCapSol),observedAt:new Date(now).toISOString(),source:"PumpPortal",verification:"unverified"};
}
export function mintEvidence(result) {
  const info = result?.value?.data?.parsed?.info;
  if (!info || !Object.hasOwn(info,"mintAuthority") || !Object.hasOwn(info,"freezeAuthority")) return null;
  return {mintRevoked:info.mintAuthority===null,freezeRevoked:info.freezeAuthority===null,checkedAt:new Date().toISOString()};
}
const json = x => Response.json(x,{headers:{"Cache-Control":"no-store"}});
async function rpc(env,method,params) {
  if (!env.HELIUS_API_KEY) throw Error("RPC not configured");
  const r=await fetch("https://mainnet.helius-rpc.com/?api-key="+encodeURIComponent(env.HELIUS_API_KEY),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method,params}),signal:AbortSignal.timeout(8000)});
  if (!r.ok) throw Error("RPC HTTP "+r.status);
  const j=await r.json(); if(j.error) throw Error("RPC returned error"); return j.result;
}
async function sample() {
  const response=await fetch("https://pumpportal.fun/api/data",{headers:{Upgrade:"websocket"},signal:AbortSignal.timeout(8000)});
  const ws=response.webSocket;
  if(!ws) throw Error("Feed unavailable");
  const events=[];
  await new Promise((resolve,reject)=>{
    let done=false;
    const finish=(error)=>{if(done)return;done=true;clearTimeout(timer);try{ws.close(1000,"sample ended")}catch{};error?reject(error):resolve();};
    const timer=setTimeout(()=>finish(),15000);
    ws.addEventListener("message",e=>{try{const v=normalize(JSON.parse(e.data));if(v&&events.length<100)events.push(v);}catch{}});
    ws.addEventListener("error",()=>finish(Error("Feed socket error")));
    ws.addEventListener("close",()=>finish(Error("Feed closed early")));
    try{ws.accept();ws.send(JSON.stringify({method:"subscribeNewToken"}));ws.send(JSON.stringify({method:"subscribeMigration"}));}catch{finish(Error("Feed subscription failed"));}
  });
  return events;
}
export class Radar {
  constructor(ctx,env){this.ctx=ctx;this.env=env;this.sql=ctx.storage.sql;this.running=false;this.sql.exec("CREATE TABLE IF NOT EXISTS events(signature TEXT NOT NULL,kind TEXT NOT NULL,observed TEXT NOT NULL,payload TEXT NOT NULL,PRIMARY KEY(signature,kind))");this.sql.exec("CREATE TABLE IF NOT EXISTS state(k TEXT PRIMARY KEY,v TEXT NOT NULL)");this.sql.exec("CREATE TABLE IF NOT EXISTS alerts(mint TEXT NOT NULL,kind TEXT NOT NULL,at TEXT NOT NULL,state TEXT NOT NULL,PRIMARY KEY(mint,kind))");}
  get(k){const r=[...this.sql.exec("SELECT v FROM state WHERE k=?",k)][0];return r?JSON.parse(r.v):null;}
  put(k,v){this.sql.exec("INSERT OR REPLACE INTO state(k,v) VALUES(?,?)",k,JSON.stringify(v));}
  async ensureAlarm(){
    if(await this.ctx.storage.getAlarm()===null)await this.ctx.storage.setAlarm(Date.now()+60000);
  }
  async alarm(){
    try{await this.scan();await this.pollCommands();}
    finally{await this.ensureAlarm();}
  }
  async tick(){
    await this.ensureAlarm();
    await this.scan();
    await this.pollCommands();
  }
  async scan(){
    if(this.running)return;
    const last=this.get("status");
    if(last?.started&&Date.now()-Date.parse(last.started)<45000)return;
    this.running=true;
    const started=new Date().toISOString();this.put("status",{started,state:"sampling",mode:"15-second sample per minute; not continuous"});
    try{
      const events=await sample();let added=0;const candidates=[];
      for(const e of events){
        if([...this.sql.exec("SELECT 1 FROM events WHERE signature=? AND kind=?",e.signature,e.kind)].length)continue;
        this.sql.exec("INSERT INTO events VALUES(?,?,?,?)",e.signature,e.kind,e.observedAt,JSON.stringify(e));added++;candidates.push(e);
      }
      let enriched=0,sent=0;
      // Bounded enrichment, prefer migration then one fresh creation; gaps are explicit.
      candidates.sort((a,b)=>Number(b.kind==="migration")-Number(a.kind==="migration"));
      for(const e of candidates.slice(0,1)){
        try{
          const [account,tx,largest,supply]=await Promise.all([rpc(this.env,"getAccountInfo",[e.mint,{encoding:"jsonParsed",commitment:"confirmed"}]),rpc(this.env,"getTransaction",[e.signature,{encoding:"json",commitment:"confirmed",maxSupportedTransactionVersion:0}]),rpc(this.env,"getTokenLargestAccounts",[e.mint,{commitment:"confirmed"}]),rpc(this.env,"getTokenSupply",[e.mint,{commitment:"confirmed"}])]);
          e.authorities=mintEvidence(account);
          e.chainBlockTime=Number.isFinite(tx?.blockTime)?new Date(tx.blockTime*1000).toISOString():null;
          e.transactionConfirmed=!!tx&&tx.meta?.err===null&&Array.isArray(tx.transaction?.message?.accountKeys)&&tx.transaction.message.accountKeys.includes(e.mint);
          e.top10TokenAccountsPct=accountConcentration(largest,supply);
          e.insiderPct=null;e.sniperPct=null;e.bundlerPct=null;e.utilityVerified=false;
          try{
            const market=await fetch("https://api.dexscreener.com/token-pairs/v1/solana/"+e.mint,{signal:AbortSignal.timeout(6000)});
            if(market.ok)e.market=marketEvidence(await market.json(),e.mint);
          }catch{}
          if(e.authorities)enriched++;
          e.signal=signal(e);
          this.sql.exec("UPDATE events SET payload=? WHERE signature=? AND kind=?",JSON.stringify(e),e.signature,e.kind);
          if(e.signal&&await this.notify(e))sent++;
        }catch{e.enrichmentError=true;this.sql.exec("UPDATE events SET payload=? WHERE signature=? AND kind=?",JSON.stringify(e),e.signature,e.kind);}
      }
      this.sql.exec("DELETE FROM events WHERE observed < ?",new Date(Date.now()-7*86400000).toISOString());
      this.put("status",{started,finished:new Date().toISOString(),state:"ok",received:events.length,added,enriched,sent,mode:"15-second sample per minute; gaps not recovered"});
    }catch(e){this.put("status",{started,finished:new Date().toISOString(),state:"error",reason:String(e.message).slice(0,120),mode:"sampled discovery"});}
    finally{this.running=false;}
  }
  async notify(e){
    const token=this.env.TELEGRAM_BOT_TOKEN,chat=this.env.TELEGRAM_CHAT_ID;
    if(!token||!/^\d+$/.test(chat??""))return false;
    if([...this.sql.exec("SELECT 1 FROM alerts WHERE mint=? AND kind=?",e.mint,e.signal)].length)return false;
    const cutoff=new Date(Date.now()-3600000).toISOString();
    if([...this.sql.exec("SELECT COUNT(*) AS n FROM alerts WHERE at>=?",cutoff)][0].n>=3)return false;
    // Record before sending; ambiguous delivery is not auto-retried (avoids duplicates).
    this.sql.exec("INSERT INTO alerts VALUES(?,?,?,?)",e.mint,e.signal,new Date().toISOString(),"attempted");
    let state="unknown";
    try{
      const r=await fetch("https://api.telegram.org/bot"+token+"/sendMessage",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:chat,text:alertText(e),link_preview_options:{is_disabled:true}}),signal:AbortSignal.timeout(8000)});
      const j=await r.json();state=r.ok&&j.ok===true?"sent":"rejected";
    }catch{}
    this.sql.exec("UPDATE alerts SET state=? WHERE mint=? AND kind=?",state,e.mint,e.signal);
    return state==="sent";
  }
  async pollCommands(){
    if(this.polling)return;
    const token=this.env.TELEGRAM_BOT_TOKEN,chat=this.env.TELEGRAM_CHAT_ID;
    if(!token||!/^\d+$/.test(chat??""))return;
    this.polling=true;
    const started=new Date().toISOString();
    let replies=0;
    try{
      const api=async(method,body)=>{
        const r=await fetch("https://api.telegram.org/bot"+token+"/"+method,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(7000)});
        const j=await r.json();if(!r.ok||j.ok!==true)throw Error("Telegram "+method+" rejected ("+r.status+")");return j.result;
      };
      const offset=this.get("telegram_offset")??0;
      const updates=await api("getUpdates",{offset,limit:50,timeout:0,allowed_updates:["message"]});
      for(const u of updates){
        if(!Number.isSafeInteger(u.update_id)||u.update_id<offset)continue;
        this.put("telegram_offset",u.update_id+1);
        const m=u.message;
        if(String(m?.chat?.id)!==chat||m?.chat?.type!=="private"||String(m?.from?.id)!==chat)continue;
        if(!m.date||Date.now()-m.date*1000>15*60000)continue;
        const cmd=(m.text??"").trim().split(/\s+/)[0].split("@")[0].toLowerCase();
        const status=this.get("status")??{state:"not yet scanned"};
        const count=[...this.sql.exec("SELECT COUNT(*) AS n FROM events")][0].n;
        let reply;
        if(cmd==="/start"||cmd==="/help")reply="GemRadar AI | Owner research bot\n/start /help /status /scan /gems /trending /alerts\nScanner samples the live feed; not continuous. Research only, no trading.";
        else if(cmd==="/status")reply="GemRadar AI status: "+status.state+"\nLast scan: "+(status.finished??status.started??"none")+"\nStored events: "+count+"\nCoverage: sampled, not continuous.";
        else if(cmd==="/scan"||cmd==="/gems"||cmd==="/trending"){
          const rows=[...this.sql.exec("SELECT payload FROM events ORDER BY observed DESC LIMIT 30")].map(r=>JSON.parse(r.payload));
          const chosen=(cmd==="/trending"?rows.filter(e=>e.signal):rows.filter(e=>e.kind==="create")).slice(0,5);
          reply="GemRadar AI | "+(cmd==="/trending"?"Preliminary momentum":"Latest sampled discoveries")+"\nLast scan: "+(status.finished??status.started??"none")+" ("+status.state+")\n"+(chosen.length?chosen.map(e=>(e.name||e.symbol||"Token").slice(0,60)+" | "+e.mint+" | "+(e.marketCapSol??"unknown")+" SOL observed MC | unverified").join("\n"):"No matching stored observations. This is not proof that no tokens exist.")+"\nhttps://gemradar-ai.pawansatoshi.workers.dev";
        }else if(cmd==="/alerts"){
          const rows=[...this.sql.exec("SELECT mint,kind,state FROM alerts ORDER BY at DESC LIMIT 5")];
          reply="Recent alert attempts:\n"+(rows.length?rows.map(e=>e.mint+" | "+e.kind+" | "+e.state).join("\n"):"No alert attempts recorded.");
        }else if(["/utility","/whales","/check","/settings"].includes(cmd))reply="This research command is not implemented yet. Use /status or /scan. No fabricated results.";
        else continue;
        await api("sendMessage",{chat_id:chat,text:reply,link_preview_options:{is_disabled:true}});replies++;
        if(replies>=5)break;
      }
      this.put("telegram_status",{started,finished:new Date().toISOString(),state:"ok",replies});
    }catch(e){this.put("telegram_status",{started,finished:new Date().toISOString(),state:"error",reason:String(e.message).slice(0,100)});}
    finally{this.polling=false;}
  }
  async fetch(request){
    const path=new URL(request.url).pathname;
    if(path==="/tick"&&request.method==="POST"){await this.tick();return json({status:this.get("status"),telegram:this.get("telegram_status")});}
    const status=this.get("status")??{state:"not yet scanned"};
    const events=[...this.sql.exec("SELECT payload FROM events ORDER BY observed DESC LIMIT 50")].map(r=>JSON.parse(r.payload));
    const alerts=[...this.sql.exec("SELECT mint,kind,at,state FROM alerts ORDER BY at DESC LIMIT 20")];return json({status,events,alerts,telegram:this.get("telegram_status"),coverage:"Sampled feed only. Missing data is unknown. Preliminary DEX momentum only; no verified utility alerts."});
  }
}
const page=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>GemRadar AI</title><style>body{font:16px system-ui;background:#101b24;color:#e3f0f1;margin:0;padding:24px;max-width:900px;margin-inline:auto}h1{color:#66e0ca}article{border:1px solid #344650;padding:14px;border-radius:12px;margin:10px 0;overflow-wrap:anywhere}small{color:#b5c8d1}a{color:#66e0ca}button{padding:10px}pre{white-space:pre-wrap}</style><h1>GemRadar AI</h1><p>Solana discovery · Read-only MVP</p><p>Sampled coverage, not continuous. Preliminary DEX momentum screening; no verified utility or investment recommendations.</p><pre id="state">Loading actual scanner state…</pre><button id="refresh">Refresh</button><section id="list"></section><script>async function load(){try{const r=await fetch('/api/events',{cache:'no-store'});if(!r.ok)throw Error();const j=await r.json();document.getElementById('state').textContent=JSON.stringify(j.status,null,2);const list=document.getElementById('list');list.replaceChildren();for(const e of j.events){const a=document.createElement('article');const title=document.createElement('strong');title.textContent=(e.name||e.symbol||e.mint)+' · '+e.kind;a.append(title);const p=document.createElement('p');p.textContent=e.mint+' | '+e.observedAt+' | observed MC in SOL: '+(e.marketCapSol??'unknown')+' | unverified';a.append(p);const detail=document.createElement('small');detail.textContent='Top 10 token accounts: '+(e.top10TokenAccountsPct??'unknown')+'% | mint/freeze: '+(e.authorities?String(e.authorities.mintRevoked)+'/'+String(e.authorities.freezeRevoked):'unknown')+' | signal: '+(e.signal??'none');a.append(detail);const link=document.createElement('a');link.href='https://pump.fun/coin/'+encodeURIComponent(e.mint);link.textContent='Pump.fun';a.append(link);list.append(a)}}catch{document.getElementById('state').textContent='Data unavailable';}}document.getElementById('refresh').onclick=load;load();setInterval(load,60000);</script></html>`;
export default {
  async fetch(req,env){const p=new URL(req.url).pathname;
    if(p==="/admin/bootstrap"&&req.method==="POST"){
      const actual=req.headers.get("Authorization")??"", expected="Bearer "+(env.RADAR_BOOTSTRAP_KEY??"");
      if(!env.RADAR_BOOTSTRAP_KEY||actual.length!==expected.length)return new Response("Unauthorized",{status:401});
      let diff=0;for(let i=0;i<expected.length;i++)diff|=actual.charCodeAt(i)^expected.charCodeAt(i);
      if(diff)return new Response("Unauthorized",{status:401});
      return env.RADAR.get(env.RADAR.idFromName("solana")).fetch("https://internal/tick",{method:"POST"});
    }
    if(req.method!=="GET")return new Response("Method not allowed",{status:405});if(p==="/")return new Response(page,{headers:{"Content-Type":"text/html;charset=utf-8","Cache-Control":"no-store"}});if(p==="/api/events"||p==="/health")return env.RADAR.get(env.RADAR.idFromName("solana")).fetch("https://internal/state");return new Response("Not found",{status:404});},
  async scheduled(event,env,ctx){const result=await env.RADAR.get(env.RADAR.idFromName("solana")).fetch("https://internal/tick",{method:"POST"});if(!result.ok)throw Error("Scheduled tick failed");}
};
