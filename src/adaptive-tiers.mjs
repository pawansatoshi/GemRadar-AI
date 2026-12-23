// Deterministic Hot / Warm / Cold Adaptive Research Tier Engine (Zero-LLM)
// Prioritizes 20-30 active candidates across chains while preserving broad history and preventing starvation.
import { marketSample } from "./early-alpha.mjs";
import { hasResolvedIdentity, isPoolMintMismatch } from "./token-identity.mjs";
import { key } from "./ranking.mjs";
import { earlyRejection } from "./intelligence-modules.mjs";

export const HOT_CAP = 28;
export const WARM_CAP = 72;
export const CHAINS = Object.freeze(["solana", "bsc", "ethereum"]);
const FRESH_WINDOW_MS = 180000;
const MARKET_FRESH_MS = 240000;

const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const validTs = (iso) => {
  const ts = Date.parse(iso ?? "");
  return Number.isFinite(ts) ? ts : null;
};

export function candidateTierScore(e, { now = Date.now(), protectedKeys = new Set(), watchlist = new Set() } = {}) {
  if (!e || typeof e !== "object" || isPoolMintMismatch(e)) return -1;
  const k = key(e);
  if (e.hardBlocked || e.tier === "RISK_BLOCKED") return -10;
  let score = 0;
  if (protectedKeys.has(k)) score += 60;
  if (watchlist.has(k)) score += 55;
  if (hasResolvedIdentity(e)) score += 20;
  if (e.network !== "solana") score += 18; // Anti-starvation balance for smaller BNB/ETH sets
  const m = e.liveMarket ?? e.market ?? {};
  const liq = num(m.liquidityUsd) ?? 0;
  const vol5m = num(m.volume5m) ?? 0;
  const vol24 = num(m.volume24h) ?? 0;
  if (liq >= 25000) score += 26;
  else if (liq >= 5000) score += 18;
  else if (liq > 0) score += 8;
  if (vol5m >= 1000 || vol24 >= 20000) score += 18;
  else if (vol5m > 0 || vol24 > 0) score += 8;
  if ((e.assessment?.total ?? 0) >= 60) score += 20;
  else if ((e.assessment?.total ?? 0) >= 40) score += 10;
  if (e.evmContractAudit || e.thirdPartyRisk || e.authorities) score += 8;
  const lastSeen = validTs(e.lastSeen) ?? validTs(e.observedAt) ?? 0;
  const ageMin = Math.max(0, (now - lastSeen) / 60000);
  if (ageMin <= 60) score += 16;
  else if (ageMin <= 360) score += 8;
  else if (ageMin >= 1440 && !protectedKeys.has(k) && !watchlist.has(k)) score -= 18;
  return score;
}

export function classifyResearchTiers(rows = [], optionsOrNow = {}, maybeOpts = {}) {
  const opts = typeof optionsOrNow === "number" ? { ...maybeOpts, now: optionsOrNow } : (optionsOrNow ?? {});
  const { now = Date.now(), protectedKeys: rawProt = new Set(), watchlist: rawWatch = new Set(), hotCap = HOT_CAP, warmCap = WARM_CAP } = opts;
  const protectedKeys = rawProt instanceof Set ? rawProt : new Set(Array.isArray(rawProt) ? rawProt : []);
  const watchlist = rawWatch instanceof Set ? rawWatch : new Set(Array.isArray(rawWatch) ? rawWatch : []);
  const valid = (Array.isArray(rows) ? rows : []).filter((e) => e && e.mint && !isPoolMintMismatch(e));
  const scored = valid
    .map((e) => ({
      entry: e,
      key: key(e),
      score: candidateTierScore(e, { now, protectedKeys, watchlist }),
    }))
    .filter((item) => item.score >= 0)
    .sort((a, b) => b.score - a.score || (validTs(b.entry.lastSeen) ?? 0) - (validTs(a.entry.lastSeen) ?? 0));

  const hot = [];
  const hotKeys = new Set();
  for (const chain of CHAINS) {
    const chainPicks = scored.filter((item) => item.entry.network === chain).slice(0, 4);
    for (const pick of chainPicks) {
      if (hot.length < hotCap && !hotKeys.has(pick.key)) {
        hot.push(pick.entry);
        hotKeys.add(pick.key);
      }
    }
  }
  for (const item of scored) {
    if (hot.length >= hotCap) break;
    if (!hotKeys.has(item.key)) {
      hot.push(item.entry);
      hotKeys.add(item.key);
    }
  }

  const warm = [];
  const cold = [];
  for (const item of scored) {
    if (hotKeys.has(item.key)) continue;
    if (warm.length < warmCap) warm.push(item.entry);
    else cold.push(item.entry);
  }
  const blocked = valid.filter((e) => e.hardBlocked || e.tier === "RISK_BLOCKED");

  return { hot, warm, cold, blocked, hotKeys };
}

export function isFreshSample(e, now = Date.now(), windowMs = MARKET_FRESH_MS) {
  const s = marketSample(e, now);
  if (!s?.at || !(s.price > 0) || /aggregate liquidity/i.test(String(s.source ?? ""))) return false;
  const ts = Date.parse(s.at);
  return Number.isFinite(ts) && ts <= now && now - ts <= windowMs;
}

export function hotBatchForMarket(rows = [], now = Date.now(), { protectedKeys = new Set(), watchlist = new Set(), limit = 28, windowMs = FRESH_WINDOW_MS, minPerChain = 6, includeCold = 0 } = {}) {
  const { hot, warm, cold } = classifyResearchTiers(rows, { now, protectedKeys, watchlist });
  const isStale = (e) => !isFreshSample(e, now, windowMs);
  const ageOf = (e) => {
    const ts = validTs(e?.liveMarket?.checkedAt ?? e?.market?.checkedAt);
    return ts !== null ? now - ts : Infinity;
  };
  // Priceable, liquid, security-eligible candidates fill priority slots first.
  // Confirmed high-risk and low-quality rows move to the low-frequency observation list.
  const eligible = (e) => earlyRejection(e, now).tier === "research";
  const priced = (e) => {
    const m = e?.liveMarket ?? e?.market;
    return Number.isFinite(m?.priceUsd) && m.priceUsd > 0;
  };
  // Keep the tier score order for Hot so high-liquidity assets are refreshed every cycle.
  // Oldest-first rotation stays on Warm/Cold to prevent starvation of the long tail.
  const staleHot = hot.filter((e) => isStale(e) && eligible(e)).sort((a, b) => Number(priced(b)) - Number(priced(a)));
  const staleWarm = warm.filter((e) => isStale(e) && eligible(e)).sort((a, b) => Number(priced(b)) - Number(priced(a)) || ageOf(b) - ageOf(a));
  const staleCold = includeCold > 0 ? cold.filter((e) => isStale(e) && eligible(e)).sort((a, b) => Number(priced(b)) - Number(priced(a)) || ageOf(b) - ageOf(a)) : [];
  const pool = [...staleHot, ...staleWarm];
  const picked = [];
  const seen = new Set();
  const add = (e) => {
    const k = key(e);
    if (seen.has(k) || picked.length >= limit) return;
    seen.add(k);
    picked.push(e);
  };
  const floor = Math.max(0, Math.min(minPerChain, Math.floor(limit / CHAINS.length)));
  if (floor > 0) {
    for (const chain of CHAINS) {
      let count = 0;
      for (const e of pool) {
        if (count >= floor || picked.length >= limit) break;
        if (e.network === chain && !seen.has(key(e))) {
          add(e);
          count++;
        }
      }
    }
  }
  const coldReserve = Math.min(staleCold.length, Math.max(0, includeCold), Math.max(0, Math.floor(limit / 4)));
  const mainCap = Math.max(picked.length, limit - coldReserve);
  for (const e of pool) {
    if (picked.length >= mainCap) break;
    add(e);
  }
  for (const e of staleCold) {
    if (picked.length >= limit) break;
    add(e);
  }
  for (const e of pool) {
    if (picked.length >= limit) break;
    add(e);
  }
  return picked;
}

export function needsAudit(e, now = Date.now()) {
  if (!e || e.hardBlocked || isPoolMintMismatch(e)) return false;
  const ageLimit = 6 * 3600000;
  const secAt = validTs(e.thirdPartyRisk?.fetchedAt ?? e.evmContractAudit?.checkedAt);
  const hasSec = Boolean(e.thirdPartyRisk || e.evmContractAudit) && (secAt === null || now - secAt < ageLimit);
  const sellState = e.sellability?.state ?? "unknown";
  const hasSell = sellState !== "unknown";
  if (e.network === "solana") {
    const hasAuth = Boolean(e.authorities?.mintRevoked !== undefined && e.authorities?.freezeRevoked !== undefined);
    return !hasSec || !hasAuth || !hasSell;
  }
  return !hasSec || !hasSell;
}

export function hotBatchForAudit(rows = [], now = Date.now(), { protectedKeys = new Set(), watchlist = new Set(), limit = 3 } = {}) {
  const { hot, warm } = classifyResearchTiers(rows, { now, protectedKeys, watchlist });
  const pool = [...hot, ...warm].filter((e) => needsAudit(e, now));
  const picks = [];
  const used = new Set();
  for (const chain of CHAINS) {
    if (picks.length >= limit) break;
    const match = pool.find((e) => e.network === chain && !used.has(key(e)));
    if (match) {
      picks.push(match);
      used.add(key(match));
    }
  }
  for (const e of pool) {
    if (picks.length >= limit) break;
    const k = key(e);
    if (!used.has(k)) {
      picks.push(e);
      used.add(k);
    }
  }
  return picks;
}

export function tierSummary(rows = [], arg2 = new Set(), arg3 = new Set(), arg4 = Date.now()) {
  const isNewSig = typeof arg2 === "number";
  const now = isNewSig ? arg2 : arg4;
  const opts = isNewSig ? (arg3 && typeof arg3 === "object" && !(arg3 instanceof Set) ? arg3 : {}) : {};
  const protectedKeys = isNewSig ? (opts.protectedKeys ?? new Set()) : arg2;
  const watchlist = isNewSig ? (opts.watchlist ?? new Set()) : arg3;
  const { hot, warm, cold, blocked } = classifyResearchTiers(rows, { now, protectedKeys, watchlist });
  const hotFresh = hot.filter((e) => isFreshSample(e, now, MARKET_FRESH_MS)).length;
  const hotPct = hot.length ? Math.round((hotFresh / hot.length) * 1000) / 10 : 0;
  const byChain = Object.fromEntries(CHAINS.map((chain) => {
    const chainHot = hot.filter((e) => e.network === chain);
    const chainHotFresh = chainHot.filter((e) => isFreshSample(e, now, MARKET_FRESH_MS)).length;
    return [chain, { hot: chainHot.length, hotFresh: chainHotFresh, warm: warm.filter((e) => e.network === chain).length, cold: cold.filter((e) => e.network === chain).length }];
  }));
  return {
    hotCap: HOT_CAP,
    warmCap: WARM_CAP,
    hotCount: hot.length,
    warmCount: warm.length,
    coldCount: cold.length,
    blockedCount: blocked.length,
    hotCohort: {
      total: hot.length,
      fresh: hotFresh,
      pct: hotPct,
      freshPct: hotPct,
      targetWindowSec: FRESH_WINDOW_MS / 1000,
      byChain,
    },
  };
}
