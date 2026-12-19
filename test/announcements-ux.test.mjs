import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import {
  ensureAnnouncementSchema,
  isAuthorizedTelegramOwner,
  validateOfficialXUrl,
  validateSafeImageUrl,
  createRateLimiter,
  createAdminSession,
  resolveAdminSecret,
  verifyAdminRequest,
  revokeAdminSession,
  verifyCsrfHeader,
  upsertSubscriberTouch,
  setSubscriberConsent,
  getSubscriber,
  subscriberStats,
  migrateHistoricalSubscribers,
  createAnnouncementDraft,
  formatTelegramAnnouncementMessage,
  confirmAndQueueAnnouncement,
  cancelAnnouncement,
  processAnnouncementBatch,
  listPublishedAnnouncements,
  getAdminAnnouncementOverview,
} from "../src/announcements.mjs";
import { buildRefreshSchedule } from "../src/schedule-telemetry.mjs";
import { page } from "../src/dashboard.mjs";
import worker, { Radar } from "../src/worker.mjs";

function makeSql() {
  const db = new DatabaseSync(":memory:");
  return {
    db,
    sql: {
      exec(query, ...args) {
        if (args.length === 0 && /^\s*(CREATE|PRAGMA)\b/i.test(query)) {
          db.exec(query);
          return { rowsWritten: 0, *[Symbol.iterator]() {} };
        }
        const stmt = db.prepare(query);
        if (/^\s*SELECT\b/i.test(query)) {
          const rows = stmt.all(...args);
          return Object.assign(rows, { rowsRead: rows.length });
        }
        const result = stmt.run(...args);
        return { rowsWritten: Number(result.changes), *[Symbol.iterator]() {} };
      },
    },
  };
}

test("numeric Telegram owner authorization rejects usernames, wrong IDs, and missing env", () => {
  const env = { TELEGRAM_CHAT_ID: "123456789" };
  assert.equal(isAuthorizedTelegramOwner("123456789", env), true);
  assert.equal(isAuthorizedTelegramOwner(123456789, env), true);
  assert.equal(isAuthorizedTelegramOwner("987654321", env), false);
  assert.equal(isAuthorizedTelegramOwner("@pawansatoshi", env), false);
  assert.equal(isAuthorizedTelegramOwner("123456789", {}), false);
  assert.equal(isAuthorizedTelegramOwner("", { TELEGRAM_CHAT_ID: "@owner" }), false);
});

test("official X URL validator and safe image URL validator block untrusted/SSRF inputs", () => {
  assert.deepEqual(validateOfficialXUrl(""), { ok: true, url: null });
  assert.deepEqual(
    validateOfficialXUrl("https://x.com/GemRadar_AI/status/1876543210123456789?s=20"),
    { ok: true, url: "https://x.com/GemRadar_AI/status/1876543210123456789" }
  );
  assert.equal(validateOfficialXUrl("https://x.com/other_account/status/1876543210123456789").ok, false);
  assert.equal(validateOfficialXUrl("http://x.com/GemRadar_AI/status/1876543210123456789").ok, false);
  assert.equal(validateOfficialXUrl("https://evil.example/GemRadar_AI/status/123456").ok, false);

  assert.deepEqual(validateSafeImageUrl("/brand/GemRadarAI-OG-Image.webp"), {
    ok: true,
    url: "/brand/GemRadarAI-OG-Image.webp",
  });
  assert.equal(validateSafeImageUrl("/brand/../secret.png").ok, false);
  assert.equal(validateSafeImageUrl("javascript:alert(1)").ok, false);
  assert.equal(validateSafeImageUrl("data:image/png;base64,AAAA").ok, false);
  assert.equal(validateSafeImageUrl("http://127.0.0.1/admin").ok, false);
  assert.equal(validateSafeImageUrl("https://169.254.169.254/latest/meta-data").ok, false);
  assert.equal(validateSafeImageUrl("https://untrusted.example/img.png").ok, false);
  assert.equal(validateSafeImageUrl("https://pbs.twimg.com/media/AbCdEf.jpg").ok, true);
});

test("web admin session enforces preview disable, secret check, CSRF, origin, expiry, revocation, and rate limits", async () => {
  const { sql } = makeSql();
  ensureAnnouncementSchema(sql);
  const prodEnv = { PREVIEW_MODE: false, ADMIN_API_TOKEN: "super-secret-owner-token-123456" };

  // Disabled in preview mode
  const prevRes = await createAdminSession(sql, prodEnv.ADMIN_API_TOKEN, { PREVIEW_MODE: true, ADMIN_API_TOKEN: prodEnv.ADMIN_API_TOKEN });
  assert.equal(prevRes.ok, false);
  assert.equal(prevRes.status, 403);

  // Wrong token rejected
  const badRes = await createAdminSession(sql, "wrong-token", prodEnv);
  assert.equal(badRes.ok, false);
  assert.equal(badRes.status, 401);

  // Valid login issues opaque bearer token (hashed in DB)
  const login = await createAdminSession(sql, prodEnv.ADMIN_API_TOKEN, prodEnv, { now: 1000 });
  assert.equal(login.ok, true);
  assert.ok(login.token.length >= 64);

  const authReq = new Request("https://gemradar-ai.vercel.app/api/admin/announcements", {
    headers: { Authorization: `Bearer ${login.token}` },
  });
  assert.equal((await verifyAdminRequest(sql, authReq, prodEnv, 2000)).ok, true);
  // Expired session rejected
  assert.equal((await verifyAdminRequest(sql, authReq, prodEnv, 1000 + 3 * 60 * 60 * 1000)).ok, false);

  // CSRF check rejects missing header and cross-origin browser requests
  assert.equal(verifyCsrfHeader(new Request("https://gemradar-ai.vercel.app/api/admin/announcements/draft", { method: "POST" })), false);
  assert.equal(
    verifyCsrfHeader(
      new Request("https://gemradar-ai.vercel.app/api/admin/announcements/draft", {
        method: "POST",
        headers: { "X-Requested-With": "GemRadar-Admin", Origin: "https://evil.example", Host: "gemradar-ai.vercel.app" },
      })
    ),
    false
  );
  assert.equal(
    verifyCsrfHeader(
      new Request("https://gemradar-ai.vercel.app/api/admin/announcements/draft", {
        method: "POST",
        headers: { "X-Requested-With": "GemRadar-Admin", Origin: "https://gemradar-ai.vercel.app", Host: "gemradar-ai.vercel.app" },
      })
    ),
    true
  );

  // Logout revokes token
  await revokeAdminSession(sql, authReq);
  assert.equal((await verifyAdminRequest(sql, authReq, prodEnv, 2000)).ok, false);

  // Rate limiter blocks burst attempts
  const lim = createRateLimiter({ maxAttempts: 2, windowMs: 10_000 });
  assert.equal(lim("ip1", 1000).allowed, true);
  assert.equal(lim("ip1", 2000).allowed, true);
  assert.equal(lim("ip1", 3000).allowed, false);
});

test("resolveAdminSecret supports plain strings, Cloudflare Secrets Store bindings, and distinct non-leaky failure modes", async () => {
  const { sql } = makeSql();
  ensureAnnouncementSchema(sql);

  // Missing
  const missing = await resolveAdminSecret({ PREVIEW_MODE: false });
  assert.equal(missing.status, "missing");
  const missingRes = await createAdminSession(sql, "anything", { PREVIEW_MODE: false });
  assert.equal(missingRes.status, 503);
  assert.match(missingRes.error, /not bound/i);

  // Short ADMIN_API_TOKEN does NOT silently fall through to TELEGRAM_WEBHOOK_SECRET
  const shortEnv = { PREVIEW_MODE: false, ADMIN_API_TOKEN: "short123", TELEGRAM_WEBHOOK_SECRET: "fallback-secret-123456789" };
  const shortStatus = await resolveAdminSecret(shortEnv);
  assert.equal(shortStatus.status, "too_short");
  const shortRes = await createAdminSession(sql, "short123", shortEnv);
  assert.equal(shortRes.status, 503);
  assert.match(shortRes.error, /minimum length/i);

  // Cloudflare Secrets Store async binding ({ get(): Promise<string> })
  const storeToken = "store-secret-token-abcdef123456";
  const storeEnv = { PREVIEW_MODE: false, ADMIN_API_TOKEN: { get: async () => storeToken } };
  const storeStatus = await resolveAdminSecret(storeEnv);
  assert.equal(storeStatus.status, "ok");
  assert.equal(storeStatus.source, "admin_api_token_store");
  const storeLogin = await createAdminSession(sql, storeToken, storeEnv);
  assert.equal(storeLogin.ok, true);

  // Secrets Store error handled safely
  const errEnv = { PREVIEW_MODE: false, ADMIN_API_TOKEN: { get: async () => { throw new Error("store unavailable"); } } };
  const errRes = await createAdminSession(sql, storeToken, errEnv);
  assert.equal(errRes.status, 503);
  assert.match(errRes.error, /could not be read/i);

  // Unsupported binding object type
  const badTypeRes = await createAdminSession(sql, storeToken, { PREVIEW_MODE: false, ADMIN_API_TOKEN: { foo: "bar" } });
  assert.equal(badTypeRes.status, 503);
  assert.match(badTypeRes.error, /unsupported/i);

  // Proxied official Vercel origin allowed even when Host is workers.dev and X-Forwarded-Host is absent
  assert.equal(
    verifyCsrfHeader(
      new Request("https://gemradar-ai.pawansatoshi.workers.dev/api/admin/session", {
        method: "POST",
        headers: {
          "X-Requested-With": "GemRadar-Admin",
          Origin: "https://gemradar-ai.vercel.app",
          Host: "gemradar-ai.pawansatoshi.workers.dev",
        },
      })
    ),
    true
  );
  // Untrusted origin still blocked
  assert.equal(
    verifyCsrfHeader(
      new Request("https://gemradar-ai.pawansatoshi.workers.dev/api/admin/session", {
        method: "POST",
        headers: {
          "X-Requested-With": "GemRadar-Admin",
          Origin: "https://evil.vercel.app",
          Host: "gemradar-ai.pawansatoshi.workers.dev",
        },
      })
    ),
    false
  );
});

test("explicit subscriber consent and historical migration never auto-subscribe users", () => {
  const { sql } = makeSql();
  ensureAnnouncementSchema(sql);
  sql.exec("CREATE TABLE telegram_updates(update_id INTEGER PRIMARY KEY, chat_id TEXT NOT NULL)");
  sql.exec("INSERT INTO telegram_updates VALUES(1, '111111111'), (2, '222222222'), (3, '111111111')");

  // /start interaction records user with subscribed=0
  const touched = upsertSubscriberTouch(sql, { id: "333333333", first_name: "Alice" }, { source: "start" });
  assert.equal(touched.subscribed, false);

  // Explicit opt-in & opt-out
  assert.equal(setSubscriberConsent(sql, "333333333", true).subscribed, true);
  assert.equal(setSubscriberConsent(sql, "333333333", false).subscribed, false);
  // Touching again after opt-out does NOT re-subscribe
  upsertSubscriberTouch(sql, { id: "333333333" }, { source: "start" });
  assert.equal(getSubscriber(sql, "333333333").subscribed, false);
  // Explicit re-subscribe works
  assert.equal(setSubscriberConsent(sql, "333333333", true).subscribed, true);

  // Historical migration imports missing IDs with subscribed=0 and honest limitation text
  const mig = migrateHistoricalSubscribers(sql, { ownerChatId: "999999999" });
  assert.equal(mig.ok, true);
  assert.equal(mig.migrated, 3);
  assert.equal(getSubscriber(sql, "111111111").subscribed, false);
  assert.equal(getSubscriber(sql, "222222222").subscribed, false);
  assert.equal(getSubscriber(sql, "999999999").subscribed, false);
  assert.match(mig.note, /cannot enumerate/i);

  const st = subscriberStats(sql);
  assert.equal(st.total, 4);
  assert.equal(st.reachableSubscribed, 1);
  assert.equal(st.migratedPending, 3);
});

test("announcement draft, idempotency, preview/cancel, deduped queue, and durable outbox handle 429, 403, retries, ambiguous sends, and crash recovery", async () => {
  const { sql } = makeSql();
  ensureAnnouncementSchema(sql);

  // Seed 4 opted-in subscribers + 1 unsubscribed user
  setSubscriberConsent(sql, "100001", true); // sent
  setSubscriberConsent(sql, "100002", true); // 429 then sent
  setSubscriberConsent(sql, "100003", true); // permanent 403 blocked -> skipped + blocked=1
  setSubscriberConsent(sql, "100004", true); // timeout -> ambiguous
  upsertSubscriberTouch(sql, { id: "100005" }); // NOT subscribed -> excluded

  // Draft + idempotency key deduplication
  const d1 = createAnnouncementDraft(sql, {
    title: "GemRadar AI Update",
    body: "Official launch notes are now live on the website.",
    xPostUrl: "https://x.com/GemRadar_AI/status/1876543210123456789",
    imageUrl: "/brand/GemRadarAI-OG-Image.webp",
    idempotencyKey: "release-note-1",
  });
  const d2 = createAnnouncementDraft(sql, {
    title: "GemRadar AI Update",
    body: "Duplicate submit should return original draft.",
    idempotencyKey: "release-note-1",
  });
  assert.equal(d1.ok, true);
  assert.equal(d2.duplicate, true);
  assert.equal(d2.announcement.id, d1.announcement.id);

  // Draft preview is formatted with HTML escaping and test warning
  const preview = formatTelegramAnnouncementMessage(d1.announcement, { isTest: true });
  assert.match(preview.html, /OWNER TEST PREVIEW/);
  assert.match(preview.html, /x\.com\/GemRadar_AI\/status\/1876543210123456789/);

  // Cancel works and prevents later confirmation
  const dCancel = createAnnouncementDraft(sql, { title: "Cancelled Note", body: "This draft must never be sent to anyone." });
  assert.equal(cancelAnnouncement(sql, dCancel.announcement.id).announcement.status, "cancelled");
  assert.equal(confirmAndQueueAnnouncement(sql, dCancel.announcement.id).ok, false);
  // Cancelled draft never appears in public /api/news
  assert.equal(listPublishedAnnouncements(sql).length, 0);

  // Confirm queues ONLY opted-in subscribers (4 targets, NOT 100005)
  const conf1 = confirmAndQueueAnnouncement(sql, d1.announcement.id, { now: 10_000 });
  const conf2 = confirmAndQueueAnnouncement(sql, d1.announcement.id, { now: 10_100 });
  assert.equal(conf1.announcement.delivery.totalTargets, 4);
  assert.equal(conf1.announcement.delivery.queued, 4);
  assert.equal(conf2.duplicate, true);

  // Public news feed exposes only published announcements, zero subscriber data
  const pub = listPublishedAnnouncements(sql);
  assert.equal(pub.length, 1);
  assert.equal(pub[0].title, "GemRadar AI Update");
  assert.equal("chat_id" in pub[0], false);

  // Simulate stuck 'sending' row from worker crash
  sql.exec(
    "INSERT INTO announcement_outbox(id, announcement_id, chat_id, status, attempts, next_retry_at, updated_at) VALUES(?, ?, ?, 'sending', 1, 0, ?)",
    "stuck_1",
    d1.announcement.id,
    "100099",
    new Date(1000).toISOString()
  );

  // Batch 1
  const b1 = await processAnnouncementBatch(sql, {
    now: 200_000,
    sendFn: async (chatId) => {
      if (chatId === "100001") return { message_id: 501 };
      if (chatId === "100002") {
        const e = Error("Too Many Requests");
        e.error_code = 429;
        e.parameters = { retry_after: 5 };
        throw e;
      }
      if (chatId === "100003") {
        const e = Error("Forbidden: bot was blocked by the user");
        e.error_code = 403;
        throw e;
      }
      if (chatId === "100004") {
        const e = Error("Request timeout");
        e.ambiguous = true;
        throw e;
      }
      return { message_id: 999 };
    },
  });
  assert.equal(b1.sent, 1);
  assert.equal(b1.retried, 1);
  assert.equal(b1.skipped, 1);
  assert.equal(b1.ambiguous, 2); // 1 timeout + 1 crash-recovered stuck row
  assert.equal(getSubscriber(sql, "100003").blocked, true);

  // Batch 2 retries 100002 after retry_after elapses
  const b2 = await processAnnouncementBatch(sql, {
    now: 206_000,
    sendFn: async (chatId) => {
      assert.equal(chatId, "100002");
      return { message_id: 502 };
    },
  });
  assert.equal(b2.sent, 1);

  // Overview reflects honest counts (never claims exactly-once on ambiguous rows)
  const ov = getAdminAnnouncementOverview(sql);
  const ann = ov.announcements.find((a) => a.id === d1.announcement.id);
  assert.equal(ann.delivery.sent, 2);
  assert.equal(ann.delivery.skipped, 1);
  assert.equal(ann.delivery.ambiguous, 2);
  assert.equal(ann.delivery.queued, 0);
  assert.equal(ann.status, "completed_with_errors");
});

test("refresh schedule telemetry reports preview-paused, scheduled, overdue, unknown, and zeroFresh per chain honestly", () => {
  const prev = buildRefreshSchedule({ previewMode: true, now: 1000, nextAlarm: 5000 });
  assert.equal(prev.nextCheckState, "preview-paused");
  assert.equal(prev.chains.solana.zeroFresh, true);
  assert.equal(prev.chains.bsc.zeroFresh, true);
  assert.equal(prev.chains.ethereum.zeroFresh, true);
  assert.equal(prev.manualRefreshMode, "snapshot-reload");

  const overdue = buildRefreshSchedule({
    previewMode: false,
    now: 20_000,
    nextAlarm: 10_000,
    status: { state: "ok", lastSuccessfulScan: "2026-12-19T00:00:00Z" },
    activeFreshness: { byChain: { solana: { fresh: 3, total: 10 }, bsc: { fresh: 0, total: 2 }, ethereum: { fresh: 0, total: 5 } } },
  });
  assert.equal(overdue.nextCheckState, "overdue");
  assert.equal(overdue.chains.solana.zeroFresh, false);
  assert.equal(overdue.chains.bsc.zeroFresh, true);
  assert.equal(overdue.chains.ethereum.zeroFresh, true);

  const unk = buildRefreshSchedule({ previewMode: false, now: 20_000, nextAlarm: null });
  assert.equal(unk.nextCheckState, "unknown");
  assert.equal(unk.nextScheduledCheckAt, null);
});

test("dashboard includes plain-language labels, News view, Admin view, smart refresh countdown, backoff, and never persists admin token in browser storage", () => {
  const scriptMatch = page.match(/<script>([\s\S]*)<\/script>/);
  assert.ok(scriptMatch, "dashboard inline script missing");
  // Must parse cleanly
  new Function(scriptMatch[1]);

  for (const label of [
    "smart-refresh",
    "news-banner",
    "Data update pending",
    "Awaiting fresh data",
    "Background updates in progress",
    "Verified opportunities",
    "AI research in progress",
    "Recently updated tokens",
    "Official News",
    "Owner Announcement Panel",
    "Advanced Diagnostics — Provider Health, Latency, Quotas & SQL Writes",
    "scheduleNextPoll",
    "visibilityState",
    "Manual Refresh reloads stored snapshot without calling upstream providers.",
  ]) {
    assert.ok(page.includes(label), `Missing expected UI element/label: ${label}`);
  }
  // Security: admin token must NEVER be saved to localStorage or sessionStorage
  assert.equal(/localStorage\.setItem\([^)]*admin/i.test(page), false);
  assert.equal(/sessionStorage\.setItem\([^)]*admin/i.test(page), false);
});

test("Worker preview routes serve public /api/news and fail closed (403) on /api/admin/announcements*", async () => {
  const { sql } = makeSql();
  const storage = { sql, async getAlarm() { return null; }, async setAlarm() {} };
  const env = {
    PREVIEW_MODE: true,
    RADAR: {
      idFromName(n) { return n; },
      get() { return { fetch: (u, init) => radar.fetch(new Request(u, init)) }; },
    },
  };
  const radar = new Radar({ storage }, env);

  const newsRes = await worker.fetch(new Request("https://local.test/api/news"), env);
  assert.equal(newsRes.status, 200);
  const newsJson = await newsRes.json();
  assert.ok(Array.isArray(newsJson.announcements));

  const adminGet = await worker.fetch(new Request("https://local.test/api/admin/announcements"), env);
  assert.equal(adminGet.status, 403);

  const adminSession = await worker.fetch(
    new Request("https://local.test/api/admin/session", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Requested-With": "GemRadar-Admin" },
      body: JSON.stringify({ token: "anything" }),
    }),
    env
  );
  assert.equal(adminSession.status, 403);
});
