import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { page } from "../src/dashboard.mjs";
import { nonBlockingShell, blockingThirdParty, assertNonBlocking, loopingFallbacks } from "../src/dashboard-shell.mjs";
const FONT = /href="(https:\/\/fonts\.googleapis\.com\/[^"]+)"/.exec(page)?.[1];
function runLoader(html, { hash = "", proxy = false } = {}) {
  const m = /<script>(\(function\(\)\{[\s\S]*?\}\)\(\);)<\/script>/.exec(html);
  assert.ok(m, "loader script present");
  const writes = [], appended = [], listeners = {};
  const sandbox = { location: { hash, search: "" }, window: proxy ? { TelegramWebviewProxy: {} } : {}, document: { write: (s) => writes.push(s), createElement: () => ({}), head: { appendChild: (x) => appended.push(x) } }, addEventListener: (t, f) => { listeners[t] = f; }, setTimeout: (f) => f() };
  vm.runInNewContext(m[1], sandbox);
  return { writes, appended, listeners };
}
test("the dashboard source keeps the Telegram SDK URL (existing provider-adapters assertion) and has a font stylesheet to defer", () => {
  assert.ok(page.includes("https://telegram.org/js/telegram-web-app.js"));
  assert.ok(FONT, "font stylesheet href found in source");
});
test("shell removes every load-blocking third-party resource from <head> and is idempotent", () => {
  const out = nonBlockingShell(page);
  assert.deepEqual(blockingThirdParty(out), []);
  assert.equal(assertNonBlocking(out), out);
  assert.equal(nonBlockingShell(out), out);
  assert.ok(!/rel="preconnect"[^>]*fonts\./.test(out));
  assert.throws(() => assertNonBlocking("<head><script src=\"https://telegram.org/js/telegram-web-app.js\"></script></head>"), /load-blocking third-party/);
});
test("shell leaves the rest of the document untouched", () => {
  const out = nonBlockingShell(page), strip = (s) => s.replace(/<script>\(function\(\)\{[\s\S]*?\}\)\(\);<\/script>\s*/, "");
  const orig = page.replace(/<link\b[^>]*fonts\.[^>]*>\s*/gi, "").replace(/<script\b[^>]*telegram-web-app\.js"[^>]*><\/script>\s*/i, "").replace(/onerror="this\.src=/g, 'onerror="this.onerror=null;this.src=');
  assert.equal(strip(out), orig);
});
test("outside Telegram the SDK is not requested and fonts load only after the window load event", () => {
  const out = nonBlockingShell(page), r = runLoader(out);
  assert.deepEqual(r.writes, []);
  assert.deepEqual(r.appended, []);
  assert.equal(typeof r.listeners.load, "function");
  r.listeners.load();
  assert.equal(r.appended.length, 1); assert.equal(r.appended[0].rel, "stylesheet"); assert.equal(r.appended[0].href, FONT);
});
test("Telegram Mini App launches still load the SDK synchronously (hash launch params or webview proxy)", () => {
  const out = nonBlockingShell(page);
  for (const opts of [{ hash: "#tgWebAppData=abc&tgWebAppVersion=8.0" }, { hash: "#tgWebAppPlatform=ios" }, { proxy: true }]) {
    const r = runLoader(out, opts);
    assert.equal(r.writes.length, 1, JSON.stringify(opts));
    assert.match(r.writes[0], /^<script src="https:\/\/telegram\.org\/js\/telegram-web-app\.js"><\/script>$/);
  }
  assert.equal(runLoader(out, { hash: "#section" }).writes.length, 0);
});
test("pages without those tags pass through unchanged", () => {
  const plain = "<!doctype html><html><head><title>x</title></head><body></body></html>";
  assert.equal(nonBlockingShell(plain), plain);
  assert.deepEqual(blockingThirdParty(plain + "<script src=\"https://x.test/a.js\"></script>"), []);
  assert.deepEqual(blockingThirdParty("<head><style>@import url(https://x.test/a.css);</style></head>").map((x) => x.tag), ["@import"]);
});
test("image onerror fallbacks are single-shot so a failing fallback cannot loop and hold the load event open", () => {
  const out = nonBlockingShell(page);
  assert.deepEqual(loopingFallbacks(out), []);
  assert.ok(!/onerror="this\.src=/.test(out));
  assert.equal((out.match(/onerror="this\.onerror=null;this\.src=/g) ?? []).length, (page.match(/onerror="this\.src=/g) ?? []).length);
  assert.throws(() => assertNonBlocking(out + "<img onerror=\"this.src='/x.svg'\">"), /loop forever/);
  assert.equal(nonBlockingShell(out), out);
});

test("dynamic brand fallbacks stop after a missing secondary asset", () => {
  const handlers = [...page.matchAll(/(\w+)\.onerror=\(\)=>\{([^}]+)\}/g)];
  assert.ok(handlers.length >= 3);
  for (const [, name, body] of handlers) {
    let attempts = 0;
    const image = { set src(value) {
      assert.ok(value);
      attempts++;
      assert.equal(this.onerror, null, name + " must detach before retrying");
    }};
    image.onerror = new Function(name, "tokenArtMode", "file", body).bind(null, image, "ticker", "missing.png");
    image.onerror();
    image.onerror?.();
    assert.equal(attempts, 1);
  }
});
