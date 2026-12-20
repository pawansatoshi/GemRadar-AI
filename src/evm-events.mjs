// Bounded read-only confirmed pair-event discovery. No transaction methods, no archive scraping.
// Sources: https://ethereum.publicnode.com/ and https://bsc.publicnode.com/
// https://developers.uniswap.org/docs/protocols/v2/deployments
// https://docs.pancakeswap.finance/trade/trading-faq/swap-faq
import {retryDelay,boundedJSON} from "./public-provider.mjs";
import {alchemyEndpoint,alchemyRedactedId} from "./provider-adapters.mjs";
export const EVM_EVENT_CONFIG=Object.freeze({
 ethereum:{url:"https://ethereum-rpc.publicnode.com",factory:"0x5c69bee701ef814a2b6a3edd4b1652cb9cc5aa6f",wrapped:"0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2",maxBlocks:32,alchemyMaxChunk:10,alchemyMaxChunks:2,label:"Uniswap V2"},
 bsc:{url:"https://bsc-rpc.publicnode.com",factory:"0xca143ce32fe78f1f7019d7d551a6402fc5350c73",wrapped:"0xbb4cdb9cbd36b01bd1cbaebf2de08d9173bc095c",maxBlocks:240,alchemyMaxChunk:10,alchemyMaxChunks:2,label:"PancakeSwap V2"}
});
// Independent documented public providers + optional authenticated Alchemy failover. One attempt per chain interval.
export const EVENT_PROVIDERS=Object.freeze({bsc:["https://bsc-rpc.publicnode.com","https://bsc.drpc.org"],ethereum:["https://ethereum-rpc.publicnode.com","https://eth.drpc.org"]});
export function selectEventProvider(chain,health={},now=Date.now(),env=null){
 const publicUrls=EVENT_PROVIDERS[chain]??[];
 const alchemyId=!env?.PREVIEW_MODE&&typeof env?.ALCHEMY_API_KEY==="string"&&env.ALCHEMY_API_KEY.trim()?alchemyRedactedId(chain):null;
 const list=alchemyId?[alchemyId,...publicUrls]:publicUrls;
 return list.filter(url=>(health[url]?.retryAt??0)<=now).sort((a,b)=>(health[a]?.lastAttempt??0)-(health[b]?.lastAttempt??0))[0]??null;
}
export const PAIR_TOPIC="0x0d3648bd0f6ba80134a33ba9275ac585d9d315f0ad8355cddefde31afa28d0e9";
const addr=x=>typeof x==="string"&&/^0x[0-9a-f]{40}$/i.test(x)?x.toLowerCase():null;
const hash=x=>typeof x==="string"&&/^0x[0-9a-f]{64}$/i.test(x);
const int=x=>typeof x==="string"&&/^0x[0-9a-f]{1,13}$/i.test(x)?Number.parseInt(x,16):null;
const hex=x=>"0x"+x.toString(16);
const wordAddress=x=>typeof x==="string"&&/^0x0{24}[0-9a-f]{40}$/i.test(x)?addr("0x"+x.slice(-40)):null;
export function scanRange(head,cursor,maxBlocks){
 if(!Number.isSafeInteger(head)||head<0||!Number.isSafeInteger(maxBlocks)||maxBlocks<1)return null;
 if(Number.isSafeInteger(cursor)&&cursor>=head)return null;
 const min=Math.max(0,head-maxBlocks+1),start=Number.isSafeInteger(cursor)?Math.max(min,cursor+1):min;
 return {from:start,to:head,skipped:Number.isSafeInteger(cursor)?Math.max(0,start-cursor-1):null};
}
// Alchemy free tier enforces a strict 10-block inclusive cap per eth_getLogs request (to - from + 1 <= 10).
export function chunkScanRange(range,chunkSize=10){
 if(!range||!Number.isSafeInteger(chunkSize)||chunkSize<1)return [];
 const chunks=[];
 for(let start=range.from;start<=range.to;start+=chunkSize){
  chunks.push({from:start,to:Math.min(range.to,start+chunkSize-1)});
 }
 return chunks;
}
export function decodePairLogs(chain,logs,range,now=Date.now()){
 const cfg=EVM_EVENT_CONFIG[chain],rows=new Map();if(!cfg||!Array.isArray(logs)||!range)return [];
 for(const l of logs){
  if(addr(l.address)!==cfg.factory||l.removed!==false||l.topics?.length!==3||l.topics[0]?.toLowerCase()!==PAIR_TOPIC||!hash(l.transactionHash)||!hash(l.blockHash)||int(l.blockNumber)===null||int(l.logIndex)===null)continue;
  const block=int(l.blockNumber);if(block<range.from||block>range.to||typeof l.data!=="string"||!/^0x[0-9a-f]{128}$/i.test(l.data))continue;
  const a=wordAddress(l.topics[1]),b=wordAddress(l.topics[2]),pair=wordAddress(l.data.slice(0,66));
  if(!a||!b||!pair||a===b||pair==="0x"+"0".repeat(40))continue;
  const mint=a===cfg.wrapped?b:b===cfg.wrapped?a:null;if(!mint)continue;
  const id=l.transactionHash.toLowerCase()+":"+int(l.logIndex);rows.set(id,{network:chain,mint,kind:"provider-pool",source:cfg.label+" finalized PairCreated log",observedAt:new Date(now).toISOString(),firstPoolObserved:new Date(now).toISOString(),poolCreatedAt:null,chainBlockNumber:block,poolEvent:{id,blockHash:l.blockHash.toLowerCase(),pairAddress:pair,finality:"provider finalized block"},market:{pairAddress:pair,checkedAt:null,source:"On-chain pair event; price unknown"},sellability:{state:"unknown",source:"Not checked"},links:{explorer:(chain==="bsc"?"https://bscscan.com/token/":"https://etherscan.io/token/")+mint,dex:"https://dexscreener.com/"+chain+"/"+pair}});
 }
 return [...rows.values()].slice(0,30);
}
export async function scanFinalizedPairs(chain,cursor,{fetcher=(...args)=>fetch(...args),now=Date.now(),provider=null,observe=null,venueOnly=false,gap=null,env=null}={}){
 const cfg=EVM_EVENT_CONFIG[chain],alchemyId=alchemyRedactedId(chain);
 const isAlchemy=provider&&provider===alchemyId;
 const url=isAlchemy?(env?.PREVIEW_MODE?null:alchemyEndpoint(chain,env?.ALCHEMY_API_KEY)):(provider??cfg?.url);
 if(!cfg||!url||(!isAlchemy&&!EVENT_PROVIDERS[chain]?.includes(url)))return {ok:false,reason:isAlchemy?"Alchemy API key unavailable":"unsupported-chain-or-provider"};
 let calls=0,mark=null;
 const end=Date.now()+18000;
 async function read(method,params){
  if(++calls>16||Date.now()>=end)throw Error("RPC cycle limit");
  const r=await fetcher(url,{method:"POST",redirect:"manual",headers:{"Content-Type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method,params}),signal:AbortSignal.timeout(Math.max(1,Math.min(6000,end-Date.now())))});
  if(!r.ok){await r.body?.cancel();const e=new Error("HTTP "+r.status);e.httpStatus=r.status;e.retryAt=Math.max(now,Date.now())+Math.max([400,403,404].includes(r.status)?1800000:60000,retryDelay(r.status,r.headers.get("retry-after"),now));throw e;}
  const j=await boundedJSON(r);if(j?.id!==1||j.error||!Object.hasOwn(j,"result"))throw Error(j?.error?.message?"RPC error: "+String(j.error.message).slice(0,60):"RPC unavailable");return j.result;
 }
 try{
  const id=await read("eth_chainId",[]);if(int(id)!==(chain==="bsc"?56:1))throw Error("Unexpected chain ID");
  if(observe){
   try{mark=await observe(read);}catch(e){if(e.retryAt)throw e;}
  }
  if(venueOnly)return {ok:!!mark,mark,reason:mark?null:"No comparable reserve observation"};
  const head=await read("eth_getBlockByNumber",["finalized",false]),n=int(head?.number);
  if(n===null||!hash(head?.hash))throw Error("Finalized block unavailable");
  if(Number.isSafeInteger(cursor)&&n<cursor)return {ok:false,reason:"Finalized cursor regression",retryAt:now+300000,mark};
  const effectiveMax=isAlchemy?Math.min(cfg.maxBlocks,cfg.alchemyMaxChunk*cfg.alchemyMaxChunks):cfg.maxBlocks;
  const range=scanRange(n,cursor,effectiveMax);if(!range)return {ok:true,mark,cursor,rows:[],scannedBlocks:0,skipped:0};
  const chunks=isAlchemy?chunkScanRange(range,cfg.alchemyMaxChunk):[range];
  const logs=[];
  for(const chunk of chunks){
   const batch=await read("eth_getLogs",[{address:cfg.factory,fromBlock:hex(chunk.from),toBlock:hex(chunk.to),topics:[PAIR_TOPIC]}]);
   if(!Array.isArray(batch)||logs.length+batch.length>300)throw Error("Unexpected log batch size");
   logs.push(...batch);
  }
  const rows=decodePairLogs(chain,logs,range,Date.now());
  const gapRange=range.skipped>0&&Number.isSafeInteger(cursor)?{from:cursor+1,to:range.from-1}:null;
  let recoveredRange=null,recoveredRows=[],recoveryRetryAt=0;
  if(gap&&gap.from>=0&&gap.from<=gap.to&&gap.to<range.from&&calls<16&&Date.now()<end-6000){
   const part={from:gap.from,to:Math.min(gap.to,gap.from+9)};
   try{
    const history=await read("eth_getLogs",[{address:cfg.factory,fromBlock:hex(part.from),toBlock:hex(part.to),topics:[PAIR_TOPIC]}]);
    if(Array.isArray(history)&&history.length<=30){
     recoveredRows=decodePairLogs(chain,history,part,Date.now()).map(e=>({...e,historicalRecovery:true}));
     recoveredRange=part;
    }
   }catch(e){recoveryRetryAt=e.retryAt??now+180000;}
  }
  return {ok:true,mark,cursor:range.to,rows,recoveredRange,recoveredRows,retryAt:recoveryRetryAt,scannedBlocks:range.to-range.from+1,skipped:range.skipped,gapRange,coverageMode:gapRange?"sampled-head":"contiguous",matchedLogs:logs.length,chunks:chunks.length,partial:logs.length>30};
 }catch(e){return {ok:false,mark,httpStatus:e.httpStatus??null,reason:/^HTTP \d{3}$/.test(e.message)?e.message:"Finalized event source unavailable",retryAt:e.retryAt??now+180000};}
}

// Maintain disjoint inclusive ranges. At the storage bound, rescan the narrowest
// intervening span instead of dropping any unresolved blocks.
export function pendingRanges(old=[],added=null,done=null){
 const ranges=[];
 for(const gap of [...old,added].filter(Boolean).sort((a,b)=>a.from-b.from)){
  if(!Number.isSafeInteger(gap.from)||!Number.isSafeInteger(gap.to)||gap.from<0||gap.to<gap.from)throw Error("Invalid finalized gap");
  const prev=ranges.at(-1);
  if(prev&&gap.from<=prev.to+1)prev.to=Math.max(prev.to,gap.to);
  else ranges.push({...gap});
 }
 if(done&&ranges[0]?.from===done.from&&done.to<=ranges[0].to){
  if(done.to===ranges[0].to)ranges.shift();
  else ranges[0].from=done.to+1;
 }
 while(ranges.length>64){
  let i=1;
  for(let j=2;j<ranges.length;j++)if(ranges[j].from-ranges[j-1].to<ranges[i].from-ranges[i-1].to)i=j;
  ranges[i-1].to=ranges[i].to;ranges.splice(i,1);
 }
 return ranges;
}

export function commitFinalizedScan(radar,chain,result){
 const k="evm_gaps_"+chain,prior=radar.get(k)??[];
 // Retain any historical discoveries before acknowledging recovery.
 for(const ev of result.recoveredRows??[])radar.sql.exec("INSERT OR IGNORE INTO evm_pools VALUES(?,?,?,?)",chain,ev.mint,ev.observedAt,JSON.stringify(ev));
 const next=pendingRanges(prior,result.gapRange,result.recoveredRange);
 if(prior.length||next.length)radar.put(k,next);
 radar.put("evm_event_cursor_"+chain,result.cursor);
 return next.reduce((sum,r)=>sum+r.to-r.from+1,0);
}
