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
test("7d charts request daily provider OHLCV and aggregate real weekly bars",async()=>{
 const marks={k:{network:"base",mint:"0x"+"a".repeat(40)}};
 const step=7*86400000,cur=Math.floor(Date.now()/step)*step,prev=cur-step;
 // Anchor to week boundaries so the 7-day aggregation check is not flaky near a boundary.
 const daily=[[prev+1000,1,2,.5,1.5,10],[prev+2000,1.5,3,1,2.5,20],[cur+1000,2.5,4,2,3.5,30]]
   .map(([t,o,h,l,c,v])=>({t,o,h,l,c,v}));
 let seen=null;
 const state=new Map([["coverage_v71",{marks}]]);
 const radar={env:{BITGET_WEB3_API_KEY:'test',BITGET_WEB3_API_SECRET:'test'},settings:()=>({}),get:k=>state.get(k),put:(k,v)=>state.set(k,v),
  infra:{status:()=>({spentUnits:10,coverageLimit:38000}),startCoverage:()=>true,checkpoint(){}},
  runAdapter:async(key,host,fn,opts)=>{seen={key,opts};return {ok:true,candles:daily};}};
 const res=await Radar.prototype.fetch.call(radar,new Request("https://internal/candles?chain=base&contract=0x"+"a".repeat(40)+"&period=7d"));
 const body=await res.json();
 assert.equal(body.ok,true);
 assert.equal(body.period,'7d');
 assert.equal(seen.key,'bitget-chart');
 assert.ok(seen.opts.chartKey.includes(':7d'));
 assert.equal(body.candles.length,2);
 assert.equal(body.candles[0].h,3);
 assert.equal(body.candles[1].c,3.5);
});
test("markets feed returns ETag, 304 on match, and cursor pagination metadata",async()=>{
 const now=Date.now();
 const rows=['A','B','C'].map((x,i)=>({chain:'sol',contract:'Mint'+x,symbol:x,name:'Token '+x,points:[[now-1000-i,1+i]],links:{},security:{}}));
 const radar={env:{},publicRankCache:null,lastComputedRank:null,readSnapshot:null,exploreCache:null,
  get:k=>k==='bitget_explore_v1'?{rows}:null,put(){},
  infra:{status:()=>({spentUnits:0,coverageLimit:38000,totalLimit:40000,mode:'normal',overrun:false})},
  ctx:{storage:{sql:{exec:()=>[]}}},
  top10:()=>({at:new Date(now).toISOString(),publicTop10:[],allCandidates:[],decisions:[]})};
 const call=async(url,inm)=>Radar.prototype.fetch.call(radar,new Request(url,{headers:inm?{'If-None-Match':inm}:{}}));
 const first=await call("https://internal/markets?limit=2");
 assert.equal(first.status,200);
 const etag=first.headers.get('ETag');
 assert.match(etag,/^W\/"/);
 const page=await first.json();
 assert.equal(page.page.total,3);
 assert.equal(page.rows.length,2);
 assert.equal(page.page.hasMore,true);
 assert.equal(page.page.nextCursor,'2');
 const cached304=await call("https://internal/markets?limit=2",etag);
 assert.equal(cached304.status,304);
 const second=await call("https://internal/markets?limit=2&cursor=2");
 const page2=await second.json();
 assert.equal(page2.rows.length,1);
 assert.equal(page2.page.hasMore,false);
});
