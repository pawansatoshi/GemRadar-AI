// Functional authenticated provider adapters (Alchemy, Bitget Web3, GoPlus, Helius)
// plus Telegram Mini App initData verification. Compatible with Cloudflare Workers and Node 22.
// Never logs, stores, or leaks API keys or secrets.
import { boundedJSON, errorCode, retryDelay, providerStatusCategory } from "./public-provider.mjs";

const USER_AGENT = "GemRadar-AI/9.0 (+https://gemradar-ai.vercel.app)";
const enc = new TextEncoder();
const toHex = (bytes) => Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
const toBase64 = (bytes) => {
  const arr = new Uint8Array(bytes);
  if (typeof Buffer !== "undefined") return Buffer.from(arr).toString("base64");
  let s = "";
  for (const b of arr) s += String.fromCharCode(b);
  return btoa(s);
};
const timingSafeEqualHex = (a, b) => {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
};

const BITGET_CHAINS = Object.freeze({ solana: "sol", bsc: "bnb", ethereum: "eth", base: "base" });
const GOPLUS_EVM_CHAINS = Object.freeze({ ethereum: "1", bsc: "56" });
const ALCHEMY_HOSTS = Object.freeze({
  ethereum: "eth-mainnet.g.alchemy.com",
  bsc: "bnb-mainnet.g.alchemy.com",
  solana: "solana-mainnet.g.alchemy.com",
});
const ALCHEMY_CHAIN_IDS = Object.freeze({ ethereum: 1, bsc: 56 });

export function isTxVersionError(errPayload) {
  const msg = String(errPayload?.message ?? "");
  return Number(errPayload?.code) === -32015 || /Transaction version\s*\(\d+\)\s*is not supported/i.test(msg);
}

export function isSlotUnavailableError(errPayload) {
  const code = Number(errPayload?.code);
  const msg = String(errPayload?.message ?? "");
  return [-32004, -32007, -32009].includes(code) || /Block not available for slot|Slot \d+ was skipped/i.test(msg);
}

export function alchemyEndpoint(chain, apiKey) {
  const host = ALCHEMY_HOSTS[chain];
  if (!host || typeof apiKey !== "string" || !apiKey.trim()) return null;
  return `https://${host}/v2/${encodeURIComponent(apiKey.trim())}`;
}

export function alchemyRedactedId(chain) {
  const host = ALCHEMY_HOSTS[chain];
  return host ? `alchemy://${chain}` : null;
}

export function redactProviderMessage(text, secrets = []) {
  let out = String(text ?? "");
  for (const s of secrets) {
    if (typeof s === "string" && s.trim().length >= 4) {
      out = out.split(s.trim()).join("[redacted]");
    }
  }
  return out.replace(/([?&]api-key=)[^&\s]+/gi, "$1[redacted]").replace(/(\/v2\/)[^/\s?]+/gi, "$1[redacted]");
}

async function hmacSha256Raw(keyBytes, message) {
  const key = await globalThis.crypto.subtle.importKey(
    "raw",
    typeof keyBytes === "string" ? enc.encode(keyBytes) : keyBytes,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  return globalThis.crypto.subtle.sign("HMAC", key, enc.encode(message));
}

async function sha1Hex(message) {
  const digest = await globalThis.crypto.subtle.digest("SHA-1", enc.encode(message));
  return toHex(digest);
}

// ── 1. Helius RPC Adapter ───────────────────────────────────────────────────
export async function heliusRpc(env, method, params = [], { fetcher = (...a) => globalThis.fetch(...a), now = Date.now(), prior = null, timeout = 8000 } = {}) {
  if (env?.PREVIEW_MODE) return { ok: false, state: "preview-disabled", reason: "Disabled in preview mode", at: new Date(now).toISOString(), result: null };
  const apiKey = typeof env?.HELIUS_API_KEY === "string" ? env.HELIUS_API_KEY.trim() : "";
  if (!apiKey) return { ok: false, state: "unconfigured", reason: "HELIUS_API_KEY not configured", at: new Date(now).toISOString(), result: null };
  if (Number.isFinite(prior?.retryAt) && prior.retryAt > now) {
    return { ok: false, state: "cooldown", reason: prior.reason ?? "Helius cooldown", retryAt: prior.retryAt, at: new Date(now).toISOString(), result: null };
  }
  const started = Date.now();
  const base = { at: new Date(now).toISOString(), source: "Helius Solana RPC" };
  try {
    const res = await fetcher("https://mainnet.helius-rpc.com/?api-key=" + encodeURIComponent(apiKey), {
      method: "POST",
      redirect: "manual",
      headers: { "Content-Type": "application/json", Accept: "application/json", "User-Agent": USER_AGENT },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      signal: AbortSignal.timeout(timeout),
    });
    if (!res.ok) {
      try { await res.body?.cancel(); } catch {}
      const delay = retryDelay(res.status, res.headers?.get?.("retry-after"), now);
      return { ...base, ok: false, state: "degraded", http: res.status, reason: "HTTP " + res.status, retryAt: delay ? now + delay : null, latencyMs: Date.now() - started, result: null };
    }
    const payload = await boundedJSON(res);
    if (payload?.error || payload?.id !== 1 || !Object.hasOwn(payload, "result")) {
      if (isTxVersionError(payload?.error)) {
        return { ...base, ok: false, state: "unsupported-tx-version", txVersionUnsupported: true, authState: "authenticated", reason: redactProviderMessage(String(payload.error.message).slice(0, 80), [apiKey]), latencyMs: Date.now() - started, result: null };
      }
      if (isSlotUnavailableError(payload?.error)) {
        return { ...base, ok: false, state: "slot-unavailable", slotUnavailable: true, authState: "authenticated", reason: redactProviderMessage(String(payload.error.message).slice(0, 80), [apiKey]), latencyMs: Date.now() - started, result: null };
      }
      return { ...base, ok: false, state: "degraded", reason: payload?.error?.message ? redactProviderMessage(String(payload.error.message).slice(0, 80), [apiKey]) : "RPC returned error", latencyMs: Date.now() - started, result: null };
    }
    return { ...base, ok: true, state: "ok", result: payload.result, latencyMs: Date.now() - started };
  } catch (e) {
    return { ...base, ok: false, state: "degraded", reason: errorCode(e), latencyMs: Date.now() - started, result: null };
  }
}

// ── 2. Alchemy Multi-Chain RPC & Token API Adapter ──────────────────────────
export async function alchemyRpc(chain, env, method, params = [], { fetcher = (...a) => globalThis.fetch(...a), now = Date.now(), prior = null, timeout = 8000 } = {}) {
  if (env?.PREVIEW_MODE) return { ok: false, state: "preview-disabled", reason: "Disabled in preview mode", at: new Date(now).toISOString(), result: null };
  const apiKey = typeof env?.ALCHEMY_API_KEY === "string" ? env.ALCHEMY_API_KEY.trim() : "";
  const endpoint = alchemyEndpoint(chain, apiKey);
  if (!endpoint) return { ok: false, state: "unconfigured", reason: ALCHEMY_HOSTS[chain] ? "ALCHEMY_API_KEY not configured" : "Unsupported Alchemy chain", at: new Date(now).toISOString(), result: null };
  if (Number.isFinite(prior?.retryAt) && prior.retryAt > now) {
    return { ok: false, state: "cooldown", reason: prior.reason ?? "Alchemy cooldown", retryAt: prior.retryAt, at: new Date(now).toISOString(), result: null };
  }
  const started = Date.now();
  const base = { at: new Date(now).toISOString(), source: `Alchemy ${chain} RPC`, providerId: alchemyRedactedId(chain) };
  try {
    const res = await fetcher(endpoint, {
      method: "POST",
      redirect: "manual",
      headers: { "Content-Type": "application/json", Accept: "application/json", "User-Agent": USER_AGENT },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      signal: AbortSignal.timeout(timeout),
    });
    if (!res.ok) {
      try { await res.body?.cancel(); } catch {}
      const delay = retryDelay(res.status, res.headers?.get?.("retry-after"), now);
      return { ...base, ok: false, state: "degraded", http: res.status, reason: "HTTP " + res.status, retryAt: delay ? now + delay : null, latencyMs: Date.now() - started, result: null };
    }
    const payload = await boundedJSON(res);
    if (payload?.error || payload?.id !== 1 || !Object.hasOwn(payload, "result")) {
      if (isTxVersionError(payload?.error)) {
        return { ...base, ok: false, state: "unsupported-tx-version", txVersionUnsupported: true, authState: "authenticated", reason: redactProviderMessage(String(payload.error.message).slice(0, 80), [apiKey]), latencyMs: Date.now() - started, result: null };
      }
      if (isSlotUnavailableError(payload?.error)) {
        return { ...base, ok: false, state: "slot-unavailable", slotUnavailable: true, authState: "authenticated", reason: redactProviderMessage(String(payload.error.message).slice(0, 80), [apiKey]), latencyMs: Date.now() - started, result: null };
      }
      return { ...base, ok: false, state: "degraded", reason: payload?.error?.message ? redactProviderMessage(String(payload.error.message).slice(0, 80), [apiKey]) : "RPC returned error", latencyMs: Date.now() - started, result: null };
    }
    if (method === "eth_chainId" && ALCHEMY_CHAIN_IDS[chain]) {
      const parsedId = Number.parseInt(String(payload.result), 16);
      if (parsedId !== ALCHEMY_CHAIN_IDS[chain]) {
        return { ...base, ok: false, state: "degraded", reason: "Unexpected chain ID", latencyMs: Date.now() - started, result: null };
      }
    }
    return { ...base, ok: true, state: "ok", result: payload.result, latencyMs: Date.now() - started };
  } catch (e) {
    return { ...base, ok: false, state: "degraded", reason: errorCode(e), latencyMs: Date.now() - started, result: null };
  }
}

export async function alchemyTokenMetadata(chain, env, address, opts = {}) {
  if (!["ethereum", "bsc"].includes(chain) || !/^0x[0-9a-fA-F]{40}$/.test(String(address ?? ""))) {
    return { ok: false, state: "invalid-input", reason: "Unsupported chain or EVM contract address", data: null };
  }
  const res = await alchemyRpc(chain, env, "alchemy_getTokenMetadata", [address.toLowerCase()], opts);
  if (!res.ok) return { ...res, data: null };
  const md = res.result;
  if (!md || typeof md !== "object") return { ...res, ok: false, state: "degraded", reason: "invalid-schema", data: null };
  return {
    ...res,
    data: {
      source: `Alchemy ${chain} Token API`,
      name: typeof md.name === "string" && md.name.trim() ? md.name.trim().slice(0, 80) : null,
      symbol: typeof md.symbol === "string" && md.symbol.trim() ? md.symbol.trim().slice(0, 24) : null,
      decimals: Number.isInteger(md.decimals) && md.decimals >= 0 && md.decimals <= 36 ? md.decimals : null,
      logo: typeof md.logo === "string" && md.logo.startsWith("https://") ? md.logo : null,
      checkedAt: res.at,
    },
  };
}

// ── 3. Bitget Web3 (bopenapi.bgwapi.io) Signed API Adapter ──────────────────
// Canonical signing per official @bitget-wallet/api buildSignPayload():
// Sort top-level keys of { apiPath, body: bodyStr ("" when empty), ...query, "x-api-key", "x-api-timestamp" },
// JSON-serialize without spaces, sign HMAC-SHA256(apiSecret), encode Base64.
export async function signBitgetRequest({ apiKey, apiSecret, apiPath, query = null, body = undefined, timestamp = Date.now() }) {
  const ts = String(timestamp);
  const bodyStr = body === undefined || body === null ? "" : typeof body === "string" ? body : JSON.stringify(body);
  const content = {
    apiPath,
    body: bodyStr,
    ...(query && typeof query === "object" ? query : {}),
    "x-api-key": apiKey,
    "x-api-timestamp": ts,
  };
  const sorted = {};
  for (const k of Object.keys(content).sort()) sorted[k] = content[k];
  const canonical = JSON.stringify(sorted);
  const sig = await hmacSha256Raw(apiSecret, canonical);
  return {
    timestamp: ts,
    bodyStr,
    canonical,
    headers: {
      "x-api-key": apiKey,
      "x-api-timestamp": ts,
      "x-api-signature": toBase64(sig),
      "Content-Type": "application/json",
      Accept: "application/json",
      "User-Agent": USER_AGENT,
    },
  };
}

export async function bitgetRequest(apiPath, body = undefined, env = {}, { fetcher = (...a) => globalThis.fetch(...a), now = Date.now(), prior = null, timeout = 9000, query = null } = {}) {
  if (env?.PREVIEW_MODE) return { ok: false, state: "preview-disabled", reason: "Disabled in preview mode", at: new Date(now).toISOString(), data: null };
  const apiKey = typeof env?.BITGET_WEB3_API_KEY === "string" ? env.BITGET_WEB3_API_KEY.trim() : "";
  const apiSecret = typeof env?.BITGET_WEB3_API_SECRET === "string" ? env.BITGET_WEB3_API_SECRET.trim() : "";
  if (!apiKey || !apiSecret) return { ok: false, state: "unconfigured", reason: "BITGET_WEB3_API_KEY/SECRET not configured", at: new Date(now).toISOString(), data: null };
  if (Number.isFinite(prior?.retryAt) && prior.retryAt > now) {
    return { ok: false, state: "cooldown", reason: prior.reason ?? "Bitget Web3 cooldown", retryAt: prior.retryAt, at: new Date(now).toISOString(), http: prior.http ?? null, authState: prior.authState ?? "configured", rateLimited: Boolean(prior.rateLimited || prior.http === 429), data: null };
  }
  const started = Date.now();
  const base = { at: new Date(now).toISOString(), source: "Bitget Web3 API" };
  try {
    const qs = query && Object.keys(query).length ? "?" + new URLSearchParams(query).toString() : "";
    const signed = await signBitgetRequest({ apiKey, apiSecret, apiPath, query, body, timestamp: now });
    const res = await fetcher("https://bopenapi.bgwapi.io" + apiPath + qs, {
      method: "POST",
      redirect: "manual",
      headers: signed.headers,
      body: signed.bodyStr || undefined,
      signal: AbortSignal.timeout(timeout),
    });
    if (!res.ok) {
      try { await res.body?.cancel(); } catch {}
      const delay = retryDelay(res.status, res.headers?.get?.("retry-after"), now);
      const reason = res.status === 403 ? "HTTP 403 (edge WAF or endpoint permission restriction; isolated)" : res.status === 429 ? "HTTP 429 rate-limit cooldown" : "HTTP " + res.status;
      const authState = res.status === 401 || res.status === 403
        ? `blocked-${res.status}`
        : res.status === 429
          ? (prior?.authState === "authenticated" ? "authenticated" : "rate-limited")
          : "configured";
      return { ...base, ok: false, state: "degraded", http: res.status, authState, rateLimited: res.status === 429, reason, retryAt: delay ? now + delay : null, latencyMs: Date.now() - started, data: null };
    }
    const payload = await boundedJSON(res);
    const okStatus = payload?.status === 0 || payload?.code === 0 || payload?.error_code === 0 || (payload?.status === undefined && payload?.code === undefined && payload?.data !== undefined);
    if (!okStatus || payload?.data === undefined) {
      return { ...base, ok: false, state: "degraded", authState: prior?.authState ?? "configured", reason: typeof payload?.msg === "string" ? payload.msg.slice(0, 80) : "Bitget Web3 rejected request", latencyMs: Date.now() - started, data: null };
    }
    return { ...base, ok: true, state: "ok", authState: "authenticated", rateLimited: false, data: payload.data, latencyMs: Date.now() - started };
  } catch (e) {
    return { ...base, ok: false, state: "degraded", authState: prior?.authState ?? "configured", reason: errorCode(e), latencyMs: Date.now() - started, data: null };
  }
}

const posNum = (v) => {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  return Number.isFinite(n) && n > 0 ? n : null;
};
const finNum = (v) => {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
};

// V3 snake_case holder shares are ratios. Older percentage-point payloads
// above one and internal camelCase fields are already on the 0–100 scale.
function bitgetShare(raw,points){
  const n=finNum(raw??points);
  if(n===null||n<0||n>100)return null;
  return raw!=null&&n<=1?n*100:n;
}

// Bitget FullInfo separates confirmed risk checks from advisory warnings.
// lowChecks are informational and present even for blue-chip assets.
function bitgetSecurityEvidence(sec, chainTag, mint, stamp) {
  if (!sec || typeof sec !== "object" || sec.chain !== chainTag || typeof sec.contract !== "string") return null;
  const same = chainTag === "sol" ? sec.contract === mint : sec.contract.toLowerCase() === String(mint).toLowerCase();
  if (!same) return null;
  const riskCount = finNum(sec.riskCount), warnCount = finNum(sec.warnCount);
  const highRisk = sec.highRisk === true || (finNum(sec.highRisk) ?? 0) > 0;
  const sellTax = finNum(sec.sellTax), buyTax = finNum(sec.buyTax);
  const riskChecks = Array.isArray(sec.riskChecks) ? sec.riskChecks : [];
  const warnChecks = Array.isArray(sec.warnChecks) ? sec.warnChecks : [];
  const materialFlag = highRisk || (riskCount ?? 0) > 0 || sec.isHoneypot === true || riskChecks.length > 0 || (sellTax !== null && sellTax >= 20);
  const warnings = [];
  if ((warnCount ?? 0) > 0 || warnChecks.length > 0) warnings.push("Bitget reported a provider warning");
  if (sellTax !== null && sellTax > 5 && sellTax < 20) warnings.push(`Bitget sell tax ${sellTax}%`);
  return {
    source: "Bitget Web3 FullInfo", checkedAt: new Date(stamp).toISOString(),
    highRisk: Boolean(highRisk), riskCount: riskCount ?? 0, riskChecks: riskChecks.length,
    warnCount: warnCount ?? 0, warnChecks: warnChecks.length,
    sellTax, buyTax,
    freezeAuth: typeof sec.freezeAuth === "boolean" ? sec.freezeAuth : null,
    mintAuth: typeof sec.mintAuth === "boolean" ? sec.mintAuth : null,
    token2022: typeof sec.token2022 === "boolean" ? sec.token2022 : null,
    lpLock: typeof sec.lpLock === "boolean" ? sec.lpLock : null,
    support: sec.support ?? null, checking: sec.checking ?? null, checkStatus: sec.checkStatus ?? null,
    materialFlag: Boolean(materialFlag), warnings,
  };
}

export function normalizeBitgetMarketItem(raw, chain, now = Date.now()) {
  if (!raw || typeof raw !== "object") return null;
  const contract = typeof raw.contract === "string" ? raw.contract : typeof raw.address === "string" ? raw.address : null;
  if (!contract) return null;
  const m = raw.market && typeof raw.market === "object" ? raw.market : {};
  const priceUsd = posNum(m.price ?? raw.price ?? raw.priceUsd);
  const liquidityUsd = finNum(m.liquidity ?? raw.liquidity ?? raw.liquidityUsd ?? raw.tvl);
  if (priceUsd === null) return null;
  const firstPair = Array.isArray(m.pairs) ? m.pairs[0] : Array.isArray(raw.pairs) ? raw.pairs[0] : null;
  const rawPair = firstPair?.pair_address ?? firstPair?.pairAddress ?? firstPair?.address ?? raw.pair_address ?? raw.pairAddress ?? m.pair_address ?? m.pairAddress ?? null;
  const s = raw.security && typeof raw.security === "object" ? raw.security : {};
  const socialLinks = [raw.website, raw.twitter, raw.telegram, raw.discord].filter((u) => typeof u === "string" && u.trim());
  const pairAddress = typeof rawPair === "string" && rawPair.trim() ? (chain === "solana" ? rawPair.trim() : rawPair.trim().toLowerCase()) : `bitget:${chain}:${contract.toLowerCase()}`;
  return {
    network: chain,
    mint: chain === "solana" ? contract : contract.toLowerCase(),
    name: typeof raw.name === "string" && raw.name.trim() ? raw.name.trim().slice(0, 80) : null,
    symbol: typeof raw.symbol === "string" && raw.symbol.trim() ? raw.symbol.trim().slice(0, 24) : null,
    top10HolderPct: bitgetShare(raw.top10_holder_percent ?? s.top10_holder_percent,raw.top10HolderPct),
    insiderPct: bitgetShare(raw.insider_holder_percent ?? s.insider_holder_percent,raw.insiderPct),
    sniperPct: bitgetShare(raw.sniper_holder_percent ?? s.sniper_holder_percent,raw.sniperPct),
    devHolderPct: bitgetShare(raw.dev_holder_percent ?? s.dev_holder_percent,raw.devHolderPct),
    liveMarket: {
      ...(typeof raw.icon==="string" && raw.icon.length<=512 && /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}\//i.test(raw.icon)?{icon:raw.icon}:{}),
      priceUsd,
      liquidityUsd: liquidityUsd !== null && liquidityUsd >= 0 ? liquidityUsd : null,
      marketCap: posNum(m.market_cap ?? m.mcap ?? m.marketCap ?? raw.marketCap ?? raw.market_cap ?? raw.mcap),
      fdv: posNum(m.fdv ?? m.fully_diluted_valuation ?? raw.fdv ?? raw.fully_diluted_valuation),
      volume5m: finNum(m.volume_usd_5m ?? m.volume_5m ?? m.turnover_5m ?? raw.volume_usd_5m ?? raw.volume_5m ?? raw.turnover_5m ?? raw.volume5m),
      volume24h: finNum(m.volume_usd_24h ?? m.volume_24h ?? m.turnover_24h ?? m.turnover24h ?? raw.volume_usd_24h ?? raw.volume_24h ?? raw.volume24h ?? raw.turnover_24h ?? raw.turnover24h),
      buyVol24h: finNum(m.buy_volume_24h ?? m.buy_turnover_24h ?? raw.buy_volume_24h ?? raw.buy_turnover_24h ?? raw.buyVol24h),
      sellVol24h: finNum(m.sell_volume_24h ?? m.sell_turnover_24h ?? raw.sell_volume_24h ?? raw.sell_turnover_24h ?? raw.sellVol24h),
      buys5m: finNum(m.txs_5m?.buys ?? raw.txs_5m?.buys ?? m.buys_5m ?? raw.buys_5m ?? raw.buys5m),
      sells5m: finNum(m.txs_5m?.sells ?? raw.txs_5m?.sells ?? m.sells_5m ?? raw.sells_5m ?? raw.sells5m),
      buys24h: finNum(m.txs_24h?.buys ?? raw.txs_24h?.buys ?? m.buys_24h ?? raw.buys_24h ?? raw.buys24h),
      sells24h: finNum(m.txs_24h?.sells ?? raw.txs_24h?.sells ?? m.sells_24h ?? raw.sells_24h ?? raw.sells24h),
      change5m: finNum(m.price_change_5m ?? m.change_5m ?? m.change5m ?? raw.price_change_5m ?? raw.change_5m ?? raw.change5m),
      change1h: finNum(m.price_change_1h ?? m.change_1h ?? m.change1h ?? raw.price_change_1h ?? raw.change_1h ?? raw.change1h),
      change24h: finNum(m.price_change_24h ?? m.change_24h ?? m.change24h ?? raw.price_change_24h ?? raw.change_24h ?? raw.change24h),
      holders: Number.isInteger(raw.holders) ? raw.holders : finNum(raw.holders ?? raw.holder_count ?? m.holders ?? m.holder_count),
      circulatingSupply: posNum(m.circulating_supply ?? raw.circulating_supply ?? raw.circulatingSupply),
      totalSupply: posNum(m.total_supply ?? raw.total_supply ?? raw.totalSupply),
      pairAddress,
      checkedAt: new Date(now).toISOString(),
      source: "Bitget Web3 authenticated market feed",
      ...(socialLinks.length ? { socialClaims: { websites: raw.website ? [{ url: raw.website }] : [], socials: [raw.twitter && { type: "twitter", url: raw.twitter }, raw.telegram && { type: "telegram", url: raw.telegram }, raw.discord && { type: "discord", url: raw.discord }].filter(Boolean) } } : {}),
    },
  };
}

export async function bitgetBatchBaseInfo(chain, contracts = [], env = {}, opts = {}) {
  const bgwChain = BITGET_CHAINS[chain];
  if (!bgwChain) return { ok: false, state: "unsupported-chain", reason: "Unsupported Bitget Web3 chain", items: [] };
  const list = [...new Set(contracts.filter((c) => typeof c === "string" && c.trim()))].slice(0, 100).map((contract) => ({ chain: bgwChain, contract }));
  if (!list.length) return { ok: false, state: "empty", reason: "No contracts provided", items: [] };
  const res = list.length === 1
    ? await bitgetRequest("/bgw-pro/market/v3/coin/getBaseInfo", list[0], env, opts)
    : await bitgetRequest("/bgw-pro/market/v3/coin/batchGetBaseInfo", { list }, env, opts);
  if (!res.ok) return { ...res, items: [] };
  const rawList = Array.isArray(res.data) ? res.data : Array.isArray(res.data?.list) ? res.data.list : res.data && typeof res.data === "object" ? [res.data] : [];
  const stamp = Date.parse(res.at) || opts.now || Date.now();
  const items = rawList.map((item) => normalizeBitgetMarketItem(item, chain, stamp)).filter(Boolean);
  return { ...res, items };
}

const BITGET_TO_RADAR_CHAIN = Object.freeze({ sol: "solana", solana: "solana", bnb: "bsc", bsc: "bsc", eth: "ethereum", ethereum: "ethereum", base: "base", "8453": "base", "56": "bsc", "1": "ethereum" });

export async function bitgetMultiChainBatch(entries = [], env = {}, opts = {}) {
  const seen = new Set();
  const list = [];
  const requestedByContract = new Map();
  const requestedByChain = { solana: 0, bsc: 0, ethereum: 0 };
  for (const row of entries) {
    const net = row?.chain ?? row?.network ?? "solana";
    const bgwChain = BITGET_CHAINS[net];
    const contract = typeof row?.mint === "string" ? (net === "solana" ? row.mint.trim() : row.mint.trim().toLowerCase()) : "";
    if (!bgwChain || !contract) continue;
    const key = `${bgwChain}:${contract}`;
    if (seen.has(key)) continue;
    seen.add(key);
    list.push({ chain: bgwChain, contract });
    requestedByChain[net] = (requestedByChain[net] ?? 0) + 1;
    const lower = contract.toLowerCase();
    if (!requestedByContract.has(lower)) requestedByContract.set(lower, net);
    else if (requestedByContract.get(lower) !== net) requestedByContract.set(lower, null);
    if (list.length >= 100) break;
  }
  const requestedCount = list.length;
  if (!requestedCount) return { ok: false, state: "empty", reason: "No contracts provided", items: [], requestedCount: 0, returnedCount: 0, pricedCount: 0, holdersCount: 0, socialCount: 0, byChain: requestedByChain };
  const res = opts.fullInfo && requestedCount <= 50
    ? await bitgetRequest("/bgw-pro/market/v3/coin/batchGetFullInfo", { list }, env, opts)
    : requestedCount === 1
    ? await bitgetRequest("/bgw-pro/market/v3/coin/getBaseInfo", list[0], env, opts)
    : await bitgetRequest("/bgw-pro/market/v3/coin/batchGetBaseInfo", { list }, env, opts);
  if (!res.ok) return { ...res, items: [], requestedCount, returnedCount: 0, pricedCount: 0, holdersCount: 0, socialCount: 0, byChain: { ...requestedByChain } };
  const rawList = Array.isArray(res.data) ? res.data : Array.isArray(res.data?.list) ? res.data.list : Array.isArray(res.data?.items) ? res.data.items : res.data && typeof res.data === "object" ? [res.data] : [];
  const stamp = Date.parse(res.at) || opts.now || Date.now();
  const items = [];
  const byChain = { solana: 0, bsc: 0, ethereum: 0 };
  let pricedCount = 0, holdersCount = 0, socialCount = 0;
  for (const item of rawList) {
    const chainTag = String(item?.chain ?? item?.network ?? item?.chainId ?? "").trim().toLowerCase();
    const rawContract = String(item?.contract ?? item?.address ?? "").trim().toLowerCase();
    const radarChain = BITGET_TO_RADAR_CHAIN[chainTag]
      ?? (rawContract ? requestedByContract.get(rawContract) : null)
      ?? (requestedCount === 1 ? BITGET_TO_RADAR_CHAIN[list[0].chain] : null);
    if (!radarChain) continue;
    const normalized = normalizeBitgetMarketItem(item, radarChain, stamp);
    if (!normalized) continue;
    if (opts.fullInfo && (!seen.has(BITGET_CHAINS[radarChain]+":"+normalized.mint) || chainTag!==BITGET_CHAINS[radarChain])) continue;
    if(opts.fullInfo){
      const count=x=>{const n=finNum(x);return Number.isSafeInteger(n)&&n>=0?n:null;};
      normalized.facts={at:stamp,rugs:count(item.dev_rug_coin_count),
        launches:count(item.dev_issue_coin_count),locked:bitgetShare(item.lock_lp_percent)};
      const security=bitgetSecurityEvidence(item.security,chainTag,normalized.mint,stamp);
      if(security){
        normalized.securityEvidence=security;
        if(security.materialFlag)normalized.warningAt=stamp;
        else if(security.warnings.length)normalized.providerWarningAt=stamp;
      }
    }
    items.push(normalized);
    byChain[radarChain] = (byChain[radarChain] ?? 0) + 1;
    if (normalized.liveMarket?.priceUsd > 0) pricedCount++;
    if (normalized.top10HolderPct != null || normalized.liveMarket?.holders != null) holdersCount++;
    if (normalized.liveMarket?.socialClaims) socialCount++;
  }
  const firstRaw = rawList.find((x) => x && typeof x === "object") ?? null;
  const schemaSample = {
    dataType: Array.isArray(res.data) ? "array" : typeof res.data,
    dataKeys: res.data && typeof res.data === "object" && !Array.isArray(res.data) ? Object.keys(res.data).slice(0, 12) : [],
    itemKeys: firstRaw ? Object.keys(firstRaw).slice(0, 20) : [],
    marketKeys: firstRaw?.market && typeof firstRaw.market === "object" ? Object.keys(firstRaw.market).slice(0, 20) : [],
  };
  return { ...res, items, requestedCount, returnedCount: rawList.length, pricedCount, holdersCount, socialCount, byChain, schemaSample };
}

export async function bitgetTokenSecurity(chain, contract, env = {}, opts = {}) {
  const bgwChain = BITGET_CHAINS[chain];
  if (!bgwChain || typeof contract !== "string" || !contract.trim()) {
    return { ok: false, state: "invalid-input", reason: "Unsupported chain or contract", risk: null };
  }
  const res = await bitgetRequest("/bgw-pro/market/v3/coin/batchGetFullInfo", { list: [{ chain: bgwChain, contract: contract.trim() }] }, env, opts);
  if (!res.ok) return { ...res, risk: null };
  const rawList = Array.isArray(res.data?.list) ? res.data.list : Array.isArray(res.data) ? res.data : [res.data];
  const d = rawList[0];
  if (!d || typeof d !== "object") return { ...res, ok: false, state: "degraded", reason: "invalid-schema", risk: null };
  const sec = d.security && typeof d.security === "object" ? d.security : d;
  const isHoneypot = sec.isHoneypot === true || sec.is_honeypot === "1" || sec.honeypot === true;
  const highRisk = isHoneypot || sec.highRisk === true || Number(sec.riskCount) > 0;
  return {
    ...res,
    risk: {
      source: "Bitget Web3 Security API",
      checkedAt: res.at,
      isHoneypot,
      highRisk,
      buyTax: finNum(sec.buyTax ?? sec.buy_tax),
      sellTax: finNum(sec.sellTax ?? sec.sell_tax),
      riskCount: finNum(sec.riskCount),
      warnCount: finNum(sec.warnCount),
      lpLock: typeof sec.lpLock === "boolean" ? sec.lpLock : null,
      openSource: typeof sec.openSource === "boolean" ? sec.openSource : sec.is_open_source === "1" ? true : sec.is_open_source === "0" ? false : null,
      freezeAuth: typeof sec.freezeAuth === "boolean" ? sec.freezeAuth : null,
      mintAuth: typeof sec.mintAuth === "boolean" ? sec.mintAuth : null,
      top10HolderPct: bitgetShare(d.top10_holder_percent),
      holders: finNum(d.holders),
    },
  };
}

// Additional Bitget Web3 v3 endpoint adapters (documented schemas — verify live via scripts/probe-bitget.mjs)
export async function bitgetBatchTxInfo(items = [], env = {}, opts = {}) {
  const list = items
    .map((x) => ({ chain: BITGET_CHAINS[x?.chain] ?? x?.chain, contract: typeof x?.contract === "string" ? x.contract.trim() : "" }))
    .filter((x) => x.chain && x.contract)
    .slice(0, 50);
  if (!list.length) return { ok: false, state: "empty", reason: "No contracts provided", items: [] };
  const res = await bitgetRequest("/bgw-pro/market/v3/coin/batchGetTxInfo", { list }, env, opts);
  if (!res.ok) return { ...res, items: [] };
  const rawList = Array.isArray(res.data?.list) ? res.data.list : Array.isArray(res.data) ? res.data : [];
  const normalized = rawList.map((r) => {
    const c = r?.contract ?? r?.address;
    if (!c) return null;
    const t24 = r?.txs_24h ?? r?.txInfo_24h ?? r?.txn_24h ?? {};
    const t5 = r?.txs_5m ?? r?.txInfo_5m ?? r?.txn_5m ?? {};
    return {
      chain: r.chain,
      contract: c,
      buys5m: finNum(t5.buys ?? r.buys_5m ?? r.buys5m),
      sells5m: finNum(t5.sells ?? r.sells_5m ?? r.sells5m),
      buys24h: finNum(t24.buys ?? r.buys_24h ?? r.buys24h),
      sells24h: finNum(t24.sells ?? r.sells_24h ?? r.sells24h),
      buyVol24h: finNum(t24.buy_volume ?? r.buy_volume_24h ?? r.buy_turnover_24h ?? r.buyVol24h),
      sellVol24h: finNum(t24.sell_volume ?? r.sell_volume_24h ?? r.sell_turnover_24h ?? r.sellVol24h),
      volume5m: finNum(t5.volume ?? r.turnover_5m ?? r.volume_5m),
      volume24h: finNum(t24.volume ?? r.turnover_24h ?? r.volume_24h),
    };
  }).filter(Boolean);
  return { ...res, items: normalized };
}

const VALID_KLINE_PERIODS = new Set(["1m", "5m", "15m", "30m", "1h", "4h", "1d"]);
export function aggregateOhlcv(candles = [], bucketMs = 7 * 86400000) {
  const step = Number.isFinite(bucketMs) && bucketMs > 0 ? bucketMs : 7 * 86400000;
  const buckets = new Map();
  for (const c of Array.isArray(candles) ? candles : []) {
    if (!c || !Number.isFinite(c.t) || !Number.isFinite(c.o) || !Number.isFinite(c.h) || !Number.isFinite(c.l) || !Number.isFinite(c.c)) continue;
    const bucket = Math.floor(c.t / step) * step;
    const agg = buckets.get(bucket);
    if (!agg) {
      buckets.set(bucket, { ...c, t: bucket, o: c.o, h: c.h, l: c.l, c: c.c, v: Number.isFinite(c.v) ? c.v : 0 });
    } else {
      agg.h = Math.max(agg.h, c.h);
      agg.l = Math.min(agg.l, c.l);
      agg.c = c.c;
      agg.v += Number.isFinite(c.v) ? c.v : 0;
      if (Number.isFinite(agg.buy) && Number.isFinite(c.buy)) agg.buy += c.buy;
      if (Number.isFinite(agg.sell) && Number.isFinite(c.sell)) agg.sell += c.sell;
    }
  }
  return [...buckets.values()].sort((a, b) => a.t - b.t);
}
export async function bitgetGetKline(chain, contract, period = "15m", size = 60, env = {}, opts = {}) {
  const bgwChain = BITGET_CHAINS[chain] ?? chain;
  const safePeriod = VALID_KLINE_PERIODS.has(period) ? period : "15m";
  const safeSize = Math.max(2, Math.min(120, Math.floor(Number(size) || 60)));
  if (!bgwChain || typeof contract !== "string" || !contract.trim()) {
    return { ok: false, state: "invalid-input", reason: "Unsupported chain or contract", candles: [] };
  }
  const res = await bitgetRequest(
    "/bgw-pro/market/v3/coin/getKline",
    { chain: bgwChain, contract: contract.trim(), period: safePeriod, size: safeSize },
    env,
    opts
  );
  if (!res.ok) return { ...res, candles: [] };
  const raw = Array.isArray(res.data?.list) ? res.data.list : Array.isArray(res.data?.klines) ? res.data.klines : Array.isArray(res.data) ? res.data : [];
  const candles = [];
  for (const row of raw) {
    const tRaw = Array.isArray(row) ? row[0] : row?.ts ?? row?.t ?? row?.time;
    const tsNum = Number(tRaw);
    const t = Number.isFinite(tsNum) ? (tsNum > 0 && tsNum < 1e12 ? tsNum * 1000 : tsNum) : Date.parse(tRaw);
    const o = posNum(Array.isArray(row) ? row[1] : row?.open ?? row?.o);
    const h = posNum(Array.isArray(row) ? row[2] : row?.high ?? row?.h);
    const l = posNum(Array.isArray(row) ? row[3] : row?.low ?? row?.l);
    const c = posNum(Array.isArray(row) ? row[4] : row?.close ?? row?.c);
    const v = finNum(Array.isArray(row) ? row[5] : row?.volume ?? row?.turnover ?? row?.v);
    if (!Number.isFinite(t) || o === null || h === null || l === null || c === null) continue;
    if(t<=0 || v===null || v<0 || h<Math.max(o,c) || l>Math.min(o,c) || candles.some(x=>x.t===t))continue;
    const buy=finNum(row?.buyTurnover),sell=finNum(row?.sellTurnover);
    const split=buy!==null&&sell!==null&&buy>=0&&sell>=0?{buy,sell}:{};
    candles.push({ t, o, h, l, c, v, ...split });
  }
  candles.sort((a, b) => a.t - b.t);
  return { ...res, period: safePeriod, candles: candles.slice(-120) };
}

export async function bitgetPoolList(chain, contract, env = {}, opts = {}) {
  const bgwChain = BITGET_CHAINS[chain] ?? chain;
  if (!bgwChain || typeof contract !== "string" || !contract.trim()) {
    return { ok: false, state: "invalid-input", reason: "Unsupported chain or contract", pools: [] };
  }
  const res = await bitgetRequest(
    "/bgw-pro/market/v3/coin/poolList",
    { chain: bgwChain, contract: contract.trim() },
    env,
    opts
  );
  if (!res.ok) return { ...res, pools: [] };
  const raw = Array.isArray(res.data?.list) ? res.data.list : Array.isArray(res.data?.pools) ? res.data.pools : Array.isArray(res.data) ? res.data : [];
  const pools = raw.map((p) => {
    const address = p?.pool_address ?? p?.pair_address ?? p?.pairAddress ?? p?.address ?? null;
    if (!address) return null;
    return {
      address: String(address),
      dex: typeof p?.dex === "string" ? p.dex : typeof p?.dexName === "string" ? p.dexName : null,
      liquidityUsd: finNum(p?.liquidity ?? p?.liquidityUsd ?? p?.tvl),
      volume24h: finNum(p?.volume_24h ?? p?.turnover_24h ?? p?.volume24h),
      lpLockedPct: finNum(p?.lp_lock_percent ?? p?.lpLockPct ?? p?.lock_percent),
      createdAt: p?.create_time ?? p?.createdAt ?? null,
    };
  }).filter(Boolean).sort((a, b) => (b.liquidityUsd ?? 0) - (a.liquidityUsd ?? 0));
  return { ...res, pools };
}

export async function bitgetSecurityAudits(items = [], env = {}, opts = {}) {
  const list = items
    .map((x) => ({ chain: BITGET_CHAINS[x?.chain] ?? x?.chain, contract: typeof x?.contract === "string" ? x.contract.trim() : "" }))
    .filter((x) => x.chain && x.contract)
    .slice(0, 50);
  if (!list.length) return { ok: false, state: "empty", reason: "No contracts provided", audits: [] };
  const res = await bitgetRequest("/bgw-pro/market/v3/coin/security/audits", { list }, env, opts);
  if (!res.ok) return { ...res, audits: [] };
  const raw = Array.isArray(res.data?.list) ? res.data.list : Array.isArray(res.data) ? res.data : [];
  const audits = raw.map((a) => {
    const c = a?.contract ?? a?.address;
    if (!c) return null;
    const sec = a.security && typeof a.security === "object" ? a.security : a;
    return {
      chain: a.chain,
      contract: c,
      isHoneypot: typeof sec.isHoneypot === "boolean" ? sec.isHoneypot : sec.is_honeypot === "1" ? true : sec.is_honeypot === "0" ? false : null,
      highRisk: sec.highRisk === true || Number(sec.riskCount) > 0,
      riskCount: finNum(sec.riskCount ?? sec.risk_count),
      warnCount: finNum(sec.warnCount ?? sec.warn_count),
      buyTax: finNum(sec.buyTax ?? sec.buy_tax),
      sellTax: finNum(sec.sellTax ?? sec.sell_tax),
      lpLockedPct: finNum(sec.lp_lock_percent ?? sec.lpLockPct),
      mintAuth: typeof sec.mintAuth === "boolean" ? sec.mintAuth : null,
      freezeAuth: typeof sec.freezeAuth === "boolean" ? sec.freezeAuth : null,
      openSource: typeof sec.openSource === "boolean" ? sec.openSource : sec.is_open_source === "1" ? true : sec.is_open_source === "0" ? false : null,
    };
  }).filter(Boolean);
  return { ...res, audits };
}

export async function bitgetTopRankDetail(name = "topGainers", env = {}, opts = {}) {
  const safeName = ["topGainers", "Hotpicks", "trending"].includes(name) ? name : "topGainers";
  const res = await bitgetRequest("/bgw-pro/market/v3/topRank/detail", { name: safeName }, env, opts);
  if (!res.ok) return { ...res, items: [] };
  const raw = Array.isArray(res.data?.list) ? res.data.list : Array.isArray(res.data) ? res.data : [];
  const items = raw.map((r) => normalizeBitgetMarketItem(r, r?.chain ?? "unknown", Date.now())).filter(Boolean);
  return { ...res, name: safeName, items };
}

// ── 4. GoPlus Security API Adapter (OAuth2 SHA-1 Access Token + Security) ───
export async function goplusSignature(appKey, appSecret, timeSec) {
  return sha1Hex(String(appKey) + String(timeSec) + String(appSecret));
}

export async function goplusAccessToken(env = {}, { fetcher = (...a) => globalThis.fetch(...a), now = Date.now(), cached = null, timeout = 8000 } = {}) {
  if (env?.PREVIEW_MODE) return { ok: false, state: "preview-disabled", reason: "Disabled in preview mode", token: null };
  const appKey = typeof env?.GOPLUS_APP_KEY === "string" ? env.GOPLUS_APP_KEY.trim() : "";
  const appSecret = typeof env?.GOPLUS_APP_SECRET === "string" ? env.GOPLUS_APP_SECRET.trim() : "";
  if (!appKey || !appSecret) return { ok: false, state: "unconfigured", reason: "GOPLUS_APP_KEY/SECRET not configured", token: null };
  if (cached?.token && Number.isFinite(cached.expiresAt) && cached.expiresAt - now > 120000) {
    return { ok: true, state: "cached", token: cached.token, expiresAt: cached.expiresAt };
  }
  const time = Math.floor(now / 1000);
  const sign = await goplusSignature(appKey, appSecret, time);
  try {
    const res = await fetcher("https://api.gopluslabs.io/api/v1/token", {
      method: "POST",
      redirect: "manual",
      headers: { "Content-Type": "application/json", Accept: "application/json", "User-Agent": USER_AGENT },
      body: JSON.stringify({ app_key: appKey, time, sign }),
      signal: AbortSignal.timeout(timeout),
    });
    if (!res.ok) {
      try { await res.body?.cancel(); } catch {}
      const delay = retryDelay(res.status, res.headers?.get?.("retry-after"), now);
      return { ok: false, state: "degraded", http: res.status, reason: "HTTP " + res.status, retryAt: delay ? now + delay : null, token: null };
    }
    const payload = await boundedJSON(res);
    const token = payload?.result?.access_token;
    const expiresIn = Number(payload?.result?.expires_in);
    if (payload?.code !== 1 || typeof token !== "string" || !token) {
      const codeStr = payload?.code != null ? ` (code ${payload.code})` : "";
      const msg = typeof payload?.message === "string" ? payload.message.slice(0, 60) : "GoPlus token rejected";
      return { ok: false, state: "degraded", reason: redactProviderMessage(msg + codeStr, [appKey, appSecret]), token: null };
    }
    const ttlMs = Number.isFinite(expiresIn) && expiresIn > 0 ? expiresIn * 1000 : 3600000;
    return { ok: true, state: "ok", token, expiresAt: now + ttlMs };
  } catch (e) {
    return { ok: false, state: "degraded", reason: errorCode(e), token: null };
  }
}

const gpBool = (v) => (v === "1" || v === 1 || v === true ? true : v === "0" || v === 0 || v === false ? false : null);
const gpTaxPct = (v) => {
  if (v === "" || v === null || v === undefined) return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) return null;
  // GoPlus returns decimal ratios (e.g., "0.05" for 5%, "1" for 100%) on EVM token_security.
  return n <= 1 ? Math.round(n * 10000) / 100 : Math.round(n * 100) / 100;
};

export function normalizeGoPlusSecurity(raw, chain, address, now = Date.now()) {
  const checkedAt = new Date(now).toISOString();
  const baseUnknown = {
    source: "GoPlus Security API",
    checkedAt,
    sellability: { state: "unknown", source: "GoPlus Security API", checkedAt },
    thirdPartyRisk: null,
    evmContractAudit: null,
  };
  if (!raw || typeof raw !== "object" || raw.code !== 1 || !raw.result || typeof raw.result !== "object") return baseUnknown;
  const record = raw.result[address] ?? raw.result[String(address).toLowerCase()];
  if (!record || typeof record !== "object") return baseUnknown;

  if (chain === "solana") {
    const mintActive = record.mintable?.status === "1" || gpBool(record.is_mintable) === true;
    const freezeActive = record.freezable?.status === "1" || gpBool(record.freezable) === true;
    const closable = record.closable?.status === "1";
    const nonTransferable = record.non_transferable === "1" || record.non_transferable === true;
    const defaultAccountFreeze = record.default_account_state_upgradable?.status === "1";
    const transferFeePct = gpTaxPct(record.transfer_fee?.fee_rate ?? record.sell_tax);
    const mintKnown = record.mintable?.status != null || gpBool(record.is_mintable) !== null;
    const freezeKnown = record.freezable?.status != null || gpBool(record.freezable) !== null;
    const holderRows = Array.isArray(record.holders) ? record.holders : [];
    const top10HolderPct = holderRows.length
      ? Math.round(holderRows.slice(0, 10).reduce((s, h) => s + (Number(h?.percent) || 0) * 100, 0) * 100) / 100
      : finNum(record.top10_holder_percent);
    const flags = [];
    if (mintActive) flags.push("GoPlus: Mint authority active");
    if (freezeActive) flags.push("GoPlus: Freeze authority active");
    if (closable) flags.push("GoPlus: Token program closable authority");
    if (nonTransferable) flags.push("GoPlus: Non-transferable token flag");
    if (defaultAccountFreeze) flags.push("GoPlus: Default account state mutable");
    if (transferFeePct !== null && transferFeePct >= 20) flags.push(`GoPlus: High transfer fee (${transferFeePct}%)`);
    const blocked = nonTransferable || (transferFeePct !== null && transferFeePct >= 20);
    return {
      source: "GoPlus Security API",
      checkedAt,
      authorities: mintKnown || freezeKnown ? { mintRevoked: !mintActive, freezeRevoked: !freezeActive, checkedAt } : null,
      sellability: {
        state: blocked ? "blocked" : "unknown",
        source: "GoPlus Solana security",
        checkedAt,
        sellTax: transferFeePct,
      },
      thirdPartyRisk: {
        source: "GoPlus Security API",
        mint: address,
        score: null,
        risks: flags.map((name) => ({ name, level: "high", description: null })),
        materialFlag: flags.length > 0,
        fetchedAt: checkedAt,
      },
      holderCount: finNum(record.holder_count),
      top10HolderPct,
      evmContractAudit: null,
    };
  }

  const isHoneypot = gpBool(record.is_honeypot);
  const cannotSellAll = gpBool(record.cannot_sell_all);
  const openSource = gpBool(record.is_open_source);
  const isMintable = gpBool(record.is_mintable);
  const ownerChangeBalance = gpBool(record.owner_change_balance);
  const isProxy = gpBool(record.is_proxy);
  const hiddenOwner = gpBool(record.hidden_owner);
  const sellTax = gpTaxPct(record.sell_tax);
  const buyTax = gpTaxPct(record.buy_tax);
  const holderCount = finNum(record.holder_count);
  const holderRows = Array.isArray(record.holders) ? record.holders : [];
  const top10HolderPct = holderRows.length
    ? Math.round(holderRows.slice(0, 10).reduce((s, h) => s + (Number(h?.percent) || 0) * 100, 0) * 100) / 100
    : null;

  const flags = [];
  if (isHoneypot === true) flags.push("GoPlus: Honeypot detected");
  if (cannotSellAll === true) flags.push("GoPlus: Cannot sell entire balance");
  if (openSource === false) flags.push("GoPlus: Contract source unverified");
  if (isMintable === true) flags.push("GoPlus: Active mint privilege");
  if (ownerChangeBalance === true) flags.push("GoPlus: Owner can modify balances");
  if (hiddenOwner === true) flags.push("GoPlus: Hidden owner detected");
  if (isProxy === true) flags.push("GoPlus: Upgradable proxy contract");
  if (sellTax !== null && sellTax >= 20) flags.push(`GoPlus: High sell tax (${sellTax}%)`);

  const blocked = isHoneypot === true || cannotSellAll === true || (sellTax !== null && sellTax >= 20);
  const simPassed = !blocked && isHoneypot === false && cannotSellAll !== true && sellTax !== null && sellTax < 20;
  const complete = openSource !== null && isMintable !== null && ownerChangeBalance !== null && isHoneypot !== null;
  const ownerControlsClear = openSource === true && isMintable === false && ownerChangeBalance === false && hiddenOwner !== true && isProxy !== true;

  return {
    source: "GoPlus Security API",
    checkedAt,
    sellability: {
      state: blocked ? "blocked" : simPassed ? "simulation-passed" : "unknown",
      source: "GoPlus Security API",
      checkedAt,
      sellTax,
      buyTax,
      contractVerified: openSource,
    },
    thirdPartyRisk: {
      source: "GoPlus Security API",
      mint: address,
      score: null,
      risks: flags.map((name) => ({ name, level: blocked ? "critical" : "high", description: null })),
      materialFlag: flags.length > 0,
      fetchedAt: checkedAt,
    },
    holderCount,
    top10HolderPct,
    evmContractAudit: {
      source: "GoPlus Security API",
      checkedAt,
      complete,
      ownerControlsClear,
      openSource,
      isMintable,
      ownerChangeBalance,
      isProxy,
      hiddenOwner,
      holderCount,
      top10HolderPct,
      organicActivityVerified: holderCount !== null && holderCount >= 50 && flags.length === 0,
      materialFlag: flags.length > 0,
      flags,
    },
  };
}

function buildGoPlusAuthHeaders(token, preferredMode = null) {
  const trimmed = String(token ?? "").trim();
  const hasBearer = /^Bearer\s+/i.test(trimmed);
  const raw = trimmed.replace(/^Bearer\s+/i, "").trim();
  const bearer = "Bearer " + raw;
  const order = preferredMode === "bearer"
    ? [
        { mode: "bearer", value: bearer },
        { mode: "raw", value: raw },
      ]
    : preferredMode === "raw"
      ? [
          { mode: "raw", value: raw },
          { mode: "bearer", value: bearer },
        ]
      : hasBearer
        ? [
            { mode: "raw", value: raw },
            { mode: "bearer", value: bearer },
          ]
        : [
            { mode: "raw", value: raw },
            { mode: "bearer", value: bearer },
          ];
  const seen = new Set();
  return order.filter((item) => {
    if (!item.value || seen.has(item.value)) return false;
    seen.add(item.value);
    return true;
  });
}

export async function goplusTokenSecurity(chain, address, env = {}, { fetcher = (...a) => globalThis.fetch(...a), now = Date.now(), prior = null, tokenCache = null, timeout = 9000, probeAuthFormats = false } = {}) {
  if (env?.PREVIEW_MODE) return { ok: false, state: "preview-disabled", reason: "Disabled in preview mode", at: new Date(now).toISOString(), normalized: null, tokenCache };
  const evmId = GOPLUS_EVM_CHAINS[chain];
  if (!evmId && chain !== "solana") return { ok: false, state: "unsupported-chain", reason: "Unsupported GoPlus chain", at: new Date(now).toISOString(), normalized: null, tokenCache };
  if (Number.isFinite(prior?.retryAt) && prior.retryAt > now) {
    return { ok: false, state: "cooldown", reason: prior.reason ?? "GoPlus cooldown", retryAt: prior.retryAt, at: new Date(now).toISOString(), http: prior.http ?? null, normalized: null, tokenCache };
  }
  let auth = await goplusAccessToken(env, { fetcher, now, cached: tokenCache, timeout });
  if (!auth.ok) return { ...auth, normalized: null, tokenCache: null };
  let nextCache = { token: auth.token, expiresAt: auth.expiresAt, headerMode: auth.headerMode ?? tokenCache?.headerMode ?? null };
  const target = chain === "solana" ? address : String(address).toLowerCase();
  const url = chain === "solana"
    ? `https://api.gopluslabs.io/api/v1/solana/token_security?contract_addresses=${encodeURIComponent(target)}`
    : `https://api.gopluslabs.io/api/v1/token_security/${evmId}?contract_addresses=${encodeURIComponent(target)}`;
  const started = Date.now();
  const base = { at: new Date(now).toISOString(), source: "GoPlus Security API", tokenCache: nextCache };
  const isGoPlusAuthCode = (code) => code === 401 || code === 4011 || code === 4012 || code === 4022;
  const triedModes = [];
  const callWithHeader = async (headerValue, mode) => {
    triedModes.push(mode);
    const res = await fetcher(url, {
      method: "GET",
      redirect: "manual",
      headers: { Authorization: headerValue, Accept: "application/json", "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(timeout),
    });
    if (!res.ok) {
      let errPayload = null;
      try { errPayload = await boundedJSON(res); } catch { try { await res.body?.cancel(); } catch {} }
      return { resOk: false, http: res.status, retryAfter: res.headers?.get?.("retry-after"), payload: errPayload, mode };
    }
    const payload = await boundedJSON(res);
    return { resOk: true, http: res.status, payload, mode };
  };

  try {
    const candidates = buildGoPlusAuthHeaders(auth.token, nextCache.headerMode);
    let attempt = await callWithHeader(candidates[0].value, candidates[0].mode);

    const needsAuthRetry = (att) =>
      att.http === 401 || att.http === 403 || isGoPlusAuthCode(att.payload?.code);

    if (probeAuthFormats && needsAuthRetry(attempt) && candidates.length > 1) {
      for (const alt of candidates.slice(1)) {
        attempt = await callWithHeader(alt.value, alt.mode);
        if (!needsAuthRetry(attempt)) break;
      }
    }

    if (needsAuthRetry(attempt) && auth.state === "cached") {
      auth = await goplusAccessToken(env, { fetcher, now, cached: null, timeout });
      if (!auth.ok) return { ...auth, normalized: null, tokenCache: null };
      nextCache = { token: auth.token, expiresAt: auth.expiresAt, headerMode: null };
      base.tokenCache = nextCache;
      const freshCandidates = buildGoPlusAuthHeaders(auth.token, null);
      const freshLimit = probeAuthFormats ? freshCandidates.length : 1;
      for (let i = 0; i < freshLimit; i++) {
        attempt = await callWithHeader(freshCandidates[i].value, freshCandidates[i].mode);
        if (!needsAuthRetry(attempt)) break;
      }
    }

    const diag = {
      stage: "token-security",
      chain,
      http: attempt.http,
      code: attempt.payload?.code ?? null,
      headerMode: attempt.mode,
      triedModes,
      tokenHasBearerPrefix: /^Bearer\s+/i.test(String(auth.token ?? "")),
      tokenLength: String(auth.token ?? "").length,
    };

    if (!attempt.resOk) {
      const delay = retryDelay(attempt.http, attempt.retryAfter, now);
      const msg = typeof attempt.payload?.message === "string" ? attempt.payload.message.slice(0, 80) : "HTTP " + attempt.http;
      const authFailed = attempt.http === 401 || attempt.http === 403 || isGoPlusAuthCode(attempt.payload?.code);
      return {
        ...base,
        tokenCache: authFailed ? null : base.tokenCache,
        ok: false,
        state: "degraded",
        http: attempt.http,
        code: attempt.payload?.code ?? null,
        headerMode: attempt.mode,
        reason: msg,
        retryAt: delay ? now + delay : null,
        latencyMs: Date.now() - started,
        normalized: null,
        authDiagnostics: diag,
      };
    }

    const payload = attempt.payload;
    if (isGoPlusAuthCode(payload?.code)) {
      return {
        ...base,
        tokenCache: null,
        ok: false,
        state: "degraded",
        http: attempt.http,
        code: payload.code,
        reason: typeof payload?.message === "string" ? payload.message.slice(0, 80) : "GoPlus bearer token expired",
        latencyMs: Date.now() - started,
        normalized: null,
        authDiagnostics: diag,
      };
    }
    if (payload?.code !== 1 || !payload?.result) {
      return {
        ...base,
        ok: false,
        state: "degraded",
        http: attempt.http,
        code: payload?.code ?? null,
        reason: typeof payload?.message === "string" ? payload.message.slice(0, 80) : "GoPlus security lookup failed",
        latencyMs: Date.now() - started,
        normalized: null,
        authDiagnostics: diag,
      };
    }
    const confirmedCache = { token: auth.token, expiresAt: auth.expiresAt, headerMode: attempt.mode };
    const hasRecord = Boolean(payload.result[target] ?? payload.result[String(target).toLowerCase()]);
    return {
      ...base,
      tokenCache: confirmedCache,
      ok: true,
      state: "ok",
      headerMode: attempt.mode,
      unindexed: !hasRecord,
      latencyMs: Date.now() - started,
      normalized: normalizeGoPlusSecurity(payload, chain, target, now),
      authDiagnostics: diag,
    };
  } catch (e) {
    return { ...base, ok: false, state: "degraded", reason: errorCode(e), latencyMs: Date.now() - started, normalized: null, authDiagnostics: { stage: "token-security", chain, triedModes, error: errorCode(e) } };
  }
}

// ── 5. Telegram Mini App InitData Cryptographic Verification ────────────────
export async function verifyTelegramInitData(initData, botToken, { now = Date.now(), maxAgeSec = 86400 } = {}) {
  if (typeof initData !== "string" || !initData.trim() || typeof botToken !== "string" || !botToken.trim()) {
    return { valid: false, reason: "Missing initData or bot token", user: null, authDate: null, startParam: null };
  }
  const params = new URLSearchParams(initData);
  const receivedHash = params.get("hash");
  if (!receivedHash || !/^[0-9a-f]{64}$/i.test(receivedHash)) {
    return { valid: false, reason: "Missing or malformed Telegram signature hash", user: null, authDate: null, startParam: null };
  }
  params.delete("hash");
  const pairs = [];
  for (const [k, v] of [...params.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    pairs.push(`${k}=${v}`);
  }
  const checkString = pairs.join("\n");
  const secretKey = await hmacSha256Raw("WebAppData", botToken.trim());
  const computed = toHex(await hmacSha256Raw(secretKey, checkString));
  if (!timingSafeEqualHex(computed, receivedHash.toLowerCase())) {
    return { valid: false, reason: "Telegram initData signature mismatch", user: null, authDate: null, startParam: null };
  }
  const authDate = Number(params.get("auth_date"));
  const ageSec = Math.floor(now / 1000) - authDate;
  if (!Number.isFinite(authDate) || authDate <= 0 || ageSec > maxAgeSec || ageSec < -300) {
    return { valid: false, reason: "Telegram initData expired", user: null, authDate: Number.isFinite(authDate) ? authDate : null, startParam: null };
  }
  let user = null;
  try {
    const rawUser = params.get("user");
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      if (parsed && typeof parsed === "object") {
        user = { id: parsed.id ?? null, username: parsed.username ?? null, firstName: parsed.first_name ?? null, languageCode: parsed.language_code ?? null };
      }
    }
  } catch {}
  return { valid: true, reason: "verified", user, authDate, startParam: params.get("start_param") ?? null };
}

// ── 6. Provider Matrix & Status Summary (Zero Secret Exposure) ───────────────
export function buildProviderMatrix(env = {}, health = {}, extras = {}) {
  const preview = Boolean(env?.PREVIEW_MODE);
  const configured = {
    helius: Boolean(typeof env?.HELIUS_API_KEY === "string" && env.HELIUS_API_KEY.trim()),
    alchemy: Boolean(typeof env?.ALCHEMY_API_KEY === "string" && env.ALCHEMY_API_KEY.trim()),
    bitget: Boolean(typeof env?.BITGET_WEB3_API_KEY === "string" && env.BITGET_WEB3_API_KEY.trim() && typeof env?.BITGET_WEB3_API_SECRET === "string" && env.BITGET_WEB3_API_SECRET.trim()),
    goplus: Boolean(typeof env?.GOPLUS_APP_KEY === "string" && env.GOPLUS_APP_KEY.trim() && typeof env?.GOPLUS_APP_SECRET === "string" && env.GOPLUS_APP_SECRET.trim()),
    telegram: Boolean(typeof env?.TELEGRAM_BOT_TOKEN === "string" && env.TELEGRAM_BOT_TOKEN.trim() && /^\d+$/.test(String(env?.TELEGRAM_CHAT_ID ?? ""))),
  };
  const statusFor = (isConfigured, h) => preview ? "preview-disabled" : !isConfigured ? "unconfigured" : h?.state ?? "ready";
  const categoryFor = (isConfigured, h) => preview ? "preview-disabled" : !isConfigured ? "unconfigured" : h ? providerStatusCategory(h) : "configured";
  const aggregateChainHealth = (keys = []) => {
    const entries = keys.map((k) => [k, health[k]]).filter(([, h]) => Boolean(h));
    if (!entries.length) return null;
    const rank = { ok: 4, "unsupported-tx-version": 3, "slot-unavailable": 3, ready: 3, cooldown: 2, degraded: 1 };
    entries.sort(([, a], [, b]) => {
      const ra = rank[a?.state] ?? 0;
      const rb = rank[b?.state] ?? 0;
      if (ra !== rb) return rb - ra;
      return (Date.parse(b?.at ?? 0) || 0) - (Date.parse(a?.at ?? 0) || 0);
    });
    const best = entries[0][1];
    const chainStates = Object.fromEntries(keys.map((k) => {
      const s = health[k]?.state ?? null;
      return [k.split("-").pop(), (s === "unsupported-tx-version" || s === "slot-unavailable") ? "ok" : s];
    }));
    const normalizedBest = (best?.state === "unsupported-tx-version" || best?.state === "slot-unavailable")
      ? { ...best, state: "ok", authState: "authenticated", reason: best.reason ?? "Skipped non-legacy or pruned slot" }
      : best;
    return { ...normalizedBest, chainStates };
  };
  const entry = (base, h, isConfigured) => ({
    ...base,
    configured: isConfigured,
    state: statusFor(isConfigured, h),
    category: categoryFor(isConfigured, h),
    authenticated: isConfigured && !preview && (h?.state === "ok" || h?.state === "ready" || h?.authState === "authenticated"),
    authState: h?.authState ?? (isConfigured ? "configured" : "unconfigured"),
    rateLimited: Boolean(h?.rateLimited || h?.http === 429),
    latencyMs: Number.isFinite(h?.latencyMs) ? h.latencyMs : null,
    reason: h?.reason ?? null,
    lastCheckedAt: h?.at ?? null,
    ...(h?.chainStates ? { chainStates: h.chainStates } : {}),
  });
  const alchemyHealth = aggregateChainHealth(["alchemy-ethereum", "alchemy-bsc", "alchemy-solana"]);
  const goplusHealth = aggregateChainHealth(["goplus-bsc", "goplus-ethereum", "goplus-solana"]);
  return [
    entry({
      id: "helius",
      name: "Helius Solana RPC",
      role: "Primary Solana confirmed discovery, DAS metadata & curve marks",
      chains: ["solana"],
      auth: "API key header/query (HELIUS_API_KEY)",
      failover: "Alchemy Solana RPC -> PumpPortal",
      retryAt: extras.heliusRetryAt ?? health["helius-rpc"]?.retryAt ?? null,
    }, extras.heliusStatus ?? health["helius-rpc"], configured.helius),
    entry({
      id: "alchemy",
      name: "Alchemy Multi-Chain RPC & Token API",
      role: "ETH/BSC finalized pair logs, Token API metadata & Solana RPC failover",
      chains: ["solana", "bsc", "ethereum"],
      auth: "Endpoint path key (ALCHEMY_API_KEY)",
      failover: "PublicNode & dRPC (EVM) / Helius (Solana)",
      retryAt: extras.alchemyRetryAt ?? alchemyHealth?.retryAt ?? null,
    }, alchemyHealth, configured.alchemy),
    entry({
      id: "bitget-web3",
      name: "Bitget Web3 OpenAPI",
      role: "Authenticated multi-chain batch prices, liquidity & secondary token audit",
      chains: ["solana", "bsc", "ethereum"],
      auth: "HMAC-SHA256 Base64 (BITGET_WEB3_API_KEY + BITGET_WEB3_API_SECRET)",
      failover: "DEX Screener -> Jupiter Aggregate",
      retryAt: health["bitget-web3"]?.retryAt ?? null,
    }, health["bitget-web3"], configured.bitget),
    entry({
      id: "goplus",
      name: "GoPlus Security API",
      role: "Authenticated EVM contract audit, sell tax, honeypot & Solana SPL risk",
      chains: ["solana", "bsc", "ethereum"],
      auth: "SHA-1 OAuth2 bearer token (GOPLUS_APP_KEY + GOPLUS_APP_SECRET)",
      failover: "Honeypot.is (EVM) / RugCheck (Solana)",
      retryAt: goplusHealth?.retryAt ?? null,
    }, goplusHealth, configured.goplus),
    {
      id: "telegram",
      name: "Telegram Bot & Mini App",
      role: "Owner alerts, inline commands & authenticated WebApp dashboard",
      chains: ["solana", "bsc", "ethereum"],
      auth: "Bot token + WebAppData HMAC-SHA256 (TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID)",
      configured: configured.telegram,
      state: preview ? "disabled" : !configured.telegram ? "unconfigured" : extras.telegram?.state ?? "ready",
      category: preview ? "preview-disabled" : !configured.telegram ? "unconfigured" : extras.telegram?.state === "ok" ? "live" : extras.telegram?.state === "error" ? "degraded" : "authenticated",
      authenticated: configured.telegram && !preview,
      mode: extras.telegram?.mode ?? (preview ? "preview-disabled" : "polling"),
      webhookActive: Boolean(extras.telegram?.webhookActive),
      failover: "Bounded retry-after cooldown; no duplicate alert replay",
      retryAt: extras.telegramRetryAt ?? null,
    },
  ];
}
