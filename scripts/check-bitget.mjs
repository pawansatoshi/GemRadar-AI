// Authenticated, read-only acceptance check. Emit counts and numeric limit
// headers only. No payloads, authorization headers or provider error bodies.
import assert from 'node:assert/strict';
import {collect} from '../src/bitget-scanner.mjs';
import {bitgetRequest} from '../src/provider-adapters.mjs';
const quota={};
async function fetcher(url,options){
  const result=await fetch(url,options);
  for(const [name,value] of result.headers){
    if(/^(?:x-)?rate-?limit-?(?:limit|remaining|reset)$|^retry-after$/i.test(name)&&/^\d+$/.test(value))quota[name]=Number(value);
  }
  console.log('HTTP',result.status,'limit headers',quota);
  return result;
}
const env={BITGET_WEB3_API_KEY:process.env.BITGET_WEB3_API_KEY,BITGET_WEB3_API_SECRET:process.env.BITGET_WEB3_API_SECRET};
const read=(path,body)=>bitgetRequest(path,body,env,{fetcher});
const found=await collect({},env,Date.now(),read);
assert.ok(found.rows?.length,'No authenticated historical-coins results');
await new Promise(resolve=>setTimeout(resolve,4100));
const checked=await collect({...found,next:0},env,Date.now(),read);
console.log('Coverage',checked.coverage,'networks with price',Array.from(new Set(checked.rows.filter(r=>r.points?.length).map(r=>r.chain))));
assert.ok(checked.coverage?.priced,'No matched prices');
assert.ok(checked.coverage.audited,'No matched security evidence');
if(!Object.keys(quota).length)console.log('Account quota unavailable in response headers');
