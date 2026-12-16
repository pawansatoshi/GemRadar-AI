import {safeClaim} from "./social.mjs";
const chains=new Set(["solana","bsc","ethereum"]);
const valid=(chain,mint)=>typeof mint==="string"&&(chain==="solana"?/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(mint):/^0x[0-9a-fA-F]{40}$/.test(mint));
export function profileKey(chain,mint){return chain+":"+(chain==="solana"?mint:String(mint).toLowerCase());}
export function publicProfiles(raw,now=Date.now()){
 const out={};for(const row of (Array.isArray(raw)?raw:[raw]).slice(0,100)){
 const c=row?.chainId,m=row?.tokenAddress;if(!chains.has(c)||!valid(c,m))continue;
 const links=(Array.isArray(row.links)?row.links:[]).slice(0,12).map(x=>safeClaim(x?.url)).filter(Boolean);
 if(links.length)out[profileKey(c,m)]={links:[...new Set(links)],source:"DEX Screener public token profile",checkedAt:new Date(now).toISOString()};
 }return out;
}
// Fetch only content-addressed JSON via a fixed public gateway, never arbitrary project hosts.
export function metadataGateway(uri){
 if(typeof uri!=="string"||uri.length>500)return null;
 let cid;if(uri.startsWith("ipfs://"))cid=uri.slice(7);else{try{const u=new URL(uri);if(u.protocol!=="https:"||u.username||u.password||u.port||u.search||u.hash||!["ipfs.io","gateway.pinata.cloud","cloudflare-ipfs.com","dweb.link"].includes(u.hostname))return null;const m=u.pathname.match(/^\/ipfs\/([^/]+)\/?$/);cid=m?.[1];}catch{return null;}}
 return typeof cid==="string"&&/^(?:Qm[1-9A-HJ-NP-Za-km-z]{44}|bafy[a-z2-7]{20,90})$/.test(cid)?"https://ipfs.io/ipfs/"+cid:null;
}
export function metadataLinks(raw){
 if(!raw||typeof raw!=="object"||Array.isArray(raw))return [];
 const fields=["website","external_url","twitter","x","telegram","discord","github"];
 return [...new Set([raw,raw.extensions,raw.socials,raw.links].filter(v=>v&&typeof v==="object").flatMap(v=>fields.map(k=>safeClaim(v[k]))).filter(Boolean))].slice(0,12);
}
export async function readMetadata(uri,fetcher=(input,init)=>globalThis.fetch(input,init)){
 const url=metadataGateway(uri);if(!url)return [];
 try{const res=await fetcher(url,{signal:AbortSignal.timeout(4000),redirect:"manual",headers:{Accept:"application/json"}});if(!res.ok||!res.body)return [];
 const type=res.headers.get("content-type")??"";if(!/^(application\/json|application\/octet-stream|text\/plain)(?:;|$)/i.test(type))return [];
 const reader=res.body.getReader(),decoder=new TextDecoder();let bytes=0,text="";try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>65536){await reader.cancel();return [];}text+=decoder.decode(value,{stream:true});}text+=decoder.decode();}finally{reader.releaseLock();}
 return metadataLinks(JSON.parse(text));
 }catch{return [];}
}
