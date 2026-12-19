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
  scheduler = null,
}) {
  const lastSuccessfulDataUpdate =
    scheduler?.lastMarketIngestionAt ||
    top10?.intelligence?.maintenance?.at ||
    status?.lastSuccessfulScan ||
    (status?.state === "ok" ? status?.finished : null) ||
    null;
  const lastMarketIngestionAt = scheduler?.lastMarketIngestionAt || null;
  const lastEvaluationAt =
    top10?.registry?.lastCycle?.at ||
    top10?.at ||
    null;

  const alarmMs = typeof nextAlarm === "number" && Number.isFinite(nextAlarm) && nextAlarm > 0 ? nextAlarm : null;
  let nextCheckState = "unknown";
  if (previewMode) nextCheckState = "preview-paused";
  else if (alarmMs != null) nextCheckState = alarmMs < now ? "overdue" : "scheduled";

  const modeRaw = String(infrastructure?.mode || infrastructure?.profile || "unknown").toLowerCase();
  const paced = Boolean(
    infrastructure?.paced ||
    modeRaw === "paced" ||
    modeRaw === "conserve" ||
    modeRaw === "conservation" ||
    modeRaw === "recovery" ||
    modeRaw === "recovery-only"
  );
  const recoveryMode = Boolean(
    status?.state === "degraded" ||
    status?.state === "recovering" ||
    modeRaw === "recovery" ||
    modeRaw === "recovery-only"
  );
  const overdueMs = !previewMode && alarmMs != null && alarmMs < now ? Math.max(0, now - alarmMs) : 0;

  const byChain = {};
  for (const chain of ["solana", "bsc", "ethereum"]) {
    const chFresh = activeFreshness?.byChain?.[chain] ?? top10?.intelligence?.coverage?.[chain] ?? null;
    const chStatus = networkStatus?.[chain] ?? null;
    const freshCount = Number(chFresh?.fresh ?? 0);
    const totalCount = Number(chFresh?.total ?? chFresh?.tracked ?? 0);
    const lastAt = chFresh?.latestAt || chStatus?.at || chStatus?.finished || chStatus?.lastSuccessfulScan || null;
    const stateRaw = chStatus?.state || (previewMode ? "preview" : "pending");
    let plainLabel = "Data update pending";
    if (previewMode) plainLabel = "Preview mode — live scanning paused";
    else if (freshCount > 0 && nextCheckState !== "overdue") plainLabel = "Recently updated tokens";
    else if (freshCount > 0 && nextCheckState === "overdue") plainLabel = "Update overdue — showing recent snapshot";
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

  const totalFresh = byChain.solana.fresh + byChain.bsc.fresh + byChain.ethereum.fresh;
  let overallLabel = "Data update pending";
  if (previewMode) overallLabel = "Preview mode — live updates paused";
  else if (nextCheckState === "overdue") overallLabel = "Update overdue — recovery scheduled";
  else if (status?.state === "sampling") overallLabel = "Background updates in progress";
  else if (totalFresh > 0) overallLabel = "Recently updated tokens";
  else if (recoveryMode) overallLabel = "Background recovery — awaiting fresh data";
  else overallLabel = "Awaiting fresh data";

  const actualCadence = previewMode
    ? "Paused in preview mode"
    : modeRaw === "recovery-only"
      ? "Recovery-only mode (write reserve protected)"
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
    lastMarketIngestionAt,
    lastEvaluationAt,
    scheduledDueAt: alarmMs != null ? new Date(alarmMs).toISOString() : null,
    nextScheduledCheckAt: alarmMs != null ? new Date(alarmMs).toISOString() : null,
    nextCheckMs: alarmMs,
    nextCheckState,
    overdueMs,
    actualStartAt: scheduler?.actualStartAt ?? null,
    actualEndAt: scheduler?.actualEndAt ?? null,
    schedulerLagMs: typeof scheduler?.schedulerLagMs === "number" ? scheduler.schedulerLagMs : null,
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
