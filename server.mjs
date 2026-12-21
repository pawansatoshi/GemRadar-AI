import { createServer } from "node:http";
import { statSync, readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import worker, { Radar } from "./src/worker.mjs";

const WEB_ROOT=path.resolve("web");
const WEB_ASSETS=new Map(["index.html","audit.html","assets/app.js","assets/app.css","assets/base.css","assets/audit.css","owner/index.html","owner/owner.js"].map(f=>["/"+f,f]));
WEB_ASSETS.set("/","index.html");
WEB_ASSETS.set("/audit","audit.html");
WEB_ASSETS.set("/owner/","owner/index.html");
WEB_ASSETS.set("/owner","owner/index.html");
const BRAND_ROOT = path.resolve("brand-assets");
const CLIENT_ROOT = path.resolve("src/client");
const CLIENT_ASSET_MAP = new Map([
  ["/sw.js", "sw.js"],
  ["/privacy.html", "privacy.html"],
  ["/snapshot.schema.json", "snapshot.schema.json"],
]);
const ROOT_ASSET_MAP = new Map([
  ["/favicon.ico", "favicon.ico"],
  ["/favicon.svg", "favicon.svg"],
  ["/favicon-16x16.png", "favicon-16x16.png"],
  ["/favicon-32x32.png", "favicon-32x32.png"],
  ["/apple-touch-icon.png", "apple-touch-icon.png"],
  ["/og-image.png", "og-image.png"],
  ["/og-image.webp", "og-image.webp"],
  ["/manifest.webmanifest", "manifest.webmanifest"],
]);
const MIME_TYPES = {
  ".css":"text/css;charset=utf-8",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml;charset=utf-8",
  ".ico": "image/x-icon",
  ".zip": "application/zip",
  ".md": "text/markdown;charset=utf-8",
  ".js": "application/javascript;charset=utf-8",
  ".html": "text/html;charset=utf-8",
  ".json": "application/json;charset=utf-8",
  ".webmanifest": "application/manifest+json;charset=utf-8",
};
function serveBrandAsset(url, isHead, res) {
  let root = BRAND_ROOT;
  let rel = null;
  if(WEB_ASSETS.has(url.pathname)||url.pathname.startsWith("/token/")){
    root=WEB_ROOT;
    rel=WEB_ASSETS.get(url.pathname)??"index.html";
  } else if (CLIENT_ASSET_MAP.has(url.pathname)) {
    root = CLIENT_ROOT;
    rel = CLIENT_ASSET_MAP.get(url.pathname);
  } else if (ROOT_ASSET_MAP.has(url.pathname)) {
    rel = ROOT_ASSET_MAP.get(url.pathname);
  } else if (url.pathname.startsWith("/brand/")) {
    try {
      rel = decodeURIComponent(url.pathname.slice("/brand/".length));
    } catch {
      res.writeHead(400, { "Content-Type": "text/plain;charset=utf-8" });
      res.end("Bad request");
      return true;
    }
  } else {
    return false;
  }
  if (!rel || rel.includes("..") || rel.includes("\\") || rel.startsWith("/") || rel.startsWith("_")) {
    res.writeHead(403, { "Content-Type": "text/plain;charset=utf-8" });
    res.end("Forbidden");
    return true;
  }
  const full = path.resolve(root, rel);
  if (!full.startsWith(root + path.sep) || !existsSync(full)) {
    res.writeHead(404, { "Content-Type": "text/plain;charset=utf-8" });
    res.end("Not found");
    return true;
  }
  let st;
  try {
    st = statSync(full);
    if (!st.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain;charset=utf-8" });
      res.end("Not found");
      return true;
    }
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain;charset=utf-8" });
    res.end("Not found");
    return true;
  }
  const ext = path.extname(full).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";
  const baseName = path.basename(full).replace(/[^A-Za-z0-9._-]/g, "_");
  const wantsDownload = url.searchParams.get("download") === "1" || ext === ".zip";
  const headers = {
    "Content-Type": contentType,
    "Content-Length": String(st.size),
    "Cache-Control": url.pathname === "/sw.js" ? "no-cache" : "public, max-age=3600",
    "X-Content-Type-Options": "nosniff",
  };
  if (wantsDownload) {
    headers["Content-Disposition"] = `attachment; filename="${baseName}"`;
  }
  res.writeHead(200, headers);
  if (isHead) {
    res.end();
    return true;
  }
  res.end(readFileSync(full));
  return true;
}

const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";
const PREVIEW_MODE = process.env.GEMRADAR_PREVIEW !== "false";
const DB_PATH = process.env.GEMRADAR_DB_PATH || "/tmp/gemradar.sqlite";

let db;
let activeDbPath = DB_PATH;
try {
  db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;");
} catch {
  activeDbPath = ":memory:";
  db = new DatabaseSync(":memory:");
}

const sql = {
  get databaseSize() {
    if (activeDbPath === ":memory:") return null;
    try {
      return statSync(activeDbPath).size;
    } catch {
      return null;
    }
  },
  exec(query, ...args) {
    if (args.length === 0 && /^\s*(CREATE|PRAGMA)\b/i.test(query)) {
      db.exec(query);
      return { rowsWritten: 0, *[Symbol.iterator]() {} };
    }
    const stmt = db.prepare(query);
    if (/^\s*SELECT\b/i.test(query)) {
      const rows = stmt.all(...args);
      return Object.assign(rows, { rowsRead: rows.length });
    }
    const result = stmt.run(...args);
    return { rowsWritten: Number(result.changes), *[Symbol.iterator]() {} };
  },
};

let alarmAt = null;
let alarmTimer = null;
let radar;

const storage = {
  sql,
  async getAlarm() {
    return PREVIEW_MODE ? null : alarmAt;
  },
  async setAlarm(timestampMs) {
    if (PREVIEW_MODE) return;
    if (alarmTimer) {
      clearTimeout(alarmTimer);
      alarmTimer = null;
    }
    alarmAt = timestampMs;
    const delay = Math.max(0, timestampMs - Date.now());
    alarmTimer = setTimeout(async () => {
      alarmAt = null;
      alarmTimer = null;
      try {
        await radar.alarm();
      } catch (err) {
        console.error("Radar alarm error:", err?.message ?? err);
      }
    }, delay);
  },
};

const env = {
  PREVIEW_MODE,
  HELIUS_API_KEY: PREVIEW_MODE ? "" : (process.env.HELIUS_API_KEY ?? ""),
  ALCHEMY_API_KEY: PREVIEW_MODE ? "" : (process.env.ALCHEMY_API_KEY ?? ""),
  BITGET_WEB3_API_KEY: PREVIEW_MODE ? "" : (process.env.BITGET_WEB3_API_KEY ?? ""),
  BITGET_WEB3_API_SECRET: PREVIEW_MODE ? "" : (process.env.BITGET_WEB3_API_SECRET ?? ""),
  GOPLUS_APP_KEY: PREVIEW_MODE ? "" : (process.env.GOPLUS_APP_KEY ?? ""),
  GOPLUS_APP_SECRET: PREVIEW_MODE ? "" : (process.env.GOPLUS_APP_SECRET ?? ""),
  TELEGRAM_BOT_TOKEN: PREVIEW_MODE ? "" : (process.env.TELEGRAM_BOT_TOKEN ?? ""),
  TELEGRAM_CHAT_ID: PREVIEW_MODE ? "" : (process.env.TELEGRAM_CHAT_ID ?? ""),
  ADMIN_API_TOKEN: PREVIEW_MODE ? "" : (process.env.ADMIN_API_TOKEN ?? ""),
  RADAR: {
    idFromName(name) {
      return name;
    },
    get() {
      return {
        fetch(url, init) {
          return radar.fetch(new Request(url, init));
        },
      };
    },
  },
};

radar = new Radar({ storage }, env);

const server = createServer(async (req, res) => {
  try {
    const origin = `http://${req.headers.host || `${HOST}:${PORT}`}`;
    const url = new URL(req.url || "/", origin);
    const isHead = req.method === "HEAD";
    const method = isHead ? "GET" : req.method || "GET";
    if (method === "GET" && serveBrandAsset(url, isHead, res)) {
      return;
    }

    const headers = new Headers();
    for (const [key, value] of Object.entries(req.headers)) {
      if (typeof value === "string") headers.set(key, value);
      else if (Array.isArray(value)) headers.set(key, value.join(", "));
    }

    let reqBody;
    if (method !== "GET") {
      const chunks = [];
      let total = 0;
      for await (const chunk of req) {
        total += chunk.length;
        if (total > 4 * 1024 * 1024) break;
        chunks.push(chunk);
      }
      if (chunks.length) reqBody = Buffer.concat(chunks);
    }

    let forwardHref = url.href;
    if (url.pathname === "/api/v1/snapshot") {
      const mapped = new URL(url.href);
      mapped.pathname = "/api/snapshot";
      forwardHref = mapped.href;
    } else if (/^\/token\/(solana|bsc|ethereum)\/[a-zA-Z0-9]+$/.test(url.pathname)) {
      const mapped = new URL(url.href);
      mapped.pathname = "/";
      forwardHref = mapped.href;
    }
    const webRequest = new Request(forwardHref, reqBody ? { method, headers, body: reqBody } : { method, headers });
    const webResponse = await worker.fetch(webRequest, env);

    const outHeaders = {};
    webResponse.headers.forEach((value, key) => {
      outHeaders[key] = value;
    });

    res.writeHead(webResponse.status, outHeaders);
    if (isHead) {
      res.end();
      return;
    }
    const body = Buffer.from(await webResponse.arrayBuffer());
    res.end(body);
  } catch (err) {
    res.writeHead(500, { "Content-Type": "text/plain;charset=utf-8" });
    res.end("Internal server error");
    console.error("HTTP handler error:", err?.message ?? err);
  }
});

let cronTimer = null;

function runTick() {
  if (PREVIEW_MODE) return;
  worker.scheduled(null, env, {}).catch((err) => {
    console.error("Scheduled tick error:", err?.message ?? err);
  });
}

server.listen(PORT, HOST, () => {
  console.log(
    `GemRadar AI listening on http://${HOST}:${PORT}` +
      (PREVIEW_MODE ? " (preview mode: scheduled jobs & Telegram delivery disabled)" : "")
  );
  if (!PREVIEW_MODE) {
    runTick();
    cronTimer = setInterval(runTick, 60_000);
  }
});

function shutdown() {
  if (cronTimer) clearInterval(cronTimer);
  if (alarmTimer) clearTimeout(alarmTimer);
  server.close(() => {
    try {
      db.close();
    } catch {}
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
