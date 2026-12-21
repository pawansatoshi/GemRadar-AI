import {networks,linkReport} from './bitget-scanner.mjs';

const tags={solana:'sol',ethereum:'eth',bsc:'bnb'};
const id=e=>(tags[e.network]??e.chain)+':'+(e.mint??e.contract);
const number=x=>Number.isFinite(x)?x:null;
const positive=x=>Number.isFinite(x)&&x>0?x:null;
const MARKET_FRESH_MS=240000;

function mergePoints(lists,now){
  const byAt=new Map();
  for(const list of lists){
    for(const item of list??[]){
      if(!Array.isArray(item))continue;
      const [at,price]=item;
      if(!Number.isFinite(at)||at>now||!positive(price))continue;
      byAt.set(at,price);
    }
  }
  return [...byAt.entries()].sort((a,b)=>a[0]-b[0]).slice(-60);
}

function retainedObservation(e,mark,now){
  const candidates=[];
  const pushDex=(obs,fallbackVenue=null)=>{
    if(!obs||typeof obs!=='object')return;
    const at=Date.parse(obs.checkedAt??obs.at);
    const price=positive(obs.priceUsd??obs.price);
    if(!Number.isFinite(at)||at>now||!price)return;
    const pair=obs.pairAddress??null;
    const venue=pair&&!/aggregate/i.test(String(obs.source??''))?'dex:'+pair:fallbackVenue;
    candidates.push({
      at,price,venue,
      source:obs.source??null,
      liq:Number.isFinite(obs.liquidityUsd)&&obs.liquidityUsd>=0?obs.liquidityUsd:null,
      mcap:positive(obs.marketCap),
      vol24:Number.isFinite(obs.volume24h)&&obs.volume24h>=0?obs.volume24h:null,
    });
  };
  const pushCurve=(obs)=>{
    if(!obs||typeof obs!=='object')return;
    const at=Date.parse(obs.checkedAt);
    const price=positive(obs.priceUsd);
    if(!Number.isFinite(at)||at>now||!price)return;
    const venue=e.curveAddress&&obs.quoteAsset?'curve:'+e.curveAddress+':'+obs.quoteAsset:null;
    candidates.push({
      at,price,venue,
      source:'On-chain curve',
      liq:Number.isFinite(obs.realQuoteReservesUsd)&&obs.realQuoteReservesUsd>=0?obs.realQuoteReservesUsd:null,
      mcap:null,
      vol24:null,
    });
  };
  pushDex(mark?.liveMarket);
  pushCurve(mark?.curveValue);
  pushDex(e.liveMarket);
  pushDex(e.market);
  pushCurve(e.curveValue);
  if(!candidates.length&&positive(e.lastKnownPrice)){
    const at=Date.parse(e.lastKnownPriceAt);
    if(Number.isFinite(at)&&at<=now){
      candidates.push({at,price:e.lastKnownPrice,venue:null,source:null,liq:null,mcap:null,vol24:null});
    }
  }
  candidates.sort((a,b)=>b.at-a.at);
  return candidates[0]??null;
}

export function marketFeed(top,scan={},marks={},now=Date.now()){
  const rows=new Map();
  for(const e of [...(scan.retained??[]),...(scan.rows??[])]){
    if(!e.points?.length)continue;
    const [at,price]=e.points.at(-1);
    const freshScan=Number.isFinite(at)&&at<=now&&now-at<=MARKET_FRESH_MS;
    const previous=e.points.findLast(p=>p[0]<=at-240000&&p[0]>=at-420000);
    const computedCh5m=previous&&positive(previous[1])?100*(price/previous[1]-1):null;
    const ch5m=freshScan?(number(e.change5m)??computedCh5m):null;
    rows.set(id(e),{chain:e.chain,address:e.contract,name:e.name,symbol:e.symbol,at,price,
      liq:e.liquidityUsd??null,mcap:e.marketCap??null,vol24:e.volume24h??null,points:e.points,links:e.links,
      ch5m,stale:!freshScan,source:'Bitget Web3',
      status:scan.flagged?.[id(e)]?'fail':'missing',reason:scan.flagged?.[id(e)]?'Provider risk or warning recorded':
      e.auditAt>now-900000?'Partial audit · exit evidence unavailable':'Security evidence incomplete'});
  }
  const views={top:[],gems:[],momentum:[]};
  const expiry=new Map();
  for(const [name,list] of Object.entries({top:top.publicTop10,gems:top.views?.all?.gems,momentum:top.views?.all?.momentum})){
    for(const e of list??[]){
      const until=name==='top'?e.publicExpiresAt:e.decision?.expires;
      const eligible=name==='top'?e.autonomousQualified===true:e.qualified===true&&e.decision?.state==='eligible';
      if(!eligible||!Number.isFinite(until)||until<=now||scan.flagged?.[id(e)])continue;
      views[name].push({id:id(e),until});
      expiry.set(id(e),Math.max(expiry.get(id(e))??0,until));
    }
  }
  for(const e of top.allCandidates??[]){
    if(!tags[e.network]||e.isPoolContract||!/^[-\w:.]{1,128}$/.test(e.mint))continue;
    const m=e.alpha?.market,mark=marks[e.key],key=id(e),prior=rows.get(key);
    const mAt=Date.parse(m?.at);
    const hasFreshMarket=Boolean(m&&Number.isFinite(mAt)&&mAt<=now&&now-mAt<=MARKET_FRESH_MS&&positive(m.price));
    const retained=hasFreshMarket?null:retainedObservation(e,mark,now);
    const at=hasFreshMarket?mAt:(retained?.at??NaN);
    const price=hasFreshMarket?number(m?.price):(retained?.price??null);
    const venue=hasFreshMarket?m?.venue:(retained?.venue??mark?.sampleHistory?.at(-1)?.venue??null);
    const hist=(mark?.sampleHistory??[])
      .filter(p=>(!venue||p.venue===venue)&&positive(p.price)&&Date.parse(p.at)<=now)
      .map(p=>[Date.parse(p.at),p.price]);
    const points=mergePoints([hist,Number.isFinite(at)&&positive(price)?[[at,price]]:[]],now);
    const blocked=scan.flagged?.[key]||e.tier==='rejected'||e.alpha?.critical?.length||e.automatedReview?.status==='FAIL_RISK';
    const observedStale=!hasFreshMarket&&Boolean(retained||Number.isFinite(mAt));
    const until=blocked||observedStale?null:expiry.get(key);
    const links=linkReport({website:e.socials?.website,twitter:e.socials?.x,telegram:e.socials?.telegram}).links;
    const volFromMark=Date.parse(mark?.liveMarket?.checkedAt)===at?number(mark.liveMarket.volume24h):null;
    const volFromCandidate=Date.parse(e.liveMarket?.checkedAt)===at?number(e.liveMarket.volume24h):null;
    const row={chain:tags[e.network],address:e.mint,name:e.name,symbol:e.symbol,created:e.createdAt??e.poolCreatedAt,
      at:number(at),price,source:hasFreshMarket?(m?.source??null):(retained?.source??null),
      liq:hasFreshMarket?number(m?.liquidity):(retained?.liq??null),
      mcap:hasFreshMarket?(m?.valuationKind==='market cap'?number(m.valuation):null):(retained?.mcap??null),
      ch5m:hasFreshMarket?number(m?.change5m):null,
      vol24:volFromMark??retained?.vol24??volFromCandidate??null,
      stale:!hasFreshMarket&&!(until>now&&!observedStale),
      points,links,reviewed:Boolean(e.review?.reviewMethod&&Date.parse(e.review.checkedAt)>now-86400000),until,
      status:blocked?'fail':until?'pass':e.reasonCodes?.length?'warn':'missing',
      reason:e.alpha?.critical?.[0]??(scan.flagged?.[key]?'Bitget risk or warning recorded':e.nextAction),
      score:number(e.alpha?.rankScore),signals:['security','growth','entry','confidence'].map(k=>number(e.alpha?.scores?.[k]?.score))};
    if(prior&&!(at>=prior.at)&&!until){
      Object.assign(row,prior,{
        status:row.status,reason:row.reason,reviewed:false,
        points:mergePoints([row.points,prior.points],now),
        stale:prior.stale??!(prior.at<=now&&now-prior.at<=MARKET_FRESH_MS),
        ch5m:!(prior.at<=now&&now-prior.at<=MARKET_FRESH_MS)?null:prior.ch5m,
      });
    }
    rows.set(key,row);
  }
  for(const name in views)views[name]=views[name].filter(x=>{
    const r=rows.get(x.id);
    return r?.status==='pass'&&!r.stale;
  }).slice(0,10);
  return {at:top.at,networks,views,rows:[...rows.values()],slower:scan.status==='degraded',
    events:(top.decisions??[]).slice(0,30).map(({at,code,key,reason})=>({at,code,key,reason}))};
}
