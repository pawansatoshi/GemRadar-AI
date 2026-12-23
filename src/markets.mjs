import {networks,linkReport} from './bitget-scanner.mjs';
import {intelligenceModules,earlyRejection,radarSummary} from './intelligence-modules.mjs';

const tags={solana:'sol',ethereum:'eth',bsc:'bnb',base:'base'};
const id=e=>(tags[e.network]??e.chain)+':'+(e.mint??e.contract);
const number=x=>typeof x==='number'&&Number.isFinite(x)?x:null;
const positive=x=>typeof x==='number'&&Number.isFinite(x)&&x>0?x:null;
const nonNeg=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0?x:null;
const MARKET_FRESH_MS=240000;
const SECURITY_FRESH_MS=900000;
const INTERNAL_EVENT_CODES=/^(ARCHIVED?_CAPACITY|INTERNAL_|DEBUG_|BUDGET_DEFER|CURSOR_)/i;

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

function normalizeCandles(raw){
  if(!Array.isArray(raw)||!raw.length)return null;
  const out=[];
  for(const c of raw){
    const t=Array.isArray(c)?c[0]:c?.t??c?.time??c?.ts;
    const o=Array.isArray(c)?c[1]:c?.o??c?.open;
    const h=Array.isArray(c)?c[2]:c?.h??c?.high;
    const l=Array.isArray(c)?c[3]:c?.l??c?.low;
    const cl=Array.isArray(c)?c[4]:c?.c??c?.close;
    const v=Array.isArray(c)?c[5]:c?.v??c?.volume;
    const ts=typeof t==='number'?t:Date.parse(t);
    if(!Number.isFinite(ts)||!positive(Number(o))||!positive(Number(h))||!positive(Number(l))||!positive(Number(cl)))continue;
    if(v==null||String(v).trim()===''||nonNeg(Number(v))===null||Number(h)<Math.max(o,cl)||Number(l)>Math.min(o,cl))continue;
    out.push({t:ts,o:Number(o),h:Number(h),l:Number(l),c:Number(cl),v:Number(v)});
  }
  return out.length>=2?out.sort((a,b)=>a.t-b.t).slice(-120):null;
}

function validPool(p){
  return typeof p==='string'&&/^(?:0x[0-9a-fA-F]{40}|[1-9A-HJ-NP-Za-km-z]{32,44})$/.test(p)?p:null;
}

function detectLaunchpad(e){
  const kind=String(e?.kind??e?.launchpad??'').toLowerCase();
  if(kind.includes('pump'))return 'pumpfun';
  if(e?.network==='solana'&&typeof e?.mint==='string'&&e.mint.endsWith('pump'))return 'pumpfun';
  return null;
}

function retainedObservation(e,mark,now){
  const candidates=[];
  const pushDex=(obs,fallbackVenue=null)=>{
    if(!obs||typeof obs!=='object')return;
    const at=Date.parse(obs.checkedAt??obs.at);
    const price=positive(obs.priceUsd??obs.price);
    if(!Number.isFinite(at)||at>now||!price)return;
    const pair=validPool(obs.pairAddress);
    const venue=pair&&!/aggregate/i.test(String(obs.source??''))?'dex:'+pair:fallbackVenue;
    candidates.push({
      at,price,venue,pair,
      source:obs.source??null,
      liq:nonNeg(obs.liquidityUsd),
      mcap:positive(obs.marketCap),
      fdv:positive(obs.fdv),
      vol24:nonNeg(obs.volume24h),
      vol5m:nonNeg(obs.volume5m),
      buyVol24:nonNeg(obs.buyVol24h),
      sellVol24:nonNeg(obs.sellVol24h),
      buys:nonNeg(obs.buys24h??obs.buys5m),
      sells:nonNeg(obs.sells24h??obs.sells5m),
      ch1h:number(obs.change1h),
      ch24h:number(obs.change24h),
      holders:nonNeg(obs.holders),
      circ:positive(obs.circulatingSupply),
      supply:positive(obs.totalSupply),
    });
  };
  const pushCurve=(obs)=>{
    if(!obs||typeof obs!=='object')return;
    const at=Date.parse(obs.checkedAt);
    const price=positive(obs.priceUsd);
    if(!Number.isFinite(at)||at>now||!price)return;
    const venue=e.curveAddress&&obs.quoteAsset?'curve:'+e.curveAddress+':'+obs.quoteAsset:null;
    candidates.push({
      at,price,venue,pair:null,
      source:'On-chain curve',
      liq:nonNeg(obs.realQuoteReservesUsd),
      mcap:null,fdv:null,vol24:null,vol5m:null,buyVol24:null,sellVol24:null,
      buys:null,sells:null,ch1h:null,ch24h:null,holders:null,circ:null,supply:null,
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
      candidates.push({
        at,price:e.lastKnownPrice,venue:null,pair:null,source:null,
        liq:null,mcap:null,fdv:null,vol24:null,vol5m:null,buyVol24:null,sellVol24:null,
        buys:null,sells:null,ch1h:null,ch24h:null,holders:null,circ:null,supply:null,
      });
    }
  }
  candidates.sort((a,b)=>b.at-a.at);
  return candidates[0]??null;
}

function buildGates({e,scanRow,flaggedAt,liq,mcap,holderDist,marketAt,now}){
  const sec=e?.sellability??{};
  const bgSec=scanRow?.security??{};
  const auth=e?.authorities??{};
  const evmAudit=e?.evmContractAudit??{};
  const isCurve=e?.network==='solana'&&e?.onChainCurve?.complete===false;
  const sellAt=sec.checkedAt??(scanRow?.auditAt?new Date(scanRow.auditAt).toISOString():null);
  const nextSec=sellAt&&Number.isFinite(Date.parse(sellAt))?Date.parse(sellAt)+SECURITY_FRESH_MS:now+SECURITY_FRESH_MS;
  const gates=[];
  const add=(key,label,state,detail,threshold,source,checkedAt,nextCheckAt=nextSec)=>
    gates.push({key,label,state,detail,threshold,source:source??null,checkedAt:checkedAt??null,nextCheckAt});

  // 1. Sellability / honeypot
  const hp=typeof sec.honeypot==='boolean'?sec.honeypot:bgSec.isHoneypot;
  const sellTax=number(sec.sellTax??bgSec.sellTax);
  if(flaggedAt)add('sell','Sellability','fail','Provider reported material risk — sellability not confirmed','No honeypot · sell tax ≤10%','Bitget FullInfo',new Date(flaggedAt).toISOString());
  else if(hp===true||['blocked','no-route-returned','high-impact'].includes(sec.state))add('sell','Sellability','fail','Sell simulation blocked or honeypot detected','No honeypot · sell tax ≤10%',sec.source??'Sell check',sellAt);
  else if(sellTax!==null&&sellTax>=20)add('sell','Sellability','fail',`Sell tax ${sellTax.toFixed(1)}% (severe)`,'Sell tax ≤10%',sec.source??'Sell check',sellAt);
  else if(sellTax!==null&&sellTax>10)add('sell','Sellability','fail',`Sell tax ${sellTax.toFixed(1)}% exceeds limit`,'Sell tax ≤10%',sec.source??'Sell check',sellAt);
  else if(sellTax!==null&&sellTax>5)add('sell','Sellability','warn',`Sell tax ${sellTax.toFixed(1)}%`,'Sell tax ≤5% pass / ≤10% max',sec.source??'Sell check',sellAt);
  else if(sec.state==='passed'||sec.state==='ok'||(hp===false&&sellTax!==null))add('sell','Sellability','pass',`Sell simulation passed${sellTax!==null?` · tax ${sellTax.toFixed(1)}%`:''}`,'No honeypot · sell tax ≤5%',sec.source??'Sell check',sellAt);
  else if(Array.isArray(bgSec.warnings)&&bgSec.warnings.length||number(bgSec.warnCount)>0)add('sell','Sellability','warn',`${(bgSec.warnings??['Provider warning recorded'])[0]} — sellability not confirmed`,'No honeypot · sell tax ≤10%','Bitget FullInfo',scanRow?.auditAt?new Date(scanRow.auditAt).toISOString():null);
  else add('sell','Sellability','missing','Sell simulation not completed yet','No honeypot · sell tax ≤10%',null,sellAt);

  // 2. Developer history
  const devRugs=number(e?.devHistory?.rugs??e?.creatorHistory?.rugs);
  const devPrev=number(e?.devHistory?.launches??e?.creatorHistory?.launches);
  if(devRugs===null)add('dev','Developer history','missing','Deployer launch history not yet indexed','0 prior rugs',null,null);
  else if(devRugs>0)add('dev','Developer history','fail',`${devRugs} prior token(s) flagged as rugged`,'0 prior rugs',e?.devHistory?.source??'On-chain history',e?.devHistory?.checkedAt??null);
  else if(devPrev!==null&&devPrev>5)add('dev','Developer history','warn',`${devPrev} prior launches, none flagged`,'≤5 prior launches',e?.devHistory?.source??'On-chain history',e?.devHistory?.checkedAt??null);
  else add('dev','Developer history','pass',`${devPrev??0} prior launches, none flagged`,'0 prior rugs',e?.devHistory?.source??'On-chain history',e?.devHistory?.checkedAt??null);

  // 3. Developer holding
  const devHold=holderDist.dev;
  if(devHold===null)add('devhold','Developer holding','missing','Developer wallet share not retrieved','≤5% pass / ≤10% max',null,null);
  else if(devHold>10)add('devhold','Developer holding','fail',`${devHold.toFixed(1)}% held by developer`,'≤5% pass / ≤10% max',e?.holderSource??'On-chain / Bitget',sellAt);
  else if(devHold>5)add('devhold','Developer holding','warn',`${devHold.toFixed(1)}% held by developer`,'≤5% pass / ≤10% max',e?.holderSource??'On-chain / Bitget',sellAt);
  else add('devhold','Developer holding','pass',`${devHold.toFixed(1)}% held by developer`,'≤5% pass / ≤10% max',e?.holderSource??'On-chain / Bitget',sellAt);

  // 4. Top 10 holder concentration
  const top10=holderDist.top10;
  if(top10===null)add('top10','Holder concentration','missing','Top 10 holder distribution not retrieved','≤20% pass / ≤40% max',null,null);
  else if(top10>40)add('top10','Holder concentration','fail',`Top 10 hold ${top10.toFixed(1)}%`,'≤20% pass / ≤40% max',e?.holderSource??'On-chain / Bitget',sellAt);
  else if(top10>20)add('top10','Holder concentration','warn',`Top 10 hold ${top10.toFixed(1)}%`,'≤20% pass / ≤40% max',e?.holderSource??'On-chain / Bitget',sellAt);
  else add('top10','Holder concentration','pass',`Top 10 hold ${top10.toFixed(1)}%`,'≤20% pass / ≤40% max',e?.holderSource??'On-chain / Bitget',sellAt);

  // 5. Insiders & snipers
  const insider=holderDist.insider,sniper=holderDist.sniper;
  if(insider===null&&sniper===null)add('snipe','Insiders & snipers','missing','Insider and sniper clusters not classified','Insiders ≤5% · Snipers ≤5%',null,null);
  else if((insider!==null&&insider>15)||(sniper!==null&&sniper>20))add('snipe','Insiders & snipers','fail',`Insiders ${insider!==null?insider.toFixed(1)+'%':'?'} · Snipers ${sniper!==null?sniper.toFixed(1)+'%':'?'}`,'Insiders ≤15% · Snipers ≤20%',e?.holderSource??'On-chain / Bitget',sellAt);
  else if((insider!==null&&insider>5)||(sniper!==null&&sniper>5))add('snipe','Insiders & snipers','warn',`Insiders ${insider!==null?insider.toFixed(1)+'%':'?'} · Snipers ${sniper!==null?sniper.toFixed(1)+'%':'?'}`,'Insiders ≤5% · Snipers ≤5%',e?.holderSource??'On-chain / Bitget',sellAt);
  else add('snipe','Insiders & snipers','pass',`Insiders ${insider!==null?insider.toFixed(1)+'%':'?'} · Snipers ${sniper!==null?sniper.toFixed(1)+'%':'?'}`,'Insiders ≤5% · Snipers ≤5%',e?.holderSource??'On-chain / Bitget',sellAt);

  // 6. Liquidity lock / launch-stage protection
  const lpPct=number(e?.lpLock?.lockedPct??e?.lpLockedPct);
  if(isCurve)add('lp','Liquidity lock','pass','Bonding-curve stage liquidity held on-chain (pre-migration)','On-chain curve or ≥90% LP lock','Solana curve state',marketAt?new Date(marketAt).toISOString():null);
  else if(lpPct===null)add('lp','Liquidity lock','missing','LP lock / burn status not retrieved','≥50% min / ≥90% pass',null,null);
  else if(lpPct<50)add('lp','Liquidity lock','fail',`${lpPct.toFixed(0)}% of LP locked or burned`,'≥50% min / ≥90% pass',e?.lpLock?.source??'LP audit',e?.lpLock?.checkedAt??null);
  else if(lpPct<90)add('lp','Liquidity lock','warn',`${lpPct.toFixed(0)}% of LP locked or burned`,'≥50% min / ≥90% pass',e?.lpLock?.source??'LP audit',e?.lpLock?.checkedAt??null);
  else add('lp','Liquidity lock','pass',`${lpPct.toFixed(0)}% of LP locked or burned`,'≥50% min / ≥90% pass',e?.lpLock?.source??'LP audit',e?.lpLock?.checkedAt??null);

  // 7. Exit liquidity
  const minLiq=isCurve?500:5000;
  if(liq===null)add('exit','Exit liquidity','missing','Pool liquidity unavailable','≥$5K DEX / ≥$500 curve',null,marketAt?new Date(marketAt).toISOString():null);
  else if(liq<minLiq)add('exit','Exit liquidity','fail',`$${Math.round(liq).toLocaleString()} liquidity below $${minLiq.toLocaleString()} floor`,'≥$5K DEX / ≥$500 curve',e?.liveMarket?.source??'Market feed',marketAt?new Date(marketAt).toISOString():null);
  else if(mcap!==null&&mcap>0&&liq/mcap<0.08)add('exit','Exit liquidity','warn',`Liquidity is ${(100*liq/mcap).toFixed(1)}% of market cap`,'≥8% of market cap',e?.liveMarket?.source??'Market feed',marketAt?new Date(marketAt).toISOString():null);
  else add('exit','Exit liquidity','pass',`$${Math.round(liq).toLocaleString()}${mcap?` · ${(100*liq/mcap).toFixed(1)}% of mcap`:''}`,'≥$5K DEX / ≥$500 curve',e?.liveMarket?.source??'Market feed',marketAt?new Date(marketAt).toISOString():null);

  // 8. Contract authority / owner controls
  if(e?.network==='solana'){
    if(auth.freezeRevoked===false)add('auth','Contract authority','fail','Freeze authority remains active','Mint & freeze revoked','Solana RPC',e?.checkedAt??null);
    else if(auth.mintRevoked===false)add('auth','Contract authority','warn','Mint authority not revoked','Mint & freeze revoked','Solana RPC',e?.checkedAt??null);
    else if(auth.mintRevoked===true&&auth.freezeRevoked===true)add('auth','Contract authority','pass','Mint and freeze authorities revoked','Mint & freeze revoked','Solana RPC',e?.checkedAt??null);
    else add('auth','Contract authority','missing','Mint / freeze authority checks incomplete','Mint & freeze revoked',null,e?.checkedAt??null);
  }else{
    if(evmAudit.ownerControlsClear===false)add('auth','Contract authority','fail','Dangerous owner / admin controls detected','Owner controls clear','EVM contract audit',e?.checkedAt??null);
    else if(evmAudit.ownerControlsClear===true)add('auth','Contract authority','pass','No dangerous owner controls detected','Owner controls clear','EVM contract audit',e?.checkedAt??null);
    else add('auth','Contract authority','missing','Contract owner control audit incomplete','Owner controls clear',null,e?.checkedAt??null);
  }
  return gates;
}

export function marketFeed(top={},scan={},marks={},now=Date.now(),slots=null){
  const rows=new Map();
  const scanByKey=new Map();
  for(const e of [...(scan.retained??[]),...(scan.rows??[])]){
    if(!e.points?.length)continue;
    const k=id(e);
    scanByKey.set(k,e);
    const [at,price]=e.points.at(-1);
    const freshScan=Number.isFinite(at)&&at<=now&&now-at<=MARKET_FRESH_MS;
    const previous=e.points.findLast(p=>p[0]<=at-240000&&p[0]>=at-420000);
    const computedCh5m=previous&&positive(previous[1])?100*(price/previous[1]-1):null;
    const ch5m=freshScan?(number(e.change5m)??computedCh5m):null;
    const holderDist={
      top10:number(e.top10HolderPct),
      dev:number(e.devHolderPct),
      insider:number(e.insiderPct),
      sniper:number(e.sniperPct),
    };
    const flaggedAt=scan.flagged?.[k]??null;
    const gates=buildGates({e:{network:e.chain==='sol'?'solana':e.chain==='bnb'?'bsc':e.chain==='eth'?'ethereum':e.chain,mint:e.contract},scanRow:e,flaggedAt,liq:nonNeg(e.liquidityUsd),mcap:positive(e.marketCap),holderDist,marketAt:at,now});
    const scanIntel=intelligenceModules({network:e.chain==='sol'?'solana':e.chain==='bnb'?'bsc':e.chain==='eth'?'ethereum':e.chain,mint:e.contract,name:e.name,symbol:e.symbol,liveMarket:{priceUsd:price,checkedAt:new Date(at).toISOString(),source:'Bitget Web3',liquidityUsd:nonNeg(e.liquidityUsd),marketCap:positive(e.marketCap),volume24h:nonNeg(e.volume24h),volume5m:nonNeg(e.volume5m),holders:e.holders,change5m:ch5m,change1h:freshScan?number(e.change1h):null,change24h:freshScan?number(e.change24h):null,buys24h:e.buys24h,sells24h:e.sells24h},holders:{top10OwnerPct:number(e.top10HolderPct),creatorHoldingPct:number(e.devHolderPct),holderCount:e.holders},creatorHoldingPct:number(e.devHolderPct),insiderPct:number(e.insiderPct),sniperPct:number(e.sniperPct),thirdPartyRisk:flaggedAt?{materialFlag:true,checkedAt:new Date(flaggedAt).toISOString(),source:'Bitget FullInfo'}:undefined,sellability:e.security?.isHoneypot===true?{honeypot:true,state:'honeypot'}:undefined},now);
    rows.set(k,{
      intelligence:radarSummary(scanIntel.modules),intelligenceModules:scanIntel.modules,rejection:earlyRejection({network:e.chain==='sol'?'solana':e.chain==='bnb'?'bsc':e.chain==='eth'?'ethereum':e.chain,mint:e.contract,thirdPartyRisk:flaggedAt?{materialFlag:true}:undefined,liveMarket:{priceUsd:price,checkedAt:new Date(at).toISOString(),liquidityUsd:nonNeg(e.liquidityUsd)}},now),
      chain:e.chain,address:e.contract,logo:e.logo??null,name:e.name,symbol:e.symbol,at,price,
      pool:validPool(e.pool),launchpad:detectLaunchpad({network:e.chain==='sol'?'solana':e.chain,mint:e.contract}),
      liq:e.liquidityUsd??null,mcap:e.marketCap??null,fdv:e.fdv??null,
      vol24:e.volume24h??null,vol5m:e.volume5m??null,
      buyVol:e.buyVol24h??null,sellVol:e.sellVol24h??null,
      buys:e.buys24h??e.buys5m??null,sells:e.sells24h??e.sells5m??null,
      holders:e.holders??null,circ:e.circulatingSupply??null,supply:e.totalSupply??null,
      ch5m,ch1h:freshScan?number(e.change1h):null,ch24h:freshScan?number(e.change24h):null,
      priceAtDiscovery:positive(e.points[0]?.[1]),discoveredAt:e.points[0]?.[0]??null,
      points:e.points,candles:normalizeCandles(e.candles),links:e.links??{},
      holderDist,gates,stale:!freshScan,source:'Bitget Web3',
      status:flaggedAt?'fail':'missing',
      warnings:e.security?.warnings??[],
      reason:flaggedAt?'Provider reported material risk — not a confirmed honeypot':e.auditAt>now-SECURITY_FRESH_MS?'Partial audit · exit evidence unavailable':e.security?.warnings?.length?'Provider warning recorded — evidence incomplete':'Security evidence incomplete',
      nextCheckAt:scan.next??null,
      scoringVersion:'provisional-eq4-v1',
    });
  }
  const views={top:[],gems:[],momentum:[]};
  const expiry=new Map();
  for(const [name,list] of Object.entries({top:top.publicTop10,gems:top.views?.all?.gems,momentum:top.views?.all?.momentum})){
    for(const e of list??[]){
      const until=name==='top'?e.publicExpiresAt:name==='momentum'?(e.publicExpiresAt??e.decision?.expires):e.decision?.expires;
      const eligible=name==='top'?e.autonomousQualified===true:name==='momentum'?(e.autonomousQualified===true||(e.qualified===true&&e.decision?.state==='eligible')):e.qualified===true&&e.decision?.state==='eligible';
      if(!eligible||!Number.isFinite(until)||until<=now||scan.flagged?.[id(e)])continue;
      views[name].push({id:id(e),until});
      expiry.set(id(e),Math.max(expiry.get(id(e))??0,until));
    }
  }
  for(const e of top.allCandidates??[]){
    if(!tags[e.network]||e.isPoolContract||!/^[-\w:.]{1,128}$/.test(e.mint))continue;
    const m=e.alpha?.market,mark=marks[e.key],key=id(e),prior=rows.get(key),scanRow=scanByKey.get(key);
    const mAt=Date.parse(m?.at);
    const hasFreshMarket=Boolean(m&&Number.isFinite(mAt)&&mAt<=now&&now-mAt<=MARKET_FRESH_MS&&positive(m.price));
    const retained=hasFreshMarket?null:retainedObservation(e,mark,now);
    const at=hasFreshMarket?mAt:(retained?.at??NaN);
    const price=hasFreshMarket?number(m?.price):(retained?.price??null);
    const venue=hasFreshMarket?m?.venue:(retained?.venue??mark?.sampleHistory?.at(-1)?.venue??null);
    const pool=validPool(e.liveMarket?.pairAddress??e.market?.pairAddress??retained?.pair??scanRow?.pool);
    const hist=(mark?.sampleHistory??[])
      .filter(p=>(!venue||p.venue===venue)&&positive(p.price)&&Date.parse(p.at)<=now)
      .map(p=>[Date.parse(p.at),p.price]);
    const history=(mark?.observations??[]).filter(x=>x.at<=at&&x.venue===mark.liveMarket?.pairAddress&&x.source===mark.liveMarket?.source&&x.at>now-4500000);
    const baseline=history.findLast(x=>at-x.at>=3600000&&at-x.at<=4200000);
    const points=mergePoints([hist,history.map(x=>[x.at,x.price]),Number.isFinite(at)&&positive(price)?[[at,price]]:[]],now);
    const blocked=mark?.securityEvidence?.materialFlag||scan.flagged?.[key]||e.tier==='rejected'||e.alpha?.critical?.length||e.automatedReview?.status==='FAIL_RISK';
    const observedStale=!hasFreshMarket&&Boolean(retained||Number.isFinite(mAt));
    const until=blocked||observedStale?null:expiry.get(key);
    const owned=linkReport({website:e.socials?.website,twitter:e.socials?.x,telegram:e.socials?.telegram}).links;
    const links={...scanRow?.links,...linkReport(mark?.listed??{}).links,...owned};
    const lm=mark?.liveMarket??e.liveMarket??e.market??{};
    const liq=hasFreshMarket?number(m?.liquidity):(retained?.liq??null);
    const mcap=hasFreshMarket?(m?.valuationKind==='market cap'?number(m.valuation):positive(lm.marketCap)):(retained?.mcap??null);
    const fdv=positive(lm.fdv??retained?.fdv??scanRow?.fdv);
    const volFromMark=Date.parse(mark?.liveMarket?.checkedAt)===at?number(mark.liveMarket.volume24h):null;
    const volFromCandidate=Date.parse(e.liveMarket?.checkedAt)===at?number(e.liveMarket.volume24h):null;
    const vol24=volFromMark??retained?.vol24??volFromCandidate??nonNeg(scanRow?.volume24h);
    // Unversioned maintenance marks can mix provider ratios and percentage
    // points. Use the next measured set instead of guessing the legacy units.
    const shares=mark?.providerShares;
    const checked=Date.parse(shares?.at);
    const current=checked<=now&&now-checked<SECURITY_FRESH_MS?shares:null;
    const holderDist={
      top10:number(e.holders?.top10OwnerPct??e.top10HolderPct??current?.top10??scanRow?.top10HolderPct),
      dev:number(e.creatorHoldingPct??current?.dev??(!mark?e.devHolderPct:null)??scanRow?.devHolderPct),
      insider:number(e.insiderPct??current?.insider??scanRow?.insiderPct),
      sniper:number(e.sniperPct??current?.sniper??scanRow?.sniperPct),
    };
    const facts=mark?.facts, check=facts&&facts.at<=now&&now-facts.at<SECURITY_FRESH_MS?facts:null;
    const checkedAt=check?new Date(check.at).toISOString():null;
    const evidence={...e};
    if(check?.rugs!=null&&check.launches!=null&&!e.devHistory&&!e.creatorHistory)
      evidence.devHistory={rugs:check.rugs,launches:check.launches,source:'Bitget FullInfo',checkedAt};
    if(check?.locked!=null&&!e.lpLock&&e.lpLockedPct==null)
      evidence.lpLock={lockedPct:check.locked,source:'Bitget FullInfo',checkedAt};
    const gates=buildGates({e:evidence,scanRow,flaggedAt:mark?.securityEvidence?.materialFlag?(mark.securityEvidence.checkedAt?Date.parse(mark.securityEvidence.checkedAt):number(at)):scan.flagged?.[key]??null,liq,mcap,holderDist,marketAt:number(at),now});
    const intelligenceRecord={...evidence,thirdPartyRisk:mark?.securityEvidence?.materialFlag?{...(evidence.thirdPartyRisk??{}),materialFlag:true,source:mark.securityEvidence.source??'Bitget Web3 FullInfo'}:evidence.thirdPartyRisk,insiderPct:holderDist.insider??evidence.insiderPct,sniperPct:holderDist.sniper??evidence.sniperPct,top10OwnerPct:holderDist.top10??evidence.top10OwnerPct,devHolderPct:holderDist.dev??evidence.devHolderPct};
    const intelligence=intelligenceModules(intelligenceRecord,now);
    const rejection=earlyRejection(intelligenceRecord,now);
    const row={
      intelligence:radarSummary(intelligence.modules),intelligenceModules:intelligence.modules,rejection,
      active:slots?.keys?.includes(e.key)??false,
      chain:tags[e.network],address:e.mint,logo:lm.icon??scanRow?.logo??null,name:mark?.name||e.name,symbol:mark?.symbol||e.symbol,
      created:e.createdAt??e.poolCreatedAt,pool,launchpad:detectLaunchpad(e),
      at:number(at),price,source:hasFreshMarket?(m?.source??null):(retained?.source??null),
      liq,mcap,fdv,
      ch5m:hasFreshMarket?number(m?.change5m):null,
      ch1h:hasFreshMarket?number(lm.change1h??scanRow?.change1h):null,
      ch24h:hasFreshMarket?number(lm.change24h??scanRow?.change24h):null,
      vol24,vol5m:nonNeg(lm.volume5m??retained?.vol5m??scanRow?.volume5m),
      buyVol:nonNeg(lm.buyVol24h??retained?.buyVol24??scanRow?.buyVol24h),
      sellVol:nonNeg(lm.sellVol24h??retained?.sellVol24??scanRow?.sellVol24h),
      buys:nonNeg(lm.buys24h??lm.buys5m??retained?.buys??scanRow?.buys24h??scanRow?.buys5m),
      sells:nonNeg(lm.sells24h??lm.sells5m??retained?.sells??scanRow?.sells24h??scanRow?.sells5m),
      holders:nonNeg(e.holders?.count??lm.holders??retained?.holders??scanRow?.holders),
      circ:positive(lm.circulatingSupply??retained?.circ??scanRow?.circulatingSupply),
      supply:positive(lm.totalSupply??retained?.supply??scanRow?.totalSupply),
      liq1h:positive(e.liquidity1h??mark?.liquidity1h??baseline?.liquidity),
      holders1h:positive(e.holders1h??mark?.holders1h??baseline?.holders),
      priceAtDiscovery:positive(e.baselinePrice??mark?.discovery?.price),
      discoveredAt:e.discoveredAt??e.firstObserved??e.observedAt??mark?.discovery?.at??e.createdAt??null,
      stale:!hasFreshMarket&&!(until>now&&!observedStale),
      points,candles:normalizeCandles(mark?.candles??e.candles??scanRow?.candles),
      links,holderDist,gates,
      reviewed:Boolean(Object.keys(links).length&&Object.keys(links).every(k=>owned[k]===links[k])&&e.review?.reviewMethod&&Date.parse(e.review.checkedAt)>now-86400000),
      until,
      status:blocked?'fail':until?'pass':e.reasonCodes?.length?'warn':'missing',
      warnings:[...(mark?.providerWarningAt||mark?.warningAt?(mark?.securityEvidence?.warnings?.length?mark.securityEvidence.warnings:['Bitget provider warning recorded']):[])],
      reason:e.alpha?.critical?.[0]??(mark?.securityEvidence?.materialFlag||scan.flagged?.[key]?'Bitget provider material risk finding recorded':e.nextAction),
      score:number(e.alpha?.rankScore),
      signals:['security','growth','entry','confidence'].map(k=>number(e.alpha?.scores?.[k]?.score)),
      scoringVersion:'early-alpha-v3',
      nextCheckAt:e.due?Date.parse(e.due):scan.next??null,
    };
    if(prior&&!(at>=prior.at)&&!until){
      Object.assign(row,prior,{
        status:row.status,reason:row.reason,reviewed:false,
        gates:row.gates,holderDist:row.holderDist,
        points:mergePoints([row.points,prior.points],now),
        stale:prior.stale??!(prior.at<=now&&now-prior.at<=MARKET_FRESH_MS),
        ch5m:!(prior.at<=now&&now-prior.at<=MARKET_FRESH_MS)?null:prior.ch5m,
      });
    }
    if(row.gates.some(g=>g.state==='fail')){
      row.status='fail';row.until=null;
      row.reason=row.gates.find(g=>g.state==='fail').detail;
    }
    rows.set(key,row);
  }
  const allRows=[...rows.values()];
  const radarRows=allRows.map(r=>r.intelligenceModules).filter(Array.isArray);
  const radar=radarSummary(radarRows.flat());
  const observationList={total:allRows.filter(r=>r.rejection?.lowFrequency).length,confirmedRejected:allRows.filter(r=>r.rejection?.tier==='reject').length,unpriceable:allRows.filter(r=>r.stale).length};
  const moduleAgg={};
  for(const mods of radarRows)for(const mod of mods){if(!mod?.id)continue;const a=moduleAgg[mod.id]??{label:mod.label,sum:0,n:0,states:{}};if(Number.isFinite(mod.score)){a.sum+=mod.score;a.n++;}a.states[mod.state]=(a.states[mod.state]??0)+1;moduleAgg[mod.id]=a;}
  const moduleSummary=Object.fromEntries(Object.entries(moduleAgg).map(([id,a])=>[id,{label:a.label,meanScore:a.n?Math.round((a.sum/a.n)*10)/10:null,known:a.n,states:a.states}]));
  const evidenceRadar={...radar,modules:moduleSummary,observationList};
  // Provisional equal-weight 25/25/25/25 signals across eligible non-stale candidates (never overrides security gates).
  const eligible=allRows.filter(r=>r.status==='pass'&&!r.stale);
  const sigDefs=[
    ['liqGrowth',r=>r.liq>0&&r.liq1h>0?r.liq/r.liq1h-1:null],
    ['holderGrowth',r=>r.holders>0&&r.holders1h>0?r.holders/r.holders1h-1:null],
    ['buyPressure',r=>r.buys!==null&&r.sells!==null&&(r.buys+r.sells)>0?r.buys/(r.buys+r.sells):null],
    ['earlyStage',r=>r.mcap>0?-Math.log10(r.mcap):null],
  ];
  for(const [sigKey,fn] of sigDefs){
    const vals=eligible.map(fn).filter(v=>v!==null).sort((a,b)=>a-b);
    for(const r of eligible){
      const v=fn(r);
      r.provisionalSignals??={};
      r.provisionalSignals[sigKey]=v===null?null:(vals.length>1?vals.indexOf(v)/(vals.length-1):1);
    }
  }
  for(const name in views)views[name]=views[name].filter(x=>{
    const r=rows.get(x.id);
    return r?.status==='pass'&&!r.stale;
  }).slice(0,10);
  const publicEvents=(top.decisions??[])
    .filter(d=>d&&!INTERNAL_EVENT_CODES.test(String(d.code??'')))
    .slice(0,30)
    .map(({at,code,key,reason})=>({at,code,key,reason}));
  return {
    at:top.at,networks,views,rows:allRows,radar:evidenceRadar,slower:scan.status==='degraded',
    events:publicEvents,
    slotBreakdown:slots?.keys?{priority:slots.priority,newlyDiscovered:slots.newlyDiscovered,rotating:slots.rotating,total:slots.total,at:slots.at}:scan.slotBreakdown??null,
    scoringModel:{
      provisional:'provisional-eq4-v1',
      weights:{liqGrowth:0.25,holderGrowth:0.25,buyPressure:0.25,earlyStage:0.25},
      legacy:'early-alpha-v3',
    },
  };
}
