import test from "node:test";
import assert from "node:assert/strict";
import {jupiterRefresh} from "../src/jupiter-discovery.mjs";
const now=Date.parse("2026-12-16T12:00:00Z"),at=new Date(now-20000).toISOString(),mint="A".repeat(44),pool="B".repeat(44),e={network:"solana",mint,authorities:{mintRevoked:false},sellability:{state:"blocked"}};
const token={id:mint,updatedAt:at,usdPrice:.01,liquidity:10000,firstPool:{id:pool}};
test("Jupiter refresh preserves exact acquisition time and adverse risk evidence",()=>{const r=jupiterRefresh(e,[token],now);assert.equal(r.liveMarket.checkedAt,at);assert.match(r.liveMarket.source,/aggregate liquidity/);assert.equal(r.authorities.mintRevoked,false);assert.equal(r.sellability.state,"blocked");});
test("reject missing liquidity, stale or mismatched mint, and EVM records",()=>{assert.equal(jupiterRefresh(e,[{...token,liquidity:null}],now),null);assert.equal(jupiterRefresh(e,[{...token,updatedAt:new Date(now-300000).toISOString()}],now),null);assert.equal(jupiterRefresh(e,[{...token,id:pool}],now),null);assert.equal(jupiterRefresh({...e,network:"bsc"},[token],now),null);});
