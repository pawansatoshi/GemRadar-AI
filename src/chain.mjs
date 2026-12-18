// Pump IDL: https://github.com/pump-fun/pump-public-docs/blob/main/idl/pump.json
export const PUMP="6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P";
const alphabet="123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
export function decode58(s){
  if(typeof s!=="string"||s.length>12000)throw Error("Invalid base58");
  let n=0n;for(const c of s){const digit=alphabet.indexOf(c);if(digit<0)throw Error("Invalid base58");n=n*58n+BigInt(digit);}
  const a=[];while(n){a.push(Number(n&255n));n>>=8n;}a.reverse();let zeros=0;while(s[zeros]==="1")zeros++;
  return Uint8Array.from([...Array(zeros).fill(0),...a]);
}
export function encode58(bytes){
  let n=0n;for(const x of bytes)n=n*256n+BigInt(x);let s="";while(n){s=alphabet[Number(n%58n)]+s;n/=58n;}let zeros=0;while(zeros<bytes.length&&bytes[zeros]===0)zeros++;return "1".repeat(zeros)+s;
}
const patterns=[
  {d:[24,30,200,40,5,28,7,119],kind:"create",mint:0,curve:2,curveToken:3,global:4},
  {d:[214,144,76,236,95,139,49,180],kind:"create",mint:0,curve:2,curveToken:3,global:4},
  {d:[155,234,231,146,236,158,162,30],kind:"migration",mint:2,curve:3,curveToken:4,global:0},
  {d:[187,203,18,31,206,237,254,41],kind:"migration",mint:2,curve:4,curveToken:5,global:0}
];
const isKey=x=>typeof x==="string"&&/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(x);
function strings(bytes){const dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);let i=8;const out=[];for(let j=0;j<3;j++){if(i+4>bytes.length)throw Error("short");const n=dv.getUint32(i,true);i+=4;if(n>2048||i+n>bytes.length)throw Error("invalid length");out.push(new TextDecoder().decode(bytes.slice(i,i+n)));i+=n;}return {name:out[0].slice(0,80),symbol:out[1].slice(0,20),metadataUri:out[2].slice(0,500),creator:bytes.length>=i+32?encode58(bytes.slice(i,i+32)):null};}
export function parsePumpTransaction(tx,signature,now=Date.now(),maxAgeMs=3600000){
  if(tx?.meta?.err!==null||!Number.isFinite(tx?.blockTime)||!Array.isArray(tx?.transaction?.message?.instructions))return [];
  if(now-tx.blockTime*1000>maxAgeMs||tx.blockTime*1000>now+60000)return [];
  const rawKeys=Array.isArray(tx.transaction.message.accountKeys)?tx.transaction.message.accountKeys.map(k=>typeof k==="string"?k:k?.pubkey).filter(Boolean):[];
  const loadedW=Array.isArray(tx.meta?.loadedAddresses?.writable)?tx.meta.loadedAddresses.writable:[];
  const loadedR=Array.isArray(tx.meta?.loadedAddresses?.readonly)?tx.meta.loadedAddresses.readonly:[];
  const allKeys=[...rawKeys,...loadedW,...loadedR];
  const keyAt=idx=>typeof idx==="number"&&allKeys[idx]?allKeys[idx]:typeof idx==="string"?idx:null;
  const instructions=[...tx.transaction.message.instructions,...(tx.meta.innerInstructions??[]).flatMap(x=>x.instructions??[])];
  const events=new Map();
  for(const ix of instructions){
    const programId=ix.programId??keyAt(ix.programIdIndex);
    if(programId!==PUMP||!Array.isArray(ix.accounts)||typeof ix.data!=="string")continue;
    const accts=ix.accounts.map(keyAt);
    try{
      const bytes=decode58(ix.data);const p=patterns.find(p=>p.d.every((x,i)=>bytes[i]===x));if(!p)continue;
      const mint=accts[p.mint],curve=accts[p.curve],curveToken=accts[p.curveToken],global=accts[p.global];
      if(![mint,curve,curveToken,global].every(isKey))continue;
      const labels=p.kind==="create"?strings(bytes):{};
      events.set(mint+"|"+p.kind,{mint,signature,kind:p.kind,curveAddress:curve,curveTokenAccount:curveToken,globalAddress:global,...labels,marketCapSol:null,curve:null,observedAt:new Date(now).toISOString(),chainBlockTime:new Date(tx.blockTime*1000).toISOString(),transactionConfirmed:true,source:"RPC / Pump IDL",verification:"unverified"});
    }catch{}
  }
  return [...events.values()];
}
export function decodeCurve(result,globalResult){
  try{
    const acct=result?.value;if(acct?.owner!==PUMP||!Array.isArray(acct.data)||acct.data[1]!=="base64")return null;
    const b=Uint8Array.from(atob(acct.data[0]),x=>x.charCodeAt(0));
    const disc=[23,183,248,55,96,216,172,96];if(b.length<81||!disc.every((x,i)=>b[i]===x))return null;
    const dv=new DataView(b.buffer);const vt=dv.getBigUint64(8,true),vq=dv.getBigUint64(16,true),rt=dv.getBigUint64(24,true),rq=dv.getBigUint64(32,true);
    let progress=null;const g=globalResult?.value;
    if(g?.owner===PUMP&&Array.isArray(g.data)&&g.data[1]==="base64"){
      const gb=Uint8Array.from(atob(g.data[0]),x=>x.charCodeAt(0));const gd=[167,232,232,177,200,108,114,127];
      if(gb.length>=97&&gd.every((x,i)=>gb[i]===x)){const init=new DataView(gb.buffer).getBigUint64(89,true);if(init>0n&&rt<=init)progress=Number((init-rt)*10000n/init)/100;}
    }
    return {complete:b[48]===1,creator:encode58(b.slice(49,81)),quoteMint:b.length>=115?encode58(b.slice(83,115)):null,virtualBaseRaw:vt.toString(),virtualQuoteRaw:vq.toString(),realBaseRaw:rt.toString(),realQuoteRaw:rq.toString(),estimatedProgressPct:progress,source:"Pump on-chain curve; global initial reserve estimate, quote units raw"};
  }catch{return null;}
}
