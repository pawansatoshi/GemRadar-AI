/* GemRadar AI — demo dataset.
 * Every token below is FICTIONAL. Values are generated deterministically so the
 * interface can be reviewed before the Bitget research feed is connected.
 * Field names mirror what Bitget's batchGetFullInfo / batchGetTxInfo endpoints
 * document, so the live adapter can map into the same shape. */
(function () {
  function rng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  const HEX = "0123456789abcdef";
  function addr(r, chain) {
    if (chain === "sol") { let a = ""; for (let i = 0; i < 44; i++) a += B58[Math.floor(r() * 58)]; return a; }
    let a = "0x"; for (let i = 0; i < 40; i++) a += HEX[Math.floor(r() * 16)]; return a;
  }

  // name, symbol, chain, hue, archetype
  // archetypes: strong (passes gates), caution, risky (fails), sparse (missing evidence)
  const SEEDS = [
    ["Lumen Finch", "LMFN", "sol", 168, "strong"],
    ["Orbital Moss", "OMOSS", "sol", 120, "strong"],
    ["Quiet Harbor", "QHBR", "bnb", 205, "strong"],
    ["Paper Comet", "PCMT", "eth", 260, "strong"],
    ["Saffron Node", "SAFN", "sol", 36, "strong"],
    ["Velvet Anchor", "VLVA", "bnb", 300, "strong"],
    ["Copper Kite", "CKITE", "eth", 22, "strong"],
    ["Tidal Ember", "TDLE", "sol", 12, "strong"],
    ["Northwind Cat", "NWCAT", "sol", 190, "strong"],
    ["Glass Orchard", "GLSO", "bnb", 145, "strong"],
    ["Hollow Signal", "HSIG", "eth", 230, "strong"],
    ["Mint Lantern", "MLTN", "sol", 155, "caution"],
    ["Ivory Pulse", "IVRP", "bnb", 50, "caution"],
    ["Static Bloom", "STBL", "sol", 330, "caution"],
    ["Fable Drift", "FDRF", "eth", 280, "caution"],
    ["Rapid Owl", "ROWL", "sol", 8, "risky"],
    ["Moon Ladder 2.0", "MLAD", "bnb", 45, "risky"],
    ["Gold Rush Inu", "GRINU", "sol", 48, "risky"],
    ["Turbo Penguin", "TPNG", "bnb", 195, "risky"],
    ["Echo Garden", "ECHG", "eth", 100, "sparse"],
    ["Small Planet", "SPLN", "sol", 215, "sparse"],
    ["Juniper Gate", "JNPG", "bnb", 90, "sparse"],
    ["Cobalt Wren", "CWRN", "sol", 220, "strong"],
    ["Amber Relay", "AMBR", "eth", 40, "caution"],
  ];

  const tokens = SEEDS.map(function (s, i) {
    const [name, symbol, chain, hue, kind] = s;
    const r = rng(9001 + i * 7919);
    const between = (a, b) => a + (b - a) * r();
    const pick = (arr) => arr[Math.floor(r() * arr.length)];

    const ageMin = Math.round(kind === "sparse" ? between(4, 40) : between(12, 60 * 72));
    const mcap = Math.round(between(kind === "risky" ? 18e3 : 60e3, kind === "strong" ? 2.4e6 : 900e3));
    const supply = Math.round(between(1e8, 1e9) / 1e6) * 1e6;
    const circRatio = between(0.6, 1);
    const price = mcap / (supply * circRatio);
    const fdv = price * supply;
    const liqRatio = kind === "risky" ? between(0.02, 0.09) : between(0.09, 0.32);
    const liq = Math.round(mcap * liqRatio);
    const liq1h = Math.round(liq * (kind === "strong" ? between(0.78, 0.97) : between(0.9, 1.15)));
    const vol24 = Math.round(mcap * between(0.4, kind === "risky" ? 9 : 3.2));
    const holders = Math.round(between(kind === "sparse" ? 40 : 300, kind === "strong" ? 6800 : 2400));
    const holders1h = Math.round(holders * (kind === "strong" ? between(0.82, 0.95) : between(0.93, 1.02)));
    const buys = Math.round(between(200, 4200));
    const sells = Math.round(buys * (kind === "strong" ? between(0.45, 0.8) : between(0.7, 1.4)));
    const buyVol = Math.round(vol24 * (buys / (buys + sells)) * between(0.9, 1.1));
    const sellVol = Math.max(0, vol24 - buyVol);
    const ch5m = (kind === "risky" ? between(-28, 40) : between(-6, 14));
    const ch1h = ch5m * between(1.5, 4) + between(-5, 8);
    const ch24h = ch1h * between(1.5, 5) + between(-10, 30);

    const isSol = chain === "sol";
    const launchpad = isSol && r() > 0.45 ? "pumpfun" : null;

    let sec;
    if (kind === "strong") {
      sec = { top10: between(9, 22), devHold: between(0, 3.5), devPrev: Math.floor(between(0, 3)), devRugs: 0,
        insider: between(0, 5), sniper: between(0, 6), lpLock: between(92, 100), honeypot: false,
        mintable: false, freezable: false, buyTax: 0, sellTax: between(0, 1) < 0.5 ? 0 : 1, audit: pick(["clean", "clean", "none"]) };
    } else if (kind === "caution") {
      sec = { top10: between(26, 38), devHold: between(3, 7), devPrev: Math.floor(between(2, 9)), devRugs: 0,
        insider: between(6, 14), sniper: between(9, 19), lpLock: between(60, 89), honeypot: false,
        mintable: r() > 0.6, freezable: false, buyTax: between(0, 3), sellTax: between(1, 5), audit: "none" };
    } else if (kind === "risky") {
      sec = { top10: between(44, 78), devHold: between(9, 30), devPrev: Math.floor(between(8, 40)), devRugs: Math.floor(between(1, 6)),
        insider: between(15, 40), sniper: between(18, 45), lpLock: between(0, 30), honeypot: r() > 0.5,
        mintable: true, freezable: r() > 0.5, buyTax: between(0, 8), sellTax: between(8, 35), audit: "flagged" };
    } else {
      sec = { top10: between(15, 35), devHold: null, devPrev: null, devRugs: null,
        insider: null, sniper: r() > 0.5 ? between(4, 12) : null, lpLock: null, honeypot: null,
        mintable: false, freezable: false, buyTax: null, sellTax: null, audit: "none" };
    }
    if (!isSol) sec.freezable = false; // freeze authority is a Solana concept

    const hasWeb = kind !== "risky" || r() > 0.6;
    const socials = {
      website: hasWeb ? "https://example.com/" + symbol.toLowerCase() : null,
      x: kind === "sparse" && r() > 0.5 ? null : "https://x.com/" + symbol.toLowerCase(),
      telegram: r() > 0.3 ? "https://t.me/" + symbol.toLowerCase() : null,
    };

    const reasons = {
      strong: ["Liquidity grew steadily for 3 consecutive checks", "Holder count rising with low concentration", "Early valuation with organic buy pressure", "New pool passed every security gate on first check"],
      caution: ["Strong momentum, but holder concentration is elevated", "Fast volume growth with sniper presence", "Trending on Bitget topRank in its chain"],
      risky: ["Extreme 5-minute volume spike", "Large price move on thin liquidity", "Appeared in new-launch discovery feed"],
      sparse: ["Just launched — first discovery pass", "New pool detected by historical-coins discovery"],
    };

    const t = {
      id: symbol.toLowerCase(),
      name, symbol, chain, hue, kind,
      address: addr(r, chain),
      pool: addr(r, chain),
      launchpad,
      ageMin,
      price, ch5m, ch1h, ch24h,
      mcap, fdv, liq, liq1h, vol24,
      supply, circ: supply * circRatio,
      holders, holders1h, buys, sells, buyVol, sellVol,
      sec,
      socials,
      discovered: pick(reasons[kind]),
      discoveredAgoMin: Math.min(ageMin, Math.round(between(10, 60 * 30))),
      lastCheckedMin: Math.round(between(1, 14)),
      priceAtDiscovery: price / (1 + between(-0.4, kind === "strong" ? 2.2 : 0.9)),
      seed: 4242 + i * 131,
    };
    t.rankHistory = Array.from({ length: 12 }, () => Math.ceil(between(1, 30)));
    return t;
  });

  window.GEMRADAR_DEMO = { tokens, rng, generatedAt: Date.now() };
})();
