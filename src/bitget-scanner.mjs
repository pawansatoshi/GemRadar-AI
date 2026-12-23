import {bitgetRequest, normalizeBitgetMarketItem} from './provider-adapters.mjs';

// https://web3.bitget.com/en/docs/authentication/supported-chains
// Market support does not imply audit or exit coverage.
export const networks = [{"chain":"eth","id":1,"name":"Ethereum"},
  {"chain":"trx","id":6,"name":"Tron"},
  {"chain":"optimism","id":10,"name":"Optimism"},
  {"chain":"crol2","id":25,"name":"Cronos"},
  {"chain":"bnb","id":56,"name":"BSC"},
  {"chain":"fuse","id":122,"name":"Fuse"},
  {"chain":"matic","id":137,"name":"Polygon(Matic)"},
  {"chain":"manta","id":169,"name":"Manta"},
  {"chain":"opbnb","id":204,"name":"opBNB"},
  {"chain":"ftm","id":250,"name":"Fantom"},
  {"chain":"zksv2","id":324,"name":"zkSync Era"},
  {"chain":"merlin","id":4200,"name":"Merlin"},
  {"chain":"base","id":8453,"name":"Base"},
  {"chain":"arbitrum","id":42161,"name":"Arbitrum"},
  {"chain":"celo","id":42220,"name":"Celo"},
  {"chain":"zkfair","id":42766,"name":"ZKFair"},
  {"chain":"blast","id":81457,"name":"Blast"},
  {"chain":"sol","id":100278,"name":"Solana"},
  {"chain":"apt","id":100279,"name":"Aptos"},
  {"chain":"ton","id":100280,"name":"TON"},
  {"chain":"morph","id":2818,"name":"Morph"},
  {"chain":"degen","id":666666666,"name":"Degen"},
  {"chain":"coredao","id":1116,"name":"Core"},
  {"chain":"linea","id":59144,"name":"Linea"},
  {"chain":"klay","id":8217,"name":"Kaia"},
  {"chain":"avax_c","id":43114,"name":"Avalanche-C"},
  {"chain":"suinet","id":100281,"name":"Sui"},
  {"chain":"hyperliquid","id":60011,"name":"Hyperliquid"},
  {"chain":"fsc","id":201022,"name":"FSC"},
  {"chain":"berachain","id":80094,"name":"Berachain"},
  {"chain":"sonic_evm","id":146,"name":"Sonic"},
  {"chain":"seiv2","id":1329,"name":"Sei EVM"},
  {"chain":"hyper_evm","id":999,"name":"HyperEVM"},
  {"chain":"robinhood","id":4663,"name":"Robinhood"},
  {"chain":"ink","id":57073,"name":"Ink"},
  {"chain":"arc","id":5042,"name":"Arc"}];
const registry = new Map(networks.map(n=>[n.chain,n]));
const key = item => item.chain+':'+item.contract;
const unique = rows => [...new Map(rows.map(row=>[key(row),row])).values()];
const num = x => typeof x==='number'||(typeof x==='string'&&x.trim()) ? Number(x) : NaN;
function identity(row){
  const chain=row?.chain, address=row?.contract;
  if(!registry.has(chain)||typeof address!=='string'||!/^[-\w:.]{1,128}$/.test(address))return null;
  return {chain,contract:/^0x[0-9a-f]{40}$/i.test(address)?address.toLowerCase():address};
}
const minute=60000;
const prefix='/bgw-pro/market/v3/';
const linkFields={Website:'website', X:'twitter', Telegram:'telegram'};
export function linkReport(item){
  const links=socials(item);
  const states={};
  for(const [label,field] of Object.entries(linkFields)){
    const value=item[field];
    states[label]=links[label]?'listed':!Object.hasOwn(item,field)?'unknown':
      value==null||String(value).trim()===''?'missing':'excluded';
  }
  return {links,states};
}
export function socials(item){
  const result={};
  for(const [label,raw,hosts] of [
    ['Website',item.website],['X',item.twitter,['twitter.com','x.com']],['Telegram',item.telegram,['t.me','telegram.me']]
  ]){
    if(typeof raw!=='string'||raw.length>256)continue;
    try{
      const url=new URL(raw);
      const host=url.hostname.replace(/^www\./,'');
      if(url.protocol!=='https:'||url.username||url.password||url.port||!host.includes('.')||
        /^[0-9.]+$/.test(host)||host.endsWith('.local')||(hosts&&(!hosts.includes(host)||url.pathname==='/')))continue;
      if(label==='Website'&&/(^|\.)(twitter\.com|x\.com|t\.me|telegram\.me|truthsocial\.com|pump\.fun|instagram\.com|facebook\.com|linktr\.ee|youtube\.com|discord\.gg|tiktok\.com|t\.co|bit\.ly)$/.test(host))continue;
      if(label==='X'&&(!/^\/[a-z0-9_]{1,15}\/?$/i.test(url.pathname)||/^\/(home|intent|share|i|search|explore|settings|login|messages)\/?$/i.test(url.pathname)))continue;
      if(label==='Telegram'&&(!/^\/(?:[a-zA-Z0-9_]{4,32}|\+[a-zA-Z0-9_-]+|joinchat\/[a-zA-Z0-9_-]+)\/?$/.test(url.pathname)||/^\/(share|proxy|socks|login|addstickers)\/?$/i.test(url.pathname)))continue;
      if(host.endsWith('.localhost')||host.endsWith('.internal')||host.endsWith('.invalid'))continue;
      if(hosts){url.search='';url.hash='';}
      result[label]=url.href;
    }catch{}
  }
  return result;
}

// One request per five-minute watchdog slot. FullInfo joins audit and market
// on chain + contract so security-specific numeric IDs are never guessed.
export async function collect(old={},env={},now=Date.now(),request=bitgetRequest){
  if(env.PREVIEW_MODE||env.BITGET_DISCOVERY==='off'||now<old.next)return old;
  const day=Math.floor(now/86400000);
  const calls=day===old.day?old.calls:0;
  const limit=Number(env.BITGET_DISCOVERY_CALLS??288);
  if(!Number.isSafeInteger(limit)||calls>=Math.min(288,limit))return old;
  const next=(Math.floor(now/300000)+1)*300000;
  const state={...old,day,next,calls:calls+1,checked:now,status:'degraded'};
  const discover=!old.rows?.length||now>=old.discoveryDue;
  const stamp=new Date(now-30*minute).toISOString().slice(0,19).replace('T',' ');
  const result=await request(prefix+(discover?'historical-coins':'coin/batchGetFullInfo'),
    discover?{createTime:stamp,limit:100}:{list:old.rows.map(identity)},env,{now,timeout:6000});
  if(!result.ok){
    if(['deferred','cooldown','unconfigured'].includes(result.state))state.calls=calls;
    state.next=Math.max(next,result.retryAt||0,now+([401,403,429].includes(result.http)?30:5)*minute);
    return state;
  }
  if(discover){
    if(!Array.isArray(result.data?.tokenList))return state;
    const previous=new Map((old.rows??[]).map(r=>[key(r),r]));
    const fresh=unique(result.data.tokenList.map(identity).filter(Boolean)).filter(r=>!previous.has(key(r)));
    const room=1000-Object.keys(old.flagged??{}).length;
    const prevRows=[...previous.values()];
    // Retain the last batch while its successors await initial pricing.
    state.retained=(old.rows??[]).filter(r=>r.points?.length);
    const chainCounts=new Map();
    const roundRobin=(items,limit,used)=>{
      const eligible=items.filter(r=>!used.has(key(r)));
      const queues=networks.map(n=>({chain:n.chain,list:eligible.filter(r=>r.chain===n.chain)}));
      const picked=[];
      while(picked.length<limit&&queues.some(q=>q.list.length)){
        queues.sort((a,b)=>(chainCounts.get(a.chain)??0)-(chainCounts.get(b.chain)??0));
        const q=queues.find(x=>x.list.length);
        if(!q)break;
        const item=q.list.shift();
        used.add(key(item));
        chainCounts.set(q.chain,(chainCounts.get(q.chain)??0)+1);
        picked.push(item);
      }
      return picked;
    };
    const used=new Set();
    // 50 active research slots: 20 highest-priority + 15 newly discovered + 15 rotating.
    const priorityPool=prevRows
      .filter(r=>!old.flagged?.[key(r)]&&(r.points?.length||r.liquidityUsd>0))
      .sort((a,b)=>(b.liquidityUsd??0)-(a.liquidityUsd??0));
    const prioritySlots=roundRobin(priorityPool,20,used);
    const newSlots=roundRobin(room>=50?fresh:[],15,used);
    const rotatingStart=Number.isInteger(old.rotateCursor)?old.rotateCursor:0;
    const remainingPool=[...prevRows,...(room>=50?fresh:[])].filter(r=>!used.has(key(r)));
    const rotatedPool=remainingPool.length
      ?[...remainingPool.slice(rotatingStart%remainingPool.length),...remainingPool.slice(0,rotatingStart%remainingPool.length)]
      :[];
    const rotatingSlots=roundRobin(rotatedPool,Math.max(0,50-prioritySlots.length-newSlots.length),used);
    const rows=[...prioritySlots,...newSlots,...rotatingSlots].slice(0,50);
    if(remainingPool.length)state.rotateCursor=(rotatingStart+rotatingSlots.length)%remainingPool.length;
    state.slotBreakdown={priority:prioritySlots.length,newlyDiscovered:newSlots.length,rotating:rotatingSlots.length,total:rows.length};
    state.rows=rows;
    // Alternate discovery and FullInfo enrichment every 5-minute watchdog slot
    // so new promising tokens across all supported networks enter continuously.
    state.discoveryDue=now+10*minute;
    if(rows.length&&room>=50)state.status='waiting';
    return state;
  }
  const list=result.data?.list;
  if(!Array.isArray(list))return state;
  const market=new Map(list.filter(identity).map(r=>[key(identity(r)),r]));
  const flagged={...old.flagged};
  const coverage={requested:old.rows.length,priced:0,audited:0};
  state.rows=old.rows.map(row=>{
    const item=market.get(key(row));
    if(!item)return row;
    const out={...row,...linkReport(item)};
    const s=item.security;
    if(s&&identity(s)&&key(identity(s))===key(row)){
      const riskCount=num(s.riskCount),warnCount=num(s.warnCount),sellTax=num(s.sellTax);
      const material=s.highRisk===true||num(s.highRisk)>0||(Number.isFinite(riskCount)&&riskCount>0)||
        (s.riskChecks?.length??0)>0||s.isHoneypot===true||(Number.isFinite(sellTax)&&sellTax>=20);
      if(material)flagged[key(row)]=now;else delete flagged[key(row)];
      const warnList=[];
      if(Number.isFinite(warnCount)&&warnCount>0||(s.warnChecks?.length??0)>0)warnList.push('Bitget reported a provider warning');
      if(Number.isFinite(sellTax)&&sellTax>5&&sellTax<20)warnList.push(`Bitget sell tax ${sellTax}%`);
      if(warnList.length)state.warnings={...(state.warnings??{}),[key(row)]:{at:now,items:warnList}};
      else if(state.warnings?.[key(row)])delete state.warnings[key(row)];
      if(s.support===1&&s.checking===false&&Number.isFinite(riskCount)){
        out.auditAt=now;coverage.audited++;
      }
      out.security={
        isHoneypot:typeof s.isHoneypot==='boolean'?s.isHoneypot:null,
        highRisk:s.highRisk===true||num(s.highRisk)>0,
        sellTax:Number.isFinite(sellTax)?sellTax:null,
        riskCount:Number.isFinite(riskCount)?riskCount:null,
        warnCount:Number.isFinite(warnCount)?warnCount:null,
        warnings:warnList,
        materialFlag:material,
        support:s.support??null,
        checking:s.checking??null,
      };
    }
    const m=normalizeBitgetMarketItem(item,row.chain,now);
    if(!m)return out;
    const {
      priceUsd,marketCap,fdv,liquidityUsd,volume5m,volume24h,buyVol24h,sellVol24h,
      buys5m,sells5m,buys24h,sells24h,change5m,change1h,change24h,holders,
      circulatingSupply,totalSupply,
    }=m.liveMarket;
    coverage.priced++;
    const address=item.market?.pairs?.[0]?.pool_address??item.market?.pairs?.[0]?.pair_address??item.market?.pairs?.[0]?.pairAddress;
    const pool=typeof address==='string'&&(/^(?:0x[0-9a-fA-F]{40}|[1-9A-HJ-NP-Za-km-z]{32,44})$/.test(address))?address:null;
    return {
      ...out,pool,logo:m.liveMarket.icon??null,name:m.name,symbol:m.symbol,marketCap,fdv,liquidityUsd,
      volume5m,volume24h,buyVol24h,sellVol24h,buys5m,sells5m,buys24h,sells24h,
      change5m,change1h,change24h,holders,circulatingSupply,totalSupply,
      top10HolderPct:m.top10HolderPct,devHolderPct:m.devHolderPct,
      insiderPct:m.insiderPct,sniperPct:m.sniperPct,
      points:[...(row.points??[]),[now,priceUsd]].slice(-60),
    };
  });
  if(coverage.priced)state.retained=[];
  state.coverage=coverage;
  state.flagged=flagged;
  if(coverage.priced===coverage.requested&&coverage.audited===coverage.requested)state.status='ok';
  return state;
}

export async function scanMarkets(radar){
  if(radar.marketScan||radar.env.PREVIEW_MODE||!radar.env.BITGET_WEB3_API_KEY||
     radar.settings().paused)return;
  const infra=radar.infra.status();
  if(infra.overrun||infra.spentUnits>=infra.researchLimit-512||infra.readGovernor?.level>=2)return;
  radar.marketScan=true;
  try{
    const old=radar.get('bitget_explore_v1')??{};
    const next=await collect(old,radar.env,Date.now(),(path,body,env,opts)=>
      radar.runAdapter('bitget-explore','bopenapi.bgwapi.io',({now,prior})=>
        bitgetRequest(path,body,env,{...opts,now,prior})));
    if(next!==old){
      radar.put("bitget_explore_v1",next);
      radar.exploreCache=radar.readSnapshot=radar.lastComputedRank=radar.publicRankCache=null;
    }
  }finally{radar.marketScan=false;}
}

export function applyWarnings(rows,flagged){
  if(!flagged)return;
  const tag={solana:'sol',ethereum:'eth',bsc:'bnb',base:'base'};
  for(const row of rows){
    const at=flagged[tag[row.network]+':'+row.mint];
    if(at)row.thirdPartyRisk={...row.thirdPartyRisk,materialFlag:true,source:'Bitget FullInfo',checkedAt:new Date(at).toISOString()};
  }
}

// Only the chains with independent authority and exit verification can enter
// the existing research queue. Discovery alone never supplies those facts.
export function researchCandidates(state,now){
  const supported={sol:'solana',eth:'ethereum',bnb:'bsc'};
  const rows=[];
  for(const r of state?.rows??[]){
    const network=supported[r.chain];
    const [at,priceUsd]=r.points?.at(-1)??[];
    if(!network||!r.pool||state.flagged?.[key(r)]||!(priceUsd>0&&at<=now&&now-at<240000))continue;
    const checkedAt=new Date(at).toISOString();
    rows.push({network,mint:r.contract,name:r.name,symbol:r.symbol,kind:'provider-pool',observedAt:checkedAt,
      liveMarket:{priceUsd,checkedAt,pairAddress:r.pool,source:'Bitget Web3 FullInfo',marketCap:r.marketCap,liquidityUsd:r.liquidityUsd,volume24h:r.volume24h},
      providerSocial:{links:Object.values(r.links??{}),source:'Bitget Web3 FullInfo',checkedAt}});
    if(rows.length===6)break;
  }
  return rows;
}
