import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {Radar} from "../src/worker.mjs";
import {allowed,preferences,material,digest} from "../src/notifications.mjs";
const noon=Date.parse("2026-12-17T12:00Z");
function setup(){
 const db=new DatabaseSync(":memory:");
 const sql={exec(q,...args){
  const statement=db.prepare(q);
  return statement.columns().length?statement.all(...args):{rowsWritten:statement.run(...args).changes};
 }};
 return new Radar({storage:{sql}},{TELEGRAM_BOT_TOKEN:"mock",TELEGRAM_CHAT_ID:"1"});
}
test("owner chain, type and cross-midnight quiet preferences",()=>{
 let s={alerts:true};
 for(const cmd of ["quiet 22 7","chains bsc","types risk","digest on"])s=preferences(s,cmd.split(" "));
 assert.equal(allowed(s,"bsc","risk",noon),true);
 assert.equal(allowed(s,"bsc","risk",noon-11*3600000),false);
 assert.equal(allowed(s,"ethereum","risk",noon),false);
 assert.equal(allowed(s,"bsc","entry",noon),false);
 const lines=material(s,{entered:[],removed:[],moved:[]},[{key:"bsc:token",reason:"drop"}],noon);
 assert.equal(lines.length,1);
 assert.match(digest(s,{summary:{bsc:{freshMarket:1,tracked:3}},views:{bsc:{live:[]}}},[],{horizons:[]},{chains:{},state:"degraded",changedAt:"unknown"},noon),/1\/3 fresh/);
});
test("SQLite Worker survives restart, suppresses ambiguous duplicates and honors 429",async t=>{
 const radar=setup();let n=0;
 t.mock.method(globalThis,"fetch",async()=>{if(++n===1)throw Error("timeout");return Response.json({ok:false,parameters:{retry_after:120}},{status:429});});
 assert.equal(await radar.sendReport("a","digest","example"),"unknown");
 const restarted=new Radar(radar.ctx,radar.env);
 await restarted.sendReport("a","digest","example");
 assert.equal(n,1);
 assert.equal(await restarted.sendReport("b","digest","example"),"rejected");
 await restarted.sendReport("c","digest","example");
 assert.equal(n,2);
 assert.equal(new Radar(radar.ctx,radar.env).telegramReady(),false);
});
test("empty Worker API returns strict, serializable abstentions for all chains",async()=>{
 const radar=setup();
 const response=await radar.fetch(new Request("https://internal/state"));
 const body=await response.json();
 for(const c of ["all","solana","bsc","ethereum"])assert.deepEqual(body.top10.views[c].live,[]);
});
test("aggregate fallback survives restart without advancing exact freshness or consuming a second turn",async()=>{
 const radar=setup(),now=Date.now(),old=new Date(now-600000).toISOString(),mint="A".repeat(44);
 const market={pairAddress:"B".repeat(44),checkedAt:old,source:"DEX Screener",priceUsd:1,liquidityUsd:5000};
 radar.ingestCompetitive([{network:"solana",mint,observedAt:old,market}],now);
 radar.put("provider_cooldown_api.dexscreener.com",{retryAt:now+90000});
 radar.providerJSON=async()=>({ok:true,at:new Date(now).toISOString(),data:[{id:mint,updatedAt:new Date(now).toISOString(),usdPrice:2,liquidity:5000}]});
 await radar.refreshCompetitive(now);
 const restarted=new Radar(radar.ctx,radar.env);
 const row=JSON.parse([...restarted.sql.exec("SELECT payload FROM competitive_candidates")][0].payload);
 assert.equal(row.aggregateObservation.priceUsd,2);
 assert.equal(row.market.checkedAt,old);
 assert.equal(restarted.top10().views.all.live.length,0);
 assert.equal(restarted.get("evidence_task").next,1);
 restarted.providerJSON=async()=>assert.fail("duplicate dispatch");
 await restarted.refreshCompetitive(now+1000);
});
test("one concurrent fetch per URL and no dispatch after exhausting the cycle",async t=>{
 const radar=setup(),url="https://api.dexscreener.com/tokens/v1/solana/"+"A".repeat(44);
 radar.cycle={remaining:1,deadline:Date.now()+5000};
 const mock=t.mock.method(globalThis,"fetch",async()=>Response.json([]));
 const [one,two]=await Promise.all([1,2].map(()=>radar.providerJSON("competitive-solana",url,Array.isArray)));
 assert.equal(one.ok,true);assert.equal(two.at,one.at);
 assert.equal((await radar.providerJSON("jupiter-competitive","https://api.jup.ag/tokens/v2/search?query=A",Array.isArray)).reason,"cycle limit");
 assert.equal(mock.mock.callCount(),1);
});
