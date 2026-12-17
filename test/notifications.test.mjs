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
