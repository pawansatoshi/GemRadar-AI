// Worker entry point. Re-exports everything from worker.mjs and replaces only the Radar Durable Object class with a subclass that installs
// the read guard (indexes, throttled probes, cached counts, DML read accounting, read governor). Rollback: set wrangler.jsonc "main" back to
// src/worker.mjs, or set env READ_GUARD="off" (no wrapping, no index build).
import base, { Radar as BaseRadar } from "./worker.mjs";
import { installReadGuard } from "./read-guard.mjs";
export * from "./worker.mjs";
export default base;
export class Radar extends BaseRadar {
  constructor(ctx, env) {
    super(ctx, env);
    try {
      this.readGuard = installReadGuard(this.infra, ctx.storage.sql, { stage: Number(env?.READ_INDEX_STAGE ?? 1), enabled: env?.READ_GUARD !== "off" });
    } catch (e) { this.readGuardError = String(e?.message ?? e).slice(0, 200); }
  }
  // R3 enforcement. Same return shapes as the base methods (verified at HEAD: runOutcomeSampling -> {ok,skipped}, runAutomatedAuditBatch -> {audited,skipped}).
  // Level 1 pauses outcome sampling; level 2 also pauses the audit batch. Market refresh, outbox, webhook and Telegram paths are never gated here.
  async runOutcomeSampling(...args) {
    if (this.readGuard?.installed && !this.readGuard.allowRead("outcomes")) return { ok: false, skipped: "read-governor" };
    return super.runOutcomeSampling(...args);
  }
  async runAutomatedAuditBatch(...args) {
    if (this.readGuard?.installed && !this.readGuard.allowRead("audit")) return { audited: 0, skipped: "read-governor" };
    return super.runAutomatedAuditBatch(...args);
  }
}
