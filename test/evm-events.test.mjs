import test from "node:test";
import assert from "node:assert/strict";
import {EVM_EVENT_CONFIG,PAIR_TOPIC,scanRange,decodePairLogs,scanFinalizedPairs,selectEventProvider,EVENT_PROVIDERS} from "../src/evm-events.mjs";
const c=EVM_EVENT_CONFIG.bsc,hash="0x"+"a".repeat(64),mint="0x"+"1".repeat(40),pair="0x"+"2".repeat(40),word=x=>"0x"+"0".repeat(24)+x.slice(2),log={address:c.factory,removed:false,topics:[PAIR_TOPIC,word(c.wrapped),word(mint)],data:word(pair)+"0".repeat(63)+"1",blockNumber:"0x64",logIndex:"0x1",transactionHash:hash,blockHash:hash};
test("bounded cursor discloses skipped blocks and never advances beyond finalized head",()=>{assert.deepEqual(scanRange(100,80,10),{from:91,to:100,skipped:10});assert.equal(scanRange(100,100,10),null);assert.deepEqual(scanRange(5,null,10),{from:0,to:5,skipped:null});});
test("exact factory log yields unpriced pool observation only, rejects removed or wrong factory",()=>{const a=decodePairLogs("bsc",[log,log,{...log,removed:true},{...log,address:mint},{...log,blockNumber:"0x65"},{...log,topics:[PAIR_TOPIC,word(pair),word(mint)]}],{from:90,to:100},0);assert.equal(a.length,1);assert.equal(a[0].mint,mint);assert.equal(a[0].market.pairAddress,pair);assert.equal(a[0].poolCreatedAt,null);assert.equal(a[0].market.priceUsd,undefined);assert.equal(a[0].transactionConfirmed,undefined);});
test("finalized source uses only bounded read-only RPC and persists cursor only on success",async()=>{const calls=[];const fetcher=async(url,init)=>{const x=JSON.parse(init.body);calls.push(x);return Response.json({id:1,result:x.method==="eth_chainId"?"0x38":x.method==="eth_getBlockByNumber"?{number:"0x64",hash}:[log]});};const r=await scanFinalizedPairs("bsc",99,{fetcher});assert.equal(r.ok,true);assert.equal(r.cursor,100);assert.equal(r.rows.length,1);assert.equal(calls.shift().method,"eth_chainId");assert.equal(calls[0].params[0],"finalized");assert.equal(calls[1].params[0].address,c.factory);assert.equal(calls[1].params[0].fromBlock,"0x64");});
test("429 respects retry-after, unsupported finality never silently advances",async()=>{const now=1000;let r=await scanFinalizedPairs("bsc",99,{now,fetcher:async()=>new Response("",{status:429,headers:{"Retry-After":"600"}})});assert.equal(r.ok,false);assert.ok(r.retryAt>=now+600000);assert.equal(r.cursor,undefined);r=await scanFinalizedPairs("bsc",101,{now,fetcher:async()=>Response.json({id:1,result:{number:"0x64",hash}})});assert.equal(r.ok,false);assert.equal(r.cursor,undefined);});

test("RPC cooldown persists per independent source; all unavailable means no probe",()=>{
 const [a,b]=EVENT_PROVIDERS.bsc;const now=1000;
 assert.equal(selectEventProvider("bsc",{[a]:{retryAt:2000}},now),b);
 assert.equal(selectEventProvider("bsc",{[a]:{retryAt:2000},[b]:{retryAt:2000}},now),null);
});
test("alternative RPC cannot supply logs for a mismatched chain",async()=>{
 const r=await scanFinalizedPairs("bsc",null,{provider:EVENT_PROVIDERS.bsc[1],fetcher:async()=>Response.json({id:1,result:"0x1"})});assert.equal(r.ok,false);assert.equal(r.cursor,undefined);
});
