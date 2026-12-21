/* GemRadar AI — client app (demo build, no network calls) */
(function () {
  "use strict";
  const DEMO = window.GEMRADAR_DEMO;
  const TOKENS = DEMO.tokens;
  const byId = Object.fromEntries(TOKENS.map((t) => [t.id, t]));
  const $ = (sel, el = document) => el.querySelector(sel);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------------- formatting ---------------- */
  const SUB = "₀₁₂₃₄₅₆₇₈₉";
  function fmtPrice(p) {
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
    if (min < 60) return min + "m";
    if (min < 60 * 48) return Math.floor(min / 60) + "h";
    return Math.floor(min / 1440) + "d";
  }
  const shortAddr = (a) => a.slice(0, 5) + "…" + a.slice(-4);

  /* ---------------- chains & links ---------------- */
  const CHAINS = {
    sol: { name: "Solana", short: "SOL", color: "#9b6bff" },
    bnb: { name: "BNB Chain", short: "BNB", color: "#f0b90b" },
    eth: { name: "Ethereum", short: "ETH", color: "#7d8cff" },
  };

  function buildLinks(t) {
    const a = t.address, p = t.pool;
    const research = {
      sol: [
        ["Solscan", `https://solscan.io/token/${a}`],
        ["DEX Screener", `https://dexscreener.com/solana/${p}`],
        ["GeckoTerminal", `https://www.geckoterminal.com/solana/pools/${p}`],
        ["Birdeye", `https://birdeye.so/token/${a}?chain=solana`],
        ["GMGN", `https://gmgn.ai/sol/token/${a}`],
      ],
      bnb: [
        ["BscScan", `https://bscscan.com/token/${a}`],
        ["DEX Screener", `https://dexscreener.com/bsc/${p}`],
        ["GeckoTerminal", `https://www.geckoterminal.com/bsc/pools/${p}`],
        ["GMGN", `https://gmgn.ai/bsc/token/${a}`],
      ],
      eth: [
        ["Etherscan", `https://etherscan.io/token/${a}`],
        ["DEX Screener", `https://dexscreener.com/ethereum/${p}`],
        ["GeckoTerminal", `https://www.geckoterminal.com/eth/pools/${p}`],
        ["GMGN", `https://gmgn.ai/eth/token/${a}`],
      ],
    }[t.chain];
    const trade = {
      sol: [["Jupiter", `https://jup.ag/swap/SOL-${a}`], ["Raydium", `https://raydium.io/swap/?inputMint=sol&outputMint=${a}`]]
        .concat(t.launchpad === "pumpfun" ? [["Pump.fun", `https://pump.fun/coin/${a}`]] : []),
      bnb: [["PancakeSwap", `https://pancakeswap.finance/swap?chain=bsc&outputCurrency=${a}`]],
      eth: [["Uniswap", `https://app.uniswap.org/swap?chain=mainnet&outputCurrency=${a}`]],
    }[t.chain];
    // Destinations whose deep-link format still needs validation are listed but never opened.
    const pending = [["Bitget Wallet"], ["OKX DEX"]];
    return { research, trade, pending };
  }

  /* ---------------- risk firewall ---------------- */
  function evaluate(t) {
    const s = t.sec;
    const g = [];
    const add = (key, label, state, detail) => g.push({ key, label, state, detail });

    if (s.honeypot == null || s.sellTax == null) add("sell", "Sellability", "missing", "Sell simulation not run yet");
    else if (s.honeypot) add("sell", "Sellability", "fail", "Sell simulation failed — tokens may not be sellable");
    else if (s.sellTax > 10) add("sell", "Sellability", "fail", `Sell tax ${s.sellTax.toFixed(1)}%`);
    else if (s.sellTax > 5) add("sell", "Sellability", "warn", `Sell tax ${s.sellTax.toFixed(1)}%`);
    else add("sell", "Sellability", "pass", `Sell simulation passed · tax ${s.sellTax.toFixed(1)}%`);

    if (s.devRugs == null) add("dev", "Developer history", "missing", "Deployer history not retrieved");
    else if (s.devRugs > 0) add("dev", "Developer history", "fail", `${s.devRugs} previous token(s) flagged as rugged`);
    else if (s.devPrev > 5) add("dev", "Developer history", "warn", `${s.devPrev} previous tokens launched`);
    else add("dev", "Developer history", "pass", `${s.devPrev} previous token(s), none flagged`);

    if (s.devHold == null) add("devhold", "Developer holding", "missing", "Developer balance not retrieved");
    else if (s.devHold > 10) add("devhold", "Developer holding", "fail", `${s.devHold.toFixed(1)}% held by developer`);
    else if (s.devHold > 5) add("devhold", "Developer holding", "warn", `${s.devHold.toFixed(1)}% held by developer`);
    else add("devhold", "Developer holding", "pass", `${s.devHold.toFixed(1)}% held by developer`);

    if (s.top10 > 40) add("top10", "Holder concentration", "fail", `Top 10 hold ${s.top10.toFixed(1)}%`);
    else if (s.top10 > 25) add("top10", "Holder concentration", "warn", `Top 10 hold ${s.top10.toFixed(1)}%`);
    else add("top10", "Holder concentration", "pass", `Top 10 hold ${s.top10.toFixed(1)}%`);

    if (s.insider == null || s.sniper == null) add("snipe", "Insiders & snipers", "missing", "Insider/sniper wallets not classified");
    else if (s.insider > 15 || s.sniper > 20) add("snipe", "Insiders & snipers", "fail", `Insiders ${s.insider.toFixed(1)}% · snipers ${s.sniper.toFixed(1)}%`);
    else if (s.insider > 8 || s.sniper > 10) add("snipe", "Insiders & snipers", "warn", `Insiders ${s.insider.toFixed(1)}% · snipers ${s.sniper.toFixed(1)}%`);
    else add("snipe", "Insiders & snipers", "pass", `Insiders ${s.insider.toFixed(1)}% · snipers ${s.sniper.toFixed(1)}%`);

    if (s.lpLock == null) add("lp", "Liquidity lock", "missing", "LP lock status unknown");
    else if (s.lpLock < 50) add("lp", "Liquidity lock", "fail", `${s.lpLock.toFixed(0)}% of LP locked or burned`);
    else if (s.lpLock < 90) add("lp", "Liquidity lock", "warn", `${s.lpLock.toFixed(0)}% of LP locked or burned`);
    else add("lp", "Liquidity lock", "pass", `${s.lpLock.toFixed(0)}% of LP locked or burned`);

    if (t.liq < 15000) add("exit", "Exit liquidity", "fail", `${fmtUsd(t.liq)} pool — too thin to exit`);
    else if (t.liq / t.mcap < 0.08) add("exit", "Exit liquidity", "warn", `Liquidity is ${(100 * t.liq / t.mcap).toFixed(1)}% of market cap`);
    else add("exit", "Exit liquidity", "pass", `${fmtUsd(t.liq)} · ${(100 * t.liq / t.mcap).toFixed(1)}% of market cap`);

    if (s.freezable) add("auth", "Contract authority", "fail", "Freeze authority active");
    else if (s.mintable) add("auth", "Contract authority", "warn", "Mint authority not renounced");
    else add("auth", "Contract authority", "pass", "Mint and freeze authority renounced");

    const has = (st) => g.some((x) => x.state === st);
    const status = has("fail") ? "fail" : has("missing") ? "missing" : has("warn") ? "warn" : "pass";
    return { status, gates: g };
  }
  const STATUS = {
    pass: { label: "Verified", pill: "pass" },
    warn: { label: "Caution", pill: "warn" },
    fail: { label: "Rejected", pill: "fail" },
    missing: { label: "Unverified", pill: "info" },
  };
  TOKENS.forEach((t) => (t.eval = evaluate(t)));

  /* ---------------- provisional ranking ----------------
   * Equal-weighted percentile of four observable signals. Weights are intentionally
   * NOT tuned: they stay equal until historical outcome data validates something better. */
  const SIGNALS = [
    ["liqGrowth", "Liquidity growth (1h)", (t) => t.liq / t.liq1h - 1],
    ["holderGrowth", "Holder growth (1h)", (t) => t.holders / t.holders1h - 1],
    ["buyPressure", "Buy pressure (24h)", (t) => t.buys / (t.buys + t.sells)],
    ["earlyStage", "Early valuation", (t) => -Math.log10(t.mcap)],
  ];
  (function rank() {
    const pool = TOKENS.filter((t) => t.eval.status === "pass");
    SIGNALS.forEach(([key, , fn]) => {
      const vals = pool.map(fn).sort((a, b) => a - b);
      pool.forEach((t) => {
        t.signals = t.signals || {};
        const v = fn(t);
        t.signals[key] = vals.length > 1 ? vals.indexOf(v) / (vals.length - 1) : 1;
      });
    });
    pool.forEach((t) => (t.score = Math.round((100 * SIGNALS.reduce((a, [k]) => a + t.signals[k], 0)) / SIGNALS.length)));
    pool.sort((a, b) => b.score - a.score).forEach((t, i) => (t.rank = i + 1));
  })();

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
    return `<span class="socials">${items.map(([k, ic, label]) => t.socials[k]
      ? `<span class="soc" title="${label} (demo link disabled)" aria-label="${label} available">${ic}</span>`
      : `<span class="soc off" title="No ${label} listed" aria-label="No ${label}">${ic}</span>`).join("")}</span>`;
  }
  function favBtn(t) {
    const on = saved.has(t.id);
    return `<button class="icon-btn fav" data-fav="${t.id}" aria-pressed="${on}" aria-label="Save ${esc(t.symbol)}">${ICON.star(on)}</button>`;
  }

  function tokenRow(t) {
    return `<div class="trow" role="listitem">
      <a class="trow-link" href="#/token/${t.id}" aria-label="Open ${esc(t.name)}"></a>
      <div class="c-token">${tokenLogo(t)}<div class="tname"><b>${esc(t.symbol)}</b><span class="faint">${esc(t.name)}</span></div></div>
      <div class="c-age"><span class="lbl">Age</span><span class="mono">${fmtAge(t.ageMin)}</span></div>
      <div class="c-price"><span class="lbl">Price</span><span class="mono">${fmtPrice(t.price)}</span></div>
      <div class="c-ch"><span class="lbl">5m</span><span class="mono ${cls(t.ch5m)}">${fmtPct(t.ch5m)}</span></div>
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
    const chips = [["all", "All chains"], ["sol", "Solana"], ["bnb", "BNB"], ["eth", "Ethereum"]];
    const sorts = [["new", "Newest"], ["ch5m", "5m change"], ["liq", "Liquidity"], ["mcap", "Market cap"], ["vol24", "Volume 24h"]];
    let list = TOKENS.slice();
    if (ui.chain !== "all") list = list.filter((t) => t.chain === ui.chain);
    if (ui.hideRejected) list = list.filter((t) => t.eval.status !== "fail");
    if (ui.q) {
      const q = ui.q.toLowerCase();
      list = list.filter((t) => t.name.toLowerCase().includes(q) || t.symbol.toLowerCase().includes(q) || t.address.toLowerCase().includes(q));
    }
    list.sort((a, b) => (ui.sort === "new" ? a.ageMin - b.ageMin : b[ui.sort] - a[ui.sort]));
    const counts = { pass: 0, warn: 0, fail: 0, missing: 0 };
    TOKENS.forEach((t) => counts[t.eval.status]++);

    return `<header class="page-head">
        <div><h1>Explore</h1><p class="muted">New launches and momentum across Solana, BNB Chain and Ethereum. Every token is run through the risk firewall before it can rank.</p></div>
      </header>
      <section class="kpis" aria-label="Firewall summary">
        <div class="kpi"><span class="faint">Tracked</span><b class="mono">${TOKENS.length}</b></div>
        <div class="kpi"><span class="faint">Verified</span><b class="mono up">${counts.pass}</b></div>
        <div class="kpi"><span class="faint">Caution</span><b class="mono" style="color:var(--warn)">${counts.warn}</b></div>
        <div class="kpi"><span class="faint">Unverified</span><b class="mono" style="color:var(--info)">${counts.missing}</b></div>
        <div class="kpi"><span class="faint">Rejected</span><b class="mono down">${counts.fail}</b></div>
      </section>
      <div class="toolbar">
        <label class="search"><span class="sr-only">Search tokens</span>
          <input id="q" type="search" placeholder="Search name, symbol or contract" value="${esc(ui.q)}" autocomplete="off"></label>
        <div class="chips" role="group" aria-label="Chain">${chips.map(([k, l]) => `<button class="chip" data-chain="${k}" aria-pressed="${ui.chain === k}">${l}</button>`).join("")}</div>
        <div class="toolbar-right">
          <label class="select"><span class="sr-only">Sort by</span><select id="sort">${sorts.map(([k, l]) => `<option value="${k}" ${ui.sort === k ? "selected" : ""}>Sort: ${l}</option>`).join("")}</select></label>
          <label class="toggle"><input type="checkbox" id="hideRejected" ${ui.hideRejected ? "checked" : ""}><span>Hide rejected</span></label>
        </div>
      </div>
      <div class="tlist" role="list">${listHead}${list.map(tokenRow).join("") || `<div class="empty">No tokens match these filters.</div>`}</div>`;
  }

  function viewResearch() {
    const top = TOKENS.filter((t) => t.rank).sort((a, b) => a.rank - b.rank).slice(0, 10);
    const held = TOKENS.filter((t) => t.eval.status === "warn" || t.eval.status === "missing");
    const rejected = TOKENS.filter((t) => t.eval.status === "fail");
    return `<header class="page-head">
        <div><h1>Research</h1><p class="muted">Only tokens that clear <b>every</b> security gate can enter the Top 10. Ranking comes after the firewall, never before it.</p></div>
      </header>
      <div class="notice"><b>Provisional ranking.</b> The four signals below are equally weighted on purpose. Weights stay equal until historical outcome data shows a better combination, so nothing is tuned by guesswork.</div>
      <ol class="top10">${top.map((t) => `
        <li class="rcard">
          <a class="trow-link" href="#/token/${t.id}" aria-label="Open ${esc(t.name)}"></a>
          <div class="rank mono">${String(t.rank).padStart(2, "0")}</div>
          <div class="rmain">
            <div class="rhead">${tokenLogo(t, 36)}<div class="tname"><b>${esc(t.symbol)}</b><span class="faint">${esc(t.name)} · ${CHAINS[t.chain].name} · ${fmtAge(t.ageMin)}</span></div>
              <div class="rscore"><span class="faint">Score</span><b class="mono">${t.score}</b></div></div>
            <p class="why">${esc(t.discovered)}.</p>
            <div class="sigs">${SIGNALS.map(([k, label]) => `<div class="sig"><span>${label}</span><div class="bar"><i style="width:${Math.max(4, t.signals[k] * 100)}%"></i></div></div>`).join("")}</div>
            <div class="rfoot"><span class="mono">${fmtUsd(t.mcap)} <span class="faint">mcap</span></span><span class="mono">${fmtUsd(t.liq)} <span class="faint">liq</span></span><span class="mono ${cls(t.ch1h)}">${fmtPct(t.ch1h)} <span class="faint">1h</span></span><span class="faint">Checked ${t.lastCheckedMin}m ago</span></div>
          </div>
        </li>`).join("")}</ol>
      <p class="faint small">${top.length} of 10 slots filled. Empty slots stay empty — GemRadar never pads the list with tokens that have not passed.</p>

      <h2 class="h2">Held back <span class="faint">(${held.length})</span></h2>
      <p class="muted">Promising, but not yet eligible. Each one shows what is blocking it and when it is checked again.</p>
      <div class="heldlist">${held.map((t) => {
        const blockers = t.eval.gates.filter((g) => g.state === "warn" || g.state === "missing");
        return `<a class="held" href="#/token/${t.id}">${tokenLogo(t, 32)}<div><b>${esc(t.symbol)}</b> ${statusPill(t)}
          <ul>${blockers.map((g) => `<li><span class="g ${g.state}">${GATE_ICON[g.state]}</span>${esc(g.label)}: ${esc(g.detail)}</li>`).join("")}</ul>
          <span class="faint small">Next check in ${15 - t.lastCheckedMin} min</span></div></a>`;
      }).join("")}</div>

      <h2 class="h2">Rejected <span class="faint">(${rejected.length})</span></h2>
      <div class="heldlist">${rejected.map((t) => {
        const f = t.eval.gates.filter((g) => g.state === "fail");
        return `<a class="held" href="#/token/${t.id}">${tokenLogo(t, 32)}<div><b>${esc(t.symbol)}</b> ${statusPill(t)}
          <ul>${f.map((g) => `<li><span class="g fail">✕</span>${esc(g.label)}: ${esc(g.detail)}</li>`).join("")}</ul></div></a>`;
      }).join("")}</div>`;
  }

  function viewSaved() {
    const list = TOKENS.filter((t) => saved.has(t.id));
    return `<header class="page-head"><div><h1>Saved</h1><p class="muted">Your watchlist. Stored on this device only.</p></div></header>
      ${list.length ? `<div class="tlist" role="list">${listHead}${list.map(tokenRow).join("")}</div>`
        : `<div class="empty big"><div class="empty-star">${ICON.star(false)}</div><b>No saved tokens yet</b><p class="muted">Tap the star on any token to keep it here.</p><a class="btn primary" href="#/explore">Explore tokens</a></div>`}`;
  }

  function viewAlerts() {
    const events = [];
    TOKENS.forEach((t, i) => {
      const at = (i * 17) % 180 + 2;
      if (t.rank && t.rank <= 3) events.push([at, "pass", t, `Entered Research Top 10 at #${t.rank}`, "All 8 security gates passed"]);
      if (t.eval.status === "fail") {
        const g = t.eval.gates.find((x) => x.state === "fail");
        events.push([at + 3, "fail", t, `Rejected by firewall`, `${g.label}: ${g.detail}`]);
      }
      if (t.eval.status === "warn") {
        const g = t.eval.gates.find((x) => x.state === "warn");
        events.push([at + 1, "warn", t, `Held back from ranking`, `${g.label}: ${g.detail}`]);
      }
      if (t.liq < t.liq1h * 0.95) events.push([at + 5, "warn", t, "Liquidity dropped", `${fmtPct((t.liq / t.liq1h - 1) * 100)} in the last hour`]);
    });
    events.sort((a, b) => a[0] - b[0]);
    return `<header class="page-head"><div><h1>Alerts</h1><p class="muted">Security changes, ranking moves and liquidity events — the same feed the Telegram bot will deliver.</p></div></header>
      <div class="alert-setup">
        <div><b>Telegram delivery</b><p class="muted">Not connected in this build. Alerts will come from the same shared snapshot as the website, so the bot and the site always agree.</p></div>
        <button class="btn" disabled>Connect Telegram — coming soon</button>
      </div>
      <div class="alert-types">
        ${[["Price", "Move above/below a level or ±% in 5 min"], ["Security", "Any gate changes state on a saved token"], ["Ranking", "Token enters or leaves the Top 10"], ["Liquidity", "Pool drops more than 15% in an hour"]]
          .map(([a, b]) => `<div class="atype"><b>${a}</b><span class="muted small">${b}</span></div>`).join("")}
      </div>
      <h2 class="h2">Recent events <span class="faint small">(demo feed)</span></h2>
      <ul class="feed">${events.slice(0, 18).map(([ago, st, t, title, detail]) => `
        <li><a href="#/token/${t.id}"><span class="g ${st}">${GATE_ICON[st]}</span>
          <div><b>${esc(t.symbol)}</b> · ${esc(title)}<span class="muted small d">${esc(detail)}</span></div>
          <span class="faint small mono">${fmtAge(ago)} ago</span></a></li>`).join("")}</ul>`;
  }

  function viewToken(id) {
    const t = byId[id];
    if (!t) return `<div class="empty big"><b>Token not found</b><a class="btn" href="#/explore">Back to Explore</a></div>`;
    const c = CHAINS[t.chain];
    const ev = t.eval;
    const links = buildLinks(t);
    const sinceDisc = (t.price / t.priceAtDiscovery - 1) * 100;
    const holderGrowth = (t.holders / t.holders1h - 1) * 100;
    const liqGrowth = (t.liq / t.liq1h - 1) * 100;
    const buyRatio = t.buys / (t.buys + t.sells);
    const s = t.sec;
    const missing = ev.gates.filter((g) => g.state === "missing");
    const blockers = ev.gates.filter((g) => g.state === "fail" || g.state === "warn");

    const verdict = {
      pass: `Selected for research ranking${t.rank ? ` — currently #${t.rank}` : ""}. All eight security gates passed on the latest check.`,
      warn: `Not ranked. The token is tradable but ${blockers.length} gate${blockers.length > 1 ? "s" : ""} need${blockers.length > 1 ? "" : "s"} improvement before it can enter the Top 10.`,
      fail: `Rejected. GemRadar will not rank or recommend this token while ${blockers.filter((g) => g.state === "fail").length > 1 ? "these failures remain" : "this failure remains"}.`,
      missing: `Pending evidence. GemRadar does not rank a token until every gate has data — missing evidence is never treated as a pass.`,
    }[ev.status];

    const holderBars = [
      ["Top 10 holders", s.top10, 40], ["Developer", s.devHold, 10], ["Insiders", s.insider, 15], ["Snipers", s.sniper, 20],
    ];

    const linkBtn = ([name, url]) => `<span class="lbtn" aria-disabled="true" title="${esc(url)}">${esc(name)} ${ICON.ext}</span>`;

    return `<div class="detail">
      <div class="dtop">
        <a class="icon-btn" href="#/explore" aria-label="Back">${ICON.back}</a>
        <div class="dtitle">${tokenLogo(t, 48)}<div><h1>${esc(t.name)} <span class="faint">${esc(t.symbol)}</span></h1>
          <div class="dmeta"><span class="pill neutral" style="color:${c.color}">${c.name}</span>${t.launchpad ? `<span class="pill neutral">Pump.fun</span>` : ""}<span class="faint small">Pool age ${fmtAge(t.ageMin)}</span>${statusPill(t)}</div></div></div>
        <div class="dactions">${favBtn(t)}<button class="icon-btn" id="shareBtn" aria-label="Share token report">${ICON.share}</button></div>
      </div>

      <div class="addr-row"><span class="faint small">Contract</span><code class="mono">${shortAddr(t.address)}</code>
        <button class="btn copy" data-copy="${t.address}">${ICON.copy}<span>Copy</span></button>
        <span class="faint small">Demo address — fictional</span></div>

      <div class="dgrid">
        <section class="panel chart-panel">
          <div class="pricebar">
            <div><b class="mono big">${fmtPrice(t.price)}</b></div>
            <div class="chs"><span><span class="faint">5m</span> <b class="mono ${cls(t.ch5m)}">${fmtPct(t.ch5m)}</b></span><span><span class="faint">1h</span> <b class="mono ${cls(t.ch1h)}">${fmtPct(t.ch1h)}</b></span><span><span class="faint">24h</span> <b class="mono ${cls(t.ch24h)}">${fmtPct(t.ch24h)}</b></span></div>
            <div class="tfs" role="group" aria-label="Timeframe">${["1m", "5m", "15m", "1h", "4h"].map((tf, i) => `<button class="chip sm" data-tf="${tf}" aria-pressed="${i === 1}">${tf}</button>`).join("")}</div>
          </div>
          <div id="chart" class="chart" data-id="${t.id}"></div>
        </section>

        <section class="panel">
          <h2 class="ph">Market</h2>
          <dl class="stats">
            <div><dt>Market cap</dt><dd class="mono">${fmtUsd(t.mcap)}</dd></div>
            <div><dt>FDV</dt><dd class="mono">${fmtUsd(t.fdv)}</dd></div>
            <div><dt>Liquidity</dt><dd class="mono">${fmtUsd(t.liq)} <small class="${cls(liqGrowth)}">${fmtPct(liqGrowth)} 1h</small></dd></div>
            <div><dt>Volume 24h</dt><dd class="mono">${fmtUsd(t.vol24)}</dd></div>
            <div><dt>Holders</dt><dd class="mono">${fmtNum(t.holders)} <small class="${cls(holderGrowth)}">${fmtPct(holderGrowth)} 1h</small></dd></div>
            <div><dt>Circulating</dt><dd class="mono">${fmtNum(t.circ)} <small class="faint">/ ${fmtNum(t.supply)}</small></dd></div>
          </dl>
          <div class="bs">
            <div class="bs-row"><span>Buys <b class="mono up">${fmtNum(t.buys)}</b></span><span>Sells <b class="mono down">${fmtNum(t.sells)}</b></span></div>
            <div class="bs-bar" role="img" aria-label="Buy share ${(buyRatio * 100).toFixed(0)}%"><i style="width:${buyRatio * 100}%"></i></div>
            <div class="bs-row faint small"><span>Buy vol ${fmtUsd(t.buyVol)}</span><span>Sell vol ${fmtUsd(t.sellVol)}</span></div>
          </div>
        </section>

        <section class="panel">
          <h2 class="ph">Risk firewall <span class="faint small">checked ${t.lastCheckedMin}m ago</span></h2>
          <ul class="gates">${ev.gates.map((g) => `<li><span class="g ${g.state}">${GATE_ICON[g.state]}</span><div><b>${esc(g.label)}</b><span class="muted small">${esc(g.detail)}</span></div></li>`).join("")}</ul>
        </section>

        <section class="panel">
          <h2 class="ph">Holder distribution</h2>
          <div class="hbars">${holderBars.map(([l, v, lim]) => `<div class="hbar"><div class="hl"><span>${l}</span><b class="mono">${v == null ? "—" : v.toFixed(1) + "%"}</b></div>
            <div class="bar ${v == null ? "" : v > lim ? "bad" : v > lim * 0.6 ? "meh" : ""}"><i style="width:${v == null ? 0 : Math.min(100, v)}%"></i><em style="left:${lim}%" title="Gate limit ${lim}%"></em></div></div>`).join("")}</div>
          <p class="faint small">Tick marks show the firewall limit for each group.</p>
        </section>

        <section class="panel wide">
          <h2 class="ph">Research summary</h2>
          <div class="summary">
            <div><h3>Why it was discovered</h3><p>${esc(t.discovered)}. First seen ${fmtAge(t.discoveredAgoMin)} ago.</p></div>
            <div><h3>Decision</h3><p>${verdict}</p></div>
            ${blockers.length ? `<div><h3>What is holding it back</h3><ul>${blockers.map((g) => `<li>${esc(g.label)} — ${esc(g.detail)}</li>`).join("")}</ul></div>` : ""}
            <div><h3>Missing evidence</h3><p>${missing.length ? missing.map((g) => esc(g.detail)).join("; ") + "." : "None — every gate has data."}</p></div>
            <div><h3>Performance since discovery</h3><p><b class="mono ${cls(sinceDisc)}">${fmtPct(sinceDisc)}</b> <span class="muted">from ${fmtPrice(t.priceAtDiscovery)}</span></p></div>
            <div><h3>Next check</h3><p>In ${15 - t.lastCheckedMin} minutes (15-minute security freshness window).</p></div>
          </div>
        </section>

        <section class="panel wide">
          <h2 class="ph">Research & trade</h2>
          <p class="faint small">Links are built from the stored contract and pair address — no extra API calls. They stay disabled here because demo addresses are fictional.</p>
          <div class="lgroup"><span class="lg-l">Research</span><div class="lbtns">${links.research.map(linkBtn).join("")}</div></div>
          ${ev.status === "fail"
            ? `<div class="lgroup"><span class="lg-l">Trade</span><p class="muted small">Trading links are hidden for rejected tokens.</p></div>`
            : `<div class="lgroup"><span class="lg-l">Trade</span><div class="lbtns">${links.trade.map(linkBtn).join("")}${links.pending.map(([n]) => `<span class="lbtn pending" aria-disabled="true">${n} <small>validating</small></span>`).join("")}</div></div>
               ${ev.status !== "pass" ? `<p class="warn-text small">This token has not passed every gate. Opening a trade route is not a recommendation.</p>` : ""}`}
          <p class="faint small">GemRadar never connects a wallet or submits a transaction. Nothing here is financial advice.</p>
        </section>
      </div>
    </div>`;
  }

  /* ---------------- chart ---------------- */
  function drawChart(el, t, tf) {
    const tfIdx = { "1m": 1, "5m": 2, "15m": 3, "1h": 4, "4h": 5 }[tf] || 2;
    const r = DEMO.rng(t.seed + tfIdx * 97);
    const N = 64;
    const vol = (t.kind === "risky" ? 0.09 : 0.035) * Math.sqrt(tfIdx);
    // Walk backwards from the current price so the last close equals the shown price.
    const closes = [t.price];
    for (let i = 1; i < N; i++) closes.unshift(closes[0] / (1 + (r() - 0.47 - (t.ch24h > 0 ? 0.03 : -0.03)) * vol));
    const candles = closes.map((c, i) => {
      const o = i === 0 ? c * (1 + (r() - 0.5) * vol) : closes[i - 1];
      const hi = Math.max(o, c) * (1 + r() * vol * 0.6);
      const lo = Math.min(o, c) * (1 - r() * vol * 0.6);
      return { o, h: hi, l: lo, c, v: r() };
    });
    const W = 720, H = 300, padR = 64, padB = 24, volH = 46;
    const max = Math.max(...candles.map((k) => k.h)), min = Math.min(...candles.map((k) => k.l));
    const y = (v) => 8 + ((max - v) / (max - min)) * (H - padB - volH - 16);
    const cw = (W - padR) / N;
    const ticks = 4;
    let grid = "";
    for (let i = 0; i <= ticks; i++) {
      const v = min + ((max - min) * i) / ticks;
      grid += `<line x1="0" x2="${W - padR}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="${W - padR + 6}" y="${y(v) + 4}" class="axis">${fmtPrice(v).replace("$", "")}</text>`;
    }
    const bars = candles.map((k, i) => {
      const x = i * cw + cw / 2, up = k.c >= k.o;
      const top = y(Math.max(k.o, k.c)), bot = y(Math.min(k.o, k.c));
      return `<g class="${up ? "cu" : "cd"}"><line x1="${x}" x2="${x}" y1="${y(k.h)}" y2="${y(k.l)}"/><rect x="${x - cw * 0.34}" y="${top}" width="${cw * 0.68}" height="${Math.max(1, bot - top)}" rx="1"/>
        <rect class="vb" x="${x - cw * 0.34}" y="${H - padB - k.v * volH}" width="${cw * 0.68}" height="${k.v * volH}"/></g>`;
    }).join("");
    const last = candles[N - 1];
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${t.symbol} candlestick chart, ${tf} candles (demo data)">
      ${grid}${bars}
      <line x1="0" x2="${W - padR}" y1="${y(last.c)}" y2="${y(last.c)}" class="lastline"/>
      <rect x="${W - padR + 2}" y="${y(last.c) - 9}" width="${padR - 4}" height="18" rx="4" class="lasttag"/><text x="${W - padR + 6}" y="${y(last.c) + 4}" class="lasttxt">${fmtPrice(last.c).replace("$", "")}</text>
      <line class="xh" x1="0" x2="0" y1="0" y2="${H - padB}" visibility="hidden"/>
    </svg><div class="ohlc mono small" aria-live="polite"></div><span class="chart-tag faint small">Demo candles · live feed: Bitget getKline</span>`;
    const svg = el.querySelector("svg"), xh = svg.querySelector(".xh"), ohlc = el.querySelector(".ohlc");
    const show = (k) => { ohlc.innerHTML = `O ${fmtPrice(k.o)} · H ${fmtPrice(k.h)} · L ${fmtPrice(k.l)} · C <span class="${k.c >= k.o ? "up" : "down"}">${fmtPrice(k.c)}</span>`; };
    show(last);
    const move = (clientX) => {
      const b = svg.getBoundingClientRect();
      const i = Math.max(0, Math.min(N - 1, Math.floor(((clientX - b.left) / b.width) * W / cw)));
      const x = i * cw + cw / 2;
      xh.setAttribute("x1", x); xh.setAttribute("x2", x); xh.setAttribute("visibility", "visible");
      show(candles[i]);
    };
    svg.addEventListener("pointermove", (e) => move(e.clientX));
    svg.addEventListener("pointerleave", () => { xh.setAttribute("visibility", "hidden"); show(last); });
  }

  /* ---------------- router ---------------- */
  function route() {
    const h = location.hash.replace(/^#\/?/, "");
    const [name, arg] = h.split("/");
    return { name: ["explore", "research", "saved", "alerts", "token"].includes(name) ? name : "explore", arg };
  }
  const main = $("#main");
  function render() {
    const r = route();
    const html = { explore: viewExplore, research: viewResearch, saved: viewSaved, alerts: viewAlerts, token: () => viewToken(r.arg) }[r.name]();
    main.innerHTML = html;
    document.querySelectorAll("[data-nav]").forEach((a) => a.setAttribute("aria-current", a.dataset.nav === r.name || (r.name === "token" && a.dataset.nav === "explore") ? "page" : "false"));
    const t = r.name === "token" && byId[r.arg];
    document.title = t ? `${t.symbol} — GemRadar AI` : `${r.name[0].toUpperCase() + r.name.slice(1)} — GemRadar AI`;
    if (t) drawChart($("#chart"), t, "5m");
  }

  // Event delegation
  document.addEventListener("click", (e) => {
    const fav = e.target.closest("[data-fav]");
    if (fav) { e.preventDefault(); toggleSaved(fav.dataset.fav); return; }
    const chip = e.target.closest("[data-chain]");
    if (chip) { ui.chain = chip.dataset.chain; store.set("explore", ui); render(); return; }
    const tf = e.target.closest("[data-tf]");
    if (tf) {
      tf.parentElement.querySelectorAll("[data-tf]").forEach((b) => b.setAttribute("aria-pressed", b === tf));
      drawChart($("#chart"), byId[$("#chart").dataset.id], tf.dataset.tf);
      return;
    }
    const cp = e.target.closest("[data-copy]");
    if (cp) {
      navigator.clipboard?.writeText(cp.dataset.copy).then(() => {
        const s = cp.querySelector("span"); s.textContent = "Copied"; setTimeout(() => (s.textContent = "Copy"), 1400);
      });
      return;
    }
    if (e.target.closest("#shareBtn")) {
      const t = byId[route().arg];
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
      clearTimeout(qTimer);
      qTimer = setTimeout(() => {
        ui.q = e.target.value; store.set("explore", ui);
        const pos = e.target.selectionStart; render();
        const q = $("#q"); q.focus(); q.setSelectionRange(pos, pos);
      }, 160);
    }
  });
  document.addEventListener("change", (e) => {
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
  setTheme(store.get("theme", "dark"));
  updateSavedBadge();
  render();
})();
