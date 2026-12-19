// Public documented, read-only endpoints. No credentials, no proxying, no restriction bypass.
const HOSTS=new Set(["api.dexscreener.com","api.geckoterminal.com","api.jup.ag","api.honeypot.is"]);
export function errorCode(e){const n=e?.name,msg=String(e?.message??"");if(/illegal invocation|incorrect .this./i.test(msg))return "fetch-context";if(/redirect|unsupported.*mode/i.test(msg))return "redirect-configuration";if(/too many subrequests|subrequest limit/i.test(msg))return "subrequest-limit";if(/network connection lost|dns|tls|socket/i.test(msg))return "network-transport";return n==="TimeoutError"||n==="AbortError"?"timeout":n==="SyntaxError"?"invalid-json":n==="TypeError"?"fetch-type-error":"request-failed";}
export function retryDelay(status,header,now=Date.now(),{jitterRatio=0,random=Math.random}={}){
 let base=0;
 if(status===401||status===403)base=1800000;
 else if(status===429){const numeric=typeof header==="string"&&/^\d+$/.test(header)?Number(header)*1000:Date.parse(header??"")-now;base=Number.isFinite(numeric)?Math.max(180000,numeric):300000;}
 else if(status>=500)base=60000;
 if(!base||!(jitterRatio>0))return base;
 const r=Math.max(0,Math.min(1,typeof random==="function"?Number(random()):0));
 return Math.round(base*(1+r*Math.min(0.35,jitterRatio)));
}
const USER_AGENT="GemRadar-AI/8.1 (+https://gemradar-ai.vercel.app)";
export function providerStatusCategory(result){
 if(!result)return "pending";
 if(result.state==="preview-disabled")return "preview-disabled";
 if(result.state==="unconfigured")return "unconfigured";
 if(result.state==="unsupported"||result.notIndexed===true)return "unsupported";
 if(result.ok)return "live";
 if(result.state==="cooldown"||result.state==="deferred")return "cooldown";
 return "degraded";
}
export async function publicJSON(url,{fetcher=(input,init)=>globalThis.fetch(input,init),now=Date.now(),prior=null,timeout=10000,validate=()=>true,jitterRatio=0,random=Math.random}={}){
 const u=new URL(url);if(u.protocol!=="https:"||!HOSTS.has(u.hostname)||u.username||u.password||u.port)throw Error("Unapproved public provider");
 if(Number.isFinite(prior?.retryAt)&&prior.retryAt>now)return {ok:false,state:"cooldown",reason:prior.reason??"provider cooldown",retryAt:prior.retryAt,at:prior.at,http:prior.http??null};
 const started=Date.now();const base={at:new Date(now).toISOString()};
 try{
 const res=await fetcher(u.href,{headers:{Accept:"application/json","User-Agent":USER_AGENT},signal:AbortSignal.timeout(timeout),redirect:"manual"});
 if(res.status>=300&&res.status<400){try{await res.body?.cancel();}catch{}return {...base,ok:false,state:"degraded",reason:"redirect-not-followed",http:res.status,retryAt:now+180000,latencyMs:Date.now()-started};}
 if(!res.ok){
  try{await res.body?.cancel();}catch{}
  if(u.hostname==="api.honeypot.is"&&res.status===404){
   return {...base,ok:false,state:"unsupported",notIndexed:true,http:404,reason:"Pair not yet indexed on Honeypot.is",retryAt:null,latencyMs:Date.now()-started};
  }
  const delay=retryDelay(res.status,res.headers.get("retry-after"),now,{jitterRatio,random});
  return {...base,ok:false,state:"degraded",reason:"HTTP "+res.status,http:res.status,retryAt:delay?now+delay:null,latencyMs:Date.now()-started};
 }
 const type=res.headers.get("content-type")??"";if(!/^(application\/json|application\/[^;]+\+json)(?:;|$)/i.test(type)){try{await res.body?.cancel();}catch{}return {...base,ok:false,state:"degraded",reason:"non-json-response",latencyMs:Date.now()-started};}
 let data;
 try{data=await boundedJSON(res);}catch(e){
  if(e.message==="response-too-large")return {...base,ok:false,state:"degraded",reason:e.message,retryAt:now+60000};
  throw e;
 }
 if(!validate(data))return {...base,ok:false,state:"degraded",reason:"invalid-schema",latencyMs:Date.now()-started};
 const generated=Date.parse(res.headers.get("date")??""),age=Number(res.headers.get("age")??0);
 if(!Number.isFinite(age)||age<0||age>86400)return {...base,ok:false,state:"degraded",reason:"invalid-age"};
 const at=new Date(Math.min(now-age*1000,Number.isFinite(generated)?generated:now)).toISOString();
 return {at,ok:true,state:"ok",data,latencyMs:Date.now()-started};
 }catch(e){return {...base,ok:false,state:"degraded",reason:errorCode(e),latencyMs:Date.now()-started};}
}

export async function boundedJSON(res){
 const reader=res.body?.getReader?.();
 let data;
 if(reader){
  const decoder=new TextDecoder(),chunks=[];
  let bytes=0;
  while(true){
   const {value,done}=await reader.read();
   if(done)break;
   bytes+=value.byteLength;
   if(bytes>2097152){await reader.cancel();throw new RangeError("response-too-large");}
   chunks.push(decoder.decode(value,{stream:true}));
  }
  data=JSON.parse(chunks.join("")+decoder.decode());
 }else data=await res.json();
 return data;
}
