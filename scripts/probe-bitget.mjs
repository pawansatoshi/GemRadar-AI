// Authenticated Bitget Web3 capability probe for CI / owner environments.
// Never prints API keys, secrets, signatures, or raw sensitive headers.
import {
  bitgetRequest,
  bitgetGetKline,
} from "../src/provider-adapters.mjs";

const env = {
  BITGET_WEB3_API_KEY: process.env.BITGET_WEB3_API_KEY ?? "",
  BITGET_WEB3_API_SECRET: process.env.BITGET_WEB3_API_SECRET ?? "",
};

if (!env.BITGET_WEB3_API_KEY || !env.BITGET_WEB3_API_SECRET) {
  console.error("Missing BITGET_WEB3_API_KEY / BITGET_WEB3_API_SECRET. Run in GitHub Actions or authenticated shell.");
  process.exit(1);
}

const sample = {
  sol: process.env.PROBE_SOL_MINT || "So11111111111111111111111111111111111111112",
  bnb: process.env.PROBE_BNB_ADDR || "0xbb4cdb9cbd36b01bd1cbaebf2de08d9173bc095c",
  eth: process.env.PROBE_ETH_ADDR || "0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2",
};
const extra = process.env.PROBE_EXTRA ? JSON.parse(process.env.PROBE_EXTRA) : [];

// Two signed reads only. Log schema and completeness, never payloads.
const limits={};
async function fetcher(url,options){
 const r=await fetch(url,options);
 for(const [k,v] of r.headers)if(/^(?:x-)?rate-?limit-?(?:limit|remaining|reset)$|^retry-after$/i.test(k)&&/^\d+$/.test(v))limits[k]=Number(v);
 console.log('HTTP',r.status,'quota headers',limits);
 return r;
}
const list=[...Object.entries(sample).map(([chain,contract])=>({chain,contract})),...extra];
const full=await bitgetRequest('/bgw-pro/market/v3/coin/batchGetFullInfo',{list},env,{fetcher});
function schema(rows){
 const counts={};
 for(const row of rows){
  function walk(o,p=''){
   for(const [k,v] of Object.entries(o??{})){
    if(!/^[a-zA-Z0-9_]{1,36}$/.test(k)||v==null||v===''||Array.isArray(v)&&!v.length)continue;
    if(typeof v==='object'&&!Array.isArray(v))walk(v,p+k+'.');
    else counts[p+k]=(counts[p+k]??0)+1;
   }
  }
  walk(row);
 }
 return counts;
}
function rows(r){
 return [r.data,r.data?.list,r.data?.tokenList,r.data?.klines,r.data?.klineList].find(Array.isArray)??[];
}
const batch=rows(full);
console.log('FullInfo',full.state,Object.keys(full.data??{}).slice(0,12),batch.length,JSON.stringify(schema(batch)));
for(const row of batch){
 console.log('row',String(row.chain),String(row.contract).slice(0,44),'symbol',String(row.symbol).slice(0,16),
  'holders',row.holders,'top10',row.top10_holder_percent,'dev',row.dev_holder_percent,'insider',row.insider_holder_percent,'sniper',row.sniper_holder_percent,
  'lock',row.lock_lp_percent,'rugs',row.dev_rug_coin_count,'launches',row.dev_issue_coin_count,
  'links',Boolean(row.website),Boolean(row.twitter),Boolean(row.telegram),'security',JSON.stringify(row.security??null).slice(0,700));
}
if(!full.ok)process.exit(1);
await new Promise(resolve=>setTimeout(resolve,4200));
const bars=await bitgetGetKline('solana',sample.sol,'15m',10,env,{fetcher});
console.log('Kline',bars.state,Object.keys(bars.data??{}).slice(0,12),JSON.stringify(schema(rows(bars))),bars.candles.length);
if(batch.length!==3||bars.candles.length<2)process.exitCode=1;
