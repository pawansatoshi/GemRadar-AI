// Eight deterministic, evidence-only intelligence modules, early rejection,
// priority selection and separate freshness accounting. Zero external calls.
import { hasResolvedIdentity } from "./token-identity.mjs";

export const INTELLIGENCE_MODULES = Object.freeze([
  "developer", "liquidity", "holders", "volume", "social", "sellability", "utility", "momentum",
]);

const finite = (v) => typeof v === "number" && Number.isFinite(v);
const pos = (v) => finite(v) && v > 0;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const round = (v) => Math.round(v * 10) / 10;
const stamp = (v) => { const t = Date.parse(v ?? ""); return Number.isFinite(t) ? t : null; };

function marketOf(e, now = Date.now()) {
  const list = [e?.liveMarket, e?.market].filter((m) => m && typeof m === "object");
  const fresh = list.filter((m) => { const t = stamp(m.checkedAt); return t !== null && t <= now && pos(m.priceUsd); });
  fresh.sort((a, b) => stamp(b.checkedAt) - stamp(a.checkedAt));
  return fresh[0] ?? list.find((m) => pos(m.priceUsd)) ?? list[0] ?? {};
}

function socialLinks(e, m) {
  const m2 = e?.liveMarket ?? e?.market ?? {};
  const set = new Set();
  const add = (u) => { if (typeof u === "string" && /^https?:\/\//i.test(u.trim())) set.add(u.trim()); };
  const claims = m2.socialClaims ?? e?.socialClaims ?? e?.liveMarket?.socialClaims;
  for (const w of claims?.websites ?? []) add(w?.url ?? w);
  for (const s of claims?.socials ?? []) add(s?.url ?? s);
  const social = e?.socialEvidence ?? e?.publicSocial ?? {};
  if (typeof social === "object") { add(social.website); add(social.x); add(social.telegram); for (const l of social.links ?? []) add(l?.url ?? l); }
  for (const l of e?.providerSocial?.links ?? []) add(l);
  for (const l of Object.values(e?.listed ?? {})) add(l);
  for (const l of e?.metadataClaims?.links ?? []) add(l?.url ?? l);
  void m;
  return [...set];
}

function moduleOut(id, label, parts, missing) {
  const known = parts.filter((p) => finite(p.points));
  const score = known.length ? round(known.reduce((s, p) => s + p.points, 0)) : null;
  const max = parts.reduce((s, p) => s + p.max, 0);
  const coveragePct = max ? round((known.reduce((s, p) => s + p.max, 0) / max) * 100) : 0;
  let state = "unknown";
  if (parts.some((p) => p.status === "fail")) state = "fail";
  else if (score === null) state = "unknown";
  else if (parts.some((p) => p.status === "warn") || coveragePct < 60) state = "warn";
  else state = "pass";
  return {
    id, label, score, state, coveragePct,
    evidence: parts.map((p) => ({ label: p.label, status: p.status, detail: p.detail, points: finite(p.points) ? round(p.points) : null, max: p.max })),
    missing: missing.filter(Boolean),
  };
}

const part = (label, max, fraction, detail, status) => ({
  label, max,
  points: fraction === null ? null : round(max * clamp01(fraction)),
  detail,
  status: status ?? (fraction === null ? "unknown" : fraction <= 0 ? "fail" : fraction < 0.6 ? "warn" : "pass"),
});

export function intelligenceModules(e, now = Date.now()) {
  const m = marketOf(e, now);
  const chain = e?.network ?? "solana";
  const auth = e?.authorities ?? {};
  const audit = e?.evmContractAudit ?? {};
  const sell = e?.sellability ?? {};
  const holders = e?.holders ?? {};
  const devHistory = e?.devHistory ?? e?.creatorHistory ?? {};
  const shares = e?.providerShares ?? {};
  const top10 = finite(holders.top10OwnerPct) ? holders.top10OwnerPct : finite(e?.top10OwnerPct) ? e.top10OwnerPct : finite(shares.top10) ? shares.top10 : null;
  const creator = finite(e?.creatorHoldingPct) ? e.creatorHoldingPct : finite(e?.devHolderPct) ? e.devHolderPct : finite(shares.dev) ? shares.dev : null;
  const insider = finite(e?.insiderPct) ? e.insiderPct : finite(shares.insider) ? shares.insider : null;
  const sniper = finite(e?.sniperPct) ? e.sniperPct : finite(shares.sniper) ? shares.sniper : null;
  const holderCount = finite(holders.holderCount) ? holders.holderCount : finite(holders.count) ? holders.count : finite(m.holders) ? m.holders : null;
  const liq = finite(m.liquidityUsd) ? m.liquidityUsd : finite(e?.curveValue?.realQuoteReservesUsd) ? e.curveValue.realQuoteReservesUsd : null;
  const curve = chain === "solana" && e?.onChainCurve?.complete === false;
  const minLiq = curve ? 500 : 5000;
  const rugs = finite(devHistory.rugs) ? devHistory.rugs : null;
  const launches = finite(devHistory.launches) ? devHistory.launches : null;
  const links = socialLinks(e, m);

  const developer = moduleOut("developer", "Developer", [
    part("Rug history", 35, rugs === null ? null : rugs === 0 ? 1 : 0, rugs === null ? "Deployer history not indexed" : `${rugs} prior rug(s)`, rugs === null ? undefined : rugs > 0 ? "fail" : "pass"),
    part("Creator holding", 30, creator === null ? null : creator <= 5 ? 1 : creator <= 10 ? 0.4 : 0, creator === null ? "Creator share unknown" : `${creator.toFixed(1)}% held by creator`, creator === null ? undefined : creator > 10 ? "fail" : creator > 5 ? "warn" : "pass"),
    part("Contract authority", 35, chain === "solana"
      ? (auth.mintRevoked === true && auth.freezeRevoked === true ? 1 : auth.mintRevoked === false || auth.freezeRevoked === false ? 0 : null)
      : (audit.complete === true && audit.ownerControlsClear === true ? 1 : audit.ownerControlsClear === false ? 0 : null),
    chain === "solana" ? "Mint/freeze authority" : "Owner controls"),
  ], [rugs === null && "Developer history", creator === null && "Creator holding", !e?.authorities && !e?.evmContractAudit && "Contract authority"]);

  const liquidity = moduleOut("liquidity", "Liquidity", [
    part("Pool depth", 55, liq === null ? null : liq >= minLiq ? clamp01(0.5 + 0.5 * Math.min(1, Math.log10(liq / minLiq + 1) / 2)) : 0, liq === null ? "Liquidity unavailable" : `$${Math.round(liq).toLocaleString()}${curve ? " curve reserves" : " DEX liquidity"}`, liq === null ? undefined : liq < minLiq ? "fail" : "pass"),
    part("Liquidity growth", 25, pos(e?.liquidity1h) && pos(liq) ? (liq >= e.liquidity1h ? 1 : liq >= e.liquidity1h * 0.7 ? 0.4 : 0) : null, "Same-venue 1h liquidity change"),
    part("LP lock / curve", 20, curve ? 1 : finite(e?.lpLock?.lockedPct) ? clamp01(e.lpLock.lockedPct / 90) : finite(e?.lpLockedPct) ? clamp01(e.lpLockedPct / 90) : null, curve ? "Bonding curve stage" : "LP lock status"),
  ], [liq === null && "Liquidity", !pos(e?.liquidity1h) && "Liquidity growth", !curve && !finite(e?.lpLock?.lockedPct) && !finite(e?.lpLockedPct) && "LP lock"]);

  const holdersM = moduleOut("holders", "Holders", [
    part("Top 10 concentration", 40, top10 === null ? null : clamp01((40 - top10) / 20), top10 === null ? "Top 10 share unknown" : `Top 10 hold ${top10.toFixed(1)}%`, top10 === null ? undefined : top10 > 40 ? "fail" : top10 > 20 ? "warn" : "pass"),
    part("Holder depth", 25, holderCount === null ? null : clamp01(Math.log10(Math.max(1, holderCount) / 10) / 2), holderCount === null ? "Holder count unknown" : `${holderCount} holders`),
    part("Insiders & snipers", 20, insider === null || sniper === null ? null : clamp01(1 - Math.max(insider / 15, sniper / 20)), "Observed clusters"),
    part("Holder growth", 15, pos(e?.holders1h) && pos(holderCount) ? (holderCount >= e.holders1h ? 1 : 0.3) : null, "Same-source 1h holder change"),
  ], [top10 === null && "Top 10 share", holderCount === null && "Holder count", (insider === null || sniper === null) && "Insider/sniper clusters"]);

  const buys = finite(m.buys24h) ? m.buys24h : finite(m.buys5m) ? m.buys5m : finite(e?.buys24h) ? e.buys24h : null;
  const sells = finite(m.sells24h) ? m.sells24h : finite(m.sells5m) ? m.sells5m : finite(e?.sells24h) ? e.sells24h : null;
  const vol24 = finite(m.volume24h) ? m.volume24h : finite(e?.volume24h) ? e.volume24h : null;
  const vol5 = finite(m.volume5m) ? m.volume5m : finite(e?.volume5m) ? e.volume5m : null;
  const volumeM = moduleOut("volume", "Volume", [
    part("24h turnover", 40, vol24 === null ? null : vol24 >= 20000 ? 1 : vol24 >= 5000 ? 0.6 : vol24 > 0 ? 0.3 : 0, vol24 === null ? "24h volume unavailable" : `$${Math.round(vol24).toLocaleString()} 24h`),
    part("5m activity", 25, vol5 === null ? null : vol5 >= 1000 ? 1 : vol5 > 0 ? 0.4 : 0, vol5 === null ? "5m volume unavailable" : `$${Math.round(vol5).toLocaleString()} 5m`),
    part("Buy pressure", 35, buys !== null && sells !== null && buys + sells > 0 ? buys / (buys + sells) : null, buys !== null && sells !== null ? `${buys} buys / ${sells} sells` : "Buy/sell counts unavailable"),
  ], [vol24 === null && "24h volume", vol5 === null && "5m volume", (buys === null || sells === null) && "Buy/sell counts"]);

  const socialM = moduleOut("social", "Social", [
    part("Official links", 60, links.length === 0 ? 0 : clamp01(links.length / 3), links.length ? `${links.length} claimed link(s)` : "No project social link found", links.length ? (links.length >= 2 ? "pass" : "warn") : "fail"),
    part("Reviewed identity", 25, e?.review?.checkedAt ? 1 : e?.reviewed ? 1 : null, e?.review?.reviewMethod ?? (e?.reviewed ? "Reviewed" : "Independent review not on file")),
    part("Provider agreement", 15, Array.isArray(e?.socialConflicts) ? (e.socialConflicts.length ? 0 : 1) : null, "Conflicting claims"),
  ], [links.length === 0 && "Project links", !e?.review?.checkedAt && !e?.reviewed && "Independent review"]);

  const sellTax = finite(sell.sellTax) ? sell.sellTax : finite(e?.securityEvidence?.sellTax) ? e.securityEvidence.sellTax : null;
  const sellState = String(sell.state ?? "unknown");
  const sellM = moduleOut("sellability", "Sellability", [
    part("Sell simulation", 45, ["passed", "ok", "route-quoted", "simulation-passed"].includes(sellState) ? 1 : ["blocked", "no-route-returned", "high-impact", "honeypot"].includes(sellState) ? 0 : null, sellState === "unknown" ? "Sell route not checked" : `State: ${sellState}`, ["blocked", "no-route-returned", "high-impact", "honeypot"].includes(sellState) ? "fail" : undefined),
    part("Sell tax", 30, sellTax === null ? null : sellTax <= 5 ? 1 : sellTax <= 10 ? 0.5 : 0, sellTax === null ? "Sell tax unavailable" : `${sellTax.toFixed(1)}% sell tax`, sellTax === null ? undefined : sellTax > 10 ? "fail" : sellTax > 5 ? "warn" : "pass"),
    part("Honeypot check", 25, typeof sell.honeypot === "boolean" ? (sell.honeypot ? 0 : 1) : e?.thirdPartyRisk?.isHoneypot === true ? 0 : e?.thirdPartyRisk?.isHoneypot === false ? 1 : null, "Provider honeypot evidence"),
  ], [sellState === "unknown" && "Sell simulation", sellTax === null && "Sell tax", typeof sell.honeypot !== "boolean" && "Honeypot check"]);

  const utilityM = moduleOut("utility", "Utility", [
    part("Working product evidence", 40, e?.automatedReview?.utilityVerified === true || e?.review?.productVerified === true || e?.productUtility?.verified === true ? 1 : null, "Independent product/utility verification"),
    part("Organic activity", 35, finite(e?.jupiterAudit?.organicScore) ? clamp01(e.jupiterAudit.organicScore / 100) : e?.evmContractAudit?.organicActivityVerified === true ? 1 : null, "Organic activity evidence"),
    part("Community depth", 25, (links.length >= 2 && holderCount !== null && holderCount >= 100) || (finite(holdsBuy()) && holdsBuy() >= 15) ? clamp01(0.4 + (links.length >= 3 ? 0.2 : 0) + (holderCount ? clamp01(holderCount / 500) * 0.4 : 0)) : null, "Multi-channel links corroborated by holders/buyers"),
  ], ["Independent product/utility evidence", !finite(e?.jupiterAudit?.organicScore) && "Organic activity", "Community depth"]);
  function holdsBuy() { return buys; }

  const changes = [
    finite(m.change5m) ? { k: "5m", v: m.change5m } : null,
    finite(m.change1h) ? { k: "1h", v: m.change1h } : null,
    finite(m.change24h) ? { k: "24h", v: m.change24h } : null,
  ].filter(Boolean);
  // Moderate positive change scores higher than extreme pumps; adverse drops score 0.
  const momentumFrac = (v, cap) => v <= 0 ? 0 : v > cap ? 0.25 : clamp01(v / cap);
  const momentum = moduleOut("momentum", "Momentum", [
    part("5m move", 35, finite(m.change5m) ? momentumFrac(m.change5m, 20) : null, finite(m.change5m) ? `${m.change5m.toFixed(1)}% 5m` : "5m change unavailable"),
    part("1h move", 25, finite(m.change1h) ? momentumFrac(m.change1h, 50) : null, finite(m.change1h) ? `${m.change1h.toFixed(1)}% 1h` : "1h change unavailable"),
    part("24h move", 15, finite(m.change24h) ? momentumFrac(m.change24h, 100) : null, finite(m.change24h) ? `${m.change24h.toFixed(1)}% 24h` : "24h change unavailable"),
    part("Volume confirmation", 25, vol5 === null ? null : vol5 >= 1000 && (buys ?? 0) >= (sells ?? 0) ? 1 : vol5 > 0 ? 0.4 : 0, "5m volume and buy support"),
  ], [changes.length === 0 && "Price changes", vol5 === null && "5m volume"]);

  const modules = [developer, liquidity, holdersM, volumeM, socialM, sellM, utilityM, momentum];
  return { modules, radar: radarSummary(modules), marketCheckedAt: m.checkedAt ?? null };
}

export function radarSummary(modules = []) {
  const known = modules.filter((m) => finite(m?.score));
  const score = known.length ? round(known.reduce((s, m) => s + m.score, 0) / known.length) : null;
  const coverage = modules.length ? round(modules.reduce((s, m) => s + (finite(m?.coveragePct) ? m.coveragePct : 0), 0) / modules.length) : 0;
  const states = { pass: 0, warn: 0, fail: 0, unknown: 0 };
  for (const m of modules) states[m?.state ?? "unknown"] = (states[m?.state ?? "unknown"] ?? 0) + 1;
  return { score, coverage, states, knownModules: known.length, totalModules: modules.length, evidenceBased: true };
}

// Independent early rejection engine. It only drops repeated market research on
// confirmed high-risk or clearly low-quality tokens. It never changes ranking gates.
export function earlyRejection(e, now = Date.now()) {
  if (!e || typeof e !== "object") return { tier: "observe", reject: true, reasons: ["Missing record"], lowFrequency: true };
  const reject = [];
  const observe = [];
  const auth = e.authorities ?? {};
  const sell = e.sellability ?? {};
  if (e.thirdPartyRisk?.materialFlag === true || e.securityEvidence?.materialFlag === true || e.flagged === true) reject.push("Confirmed provider material risk");
  if (e.thirdPartyRisk?.isHoneypot === true || sell.honeypot === true || e.jupiterAudit?.suspicious === true) reject.push("Honeypot or suspicious provider verdict");
  if (auth.mintRevoked === false || auth.freezeRevoked === false) reject.push("Active mint/freeze authority");
  if (e.evmContractAudit?.ownerControlsClear === false) reject.push("Dangerous owner controls");
  if (["blocked", "no-route-returned", "high-impact", "honeypot"].includes(sell.state)) reject.push("Blocked sell route");
  if (finite(sell.sellTax) && sell.sellTax > 10) reject.push("Sell tax above 10%");
  if (Array.isArray(e.assessment?.flags) && e.assessment.flags.length) reject.push("Risk flag recorded");
  if (e.tier === "rejected" || e.lifecycle === "QUARANTINED" || e.hardBlocked === true) reject.push("Risk-blocked quarantine");
  if (Array.isArray(e.competitiveRiskMemory?.critical) && e.competitiveRiskMemory.critical.length) reject.push("Critical risk memory");

  const m = marketOf(e, now);
  const priceFresh = pos(m.priceUsd) && (() => { const t = stamp(m.checkedAt); return t !== null && t <= now && now - t < 240000; })();
  const anyPrice = pos(m.priceUsd) || pos(e?.liveMarket?.priceUsd) || pos(e?.market?.priceUsd) || pos(e?.alpha?.market?.price);
  const misses = Number.isFinite(e?.marketMisses) ? e.marketMisses : Number.isFinite(e?.misses) ? e.misses : 0;
  // Only a token that has never produced a positive price is unpriceable.
  // A stale but previously priceable candidate stays in the research pool so
  // priority selection can refresh it; low-frequency handling is not based on
  // budget-caused staleness alone.
  if (!anyPrice && misses >= 2) observe.push("No price after repeated attempts");
  const liq = finite(m.liquidityUsd) ? m.liquidityUsd : finite(e?.curveValue?.realQuoteReservesUsd) ? e.curveValue.realQuoteReservesUsd : null;
  const curve = (e.network ?? "solana") === "solana" && e?.onChainCurve?.complete === false;
  if (!curve && liq !== null && liq < 500) observe.push("Confirmed thin liquidity below $500");
  if (finite(e?.holders?.top10OwnerPct) && e.holders.top10OwnerPct > 40) observe.push("Top 10 concentration above 40%");

  if (reject.length) return { tier: "reject", reject: true, reasons: [...new Set(reject)], lowFrequency: true };
  if (observe.length) return { tier: "observe", reject: false, reasons: [...new Set(observe)], lowFrequency: true };
  return { tier: "research", reject: false, reasons: [], lowFrequency: false };
}

export function isLowFrequencyObservation(e, now = Date.now()) {
  return earlyRejection(e, now).lowFrequency;
}

// Priority selection score: priceable, liquid, promising and security-eligible
// candidates rank first. Missing evidence never earns points.
export function selectionScore(e, now = Date.now()) {
  const m = marketOf(e, now);
  const rejection = earlyRejection(e, now);
  if (rejection.tier === "reject") return -1000;
  let score = 0;
  const at = stamp(m.checkedAt);
  if (pos(m.priceUsd) && at !== null && at <= now && now - at < 240000) score += 100;
  else if (pos(m.priceUsd) || pos(e?.liveMarket?.priceUsd) || pos(e?.market?.priceUsd)) score += 60;
  if (finite(m.liquidityUsd)) {
    if (m.liquidityUsd >= 50000) score += 60;
    else if (m.liquidityUsd >= 25000) score += 50;
    else if (m.liquidityUsd >= 5000) score += 40;
    else if (m.liquidityUsd > 0) score += 10;
  }
  const vol24 = finite(m.volume24h) ? m.volume24h : finite(e?.volume24h) ? e.volume24h : 0;
  const vol5 = finite(m.volume5m) ? m.volume5m : finite(e?.volume5m) ? e.volume5m : 0;
  score += Math.min(35, Math.log10(Math.max(1, vol24)) * 7);
  score += Math.min(20, vol5 >= 1000 ? 20 : vol5 > 0 ? 10 : 0);
  if (finite(m.change5m) && m.change5m > 0 && m.change5m <= 50) score += 10;
  if (finite(e?.holders?.holderCount) && e.holders.holderCount >= 100) score += 8;
  if (socialLinks(e, m).length) score += 8;
  if (e?.authorities?.mintRevoked === true || e?.evmContractAudit?.ownerControlsClear === true) score += 15;
  if (rejection.tier === "observe") score -= 80;
  if (Number.isFinite(e?.marketMisses)) score -= Math.min(60, e.marketMisses * 20);
  return round(score);
}

function marketStamp(e) {
  const at = e?.liveMarket?.checkedAt ?? e?.market?.checkedAt ?? e?.curveValue?.checkedAt ?? null;
  return stamp(at);
}

function priceable(e) {
  return pos(e?.liveMarket?.priceUsd) || pos(e?.market?.priceUsd) || pos(e?.curveValue?.priceUsd) || pos(e?.lastKnownPrice) || pos(e?.alpha?.market?.price);
}

// Three separate, honest denominators. No eligibility or TTL changes.
export function freshnessSegments(rows = [], now = Date.now(), { ttlMs = 240000, rankingKeys = new Set() } = {}) {
  const list = Array.isArray(rows) ? rows.filter((e) => e && typeof e === "object") : [];
  const measure = (subset) => {
    const total = subset.length;
    const fresh = subset.filter((e) => { const t = marketStamp(e); return t !== null && t <= now && now - t <= ttlMs && (pos(e?.liveMarket?.priceUsd) || pos(e?.market?.priceUsd) || pos(e?.curveValue?.priceUsd)); }).length;
    const priced = subset.filter(priceable).length;
    return { total, priced, fresh, pct: total ? round((fresh / total) * 100) : null, ttlSec: ttlMs / 1000 };
  };
  const research = list.filter((e) => earlyRejection(e, now).tier === "research");
  const priceablePool = research.filter(priceable);
  const ranking = research.filter((e) => rankingKeys.has(e.key) || (priceable(e) && (hasResolvedIdentity(e) || socialLinks(e, marketOf(e, now)).length > 0)));
  const observation = list.filter((e) => earlyRejection(e, now).lowFrequency);
  return {
    at: new Date(now).toISOString(),
    ttlMs,
    registry: measure(list),
    priceablePriorityPool: measure(priceablePool),
    rankingCandidates: measure(ranking),
    observationList: { total: observation.length, priceable: observation.filter(priceable).length,
      confirmedRejected: list.filter((e) => earlyRejection(e, now).tier === "reject").length },
    definitions: {
      registry: "All active tracked rows with a positive market observation",
      priceablePriorityPool: "Research-eligible rows that have ever had a positive observed price",
      rankingCandidates: "Research-eligible, priceable rows with resolved identity or a project social link",
    },
  };
}

// Evidence-based virtual portfolio from independent delayed paper positions.
export function virtualPortfolio(paper) {
  if (!paper || typeof paper !== "object") return { state: "unavailable", reason: "No delayed paper observations yet", positions: [] };
  return {
    state: paper.simulated > 0 ? "tracking" : "awaiting-samples",
    policy: paper.policy ?? null,
    independentPositions: paper.total ?? 0,
    simulated: paper.simulated ?? 0,
    positive: paper.positive ?? 0,
    meanReturnPct: paper.meanReturnPct ?? null,
    sumIndependentNetUsd: paper.sumIndependentNetUsd ?? null,
    states: paper.states ?? {},
    scope: paper.scope ?? "Independent hypothetical positions from genuine observed market data; not a funded portfolio",
  };
}

// Local exact/name/symbol matching used by the universal contract scanner.
export function matchLocalToken(rows = [], query = "", limit = 12) {
  const q = String(query ?? "").trim().toLowerCase();
  if (!q) return [];
  const list = Array.isArray(rows) ? rows : [];
  const out = [];
  for (const e of list) {
    const mint = String(e?.mint ?? e?.contract ?? e?.address ?? "").toLowerCase();
    const name = String(e?.name ?? "").toLowerCase();
    const symbol = String(e?.symbol ?? "").toLowerCase();
    let rank = 0;
    if (mint === q) rank = 3;
    else if (symbol === q) rank = 2;
    else if (name === q) rank = 2;
    else if (mint.startsWith(q) && q.length >= 8) rank = 1;
    else if (q.length >= 2 && (symbol.startsWith(q) || name.startsWith(q))) rank = 1;
    else if (q.length >= 3 && (name.includes(q) || symbol.includes(q) || mint.includes(q))) rank = 0.5;
    if (rank > 0) out.push({ e, rank });
  }
  out.sort((a, b) => b.rank - a.rank || selectionScore(b.e) - selectionScore(a.e));
  return out.slice(0, limit).map((x) => x.e);
}
