// Isolated MarketCollector Durable Object & HMAC-signed internal delta protocol.
// Separates network-bound market polling from the core `solana` Durable Object so
// collector scans never block Telegram webhooks or public snapshot serving.
// Controlled by MARKET_SPLIT = "off" | "shadow" | "on" (default "off").
import { bitgetMultiChainBatch } from "./provider-adapters.mjs";

const MAX_SKEW_MS = 120_000;
const textEnc = new TextEncoder();

async function hmacHex(secret, message) {
  const key = await crypto.subtle.importKey(
    "raw",
    textEnc.encode(String(secret)),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, textEnc.encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function constantTimeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function signInternalDelta(secret, payload, now = Date.now()) {
  if (!secret || typeof secret !== "string") throw new Error("Internal signing secret missing");
  const body = JSON.stringify(payload);
  const ts = String(now);
  const seq = String(Number.isSafeInteger(payload?.seq) ? payload.seq : 0);
  const sig = await hmacHex(secret, `${ts}.${seq}.${body}`);
  return {
    body,
    headers: {
      "Content-Type": "application/json",
      "X-GemRadar-Internal-Ts": ts,
      "X-GemRadar-Internal-Seq": seq,
      "X-GemRadar-Internal-Sig": sig,
    },
  };
}

export async function verifyInternalDelta(secret, headers, bodyText, { now = Date.now(), lastSeq = 0 } = {}) {
  if (!secret || typeof secret !== "string") return { ok: false, status: 401, reason: "internal-secret-unconfigured" };
  const ts = headers?.get?.("X-GemRadar-Internal-Ts") ?? "";
  const seqRaw = headers?.get?.("X-GemRadar-Internal-Seq") ?? "";
  const sig = headers?.get?.("X-GemRadar-Internal-Sig") ?? "";
  const tsNum = Number(ts);
  const seq = Number(seqRaw);
  if (!ts || !Number.isFinite(tsNum) || Math.abs(now - tsNum) > MAX_SKEW_MS) {
    return { ok: false, status: 401, reason: "expired-or-invalid-timestamp" };
  }
  if (!Number.isSafeInteger(seq) || seq < 0) {
    return { ok: false, status: 400, reason: "invalid-seq" };
  }
  const expected = await hmacHex(secret, `${ts}.${seqRaw}.${bodyText}`);
  if (!constantTimeEqual(sig, expected)) {
    return { ok: false, status: 401, reason: "invalid-signature" };
  }
  let payload;
  try {
    payload = JSON.parse(bodyText);
  } catch {
    return { ok: false, status: 400, reason: "invalid-json" };
  }
  if (seq <= lastSeq) {
    return { ok: true, status: 200, duplicate: true, seq, payload, reason: "stale-or-duplicate-seq" };
  }
  return { ok: true, status: 200, duplicate: false, seq, payload };
}

export class MarketCollector {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.sql = ctx.storage.sql;
    this.sql.exec("CREATE TABLE IF NOT EXISTS collector_state(k TEXT PRIMARY KEY, v TEXT NOT NULL)");
  }
  getState(k) {
    const row = [...this.sql.exec("SELECT v FROM collector_state WHERE k=?", k)][0];
    return row ? JSON.parse(row.v) : null;
  }
  setState(k, v) {
    this.sql.exec(
      "INSERT INTO collector_state(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v",
      k,
      JSON.stringify(v)
    );
  }
  async collect(entries = [], now = Date.now()) {
    const mode = String(this.env?.MARKET_SPLIT ?? "off").toLowerCase();
    if (this.env?.PREVIEW_MODE || mode !== "on") {
      return { ok: false, state: "disabled", mode, marks: [] };
    }
    const clean = (Array.isArray(entries) ? entries : []).filter((e) => e?.mint && e?.chain).slice(0, 100);
    if (!clean.length) return { ok: true, state: "empty", mode, marks: [] };
    const res = await bitgetMultiChainBatch(clean, this.env, { now });
    const prevSeq = this.getState("seq") ?? 0;
    const seq = prevSeq + 1;
    this.setState("seq", seq);
    const delta = {
      seq,
      mode,
      at: new Date(now).toISOString(),
      source: "market-collector-do",
      requestedCount: res.requestedCount ?? clean.length,
      returnedCount: res.returnedCount ?? 0,
      pricedCount: res.pricedCount ?? 0,
      schemaSample: res.schemaSample ?? null,
      marks: (res.items ?? [])
        .filter((x) => x?.liveMarket?.priceUsd > 0)
        .map((x) => ({
          network: x.network,
          mint: x.mint,
          liveMarket: x.liveMarket,
          ...(x.name ? { name: x.name } : {}),
          ...(x.symbol ? { symbol: x.symbol } : {}),
          ...(x.top10HolderPct != null ? { top10OwnerPct: x.top10HolderPct } : {}),
          ...(x.devHolderPct != null ? { devHolderPct: x.devHolderPct } : {}),
        })),
    };
    this.setState("last_delta_meta", { seq, at: delta.at, ok: Boolean(res.ok), pricedCount: delta.pricedCount, mode });
    // Only push live deltas to core when mode === "on"; "shadow" records locally without mutating core state.
    if (mode === "on" && this.env?.RADAR && this.env?.INTERNAL_DELTA_SECRET) {
      const signed = await signInternalDelta(this.env.INTERNAL_DELTA_SECRET, delta, now);
      await this.env.RADAR.get(this.env.RADAR.idFromName("solana")).fetch("https://internal/collector-delta", {
        method: "POST",
        headers: signed.headers,
        body: signed.body,
      });
    }
    return { ok: Boolean(res.ok), state: res.state ?? "ok", mode, seq, pricedCount: delta.pricedCount, marks: delta.marks };
  }
  async mirror(request) {
    // Consume the existing adapter output. This verifies transport, not independent provider parity.
    if(this.env.PREVIEW_MODE || this.env.MARKET_SPLIT!=="shadow" || !this.env.INTERNAL_DELTA_SECRET)
      return new Response(null,{status:403});
    const {items=[]}=await request.json();
    const now=Date.now();
    const marks=items.slice(0,100).filter(x=>x.liveMarket?.priceUsd>0)
      .map(x=>({network:x.network??x.chain,mint:x.mint,liveMarket:{
        priceUsd:x.liveMarket.priceUsd,checkedAt:x.liveMarket.checkedAt
      }}));
    const seq=(this.getState("seq")??0)+1;
    this.setState("seq",seq);
    const signed=await signInternalDelta(this.env.INTERNAL_DELTA_SECRET,{mode:"shadow",seq,marks},now);
    const response=await this.env.RADAR.get(this.env.RADAR.idFromName("solana")).fetch(
      "https://internal/collector-delta",{method:"POST",headers:signed.headers,body:signed.body});
    const ack=await response.json();
    const meta={mode:"shadow",seq,at:new Date(now).toISOString(),count:marks.length,
      bytes:textEnc.encode(signed.body).length,elapsedMs:Date.now()-now,
      delivered:response.ok&&ack.shadow===true&&ack.seq===seq&&ack.count===marks.length&&!ack.duplicate};
    if(seq===this.getState("seq"))this.setState("last_delta_meta",meta);
    return Response.json(meta);
  }
  async fetch(request) {
    const path = new URL(request.url).pathname;
    if(path==="/mirror"&&request.method==="POST")return this.mirror(request);
    if (path === "/status" && request.method === "GET") {
      return Response.json({
        mode: String(this.env?.MARKET_SPLIT ?? "off").toLowerCase(),
        seq: this.getState("seq") ?? 0,
        lastDelta: this.getState("last_delta_meta"),
      });
    }
    return new Response("Not found", { status: 404 });
  }
}
