// Maintenance observations only. Never advance checkedAt on a token audit.
import {decodeCurve,encode58} from "./chain.mjs";
import {curveValuation} from "./evidence.mjs";
import {EVM_EVENT_CONFIG} from "./evm-events.mjs";
const TOKEN=new Set(["TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA","TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"]);
const iso=x=>new Date(x).toISOString();
const timely=(t,now)=>Number.isFinite(t)&&now>=t&&now-t<180000;
function bytes(a){
 if(!TOKEN.has(a?.owner)||a.data?.[1]!=="base64"||a.data[0].length>32768)return null;
 return Uint8Array.from(atob(a.data[0]),x=>x.charCodeAt(0));
}
export function curveMark(e,[curve,mint,ata],slotTime,quote,now){
 if(!e.transactionConfirmed||!timely(slotTime,now))return null;
 try{
  const m=bytes(mint),a=bytes(ata);
  if(!m||!a||mint.owner!==ata.owner||m.length<82||a.length<165||m[45]!==1||a[108]!==1||
    encode58(a.slice(0,32))!==e.mint||encode58(a.slice(32,64))!==e.curveAddress)return null;
  const state=decodeCurve({value:curve},null);
  if(!state||state.complete!==false)return null;
  const supply={value:{decimals:m[44],amount:new DataView(m.buffer).getBigUint64(36,true).toString()}};
  const value=curveValuation(state,supply,quote,now);
  if(!value||!Number.isFinite(value.priceUsd)||value.priceUsd<=0)return null;
  const t=value.quoteAsset==="SOL"?Math.min(slotTime,Date.parse(quote.observedAt??quote.checkedAt)):slotTime;
  if(!timely(t,now))return null;
  return {curveAddress:e.curveAddress,curveValue:{...value,checkedAt:iso(t)},onChainCurve:{...state,checkedAt:iso(slotTime)}};
 }catch{return null;}
}
export async function curveBatch(records,read,quote,now=Date.now()){
 const eligible=records.filter(e=>e.transactionConfirmed&&e.curveTokenAccount&&e.curveAddress).slice(0,30);
 if(!eligible.length)return [];
 const accounts=eligible.flatMap(e=>[e.curveAddress,e.mint,e.curveTokenAccount]);
 let result=await read("getMultipleAccounts",[accounts,{encoding:"base64",commitment:"confirmed"}]);
 if(!Number.isSafeInteger(result?.context?.slot)||!Array.isArray(result.value)||result.value.length!==accounts.length)return [];
 let time=null;
 try{
  time=await read("getBlockTime",[result.context.slot]);
 }catch(err){
  if(!err?.slotUnavailable)throw err;
  // Bounded single retry using finalized commitment so we do not stall on a pruned/skipped confirmed slot.
  try{
   const fin=await read("getMultipleAccounts",[accounts,{encoding:"base64",commitment:"finalized"}]);
   if(Number.isSafeInteger(fin?.context?.slot)&&Array.isArray(fin.value)&&fin.value.length===accounts.length){
    result=fin;
    time=await read("getBlockTime",[fin.context.slot]);
   }
  }catch(finErr){
   if(!finErr?.slotUnavailable)throw finErr;
   return [];
  }
 }
 if(!Number.isSafeInteger(time))return [];
 return eligible.flatMap((e,i)=>{
  const update=curveMark(e,result.value.slice(3*i,3*i+3),time*1000,quote,now);
  return update?[{network:"solana",mint:e.mint,...update}]:[];
 });
}

// Official token lists tokens.uniswap.org and tokens.pancakeswap.finance.
// Factory getPair proves the venue for the given tokens. Neither token metadata
// nor user input chooses an RPC host, function selector or arbitrary calldata.
const usd={ethereum:["0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",6,"USDC"],
 bsc:["0x55d398326f99059ff775485246999027b3197955",18,"USDT"]};
const address=x=>typeof x==="string"&&/^0x[0-9a-f]{40}$/.test(x)&&!/^0x0+$/.test(x);
const word=x=>x.slice(2).padStart(64,"0");
const uint=x=>/^0x[a-f0-9]{64}$/i.test(x)?BigInt(x):null;
function asAddress(x){
 if(!/^0x0{24}[a-f0-9]{40}$/i.test(x))return null;
 const a="0x"+x.slice(-40).toLowerCase();
 return address(a)?a:null;
}
function reserves(hex,base,quote){
 if(!/^0x[a-f0-9]{192}$/i.test(hex))return null;
 const values=[2,66].map(i=>BigInt("0x"+hex.slice(i,i+64)));
 if(values.some(n=>!n||n>=2n**112n))return null;
 return (base<quote?values:values.reverse()).map(Number);
}
export async function reserveMark(chain,read,candidate,now=Date.now()){
 const {factory,wrapped,label}=EVM_EVENT_CONFIG[chain], [stable,precision,symbol]=usd[chain];
 const block=await read("eth_getBlockByNumber",["latest",false]);
 const time=Number.parseInt(block?.timestamp,16)*1000;
 if(!/^0x[0-9a-f]{1,12}$/i.test(block?.number)||!/^0x[0-9a-f]{64}$/i.test(block?.hash)||!/^0x[0-9a-f]{1,12}$/i.test(block?.timestamp)||!timely(time,now))return null;
 const call=(to,data)=>read("eth_call",[{to,data},block.number]);
 const pairFor=async(a,b)=>asAddress(await call(factory,"0xe6a43905"+word(a)+word(b)));
 let token=candidate?.mint,pair=candidate?.market?.pairAddress;
 if(candidate&&candidate.network!==chain)return null;
 if(!candidate){
  // One bounded factory tail sample if no finalized launch was observed.
  const n=uint(await call(factory,"0x574f2ba3"));
  if(!n)return null;
  pair=asAddress(await call(factory,"0x1e3dd18b"+(n-1n).toString(16).padStart(64,"0")));
  if(!pair)return null;
  const a=asAddress(await call(pair,"0x0dfe1681")),b=asAddress(await call(pair,"0xd21220a7"));
  token=a===wrapped?b:b===wrapped?a:null;
 }
 if(!address(token)||!address(pair)||token===stable||token===wrapped||await pairFor(token,wrapped)!==pair)return null;
 const amounts=reserves(await call(pair,"0x0902f1ac"),token,wrapped);
 if(!amounts)return null;
 const decimals=uint(await call(token,"0x313ce567"));
 if(decimals===null||decimals>18n)return null;
 const reference=await pairFor(wrapped,stable);
 if(!reference)return null;
 const ref=reserves(await call(reference,"0x0902f1ac"),wrapped,stable);
 if(!ref||ref[1]<100000*10**precision)return null;
 const quote=ref[1]/ref[0]*10**(18-precision);
 const priceUsd=amounts[1]/amounts[0]*10**(Number(decimals)-18)*quote;
 const liquidityUsd=2*amounts[1]/1e18*quote;
 if(!Number.isFinite(priceUsd)||priceUsd<=0||!Number.isFinite(liquidityUsd)||liquidityUsd<=0)return null;
 // Latest block can reorg. Do not promote this estimate or imply an executable price.
 const confirmed=await read("eth_getBlockByNumber",[block.number,false]);
 if(confirmed?.hash!==block.hash)return null;
 const source=label+" reserve estimate · provisional · "+symbol+" assumed $1";
 const market={source,checkedAt:iso(time),priceUsd,liquidityUsd,pairAddress:pair,quoteAddress:wrapped,reference,blockHash:block.hash,blockNumber:block.number,provisional:true};
 return {network:chain,mint:token,kind:"provider-pool",observedAt:iso(time),market,source,links:{explorer:(chain==="bsc"?"https://bscscan.com/token/":"https://etherscan.io/token/")+token}};
}
