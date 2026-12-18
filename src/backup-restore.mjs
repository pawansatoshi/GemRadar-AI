// GemRadar AI V9 — Portable Checksum-Verified State Backup & Restore
// Exports and restores Durable Object SQLite tables matching worker.mjs schema exactly,
// protected with canonical SHA-256 integrity verification.

export const BACKUP_SCHEMA_VERSION = "gemradar-backup-v9";

const toHex = (bytes) => Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");

async function sha256Hex(text) {
  const digest = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return toHex(digest);
}

function timingSafeEqualHex(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function canonicalPayload(bundle) {
  return JSON.stringify({
    meta: bundle.meta,
    stateEntries: bundle.stateEntries,
    competitiveCandidates: bundle.competitiveCandidates,
    alphaBaselines: bundle.alphaBaselines,
    alphaOutcomes: bundle.alphaOutcomes,
    alerts: bundle.alerts,
    competitiveDecisions: bundle.competitiveDecisions,
  });
}

export async function exportBackup(sql, release = "v9", now = Date.now()) {
  const stateEntries = [...sql.exec("SELECT k, v FROM state ORDER BY k ASC")].map((r) => ({ k: r.k, v: r.v }));
  const competitiveCandidates = [...sql.exec(
    "SELECT k, chain, state, firstSeen, lastSeen, due, lastAttempt, retries, payload FROM competitive_candidates ORDER BY k ASC"
  )].map((r) => ({
    k: r.k,
    chain: r.chain,
    state: r.state,
    firstSeen: r.firstSeen,
    lastSeen: r.lastSeen,
    due: r.due,
    lastAttempt: r.lastAttempt ?? null,
    retries: Number(r.retries) || 0,
    payload: r.payload,
  }));
  const alphaBaselines = [...sql.exec("SELECT k, at, due, step, payload FROM alpha_baselines ORDER BY k ASC")].map((r) => ({
    k: r.k,
    at: r.at,
    due: r.due,
    step: Number(r.step) || 0,
    payload: r.payload,
  }));
  const alphaOutcomes = [...sql.exec("SELECT k, minutes, at, payload FROM alpha_outcomes ORDER BY k ASC, minutes ASC")].map((r) => ({
    k: r.k,
    minutes: Number(r.minutes) || 0,
    at: r.at,
    payload: r.payload,
  }));
  const alerts = [...sql.exec("SELECT mint, kind, at, state FROM alerts ORDER BY at DESC LIMIT 500")].map((r) => ({
    mint: r.mint,
    kind: r.kind,
    at: r.at,
    state: r.state,
  }));
  const competitiveDecisions = [...sql.exec("SELECT id, at, payload FROM competitive_decisions ORDER BY at DESC LIMIT 1000")].map((r) => ({
    id: r.id,
    at: r.at,
    payload: r.payload,
  }));

  const bundle = {
    meta: {
      schemaVersion: BACKUP_SCHEMA_VERSION,
      release,
      exportedAt: new Date(now).toISOString(),
      counts: {
        stateEntries: stateEntries.length,
        competitiveCandidates: competitiveCandidates.length,
        alphaBaselines: alphaBaselines.length,
        alphaOutcomes: alphaOutcomes.length,
        alerts: alerts.length,
        competitiveDecisions: competitiveDecisions.length,
      },
    },
    stateEntries,
    competitiveCandidates,
    alphaBaselines,
    alphaOutcomes,
    alerts,
    competitiveDecisions,
  };
  const checksum = await sha256Hex(canonicalPayload(bundle));
  return { ...bundle, checksum };
}

export async function verifyBackupChecksum(bundle) {
  if (!bundle || typeof bundle !== "object") {
    return { valid: false, reason: "Missing backup bundle object" };
  }
  if (bundle.meta?.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    return { valid: false, reason: `Unsupported backup schema version: ${bundle.meta?.schemaVersion ?? "unknown"}` };
  }
  const requiredArrays = ["stateEntries", "competitiveCandidates", "alphaBaselines", "alphaOutcomes", "alerts", "competitiveDecisions"];
  for (const field of requiredArrays) {
    if (!Array.isArray(bundle[field])) {
      return { valid: false, reason: `Malformed backup section: ${field}` };
    }
  }
  if (typeof bundle.checksum !== "string" || !/^[0-9a-f]{64}$/i.test(bundle.checksum)) {
    return { valid: false, reason: "Missing or malformed SHA-256 checksum" };
  }
  const expected = await sha256Hex(canonicalPayload(bundle));
  if (!timingSafeEqualHex(expected, bundle.checksum.toLowerCase())) {
    return { valid: false, reason: "Backup checksum verification failed" };
  }
  return { valid: true, reason: "verified", checksum: expected };
}

export async function restoreBackup(sql, bundle, { mode = "merge", now = Date.now() } = {}) {
  const check = await verifyBackupChecksum(bundle);
  if (!check.valid) {
    return { ok: false, error: check.reason, restored: null };
  }
  const normalizedMode = mode === "replace" ? "replace" : "merge";

  if (normalizedMode === "replace") {
    sql.exec("DELETE FROM state");
    sql.exec("DELETE FROM competitive_candidates");
    sql.exec("DELETE FROM alpha_baselines");
    sql.exec("DELETE FROM alpha_outcomes");
    sql.exec("DELETE FROM alerts");
    sql.exec("DELETE FROM competitive_decisions");
  }

  for (const r of bundle.stateEntries) {
    if (typeof r?.k === "string" && typeof r?.v === "string") {
      sql.exec("INSERT OR REPLACE INTO state (k, v) VALUES (?, ?)", r.k, r.v);
    }
  }
  for (const r of bundle.competitiveCandidates) {
    if (typeof r?.k === "string" && typeof r?.payload === "string") {
      sql.exec(
        "INSERT OR REPLACE INTO competitive_candidates (k, chain, state, firstSeen, lastSeen, due, lastAttempt, retries, payload) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        r.k,
        r.chain ?? "solana",
        r.state ?? "DISCOVERED",
        r.firstSeen ?? new Date(now).toISOString(),
        r.lastSeen ?? new Date(now).toISOString(),
        r.due ?? new Date(now).toISOString(),
        r.lastAttempt ?? null,
        Number(r.retries) || 0,
        r.payload
      );
    }
  }
  for (const r of bundle.alphaBaselines) {
    if (typeof r?.k === "string" && typeof r?.payload === "string") {
      sql.exec(
        "INSERT OR REPLACE INTO alpha_baselines (k, at, due, step, payload) VALUES (?, ?, ?, ?, ?)",
        r.k,
        r.at ?? new Date(now).toISOString(),
        r.due ?? new Date(now).toISOString(),
        Number(r.step) || 0,
        r.payload
      );
    }
  }
  for (const r of bundle.alphaOutcomes) {
    if (typeof r?.k === "string" && typeof r?.payload === "string") {
      sql.exec(
        "INSERT OR REPLACE INTO alpha_outcomes (k, minutes, at, payload) VALUES (?, ?, ?, ?)",
        r.k,
        Number(r.minutes) || 0,
        r.at ?? new Date(now).toISOString(),
        r.payload
      );
    }
  }
  for (const r of bundle.alerts) {
    if (typeof r?.mint === "string" && typeof r?.kind === "string") {
      sql.exec(
        "INSERT OR REPLACE INTO alerts (mint, kind, at, state) VALUES (?, ?, ?, ?)",
        r.mint,
        r.kind,
        r.at ?? new Date(now).toISOString(),
        r.state ?? "sent"
      );
    }
  }
  for (const r of bundle.competitiveDecisions) {
    if (typeof r?.id === "string" && typeof r?.payload === "string") {
      sql.exec(
        "INSERT OR REPLACE INTO competitive_decisions (id, at, payload) VALUES (?, ?, ?)",
        r.id,
        r.at ?? new Date(now).toISOString(),
        r.payload
      );
    }
  }

  return {
    ok: true,
    mode: normalizedMode,
    checksum: check.checksum,
    verifiedAt: new Date(now).toISOString(),
    restored: {
      stateEntries: bundle.stateEntries.length,
      competitiveCandidates: bundle.competitiveCandidates.length,
      alphaBaselines: bundle.alphaBaselines.length,
      alphaOutcomes: bundle.alphaOutcomes.length,
      alerts: bundle.alerts.length,
      competitiveDecisions: bundle.competitiveDecisions.length,
    },
  };
}
