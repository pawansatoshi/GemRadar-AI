export const page=`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>GemRadar AI · Token explorer</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#080b10;color:#f5f7fa;font:14px/1.42 system-ui,sans-serif;font-variant-numeric:tabular-nums;color-scheme:dark}
:root{--mint:#53e7bd;--muted:#a0afc0;--line:#26313e;--card:#10161e}
main,header{max-width:1240px;margin:auto;padding:0 28px}
header,.line,.tabs,.ranges,nav,.brand,.stats,.avatar,.token,.pair,.links,.link,.listrow,.chip,.channel{display:flex;align-items:center;gap:10px}
header,.line,.listrow,.pair{justify-content:space-between}
header{height:76px}.brand{font-size:21px;letter-spacing:-1px;gap:4px}
svg{width:17px;height:17px;flex:none;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;vertical-align:middle}
.mark{width:42px;height:42px;overflow:visible;margin-right:5px;stroke:none}
em,.up{font-style:normal;color:var(--mint)}.down{color:#ff8896}
small,p,summary,#status,.caption{color:var(--muted);font-size:13px}
h1,h2,p{margin:0}h1{font-size:clamp(28px,3.4vw,43px);letter-spacing:-1.7px;line-height:1.1;margin:9px 0}
h2{font-size:17px;letter-spacing:-.4px}
input,select,button,a{font:inherit;min-width:0;color:inherit}button,input,select{border:1px solid var(--line);border-radius:10px;background:#151e29;padding:10px 13px}
button,a,select,summary{cursor:pointer}a{text-decoration:none}a:hover,button:hover{color:white;background:#243343}button[aria-pressed=true]{color:var(--mint);background:#13342f}
header a{white-space:nowrap;color:#cadae9;font-weight:550;font-size:13px;padding:8px 10px;border-radius:8px}
header nav a:last-child{color:var(--mint);border:1px solid #29564b}
.hero{position:relative;isolation:isolate;overflow:hidden;border-radius:21px;padding:28px 32px;margin-bottom:22px;background:linear-gradient(103deg,#101924 22%,#0b2c30);border:1px solid #253b44}
.hero::after{content:"";position:absolute;inset:0;z-index:-2;background:repeating-radial-gradient(circle at 83% 50%,transparent 0 31px,#82f6e11a 32px,transparent 33px 44px),linear-gradient(#77b7c309 1px,transparent 1px),linear-gradient(90deg,#77b7c309 1px,transparent 1px);background-size:auto,32px 32px,32px 32px;mask-image:linear-gradient(90deg,transparent 36%,black)}
.hero .mark{position:absolute;width:216px;height:216px;right:17%;top:50%;transform:translate(50%,-50%);z-index:-1;filter:drop-shadow(0 8px 28px #4bf7bb40)}
.eyebrow{color:var(--mint);font-size:11px;font-weight:700;letter-spacing:1.7px;text-transform:uppercase}
.hero p{font-size:15px;color:#c2d0dc}.stats{gap:20px;margin-top:20px;color:#a8bac9;font-size:13px}.stats b{color:white;font-size:17px;margin-right:4px}
#status{margin:0 0 14px;font-size:12px}
.grid{display:grid;grid-template-columns:1.1fr 1fr;gap:20px;align-items:start}
section{background:var(--card);border-radius:18px;border:1px solid var(--line);min-width:0;overflow:hidden}
#market{grid-column:1;grid-row:1}#detail{grid-column:2;grid-row:1;position:sticky;top:12px;padding:22px}
.toolbar{padding:18px}.tabs{gap:6px;margin-bottom:16px}.tabs button{padding:8px 11px;border-color:transparent;background:transparent;color:#acbac9;font-weight:600}
.tabs button[aria-pressed=true]{background:#164138;color:#77f3cd}
input{flex:1}select{max-width:46%}#filter{display:flex;align-items:center;gap:9px;margin:14px 0 0;font-size:13px;color:#bed0df;cursor:pointer}
#complete{accent-color:var(--mint);flex:none;width:16px;height:16px;margin:0}
#legend{font-size:12px;padding:10px 18px;border-top:1px solid var(--line);color:#abbacc;background:#0e141b}
.listrow{flex-direction:column;align-items:stretch;gap:11px;width:100%;border-radius:0;border:none;border-top:1px solid var(--line);background:transparent;padding:15px 18px;text-align:left}
.listrow[aria-pressed=true]{background:#112729;color:white;box-shadow:inset 3px 0 var(--mint)}
.token{min-width:0}.token strong{font-size:15px;overflow-wrap:anywhere}.token small{display:block;font-size:12px}
.avatar{width:36px;height:36px;flex:none;justify-content:center;font-size:13px;font-weight:750;border-radius:50%;letter-spacing:-.3px}
.value{text-align:right;font-weight:600;overflow-wrap:anywhere;max-width:48%}.value small{display:block;font-weight:500;font-size:12px}
.links{gap:6px;flex-wrap:wrap}.chip{gap:4px;padding:4px 8px;border-radius:6px;color:#9caebf;background:#ffffff08;font-size:12px}
.listed{color:#71f0c9;background:#154338}.excluded{color:#f7cb88;background:#372f23}.missing{color:#c8cdd7}
#asset{font-size:21px;font-weight:700;overflow-wrap:anywhere;letter-spacing:-.5px}#save{padding:9px;white-space:nowrap}
#contract{display:flex;align-items:center;gap:8px;color:var(--muted);margin-top:10px}#address{font:12px monospace;user-select:all;overflow-wrap:anywhere}
#copy{padding:5px 7px;flex:none;font-size:12px}
#project{margin-top:18px}.channel{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:10px 0}
.link{align-items:start;flex-direction:column;border-radius:11px;border:1px solid var(--line);gap:4px;padding:11px;font-size:13px}
.link.listed{border-color:#266253;background:#112e2b}.link.listed:hover{background:#1d463d}
.link b{display:flex;align-items:center;gap:6px}.link span{font-size:12px}.link small{font-size:11px;max-width:100%;overflow-wrap:anywhere}.link{height:100%}.link.listed span:after{content:"";display:inline-block;width:7px;height:7px;margin-left:5px;border-right:1px solid;border-top:1px solid;background:linear-gradient(135deg,transparent 43%,currentColor 44% 54%,transparent 55%)}
#notice,#evidence{font-size:12px;display:block}.divider{height:1px;background:var(--line);margin:17px 0}
#price{font-size:clamp(21px,2.4vw,30px);font-weight:640;letter-spacing:-.8px;overflow-wrap:anywhere}
.ranges{gap:3px}.ranges button{padding:6px 9px;font-size:12px}
canvas{width:100%;height:175px;display:block;touch-action:pan-y;margin:12px 0}
#start,#point,#age{font-size:12px}
#empty{padding:30px 18px;color:var(--muted)}#list{max-height:780px;overflow:auto}
details{margin:16px 0}summary{font-weight:600;color:#d0deec;padding:4px}details p{padding:8px 4px}footer{padding:20px 0 36px;margin-top:20px;border-top:1px solid var(--line)}
@media(max-width:930px){main,header{padding:0 16px}.grid{gap:12px;grid-template-columns:1fr 1fr}#detail,.toolbar{padding:14px}.link{padding:8px}.hero .mark{width:170px;height:170px}.hero p{max-width:65%}.tabs button{padding:7px}.chip{font-size:11px}.line.price{flex-wrap:wrap}}
@media(max-width:760px){
main,header{padding:0 12px}header{height:62px}.brand{font-size:17px;white-space:nowrap}.mark{width:30px;height:30px;margin-right:2px}header nav{gap:3px}header a{font-size:12px;padding:8px 5px}header .wide{display:none}
.hero{padding:18px 16px;border-radius:16px;margin-bottom:12px}.hero .mark{width:110px;height:110px;right:15%;top:39%}
h1{font-size:26px;margin:6px 0}.hero p{font-size:12px;max-width:66%}.stats{margin-top:13px;gap:10px;font-size:11px}.stats b{font-size:14px}
.eyebrow{font-size:10px}.grid{display:flex;flex-direction:column}#market,#detail{width:100%;position:static}#market{display:contents}.toolbar,#legend,#list{width:100%}.toolbar{padding:0}.tabs{margin-bottom:10px}.tabs button{flex:1;font-size:13px}#status{margin-bottom:10px}#filter{margin-top:10px}
#detail{border-radius:15px;order:1}#legend{order:2;padding:8px 0;background:none}#list{order:3;max-height:none;border:1px solid var(--line);border-radius:15px;background:var(--card)}
.listrow{padding:13px 12px}.link{padding:9px 7px;font-size:12px;gap:5px}.link b{gap:4px}.link svg{width:14px;height:14px}.channel{gap:5px}
#project{margin-top:13px}#contract{margin-top:6px}#age{font-size:11px}.divider{margin:12px 0}canvas{height:126px;margin:7px 0}#asset{font-size:18px}
#point,#start{font-size:11px}.ranges button{padding:6px 8px}
}
@media(max-width:365px){header a{padding:8px 3px;font-size:11px}.brand{font-size:16px}.hero .mark{width:90px;height:90px}.stats{gap:7px;font-size:10px}.link b svg{width:12px;height:12px}.tabs button{font-size:12px}.chip{padding:4px}.link{font-size:11px}.link span{font-size:11px}}
</style>
<body>
<svg style="position:absolute;width:0;height:0" aria-hidden="true"><defs>
<symbol id="logo" viewBox="120 120 784 784">
  <defs>

    <!-- Outer titanium ring gradients -->
    <linearGradient id="trans-ring-main" x1="12%" y1="8%" x2="88%" y2="92%">

        <stop offset="0%" stop-color="#E8ECF2"/>
        <stop offset="26%" stop-color="#BFC8D4"/>
        <stop offset="54%" stop-color="#7B8696"/>
        <stop offset="82%" stop-color="#4A5463"/>
        <stop offset="100%" stop-color="#A8B2C0"/>

    </linearGradient>

    <linearGradient id="trans-ring-subtle" x1="0%" y1="0%" x2="100%" y2="100%">

        <stop offset="0%" stop-color="#E5E9F0" stop-opacity="0.48"/>
        <stop offset="50%" stop-color="#7B8594" stop-opacity="0.18"/>
        <stop offset="100%" stop-color="#C8D0DC" stop-opacity="0.32"/>

    </linearGradient>

    <!-- Precision emerald-to-cyan radar sweep arc (restrained accent) -->
    <linearGradient id="trans-sweep" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#10B981" stop-opacity="0"/>
      <stop offset="48%" stop-color="#10B981" stop-opacity="0.72"/>
      <stop offset="88%" stop-color="#34D399" stop-opacity="0.95"/>
      <stop offset="100%" stop-color="#38BDF8" stop-opacity="0.9"/>
    </linearGradient>

    <!-- Subtle radar cone sheen -->
    <radialGradient id="trans-sweep-wash" cx="50%" cy="50%" r="50%">
      <stop offset="30%" stop-color="#10B981" stop-opacity="0"/>
      <stop offset="76%" stop-color="#10B981" stop-opacity="0.13"/>
      <stop offset="100%" stop-color="#38BDF8" stop-opacity="0"/>
    </radialGradient>

    <!-- 8-Facet Machined Titanium Gemstone Gradients -->
    <!-- Top-left crown facet (brightest key light) -->
    <linearGradient id="trans-f-tl" x1="10%" y1="0%" x2="90%" y2="100%">

        <stop offset="0%" stop-color="#FFFFFF"/>
        <stop offset="55%" stop-color="#E2E6EC"/>
        <stop offset="100%" stop-color="#B9C1CD"/>

    </linearGradient>

    <!-- Top-right crown facet (cool silver) -->
    <linearGradient id="trans-f-tr" x1="0%" y1="0%" x2="100%" y2="100%">

        <stop offset="0%" stop-color="#DCE1E8"/>
        <stop offset="100%" stop-color="#8B94A3"/>

    </linearGradient>

    <!-- Right upper pavilion facet -->
    <linearGradient id="trans-f-ru" x1="0%" y1="15%" x2="100%" y2="85%">

        <stop offset="0%" stop-color="#A6B0BE"/>
        <stop offset="100%" stop-color="#586170"/>

    </linearGradient>

    <!-- Right lower pavilion facet (deepest anodized slate) -->
    <linearGradient id="trans-f-rd" x1="0%" y1="0%" x2="100%" y2="100%">

        <stop offset="0%" stop-color="#5B6473"/>
        <stop offset="100%" stop-color="#252B35"/>

    </linearGradient>

    <!-- Bottom-right pavilion facet -->
    <linearGradient id="trans-f-br" x1="0%" y1="0%" x2="100%" y2="100%">

        <stop offset="0%" stop-color="#6F7887"/>
        <stop offset="100%" stop-color="#2D3440"/>

    </linearGradient>

    <!-- Bottom-left pavilion facet -->
    <linearGradient id="trans-f-bl" x1="100%" y1="0%" x2="0%" y2="100%">

        <stop offset="0%" stop-color="#949DAC"/>
        <stop offset="100%" stop-color="#48515F"/>

    </linearGradient>

    <!-- Left lower facet -->
    <linearGradient id="trans-f-ld" x1="100%" y1="0%" x2="0%" y2="100%">

        <stop offset="0%" stop-color="#B8C0CC"/>
        <stop offset="100%" stop-color="#616B7A"/>

    </linearGradient>

    <!-- Left upper facet (bright brushed silver) -->
    <linearGradient id="trans-f-lu" x1="0%" y1="0%" x2="100%" y2="100%">

        <stop offset="0%" stop-color="#F2F4F7"/>
        <stop offset="100%" stop-color="#AEB6C2"/>

    </linearGradient>

    <!-- Central table facet (precision optical plane) -->
    <linearGradient id="trans-table" x1="18%" y1="12%" x2="82%" y2="88%">

        <stop offset="0%" stop-color="#222731"/>
        <stop offset="48%" stop-color="#0E1117"/>
        <stop offset="100%" stop-color="#1A2029"/>

    </linearGradient>

    <!-- Edge bevel stroke -->
    <linearGradient id="trans-bevel" x1="0%" y1="0%" x2="100%" y2="100%">

        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.92"/>
        <stop offset="45%" stop-color="#CBD5E1" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="#E2E8F0" stop-opacity="0.58"/>

    </linearGradient>

    <!-- AI optical core iris -->
    <linearGradient id="trans-iris" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#059669"/>
      <stop offset="50%" stop-color="#10B981"/>
      <stop offset="100%" stop-color="#38BDF8"/>
    </linearGradient>

    <radialGradient id="trans-core-glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#34D399" stop-opacity="0.36"/>
      <stop offset="58%" stop-color="#10B981" stop-opacity="0.1"/>
      <stop offset="100%" stop-color="#10B981" stop-opacity="0"/>
    </radialGradient>

    <radialGradient id="trans-core-node" cx="35%" cy="30%" r="70%">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="55%" stop-color="#D1FAE5"/>
      <stop offset="100%" stop-color="#10B981"/>
    </radialGradient>

  </defs>
  <g transform="translate(512 512) scale(0.96) translate(-512 -512)">

  <g id="trans-emblem">
    <!-- Subtle outer radial aura wash (radar scanning field) -->


    <!-- Subtle calibration tick ring -->
    <line x1="561.86" y1="133.27" x2="562.71" y2="126.84" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="610.87" y1="143.02" x2="612.55" y2="136.76" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="658.19" y1="159.08" x2="660.66" y2="153.09" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="703" y1="181.18" x2="708.58" y2="171.51" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="744.55" y1="208.94" x2="748.49" y2="203.8" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="782.11" y1="241.89" x2="786.7" y2="237.3" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="815.06" y1="279.45" x2="820.2" y2="275.51" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="842.82" y1="321" x2="852.49" y2="315.42" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="864.92" y1="365.81" x2="870.91" y2="363.34" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="880.98" y1="413.13" x2="887.24" y2="411.45" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="890.73" y1="462.14" x2="897.16" y2="461.29" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="890.73" y1="561.86" x2="897.16" y2="562.71" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="880.98" y1="610.87" x2="887.24" y2="612.55" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="864.92" y1="658.19" x2="870.91" y2="660.66" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="842.82" y1="703" x2="852.49" y2="708.58" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="815.06" y1="744.55" x2="820.2" y2="748.49" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="782.11" y1="782.11" x2="786.7" y2="786.7" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="744.55" y1="815.06" x2="748.49" y2="820.2" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="703" y1="842.82" x2="708.58" y2="852.49" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="658.19" y1="864.92" x2="660.66" y2="870.91" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="610.87" y1="880.98" x2="612.55" y2="887.24" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="561.86" y1="890.73" x2="562.71" y2="897.16" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="462.14" y1="890.73" x2="461.29" y2="897.16" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="413.13" y1="880.98" x2="411.45" y2="887.24" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="365.81" y1="864.92" x2="363.34" y2="870.91" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="321" y1="842.82" x2="315.42" y2="852.49" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="279.45" y1="815.06" x2="275.51" y2="820.2" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="241.89" y1="782.11" x2="237.3" y2="786.7" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="208.94" y1="744.55" x2="203.8" y2="748.49" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="181.18" y1="703" x2="171.51" y2="708.58" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="159.08" y1="658.19" x2="153.09" y2="660.66" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="143.02" y1="610.87" x2="136.76" y2="612.55" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="133.27" y1="561.86" x2="126.84" y2="562.71" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="133.27" y1="462.14" x2="126.84" y2="461.29" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="143.02" y1="413.13" x2="136.76" y2="411.45" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="159.08" y1="365.81" x2="153.09" y2="363.34" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="181.18" y1="321" x2="171.51" y2="315.42" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="208.94" y1="279.45" x2="203.8" y2="275.51" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="241.89" y1="241.89" x2="237.3" y2="237.3" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="279.45" y1="208.94" x2="275.51" y2="203.8" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="321" y1="181.18" x2="315.42" y2="171.51" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="365.81" y1="159.08" x2="363.34" y2="153.09" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="413.13" y1="143.02" x2="411.45" y2="136.76" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
<line x1="462.14" y1="133.27" x2="461.29" y2="126.84" stroke="#CBD5E1" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>


    <!-- Primary outer machined titanium aperture ring (symmetrical open arcs) -->
    <path d="M 613.43 158.26 A 368 368 0 0 1 613.43 865.74 L 608.75 849.4 A 351 351 0 0 0 608.75 174.6 Z" fill="url(#trans-ring-main)"/>
    <path d="M 410.57 865.74 A 368 368 0 0 1 410.57 158.26 L 415.25 174.6 A 351 351 0 0 0 415.25 849.4 Z" fill="url(#trans-ring-main)"/>

    <!-- Cardinal titanium precision bridge notches -->
    <rect x="508.5" y="138" width="7" height="36" rx="3.5" fill="url(#trans-ring-main)"/>
    <rect x="508.5" y="850" width="7" height="36" rx="3.5" fill="url(#trans-ring-main)"/>
    <rect x="138" y="508.5" width="36" height="7" rx="3.5" fill="url(#trans-ring-main)"/>
    <rect x="850" y="508.5" width="36" height="7" rx="3.5" fill="url(#trans-ring-main)"/>

    <!-- Subtle precision radar sweep arc (emerald -> cyan glint) -->
    <path d="M 604.34 189.98 A 335 335 0 0 1 846.18 488.63 L 840.2 489.05 A 329 329 0 0 0 602.68 195.74 Z" fill="url(#trans-sweep)"/>
    <circle cx="843.19" cy="488.84" r="5.5" fill="#38BDF8"/>

    <!-- Secondary concentric radar orbit -->
    <circle cx="512" cy="512" r="294" fill="none" stroke="url(#trans-ring-subtle)" stroke-width="2"/>
    <!-- Opposite whisper-thin arc accent for dynamic balance -->
    <path d="M 383.12 776.25 A 294 294 0 0 1 226.73 583.13" fill="none" stroke="url(#trans-ring-main)" stroke-width="4" stroke-linecap="round" opacity="0.65"/>

    <!-- Soft optical shadow behind gemstone -->
    <polygon points="512,264 673.22,350.78 760,512 673.22,673.22 512,760 350.78,673.22 264,512 350.78,350.78" fill="#000000" opacity="0.38" transform="translate(0, 10)"/>

    <!-- 8-Facet Precision-Cut Titanium Gemstone Crown -->
    <polygon points="512,264 673.22,350.78 608.17,415.83 512,376" fill="url(#trans-f-tr)" stroke="#0B0E14" stroke-width="1.8" stroke-linejoin="round"/>
    <polygon points="673.22,350.78 760,512 648,512 608.17,415.83" fill="url(#trans-f-ru)" stroke="#0B0E14" stroke-width="1.8" stroke-linejoin="round"/>
    <polygon points="760,512 673.22,673.22 608.17,608.17 648,512" fill="url(#trans-f-rd)" stroke="#0B0E14" stroke-width="1.8" stroke-linejoin="round"/>
    <polygon points="673.22,673.22 512,760 512,648 608.17,608.17" fill="url(#trans-f-br)" stroke="#0B0E14" stroke-width="1.8" stroke-linejoin="round"/>
    <polygon points="512,760 350.78,673.22 415.83,608.17 512,648" fill="url(#trans-f-bl)" stroke="#0B0E14" stroke-width="1.8" stroke-linejoin="round"/>
    <polygon points="350.78,673.22 264,512 376,512 415.83,608.17" fill="url(#trans-f-ld)" stroke="#0B0E14" stroke-width="1.8" stroke-linejoin="round"/>
    <polygon points="264,512 350.78,350.78 415.83,415.83 376,512" fill="url(#trans-f-lu)" stroke="#0B0E14" stroke-width="1.8" stroke-linejoin="round"/>
    <polygon points="350.78,350.78 512,264 512,376 415.83,415.83" fill="url(#trans-f-tl)" stroke="#0B0E14" stroke-width="1.8" stroke-linejoin="round"/>

    <!-- Specular rim bevel along outer crown silhouette -->
    <polygon points="512,264 673.22,350.78 760,512 673.22,673.22 512,760 350.78,673.22 264,512 350.78,350.78" fill="none" stroke="url(#trans-bevel)" stroke-width="2.4" stroke-linejoin="round"/>

    <!-- Precision recessed obsidian table plane -->
    <polygon points="512,376 608.17,415.83 648,512 608.17,608.17 512,648 415.83,608.17 376,512 415.83,415.83" fill="url(#trans-table)" stroke="url(#trans-bevel)" stroke-width="1.6" stroke-linejoin="round"/>

    <!-- Subtle internal crosshair guides on table -->
    <line x1="512" y1="394" x2="512" y2="444" stroke="#94A3B8" stroke-width="1.6" stroke-linecap="round" opacity="0.45"/>
    <line x1="512" y1="580" x2="512" y2="630" stroke="#94A3B8" stroke-width="1.6" stroke-linecap="round" opacity="0.45"/>
    <line x1="394" y1="512" x2="444" y2="512" stroke="#94A3B8" stroke-width="1.6" stroke-linecap="round" opacity="0.45"/>
    <line x1="580" y1="512" x2="630" y2="512" stroke="#94A3B8" stroke-width="1.6" stroke-linecap="round" opacity="0.45"/>

    <!-- Whisper-soft emerald core ambiance -->
    <circle cx="512" cy="512" r="94" fill="url(#trans-core-glow)"/>

    <!-- Central optical aperture ring (emerald -> cyan precision iris) -->
    <circle cx="512" cy="512" r="58" fill="none" stroke="url(#trans-iris)" stroke-width="6.2"/>
    <circle cx="512" cy="512" r="44" fill="none" stroke="#FFFFFF" stroke-width="1" opacity="0.22"/>

    <!-- 4-Point Precision AI Focal Star / Reticle inside aperture -->
    <polygon points="512,477 522.5,501.5 547,512 522.5,522.5 512,547 501.5,522.5 477,512 501.5,501.5" fill="url(#trans-core-node)"/>

    <!-- Ultra-crisp top bevel specular glint along true octagonal crown edges -->
    <polyline points="264,512 350.78,350.78 512,264" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity="0.78"/>
    <polyline points="512,264 673.22,350.78 760,512" fill="none" stroke="#E2E8F0" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" opacity="0.42"/>
    <polyline points="350.78,350.78 415.83,415.83" fill="none" stroke="#FFFFFF" stroke-width="1.2" stroke-linecap="round" opacity="0.5"/>
  </g>
  </g>
</symbol>
<symbol id="Website" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></symbol>
<symbol id="X" viewBox="0 0 24 24"><path d="M4 3h5l12 18h-5zM20 3l-6.5 8M4 21l6.5-8"/></symbol>
<symbol id="Telegram" viewBox="0 0 24 24"><path d="M2 11L22 3l-4 18-7-6-3 3v-5l9-6-10 6z"/></symbol></defs></svg>
<header><b class="brand"><svg class="mark"><use href="#logo"/></svg>GemRadar <em>AI</em></b>
<nav aria-label="GemRadar channels"><a href="https://gemradar-ai.vercel.app/" target="_blank" rel="noopener noreferrer">Website</a><a href="https://x.com/GemRadar_AI" target="_blank" rel="noopener noreferrer">X</a><a href="https://t.me/GemRadarPawanBot" target="_blank" rel="noopener noreferrer">Telegram<span class="wide"> bot</span></a></nav></header>
<main>
<div class="hero"><svg class="mark"><use href="#logo"/></svg><div class="eyebrow">GemRadar research</div>
<h1>Token explorer</h1><p>Check project links, contracts and price history in one place.</p>
<div class="stats"><span><b id="total">—</b> tokens</span><span><b id="networks">—</b> networks</span><span><b id="completeCount">—</b> with all 3 links</span></div></div>
<div id="status" role="status">Checking feed…</div>
<div class="grid">
<section id="market"><div class="toolbar">
<div class="tabs"><button id="all">All tokens</button><button id="movers">Top movers</button><button id="saved">★ Saved</button></div>
<div class="line"><input id="query" type="search" placeholder="Token or contract" aria-label="Token or address"><select id="chain" aria-label="Network"><option value="">All networks</option></select></div>
<label id="filter"><input type="checkbox" id="complete">Only tokens with Website, X and Telegram</label></div>
<div id="legend"><em>✓ Listed</em> 　– Not listed　 ? Unknown　 ! Excluded</div><div id="list"></div></section>
<section id="detail" hidden><div class="line"><div class="token"><div id="coin"></div><div><div id="asset"></div><small id="network"></small></div></div><button id="save">☆ Save</button></div>
<div id="contract"><span id="address"></span><button id="copy">Copy</button></div>
<div id="project" class="line"><h2>Project links</h2><small id="linkCount"></small></div><nav id="social" class="channel" aria-label="Selected token links"></nav>
<small id="notice">Reported by Bitget. Ownership and safety are unverified.</small>
<div class="divider"></div><div class="line"><small>Price · USD</small><small id="age"></small></div>
<div class="line price"><div id="price"></div><div class="ranges"><button data-range="15">15m</button><button data-range="60">1h</button><button data-range="120">2h</button></div></div>
<canvas id="plot" aria-label="Observed USD prices over time"></canvas>
<div class="line"><small id="start"></small><small id="point"></small></div>
<div class="divider"></div><small id="evidence"></small></section>
</div>
<details><summary>What do the link labels mean?</summary><p>Listed means the source supplied a usable URL. Not listed means it returned an empty field. Unknown means the field was unavailable. Excluded means the URL failed our filters. A listing does not verify project ownership or sellability.</p></details>
<details><summary>How does Top movers work?</summary><p>Up to ten positive price changes over approximately ten minutes using observations 9–11 minutes apart. Stale observations and flagged rows are excluded. Gaps in a chart mean missing observations. This list is for research only.</p></details>
<footer><h2>About GemRadar AI</h2><p>GemRadar tracks token prices and public project links across networks. $GRADAR is the proposed project token. No verified sale contract is published here.</p></footer>
</main>
<script>
const el=id=>document.getElementById(id), chart=el('plot'),net=el('chain'),search=el('query');
const usd=n=>n>0?'$'+n.toLocaleString('en-US',{maximumSignificantDigits:6}):'Unavailable';
const time=t=>new Date(t).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',second:'2-digit'});
const id=r=>r.chain+':'+r.contract;
let data={rows:[]},names={},chosen='',points=[],offline=false;
function draw(cursor){
 const w=chart.clientWidth,h=chart.clientHeight,scale=devicePixelRatio||1;
 chart.width=w*scale;chart.height=h*scale;
 const ctx=chart.getContext('2d');ctx.scale(scale,scale);
 if(!points.length)return;
 const values=points.map(p=>p[1]),lo=Math.min(...values),hi=Math.max(...values);
 const first=points[0][0],last=points.at(-1)[0];
 const x=t=>last===first?w/2:6+(w-12)*(t-first)/(last-first);
 const y=v=>hi===lo?h/2:28+(h-55)*(hi-v)/(hi-lo);
 ctx.strokeStyle='#23313f';ctx.lineWidth=1;
 for(let k=0;k<5;k++){
  const gy=28+(h-55)*k/4;
  ctx.beginPath();ctx.moveTo(0,gy);ctx.lineTo(w,gy);ctx.stroke();
 }
 ctx.font='12px system-ui';ctx.fillStyle='#b5ccd9';ctx.fillText(usd(hi),4,15);
 if(lo!==hi)ctx.fillText(usd(lo),4,h-5);
 ctx.strokeStyle=ctx.fillStyle='#50e5bc';ctx.lineWidth=2;
 let selected=points.at(-1);
 points.forEach(([t,v],i)=>{
   const prev=points[i-1];
   if(prev&&t-prev[0]<240000){ctx.beginPath();ctx.moveTo(x(prev[0]),y(prev[1]));ctx.lineTo(x(t),y(v));ctx.stroke()}
   ctx.beginPath();ctx.arc(x(t),y(v),2.5,0,2*Math.PI);ctx.fill();
   if(Math.abs(x(t)-cursor)<Math.abs(x(selected[0])-cursor))selected=points[i];
 });
 ctx.strokeStyle='white';ctx.beginPath();ctx.arc(x(selected[0]),y(selected[1]),5,0,2*Math.PI);ctx.stroke();
 el('start').textContent=points.length===1?'First sample':time(first);
 el('point').textContent=time(selected[0])+' · '+usd(selected[1]);
}
let tab='all',range=60,saved=new Set(),pending=false,timer,expiry;
try{saved=new Set(JSON.parse(localStorage.getItem('radar-saved')||'[]'))}catch{}
const archived=null;
const stale=r=>offline||r.stale||(!archived&&Date.now()-r.points.at(-1)[0]>240000);
function change(r){
 if(stale(r))return null;
 const [t,v]=r.points.at(-1);
 const prev=r.points.find(([at])=>Math.abs(t-at-600000)<=60000);
 const pct=prev?(v/prev[1]-1)*100:null;
 return Number.isFinite(pct)?pct:null;
}
const channels=['Website','X','Telegram'];
const statusText={listed:'Listed',unknown:'Unknown',missing:'Not listed',excluded:'Excluded'};
const sign={listed:'✓',unknown:'?',missing:'–',excluded:'!'};
const count=r=>channels.filter(c=>r.links?.[c]).length;
function chip(r,c,full=false){
 const url=r.links?.[c],has=typeof url==='string'&&url.startsWith('https://');
 const state=has?'listed':['missing','excluded'].includes(r.states?.[c])?r.states[c]:'unknown';
 const node=document.createElement(full&&has?'a':'span');
 node.className=(full?'link ':'chip ')+state;
 node.title=c+' · '+statusText[state];
 if(!full){node.textContent=sign[state]+' '+c;return node}
 const label=document.createElement('b'),value=document.createElement('span');
 label.innerHTML='<svg aria-hidden="true"><use href="#'+c+'"/></svg>'+c;
 value.textContent=has?'Open':statusText[state];node.append(label,value);
 if(has){
  node.href=url;node.target='_blank';node.rel='noopener noreferrer nofollow';
  const u=new URL(url),sub=document.createElement('small');
  sub.textContent=c==='Website'?u.hostname:u.pathname.slice(1).split('/')[0];
  node.title=url;node.append(sub);
 }
 return node;
}
function avatar(r){
 const a=document.createElement('span');a.className='avatar';
 const hue=[163,252,39,199,337,96][r.contract.charCodeAt(r.contract.length-1)%6];
 a.style.background='hsl('+hue+' 35% 19%)';a.style.color='hsl('+hue+' 78% 77%)';
 a.textContent=Array.from(r.symbol||r.contract).slice(0,2).join('').toUpperCase();return a;
}
function render(){
 const total=data.rows.filter(r=>r.points.length);
 el('total').textContent=total.length;el('networks').textContent=new Set(total.map(r=>r.chain)).size;
 el('completeCount').textContent=total.filter(r=>count(r)===3).length;
 let rows=total.filter(r=>(!net.value||r.chain===net.value)&&((r.symbol||'')+' '+r.contract).toLowerCase().includes(search.value.trim().toLowerCase()));
 if(el('complete').checked)rows=rows.filter(r=>count(r)===3);
 if(tab==='saved')rows=rows.filter(r=>saved.has(id(r)));
 if(tab==='movers')rows=rows.filter(r=>r.risk!=='flagged'&&change(r)>0).sort((a,b)=>change(b)-change(a)).slice(0,10);
 else rows.sort((a,b)=>count(b)-count(a));
 for(const t of ['all','movers','saved'])el(t).setAttribute('aria-pressed',String(tab===t));
 const current=rows.find(r=>id(r)===chosen)||rows[0],list=el('list');
 el('status').textContent=(archived?'Offline archive · 21 Dec 2026 · ':offline?'Offline · ':data.status==='paused'?'Paused · ':data.status==='degraded'?'Limited coverage · ':'Bitget trial · ')+(data.checked?time(data.checked)+' · '+rows.length+' shown':'Waiting for data');
 list.replaceChildren();el('detail').hidden=!current;
 if(!current){
   const msg=document.createElement('div');msg.id='empty';
   msg.textContent=el('complete').checked?'No matching tokens with all three links.':tab==='saved'?'Save a token to track it here.':tab==='movers'?'No positive moves with comparable samples yet.':data.rows.length?'No matching tokens.':'No price observations available yet.';
   list.append(msg);return;
 }
 chosen=id(current);points=current.points.filter(p=>p[0]>=current.points.at(-1)[0]-range*60000);
 const label=r=>r.symbol||r.contract.slice(0,8)+'…';
 el('coin').replaceChildren(avatar(current));el('asset').textContent=label(current);el('network').textContent=names[current.chain];
 el('age').textContent=stale(current)?'Stale':archived?'Archived':'Updated '+time(points.at(-1)[0]);
 el('price').textContent=usd(points.at(-1)[1]);el('address').textContent=current.contract;
 const usd=v=>Number.isFinite(v)?'$'+v.toLocaleString('en-US',{maximumSignificantDigits:5}):'—';
 const m=current.market||{};
 el('evidence').textContent='Market cap '+usd(m.marketCap)+' · FDV '+usd(m.fdv)+' · Liquidity '+usd(m.liquidityUsd)+' · 24h volume '+usd(m.volume24h)+' · Collected '+new Date(current.points.at(-1)[0]).toLocaleString()+' · Provider time unknown · Holders '+(current.holders??'unknown')+' · '+(current.risk==='flagged'?'Risk flagged':'Verification incomplete');
 el('social').replaceChildren(...channels.map(c=>chip(current,c,true)));
 el('linkCount').textContent=count(current)+' of 3 listed';
 el('notice').textContent=count(current)?'Bitget listings · Project ownership unverified.':'Unknown means no data. Excluded links failed our filters.';
 el('save').textContent=saved.has(chosen)?'★ Saved':'☆ Save';
 for(const b of document.querySelectorAll('[data-range]'))b.setAttribute('aria-pressed',String(+b.dataset.range===range));
 draw();
 for(const r of rows){
  const btn=document.createElement('button');btn.className='listrow';btn.setAttribute('aria-pressed',String(id(r)===chosen));
  const pair=document.createElement('span'),token=document.createElement('span'),info=document.createElement('span'),value=document.createElement('span'),links=document.createElement('span');
  pair.className='pair';token.className='token';value.className='value';links.className='links';
  const name=document.createElement('strong'),sub=document.createElement('small'),note=document.createElement('small');
  name.textContent=label(r);sub.textContent=names[r.chain]+' · …'+r.contract.slice(-5);
  info.append(name,sub);token.append(avatar(r),info);value.textContent=usd(r.points.at(-1)[1]);
  const pct=change(r);
  note.textContent=r.risk==='flagged'?'Risk flagged':stale(r)?'Stale':pct===null?'10m unavailable':(pct>0?'+':'')+pct.toFixed(2)+'% · 10m';
  note.className=r.risk==='flagged'?'down':pct>0?'up':pct<0?'down':'';
  value.append(note);pair.append(token,value);links.append(...channels.map(c=>chip(r,c)));btn.append(pair,links);
  btn.onclick=()=>{chosen=id(r);render();el('detail').scrollIntoView({block:'nearest'})};list.append(btn);
 }
}
el('complete').onchange=render;
el('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(el('address').textContent);el('copy').textContent='Copied'}
 catch{getSelection().selectAllChildren(el('address'));el('copy').textContent='Selected'}
 setTimeout(()=>el('copy').textContent='Copy',1500);
};
async function refresh(){
 if(pending||document.hidden)return;
 pending=true;
 try{
  let next=archived;
  if(!next){
    const res=await fetch('/api/markets',{signal:AbortSignal.timeout(10000)});
    if(!res.ok)throw Error();
    next=await res.json();
  }
  if(!next.networks||!Array.isArray(next.rows))throw Error();
  if(net.options.length===1)for(const n of next.networks){names[n.chain]=n.name;net.add(new Option(n.name,n.chain))}
  data=next;offline=false;
 }catch{offline=true}
 pending=false;render();
 if(!archived){
   clearTimeout(timer);clearTimeout(expiry);
   const untilStale=Math.min(...data.rows.filter(r=>r.points.length&&!stale(r)).map(r=>r.points.at(-1)[0]+240001-Date.now()));
   if(Number.isFinite(untilStale))expiry=setTimeout(render,Math.max(1,untilStale));

   timer=setTimeout(refresh,offline?60000:Math.max(30000,Math.min(120000,(data.next||Date.now()+105000)-Date.now()+15000)));
 }
}
for(const t of ['all','movers','saved'])el(t).onclick=()=>{tab=t;render()};
for(const b of document.querySelectorAll('[data-range]'))b.onclick=()=>{range=+b.dataset.range;render()};
el('save').onclick=()=>{
 if(saved.has(chosen))saved.delete(chosen);else saved.add(chosen);
 try{localStorage.setItem('radar-saved',JSON.stringify([...saved]))}catch{}
 render();
};
net.onchange=search.oninput=render;
chart.onpointermove=e=>draw(e.clientX-chart.getBoundingClientRect().left);
window.onresize=()=>draw();
document.onvisibilitychange=()=>{if(!document.hidden&&!archived)refresh()};

refresh();
</script></html>`;
