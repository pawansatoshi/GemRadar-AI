import test from 'node:test';
import assert from 'node:assert/strict';
import {collect,networks,snapshot,linkReport} from '../src/bitget-scanner.mjs';
import trial,{Scanner} from '../src/bitget-trial.mjs';
const env={BITGET_ONLY:'true'}, now=Date.UTC(2026,11,21);
const tokens=networks.map(n=>({chain:n.chain,contract:'TokenA'}));
function fixture(calls){
 return async (path,body)=>{
  calls.push(path);
  if(path.endsWith('historical-coins'))return {ok:true,data:{tokenList:[...tokens,...tokens,{chain:'bad',contract:'invalid'}]}};
  if(path.endsWith('batchGetBaseInfo'))return {ok:true,data:{list:body.list.map((r,i)=>({...r,price:i+1,symbol:'AAA',holders:100})).reverse()}};
  assert.ok(path.endsWith('security/audits'));
  assert.ok(body.list.length<=10);
  return {ok:true,data:body.list.map((r,i)=>({...r,support:1,checking:false,highRisk:i===0}))};
 };
}
test('36 chain identities stay distinct and only Bitget endpoints run',async()=>{
 const calls=[],s=await collect({},env,now,fixture(calls));
 assert.equal(s.rows.length,36);assert.equal(calls.length,3);
 assert.equal(s.rows[0].points[0][1],1);
 const view=snapshot(s,now);assert.equal(view.rows[0].risk,'flagged');
 assert.equal(view.rows[1].risk,'incomplete');assert.equal(view.rows[15].risk,'unknown');
 assert.ok(snapshot(s,now+240001).rows.every(r=>r.stale));
 assert.equal(await collect(s,env,now+30000,fixture(calls)),s);
 assert.equal(calls.length,3);
});
test('preview and default disabled, backoff preserves last sample',async()=>{
 const calls=[],request=fixture(calls);
 for(const e of [{},{...env,PREVIEW_MODE:true}])await collect({},e,now,request);
 assert.equal(calls.length,0);
 const state=await collect({},env,now,request);
 const failed=await collect(state,env,now+120000,async()=>({ok:false,http:429,retryAt:now+900000}));
 assert.deepEqual(failed.rows,state.rows);assert.equal(failed.next,now+900000);
 assert.equal(failed.status,'degraded');
});
test('bounded chart history and no new sample on empty results',async()=>{
 let s={};for(let i=0;i<65;i++)s=await collect(s,env,now+i*120000,fixture([]));
 assert.equal(s.rows[0].points.length,60);
 const next=await collect(s,env,now+66*120000,async()=>({ok:true,data:{list:[]}}));
 assert.deepEqual(next.rows,s.rows);assert.equal(next.status,'degraded');
});
test('browser cannot trigger collection or write storage',async()=>{
 const scanner=new Scanner({storage:{get:async()=>({})}},env);
 const api={SCANNER:{get:()=>scanner,idFromName:x=>x}};
 const url='https://example.org/api/markets';
 assert.equal((await trial.fetch(new Request(url,{method:'POST'}),api)).status,405);
 assert.deepEqual((await (await trial.fetch(new Request(url),api)).json()).rows,[]);
});

test('24 hour simulation handles jitter, restarts and duplicate ticks within budget',async()=>{
 const calls=[],send=fixture(calls);
 let s={};
 for(let i=0;i<720;i++){
   const at=now+120000*i+(i%8)*500;
   s=await collect(structuredClone(s),env,at,send);
   assert.equal(s,await collect(s,env,at+1000,send));
 }
 assert.equal(s.calls,1008);
 assert.equal(calls.filter(x=>x.endsWith('BaseInfo')).length,720);
 assert.equal(calls.filter(x=>x.endsWith('historical-coins')).length,144);
 assert.equal(calls.filter(x=>x.endsWith('/audits')).length,144);
 assert.ok(s.rows.every(r=>r.points.length===60));
 const tomorrow=await collect(s,env,now+86400000,send);
 assert.equal(tomorrow.calls,3);
});
test('low limits and untrusted links fail closed',async()=>{
 const calls=[],request=fixture(calls);
 const disabled=await collect({},{...env,BITGET_DAILY_CALLS:'0'},now,request);
 assert.equal(disabled.calls,0);
 const limited=await collect({},{...env,BITGET_DAILY_CALLS:'2'},now,request);
 assert.equal(limited.calls,2);
 const result=await collect({},env,now,async(path,body)=>{
   const res=await request(path,body);
   if(path.endsWith('BaseInfo'))for(const row of res.data.list){
     Object.assign(row,{twitter:'https://x.com/gemradar_ai',website:'javascript:alert(1)',telegram:'https://t.me.bad.site/abc'});
   }
   return res;
 });
 assert.deepEqual(snapshot(result,now).rows[0].links,{X:'https://x.com/gemradar_ai'});
});

test('link report distinguishes absent fields, empty values and rejected posts',()=>{
 assert.deepEqual(linkReport({website:'https://truthsocial.com/@name/posts/123',telegram:null}).states,
   {Website:'excluded',X:'unknown',Telegram:'missing'});
 assert.deepEqual(linkReport({twitter:'https://x.com/home',website:'https://pump.fun/',telegram:'https://t.me/share/url'}).links,{});
 assert.deepEqual(linkReport({twitter:'https://twitter.com/naboxwallet',website:'https://nabox.io/',telegram:'https://t.me/naboxcommunity'}).states,
   {Website:'listed',X:'listed',Telegram:'listed'});
 assert.equal(linkReport({website:'https://example.com@127.0.0.1'}).states.Website,'excluded');
 assert.equal(linkReport({twitter:'https://x.com/example/status/123'}).states.X,'excluded');
});
for(const http of [401,403])test('auth cooldown '+http,async()=>{
 let n=0;
 const s=await collect({},env,now,async()=>{n++;return {ok:false,http}});
 assert.equal(s.status,'degraded');
 assert.equal(s.next,now+1800000);
 assert.equal(await collect(s,env,now+120000),s);
 assert.equal(n,1);
});
test('adverse evidence survives rotation and missing valuations remain null',async()=>{
 const old={chain:'sol',contract:'old',audit:{at:now-60000,risk:true},points:[]};
 const previous={rows:[...Array.from({length:99},(_,i)=>({chain:'sol',contract:'p'+i,points:[]})),old]};
 const read=async(path,body)=>path.endsWith('historical-coins')?{ok:true,data:{tokenList:[{chain:'sol',contract:'new'}]}}:
 path.endsWith('batchGetBaseInfo')?{ok:true,data:{list:body.list.map(r=>({...r,market:{price:1,liquidity:0,fdv:20,volume_usd_24h:11}}))}}:{ok:true,data:[]};
 const s=await collect(previous,env,now,read);
 assert.ok(!s.rows.some(r=>r.contract==='old'));
 const t=await collect(s,env,now+600000,(p,b)=>p.endsWith('historical-coins')?{ok:true,data:{tokenList:[old]}}:read(p,b));
 const view=snapshot(t,now+600000);
 assert.equal(view.rows[0].risk,'flagged');
 assert.deepEqual(view.rows[0].market,{marketCap:null,liquidityUsd:0,volume24h:11,fdv:20,collectedAt:now+600000,providerAt:null});
 assert.equal(view.coverage.marketCap,0);
 assert.equal(view.coverage.volume24h,100);
});
