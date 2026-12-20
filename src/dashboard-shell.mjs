// Production shell for the dashboard HTML. Root cause of the CI "page.goto: Timeout 30000ms exceeded (waiting for load)":
// the <head> of src/dashboard.mjs loads two THIRD-PARTY resources that block the page's `load` event and first render:
//   1. <script src="https://telegram.org/js/telegram-web-app.js">  (parser-blocking, only useful inside a Telegram Mini App)
//   2. <link rel="stylesheet" href="https://fonts.googleapis.com/...">  (render-blocking, cosmetic)
// If either host is slow, filtered or unreachable (CI egress, regions where telegram.org / Google Fonts are blocked), the dashboard does not
// finish loading for ~30 s or more. This is a real user-facing defect, not a test problem.
// Fix: the third-party scripts must never gate load.
//   - Telegram SDK: injected synchronously ONLY for Mini App launches (launch params in the URL hash, or Telegram's webview proxy), exactly as
//     before for those users; skipped everywhere else (the page already supports `window.Telegram` being absent).
//   - Google Fonts: requested after the window `load` event (font-display=swap is already in the URL; the CSS has system-font fallbacks).
// dashboard.mjs stays the source of truth and is not edited; build-dashboard.mjs and the browser verifier both go through this function so what is
// tested is what is deployed. Known trade-off: Chrome's document.write intervention can skip the SDK on 2G connections inside a Mini App.
const PRECONNECT = /<link\b[^>]*\brel="preconnect"[^>]*\bhref="https:\/\/fonts\.(?:googleapis|gstatic)\.com\/?"[^>]*>\s*/gi;
const FONT_STYLESHEET = /<link\b[^>]*\bhref="(https:\/\/fonts\.googleapis\.com\/[^"]*)"[^>]*\brel="stylesheet"[^>]*>\s*/i;
const TELEGRAM_SCRIPT = /<script\b[^>]*\bsrc="https:\/\/telegram\.org\/js\/telegram-web-app\.js"[^>]*><\/script>\s*/i;
function loader(fontHref, telegram) {
  return "<script>(function(){"
    + (telegram ? "var q=location.hash+location.search;if(/tgWebApp(Data|Version|Platform|ThemeParams)=/.test(q)||window.TelegramWebviewProxy)document.write('<script src=\"https://telegram.org/js/telegram-web-app.js\"><\\/script>');" : "")
    + (fontHref ? "addEventListener(\"load\",function(){setTimeout(function(){var l=document.createElement(\"link\");l.rel=\"stylesheet\";l.href=" + JSON.stringify(fontHref) + ";document.head.appendChild(l)},0)});" : "")
    + "})();</script>\n";
}
export function nonBlockingShell(html) {
  let out = String(html), fontHref = null;
  out = out.replace(PRECONNECT, "");
  out = out.replace(FONT_STYLESHEET, (_m, href) => { fontHref = href; return ""; });
  const telegram = TELEGRAM_SCRIPT.test(out);
  if (!telegram && !fontHref) return out;
  const block = loader(fontHref, telegram);
  if (telegram) return out.replace(TELEGRAM_SCRIPT, () => block);
  return out.replace(/<\/head>/i, () => block + "</head>");
}
// Fail-closed guard: returns the third-party resources in <head> that would delay load/first render.
export function blockingThirdParty(html) {
  const text = String(html), end = text.search(/<\/head>/i), head = end < 0 ? text : text.slice(0, end), found = [];
  const external = (u) => /^(?:https?:)?\/\//i.test(String(u ?? "").trim());
  for (const m of head.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const src = /\bsrc\s*=\s*["']?([^"'\s>]+)/i.exec(m[1])?.[1];
    if (src && external(src)) found.push({ tag: "script", url: src });
  }
  for (const m of head.matchAll(/<link\b[^>]*>/gi)) {
    const rel = (/\brel\s*=\s*"([^"]*)"/i.exec(m[0])?.[1] ?? "").toLowerCase().split(/\s+/), href = /\bhref\s*=\s*"([^"]*)"/i.exec(m[0])?.[1];
    if (external(href) && rel.some((r) => ["stylesheet", "preload", "modulepreload"].includes(r))) found.push({ tag: "link", url: href });
  }
  for (const m of head.matchAll(/@import\s+(?:url\()?["']?([^"')\s;]+)/gi)) if (external(m[1])) found.push({ tag: "@import", url: m[1] });
  return found;
}
export function assertNonBlocking(html) {
  const found = blockingThirdParty(html);
  if (found.length) throw new Error("Dashboard <head> has load-blocking third-party resources: " + found.map((x) => x.tag + " " + x.url).join(", "));
  return html;
}
