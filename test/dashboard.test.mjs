import test from "node:test";import assert from "node:assert/strict";import {page} from "../src/dashboard.mjs";
test("production UI displays corrected evidence and explicit unknowns",()=>{for(const field of ["Top 10 owner addresses","Real curve reserves","Evidence coverage","Holder count","Insider / sniper / bundler"])assert.ok(page.includes(field)||field==="Holder count"&&page.includes("Holders (reconciled snapshot)"));assert.ok(page.includes("not safety score"));});
test("dashboard inline script parses",()=>{const script=page.match(/<script>([\s\S]*?)<\/script>/)[1];assert.doesNotThrow(()=>new Function(script));});
test("Recovered Netlify design tokens, responsive app shell, dossier and bilingual UI are present",()=>{
  for(const token of ["#f4f6f9","#0ea47a","#07090d","#3ee6b0","Manrope","JetBrains Mono","100dvh","env(safe-area-inset-bottom)"])assert.ok(page.includes(token),"missing token "+token);
  for(const el of ["rail-nav","inspector","more-sheet","Live Chain Heartbeat","Token Research Dossier","Browser Watchlist","Four-Pillar Gate Audit (30/30/40)","local to this browser"])assert.ok(page.toLowerCase().includes(el.toLowerCase()),"missing UI element "+el);
});
test("tiny USD prices format cleanly without scientific notation and V9 UI surfaces automated audit & daily SQL telemetry",()=>{
  const script=page.match(/<script>([\s\S]*?)<\/script>/)[1];
  const line=script.split("\n").find(l=>l.startsWith("const price="));
  assert.ok(line,"missing price formatter");
  const num=(x)=>typeof x==="number"&&Number.isFinite(x);
  const fn=new Function("num",line+" return price;")(num);
  assert.equal(fn(3.314e-11),"$0.00000000003314");
  assert.equal(fn(0.00000123456789),"$0.0000012346");
  assert.equal(fn(3.314e-11).includes("e-"),false);
  assert.ok(page.includes("PAWANSATOSHI · V9 · READ-ONLY"));
  assert.ok(page.includes("Daily SQL rows written"));
  assert.ok(page.includes("Automated Multi-Provider Review"));
});


