import test from 'node:test';
import assert from 'node:assert/strict';
import {collect,networks,snapshot} from '../src/bitget-scanner.mjs';
import trial,{Scanner} from '../src/bitget-trial.mjs';
const env={BITGET_ONLY:'true'}, now=1800000000000;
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
