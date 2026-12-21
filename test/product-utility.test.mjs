import test from "node:test";
import assert from "node:assert/strict";
import {selectWindow,observations} from "../src/research-window.mjs";
import {marketFeed} from "../src/markets.mjs";
import {Radar} from "../src/worker.mjs";

test("window is disjoint, keeps protected entries and rotates neglected assets",()=>{
 const now=Date.now(),records=Array.from({length:85},(_,i)=>({mint:String(i),observedAt:new Date(now-i*60000).toISOString()}));
 const key=e=>e.mint;
 const pick=attempts=>selectWindow(records,{},attempts,now,key,new Set(["80"]));
 const a=pick({});
 assert.deepEqual([a.slots.priority,a.slots.newlyDiscovered,a.slots.rotating],[20,15,15]);
 assert.equal(new Set(a.slots.keys).size,50);
 assert.equal(a.slots.keys[0],"80");
 const b=pick(Object.fromEntries(a.slots.keys.map(k=>[k,now])));
 assert.ok(b.slots.keys.slice(35).every(k=>!a.slots.keys.includes(k)));
});
test("growth uses comparable source and venue, unresolved evidence never confers ranking",()=>{
 const now=Date.now(),key="solana:A",e={key,network:"solana",mint:"A"};
 const m={source:"Bitget",priceUsd:2,pairAddress:"same",liquidityUsd:12000,holders:120,checkedAt:new Date(now).toISOString()};
 const old=observations([],{...m,priceUsd:1,holders:100,liquidityUsd:8000,checkedAt:new Date(now-3600000).toISOString()});
 const mark={liveMarket:m,observations:observations(old,m),facts:{rugs:1,launches:3,locked:60,at:now},discovery:{at:now-3600000,price:1}};
 const f=marketFeed({allCandidates:[e]}, {},{[key]:mark},now,{keys:[key],total:1});
 const row=f.rows[0];
 assert.deepEqual([row.active,row.liq1h,row.holders1h,row.priceAtDiscovery,row.status],[true,8000,100,1,'fail']);
 assert.equal(row.gates.find(x=>x.key==='dev').state,'fail');
 assert.equal(row.gates.find(x=>x.key==='lp').state,'warn');
 assert.equal(f.views.top.length,0);
 assert.equal(observations(old,{...m,pairAddress:'different'}).length,1);
});
test("same-interval chart requests coalesce and survive a cold object without charging twice",async()=>{
 let calls=0;
 const state=new Map([['coverage_v71',{marks:{k:{network:"solana",mint:"a"}}}]]);
 const radar={env:{BITGET_WEB3_API_KEY:'test',BITGET_WEB3_API_SECRET:'test'},settings:()=>({}),get:k=>state.get(k),put:(k,v)=>state.set(k,v),
  infra:{status:()=>({spentUnits:10,coverageLimit:38000}),startCoverage:()=>true,checkpoint(){}},
  runAdapter:async()=>{calls++;await new Promise(r=>setTimeout(r,5));return {ok:true,candles:[{t:1,o:1,h:1,l:1,c:1,v:0},{t:2,o:2,h:2,l:2,c:2,v:1}]};}};
 const load=async()=> (await Radar.prototype.fetch.call(radar,new Request("https://internal/candles?chain=sol&contract=a&period=15m"))).json();
 const [a,b]=await Promise.all([load(),load()]);
 assert.deepEqual(a.candles,b.candles);
 assert.equal(a.candles.length,2);
 delete radar.klineCache;
 assert.equal((await load()).cached,true);
 assert.equal(calls,1);
});
