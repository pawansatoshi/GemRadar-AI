# Netlify design recovery

Gemini applied the published [design reference](https://github.com/pawansatoshi/GemRadar-AI/tree/496c79582f88c7e1f56bbf364c0c06cb578e9590/reference/netlify-published) to the existing dashboard. The ZIP also contains an older Obsidian palette and demo-dependent reference scripts. Keep those in the source archive only. The build uses the dashboard and real API contracts from this branch.

## Exact Recovered Design Tokens Applied (`src/dashboard.mjs`)
- **Dark (default)**:
  - `--bg: #07090d`, `--surface: #10151d`, `--surface-low: #0c1016`, `--surface-2: #151b25`, `--surface-high: #1c2432`
  - `--edge: #1f2733`, `--edge-strong: #2a3442`
  - `--text: #e8edf4`, `--muted: #a3aebd`, `--faint: #6b7686`
  - `--accent: #3ee6b0`, `--accent-hover: #2fd38a`, `--accent-ink: #04140e`, `--accent-soft: rgba(62,230,176,0.12)`
  - `--positive: #2fd38a`, `--warning: #f5b942`, `--danger: #ff5c6c`, `--info: #6aa7ff`
- **Light**:
  - `--bg: #f4f6f9`, `--surface: #ffffff`, `--surface-low: #eef1f5`, `--surface-2: #f6f8fb`
  - `--edge: #e1e6ed`, `--edge-strong: #cfd6e0`
  - `--text: #0d1420`, `--muted: #4a5566`, `--faint: #7a8596`
  - `--accent: #0ea47a`, `--accent-ink: #ffffff`, `--accent-soft: rgba(14,164,122,0.10)`
- **Typography**: `Manrope` (UI & display, matching published Netlify source) + `Plus Jakarta Sans` fallback + `JetBrains Mono` (`tabular-nums`) + `Noto Sans Arabic` for RTL.
- **Shell & Surfaces**: `236px` sticky `--surface-low` sidebar, frosted-glass sticky topbar & mobile bottom tab bar (`backdrop-filter: blur(12-14px)`), `14px` card radius, `9px`/`10px` inner radii.
- **PWA Manifest**: `background_color` and `theme_color` aligned to `#07090d`.
