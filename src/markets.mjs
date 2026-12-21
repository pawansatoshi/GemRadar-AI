import {networks,linkReport} from './bitget-scanner.mjs';

const tags={solana:'sol',ethereum:'eth',bsc:'bnb'};
const id=e=>(tags[e.network]??e.chain)+':'+(e.mint??e.contract);
const number=x=>Number.isFinite(x)?x:null;

export function marketFeed(top,scan={},marks={},now=Date.now()){
  const rows=new Map();
  for(const e of [...(scan.retained??[]),...(scan.rows??[])]){
    if(!e.points?.length)continue;
    const [at,price]=e.points.at(-1);
    const previous=e.points.findLast(p=>p[0]<=at-300000&&p[0]>=at-330000);
    rows.set(id(e),{chain:e.chain,address:e.contract,name:e.name,symbol:e.symbol,at,price,
      liq:e.liquidityUsd,mcap:e.marketCap,vol24:e.volume24h,points:e.points,links:e.links,
      ch5m:previous?100*(price/previous[1]-1):null,source:'Bitget Web3',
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
    const at=Date.parse(m?.at);
    const points=(mark?.sampleHistory??[]).filter(p=>p.venue===m?.venue&&p.price>0&&Date.parse(p.at)<at)
      .map(p=>[Date.parse(p.at),p.price]);
    if(Number.isFinite(at)&&m.price>0)points.push([at,m.price]);
    const blocked=scan.flagged?.[key]||e.tier==='rejected'||e.alpha?.critical?.length||e.automatedReview?.status==='FAIL_RISK';
    const until=blocked?null:expiry.get(key);
    const links=linkReport({website:e.socials?.website,twitter:e.socials?.x,telegram:e.socials?.telegram}).links;
    const row={chain:tags[e.network],address:e.mint,name:e.name,symbol:e.symbol,created:e.createdAt??e.poolCreatedAt,
      at:number(at),price:number(m?.price),source:m?.source??null,liq:number(m?.liquidity),
      mcap:m?.valuationKind==='market cap'?number(m.valuation):null,ch5m:number(m?.change5m),
      vol24:Date.parse(mark?.liveMarket?.checkedAt)===at?number(mark.liveMarket.volume24h):null,
      points,links,reviewed:Boolean(e.review?.reviewMethod&&Date.parse(e.review.checkedAt)>now-86400000),until,status:blocked?'fail':until?'pass':e.reasonCodes?.length?'warn':'missing',
      reason:e.alpha?.critical?.[0]??(scan.flagged?.[key]?'Bitget risk or warning recorded':e.nextAction),
      score:number(e.alpha?.rankScore),signals:['security','growth','entry','confidence'].map(k=>number(e.alpha?.scores?.[k]?.score))};
    if(prior&&!(at>=prior.at)&&!until)Object.assign(row,prior,{status:row.status,reason:row.reason,reviewed:false});
    rows.set(key,row);
  }
  for(const name in views)views[name]=views[name].filter(x=>rows.get(x.id)?.status==='pass').slice(0,10);
  return {at:top.at,networks,views,rows:[...rows.values()],slower:scan.status==='degraded',
    events:(top.decisions??[]).slice(0,30).map(({at,code,key,reason})=>({at,code,key,reason}))};
}
