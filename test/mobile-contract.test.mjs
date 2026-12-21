import {readFileSync} from "node:fs";
import vm from "node:vm";
import {test} from "node:test";
import assert from "node:assert/strict";
import {readSnapshot} from "../src/client/snapshot.ts";

test("offline fallback never handles API, admin or signed launch URLs",async()=>{
 let handle;
 vm.runInNewContext(readFileSync("src/client/sw.js","utf8"),{URL,Response,fetch:async()=>{throw Error("offline")},self:{location:{origin:"https://example.org"},addEventListener:(_,fn)=>{handle=fn}}});
 const request=path=>{
  let response;
  handle({request:{url:"https://example.org"+path,method:"GET",mode:"navigate"},respondWith:r=>{response=r}});
  return response;
 };
 for(const path of ["/api/snapshot","/api/admin/session","/?view=admin","/?tgWebAppData=xyz"]) assert.equal(request(path),undefined);
 const response=await request("/");
 assert.match(await response.text(),/Live rankings are hidden/);
 assert.equal(response.headers.get("cache-control"),"no-store");
});
test("typed client drops expired public entries and excludes extra fields",async t=>{
 const now=Date.now(),row={network:"solana",mint:"A".repeat(44),name:"Test",rank:1,priceUsd:1,autonomousQualified:true,publicExpiresAt:now+60000};
 const body={version:"v10-snapshot",snapshotAt:new Date(now).toISOString(),publicTop10:[row,{...row,publicExpiresAt:now-1}],extra:1};
 t.mock.method(globalThis,"fetch",async url=>{assert.equal(url.pathname,"/api/v1/snapshot");return Response.json(body)});
 const result=await readSnapshot("https://example.org");
 assert.deepEqual(result.publicTop10,[row]);
 assert.equal(result.extra,undefined);
 body.snapshotAt=new Date(now-241000).toISOString();
 await assert.rejects(readSnapshot("https://example.org"));
 const schema=JSON.parse(readFileSync("src/client/snapshot.schema.json"));
 assert.equal(schema.properties.version.const,result.version);
});
