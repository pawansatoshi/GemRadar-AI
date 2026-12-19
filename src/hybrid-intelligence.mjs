// GemRadar AI V9 — Independent Hybrid Intelligence Core (Zero Mandatory External LLM)
// Provides formal autonomous skills, Welford anomaly detection, Bayesian posterior calibration,
// walk-forward model validation with automatic drift rollback, and bounded self-recovery planning.

export const HYBRID_SKILLS = Object.freeze([
  { id: "discovery-indexer", name: "Multi-Chain Discovery Indexer", pillar: "discovery", requiresExternalLlm: false, costTier: "free-quota", description: "Confirms Solana & EVM launches via Helius, Alchemy 10-block chunking, and PumpPortal." },
  { id: "metadata-resolver", name: "Deterministic Metadata Resolver", pillar: "discovery", requiresExternalLlm: false, costTier: "free-quota", description: "Extracts mint authority, freeze privilege, decimals, and holder signals via RPC & DAS." },
  { id: "onchain-flow-analyzer", name: "On-Chain Curve & Flow Analyzer", pillar: "momentum", requiresExternalLlm: false, costTier: "free-quota", description: "Derives liquidity depth and reserve deltas from bonding curves and Uniswap/Pancake pools." },
  { id: "liquidity-depth-estimator", name: "Rolling Depth & Growth Tracker", pillar: "momentum", requiresExternalLlm: false, costTier: "local-math", description: "Maintains rolling comparable venue marks to measure genuine liquidity expansion." },
  { id: "contract-risk-auditor", name: "Security & Honeypot Firewall", pillar: "safety", requiresExternalLlm: false, costTier: "free-quota", description: "Combines GoPlus OAuth2, Bitget Web3, Honeypot.is, and RugCheck with hard precedence." },
  { id: "anomaly-detector", name: "Welford Online Anomaly Detector", pillar: "intelligence", requiresExternalLlm: false, costTier: "local-math", description: "Computes streaming z-scores for liquidity shocks, thin-depth ratios, and wash spikes." },
  { id: "bayesian-scorer", name: "Beta-Binomial Confidence Scorer", pillar: "intelligence", requiresExternalLlm: false, costTier: "local-math", description: "Updates posterior win probabilities and 95% credible intervals from matured outcomes." },
  { id: "walk-forward-validator", name: "Walk-Forward Calibration Validator", pillar: "validation", requiresExternalLlm: false, costTier: "local-math", description: "Scores Brier error on chronological holdouts with censored/removed survivorship tracking." },
  { id: "drift-rollback-guard", name: "Automatic Model Drift Rollback", pillar: "validation", requiresExternalLlm: false, costTier: "local-math", description: "Restores the last verified calibration snapshot automatically when holdout Brier degrades." },
  { id: "adaptive-scheduler", name: "Write-Budget & Cadence Governor", pillar: "resilience", requiresExternalLlm: false, costTier: "local-math", description: "Bounds Durable Object SQLite writes inside free-tier limits while preventing research stalls." },
  { id: "failover-router", name: "Quota-Aware Provider Failover", pillar: "resilience", requiresExternalLlm: false, costTier: "local-math", description: "Routes around HTTP 429 cooldowns across Alchemy, Helius, Bitget Web3, DEX Screener, and dRPC." },
  { id: "recovery-planner", name: "Bounded Self-Recovery Planner", pillar: "resilience", requiresExternalLlm: false, costTier: "local-math", description: "Diagnoses degraded providers, stalled queues, or polling latency and plans bounded fixes." },
]);

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const round2 = (n) => (Number.isFinite(n) ? Math.round(n * 100) / 100 : null);
const round4 = (n) => (Number.isFinite(n) ? Math.round(n * 10000) / 10000 : null);

export function updateWelford(stat = null, value) {
  const v = Number(value);
  if (!Number.isFinite(v)) return stat ?? { count: 0, mean: 0, m2: 0, stdDev: 0 };
  const prev = stat && Number.isFinite(stat.count) ? stat : { count: 0, mean: 0, m2: 0 };
  const count = prev.count + 1;
  const delta = v - prev.mean;
  const mean = prev.mean + delta / count;
  const delta2 = v - mean;
  const m2 = Math.max(0, prev.m2 + delta * delta2);
  const variance = count > 1 ? m2 / (count - 1) : 0;
  return { count, mean: round4(mean), m2: round4(m2), stdDev: round4(Math.sqrt(variance)) };
}

export function welfordZScore(stat, value) {
  const v = Number(value);
  if (!stat || !Number.isFinite(v) || (stat.count ?? 0) < 4 || !Number.isFinite(stat.stdDev) || stat.stdDev <= 1e-9) {
    return null;
  }
  return round2((v - stat.mean) / stat.stdDev);
}

export function detectAnomalies(candidates = [], priorWelford = {}) {
  let liqStat = priorWelford?.liquidityLog ?? null;
  let changeStat = priorWelford?.change5m ?? null;
  let depthStat = priorWelford?.mcLiqRatio ?? null;
  const alerts = [];

  for (const c of Array.isArray(candidates) ? candidates : []) {
    const liq = Number(c?.market?.liquidityUsd);
    const mc = Number(c?.market?.marketCap);
    const change5m = Number(c?.market?.change5m);
    const logLiq = Number.isFinite(liq) && liq > 0 ? Math.log10(liq) : null;
    const mcLiqRatio = Number.isFinite(mc) && mc > 0 && Number.isFinite(liq) && liq > 0 ? mc / liq : null;

    const zLiq = logLiq !== null ? welfordZScore(liqStat, logLiq) : null;
    const zChange = Number.isFinite(change5m) ? welfordZScore(changeStat, change5m) : null;
    const zDepth = mcLiqRatio !== null ? welfordZScore(depthStat, mcLiqRatio) : null;

    const flags = [];
    if (zLiq !== null && zLiq <= -2.5) flags.push("LIQUIDITY_SHOCK");
    if ((Number.isFinite(change5m) && change5m >= 180) || (zChange !== null && zChange >= 3.2)) {
      flags.push("EXTREME_PUMP_ANOMALY");
    }
    if ((mcLiqRatio !== null && mcLiqRatio > 35) || (zDepth !== null && zDepth >= 3.0)) {
      flags.push("THIN_DEPTH_RATIO");
    }
    if (flags.length > 0) {
      alerts.push({
        key: c.key ?? `${c.network}:${c.mint}`,
        symbol: c.symbol ?? "?",
        network: c.network ?? "solana",
        flags,
        zScores: { liquidityLog: zLiq, change5m: zChange, mcLiqRatio: zDepth },
      });
    }

    if (logLiq !== null) liqStat = updateWelford(liqStat, logLiq);
    if (Number.isFinite(change5m)) changeStat = updateWelford(changeStat, change5m);
    if (mcLiqRatio !== null) depthStat = updateWelford(depthStat, Math.min(mcLiqRatio, 500));
  }

  return {
    alerts: alerts.slice(0, 25),
    anomalyCount: alerts.length,
    welford: { liquidityLog: liqStat, change5m: changeStat, mcLiqRatio: depthStat },
  };
}

export function bayesianScore(candidate = {}, calibration = null) {
  const baseAlpha = Number.isFinite(calibration?.alpha) && calibration.alpha > 0 ? calibration.alpha : 2.0;
  const baseBeta = Number.isFinite(calibration?.beta) && calibration.beta > 0 ? calibration.beta : 4.0;
  const totalScore = Number(candidate?.totalScore) || 0;
  const securityScore = Number(candidate?.breakdown?.security ?? candidate?.pillars?.security ?? 0);
  const growthScore = Number(candidate?.breakdown?.growth ?? candidate?.pillars?.growth ?? 0);
  const momentumScore = Number(candidate?.breakdown?.momentum ?? candidate?.pillars?.momentum ?? 0);
  const blocked = Boolean(candidate?.hardBlocked || candidate?.riskState === "BLOCKED" || candidate?.tier === "RISK_BLOCKED");

  // Deterministic pseudo-evidence bounded strictly from observed security/growth/momentum pillars.
  const positiveEvidence = blocked ? 0 : (clamp(totalScore, 0, 100) / 25) + (securityScore >= 24 ? 0.8 : 0) + (growthScore >= 24 ? 0.8 : 0) + (momentumScore >= 28 ? 0.6 : 0);
  const penaltyEvidence = blocked ? 8 : (totalScore < 40 ? 2.5 : 0.8) + (securityScore < 15 ? 2.0 : 0);

  const alpha = round2(baseAlpha + positiveEvidence);
  const beta = round2(baseBeta + penaltyEvidence);
  const n = alpha + beta;
  const mean = n > 0 ? alpha / n : 0.33;
  const variance = n > 0 ? (alpha * beta) / (n * n * (n + 1)) : 0.04;
  const margin = 1.96 * Math.sqrt(Math.max(0, variance));
  return {
    alpha,
    beta,
    posteriorWinProb: round4(mean),
    ciLow: round4(clamp(mean - margin, 0, 1)),
    ciHigh: round4(clamp(mean + margin, 0, 1)),
    effectiveSampleSize: round2(n),
    blocked,
  };
}

function outcomeIsMatured(o) {
  return o && (o.outcome === "win" || o.outcome === "loss" || o.outcome === "flat" || o.outcome === "removed" || o.outcome === "quarantined");
}

function outcomeBinaryLabel(o) {
  if (o?.outcome === "win") return 1;
  // Survivorship correction: removed/quarantined tokens count as 0 (negative outcome), never dropped.
  return 0;
}

export function evaluateAndGateModel(outcomes = [], prevState = null, now = Date.now()) {
  const ordered = [...(Array.isArray(outcomes) ? outcomes : [])]
    .filter((o) => o && typeof o === "object")
    .sort((a, b) => (Date.parse(a.checkedAt ?? a.recordedAt ?? 0) || 0) - (Date.parse(b.checkedAt ?? b.recordedAt ?? 0) || 0));

  const matured = ordered.filter(outcomeIsMatured);
  const censoredCount = ordered.filter((o) => o.outcome === "removed" || o.outcome === "quarantined").length;
  const priorStable = prevState?.activeModel ?? { version: "v9-prior-1", alpha: 2, beta: 4, holdoutBrier: 0.25, trainedAt: null };
  const priorSnapshots = Array.isArray(prevState?.snapshots) ? prevState.snapshots.slice(-4) : [];

  if (matured.length < 6) {
    return {
      status: "insufficient-matured-outcomes",
      activeModel: priorStable,
      snapshots: priorSnapshots,
      promoted: false,
      rollbackTriggered: false,
      rollbackReason: null,
      maturedCount: matured.length,
      totalTracked: ordered.length,
      censoredCount,
      survivorshipAdjusted: true,
      holdoutBrier: null,
      baselineBrier: null,
      evaluatedAt: new Date(now).toISOString(),
    };
  }

  const splitIdx = Math.max(4, Math.floor(matured.length * 0.7));
  const train = matured.slice(0, splitIdx);
  const holdout = matured.slice(splitIdx);

  const trainWins = train.reduce((s, o) => s + outcomeBinaryLabel(o), 0);
  const trainLosses = train.length - trainWins;
  const candidateAlpha = round2(2 + trainWins);
  const candidateBeta = round2(4 + trainLosses);
  const candidateMean = candidateAlpha / (candidateAlpha + candidateBeta);

  const brier = (rows, probFn) => {
    if (!rows.length) return 0.25;
    let sum = 0;
    for (const r of rows) {
      const y = outcomeBinaryLabel(r);
      const p = clamp(Number(probFn(r)), 0.01, 0.99);
      sum += (p - y) * (p - y);
    }
    return round4(sum / rows.length);
  };

  const baselineBrier = brier(holdout, (r) => clamp((Number(r.score) || 50) / 100, 0.05, 0.95));
  const candidateBrier = brier(holdout, (r) => {
    const scoreBoost = clamp(((Number(r.score) || 50) - 50) / 100, -0.25, 0.25);
    return clamp(candidateMean + scoreBoost, 0.02, 0.98);
  });

  const prevHoldoutBrier = Number.isFinite(priorStable?.holdoutBrier) ? priorStable.holdoutBrier : baselineBrier;
  const driftDelta = round4(candidateBrier - prevHoldoutBrier);
  const rollbackTriggered = priorSnapshots.length > 0 && candidateBrier > prevHoldoutBrier + 0.06;

  if (rollbackTriggered) {
    const restored = priorSnapshots[priorSnapshots.length - 1];
    return {
      status: "rolled-back-on-drift",
      activeModel: { ...restored, restoredAt: new Date(now).toISOString() },
      snapshots: priorSnapshots,
      promoted: false,
      rollbackTriggered: true,
      rollbackReason: `Holdout Brier degraded from ${prevHoldoutBrier} to ${candidateBrier} (+${driftDelta})`,
      maturedCount: matured.length,
      totalTracked: ordered.length,
      censoredCount,
      survivorshipAdjusted: true,
      holdoutBrier: candidateBrier,
      baselineBrier,
      evaluatedAt: new Date(now).toISOString(),
    };
  }

  const shouldPromote = candidateBrier <= baselineBrier + 0.005;
  if (shouldPromote) {
    const nextModel = {
      version: `v9-cal-${matured.length}`,
      alpha: candidateAlpha,
      beta: candidateBeta,
      holdoutBrier: candidateBrier,
      baselineBrier,
      trainedAt: new Date(now).toISOString(),
    };
    const nextSnapshots = [...priorSnapshots, priorStable].slice(-5);
    return {
      status: "promoted",
      activeModel: nextModel,
      snapshots: nextSnapshots,
      promoted: true,
      rollbackTriggered: false,
      rollbackReason: null,
      maturedCount: matured.length,
      totalTracked: ordered.length,
      censoredCount,
      survivorshipAdjusted: true,
      holdoutBrier: candidateBrier,
      baselineBrier,
      evaluatedAt: new Date(now).toISOString(),
    };
  }

  return {
    status: "champion-retained",
    activeModel: priorStable,
    snapshots: priorSnapshots,
    promoted: false,
    rollbackTriggered: false,
    rollbackReason: null,
    maturedCount: matured.length,
    totalTracked: ordered.length,
    censoredCount,
    survivorshipAdjusted: true,
    holdoutBrier: candidateBrier,
    baselineBrier,
    evaluatedAt: new Date(now).toISOString(),
  };
}

export function planRecoveryActions({
  providerMatrix = [],
  infrastructure = {},
  stageTelemetry = {},
  telegram = {},
  now = Date.now(),
} = {}) {
  const actions = [];
  for (const p of Array.isArray(providerMatrix) ? providerMatrix : []) {
    if (!p?.configured) continue;
    if (p.state === "degraded") {
      actions.push({
        id: `recover-${p.id}`,
        target: p.id,
        severity: "high",
        issue: p.reason ?? `${p.name} degraded`,
        action: p.id === "alchemy"
          ? "Enforce <=10-block chunking on EVM eth_getLogs and skip unsupported v1 Solana transactions without marking auth failed."
          : p.id === "goplus"
            ? "Refresh GoPlus SHA-1 bearer token on next full research/maintenance audit and honor retry-after cooldown."
            : `Route ${p.name} through failover (${p.failover}) until cooldown clears.`,
        autoApplied: p.id === "alchemy",
      });
    } else if (p.id === "goplus" && !p.lastCheckedAt) {
      actions.push({
        id: "prime-goplus-audit",
        target: "goplus",
        severity: "medium",
        issue: "GoPlus authenticated audit has no recorded check yet",
        action: "Schedule bounded 1-token security audit during maintenance/research cycle.",
        autoApplied: true,
      });
    }
  }

  if (infrastructure?.mode === "paced") {
    actions.push({
      id: "mitigate-do-paced",
      target: "durable-object-budget",
      severity: "medium",
      issue: `Write budget entered paced mode (${infrastructure.spentUnits ?? "?"}/${infrastructure.capUnits ?? "?"})`,
      action: "Debounced provider telemetry writes in memory and prioritized 1-token competitive growth/security progress per alarm.",
      autoApplied: true,
    });
  }

  if ((stageTelemetry?.discovered ?? 0) > 0 && (stageTelemetry?.marketFetched ?? 0) === 0 && (stageTelemetry?.metadataScreened ?? 0) === 0) {
    actions.push({
      id: "unblock-research-queue",
      target: "research-pipeline",
      severity: "high",
      issue: "Discovered tokens lack fresh market observations",
      action: "Rotate Bitget Web3 batch + DEX Screener market refresh across pending queue.",
      autoApplied: true,
    });
  }

  if (telegram?.configured && telegram?.webhookActive === false) {
    actions.push({
      id: "enable-telegram-webhook",
      target: "telegram",
      severity: "medium",
      issue: `Telegram operating in polling mode (p50 ${telegram?.latency?.p50Ms ?? "n/a"}ms)`,
      action: "Run telegram-setup.yml in webhook mode to cut response latency below 500ms.",
      autoApplied: false,
    });
  }

  return {
    evaluatedAt: new Date(now).toISOString(),
    actionCount: actions.length,
    healthy: actions.filter((a) => !a.autoApplied && a.severity === "high").length === 0,
    actions,
  };
}

export function buildAutomatedProjectReview(candidate = {}, now = Date.now()) {
  const network = candidate?.network ?? "solana";
  const isSolana = network === "solana";
  const sellState = candidate?.sellState ?? candidate?.sellability?.state ?? "unknown";
  const sellVerified = ["route-quoted", "simulation-passed"].includes(sellState);
  const contractClear = isSolana
    ? Boolean(candidate?.authorities?.mintRevoked && candidate?.authorities?.freezeRevoked)
    : Boolean(candidate?.evmContractAudit?.ownerControlsClear);
  const riskSourceCount = [
    candidate?.thirdPartyRisk?.source,
    candidate?.evmContractAudit?.source ?? (candidate?.evmContractAudit?.complete ? "EVM Contract Audit" : null),
    candidate?.jupiterAudit ? "Jupiter Audit" : null,
    candidate?.sellability?.source && sellState !== "unknown" ? candidate.sellability.source : null,
  ].filter(Boolean).length;
  const hasAdverseFlags = (Array.isArray(candidate?.riskFlags) && candidate.riskFlags.length > 0) ||
    (Array.isArray(candidate?.assessment?.flags) && candidate.assessment.flags.length > 0);
  const riskClean = !candidate?.hardBlocked &&
    candidate?.tier !== "RISK_BLOCKED" &&
    candidate?.thirdPartyRisk?.materialFlag !== true &&
    !hasAdverseFlags &&
    !["blocked", "no-route-returned", "high-impact"].includes(sellState);
  const top10 = candidate?.top10OwnerPct ?? candidate?.holders?.top10OwnerPct;
  const creatorPct = candidate?.creatorHoldingPct;
  const distributionClear = Number.isFinite(top10) && top10 <= 25 && (!isSolana || (Number.isFinite(creatorPct) && creatorPct <= 5));
  const socials = candidate?.socials ?? candidate?.socialEvidence ?? {};
  const socialLinks = [socials.website, socials.x, socials.telegram, socials.discord].filter((u) => typeof u === "string" && u.trim().length > 0);
  const socialConsistent = socialLinks.length >= 1 && !candidate?.socialConflicts?.length;
  const liquidityUsd = Number(candidate?.liquidityUsd ?? candidate?.alpha?.market?.liquidityUsd ?? candidate?.market?.liquidityUsd);
  const marketLiquid = Number.isFinite(liquidityUsd) && liquidityUsd >= 5000;

  const checks = [
    { id: "contract-controls", label: isSolana ? "Mint & freeze revoked" : "Owner controls verified clear", passed: contractClear, detail: isSolana ? (candidate?.authorities ? `mintRevoked=${candidate.authorities.mintRevoked == null ? "unknown" : String(candidate.authorities.mintRevoked)}, freezeRevoked=${candidate.authorities.freezeRevoked == null ? "unknown" : String(candidate.authorities.freezeRevoked)}` : "Authority check pending") : (candidate?.evmContractAudit ? (typeof candidate.evmContractAudit.ownerControlsClear === "boolean" ? `ownerControlsClear=${String(candidate.evmContractAudit.ownerControlsClear)}` : `EVM audit partial (openSource=${candidate.evmContractAudit.isOpenSource == null ? "unknown" : String(candidate.evmContractAudit.isOpenSource)}, mintable=${candidate.evmContractAudit.mintable == null ? "unknown" : String(candidate.evmContractAudit.mintable)})`) : "EVM contract audit pending") },
    { id: "exit-sellability", label: "Executable sell quote / simulation", passed: sellVerified, detail: `state=${sellState}${candidate?.sellability?.source ? " (" + candidate.sellability.source + ")" : ""}` },
    { id: "security-firewall", label: "Multi-provider risk firewall clean", passed: riskClean && riskSourceCount >= 1, detail: !riskClean ? "Adverse risk flag present" : riskSourceCount >= 1 ? `${riskSourceCount} security source(s) clean` : "Security source pending" },
    { id: "holder-concentration", label: "Holder & creator concentration bounded", passed: distributionClear, detail: Number.isFinite(top10) ? `top10=${top10.toFixed(1)}%${Number.isFinite(creatorPct) ? `, creator=${creatorPct.toFixed(1)}%` : ""}` : "Holder distribution pending" },
    { id: "social-consistency", label: "Corroborated metadata links without conflict", passed: socialConsistent, detail: candidate?.socialConflicts?.length ? `Conflicts: ${candidate.socialConflicts.join(", ")}` : socialLinks.length ? `${socialLinks.length} claimed link(s)` : "No claimed social links" },
    { id: "market-depth", label: "Active pool depth >= $5,000", passed: marketLiquid, detail: Number.isFinite(liquidityUsd) ? `liquidity=$${Math.round(liquidityUsd).toLocaleString("en-US")}` : "Liquidity unavailable" },
  ];
  const checksPassed = checks.filter((c) => c.passed).length;
  const checksTotal = checks.length;
  const status = !riskClean
    ? "FAIL_RISK"
    : checksPassed >= 5 && contractClear && sellVerified
      ? "AUTO_VERIFIED"
      : checksPassed >= 3
        ? "PARTIAL_EVIDENCE"
        : "INSUFFICIENT_EVIDENCE";
  const summary = !riskClean
    ? `Blocked by risk firewall (${checksPassed}/${checksTotal} checks passed)`
    : `${checksPassed}/${checksTotal} automated checks passed (${riskSourceCount} security source${riskSourceCount === 1 ? "" : "s"})`;

  return {
    method: "Automated multi-provider evidence audit (Zero-LLM)",
    status,
    summary,
    checksPassed,
    checksTotal,
    checks,
    riskSources: riskSourceCount,
    socialLinksCount: socialLinks.length,
    manualXBadgeVerified: false,
    evaluatedAt: new Date(now).toISOString(),
  };
}

export function buildHybridIntelligenceSummary({
  candidates = [],
  outcomes = [],
  telemetry = {},
  priorState = null,
  now = Date.now(),
} = {}) {
  const anomalies = detectAnomalies(candidates, priorState?.welford);
  const validation = evaluateAndGateModel(outcomes, priorState?.validation, now);
  const scoresByKey = {};
  const reviewsByKey = {};
  let autoVerifiedCount = 0;
  let partialReviewCount = 0;
  for (const c of Array.isArray(candidates) ? candidates : []) {
    const key = c?.key ?? (c?.network && c?.mint ? `${c.network}:${c.mint}` : null);
    if (key) {
      scoresByKey[key] = bayesianScore(c, validation.activeModel);
      const rev = buildAutomatedProjectReview(c, now);
      reviewsByKey[key] = rev;
      if (rev.status === "AUTO_VERIFIED") autoVerifiedCount++;
      else if (rev.status === "PARTIAL_EVIDENCE") partialReviewCount++;
    }
  }
  const recovery = planRecoveryActions({ ...telemetry, now });

  return {
    engine: "GemRadar Hybrid Core V9",
    requiresExternalLlm: false,
    skills: HYBRID_SKILLS,
    skillCount: HYBRID_SKILLS.length,
    anomalies: {
      count: anomalies.anomalyCount,
      alerts: anomalies.alerts,
      welford: anomalies.welford,
    },
    automatedReviews: {
      method: "Deterministic multi-provider audit (Zero-LLM)",
      totalAudited: Object.keys(reviewsByKey).length,
      autoVerified: autoVerifiedCount,
      partialEvidence: partialReviewCount,
      byKey: reviewsByKey,
    },
    validation,
    scoresByKey,
    recovery,
    updatedAt: new Date(now).toISOString(),
  };
}
