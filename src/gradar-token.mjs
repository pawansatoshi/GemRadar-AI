import { BRAND, OFFICIAL_LINKS, GRADAR_PROPOSED, isValidSolanaMint, buildSolanaTokenLinks } from "./brand-config.mjs";

const TOKEN_CACHE_TTL_MS = 60_000;
const BASE_INDEPENDENCE_NOTICE =
  "The official $GRADAR token is strictly separated from GemRadar AI's independent V9 token rankings and scoring engine. It receives zero preferential scoring, ranking boosts, fake volume, or guaranteed return claims.";

const BASE_RISK_DISCLOSURE =
  "Digital assets carry substantial risk of loss. Research data and token metrics may be delayed, incomplete, or unavailable. Nothing on GemRadar AI constitutes financial, legal, or investment advice.";

const ROADMAP = Object.freeze([
  {
    phase: "Phase 1 · Identity & Brand System",
    status: "completed",
    detail: "Official GemRadar AI visual identity, SVG/PNG/WebP assets, favicons, brand guidelines, and downloadable brand kit.",
  },
  {
    phase: "Phase 2 · Website & Social Integration",
    status: "completed",
    detail: "Unified brand identity, top-bar & footer official links (X, Telegram AI Bot, GitHub, support), $GRADAR hub, and read-only wallet UI.",
  },
  {
    phase: "Phase 3 · Verified Launch Readiness",
    status: "pending",
    detail: "Owner authorization required before any contract deployment, mint verification, liquidity launch, or live market activation.",
  },
  {
    phase: "Phase 4 · Optional Token-Gated Research",
    status: "planned",
    detail: "Future opt-in membership tiers for advanced analytics, custom alerts, whale intelligence, and expanded history—only after verified launch.",
  },
]);

const UTILITY_MATRIX = Object.freeze([
  { feature: "Public multi-chain dashboard (SOL / BNB / ETH)", status: "implemented", detail: "Available now in read-only mode without holding any token." },
  { feature: "Telegram AI Bot research & risk audits", status: "implemented", detail: "Available via @GemRadarPawanBot with transparent evidence reporting." },
  { feature: "Read-only Phantom / Solflare wallet connect", status: "implemented", detail: "Public-key connection only; never requests seed phrases or private keys." },
  { feature: "Advanced multi-chain research alerts", status: "planned", detail: "Future optional token-gated feature; not yet active." },
  { feature: "Custom whale & wallet intelligence cohorts", status: "planned", detail: "Future optional token-gated feature; not yet active." },
  { feature: "Extended historical outcome archive", status: "planned", detail: "Future optional token-gated feature; not yet active." },
  { feature: "Priority Telegram alert channels", status: "planned", detail: "Future optional token-gated feature; not yet active." },
]);

export function resolveGradarConfig(env = {}) {
  const rawMint = typeof env?.GRADAR_MINT === "string" ? env.GRADAR_MINT.trim() : "";
  const verifiedFlag = String(env?.GRADAR_VERIFIED ?? "").toLowerCase() === "true";
  const network = typeof env?.GRADAR_NETWORK === "string" && env.GRADAR_NETWORK.trim()
    ? env.GRADAR_NETWORK.trim()
    : GRADAR_PROPOSED.network;
  const launchpad = typeof env?.GRADAR_LAUNCHPAD === "string" && env.GRADAR_LAUNCHPAD.trim()
    ? env.GRADAR_LAUNCHPAD.trim()
    : GRADAR_PROPOSED.launchpad;
  const validMint = isValidSolanaMint(rawMint) ? rawMint : null;
  const verifiedLaunch = Boolean(verifiedFlag && validMint && network.toLowerCase() === "solana");

  return {
    verifiedLaunch,
    mint: verifiedLaunch ? validMint : null,
    network,
    launchpad,
    vestingProofUrl: typeof env?.GRADAR_VESTING_PROOF_URL === "string" && env.GRADAR_VESTING_PROOF_URL.startsWith("https://")
      ? env.GRADAR_VESTING_PROOF_URL.trim()
      : null,
    configError: verifiedFlag && !validMint ? "GRADAR_VERIFIED is true but GRADAR_MINT is missing or invalid." : null,
  };
}

export function buildPreLaunchSnapshot(env = {}, options = {}) {
  const cfg = resolveGradarConfig(env);
  const nowIso = new Date(options.now ?? Date.now()).toISOString();
  return {
    launched: false,
    status: "pre-launch",
    statusLabel: "Token Not Yet Launched",
    verified: false,
    buyEnabled: false,
    previewMode: Boolean(env?.PREVIEW_MODE),
    updatedAt: nowIso,
    stale: false,
    configError: cfg.configError,
    identity: {
      name: GRADAR_PROPOSED.name,
      symbol: GRADAR_PROPOSED.symbol,
      ticker: GRADAR_PROPOSED.ticker,
      network: cfg.network,
      launchpad: cfg.launchpad,
      proposedSupply: GRADAR_PROPOSED.proposedSupply,
      proposedSupplyLabel: GRADAR_PROPOSED.proposedSupplyLabel,
      mintAddress: null,
    },
    artwork: {
      symbolOnly: "/brand/GemRadarAI-PumpFun-Token.png",
      tickerEdition: "/brand/GemRadarAI-GRADAR-Token.png",
      masterLogo: "/brand/GemRadarAI-Master-Logo.png",
    },
    market: {
      priceUsd: null,
      marketCapUsd: null,
      fdvUsd: null,
      liquidityUsd: null,
      volume24hUsd: null,
      priceChange5mPct: null,
      priceChange1hPct: null,
      priceChange24hPct: null,
      holders: null,
      bondingCurveProgressPct: null,
      pairAddress: null,
      dexId: null,
      source: null,
      fetchedAt: null,
      history: [],
    },
    tokenomics: {
      verifiedOnChain: false,
      totalSupply: null,
      circulatingSupply: null,
      founderHoldingsPct: null,
      publicOrCurveAllocationPct: null,
      mintAuthorityStatus: "unknown",
      freezeAuthorityStatus: "unknown",
      top10HolderConcentrationPct: null,
      vestingStatus: "not-applicable-prelaunch",
      vestingProofUrl: null,
      note: "Token has not been launched. Allocations, circulating supply, authorities, and locking status will only be published after verified on-chain deployment.",
    },
    links: {
      solscan: null,
      pumpFun: null,
      dexScreener: null,
      geckoTerminal: null,
      website: OFFICIAL_LINKS.website,
      x: OFFICIAL_LINKS.x,
      telegramBot: OFFICIAL_LINKS.telegramBot,
      github: OFFICIAL_LINKS.github,
      supportEmail: OFFICIAL_LINKS.supportEmail,
    },
    roadmap: ROADMAP,
    utility: UTILITY_MATRIX,
    independenceNotice: BASE_INDEPENDENCE_NOTICE,
    riskDisclosure: BASE_RISK_DISCLOSURE,
  };
}

function toFiniteNum(v) {
  if(typeof v!=="number" && !(typeof v==="string" && v.trim()))return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export async function fetchGradarTokenSnapshot(env = {}, options = {}) {
  const now = options.now ?? Date.now();
  const cfg = resolveGradarConfig(env);
  if (!cfg.verifiedLaunch || !cfg.mint) {
    return buildPreLaunchSnapshot(env, { now });
  }

  const cached = options.cache;
  if (
    cached &&
    cached.mint === cfg.mint &&
    now - (cached.fetchedAtMs ?? 0) < (options.ttlMs ?? TOKEN_CACHE_TTL_MS)
  ) {
    return cached.snapshot;
  }

  const fetcher = options.fetchImpl ?? globalThis.fetch;
  const explorerLinks = buildSolanaTokenLinks(cfg.mint);
  let market = {
    priceUsd: null,
    marketCapUsd: null,
    fdvUsd: null,
    liquidityUsd: null,
    volume24hUsd: null,
    priceChange5mPct: null,
    priceChange1hPct: null,
    priceChange24hPct: null,
    holders: null,
    bondingCurveProgressPct: null,
    pairAddress: null,
    dexId: null,
    source: null,
    fetchedAt: null,
    history: [],
  };
  let stale = false;
  let error = null;

  // Attempt read-only live market lookup via DEX Screener (free public API)
  try {
    if (env?.PREVIEW_MODE && !options.fetchImpl) {
      stale = true;
      error = "Live market lookup disabled in preview mode.";
    } else if (typeof fetcher === "function") {
      const res = await fetcher(`https://api.dexscreener.com/latest/dex/tokens/${encodeURIComponent(cfg.mint)}`, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) {
        stale = true;
        error = `Market feed HTTP ${res.status}`;
      } else {
        const body = await res.json();
        const pairs = Array.isArray(body?.pairs) ? body.pairs : [];
        const solPairs = pairs
          .filter((p) => p && String(p.chainId).toLowerCase() === "solana")
          .filter((p) => String(p.baseToken?.address ?? "") === cfg.mint);
        solPairs.sort((a, b) => (toFiniteNum(b?.liquidity?.usd) ?? 0) - (toFiniteNum(a?.liquidity?.usd) ?? 0));
        const best = solPairs[0];
        if (best) {
          market = {
            priceUsd: toFiniteNum(best.priceUsd),
            marketCapUsd: toFiniteNum(best.marketCap),
            fdvUsd: toFiniteNum(best.fdv),
            liquidityUsd: toFiniteNum(best?.liquidity?.usd),
            volume24hUsd: toFiniteNum(best?.volume?.h24),
            priceChange5mPct: toFiniteNum(best?.priceChange?.m5),
            priceChange1hPct: toFiniteNum(best?.priceChange?.h1),
            priceChange24hPct: toFiniteNum(best?.priceChange?.h24),
            holders: null,
            bondingCurveProgressPct: null,
            pairAddress: typeof best.pairAddress === "string" ? best.pairAddress : null,
            dexId: typeof best.dexId === "string" ? best.dexId : null,
            source: "DEX Screener",
            fetchedAt: new Date(now).toISOString(),
            history: [],
          };
        } else {
          stale = true;
          error = "No matching Solana pair found for verified mint yet.";
        }
      }
    }
  } catch (err) {
    stale = true;
    error = err?.name === "TimeoutError" ? "Market feed timed out." : "Market feed temporarily unavailable.";
  }

  // Optional Helius read-only mint/supply/authority lookup when configured
  let totalSupply = null;
  let mintAuthorityStatus = "unknown";
  let freezeAuthorityStatus = "unknown";
  let onChainChecked = false;
  if (env?.HELIUS_API_KEY && (!env?.PREVIEW_MODE || options.fetchImpl) && typeof fetcher === "function") {
    try {
      const rpcUrl = `https://mainnet.helius-rpc.com/?api-key=${encodeURIComponent(env.HELIUS_API_KEY)}`;
      const res = await fetcher(rpcUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "getAccountInfo",
          params: [cfg.mint, { encoding: "jsonParsed", commitment: "confirmed" }],
        }),
        signal: AbortSignal.timeout(4500),
      });
      if (res.ok) {
        const rpcJson = await res.json();
        const info = rpcJson?.result?.value?.data?.parsed?.info;
        if (info) {
          onChainChecked = true;
          mintAuthorityStatus = info.mintAuthority === null ? "revoked" : "active";
          freezeAuthorityStatus = info.freezeAuthority === null ? "revoked" : "active";
          const rawSupply = Number(info.supply);
          const decimals = Number(info.decimals ?? 0);
          if (Number.isFinite(rawSupply) && Number.isFinite(decimals)) {
            totalSupply = rawSupply / Math.pow(10, decimals);
          }
        }
      }
    } catch {
      // Keep authority & supply fields explicitly "unknown" / null on error
    }
  }

  const snapshot = {
    launched: true,
    status: stale ? "live-stale" : "live",
    statusLabel: stale ? "Verified Launch · Market Data Stale/Unavailable" : "Verified Live Token",
    verified: true,
    buyEnabled: true,
    previewMode: Boolean(env?.PREVIEW_MODE),
    updatedAt: new Date(now).toISOString(),
    stale,
    error,
    configError: null,
    identity: {
      name: GRADAR_PROPOSED.name,
      symbol: GRADAR_PROPOSED.symbol,
      ticker: GRADAR_PROPOSED.ticker,
      network: cfg.network,
      launchpad: cfg.launchpad,
      proposedSupply: GRADAR_PROPOSED.proposedSupply,
      proposedSupplyLabel: GRADAR_PROPOSED.proposedSupplyLabel,
      mintAddress: cfg.mint,
    },
    artwork: {
      symbolOnly: "/brand/GemRadarAI-PumpFun-Token.png",
      tickerEdition: "/brand/GemRadarAI-GRADAR-Token.png",
      masterLogo: "/brand/GemRadarAI-Master-Logo.png",
    },
    market,
    tokenomics: {
      verifiedOnChain: onChainChecked,
      totalSupply,
      circulatingSupply: null,
      founderHoldingsPct: null,
      publicOrCurveAllocationPct: null,
      mintAuthorityStatus,
      freezeAuthorityStatus,
      top10HolderConcentrationPct: null,
      vestingStatus: cfg.vestingProofUrl ? "proof-linked" : "unverified",
      vestingProofUrl: cfg.vestingProofUrl,
      note: onChainChecked
        ? "Mint/freeze authority and total supply read directly from Solana RPC. Unverified allocations are shown explicitly as unknown."
        : "On-chain supply/authority verification currently unavailable; unknown metrics are not estimated.",
    },
    links: {
      ...explorerLinks,
      website: OFFICIAL_LINKS.website,
      x: OFFICIAL_LINKS.x,
      telegramBot: OFFICIAL_LINKS.telegramBot,
      github: OFFICIAL_LINKS.github,
      supportEmail: OFFICIAL_LINKS.supportEmail,
    },
    roadmap: ROADMAP,
    utility: UTILITY_MATRIX,
    independenceNotice: BASE_INDEPENDENCE_NOTICE,
    riskDisclosure: BASE_RISK_DISCLOSURE,
  };

  // Never join observations across a mint change or pool migration.
  if(market.priceUsd>0 && market.pairAddress){
    const prior=cached?.mint===cfg.mint?cached.snapshot?.market:null;
    const history=prior?.pairAddress===market.pairAddress?prior.history??[]:[];
    market.history=[...history,[now,market.priceUsd]].slice(-120);
  }
  if (options.onCacheUpdate) {
    options.onCacheUpdate({ mint: cfg.mint, fetchedAtMs: now, snapshot });
  }
  return snapshot;
}

const fmtUsd = (n) => {
  if (typeof n !== "number" || !Number.isFinite(n)) return "Unavailable";
  if (n >= 1) return "$" + n.toLocaleString("en-US", { maximumFractionDigits: 2 });
  return "$" + n.toFixed(10).replace(/\.?0+$/, "");
};

export function formatTelegramTokenCommand(cmd, snapshot) {
  const s = snapshot ?? buildPreLaunchSnapshot();
  const baseHeader = `GemRadar AI · ${s.identity.ticker}`;

  if (cmd === "/website") {
    return {
      text:
        `${baseHeader} · Official Website\n` +
        `Discover. Research. Verify.\n\n` +
        `Website: ${OFFICIAL_LINKS.website}\n` +
        `Token page: ${OFFICIAL_LINKS.website}?view=token\n` +
        `Networks: ${BRAND.networks.join(" · ")}`,
      keyboard: {
        inline_keyboard: [
          [{ text: "Open Website", url: OFFICIAL_LINKS.website }],
          [{ text: "Mini App", web_app: { url: `${OFFICIAL_LINKS.website}?view=top10` } }],
          [{ text: "Home", callback_data: "/start" }],
        ],
      },
    };
  }

  if (cmd === "/socials") {
    return {
      text:
        `GemRadar AI · Official Channels\n` +
        `Verify every link before interacting:\n\n` +
        `• Website: ${OFFICIAL_LINKS.website}\n` +
        `• X: ${OFFICIAL_LINKS.x}\n` +
        `• Telegram AI Bot: ${OFFICIAL_LINKS.telegramBot}\n` +
        `• GitHub: ${OFFICIAL_LINKS.github}\n` +
        `• Support: ${OFFICIAL_LINKS.supportEmail}\n\n` +
        `Note: No official community group link has been published yet. Beware of impersonators.`,
      keyboard: {
        inline_keyboard: [
          [{ text: "X (@GemRadar_AI)", url: OFFICIAL_LINKS.x }, { text: "GitHub", url: OFFICIAL_LINKS.github }],
          [{ text: "Website", url: OFFICIAL_LINKS.website }],
          [{ text: "Home", callback_data: "/start" }],
        ],
      },
    };
  }

  if (!s.launched) {
    if (cmd === "/contract") {
      return {
        text:
          `${baseHeader} · Contract Address\n` +
          `Status: Token Not Yet Launched\n\n` +
          `No official $GRADAR contract address exists yet.\n` +
          `Do NOT buy any token claiming to be GemRadar AI or $GRADAR before an official announcement on ${OFFICIAL_LINKS.x} and ${OFFICIAL_LINKS.website}.`,
        keyboard: {
          inline_keyboard: [
            [{ text: "Official X", url: OFFICIAL_LINKS.x }, { text: "Token Page", url: `${OFFICIAL_LINKS.website}?view=token` }],
            [{ text: "Home", callback_data: "/start" }],
          ],
        },
      };
    }
    if (cmd === "/price") {
      return {
        text:
          `${baseHeader} · Market Price\n` +
          `Status: Token Not Yet Launched\n\n` +
          `Price, market cap, liquidity, volume, and holder counts are unavailable because $GRADAR has not launched yet. No estimates or placeholder figures are shown.`,
        keyboard: {
          inline_keyboard: [
            [{ text: "Token Page", url: `${OFFICIAL_LINKS.website}?view=token` }],
            [{ text: "Home", callback_data: "/start" }],
          ],
        },
      };
    }
    if (cmd === "/tokenomics") {
      return {
        text:
          `${baseHeader} · Tokenomics (Proposed)\n` +
          `Status: Token Not Yet Launched\n\n` +
          `• Proposed Ticker: ${s.identity.ticker}\n` +
          `• Proposed Network: ${s.identity.network}\n` +
          `• Proposed Launchpad: ${s.identity.launchpad}\n` +
          `• Proposed Supply: ${s.identity.proposedSupplyLabel}\n` +
          `• On-chain allocations, circulating supply, founder holdings, authorities & locking: Not yet deployed / unverified.\n\n` +
          `${s.independenceNotice}`,
        keyboard: {
          inline_keyboard: [
            [{ text: "Token Page", url: `${OFFICIAL_LINKS.website}?view=token` }],
            [{ text: "Home", callback_data: "/start" }],
          ],
        },
      };
    }
    // /token
    return {
      text:
        `${baseHeader}\n` +
        `Status: Token Not Yet Launched\n\n` +
        `• Network: ${s.identity.network}\n` +
        `• Launchpad: ${s.identity.launchpad}\n` +
        `• Proposed Supply: ${s.identity.proposedSupplyLabel}\n` +
        `• Contract: None published yet\n` +
        `• Buy action: Disabled until verified launch\n\n` +
        `Planned utility (future, optional): advanced alerts, whale intelligence, extended history, and priority alerts.\n\n` +
        `${s.independenceNotice}`,
      keyboard: {
        inline_keyboard: [
          [{ text: "Token Page", url: `${OFFICIAL_LINKS.website}?view=token` }, { text: "Socials", callback_data: "/socials" }],
          [{ text: "Home", callback_data: "/start" }],
        ],
      },
    };
  }

  // Verified live post-launch replies
  const linkRow = [];
  if (s.links.dexScreener) linkRow.push({ text: "DEX Screener", url: s.links.dexScreener });
  if (s.links.solscan) linkRow.push({ text: "Solscan", url: s.links.solscan });

  if (cmd === "/contract") {
    return {
      text:
        `${baseHeader} · Verified Contract\n` +
        `Network: ${s.identity.network}\n` +
        `Mint: ${s.identity.mintAddress}\n\n` +
        `Solscan: ${s.links.solscan}\n` +
        `Pump.fun: ${s.links.pumpFun}\n` +
        `DEX Screener: ${s.links.dexScreener}\n` +
        `GeckoTerminal: ${s.links.geckoTerminal}`,
      keyboard: { inline_keyboard: [linkRow, [{ text: "Home", callback_data: "/start" }]] },
    };
  }
  if (cmd === "/price") {
    return {
      text:
        `${baseHeader} · Live Market (${s.stale ? "Stale / Partial" : "Verified"})\n` +
        `Price: ${fmtUsd(s.market.priceUsd)}\n` +
        `Market Cap: ${fmtUsd(s.market.marketCapUsd)}\n` +
        `FDV: ${fmtUsd(s.market.fdvUsd)}\n` +
        `Liquidity: ${fmtUsd(s.market.liquidityUsd)}\n` +
        `24h Volume: ${fmtUsd(s.market.volume24hUsd)}\n` +
        `Source: ${s.market.source ?? "Unavailable"}` +
        (s.error ? `\nNote: ${s.error}` : ""),
      keyboard: { inline_keyboard: [linkRow, [{ text: "Home", callback_data: "/start" }]] },
    };
  }
  if (cmd === "/tokenomics") {
    return {
      text:
        `${baseHeader} · On-Chain Tokenomics\n` +
        `Total Supply: ${s.tokenomics.totalSupply != null ? s.tokenomics.totalSupply.toLocaleString("en-US") : "Unavailable"}\n` +
        `Mint Authority: ${s.tokenomics.mintAuthorityStatus}\n` +
        `Freeze Authority: ${s.tokenomics.freezeAuthorityStatus}\n` +
        `Vesting / Lock: ${s.tokenomics.vestingStatus}` + (s.tokenomics.vestingProofUrl ? ` (${s.tokenomics.vestingProofUrl})` : "") + `\n` +
        `Top 10 Concentration: ${s.tokenomics.top10HolderConcentrationPct != null ? s.tokenomics.top10HolderConcentrationPct + "%" : "Unavailable"}\n\n` +
        `${s.independenceNotice}`,
      keyboard: { inline_keyboard: [linkRow, [{ text: "Home", callback_data: "/start" }]] },
    };
  }
  return {
    text:
      `${baseHeader} · Verified Live\n` +
      `Mint: ${s.identity.mintAddress}\n` +
      `Price: ${fmtUsd(s.market.priceUsd)} | Liq: ${fmtUsd(s.market.liquidityUsd)}\n` +
      `MC: ${fmtUsd(s.market.marketCapUsd)} | 24h Vol: ${fmtUsd(s.market.volume24hUsd)}\n\n` +
      `${s.independenceNotice}`,
    keyboard: { inline_keyboard: [linkRow, [{ text: "Token Page", url: `${OFFICIAL_LINKS.website}?view=token` }], [{ text: "Home", callback_data: "/start" }]] },
  };
}
