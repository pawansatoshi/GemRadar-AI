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

import {normalizeBitgetMarketItem} from '../src/provider-adapters.mjs';
import {researchCandidates} from '../src/bitget-scanner.mjs';

test('expired ranking quotes retain last observed price and historical chart points without ranking',()=>{
  const oldAt=now-3*3600000;
  const oldIso=new Date(oldAt).toISOString();
  const prevIso=new Date(oldAt-300000).toISOString();
  const candidate={
    network:'solana',mint:'SOLMINT',key:'solana:SOLMINT',name:'Retained',symbol:'RET',
    tier:'pending-verification',reasonCodes:['MARKET_STALE_OR_MISSING'],nextAction:'Refresh market observation',
    liveMarket:{priceUsd:0.0042,liquidityUsd:12345,marketCap:420000,volume24h:88000,change5m:15,pairAddress:'PAIR1',checkedAt:oldIso,source:'Bitget Web3 authenticated market feed'},
    alpha:{market:null,rankScore:20,scores:{security:{score:0},growth:{score:0},entry:{score:0},confidence:{score:0}}},
  };
  const marks={'solana:SOLMINT':{
    liveMarket:candidate.liveMarket,
    sampleHistory:[
      {venue:'dex:PAIR1',price:0.0038,at:prevIso},
      {venue:'dex:PAIR1',price:0.0042,at:oldIso},
    ],
  }};
  const feed=marketFeed({at:new Date(now).toISOString(),allCandidates:[candidate],publicTop10:[{...candidate,autonomousQualified:true,publicExpiresAt:now+1000}]},{},marks,now);
  assert.equal(feed.rows.length,1);
  const row=feed.rows[0];
  assert.equal(row.price,0.0042);
  assert.equal(row.liq,12345);
  assert.equal(row.mcap,420000);
  assert.equal(row.vol24,88000);
  assert.equal(row.at,oldAt);
  assert.equal(row.stale,true);
  assert.equal(row.ch5m,null);
  assert.equal(row.source,'Bitget Web3 authenticated market feed');
  assert.equal(row.points.length,2);
  assert.notEqual(row.status,'pass');
  assert.equal(feed.views.top.length,0);
  assert.equal(feed.views.gems.length,0);
  assert.equal(feed.views.momentum.length,0);
});

test('normalizeBitgetMarketItem maps Bitget snake_case market fields',()=>{
  const parsed=normalizeBitgetMarketItem({
    contract:'0x'+'a'.repeat(40),
    name:'Snake',
    symbol:'SNK',
    price:'1.25',
    liquidity:'55000',
    market_cap:'1250000',
    turnover_24h:'340000',
    turnover_5m:'9500',
    change_5m:'4.2',
    change_24h:'19.5',
  },'bsc',now);
  assert.equal(parsed.liveMarket.priceUsd,1.25);
  assert.equal(parsed.liveMarket.liquidityUsd,55000);
  assert.equal(parsed.liveMarket.marketCap,1250000);
  assert.equal(parsed.liveMarket.volume24h,340000);
  assert.equal(parsed.liveMarket.volume5m,9500);
  assert.equal(parsed.liveMarket.change5m,4.2);
  assert.equal(parsed.liveMarket.change24h,19.5);
});

test('researchCandidates aligns with Option B 240s market freshness TTL',()=>{
  const fresh=researchCandidates({rows:[{chain:'sol',contract:'M1',pool:'P1',name:'Fresh',symbol:'FR',points:[[now-210000,1]]}]},now);
  const expired=researchCandidates({rows:[{chain:'sol',contract:'M2',pool:'P2',name:'Old',symbol:'OL',points:[[now-241000,1]]}]},now);
  assert.equal(fresh.length,1);
  assert.equal(expired.length,0);
});

test('stale scanner observations do not expose ch5m for Movers or Trending',()=>{
  const feed=marketFeed({},{rows:[{chain:'base',contract:'b1',symbol:'B1',change5m:12,points:[[now-600000,1],[now-241000,1.2]]}]},{},now);
  assert.equal(feed.rows[0].stale,true);
  assert.equal(feed.rows[0].ch5m,null);
  assert.equal(feed.rows[0].price,1.2);
  assert.equal(feed.rows[0].points.length,2);
});

test('50 active slots follow 20 priority + 15 newly discovered + 15 rotating split and persist FullInfo fields',async()=>{
  const existing=Array.from({length:25},(_,i)=>({
    chain:i%2===0?'sol':'bnb',contract:'OLD'+i,liquidityUsd:1000+i*100,points:[[now-60000,1]],
  }));
  const fresh=Array.from({length:30},(_,i)=>({chain:i%2===0?'eth':'sol',contract:'NEW'+i}));
  async function api(path,body){
    if(path.endsWith('historical-coins'))return {ok:true,data:{tokenList:fresh}};
    assert.match(path,/batchGetFullInfo$/);
    return {ok:true,data:{list:body.list.map((r,idx)=>({
      ...r,name:'Token '+idx,symbol:'T'+idx,price:'0.5',liquidity:'25000',market_cap:'500000',fdv:'900000',
      turnover_5m:'1500',turnover_24h:'45000',buy_volume_24h:'30000',sell_volume_24h:'15000',
      buys_24h:120,sells_24h:80,holders:640,circulating_supply:'1000000',total_supply:'1800000',
      change_1h:'12.4',change_24h:'28.1',
      market:{pairs:[{pair_address:'POOL_'+idx}]},
      security:{...r,support:1,checking:false,riskCount:0,isHoneypot:false,sellTax:1.5,
        top10_holder_percent:'18.5',dev_holder_percent:'3.2',insider_holder_percent:'2.1',sniper_holder_percent:'4.0'},
    }))}};
  }
  const discovered=await collect({rows:existing,discoveryDue:now-1},env,now,api);
  assert.deepEqual(discovered.slotBreakdown,{priority:20,newlyDiscovered:15,rotating:15,total:50});
  const enriched=await collect(discovered,env,now+300000,api);
  const first=enriched.rows[0];
  assert.equal(first.fdv,900000);
  assert.equal(first.holders,640);
  assert.equal(first.buys24h,120);
  assert.equal(first.sells24h,80);
  assert.equal(first.buyVol24h,30000);
  assert.equal(first.sellVol24h,15000);
  assert.equal(first.top10HolderPct,18.5);
  assert.equal(first.devHolderPct,3.2);
  assert.equal(first.insiderPct,2.1);
  assert.equal(first.sniperPct,4.0);
  assert.equal(first.security.isHoneypot,false);
  assert.equal(first.security.sellTax,1.5);
});

test('marketFeed emits all 8 security gates, bonding-curve LP pass, provisional 25/25/25/25 signals, real candles only, and filters noisy events',()=>{
  const mint='PumpToken111111111111111111111111111111pump';
  const cand={
    network:'solana',mint,key:'solana:'+mint,name:'Curve Gem',symbol:'CGEM',
    autonomousQualified:true,publicExpiresAt:now+120000,
    onChainCurve:{complete:false},
    authorities:{mintRevoked:true,freezeRevoked:true},
    sellability:{state:'passed',honeypot:false,sellTax:0,source:'Jupiter sim',checkedAt:new Date(now).toISOString()},
    devHistory:{launches:1,rugs:0,source:'On-chain',checkedAt:new Date(now).toISOString()},
    holders:{count:500,top10OwnerPct:15},
    creatorHoldingPct:2,insiderPct:1,sniperPct:2,
    liquidity1h:10000,holders1h:400,
    liveMarket:{priceUsd:0.01,liquidityUsd:20000,marketCap:200000,buys24h:90,sells24h:30,checkedAt:new Date(now).toISOString(),source:'Bitget Web3'},
    alpha:{market:{price:0.01,liquidity:20000,valuation:200000,valuationKind:'market cap',at:new Date(now).toISOString(),source:'Bitget Web3',venue:'v1',change5m:5},rankScore:72,scores:{security:{score:80},growth:{score:70},entry:{score:65},confidence:{score:75}}},
    candles:[[now-120000,0.009,0.0105,0.0089,0.0098,1200],[now-60000,0.0098,0.011,0.0095,0.01,1500]],
  };
  const noCandleCand={...cand,mint:'NoCandle11111111111111111111111111111111111',key:'solana:NoCandle11111111111111111111111111111111111',candles:undefined,alpha:{...cand.alpha,market:{...cand.alpha.market,valuation:400000}},liveMarket:{...cand.liveMarket,buys24h:40,sells24h:60}};
  const top={
    at:new Date(now).toISOString(),
    publicTop10:[cand,noCandleCand],
    allCandidates:[cand,noCandleCand],
    decisions:[
      {at:now,code:'ARCHIVE_CAPACITY_SKIP',key:'solana:'+mint,reason:'internal'},
      {at:now,code:'INTERNAL_CURSOR_SAVED',key:'solana:'+mint,reason:'internal'},
      {at:now,code:'RANK_PROMOTED',key:'solana:'+mint,reason:'Cleared all 8 gates'},
    ],
  };
  const feed=marketFeed(top,{},{},now);
  const row=feed.rows.find(r=>r.address===mint);
  assert.equal(row.gates.length,8);
  assert.deepEqual(row.gates.map(g=>g.key),['sell','dev','devhold','top10','snipe','lp','exit','auth']);
  assert.equal(row.gates.every(g=>g.state==='pass'),true);
  assert.equal(row.launchpad,'pumpfun');
  assert.equal(row.candles.length,2);
  assert.equal(feed.rows.find(r=>r.symbol==='CGEM'&&r.address!==mint).candles,null);
  assert.equal(feed.scoringModel.provisional,'provisional-eq4-v1');
  assert.deepEqual(feed.scoringModel.weights,{liqGrowth:0.25,holderGrowth:0.25,buyPressure:0.25,earlyStage:0.25});
  assert.equal(row.provisionalSignals.buyPressure,1);
  assert.equal(row.provisionalSignals.earlyStage,1);
  assert.equal(feed.events.length,1);
  assert.equal(feed.events[0].code,'RANK_PROMOTED');
});

