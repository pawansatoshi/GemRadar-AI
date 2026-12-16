// Public documented, read-only endpoints. No credentials, no proxying, no restriction bypass.
const HOSTS=new Set(["api.dexscreener.com","api.geckoterminal.com","api.jup.ag","api.honeypot.is"]);
export function errorCode(e){const n=e?.name;return n==="TimeoutError"||n==="AbortError"?"timeout":n==="SyntaxError"?"invalid-json":n==="TypeError"?"network-or-redirect":"request-failed";}
export function retryDelay(status,header,now=Date.now()){
 if(status===401||status===403)return 1800000;
 if(status===429){const numeric=typeof header==="string"&&/^\d+$/.test(header)?Number(header)*1000:Date.parse(header??"")-now;return Number.isFinite(numeric)?Math.max(180000,numeric):300000;}
 return status>=500?60000:0;
}
export async function publicJSON(url,{fetcher=fetch,now=Date.now(),prior=null,timeout=10000,validate=()=>true}={}){
 const u=new URL(url);if(u.protocol!=="https:"||!HOSTS.has(u.hostname)||u.username||u.password||u.port)throw Error("Unapproved public provider");
 if(Number.isFinite(prior?.retryAt)&&prior.retryAt>now)return {ok:false,state:"cooldown",reason:prior.reason??"provider cooldown",retryAt:prior.retryAt,at:prior.at,http:prior.http??null};
 const started=Date.now();const base={at:new Date(now).toISOString()};
 try{
 const res=await fetcher(u.href,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(timeout),redirect:"error"});
 if(!res.ok){const delay=retryDelay(res.status,res.headers.get("retry-after"),now);try{await res.body?.cancel();}catch{}return {...base,ok:false,state:"degraded",reason:"HTTP "+res.status,http:res.status,retryAt:delay?now+delay:null,latencyMs:Date.now()-started};}
 const type=res.headers.get("content-type")??"";if(!/^(application\/json|application\/[^;]+\+json)(?:;|$)/i.test(type)){try{await res.body?.cancel();}catch{}return {...base,ok:false,state:"degraded",reason:"non-json-response",latencyMs:Date.now()-started};}
 const data=await res.json();if(!validate(data))return {...base,ok:false,state:"degraded",reason:"invalid-schema",latencyMs:Date.now()-started};
 return {...base,ok:true,state:"ok",data,latencyMs:Date.now()-started};
 }catch(e){return {...base,ok:false,state:"degraded",reason:errorCode(e),latencyMs:Date.now()-started};}
}
