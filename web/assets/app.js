(function () {
  "use strict";
  let TOKENS=[], byId=Object.create(null), feed, coin, failed=false, research="top", windowMinutes=60;
  const $ = (sel, el = document) => el.querySelector(sel);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------------- formatting ---------------- */
  const SUB = "₀₁₂₃₄₅₆₇₈₉";
  function fmtPrice(p) {
    if (!Number.isFinite(p)||p<=0) return "—";
    if (p < 1e-16) return "$"+p.toExponential(3);
    if (p >= 1) return "$" + p.toLocaleString("en-US", { maximumFractionDigits: 4 });
    if (p >= 0.001) return "$" + p.toPrecision(4);
    const s = p.toFixed(20).split(".")[1];
    const zeros = s.match(/^0*/)[0].length;
    const digits = s.slice(zeros, zeros + 4);
    const sub = String(zeros).split("").map((d) => SUB[+d]).join("");
    return "$0.0" + sub + digits;
  }
  function fmtUsd(n) {
    if (n == null) return "—";
    if(n>0&&n<1)return "<$1";
    const a = Math.abs(n);
    if (a >= 1e9) return "$" + (n / 1e9).toFixed(2) + "B";
    if (a >= 1e6) return "$" + (n / 1e6).toFixed(2) + "M";
    if (a >= 1e3) return "$" + (n / 1e3).toFixed(1) + "K";
    return "$" + n.toFixed(0);
  }
  function fmtNum(n) {
    if (n == null) return "—";
    if (n >= 1e9) return (n / 1e9).toFixed(2) + "B";
    if (n >= 1e6) return (n / 1e6).toFixed(2) + "M";
    if (n >= 1e4) return (n / 1e3).toFixed(1) + "K";
    return Math.round(n).toLocaleString("en-US");
  }
  function fmtPct(n, digits = 1) {
    if (n == null || isNaN(n)) return "—";
    return (n > 0 ? "+" : "") + n.toFixed(digits) + "%";
  }
  const cls = (n) => (n > 0 ? "up" : n < 0 ? "down" : "");
  function fmtAge(min) {
    if (min==null) return "—";
    if (min < 60) return min + "m";
    if (min < 60 * 48) return Math.floor(min / 60) + "h";
    return Math.floor(min / 1440) + "d";
  }
  function fmtShortTime(at) {
    if (!at) return "";
    const d = new Date(at);
    if (!Number.isFinite(d.getTime())) return "";
    const sameDay = d.toDateString() === new Date().toDateString();
    return sameDay
      ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      : d.toLocaleDateString([], { month: "short", day: "numeric" }) + " " + d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  const shortAddr = (a) => a.slice(0, 5) + "…" + a.slice(-4);

  /* ---------------- chains & links ---------------- */
  const CHAINS = {
    sol: { name: "Solana", short: "SOL", color: "#9b6bff" },
    bnb: { name: "BNB Chain", short: "BNB", color: "#f0b90b" },
    eth: { name: "Ethereum", short: "ETH", color: "#7d8cff" },
  };

  const STATUS = {
    pass: { label: "Qualified", pill: "pass" },
    warn: { label: "Caution", pill: "warn" },
    fail: { label: "Rejected", pill: "fail" },
    missing: { label: "Unverified", pill: "info" },
  };
  /* ---------------- persistence (per-device) ---------------- */
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem("gr:" + k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem("gr:" + k, JSON.stringify(v)); } catch {} },
  };
  let saved = new Set(store.get("saved", []));
  function toggleSaved(id) {
    saved.has(id) ? saved.delete(id) : saved.add(id);
    store.set("saved", [...saved]);
    document.querySelectorAll(`[data-fav="${id}"]`).forEach((b) => {
      b.setAttribute("aria-pressed", saved.has(id));
      b.innerHTML = ICON.star(saved.has(id));
    });
    updateSavedBadge();
    if (route().name === "saved") render();
  }
  function updateSavedBadge() {
    document.querySelectorAll("[data-saved-count]").forEach((el) => {
      el.textContent = saved.size || "";
      el.hidden = !saved.size;
    });
  }

  /* ---------------- icons ---------------- */
  const ICON = {
    star: (on) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="${on ? "var(--warn)" : "none"}" stroke="${on ? "var(--warn)" : "currentColor"}" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/></svg>`,
    web: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg>`,
    x: `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.8 3h3.1l-6.8 7.8L22 21h-6.3l-4.9-6.4L5.2 21H2.1l7.3-8.3L2 3h6.4l4.4 5.9L17.8 3zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5z"/></svg>`,
    tg: `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.4 4.3L2.9 11.4c-1.3.5-1.2 1.2-.2 1.5l4.7 1.5 1.8 5.6c.2.6.4.8.9.8.4 0 .6-.2.9-.4l2.3-2.2 4.8 3.5c.9.5 1.5.2 1.7-.8l3.1-14.8c.3-1.3-.5-1.9-1.5-1.8zM9.2 14l9-5.7c.4-.3.8-.1.5.2l-7.4 6.7-.3 3.2L9.2 14z"/></svg>`,
    copy: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 012-2h9"/></svg>`,
    back: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>`,
    share: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 002 2h10a2 2 0 002-2v-6"/></svg>`,
    ext: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5"/></svg>`,
  };
  const GATE_ICON = { pass: "✓", warn: "!", fail: "✕", missing: "?" };

  /* ---------------- shared fragments ---------------- */
  function tokenLogo(t, size = 40) {
    const c = CHAINS[t.chain];
    return `<span class="tlogo" style="--h:${t.hue};--s:${size}px" aria-hidden="true">${esc(t.symbol.slice(0, 2))}<i class="chainbadge" style="background:${c.color}" title="${c.name}">${c.short[0]}</i></span>`;
  }
  function statusPill(t) {
    const s = STATUS[t.eval.status];
    return `<span class="pill ${s.pill}"><span class="dot"></span>${s.label}</span>`;
  }
  function socials(t) {
    const items = [["website", ICON.web, "Website"], ["x", ICON.x, "X"], ["telegram", ICON.tg, "Telegram"]];
    return `<span class="socials">${items.map(([k, ic, label]) => t.links[label]
      ? `<a class="soc" href="${esc(t.links[label])}" target="_blank" rel="noopener noreferrer" title="${label} · ${t.reviewed?"reviewed":"source link, ownership unverified"}" aria-label="${label}">${ic}</a>`
      : `<span class="soc off" title="No ${label} listed" aria-label="No ${label}">${ic}</span>`).join("")}</span>`;
  }
  function favBtn(t) {
    const on = saved.has(t.id);
    return `<button class="icon-btn fav" data-fav="${t.id}" aria-pressed="${on}" aria-label="Save ${esc(t.symbol)}">${ICON.star(on)}</button>`;
  }

  function tokenRow(t) {
    return `<div class="trow" role="listitem">
      <a class="trow-link" href="#/token/${t.id}" aria-label="Open ${esc(t.name)}"></a>
      <div class="c-token">${tokenLogo(t)}<div class="tname"><b>${esc(t.symbol)}</b><span class="faint">${t.stale?(t.at?"Stale · "+esc(fmtShortTime(t.at))+" · ":"No quote · "):""}${esc(t.name)}</span></div></div>
      <div class="c-age"><span class="lbl">Age</span><span class="mono">${fmtAge(t.ageMin)}</span></div>
      <div class="c-price"><span class="lbl">Price</span><span class="mono">${fmtPrice(t.price)}</span></div>
      <div class="c-ch"><span class="lbl">5m</span><span class="mono ${t.stale?"":cls(t.ch5m)}">${t.stale?"—":fmtPct(t.ch5m)}</span></div>
      <div class="c-mcap"><span class="lbl">MCap</span><span class="mono">${fmtUsd(t.mcap)}</span></div>
      <div class="c-liq"><span class="lbl">Liq</span><span class="mono">${fmtUsd(t.liq)}</span></div>
      <div class="c-vol"><span class="lbl">Vol 24h</span><span class="mono">${fmtUsd(t.vol24)}</span></div>
      <div class="c-sec">${statusPill(t)}</div>
      <div class="c-soc">${socials(t)}</div>
      <div class="c-fav">${favBtn(t)}</div>
    </div>`;
  }
  const listHead = `<div class="thead" aria-hidden="true">
      <div class="c-token">Token</div><div class="c-age">Age</div><div class="c-price">Price</div><div class="c-ch">5m</div>
      <div class="c-mcap">MCap</div><div class="c-liq">Liquidity</div><div class="c-vol">Vol 24h</div>
      <div class="c-sec">Security</div><div class="c-soc">Links</div><div class="c-fav"></div></div>`;

  /* ---------------- views ---------------- */
  const ui = store.get("explore", { chain: "all", sort: "new", hideRejected: true, q: "" });

  function viewExplore() {
    const chips = [["sol", "Solana"], ["bnb", "BNB"], ["eth", "Ethereum"]];
    const sorts = [["new", "Newest"], ["trend","Trending · positive 5m"], ["ch5m", "5m change"], ["liq", "Liquidity"], ["mcap", "Market cap"], ["vol24", "Volume 24h"]];
    let list = TOKENS.slice();
    if (ui.chain !== "all") list = list.filter((t) => t.chain === ui.chain);
    if (ui.hideRejected) list = list.filter((t) => t.eval.status !== "fail");
    if (ui.q) {
      const q = ui.q.toLowerCase();
      list = list.filter((t) => t.name.toLowerCase().includes(q) || t.symbol.toLowerCase().includes(q) || t.address.toLowerCase().includes(q));
    }
    if(ui.sort==="trend")list=list.filter(t=>t.ch5m>0&&t.eval.status!=="fail"&&!t.stale);
    const metric=t=>ui.sort==="new"?t.createdMs:ui.sort==="trend"?t.ch5m:t[ui.sort];
    list.sort((a,b)=>(metric(b)??-Infinity)-(metric(a)??-Infinity));
    const counts = { pass: 0, warn: 0, fail: 0, missing: 0 };
    TOKENS.forEach((t) => counts[t.eval.status]++);

    return `<header class="page-head">
        <div><h1>Explore</h1><p class="muted">New launches and market activity. Only tokens with current security evidence can rank.</p></div>
      </header>
      <section class="kpis" aria-label="Firewall summary">
        <div class="kpi"><span class="faint">Tracked</span><b class="mono">${TOKENS.length}</b></div>
        <div class="kpi"><span class="faint">Qualified</span><b class="mono up">${counts.pass}</b></div>
        <div class="kpi"><span class="faint">Caution</span><b class="mono" style="color:var(--warn)">${counts.warn}</b></div>
        <div class="kpi"><span class="faint">Unverified</span><b class="mono" style="color:var(--info)">${counts.missing}</b></div>
        <div class="kpi"><span class="faint">Rejected</span><b class="mono down">${counts.fail}</b></div>
      </section>
      <div class="toolbar">
        <label class="search"><span class="sr-only">Search tokens</span>
          <input id="q" type="search" placeholder="Search name, symbol or contract" value="${esc(ui.q)}" autocomplete="off"></label>
        <label class="select network"><select id="network" aria-label="Network"><option value="all">All chains</option>${Object.entries(CHAINS).map(([code,c])=>`<option value="${code}" ${ui.chain===code?"selected":""}>${esc(c.name)} (${TOKENS.filter(t=>t.chain===code).length})</option>`).join("")}</select></label>
        <div class="chips" role="group" aria-label="Chain">${chips.map(([k, l]) => `<button class="chip" data-chain="${k}" aria-pressed="${ui.chain === k}">${l}</button>`).join("")}</div>
        <div class="toolbar-right">
          <label class="select"><span class="sr-only">Sort by</span><select id="sort">${sorts.map(([k, l]) => `<option value="${k}" ${ui.sort === k ? "selected" : ""}>Sort: ${l}</option>`).join("")}</select></label>
          <label class="toggle"><input type="checkbox" id="hideRejected" ${ui.hideRejected ? "checked" : ""}><span>Hide rejected</span></label>
        </div>
      </div>
      <div class="tlist" role="list">${listHead}${list.map(tokenRow).join("") || `<div class="empty">No tokens match these filters.</div>`}</div>`;
  }

  function viewSaved() {
    const list = TOKENS.filter((t) => saved.has(t.id));
    return `<header class="page-head"><div><h1>Saved</h1><p class="muted">Your watchlist. Stored on this device only.</p></div></header>
      ${saved.size>list.length?`<p class="notice">${saved.size-list.length} saved contracts outside the current snapshot.</p>`:""}
      ${list.length ? `<div class="tlist" role="list">${listHead}${list.map(tokenRow).join("")}</div>`
        : `<div class="empty big"><div class="empty-star">${ICON.star(false)}</div><b>No saved tokens yet</b><p class="muted">Tap the star on any token to keep it here.</p><a class="btn primary" href="#/explore">Explore tokens</a></div>`}`;
  }

  function when(at){
    return at && Number.isFinite(new Date(at).getTime()) ? new Date(at).toLocaleString() : "Unavailable";
  }
  const bot="https://t.me/GemRadarPawanBot";
  const heading=(title,desc)=>`<header class="page-head"><div><h1>${title}</h1><p class="muted">${desc}</p></div></header>`;
  function viewMovers(){
    const list=TOKENS.filter(t=>!t.stale&&t.ch5m>0&&t.eval.status!=="fail").sort((a,b)=>b.ch5m-a.ch5m);
    return heading("Movers","Fresh positive 5-minute moves. Price movement alone does not qualify a token for Top 10.")+
      `<div class="tlist" role="list">${listHead}${list.map(tokenRow).join("")||'<div class="empty">No recent positive changes reported.</div>'}</div>`;
  }
  function viewResearch(){
    const tab=[["top","Top 10"],["gems","Gems"],["momentum","Momentum"]];
    const ranked=(feed?.views[research]||[]).filter(r=>!failed&&r.until>Date.now())
      .map(r=>byId[r.id]).filter(t=>t?.eval.status==="pass"&&!t.stale);
    const held=TOKENS.filter(t=>t.eval.status!=="pass");
    return heading("Research","Only tokens that clear every required check can rank. Missing evidence leaves a slot open.")+
      `<div class="chips">${tab.map(([k,v])=>`<button class="chip" data-research="${k}" aria-pressed="${research===k}">${v}</button>`).join("")}</div>
      <p class="notice">${{top:"Public Top 10 uses automated research and security checks.",gems:"Independently reviewed launches less than one hour old.",momentum:"Reviewed tokens with positive, accelerating five-minute changes."}[research]}</p>
      <ol class="top10">${ranked.map((t,i)=>`<li class="rcard">
        <a class="trow-link" href="#/token/${t.id}" aria-label="Open ${esc(t.name)}"></a>
        <div class="rank mono">${String(i+1).padStart(2,"0")}</div>
        <div class="rmain"><div class="rhead">${tokenLogo(t,36)}<div class="tname"><b>${esc(t.symbol)}</b><span class="faint">${esc(t.name)} · ${CHAINS[t.chain].name}</span></div>
          <div class="rscore"><span>Score</span><b class="mono">${t.score??"—"}</b></div></div>
          <p class="why">${esc(t.reason||"Current evidence passed")}</p>${signals(t)}
          <div class="rfoot mono">${fmtUsd(t.mcap)} cap · ${fmtUsd(t.liq)} liquidity · ${fmtPct(t.ch5m)} 5m</div>
        </div></li>`).join("")}</ol>
        <p class="muted">${ranked.length} of 10 slots filled.</p>
        <h2 class="h2">Held back · ${held.length}</h2><div class="heldlist">${held.map(t=>`<a class="held" href="#/token/${t.id}">${tokenLogo(t,32)}<div><b>${esc(t.symbol)}</b> ${statusPill(t)}<p>${esc(t.reason||"More evidence needed")}</p></div></a>`).join("")}</div>`;
  }
  function signals(t){
    return `<div class="sigs">${["Security","Growth","Entry","Confidence"].map((name,i)=>{
      const v=t.signals?.[i];
      return `<div class="sig"><span>${name} · ${v??"—"}</span>${Number.isFinite(v)?`<div class="bar"><i style="width:${Math.max(0,Math.min(100,v))}%"></i></div>`:""}</div>`;
    }).join("")}</div>`;
  }
  function news(){
    return (feed?.announcements||[]).map(a=>`<article class="notice"><b>${esc(a.title)}</b><p>${esc(a.body)}</p><small>${when(a.publishedAt)}</small></article>`).join("");
  }
  function viewAlerts(){
    return heading("Alerts","Ranking changes and official announcements from the shared research service.")+
      `<div class="alert-setup"><div><b>Telegram delivery</b><p class="muted">Open @GemRadarPawanBot to manage alerts. Automatic updates follow qualification and delivery preferences.</p></div>
        <a class="btn primary" href="${bot}?start=alerts">Open Telegram</a></div>
      <div class="alert-types">${[["Ranking","Material Top 10 changes"],["Security","Risk evidence and exclusions"],["News","Owner-published updates"]].map(([a,b])=>`<div class="atype"><b>${a}</b><span class="muted small">${b}</span></div>`).join("")}</div>
      ${news()}<h2 class="h2">Recent decisions</h2>
      <ul class="feed">${(feed?.events||[]).map(e=>{
        const id=String(e.key).replace(/^solana:/,"sol:").replace(/^ethereum:/,"eth:").replace(/^bsc:/,"bnb:");
        const t=byId[id];
        return `<li><a href="${t?"#/token/"+t.id:"#/methodology"}"><span class="g missing">◆</span><div><b>${esc(t?.symbol||shortAddr(id))}</b> · ${esc(String(e.code||"Update").replaceAll("_"," "))}<span class="muted small d">${esc(e.reason||"")}</span></div><small>${when(e.at)}</small></a></li>`;
      }).join("")||'<li class="panel">No recent decisions available.</li>'}</ul>`;
  }
  function chart(points=[]){
    const valid=points.filter(([at,p])=>Number.isFinite(p)&&p>0&&Number.isFinite(at)&&at<=Date.now()).sort((a,b)=>a[0]-b[0]);
    const inRange=windowMinutes===0?valid:valid.filter(([at])=>at>=Date.now()-windowMinutes*60000);
    const historical=windowMinutes!==0&&inRange.length<2&&valid.length>=2;
    const data=historical?valid:inRange;
    const controls=`<div class="chips">${[[15,"15m"],[60,"60m"],[120,"120m"],[0,"All"]].map(([m,l])=>`<button class="chip" data-range="${m}" aria-pressed="${windowMinutes===m}">${l}</button>`).join("")}</div>`;
    if(data.length<2)return controls+'<p class="muted">Waiting for two comparable price observations.</p>';
    const prices=data.map(p=>p[1]),low=Math.min(...prices),high=Math.max(...prices);
    const x=t=>12+576*(t-data[0][0])/(data.at(-1)[0]-data[0][0]||1);
    const y=p=>high===low?100:182-160*(p-low)/(high-low);
    const path=data.map(([at,p],i)=>(!i||at-data[i-1][0]>360000?"M":"L")+x(at)+" "+y(p)).join(" ");
    const label=historical?`<p class="muted small">Historical · no fresh points in ${windowMinutes}m · last observed ${when(data.at(-1)[0])}</p>`:"";
    return controls+label+`<p>Low ${fmtPrice(low)} · High ${fmtPrice(high)}</p><svg viewBox="0 0 600 205" role="img" aria-label="Sampled USD prices"><path stroke="var(--accent)" fill="none" stroke-width="3" d="${path}"/>${data.map(([at,p])=>`<circle cx="${x(at)}" cy="${y(p)}" r="4" fill="var(--accent)"><title>${when(at)} · ${fmtPrice(p)}</title></circle>`).join("")}</svg><small>${when(data[0][0])} — ${when(data.at(-1)[0])}</small>`;
  }
  const contract=a=>`<div class="addr-row"><code>${esc(a)}</code><button class="btn copy" data-copy="${esc(a)}"><span>Copy</span></button></div>`;
  function viewToken(id){
    const t=byId[id];
    if(!t)return '<a href="#/explore">← Explore</a><p>This contract is unavailable in the current snapshot.</p>';
    return `<div class="dtop"><a class="btn" href="#/explore">←</a><div class="dtitle">${tokenLogo(t,46)}<div><h1>${esc(t.symbol)}</h1>${esc(t.name)} · ${CHAINS[t.chain].name}</div></div>${favBtn(t)}<button class="btn" id="shareBtn">Share</button></div>
      ${contract(t.address)}<div class="dgrid"><section class="panel chart-panel"><b class="big">${fmtPrice(t.price)}</b> · ${t.stale?(t.at?"Stale · ":"No quote · "):""}${when(t.at)}
      <p>${esc(t.source||"Source unavailable")} · Sampled USD</p>${chart(t.points)}</section>
      <section class="panel">${statusPill(t)}<p>${esc(t.reason||"Evidence incomplete")}</p>${signals(t)}</section>
      <section class="panel">Market cap ${fmtUsd(t.mcap)} · Liquidity ${fmtUsd(t.liq)} · 24h volume ${fmtUsd(t.vol24)}<p>${socials(t)}</p><small>${t.reviewed?"Social links independently reviewed.":"Source-listed links. Ownership unverified."}</small></section></div>`;
  }
  const launched=()=>coin?.verified&&coin.launched&&!coin.previewMode&&coin.identity?.network?.toLowerCase()==="solana"&&/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(coin.identity.mintAddress);
  function viewGradar(){
    const live=launched(),m=live?coin.market:null,a=live?coin.identity.mintAddress:null;
    const buy=live&&coin.buyEnabled===true&&!coin.stale&&m?.priceUsd>0&&m.liquidityUsd>0&&Date.parse(m.fetchedAt)<=Date.now()&&Date.now()-Date.parse(m.fetchedAt)<180000;
    return `<div class="dtitle"><img width="72" height="72" alt="" src="/brand/GemRadarAI-GRADAR-Token.webp"><div><h1>$GRADAR</h1>${esc(coin?.statusLabel||"Launch status unavailable")}</div></div>
      <p>Independent research rules apply. No ranking advantage.</p>
      ${live?contract(a):""}
      <div class="dgrid"><section class="panel"><h2>Solana · Pump.fun</h2>
      ${live?`<p>${fmtPrice(m.priceUsd)} · Liquidity ${fmtUsd(m.liquidityUsd)}</p><p>${esc(m.source||"Market unavailable")} · ${when(m.fetchedAt)}</p>${chart(m.history)}<p><a href="https://solscan.io/token/${a}">Verify contract</a></p>`:"<p>Market data requires a verified launch and exact mint.</p>"}
      ${buy?`<a class="btn primary" rel="noopener noreferrer" href="https://pump.fun/coin/${a}">Buy on Pump.fun ↗</a>`:'<button class="btn" disabled>Buy unavailable</button>'}
      <p class="muted">Digital assets can lose their entire value. Review every transaction yourself.</p></section>
      <section class="panel"><h2>Tokenomics proposal</h2><p>1 billion proposed supply. Subject to funding, platform mechanics and owner approval.</p>
      ${[["Public circulation",80],["Community",10],["Development",5],["Founder",5]].map(([k,n])=>`<p>${k} · ${n}%</p><div class="bar"><i style="width:${n}%"></i></div>`).join("")}
      <p>Actual allocations and vesting remain unverified.</p></section>
      ${["utility","roadmap"].map(k=>`<section class="panel"><h2>${k==="utility"?"Utilities":"Roadmap"}</h2>${(coin?.[k]||[]).map(x=>`<p><b>${esc(x.feature||x.phase)}</b> · ${esc(x.status)}<br>${esc(x.detail)}</p>`).join("")}</section>`).join("")}
      <section class="notice wide"><b>GRADAR Earn · Future proposal</b><p>Mining and staking are inactive. No payouts, guaranteed rewards or conversion. Separate approval and funding required.</p></section></div>`;
  }
  function viewAudit(){
    return heading("Research methodology","Every rank starts with current market and security evidence.")+
      `<div class="panel"><h2>How we rank tokens</h2>
      <p>Market coverage spans Bitget’s supported networks. Independent controls and exit checks are available for Solana, BNB Chain and Ethereum. Other networks remain observation-only.</p>
      <p>Top 10 requires fresh market, social, contract, distribution and exit evidence. Gems and Momentum require independent review. Trending sorts positive five-minute price changes and does not imply eligibility.</p>
      <a href="/privacy.html">Privacy</a></div>
      <h2>Install GemRadar</h2><p>Android Chrome · Menu → Install app. iPhone or iPad · Safari → Share → Add to Home Screen.</p>`;
  }
  function route() {
    const h = location.hash.replace(/^#\/?/, "");
    const [name, arg] = h.split("/");
    return { name: ["explore", "movers", "research", "saved", "alerts", "token", "gradar", "methodology"].includes(name) ? name : "explore", arg };
  }
  const main = $("#main");
  function render() {
    const r = route();
    const html = { explore: viewExplore, movers:viewMovers, research: viewResearch, saved: viewSaved, alerts: viewAlerts, gradar:viewGradar,methodology:viewAudit,token: () => viewToken(r.arg) }[r.name]();
    const focus=document.activeElement;
    const editing=focus?.id==="q";
    const cursor=editing?focus.selectionStart:0;
    main.innerHTML = html;
    if(editing&&$("#q")){$("#q").focus({preventScroll:true});$("#q").setSelectionRange(cursor,cursor);}
    document.querySelectorAll("[data-nav]").forEach((a) => a.setAttribute("aria-current", a.dataset.nav === r.name || (r.name === "token" && a.dataset.nav === "explore") ? "page" : "false"));
    const t = r.name === "token" && byId[r.arg];
    document.title = t ? `${t.symbol} — GemRadar AI` : `${r.name[0].toUpperCase() + r.name.slice(1)} — GemRadar AI`;

  }

  // Event delegation
  document.addEventListener("click", (e) => {
    const fav = e.target.closest("[data-fav]");
    if (fav) { e.preventDefault(); toggleSaved(fav.dataset.fav); return; }
    const chip = e.target.closest("[data-chain]");
    if (chip) { ui.chain = ui.chain===chip.dataset.chain?"all":chip.dataset.chain; store.set("explore", ui); render(); return; }
    const cp = e.target.closest("[data-copy]");
    if (cp) {
      navigator.clipboard?.writeText(cp.dataset.copy).then(() => {
        const s = cp.querySelector("span"); s.textContent = "Copied"; setTimeout(() => (s.textContent = "Copy"), 1400);
      });
      return;
    }
    if (e.target.closest("#shareBtn")) {
      const t = byId[route().arg]; if(!t)return;
      const data = { title: `${t.symbol} — GemRadar AI research`, text: `${t.name} (${t.symbol}): ${STATUS[t.eval.status].label} by the GemRadar risk firewall.`, url: location.href };
      if (navigator.share) navigator.share(data).catch(() => {});
      else navigator.clipboard?.writeText(location.href).then(() => toast("Report link copied"));
      return;
    }
    if (e.target.closest("[data-menu-open]")) { openMenu(true); return; }
    if (e.target.closest("[data-menu-close]") || e.target.classList.contains("scrim")) { openMenu(false); return; }
    if (e.target.closest("[data-theme-toggle]")) { setTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light"); return; }
  });
  let qTimer;
  document.addEventListener("input", (e) => {
    if (e.target.id === "q") {
      ui.q=e.target.value;
      clearTimeout(qTimer);
      qTimer = setTimeout(() => {
        ui.q = e.target.value; store.set("explore", ui);
        const pos = e.target.selectionStart; render();
        const q = $("#q"); if(!q)return; q.focus(); q.setSelectionRange(pos, pos);
      }, 160);
    }
  });
  document.addEventListener("change", (e) => {
    if (e.target.id === "network") {ui.chain=e.target.value; store.set("explore",ui);render();}
    if (e.target.id === "sort") { ui.sort = e.target.value; store.set("explore", ui); render(); }
    if (e.target.id === "hideRejected") { ui.hideRejected = e.target.checked; store.set("explore", ui); render(); }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") openMenu(false); });

  function openMenu(open) {
    const m = $("#menu");
    m.hidden = !open;
    document.body.classList.toggle("noscroll", open);
    if (open) m.querySelector("a,button").focus();
  }
  function setTheme(th) {
    document.documentElement.dataset.theme = th;
    store.set("theme", th);
    document.querySelectorAll("[data-theme-label]").forEach((el) => (el.textContent = th === "light" ? "Dark mode" : "Light mode"));
  }
  function toast(msg) {
    const el = $("#toast"); el.textContent = msg; el.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => (el.hidden = true), 1800);
  }

  window.addEventListener("hashchange", () => { openMenu(false); render(); window.scrollTo(0, 0); });
  document.addEventListener("click",e=>{
    const choice=e.target.closest("[data-research],[data-range]");
    if(!choice)return;
    if(choice.dataset.range)windowMinutes=Number(choice.dataset.range);
    else research=choice.dataset.research;
    render();
  });
  function project(){
    for(const n of feed?.networks||[])CHAINS[n.chain]??={name:n.name,short:n.chain.slice(0,3).toUpperCase(),color:"#387990"};
    TOKENS=(feed?.rows||[]).filter(r=>Object.hasOwn(CHAINS,r.chain)&&/^[-\w:.]{1,128}$/.test(r.address)).map(row=>{
      const id=row.chain+":"+row.address;
      const createdMs=Date.parse(row.created),ageMin=Math.floor((Date.now()-createdMs)/60000);
      const stale=failed||row.stale===true||!row.at||Date.now()-row.at>240000||row.at>Date.now();
      const status=row.status==="pass"&&(stale||!(row.until>Date.now()))?"missing":row.status;
      return {...row,id,stale,eval:{status},createdMs:Number.isFinite(createdMs)?createdMs:null,
        ageMin:ageMin>=0?ageMin:null,hue:[...id].reduce((v,c)=>(v*31+c.charCodeAt(0))%360,0),
        symbol:row.symbol||shortAddr(row.address),name:row.name||shortAddr(row.address),links:Object.fromEntries(Object.entries(row.links||{}).filter(([,v])=>/^https:\/\//i.test(v)))};
    });
    byId=Object.fromEntries(TOKENS.map(t=>[t.id,t]));
    $("#connection").textContent=failed?"Feed unavailable · retained observations are stale. Rankings hidden.":feed?"":"Loading market observations…";
    $("#quote").textContent=!coin?"Launch status unavailable":launched()?(coin.stale?"Market unavailable":fmtPrice(coin.market?.priceUsd)):coin.statusLabel;
    render();
  }
  async function json(path){
    const r=await fetch(path,{signal:AbortSignal.timeout(12000)});
    if(!r.ok)throw Error();
    return r.json();
  }
  let busy=false,tokenDue=0;
  async function refresh(){
    if(busy||document.hidden||!navigator.onLine)return;
    busy=true;
    try{
      const [markets,token]=await Promise.allSettled([json("/api/markets"),Date.now()>=tokenDue?json("/api/token"):coin]);
      if(Date.now()>=tokenDue){
        coin=navigator.onLine?token.value:null;
        tokenDue=Date.now()+(coin&&!coin.launched?300000:60000);
      }
      failed=!Array.isArray(markets.value?.rows)||!navigator.onLine;
      if(!failed)feed=markets.value;
      project();
    }finally{busy=false;}
  }
  if(!location.hash){
    const [,path,chain,mint]=location.pathname.split("/");
    if(path==="token"&&/^[-\w:.]+$/.test(mint||"")){
      const tag={solana:"sol",bsc:"bnb",ethereum:"eth"}[chain]??chain;
      location.hash="/token/"+tag+":"+mint;
    }else if(new URLSearchParams(location.search).get("view")==="token")location.hash="/gradar";
  }
  setTheme(store.get("theme","dark"));
  updateSavedBadge();
  project();refresh();
  // Browsers only poll shared snapshots. Slow down in degraded mode.
  let timer,delay=30000;
  function schedule(){
    clearTimeout(timer);
    delay=failed?Math.min(300000,delay*2):feed?.slower?90000:60000;
    timer=setTimeout(async()=>{if(!document.hidden&&navigator.onLine)await refresh();schedule();},delay);
  }
  schedule();
  setInterval(()=>{
    if(document.hidden)return;
    if(route().name==="gradar"&&document.querySelector('a[href^="https://pump.fun/"]')&&Date.now()-Date.parse(coin?.market?.fetchedAt)>=180000)render();
    if(TOKENS.some(t=>!t.stale&&Date.now()-t.at>240000||t.eval.status==="pass"&&t.until<=Date.now())||
       Object.values(feed?.views||{}).flat().some(v=>v.until<=Date.now()&&v.until>Date.now()-2000))project();
  },1000);
  window.addEventListener("offline",()=>{failed=true;coin=null;tokenDue=0;project();});
  window.addEventListener("online",()=>{refresh();schedule();});
  document.addEventListener("visibilitychange",()=>{if(!document.hidden){project();refresh();schedule();}else clearTimeout(timer);});
  if("serviceWorker" in navigator)navigator.serviceWorker.register("/sw.js").catch(()=>{});
})();
