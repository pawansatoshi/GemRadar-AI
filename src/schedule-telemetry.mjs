// Builds honest, persisted refresh schedule telemetry and plain-language status labels
// without inventing countdowns, masking stale data, or altering V9 risk gates.

export const REFRESH_TARGETS = Object.freeze({
  displaySnapshotPollMs: 30_000,
  discoveryTargetLabel: "30–60 sec (when budget permits)",
  priorityResearchTargetLabel: "1–2 min (Hot cohort)",
  generalMarketTargetLabel: "5–10 min (Warm cohort)",
  inactiveTargetLabel: "30–60 min (Cold cohort)",
});

export function buildRefreshSchedule({
  previewMode = false,
  now = Date.now(),
  nextAlarm = null,
  status = null,
  top10 = null,
  networkStatus = {},
  infrastructure = null,
  activeFreshness = null,
}) {
  const lastSuccessfulDataUpdate =
    status?.lastSuccessfulScan ||
    (status?.state === "ok" ? status?.finished : null) ||
    null;
  const lastEvaluationAt =
    top10?.registry?.lastCycle?.at ||
    top10?.at ||
    null;

  const alarmMs = typeof nextAlarm === "number" && Number.isFinite(nextAlarm) && nextAlarm > 0 ? nextAlarm : null;
  let nextCheckState = "unknown";
  if (previewMode) nextCheckState = "preview-paused";
  else if (alarmMs != null) nextCheckState = alarmMs < now ? "overdue" : "scheduled";

  const pace = infrastructure?.profile || infrastructure?.mode || "unknown";
  const paced = Boolean(infrastructure?.paced || pace === "paced" || pace === "conserve" || pace === "recovery");
  const recoveryMode = Boolean(status?.state === "degraded" || status?.state === "recovering" || pace === "recovery");

  const byChain = {};
  for (const chain of ["solana", "bsc", "ethereum"]) {
    const chFresh = activeFreshness?.byChain?.[chain] ?? null;
    const chStatus = networkStatus?.[chain] ?? null;
    const freshCount = Number(chFresh?.fresh ?? 0);
    const totalCount = Number(chFresh?.total ?? 0);
    const lastAt = chStatus?.at || chStatus?.finished || chStatus?.lastSuccessfulScan || null;
    const stateRaw = chStatus?.state || (previewMode ? "preview" : "pending");
    let plainLabel = "Data update pending";
    if (previewMode) plainLabel = "Preview mode — live scanning paused";
    else if (freshCount > 0) plainLabel = "Recently updated tokens";
    else if (stateRaw === "sampling") plainLabel = "Background updates in progress";
    else if (totalCount > 0 && freshCount === 0) plainLabel = "Awaiting fresh data";
    else plainLabel = "Data update pending";

    byChain[chain] = {
      chain,
      fresh: freshCount,
      total: totalCount,
      zeroFresh: freshCount === 0,
      lastScanAt: lastAt,
      rawState: stateRaw,
      reason: chStatus?.reason ?? null,
      plainLabel,
    };
  }

  let overallLabel = "Data update pending";
  if (previewMode) overallLabel = "Preview mode — live updates paused";
  else if (status?.state === "sampling") overallLabel = "Background updates in progress";
  else if ((byChain.solana.fresh + byChain.bsc.fresh + byChain.ethereum.fresh) > 0) overallLabel = "Recently updated tokens";
  else if (recoveryMode) overallLabel = "Background updates in progress";
  else overallLabel = "Awaiting fresh data";

  const actualCadence = previewMode
    ? "Paused in preview mode"
    : paced
      ? "Adaptive paced cadence (preserving free-tier budget)"
      : "Standard adaptive cadence";

  return {
    previewMode,
    overallLabel,
    displayPollIntervalMs: REFRESH_TARGETS.displaySnapshotPollMs,
    manualRefreshMode: "snapshot-reload",
    manualRefreshNote: "Refresh reloads the latest stored snapshot without triggering upstream API calls.",
    lastSuccessfulDataUpdate,
    lastEvaluationAt,
    nextScheduledCheckAt: alarmMs != null ? new Date(alarmMs).toISOString() : null,
    nextCheckMs: alarmMs,
    nextCheckState,
    actualCadence,
    paced,
    recoveryMode,
    targets: {
      discovery: REFRESH_TARGETS.discoveryTargetLabel,
      priorityResearch: REFRESH_TARGETS.priorityResearchTargetLabel,
      generalMarket: REFRESH_TARGETS.generalMarketTargetLabel,
      inactive: REFRESH_TARGETS.inactiveTargetLabel,
    },
    chains: byChain,
  };
}
