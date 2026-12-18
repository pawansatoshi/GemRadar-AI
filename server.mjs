import { createServer } from "node:http";
import { statSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import worker, { Radar } from "./src/worker.mjs";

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

    const webRequest = new Request(url.href, reqBody ? { method, headers, body: reqBody } : { method, headers });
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
