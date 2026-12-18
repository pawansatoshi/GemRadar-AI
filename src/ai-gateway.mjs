// GemRadar AI V9 — Optional External AI Gateway (Disabled by Default)
// Core discovery, scoring, risk firewall, calibration, and Telegram reports operate with zero external LLM calls.
// When explicitly enabled by operator config, provides bounded advisory-only research notes without affecting eligibility gates.

const redactKey = (msg, secrets = []) => {
  let out = typeof msg === "string" ? msg : String(msg ?? "");
  for (const s of secrets) {
    if (typeof s === "string" && s.trim().length >= 4) {
      out = out.split(s.trim()).join("[redacted]");
    }
  }
  return out.slice(0, 140);
};

const toBool = (v) => v === true || String(v ?? "").trim().toLowerCase() === "true" || String(v ?? "").trim() === "1";

const utcDay = (now = Date.now()) => new Date(now).toISOString().slice(0, 10);

export function aiGatewayConfig(env = {}) {
  const preview = Boolean(env?.PREVIEW_MODE);
  const requested = toBool(env?.AI_GATEWAY_ENABLED);
  const providerRaw = typeof env?.AI_GATEWAY_PROVIDER === "string" ? env.AI_GATEWAY_PROVIDER.trim().toLowerCase() : "none";
  const provider = ["openai", "gemini", "anthropic", "openai-compatible"].includes(providerRaw) ? providerRaw : "none";
  const model = typeof env?.AI_GATEWAY_MODEL === "string" && env.AI_GATEWAY_MODEL.trim() ? env.AI_GATEWAY_MODEL.trim() : null;
  const endpoint = typeof env?.AI_GATEWAY_ENDPOINT === "string" && env.AI_GATEWAY_ENDPOINT.trim() ? env.AI_GATEWAY_ENDPOINT.trim() : null;
  const dailyCallLimit = Math.max(0, Math.min(200, Number(env?.AI_GATEWAY_DAILY_CALLS) || 20));
  const dailyTokenLimit = Math.max(0, Math.min(200000, Number(env?.AI_GATEWAY_DAILY_TOKENS) || 24000));
  const timeoutMs = Math.max(1500, Math.min(20000, Number(env?.AI_GATEWAY_TIMEOUT_MS) || 8000));

  const apiKey = (
    (typeof env?.AI_GATEWAY_API_KEY === "string" && env.AI_GATEWAY_API_KEY.trim()) ||
    (provider === "openai" && typeof env?.OPENAI_API_KEY === "string" && env.OPENAI_API_KEY.trim()) ||
    (provider === "gemini" && typeof env?.GEMINI_API_KEY === "string" && env.GEMINI_API_KEY.trim()) ||
    (provider === "anthropic" && typeof env?.ANTHROPIC_API_KEY === "string" && env.ANTHROPIC_API_KEY.trim()) ||
    ""
  );

  const enabled = !preview && requested && provider !== "none";
  return {
    preview,
    enabled,
    requested,
    provider,
    model,
    endpoint,
    hasKey: Boolean(apiKey),
    dailyCallLimit,
    dailyTokenLimit,
    timeoutMs,
    advisoryOnly: true,
    coreDependency: false,
    _apiKey: apiKey,
  };
}

export function normalizeGatewayUsage(usage = null, now = Date.now()) {
  const day = utcDay(now);
  if (!usage || usage.day !== day) {
    return { day, callsUsed: 0, tokensUsed: 0, lastError: null, lastAt: null };
  }
  return {
    day,
    callsUsed: Math.max(0, Number(usage.callsUsed) || 0),
    tokensUsed: Math.max(0, Number(usage.tokensUsed) || 0),
    lastError: typeof usage.lastError === "string" ? usage.lastError : null,
    lastAt: usage.lastAt ?? null,
  };
}

export function aiGatewayStatus(env = {}, usage = null, now = Date.now()) {
  const cfg = aiGatewayConfig(env);
  const u = normalizeGatewayUsage(usage, now);
  const reason = cfg.preview
    ? "Disabled in preview mode; independent hybrid core active"
    : !cfg.requested || cfg.provider === "none"
      ? "Disabled by default — independent hybrid core active (zero external LLM dependency)"
      : !cfg.hasKey
        ? "Enabled in config but API key missing; core continues autonomously"
        : u.callsUsed >= cfg.dailyCallLimit || u.tokensUsed >= cfg.dailyTokenLimit
          ? "Daily advisory budget exhausted; core continues autonomously"
          : "Enabled (advisory only)";

  return {
    enabled: cfg.enabled,
    active: cfg.enabled && cfg.hasKey && u.callsUsed < cfg.dailyCallLimit && u.tokensUsed < cfg.dailyTokenLimit,
    provider: cfg.provider,
    model: cfg.model,
    configured: cfg.hasKey,
    advisoryOnly: true,
    coreDependency: false,
    reason,
    budget: {
      day: u.day,
      callsUsed: u.callsUsed,
      dailyCallLimit: cfg.dailyCallLimit,
      tokensUsed: u.tokensUsed,
      dailyTokenLimit: cfg.dailyTokenLimit,
      remainingCalls: Math.max(0, cfg.dailyCallLimit - u.callsUsed),
    },
    lastError: u.lastError,
    lastAt: u.lastAt,
  };
}

export async function requestAdvisoryNote({
  env = {},
  usage = null,
  prompt = "",
  fetcher = (...a) => globalThis.fetch(...a),
  now = Date.now(),
} = {}) {
  const cfg = aiGatewayConfig(env);
  const u = normalizeGatewayUsage(usage, now);

  if (!cfg.enabled) {
    return {
      ok: false,
      used: false,
      advisoryOnly: true,
      coreAffected: false,
      reason: cfg.preview ? "Preview mode disabled" : "AI Gateway disabled — autonomous core active",
      note: null,
      nextUsage: u,
    };
  }
  if (!cfg.hasKey) {
    return {
      ok: false,
      used: false,
      advisoryOnly: true,
      coreAffected: false,
      reason: "No external AI API key configured",
      note: null,
      nextUsage: u,
    };
  }
  if (u.callsUsed >= cfg.dailyCallLimit || u.tokensUsed >= cfg.dailyTokenLimit) {
    return {
      ok: false,
      used: false,
      advisoryOnly: true,
      coreAffected: false,
      reason: "Daily AI Gateway budget limit reached",
      note: null,
      nextUsage: u,
    };
  }

  const trimmedPrompt = typeof prompt === "string" ? prompt.trim().slice(0, 1800) : "";
  if (!trimmedPrompt) {
    return { ok: false, used: false, advisoryOnly: true, coreAffected: false, reason: "Empty prompt", note: null, nextUsage: u };
  }

  const secrets = [cfg._apiKey];
  try {
    let url = "";
    let headers = { "Content-Type": "application/json", Accept: "application/json" };
    let body = {};

    if (cfg.provider === "gemini") {
      const model = cfg.model || "gemini-2.5-flash";
      url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
      headers["x-goog-api-key"] = cfg._apiKey;
      body = {
        contents: [{ parts: [{ text: trimmedPrompt }] }],
        generationConfig: { maxOutputTokens: 220, temperature: 0.2 },
      };
    } else if (cfg.provider === "anthropic") {
      url = "https://api.anthropic.com/v1/messages";
      headers["x-api-key"] = cfg._apiKey;
      headers["anthropic-version"] = "2023-06-01";
      body = {
        model: cfg.model || "claude-3-5-haiku-latest",
        max_tokens: 220,
        messages: [{ role: "user", content: trimmedPrompt }],
      };
    } else {
      const base = cfg.provider === "openai-compatible" && cfg.endpoint ? cfg.endpoint.replace(/\/+$/, "") : "https://api.openai.com/v1";
      url = `${base}/chat/completions`;
      headers.Authorization = `Bearer ${cfg._apiKey}`;
      body = {
        model: cfg.model || "gpt-4o-mini",
        max_tokens: 220,
        temperature: 0.2,
        messages: [{ role: "user", content: trimmedPrompt }],
      };
    }

    const res = await fetcher(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(cfg.timeoutMs),
    });

    if (!res.ok) {
      try { await res.body?.cancel(); } catch {}
      const nextUsage = { ...u, callsUsed: u.callsUsed + 1, lastError: `HTTP ${res.status}`, lastAt: new Date(now).toISOString() };
      return { ok: false, used: false, advisoryOnly: true, coreAffected: false, reason: `HTTP ${res.status}`, note: null, nextUsage };
    }

    const data = await res.json();
    let note = "";
    let tokens = 350;
    if (cfg.provider === "gemini") {
      note = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
      tokens = Number(data?.usageMetadata?.totalTokenCount) || tokens;
    } else if (cfg.provider === "anthropic") {
      note = data?.content?.[0]?.text ?? "";
      tokens = (Number(data?.usage?.input_tokens) || 0) + (Number(data?.usage?.output_tokens) || 0) || tokens;
    } else {
      note = data?.choices?.[0]?.message?.content ?? "";
      tokens = Number(data?.usage?.total_tokens) || tokens;
    }

    const cleanNote = redactKey(String(note).trim(), secrets);
    const nextUsage = {
      day: u.day,
      callsUsed: u.callsUsed + 1,
      tokensUsed: u.tokensUsed + Math.max(1, tokens),
      lastError: null,
      lastAt: new Date(now).toISOString(),
    };
    return {
      ok: Boolean(cleanNote),
      used: Boolean(cleanNote),
      advisoryOnly: true,
      coreAffected: false,
      provider: cfg.provider,
      model: cfg.model,
      note: cleanNote || null,
      nextUsage,
    };
  } catch (e) {
    const err = redactKey(e?.name === "TimeoutError" || e?.name === "AbortError" ? "AI Gateway timeout" : (e?.message || "AI Gateway error"), secrets);
    const nextUsage = { ...u, callsUsed: u.callsUsed + 1, lastError: err, lastAt: new Date(now).toISOString() };
    return { ok: false, used: false, advisoryOnly: true, coreAffected: false, reason: err, note: null, nextUsage };
  }
}
