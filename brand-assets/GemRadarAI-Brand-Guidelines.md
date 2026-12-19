# GemRadar AI — Official Brand Guidelines

**Version 1.0 · Visual Identity & Creative Standards**

| Property | Official Value |
| :--- | :--- |
| **Brand Name** | GemRadar AI |
| **Tagline** | Discover. Research. Verify. |
| **Proposed Token Ticker** | `$GRADAR` |
| **Website** | [https://gemradar-ai.vercel.app/](https://gemradar-ai.vercel.app/) |
| **GitHub** | [https://github.com/pawansatoshi/GemRadar-AI](https://github.com/pawansatoshi/GemRadar-AI) |
| **Telegram AI Bot** | [https://t.me/GemRadarPawanBot](https://t.me/GemRadarPawanBot) |
| **Official Email** | `gemradarai.support@gmail.com` |
| **Primary Networks** | Solana · BNB Chain · Ethereum |
| **Category** | Artificial Intelligence · Blockchain Intelligence · On-Chain Research · DeFi Analytics |

---

## 1. Brand Philosophy & Positioning

GemRadar AI is an autonomous multi-chain intelligence platform built to surface early signals, verify contract risk, and deliver transparent, evidence-backed on-chain research.

Our visual identity reflects the discipline of precision hardware and institutional analytics—minimalist, calm, symmetrical, and enduring:

- **Intelligence without noise.** Every stroke serves a geometric and symbolic purpose.
- **Precision and trust.** Titanium finishes, deep matte obsidian surfaces, and exact optical alignment signal engineering rigor.
- **Restraint over hype.** Zero neon overload, zero meme aesthetics, zero exaggerated 3D, and zero fabricated metrics or profit promises.

---

## 2. The Master Symbol — *The Optical Aperture Gem*

The GemRadar AI emblem synthesizes four core concepts into one timeless mark:

1. **Precious Gemstone (Octagonal Faceted Crown)** — High-value discovery rendered through eight precision-cut metallic facets radiating from a recessed obsidian table.
2. **Radar Discovery (Concentric Aperture Ring & Sweep)** — Autonomous multi-chain scanning represented by symmetrical broken bezel arcs, cardinal bridge notches, a fine inner orbit, and a restrained emerald-to-cyan sweep indicator.
3. **Artificial Intelligence (Central Focal Reticle)** — A balanced four-point geometric core framed inside a concentric optical iris.
4. **Precision & Verification (Axis Crosshairs)** — Subtle cardinal hairlines and mathematically centered geometry honoring the existing V9 diamond dashboard icon.

### Clearspace & Minimum Sizes

- **Clearspace:** Maintain a minimum clear zone equal to **`0.25 × D`** (where `D` is the outer diameter of the emblem) on all four sides. No text, borders, badges, or competing graphics may intrude into this space.
- **Minimum Digital Size (Primary Titanium Mark):** `32 × 32 px`
- **Minimum Digital Size (Monochrome Mark):** `24 × 24 px` (or simplified central diamond + aperture for `16 × 16 px` favicons)
- **Minimum Print Size:** `12 mm` diameter (use `GemRadarAI-Monochrome-Black-on-White.svg` for single-ink printing)
- **Wordmark Lockup Minimum Width:** `160 px` digital / `38 mm` print

---

## 3. Official Color System

Colors follow a **60 / 30 / 10 discipline**: 60% neutral obsidian/white canvas, 30% graphite/titanium structural surfaces, and at most 10% emerald/cyan precision accents.

### Primary Dark Palette (Flagship & Social)

| Swatch Name | HEX | RGB | Role |
| :--- | :--- | :--- | :--- |
| **Matte Obsidian** | `#0A0B0E` | `10, 11, 14` | Primary canvas & master logo background |
| **Void Shadow** | `#050608` | `5, 6, 8` | Outer studio vignette edge |
| **Deep Graphite** | `#111318` | `17, 19, 24` | Social avatar background & elevated dark surfaces |
| **Anodized Slate** | `#1A1F28` | `26, 31, 40` | Subtle radial highlight & panel framing |
| **Brushed Titanium Light** | `#E8ECF2` | `232, 236, 242` | Primary bright facet & wordmark highlights |
| **Titanium Silver Mid** | `#BFC8D4` | `191, 200, 212` | Core metallic mid-tone & secondary typography |
| **Steel Slate** | `#7B8696` | `123, 134, 150` | Shaded facets, `"AI"` descriptor & metadata |
| **Gunmetal** | `#4A5463` | `74, 84, 99` | Deep shadow facets & subtle dividers |

### Light & Monochrome Palette

| Swatch Name | HEX | RGB | Role |
| :--- | :--- | :--- | :--- |
| **Pure White** | `#FFFFFF` | `255, 255, 255` | Monochrome light canvas & print background |
| **Platinum Surface** | `#F8F9FB` | `248, 249, 251` | Light-theme horizontal lockup & web panels |
| **Obsidian Ink** | `#0F1115` | `15, 17, 21` | Primary dark typography & black-on-white emblem |
| **Slate Ink** | `#5E6775` | `94, 103, 117` | Secondary light-theme captions & `"AI"` suffix |

### Precision Accent Palette (≤ 10% Usage)

| Swatch Name | HEX | RGB | Role |
| :--- | :--- | :--- | :--- |
| **Precision Emerald** | `#10B981` | `16, 185, 129` | Primary radar iris, verified signals, tagline rule |
| **Emerald Highlight** | `#34D399` | `52, 211, 153` | Sweep peak highlight (aligned with V9 `--positive`) |
| **Deep Emerald** | `#059669` | `5, 150, 105` | Iris base stop & light-mode contrast anchor |
| **Radar Cyan** | `#38BDF8` | `56, 189, 248` | Micro-glint endpoint on sweep arc only |

### Alignment With Existing Web Dashboard (`src/dashboard.mjs`)

The brand system pairs harmoniously with the live V9 dashboard CSS tokens:
- Dark mode surfaces (`#0D0F18` / `#131622`) and `--positive: #34D399` map directly to Matte Obsidian, Deep Graphite, and Emerald Highlight.
- Light mode surfaces (`#F4F5F7` / `#FFFFFF`) and `--positive: #0D7A56` map cleanly to Platinum Surface, Pure White, and Deep Emerald.

---

## 4. Typography System

Use at most **two primary typefaces** plus **one monospace technical face**.

| Role | Primary Font | Fallback Stack | Weight & Tracking |
| :--- | :--- | :--- | :--- |
| **Brand Display & Wordmark** | `Plus Jakarta Sans` | `DM Sans, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif` | Bold `700` (`"GemRadar"`) + Medium `500` (`"AI"`), tracking `-0.03em` |
| **Editorial & Body Copy** | `DM Sans` | `Plus Jakarta Sans, -apple-system, BlinkMacSystemFont, sans-serif` | Regular `400` / Medium `500`, line-height `1.5–1.65` |
| **Technical, URLs, Tickers & Metrics** | `JetBrains Mono` | `IBM Plex Mono, ui-monospace, Menlo, monospace` | Regular `400` / Medium `500`, `tabular-nums`, wide tracking for uppercase kickers (`+0.15em` to `+0.2em`) |

> **Wordmark Formatting Rule:** Always typeset the brand name as **`GemRadar AI`** with a single word space (`Gem` + `Radar` in PascalCase, followed by `AI`). On dark backgrounds, set `GemRadar` in `#FFFFFF`/`#E8ECF2` and `AI` in `#94A3B8` to reinforce crisp visual hierarchy.

---

## 5. Logo Variants & Usage Rules

| File | Background | Primary Use Case |
| :--- | :--- | :--- |
| `GemRadarAI-Master-Logo.png` / `.svg` | Matte Obsidian (`#0A0B0E`) | Flagship identity, press kits, splash screens, investor decks |
| `GemRadarAI-Transparent-Logo.png` / `.svg` | Transparent (RGBA) | Website overlays, presentations, product videos, watermarking |
| `GemRadarAI-Monochrome-Logo.png` / `.svg` | Pure Black (`#000000`) | Dark single-color applications, engraved hardware, minimal badges |
| `GemRadarAI-Monochrome-Black-on-White.png` / `.svg` | Pure White (`#FFFFFF`) | Print documentation, invoices, academic/audit reports, legal filings |
| `GemRadarAI-Horizontal-Logo.png` / `.svg` | Matte Obsidian (`#0A0B0E`) | Dark headers, README banners, pitch-deck title slides |
| `GemRadarAI-Horizontal-Transparent.png` / `.svg` | Transparent (RGBA) | Flexible dark-surface navbar lockups, video lower thirds |
| `GemRadarAI-Horizontal-Light.png` / `.svg` | Platinum (`#F8F9FB`) | Light-mode documentation, light headers, press releases |

### Prohibited Modifications

- Do **not** stretch, skew, rotate, or distort emblem proportions.
- Do **not** recolor facets with rainbow gradients, neon magenta/purple glows, or metallic gold.
- Do **not** place the white-on-black or transparent titanium mark directly over busy, low-contrast photographs without a dark scrim.
- Do **not** add drop shadows, outer neon glows, rockets, coins, cartoon mascots, or third-party logos.
- Do **not** pair brand assets with guaranteed return claims, APY promises, or fabricated dashboard numbers.

---

## 6. Social Media Standards

### X (Twitter) Profile Picture — `GemRadarAI-X-Profile.png` (`1024 × 1024`)
- Symbol-only centered titanium mark on Deep Graphite (`#111318`).
- Sized at `84%` scale so circular platform cropping preserves full outer bezel arcs with comfortable padding.
- Never place text inside the profile avatar.

### X (Twitter) Header Banner — `GemRadarAI-X-Banner.png` (`1500 × 500`)
- All primary typography is positioned starting at `x = 330 px`, maintaining full clearance above and right of X's bottom-left circular avatar overlap region (`0–260 px` wide).
- Right quadrant anchors the emblem with concentric architectural radar rings.
- Standard copy hierarchy:
  1. `AI-POWERED MULTI-CHAIN INTELLIGENCE`
  2. `GemRadar AI`
  3. `Discover. Research. Verify.`
  4. `Solana · BNB Chain · Ethereum`
  5. `gemradar-ai.vercel.app`

### Launch Announcement Graphic — `GemRadarAI-Launch-Announcement.png` (`1920 × 1080`, 16:9)
- Keynote-minimalist composition showcasing the headline `Introducing GemRadar AI`, subheadline `The Next Generation of On-Chain Intelligence`, official tagline `Discover. Research. Verify.`, supported chains (`Solana · BNB Chain · Ethereum`), and official links (`gemradar-ai.vercel.app`, `t.me/GemRadarPawanBot`, `github.com/pawansatoshi/GemRadar-AI`).
- Contains **zero fabricated prices, rankings, win rates, or live performance metrics**.

---

## 7. `$GRADAR` Token Artwork Consistency

Two coordinated square artworks (`1024 × 1024`) maintain consistent product-grade credibility across explorers, aggregators, and launch interfaces:

1. **`GemRadarAI-PumpFun-Token.png`** — Symbol-only high-contrast edition featuring a machined circular rim bezel and enlarged central gemstone (`106%` scale) engineered to remain instantly recognizable at `32 × 32 px` and `48 × 48 px` DEX thumbnail sizes.
2. **`GemRadarAI-GRADAR-Token.png`** — Full medallion edition pairing the elevated emblem with crisp, wide-tracked `GRADAR` typography and quiet `GEMRADAR AI` attribution.

**Governance Note:** Token artwork communicates technology and identity only—never financial advice, speculative hype, or profit guarantees. Do not deploy or mint any token asset without explicit owner authorization.

---

## 8. Website & Telegram Bot Branding

### Website (`https://gemradar-ai.vercel.app/`)
- Use the horizontal lockup (`GemRadarAI-Horizontal-Transparent.svg` on dark, `GemRadarAI-Horizontal-Light.svg` on light) in headers and marketing views; use the compact square symbol (`32–36 px`) in app sidebars.
- Preserve existing V9 read-only integrity: never display fabricated live metrics, fake wallet feeds, or placeholder telemetry.
- Ensure light/dark mode parity and `>= 4.5:1` text contrast across every surface.

### Telegram AI Bot & Mini App (`https://t.me/GemRadarPawanBot`)
- **Bot Avatar:** Use `GemRadarAI-X-Profile.png` (circular-crop safe, crisp inside Telegram chat lists at `40–52 px`).
- **Bot Display Name:** `GemRadar AI`
- **Short Bio:** `Discover. Research. Verify. Autonomous multi-chain token intelligence & risk auditing for Solana, BNB Chain & Ethereum. https://gemradar-ai.vercel.app/`
- **Tone of Voice:** Objective, concise, evidence-first, transparent about missing or degraded data (`unknown` / `unavailable` rather than guesses).

---

## 9. Complete Asset Inventory

All production files reside inside `brand-assets/` (raster PNGs), `brand-assets/svg/` (editable vector sources), and `brand-assets/GemRadarAI-Brand-Kit.zip` (consolidated archive):

| Asset Name | Dimensions | Format(s) | Purpose |
| :--- | :--- | :--- | :--- |
| `GemRadarAI-Master-Logo` | `2048 × 2048` | PNG + SVG | Flagship titanium logo on matte obsidian |
| `GemRadarAI-Transparent-Logo` | `2048 × 2048` | PNG (RGBA) + SVG | Transparent overlay master emblem |
| `GemRadarAI-Monochrome-Logo` | `2048 × 2048` | PNG + SVG | Single-color white on black |
| `GemRadarAI-Monochrome-Black-on-White` | `2048 × 2048` | PNG + SVG | Single-color black on white (print/docs) |
| `GemRadarAI-Horizontal-Logo` | `2400 × 640` | PNG + SVG | Dark horizontal wordmark lockup |
| `GemRadarAI-Horizontal-Transparent` | `2400 × 640` | PNG (RGBA) + SVG | Transparent dark horizontal lockup |
| `GemRadarAI-Horizontal-Light` | `2400 × 640` | PNG + SVG | Light-mode horizontal lockup |
| `GemRadarAI-X-Profile` | `1024 × 1024` | PNG + SVG | Circular-safe X & Telegram avatar |
| `GemRadarAI-X-Banner` | `1500 × 500` | PNG + SVG | X header banner (safe avatar zone) |
| `GemRadarAI-PumpFun-Token` | `1024 × 1024` | PNG + SVG | High-contrast symbol-only token artwork |
| `GemRadarAI-GRADAR-Token` | `1024 × 1024` | PNG + SVG | `$GRADAR` medallion ticker artwork |
| `GemRadarAI-Launch-Announcement` | `1920 × 1080` | PNG + SVG | 16:9 launch announcement poster |
| `GemRadarAI-Brand-Guidelines.md` | — | Markdown | Official brand & usage manual |
| `GemRadarAI-Brand-Kit.zip` | — | ZIP | Consolidated archive of all assets & SVGs |

---

*© 2026 GemRadar AI · Discover. Research. Verify. · `gemradarai.support@gmail.com`*
