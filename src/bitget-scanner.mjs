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

export function snapshot(state={}, now=Date.now()){
  return {networks, status:state.status??'waiting', checked:state.checked??null,
    next:state.next??null, calls:state.calls??0, coverage:state.coverage??null,
    rows:(state.rows??[]).filter(r=>r.points.length).map(({chain,contract,symbol,points,holders,audit,links,states,market})=>({
      chain,contract,symbol,points,holders,market:market??null,links:links??{},states:states??{},
      stale:now-points.at(-1)[0]>4*minute,
      risk:audit?.risk?'flagged':audit?.at>now-15*minute?'incomplete':'unknown'
    }))};
}

// One bounded state record. Never use public requests to trigger upstream work.
export async function collect(previous={}, env={}, now=Date.now(), request=bitgetRequest){
  if(env.PREVIEW_MODE||env.BITGET_ONLY!=='true')return previous;
  if(now<(previous.next??0))return previous;
  const state=structuredClone(previous);
  state.checked=now;
  // Fixed UTC slots avoid skipping every other cycle on cron jitter.
  const slot=Math.floor(now/(2*minute));
  const day=Math.floor(now/86400000);
  if(state.day!==day){state.day=day;state.calls=0;}
  const limit=Number(env.BITGET_DAILY_CALLS??1008);
  const cap=Number.isSafeInteger(limit)&&limit>0?Math.min(1008,limit):0;
  const stride=cap?Math.ceil(1008/cap):720;
  state.next=(slot+stride)*2*minute;
  if(!cap||state.calls>=cap){
    state.next=(day+1)*86400000;state.status='paused';return state;
  }
  state.status='ok';
  state.rows??=[];
  let blocked=false;
  async function read(path,body){
    if(blocked)return null;
    if(state.calls>=cap){blocked=true;state.status='paused';return null;}
    state.calls++;
    let result;
    try{result=await request(prefix+path,body,env,{timeout:6000});}
    catch{result={ok:false};}
    if(result.ok)return result.data;
    state.status='degraded';
    if([401,403,429].includes(result.http)||result.state==='unconfigured'){
      blocked=true;
      state.next=Math.max(state.next, result.retryAt||0,now+(result.http===429?5:30)*minute);
    }
    return null;
  }
  const period=10*stride*minute;
  let discovery={tokenList:[]};
  if(!state.discoveryDue||now>=state.discoveryDue){
    state.discoveryDue=slot*2*minute+period;
    const stamp=new Date(now-period).toISOString().slice(0,19).replace('T',' ');
    discovery=await read('historical-coins',{createTime:stamp,limit:100});
  }
  if(!Array.isArray(discovery?.tokenList))state.status='degraded';
  const discovered=unique((Array.isArray(discovery?.tokenList)?discovery.tokenList:[]).map(identity).filter(Boolean));
  // Keep adverse evidence independent of market rotation. Stop admitting
  // new identities before the bounded archive could lose a warning.
  state.flagged??={};
  for(const row of state.rows)if(row.audit?.risk)state.flagged[key(row)]??=row.audit.at;
  const room=1000-Object.keys(state.flagged).length;
  const old=new Map(state.rows.map(r=>[key(r),r]));
  const incoming=(room>=100?discovered:[]).filter(r=>!old.has(key(r))).map(r=>({...r,points:[],audit:state.flagged[key(r)]?{at:state.flagged[key(r)],risk:true}:null}));
  // Retain continuity while reserving 20 slots for newly indexed assets.
  const pool=[...incoming.slice(0,old.size?20:100),...state.rows];
  const queues=networks.map(n=>pool.filter(r=>r.chain===n.chain));
  const rows=[];
  while(rows.length<100&&queues.some(q=>q.length)){
    for(const q of queues)if(q.length&&rows.length<100)rows.push(q.shift());
  }
  if(!rows.length||blocked)return state;
  const market=await read('coin/batchGetBaseInfo',{list:rows.map(identity)});
  if(!Array.isArray(market?.list)){state.status='degraded';return state;}
  const matches=new Map(market.list.filter(identity).map(r=>[key(identity(r)),r]));
  let count=0;
  const coverage={requested:rows.length,price:0,marketCap:0,fdv:0,volume24h:0,liquidityUsd:0,holders:0};
  state.coverage=coverage;
  for(const row of rows){
    const item=matches.get(key(row));
    if(item)Object.assign(row,linkReport(item));
    const m=normalizeBitgetMarketItem(item,row.chain,now)?.liveMarket;
    const price=m?.priceUsd;
    if(!Number.isFinite(price)||price<=0)continue;
    row.market={collectedAt:now,providerAt:null};
    for(const field of ['marketCap','fdv','volume24h','liquidityUsd']){
      const value=m[field];
      row.market[field]=Number.isFinite(value)&&value>=0?value:null;
      if(row.market[field]!=null)coverage[field]++;
    }
    row.points=[...row.points,[now,price]].slice(-60);
    row.symbol=typeof item.symbol==='string'?item.symbol.slice(0,24):null;
    const holders=num(item.holders);
    row.holders=Number.isSafeInteger(holders)&&holders>=0?holders:null;
    if(row.holders!=null)coverage.holders++;
    coverage.price=++count;
  }
  if(room<100||count<rows.length)state.status='degraded';
  if(!count)return state;
  state.rows=rows;
  if(state.auditDue>now)return state;
  state.auditDue=slot*2*minute+period;
  const targets=rows.filter(r=>r.points.at(-1)?.[0]===now)
    .sort((a,b)=>(a.attempt||0)-(b.attempt||0)).slice(0,10);
  const audit=await read('coin/security/audits',{source:'bg',list:targets.map(r=>({...identity(r),chain_id:registry.get(r.chain).id}))});
  if(!Array.isArray(audit))state.status='degraded';
  for(const row of targets){
    row.attempt=now;
    const data=Array.isArray(audit)&&audit.find(x=>identity(x)&&key(identity(x))===key(row));
    if(!data||data.support!==1||data.checking!==false){state.status='degraded';continue;}
    // A market audit cannot prove sellability or creator ownership.
    row.audit={at:now,risk:!!row.audit?.risk||data.highRisk===true||num(data.highRisk)>0||num(data.riskCount)>0||!!data.riskChecks?.length||num(data.warnCount)>0||!!data.warnChecks?.length};
    if(row.audit.risk)state.flagged[key(row)]??=now;
  }
  return state;
}
