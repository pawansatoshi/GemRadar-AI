import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { page } from "../src/dashboard.mjs";
import { rankingReport } from "../src/professional-report.mjs";

const workerSrc = readFileSync("src/worker.mjs", "utf8");
const manifest = JSON.parse(readFileSync("brand-assets/manifest.webmanifest", "utf8"));
const swSrc = readFileSync("src/client/sw.js", "utf8");
const buildSrc = readFileSync("scripts/build-dashboard.mjs", "utf8");
const serverSrc = readFileSync("server.mjs", "utf8");
const vercelCfg = JSON.parse(readFileSync("vercel.json", "utf8"));

test("scheduler uses durable split clocks with a bounded watchdog and finalized scan recovery", () => {
  assert.match(workerSrc, /createClocks\(alarmStart,this\.get\("clocks_v1"\),\{stagger:priorityEnabled\}\)/);
  assert.match(workerSrc, /isDue\(clocks,"market",Date\.now\(\)\)/);
  assert.match(workerSrc, /advanceClock\(clocks,"market",Date\.now\(\),CLOCK_POLICY\.marketMs\)/);
  assert.match(workerSrc, /nextDelay\(clocks,end,\{min:5000,max:300000\}\)/);
  assert.doesNotMatch(workerSrc, /priorityDelay\(this\.infra,end,remaining,alarmStart\)/);
  assert.match(workerSrc, /commitFinalizedScan\(this,chain,result\)/);
  assert.match(workerSrc, /scheduledDueMs:end\+delayMs/);
});

test("dashboard integrates Netlify published tokens, Manrope/JetBrains Mono, zero demo data, and valid script syntax", () => {
  assert.match(page, /--bg:#07090d/);
  assert.match(page, /--surface:#10151d/);
  assert.match(page, /--accent:#3ee6b0/);
  assert.match(page, /--accent:#0ea47a/);
  assert.match(page, /JetBrains Mono/);
  assert.match(page, /Manrope/);
  assert.doesNotMatch(page, /GEMRADAR_DEMO/);
  assert.doesNotMatch(page, /\/assets\/data\.js/);
  const scriptMatch = page.match(/<script>([\s\S]*)<\/script>\s*<\/body>/);
  assert.ok(scriptMatch, "dashboard inline script must be present");
  assert.doesNotThrow(() => new Function(scriptMatch[1]));
});

test("Option B wording is aligned across dashboard and Telegram reports", () => {
  assert.match(page, /Public Top 10 contains autonomous research-qualified opportunities \(no manual project review required\)/);
  assert.match(page, /Elite Gems additionally require independent project review/);
  assert.match(page, /PUBLIC TOP 10 · autonomous research-qualified/);
  assert.match(page, /ELITE GEMS · independently reviewed/);

  const emptyReport = rankingReport(
    {
      allCandidates: [],
      intelligence: { reviewCount: 0, automatedReviewCount: 5 },
      views: {},
    },
    { view: "all", mode: "live", rows: [] }
  );
  assert.match(emptyReport, /Public Top 10 is autonomous research-qualified/);
  assert.match(emptyReport, /Elite Gems additionally require independent review/);
  assert.doesNotMatch(emptyReport, /Strict ranking requires manual review/);
});

test("GRADAR Earn is roadmap-only and Bitget attribution disclaims partnership", () => {
  assert.match(page, /GRADAR Earn — Coming Soon/);
  assert.match(page, /No mining, staking, payouts, points ledger, or token conversion is live/);
  assert.match(page, /Bitget Web3/);
  assert.match(page, /no partnership or endorsement is implied/);
  assert.match(page, /<a href="\?view=brand">Media Kit<\/a>/);
});

test("PWA manifest, service worker, build script, server, and vercel headers are safe and complete", () => {
  assert.equal(manifest.id, "/");
  assert.equal(manifest.scope, "/");
  assert.ok(manifest.short_name.length <= 12, "short_name must fit home screen labels");
  for (const icon of manifest.icons) {
    assert.notEqual(icon.purpose, "any maskable", "unpadded icons must not declare maskable");
  }
  assert.match(swSrc, /Never intercept API requests/);
  assert.match(swSrc, /url\.pathname!=="\/"\|\|url\.search/);
  assert.match(swSrc, /Live rankings are hidden/);
  assert.match(buildSrc, /src\/client\//);
  assert.match(buildSrc, /nonBlockingShell/);
  assert.match(buildSrc, /"sw\.js"/);
  assert.match(serverSrc, /CLIENT_ROOT = path\.resolve\("src\/client"\)/);
  assert.match(serverSrc, /\["\/sw\.js", "sw\.js"\]/);
  assert.match(serverSrc, /\/api\/v1\/snapshot/);
  assert.match(page, /href="\/privacy\.html"/);
  assert.match(page, /\/token\\\/\(solana\|bsc\|ethereum\)/);
  assert.match(page, /data\?\.snapshotOnly/);
  const apiWildIdx = vercelCfg.headers.findIndex((h) => h.source === "/api/(.*)");
  const snapIdx = vercelCfg.headers.findIndex((h) => h.source === "/api/snapshot");
  const snapV1Idx = vercelCfg.headers.findIndex((h) => h.source === "/api/v1/snapshot");
  assert.ok(snapIdx > apiWildIdx && snapV1Idx > apiWildIdx, "snapshot Cache-Control must follow /api/(.*) so no-store does not override it");
  assert.ok(vercelCfg.rewrites.some((r) => r.source === "/api/v1/snapshot"));
  assert.ok(vercelCfg.rewrites.some((r) => r.source === "/token/:chain/:mint"));
  const swHeader = vercelCfg.headers.find((h) => h.source === "/sw.js");
  assert.ok(swHeader, "vercel.json must configure /sw.js headers");
  assert.equal(
    swHeader.headers.find((h) => h.key === "Cache-Control")?.value,
    "no-cache"
  );
});
