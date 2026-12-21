import test from 'node:test';
import assert from 'node:assert/strict';
import {collect,networks,linkReport,applyWarnings} from '../src/bitget-scanner.mjs';
import {marketFeed} from '../src/markets.mjs';
const now=Date.UTC(2026,11,21),env={};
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
test('one slot per watchdog, fair discovery, bounded FullInfo and fail-closed audit',async()=>{
  const tokenList=networks.flatMap(n=>[1,2].map(i=>({chain:n.chain,contract:'Coin'+i})));
  let calls=0;
  async function api(path,body){
    calls++;
    if(path.endsWith('historical-coins'))return {ok:true,data:{tokenList}};
    assert.match(path,/batchGetFullInfo$/);
    assert.equal(body.list.length,50);
    return {ok:true,data:{list:body.list.map((r,i)=>({...r,price:2,secret:'private',
      security:{...r,support:1,checking:false,riskCount:i===0?1:0}})).reverse()}};
  }
  const s=await collect({},env,now,api);
  assert.equal(new Set(s.rows.map(r=>r.chain)).size,36);
  assert.equal(await collect(s,env,now+60000,api),s);
  const next=await collect(s,env,now+300000,api);
  assert.equal(calls,2);
  const feed=marketFeed({},next);
  assert.equal(feed.rows[0].status,'fail');
  assert.equal(feed.rows[1].status,'missing');
  assert.equal(feed.rows[1].mcap,null);
  assert.ok(!JSON.stringify(feed).includes('private'));
  const rows=[{network:'ethereum',mint:'Coin1'}];
  applyWarnings(rows,next.flagged);
  assert.ok(rows[0].thirdPartyRisk.materialFlag);
  assert.equal(await collect(next,{BITGET_DISCOVERY_CALLS:'2'},now+600000,api),next);
  assert.equal(await collect(next,{PREVIEW_MODE:true},now+600000,api),next);
});
test('only current server decisions can rank, even when scanner has market data',()=>{
  const row={network:'solana',mint:'A',autonomousQualified:true,publicExpiresAt:now+1000};
  const top={publicTop10:[row],allCandidates:[row],views:{all:{gems:[row]}}};
  assert.equal(marketFeed(top,{}, {},now).views.top.length,1);
  assert.equal(marketFeed(top,{}, {},now).views.gems.length,0);
  assert.equal(marketFeed(top,{}, {},now+1000).views.top.length,0);
  assert.equal(marketFeed(top,{flagged:{'sol:A':now}}, {},now).views.top.length,0);
});

import {admitBitget,dailyLimit,usage} from '../src/bitget-budget.mjs';
test('aggregate cap paces all callers, forfeits leases on restart and resets at UTC midnight',()=>{
  let stored;
  const make=()=>({get:()=>stored,put:(_,value)=>{stored=value;},env:{}});
  let radar=make();
  assert.equal(dailyLimit({BITGET_DAILY_CALLS:'99999'}),1008);
  assert.equal(dailyLimit({BITGET_DAILY_CALLS:'oops'}),0);
  assert.equal(usage(radar,now).limit,1008);
  for(let i=0;i<6;i++)assert.equal(admitBitget(radar,now).ok,true);
  assert.equal(admitBitget(radar,now).ok,false);
  radar=make();
  assert.equal(usage(radar,now).charged,8);
  const end=now+86400000-1;
  for(let i=8;i<1008;i++)assert.equal(admitBitget(radar,end).ok,true);
  assert.equal(admitBitget(make(),end).ok,false);
  assert.equal(admitBitget(make(),end+1).ok,true);
  radar.env.BITGET_DAILY_CALLS='0';
  assert.equal(admitBitget(radar,end+1).ok,false);
});
test('429 preserves observations and respects provider retry time',async()=>{
  const old={rows:[{chain:'base',contract:'a',points:[[now-1,1]]}],discoveryDue:now+300000};
  const s=await collect(old,env,now,async()=>({ok:false,http:429,retryAt:now+3600000}));
  assert.equal(s.next,now+3600000);
  assert.deepEqual(s.rows,old.rows);
  assert.equal(await collect(s,env,now+300000,assert.fail),s);
});
import {Radar} from '../src/worker.mjs';
test('shared host quota covers core, risk and discovery before network I/O',async()=>{
  const state=new Map();
  const radar={env:{BITGET_DAILY_CALLS:'0'},get:k=>state.get(k),put:(k,v)=>state.set(k,v)};
  let calls=0;
  for(const name of ['bitget-web3','bitget-explore']){
    const result=await Radar.prototype.runAdapter.call(radar,name,'bopenapi.bgwapi.io',async()=>{calls++;return {ok:true}});
    assert.equal(result.reason,'Local Bitget budget');
  }
  assert.equal(calls,0);
});
test('overlapping duplicate batches share a single request',async()=>{
  let calls=0;
  const radar={env:{},runAdapter:async()=>{calls++;return {ok:true,items:[]};}};
  const send=()=>Radar.prototype.bitgetBatchShared.call(radar,[{chain:'solana',mint:'abc'}]);
  await Promise.all([send(),send()]);
  assert.equal(calls,1);
  assert.equal((await send()).cacheHit,true);
});
test('cached legacy evidence cannot substitute for an expired public decision',()=>{
  const row={network:'solana',mint:'A',autonomousQualified:true,publicExpiresAt:now-1,qualified:true,decision:{state:'eligible',expires:now+30000}};
  const top={publicTop10:[row],allCandidates:[row],views:{all:{gems:[row]}}};
  assert.equal(marketFeed(top,{}, {},now).views.top.length,0);
  assert.equal(marketFeed(top,{}, {},now).views.gems.length,1);
});
