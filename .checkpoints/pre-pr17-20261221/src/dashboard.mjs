export const page = String.raw`<!doctype html>
<html lang="en" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="color-scheme" content="light dark">
<title>GemRadar AI · Discover. Research. Verify. · Multi-Chain Intelligence</title>
<meta name="description" content="GemRadar AI delivers autonomous multi-chain token discovery, security verification, and evidence-backed risk research across Solana, BNB Chain, and Ethereum.">
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#07090d">
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#f4f6f9">
<meta property="og:type" content="website">
<meta property="og:site_name" content="GemRadar AI">
<meta property="og:title" content="GemRadar AI — Discover. Research. Verify.">
<meta property="og:description" content="AI-powered multi-chain token intelligence and security verification across Solana, BNB Chain, and Ethereum.">
<meta property="og:url" content="https://gemradar-ai.vercel.app/">
<meta property="og:image" content="https://gemradar-ai.vercel.app/og-image.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@GemRadar_AI">
<meta name="twitter:title" content="GemRadar AI — Discover. Research. Verify.">
<meta name="twitter:description" content="Autonomous multi-chain token intelligence for Solana, BNB Chain, and Ethereum.">
<meta name="twitter:image" content="https://gemradar-ai.vercel.app/og-image.png">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">
<link rel="shortcut icon" href="/favicon.ico">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&family=Noto+Sans+Arabic:wght@400;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet">
<script src="https://telegram.org/js/telegram-web-app.js"></script>
<style>
:root{
  color-scheme:light;
  --font-display:"Manrope","Plus Jakarta Sans",-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;
  --font-sans:"Manrope","Noto Sans Devanagari","Noto Sans Arabic",-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;
  --font-mono:"JetBrains Mono",ui-monospace,"SF Mono",Menlo,Consolas,monospace;
  --bg:#f4f6f9;
  --surface:#ffffff;
  --surface-low:#eef1f5;
  --surface-2:#f6f8fb;
  --surface-high:#e8edf4;
  --edge:#e1e6ed;
  --edge-strong:#cfd6e0;
  --text:#0d1420;
  --muted:#4a5566;
  --faint:#7a8596;
  --accent:#0ea47a;
  --accent-hover:#0b8e69;
  --accent-ink:#ffffff;
  --accent-soft:rgba(14,164,122,0.10);
  --accent-soft-ink:#097355;
  --positive:#0f9d63;
  --positive-bg:rgba(15,157,99,0.10);
  --positive-ink:#086640;
  --warning:#b7791f;
  --warning-bg:rgba(183,121,31,0.11);
  --warning-ink:#784c0e;
  --danger:#d93448;
  --danger-bg:rgba(217,52,72,0.09);
  --danger-ink:#991b2b;
  --info:#2f6fdb;
  --info-bg:rgba(47,111,219,0.09);
  --info-ink:#1e4a96;
  --radius:14px;
  --radius-sm:9px;
  --shadow:0 4px 18px rgba(15,25,40,0.06);
  font-family:var(--font-sans);
  font-size:14.5px;
  line-height:1.5;
  background:var(--bg);
  color:var(--text);
  -webkit-font-smoothing:antialiased;
}
@media(prefers-color-scheme:dark){
  :root:not([data-theme="light"]){
    color-scheme:dark;
    --bg:#07090d;
    --surface:#10151d;
    --surface-low:#0c1016;
    --surface-2:#151b25;
    --surface-high:#1c2432;
    --edge:#1f2733;
    --edge-strong:#2a3442;
    --text:#e8edf4;
    --muted:#a3aebd;
    --faint:#6b7686;
    --accent:#3ee6b0;
    --accent-hover:#2fd38a;
    --accent-ink:#04140e;
    --accent-soft:rgba(62,230,176,0.12);
    --accent-soft-ink:#3ee6b0;
    --positive:#2fd38a;
    --positive-bg:rgba(47,211,138,0.12);
    --positive-ink:#3ee6b0;
    --warning:#f5b942;
    --warning-bg:rgba(245,185,66,0.13);
    --warning-ink:#fcd379;
    --danger:#ff5c6c;
    --danger-bg:rgba(255,92,108,0.12);
    --danger-ink:#ff99a3;
    --info:#6aa7ff;
    --info-bg:rgba(106,167,255,0.12);
    --info-ink:#9ec5ff;
    --shadow:0 10px 40px rgba(0,0,0,0.45);
  }
}
:root[data-theme="dark"]{
  color-scheme:dark;
  --bg:#07090d;
  --surface:#10151d;
  --surface-low:#0c1016;
  --surface-2:#151b25;
  --surface-high:#1c2432;
  --edge:#1f2733;
  --edge-strong:#2a3442;
  --text:#e8edf4;
  --muted:#a3aebd;
  --faint:#6b7686;
  --accent:#3ee6b0;
  --accent-hover:#2fd38a;
  --accent-ink:#04140e;
  --accent-soft:rgba(62,230,176,0.12);
  --accent-soft-ink:#3ee6b0;
  --positive:#2fd38a;
  --positive-bg:rgba(47,211,138,0.12);
  --positive-ink:#3ee6b0;
  --warning:#f5b942;
  --warning-bg:rgba(245,185,66,0.13);
  --warning-ink:#fcd379;
  --danger:#ff5c6c;
  --danger-bg:rgba(255,92,108,0.12);
  --danger-ink:#ff99a3;
  --info:#6aa7ff;
  --info-bg:rgba(106,167,255,0.12);
  --info-ink:#9ec5ff;
  --shadow:0 10px 40px rgba(0,0,0,0.45);
}
*{box-sizing:border-box}
html,body{margin:0;padding:0;max-width:100%;overflow-x:hidden;background:var(--bg);color:var(--text);min-height:100vh;min-height:100dvh;scrollbar-width:thin}
h1,h2,h3,h4,p{margin:0}
h1,h2,h3{font-family:var(--font-display);letter-spacing:-0.02em}
h1{font-size:20px;font-weight:700}
h2{font-size:20px;font-weight:700}
h3{font-size:16px;font-weight:600}
small,.muted{color:var(--muted)}
a{color:var(--accent)}
button,input,select{font:inherit}
button,a.action,select,summary{min-height:44px}
button,a.action{display:inline-flex;align-items:center;justify-content:center;gap:6px;border:1px solid var(--edge);border-radius:8px;background:var(--surface);color:var(--text);padding:8px 12px;text-decoration:none;cursor:pointer;font-weight:500;font-size:13px;white-space:nowrap;transition:background-color .14s ease,border-color .14s ease}
button:hover,a.action:hover{background:var(--surface-2);border-color:var(--edge-strong)}
button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible,summary:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
button[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:var(--accent-ink);font-weight:600}
input,select{width:100%;background:var(--surface);border:1px solid var(--edge);border-radius:8px;padding:9px 12px;color:var(--text)}
select{width:auto;min-width:132px}
[hidden]{display:none!important}

/* AppShell Layout — aligned with recovered Netlify published shell */
.app-shell{display:grid;grid-template-columns:236px minmax(0,1fr);min-height:100vh;min-height:100dvh;background:var(--bg)}
.sidebar{position:sticky;top:0;height:100vh;height:100dvh;background:var(--surface-low);border-right:1px solid var(--edge);display:flex;flex-direction:column;justify-content:space-between;padding:20px 14px;z-index:30;overflow-y:auto}
.brand-row{display:flex;align-items:center;gap:10px;padding:4px 8px 14px;border-bottom:1px solid var(--edge);margin-bottom:14px}
.brand-mark{width:34px;height:34px;border-radius:10px;background:#07090d;border:1px solid var(--edge-strong);color:#e8edf4;display:grid;place-items:center;flex:none;overflow:hidden}
.brand-mark img{width:100%;height:100%;object-fit:cover;display:block}
.brand-kicker{display:block;font-family:var(--font-mono);font-size:10px;font-weight:600;letter-spacing:0.06em;text-transform:uppercase;color:var(--accent)}
.nav-rail{display:grid;gap:4px}
.nav-item{justify-content:flex-start;width:100%;border-color:transparent;border-radius:10px;background:transparent;text-align:left;padding:9px 12px;min-height:42px;color:var(--muted);font-weight:600}
.nav-item:hover{background:var(--surface);color:var(--text);border-color:transparent}
.nav-item[aria-current="page"]{background:var(--accent-soft);color:var(--accent);border-color:transparent;font-weight:700}
.nav-icon{width:16px;height:16px;flex:none;opacity:.88}
.heartbeat-box{margin-top:16px;padding:12px;border:1px solid var(--edge);border-radius:12px;background:var(--surface);display:grid;gap:8px}
.hb-title{font-family:var(--font-mono);font-size:10.5px;font-weight:600;letter-spacing:0.06em;text-transform:uppercase;color:var(--muted)}
.hb-row{display:flex;align-items:center;justify-content:space-between;font-size:12px}
.hb-dot{display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:6px;background:var(--warning)}
.hb-dot[data-state="observed"]{background:var(--positive)}
.hb-dot[data-state="degraded"],.hb-dot[data-state="stale"]{background:var(--warning)}
.hb-dot[data-state="pending"]{background:var(--faint)}

.workspace-col{min-width:0;display:flex;flex-direction:column}
.topbar{position:sticky;top:0;z-index:25;background:color-mix(in srgb,var(--bg) 88%,transparent);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border-bottom:1px solid var(--edge);padding:10px 20px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.topbar-left{display:flex;align-items:center;gap:10px;flex:1 1 260px;min-width:0}
.topbar-brand{display:flex;align-items:center;gap:8px;min-width:0;flex:0 0 auto}
.topbar-logo{width:28px;height:28px;border-radius:8px;background:#07090d;border:1px solid var(--edge);flex:none;display:block}
.topbar-search{position:relative;flex:1 1 200px;max-width:320px;min-width:0}
.topbar-search input{min-height:42px;padding:8px 12px 8px 34px;border-radius:11px;background:var(--surface);border-color:var(--edge);font-size:13.5px;margin:0}
.search-icon{position:absolute;left:10px;top:50%;transform:translateY(-50%);width:15px;height:15px;color:var(--faint);pointer-events:none}
.topbar-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.topbar-actions button,.topbar-actions a.action,.topbar-actions select{min-height:38px;padding:6px 11px;font-size:12.5px;border-radius:10px}
.social-strip{display:inline-flex;align-items:center;gap:4px;flex-wrap:nowrap}
.social-link{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:36px;min-width:36px;padding:0 8px;border:1px solid var(--edge);border-radius:9px;background:var(--surface);color:var(--muted);text-decoration:none;font-size:12px;font-weight:600;white-space:nowrap;transition:background-color .14s ease,border-color .14s ease,color .14s ease}
.social-link:hover{background:var(--surface-2);border-color:var(--edge-strong);color:var(--text)}
.social-link svg{width:14px;height:14px;flex:none}
.wallet-btn{background:var(--surface-2);border-color:var(--edge-strong);font-family:var(--font-mono);font-size:11px!important}
.wallet-btn[data-connected="true"]{background:var(--positive-bg);color:var(--positive-ink);border-color:transparent}
.menu-btn{display:none}
.miniapp-line{display:block;font-family:var(--font-mono);font-size:10px;color:var(--faint);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:240px}

.main-stage{flex:1;width:100%;max-width:1360px;margin:0 auto;padding:22px 24px 60px;display:grid;gap:14px;align-content:start}
.main-split{display:grid;grid-template-columns:minmax(0,1fr);gap:16px;align-items:start}
.main-split[data-inspector="open"]{grid-template-columns:minmax(0,1fr) 380px}
.content-pane{min-width:0;display:grid;gap:12px;align-content:start}

/* Brand Hero Banner */
.hero-banner{position:relative;overflow:hidden;border:1px solid var(--edge);border-radius:14px;background:radial-gradient(circle at 82% 50%,#141c28 0%,#0c1016 55%,#07090d 100%);color:#e8edf4;padding:22px 26px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:20px;align-items:center}
.hero-banner::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(110deg,rgba(62,230,176,0.06) 0%,transparent 40%,transparent 100%)}
.hero-copy{position:relative;z-index:1;display:grid;gap:8px;min-width:0}
.hero-kicker{font-family:var(--font-mono);font-size:11px;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;color:#3ee6b0}
.hero-copy h2{font-family:var(--font-display);font-size:clamp(22px,2.4vw,30px);font-weight:800;letter-spacing:-0.03em;color:#ffffff;line-height:1.15;text-wrap:balance}
.hero-copy p{color:#a3aebd;font-size:13.5px;max-width:64ch;line-height:1.55}
.hero-meta{font-family:var(--font-mono);font-size:11px;color:#6b7686;letter-spacing:0.02em}
.hero-ctas{display:flex;gap:8px;flex-wrap:wrap;margin-top:4px}
.hero-btn-primary{background:#3ee6b0!important;color:#04140e!important;border-color:#3ee6b0!important;font-weight:700!important;border-radius:11px!important}
.hero-btn-primary:hover{background:#2fd38a!important}
.hero-btn-secondary{background:rgba(255,255,255,0.06)!important;color:#e8edf4!important;border-color:rgba(255,255,255,0.16)!important;border-radius:11px!important}
.hero-btn-secondary:hover{background:rgba(255,255,255,0.12)!important}
.hero-art{position:relative;z-index:1;width:124px;height:124px;border-radius:18px;border:1px solid rgba(255,255,255,0.1);background:#07090d;overflow:hidden;flex:none;display:grid;place-items:center}
.hero-art img{width:100%;height:100%;object-fit:cover;display:block}
.hero-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.hero-bar p{color:var(--muted);font-size:13px;margin-top:2px}

/* Token & Brand Kit views */
.token-hero{border:1px solid #232833;border-radius:14px;background:radial-gradient(circle at 80% 45%,#1A212E 0%,#0C0F14 55%,#07080B 100%);color:#F1F5F9;padding:24px;display:grid;grid-template-columns:auto minmax(0,1fr);gap:22px;align-items:center;grid-column:1/-1}
.token-art-box{display:grid;gap:8px;justify-items:center}
.token-art-img{width:148px;height:148px;border-radius:20px;border:1px solid rgba(255,255,255,0.14);background:#0A0B0E;object-fit:cover;display:block}
.token-art-img[data-crop="circle"]{border-radius:50%}
.token-switch{display:flex;gap:4px}
.token-switch button{min-height:30px!important;padding:3px 9px!important;font-size:11px!important;background:rgba(255,255,255,0.06)!important;color:#CBD5E1!important;border-color:rgba(255,255,255,0.16)!important}
.token-switch button[aria-pressed="true"]{background:#10B981!important;color:#052E16!important;border-color:#10B981!important;font-weight:700!important}
.token-status-line{font-family:var(--font-mono);font-size:11px;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;color:#FBBF24}
.token-status-line[data-live="true"]{color:#34D399}
.token-hero h2{font-family:"Plus Jakarta Sans",var(--font-display);font-size:28px;color:#FFFFFF;letter-spacing:-0.03em}
.token-hero p{color:#B8C2D0;font-size:13px;max-width:65ch}
.token-buy-disabled{background:rgba(255,255,255,0.08)!important;color:#94A3B8!important;border-color:rgba(255,255,255,0.14)!important;cursor:not-allowed!important;opacity:.78}
.full-span{grid-column:1/-1}
.data-kv{display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:10px}
.brand-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;grid-column:1/-1}
.brand-card{border:1px solid var(--edge);background:var(--surface);border-radius:12px;padding:12px;display:grid;gap:10px;align-content:start}
.brand-preview{height:152px;border-radius:9px;border:1px solid var(--edge);background:#0A0B0E;display:grid;place-items:center;overflow:hidden;padding:10px}
.brand-preview[data-bg="light"]{background:#F8F9FB}
.brand-preview[data-bg="checker"]{background-color:#262932;background-image:linear-gradient(45deg,#1A1D24 25%,transparent 25%),linear-gradient(-45deg,#1A1D24 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#1A1D24 75%),linear-gradient(-45deg,transparent 75%,#1A1D24 75%);background-size:18px 18px;background-position:0 0,0 9px,9px -9px,-9px 0}
.brand-preview img{max-width:100%;max-height:100%;object-fit:contain;display:block}
.brand-preview img[data-circle="true"]{border-radius:50%;width:120px;height:120px;object-fit:cover;border:1px solid rgba(255,255,255,0.18)}
.swatch-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px}
.swatch{border:1px solid var(--edge);border-radius:8px;overflow:hidden;background:var(--surface-low)}
.swatch-chip{height:44px;width:100%}
.swatch-info{padding:6px 8px;font-family:var(--font-mono);font-size:11px;display:grid;gap:1px}
.brand-loading{display:flex;align-items:center;gap:10px;padding:14px;border:1px solid var(--edge);border-radius:10px;background:var(--surface);grid-column:1/-1}
.brand-loading img{width:28px;height:28px;border-radius:7px;background:#0A0B0E}
.site-footer{display:grid;gap:10px;border-top:1px solid var(--edge);padding-top:14px;margin-top:8px;color:var(--muted);font-size:12px}
.footer-top{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.footer-links{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.footer-links a{display:inline-flex;align-items:center;gap:5px;color:var(--text);text-decoration:none;font-size:12px;padding:4px 8px;border:1px solid var(--edge);border-radius:7px;background:var(--surface)}
.footer-links a:hover{background:var(--surface-2)}

/* Inspector Drawer */
.inspector-pane{position:sticky;top:70px;max-height:calc(100vh - 86px);max-height:calc(100dvh - 86px);overflow-y:auto;border:1px solid var(--edge);background:var(--surface);border-radius:12px;padding:16px;display:grid;gap:12px;box-shadow:var(--shadow)}
.inspector-backdrop{display:none}
.dossier-head{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;border-bottom:1px solid var(--edge);padding-bottom:10px}
.pill-badge{display:inline-flex;align-items:center;gap:5px;border:1px solid var(--edge);border-radius:6px;padding:3px 8px;font-family:var(--font-mono);font-size:11px;font-weight:600;background:var(--surface-2);color:var(--text)}
.pill-badge[data-tone="ok"]{background:var(--positive-bg);color:var(--positive-ink);border-color:transparent}
.pill-badge[data-tone="warn"]{background:var(--warning-bg);color:var(--warning-ink);border-color:transparent}
.pill-badge[data-tone="bad"]{background:var(--danger-bg);color:var(--danger-ink);border-color:transparent}
.pill-badge[data-tone="info"]{background:var(--info-bg);color:var(--info-ink);border-color:transparent}

/* Telemetry */
.stats,.metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.stat,article,.panel{border:1px solid var(--edge);background:var(--surface);border-radius:14px;padding:14px 16px;min-width:0}
.stat small,.metric small{display:block;font-size:11.5px;font-weight:600;color:var(--muted)}
.stat strong,.metric strong{display:block;font-family:var(--font-mono);font-size:20px;font-variant-numeric:tabular-nums;overflow-wrap:anywhere;margin-top:2px}
.metric{padding:10px 12px;border:1px solid var(--edge);border-radius:10px;background:var(--surface-2)}
.metric strong{font-family:var(--font-mono);font-size:14px}

.toolbar{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.toolbar label{font-size:12px;color:var(--muted);font-weight:600}
nav.legacy-tabs{display:none}
#advanced-nav{margin:4px 0}
#advanced-nav .actions{margin-top:6px;display:flex;gap:6px;flex-wrap:wrap}
#advanced-nav summary{font-size:13px;padding:4px 0;cursor:pointer;color:var(--accent);font-weight:600}

/* Analytical Table */
.table-wrap{width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid var(--edge);border-radius:10px;background:var(--surface)}
table.intel-table{width:100%;border-collapse:collapse;font-size:13px;min-width:740px}
table.intel-table th{position:sticky;top:0;background:var(--surface-2);color:var(--muted);font-family:var(--font-mono);font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;text-align:left;padding:10px 12px;border-bottom:1px solid var(--edge);white-space:nowrap}
table.intel-table td{padding:10px 12px;border-bottom:1px solid var(--edge);vertical-align:middle}
table.intel-table tr:last-child td{border-bottom:0}
table.intel-table tr:hover td{background:var(--surface-low)}
table.intel-table th.num,table.intel-table td.num{text-align:right;font-family:var(--font-mono);font-variant-numeric:tabular-nums}
.sticky-col{position:sticky;left:0;background:var(--surface);z-index:2;border-right:1px solid var(--edge)}
table.intel-table th.sticky-col{background:var(--surface-2);z-index:3}
.table-spark{width:88px;height:28px;display:block;margin-left:auto;color:var(--positive)}

/* Token & Ranking Cards */
.cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.cards>*{content-visibility:auto;contain-intrinsic-size:auto 240px}
body[data-ranking="true"] .cards>*{content-visibility:visible}
table.intel-table td:last-child{position:sticky;inset-inline-end:0;z-index:3;background:var(--surface)}
table.intel-table .sticky-col{max-width:clamp(105px,32vw,230px);overflow-wrap:anywhere}
.titleline,.actions,.range{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.mint{font-family:var(--font-mono);font-size:12px;color:var(--muted);overflow-wrap:anywhere;margin:4px 0}
.risk{font-size:12px;color:var(--warning);border:1px solid var(--edge-strong);background:var(--surface-2);border-radius:6px;padding:3px 8px;font-weight:600}
.price{font-family:var(--font-mono);font-size:22px;font-weight:700;font-variant-numeric:tabular-nums;margin:6px 0 2px;letter-spacing:-0.02em}
.spark{width:100%;height:64px;display:block;color:var(--positive)}
.actions{justify-content:flex-start;margin-top:8px}
.actions>*{flex:1 1 110px;font-size:12px}
.detail{border-top:1px solid var(--edge);margin-top:10px;padding-top:10px;overflow-wrap:anywhere}
.detail p{font-size:13px;margin:4px 0}
summary{cursor:pointer;color:var(--accent);padding:8px 0;font-weight:600;display:flex;align-items:center}
.range{align-items:flex-start}
.range>div{min-width:0;flex:1;overflow-wrap:anywhere}
.bar{height:7px;background:var(--surface-2);border-radius:6px;overflow:hidden;margin:5px 0;border:1px solid var(--edge);position:relative}
.bar>span{display:block;height:100%;background:var(--accent)}
.bar-tick{position:absolute;top:0;bottom:0;width:2px;background:var(--warning);opacity:.85}
.notice{padding:11px 14px;border:1px solid var(--edge);background:var(--surface-2);border-radius:10px;margin:4px 0;color:var(--muted);font-size:13px}
.notice[data-tone="warn"]{background:var(--warning-bg);color:var(--warning-ink);border-color:transparent}
.notice[data-tone="bad"]{background:var(--danger-bg);color:var(--danger-ink);border-color:transparent}
.positive{color:var(--positive);font-weight:600}
.warn{color:var(--warning);font-weight:600}
.tokenhead{display:flex;align-items:center;gap:10px;flex:1;min-width:0}
.avatar{display:grid;place-items:center;width:36px;height:36px;flex:none;border:1px solid var(--edge);border-radius:8px;color:var(--accent);font-family:var(--font-display);font-weight:700;background:var(--surface-2)}
.missing{color:var(--warning);font-size:13px;margin:6px 0}

/* Top10 Rank Shell */
.rank-shell{display:grid;gap:12px}
.rank-overview{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.rank-kpi{background:var(--surface-2);border:1px solid var(--edge);border-radius:10px;padding:12px;min-width:0}
.rank-kpi strong{display:block;font-family:var(--font-display);font-size:22px;font-variant-numeric:tabular-nums}
.rank-filters{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.rank-filters.chain-picker{display:inline-grid;grid-template-columns:repeat(4,minmax(0,1fr));max-width:460px;background:var(--surface-2);padding:4px;border-radius:10px;border:1px solid var(--edge)}
.rank-filters.chain-picker button{min-height:36px;border:0;background:transparent;padding:6px 10px;font-size:12px}
.rank-filters.chain-picker button[aria-pressed="true"]{background:var(--accent);color:var(--accent-ink)}
.rank-filters button{font-size:12px;padding:8px 6px;min-width:0;white-space:normal}
.rank-card{display:flex;flex-direction:column;gap:9px;padding:15px;min-width:0;overflow-wrap:anywhere}
.rank-title{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.rank-title>div{flex:1;min-width:0}
.rank-title h3{font-size:17px;overflow-wrap:anywhere}
.rank-num{font-family:var(--font-mono);font-weight:700;font-variant-numeric:tabular-nums;color:var(--accent);background:var(--surface-2);border:1px solid var(--edge);border-radius:8px;min-width:42px;text-align:center;padding:7px}
.rank-score{font-family:var(--font-mono);font-size:21px;font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums;flex:0 0 auto}
.rank-score small{font-size:12px;color:var(--muted)}
.rank-card .price{display:block;font-size:22px;margin:0;overflow-wrap:anywhere}
.rank-market{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;border-top:1px solid var(--edge);border-bottom:1px solid var(--edge);padding:10px 0}
.rank-risk{color:var(--warning);font-size:12px;line-height:1.4;font-weight:600}
.rank-why{background:var(--surface-2);border:1px solid var(--edge);border-radius:10px;padding:11px;display:grid;gap:4px;overflow-wrap:anywhere}
.rank-why p{font-size:13px;overflow-wrap:anywhere}
.rank-evidence{display:grid;gap:10px}
.rank-social{display:flex;gap:6px;flex-wrap:wrap}
.rank-social>*{flex:1 1 90px}
.rank-social .absent{border:1px dashed var(--edge);border-radius:8px;padding:8px;text-align:center;color:var(--muted);font-size:12px}
.rank-card details{border-top:1px solid var(--edge);padding-top:4px}
.rank-card details p{font-size:13px;margin:4px 0}
.rank-meta{font-size:12px;color:var(--muted);line-height:1.45}
.rank-contract{display:flex;gap:8px;align-items:center}
.rank-contract .mint{flex:1;min-width:0}
.rank-contract button{flex:none;font-size:12px;padding:7px 10px}
.rank-history-row{display:grid;gap:6px;min-width:0;overflow-wrap:anywhere;background:var(--surface-2);border:1px solid var(--edge);border-radius:10px;padding:12px}
.rank-history-row h3{font-size:14px;line-height:1.3}
.rank-history-row p,.rank-history-row small{font-size:12px;line-height:1.4;overflow-wrap:anywhere}
.rank-toplabel{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.rank-summary{display:grid;gap:4px;min-width:0;overflow-wrap:anywhere}
.v5-coverage{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:4px 0}
.v5-chain{display:flex;flex-direction:column;gap:4px;min-width:0;border:1px solid var(--edge);border-radius:10px;background:var(--surface-2);padding:10px;overflow-wrap:anywhere;text-align:left;white-space:normal;align-items:flex-start}
.v5-chain strong{font-family:var(--font-display);font-size:14px}
.v5-chain small{font-size:11px;white-space:normal}
.v5-chain[data-state="observed"] .v5-state{color:var(--positive);font-weight:600}
.v5-chain:not([data-state="observed"]) .v5-state{color:var(--warning);font-weight:600}
.v5-help{display:flex;gap:8px;flex-wrap:wrap;margin:4px 0}
.v5-help button{flex:1 1 130px;font-size:13px}
.v5-ledger{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.v5-ledger>div{min-width:0;padding:8px;background:var(--surface-2);border:1px solid var(--edge);border-radius:8px}
.v5-ledger small{display:block}
.matrix-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:8px}
.matrix-card{border:1px solid var(--edge);background:var(--surface-2);border-radius:10px;padding:12px;display:grid;gap:4px;min-width:0;overflow-wrap:anywhere}
.matrix-head{display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap}
.matrix-state{font-family:var(--font-mono);font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em}
.matrix-state[data-ok="true"]{color:var(--positive)}
.matrix-state[data-ok="false"]{color:var(--warning)}

/* Loading Skeletons */
.skeleton-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;grid-column:1/-1}
.skel-card{border:1px solid var(--edge);background:var(--surface);border-radius:12px;padding:16px;display:grid;gap:10px}
.skel-line{height:14px;border-radius:6px;background:var(--surface-2);animation:pulse 1.5s ease-in-out infinite}
@keyframes pulse{0%,100%{opacity:.55}50%{opacity:1}}

/* Responsive Visibility Flags */
body[data-ranking="true"] #network-toolbar,body[data-ranking="true"] #filter-toolbar,body[data-ranking="true"] #fresh,body[data-ranking="true"] #stats,body[data-ranking="true"] .hero-bar{display:none}
#bottom{display:none}
.more-sheet{display:none}
footer{color:var(--muted);font-size:12px;margin-top:16px;padding-top:14px;border-top:1px solid var(--edge)}

/* Tablet & Laptop Breakpoints */
@media(max-width:1279px){
  .main-split[data-inspector="open"]{grid-template-columns:minmax(0,1fr)}
  .inspector-pane{position:fixed;top:0;right:0;bottom:0;width:min(380px,94vw);max-height:100vh;max-height:100dvh;border-radius:12px 0 0 12px;z-index:50;margin:0}
  .inspector-backdrop{display:block;position:fixed;inset:0;background:rgba(9,11,18,0.55);z-index:45}
}
@media(max-width:1023px){
  .app-shell{grid-template-columns:minmax(0,1fr)}
  .sidebar{display:none;position:fixed;left:0;top:0;bottom:0;width:260px;z-index:60}
  body[data-drawer="open"] .sidebar{display:flex}
  body[data-drawer="open"] .drawer-backdrop{display:block}
  .menu-btn{display:inline-flex}
  .stats,.metrics{grid-template-columns:repeat(2,minmax(0,1fr))}
}
.drawer-backdrop{display:none;position:fixed;inset:0;background:rgba(9,11,18,0.52);z-index:55}

/* Desktop topbar refinement: sidebar already shows brand logo & title */
@media(min-width:1024px){
  .topbar-brand{display:none}
  .topbar-search{min-width:240px;max-width:420px;flex:1 1 280px}
  #lang{display:none}
}

/* Mobile Breakpoints */
@media(max-width:767px){
  .topbar{position:relative;padding:8px 12px;gap:8px}
  .topbar-left{flex:1 1 100%;flex-wrap:wrap;gap:8px}
  .topbar-brand{flex:1 1 auto;min-width:0}
  .topbar-brand .miniapp-line{display:none}
  .topbar-search{flex:1 1 100%;max-width:none;order:3}
  .topbar-actions{flex:1 1 100%;justify-content:flex-start;gap:6px;flex-wrap:wrap}
  .topbar-actions #lang{display:none}
  .social-link span.sl-text{display:none}
  .social-link{min-width:36px;padding:0 8px}
  .main-stage{padding:12px 12px 92px}
  .cards,.matrix-grid,.skeleton-grid{grid-template-columns:1fr}
  .rank-filters{grid-template-columns:repeat(2,minmax(0,1fr))}
  .rank-filters.chain-picker{display:grid;max-width:none}
  #bottom{position:fixed;bottom:0;left:0;right:0;display:flex;justify-content:space-around;background:color-mix(in srgb,var(--surface) 94%,transparent);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-top:1px solid var(--edge);padding:6px 8px max(6px,env(safe-area-inset-bottom));z-index:40}
  #bottom button{border:0;background:transparent;font-size:11.5px;font-weight:700;color:var(--faint);padding:6px 4px;flex:1 1 0;min-width:0;min-height:48px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border-radius:11px}
  #bottom button[aria-pressed=true]{background:var(--accent-soft);color:var(--accent);font-weight:700}
  .more-sheet{display:grid;position:fixed;left:10px;right:10px;bottom:68px;background:var(--surface);border:1px solid var(--edge);border-radius:14px;padding:12px;gap:8px;z-index:45;box-shadow:0 12px 32px rgba(0,0,0,0.45)}
}
@media(max-width:480px){
  .topbar{gap:8px;padding:8px 10px}
  .topbar-actions{flex-wrap:wrap;gap:6px}
  .hero-banner{grid-template-columns:1fr;padding:14px;gap:12px}
  .hero-art{display:none}
  .token-hero{grid-template-columns:1fr;justify-items:center;text-align:center;padding:16px}
  .token-hero .hero-ctas{justify-content:center}
  .rank-overview{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
  .rank-kpi{padding:8px;min-width:0}
  .rank-kpi strong{font-size:16px}
  .rank-kpi small{font-size:11px;word-break:break-word}
  .rank-shell,.rank-card,article{padding:10px;gap:8px;min-width:0;max-width:100%}
  .rank-title{grid-template-columns:auto minmax(0,1fr) auto;gap:8px}
  .rank-num{width:34px;height:34px;font-size:13px}
  .rank-score{font-size:20px}
  .rank-contract{flex-wrap:wrap}
  .rank-history-row{padding:10px}
  .v5-coverage{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
  .v5-chain{padding:6px;min-width:0}
  .v5-chain small{font-size:10px;word-break:break-word}
  .ichart{padding:8px}
  .ichart-tooltip{font-size:10px}
}
@media(max-width:360px){
  .topbar{padding:6px 8px}
  .topbar-actions button,.topbar-actions a.action,.topbar-actions select{padding:5px 8px;font-size:11px;min-width:0}
  .main-stage{padding:10px 8px 92px}
  .rank-filters{grid-template-columns:1fr}
  .stats,.metrics,.rank-market,.v5-ledger,.v5-coverage{grid-template-columns:1fr}
}
@media(max-height:460px) and (orientation:landscape){
  .sidebar{padding:8px}
  .topbar{position:static}
  #bottom{position:static;margin-top:12px;border-top:1px solid var(--edge)}
  .main-stage{padding:10px 14px 20px}
}
@media(pointer:coarse){
  button,a.action,select,summary{min-height:46px}
  .actions>*{min-height:46px;font-size:13px}
  #bottom button{min-height:48px;font-size:12px}
}
@media(prefers-reduced-motion:reduce){
  *{transition:none!important;animation:none!important;scroll-behavior:auto!important}
}

/* Interactive SVG Charts */
.ichart{position:relative;border:1px solid var(--edge);background:var(--surface-low);border-radius:10px;padding:10px;display:grid;gap:8px;min-width:0;max-width:100%;overflow:hidden}
.ichart-head{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}
.ichart-title{font-family:var(--font-mono);font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;color:var(--muted)}
.ichart-controls{display:flex;align-items:center;gap:4px;flex-wrap:wrap}
.ichart-btn{min-height:30px!important;padding:3px 7px!important;font-family:var(--font-mono);font-size:11px!important;border-radius:6px!important}
.ichart-canvas-wrap{position:relative;width:100%;min-height:132px;touch-action:pan-y;user-select:none;overflow:hidden}
.ichart-svg{width:100%;max-width:100%;height:auto;display:block;overflow:hidden}
.ichart-tooltip{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:6px 8px;border:1px solid var(--edge);border-radius:6px;background:var(--surface);font-family:var(--font-mono);font-size:11px;font-variant-numeric:tabular-nums}
.ichart-legend{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:11px;color:var(--muted)}
.ichart-empty{padding:14px 10px;border:1px dashed var(--edge);border-radius:8px;text-align:center;color:var(--muted);font-size:12px}

/* Mini App & RTL Overrides */
body[data-miniapp="true"] [data-external-tg="true"]{display:none!important}
html[dir="rtl"] .sidebar{border-right:0;border-left:1px solid var(--edge)}
html[dir="rtl"] .nav-item{text-align:right}
html[dir="rtl"] .topbar-search input{padding:8px 34px 8px 12px}
html[dir="rtl"] .search-icon{left:auto;right:10px}
html[dir="rtl"] table.intel-table th,html[dir="rtl"] table.intel-table td{text-align:right}
html[dir="rtl"] table.intel-table th.num,html[dir="rtl"] table.intel-table td.num{text-align:left}
html[dir="rtl"] .sticky-col{left:auto;right:0;border-right:0;border-left:1px solid var(--edge)}
@media(max-width:1279px){
  html[dir="rtl"] .inspector-pane{right:auto;left:0;border-radius:0 12px 12px 0}
}
@media(max-width:1023px){
  html[dir="rtl"] .sidebar{left:auto;right:0}
}
/* V9.4 Smart Refresh Bar, News Feed & Admin Announcement Panel */
.smart-refresh-bar{margin:12px 0;padding:12px 14px;border:1px solid var(--edge);border-radius:12px;background:var(--surface);display:flex;flex-direction:column;gap:10px}
.sr-top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px}
.sr-status{display:inline-flex;align-items:center;gap:8px;font-weight:700;font-size:13px;color:var(--text)}
.sr-dot{width:8px;height:8px;border-radius:50%;background:var(--positive);flex-shrink:0}
.sr-dot[data-tone="warn"]{background:var(--warning)}
.sr-dot[data-tone="muted"]{background:var(--muted)}
.sr-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:8px}
.sr-cell{padding:8px 10px;border:1px solid var(--edge);border-radius:8px;background:var(--bg);display:flex;flex-direction:column;gap:2px}
.sr-cell small{font-size:11px;color:var(--muted)}
.sr-cell strong{font-size:13px;font-family:var(--font-mono);font-variant-numeric:tabular-nums;color:var(--text)}
.sr-chains{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.sr-chain{padding:8px 10px;border:1px solid var(--edge);border-radius:8px;background:var(--bg);display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:12px}
.sr-chain[data-zero="true"]{border-color:var(--warning)}
.sr-chain strong{font-family:var(--font-mono);font-variant-numeric:tabular-nums}
.sr-note{font-size:11.5px;color:var(--muted);line-height:1.45}
.install-btn{background:var(--accent-soft)!important;color:var(--accent-soft-ink)!important;border-color:var(--accent)!important;font-weight:600!important}
.install-btn:hover{background:var(--accent)!important;color:var(--accent-ink)!important}
.pwa-banner{padding:9px 14px;border:1px solid var(--warning);border-radius:10px;background:var(--warning-bg);color:var(--warning-ink);font-size:12.5px;line-height:1.45;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.earn-roadmap-card{grid-column:1/-1;border:1px solid var(--edge-strong);background:linear-gradient(135deg,var(--surface) 0%,var(--surface-2) 100%);border-radius:12px;padding:16px;display:grid;gap:8px}
.attribution-note{display:block;color:var(--muted);font-size:11.5px;line-height:1.5;border-top:1px solid var(--edge);padding-top:8px}
.news-banner{margin:0 0 12px;padding:10px 14px;border:1px solid var(--accent);border-radius:12px;background:var(--surface);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px}
.news-banner[hidden]{display:none}
.news-banner-copy{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1}
.news-banner-copy strong{font-size:13px}
.news-banner-copy small{font-size:11.5px;color:var(--muted)}
.news-card,.admin-shell{grid-column:1/-1;background:var(--surface);border:1px solid var(--edge);border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:12px}
.news-badge{display:inline-flex;align-items:center;width:fit-content;padding:2px 8px;border-radius:6px;font-size:11px;font-weight:700;background:var(--accent);color:var(--accent-ink)}
.news-img{width:100%;max-height:280px;object-fit:cover;border-radius:8px;border:1px solid var(--edge)}
.admin-form{display:grid;gap:10px}
.admin-form label{display:flex;flex-direction:column;gap:4px;font-size:12px;font-weight:600;color:var(--text)}
.admin-form input,.admin-form textarea,.admin-form select{width:100%;box-sizing:border-box;padding:9px 11px;border-radius:8px;border:1px solid var(--edge);background:var(--bg);color:var(--text);font:inherit;font-size:13px}
.admin-form textarea{min-height:96px;resize:vertical}
.admin-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px}
.admin-preview{padding:12px;border:1px dashed var(--accent);border-radius:10px;background:var(--bg);white-space:pre-wrap;font-size:13px;line-height:1.5}
.admin-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px}
.admin-audit{max-height:220px;overflow:auto;border:1px solid var(--edge);border-radius:8px;padding:8px 10px;background:var(--bg);font-size:12px;font-family:var(--font-mono)}
.adv-diag{grid-column:1/-1;border:1px solid var(--edge);border-radius:12px;background:var(--surface);padding:10px 14px}
.adv-diag>summary{cursor:pointer;font-weight:700;font-size:13px;color:var(--text);list-style:none}
.adv-diag>summary::-webkit-details-marker{display:none}
.adv-diag-body{margin-top:12px;display:flex;flex-direction:column;gap:12px}
@media(max-width:480px){
  .sr-chains{grid-template-columns:1fr}
  .smart-refresh-bar{padding:10px}
  .news-card,.admin-shell{padding:12px}
  .sr-grid{grid-template-columns:1fr 1fr}
}
</style>
</head>
<body>
<div class="drawer-backdrop" id="drawer-backdrop"></div>
<div class="inspector-backdrop" id="inspector-backdrop" hidden></div>
<div class="app-shell">
  <aside class="sidebar" id="sidebar" aria-label="Primary navigation">
    <div>
      <div class="brand-row">
        <div class="brand-mark" aria-hidden="true">
          <img src="/brand/GemRadarAI-PumpFun-Token.webp" alt="" width="36" height="36" onerror="this.src='/favicon.svg'">
        </div>
        <div>
          <span class="brand-kicker">PAWANSATOSHI · V9 · READ-ONLY</span>
          <strong>GemRadar AI</strong>
        </div>
      </div>
      <nav class="nav-rail" id="rail-nav" aria-label="Workspace sections"></nav>
    </div>
    <div class="heartbeat-box" id="heartbeat-box">
      <div class="hb-title">Live Chain Heartbeat</div>
      <div id="hb-rows"></div>
      <small id="hb-next" class="muted">Next check pending</small>
      <a class="action" data-external-tg="true" href="https://t.me/GemRadarPawanBot" target="_blank" rel="noopener noreferrer">Open Telegram AI Bot</a>
    </div>
  </aside>

  <div class="workspace-col">
    <header class="topbar">
      <div class="topbar-left">
        <button id="menu-toggle" class="menu-btn" type="button" aria-label="Open navigation menu">☰ Menu</button>
        <div class="topbar-brand">
          <img class="topbar-logo" src="/brand/GemRadarAI-PumpFun-Token.webp" alt="GemRadar AI logo" width="28" height="28" onerror="this.src='/favicon.svg'">
          <div>
            <h1>GemRadar AI</h1>
            <small id="miniapp-note" class="miniapp-line">Standalone web session · read-only research</small>
          </div>
        </div>
        <div class="topbar-search">
          <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
          </svg>
          <input id="search" placeholder="Search name or contract address" aria-label="Search token name or contract">
        </div>
      </div>
      <div class="topbar-actions">
        <nav class="social-strip" aria-label="Official GemRadar AI links">
          <a class="social-link" href="https://x.com/GemRadar_AI" target="_blank" rel="noopener noreferrer" aria-label="Follow GemRadar AI on X (@GemRadar_AI)" title="X (@GemRadar_AI)">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
            <span class="sl-text">X</span>
          </a>
          <a class="social-link" data-external-tg="true" href="https://t.me/GemRadarPawanBot" target="_blank" rel="noopener noreferrer" aria-label="Open GemRadar Telegram AI Bot (@GemRadarPawanBot)" title="Telegram AI Bot (@GemRadarPawanBot)">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>
            <span class="sl-text">AI Bot</span>
          </a>
          <a class="social-link" href="https://github.com/pawansatoshi/GemRadar-AI" target="_blank" rel="noopener noreferrer" aria-label="View GemRadar AI on GitHub" title="GitHub (pawansatoshi/GemRadar-AI)">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>
            <span class="sl-text">GitHub</span>
          </a>
          <a class="social-link" href="mailto:gemradarai.support@gmail.com" aria-label="Email GemRadar AI support" title="Support: gemradarai.support@gmail.com">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
            <span class="sl-text">Support</span>
          </a>
        </nav>
        <button id="pwa-install" class="install-btn" type="button" hidden aria-label="Install GemRadar AI app">Install App</button>
        <button id="wallet-btn" class="wallet-btn" type="button" aria-label="Connect read-only Solana wallet (Phantom or Solflare)">Connect Wallet</button>
        <button id="theme" type="button" aria-label="Cycle color theme">Auto</button>
        <button id="lang" type="button" aria-label="Cycle language">हिन्दी</button>
        <select id="lang-select" aria-label="Select interface language">
          <option value="en">English</option>
          <option value="hi">हिन्दी</option>
          <option value="es">Español</option>
          <option value="pt">Português</option>
          <option value="ar">العربية (RTL)</option>
          <option value="tr">Türkçe</option>
          <option value="id">Indonesia</option>
        </select>
        <button id="refresh" type="button" aria-label="Refresh research">↻ Refresh</button>
        <button id="help" type="button" aria-label="Open beginner guide">How to use</button>
      </div>
    </header>

    <main class="main-stage">
      <section class="hero-banner" aria-label="GemRadar AI overview">
        <div class="hero-copy">
          <span class="hero-kicker">AI-Powered Multi-Chain Intelligence</span>
          <h2 id="headline">Discover. Research. Verify.</h2>
          <p id="intro">Read-only intelligence for newly launched tokens across Solana, BNB Chain, and Ethereum. Sampled coverage; no trading.</p>
          <span class="hero-meta">Solana · BNB Chain · Ethereum · Zero-LLM autonomous risk firewall</span>
          <div class="hero-ctas">
            <button id="hero-explore" class="hero-btn-primary" type="button">Explore Intelligence</button>
            <button id="hero-token" class="hero-btn-secondary" type="button">Discover $GRADAR</button>
          </div>
        </div>
        <div class="hero-art" aria-hidden="true">
          <img src="/brand/GemRadarAI-Master-Logo.webp" alt="GemRadar AI emblem" width="132" height="132" onerror="this.src='/brand/GemRadarAI-Master-Logo.png'">
        </div>
      </section>
      <div id="stats" class="stats"></div>
      <section id="smart-refresh" class="smart-refresh-bar" aria-label="Data update schedule"></section>
      <section id="news-banner" class="news-banner" hidden aria-label="Latest official announcement"></section>
      <div id="offline-banner" class="pwa-banner" hidden role="status" aria-live="polite"></div>
      <p id="fresh" class="muted" aria-live="polite">Loading live observations…</p>
      <div class="toolbar" id="network-toolbar">
        <label for="network">Network</label>
        <select id="network">
          <option value="solana">Solana</option>
          <option value="bsc">BNB Chain</option>
          <option value="ethereum">Ethereum</option>
        </select>
        <span id="chain-note" class="muted"></span>
      </div>
      <nav id="tabs" class="legacy-tabs" aria-label="Research categories"></nav>
      <details id="advanced-nav"></details>
      <div class="toolbar" id="filter-toolbar">
        <label for="filter">Show</label>
        <select id="filter">
          <option value="all">Resolved identities</option>
          <option value="priced">Price available</option>
          <option value="fresh">Fresh research</option>
          <option value="qualified">Qualified momentum</option>
          <option value="diagnostic">Diagnostic queue (unresolved/pool)</option>
        </select>
        <label for="sort">Sort</label>
        <select id="sort">
          <option value="recent">Newest first</option>
          <option value="evidence">Most evidence</option>
          <option value="value">Highest observed value</option>
        </select>
      </div>

      <div class="main-split" id="main-split" data-inspector="closed">
        <div id="list" class="cards content-pane"></div>
        <aside id="inspector" class="inspector-pane" aria-label="Token research dossier" hidden></aside>
      </div>

      <footer class="site-footer">
        <div class="footer-top">
          <strong>GemRadar AI · Discover. Research. Verify.</strong>
          <nav class="footer-links" aria-label="Footer official links">
            <a href="https://x.com/GemRadar_AI" target="_blank" rel="noopener noreferrer">X (@GemRadar_AI)</a>
            <a data-external-tg="true" href="https://t.me/GemRadarPawanBot" target="_blank" rel="noopener noreferrer">Telegram AI Bot</a>
            <a href="https://github.com/pawansatoshi/GemRadar-AI" target="_blank" rel="noopener noreferrer">GitHub</a>
            <a href="mailto:gemradarai.support@gmail.com">gemradarai.support@gmail.com</a>
            <a href="https://gemradar-ai.vercel.app/" target="_blank" rel="noopener noreferrer">gemradar-ai.vercel.app</a>
            <a href="?view=brand">Media Kit</a>
            <a href="/privacy.html">Privacy</a>
          </nav>
        </div>
        <small>Observed prices are sampled, not all-time highs/lows or executable returns. Evidence coverage is not safety score. Unverified social links are claims only. No wallet custody, seed phrases, or trades. Website watchlist is local to this browser; Telegram watchlist is separate. $GRADAR has not launched unless verified on-chain; official token is strictly separated from independent rankings.</small>
        <small class="attribution-note">Data &amp; security sources: Bitget Web3, Jupiter, Helius, Alchemy, GoPlus Security, DEX Screener, and GeckoTerminal. Provider names are attributed factually for multi-chain data sourcing and verification — no partnership or endorsement is implied.</small>
      </footer>
    </main>
  </div>
</div>

<div id="more-sheet" class="more-sheet" hidden aria-label="More views"></div>
<div id="bottom" aria-label="Mobile navigation"></div>

<script>
const $=id=>document.getElementById(id),node=(tag,value,cls)=>{const x=document.createElement(tag);if(value!==undefined)x.textContent=value;if(cls)x.className=cls;return x};
const valid=m=>typeof m==="string"&&(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(m)||/^0x[0-9a-fA-F]{40}$/.test(m)),num=x=>typeof x==="number"&&Number.isFinite(x),money=x=>num(x)?"$"+x.toLocaleString("en-US",{maximumFractionDigits:2}):"Unknown";
const price=x=>{if(!num(x)||x<=0)return "Unknown";if(x>=1)return "$"+x.toLocaleString("en-US",{maximumFractionDigits:4});if(x>=0.0001)return "$"+x.toLocaleString("en-US",{useGrouping:false,maximumSignificantDigits:7,maximumFractionDigits:10});const dec=Math.min(20,Math.max(4,Math.ceil(-Math.log10(x))+4));const s=x.toFixed(dec).replace(/\.?0+$/,"");return s==="0"?"<$0.00000000000000000001":"$"+s;};
const pct=x=>num(x)?x.toFixed(2)+"%":"Unknown";
const tg=(typeof window!=="undefined"&&window.Telegram&&window.Telegram.WebApp)?window.Telegram.WebApp:null;
const LANG_CODES=["en","hi","es","pt","ar","tr","id"];
let data=null,tokenData=null,tokenArtMode="symbol",walletPubkey=null,walletProviderName=null,tab="AI Top 10",lang="en",themePref="dark",miniAppVerify=null,watch=[],selectedKey=null,moreOpen=false,lastLoadedAt=0;
try{watch=JSON.parse(localStorage.getItem("gemradar-watch")||"[]").filter(m=>valid(m)||/^(bsc|ethereum|solana):(?:[1-9A-HJ-NP-Za-km-z]{32,44}|0x[0-9a-fA-F]{40})$/.test(m));const sl=localStorage.getItem("gemradar-lang");lang=LANG_CODES.includes(sl)?sl:"en";const savedTheme=localStorage.getItem("gemradar-theme");if(savedTheme==="light"||savedTheme==="dark"||savedTheme==="auto")themePref=savedTheme;}catch{}
if(tg&&tg.initData)document.body.dataset.miniapp="true";
else delete document.body.dataset.miniapp;

function applyTheme(){
  const btn=$("theme");
  const resolved=themePref==="auto"?(tg&&(tg.colorScheme==="light"||tg.colorScheme==="dark")?tg.colorScheme:null):themePref;
  if(resolved==="light"||resolved==="dark")document.documentElement.dataset.theme=resolved;
  else delete document.documentElement.dataset.theme;
  if(btn)btn.textContent=themePref==="light"?"Light":themePref==="dark"?"Dark":"Auto";
}
function cycleTheme(){
  themePref=themePref==="dark"?"light":themePref==="light"?"auto":"dark";
  try{localStorage.setItem("gemradar-theme",themePref);}catch{}
  applyTheme();
}
function updateMiniAppNote(){
  const el=$("miniapp-note");if(!el)return;
  if(tg&&tg.initData){
    document.body.dataset.miniapp="true";
    if(miniAppVerify&&(miniAppVerify.verified||miniAppVerify.valid)){
      const who=miniAppVerify.user&&miniAppVerify.user.username?"@"+miniAppVerify.user.username:miniAppVerify.user&&miniAppVerify.user.firstName?miniAppVerify.user.firstName:"Telegram user";
      el.textContent="Telegram Mini App · verified "+who+(miniAppVerify.isOwner?" (owner)":"");
      return;
    }
    if(data&&data.previewMode){el.textContent="Telegram Mini App · verification disabled in preview mode";return;}
    el.textContent="Telegram Mini App · session "+(miniAppVerify&&miniAppVerify.reason?miniAppVerify.reason:data&&data.miniApp&&data.miniApp.reason?data.miniApp.reason:"unverified");
    return;
  }
  el.textContent=data&&data.previewMode?"Preview mode · scheduled jobs & Telegram delivery paused":"Standalone web session · read-only research";
}
async function verifyMiniAppSession(){
  if(!tg||!tg.initData)return;
  try{
    const r=await fetch("/api/miniapp/verify",{method:"POST",headers:{"Content-Type":"application/json","X-Telegram-Init-Data":tg.initData},body:JSON.stringify({initData:tg.initData}),signal:AbortSignal.timeout(8000)});
    if(r.ok)miniAppVerify=await r.json();
  }catch{}
  updateMiniAppNote();
}
if(tg){
  try{
    if(typeof tg.ready==="function")tg.ready();
    if(typeof tg.expand==="function")tg.expand();
    if(typeof tg.onEvent==="function")tg.onEvent("themeChanged",applyTheme);
    if(tg.BackButton&&typeof tg.BackButton.onClick==="function"){
      tg.BackButton.onClick(()=>{
        if(selectedKey){closeDossier();return;}
        if(tab!=="AI Top 10"||rankView!=="live"||rankChain!=="all"){tab="AI Top 10";changeView("live","all");}
      });
    }
    if(tg.MainButton){
      tg.MainButton.setText("Refresh Intelligence");
      tg.MainButton.onClick(()=>load());
    }
  }catch{}
}

const DICT={
  es:{"Discover. Research. Verify.":"Descubre. Investiga. Verifica.","Read-only token research. Sampled coverage; no trading.":"Investigación de lectura. Cobertura muestreada; sin trading.","Dashboard & Top 10":"Panel y Top 10","Top 10":"Top 10","Dashboard":"Panel","New Launches":"Nuevos","Best Opportunities":"Gemas","Momentum Surge":"Impulso","Watchlist & History":"Lista e Historial","Research Lab":"Laboratorio","System Health":"Salud del Sistema","Help & Guide":"Ayuda y Guía","More":"Más","Eligible":"Elegibles","Under review":"En revisión","Tracked":"Rastreados","Fresh evidence":"Datos frescos","Liquidity":"Liquidez","Market Cap / FDV":"Cap. Mercado / FDV","5m Change":"Cambio 5m","Sell Check":"Verificación Venta","Token Research Dossier":"Informe de Investigación","Inspect dossier":"Abrir informe","Additional Views":"Más vistas","More research tools":"Herramientas adicionales","Data update pending":"Actualización de datos pendiente","Awaiting fresh data":"Esperando datos nuevos","Background updates in progress":"Actualizaciones en segundo plano","Verified opportunities":"Oportunidades verificadas","AI research in progress":"Investigación IA en curso","Recently updated tokens":"Tokens actualizados recientemente","Official News":"Noticias Oficiales","Admin":"Administración"},
  pt:{"Discover. Research. Verify.":"Descubra. Pesquise. Verifique.","Read-only token research. Sampled coverage; no trading.":"Pesquisa somente leitura. Cobertura amostrada; sem negociação.","Dashboard & Top 10":"Painel e Top 10","Top 10":"Top 10","Dashboard":"Painel","New Launches":"Lançamentos","Best Opportunities":"Gemas","Momentum Surge":"Impulso","Watchlist & History":"Favoritos e Histórico","Research Lab":"Laboratório","System Health":"Saúde do Sistema","Help & Guide":"Ajuda e Guia","More":"Mais","Eligible":"Elegíveis","Under review":"Em revisão","Tracked":"Rastreados","Fresh evidence":"Dados recentes","Liquidity":"Liquidez","Market Cap / FDV":"Cap. Mercado / FDV","5m Change":"Var. 5m","Sell Check":"Teste de Venda","Token Research Dossier":"Dossiê de Pesquisa","Inspect dossier":"Abrir dossiê","Additional Views":"Mais seções","More research tools":"Ferramentas extras","Data update pending":"Atualização de dados pendente","Awaiting fresh data":"Aguardando novos dados","Background updates in progress":"Atualizações em segundo plano","Verified opportunities":"Oportunidades verificadas","AI research in progress":"Pesquisa IA em andamento","Recently updated tokens":"Tokens atualizados recentemente","Official News":"Notícias Oficiais","Admin":"Admin"},
  ar:{"Discover. Research. Verify.":"اكتشف. ابحث. تحقق.","Read-only token research. Sampled coverage; no trading.":"أبحاث للعرض فقط. تغطية عينية بدون تداول.","Dashboard & Top 10":"لوحة القيادة وأفضل 10","Top 10":"أفضل 10","Dashboard":"لوحة القيادة","New Launches":"إطلاقات جديدة","Best Opportunities":"أفضل الفرص","Momentum Surge":"زخم الصعود","Watchlist & History":"المتابعة والسجل","Research Lab":"مختبر الأبحاث","System Health":"صحة النظام","Help & Guide":"دليل المساعدة","More":"المزيد","Eligible":"مؤهل","Under review":"قيد المراجعة","Tracked":"متابع","Fresh evidence":"بيانات حديثة","Liquidity":"السيولة","Market Cap / FDV":"القيمة السوقية","5m Change":"تغير 5 دقائق","Sell Check":"فحص البيع","Token Research Dossier":"ملف بحث التوكن","Inspect dossier":"عرض الملف","Additional Views":"أقسام إضافية","More research tools":"أدوات بحث إضافية","Data update pending":"تحديث البيانات معلق","Awaiting fresh data":"بانتظار بيانات جديدة","Background updates in progress":"تحديثات الخلفية قيد التنفيذ","Verified opportunities":"الفرص الموثقة","AI research in progress":"أبحاث الذكاء الاصطناعي قيد التنفيذ","Recently updated tokens":"التوكنات المحدثة مؤخراً","Official News":"الأخبار الرسمية","Admin":"الإدارة"},
  tr:{"Discover. Research. Verify.":"Keşfet. Araştır. Doğrula.","Read-only token research. Sampled coverage; no trading.":"Salt okunur token araştırması. Örneklemli kapsam; işlem yok.","Dashboard & Top 10":"Panel ve İlk 10","Top 10":"İlk 10","Dashboard":"Panel","New Launches":"Yeni Çıkanlar","Best Opportunities":"En İyi Fırsatlar","Momentum Surge":"Momentum Artışı","Watchlist & History":"İzleme ve Geçmiş","Research Lab":"Araştırma Labı","System Health":"Sistem Sağlığı","Help & Guide":"Yardım ve Rehber","More":"Diğer","Eligible":"Uygun","Under review":"İncelemede","Tracked":"Takipte","Fresh evidence":"Güncel veri","Liquidity":"Likidite","Market Cap / FDV":"Piyasa Değeri","5m Change":"5dk Değişim","Sell Check":"Satış Kontrolü","Token Research Dossier":"Token Araştırma Dosyası","Inspect dossier":"Dosyayı Aç","Additional Views":"Ek Görünümler","More research tools":"Ek araştırma araçları","Data update pending":"Veri güncellemesi bekleniyor","Awaiting fresh data":"Yeni veri bekleniyor","Background updates in progress":"Arka plan güncellemeleri sürüyor","Verified opportunities":"Doğrulanmış fırsatlar","AI research in progress":"Yapay zeka araştırması sürüyor","Recently updated tokens":"Son güncellenen tokenlar","Official News":"Resmi Haberler","Admin":"Yönetici"},
  id:{"Discover. Research. Verify.":"Temukan. Teliti. Verifikasi.","Read-only token research. Sampled coverage; no trading.":"Riset token baca-saja. Cakupan sampel; tanpa trading.","Dashboard & Top 10":"Dasbor & 10 Teratas","Top 10":"10 Teratas","Dashboard":"Dasbor","New Launches":"Rilis Baru","Best Opportunities":"Peluang Terbaik","Momentum Surge":"Lonjakan Momentum","Watchlist & History":"Pantauan & Riwayat","Research Lab":"Lab Riset","System Health":"Kesehatan Sistem","Help & Guide":"Panduan","More":"Lainnya","Eligible":"Memenuhi Syarat","Under review":"Dalam Tinjauan","Tracked":"Dipantau","Fresh evidence":"Data Baru","Liquidity":"Likuiditas","Market Cap / FDV":"Kapitalisasi / FDV","5m Change":"Perubahan 5m","Sell Check":"Cek Jual","Token Research Dossier":"Dokumen Riset Token","Inspect dossier":"Buka Dokumen","Additional Views":"Tampilan Lain","More research tools":"Alat riset tambahan","Data update pending":"Pembaruan data tertunda","Awaiting fresh data":"Menunggu data baru","Background updates in progress":"Pembaruan latar belakang berjalan","Verified opportunities":"Peluang terverifikasi","AI research in progress":"Riset AI sedang berjalan","Recently updated tokens":"Token yang baru diperbarui","Official News":"Berita Resmi","Admin":"Admin"}
};
const names={"AI Top 10":"एआई टॉप 10",New:"नए टोकन",Gems:"जांचे हुए",Momentum:"मोमेंटम",Migration:"माइग्रेशन",Utility:"यूटिलिटी",Watchlist:"वॉचलिस्ट",Security:"सुरक्षा",Research:"रिसर्च",Alerts:"अलर्ट",Status:"स्थिति","Research Lab":"रिसर्च लैब","System Health":"सिस्टम स्थिति",Token:"$GRADAR टोकन","Brand Kit":"ब्रांड किट",News:"आधिकारिक समाचार",Admin:"एडमिन पैनल",Help:"कैसे इस्तेमाल करें","Data update pending":"डेटा अपडेट लंबित","Awaiting fresh data":"नए डेटा की प्रतीक्षा","Background updates in progress":"बैकग्राउंड अपडेट जारी","Verified opportunities":"सत्यापित अवसर","AI research in progress":"एआई शोध जारी","Recently updated tokens":"हाल में अपडेट किए गए टोकन","Official News":"आधिकारिक समाचार"};
const railItems=[["AI Top 10","Dashboard & Top 10","डैशबोर्ड व टॉप 10"],["New","New Launches","नए टोकन"],["Gems","Best Opportunities","बेहतर अवसर"],["Momentum","Momentum Surge","मोमेंटम"],["Watchlist","Watchlist & History","वॉचलिस्ट व इतिहास"],["News","Official News","आधिकारिक समाचार"],["Research Lab","Research Lab","रिसर्च लैब"],["System Health","System Health","सिस्टम स्थिति"],["Token","$GRADAR Token","$GRADAR टोकन"],["Brand Kit","Brand Kit","ब्रांड किट"],["Help","Help & Guide","सहायता व गाइड"],["Admin","Admin","एडमिन"]];
const tabs=["AI Top 10","Gems","Momentum","New","Watchlist","News","Research Lab","System Health","Token","Brand Kit","Admin"];
const t=(en,hi)=>{if(lang==="hi")return hi||en;if(lang==="en")return en;return (DICT[lang]&&DICT[lang][en])||en;};
const PLAIN_STATUS={"stale":"Awaiting fresh data","degraded":"Limited market coverage","unknown / stale":"Research pending","unknown/stale":"Research pending","hot cohort":"Priority tokens","recovery-only":"Background recovery","fresh evidence":"Recently updated tokens","insufficient history":"Collecting price history","auto-audited":"Automated research completed","live chain heartbeat":"Network status","eligible":"Qualified opportunities","10080m horizon":"7-day performance"};
const plainStatus=label=>{const k=String(label||"").trim().toLowerCase();return PLAIN_STATUS[k]||String(label||"");};

function syncTelegramBackButton(){
  if(!tg||!tg.BackButton)return;
  try{
    if(selectedKey||tab!=="AI Top 10"||rankView!=="live"||rankChain!=="all")tg.BackButton.show();
    else tg.BackButton.hide();
  }catch{}
}
function closeDrawer(){delete document.body.dataset.drawer;}
function toggleDrawer(){if(document.body.dataset.drawer==="open")closeDrawer();else document.body.dataset.drawer="open";}
function setTab(v){
  moreOpen=false;closeDrawer();
  if(v==="Gems"){tab="AI Top 10";rankView="qualified";}
  else if(v==="Momentum"){tab="AI Top 10";rankView="momentum";}
  else if(v==="Research Lab"||v==="System Health"){tab="AI Top 10";rankView=v==="Research Lab"?"lab":"health";}
  else if(v==="AI Top 10"){tab=v;rankView="live";}
  else tab=v;
  if(tab==="AI Top 10")changeView(rankView,rankChain);else{
    render();
    if(data?.snapshotOnly&&["New","Signals","Discover"].includes(tab))load();
  }
  window.scrollTo({top:0,behavior:"auto"});
}
function button(label,fn,selected){const b=node("button",label);b.type="button";b.onclick=fn;if(selected!==undefined)b.setAttribute("aria-pressed",String(selected));return b;}
function link(label,url){if(typeof url!=="string")return null;try{const u=new URL(url);if(u.protocol!=="https:"||u.username||u.password)return null;const a=node("a",label,"action");a.href=u.href;a.target="_blank";a.rel="noopener noreferrer";return a;}catch{return null}}
function appendLinks(parent,links){for(const [label,url] of links){const a=link(label,url);if(a)parent.append(a)}}
function stat(label,value){const a=node("div",undefined,"stat");a.append(node("small",label),node("strong",value));return a;}
function metric(label,value){const a=node("div",undefined,"metric");a.append(node("small",label),node("strong",value));return a;}
function note(text,tone){const a=node("div",text,"notice");a.style.gridColumn="1/-1";if(tone)a.dataset.tone=tone;return a;}
function watchId(e){return (e.network||"solana")+":"+e.mint;}
function isWatched(e){const id=watchId(e);return watch.includes(id)||watch.includes(e.mint);}
function toggle(m){
  if(!valid(m)&&!/^(bsc|ethereum|solana):(?:[1-9A-HJ-NP-Za-km-z]{32,44}|0x[0-9a-fA-F]{40})$/.test(m))return;
  watch=watch.includes(m)?watch.filter(x=>x!==m):[m,...watch].slice(0,50);
  try{localStorage.setItem("gemradar-watch",JSON.stringify(watch))}catch{}
  render();
}
async function copy(m,b){try{await navigator.clipboard.writeText(m);b.textContent="Copied"}catch{b.textContent="Select contract above"}}
function date(x){if(!x)return "Unknown";const d=new Date(x);return Number.isFinite(+d)?d.toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})+" IST":"Unknown"}
function shortAddr(a){return typeof a==="string"&&a.length>12?a.slice(0,6)+"…"+a.slice(-4):(a||"Unknown");}

function collectSeries(itemOrPts){
  const raw=Array.isArray(itemOrPts)?itemOrPts:((itemOrPts&&itemOrPts.series)||(itemOrPts&&itemOrPts.alpha&&itemOrPts.alpha.priceHistory)||(itemOrPts&&itemOrPts.priceRange&&itemOrPts.priceRange.points)||(itemOrPts&&itemOrPts.competitiveSamples)||[]);
  const out=[],seen=new Set();
  for(const p of raw){
    if(typeof p==="number"&&num(p)&&p>0){out.push({atMs:null,price:p});continue;}
    if(!p||typeof p!=="object")continue;
    const val=num(p.price)?p.price:num(p.c)?p.c:null;
    if(!num(val)||val<=0)continue;
    const atMs=p.at?Date.parse(p.at):(num(p.t)?p.t:null);
    const k=(atMs||"x")+":"+val;
    if(seen.has(k))continue;
    seen.add(k);
    out.push({at:p.at||null,atMs:Number.isFinite(atMs)?atMs:null,price:val,liquidity:num(p.liquidity)?p.liquidity:null,volume:num(p.volume)?p.volume:null,o:num(p.o)?p.o:null,h:num(p.h)?p.h:null,l:num(p.l)?p.l:null,c:num(p.c)?p.c:null});
  }
  out.sort((a,b)=>(a.atMs||0)-(b.atMs||0));
  return out;
}

function chart(h,compact){
  const pts=collectSeries(h);
  const vals=pts.map(x=>x.price);
  if(vals.length<2)return null;
  const lo=Math.min(...vals),hi=Math.max(...vals),ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");
  const w=compact?88:320,ht=compact?28:72;
  svg.setAttribute("viewBox","0 0 "+w+" "+ht);
  svg.setAttribute("class",compact?"table-spark":"spark");
  svg.setAttribute("role","img");svg.setAttribute("aria-label","Sampled price history");
  if(vals[vals.length-1]<vals[0])svg.style.color="var(--danger)";
  const line=document.createElementNS(ns,"polyline");
  line.setAttribute("points",vals.map((v,i)=>[4+(w-8)*i/(vals.length-1),hi===lo?ht/2:(ht-6)-(ht-12)*(v-lo)/(hi-lo)].join(",")).join(" "));
  line.setAttribute("fill","none");line.setAttribute("stroke","currentColor");line.setAttribute("stroke-width",compact?"1.8":"2");
  svg.append(line);return svg;
}

const CHART_WINDOWS=[["all","All"],["1m",60000],["5m",300000],["15m",900000],["1h",3600000],["4h",14400000],["24h",86400000],["7d",604800000]];
function interactiveChart(source,opts={}){
  const allPts=collectSeries(source);
  const wrap=node("div",undefined,"ichart");
  const title=opts.title||"Interactive Price History";
  let tf=opts.defaultTf||"all",zoom=1,pan=0,activeIdx=null;
  const head=node("div",undefined,"ichart-head"),titleEl=node("span",title,"ichart-title"),ctrls=node("div",undefined,"ichart-controls");
  head.append(titleEl,ctrls);
  const canvasWrap=node("div",undefined,"ichart-canvas-wrap");
  const tip=node("div","Hover or touch chart to inspect observed price","ichart-tooltip");
  const legend=node("div",undefined,"ichart-legend");
  wrap.append(head,canvasWrap,tip,legend);

  function filterWindow(){
    if(tf==="all")return allPts;
    const w=CHART_WINDOWS.find(([k])=>k===tf);
    if(!w||typeof w[1]!=="number")return allPts;
    const lastMs=allPts.reduce((m,p)=>p.atMs&&p.atMs>m?p.atMs:m,0)||Date.now();
    return allPts.filter(p=>p.atMs!=null&&(lastMs-p.atMs)<=w[1]);
  }
  function slicedPts(filtered){
    if(filtered.length<=2||zoom<=1)return filtered;
    const win=Math.max(2,Math.ceil(filtered.length/zoom));
    const maxPan=Math.max(0,filtered.length-win);
    pan=Math.max(0,Math.min(maxPan,pan));
    const start=Math.max(0,filtered.length-win-pan);
    return filtered.slice(start,start+win);
  }
  function draw(){
    ctrls.replaceChildren();
    for(const [k] of CHART_WINDOWS){
      const b=button(k.toUpperCase(),()=>{tf=k;zoom=1;pan=0;activeIdx=null;draw();},tf===k);
      b.className="ichart-btn";ctrls.append(b);
    }
    const zOut=button("−",()=>{zoom=Math.max(1,zoom/1.5);draw();});zOut.className="ichart-btn";zOut.setAttribute("aria-label","Zoom out");
    const zIn=button("+",()=>{zoom=Math.min(8,zoom*1.5);draw();});zIn.className="ichart-btn";zIn.setAttribute("aria-label","Zoom in");
    const pLeft=button("◀",()=>{pan+=2;draw();});pLeft.className="ichart-btn";pLeft.setAttribute("aria-label","Pan left");
    const pRight=button("▶",()=>{pan=Math.max(0,pan-2);draw();});pRight.className="ichart-btn";pRight.setAttribute("aria-label","Pan right");
    const zReset=button("Reset",()=>{tf="all";zoom=1;pan=0;activeIdx=null;draw();});zReset.className="ichart-btn";
    ctrls.append(pLeft,pRight,zOut,zIn,zReset);

    const filtered=filterWindow(),pts=slicedPts(filtered);
    canvasWrap.replaceChildren();
    const hasOhlc=pts.length>=2&&pts.every(p=>p.o!=null&&p.h!=null&&p.l!=null&&p.c!=null);
    const hasVol=pts.some(p=>p.liquidity!=null||p.volume!=null);
    legend.replaceChildren(
      node("span",hasOhlc?"Genuine OHLC candles":"Sampled price line (OHLC unavailable)"),
      node("span",pts.length+" samples · Zoom "+zoom.toFixed(1)+"x")
    );
    if(pts.length<2){
      canvasWrap.append(node("div","Insufficient sampled history for "+tf.toUpperCase()+" window ("+pts.length+" sample).","ichart-empty"));
      tip.textContent="No comparable price samples in selected timeframe.";
      return;
    }
    const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");
    const W=520,H=hasVol?172:136,padL=64,padR=10,padT=10,subH=hasVol?28:0,plotH=H-padT-(hasVol?subH+22:22);
    svg.setAttribute("viewBox","0 0 "+W+" "+H);
    svg.setAttribute("class","ichart-svg");
    svg.setAttribute("role","img");
    svg.setAttribute("aria-label",title+" interactive chart");

    const lows=pts.map(p=>hasOhlc?Math.min(p.l,p.price):p.price),highs=pts.map(p=>hasOhlc?Math.max(p.h,p.price):p.price);
    const lo=Math.min(...lows),hi=Math.max(...highs),span=hi===lo?(lo*0.02||1e-9):(hi-lo);
    const yFor=v=>padT+plotH-((v-lo)/span)*plotH;
    const xFor=i=>padL+(W-padL-padR)*(i/(pts.length-1));
    const up=pts[pts.length-1].price>=pts[0].price;
    const strokeCol=up?"var(--positive)":"var(--danger)";

    for(let g=0;g<=2;g++){
      const v=lo+span*(g/2),y=yFor(v);
      const gl=document.createElementNS(ns,"line");
      gl.setAttribute("x1",padL);gl.setAttribute("x2",W-padR);gl.setAttribute("y1",y);gl.setAttribute("y2",y);
      gl.setAttribute("stroke","var(--edge)");gl.setAttribute("stroke-dasharray","3 3");
      const lb=document.createElementNS(ns,"text");
      lb.setAttribute("x",padL-6);lb.setAttribute("y",y+3);lb.setAttribute("text-anchor","end");
      lb.setAttribute("fill","var(--muted)");lb.setAttribute("font-size","9");lb.setAttribute("font-family","var(--font-mono)");
      lb.textContent=price(v);
      svg.append(gl,lb);
    }

    if(hasOhlc){
      const cw=Math.max(4,Math.min(12,(W-padL-padR)/(pts.length*1.6)));
      for(let i=0;i<pts.length;i++){
        const p=pts[i],cx=xFor(i),col=p.c>=p.o?"var(--positive)":"var(--danger)";
        const wick=document.createElementNS(ns,"line");
        wick.setAttribute("x1",cx);wick.setAttribute("x2",cx);wick.setAttribute("y1",yFor(p.h));wick.setAttribute("y2",yFor(p.l));
        wick.setAttribute("stroke",col);wick.setAttribute("stroke-width","1.4");
        const body=document.createElementNS(ns,"rect");
        const yo=yFor(p.o),yc=yFor(p.c);
        body.setAttribute("x",cx-cw/2);body.setAttribute("y",Math.min(yo,yc));body.setAttribute("width",cw);body.setAttribute("height",Math.max(2,Math.abs(yc-yo)));
        body.setAttribute("fill",col);
        svg.append(wick,body);
      }
    }else{
      const areaPts=[[padL,padT+plotH],...pts.map((p,i)=>[xFor(i),yFor(p.price)]),[xFor(pts.length-1),padT+plotH]];
      const area=document.createElementNS(ns,"polygon");
      area.setAttribute("points",areaPts.map(a=>a.join(",")).join(" "));
      area.setAttribute("fill",strokeCol);area.setAttribute("fill-opacity","0.12");
      const pl=document.createElementNS(ns,"polyline");
      pl.setAttribute("points",pts.map((p,i)=>xFor(i)+","+yFor(p.price)).join(" "));
      pl.setAttribute("fill","none");pl.setAttribute("stroke",strokeCol);pl.setAttribute("stroke-width","2.2");
      svg.append(area,pl);
      for(let i=0;i<pts.length;i++){
        const dot=document.createElementNS(ns,"circle");
        dot.setAttribute("cx",xFor(i));dot.setAttribute("cy",yFor(pts[i].price));dot.setAttribute("r","2.6");
        dot.setAttribute("fill",strokeCol);
        svg.append(dot);
      }
    }

    if(hasVol){
      const vols=pts.map(p=>p.volume!=null?p.volume:(p.liquidity||0)),vmax=Math.max(...vols,1),yBase=H-14;
      for(let i=0;i<pts.length;i++){
        const bh=Math.max(2,(vols[i]/vmax)*subH),bar=document.createElementNS(ns,"rect");
        const bw=Math.max(3,Math.min(14,(W-padL-padR)/(pts.length*1.5)));
        bar.setAttribute("x",xFor(i)-bw/2);bar.setAttribute("y",yBase-bh);bar.setAttribute("width",bw);bar.setAttribute("height",bh);
        bar.setAttribute("fill","var(--accent)");bar.setAttribute("fill-opacity","0.45");bar.setAttribute("rx","1.5");
        svg.append(bar);
      }
    }

    const chV=document.createElementNS(ns,"line"),chH=document.createElementNS(ns,"line"),chD=document.createElementNS(ns,"circle");
    chV.setAttribute("stroke","var(--accent)");chV.setAttribute("stroke-width","1");chV.setAttribute("stroke-dasharray","2 2");chV.style.display="none";
    chH.setAttribute("stroke","var(--accent)");chH.setAttribute("stroke-width","1");chH.setAttribute("stroke-dasharray","2 2");chH.style.display="none";
    chD.setAttribute("r","4.5");chD.setAttribute("fill","var(--surface)");chD.setAttribute("stroke","var(--accent)");chD.setAttribute("stroke-width","2");chD.style.display="none";
    svg.append(chV,chH,chD);

    function showIdx(idx){
      const p=pts[Math.max(0,Math.min(pts.length-1,idx))];if(!p)return;
      const cx=xFor(idx),cy=yFor(p.price);
      chV.setAttribute("x1",cx);chV.setAttribute("x2",cx);chV.setAttribute("y1",padT);chV.setAttribute("y2",padT+plotH);chV.style.display="block";
      chH.setAttribute("x1",padL);chH.setAttribute("x2",W-padR);chH.setAttribute("y1",cy);chH.setAttribute("y2",cy);chH.style.display="block";
      chD.setAttribute("cx",cx);chD.setAttribute("cy",cy);chD.style.display="block";
      const extras=[];
      if(p.liquidity!=null)extras.push("Liq "+money(p.liquidity));
      if(p.volume!=null)extras.push("Vol "+money(p.volume));
      tip.textContent="Price "+price(p.price)+(p.at?" · "+date(p.at):"")+(extras.length?" · "+extras.join(" · "):"");
    }
    svg.addEventListener("pointermove",ev=>{
      const r=svg.getBoundingClientRect();if(!r.width)return;
      const rel=((ev.clientX-r.left)/r.width)*W;
      const ratio=Math.max(0,Math.min(1,(rel-padL)/Math.max(1,W-padL-padR)));
      activeIdx=Math.round(ratio*(pts.length-1));
      showIdx(activeIdx);
    });
    svg.addEventListener("pointerdown",ev=>{
      const r=svg.getBoundingClientRect();if(!r.width)return;
      const rel=((ev.clientX-r.left)/r.width)*W;
      const ratio=Math.max(0,Math.min(1,(rel-padL)/Math.max(1,W-padL-padR)));
      activeIdx=Math.round(ratio*(pts.length-1));
      showIdx(activeIdx);
    });
    svg.addEventListener("pointerleave",()=>{chV.style.display="none";chH.style.display="none";chD.style.display="none";});
    canvasWrap.append(svg);
    if(activeIdx!=null)showIdx(Math.min(activeIdx,pts.length-1));
    else showIdx(pts.length-1);
  }

  if(!opts.immediate&&typeof IntersectionObserver==="function"){
    let mounted=false;
    const io=new IntersectionObserver(entries=>{
      if(!mounted&&entries.some(e=>e.isIntersecting)){mounted=true;io.disconnect();draw();}
    },{rootMargin:"140px"});
    io.observe(wrap);
    queueMicrotask(()=>{if(!mounted&&wrap.isConnected){const rect=wrap.getBoundingClientRect();if(rect.top<=window.innerHeight+140){mounted=true;io.disconnect();draw();}}});
  }else{draw();}
  return wrap;
}

function barSvgChart(title,items,opts={}){
  const wrap=node("div",undefined,"ichart");wrap.style.gridColumn="1/-1";
  wrap.append(node("div",title,"ichart-title"));
  if(!items||!items.length){wrap.append(node("div","No telemetry observations yet.","ichart-empty"));return wrap;}
  const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg"),rowH=28,W=580,H=items.length*rowH+12,padL=148,padR=144;
  svg.setAttribute("viewBox","0 0 "+W+" "+H);svg.setAttribute("class","ichart-svg");svg.setAttribute("role","img");svg.setAttribute("aria-label",title);
  const maxVal=Math.max(opts.minMax||1,...items.map(x=>x.max!=null?x.max:(x.value||0)));
  const tip=node("div",opts.caption||"Hover or tap a bar for exact values","ichart-tooltip");
  items.forEach((it,idx)=>{
    const y=8+idx*rowH,bw=W-padL-padR,val=Math.max(0,Number(it.value)||0),fillW=Math.min(bw,(val/maxVal)*bw);
    const lbl=document.createElementNS(ns,"text");
    lbl.setAttribute("x",padL-8);lbl.setAttribute("y",y+15);lbl.setAttribute("text-anchor","end");
    lbl.setAttribute("fill","var(--muted)");lbl.setAttribute("font-size","11");lbl.setAttribute("font-family","var(--font-mono)");
    lbl.textContent=it.label;
    const bg=document.createElementNS(ns,"rect");
    bg.setAttribute("x",padL);bg.setAttribute("y",y+4);bg.setAttribute("width",bw);bg.setAttribute("height",14);bg.setAttribute("rx","4");bg.setAttribute("fill","var(--surface-2)");
    const bar=document.createElementNS(ns,"rect");
    bar.setAttribute("x",padL);bar.setAttribute("y",y+4);bar.setAttribute("width",Math.max(fillW,val>0?4:0));bar.setAttribute("height",14);bar.setAttribute("rx","4");
    bar.setAttribute("fill",it.color||"var(--accent)");
    const txt=document.createElementNS(ns,"text");
    txt.setAttribute("x",padL+bw+8);txt.setAttribute("y",y+15);
    txt.setAttribute("fill","var(--text)");txt.setAttribute("font-size","11");txt.setAttribute("font-family","var(--font-mono)");
    txt.textContent=it.display!=null?it.display:String(val);
    bar.addEventListener("pointerenter",()=>{tip.textContent=it.label+": "+(it.detail||it.display||val);});
    svg.append(lbl,bg,bar,txt);
  });
  wrap.append(svg,tip);
  return wrap;
}

function resolveCandidateByKey(k){
  if(!k||!data)return null;
  const r=data.top10;
  if(r){
    const pools=[...(r.allCandidates||[]),...(r.publicTop10||[]),...Object.values(r.publicTop10ByChain||{}).flat(),...(r.live||[]),...(r.overall||[]),...(r.pending||[]),...(r.refresh||[]),...Object.values(r.views||{}).flatMap(v=>[...(v.live||[]),...(v.gems||[]),...(v.momentum||[])])];
    const hit=pools.find(x=>(x.key||watchId(x))===k||x.mint===k);
    if(hit)return hit;
  }
  const ev=[...(data.events||[]),...(data.evmEvents||[])].find(x=>watchId(x)===k||x.mint===k);
  return ev||null;
}

function openDossier(k){selectedKey=k;renderDossier();syncTelegramBackButton();}
function closeDossier(){selectedKey=null;renderDossier();syncTelegramBackButton();}

function renderDossier(){
  const split=$("main-split"),pane=$("inspector"),backdrop=$("inspector-backdrop");
  if(!split||!pane||!backdrop)return;
  const item=resolveCandidateByKey(selectedKey);
  if(!item){
    split.dataset.inspector="closed";
    pane.hidden=true;
    backdrop.hidden=true;
    return;
  }
  split.dataset.inspector="open";
  pane.hidden=false;
  backdrop.hidden=false;
  pane.replaceChildren();
  const isRank=Boolean(item.autonomousQualified||item.alpha||(item.score!=null&&item.breakdown));
  const chain=chainLabel(item.network);
  const name=item.name||item.symbol||shortAddr(item.mint);
  const hd=node("div",undefined,"dossier-head");
  const titleBox=node("div");
  titleBox.append(node("small",chain+" · "+t("Token Research Dossier","टोकन रिसर्च डोज़ियर"),"brand-kicker"),node("h3",name+(item.symbol&&item.symbol!==name?" · "+item.symbol:"")));
  const closeBtn=button("✕ Close",closeDossier);closeBtn.style.minHeight="36px";
  hd.append(titleBox,closeBtn);
  pane.append(hd);

  const badge=node("span",item.qualified?t("Strict checks passed · high risk","जांच पास · फिर भी जोखिम"):item.riskState||item.riskLabel||t("Unverified / research only","असत्यापित · केवल रिसर्च"),"pill-badge");
  badge.dataset.tone=item.qualified?"ok":String(item.riskState||"").includes("Quarantined")?"bad":"warn";
  pane.append(badge);

  const cbox=node("div",undefined,"rank-contract"),cp=button("Copy CA",()=>copy(item.mint,cp));
  cbox.append(node("p",item.mint,"mint"),cp);
  pane.append(cbox);

  const pVal=isRank?item.priceUsd:((item.displayPrice&&item.displayPrice.usd!=null)?item.displayPrice.usd:(item.market&&item.market.priceUsd));
  const pAt=isRank?item.priceAt:(item.displayPrice&&item.displayPrice.at)||item.checkedAt;
  const pBlock=node("div");
  pBlock.append(node("div",price(pVal),"price"),node("small",t("Observed ","दर्ज ")+date(pAt),"muted"));
  pane.append(pBlock);

  const ichart=interactiveChart(item,{title:"Token Price & Liquidity Timeline",immediate:true});
  pane.append(ichart);

  const m=item.market||{};
  const mGrid=node("div",undefined,"rank-market");
  mGrid.append(
    metric(t("Liquidity","लिक्विडिटी"),money(isRank?item.liquidityUsd:m.liquidityUsd)),
    metric(t("Market Cap / FDV","मार्केट कैप"),money(isRank?(item.marketCap!=null?item.marketCap:item.impliedValue):(m.marketCap!=null?m.marketCap:m.fdv))),
    metric(t("5m Change","5m बदलाव"),pct(item.alpha&&item.alpha.market?item.alpha.market.change5m:m.change5m)),
    metric(t("Sell Check","बिक्री जांच"),item.sellState||(item.sellability&&item.sellability.state)||"unknown")
  );
  pane.append(mGrid);

  if(item.alpha&&item.alpha.scores){
    const gates=[["growth","Growth",30],["entry","Entry",30],["confidence","Confidence",40],["security","Security",null]];
    const sb=node("div",undefined,"rank-evidence");
    sb.append(node("strong",t("Four-Pillar Gate Audit (30/30/40)","चार-स्तरीय जांच स्कोर (30/30/40)")));
    for(const [k,lbl,minGate] of gates){
      const sc=item.alpha.scores[k];if(!sc)continue;
      const row=node("div"),top=node("div",undefined,"titleline"),bar=node("div",undefined,"bar"),fill=node("span");
      top.append(node("small",lbl+(minGate?" (min "+minGate+")":"")),node("small",sc.score+"/100"));
      fill.style.width=Math.max(0,Math.min(100,sc.score))+"%";
      if(minGate&&sc.score<minGate)fill.style.background="var(--warning)";
      bar.append(fill);
      if(minGate){const tick=node("i");tick.className="bar-tick";tick.style.left=minGate+"%";bar.append(tick);}
      row.append(top,bar);sb.append(row);
    }
    pane.append(sb);
  }

  if(item.decision){
    const rat=node("div",undefined,"rank-why");
    rat.append(node("strong",t("Entry & Research Rationale","एंट्री व रिसर्च निष्कर्ष")),node("p",[item.decision.reason,item.decision.next,item.decision.kol].filter(Boolean).join(" · ")));
    pane.append(rat);
  }
  const bKey=item.key||watchId(item);
  const bScore=data&&data.hybridIntelligence&&data.hybridIntelligence.scoresByKey&&data.hybridIntelligence.scoresByKey[bKey];
  if(bScore){
    const bBox=node("div",undefined,"rank-market");
    bBox.append(metric("Bayesian Win Posterior",(100*bScore.posteriorWinProb).toFixed(1)+"%"),metric("95% Credible Interval",(100*bScore.ciLow).toFixed(1)+"% – "+(100*bScore.ciHigh).toFixed(1)+"%"));
    pane.append(bBox);
  }
  if(item.automatedReview){
    const ar=item.automatedReview,ab=node("div",undefined,"rank-why");
    const statusText=String(ar.status||"PENDING_EVIDENCE").replaceAll("_"," ");
    const summaryText=ar.summary||((ar.checksPassed||0)+"/"+(ar.checksTotal||0)+" deterministic checks evaluated");
    ab.append(node("strong",t("Automated Multi-Provider Review","स्वचालित मल्टी-प्रोवाइडर समीक्षा")+" · "+statusText+" ("+(ar.checksPassed||0)+"/"+(ar.checksTotal||0)+")"),node("small",summaryText,"rank-meta"));
    for(const ck of (ar.checks||[]))ab.append(node("small",(ck.passed===true?"✓ ":ck.passed===false?"✕ ":"• ")+(ck.label||"Check")+": "+(ck.detail||(ck.passed===true?"Verified":ck.passed===false?"Flagged":"Pending")),"muted"));
    pane.append(ab);
  }

  const sp=item.socials||item.socialProfile||item.socialEvidence||{};
  const socBox=node("div");
  socBox.append(node("small",t("Claimed social links · unverified","सामाजिक लिंक · असत्यापित दावे"),"rank-meta"));
  const socBtns=node("div",undefined,"rank-social");
  for(const [k,lbl] of [["website","Website"],["x","X"],["telegram","Telegram"],["discord","Discord"]]){
    const a=link(lbl+" ↗",sp[k]);
    socBtns.append(a||node("span",lbl+" · missing","absent"));
  }
  socBox.append(socBtns);pane.append(socBox);

  const actRow=node("div",undefined,"actions");
  const wId=watchId(item),watched=isWatched(item);
  actRow.append(button(watched?t("★ Saved (Browser)","★ सेव्ड (ब्राउज़र)"):t("☆ Save to Browser Watchlist","☆ ब्राउज़र वॉचलिस्ट में जोड़ें"),()=>toggle(wId),watched));
  appendLinks(actRow,[["DEX Screener ↗",item.links&&item.links.dex],["Explorer ↗",item.links&&item.links.explorer],["RugCheck ↗",item.links&&item.links.rug]]);
  pane.append(actRow);
}

function renderHeartbeat(){
  const box=$("hb-rows"),nextEl=$("hb-next");if(!box)return;
  box.replaceChildren();
  for(const [c,lbl] of [["solana","SOL"],["bsc","BNB"],["ethereum","ETH"]]){
    const di=data&&data.discoveryIntelligence&&data.discoveryIntelligence[c];
    const st=apiStale?"stale":((di&&di.state)||"pending");
    const row=node("div",undefined,"hb-row"),left=node("span"),dot=node("span",undefined,"hb-dot");
    dot.dataset.state=st;left.append(dot,document.createTextNode(lbl));
    const right=node("small",st==="observed"?"Observed":st==="degraded"?"Degraded":st==="stale"?"Stale":"Pending");
    row.append(left,right);box.append(row);
  }
  if(nextEl)nextEl.textContent=data&&data.nextAlarm?(t("Next check · ","अगली जांच · ")+date(data.nextAlarm)):(data&&data.previewMode?t("Preview · cron paused","प्रीव्यू · क्रॉन रुका है"):t("Live polling active","लाइव पोलिंग चालू"));
}

function token(e){
  const a=node("article"),m=e.market||{},v=e.curveValue||{},h=e.priceRange,head=node("div",undefined,"titleline");
  const name=e.name||e.symbol||("Token "+e.mint.slice(0,6)+"…"),identity=node("div",undefined,"tokenhead");
  identity.append(node("span",name.slice(0,1).toUpperCase(),"avatar"),node("h3",name));
  head.append(identity,node("span",e.riskLabel||"Unknown / stale","risk"),button(isWatched(e)?"★":"☆",()=>toggle(watchId(e)),isWatched(e)));
  a.append(head,node("small",e.network==="bsc"?"BNB Chain":e.network==="ethereum"?"Ethereum":"Solana"),node("p",e.mint,"mint"));
  const p=(e.displayPrice&&e.displayPrice.usd!=null)?e.displayPrice.usd:(num(m.priceUsd)&&m.priceUsd>0?m.priceUsd:v.priceUsd);
  a.append(node("div",price(p),"price"),node("small",num(p)?t("Last recorded price · ","आखिरी दर्ज भाव · ")+date((e.displayPrice&&e.displayPrice.at)||(m.priceUsd!=null?e.checkedAt:v.checkedAt))+(e.displayPrice&&e.displayPrice.cached?" (cached observation)":""):t("Price research pending / provider data unavailable","भाव की जांच बाकी है")));
  if(e.researchState)a.append(node("p",e.researchState,"muted"));
  if(e.missingEvidence&&e.missingEvidence.length)a.append(node("p",e.missingEvidence.slice(0,2).join(" · "),"missing"));
  const spark=chart(h);if(spark)a.append(spark);
  const range=node("div",undefined,"range");
  range.append(metric(t("Observed low","दर्ज न्यूनतम"),h&&h.samples>=2?price(h.low):"Insufficient history"),metric(t("Observed high","दर्ज उच्चतम"),h&&h.samples>=2?price(h.high):"Insufficient history"));
  a.append(range,node("small",h?h.samples+" samples · "+h.venue+" · "+date(h.firstAt)+" – "+date(h.lastAt):"No comparable price samples yet"));
  const metrics=node("div",undefined,"metrics");
  metrics.append(metric(t("From observed low","न्यूनतम से"),h&&h.samples>=2?pct(h.fromLowPct):"—"),metric(t("Below observed high","उच्चतम से नीचे"),h&&h.samples>=2?pct(h.belowHighPct):"—"),metric(num(m.marketCap)?"DEX market cap":e.network?"FDV":"Implied supply value",money(m.marketCap!=null?m.marketCap:(v.impliedSupplyValueUsd!=null?v.impliedSupplyValueUsd:m.fdv))),metric("Creator holdings",pct(e.creatorHoldingPct)));
  a.append(metrics);
  const progress=e.onChainCurve&&e.onChainCurve.estimatedProgressPct;
  if(num(progress)){a.append(node("small","Curve progress estimate: "+pct(progress)));const bar=node("div",undefined,"bar"),fill=node("span");fill.style.width=Math.max(0,Math.min(100,progress))+"%";bar.append(fill);a.append(bar);}
  a.append(node("p","Sell check: "+((e.sellability&&e.sellability.state)||"unknown")+" · "+((e.sellability&&e.sellability.source)||"not checked"),"missing"));
  if(e.sellability&&e.sellability.checkedAt)a.append(node("small","Sell check time: "+date(e.sellability.checkedAt)+" · Not a guarantee of execution"));
  if(e.jupiterAudit)a.append(node("small","Jupiter organic score: "+(e.jupiterAudit.organicScore!=null?e.jupiterAudit.organicScore:"Unknown")+" · Verified: "+String(e.jupiterAudit.verified!=null?e.jupiterAudit.verified:"Unknown")));
  if(e.network)a.append(node("small","Pool created: "+date(e.poolCreatedAt)+" · Not token launch time · FDV: "+money(m.fdv)+" · Liquidity: "+money(m.liquidityUsd)+" · Sell tax: "+pct(e.sellability&&e.sellability.sellTax)));
  const acts=node("div",undefined,"actions"),cp=button("Copy contract",()=>copy(e.mint,cp));acts.append(button(t("Inspect dossier","डोज़ियर देखें"),()=>openDossier(watchId(e))),cp);
  appendLinks(acts,[["Bitget ↗",e.links&&e.links.bitget],["Pump.fun ↗",e.links&&e.links.pump],["DEX ↗",e.links&&e.links.dex],["Explorer ↗",e.links&&e.links.explorer]]);
  a.append(acts);
  const sp=e.socialProfile||e.socialEvidence||{},social=node("div",undefined,"actions");
  for(const [k,label] of [["website","Website"],["x","X"],["telegram","Telegram"],["discord","Discord"],["other","Other social"]]){
    const aLink=link(label+" ↗",sp[k]);
    if(aLink)social.append(aLink);
    else if(k!=="other"){const missing=node("span",label+" · not found","muted");missing.style.fontSize="12px";social.append(missing);}
  }
  a.append(node("small","Project social links · unverified claims"),social);
  for(const k of ["website","x","telegram","discord","other"]){if(sp[k]&&sp.sources&&sp.sources[k])a.append(node("small",k+": "+((sp.sourceMatches&&sp.sourceMatches[k]&&sp.sourceMatches[k].join(" + "))||sp.sources[k])));}
  if(sp.conflicts&&sp.conflicts.length)a.append(node("small","Conflicting links: "+sp.conflicts.join(", ")+" · verify independently","missing"));
  a.append(node("small","Links may be unsafe or impersonate a project. No link found does not prove none exists."));
  const detail=node("details",undefined,"detail");detail.append(node("summary",t("Full research & security","पूरी जांच और सुरक्षा")));
  for(const [k,x] of [["Mint / freeze revoked",e.authorities?String(e.authorities.mintRevoked)+" / "+String(e.authorities.freezeRevoked):"Unknown"],["Top 10 owner addresses",pct(e.holders&&e.holders.top10OwnerPct)],["Holder count",(e.holders&&e.holders.holderCount!=null)?e.holders.holderCount:"Unknown"],["Real curve reserves",num(v.realQuoteReserves)?v.realQuoteReserves+" "+v.quoteAsset:"Unknown"],["DEX liquidity",money(m.liquidityUsd)],["5m DEX volume",money(m.volume5m)],["Evidence coverage",pct(e.assessment&&e.assessment.coveragePct)+" (not safety score)"],["Insider / sniper / bundler",[e.insiderPct,e.sniperPct,e.bundlerPct].map(pct).join(" / ")],["Creator history",(e.creatorHistory&&e.creatorHistory.sampledTransactions!=null)?e.creatorHistory.sampledTransactions:"Unknown"],["Sampled unique buyers",(e.activity&&e.activity.distinctBuyers!=null)?e.activity.distinctBuyers:"Unknown"],["Creator initial buy price","Unknown — not verified"],["Risk flags",(e.assessment&&e.assessment.flags&&e.assessment.flags.join("; "))||"None recorded; risk remains unknown"],["Utility verification",(e.utilityGate&&e.utilityGate.eligible)?"Corroborated":((e.utilityGate&&e.utilityGate.reasons&&e.utilityGate.reasons.join("; "))||"Unverified")],["RugCheck",(e.thirdPartyRisk&&e.thirdPartyRisk.risks&&e.thirdPartyRisk.risks.map(x=>x.name+" ["+x.level+"]").join("; "))||"Unknown"],["Event time",date(e.chainBlockTime||e.observedAt)],["Source",e.source||"Unknown"]])detail.append(node("p",k+": "+x));
  const links=node("div",undefined,"actions");appendLinks(links,[["RugCheck ↗",e.links&&e.links.rug],["Solscan ↗",e.links&&e.links.explorer],["X claim ↗",e.socialEvidence&&e.socialEvidence.x],["Telegram claim ↗",e.socialEvidence&&e.socialEvidence.telegram],["Website claim ↗",e.socialEvidence&&e.socialEvidence.website]]);
  detail.append(links);a.append(detail);return a;
}

const guideTopics={"start":{"title":"Start here / कैसे इस्तेमाल करें","body":"1. Open New Launches to see raw discoveries. These are NOT recommendations.\n2. Open Momentum for candidates that passed preliminary filters (30 Growth / 30 Entry / 40 Confidence). Elite Gems is the stricter independently corroborated list.\n3. Tap Inspect Dossier, then Refresh if data is old. Check the exact CA, price timestamp, liquidity, holder concentration and risk flags.\n4. Save to Browser Watchlist (local to this browser) or use the Telegram Bot /watch command (separate Telegram list).\n5. Configure Telegram bot alerts safely; silence is intentional when no candidate passes all mandatory gates."},"best":{"title":"How candidates qualify / पहचान कैसे होती है","body":"Pre-DEX: confirmed event within 60 minutes; mint and freeze authorities revoked; reconciled top 10 owner addresses <=20% of supply; creator <=5%; estimated value $3k-$20k; curve 10-85%; real reserves >=$500; observed curve momentum >=10%; no recorded material risk flag. Fresh evidence required.\nDEX: observed cap $5k-$150k; liquidity >=$5k; 5m volume >=$2k; >=20 buys; buys at least 1.5x sells; price change >=5%, plus chain/holder gates.\nRanking is a rule-based screening heuristic, NOT a probability of profit."},"risk":{"title":"Security / जोखिम कैसे जांचें","body":"Verify the exact contract address using Solscan/BscScan/Etherscan and official project sources, not its name. Evidence coverage measures information completeness, not safety. Even a qualified candidate can lose its entire value. Never share a seed phrase or private key."},"trade":{"title":"Trade workflow / ट्रेड कैसे समझें","body":"GemRadar does NOT place trades or hold custody. For any independent manual action, inspect the exact contract in your own wallet, review a fresh executable quote including fees and slippage, and beware thin liquidity."},"profit":{"title":"Profit & loss / मुनाफा कैसे निकालें","body":"Gross change = (exit price / entry price - 1) × 100. Net P/L = estimated sale proceeds minus initial budget, after estimated buy/sell costs. Actual execution depends on fills, fees, slippage, and taxes."},"history":{"title":"Price history / Low, High और Growth","body":"Observed low/high come only from stored comparable venue samples (2+ samples required); they are not lifetime ATL/ATH. Cached prices are historical, not executable quotes."},"alerts":{"title":"Alerts & troubleshooting / अलर्ट","body":"Telegram bot alerts activate only when credentials are configured in Cloudflare/GitHub and production mode is enabled. Check System Health to inspect Helius, Alchemy, Bitget Web3, GoPlus, and Telegram status."}};
function calculatePlan(budget,entry,exit,buyCost=0,sellCost=0){
  const a=[budget,entry,exit,buyCost,sellCost];if(a.some(x=>typeof x!=="number"||!Number.isFinite(x))||budget<=0||entry<=0||exit<0||buyCost<0||sellCost<0||buyCost>=budget)return null;
  const units=(budget-buyCost)/entry,proceeds=units*exit-sellCost,net=proceeds-budget,breakEven=(budget+sellCost)/units;
  if([units,proceeds,net,breakEven].some(x=>!Number.isFinite(x)))return null;
  return {units,proceeds,net,returnPct:100*net/budget,breakEven,grossPct:100*(exit/entry-1)};
}
let plan={budget:"20",entry:"0.000010",exit:"0.000012",buyCost:"0.20",sellCost:"0.20"};
function guideScreen(list){
  const intro=node("article");intro.style.gridColumn="1/-1";
  intro.append(node("h2",t("Help & Onboarding · Beginner guide","सहायता व शुरुआत · गाइड")),node("p",t("GemRadar is a read-only on-chain intelligence dashboard, not a trading bot. Follow these four steps before acting on any discovery.","GemRadar केवल रिसर्च डैशबोर्ड है, ट्रेडिंग बॉट नहीं। किसी भी टोकन से पहले ये चार चरण समझें।")));
  const steps=node("div",undefined,"stats");steps.style.marginTop="12px";
  for(const [k,v] of [[t("Step 1 · Multi-Chain Discovery","चरण 1 · खोज"),t("SOL, BNB & ETH sampled pools","SOL, BNB व ETH सैंपल पूल")],[t("Step 2 · 30/30/40 Gates","चरण 2 · 30/30/40 गेट"),t("Growth, Entry & Confidence minimums","ग्रोथ, एंट्री व कॉन्फिडेंस मानक")],[t("Step 3 · Security vs Coverage","चरण 3 · सुरक्षा बनाम कवरेज"),t("Coverage != Safety guarantee","कवरेज का अर्थ सुरक्षा गारंटी नहीं")],[t("Step 4 · Watchlist & Telegram","चरण 4 · वॉचलिस्ट व टेलीग्राम"),t("Browser list separate from Telegram","ब्राउज़र सूची टेलीग्राम से अलग")]])steps.append(stat(k,v));
  intro.append(steps);list.append(intro);
  for(const item of Object.values(guideTopics)){const a=node("article"),d=node("details");d.append(node("summary",item.title));const p=node("p",item.body);p.style.whiteSpace="pre-line";d.append(p);a.append(d);list.append(a);}
  const a=node("article");a.append(node("h2",t("Paper-trade P/L calculator","पेपर-ट्रेड P/L कैलकुलेटर")),node("p",t("Enter hypothetical USD prices and costs. Illustrative arithmetic only.","काल्पनिक USD भाव और लागत दर्ज करें।")));
  const out=node("p");out.style.margin="8px 0";
  function update(){const r=calculatePlan(...["budget","entry","exit","buyCost","sellCost"].map(k=>plan[k].trim()===""?NaN:Number(plan[k])));out.textContent=r?"Estimated net P/L: $"+r.net.toFixed(2)+" ("+r.returnPct.toFixed(2)+"%) · Net proceeds: $"+r.proceeds.toFixed(2)+" · Break-even: $"+r.breakEven.toLocaleString("en-US",{maximumSignificantDigits:8,useGrouping:false}):"Enter valid positive budget and entry, nonnegative exit and costs; buy cost must be less than budget.";}
  for(const [k,label] of [["budget","Total budget (USD)"],["entry","Entry price (USD)"],["exit","Exit price (USD)"],["buyCost","Buy costs (USD)"],["sellCost","Sell costs (USD)"]]){const l=node("label",label),i=node("input");i.type="text";i.inputMode="decimal";i.value=plan[k];i.setAttribute("aria-label",label);i.oninput=()=>{plan[k]=i.value;update()};l.append(i);a.append(l);}
  out.setAttribute("aria-live","polite");a.append(out,node("small","Illustrative arithmetic only. Actual execution, slippage and taxes may differ."));update();list.append(a);
}

let rankChain="all",rankView="live",historyView="live";const rankOpen=new Set();
const chainLabel=c=>c==="bsc"?"BNB Chain":c==="ethereum"?"Ethereum":"Solana";
function rankDetail(key,label,content){const d=node("details");d.open=rankOpen.has(key);d.append(node("summary",label));d.ontoggle=()=>{if(d.open)rankOpen.add(key);else rankOpen.delete(key)};d.append(content);return d;}
function renderProviderMatrixCard(){
  const matrix=data&&data.providersMatrix;
  if(!Array.isArray(matrix)||!matrix.length)return null;
  const wrap=node("article",undefined,"rank-shell");wrap.style.gridColumn="1/-1";
  wrap.append(node("h3","Provider implementation matrix"),node("small","Live status reflects runtime credentials, cooldown state and failover chains without exposing secrets.","rank-meta"));
  const grid=node("div",undefined,"matrix-grid");
  for(const p of matrix){
    const card=node("div",undefined,"matrix-card"),head=node("div",undefined,"matrix-head"),st=node("span",String(p.state||"unknown"),"matrix-state");
    st.dataset.ok=String(p.state==="ok"||p.state==="ready"||p.category==="active");
    head.append(node("strong",p.name||p.id),st);
    card.append(head,node("small",p.role||""),node("small","Category: "+(p.category||p.state||"unknown")+(p.authenticated!=null?" · Auth: "+(p.authenticated?"configured":"missing"):"")),node("small","Chains: "+((p.chains||[]).join(", ")||"All")+(p.latencyMs!=null?" · Latency: "+p.latencyMs+"ms":"")),node("small","Failover: "+(p.failover||"None")));
    if(p.reason)card.append(node("small","Status reason: "+p.reason));
    if(p.retryAt)card.append(node("small","Retry after: "+date(p.retryAt)));
    grid.append(card);
  }
  wrap.append(grid);
  return wrap;
}

function renderHybridIntelligenceCard(){
  const hi=data&&data.hybridIntelligence,gw=data&&data.aiGateway;
  if(!hi&&!gw)return null;
  const wrap=node("article",undefined,"rank-shell");wrap.style.gridColumn="1/-1";
  wrap.append(node("h3","Autonomous Hybrid Intelligence Core & Optional AI Gateway"),node("small","Zero mandatory external LLM dependency · mathematical scoring, anomaly detection, walk-forward validation and drift rollback run natively on Cloudflare.","rank-meta"));
  const m=node("div",undefined,"metrics");
  const val=hi&&hi.validation;
  m.append(
    metric("Autonomous Skills",hi?(hi.skillCount+" / "+hi.skillCount+" active (0 LLM)"):"—"),
    metric("Bayesian Calibration",(val&&val.status)||"pending"),
    metric("Welford Anomalies",hi&&hi.anomalies?String(hi.anomalies.count||0):"—"),
    metric("External AI Gateway",gw?(gw.active?"Active ("+gw.provider+")":"Disabled (Autonomous Core)"):"Disabled")
  );
  wrap.append(m);
  if(val){
    wrap.append(node("small","Holdout Brier: "+(num(val.holdoutBrier)?val.holdoutBrier.toFixed(4):"—")+" · Baseline Brier: "+(num(val.baselineBrier)?val.baselineBrier.toFixed(4):"—")+" · Matured: "+(val.maturedCount||0)+" · Censored/Quarantined tracked: "+(val.censoredCount||0)+(val.rollbackTriggered?" · ROLLBACK ACTIVE: "+(val.rollbackReason||""):"")));
  }
  if(gw){
    wrap.append(node("small","AI Gateway: "+(gw.reason||"Disabled")+" · Budget: "+((gw.budget&&gw.budget.callsUsed)||0)+"/"+((gw.budget&&gw.budget.dailyCallLimit)||0)+" calls · Advisory only: "+String(gw.advisoryOnly)));
  }
  const rec=hi&&hi.recovery;
  if(rec&&Array.isArray(rec.actions)&&rec.actions.length){
    const rBox=node("div",undefined,"rank-evidence");
    rBox.append(node("strong","Self-Recovery Plan ("+rec.actions.length+" items)"));
    for(const a of rec.actions.slice(0,5)){
      rBox.append(node("p","["+(a.severity||"info")+"] "+a.issue+" — "+a.action+(a.autoApplied?" (Auto-applied)":"")));
    }
    wrap.append(rBox);
  }
  return wrap;
}

function renderIntelTable(rows,list){
  const wrap=node("div",undefined,"table-wrap");wrap.style.gridColumn="1/-1";
  const tbl=document.createElement("table");tbl.className="intel-table";
  const thead=document.createElement("thead"),hr=document.createElement("tr");
  for(const [lbl,cls] of [["#",""],["Token / Chain","sticky-col"],["CA",""],["Price","num"],["5m Δ","num"],["Liquidity","num"],["MCap / Value","num"],["Trend","num"],["Score","num"],["Risk",""],["",""]]){
    const th=node("th",lbl,cls);hr.append(th);
  }
  thead.append(hr);tbl.append(thead);
  const tbody=document.createElement("tbody");
  for(const e of rows){
    const tr=document.createElement("tr");
    tr.append(node("td",e.rank?"#"+e.rank:"—","rank-meta"));
    const tdTok=node("td",undefined,"sticky-col");
    tdTok.append(node("strong",e.name+(e.symbol?" · "+e.symbol:"")),node("small"," "+chainLabel(e.network),"muted"));
    tr.append(tdTok);
    const tdCa=node("td");tdCa.append(node("span",shortAddr(e.mint),"mint"));tr.append(tdCa);
    tr.append(node("td",price(e.priceUsd),"num"),node("td",pct(e.alpha&&e.alpha.market?e.alpha.market.change5m:e.momentumPct),"num"),node("td",money(e.liquidityUsd),"num"),node("td",money(e.marketCap!=null?e.marketCap:e.impliedValue),"num"));
    const tdSp=node("td",undefined,"num");const sp=chart(e.alpha&&e.alpha.priceHistory,true);tdSp.append(sp||node("small","—","muted"));tr.append(tdSp);
    const sc=num(e.alpha&&e.alpha.rankScore)?e.alpha.rankScore:e.score;
    tr.append(node("td",(sc!=null?sc+"/100":"—"),"num"));
    const tdRisk=node("td");const pill=node("span",e.qualified?"Verified":"High Risk","pill-badge");pill.dataset.tone=e.qualified?"ok":String(e.riskState||"").includes("Quarantined")?"bad":"warn";tdRisk.append(pill);tr.append(tdRisk);
    const tdAct=node("td");const b=button("Inspect",()=>openDossier(e.key||watchId(e)));b.style.minHeight="34px";b.style.padding="4px 8px";tdAct.append(b);tr.append(tdAct);
    tbody.append(tr);
  }
  tbl.append(tbody);wrap.append(tbl);list.append(wrap);
}

function rankCard(e,verified){
  const a=node("article",undefined,"rank-card"),title=node("div",undefined,"rank-title"),name=node("div"),score=node("div",undefined,"rank-score");
  name.append(node("h3",e.name+(e.symbol?" · "+e.symbol:"")),node("small",chainLabel(e.network)+(e.tied?" · tied rank":"")+(e.newEntry?" · New entry":e.previousRank!=null?" · Previous #"+e.previousRank:""),"muted"));
  score.append(document.createTextNode(num(e.alpha&&e.alpha.rankScore)?String(e.alpha.rankScore):num(e.score)?String(e.score):"—"),node("small","/100"));
  title.append(node("span",e.rank?"#"+e.rank:"—","rank-num"),name,score);
  a.append(title,node("p",verified?"Strict checks passed · not risk-free":(e.riskState!=null?e.riskState:"Unverified / high risk"),"rank-risk"),node("small","Composite rank score · not safety probability","rank-meta"));
  if(e.decision){const d=e.decision;a.append(rankDetail("why-"+e.key,"AI research reasoning",node("p",[d.reason,d.source,date(d.at),d.next,d.kol].join(" · "))));}
  const p=node("div",undefined,"rank-price");p.append(node("div",price(e.priceUsd),"price"),node("small","Observed "+date(e.priceAt),"muted"));a.append(p);
  if(e.lifecycle)a.append(node("small",e.lifecycle.replaceAll("_"," ")+" · "+(e.decisionReason!=null?e.decisionReason:""),"rank-meta"));
  if(e.lifecycle==="REFRESH_PENDING")a.append(node("p","Last known (not live): "+price(e.lastKnownPrice)+" · "+date(e.lastKnownPriceAt),"missing"));
  if(e.automatedReview){const ar=e.automatedReview,ab=node("div"),stTxt=String(ar.status||"PENDING_EVIDENCE").replaceAll("_"," "),sumTxt=ar.summary||((ar.checksPassed||0)+"/"+(ar.checksTotal||0)+" deterministic checks evaluated");ab.append(node("p",stTxt+" · "+(ar.checksPassed||0)+"/"+(ar.checksTotal||0)+" automated checks"),node("small",sumTxt,"rank-meta"));for(const ck of (ar.checks||[]))ab.append(node("p",(ck.passed===true?"✓ ":ck.passed===false?"✕ ":"• ")+(ck.label||"Check")+" — "+(ck.detail||(ck.passed===true?"Verified":ck.passed===false?"Flagged":"Pending"))));a.append(rankDetail(e.key+":autoreview","Automated multi-provider audit ("+(ar.checksPassed||0)+"/"+(ar.checksTotal||0)+")",ab));}
  if(e.socialIntelligence){const x=e.socialIntelligence,b=node("div");b.append(node("p","Claimed platforms: "+x.claimedPlatforms),node("p","Conflicting claims: "+((x.conflicts&&x.conflicts.join(", "))||"None observed")),node("p","Shared claims: "+((x.shared&&x.shared.map(y=>y.platform+" ("+y.count+" tokens)").join(", "))||"None observed")),node("small","Organic growth and identity not established. "+x.scope));a.append(rankDetail(e.key+":social-v5","Social provenance research",b));}
  if(e.walletIntelligence||e.creatorIntelligence){const evidence=node("div"),w=e.walletIntelligence,d=e.creatorIntelligence;if(w)evidence.append(node("p","Sampled buyers: "+w.sampledBuyers+" · Previously observed wallets: "+w.matchedWallets),node("p","Prior token outcomes: "+w.priorTokenObservations+" · Positive: "+w.positiveTokenObservations),node("small",w.scope+" · "+date(w.at)));if(d)evidence.append(node("p","Prior confirmed launches in retained sample: "+d.priorObservedLaunches),node("small",d.scope+" · "+date(d.at)));a.append(rankDetail(e.key+":wallet","Wallet & developer evidence",evidence));}
  if(e.alpha){
    const scores=node("div",undefined,"rank-market"),labels={security:"Security Evidence",growth:"Growth Opportunity",entry:"Entry Opportunity",confidence:"Evidence Confidence"};
    for(const [k,label] of Object.entries(labels)){const v=e.alpha.scores&&e.alpha.scores[k];scores.append(metric(label,v==null?"Unknown":v.score+"/100"));}
    a.append(scores,node("small","Confirmed token age: "+(e.alpha.tokenAgeMinutes==null?"Unknown":e.alpha.tokenAgeMinutes+"m")+" · Pool age: "+(e.alpha.poolAgeMinutes==null?"Unknown":e.alpha.poolAgeMinutes+"m"),"rank-meta"));
    const breakdown=node("div",undefined,"rank-evidence");
    for(const [k,label] of Object.entries(labels)){const v=e.alpha.scores&&e.alpha.scores[k];if(!v)continue;breakdown.append(node("h3",label+" · "+v.score+"/100"),node("small","Evidence coverage "+v.coverage+"%"));for(const b of (v.parts||[]))breakdown.append(node("p",b.label+" · "+b.points+"/"+b.max+" · "+b.status),node("small",b.detail,"muted"));}
    a.append(rankDetail(e.key+":alpha","Four-score breakdown",breakdown));
    for(const reason of (e.alpha.critical||[]))a.append(node("p","Adverse: "+reason,"missing"));
    const samples=(e&&e.series)||(e.alpha&&e.alpha.priceHistory)||[];
    if(samples.length>=2){a.append(interactiveChart(e,{title:"Sampled Price History"}));}
    const scenario=node("div"),amount=node("input"),multiple=node("select"),result=node("p");
    amount.type="number";amount.min="0";amount.value="20";amount.setAttribute("aria-label","Hypothetical position USD");multiple.setAttribute("aria-label","Hypothetical valuation multiple");
    for(const m of [2,5,10,25,50,100,201]){const opt=node("option",m+"x");opt.value=String(m);multiple.append(opt);}
    const calc=()=>{const cap=e.alpha.market&&e.alpha.market.valuation,position=Number(amount.value),m=Number(multiple.value);result.textContent=Number.isFinite(cap)&&cap>0&&amount.value!==""&&Number.isFinite(position)&&position>=0?"Future "+((e.alpha.market&&e.alpha.market.valuationKind)||"valuation")+": "+money(cap*m)+" · Hypothetical gross position: "+money(position*m):"Comparable valuation or valid position unavailable";};
    amount.oninput=calc;multiple.onchange=calc;
    scenario.append(node("p","Hypothetical USD position"),amount,multiple,result,node("small","Constant supply; gross mark value before fees, slippage and taxes. Exit liquidity is not guaranteed. Not a forecast.","muted"));calc();a.append(rankDetail(e.key+":scenario","Hypothetical upside scenarios",scenario));
  }
  const met=node("div",undefined,"rank-market");
  met.append(metric(e.valuationKind||"Market cap / implied value",money(e.marketCap!=null?e.marketCap:e.impliedValue)),metric(e.liquidityKind||"Observed liquidity",money(e.liquidityUsd)),metric("Observed low",e.low==null?"Not sampled":price(e.low)),metric("Observed high",e.high==null?"Not sampled":price(e.high)));
  a.append(met);
  const why=node("div",undefined,"rank-why");why.append(node("strong",e.rank?"Why ranked?":"Why not ranked?"),node("p",e.decisionReason||"Evidence assessment"));
  for(const reason of (e.positives||[]).slice(0,4))why.append(node("p","✓ "+reason));
  if(!(e.positives&&e.positives.length))why.append(node("p","No positive evidence recorded"));
  why.append(node("small",(e.reasons&&e.reasons.length)?e.reasons.length+" mandatory checks incomplete":"All mandatory checks passed","rank-meta"));a.append(why);
  const social=node("div",undefined,"rank-social");
  for(const [k,label] of [["website","Website"],["x","X"],["telegram","Telegram"],["discord","Discord"],["github","GitHub"]]){const l=link(label+" ↗",e.socials&&e.socials[k]);social.append(l||node("span",label+" · missing","absent"));}
  a.append(node("small","Project social claims · "+(e.socialCount!=null?e.socialCount:0)+"/3 · X badge "+((e.review&&e.review.xBadge)||"unconfirmed"),"rank-meta"),social);
  const details=node("div",undefined,"rank-evidence");
  for(const b of (e.breakdown||[])){const row=node("div"),top=node("div",undefined,"titleline"),bar=node("div",undefined,"bar"),fill=node("span");top.append(node("strong",b.label),node("span",b.points+"/"+b.max,"muted"));fill.style.width=Math.max(0,Math.min(100,100*b.points/b.max))+"%";bar.append(fill);row.append(top,bar,node("small",b.detail,"rank-meta"));details.append(row);}
  if(!(e.breakdown&&e.breakdown.length))details.append(node("p","Detailed score pending backend update."));
  a.append(rankDetail(e.key+":score","Score breakdown",details));
  const checks=node("div");
  checks.append(node("p","Sell check: "+(e.sellState||"unknown")),node("p","Holder concentration: "+pct(e.top10OwnerPct)+" · Creator: "+pct(e.creatorHoldingPct)),node("p","Organic score: "+(e.organicScore!=null?e.organicScore:"Unknown")),node("p","Pool created: "+(e.poolCreatedAt?date(e.poolCreatedAt):"Unknown")+" · Not token launch age"));
  for(const reason of (e.reasons||[]))checks.append(node("p","• "+reason,"missing"));
  if(e.socialConflicts&&e.socialConflicts.length)checks.append(node("p","Conflicting social links: "+e.socialConflicts.join(", "),"missing"));
  for(const [k,v] of Object.entries(e.socialSources||{}))checks.append(node("p",k+": "+v,"muted"));
  for(const [k,items] of Object.entries(e.socialObservations||{}))for(const s of items)checks.append(node("small",k+" · "+s.source+" · "+date(s.checkedAt)+" · claim","muted"));
  if(e.review&&e.review.sources&&e.review.sources.length){const sources=node("div",undefined,"actions");appendLinks(sources,e.review.sources.map(x=>[x.kind+" · "+x.publisher,x.url]));checks.append(sources);}
  a.append(rankDetail(e.key+":checks","Full research & missing checks",checks));
  const contract=node("div",undefined,"rank-contract"),cp=button("Copy",()=>copy(e.mint,cp));contract.append(node("p",e.mint,"mint"),cp);
  a.append(contract,node("small",e.discoverySource||"Stored observation","rank-meta"));
  const links=node("div",undefined,"actions");
  links.append(button(t("Inspect dossier","डोज़ियर देखें"),()=>openDossier(e.key||watchId(e))),button(isWatched(e)?"★ Watch":"☆ Watch",()=>toggle(e.key||watchId(e)),isWatched(e)));
  appendLinks(links,[["DEX Screener",e.links&&e.links.dex],["Explorer",e.links&&e.links.explorer],["Pump.fun",e.links&&e.links.pump],["Bitget",e.links&&e.links.bitget]]);a.append(links);return a;
}

function changeView(view,chain){
  rankView=view;rankChain=chain;
  const u=new URL(location.href);u.searchParams.set("section",view);u.searchParams.set("network",chain);u.searchParams.set("view","top10");
  history.pushState(null,"",u);render();
  if(data?.snapshotOnly&&view!=="live")load();
}
function restoreView(){
  const q=new URLSearchParams(location.search),v=q.get("section"),c=q.get("network");
  rankView=["qualified","momentum","pending","history","health","lab","refresh"].includes(v)?v:"live";
  rankChain=["solana","bsc","ethereum"].includes(c)?c:"all";
}
window.addEventListener("popstate",()=>{restoreView();tab="AI Top 10";render()});

function top10Screen(list){
  const r=data&&data.top10,head=node("article",undefined,"rank-shell");head.style.gridColumn="1/-1";
  const topMeta=node("div",undefined,"titleline");
  const titleSide=node("div");
  titleSide.append(node("h2","GemRadar Intelligence V9"),node("small","Live research shortlist · autonomous hybrid core · updated "+date((r&&r.registry&&r.registry.lastCycle&&r.registry.lastCycle.at)||(r&&r.at)),"rank-meta"));
  const toolbar=node("div",undefined,"rank-filters chain-picker");toolbar.setAttribute("role","tablist");
  for(const [k,label] of [["all","All chains"],["solana","SOL"],["bsc","BNB"],["ethereum","ETH"]]){
    const btn=button(label,()=>{changeView(rankView,k)},rankChain===k);
    btn.setAttribute("role","tab");btn.setAttribute("aria-selected",String(rankChain===k));
    toolbar.append(btn);
  }
  topMeta.append(titleSide,toolbar);
  head.append(topMeta);

  const c=rankChain==="all"?null:(r&&r.countsByChain&&r.countsByChain[rankChain]),tracked=c?Object.values(c).reduce((s,n)=>s+n,0):((r&&r.registry&&r.registry.active)!=null?r.registry.active:(r&&r.evaluated)),watchCount=c?c.WATCHLIST_ELIGIBLE:Object.values((r&&r.countsByChain)||{}).reduce((n,x)=>n+x.WATCHLIST_ELIGIBLE,0),elite=c?c.ELITE_ELIGIBLE:(r&&r.qualified);
  const cohort=r&&r.summary&&r.summary[rankChain];
  const kpis=node("div",undefined,"stats");
  for(const [label,value] of [[t("Eligible","योग्य"),apiStale?"—":rankView==="live"&&r?.publicTop10?(rankChain==="all"?r.autonomousCount:r.publicTop10ByChain?.[rankChain]?.length)??"—":(elite!=null?elite:"—")],[t("Under review","समीक्षाधीन"),watchCount!=null?watchCount:"—"],[t("Tracked","ट्रैक किए गए"),tracked!=null?tracked:"—"],[t("Fresh evidence","ताज़ा डेटा"),cohort?(cohort.freshMarket+" / "+cohort.tracked):"—"]]){kpis.append(stat(label,String(value)));}
  head.append(kpis);

  const modes=node("div",undefined,"rank-filters");
  for(const [k,label] of [["live","Top 10"],["qualified","Elite Gems"],["momentum","Momentum"],["pending","Queue"],["history","History"],["health","System Health"],["lab","Research Lab"],["refresh","Refresh Pending"]])modes.append(button(label,()=>{changeView(k,rankChain)},rankView===k));
  head.append(modes);

  const coverage=node("div",undefined,"v5-coverage");
  for(const k of ["solana","bsc","ethereum"]){
    const v=data&&data.discoveryIntelligence&&data.discoveryIntelligence[k],state=apiStale?"stale":((v&&v.state)||"pending"),b=node("button",undefined,"v5-chain");
    b.type="button";b.dataset.state=state;b.setAttribute("aria-label","Show "+chainLabel(k)+" research");b.onclick=()=>{changeView(rankView,k)};
    b.append(node("strong",k==="solana"?"SOL":k==="bsc"?"BNB":"ETH"),node("small",state==="observed"?"Observed":state==="degraded"?"Degraded":state==="stale"?"Stale":"Awaiting scan","v5-state"),node("small",(v&&v.stats&&v.stats.measured>0)?"p95 "+(v.stats.p95Ms/1000).toFixed(1)+"s · "+v.stats.measured+" samples":"Latency unmeasured"));
    const venues=r&&r.intelligence&&r.intelligence.coverage&&r.intelligence.coverage[k];
    if(venues)b.append(node("small",apiStale?"Venue data stale":venues.fresh+"/"+venues.tracked+" fresh venues"+(venues.provisional?" · "+venues.provisional+" provisional":"")));
    coverage.append(b);
  }
  head.append(coverage,node("small","Latency is sampled: SOL confirmed creations; BNB/ETH pool creation, not token birth.","rank-meta"));
  const hotInfo=r&&r.registry&&r.registry.hotCohort,stInfo=r&&r.registry&&r.registry.stageTelemetry;
  if(cohort||hotInfo){
    const f=node("div",undefined,"rank-market");
    if(hotInfo)f.append(metric("Hot cohort fresh",(hotInfo.fresh||0)+" / "+(hotInfo.total||0)+" ("+(hotInfo.freshPct||0)+"%)"));
    if(cohort)f.append(metric("Awaiting refresh / missing",cohort.marketMissing));
    if(stInfo&&(stInfo.autoVerified!=null||stInfo.partialAudits!=null||stInfo.failedRiskAudits!=null))f.append(metric("Auto-audits (ok / partial / risk)",(stInfo.autoVerified||0)+" / "+(stInfo.partialAudits||0)+" / "+(stInfo.failedRiskAudits||0)));
    head.append(f);
  }
  if(data&&data.nextAlarm&&data.infrastructure&&data.infrastructure.mode!=="normal")head.append(node("small","Next scheduled check · "+date(data.nextAlarm),"rank-meta"));
  if(r&&r.intelligence&&r.intelligence.reviewCount===0)head.append(node("p","Independent review is required for Elite Gems. Public Top 10 uses automated checks.","missing"));
  if(r&&r.intelligence&&r.intelligence.automatedReviewCount>0)head.append(node("small","Automated multi-provider audits evaluated: "+r.intelligence.automatedReviewCount+" candidates (Zero-LLM deterministic verification; manual X-badge reviews remain separate).","rank-meta"));
  head.append(node("small","No verified KOL evidence","rank-meta"));
  const budget=data&&data.infrastructure;if(budget&&budget.mode!=="normal")head.append(node("small","Infrastructure: "+budget.mode+" · research cadence reduced to preserve free usage.","missing"));
  const health=rankChain==="all"?Object.entries((data&&data.networkStatus)||{}).filter(([,v])=>v&&v.state==="degraded").map(([k])=>chainLabel(k)):((data&&data.networkStatus&&data.networkStatus[rankChain]&&data.networkStatus[rankChain].state==="degraded")?[chainLabel(rankChain)]:[]);
  if(health.length)head.append(node("small","Limited live coverage: "+health.join(", ")+". Provider recovery in progress.","missing"));
  head.append(node("small","Last evaluated: "+date((r&&r.registry&&r.registry.lastCycle&&r.registry.lastCycle.at)||(r&&r.at)),"rank-meta"));
  list.append(head);
  if(rankView==="live"&&r&&(r.summary||r.registry&&r.registry.stageTelemetry)){
    const st=r.registry&&r.registry.stageTelemetry,idRes=r.registry&&r.registry.identityResolution;
    const chItems=[];
    if(st){
      chItems.push({label:"Discovered",value:st.discovered||0,max:Math.max(1,st.discovered||1),display:String(st.discovered||0)});
      chItems.push({label:"Identities",value:st.identitiesResolved||(idRes&&idRes.resolved)||0,max:Math.max(1,st.discovered||1),display:String(st.identitiesResolved||(idRes&&idRes.resolved)||0),color:"var(--accent)"});
      chItems.push({label:"Market Fetched",value:st.marketFetched||0,max:Math.max(1,st.discovered||1),display:String(st.marketFetched||0),color:"var(--positive)"});
      chItems.push({label:"Security Checked",value:st.securityChecked||0,max:Math.max(1,st.discovered||1),display:String(st.securityChecked||0),color:"var(--info)"});
      chItems.push({label:"Auto Audited",value:st.automatedAudited||0,max:Math.max(1,st.discovered||1),display:String(st.automatedAudited||0),color:"var(--warning)"});
    }else if(r.summary){
      for(const ch of ["solana","bsc","ethereum"]){
        const x=r.summary[ch];if(!x)continue;
        chItems.push({label:chainLabel(ch),value:x.freshMarket||0,max:Math.max(1,x.tracked||1),display:(x.freshMarket||0)+"/"+(x.tracked||0)});
      }
    }
    if(chItems.length)list.append(barSvgChart("Research Progression & Active Freshness",chItems,{caption:"Genuine per-stage counts from latest Worker cycle"}));
  }

  const advanced=node("div",undefined,"rank-shell");advanced.style.gridColumn="1/-1";
  const av=node("div",undefined,"actions");
  for(const [k,label] of [["pending","Under Research / Rejected"],["history","History"]])av.append(button(label,()=>{changeView(k,rankChain)},rankView===k));
  advanced.append(av);
  if(r&&r.countsByChain){
    const summary=node("div",undefined,"rank-market");
    for(const k of ["solana","bsc","ethereum"]){const counts=r.countsByChain[k]||{},total=Object.values(counts).reduce((n,x)=>n+x,0),h=data&&data.networkStatus&&data.networkStatus[k],b=node("div",undefined,"rank-summary");b.append(node("strong",chainLabel(k)+" · "+total+" tracked"),node("small",(counts.ELITE_ELIGIBLE||0)+" eligible · "+(counts.REFRESH_PENDING||0)+" refresh pending"),node("small",(h&&h.state?h.state:"pending")+(h&&h.reason?" · "+h.reason:"")+" · "+date((h&&h.at)||(h&&h.finished))));summary.append(b);}
    advanced.append(summary);
  }
  if(r&&r.registry&&r.registry.researchPriority){
    const counts=r.registry.researchPriority.counts||{},last=r.registry.lastPrefilter,info=node("div",undefined,"rank-market");
    info.append(metric("Metadata-only queue",counts.NO_SOCIAL||0),metric("Priority research",Object.entries(counts).filter(([k])=>k!=="NO_SOCIAL").reduce((n,[,v])=>n+v,0)),metric("Ranked / watched",counts.INCUMBENT||0),metric("Last scan: deep starts",(last&&last.deepStarted!=null)?last.deepStarted:"—"));
    advanced.append(info,node("small","No-social candidates receive low-cost rechecks. Social claims are not verification.","rank-meta"));
  }
  if(r&&r.registry&&r.registry.requestMetrics){
    const m=r.registry.requestMetrics,box=node("div",undefined,"rank-market");
    box.append(metric("Provider requests (UTC hour)",m.requests||0),metric("Shared cache hits",m.cacheHits||0),metric("HTTP 429",m.rateLimits||0),metric("Local deferrals",m.deferred||0));
    advanced.append(box,node("small","Transport counters cover coordinated public providers only; RPC and other sources excluded.","rank-meta"));
  }
  const shadow=(data&&data.alphaOutcomes&&data.alphaOutcomes.calibration)||[];
  if(shadow.length){
    const box=node("div");
    for(const x of shadow)box.append(node("p",x.minutes+"m · "+(x.ready?"Research sample gate met":"Insufficient evidence")+" · "+x.train+" train / "+x.observed+" observed holdout"),node("small","Brier: "+(Number.isFinite(x.brier)?x.brier.toFixed(3):"—")+" · baseline: "+(Number.isFinite(x.baselineBrier)?x.baselineBrier.toFixed(3):"—")+" · shadow only"));
    advanced.append(rankDetail("shadow-calibration","Independent prediction research",box));
  }
  const recovery=data&&data.recovery;
  if(recovery){
    const b=node("div");b.append(node("p","Recovery status: "+(apiStale?"stale":recovery.state)),node("small","Last evaluated "+date(recovery.at)));
    for(const [k,v] of Object.entries(recovery.chains||{}))b.append(node("p",chainLabel(k)+" · market "+v.marketFeed+" · events "+v.eventFeed));
    b.append(node("p","Limited provider paths: "+((recovery.limited&&recovery.limited.length)||0)),node("small",recovery.scope));
    for(const action of (recovery.actions||[]))b.append(node("p",action));
    advanced.append(rankDetail("v51-recovery","Autonomous recovery diagnostics",b));
  }
  const aggregate=data&&data.alphaOutcomes&&data.alphaOutcomes.aggregate;
  if(aggregate){
    const b=node("div");b.append(node("p","Independent aggregate cohort: "+aggregate.tracking+" / "+aggregate.limit));
    for(const x of (aggregate.horizons||[]))b.append(node("p",x.minutes+"m · "+x.observed+"/"+x.total+" observed · "+(Number.isFinite(x.coverage)?(100*x.coverage).toFixed(1)+"%":"unmeasured")));
    b.append(node("small",aggregate.scope));
    advanced.append(rankDetail("v51-aggregate","Aggregate outcome coverage",b));
  }
  const paper=data&&data.alphaOutcomes&&data.alphaOutcomes.paper;
  if(paper){
    const box=node("div",undefined,"rank-market");
    box.append(metric("Delayed paper cohort",paper.total||0),metric("Simulated positions",paper.simulated||0),metric("Mean simulated return",Number.isFinite(paper.meanReturnPct)?paper.meanReturnPct.toFixed(2)+"%":"—"),metric("Unmeasured / blocked",(paper.total||0)-(paper.simulated||0)));
    const detail=node("div");detail.append(box,node("small","No executable fills. Assumed fees, spread, network costs and liquidity impact; independent $25 research positions, not a portfolio."));
    for(const [k,v] of Object.entries(paper.states||{}))detail.append(node("p",k+" · "+v));
    advanced.append(rankDetail("v5-paper","Delayed paper-trading research",detail));
  }
  const ledger=(data&&data.alphaOutcomes&&data.alphaOutcomes.frozenDisagreements)||[];
  if(ledger.length){
    const box=node("div");
    for(const x of ledger){
      const groups=node("div",undefined,"v5-ledger");
      for(const [k,label] of [["both","Both policies"],["existingOnly","Existing only"],["challengerOnly","Challenger only"],["neither","Neither"],["veto","Risk veto"]]){
        const v=(x.report&&x.report[k])||{},g=node("div");
        g.append(node("strong",label),node("small",(v.observed||0)+" observed / "+(v.total||0)+" total"),node("small","Positive: "+(v.positive||0)+" · Negative: "+(v.negative||0)),node("small","Mean after assumed costs: "+(Number.isFinite(v.mean)?v.mean.toFixed(2)+"%":"—")));
        groups.append(g);
      }
      box.append(node("h3",x.minutes+"m outcome window"),groups);
    }
    box.append(node("small","Hypothetical mark outcomes, not executed trades. Missing observations are not wins or losses."));
    advanced.append(rankDetail("v5-odl","Opportunity Disagreement Ledger",box));
  }
  const infra=data&&data.infrastructure;
  if(infra){
    const box=node("div"),metrics=node("div",undefined,"metrics");
    metrics.append(metric("Mode",infra.mode||"Unknown"),metric("Conservative budget used",(infra.spentUnits!=null?infra.spentUnits:"—")+" / "+(infra.researchLimit!=null?infra.researchLimit:"—")),metric("Reserved units",infra.reservedUnits!=null?infra.reservedUnits:"—"),metric("Daily SQL rows written",infra.daySqlRowsWritten!=null?infra.daySqlRowsWritten:"—"),metric("Daily SQL reads",infra.daySqlReads!=null?infra.daySqlReads:"—"),metric("SQL rows this instance",infra.reportedSqlRowsThisInstance!=null?infra.reportedSqlRowsThisInstance:"—"));
    box.append(metrics,node("p","Daily reset: "+date(infra.resetAt)),node("p","Minimum interval: "+((infra.alarmMs||0)/1000)+" sec · ranking interval: "+((infra.rankingMs||0)/1000)+" sec"),node("small","Local conservative budget, not the Cloudflare account meter. Confirmed idle checkpoints release unused reservation; a crashed reservation is not reclaimed."));
    if(infra.mode==="paced")box.append(note("Optional research deferred. Limited checks run as capacity permits."));
    if(infra.mode==="recovery-only"||infra.overrun)box.append(note("Only maintenance and commands can use the remaining reserve. Full research resumes after UTC reset if capacity permits."));
    if(num(r&&r.registry&&r.registry.exactRefreshBacklog))box.append(metric("Due without fresh venue",r.registry.exactRefreshBacklog));
    if(r&&r.intelligence&&r.intelligence.maintenance){const m=r.intelligence.maintenance;box.append(node("p","Last maintenance decision · "+m.reason+" · "+date(m.at)));}
    const fc=r&&r.intelligence&&r.intelligence.freshnessCost;
    if(fc){
      const fm=node("div",undefined,"metrics");
      fm.append(metric("Maint. passes (full/venue)",fc.fullPasses+" / "+fc.venuePasses),metric("Freshness ratio",num(fc.freshnessRatio)?(fc.freshnessRatio*100).toFixed(1)+"%":"Unavailable"),metric("Avg cycle interval",num(fc.avgIntervalMs)?(fc.avgIntervalMs/1000).toFixed(1)+"s":"Unavailable"),metric("Avg units / pass",num(fc.avgUnitsPerPass)?fc.avgUnitsPerPass.toFixed(1):"Unavailable"));
      box.append(fm,node("small","Cooldowns active: "+(fc.cooldowns!=null?fc.cooldowns:"Unavailable")+" · Freshness gate <=180s: "+(fc.withinFreshnessGate==null?"Unavailable":String(fc.withinFreshnessGate))+" · "+fc.scope));
    }
    advanced.append(rankDetail("infra-v6","Infrastructure quota controller",box));
  }
  const gate=data&&data.alphaOutcomes&&data.alphaOutcomes.promotionGate,drift=(data&&data.alphaOutcomes&&data.alphaOutcomes.driftAudit)||[],cap=data&&data.alphaOutcomes&&data.alphaOutcomes.capabilityAudit;
  if(gate||drift.length||cap){
    const gbox=node("div");
    if(gate){gbox.append(node("p","Promotion gate: "+gate.status+" · Auto-promote: "+String(gate.autoPromote)+" · Manual review required: "+String(gate.requiresManualReview)));for(const b of (gate.blockingGates||[]))gbox.append(node("small","• "+b));}
    if(cap)gbox.append(node("p","Capability audit: "+cap.compliant+" / "+cap.total+" fail-closed ("+(cap.allFailClosed?"all compliant":"review needed")+")"));
    for(const d of drift)gbox.append(node("p",d.minutes+"m longitudinal drift: "+d.status+" · early "+((d.early&&d.early.observed)||0)+" / recent "+((d.recent&&d.recent.observed)||0)),node("small",d.ready?"Win-rate shift: "+(d.winRateShift>=0?"+":"")+(d.winRateShift*100).toFixed(1)+"pp":d.scope));
    advanced.append(rankDetail("mission11-governance","Capability audit, drift & promotion gate",gbox));
  }
  const dd=node("div");
  if(r&&r.registry&&r.registry.refresh)dd.append(node("p","Registry refresh: "+r.registry.refresh.chain+" · "+r.registry.refresh.state+" · "+(r.registry.refresh.refreshed||0)+"/"+(r.registry.refresh.requested||0)+" · "+date(r.registry.refresh.at)));
  for(const [k,v] of Object.entries((data&&data.providerHealth)||{}))dd.append(node("p",k+" · "+((v&&v.state)||"pending")+(v&&v.reason?" · "+v.reason:"")));
  const q=data&&data.profileDiscoveryStatus;if(q)dd.append(node("p","Public profiles: "+(q.profiles||"unknown")+" · Pools: "+(q.pools||"unknown")));
  for(const [k,v] of Object.entries((data&&data.eventDiscovery)||{})){if(v)dd.append(node("p",chainLabel(k)+" finalized pair events: "+v.state+" · "+(v.received||0)+" received · "+(v.scannedBlocks!=null?v.scannedBlocks:"—")+" blocks · skipped "+(v.skipped!=null?v.skipped:"unknown")+" · "+date(v.at)),node("small",v.reason||"Bounded wrapped-native V2 pair discovery; not complete or instant token creation coverage."));}
  advanced.append(rankDetail("providers","Data provider health",dd));
  const details=rankDetail("advanced-rank","Advanced Research & History",advanced);details.style.gridColumn="1/-1";details.className="panel";
  if(["refresh","pending","history","lab","health"].includes(rankView))details.open=true;
  const addAdvanced=()=>list.append(details);

  if(data&&data.previewMode)list.append(note("Preview mode: scheduled background jobs and Telegram delivery are disabled. Production secrets remain in GitHub Actions and Cloudflare; unavailable live data is shown honestly without fabrication.","warn"));
  if(rankView==="lab"||rankView==="health"){
    const title=node("article",undefined,"rank-shell");title.style.gridColumn="1/-1";
    title.append(node("h2",rankView==="lab"?"Research Lab":"System Health"),node("small",rankView==="lab"?"Prospective outcomes, calibrated predictions and delayed paper research.":"Current chain coverage, provider adapters and coordinated telemetry."));
    list.append(title);
    if(rankView==="health"){
      const af=data&&data.activeFreshness,hot=r&&r.registry&&r.registry.hotCohort,idRes=(data&&data.identityResolution)||(data&&data.top10&&data.top10.registry&&data.top10.registry.identityResolution),tgLat=data&&data.telegram&&data.telegram.latency,inf=data&&data.infrastructure,bd=inf&&inf.budgetBreakdown;
      const summaryCard=node("article",undefined,"rank-shell");summaryCard.style.gridColumn="1/-1";
      const rs=data&&data.refreshSchedule;
      summaryCard.append(node("h3",t("Data update pending","डेटा अपडेट लंबित")),node("p",(rs&&rs.overallLabel)||"Data update pending"),node("small",rs?("Actual cadence: "+rs.actualCadence+" · Display poll: "+Math.round((rs.displayPollIntervalMs||30000)/1000)+"s cached snapshot"):""));
      list.append(summaryCard);
      const advWrap=node("details",undefined,"adv-diag");
      advWrap.append(node("summary","Advanced Diagnostics — Provider Health, Latency, Quotas & SQL Writes"));
      const advBody=node("div",undefined,"adv-diag-body");
      const hItems=[];
      if(af)hItems.push({label:"Active Freshness",value:af.pct||0,max:100,display:(af.fresh||0)+"/"+(af.total||0)+" ("+(af.pct||0)+"%)",color:"var(--positive)"});
      if(hot)hItems.push({label:"Hot Cohort Fresh",value:hot.freshPct||0,max:100,display:(hot.fresh||0)+"/"+(hot.total||0)+" ("+(hot.freshPct||0)+"%)",color:"var(--positive)"});
      if(idRes)hItems.push({label:"Identity Engine",value:idRes.pct||0,max:100,display:(idRes.resolved||0)+"/"+(idRes.total||0)+" ("+(idRes.pct||0)+"%)",color:"var(--accent)"});
      const spentVal=(bd&&bd.researchSpent!=null)?bd.researchSpent:(bd&&bd.totalSpent!=null)?bd.totalSpent:(inf&&inf.spentUnits!=null)?inf.spentUnits:0;
      const limitVal=(bd&&bd.researchLimit!=null)?bd.researchLimit:(inf&&inf.researchLimit!=null)?inf.researchLimit:30000;
      if(bd||inf)hItems.push({label:"30k Budget Used",value:spentVal,max:Math.max(1,limitVal),display:spentVal+"/"+limitVal});
      if(tgLat){
        const w50=(tgLat.postWebhook&&tgLat.postWebhook.p50Ms!=null)?tgLat.postWebhook.p50Ms:tgLat.p50Ms;
        const w95=(tgLat.postWebhook&&tgLat.postWebhook.p95Ms!=null)?tgLat.postWebhook.p95Ms:tgLat.p95Ms;
        const latMax=Math.max(2000,w95||2000,(tgLat.preWebhook&&tgLat.preWebhook.p95Ms)||0);
        hItems.push({label:"TG Worker p50",value:w50||0,max:latMax,display:(w50!=null?w50+"ms":"—"),color:"var(--info)"},{label:"TG Worker p95",value:w95||0,max:latMax,display:(w95!=null?w95+"ms":"—"),color:"var(--warning)"});
        if(tgLat.preWebhook&&tgLat.preWebhook.count>0){
          hItems.push({label:"TG Queue p50",value:tgLat.preWebhook.p50Ms||0,max:latMax,display:(tgLat.preWebhook.p50Ms!=null?tgLat.preWebhook.p50Ms+"ms":"—"),color:"var(--muted)"},{label:"TG Queue p95",value:tgLat.preWebhook.p95Ms||0,max:latMax,display:(tgLat.preWebhook.p95Ms!=null?tgLat.preWebhook.p95Ms+"ms":"—"),color:"var(--muted)"});
        }
      }
      if(hItems.length)advBody.append(barSvgChart("Operational Health & Telegram Latency Telemetry",hItems,{caption:"Live Worker metrics · Worker vs pre-webhook queue separated"}));
      const hybridCard=renderHybridIntelligenceCard();if(hybridCard)advBody.append(hybridCard);
      const matrixCard=renderProviderMatrixCard();if(matrixCard)advBody.append(matrixCard);
      advBody.append(details);
      advWrap.append(advBody);
      list.append(advWrap);
      return;
    }
    if(rankView==="lab"){
      const hybridLab=renderHybridIntelligenceCard();if(hybridLab)list.append(hybridLab);
    }
    if(rankView==="lab"&&data&&data.alphaOutcomes&&data.alphaOutcomes.aggregate&&Array.isArray(data.alphaOutcomes.aggregate.horizons)){
      const labItems=data.alphaOutcomes.aggregate.horizons.map(h=>({label:h.minutes+"m Horizon",value:h.observed||0,max:Math.max(1,h.total||1),display:(h.observed||0)+"/"+(h.total||0)+" ("+(Number.isFinite(h.coverage)?(100*h.coverage).toFixed(0)+"%":"—")+")",color:"var(--positive)"}));
      list.append(barSvgChart("Prospective Horizon Outcome Coverage",labItems,{caption:"Observed vs tracked cohort per elapsed window"}));
    }
    addAdvanced();
    return;
  }
  if(!r){list.append(note("Ranking data unavailable."));addAdvanced();return;}
  if(apiStale){list.append(note("Live API unavailable or stale. Cached ranking hidden; refresh to recover.","warn"));if(!["history","refresh"].includes(rankView)){addAdvanced();return;}}
  if(["refresh","pending","history"].includes(rankView))addAdvanced();
  if(rankView==="history"){
    const ds=(r.decisions&&r.decisions.length)?r.decisions.filter(x=>rankChain==="all"||x.key.startsWith(rankChain+":")):[];
    const hasHist=(data.top10LiveHistory&&data.top10LiveHistory.length)||(data.top10History&&data.top10History.length);
    if(!ds.length&&!hasHist){list.append(note("No ranking decisions recorded yet."));return;}
    if(r.decisions&&r.decisions.length){
      const pts=ds.filter(x=>x.at&&num(x.newComposite)).map(x=>({at:x.at,price:x.newComposite}));
      if(pts.length>=2){const hc=interactiveChart(pts,{title:"Decision Composite Timeline",immediate:true});hc.style.gridColumn="1/-1";list.append(hc);}
      if(!ds.length)list.append(note("No ranking decisions recorded for this chain yet."));
      for(const d of ds){const a=node("article",undefined,"rank-history-row");a.append(node("h3",d.code.replaceAll("_"," ")),node("p",d.key,"mint"),node("small",date(d.at)+" · "+(d.view||"cohort")),node("p","Rank "+(d.oldRank!=null?d.oldRank:"—")+" → "+(d.newRank!=null?d.newRank:"—")+" · Composite "+(d.oldComposite!=null?d.oldComposite:"—")+" → "+(d.newComposite!=null?d.newComposite:"—")),node("p",d.reason||"Evidence gap"),node("small",d.challenger?"Challenger: "+d.challenger.key+" · "+d.challenger.score:""));list.append(a);}
    }
    if(hasHist){
      const toggleBox=node("div",undefined,"actions");toggleBox.style.gridColumn="1/-1";
      for(const [k,label] of [["live","Live shortlist changes"],["verified","Strict verified changes"]])toggleBox.append(button(label,()=>{historyView=k;render()},historyView===k));
      list.append(toggleBox);
      const h=historyView==="live"?(data.top10LiveHistory||[]):(data.top10History||[]);
      if(!h.length)list.append(note("No ranking changes recorded for this view."));
      for(const x of h){const a=node("article",undefined,"rank-history-row");a.append(node("h3",date(x.at)),node("p","Entered: "+((x.entered||[]).map(e=>e.name).join(", ")||"None")),node("p","Removed: "+((x.removed||[]).map(e=>e.name).join(", ")||"None")),node("p","Rank changes: "+((x.moved||[]).map(e=>e.name+" "+e.from+" → "+e.to).join(", ")||"None")));list.append(a);}
    }
    return;
  }
  if(rankView==="live"&&Array.isArray(r.publicTop10)){
    const ranked=rankChain==="all"?r.publicTop10:r.publicTop10ByChain?.[rankChain]||[];
    const q=$("search").value.trim().toLowerCase();
    const visible=ranked.filter(e=>e.autonomousQualified===true&&e.publicExpiresAt>Date.now()&&
      [e.name,e.mint,e.symbol].some(x=>String(x||"").toLowerCase().includes(q)));
    list.append(node("h2",t("Public Top 10","पब्लिक टॉप 10")));
    list.append(note("Public Top 10 contains autonomous research-qualified opportunities (no manual project review required). Mandatory security, liquidity, market evidence, and risk checks remain enforced."));
    if(!visible.length)list.append(note(q?"No matching token.":t("No token currently passes every public check. Open the research queue for details.","अभी कोई टोकन सभी जाँचों में पास नहीं हुआ। विवरण के लिए रिसर्च सूची खोलें।")));
    for(const e of visible){
      const card=node("article",undefined,"rank-shell");
      card.dataset.expires=String(e.publicExpiresAt);
      card.style.overflowWrap="anywhere";
      card.append(node("strong","#"+e.rank+" · "+e.name+" · "+e.network),
        node("p",price(e.priceUsd)+" · "+t("Liquidity","लिक्विडिटी")+" "+price(e.liquidityUsd)),
        node("small",t("Automated checks","स्वचालित जाँच")+" · "+date(e.priceAt)),
        node("div",e.mint,"muted"));
      const actions=node("div",undefined,"actions");
      const copyButton=button(t("Copy","कॉपी"),()=>copy(e.mint,copyButton));
      actions.append(button(t("Inspect dossier","डोज़ियर देखें"),()=>openDossier(e.key||watchId(e))),
        button(isWatched(e)?"★ Watch":"☆ Watch",()=>toggle(e.key||watchId(e)),isWatched(e)),copyButton);
      card.append(actions);
      list.append(card);
    }
    addAdvanced();return;
  }
  const snapshot=r.views&&r.views[rankChain];
  const kind=rankView==="qualified"?"gems":rankView;
  let rows;
  if(rankView==="refresh"){
    rows=rankChain==="all"?r.refresh:(r.refreshByChain&&r.refreshByChain[rankChain]);
  }else if(rankView==="pending"){
    rows=rankChain==="all"?r.pending:(r.pendingByChain&&r.pendingByChain[rankChain]);
  }else if(rankView==="live"){
    const pub=rankChain==="all"?r.publicTop10:(r.publicTop10ByChain&&r.publicTop10ByChain[rankChain]);
    const snapLive=(snapshot&&snapshot.live)||[];
    const seen=new Set();
    rows=[];
    for(const e of [...(Array.isArray(pub)?pub:[]),...snapLive]){
      if(!e)continue;
      const k=e.key||((e.network||"")+":"+e.mint);
      if(seen.has(k))continue;
      if(e.decision&&e.decision.expires&&e.decision.expires<=Date.now())continue;
      if((e.qualified||e.autonomousQualified||(e.decision&&e.decision.state==="eligible"))){seen.add(k);rows.push(e);}
    }
  }else{
    rows=((snapshot&&snapshot[kind])||[]).filter(e=>e.qualified&&e.decision&&e.decision.state==="eligible"&&e.decision.expires>Date.now());
  }
  if(!snapshot&&!(rankView==="live"&&Array.isArray(r.publicTop10)&&r.publicTop10.length))list.append(note("Verified snapshot unavailable. Rankings hidden until the service recovers.","warn"));
  const query=$("search").value.trim().toLowerCase();rows=(rows||[]).filter(e=>!query||[e.name,e.mint].some(x=>String(x!=null?x:"").toLowerCase().includes(query)));
  const heading=node("div",undefined,"rank-toplabel");heading.append(node("h2",rankView==="live"?"Public Top 10":rankView==="momentum"?"Momentum opportunities":rankView==="qualified"?"Elite Gems":rankView==="refresh"?"Refresh pending":"Research queue"),node("small",rows.length+" shown"));
  list.append(heading);
  list.append(note(rankView==="live"?"Public Top 10 contains autonomous research-qualified opportunities (no manual project review required). Mandatory security, liquidity, market evidence, and risk checks remain enforced.":rankView==="momentum"?"Positive 5-minute price change accelerating versus the previous comparable window.":rankView==="refresh"?"Refresh pending: retained research records, not current eligible rankings.":rankView==="pending"?"Research queue: incomplete observations, not picks.":"Elite Gems additionally require independent project review on top of mandatory automated security and market checks."));
  if(!rows.length){
    list.append(note(query?"No matching token in this view.":rankView==="qualified"?"No token passes all mandatory security checks plus independent project review yet.":rankView==="momentum"?"No eligible token has fresh positive 5-minute price-change evidence. Missing market data is not a momentum signal.":"No fresh autonomous research-qualified observation in this view yet. Mandatory security, liquidity, and market checks remain enforced."));
    if(!query&&rankView==="live"){const quick=node("div",undefined,"v5-help");quick.append(button("See retained candidates",()=>{rankView="refresh";render()}),button("See research queue",()=>{rankView="pending";render()}));list.append(quick);}
    if(!query&&["live","qualified","momentum"].includes(rankView)&&cohort){
      const why=node("article",undefined,"rank-shell");why.style.gridColumn="1/-1";
      why.append(node("h3","Why no candidates?"),node("p",cohort.marketMissing+" of "+cohort.tracked+" tracked records lack fresh market observations."));
      const m=node("div",undefined,"rank-market");
      for(const [k,v] of Object.entries(cohort.thresholds||{}))m.append(metric(k[0].toUpperCase()+k.slice(1)+" below "+v.minimum,v.below));
      m.append(metric("Risk excluded",cohort.quarantined));why.append(m,node("small","Reasons can overlap. Provider recovery and research continue; no filler tokens.","rank-meta"));list.append(why);
      if(cohort.recent&&cohort.recent.length){
        const h=node("div",undefined,"rank-toplabel");h.append(node("h2","Recent research — not picks"),node("small","Unverified · not ranked"));list.append(h);
        for(const e of cohort.recent){
          const a=node("article",undefined,"rank-card");
          a.append(node("h3",e.name||"Unnamed token"),node("small",chainLabel(e.chain)+" · "+((e.state||"Research pending").replaceAll("_"," ").toLowerCase())),node("p",e.mint,"mint"),metric("Fresh observed price",num(e.priceUsd)?price(e.priceUsd):"Unavailable"),node("small","Last observed: "+date(e.lastSeen)));
          const actions=node("div",undefined,"actions");actions.append(button("Copy address",()=>copy(e.mint,actions.firstChild)),button("Open research queue",()=>{changeView(e.state==="REFRESH_PENDING"?"refresh":"pending",rankChain)}));
          a.append(actions);list.append(a);
        }
      }
    }
    if(!["refresh","pending","history"].includes(rankView))addAdvanced();
    return;
  }
  if(["live","qualified","momentum"].includes(rankView))renderIntelTable(rows,list);
  for(const e of rows){
    const card=rankCard(e,e.qualified===true);
    if(rankView==="momentum")card.prepend(node("p","Observed 5m change: "+pct(e.momentumPct),"positive"));
    if(rankView==="live")card.prepend(node("small",e.qualified===true?"ELITE GEMS · independently reviewed":(e.autonomousQualified||(e.decision&&e.decision.state==="eligible"))?"PUBLIC TOP 10 · autonomous research-qualified":"WATCHLIST · pending checks","rank-meta"));
    list.append(card);
  }
  if(!["refresh","pending","history"].includes(rankView))addAdvanced();
}

function renderSkeletons(list){
  const wrap=node("div",undefined,"skeleton-grid");
  for(let i=0;i<4;i++){
    const c=node("div",undefined,"skel-card");
    const l1=node("div",undefined,"skel-line");l1.style.width="48%";
    const l2=node("div",undefined,"skel-line");l2.style.width="82%";
    const l3=node("div",undefined,"skel-line");l3.style.width="64%";
    c.append(l1,l2,l3);wrap.append(c);
  }
  list.append(wrap);
}

function renderNavControls(){
  const activeTab=tab==="AI Top 10"&&rankView==="qualified"?"Gems":tab==="AI Top 10"&&rankView==="momentum"?"Momentum":tab==="AI Top 10"&&rankView==="lab"?"Research Lab":tab==="AI Top 10"&&rankView==="health"?"System Health":tab;
  const rail=$("rail-nav");
  if(rail){
    rail.replaceChildren(...railItems.map(([key,enLabel,hiLabel])=>{
      const b=button(t(enLabel,hiLabel),()=>setTab(key));
      b.className="nav-item";
      if(activeTab===key)b.setAttribute("aria-current","page");
      return b;
    }));
  }
  $("tabs").replaceChildren(...tabs.map(k=>button(t(k,names[k]),()=>setTab(k),activeTab===k)));
  const bottomBtns=["AI Top 10","New","Watchlist","System Health"].map(k=>button(k==="System Health"?t("Health","स्थिति"):t(k==="AI Top 10"?"Top 10":k,names[k]),()=>setTab(k),activeTab===k));
  bottomBtns[0].textContent=t("Dashboard","डैशबोर्ड");
  bottomBtns.push(button(t("More","अधिक"),()=>{moreOpen=!moreOpen;renderMoreSheet();},moreOpen));
  $("bottom").replaceChildren(...bottomBtns);
  renderMoreSheet();
  const advancedNav=$("advanced-nav");const open=advancedNav.open;
  advancedNav.replaceChildren(node("summary",t("More research tools","अतिरिक्त रिसर्च टूल्स")));
  const extra=node("div",undefined,"actions");
  for(const k of ["New","Watchlist","Security","Research","Migration","Utility","Alerts","Status","Help"])extra.append(button(t(k,names[k]),()=>setTab(k),tab===k));
  advancedNav.append(extra);advancedNav.open=open;
}

function renderMoreSheet(){
  const sheet=$("more-sheet");if(!sheet)return;
  if(!moreOpen){sheet.hidden=true;return;}
  sheet.hidden=false;
  sheet.replaceChildren(node("strong",t("Additional Views","अन्य सेक्शन")));
  const grid=node("div",undefined,"actions");
  for(const k of ["Gems","Momentum","News","Research Lab","Token","Brand Kit","Help","Admin"])grid.append(button(t(k,names[k]),()=>setTab(k),false));
  sheet.append(grid);
}

const BRAND_DOWNLOADS=[
  ["GemRadarAI-Brand-Kit.zip","Complete Brand Kit (ZIP)","All assets","ZIP","dark","GemRadarAI-Master-Logo.webp",false],
  ["GemRadarAI-Brand-Guidelines.md","Brand Guidelines Manual","Markdown","MD","dark","GemRadarAI-Horizontal-Logo.png",false],
  ["GemRadarAI-Master-Logo.png","Master Logo (Titanium / Obsidian)","2048×2048","PNG","dark","GemRadarAI-Master-Logo.webp",false,"svg/GemRadarAI-Master-Logo.svg","GemRadarAI-Master-Logo.webp"],
  ["GemRadarAI-Transparent-Logo.png","Transparent Emblem","2048×2048","PNG (RGBA)","checker","GemRadarAI-Transparent-Logo.png",false,"svg/GemRadarAI-Transparent-Logo.svg"],
  ["GemRadarAI-Monochrome-Logo.png","Monochrome (White on Black)","2048×2048","PNG","dark","GemRadarAI-Monochrome-Logo.png",false,"svg/GemRadarAI-Monochrome-Logo.svg"],
  ["GemRadarAI-Monochrome-Black-on-White.png","Monochrome (Black on White)","2048×2048","PNG","light","GemRadarAI-Monochrome-Black-on-White.png",false,"svg/GemRadarAI-Monochrome-Black-on-White.svg"],
  ["GemRadarAI-Horizontal-Logo.png","Horizontal Lockup (Dark)","2400×640","PNG","dark","GemRadarAI-Horizontal-Logo.png",false,"svg/GemRadarAI-Horizontal-Logo.svg"],
  ["GemRadarAI-Horizontal-Transparent.png","Horizontal Lockup (Transparent)","2400×640","PNG (RGBA)","checker","GemRadarAI-Horizontal-Transparent.png",false,"svg/GemRadarAI-Horizontal-Transparent.svg"],
  ["GemRadarAI-Horizontal-Light.png","Horizontal Lockup (Light)","2400×640","PNG","light","GemRadarAI-Horizontal-Light.png",false,"svg/GemRadarAI-Horizontal-Light.svg"],
  ["GemRadarAI-X-Profile.png","X / Telegram Profile Avatar","1024×1024","PNG","dark","GemRadarAI-X-Profile.webp",true,"svg/GemRadarAI-X-Profile.svg","GemRadarAI-X-Profile.webp"],
  ["GemRadarAI-X-Banner.png","X Header Banner","1500×500","PNG","dark","GemRadarAI-X-Banner.webp",false,"svg/GemRadarAI-X-Banner.svg","GemRadarAI-X-Banner.webp"],
  ["GemRadarAI-PumpFun-Token.png","Pump.fun Token Art (Symbol Only)","1024×1024","PNG","dark","GemRadarAI-PumpFun-Token.webp",true,"svg/GemRadarAI-PumpFun-Token.svg","GemRadarAI-PumpFun-Token.webp"],
  ["GemRadarAI-GRADAR-Token.png","$GRADAR Token Art (Ticker Edition)","1024×1024","PNG","dark","GemRadarAI-GRADAR-Token.webp",false,"svg/GemRadarAI-GRADAR-Token.svg","GemRadarAI-GRADAR-Token.webp"],
  ["GemRadarAI-Launch-Announcement.png","Launch Announcement (16:9)","1920×1080","PNG","dark","GemRadarAI-Launch-Announcement.webp",false,"svg/GemRadarAI-Launch-Announcement.svg","GemRadarAI-Launch-Announcement.webp"],
  ["og-image.png","OpenGraph Share Card","1200×630","PNG","dark","og-image.webp",false,null,"og-image.webp"],
  ["favicon.ico","Multi-Size Favicon","16/32/48","ICO","dark","favicon-32x32.png",false],
  ["favicon.svg","Vector Favicon","Scalable","SVG","checker","favicon.svg",false],
  ["apple-touch-icon.png","Apple Touch Icon","180×180","PNG","dark","apple-touch-icon.png",false]
];
const BRAND_SWATCHES=[
  ["Matte Obsidian","#0A0B0E"],["Deep Graphite","#111318"],["Anodized Slate","#1A1F28"],
  ["Titanium Light","#E8ECF2"],["Titanium Mid","#BFC8D4"],["Steel Slate","#7B8696"],
  ["Precision Emerald","#10B981"],["Radar Cyan","#38BDF8"]
];
function dlLink(label,file){
  const a=node("a",label,"action");
  a.href="/brand/"+file+"?download=1";
  a.setAttribute("download",file.split("/").pop());
  return a;
}
function getWalletProvider(){
  if(typeof window==="undefined")return null;
  if(window.phantom&&window.phantom.solana&&typeof window.phantom.solana.connect==="function")return {name:"Phantom",provider:window.phantom.solana};
  if(window.solflare&&typeof window.solflare.connect==="function")return {name:"Solflare",provider:window.solflare};
  if(window.solana&&window.solana.isPhantom&&typeof window.solana.connect==="function")return {name:"Phantom",provider:window.solana};
  return null;
}
function updateWalletButton(){
  const b=$("wallet-btn");if(!b)return;
  if(walletPubkey){
    b.textContent=(walletProviderName||"SOL")+": "+shortAddr(walletPubkey);
    b.dataset.connected="true";
    b.title="Connected read-only ("+walletPubkey+"). Click to disconnect.";
  }else{
    b.textContent="Connect Wallet";
    b.dataset.connected="false";
    b.title="Read-only Phantom or Solflare connection. Never asks for seed phrases or private keys.";
  }
}
async function toggleWallet(){
  const found=getWalletProvider();
  if(walletPubkey){
    try{if(found&&typeof found.provider.disconnect==="function")await found.provider.disconnect();}catch{}
    walletPubkey=null;walletProviderName=null;updateWalletButton();
    if(tab==="Token")render();
    return;
  }
  if(!found){
    const msg="No Phantom or Solflare browser wallet detected. GemRadar AI never asks for seed phrases or private keys.";
    if(tab==="Token"){tokenData=tokenData||{};render();}
    const b=$("wallet-btn");if(b){b.textContent="Install Phantom/Solflare";b.title=msg;setTimeout(updateWalletButton,3500);}
    return;
  }
  try{
    const resp=await found.provider.connect();
    const pk=resp&&resp.publicKey?resp.publicKey.toString():(found.provider.publicKey?found.provider.publicKey.toString():null);
    if(valid(pk)){walletPubkey=pk;walletProviderName=found.name;}
  }catch{}
  updateWalletButton();
  if(tab==="Token")render();
}
async function loadTokenData(){
  try{
    const r=await fetch("/api/token",{cache:"no-store",signal:AbortSignal.timeout(8000)});
    if(!r.ok)throw Error();
    const j=await r.json();
    if(j&&j.identity)tokenData=j;
  }catch{}
  if(tab==="Token")render();
}
function renderTokenScreen(list){
  const s=tokenData||{
    launched:false,status:"pre-launch",statusLabel:"Token Not Yet Launched",verified:false,buyEnabled:false,
    identity:{name:"GemRadar AI",symbol:"GRADAR",ticker:"$GRADAR",network:"Solana",launchpad:"Pump.fun",proposedSupply:1000000000,proposedSupplyLabel:"1,000,000,000 (proposed · verify before launch)",mintAddress:null},
    market:{priceUsd:null,marketCapUsd:null,fdvUsd:null,liquidityUsd:null,volume24hUsd:null,holders:null,bondingCurveProgressPct:null,source:null,fetchedAt:null},
    tokenomics:{verifiedOnChain:false,totalSupply:null,circulatingSupply:null,founderHoldingsPct:null,publicOrCurveAllocationPct:null,mintAuthorityStatus:"unknown",freezeAuthorityStatus:"unknown",top10HolderConcentrationPct:null,vestingStatus:"not-applicable-prelaunch",vestingProofUrl:null,note:"Token has not been launched. Allocations, circulating supply, authorities, and locking status will only be published after verified on-chain deployment."},
    links:{solscan:null,pumpFun:null,dexScreener:null,geckoTerminal:null},
    roadmap:[
      {phase:"Phase 1 · Identity & Brand System",status:"completed",detail:"Official visual identity, SVG/PNG/WebP assets, favicons, brand guidelines, and downloadable brand kit."},
      {phase:"Phase 2 · Website & Social Integration",status:"completed",detail:"Unified brand identity, top-bar & footer official links, $GRADAR hub, and read-only wallet UI."},
      {phase:"Phase 3 · Verified Launch Readiness",status:"pending",detail:"Owner authorization required before any contract deployment, mint verification, or live activation."},
      {phase:"Phase 4 · Optional Token-Gated Research",status:"planned",detail:"Future opt-in membership tiers for advanced analytics, custom alerts, and whale intelligence."}
    ],
    utility:[
      {feature:"Public multi-chain dashboard (SOL / BNB / ETH)",status:"implemented",detail:"Available now in read-only mode without holding any token."},
      {feature:"Telegram AI Bot research & risk audits",status:"implemented",detail:"Available via @GemRadarPawanBot with transparent evidence reporting."},
      {feature:"Read-only Phantom / Solflare wallet connect",status:"implemented",detail:"Public-key connection only; never requests seed phrases or private keys."},
      {feature:"Advanced multi-chain research alerts",status:"planned",detail:"Future optional token-gated feature; not yet active."},
      {feature:"Custom whale & wallet intelligence cohorts",status:"planned",detail:"Future optional token-gated feature; not yet active."},
      {feature:"Extended historical outcome archive",status:"planned",detail:"Future optional token-gated feature; not yet active."},
      {feature:"Priority Telegram alert channels",status:"planned",detail:"Future optional token-gated feature; not yet active."}
    ],
    independenceNotice:"The official $GRADAR token is strictly separated from GemRadar AI's independent V9 token rankings and scoring engine. It receives zero preferential scoring, ranking boosts, fake volume, or guaranteed return claims.",
    riskDisclosure:"Digital assets carry substantial risk of loss. Nothing on GemRadar AI constitutes financial, legal, or investment advice."
  };
  const hero=node("section",undefined,"token-hero");
  const artBox=node("div",undefined,"token-art-box");
  const artImg=node("img",undefined,"token-art-img");
  artImg.src=tokenArtMode==="ticker"?"/brand/GemRadarAI-GRADAR-Token.webp":"/brand/GemRadarAI-PumpFun-Token.webp";
  artImg.alt=tokenArtMode==="ticker"?"$GRADAR ticker medallion artwork":"$GRADAR symbol-only Pump.fun artwork";
  artImg.dataset.crop=tokenArtMode==="symbol"?"circle":"square";
  artImg.onerror=()=>{artImg.onerror=null;artImg.src=tokenArtMode==="ticker"?"/brand/GemRadarAI-GRADAR-Token.png":"/brand/GemRadarAI-PumpFun-Token.png";};
  const sw=node("div",undefined,"token-switch");
  sw.append(button("Symbol-only",()=>{tokenArtMode="symbol";render();},tokenArtMode==="symbol"),button("Ticker art",()=>{tokenArtMode="ticker";render();},tokenArtMode==="ticker"));
  artBox.append(artImg,sw);

  const info=node("div",undefined,"hero-copy");
  const st=node("span",s.statusLabel||"Token Not Yet Launched","token-status-line");
  st.dataset.live=String(Boolean(s.launched));
  info.append(
    st,
    node("h2",s.identity.ticker+" — Official Token Hub"),
    node("p",s.launched?"Verified on-chain deployment on "+s.identity.network+". Market observations come strictly from live public feeds; stale or unavailable fields are labeled explicitly.":"Proposed Solana token via "+s.identity.launchpad+". No official contract address has been published yet. Do not buy impostor tokens.")
  );
  const ctas=node("div",undefined,"hero-ctas");
  if(s.launched&&s.buyEnabled&&s.links&&s.links.pumpFun){
    const buyA=link("Buy on Pump.fun",s.links.pumpFun);if(buyA){buyA.className="action hero-btn-primary";ctas.append(buyA);}
    if(s.identity.mintAddress)ctas.append(button("Copy Contract",ev=>copy(s.identity.mintAddress,ev.currentTarget)));
    appendLinks(ctas,[["Solscan",s.links.solscan],["DEX Screener",s.links.dexScreener],["GeckoTerminal",s.links.geckoTerminal]]);
  }else{
    const dis=node("button","Buy Disabled — Not Yet Launched","token-buy-disabled");
    dis.type="button";dis.disabled=true;dis.setAttribute("aria-disabled","true");
    ctas.append(dis,button("View Brand Kit",()=>setTab("Brand Kit")));
  }
  info.append(ctas);
  hero.append(artBox,info);
  list.append(hero);

  if(!s.launched){
    list.append(note("Anti-Scam Notice: Token Not Yet Launched. There is NO official $GRADAR mint address, pool, price, market cap, liquidity, volume, or holder count yet. Verify any future launch exclusively through x.com/GemRadar_AI and gemradar-ai.vercel.app.","warn"));
  }else if(s.stale||s.error){
    list.append(note("Live data notice: "+(s.error||"Market observations are currently stale or unavailable."), "warn"));
  }

  // Identity & Market cards
  const idCard=node("article",undefined,"full-span");
  idCard.append(node("h3",s.launched?"Verified Identity & Live Market":"Proposed Identity (Pre-Launch)"));
  const kv=node("div",undefined,"data-kv");
  kv.style.marginTop="10px";
  kv.append(
    metric("Ticker",s.identity.ticker),
    metric("Network",s.identity.network),
    metric("Launchpad",s.identity.launchpad),
    metric("Proposed Supply",s.identity.proposedSupplyLabel||"1,000,000,000"),
    metric("Contract Address",s.identity.mintAddress||"Not yet launched")
  );
  if(s.launched){
    kv.append(
      metric("Price (USD)",s.market&&s.market.priceUsd!=null?price(s.market.priceUsd):"Unavailable"),
      metric("Market Cap",s.market&&s.market.marketCapUsd!=null?money(s.market.marketCapUsd):"Unavailable"),
      metric("FDV",s.market&&s.market.fdvUsd!=null?money(s.market.fdvUsd):"Unavailable"),
      metric("Liquidity",s.market&&s.market.liquidityUsd!=null?money(s.market.liquidityUsd):"Unavailable"),
      metric("24h Volume",s.market&&s.market.volume24hUsd!=null?money(s.market.volume24hUsd):"Unavailable"),
      metric("Holders",s.market&&s.market.holders!=null?String(s.market.holders):"Unavailable"),
      metric("Bonding Curve",s.market&&s.market.bondingCurveProgressPct!=null?pct(s.market.bondingCurveProgressPct):"Unavailable")
    );
  }else{
    idCard.append(kv,node("small","Live market metrics (price, market cap, FDV, liquidity, volume, holders, and bonding curve) are intentionally hidden until a verified on-chain launch exists.","muted"));
  }
  if(s.launched)idCard.append(kv);
  list.append(idCard);

  // Tokenomics (strictly verified on-chain or pending)
  const tokCard=node("article",undefined,"full-span");
  tokCard.append(node("h3","Tokenomics & On-Chain Verification"));
  const tkv=node("div",undefined,"data-kv");tkv.style.marginTop="10px";
  const tk=s.tokenomics||{};
  if(s.launched){
    tkv.append(
      metric("Total Supply (On-Chain)",tk.totalSupply!=null?Number(tk.totalSupply).toLocaleString("en-US"):"Pending launch"),
      metric("Circulating Supply",tk.circulatingSupply!=null?Number(tk.circulatingSupply).toLocaleString("en-US"):"Pending / Unverified"),
      metric("Founder Holdings",tk.founderHoldingsPct!=null?pct(tk.founderHoldingsPct):"Pending / Unverified"),
      metric("Public / Curve Allocation",tk.publicOrCurveAllocationPct!=null?pct(tk.publicOrCurveAllocationPct):"Pending / Unverified"),
      metric("Mint Authority",tk.mintAuthorityStatus||"unknown"),
      metric("Freeze Authority",tk.freezeAuthorityStatus||"unknown"),
      metric("Top 10 Concentration",tk.top10HolderConcentrationPct!=null?pct(tk.top10HolderConcentrationPct):"Pending / Unverified"),
      metric("Vesting / Locking",tk.vestingProofUrl?"Proof linked":(tk.vestingStatus||"Pending / Unverified"))
    );
    tokCard.append(tkv,node("small",tk.note||"No allocations or locking claims are invented prior to on-chain proof.","muted"));
  }else{
    tkv.append(
      metric("Launch Status","Pre-launch (owner approval required)"),
      metric("On-Chain Deployment","Not deployed"),
      metric("Independent Ranking Policy","Zero preferential scoring")
    );
    tokCard.append(tkv,node("small",tk.note||"No allocations, authorities, circulating supply, or locking claims are published prior to verified on-chain deployment.","muted"));
  }
  if(tk.vestingProofUrl){const vl=link("View Vesting Proof",tk.vestingProofUrl);if(vl)tokCard.append(vl);}
  list.append(tokCard);

  // Utility Matrix (implemented vs planned)
  const utilCard=node("article");
  utilCard.append(node("h3","Utility: Implemented vs Planned"));
  for(const u of (s.utility||[])){
    const row=node("div",undefined,"detail");
    const badge=node("span",u.status==="implemented"?"IMPLEMENTED":"PLANNED","pill-badge");
    badge.dataset.tone=u.status==="implemented"?"ok":"info";
    row.append(badge,node("p",u.feature),node("small",u.detail,"muted"));
    utilCard.append(row);
  }
  list.append(utilCard);

  // Roadmap + Wallet/Token-Gating Readiness
  const roadCard=node("article");
  roadCard.append(node("h3","Roadmap & Wallet Access"));
  for(const r of (s.roadmap||[])){
    const row=node("div",undefined,"detail");
    const badge=node("span",String(r.status||"planned").toUpperCase(),"pill-badge");
    badge.dataset.tone=r.status==="completed"?"ok":r.status==="pending"?"warn":"info";
    row.append(badge,node("p",r.phase),node("small",r.detail,"muted"));
    roadCard.append(row);
  }
  const wBox=node("div",undefined,"detail");
  wBox.append(
    node("strong","Solana Wallet (Phantom / Solflare · Read-Only)"),
    node("p",walletPubkey?("Connected "+walletProviderName+": "+shortAddr(walletPubkey)+" · Token-gated membership is planned for after verified launch."):"Connect a Solana wallet strictly in read-only mode to prepare for optional future token-gated research features. GemRadar AI never requests seed phrases, private keys, or transaction signatures for browsing."),
    button(walletPubkey?"Disconnect Wallet":"Connect Phantom / Solflare",toggleWallet)
  );
  roadCard.append(wBox);
  list.append(roadCard);

  // Future Roadmap Only: GRADAR Earn (Coming Soon — no active mining/staking/payouts)
  const earnCard=node("article",undefined,"earn-roadmap-card");
  const earnBadge=node("span","FUTURE ROADMAP · COMING SOON","pill-badge");
  earnBadge.dataset.tone="info";
  earnCard.append(
    earnBadge,
    node("h3","GRADAR Earn — Coming Soon"),
    node("p","GRADAR Earn is a planned future roadmap concept — not active today. No mining, staking, payouts, points ledger, or token conversion is live."),
    node("small","Subject to separate owner approval, security review, legal review, and funding readiness. No dates, APY, or guaranteed returns are announced.","muted")
  );
  list.append(earnCard);

  // Independence & Risk Disclosures
  const disc=node("article",undefined,"full-span");
  disc.append(
    node("h3","Independence Policy & Risk Disclosure"),
    node("p",s.independenceNotice),
    node("p",s.riskDisclosure),
    node("small","Telegram commands: /token · /price · /tokenomics · /contract · /website · /socials · /help","muted")
  );
  list.append(disc);
}
function renderBrandKitPage(list){
  const head=node("article",undefined,"full-span");
  head.append(
    node("h2","GemRadar AI — Official Brand Kit"),
    node("p","Approved minimalist titanium & matte obsidian visual identity. Download individual PNG, SVG, WebP, or favicon files below, or grab the complete 4.3 MB archive.")
  );
  const actions=node("div",undefined,"actions");
  actions.append(
    dlLink("Download Complete Brand Kit (ZIP)","GemRadarAI-Brand-Kit.zip"),
    dlLink("Download Brand Guidelines (.md)","GemRadarAI-Brand-Guidelines.md"),
    button("View $GRADAR Hub",()=>setTab("Token"))
  );
  head.append(actions);
  list.append(head);

  const grid=node("div",undefined,"brand-grid");
  for(const item of BRAND_DOWNLOADS){
    const [file,label,dims,fmt,bg,previewFile,circle,svgFile,webpFile]=item;
    const card=node("div",undefined,"brand-card");
    const pv=node("div",undefined,"brand-preview");
    pv.dataset.bg=bg;
    const im=node("img");im.src="/brand/"+previewFile;im.alt=label;im.loading="lazy";
    if(circle)im.dataset.circle="true";
    im.onerror=()=>{im.onerror=null;im.src="/brand/"+file;};
    pv.append(im);
    const meta=node("small",dims+" · "+fmt+(circle?" · Circular-crop safe":""),"muted");
    const dl=node("div",undefined,"actions");
    dl.append(dlLink("Download "+fmt.split(" ")[0],file));
    if(svgFile)dl.append(dlLink("SVG",svgFile));
    if(webpFile)dl.append(dlLink("WebP",webpFile));
    card.append(pv,node("strong",label),meta,dl);
    grid.append(card);
  }
  list.append(grid);

  const pal=node("article",undefined,"full-span");
  pal.append(node("h3","Official Color Palette (HEX)"));
  const sg=node("div",undefined,"swatch-grid");sg.style.marginTop="10px";
  for(const [name,hex] of BRAND_SWATCHES){
    const sw=node("div",undefined,"swatch");
    const chip=node("div",undefined,"swatch-chip");chip.style.background=hex;
    const info=node("div",undefined,"swatch-info");
    info.append(node("strong",name),node("span",hex));
    sw.append(chip,info);sg.append(sw);
  }
  pal.append(sg);
  list.append(pal);
}

const LOCAL_TZ=(()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC";}catch{return "UTC";}})();
let newsData=null,newsLoadedAt=0;
// Security: Admin Bearer session token lives ONLY in JS memory (never localStorage/sessionStorage).
let adminSessionToken=null,adminOverview=null,adminMsg="",adminDraft=null,adminConfirmArmed=null;
let pollFailures=0,pollTimer=null;

function fmtCountdown(ms){
  const rs=data&&data.refreshSchedule;
  if(!rs)return "Unknown";
  if(rs.previewMode||rs.nextCheckState==="preview-paused")return "Paused (preview)";
  if(!rs.nextCheckMs)return "Unknown";
  const diff=rs.nextCheckMs-ms;
  if(diff<=0)return "Overdue ("+Math.round(Math.abs(diff)/1000)+"s)";
  const s=Math.ceil(diff/1000);
  const m=Math.floor(s/60),rem=s%60;
  return m>0?(m+"m "+String(rem).padStart(2,"0")+"s"):(rem+"s");
}
function renderSmartRefresh(){
  const el=$("smart-refresh");if(!el)return;
  const rs=data&&data.refreshSchedule;
  if(!rs){el.hidden=true;return;}
  el.hidden=false;
  const top=node("div",undefined,"sr-top");
  const st=node("div",undefined,"sr-status");
  const dot=node("span",undefined,"sr-dot");
  dot.dataset.tone=rs.previewMode?"muted":rs.nextCheckState==="overdue"||rs.recoveryMode?"warn":"ok";
  st.append(dot,node("span",t(rs.overallLabel,names[rs.overallLabel])));
  const tzNote=node("small",rs.actualCadence+" · "+LOCAL_TZ,"sr-note");
  top.append(st,tzNote);

  const grid=node("div",undefined,"sr-grid");
  const mk=(lbl,val,id)=>{const c=node("div",undefined,"sr-cell");const s=node("strong",val);if(id)s.id=id;c.append(node("small",lbl),s);return c;};
  grid.append(
    mk("Last successful data update",rs.lastSuccessfulDataUpdate?date(rs.lastSuccessfulDataUpdate):"Not yet recorded"),
    mk("Last evaluation",rs.lastEvaluationAt?date(rs.lastEvaluationAt):"Not yet recorded"),
    mk("Next scheduled check",rs.nextScheduledCheckAt?date(rs.nextScheduledCheckAt):(rs.previewMode?"Paused in preview":"Unknown")),
    mk("Live countdown",fmtCountdown(Date.now()),"sr-countdown")
  );

  const chains=node("div",undefined,"sr-chains");
  for(const [k,lbl] of [["solana","SOL"],["bsc","BNB"],["ethereum","ETH"]]){
    const ch=rs.chains&&rs.chains[k];
    const row=node("div",undefined,"sr-chain");
    const fresh=ch?ch.fresh:0,tot=ch?ch.total:0;
    if(fresh===0)row.dataset.zero="true";
    row.append(node("span",lbl+" · "+(ch?t(ch.plainLabel,names[ch.plainLabel]):t("Data update pending"))),node("strong",fresh===0?"0 fresh":(fresh+"/"+tot+" fresh")));
    chains.append(row);
  }
  const foot=node("small","Display refresh: every "+Math.round((rs.displayPollIntervalMs||30000)/1000)+"s cached snapshot (pauses when hidden, backs off on error). Manual Refresh reloads stored snapshot without calling upstream providers.","sr-note");
  el.replaceChildren(top,grid,chains,foot);
}
function renderNewsBanner(){
  const el=$("news-banner");if(!el)return;
  const items=(data&&data.announcementsPublic)||[];
  if(!items.length||["News","Admin","Token","Brand Kit","Help"].includes(tab)){el.hidden=true;return;}
  const latest=items[0];
  el.hidden=false;
  const cp=node("div",undefined,"news-banner-copy");
  cp.append(node("strong","Official · "+latest.title),node("small",date(latest.publishedAt)+" · "+String(latest.body||"").slice(0,120)+(String(latest.body||"").length>120?"…":"")));
  const act=node("div",undefined,"actions");
  act.append(button(t("Official News","आधिकारिक समाचार"),()=>setTab("News")));
  el.replaceChildren(cp,act);
}
async function loadNews(force){
  if(!force&&newsData&&Date.now()-newsLoadedAt<30000)return;
  try{
    const r=await fetch("/api/news",{cache:"no-store",signal:AbortSignal.timeout(8000)});
    if(!r.ok)throw Error();
    newsData=await r.json();newsLoadedAt=Date.now();
    if(tab==="News")render();
  }catch{}
}
function safeImg(u){
  if(typeof u!=="string"||!u)return null;
  if(u.startsWith("/brand/")&&!u.includes(".."))return u;
  try{const p=new URL(u);if(p.protocol==="https:"&&(p.hostname==="gemradar-ai.vercel.app"||p.hostname==="pbs.twimg.com"))return p.href;}catch{}
  return null;
}
function renderNewsScreen(list){
  const head=node("article",undefined,"news-card");
  head.append(node("h2",t("Official News","आधिकारिक समाचार")),node("p","Verified announcements published by the GemRadar AI owner. Subscribe directly inside our Telegram AI Bot using /subscribe (explicit opt-in; /unsubscribe anytime)."));
  const links=node("div",undefined,"actions");
  appendLinks(links,[["Follow @GemRadar_AI on X","https://x.com/GemRadar_AI"],["Subscribe via Telegram AI Bot","https://t.me/GemRadarPawanBot"]]);
  links.append(button("↻ Reload News",()=>{loadNews(true);}));
  head.append(links);
  list.append(head);
  const items=(newsData&&newsData.announcements)||(data&&data.announcementsPublic)||[];
  if(!items.length){
    list.append(note("No announcements published yet. Subscribe to receive official updates via @GemRadarPawanBot (/subscribe). Posts are published manually by the owner—there is no automatic X sync."));
    return;
  }
  for(const item of items){
    const c=node("article",undefined,"news-card");
    c.append(node("span","OFFICIAL ANNOUNCEMENT","news-badge"),node("h3",item.title),node("small",date(item.publishedAt)));
    const imgUrl=safeImg(item.imageUrl);
    if(imgUrl){const img=node("img",undefined,"news-img");img.src=imgUrl;img.alt=item.title;c.append(img);}
    c.append(node("p",item.body));
    const act=node("div",undefined,"actions");
    if(item.xPostUrl)appendLinks(act,[["View on X",item.xPostUrl]]);
    appendLinks(act,[["Open Website","https://gemradar-ai.vercel.app/"],["Telegram AI Bot","https://t.me/GemRadarPawanBot"]]);
    c.append(act);
    list.append(c);
  }
}
async function adminRequest(path,method,bodyObj){
  const headers={"X-Requested-With":"GemRadar-Admin","Content-Type":"application/json"};
  if(adminSessionToken)headers["Authorization"]="Bearer "+adminSessionToken;
  const opts={method:method||"GET",headers,cache:"no-store"};
  if(bodyObj!==undefined)opts.body=JSON.stringify(bodyObj);
  const r=await fetch(path,opts);
  const j=await r.json().catch(()=>({ok:false,error:"Invalid server response"}));
  if(r.status===401&&adminSessionToken){adminSessionToken=null;adminOverview=null;}
  return {status:r.status,data:j};
}
async function refreshAdminOverview(){
  if(!adminSessionToken)return;
  const res=await adminRequest("/api/admin/announcements","GET");
  if(res.data&&res.data.ok)adminOverview=res.data;
  else adminMsg=res.data&&res.data.error||"Failed to load admin overview.";
  if(tab==="Admin")render();
}
function renderAdminScreen(list){
  const box=node("article",undefined,"admin-shell");
  box.append(node("h2","Owner Announcement Panel"),node("small","Protected owner-only console. Publishes simultaneously to Website News and opted-in @GemRadarPawanBot subscribers (zero X API, zero extra bots). Session token stays in memory only and clears on page reload."));
  if(data&&data.previewMode){
    box.append(note("Preview mode active: admin authentication and broadcast sending are disabled in this preview environment. Configure ADMIN_API_TOKEN and numeric TELEGRAM_CHAT_ID in Cloudflare Worker secrets for production use.","warn"));
    list.append(box);return;
  }
  if(adminMsg){box.append(note(adminMsg));}
  if(!adminSessionToken){
    const form=node("form",undefined,"admin-form");
    const lbl=node("label","Owner Admin Token");
    const inp=node("input");inp.type="password";inp.autocomplete="off";inp.placeholder="Server-side ADMIN_API_TOKEN";
    lbl.append(inp);
    const btn=node("button","Sign In");btn.type="submit";
    form.onsubmit=async ev=>{
      ev.preventDefault();
      adminMsg="Signing in…";render();
      const res=await adminRequest("/api/admin/session","POST",{token:inp.value});
      inp.value="";
      if(res.data&&res.data.ok&&res.data.token){adminSessionToken=res.data.token;adminMsg="Signed in (in-memory session expires "+date(res.data.expiresAt)+").";await refreshAdminOverview();}
      else{adminMsg=(res.data&&res.data.error)||"Sign-in failed.";render();}
    };
    form.append(lbl,btn);
    box.append(form);
    list.append(box);return;
  }
  const topAct=node("div",undefined,"actions");
  topAct.append(
    button("↻ Refresh Overview",refreshAdminOverview),
    button("Recover Historical Subscriber IDs",async()=>{
      const res=await adminRequest("/api/admin/announcements/migrate","POST",{});
      adminMsg=res.data&&res.data.ok?("Recovered "+res.data.migrated+" IDs (all set to subscribed=0). "+res.data.note):((res.data&&res.data.error)||"Migration failed.");
      await refreshAdminOverview();
    }),
    button("Sign Out",async()=>{
      await adminRequest("/api/admin/logout","POST",{});
      adminSessionToken=null;adminOverview=null;adminDraft=null;adminConfirmArmed=null;adminMsg="Signed out.";render();
    })
  );
  box.append(topAct);

  if(adminOverview&&adminOverview.subscribers){
    const s=adminOverview.subscribers;
    const st=node("div",undefined,"admin-stats");
    st.append(stat("Total tracked",s.total),stat("Subscribed (reachable)",s.reachableSubscribed),stat("Awaiting consent",s.awaitingConsent),stat("Opted out",s.optedOut),stat("Blocked",s.blocked),stat("Migrated pending",s.migratedPending));
    box.append(st,node("small",s.telegramApiLimitation,"sr-note"));
  }

  const form=node("form",undefined,"admin-form");
  const titleL=node("label","Announcement Title (3–120 chars)");const titleI=node("input");titleI.maxLength=120;titleI.required=true;titleL.append(titleI);
  const bodyL=node("label","Message Body");const bodyI=node("textarea");bodyI.maxLength=3200;bodyI.required=true;bodyL.append(bodyI);
  const xL=node("label","Official X Post URL (optional — leave blank for standalone text or image posts)");const xI=node("input");xI.placeholder="Optional: https://x.com/GemRadar_AI/status/...";xL.append(xI);
  const imgL=node("label","Image Asset (optional — approved /brand/* assets; no arbitrary remote uploads)");const imgI=node("select");
  for(const [val,txt] of [["","None (text only)"],["/brand/GemRadarAI-OG-Image.webp","OG Banner (/brand/)"],["/brand/GemRadarAI-X-Banner.webp","X Banner (/brand/)"],["/brand/GemRadarAI-Master-Logo.webp","Master Logo (/brand/)"]]){const o=node("option",txt);o.value=val;imgI.append(o);}
  imgL.append(imgI);
  const row=node("div",undefined,"admin-row");
  const langL=node("label","Language");const langS=node("select");for(const c of ["all","en","hi","es","pt","ar","tr","id"]){const o=node("option",c==="all"?"All languages":c.toUpperCase());o.value=c;langS.append(o);}langL.append(langS);
  const audL=node("label","Audience");const audS=node("select");for(const c of ["all","en","hi","es","pt","ar","tr","id"]){const o=node("option",c==="all"?"All subscribed users":("Language: "+c.toUpperCase()));o.value=c;audS.append(o);}audL.append(audS);
  row.append(langL,audL);
  const submit=node("button","Create Draft & Preview");submit.type="submit";
  form.onsubmit=async ev=>{
    ev.preventDefault();
    const res=await adminRequest("/api/admin/announcements/draft","POST",{title:titleI.value,body:bodyI.value,xPostUrl:xI.value,imageUrl:imgI.value,language:langS.value,audience:audS.value});
    if(res.data&&res.data.ok){adminDraft=res.data.announcement;adminConfirmArmed=null;adminMsg="Draft created. Review preview, optionally send an Owner-Only test, then confirm.";await refreshAdminOverview();}
    else{adminMsg=(res.data&&res.data.error)||"Draft creation failed.";render();}
  };
  form.append(titleL,bodyL,xL,imgL,row,submit);
  box.append(node("h3","Compose Official Announcement"),form);

  if(adminDraft){
    const prev=node("div",undefined,"admin-preview");
    prev.textContent="OFFICIAL ANNOUNCEMENT PREVIEW\n\n"+adminDraft.title+"\n\n"+adminDraft.body+(adminDraft.xPostUrl?("\n\nX: "+adminDraft.xPostUrl):"")+"\n\nAudience: "+adminDraft.audience+" · Status: "+adminDraft.status;
    box.append(prev);
    const pa=node("div",undefined,"actions");
    pa.append(
      button("Test Send (Owner Only)",async()=>{
        const res=await adminRequest("/api/admin/announcements/test","POST",{id:adminDraft.id});
        adminMsg=res.data&&res.data.ok?"Owner test preview sent strictly to your private Telegram chat (0 subscribers contacted).":((res.data&&res.data.error)||"Test send failed.");
        render();
      }),
      button(adminConfirmArmed===adminDraft.id?"Click Again to CONFIRM Broadcast":"Confirm & Publish to News + Subscribers",async()=>{
        if(adminConfirmArmed!==adminDraft.id){adminConfirmArmed=adminDraft.id;adminMsg="Click Confirm again to publish to Website News and queue opted-in Telegram subscribers.";render();return;}
        const res=await adminRequest("/api/admin/announcements/confirm","POST",{id:adminDraft.id});
        adminConfirmArmed=null;
        if(res.data&&res.data.ok){adminDraft=res.data.announcement;adminMsg="Published! Targets: "+adminDraft.delivery.totalTargets+" · Queued: "+adminDraft.delivery.queued;if(res.data.overview)adminOverview=res.data.overview;loadNews(true);}
        else adminMsg=(res.data&&res.data.error)||"Confirm failed.";
        render();
      }),
      button("Cancel Draft",async()=>{
        const res=await adminRequest("/api/admin/announcements/cancel","POST",{id:adminDraft.id});
        if(res.data&&res.data.ok){adminDraft=null;adminConfirmArmed=null;adminMsg="Draft cancelled.";if(res.data.overview)adminOverview=res.data.overview;}
        else adminMsg=(res.data&&res.data.error)||"Cancel failed.";
        render();
      })
    );
    box.append(pa);
  }

  if(adminOverview&&adminOverview.announcements&&adminOverview.announcements.length){
    box.append(node("h3","Recent Announcements & Delivery Status"));
    for(const a of adminOverview.announcements.slice(0,10)){
      const d=a.delivery;
      const line=node("div",undefined,"sr-cell");
      line.append(node("strong",a.title+" ["+a.status+"]"),node("small",date(a.createdAt)+" · Sent: "+d.sent+" · Queued: "+d.queued+" · Failed: "+d.failed+" · Skipped: "+d.skipped+" · Ambiguous: "+d.ambiguous));
      box.append(line);
    }
  }
  if(adminOverview&&adminOverview.auditLog&&adminOverview.auditLog.length){
    const al=node("div",undefined,"admin-audit");
    for(const e of adminOverview.auditLog.slice(0,20))al.append(node("div",date(e.at)+" ["+e.channel+"] "+e.action+" ("+e.actor+") "+(e.detail||"")));
    box.append(node("h3","Audit Log"),al);
  }
  list.append(box);
}

function render(){
  applyTheme();
  document.documentElement.lang=lang;
  document.documentElement.dir=lang==="ar"?"rtl":"ltr";
  updateMiniAppNote();
  updateWalletButton();
  syncTelegramBackButton();
  renderHeartbeat();
  const nextLangIdx=(LANG_CODES.indexOf(lang)+1)%LANG_CODES.length;
  const langNames={en:"EN",hi:"हिन्दी",es:"ES",pt:"PT",ar:"العربية",tr:"TR",id:"ID"};
  $("lang").textContent=langNames[LANG_CODES[nextLangIdx]]||"हिन्दी";
  if($("lang-select"))$("lang-select").value=lang;
  $("headline").textContent=t("Discover. Research. Verify.","खोजें। जांचें। समझें।");
  $("intro").textContent=t("Read-only token research. Sampled coverage; no trading.","नए टोकन की जांच। सीमित सैंपल; कोई ट्रेड नहीं।");
  document.body.dataset.ranking=String(tab==="AI Top 10");
  renderNavControls();
  const showControls=!["Help","Token","Brand Kit","News","Admin"].includes(tab);
  if($("network-toolbar"))$("network-toolbar").hidden=!showControls;
  if($("filter-toolbar"))$("filter-toolbar").hidden=!showControls;
  if($("stats"))$("stats").hidden=!showControls;
  if($("smart-refresh"))$("smart-refresh").hidden=!showControls;
  if($("fresh"))$("fresh").hidden=!showControls;
  if($("advanced-nav"))$("advanced-nav").hidden=!showControls;
  const heroEl=document.querySelector(".hero-banner");
  if(heroEl)heroEl.hidden=["Token","Brand Kit","News","Admin"].includes(tab);
  if(showControls)renderSmartRefresh();
  renderNewsBanner();

  if(tab==="Help"){const list=$("list");list.replaceChildren();guideScreen(list);renderDossier();return;}
  if(tab==="Token"){const list=$("list");list.replaceChildren();renderTokenScreen(list);renderDossier();return;}
  if(tab==="Brand Kit"){const list=$("list");list.replaceChildren();renderBrandKitPage(list);renderDossier();return;}
  if(tab==="News"){const list=$("list");list.replaceChildren();renderNewsScreen(list);renderDossier();return;}
  if(tab==="Admin"){const list=$("list");list.replaceChildren();renderAdminScreen(list);renderDossier();return;}
  if(!data){
    const list=$("list");list.replaceChildren();
    if(!apiStale){
      const ld=node("div",undefined,"brand-loading");
      const li=node("img");li.src="/brand/GemRadarAI-PumpFun-Token.webp";li.alt="Loading";li.onerror=()=>{li.onerror=null;li.src="/favicon.svg";};
      ld.append(li,node("span","Loading live GemRadar AI observations…"));
      list.append(ld);
      renderSkeletons(list);
    }else{
      list.append(note("Cannot reach the research service. Retry with Refresh.","warn"));
    }
    list.setAttribute("role","status");
    renderDossier();
    return;
  }
  $("list").removeAttribute("role");
  const network=$("network").value,evm=network!=="solana";
  $("chain-note").textContent=evm?"New DEX pools only · no qualified alerts yet":"Launch and curve research · sampled";
  const selected=evm?(data.evmEvents||[]).filter(e=>e.network===network):data.events||[];
  const rows=[...new Map(selected.slice().reverse().filter(e=>valid(e.mint)).map(e=>[e.mint,e])).values()].reverse();
  const fresh=e=>{const a=Date.now()-Date.parse(e.checkedAt);return a>=0&&a<=180000};
  const gems=rows.filter(e=>fresh(e)&&e.utilityGate&&e.utilityGate.eligible===true);
  const age=Date.now()-Date.parse((data.status&&data.status.finished)||"");
  const scanner=(data.status&&data.status.state)==="preview"?"Preview (paused)":(data.status&&data.status.state)==="sampling"?"Scanning…":(data.status&&data.status.state)==="ok"&&age>=0&&age<180000?"Online":(data.status&&data.status.state)==="ok"?"Stale":(data.status&&data.status.state)==="degraded"?"Recovering":((data.status&&data.status.state)||"Unknown");
  $("stats").replaceChildren(stat("Scanner",evm?((data.networkStatus&&data.networkStatus[network]&&data.networkStatus[network].state)||"pending"):scanner),stat("Recent tokens",rows.length),stat("Verified gems",gems.length),stat("Alerts sent",evm?"Not enabled":(data.alerts||[]).filter(a=>a.state==="sent").length));
  $("fresh").textContent=evm?"Last network scan: "+date(data.networkStatus&&data.networkStatus[network]&&data.networkStatus[network].at)+" · GeckoTerminal · "+((data.networkStatus&&data.networkStatus[network]&&data.networkStatus[network].reason)||"New DEX pools; sampled coverage"):"Last scan: "+date(data.status&&data.status.finished)+" · "+((data.status&&data.status.source)||"Unknown source")+" · Last successful scan: "+date(data.status&&data.status.lastSuccessfulScan)+" · "+((data.status&&data.status.reason)||"")+" · Alert mode: "+(data.alertMode||"unknown")+" · SOL "+(data.solQuote&&Date.now()-Date.parse(data.solQuote.checkedAt)<300000?money(data.solQuote.usd):"unknown");

  const list=$("list");list.replaceChildren();
  if(tab==="AI Top 10"){top10Screen(list);renderDossier();return;}
  if(data&&data.previewMode)list.append(note("Preview mode: scheduled background jobs and Telegram delivery are disabled. Production secrets remain in GitHub Actions and Cloudflare; unavailable live data is shown honestly without fabrication.","warn"));
  if(tab==="Status"){
    const a=node("article");
    const tgL=data.telegram&&data.telegram.latency;
    const w50=tgL&&((tgL.postWebhook&&tgL.postWebhook.p50Ms!=null)?tgL.postWebhook.p50Ms:tgL.p50Ms);
    const w95=tgL&&((tgL.postWebhook&&tgL.postWebhook.p95Ms!=null)?tgL.postWebhook.p95Ms:tgL.p95Ms);
    const latStr=w50!=null?("Worker p50 "+w50+"ms / p95 "+(w95!=null?w95+"ms":"—")+((tgL.preWebhook&&tgL.preWebhook.count>0)?" · Queue p50 "+tgL.preWebhook.p50Ms+"ms / p95 "+tgL.preWebhook.p95Ms+"ms":"")):(((data.telegram&&data.telegram.lastReplyDelaySeconds!=null)?data.telegram.lastReplyDelaySeconds:"unknown")+" sec");
    a.append(node("h3","Agent health"),node("p","Scanner: "+scanner),node("p","Last completed scan: "+date(data.status&&data.status.finished)),node("p","Last successful scan: "+date(data.status&&data.status.lastSuccessfulScan)),node("p","Discovery source: "+((data.status&&data.status.source)||"Unavailable")),node("p","Telegram: "+((data.telegram&&data.telegram.state)||"unknown")),node("p","Reply latency: "+latStr),node("p","Research queue: "+(data.queueDepth!=null?data.queueDepth:"unknown")),node("p","Estimated credits: "+((data.estimatedCreditBudget&&data.estimatedCreditBudget.used!=null)?data.estimatedCreditBudget.used:"unknown")+" / 20,000"),node("p",data.coverage||"Sampled coverage"));
    list.append(a);
    const matrixCard=renderProviderMatrixCard();if(matrixCard)list.append(matrixCard);
    renderDossier();
    return;
  }
  if(tab==="Research"){const r=data.research,a=node("article");a.append(node("h3","Historical evaluation"),node("p",r?"Matured: "+r.counts.matured+" · Missing: "+r.counts.missing:"Waiting for observations"),node("p",r?"Shadow model: "+r.model.status+" · Training "+r.model.train+" · Testing "+r.model.test:"No evaluated model yet"),node("p",(r&&r.warning)||"No profitability claim."));list.append(a);renderDossier();return;}
  if(tab==="Alerts"){const alerts=data.alerts||[];if(!alerts.length)list.append(note("No alert attempts recorded."));for(const x of alerts){const a=node("article");a.append(node("h3",x.state),node("p",x.kind),node("p",x.mint,"mint"),node("small",date(x.at)));list.append(a);}renderDossier();return;}
  let chosen=tab==="Gems"?gems:tab==="Momentum"?rows.filter(e=>fresh(e)&&e.signal):tab==="Migration"?rows.filter(e=>e.kind==="migration"):tab==="Utility"?rows.filter(e=>(e.socialEvidence&&e.socialEvidence.website)||(e.socialEvidence&&e.socialEvidence.x)):tab==="Watchlist"?watch.filter(m=>evm?m.startsWith(network+":"):(valid(m)&&!m.startsWith("0x"))||m.startsWith("solana:")).map(m=>{const rawMint=m.includes(":")?m.split(":")[1]:m;return rows.find(e=>e.mint===rawMint)||{mint:rawMint,network:evm?network:undefined,name:"Not in recent feed",riskLabel:"Unknown"};}):tab==="Security"?rows:rows.filter(e=>e.kind==="create"||e.kind==="new-pool");
  const filter=$("filter").value,sort=$("sort").value;
  const isResolvedRow=e=>Boolean((e.name&&!/^(?:unknown|unnamed|null|undefined)$/i.test(String(e.name).trim()))||(e.symbol&&String(e.symbol).trim()))&&!e.isPoolContract;
  if(filter==="diagnostic"){chosen=chosen.filter(e=>!isResolvedRow(e));}
  else if(tab==="New"&&filter==="all"){const clean=chosen.filter(isResolvedRow);if(clean.length)chosen=clean;}
  if(filter==="priced")chosen=chosen.filter(e=>num(e.displayPrice&&e.displayPrice.usd)||num(e.market&&e.market.priceUsd)||num(e.curveValue&&e.curveValue.priceUsd));
  if(filter==="fresh")chosen=chosen.filter(fresh);
  if(filter==="qualified")chosen=chosen.filter(e=>fresh(e)&&e.candidate);
  if(sort==="evidence")chosen.sort((a,b)=>((b.assessment&&b.assessment.coveragePct!=null)?b.assessment.coveragePct:-1)-((a.assessment&&a.assessment.coveragePct!=null)?a.assessment.coveragePct:-1));
  if(sort==="value")chosen.sort((a,b)=>((b.market&&b.market.marketCap!=null?b.market.marketCap:(b.curveValue&&b.curveValue.impliedSupplyValueUsd!=null?b.curveValue.impliedSupplyValueUsd:-1)))-((a.market&&a.market.marketCap!=null?a.market.marketCap:(a.curveValue&&a.curveValue.impliedSupplyValueUsd!=null?a.curveValue.impliedSupplyValueUsd:-1))));
  const q=$("search").value.trim().toLowerCase();
  if(q)chosen=chosen.filter(e=>[e.name,e.symbol,e.mint].some(x=>String(x!=null?x:"").toLowerCase().includes(q)));
  if(tab==="Security")list.append(note(evm?"Search a contract to inspect stored pool and simulation evidence. Full EVM owner controls are not verified.":"Search a mint to inspect stored security evidence. For a fresh RPC check use the owner Telegram bot."));
  if(tab==="Watchlist"){
    list.append(note(t("Saved on this browser only · Separate from Telegram bot /watchlist. A token outside the recent feed may have no current data.","केवल इस ब्राउज़र में सहेजा गया · टेलीग्राम /watchlist से अलग।")));
    const hist=data.top10History||[];
    if(hist.length){
      const ha=node("article");ha.style.gridColumn="1/-1";ha.append(node("h3",t("Recent Strict Ranking Transitions","हालिया रैंकिंग बदलाव")));
      for(const x of hist.slice(0,5))ha.append(node("p",date(x.at)+" · Entered: "+(x.entered.map(e=>e.name).join(", ")||"None")+" · Removed: "+(x.removed.map(e=>e.name).join(", ")||"None")));
      list.append(ha);
    }
  }
  if(!chosen.length)list.append(note(tab==="Gems"?"No fresh token meets the independent verification gate.":"No matching stored observations."));
  for(const e of chosen)list.append(token(e));
  renderDossier();
}

let apiStale=false,loadSequence=0,searchTimer=null,lastSnapshotEtag=null,dataSourceMode="snapshot";
function scheduleNextPoll(){
  clearTimeout(pollTimer);
  if(document.visibilityState==="hidden")return;
  const delay=Math.min(300000,30000*Math.pow(2,Math.min(pollFailures,4)));
  pollTimer=setTimeout(()=>{if(document.visibilityState==="visible")load();},delay);
}
function hydrateFromSnapshot(s){
  const prevEvents=Array.isArray(data&&data.events)?data.events:[];
  const prevEvm=Array.isArray(data&&data.evmEvents)?data.evmEvents:[];
  return Object.assign({},data||{},{
    version:s.version||"v10-snapshot",
    release:s.release||"",
    previewMode:Boolean(s.previewMode),
    nextAlarm:s.nextAlarm||null,
    refreshSchedule:s.refreshSchedule||null,
    scheduler:s.scheduler||null,
    announcementsPublic:Array.isArray(s.announcementsPublic)?s.announcementsPublic:[],
    evidencePolicy:s.evidencePolicy||null,
    top10:Object.assign({},{
      policy:(s.evidencePolicy&&s.evidencePolicy.mode)||"option-b-v4",
      at:s.snapshotAt||new Date().toISOString(),
      evaluated:(s.counts&&s.counts.evaluated)||0,
      autonomousCount:(s.counts&&s.counts.autonomousCount)||0,
      liveCount:(s.counts&&s.counts.liveCount)||0,
      qualified:(s.counts&&s.counts.qualified)||0,
      publicTop10:Array.isArray(s.publicTop10)?s.publicTop10:[],
      publicTop10ByChain:s.publicTop10ByChain||{solana:[],bsc:[],ethereum:[]},
      live:Array.isArray(s.live)?s.live:[],
      overall:Array.isArray(s.overall)?s.overall:[],
      intelligence:{coverage:s.coverage||{solana:{tracked:0,fresh:0},bsc:{tracked:0,fresh:0},ethereum:{tracked:0,fresh:0}}},
    }),
    events:prevEvents,
    evmEvents:prevEvm,
    snapshotOnly:true,
  });
}
async function load(){
  const seq=++loadSequence;
  const needsFullEvents=Boolean(deepLink||(tab==="AI Top 10"&&rankView!=="live")||(tg&&tg.initData)||tab==="System Health"||tab==="Admin"||tab==="New"||tab==="Signals"||tab==="Discover");
  try{
    if(!needsFullEvents){
      const sHeaders=new Headers();
      if(lastSnapshotEtag)sHeaders.set("If-None-Match",lastSnapshotEtag);
      const sr=await fetch("/api/snapshot",{headers:sHeaders,signal:AbortSignal.timeout(10000)});
      if(seq!==loadSequence)return;
      if(sr.status===304&&data?.snapshotOnly){
        const age=Date.now()-Date.parse(data.top10.at);
        apiStale=!(age>=0&&age<240000);
        render();
        pollFailures=0;lastLoadedAt=Date.now();dataSourceMode="snapshot-304";return;
      }
      if(sr.ok){
        const snap=await sr.json().catch(()=>null);
        if(seq!==loadSequence)return;
        if(snap&&snap.version==="v10-snapshot"){
          lastSnapshotEtag=sr.headers.get("ETag")||lastSnapshotEtag;
          pollFailures=0;dataSourceMode="snapshot";
          const age=Date.now()-Date.parse(snap.snapshotAt||"");
          apiStale=!(age>=0&&age<240000);
          lastLoadedAt=Date.now();
          data=hydrateFromSnapshot(snap);
          if(!apiStale&&Number.isSafeInteger(snap.counts?.evaluated)){
            try{localStorage.setItem("gemradar-coverage",JSON.stringify({total:snap.counts.evaluated,at:Date.parse(snap.snapshotAt)}));}catch{}
          }
          if(tab!=="Help")render();
          return;
        }
      }
    }
    const headers=new Headers();
    if(tg&&tg.initData)headers.set("X-Telegram-Init-Data",tg.initData);
    const r=await fetch("/api/events",{cache:"no-store",headers,signal:AbortSignal.timeout(12000)});
    if(!r.ok)throw Error();
    const j=await r.json();
    if(!Array.isArray(j.events))throw Error();
    if(seq!==loadSequence)return;
    lastSnapshotEtag=null;pollFailures=0;dataSourceMode="events";
    const age=Date.now()-Date.parse(j.top10?.at||j.top10?.registry?.lastCycle?.at||"");
    apiStale=!(age>=0&&age<240000);
    lastLoadedAt=Date.now();
    data=j;
    if(tab!=="Help")render();
  }catch{
    if(seq!==loadSequence)return;
    pollFailures++;
    apiStale=true;
    if(tab!=="Help")render();
    $("fresh").textContent="Live snapshot unavailable. Retrying automatically with backoff; existing data may be stale.";
  }finally{
    scheduleNextPoll();
  }
}

$("theme").onclick=cycleTheme;
$("help").onclick=()=>setTab("Help");
if($("wallet-btn"))$("wallet-btn").onclick=toggleWallet;
if($("hero-explore"))$("hero-explore").onclick=()=>{setTab("AI Top 10");const el=$("stats");if(el)el.scrollIntoView({behavior:"smooth",block:"start"});};
if($("hero-token"))$("hero-token").onclick=()=>setTab("Token");
$("menu-toggle").onclick=toggleDrawer;
$("drawer-backdrop").onclick=closeDrawer;
$("inspector-backdrop").onclick=closeDossier;
$("network").onchange=()=>{tab="New";$("search").value="";render()};
$("filter").onchange=render;
$("sort").onchange=render;
$("refresh").onclick=()=>{pollFailures=0;load();loadTokenData();loadNews(true);};
$("search").oninput=()=>{clearTimeout(searchTimer);searchTimer=setTimeout(render,200);};
const setLang=v=>{lang=LANG_CODES.includes(v)?v:"en";try{localStorage.setItem("gemradar-lang",lang)}catch{}render();};
$("lang").onclick=()=>{const idx=(LANG_CODES.indexOf(lang)+1)%LANG_CODES.length;setLang(LANG_CODES[idx]);};
if($("lang-select"))$("lang-select").onchange=ev=>setLang(ev.target.value);
document.addEventListener("keydown",ev=>{
  if((ev.metaKey||ev.ctrlKey)&&ev.key.toLowerCase()==="k"){ev.preventDefault();$("search").focus();}
  if(ev.key==="Escape"){closeDrawer();moreOpen=false;closeDossier();renderMoreSheet();}
});
document.addEventListener("visibilitychange",()=>{
  if(document.visibilityState==="hidden"){clearTimeout(pollTimer);}
  else if(Date.now()-lastLoadedAt>30000){apiStale=true;render();load();loadTokenData();loadNews(false);}
  else{scheduleNextPoll();}
});

const reqView=new URLSearchParams(location.search).get("view");
if(reqView==="help")tab="Help";
if(reqView==="top10")tab="AI Top 10";
if(reqView==="token"||reqView==="gradar")tab="Token";
if(reqView==="brand"||reqView==="assets")tab="Brand Kit";
if(reqView==="news")tab="News";
if(reqView==="admin")tab="Admin";
const deepLink=location.pathname.match(/^\/token\/(solana|bsc|ethereum)\/([a-zA-Z0-9]+)$/);
const requestedNetwork=deepLink?.[1]||new URLSearchParams(location.search).get("network");
if(["solana","bsc","ethereum"].includes(requestedNetwork)){$("network").value=requestedNetwork;rankChain=requestedNetwork;}
const initial=deepLink?.[2]||new URLSearchParams(location.search).get("mint");
if(valid(initial)){$("search").value=initial;selectedKey=(requestedNetwork||"solana")+":"+initial;}
function updateConnectivityBanner(){
  const b=$("offline-banner");if(!b)return;
  if(!navigator.onLine){
    b.hidden=false;
    b.textContent="Offline mode: showing cached app shell only. Live market, security, and ranking data cannot be verified as fresh while disconnected.";
  }else if(!b.dataset.iosHint){
    b.hidden=true;b.textContent="";
  }
}
window.addEventListener("offline",updateConnectivityBanner);
window.addEventListener("online",()=>{updateConnectivityBanner();load();});
let deferredInstallPrompt=null;
const isStandalone=Boolean((window.matchMedia&&window.matchMedia("(display-mode: standalone)").matches)||window.navigator.standalone===true);
const isIosSafari=/iphone|ipad|ipod/i.test(navigator.userAgent)&&/safari/i.test(navigator.userAgent)&&!/crios|fxios|edgios/i.test(navigator.userAgent);
const pwaBtn=$("pwa-install");
if(pwaBtn&&!isStandalone&&!tg?.initData){
  window.addEventListener("beforeinstallprompt",ev=>{
    ev.preventDefault();
    deferredInstallPrompt=ev;
    pwaBtn.hidden=false;
  });
  if(isIosSafari){
    pwaBtn.hidden=false;
  }
  pwaBtn.onclick=async()=>{
    if(deferredInstallPrompt){
      deferredInstallPrompt.prompt();
      try{await deferredInstallPrompt.userChoice;}catch{}
      deferredInstallPrompt=null;
      pwaBtn.hidden=true;
    }else if(isIosSafari){
      const b=$("offline-banner");
      if(b){
        b.dataset.iosHint="1";
        b.hidden=false;
        b.textContent="To install GemRadar AI on iPhone or iPad: tap the Share button in Safari, then choose Add to Home Screen.";
      }
    }
  };
  window.addEventListener("appinstalled",()=>{deferredInstallPrompt=null;pwaBtn.hidden=true;});
}
if((location.protocol==="https:"||location.hostname==="localhost"||location.hostname==="127.0.0.1")&&!tg?.initData&&"serviceWorker" in navigator){
  window.addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}),{once:true});
}
restoreView();applyTheme();updateWalletButton();updateConnectivityBanner();render();verifyMiniAppSession();load();loadTokenData();loadNews(false);
setInterval(()=>{
  if(document.visibilityState!=="visible")return;
  const cd=$("sr-countdown");if(cd)cd.textContent=fmtCountdown(Date.now());
  if(!apiStale&&rankView==="live"&&Array.isArray(data?.top10?.publicTop10)){
    if([...document.querySelectorAll("[data-expires]")].some(el=>Number(el.dataset.expires)<=Date.now()))render();
  }else if(!apiStale&&data&&data.top10&&data.top10.views){
    const active=(data.top10.views[rankChain]&&data.top10.views[rankChain].live)||[];
    if(active.some(e=>e.decision.expires<=Date.now())){apiStale=true;render()}
  }
},1000);
</script>
</body>
</html>
`;
