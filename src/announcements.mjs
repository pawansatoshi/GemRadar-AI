import { OFFICIAL_LINKS } from "./brand-config.mjs";

const MAX_TITLE_LEN = 120;
const MAX_BODY_LEN = 3200;
const STUCK_SENDING_MS = 120_000;
const SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const VALID_LANGS = new Set(["all", "en", "hi", "es", "pt", "ar", "tr", "id"]);
const VALID_AUDIENCES = new Set(["all", "en", "hi", "es", "pt", "ar", "tr", "id"]);
const ALLOWED_IMAGE_HOSTS = new Set(["gemradar-ai.vercel.app", "pbs.twimg.com"]);

// -----------------------------------------------------------------------------
// Schema (idempotent, strictly additive — preserves all existing V9 tables)
// -----------------------------------------------------------------------------
export function ensureAnnouncementSchema(sql) {
  sql.exec(
    "CREATE TABLE IF NOT EXISTS bot_subscribers(" +
      "chat_id TEXT PRIMARY KEY," +
      "first_name TEXT," +
      "username TEXT," +
      "language TEXT NOT NULL DEFAULT 'en'," +
      "subscribed INTEGER NOT NULL DEFAULT 0," +
      "opted_in_at TEXT," +
      "opted_out_at TEXT," +
      "blocked INTEGER NOT NULL DEFAULT 0," +
      "source TEXT NOT NULL DEFAULT 'start'," +
      "last_seen_at TEXT NOT NULL," +
      "updated_at TEXT NOT NULL)"
  );
  sql.exec("CREATE INDEX IF NOT EXISTS bot_subscribers_active ON bot_subscribers(subscribed, blocked, language)");
  sql.exec(
    "CREATE TABLE IF NOT EXISTS announcements(" +
      "id TEXT PRIMARY KEY," +
      "status TEXT NOT NULL," +
      "title TEXT NOT NULL," +
      "body TEXT NOT NULL," +
      "x_post_url TEXT," +
      "image_url TEXT," +
      "language TEXT NOT NULL DEFAULT 'all'," +
      "audience TEXT NOT NULL DEFAULT 'all'," +
      "created_by TEXT NOT NULL," +
      "created_at TEXT NOT NULL," +
      "updated_at TEXT NOT NULL," +
      "confirmed_at TEXT," +
      "test_sent_at TEXT," +
      "total_targets INTEGER NOT NULL DEFAULT 0," +
      "queued_count INTEGER NOT NULL DEFAULT 0," +
      "sent_count INTEGER NOT NULL DEFAULT 0," +
      "failed_count INTEGER NOT NULL DEFAULT 0," +
      "skipped_count INTEGER NOT NULL DEFAULT 0," +
      "ambiguous_count INTEGER NOT NULL DEFAULT 0," +
      "idempotency_key TEXT UNIQUE)"
  );
  sql.exec("CREATE INDEX IF NOT EXISTS announcements_status ON announcements(status, confirmed_at)");
  sql.exec(
    "CREATE TABLE IF NOT EXISTS announcement_outbox(" +
      "id TEXT PRIMARY KEY," +
      "announcement_id TEXT NOT NULL," +
      "chat_id TEXT NOT NULL," +
      "status TEXT NOT NULL," +
      "attempts INTEGER NOT NULL DEFAULT 0," +
      "next_retry_at INTEGER NOT NULL DEFAULT 0," +
      "last_error TEXT," +
      "telegram_message_id INTEGER," +
      "sent_at TEXT," +
      "updated_at TEXT NOT NULL," +
      "UNIQUE(announcement_id, chat_id))"
  );
  sql.exec("CREATE INDEX IF NOT EXISTS announcement_outbox_due ON announcement_outbox(status, next_retry_at)");
  sql.exec(
    "CREATE TABLE IF NOT EXISTS announcement_audit_log(" +
      "id TEXT PRIMARY KEY," +
      "actor TEXT NOT NULL," +
      "channel TEXT NOT NULL," +
      "action TEXT NOT NULL," +
      "target_id TEXT," +
      "detail TEXT," +
      "created_at TEXT NOT NULL)"
  );
  sql.exec("CREATE INDEX IF NOT EXISTS announcement_audit_at ON announcement_audit_log(created_at)");
  sql.exec(
    "CREATE TABLE IF NOT EXISTS admin_sessions(" +
      "token_hash TEXT PRIMARY KEY," +
      "actor TEXT NOT NULL," +
      "created_at INTEGER NOT NULL," +
      "expires_at INTEGER NOT NULL)"
  );
}

// -----------------------------------------------------------------------------
// Security & Validation Helpers
// -----------------------------------------------------------------------------
export function timingSafeEqualStr(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  if (!a.length || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function sha256Hex(value) {
  const bytes = new TextEncoder().encode(String(value));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function randomTokenHex(byteCount = 32) {
  const arr = new Uint8Array(byteCount);
  crypto.getRandomValues(arr);
  return [...arr].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function isAuthorizedTelegramOwner(senderId, env) {
  const ownerId = String(env?.TELEGRAM_CHAT_ID ?? "").trim();
  const actualId = String(senderId ?? "").trim();
  if (!/^\d{5,20}$/.test(ownerId)) return false;
  if (!/^\d{5,20}$/.test(actualId)) return false;
  return timingSafeEqualStr(actualId, ownerId);
}

export function sanitizeAnnouncementText(raw, maxLen = MAX_BODY_LEN) {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\r\n/g, "\n")
    .trim()
    .slice(0, maxLen);
}

export function escapeTelegramHtml(raw) {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Strict official X post URL validator (never scrapes or fetches arbitrary URLs)
export function validateOfficialXUrl(raw) {
  if (raw == null || raw === "") return { ok: true, url: null };
  if (typeof raw !== "string") return { ok: false, error: "Invalid X post URL." };
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, url: null };
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: "X post URL must be a valid https://x.com/GemRadar_AI/... URL." };
  }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password) {
    return { ok: false, error: "Only HTTPS official X links without credentials are allowed." };
  }
  const host = parsed.hostname.toLowerCase();
  if (host !== "x.com" && host !== "twitter.com" && host !== "www.x.com" && host !== "www.twitter.com") {
    return { ok: false, error: "Only official x.com/GemRadar_AI links are allowed." };
  }
  const statusMatch = parsed.pathname.match(/^\/GemRadar_AI\/status\/(\d{5,25})\/?$/i);
  if (statusMatch) {
    return { ok: true, url: `https://x.com/GemRadar_AI/status/${statusMatch[1]}` };
  }
  if (/^\/GemRadar_AI\/?$/i.test(parsed.pathname)) {
    return { ok: true, url: "https://x.com/GemRadar_AI" };
  }
  return { ok: false, error: "URL must belong to the official @GemRadar_AI X account." };
}

// Strict image URL validator — allows local approved /brand/* assets or allowlisted HTTPS hosts only.
// Blocks private/loopback IPs, data:, javascript:, and arbitrary hosts (no SSRF risk).
export function validateSafeImageUrl(raw) {
  if (raw == null || raw === "") return { ok: true, url: null };
  if (typeof raw !== "string") return { ok: false, error: "Invalid image URL." };
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, url: null };
  if (trimmed.startsWith("/brand/")) {
    if (trimmed.includes("..") || trimmed.includes("\\") || !/\.(png|webp|jpg|jpeg)$/i.test(trimmed)) {
      return { ok: false, error: "Local brand image must be a valid /brand/*.png|webp|jpg path." };
    }
    return { ok: true, url: trimmed };
  }
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: "Image URL must be an approved /brand/ path or HTTPS URL." };
  }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password) {
    return { ok: false, error: "Only HTTPS image URLs are allowed." };
  }
  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_IMAGE_HOSTS.has(host)) {
    return { ok: false, error: `Image host must be one of: ${[...ALLOWED_IMAGE_HOSTS].join(", ")} or /brand/.` };
  }
  return { ok: true, url: parsed.href };
}

// Sliding-window in-memory rate limiter (reset safely on isolate restart)
export function createRateLimiter({ maxAttempts = 20, windowMs = 60_000 } = {}) {
  const hits = new Map();
  return function check(key, now = Date.now()) {
    const k = String(key || "global");
    const list = (hits.get(k) ?? []).filter((ts) => now - ts < windowMs);
    if (list.length >= maxAttempts) {
      hits.set(k, list);
      return { allowed: false, retryAfterSec: Math.ceil((windowMs - (now - list[0])) / 1000) };
    }
    list.push(now);
    hits.set(k, list);
    if (hits.size > 500) {
      for (const [hk, arr] of hits.entries()) {
        if (!arr.some((ts) => now - ts < windowMs)) hits.delete(hk);
      }
    }
    return { allowed: true, retryAfterSec: 0 };
  };
}

// -----------------------------------------------------------------------------
// Admin Session Authentication (server-side SHA-256 hashed Bearer token)
// -----------------------------------------------------------------------------
export const MIN_ADMIN_SECRET_LENGTH = 16;

async function readSecretBinding(raw) {
  if (raw === undefined || raw === null) return { present: false, value: "", status: "missing" };
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return { present: false, value: "", status: "missing" };
    if (trimmed.length < MIN_ADMIN_SECRET_LENGTH) return { present: true, value: "", status: "too_short" };
    return { present: true, value: trimmed, status: "ok" };
  }
  // Support Cloudflare Secrets Store async bindings ({ get(): Promise<string> })
  if (typeof raw === "object" && typeof raw.get === "function") {
    try {
      const resolved = await raw.get();
      if (typeof resolved !== "string") return { present: true, value: "", status: "invalid_binding" };
      const trimmed = resolved.trim();
      if (!trimmed) return { present: true, value: "", status: "missing" };
      if (trimmed.length < MIN_ADMIN_SECRET_LENGTH) return { present: true, value: "", status: "too_short" };
      return { present: true, value: trimmed, status: "ok", viaStore: true };
    } catch {
      return { present: true, value: "", status: "binding_error", viaStore: true };
    }
  }
  return { present: true, value: "", status: "invalid_binding" };
}

export async function resolveAdminSecret(env) {
  const primary = await readSecretBinding(env?.ADMIN_API_TOKEN);
  if (primary.status === "ok") {
    return { value: primary.value, source: primary.viaStore ? "admin_api_token_store" : "admin_api_token", status: "ok" };
  }
  // Do NOT silently fall through if ADMIN_API_TOKEN is explicitly bound but invalid/too short/unreadable
  if (primary.present) {
    return { value: "", source: primary.viaStore ? "admin_api_token_store" : "admin_api_token", status: primary.status };
  }
  const fallback = await readSecretBinding(env?.TELEGRAM_WEBHOOK_SECRET);
  if (fallback.status === "ok") {
    return { value: fallback.value, source: fallback.viaStore ? "telegram_webhook_secret_store" : "telegram_webhook_secret", status: "ok" };
  }
  if (fallback.present) {
    return { value: "", source: fallback.viaStore ? "telegram_webhook_secret_store" : "telegram_webhook_secret", status: fallback.status };
  }
  return { value: "", source: "none", status: "missing" };
}

export function getConfiguredAdminSecret(env) {
  const adminToken = typeof env?.ADMIN_API_TOKEN === "string" ? env.ADMIN_API_TOKEN.trim() : "";
  if (adminToken.length >= MIN_ADMIN_SECRET_LENGTH) return adminToken;
  if (adminToken.length > 0) return "";
  const fallback = typeof env?.TELEGRAM_WEBHOOK_SECRET === "string" ? env.TELEGRAM_WEBHOOK_SECRET.trim() : "";
  if (fallback.length >= MIN_ADMIN_SECRET_LENGTH) return fallback;
  return "";
}

function adminConfigError(status) {
  if (status === "too_short") return `ADMIN_API_TOKEN is bound on the server but does not meet the ${MIN_ADMIN_SECRET_LENGTH}-character minimum length.`;
  if (status === "binding_error") return "ADMIN_API_TOKEN binding could not be read on the server.";
  if (status === "invalid_binding") return "ADMIN_API_TOKEN binding type is unsupported on the server.";
  return "ADMIN_API_TOKEN is not bound on the active Worker deployment.";
}

export async function createAdminSession(sql, secret, env, { actor = "owner", now = Date.now() } = {}) {
  if (env?.PREVIEW_MODE) return { ok: false, status: 403, error: "Admin panel mutations are disabled in preview mode." };
  const resolved = await resolveAdminSecret(env);
  if (resolved.status !== "ok" || !resolved.value) {
    return { ok: false, status: 503, error: adminConfigError(resolved.status) };
  }
  if (!timingSafeEqualStr(String(secret ?? "").trim(), resolved.value)) {
    return { ok: false, status: 401, error: "Invalid admin token." };
  }
  const token = randomTokenHex(32);
  const tokenHash = await sha256Hex(token);
  const expiresAt = now + SESSION_TTL_MS;
  sql.exec("DELETE FROM admin_sessions WHERE expires_at <= ?", now);
  sql.exec(
    "INSERT INTO admin_sessions(token_hash, actor, created_at, expires_at) VALUES(?, ?, ?, ?)",
    tokenHash,
    actor,
    now,
    expiresAt
  );
  recordAudit(sql, { actor, channel: "web", action: "admin_login", detail: "Session created" });
  return { ok: true, token, expiresAt: new Date(expiresAt).toISOString(), actor };
}

export async function verifyAdminRequest(sql, request, env, now = Date.now()) {
  if (env?.PREVIEW_MODE) return { ok: false, status: 403, error: "Admin panel is disabled in preview mode." };
  const authHeader = request.headers.get("Authorization") ?? "";
  const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (bearer.length >= 32) {
    const hash = await sha256Hex(bearer);
    const row = [...sql.exec("SELECT actor, expires_at FROM admin_sessions WHERE token_hash = ?", hash)][0];
    if (row && Number(row.expires_at) > now) {
      return { ok: true, actor: row.actor, sessionHash: hash };
    }
    return { ok: false, status: 401, error: "Admin session expired or invalid." };
  }
  // Optional direct header token for scripted owner CLI automation
  const direct = request.headers.get("X-GemRadar-Admin-Token") ?? "";
  const resolved = await resolveAdminSecret(env);
  if (direct && resolved.status === "ok" && timingSafeEqualStr(direct, resolved.value)) {
    return { ok: true, actor: "owner-token", sessionHash: null };
  }
  return { ok: false, status: 401, error: "Authentication required." };
}

export async function revokeAdminSession(sql, request) {
  const authHeader = request.headers.get("Authorization") ?? "";
  const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!bearer) return { ok: true };
  const hash = await sha256Hex(bearer);
  sql.exec("DELETE FROM admin_sessions WHERE token_hash = ?", hash);
  return { ok: true };
}

const TRUSTED_ADMIN_HOSTS = new Set(["gemradar-ai.vercel.app"]);

export function verifyCsrfHeader(request) {
  const method = (request.method || "GET").toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return true;
  if (request.headers.get("X-Requested-With") !== "GemRadar-Admin") return false;
  const origin = request.headers.get("Origin");
  if (!origin) return true; // Non-browser CLI callers with Bearer/header token
  try {
    const oUrl = new URL(origin);
    if (oUrl.protocol !== "https:" && oUrl.hostname !== "127.0.0.1" && oUrl.hostname !== "localhost") return false;
    const oHost = oUrl.host.toLowerCase();
    const rHost = (request.headers.get("X-Forwarded-Host") || request.headers.get("Host") || new URL(request.url).host).toLowerCase();
    return oHost === rHost || (oUrl.protocol === "https:" && TRUSTED_ADMIN_HOSTS.has(oHost));
  } catch {
    return false;
  }
}

// -----------------------------------------------------------------------------
// Audit Log
// -----------------------------------------------------------------------------
export function recordAudit(sql, { actor = "system", channel = "internal", action, targetId = null, detail = null, now = Date.now() }) {
  const id = `aud_${now}_${randomTokenHex(4)}`;
  sql.exec(
    "INSERT INTO announcement_audit_log(id, actor, channel, action, target_id, detail, created_at) VALUES(?, ?, ?, ?, ?, ?, ?)",
    id,
    String(actor).slice(0, 64),
    String(channel).slice(0, 24),
    String(action).slice(0, 64),
    targetId ? String(targetId).slice(0, 80) : null,
    detail ? sanitizeAnnouncementText(String(detail), 240) : null,
    new Date(now).toISOString()
  );
}

// -----------------------------------------------------------------------------
// Subscriber Registry (Explicit Opt-In Consent Only!)
// -----------------------------------------------------------------------------
export function upsertSubscriberTouch(sql, userOrChat, { language = "en", source = "start", now = Date.now() } = {}) {
  const chatId = String(userOrChat?.id ?? userOrChat ?? "").trim();
  if (!/^\d{5,20}$/.test(chatId)) return null;
  const ts = new Date(now).toISOString();
  const safeLang = VALID_LANGS.has(language) && language !== "all" ? language : "en";
  const firstName = sanitizeAnnouncementText(userOrChat?.first_name ?? "", 64) || null;
  const username = sanitizeAnnouncementText(userOrChat?.username ?? "", 48) || null;
  const existing = [...sql.exec("SELECT chat_id, subscribed, blocked FROM bot_subscribers WHERE chat_id = ?", chatId)][0];
  if (!existing) {
    // Explicit consent rule: NEVER silently opt in new users!
    sql.exec(
      "INSERT INTO bot_subscribers(chat_id, first_name, username, language, subscribed, blocked, source, last_seen_at, updated_at) " +
        "VALUES(?, ?, ?, ?, 0, 0, ?, ?, ?)",
      chatId,
      firstName,
      username,
      safeLang,
      String(source).slice(0, 32),
      ts,
      ts
    );
  } else {
    // Clear blocked only on genuine inbound user interaction, never override explicit opt-out
    sql.exec(
      "UPDATE bot_subscribers SET first_name = COALESCE(?, first_name), username = COALESCE(?, username), language = ?, blocked = 0, last_seen_at = ?, updated_at = ? WHERE chat_id = ?",
      firstName,
      username,
      safeLang,
      ts,
      ts,
      chatId
    );
  }
  return getSubscriber(sql, chatId);
}

export function setSubscriberConsent(sql, chatIdRaw, subscribed, { language = "en", source = "command", now = Date.now() } = {}) {
  const chatId = String(chatIdRaw ?? "").trim();
  if (!/^\d{5,20}$/.test(chatId)) return null;
  upsertSubscriberTouch(sql, { id: chatId }, { language, source, now });
  const ts = new Date(now).toISOString();
  if (subscribed) {
    sql.exec(
      "UPDATE bot_subscribers SET subscribed = 1, opted_in_at = ?, opted_out_at = NULL, blocked = 0, source = ?, updated_at = ? WHERE chat_id = ?",
      ts,
      String(source).slice(0, 32),
      ts,
      chatId
    );
  } else {
    sql.exec(
      "UPDATE bot_subscribers SET subscribed = 0, opted_out_at = ?, source = ?, updated_at = ? WHERE chat_id = ?",
      ts,
      String(source).slice(0, 32),
      ts,
      chatId
    );
  }
  return getSubscriber(sql, chatId);
}

export function markSubscriberBlocked(sql, chatIdRaw, now = Date.now()) {
  const chatId = String(chatIdRaw ?? "").trim();
  if (!/^\d{5,20}$/.test(chatId)) return;
  const ts = new Date(now).toISOString();
  sql.exec("UPDATE bot_subscribers SET blocked = 1, updated_at = ? WHERE chat_id = ?", ts, chatId);
}

export function getSubscriber(sql, chatIdRaw) {
  const chatId = String(chatIdRaw ?? "").trim();
  const row = [...sql.exec("SELECT * FROM bot_subscribers WHERE chat_id = ?", chatId)][0];
  if (!row) return null;
  return {
    chatId: row.chat_id,
    firstName: row.first_name,
    username: row.username,
    language: row.language,
    subscribed: Boolean(row.subscribed),
    optedInAt: row.opted_in_at,
    optedOutAt: row.opted_out_at,
    blocked: Boolean(row.blocked),
    source: row.source,
    lastSeenAt: row.last_seen_at,
    updatedAt: row.updated_at,
  };
}

export function subscriberStats(sql) {
  const rows = [...sql.exec("SELECT subscribed, blocked, opted_out_at, source, COUNT(*) AS n FROM bot_subscribers GROUP BY subscribed, blocked, opted_out_at IS NOT NULL, source")];
  let total = 0;
  let subscribed = 0;
  let optedOut = 0;
  let blocked = 0;
  let awaitingConsent = 0;
  let migratedPending = 0;
  for (const r of rows) {
    const n = Number(r.n) || 0;
    total += n;
    if (r.blocked) blocked += n;
    else if (r.subscribed) subscribed += n;
    else if (r.opted_out_at) optedOut += n;
    else awaitingConsent += n;
    if (!r.subscribed && !r.opted_out_at && r.source === "historical-migration") migratedPending += n;
  }
  return {
    total,
    reachableSubscribed: subscribed,
    optedOut,
    blocked,
    awaitingConsent,
    migratedPending,
    telegramApiLimitation:
      "Telegram Bot API does not allow listing historical users who have not interacted since subscriber tracking began. Invite earlier users to send /start and tap Subscribe.",
  };
}

// Recover legitimately stored historical chat IDs from telegram_updates WITHOUT auto-subscribing them
export function migrateHistoricalSubscribers(sql, { ownerChatId = null, actor = "owner", channel = "internal", now = Date.now() } = {}) {
  const ts = new Date(now).toISOString();
  const seen = new Set();
  let migrated = 0;
  let alreadyTracked = 0;
  try {
    const rows = [...sql.exec("SELECT DISTINCT chat_id FROM telegram_updates")];
    for (const r of rows) {
      const id = String(r.chat_id ?? "").trim();
      if (/^\d{5,20}$/.test(id)) seen.add(id);
    }
  } catch {
    // Table may not exist in isolated unit tests
  }
  if (ownerChatId && /^\d{5,20}$/.test(String(ownerChatId).trim())) {
    seen.add(String(ownerChatId).trim());
  }
  for (const chatId of seen) {
    const exists = [...sql.exec("SELECT chat_id FROM bot_subscribers WHERE chat_id = ?", chatId)][0];
    if (exists) {
      alreadyTracked++;
      continue;
    }
    // Always subscribed=0 (consent required before mass announcements!)
    sql.exec(
      "INSERT INTO bot_subscribers(chat_id, language, subscribed, blocked, source, last_seen_at, updated_at) VALUES(?, 'en', 0, 0, 'historical-migration', ?, ?)",
      chatId,
      ts,
      ts
    );
    migrated++;
  }
  recordAudit(sql, {
    actor,
    channel,
    action: "subscriber_migration",
    detail: `migrated=${migrated}, existing=${alreadyTracked}`,
    now,
  });
  return {
    ok: true,
    migrated,
    alreadyTracked,
    totalRecovered: seen.size,
    stats: subscriberStats(sql),
    note: "Historical IDs were recovered with subscribed=0 (explicit opt-in required). Telegram cannot enumerate users missing from local history; invite them to /start again.",
  };
}

// -----------------------------------------------------------------------------
// Announcement Lifecycle (Draft -> Preview / Test -> Confirm -> Outbox / Cancel)
// -----------------------------------------------------------------------------
export function mapAnnouncementRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    status: row.status,
    title: row.title,
    body: row.body,
    xPostUrl: row.x_post_url,
    imageUrl: row.image_url,
    language: row.language,
    audience: row.audience,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    confirmedAt: row.confirmed_at,
    testSentAt: row.test_sent_at,
    delivery: {
      totalTargets: Number(row.total_targets) || 0,
      queued: Number(row.queued_count) || 0,
      sent: Number(row.sent_count) || 0,
      failed: Number(row.failed_count) || 0,
      skipped: Number(row.skipped_count) || 0,
      ambiguous: Number(row.ambiguous_count) || 0,
    },
    idempotencyKey: row.idempotency_key,
  };
}

export function createAnnouncementDraft(sql, input = {}, { actor = "owner", channel = "web", now = Date.now() } = {}) {
  const title = sanitizeAnnouncementText(input.title, MAX_TITLE_LEN);
  const body = sanitizeAnnouncementText(input.body, MAX_BODY_LEN);
  if (title.length < 3) return { ok: false, status: 400, error: "Title must be at least 3 characters." };
  if (body.length < 10) return { ok: false, status: 400, error: "Message body must be at least 10 characters." };

  const xCheck = validateOfficialXUrl(input.xPostUrl);
  if (!xCheck.ok) return { ok: false, status: 400, error: xCheck.error };

  const imgCheck = validateSafeImageUrl(input.imageUrl);
  if (!imgCheck.ok) return { ok: false, status: 400, error: imgCheck.error };

  const language = VALID_LANGS.has(input.language) ? input.language : "all";
  const audience = VALID_AUDIENCES.has(input.audience) ? input.audience : "all";
  const idempotencyKey = typeof input.idempotencyKey === "string" && input.idempotencyKey.trim()
    ? sanitizeAnnouncementText(input.idempotencyKey, 96)
    : null;

  if (idempotencyKey) {
    const dup = [...sql.exec("SELECT * FROM announcements WHERE idempotency_key = ?", idempotencyKey)][0];
    if (dup) {
      return { ok: true, duplicate: true, announcement: mapAnnouncementRow(dup) };
    }
  }

  const id = `ann_${now}_${randomTokenHex(4)}`;
  const ts = new Date(now).toISOString();
  sql.exec(
    "INSERT INTO announcements(id, status, title, body, x_post_url, image_url, language, audience, created_by, created_at, updated_at, idempotency_key) " +
      "VALUES(?, 'draft', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    id,
    title,
    body,
    xCheck.url,
    imgCheck.url,
    language,
    audience,
    String(actor).slice(0, 64),
    ts,
    ts,
    idempotencyKey
  );
  recordAudit(sql, { actor, channel, action: "announcement_draft_created", targetId: id, detail: title, now });
  const row = [...sql.exec("SELECT * FROM announcements WHERE id = ?", id)][0];
  return { ok: true, duplicate: false, announcement: mapAnnouncementRow(row) };
}

export function formatTelegramAnnouncementMessage(announcement, { isTest = false } = {}) {
  const prefix = isTest ? "🧪 <b>[OWNER TEST PREVIEW — NOT BROADCAST]</b>\n\n" : "📢 <b>GemRadar AI · Official Announcement</b>\n\n";
  const lines = [
    prefix + `<b>${escapeTelegramHtml(announcement.title)}</b>`,
    "",
    escapeTelegramHtml(announcement.body),
  ];
  const buttons = [];
  if (announcement.xPostUrl) {
    lines.push("", `Official X post: ${escapeTelegramHtml(announcement.xPostUrl)}`);
    buttons.push([{ text: "View on X", url: announcement.xPostUrl }]);
  }
  buttons.push([{ text: "Open Website", url: OFFICIAL_LINKS.website }, { text: "Unsubscribe", callback_data: "/unsubscribe" }]);
  return {
    html: lines.join("\n").slice(0, 4000),
    keyboard: { inline_keyboard: buttons },
  };
}

export function confirmAndQueueAnnouncement(sql, announcementId, { actor = "owner", channel = "web", now = Date.now() } = {}) {
  const row = [...sql.exec("SELECT * FROM announcements WHERE id = ?", announcementId)][0];
  if (!row) return { ok: false, status: 404, error: "Announcement draft not found." };
  if (row.status === "confirmed" || row.status === "sending" || row.status === "completed") {
    return { ok: true, duplicate: true, announcement: mapAnnouncementRow(row) };
  }
  if (row.status !== "draft") {
    return { ok: false, status: 409, error: `Announcement cannot be confirmed from status '${row.status}'.` };
  }

  const ts = new Date(now).toISOString();
  const targetRows = row.audience === "all"
    ? [...sql.exec("SELECT chat_id FROM bot_subscribers WHERE subscribed = 1 AND blocked = 0")]
    : [...sql.exec("SELECT chat_id FROM bot_subscribers WHERE subscribed = 1 AND blocked = 0 AND language = ?", row.audience)];

  let queued = 0;
  for (const t of targetRows) {
    const outId = `out_${announcementId}_${t.chat_id}`;
    const res = sql.exec(
      "INSERT OR IGNORE INTO announcement_outbox(id, announcement_id, chat_id, status, attempts, next_retry_at, updated_at) " +
        "VALUES(?, ?, ?, 'queued', 0, ?, ?)",
      outId,
      announcementId,
      t.chat_id,
      now,
      ts
    );
    if ((res?.rowsWritten ?? 1) > 0) queued++;
  }

  const newStatus = queued > 0 ? "confirmed" : "completed";
  sql.exec(
    "UPDATE announcements SET status = ?, confirmed_at = ?, updated_at = ?, total_targets = ?, queued_count = ? WHERE id = ?",
    newStatus,
    ts,
    ts,
    targetRows.length,
    queued,
    announcementId
  );
  recordAudit(sql, {
    actor,
    channel,
    action: "announcement_confirmed",
    targetId: announcementId,
    detail: `targets=${targetRows.length}, queued=${queued}`,
    now,
  });
  const updated = [...sql.exec("SELECT * FROM announcements WHERE id = ?", announcementId)][0];
  return { ok: true, duplicate: false, announcement: mapAnnouncementRow(updated) };
}

export function cancelAnnouncement(sql, announcementId, { actor = "owner", channel = "web", now = Date.now() } = {}) {
  const row = [...sql.exec("SELECT * FROM announcements WHERE id = ?", announcementId)][0];
  if (!row) return { ok: false, status: 404, error: "Announcement not found." };
  if (row.status === "cancelled") return { ok: true, announcement: mapAnnouncementRow(row) };
  const ts = new Date(now).toISOString();
  sql.exec("UPDATE announcement_outbox SET status = 'skipped', last_error = 'Cancelled by owner', updated_at = ? WHERE announcement_id = ? AND status = 'queued'", ts, announcementId);
  sql.exec("UPDATE announcements SET status = 'cancelled', updated_at = ? WHERE id = ?", ts, announcementId);
  recountAnnouncementOutbox(sql, announcementId, now);
  recordAudit(sql, { actor, channel, action: "announcement_cancelled", targetId: announcementId, now });
  const updated = [...sql.exec("SELECT * FROM announcements WHERE id = ?", announcementId)][0];
  return { ok: true, announcement: mapAnnouncementRow(updated) };
}

export function recountAnnouncementOutbox(sql, announcementId, now = Date.now()) {
  const rows = [...sql.exec("SELECT status, COUNT(*) AS n FROM announcement_outbox WHERE announcement_id = ? GROUP BY status", announcementId)];
  const counts = { queued: 0, sending: 0, sent: 0, failed: 0, skipped: 0, ambiguous: 0 };
  for (const r of rows) {
    if (r.status in counts) counts[r.status] = Number(r.n) || 0;
  }
  const ann = [...sql.exec("SELECT status FROM announcements WHERE id = ?", announcementId)][0];
  let nextStatus = ann?.status ?? "confirmed";
  if (ann && ann.status !== "cancelled" && ann.status !== "draft") {
    if (counts.queued > 0 || counts.sending > 0) nextStatus = "sending";
    else if (counts.failed > 0 || counts.ambiguous > 0) nextStatus = "completed_with_errors";
    else nextStatus = "completed";
  }
  sql.exec(
    "UPDATE announcements SET status = ?, queued_count = ?, sent_count = ?, failed_count = ?, skipped_count = ?, ambiguous_count = ?, updated_at = ? WHERE id = ?",
    nextStatus,
    counts.queued + counts.sending,
    counts.sent,
    counts.failed,
    counts.skipped,
    counts.ambiguous,
    new Date(now).toISOString(),
    announcementId
  );
  return counts;
}

// Durable batch sender with 429 retry_after, permanent blocked-user handling,
// transient retries, ambiguous-send protection, and crash recovery.
export async function processAnnouncementBatch(sql, { sendFn, limit = 15, maxAttempts = 4, now = Date.now() }) {
  if (typeof sendFn !== "function") return { processed: 0, sent: 0, failed: 0, skipped: 0, retried: 0, ambiguous: 0 };

  // Crash recovery: flag stuck 'sending' rows older than STUCK_SENDING_MS as ambiguous (never claim exactly-once)
  const stuckCutoff = new Date(now - STUCK_SENDING_MS).toISOString();
  const stuckRows = [...sql.exec("SELECT id, announcement_id FROM announcement_outbox WHERE status = 'sending' AND updated_at < ?", stuckCutoff)];
  const touchedAnns = new Set();
  for (const sr of stuckRows) {
    sql.exec("UPDATE announcement_outbox SET status = 'ambiguous', last_error = 'Recovered after worker interruption; delivery unknown', updated_at = ? WHERE id = ?", new Date(now).toISOString(), sr.id);
    touchedAnns.add(sr.announcement_id);
  }

  const due = [...sql.exec(
    "SELECT o.id, o.announcement_id, o.chat_id, o.attempts, a.title, a.body, a.x_post_url, a.image_url, a.status AS ann_status " +
      "FROM announcement_outbox o JOIN announcements a ON a.id = o.announcement_id " +
      "WHERE o.status = 'queued' AND o.next_retry_at <= ? AND a.status IN ('confirmed', 'sending') " +
      "ORDER BY o.next_retry_at ASC LIMIT ?",
    now,
    Math.max(1, Math.min(30, limit))
  )];

  const summary = { processed: 0, sent: 0, failed: 0, skipped: 0, retried: 0, ambiguous: stuckRows.length };

  for (const item of due) {
    summary.processed++;
    touchedAnns.add(item.announcement_id);
    const sub = getSubscriber(sql, item.chat_id);
    if (!sub || !sub.subscribed || sub.blocked) {
      sql.exec("UPDATE announcement_outbox SET status = 'skipped', last_error = 'Recipient unsubscribed or blocked', updated_at = ? WHERE id = ?", new Date(now).toISOString(), item.id);
      summary.skipped++;
      continue;
    }

    const attempts = (Number(item.attempts) || 0) + 1;
    sql.exec("UPDATE announcement_outbox SET status = 'sending', attempts = ?, updated_at = ? WHERE id = ?", attempts, new Date(now).toISOString(), item.id);

    const formatted = formatTelegramAnnouncementMessage({
      title: item.title,
      body: item.body,
      xPostUrl: item.x_post_url,
      imageUrl: item.image_url,
    });

    try {
      const res = await sendFn(item.chat_id, formatted, item);
      const msgId = res?.message_id ?? res?.result?.message_id ?? null;
      sql.exec(
        "UPDATE announcement_outbox SET status = 'sent', telegram_message_id = ?, sent_at = ?, last_error = NULL, updated_at = ? WHERE id = ?",
        msgId,
        new Date(now).toISOString(),
        new Date(now).toISOString(),
        item.id
      );
      summary.sent++;
    } catch (err) {
      const code = Number(err?.error_code ?? err?.status ?? 0);
      const msg = String(err?.description ?? err?.message ?? "Delivery error").slice(0, 200);
      const isPermanentBlocked = code === 403 || /blocked by the user|user is deactivated|chat not found/i.test(msg);
      const isAmbiguous = Boolean(err?.ambiguous || /timeout|aborted|ECONNRESET|socket hang up/i.test(msg));
      if (isPermanentBlocked) {
        markSubscriberBlocked(sql, item.chat_id, now);
        sql.exec("UPDATE announcement_outbox SET status = 'skipped', last_error = ?, updated_at = ? WHERE id = ?", msg, new Date(now).toISOString(), item.id);
        summary.skipped++;
      } else if (isAmbiguous) {
        sql.exec("UPDATE announcement_outbox SET status = 'ambiguous', last_error = ?, updated_at = ? WHERE id = ?", msg, new Date(now).toISOString(), item.id);
        summary.ambiguous++;
      } else if (code === 429) {
        const retryAfterSec = Math.max(2, Math.min(300, Number(err?.parameters?.retry_after ?? err?.retryAfterSec ?? 10)));
        sql.exec("UPDATE announcement_outbox SET status = 'queued', next_retry_at = ?, last_error = ?, updated_at = ? WHERE id = ?", now + retryAfterSec * 1000, `429 retry_after=${retryAfterSec}s`, new Date(now).toISOString(), item.id);
        summary.retried++;
      } else if (attempts < maxAttempts) {
        const backoffMs = Math.min(30 * 60_000, 15_000 * Math.pow(2, attempts - 1));
        sql.exec("UPDATE announcement_outbox SET status = 'queued', next_retry_at = ?, last_error = ?, updated_at = ? WHERE id = ?", now + backoffMs, msg, new Date(now).toISOString(), item.id);
        summary.retried++;
      } else {
        sql.exec("UPDATE announcement_outbox SET status = 'failed', last_error = ?, updated_at = ? WHERE id = ?", msg, new Date(now).toISOString(), item.id);
        summary.failed++;
      }
    }
  }

  for (const annId of touchedAnns) {
    recountAnnouncementOutbox(sql, annId, now);
  }
  return summary;
}

export function listPublishedAnnouncements(sql, limit = 20) {
  const rows = [...sql.exec(
    "SELECT id, status, title, body, x_post_url, image_url, language, confirmed_at, created_at FROM announcements " +
      "WHERE status IN ('confirmed', 'sending', 'completed', 'completed_with_errors') " +
      "ORDER BY confirmed_at DESC LIMIT ?",
    Math.max(1, Math.min(50, limit))
  )];
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    body: r.body,
    xPostUrl: r.x_post_url,
    imageUrl: r.image_url,
    language: r.language,
    publishedAt: r.confirmed_at || r.created_at,
    official: true,
  }));
}

export function getAdminAnnouncementOverview(sql) {
  const recent = [...sql.exec("SELECT * FROM announcements ORDER BY created_at DESC LIMIT 25")].map(mapAnnouncementRow);
  const audit = [...sql.exec("SELECT id, actor, channel, action, target_id, detail, created_at FROM announcement_audit_log ORDER BY created_at DESC LIMIT 30")];
  return {
    subscribers: subscriberStats(sql),
    announcements: recent,
    auditLog: audit.map((a) => ({
      id: a.id,
      actor: a.actor,
      channel: a.channel,
      action: a.action,
      targetId: a.target_id,
      detail: a.detail,
      at: a.created_at,
    })),
    limits: {
      note: "Uses existing @GemRadarPawanBot and Durable Object SQLite on free infrastructure (no X API, no new bot, no new channel).",
      batchSize: 15,
      noAutoXDetection: true,
    },
  };
}
