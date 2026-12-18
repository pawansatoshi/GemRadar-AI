import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {Radar} from "../src/worker.mjs";
import {curveMark,curveBatch,reserveMark} from "../src/venue-coverage.mjs";
import {PUMP,encode58} from "../src/chain.mjs";
import {EVM_EVENT_CONFIG,scanFinalizedPairs} from "../src/evm-events.mjs";
import {applyMark,coverageSummary,maintain} from "../src/maintenance.mjs";
import {nextUtc} from "../src/infra-budget.mjs";
import {evictionPlan} from "../src/competitive-alpha.mjs";
import {publicJSON} from "../src/public-provider.mjs";
import {assess} from "../src/core.mjs";
const now=Date.now(),iso=t=>new Date(t).toISOString(),address=x=>"0x"+x.repeat(40);
const sol={network:"solana",transactionConfirmed:true,mint:encode58(new Uint8Array(32).fill(2)),curveAddress:encode58(new Uint8Array(32).fill(3)),curveTokenAccount:encode58(new Uint8Array(32).fill(4)),observedAt:iso(now-600000),checkedAt:iso(now-600000)};
function fixture(){
 const db=new DatabaseSync(":memory:");
 const sql={exec(q,...args){const p=db.prepare(q);return p.columns().length?p.all(...args):{rowsWritten:p.run(...args).changes};}};
 let alarm=nextUtc(now);
 const storage={sql,getAlarm:async()=>alarm,setAlarm:async t=>{alarm=t;}};
 const create=(env={})=>new Radar({storage},env);
 create();
 sql.exec("INSERT INTO state VALUES(?,?)","infra_write_lease_v6",JSON.stringify({day:iso(now).slice(0,10),reserved:29952}));
 return {db,sql,storage,create};
}
const data=b=>({owner:"TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",data:[b.toString("base64"),"base64"]});
function accounts(){
 const c=Buffer.alloc(115),m=Buffer.alloc(82),a=Buffer.alloc(165);
 c.set([23,183,248,55,96,216,172,96]);
 c.writeBigUInt64LE(1000000000000n,8);c.writeBigUInt64LE(10000000000n,16);c.writeBigUInt64LE(1000000000n,32);
 m.writeBigUInt64LE(1000000000000000n,36);m[44]=6;m[45]=1;
 a.fill(2,0,32);a.fill(3,32,64);a[108]=1;
 return [{...data(c),owner:PUMP},data(m),data(a)];
}
const quote={checkedAt:iso(now),observedAt:iso(now-3000),usd:55,source:"test"};
test("curve evidence verifies the mint, curve account, timestamp and SOL/USD quote independently",async()=>{
 const mark=curveMark(sol,accounts(),now,quote,now);
 assert.equal(mark.curveValue.checkedAt,quote.observedAt);
 assert.equal(mark.curveValue.realQuoteReservesUsd,55);
 assert.equal(curveMark({...sol,mint:"A".repeat(44)},accounts(),now,quote,now),null);
 assert.equal(curveMark(sol,accounts(),now,{...quote,observedAt:iso(now-240000)},now),null);
 assert.equal(curveMark(sol,accounts(),now+1000,quote,now),null);
 const batch=await curveBatch([sol],async method=>method==="getBlockTime"?Math.floor(now/1000):{context:{slot:2},value:accounts()},quote,now);
 const merged=applyMark(sol,batch[0],now);
 assert.equal(merged.checkedAt,sol.checkedAt);
 assert.equal(coverageSummary([merged],now).solana.fresh,1);
 assert.equal(coverageSummary([merged],now+180001).solana.fresh,0);
});
const hex=n=>BigInt(n).toString(16).padStart(64,"0"),pair=address("3"),ref=address("4"),token=address("1");
const candidate={network:"bsc",mint:token,market:{pairAddress:pair}};
function rpc({reorg=false,wrong=false}={}){
 const block={number:"0x12",timestamp:"0x"+Math.floor(now/1000).toString(16),hash:"0x"+"a".repeat(64)};
 return async(method,[arg,tag])=>{
  if(method==="eth_getBlockByNumber")return reorg&&arg!=="latest"?{...block,hash:"0x0"}:block;
  assert.equal(method,"eth_call");assert.equal(tag,block.number);
  if(arg.to===EVM_EVENT_CONFIG.bsc.factory)return "0x"+hex(arg.data.includes(token.slice(2))&&!wrong?pair:ref);
  if(arg.to===token)return "0x"+hex(18);
  if(arg.to===pair||arg.to===ref)return "0x"+hex(1000000n*10n**18n)+hex(1000n*10n**18n)+hex(1);
  throw Error("unexpected destination");
 };
}
test("reserve estimate uses a pinned block, verified factory and deep reference, never a strict pass",async()=>{
 const e=await reserveMark("bsc",rpc(),candidate,now);
 assert.equal(e.market.priceUsd,1);
 assert.equal(e.market.liquidityUsd,2000000);
 assert.equal(await reserveMark("bsc",rpc({reorg:true}),candidate,now),null);
 assert.equal(await reserveMark("bsc",rpc({wrong:true}),candidate,now),null);
 const t=iso(now);
 assert.equal(assess({base:{checkedAt:t,sellCheckedAt:t,priceAt:t,qualified:true,top10OwnerPct:4},market:{at:t,venue:"dex:"+pair,price:1,liquidity:50000,source:e.source},token:{holders:{complete:true}},critical:[],eligible:true,now}).state,"watch");
});
test("wrong primary chain halts before reading any contract",async()=>{
 const r=await scanFinalizedPairs("bsc",null,{fetcher:async()=>Response.json({id:1,result:"0x1"}),observe:()=>assert.fail()});
 assert.equal(r.ok,false);assert.equal(r.cursor,undefined);
});
test("cache age survives ingestion",async()=>{
 const r=await publicJSON("https://api.dexscreener.com/tokens/v1/solana/test",{now,fetcher:async()=>Response.json([],{headers:{Age:"315"}})});
 assert.equal(Date.parse(r.at),now-315000);
});
test("chain floors affect capacity only, never expiry or rankings",()=>{
 const rows=Array.from({length:241},(_,i)=>({chain:i<2?"bsc":"solana",k:String(i),state:"DISCOVERED",lastSeen:iso(now-300000+i)}));
 assert.equal(evictionPlan(rows,new Set(),now)[0].k,"2");
});
test("production ledger and midnight alarm recover, independent HTTP 429s never count as fresh",async t=>{
 const {create,storage,sql}=fixture();
 sql.exec("INSERT INTO competitive_candidates VALUES(?,?,?,?,?,?,?,?,?)","solana:"+sol.mint,"solana","DISCOVERED",sol.observedAt,sol.observedAt,sol.observedAt,null,0,JSON.stringify(sol));
 const radar=create();
 const calls=[];
 t.mock.method(globalThis,"fetch",async(url,opt)=>{
  calls.push(url);
  if(url.includes("ethereum-rpc")){
   const call=JSON.parse(opt.body);
   const result=call.method==="eth_chainId"?"0x1":call.method==="eth_getLogs"?[]:{number:"0x12345",hash:"0x"+"7".repeat(64)};
   return Response.json({id:1,result});
  }
  return new Response("",{status:429,headers:{"retry-after":"750"}});
 });
 radar.maintenanceSol=async()=>({state:"ok",received:1,marks:[{network:"solana",mint:sol.mint,...curveMark(sol,accounts(),now,quote,now)}],curveState:"observed"});
 await radar.tick();
 assert.ok(await storage.getAlarm()<=Date.now()+10000);
 await radar.alarm();
 const restarted=create();
 const body=await (await restarted.fetch(new Request("https://internal/state"))).json();
 const core=body.top10.intelligence;
 assert.equal(core.maintenance.reason,"ABSTAIN");
 assert.equal(core.coverage.solana.fresh,1);
 assert.equal(core.sources.bsc.state,"degraded");
 assert.equal(core.sources.ethereum.state,"ok");
 assert.ok(core.sources.bsc.retryAt>=now+749000);
 assert.equal(core.sources.dex.refreshed,0);
 assert.equal(body.top10.registry.exactRefreshBacklog,0);
 assert.equal(body.top10.views.all.live.length,0);
 assert.ok(body.infrastructure.spentUnits>29952&&body.infrastructure.spentUnits<30465);
 assert.equal(restarted.infra.canResearch(),false);
 assert.throws(()=>restarted.put("unauthorized_research",1),/exhausted/);
 const count=calls.length;
 await maintain(restarted,"new",now+1000);assert.equal(calls.length,count);
 assert.equal(body.top10.registry.backlog,1);
});
test("scheduled private receipt requires exact destination and survives repeated invocations",async t=>{
 const {create}=fixture(),env={TELEGRAM_BOT_TOKEN:"mock",TELEGRAM_CHAT_ID:"11"};
 const send=t.mock.method(globalThis,"fetch",async()=>Response.json({ok:true,result:{message_id:123,chat:{id:11,type:"private"}}}));
 for(let i=0;i<2;i++){
  const r=create(env);r.infra.startCoverage();
  await r.verifyDelivery(r.top10(),"f".repeat(40));
  assert.equal([...r.sql.exec("SELECT state FROM alerts")][0].state,"sent");
 }
 assert.equal(send.mock.callCount(),1);
});
test("smoke receipt fails closed on a different chat or unconfirmed delivery",async t=>{
 const {create}=fixture(),r=create({TELEGRAM_BOT_TOKEN:"mock",TELEGRAM_CHAT_ID:"11"});
 r.infra.startCoverage();
 t.mock.method(globalThis,"fetch",async()=>Response.json({ok:true,result:{message_id:2,chat:{type:"private",id:12}}}));
 await r.verifyDelivery(r.top10(),"a".repeat(40));
 assert.equal([...r.sql.exec("SELECT state FROM alerts")][0].state,"unknown");
});
test("owner pause suppresses minimum feeds, public reads do not trigger a feed and are bounded",async t=>{
 const {create,sql}=fixture();
 sql.exec("INSERT INTO state VALUES(?,?)","settings",JSON.stringify({paused:true}));
 const radar=create(),send=t.mock.method(globalThis,"fetch",async()=>assert.fail("unexpected I/O"));
 await radar.alarm();
 const request=new Request("https://internal/state");
 await radar.fetch(request);
 radar.publicRequests=120;
 assert.equal((await radar.fetch(request)).status,429);
 assert.equal(send.mock.callCount(),0);
});
test("venue pass refreshes independent chains without advancing discovery or changing audit state",async t=>{
 const {sql,create}=fixture();
 const old=iso(now-600000);
 const seed=(k,v)=>sql.exec("INSERT INTO state VALUES(?,?)",k,JSON.stringify(v));
 seed("coverage_v71",{release:"test",sequence:7,lastFull:7,scan:3,started:now-170000,sources:{dex:{reason:"HTTP 429",retryAt:now+700000}}});
 seed("evm_event_cursor_bsc",3344);
 const bsc={...candidate,market:{...candidate.market,provisional:true},observedAt:old};
 const eth={...bsc,network:"ethereum"};
 for(const e of [sol,bsc,eth])sql.exec("INSERT INTO competitive_candidates VALUES(?,?,?,?,?,?,?,?,?)",e.network+":"+e.mint,e.network,"DISCOVERED",old,old,old,null,0,JSON.stringify(e));
 const before=sql.exec("SELECT * FROM competitive_candidates");
 const chain=rpc(),calls=[];
 t.mock.method(globalThis,"fetch",async(url,options)=>{
  if(url.includes("coinbase"))return Response.json({price:"55",time:quote.observedAt});
  const {method,params}=JSON.parse(options.body);
  calls.push(method);
  if(url.includes("ethereum"))return new Response("",{status:429,headers:{"retry-after":"750"}});
  const result=method==="eth_chainId"?"0x38":method==="getMultipleAccounts"?{context:{slot:2},value:accounts()}:method==="getBlockTime"?Math.floor(now/1000):await chain(method,params);
  return Response.json({id:1,result});
 });
 const r=create({HELIUS_API_KEY:"mock"});
 assert.ok(r.infra.startCoverage());
 const pass=await maintain(r,"test",now);
 assert.equal(pass.venueOnly,true);
 assert.equal(pass.reason,"ABSTAIN");
 assert.equal(pass.coverage.bsc.fresh,1);
 assert.equal(pass.coverage.bsc.provisional,1);
 assert.equal(pass.coverage.solana.fresh,1);
 assert.equal(pass.coverage.ethereum.fresh,0);
 assert.equal(pass.scan,3);
 assert.equal(calls.includes("eth_getLogs"),false);
 assert.equal(calls.length,11);
 assert.equal(r.get("credit_budget").used,2);
 assert.equal(r.get("evm_event_cursor_bsc"),3344);
 assert.deepEqual(sql.exec("SELECT * FROM competitive_candidates"),before);
 const restarted=create();
 assert.equal(restarted.get("coverage_v71").sources.dex.retryAt,now+700000);
 assert.ok(Object.values(restarted.eventSources("ethereum"))[0].retryAt>=now+750000);
 assert.equal(restarted.top10().registry.backlog,3);
 assert.equal(restarted.top10().registry.exactRefreshBacklog,1);
 assert.equal(await maintain(restarted,"test",now+1000),undefined);
});
