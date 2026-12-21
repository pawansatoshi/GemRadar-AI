import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import { BRAND, OFFICIAL_LINKS, SOCIAL_ITEMS, GRADAR_PROPOSED, BRAND_ASSET_FILES, isValidSolanaMint, buildSolanaTokenLinks, safeExternalUrl } from "../src/brand-config.mjs";
import { resolveGradarConfig, buildPreLaunchSnapshot, fetchGradarTokenSnapshot, formatTelegramTokenCommand } from "../src/gradar-token.mjs";
import { page } from "../src/dashboard.mjs";
import worker from "../src/worker.mjs";

const VALID_MINT = "So11111111111111111111111111111111111111112";

test("centralized brand config exposes verified official links with no placeholder community group", () => {
  assert.equal(BRAND.name, "GemRadar AI");
  assert.equal(BRAND.tagline, "Discover. Research. Verify.");
  assert.equal(OFFICIAL_LINKS.website, "https://gemradar-ai.vercel.app/");
  assert.equal(OFFICIAL_LINKS.x, "https://x.com/GemRadar_AI");
  assert.equal(OFFICIAL_LINKS.telegramBot, "https://t.me/GemRadarPawanBot");
  assert.equal(OFFICIAL_LINKS.github, "https://github.com/pawansatoshi/GemRadar-AI");
  assert.equal(OFFICIAL_LINKS.supportEmail, "gemradarai.support@gmail.com");
  assert.equal(OFFICIAL_LINKS.supportMailto, "mailto:gemradarai.support@gmail.com");
  assert.equal(GRADAR_PROPOSED.ticker, "$GRADAR");
  assert.equal(GRADAR_PROPOSED.proposedSupply, 1_000_000_000);

  const tgItem = SOCIAL_ITEMS.find((i) => i.id === "telegram");
  assert.ok(tgItem && /AI Bot/i.test(tgItem.label), "Telegram bot must be labeled as AI Bot, not community group");
  assert.equal(SOCIAL_ITEMS.some((i) => /community|group/i.test(i.label)), false);

  assert.equal(safeExternalUrl("https://x.com/GemRadar_AI"), "https://x.com/GemRadar_AI");
  assert.equal(safeExternalUrl("mailto:gemradarai.support@gmail.com"), "mailto:gemradarai.support@gmail.com");
  assert.equal(safeExternalUrl("javascript:alert(1)"), null);
  assert.equal(safeExternalUrl("https://user:pass@evil.example"), null);
});

test("$GRADAR pre-launch state is strictly truthful with zero fabricated addresses or market metrics", async () => {
  const snap = await fetchGradarTokenSnapshot({ PREVIEW_MODE: true });
  assert.equal(snap.launched, false);
  assert.equal(snap.statusLabel, "Token Not Yet Launched");
  assert.equal(snap.buyEnabled, false);
  assert.equal(snap.identity.mintAddress, null);
  assert.equal(snap.market.priceUsd, null);
  assert.equal(snap.market.marketCapUsd, null);
  assert.equal(snap.market.fdvUsd, null);
  assert.equal(snap.market.liquidityUsd, null);
  assert.equal(snap.market.volume24hUsd, null);
  assert.equal(snap.market.holders, null);
  assert.equal(snap.links.solscan, null);
  assert.equal(snap.links.pumpFun, null);
  assert.equal(snap.tokenomics.verifiedOnChain, false);
  assert.equal(snap.tokenomics.totalSupply, null);
  assert.match(snap.independenceNotice, /strictly separated/i);
});

test("owner-controlled verification rejects invalid mints and handles live vs stale responses safely", async () => {
  assert.equal(resolveGradarConfig({ GRADAR_VERIFIED: "true", GRADAR_MINT: "not-a-valid-mint" }).verifiedLaunch, false);
  assert.ok(resolveGradarConfig({ GRADAR_VERIFIED: "true", GRADAR_MINT: "bad!" }).configError);
  assert.equal(isValidSolanaMint(VALID_MINT), true);
  assert.equal(isValidSolanaMint("0x1234"), false);
  assert.equal(buildSolanaTokenLinks(VALID_MINT).solscan, `https://solscan.io/token/${VALID_MINT}`);

  // Simulated verified live fetch
  const liveSnap = await fetchGradarTokenSnapshot(
    { GRADAR_VERIFIED: "true", GRADAR_MINT: VALID_MINT, HELIUS_API_KEY: "test-key" },
    {
      fetchImpl: async (url) => {
        if (String(url).includes("dexscreener.com")) {
          return new Response(
            JSON.stringify({
              pairs: [
                {
                  chainId: "solana",
                  baseToken: { address: VALID_MINT },
                  priceUsd: "0.00125",
                  marketCap: 1250000,
                  fdv: 1250000,
                  liquidity: { usd: 85000 },
                  volume: { h24: 240000 },
                  pairAddress: "Pair111",
                  dexId: "raydium",
                },
              ],
            }),
            { status: 200 }
          );
        }
        return new Response(
          JSON.stringify({
            result: {
              value: {
                data: {
                  parsed: {
                    info: { mintAuthority: null, freezeAuthority: null, supply: "1000000000000000", decimals: 6 },
                  },
                },
              },
            },
          }),
          { status: 200 }
        );
      },
    }
  );
  assert.equal(liveSnap.launched, true);
  assert.equal(liveSnap.stale, false);
  assert.equal(liveSnap.market.priceUsd, 0.00125);
  assert.equal(liveSnap.market.liquidityUsd, 85000);
  assert.equal(liveSnap.tokenomics.mintAuthorityStatus, "revoked");
  assert.equal(liveSnap.tokenomics.freezeAuthorityStatus, "revoked");
  assert.equal(liveSnap.tokenomics.totalSupply, 1_000_000_000);

  // Simulated HTTP 429 rate-limit graceful stale degradation
  const staleSnap = await fetchGradarTokenSnapshot(
    { GRADAR_VERIFIED: "true", GRADAR_MINT: VALID_MINT },
    { fetchImpl: async () => new Response("rate limited", { status: 429 }) }
  );
  assert.equal(staleSnap.launched, true);
  assert.equal(staleSnap.stale, true);
  assert.equal(staleSnap.market.priceUsd, null);
  assert.match(staleSnap.error, /429/);
});

test("Telegram token/social commands return truthful pre-launch and verified live replies", () => {
  const pre = buildPreLaunchSnapshot();
  for (const cmd of ["/token", "/price", "/tokenomics", "/contract"]) {
    const r = formatTelegramTokenCommand(cmd, pre);
    assert.match(r.text, /Token Not Yet Launched/i);
    assert.ok(r.keyboard?.inline_keyboard?.length >= 1);
  }
  assert.match(formatTelegramTokenCommand("/website", pre).text, /https:\/\/gemradar-ai\.vercel\.app\//);
  const socials = formatTelegramTokenCommand("/socials", pre);
  assert.match(socials.text, /https:\/\/x\.com\/GemRadar_AI/);
  assert.match(socials.text, /https:\/\/t\.me\/GemRadarPawanBot/);
  assert.match(socials.text, /https:\/\/github\.com\/pawansatoshi\/GemRadar-AI/);
  assert.match(socials.text, /gemradarai\.support@gmail\.com/);
});

test("worker exposes GET /api/token with truthful pre-launch state", async () => {
  const mockEnv = {
    PREVIEW_MODE: true,
    RADAR: {
      idFromName: (n) => n,
      get: () => ({
        fetch: async () => Response.json(buildPreLaunchSnapshot({ PREVIEW_MODE: true })),
      }),
    },
  };
  const res = await worker.fetch(new Request("https://example.com/api/token"), mockEnv);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.launched, false);
  assert.equal(body.identity.ticker, "$GRADAR");
});

test("dashboard integrates official branding, header/footer socials, hero, $GRADAR page, Brand Kit, and wallet-free access", () => {
  const requiredInPage = [
    'href="/favicon.svg"',
    'href="/favicon.ico"',
    'href="/apple-touch-icon.png"',
    'property="og:image"',
    'name="twitter:site" content="@GemRadar_AI"',
    "https://x.com/GemRadar_AI",
    "https://t.me/GemRadarPawanBot",
    "https://github.com/pawansatoshi/GemRadar-AI",
    "mailto:gemradarai.support@gmail.com",
    "Explore Intelligence",
    "Discover $GRADAR",
    "Token Not Yet Launched",
    "Buy Disabled — Not Yet Launched",
    "Download Complete Brand Kit (ZIP)",
    "GemRadarAI-Brand-Kit.zip",
    "Wallet-free research",
    "never requests seed phrases or private keys",
    "strictly separated from GemRadar AI",
  ];
  for (const snippet of requiredInPage) {
    assert.ok(page.includes(snippet), `Missing dashboard snippet: ${snippet}`);
  }
  assert.doesNotMatch(page,/toggleWallet|wallet-btn|window\.(phantom|solflare|solana)\b/);
  assert.equal(/enter seed|paste private key/i.test(page), false);
});

test("all declared downloadable brand assets exist and are non-empty", () => {
  for (const asset of BRAND_ASSET_FILES) {
    const full = `brand-assets/${asset.file}`;
    assert.ok(existsSync(full), `Missing asset: ${full}`);
    assert.ok(statSync(full).size > 100, `Asset unexpectedly empty: ${full}`);
    if (asset.svg) assert.ok(existsSync(`brand-assets/${asset.svg}`), `Missing SVG: ${asset.svg}`);
    if (asset.webp) assert.ok(existsSync(`brand-assets/${asset.webp}`), `Missing WebP: ${asset.webp}`);
  }
});
