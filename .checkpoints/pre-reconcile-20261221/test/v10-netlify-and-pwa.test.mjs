import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { page } from "../src/dashboard.mjs";
import { rankingReport } from "../src/professional-report.mjs";

const workerSrc = readFileSync("src/worker.mjs", "utf8");
const manifest = JSON.parse(readFileSync("brand-assets/manifest.webmanifest", "utf8"));
const swSrc = readFileSync("brand-assets/sw.js", "utf8");
const buildSrc = readFileSync("scripts/build-dashboard.mjs", "utf8");
const serverSrc = readFileSync("server.mjs", "utf8");
const vercelCfg = JSON.parse(readFileSync("vercel.json", "utf8"));

test("scheduler decouples priority market refresh and anchors alarm due baseline", () => {
  assert.match(workerSrc, /priority_market_due_at/);
  assert.match(workerSrc, /this\.put\("paced_step_cursor",\(cursor\+1\)%4\)/);
  assert.match(workerSrc, /priorScheduled!=null\?priorScheduled\+delayMs:alarmStart\+delayMs/);
  assert.match(workerSrc, /scheduledDueMs:nextDue/);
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
  assert.match(swSrc, /url\.pathname\.startsWith\("\/api\/"\)/);
  assert.match(swSrc, /url\.pathname === "\/health"/);
  assert.match(swSrc, /url\.pathname === "\/sw\.js"/);
  assert.match(buildSrc, /"sw\.js"/);
  assert.match(serverSrc, /\["\/sw\.js", "sw\.js"\]/);
  assert.match(serverSrc, /application\/javascript;charset=utf-8/);
  const swHeader = vercelCfg.headers.find((h) => h.source === "/sw.js");
  assert.ok(swHeader, "vercel.json must configure /sw.js headers");
  assert.equal(
    swHeader.headers.find((h) => h.key === "Cache-Control")?.value,
    "no-cache"
  );
});
