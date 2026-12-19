// Centralized single source of truth for GemRadar AI official identity,
// verified links, proposed $GRADAR metadata, and downloadable brand assets.
// Update verified values here only with explicit owner authorization.

export const BRAND = Object.freeze({
  name: "GemRadar AI",
  tagline: "Discover. Research. Verify.",
  shortHeadline: "AI-Powered Multi-Chain Intelligence",
  description:
    "Autonomous multi-chain token discovery, security verification, and evidence-backed risk research across Solana, BNB Chain, and Ethereum. Read-only intelligence; never financial advice or trading execution.",
  networks: Object.freeze(["Solana", "BNB Chain", "Ethereum"]),
  themeColorDark: "#0A0B0E",
  themeColorLight: "#F4F5F7",
  xHandle: "@GemRadar_AI",
  telegramBotHandle: "@GemRadarPawanBot",
  githubRepo: "pawansatoshi/GemRadar-AI",
});

export const OFFICIAL_LINKS = Object.freeze({
  website: "https://gemradar-ai.vercel.app/",
  x: "https://x.com/GemRadar_AI",
  telegramBot: "https://t.me/GemRadarPawanBot",
  github: "https://github.com/pawansatoshi/GemRadar-AI",
  supportEmail: "gemradarai.support@gmail.com",
  supportMailto: "mailto:gemradarai.support@gmail.com",
});

// No community group link is intentionally included until supplied by the owner.
export const SOCIAL_ITEMS = Object.freeze([
  { id: "x", label: "X (@GemRadar_AI)", shortLabel: "X", url: OFFICIAL_LINKS.x, external: true, kind: "social" },
  { id: "telegram", label: "Telegram AI Bot (@GemRadarPawanBot)", shortLabel: "AI Bot", url: OFFICIAL_LINKS.telegramBot, external: true, kind: "bot", telegramExternal: true },
  { id: "github", label: "GitHub (pawansatoshi/GemRadar-AI)", shortLabel: "GitHub", url: OFFICIAL_LINKS.github, external: true, kind: "code" },
  { id: "email", label: "Support Email (gemradarai.support@gmail.com)", shortLabel: "Email", url: OFFICIAL_LINKS.supportMailto, external: false, kind: "email" },
]);

export const GRADAR_PROPOSED = Object.freeze({
  name: "GemRadar AI",
  symbol: "GRADAR",
  ticker: "$GRADAR",
  network: "Solana",
  launchpad: "Pump.fun",
  proposedSupply: 1_000_000_000,
  proposedSupplyLabel: "1,000,000,000 (proposed · verify before launch)",
  status: "pre-launch",
});

export const BRAND_ASSET_FILES = Object.freeze([
  { file: "GemRadarAI-Brand-Kit.zip", label: "Complete Brand Kit (ZIP)", category: "package", dimensions: "All assets", format: "ZIP", featured: true },
  { file: "GemRadarAI-Brand-Guidelines.md", label: "Brand Guidelines Manual", category: "docs", dimensions: "Markdown", format: "MD", featured: true },
  { file: "GemRadarAI-Master-Logo.png", label: "Master Logo (Titanium / Obsidian)", category: "logo", dimensions: "2048×2048", format: "PNG", svg: "svg/GemRadarAI-Master-Logo.svg", webp: "GemRadarAI-Master-Logo.webp", featured: true },
  { file: "GemRadarAI-Transparent-Logo.png", label: "Transparent Emblem", category: "logo", dimensions: "2048×2048", format: "PNG (RGBA)", svg: "svg/GemRadarAI-Transparent-Logo.svg" },
  { file: "GemRadarAI-Monochrome-Logo.png", label: "Monochrome (White on Black)", category: "logo", dimensions: "2048×2048", format: "PNG", svg: "svg/GemRadarAI-Monochrome-Logo.svg" },
  { file: "GemRadarAI-Monochrome-Black-on-White.png", label: "Monochrome (Black on White)", category: "logo", dimensions: "2048×2048", format: "PNG", svg: "svg/GemRadarAI-Monochrome-Black-on-White.svg" },
  { file: "GemRadarAI-Horizontal-Logo.png", label: "Horizontal Lockup (Dark)", category: "lockup", dimensions: "2400×640", format: "PNG", svg: "svg/GemRadarAI-Horizontal-Logo.svg" },
  { file: "GemRadarAI-Horizontal-Transparent.png", label: "Horizontal Lockup (Transparent)", category: "lockup", dimensions: "2400×640", format: "PNG (RGBA)", svg: "svg/GemRadarAI-Horizontal-Transparent.svg" },
  { file: "GemRadarAI-Horizontal-Light.png", label: "Horizontal Lockup (Light)", category: "lockup", dimensions: "2400×640", format: "PNG", svg: "svg/GemRadarAI-Horizontal-Light.svg" },
  { file: "GemRadarAI-X-Profile.png", label: "X / Telegram Profile Avatar", category: "social", dimensions: "1024×1024", format: "PNG", svg: "svg/GemRadarAI-X-Profile.svg", webp: "GemRadarAI-X-Profile.webp", circularSafe: true, featured: true },
  { file: "GemRadarAI-X-Banner.png", label: "X Header Banner", category: "social", dimensions: "1500×500", format: "PNG", svg: "svg/GemRadarAI-X-Banner.svg", webp: "GemRadarAI-X-Banner.webp", featured: true },
  { file: "GemRadarAI-PumpFun-Token.png", label: "Pump.fun Token Art (Symbol Only)", category: "token", dimensions: "1024×1024", format: "PNG", svg: "svg/GemRadarAI-PumpFun-Token.svg", webp: "GemRadarAI-PumpFun-Token.webp", circularSafe: true, featured: true },
  { file: "GemRadarAI-GRADAR-Token.png", label: "$GRADAR Token Art (Ticker Edition)", category: "token", dimensions: "1024×1024", format: "PNG", svg: "svg/GemRadarAI-GRADAR-Token.svg", webp: "GemRadarAI-GRADAR-Token.webp", featured: true },
  { file: "GemRadarAI-Launch-Announcement.png", label: "Launch Announcement Poster (16:9)", category: "social", dimensions: "1920×1080", format: "PNG", svg: "svg/GemRadarAI-Launch-Announcement.svg", webp: "GemRadarAI-Launch-Announcement.webp", featured: true },
  { file: "og-image.png", label: "OpenGraph Social Share Card", category: "web", dimensions: "1200×630", format: "PNG", webp: "og-image.webp" },
  { file: "favicon.ico", label: "Multi-Size Favicon", category: "web", dimensions: "16 / 32 / 48", format: "ICO" },
  { file: "favicon.svg", label: "Vector Favicon", category: "web", dimensions: "Scalable", format: "SVG" },
  { file: "apple-touch-icon.png", label: "Apple Touch Icon", category: "web", dimensions: "180×180", format: "PNG" },
]);

export function safeExternalUrl(url) {
  if (typeof url !== "string") return null;
  try {
    const u = new URL(url);
    if (u.username || u.password) return null;
    if (u.protocol === "https:" || u.protocol === "mailto:") return u.href;
    return null;
  } catch {
    return null;
  }
}

export function isValidSolanaMint(value) {
  return typeof value === "string" && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value.trim());
}

export function buildSolanaTokenLinks(mint) {
  if (!isValidSolanaMint(mint)) return null;
  const addr = mint.trim();
  return Object.freeze({
    solscan: `https://solscan.io/token/${addr}`,
    pumpFun: `https://pump.fun/coin/${addr}`,
    dexScreener: `https://dexscreener.com/solana/${addr}`,
    geckoTerminal: `https://www.geckoterminal.com/solana/tokens/${addr}`,
  });
}
