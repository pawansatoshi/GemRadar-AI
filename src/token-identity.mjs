// GemRadar AI V9.2 — Deterministic Token Identity & Contract Validation Engine (Zero-LLM)
// Resolves EVM (Alchemy Token API + ERC-20 eth_call + Bitget fallback) and Solana (Helius DAS + Pump IDL + IPFS/Jupiter/Bitget).
// Validates token vs pair/pool contracts, caches permanently with bounded retries, and isolates unresolved assets cleanly.

import { PUMP } from "./chain.mjs";

const EVM_ADDR = /^0x[0-9a-fA-F]{40}$/;
const SOL_ADDR = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const ZERO_EVM = "0x0000000000000000000000000000000000000000";
const DEAD_EVM = "0x000000000000000000000000000000000000dead";
const SYSTEM_SOL = new Set([
  PUMP,
  "11111111111111111111111111111111",
  "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
  "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
  "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL",
]);

const RETRY_DELAYS_MS = Object.freeze([300000, 1200000, 7200000, 21600000, 86400000]);
const RESOLVED_TTL_MS = 7 * 86400000;

export const identityKey = (chain, mint) =>
  `${chain}:${chain === "solana" ? String(mint ?? "").trim() : String(mint ?? "").trim().toLowerCase()}`;

export function validateTokenAddress(chain, address) {
  if (!["solana", "bsc", "ethereum"].includes(chain) || typeof address !== "string") {
    return { valid: false, reason: "invalid-chain-or-type" };
  }
  const trimmed = address.trim();
  if (chain === "solana") {
    if (!SOL_ADDR.test(trimmed)) return { valid: false, reason: "invalid-solana-address" };
    if (SYSTEM_SOL.has(trimmed)) return { valid: false, reason: "system-or-program-address" };
    return { valid: true, normalized: trimmed };
  }
  if (!EVM_ADDR.test(trimmed)) return { valid: false, reason: "invalid-evm-address" };
  const lower = trimmed.toLowerCase();
  if (lower === ZERO_EVM || lower === DEAD_EVM) return { valid: false, reason: "zero-or-burn-address" };
  return { valid: true, normalized: lower };
}

export function sanitizeIdentityLabel(value, mint = "") {
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim();
  if (!cleaned) return null;
  const lower = cleaned.toLowerCase();
  if (
    lower === "unnamed token" ||
    lower === "unknown" ||
    lower === "unknown token" ||
    lower === "waiting for observations" ||
    lower === "pending" ||
    lower === "n/a" ||
    /^token\s+[a-z0-9]{4,}/i.test(cleaned)
  ) {
    return null;
  }
  const normMint = String(mint ?? "").trim().toLowerCase();
  if (normMint && (lower === normMint || lower === normMint.slice(0, 10) || lower === normMint.slice(0, 8))) {
    return null;
  }
  return cleaned;
}

export function isPoolMintMismatch(e) {
  if (!e || typeof e !== "object") return false;
  if (e.isPoolContract === true || e.identityStatus === "pool-mismatch") return true;
  const chain = e.network ?? "solana";
  const norm = (v) => (typeof v === "string" ? (chain === "solana" ? v.trim() : v.trim().toLowerCase()) : "");
  const mint = norm(e.mint);
  if (!mint) return false;
  const pairs = [
    norm(e.market?.pairAddress),
    norm(e.liveMarket?.pairAddress),
    norm(e.poolEvent?.pairAddress),
    norm(e.curveAddress),
  ].filter(Boolean);
  return pairs.includes(mint);
}

export function hasResolvedIdentity(e) {
  if (!e || typeof e !== "object" || isPoolMintMismatch(e)) return false;
  const v = validateTokenAddress(e.network ?? "solana", e.mint);
  if (!v.valid) return false;
  const name = sanitizeIdentityLabel(e.name, e.mint);
  const symbol = sanitizeIdentityLabel(e.symbol, e.mint);
  return Boolean(name || symbol);
}

function hexToBytes(hex) {
  const clean = String(hex ?? "").replace(/^0x/i, "").trim();
  if (!clean || clean.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(clean)) return null;
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function decodeAbiStringResult(hex) {
  const bytes = hexToBytes(hex);
  if (!bytes || bytes.length < 32) return null;
  const decoder = new TextDecoder("utf-8", { fatal: false });
  // Dynamic ABI string: first 32 bytes = offset (commonly 0x20), second 32 bytes = byte length
  if (bytes.length >= 64) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const offset = Number(view.getBigUint64(24, false));
    if (offset >= 32 && offset + 32 <= bytes.length) {
      const len = Number(view.getBigUint64(offset + 24, false));
      if (len > 0 && len <= 256 && offset + 32 + len <= bytes.length) {
        return decoder.decode(bytes.slice(offset + 32, offset + 32 + len)).replace(/\0+$/g, "").trim() || null;
      }
    }
  }
  // Fixed bytes32 string fallback (e.g. MKR and older tokens)
  const trimmed = bytes.slice(0, 32);
  let end = trimmed.length;
  while (end > 0 && trimmed[end - 1] === 0) end--;
  if (end === 0) return null;
  return decoder.decode(trimmed.slice(0, end)).replace(/\0+$/g, "").trim() || null;
}

export function decodeAbiUint8Result(hex) {
  const clean = String(hex ?? "").replace(/^0x/i, "").trim();
  if (!clean || !/^[0-9a-fA-F]{1,64}$/.test(clean)) return null;
  const val = Number.parseInt(clean.slice(-8), 16);
  return Number.isInteger(val) && val >= 0 && val <= 36 ? val : null;
}

function decodeAbiAddressResult(hex) {
  const clean = String(hex ?? "").replace(/^0x/i, "").trim().toLowerCase();
  if (clean.length !== 64 || !/^[0-9a-f]{64}$/.test(clean)) return null;
  const addr = "0x" + clean.slice(24);
  return addr !== ZERO_EVM ? addr : null;
}

export async function erc20ContractMetadata(chain, rpcCall, address) {
  const v = validateTokenAddress(chain, address);
  if (!v.valid || chain === "solana" || typeof rpcCall !== "function") {
    return { ok: false, isPoolContract: false, name: null, symbol: null, decimals: null };
  }
  const to = v.normalized;
  const call = async (data) => {
    try {
      return await rpcCall(chain, "eth_call", [{ to, data }, "latest"]);
    } catch {
      return null;
    }
  };
  const [nameHex, symbolHex, decimalsHex, token0Hex, token1Hex] = await Promise.all([
    call("0x06fdde03"), // name()
    call("0x95d89b41"), // symbol()
    call("0x313ce567"), // decimals()
    call("0x0dfe1681"), // token0() — present on Uniswap/Pancake LP pairs
    call("0xd21220a7"), // token1() — present on Uniswap/Pancake LP pairs
  ]);
  const token0 = decodeAbiAddressResult(token0Hex);
  const token1 = decodeAbiAddressResult(token1Hex);
  const isPoolContract = Boolean(token0 && token1 && token0 !== token1);
  const name = sanitizeIdentityLabel(decodeAbiStringResult(nameHex), to)?.slice(0, 80) ?? null;
  const symbol = sanitizeIdentityLabel(decodeAbiStringResult(symbolHex), to)?.slice(0, 24) ?? null;
  const decimals = decodeAbiUint8Result(decimalsHex);
  return {
    ok: Boolean(!isPoolContract && (name || symbol || decimals !== null)),
    isPoolContract,
    token0,
    token1,
    name: name?.slice(0, 80) ?? null,
    symbol: symbol?.slice(0, 24) ?? null,
    decimals,
    source: "ERC-20 eth_call",
  };
}

export async function resolveTokenIdentity({
  chain,
  mint,
  candidate = null,
  cacheEntry = null,
  alchemyMetadataFn = null,
  evmRpcCallFn = null,
  heliusAssetFn = null,
  jupiterLookupFn = null,
  bitgetLookupFn = null,
  now = Date.now(),
} = {}) {
  const validation = validateTokenAddress(chain, mint);
  const k = identityKey(chain, mint);
  if (!validation.valid) {
    return {
      key: k,
      chain,
      mint,
      status: "unsupported",
      reason: validation.reason,
      name: null,
      symbol: null,
      decimals: null,
      isPoolContract: false,
      source: "Address validation",
      tries: 5,
      updatedAt: new Date(now).toISOString(),
      retryAt: now + RESOLVED_TTL_MS,
      fromCache: false,
    };
  }
  const normalizedMint = validation.normalized;
  if (candidate && isPoolMintMismatch({ ...candidate, network: chain, mint: normalizedMint })) {
    return {
      key: k,
      chain,
      mint: normalizedMint,
      status: "pool-mismatch",
      reason: "Pair or curve address matches mint",
      name: null,
      symbol: null,
      decimals: null,
      isPoolContract: true,
      source: "Pool vs token validation",
      tries: 5,
      updatedAt: new Date(now).toISOString(),
      retryAt: now + RESOLVED_TTL_MS,
      fromCache: false,
    };
  }

  let name = sanitizeIdentityLabel(candidate?.name, normalizedMint)?.slice(0, 80) ?? null;
  let symbol = sanitizeIdentityLabel(candidate?.symbol, normalizedMint)?.slice(0, 24) ?? null;
  let decimals =
    Number.isInteger(candidate?.decimals) && candidate.decimals >= 0 && candidate.decimals <= 36
      ? candidate.decimals
      : Number.isInteger(candidate?.jupiterAudit?.decimals)
        ? candidate.jupiterAudit.decimals
        : null;
  let source = name || symbol ? (candidate?.source ?? "Candidate observation") : null;
  let links = [];

  if (cacheEntry) {
    const cachedAt = Date.parse(cacheEntry.updatedAt ?? "");
    const cName = sanitizeIdentityLabel(cacheEntry.name, normalizedMint);
    const cSymbol = sanitizeIdentityLabel(cacheEntry.symbol, normalizedMint);
    if (!name && cName) name = cName;
    if (!symbol && cSymbol) symbol = cSymbol;
    if (decimals === null && Number.isInteger(cacheEntry.decimals)) decimals = cacheEntry.decimals;
    if (cacheEntry.status === "pool-mismatch" || cacheEntry.isPoolContract) {
      return { ...cacheEntry, key: k, mint: normalizedMint, fromCache: true };
    }
    if ((name && symbol) || (cacheEntry.status === "resolved" && (name || symbol) && Number.isFinite(cachedAt) && now - cachedAt < RESOLVED_TTL_MS)) {
      return {
        key: k,
        chain,
        mint: normalizedMint,
        status: "resolved",
        reason: null,
        name,
        symbol,
        decimals,
        isPoolContract: false,
        source: cacheEntry.source ?? source ?? "Identity cache",
        tries: cacheEntry.tries ?? 0,
        updatedAt: cacheEntry.updatedAt ?? new Date(now).toISOString(),
        retryAt: now + RESOLVED_TTL_MS,
        fromCache: true,
      };
    }
    if (["unsupported", "pending"].includes(cacheEntry.status) && ((cacheEntry.tries ?? 0) >= 5 || (Number.isFinite(cacheEntry.retryAt) && cacheEntry.retryAt > now))) {
      return {
        ...cacheEntry,
        key: k,
        mint: normalizedMint,
        name: name ?? cacheEntry.name ?? null,
        symbol: symbol ?? cacheEntry.symbol ?? null,
        decimals: decimals ?? cacheEntry.decimals ?? null,
        fromCache: true,
      };
    }
  }

  let isPoolContract = false;
  if (chain === "solana") {
    if ((!name || !symbol || decimals === null) && typeof heliusAssetFn === "function") {
      try {
        const asset = await heliusAssetFn(normalizedMint);
        if (asset?.id === normalizedMint) {
          const md = asset.content?.metadata ?? {};
          const lnk = asset.content?.links ?? {};
          const hn = sanitizeIdentityLabel(md.name, normalizedMint);
          const hs = sanitizeIdentityLabel(md.symbol, normalizedMint);
          const hd = asset.token_info?.decimals;
          if (!name && hn) name = hn.slice(0, 80);
          if (!symbol && hs) symbol = hs.slice(0, 24);
          if (decimals === null && Number.isInteger(hd) && hd >= 0 && hd <= 18) decimals = hd;
          links = [lnk.external_url, lnk.website, lnk.twitter, lnk.x, lnk.telegram, lnk.discord, md.external_url, md.website, md.twitter, md.telegram]
            .filter((x) => typeof x === "string" && x.trim())
            .slice(0, 12);
          if (hn || hs) source = "Helius DAS getAsset";
        }
      } catch {}
    }
    if ((!name || !symbol) && typeof bitgetLookupFn === "function") {
      try {
        const bg = await bitgetLookupFn(chain, normalizedMint);
        const bn = sanitizeIdentityLabel(bg?.name, normalizedMint);
        const bs = sanitizeIdentityLabel(bg?.symbol, normalizedMint);
        if (!name && bn) name = bn.slice(0, 80);
        if (!symbol && bs) symbol = bs.slice(0, 24);
        if ((bn || bs) && !source) source = "Bitget Web3 token metadata";
      } catch {}
    }
    if ((!name || !symbol) && typeof jupiterLookupFn === "function") {
      try {
        const jup = await jupiterLookupFn(normalizedMint);
        const jn = sanitizeIdentityLabel(jup?.name, normalizedMint);
        const js = sanitizeIdentityLabel(jup?.symbol, normalizedMint);
        if (!name && jn) name = jn.slice(0, 80);
        if (!symbol && js) symbol = js.slice(0, 24);
        if (decimals === null && Number.isInteger(jup?.decimals)) decimals = jup.decimals;
        if ((jn || js) && !source) source = "Jupiter token registry";
      } catch {}
    }
  } else {
    if ((!name || !symbol || decimals === null) && typeof alchemyMetadataFn === "function") {
      try {
        const md = await alchemyMetadataFn(chain, normalizedMint);
        if (md?.ok && md.data) {
          const an = sanitizeIdentityLabel(md.data.name, normalizedMint);
          const as = sanitizeIdentityLabel(md.data.symbol, normalizedMint);
          if (!name && an) name = an.slice(0, 80);
          if (!symbol && as) symbol = as.slice(0, 24);
          if (decimals === null && Number.isInteger(md.data.decimals)) decimals = md.data.decimals;
          if (an || as) source = md.data.source ?? `Alchemy ${chain} Token API`;
        }
      } catch {}
    }
    if ((!name || !symbol || decimals === null) && typeof evmRpcCallFn === "function") {
      try {
        const erc = await erc20ContractMetadata(chain, evmRpcCallFn, normalizedMint);
        if (erc.isPoolContract) {
          isPoolContract = true;
        } else {
          if (!name && erc.name) name = erc.name;
          if (!symbol && erc.symbol) symbol = erc.symbol;
          if (decimals === null && Number.isInteger(erc.decimals)) decimals = erc.decimals;
          if ((erc.name || erc.symbol) && !source) source = erc.source;
        }
      } catch {}
    }
    if (!isPoolContract && (!name || !symbol) && typeof bitgetLookupFn === "function") {
      try {
        const bg = await bitgetLookupFn(chain, normalizedMint);
        const bn = sanitizeIdentityLabel(bg?.name, normalizedMint);
        const bs = sanitizeIdentityLabel(bg?.symbol, normalizedMint);
        if (!name && bn) name = bn.slice(0, 80);
        if (!symbol && bs) symbol = bs.slice(0, 24);
        if ((bn || bs) && !source) source = "Bitget Web3 token metadata";
      } catch {}
    }
  }

  if (isPoolContract) {
    return {
      key: k,
      chain,
      mint: normalizedMint,
      status: "pool-mismatch",
      reason: "Contract implements LP token0()/token1() rather than ERC-20 token",
      name: null,
      symbol: null,
      decimals: null,
      isPoolContract: true,
      source: "ERC-20 / LP validation",
      tries: (cacheEntry?.tries ?? 0) + 1,
      updatedAt: new Date(now).toISOString(),
      retryAt: now + RESOLVED_TTL_MS,
      fromCache: false,
    };
  }

  const resolved = Boolean(name || symbol);
  const tries = resolved ? 0 : (cacheEntry?.tries ?? 0) + 1;
  const status = resolved ? "resolved" : tries >= 5 ? "unsupported" : "pending";
  const retryDelay = resolved
    ? RESOLVED_TTL_MS
    : RETRY_DELAYS_MS[Math.min(RETRY_DELAYS_MS.length - 1, Math.max(0, tries - 1))];

  return {
    key: k,
    chain,
    mint: normalizedMint,
    status,
    reason: resolved ? null : "Metadata unresolved after provider checks",
    name,
    symbol,
    decimals,
    isPoolContract: false,
    source: source ?? "Identity probe",
    links,
    tries,
    updatedAt: new Date(now).toISOString(),
    retryAt: now + retryDelay,
    fromCache: false,
  };
}
