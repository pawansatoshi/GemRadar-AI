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
  constructor(ctx,env){this.ctx=ctx;this.env=env;this.sql=ctx.storage.sql;this.running=false;this.sql.exec("CREATE TABLE IF NOT EXISTS events(signature TEXT NOT NULL,kind TEXT NOT NULL,observed TEXT NOT NULL,payload TEXT NOT NULL,PRIMARY KEY(signature,kind))");this.sql.exec("CREATE TABLE IF NOT EXISTS state(k TEXT PRIMARY KEY,v TEXT NOT NULL)");}
  get(k){const r=[...this.sql.exec("SELECT v FROM state WHERE k=?",k)][0];return r?JSON.parse(r.v):null;}
  put(k,v){this.sql.exec("INSERT OR REPLACE INTO state(k,v) VALUES(?,?)",k,JSON.stringify(v));}
  async scan(){
    if(this.running)return;this.running=true;
    const started=new Date().toISOString();this.put("status",{started,state:"sampling",mode:"15-second sample per minute; not continuous"});
    try{
      const events=await sample();let added=0;const candidates=[];
      for(const e of events){
        if([...this.sql.exec("SELECT 1 FROM events WHERE signature=? AND kind=?",e.signature,e.kind)].length)continue;
        this.sql.exec("INSERT INTO events VALUES(?,?,?,?)",e.signature,e.kind,e.observedAt,JSON.stringify(e));added++;if(e.kind==="create")candidates.push(e);
      }
      let enriched=0;
      for(const e of candidates.slice(0,2)){
        try{
          const [account,tx]=await Promise.all([rpc(this.env,"getAccountInfo",[e.mint,{encoding:"jsonParsed",commitment:"confirmed"}]),rpc(this.env,"getTransaction",[e.signature,{encoding:"json",commitment:"confirmed",maxSupportedTransactionVersion:0}])]);
          e.authorities=mintEvidence(account);
          e.chainBlockTime=Number.isFinite(tx?.blockTime)?new Date(tx.blockTime*1000).toISOString():null;
          e.transactionConfirmed=!!tx&&!tx.meta?.err;
          if(e.authorities)enriched++;
          this.sql.exec("UPDATE events SET payload=? WHERE signature=? AND kind=?",JSON.stringify(e),e.signature,e.kind);
        }catch{}
      }
      this.sql.exec("DELETE FROM events WHERE observed < ?",new Date(Date.now()-7*86400000).toISOString());
      this.put("status",{started,finished:new Date().toISOString(),state:"ok",received:events.length,added,enriched,mode:"15-second sample per minute; gaps not recovered"});
    }catch(e){this.put("status",{started,finished:new Date().toISOString(),state:"error",reason:String(e.message).slice(0,120),mode:"sampled discovery"});}
    finally{this.running=false;}
  }
  async fetch(request){
    const path=new URL(request.url).pathname;
    if(path==="/tick"&&request.method==="POST"){await this.scan();return json({ok:true});}
    const status=this.get("status")??{state:"not yet scanned"};
    const events=[...this.sql.exec("SELECT payload FROM events ORDER BY observed DESC LIMIT 50")].map(r=>JSON.parse(r.payload));
    return json({status,events,coverage:"Sampled feed only. Missing data is unknown. No verified token alerts or momentum scores yet."});
  }
}
const page=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>GemRadar AI</title><style>body{font:16px system-ui;background:#101b24;color:#e3f0f1;margin:0;padding:24px;max-width:900px;margin-inline:auto}h1{color:#66e0ca}article{border:1px solid #344650;padding:14px;border-radius:12px;margin:10px 0;overflow-wrap:anywhere}small{color:#b5c8d1}a{color:#66e0ca}button{padding:10px}pre{white-space:pre-wrap}</style><h1>GemRadar AI</h1><p>Solana discovery · Read-only MVP</p><p>Sampled coverage, not continuous. No verified candidates or investment recommendations.</p><pre id="state">Loading actual scanner state…</pre><button id="refresh">Refresh</button><section id="list"></section><script>async function load(){try{const r=await fetch('/api/events',{cache:'no-store'});if(!r.ok)throw Error();const j=await r.json();document.getElementById('state').textContent=JSON.stringify(j.status,null,2);const list=document.getElementById('list');list.replaceChildren();for(const e of j.events){const a=document.createElement('article');const title=document.createElement('strong');title.textContent=(e.name||e.symbol||e.mint)+' · '+e.kind;a.append(title);const p=document.createElement('p');p.textContent=e.mint+' | '+e.observedAt+' | observed MC in SOL: '+(e.marketCapSol??'unknown')+' | unverified';a.append(p);const link=document.createElement('a');link.href='https://pump.fun/coin/'+encodeURIComponent(e.mint);link.textContent='Pump.fun';a.append(link);list.append(a)}}catch{document.getElementById('state').textContent='Data unavailable';}}document.getElementById('refresh').onclick=load;load();setInterval(load,60000);</script></html>`;
export default {
  async fetch(req,env){const p=new URL(req.url).pathname;if(req.method!=="GET")return new Response("Method not allowed",{status:405});if(p==="/")return new Response(page,{headers:{"Content-Type":"text/html;charset=utf-8","Cache-Control":"no-store"}});if(p==="/api/events"||p==="/health")return env.RADAR.get(env.RADAR.idFromName("solana")).fetch("https://internal/state");return new Response("Not found",{status:404});},
  async scheduled(event,env,ctx){ctx.waitUntil(env.RADAR.get(env.RADAR.idFromName("solana")).fetch("https://internal/tick",{method:"POST"}));}
};
