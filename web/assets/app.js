(function () {
  "use strict";
  let TOKENS = [], byId = Object.create(null), feed, coin, failed = false, research = "top", windowMinutes = 60, candleTf = "15m";
  let radarInfo = null, radarDue = 0, lookupResult = null, lookupQuery = "", lookupBusy = false;
  const TFS = ["1m", "5m", "15m", "1h", "4h", "1d", "7d"];
  let chartView = "chart", chartFull = false;
  const candleCache = new Map();
  let chartZoom = { key: "", span: 60, offset: 0 }, dragPan = null;
  const $ = (sel, el = document) => el.querySelector(sel);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------------- persistence (per-device) ---------------- */
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem("gr:" + k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem("gr:" + k, JSON.stringify(v)); } catch {} },
  };

  /* ---------------- 7-language i18n (local, RTL for Arabic) ---------------- */
  const I18N = {
    en: {
      "nav.explore": "Explore", "nav.research": "Research", "nav.saved": "Saved", "nav.alerts": "Alerts",
      "nav.gradar": "$GRADAR", "nav.audit": "Audit report", "nav.methodology": "Methodology",
      "nav.roadmap": "Roadmap", "nav.about": "About", "nav.help": "Help & tutorial",
      "nav.language": "Language", "nav.menu": "Menu",
      "foot.disclaimer": "Research, not financial advice. GemRadar never connects a wallet or trades for you.",
      "theme.dark": "Dark mode", "theme.light": "Light mode",
      "explore.title": "Explore", "explore.desc": "New launches and live market activity. Only tokens with current security evidence can rank.",
      "filter.all": "All", "filter.movers": "Movers · +5m", "filter.new": "New (<24h)", "filter.qualified": "Qualified",
      "kpi.tracked": "Tracked", "kpi.qualified": "Qualified", "kpi.caution": "Caution", "kpi.unverified": "Unverified", "kpi.rejected": "Rejected",
      "search.ph": "Search name, symbol or contract", "hide.rejected": "Hide rejected",
      "research.title": "Research", "research.desc": "Only tokens that clear every required check can rank. Missing evidence leaves a slot open.",
      "saved.title": "Saved", "saved.desc": "Your watchlist. Stored on this device only.",
      "alerts.title": "Alerts", "alerts.desc": "Ranking changes, security alerts, and official announcements from the shared research service.",
      "status.pass": "Qualified", "status.warn": "Caution", "status.fail": "Rejected", "status.missing": "Unverified",
      "empty.tokens": "No tokens match these filters.", "empty.saved": "No saved tokens yet",
      "empty.saved.desc": "Tap the star on any token to keep it here.", "explore.cta": "Explore tokens",
      "copy": "Copy", "copied": "Copied", "share": "Share", "open.tg": "Open Telegram",
      "held.back": "Held back", "rejected.title": "Rejected", "buy.unavail": "Buy unavailable",
      "market.title": "Market data", "risk.title": "Risk firewall", "holders.title": "Holder distribution",
      "summary.title": "Research summary", "links.title": "Research & trade destinations",
    },
    hi: {
      "nav.explore": "एक्सप्लोर", "nav.research": "रिसर्च", "nav.saved": "सहेजे गए", "nav.alerts": "अलर्ट",
      "nav.gradar": "$GRADAR", "nav.audit": "ऑडिट रिपोर्ट", "nav.methodology": "कार्यप्रणाली",
      "nav.roadmap": "रोडमैप", "nav.about": "परिचय", "nav.help": "मदद और गाइड",
      "nav.language": "भाषा", "nav.menu": "मेनू",
      "foot.disclaimer": "केवल शोध, वित्तीय सलाह नहीं। GemRadar कभी वॉलेट कनेक्ट या ट्रेड नहीं करता।",
      "theme.dark": "डार्क मोड", "theme.light": "लाइट मोड",
      "explore.title": "एक्सप्लोर", "explore.desc": "नए लॉन्च और लाइव बाज़ार गतिविधि। केवल सत्यापित सुरक्षा वाले टोकन ही रैंक होते हैं।",
      "filter.all": "सभी", "filter.movers": "मूवर्स · +5m", "filter.new": "नए (<24h)", "filter.qualified": "योग्य",
      "kpi.tracked": "ट्रैक्ड", "kpi.qualified": "योग्य", "kpi.caution": "सावधानी", "kpi.unverified": "असत्यापित", "kpi.rejected": "अस्वीकृत",
      "search.ph": "नाम, सिंबल या कॉन्ट्रैक्ट खोजें", "hide.rejected": "अस्वीकृत छुपाएँ",
      "research.title": "रिसर्च", "research.desc": "हर आवश्यक सुरक्षा जांच पास करने वाले टोकन ही रैंक होते हैं।",
      "saved.title": "सहेजे गए", "saved.desc": "आपकी वॉचलिस्ट, केवल इस डिवाइस पर।",
      "alerts.title": "अलर्ट", "alerts.desc": "रैंकिंग बदलाव, सुरक्षा अलर्ट और आधिकारिक घोषणाएँ।",
      "status.pass": "योग्य", "status.warn": "सावधानी", "status.fail": "अस्वीकृत", "status.missing": "असत्यापित",
      "empty.tokens": "इन फ़िल्टर से कोई टोकन नहीं मिला।", "empty.saved": "अभी कोई टोकन सहेजा नहीं गया",
      "empty.saved.desc": "किसी भी टोकन पर स्टार दबाएँ।", "explore.cta": "टोकन देखें",
      "copy": "कॉपी", "copied": "कॉपी हुआ", "share": "शेयर", "open.tg": "टेलीग्राम खोलें",
      "held.back": "रोके गए", "rejected.title": "अस्वीकृत", "buy.unavail": "खरीद अनुपलब्ध",
      "market.title": "मार्केट डेटा", "risk.title": "रिस्क फ़ायरवॉल", "holders.title": "होल्डर वितरण",
      "summary.title": "रिसर्च सारांश", "links.title": "रिसर्च और ट्रेड लिंक",
    },
    es: {
      "nav.explore": "Explorar", "nav.research": "Análisis", "nav.saved": "Guardados", "nav.alerts": "Alertas",
      "nav.gradar": "$GRADAR", "nav.audit": "Auditoría", "nav.methodology": "Metodología",
      "nav.roadmap": "Hoja de ruta", "nav.about": "Acerca de", "nav.help": "Ayuda y guía",
      "nav.language": "Idioma", "nav.menu": "Menú",
      "foot.disclaimer": "Investigación, no asesoramiento financiero. GemRadar nunca conecta carteras ni opera.",
      "theme.dark": "Modo oscuro", "theme.light": "Modo claro",
      "explore.title": "Explorar", "explore.desc": "Nuevos lanzamientos y actividad en vivo. Solo califican tokens con evidencia de seguridad vigente.",
      "filter.all": "Todos", "filter.movers": "Alzas · +5m", "filter.new": "Nuevos (<24h)", "filter.qualified": "Calificados",
      "kpi.tracked": "Seguidos", "kpi.qualified": "Calificados", "kpi.caution": "Precaución", "kpi.unverified": "Sin verificar", "kpi.rejected": "Rechazados",
      "search.ph": "Buscar nombre, símbolo o contrato", "hide.rejected": "Ocultar rechazados",
      "research.title": "Análisis", "research.desc": "Solo los tokens que superan cada verificación obligatoria pueden entrar al ranking.",
      "saved.title": "Guardados", "saved.desc": "Tu lista personal, guardada solo en este dispositivo.",
      "alerts.title": "Alertas", "alerts.desc": "Cambios de ranking, alertas de seguridad y anuncios oficiales.",
      "status.pass": "Calificado", "status.warn": "Precaución", "status.fail": "Rechazado", "status.missing": "Sin verificar",
      "empty.tokens": "Ningún token coincide con estos filtros.", "empty.saved": "Aún no tienes tokens guardados",
      "empty.saved.desc": "Pulsa la estrella en cualquier token para guardarlo.", "explore.cta": "Explorar tokens",
      "copy": "Copiar", "copied": "Copiado", "share": "Compartir", "open.tg": "Abrir Telegram",
      "held.back": "Retenidos", "rejected.title": "Rechazados", "buy.unavail": "Compra no disponible",
      "market.title": "Datos de mercado", "risk.title": "Cortafuegos de riesgo", "holders.title": "Distribución de holders",
      "summary.title": "Resumen de análisis", "links.title": "Enlaces de análisis y compra",
    },
    pt: {
      "nav.explore": "Explorar", "nav.research": "Pesquisa", "nav.saved": "Salvos", "nav.alerts": "Alertas",
      "nav.gradar": "$GRADAR", "nav.audit": "Auditoria", "nav.methodology": "Metodologia",
      "nav.roadmap": "Roteiro", "nav.about": "Sobre", "nav.help": "Ajuda e guia",
      "nav.language": "Idioma", "nav.menu": "Menu",
      "foot.disclaimer": "Pesquisa, não aconselhamento financeiro. O GemRadar nunca conecta carteira nem negocia.",
      "theme.dark": "Modo escuro", "theme.light": "Modo claro",
      "explore.title": "Explorar", "explore.desc": "Novos lançamentos e atividade de mercado. Apenas tokens com evidência atual podem rankear.",
      "filter.all": "Todos", "filter.movers": "Em alta · +5m", "filter.new": "Novos (<24h)", "filter.qualified": "Qualificados",
      "kpi.tracked": "Rastreados", "kpi.qualified": "Qualificados", "kpi.caution": "Cautela", "kpi.unverified": "Não verificado", "kpi.rejected": "Rejeitados",
      "search.ph": "Buscar nome, símbolo ou contrato", "hide.rejected": "Ocultar rejeitados",
      "research.title": "Pesquisa", "research.desc": "Apenas tokens aprovados em todas as verificações obrigatórias entram no ranking.",
      "saved.title": "Salvos", "saved.desc": "Sua watchlist, salva apenas neste dispositivo.",
      "alerts.title": "Alertas", "alerts.desc": "Mudanças de ranking, alertas de segurança e anúncios oficiais.",
      "status.pass": "Qualificado", "status.warn": "Cautela", "status.fail": "Rejeitado", "status.missing": "Não verificado",
      "empty.tokens": "Nenhum token corresponde a estes filtros.", "empty.saved": "Nenhum token salvo ainda",
      "empty.saved.desc": "Toque na estrela em qualquer token para salvá-lo.", "explore.cta": "Explorar tokens",
      "copy": "Copiar", "copied": "Copiado", "share": "Compartilhar", "open.tg": "Abrir Telegram",
      "held.back": "Retidos", "rejected.title": "Rejeitados", "buy.unavail": "Compra indisponível",
      "market.title": "Dados de mercado", "risk.title": "Firewall de risco", "holders.title": "Distribuição de holders",
      "summary.title": "Resumo da pesquisa", "links.title": "Destinos de pesquisa e troca",
    },
    ar: {
      "nav.explore": "استكشاف", "nav.research": "بحث", "nav.saved": "المحفوظات", "nav.alerts": "التنبيهات",
      "nav.gradar": "$GRADAR", "nav.audit": "تقرير التدقيق", "nav.methodology": "المنهجية",
      "nav.roadmap": "خارطة الطريق", "nav.about": "حول", "nav.help": "المساعدة والدليل",
      "nav.language": "اللغة", "nav.menu": "القائمة",
      "foot.disclaimer": "بحث وليس نصيحة مالية. لا يقوم GemRadar أبداً بربط محفظة أو التداول نيابةً عنك.",
      "theme.dark": "الوضع الداكن", "theme.light": "الوضع الفاتح",
      "explore.title": "استكشاف", "explore.desc": "إطلاقات جديدة ونشاط سوق حي. فقط الرموز ذات أدلة الأمان الحديثة تدخل التصنيف.",
      "filter.all": "الكل", "filter.movers": "المتحركون · +5m", "filter.new": "جديد (<24h)", "filter.qualified": "مؤهل",
      "kpi.tracked": "متابع", "kpi.qualified": "مؤهل", "kpi.caution": "تحذير", "kpi.unverified": "غير موثق", "kpi.rejected": "مرفوض",
      "search.ph": "ابحث بالاسم أو الرمز أو العقد", "hide.rejected": "إخفاء المرفوض",
      "research.title": "بحث", "research.desc": "فقط الرموز التي تجتاز جميع فحوصات الأمان الإلزامية يمكن تصنيفها.",
      "saved.title": "المحفوظات", "saved.desc": "قائمة المتابعة الخاصة بك، محفوظة على هذا الجهاز فقط.",
      "alerts.title": "التنبيهات", "alerts.desc": "تغييرات التصنيف وتنبيهات الأمان والإعلانات الرسمية.",
      "status.pass": "مؤهل", "status.warn": "تحذير", "status.fail": "مرفوض", "status.missing": "غير موثق",
      "empty.tokens": "لا توجد رموز تطابق هذه الفلاتر.", "empty.saved": "لا توجد رموز محفوظة بعد",
      "empty.saved.desc": "اضغط على النجمة لحفظ أي رمز هنا.", "explore.cta": "استكشاف الرموز",
      "copy": "نسخ", "copied": "تم النسخ", "share": "مشاركة", "open.tg": "فتح تيليجرام",
      "held.back": "قيد الانتظار", "rejected.title": "مرفوض", "buy.unavail": "الشراء غير متاح",
      "market.title": "بيانات السوق", "risk.title": "جدار المخاطر", "holders.title": "توزيع الحاملين",
      "summary.title": "ملخص البحث", "links.title": "روابط البحث والتداول",
    },
    tr: {
      "nav.explore": "Keşfet", "nav.research": "Araştırma", "nav.saved": "Kayıtlı", "nav.alerts": "Uyarılar",
      "nav.gradar": "$GRADAR", "nav.audit": "Denetim raporu", "nav.methodology": "Metodoloji",
      "nav.roadmap": "Yol haritası", "nav.about": "Hakkında", "nav.help": "Yardım ve rehber",
      "nav.language": "Dil", "nav.menu": "Menü",
      "foot.disclaimer": "Araştırmadır, finansal tavsiye değildir. GemRadar asla cüzdan bağlamaz veya işlem yapmaz.",
      "theme.dark": "Koyu mod", "theme.light": "Açık mod",
      "explore.title": "Keşfet", "explore.desc": "Yeni lansmanlar ve canlı piyasa hareketleri. Yalnızca güncel güvenlik kanıtlı tokenler sıralanır.",
      "filter.all": "Tümü", "filter.movers": "Yükselen · +5m", "filter.new": "Yeni (<24s)", "filter.qualified": "Onaylı",
      "kpi.tracked": "İzlenen", "kpi.qualified": "Onaylı", "kpi.caution": "Dikkat", "kpi.unverified": "Doğrulanmamış", "kpi.rejected": "Reddedilen",
      "search.ph": "İsim, sembol veya kontrat ara", "hide.rejected": "Reddedilenleri gizle",
      "research.title": "Araştırma", "research.desc": "Yalnızca tüm zorunlu güvenlik kontrollerini geçen tokenler sıralanabilir.",
      "saved.title": "Kayıtlı", "saved.desc": "İzleme listeniz, yalnızca bu cihazda saklanır.",
      "alerts.title": "Uyarılar", "alerts.desc": "Sıralama değişiklikleri, güvenlik uyarıları ve resmi duyurular.",
      "status.pass": "Onaylı", "status.warn": "Dikkat", "status.fail": "Reddedilen", "status.missing": "Doğrulanmamış",
      "empty.tokens": "Bu filtrelere uyan token yok.", "empty.saved": "Henüz kayıtlı token yok",
      "empty.saved.desc": "Kaydetmek için herhangi bir tokende yıldıza dokunun.", "explore.cta": "Tokenleri keşfet",
      "copy": "Kopyala", "copied": "Kopyalandı", "share": "Paylaş", "open.tg": "Telegram'ı aç",
      "held.back": "Bekletilenler", "rejected.title": "Reddedilenler", "buy.unavail": "Alım kapalı",
      "market.title": "Piyasa verileri", "risk.title": "Risk güvenlik duvarı", "holders.title": "Sahip dağılımı",
      "summary.title": "Araştırma özeti", "links.title": "Araştırma ve işlem bağlantıları",
    },
    id: {
      "nav.explore": "Jelajahi", "nav.research": "Riset", "nav.saved": "Tersimpan", "nav.alerts": "Peringatan",
      "nav.gradar": "$GRADAR", "nav.audit": "Laporan audit", "nav.methodology": "Metodologi",
      "nav.roadmap": "Peta jalan", "nav.about": "Tentang", "nav.help": "Bantuan & panduan",
      "nav.language": "Bahasa", "nav.menu": "Menu",
      "foot.disclaimer": "Riset, bukan saran keuangan. GemRadar tidak pernah menghubungkan dompet atau bertransaksi.",
      "theme.dark": "Mode gelap", "theme.light": "Mode terang",
      "explore.title": "Jelajahi", "explore.desc": "Peluncuran baru dan aktivitas pasar. Hanya token dengan bukti keamanan terbaru yang dapat masuk peringkat.",
      "filter.all": "Semua", "filter.movers": "Naik · +5m", "filter.new": "Baru (<24j)", "filter.qualified": "Memenuhi",
      "kpi.tracked": "Dipantau", "kpi.qualified": "Memenuhi", "kpi.caution": "Hati-hati", "kpi.unverified": "Belum diverifikasi", "kpi.rejected": "Ditolak",
      "search.ph": "Cari nama, simbol, atau kontrak", "hide.rejected": "Sembunyikan ditolak",
      "research.title": "Riset", "research.desc": "Hanya token yang lolos semua pemeriksaan wajib yang dapat masuk peringkat.",
      "saved.title": "Tersimpan", "saved.desc": "Daftar pantau Anda, disimpan hanya di perangkat ini.",
      "alerts.title": "Peringatan", "alerts.desc": "Perubahan peringkat, peringatan keamanan, dan pengumuman resmi.",
      "status.pass": "Memenuhi", "status.warn": "Hati-hati", "status.fail": "Ditolak", "status.missing": "Belum diverifikasi",
      "empty.tokens": "Tidak ada token yang cocok dengan filter.", "empty.saved": "Belum ada token tersimpan",
      "empty.saved.desc": "Ketuk bintang pada token untuk menyimpannya.", "explore.cta": "Jelajahi token",
      "copy": "Salin", "copied": "Disalin", "share": "Bagikan", "open.tg": "Buka Telegram",
      "held.back": "Ditahan", "rejected.title": "Ditolak", "buy.unavail": "Pembelian tidak tersedia",
      "market.title": "Data pasar", "risk.title": "Firewall risiko", "holders.title": "Distribusi holder",
      "summary.title": "Ringkasan riset", "links.title": "Tautan riset & transaksi",
    },
  };
  let lang = Object.hasOwn(I18N, store.get("lang", "en")) ? store.get("lang", "en") : "en";
  const tr = (k) => I18N[lang]?.[k] ?? I18N.en[k] ?? k;
  function applyLang(next) {
    lang = Object.hasOwn(I18N, next) ? next : "en";
    store.set("lang", lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = tr(el.dataset.i18n); });
    document.querySelectorAll("[data-lang-select]").forEach((el) => { el.value = lang; });
    const th = document.documentElement.dataset.theme || "dark";
    document.querySelectorAll("[data-theme-label]").forEach((el) => { el.textContent = tr(th === "light" ? "theme.dark" : "theme.light"); });
  }

  /* ---------------- formatting ---------------- */
  const SUB = "₀₁₂₃₄₅₆₇₈₉";
  function fmtPrice(p) {
    if (!Number.isFinite(p) || p <= 0) return "—";
    if (p < 1e-16) return "$" + p.toExponential(3);
    if (p >= 1) return "$" + p.toLocaleString("en-US", { maximumFractionDigits: 4 });
    if (p >= 0.001) return "$" + p.toPrecision(4);
    const s = p.toFixed(20).split(".")[1];
    const zeros = s.match(/^0*/)[0].length;
    const digits = s.slice(zeros, zeros + 4);
    const sub = String(zeros).split("").map((d) => SUB[+d]).join("");
    return "$0.0" + sub + digits;
  }
  function fmtUsd(n) {
    if (n == null || !Number.isFinite(n)) return "—";
    if (n === 0) return "$0";
    if (n > 0 && n < 1) return "<$1";
    const a = Math.abs(n);
    if (a >= 1e9) return "$" + (n / 1e9).toFixed(2) + "B";
    if (a >= 1e6) return "$" + (n / 1e6).toFixed(2) + "M";
    if (a >= 1e3) return "$" + (n / 1e3).toFixed(1) + "K";
    return "$" + n.toFixed(0);
  }
  function fmtNum(n) {
    if (n == null || !Number.isFinite(n)) return "—";
    if (n >= 1e9) return (n / 1e9).toFixed(2) + "B";
    if (n >= 1e6) return (n / 1e6).toFixed(2) + "M";
    if (n >= 1e4) return (n / 1e3).toFixed(1) + "K";
    return Math.round(n).toLocaleString("en-US");
  }
  function fmtPct(n, digits = 1) {
    if (n == null || !Number.isFinite(n)) return "—";
    return (n > 0 ? "+" : "") + n.toFixed(digits) + "%";
  }
  const cls = (n) => (n > 0 ? "up" : n < 0 ? "down" : "");
  function fmtAge(min) {
    if (min == null) return "—";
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
  function when(at) {
    return at && Number.isFinite(new Date(at).getTime()) ? new Date(at).toLocaleString() : "Unavailable";
  }
  const shortAddr = (a) => (a && a.length > 10 ? a.slice(0, 5) + "…" + a.slice(-4) : String(a || ""));

  /* ---------------- chains & outbound link builder ---------------- */
  const CHAINS = {
    sol: { name: "Solana", short: "SOL", color: "#9b6bff" },
    bnb: { name: "BNB Chain", short: "BNB", color: "#f0b90b" },
    eth: { name: "Ethereum", short: "ETH", color: "#7d8cff" },
  };
  const STATUS_PILL = { pass: "pass", warn: "warn", fail: "fail", missing: "info" };
  const statusLabel = (s) => tr("status." + (s || "missing"));

  function safeHref(url) {
    return typeof url === "string" && /^https:\/\//i.test(url) ? url : null;
  }
  function buildLinks(t) {
    const a = encodeURIComponent(t.address);
    const p = t.pool ? encodeURIComponent(t.pool) : null;
    const researchLinks = [];
    const tradeLinks = [];
    if (t.chain === "sol") {
      researchLinks.push({ label: "Solscan", url: `https://solscan.io/token/${a}` });
      if (p) {
        researchLinks.push({ label: "DEX Screener", url: `https://dexscreener.com/solana/${p}` });
        researchLinks.push({ label: "GeckoTerminal", url: `https://www.geckoterminal.com/solana/pools/${p}` });
      }
      researchLinks.push({ label: "Birdeye", url: `https://birdeye.so/token/${a}?chain=solana` });
      researchLinks.push({ label: "GMGN", url: `https://gmgn.ai/sol/token/${a}` });
      tradeLinks.push({ label: "Bitget Wallet", pending: true });
      tradeLinks.push({ label: "OKX DEX", pending: true });
      tradeLinks.push({ label: "Jupiter", url: `https://jup.ag/swap/SOL-${a}` });
      if (p) tradeLinks.push({ label: "Raydium", url: `https://raydium.io/swap/?inputMint=sol&outputMint=${a}` });
      if (t.launchpad === "pumpfun") tradeLinks.push({ label: "Pump.fun", url: `https://pump.fun/coin/${a}` });
    } else if (t.chain === "bnb") {
      researchLinks.push({ label: "BscScan", url: `https://bscscan.com/token/${a}` });
      if (p) {
        researchLinks.push({ label: "DEX Screener", url: `https://dexscreener.com/bsc/${p}` });
        researchLinks.push({ label: "GeckoTerminal", url: `https://www.geckoterminal.com/bsc/pools/${p}` });
      }
      researchLinks.push({ label: "GMGN", url: `https://gmgn.ai/bsc/token/${a}` });
      tradeLinks.push({ label: "Bitget Wallet", pending: true });
      tradeLinks.push({ label: "OKX DEX", pending: true });
      tradeLinks.push({ label: "PancakeSwap", url: `https://pancakeswap.finance/swap?outputCurrency=${a}&chain=bsc` });
    } else if (t.chain === "eth") {
      researchLinks.push({ label: "Etherscan", url: `https://etherscan.io/token/${a}` });
      if (p) {
        researchLinks.push({ label: "DEX Screener", url: `https://dexscreener.com/ethereum/${p}` });
        researchLinks.push({ label: "GeckoTerminal", url: `https://www.geckoterminal.com/eth/pools/${p}` });
      }
      researchLinks.push({ label: "GMGN", url: `https://gmgn.ai/eth/token/${a}` });
      tradeLinks.push({ label: "Bitget Wallet", pending: true });
      tradeLinks.push({ label: "OKX DEX", pending: true });
      tradeLinks.push({ label: "Uniswap", url: `https://app.uniswap.org/swap?outputCurrency=${a}&chain=ethereum` });
    } else {
      const dsChain = encodeURIComponent(t.chain);
      researchLinks.push({ label: "DEX Screener", url: `https://dexscreener.com/${dsChain}/${p || a}` });
    }
    return {
      research: researchLinks.filter((x) => x.pending || safeHref(x.url)),
      trade: t.eval.status === "fail" ? [] : tradeLinks.filter((x) => !x.pending && safeHref(x.url)),
    };
  }

  /* ---------------- saved watchlist & alert prefs ---------------- */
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
  const DEFAULT_PREFS = { price: true, security: true, ranking: true, liquidity: false, quietStart: "23:00", quietEnd: "07:00" };
  const alertPrefs = Object.assign({}, DEFAULT_PREFS, store.get("alertPrefs", {}));

  /* ---------------- icons ---------------- */
  const ICON = {
    star: (on) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="${on ? "var(--warn)" : "none"}" stroke="${on ? "var(--warn)" : "currentColor"}" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/></svg>`,
    web: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg>`,
    x: `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.8 3h3.1l-6.8 7.8L22 21h-6.3l-4.9-6.4L5.2 21H2.1l7.3-8.3L2 3h6.4l4.4 5.9L17.8 3zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5z"/></svg>`,
    tg: `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.4 4.3L2.9 11.4c-1.3.5-1.2 1.2-.2 1.5l4.7 1.5 1.8 5.6c.2.6.4.8.9.8.4 0 .6-.2.9-.4l2.3-2.2 4.8 3.5c.9.5 1.5.2 1.7-.8l3.1-14.8c.3-1.3-.5-1.9-1.5-1.8zM9.2 14l9-5.7c.4-.3.8-.1.5.2l-7.4 6.7-.3 3.2L9.2 14z"/></svg>`,
    back: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>`,
    share: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 002 2h10a2 2 0 002-2v-6"/></svg>`,
    ext: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5"/></svg>`,
  };
  const GATE_ICON = { pass: "✓", warn: "!", fail: "✕", missing: "?" };
  const bot = "https://t.me/GemRadarPawanBot";

  /* ---------------- shared fragments ---------------- */
  document.addEventListener("error",e=>{if(e.target?.matches?.(".tlogo img"))e.target.remove();},true);
  function tokenLogo(t, size = 40) {
    const c = CHAINS[t.chain] || { name: t.chain, short: t.chain.slice(0, 3).toUpperCase(), color: "#387990" };
    const icon = typeof t.logo==="string" && /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}\//i.test(t.logo)
      ? `<img loading="lazy" referrerpolicy="no-referrer" decoding="async" src="${esc(t.logo)}" alt="">` : "";
    return `<span class="tlogo" style="--h:${t.hue};--s:${size}px" aria-hidden="true">${esc(t.symbol.slice(0, 2))}${icon}<i class="chainbadge" style="background:${c.color}" title="${esc(c.name)}">${esc(c.short[0])}</i></span>`;
  }
  function statusPill(t) {
    const s = t.eval.status;
    return `<span class="pill ${STATUS_PILL[s] || "info"}"><span class="dot"></span>${esc(statusLabel(s))}</span>`;
  }
  function socials(t) {
    const items = [["website", ICON.web, "Website"], ["x", ICON.x, "X"], ["telegram", ICON.tg, "Telegram"]];
    return `<span class="socials">${items.map(([, ic, label]) => t.links[label]
      ? `<a class="soc" href="${esc(t.links[label])}" target="_blank" rel="noopener noreferrer" title="${label} · ${t.reviewed ? "reviewed" : "source link, ownership unverified"}" aria-label="${label}">${ic}</a>`
      : `<span class="soc off" title="No ${label} listed" aria-label="No ${label}">${ic}</span>`).join("")}</span>`;
  }
  function favBtn(t) {
    const on = saved.has(t.id);
    return `<button class="icon-btn fav" data-fav="${esc(t.id)}" aria-pressed="${on}" aria-label="Save ${esc(t.symbol)}">${ICON.star(on)}</button>`;
  }
  function launchpadBadge(t) {
    return t.launchpad === "pumpfun" ? `<span class="lp-pill">Pump.fun</span>` : "";
  }
  function tokenRow(t) {
    return `<div class="trow" role="listitem">
      <a class="trow-link" href="#/token/${esc(t.id)}" aria-label="Open ${esc(t.name)}"></a>
      <div class="c-token">${tokenLogo(t)}<div class="tname"><b>${esc(t.symbol)}${launchpadBadge(t)}</b><span class="faint">${t.stale ? (t.at ? "Stale · " + esc(fmtShortTime(t.at)) + " · " : "No quote · ") : ""}${esc(t.name)}</span></div></div>
      <div class="c-age"><span class="lbl">Age</span><span class="mono">${fmtAge(t.ageMin)}</span></div>
      <div class="c-price"><span class="lbl">Price</span><span class="mono">${fmtPrice(t.price)}</span>${spark(t)}</div>
      <div class="c-ch"><span class="lbl">5m</span><span class="mono ${t.stale ? "" : cls(t.ch5m)}">${t.stale ? "—" : fmtPct(t.ch5m)}</span></div>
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
  const heading = (title, desc) => `<header class="page-head"><div><h1>${esc(title)}</h1><p class="muted">${esc(desc)}</p></div></header>`;
  const contract = (a) => `<div class="addr-row"><code>${esc(a)}</code><button class="btn copy" data-copy="${esc(a)}"><span>${esc(tr("copy"))}</span></button></div>`;

  /* ---------------- views ---------------- */
  const ui = { chain:"all", sort:"priority", hideRejected:false, q:"", filter:"all" };
  let take=24, compactTake=18, archiveTake=12;
  const stateOf=t=>t.eval.status;
  const statusRank={pass:3,warn:2,missing:1,fail:0};
  const passCount=t=>(t.gates||[]).filter(g=>g.state==="pass").length;
  function compactRow(t,{why=false}={}){
    const st=t.stale?"neutral":stateOf(t);
    return `<a class="compact-row" role="listitem" href="#/token/${esc(t.id)}" title="${esc(t.reason||insight(t))}">
      ${tokenLogo(t,26)}<div class="cr-main"><b>${esc(t.symbol)}</b><span class="faint">${esc(t.name)}</span>${why?`<small class="cr-why">${esc(t.reason||insight(t))}</small>`:""}</div>
      <span class="mono cr-price">${fmtPrice(t.price)}</span><span class="mono cr-ch ${t.stale?"":cls(t.ch5m)}">${t.stale?"—":fmtPct(t.ch5m)}</span>
      <span class="mono cr-liq">${fmtUsd(t.liq)}</span><span class="pill ${st}">${t.stale?"Stale":esc(statusLabel(stateOf(t)))}</span>
    </a>`;
  }
  function spark(t){
    const data=(t.points||[]).filter(([at,v])=>Number.isFinite(at)&&at<=Date.now()&&Number.isFinite(v)&&v>0);
    if(data.length<2)return "";
    const values=data.map(p=>p[1]),min=Math.min(...values),max=Math.max(...values);
    const span=data.at(-1)[0]-data[0][0];
    if(span<=0)return "";
    const points=data.map(([at,v])=>[64*(at-data[0][0])/span,max===min?9:16-14*(v-min)/(max-min)].join(",")).join(" ");
    return `<svg class="spark ${t.stale?"faint":cls(values.at(-1)-values[0])}" viewBox="0 0 64 18" role="img" aria-label="${values.length} sampled prices"><polyline points="${points}" stroke="currentColor" stroke-width="1.8" fill="none"/></svg>`;
  }
  function early(){
    return TOKENS.filter(t=>!failed&&!t.stale&&["missing","warn"].includes(stateOf(t))&&t.price>0&&t.liq>=5000&&
      (t.vol24>0||t.ch5m>0||t.liq1h>0&&t.liq>t.liq1h)&&t.gates?.some(g=>g.state==="missing")&&!t.gates.some(g=>g.state==="fail"))
      .sort((a,b)=>b.gates.filter(g=>g.state==="pass").length-a.gates.filter(g=>g.state==="pass").length||b.vol24-a.vol24).slice(0,5);
  }
  function watch(){
    const picks=early();
    return `<h2 class="h2">Early Watchlist · ${picks.length}</h2><p class="muted small">Unqualified · recent activity with at least $5K liquidity. Open a token to see what’s missing.</p>`+
      (picks.map(t=>`<a class="held" href="#/token/${esc(t.id)}">${tokenLogo(t,32)}<div><b>${esc(t.symbol)}</b> · ${fmtUsd(t.liq)} liquidity · ${fmtUsd(t.vol24)} volume
      <p>Needs ${esc(t.gates.filter(g=>g.state==="missing").slice(0,2).map(g=>g.label).join(" & "))}</p></div></a>`).join("")||'<p class="muted">No fresh candidates meet the watch criteria.</p>');
  }
  function insight(t){
    const failure=t.gates?.find(g=>g.state==="fail"&&g.key==="top10")||t.gates?.find(g=>g.state==="fail");
    if(failure)return failure.detail;
    if(t.stale)return t.at?"Last quote "+fmtShortTime(t.at):"No price observation";
    if(t.liq1h>0&&t.liq>=0)return fmtPct(100*(t.liq/t.liq1h-1))+" liquidity in 1h";
    if(t.mcap>0&&t.liq>0)return (100*t.liq/t.mcap).toFixed(1)+"% liquidity / cap";
    const pending=t.gates?.find(g=>g.state==="missing");return pending?pending.label+" pending":statusLabel(stateOf(t));
  }
  function evidenceAlerts(){
    const items=[];
    for(const t of TOKENS){
      if(!t.at||t.at>Date.now()||Date.now()-t.at>86400000)continue;
      const why=[];
      if(alertPrefs.security&&t.active&&t.gates?.some(g=>g.state==="fail"))why.push(insight(t));
      if(!t.stale&&alertPrefs.price&&saved.has(t.id)&&Math.abs(t.ch5m)>=5)why.push(fmtPct(t.ch5m)+" in 5m");
      if(!t.stale&&alertPrefs.liquidity&&t.liq1h>0&&t.liq!=null&&t.liq/t.liq1h<=0.85)why.push(fmtPct(100*(t.liq/t.liq1h-1))+" liquidity in 1h");
      if(why.length)items.push({t,why});
    }
    items.sort((a,b)=>Number(saved.has(b.t.id))-Number(saved.has(a.t.id))||b.t.at-a.t.at||b.t.vol24-a.t.vol24);
    if(!items.length)return "";
    return `<h2 class="h2">Recent observations</h2><div class="heldlist">${items.slice(0,5).map(({t,why})=>`<a class="held" href="#/token/${esc(t.id)}">${tokenLogo(t,30)}<div><b>${esc(t.symbol)}</b> · ${esc(when(t.at))}<p>${esc(why.join(" · "))}</p></div></a>`).join("")}</div>`;
  }
  function pulse(){
    const priced=TOKENS.filter(t=>t.at&&t.price>0),fresh=priced.filter(t=>!t.stale);
    const recent=TOKENS.filter(t=>t.discoveredAt&&new Date(t.discoveredAt).getTime()>=Date.now()-86400000&&new Date(t.discoveredAt).getTime()<=Date.now());
    const slots=feed?.slotBreakdown;
    const active=TOKENS.filter(t=>t.active);
    const checked=active.reduce((n,t)=>n+t.gates.filter(g=>g.state!=="missing").length,0);
    const ranked=priced.filter(t=>t.vol24>0).sort((a,b)=>Number(a.stale)-Number(b.stale)||b.vol24-a.vol24);
    const rows=[...new Set([...early().slice(0,1),...ranked])].slice(0,3);
    if(!TOKENS.length)return "";
    return `<section class="pulse"><div class="pulse-head"><strong>Market activity</strong><span>${fresh.length} fresh · ${recent.length} discovered in 24h${slots?.total?" · "+slots.total+" in last batch":""}${active.length?" · "+checked+"/"+active.length*8+" checks reported":""}</span></div>
      <div class="tape">${rows.map(t=>`<a href="#/token/${esc(t.id)}">${tokenLogo(t,30)}<div><b>${esc(t.symbol)}</b><small>${fmtUsd(t.vol24)} vol · 24h</small><small class="${t.stale?"faint":stateOf(t)==="fail"?"down":"muted"}">${t.stale?"Stale · ":""}${esc(insight(t))}</small></div>${spark(t)}</a>`).join("")}</div></section>`;
  }

  function viewExplore() {
    const quick = [["all", tr("filter.all")], ["movers", tr("filter.movers")], ["new", tr("filter.new")], ["qualified", tr("filter.qualified")]];
    const chips = [["sol", "Solana"], ["bnb", "BNB"], ["eth", "Ethereum"], ["base", "Base"]];
    const sorts = [["priority", "Strongest first"], ["new", "Newest"], ["trend", "Trending · positive 5m"], ["ch5m", "5m change"], ["liq", "Liquidity"], ["mcap", "Market cap"], ["vol24", "Volume 24h"]];
    let list = TOKENS.slice();
    if (ui.chain !== "all") list = list.filter((t) => t.chain === ui.chain);
    if (ui.filter === "movers") list = list.filter((t) => !t.stale && t.ch5m > 0 && t.eval.status !== "fail");
    else if (ui.filter === "new") list = list.filter((t) => t.discoveredAt && Date.now()-new Date(t.discoveredAt).getTime()>=0 && Date.now()-new Date(t.discoveredAt).getTime()<=86400000);
    else if (ui.filter === "qualified") list = list.filter((t) => t.eval.status === "pass");
    if (ui.hideRejected && ui.filter !== "qualified") list = list.filter((t) => t.eval.status !== "fail");
    if (ui.q) {
      const q = ui.q.toLowerCase();
      list = list.filter((t) => t.name.toLowerCase().includes(q) || t.symbol.toLowerCase().includes(q) || t.address.toLowerCase().includes(q));
    }
    if (ui.sort === "trend") list = list.filter((t) => t.ch5m > 0 && t.eval.status !== "fail" && !t.stale);
    const metric = t => ui.sort==="trend"||ui.filter==="movers"&&ui.sort==="new"?t.ch5m:
      ui.sort==="new"?t.createdMs??(t.discoveredAt?new Date(t.discoveredAt).getTime():null):t[ui.sort];
    if (ui.sort === "priority") {
      list.sort((a,b)=>(statusRank[stateOf(b)]??0)-(statusRank[stateOf(a)]??0)||passCount(b)-passCount(a)||Number(a.stale)-Number(b.stale)||(b.vol24??0)-(a.vol24??0)||(b.liq??0)-(a.liq??0));
    } else {
      list.sort((a, b) => (metric(b) ?? -Infinity) - (metric(a) ?? -Infinity));
    }
    const viewIds = new Set([...(feed?.views?.top||[]),...(feed?.views?.gems||[]),...(feed?.views?.momentum||[])].map(v=>v.id));
    const isPriority = t => t.eval.status==="pass" || viewIds.has(t.id) || saved.has(t.id) || (t.eval.status==="warn" && !t.stale && passCount(t)>=4);
    const rejected = ui.hideRejected && ui.filter !== "qualified" ? [] : list.filter(t=>t.eval.status==="fail");
    const activeList = ui.filter === "qualified" ? list.filter(t=>t.eval.status==="pass") : list.filter(t=>t.eval.status!=="fail");
    const priority = activeList.filter(isPriority);
    const lower = activeList.filter(t=>!isPriority(t));
    const counts = { pass: 0, warn: 0, fail: 0, missing: 0 };
    TOKENS.forEach((t) => { counts[t.eval.status] = (counts[t.eval.status] || 0) + 1; });

    return heading(tr("explore.title"), tr("explore.desc")) + pulse() +
      `<section class="kpis" aria-label="Firewall summary">
        <div class="kpi"><span class="faint">${esc(tr("kpi.tracked"))}</span><b class="mono">${TOKENS.length}</b></div>
        <div class="kpi"><span class="faint">${esc(tr("kpi.qualified"))}</span><b class="mono up">${counts.pass}</b></div>
        <div class="kpi"><span class="faint">${esc(tr("kpi.caution"))}</span><b class="mono" style="color:var(--warn)">${counts.warn}</b></div>
        <div class="kpi"><span class="faint">${esc(tr("kpi.unverified"))}</span><b class="mono" style="color:var(--info)">${counts.missing}</b></div>
        <div class="kpi"><span class="faint">${esc(tr("kpi.rejected"))}</span><b class="mono down">${counts.fail}</b></div>
      </section>
      <div class="quick-chips" role="group" aria-label="Quick filters">${quick.map(([k, l]) => `<button class="chip" data-filter="${k}" aria-pressed="${ui.filter === k}">${esc(l)}</button>`).join("")}</div>
      <div class="toolbar">
        <label class="search"><span class="sr-only">Search tokens</span>
          <input id="q" type="search" placeholder="${esc(tr("search.ph"))}" value="${esc(ui.q)}" autocomplete="off"></label>
        <label class="select network"><select id="network" aria-label="Network"><option value="all">All chains</option>${Object.entries(CHAINS).map(([code, c]) => `<option value="${esc(code)}" ${ui.chain === code ? "selected" : ""}>${esc(c.name)} (${TOKENS.filter((t) => t.chain === code).length})</option>`).join("")}</select></label>
        <div class="chips" role="group" aria-label="Chain">${chips.map(([k, l]) => `<button class="chip" data-chain="${k}" aria-pressed="${ui.chain === k}">${esc(l)}</button>`).join("")}</div>
        <div class="toolbar-right">
          <label class="select"><span class="sr-only">Sort by</span><select id="sort">${sorts.map(([k, l]) => `<option value="${k}" ${ui.sort === k ? "selected" : ""}>Sort: ${esc(l)}</option>`).join("")}</select></label>
          <label class="toggle"><input type="checkbox" id="hideRejected" ${ui.hideRejected ? "checked" : ""}><span>${esc(tr("hide.rejected"))}</span></label>
        </div>
      </div>
      ${ui.q&&looksLikeContract(ui.q)&&!list.length?lookupPanel():""}
      ${priority.length?`<div class="section-head"><h2 class="h2">Priority opportunities · ${priority.length}</h2><p class="muted small">Fresh, evidence-cleared or watchlist names. Nothing here is a guarantee of safety or return.</p></div>
      <div class="tlist" role="list">${listHead}${priority.slice(0,take).map(tokenRow).join("")}</div>
      ${priority.length>take?`<button class="btn more" data-more>Show more · ${take} of ${priority.length}</button>`:""}`:""}
      ${lower.length?`<section class="lower-section"><div class="section-head"><h2 class="h2">Lower priority · ${lower.length}</h2><p class="muted small">Compact vertical list. Evidence is pending, stale or below priority.</p></div>
      <div class="compact-list" role="list" tabindex="0" aria-label="Lower priority tokens">${lower.slice(0,compactTake).map(t=>compactRow(t)).join("")}</div>
      ${lower.length>compactTake?`<button class="btn more" data-more-compact>Show more · ${compactTake} of ${lower.length}</button>`:""}</section>`:""}
      ${!priority.length&&!lower.length&&!rejected.length?`<div class="empty">${feed?esc(tr("empty.tokens")):"Loading observed tokens…"} ${TOKENS.length?'<button class="btn" data-reset>Show all</button>':""}</div>`:""}
      ${rejected.length?`<details class="panel risk-archive"><summary>Risk archive · ${rejected.length} rejected</summary><p class="muted small">Separate archive. These tokens failed at least one mandatory security or market gate.</p>
      <div class="compact-list archive-list" role="list">${rejected.slice(0,archiveTake).map(t=>compactRow(t,{why:true})).join("")}</div>
      ${rejected.length>archiveTake?`<button class="btn more" data-more-archive>Show more · ${archiveTake} of ${rejected.length}</button>`:""}</details>`:""}`;
  }

  function viewMovers() {
    const list = TOKENS.filter((t) => !t.stale && t.ch5m > 0 && t.eval.status !== "fail").sort((a, b) => b.ch5m - a.ch5m);
    return heading("Movers", "Fresh positive 5-minute moves. Price movement alone does not qualify a token for Top 10.") +
      `<div class="tlist" role="list">${listHead}${list.map(tokenRow).join("") || '<div class="empty">No recent positive changes reported.</div>'}</div>`;
  }

  function viewSaved() {
    const list = TOKENS.filter((t) => saved.has(t.id));
    return heading(tr("saved.title"), tr("saved.desc")) +
      `${saved.size > list.length ? `<p class="notice">${saved.size - list.length} saved contracts outside the current snapshot.</p>` : ""}
      ${list.length ? `<div class="tlist" role="list">${listHead}${list.map(tokenRow).join("")}</div>`
        : `<div class="empty big"><div class="empty-star">${ICON.star(false)}</div><b>${esc(tr("empty.saved"))}</b><p class="muted">${esc(tr("empty.saved.desc"))}</p><a class="btn primary" href="#/explore">${esc(tr("explore.cta"))}</a></div>`}`;
  }

  function looksLikeContract(q) { return /^0x[0-9a-fA-F]{40}$/.test(q) || /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(q); }
  function lookupPanel() {
    const r = lookupResult && lookupResult.query === ui.q ? lookupResult : null;
    if (!r) return `<section class="panel" id="lookup-panel"><b>Contract lookup</b><p class="muted small">${lookupBusy ? "Searching tracked data, Bitget Web3 and DEX Screener for this contract…" : "Press Enter or wait a moment to search this contract across supported chains."}</p></section>`;
    if (!r.results?.length) return `<section class="panel" id="lookup-panel"><b>Contract lookup</b><p class="muted small">${esc(r.notes?.[0] || "No observation found for this contract.")}</p></section>`;
    return `<section class="panel" id="lookup-panel"><b>Contract lookup · ${r.results.length} result(s)</b><p class="muted small">${esc(r.notes?.[0] || "")}</p>${r.results.map((x) => `<article style="padding:10px 0;border-top:1px solid var(--line)"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b>${esc(x.symbol || "?")} · ${esc(x.name || shortAddr(x.mint))}</b><span class="pill neutral">${esc((CHAINS[x.network] || { name: x.network }).name)}</span></div><p class="small mono muted">${esc(x.mint)}</p><p class="small">Price ${fmtPrice(x.liveMarket?.priceUsd)} · Liquidity ${fmtUsd(x.liveMarket?.liquidityUsd)} · Radar ${x.intelligence?.radar?.score ?? "—"}/100</p>${x.rejection?.reasons?.length ? `<p class="small down">Early rejection: ${esc(x.rejection.reasons.join("; "))}</p>` : `<p class="small up">No early-rejection finding</p>`}<div class="sigs">${(x.intelligence?.modules || []).map((m) => `<div class="sig"><span>${esc(m.label)} · ${m.score ?? "—"}</span>${Number.isFinite(m.score) ? `<div class="bar"><i style="width:${Math.max(0, Math.min(100, m.score))}%"></i></div>` : ""}</div>`).join("")}</div>${x.tracked ? `<a class="btn" href="#/token/${esc(x.network === "solana" ? "sol:" : x.network === "bsc" ? "bnb:" : x.network === "ethereum" ? "eth:" : "base") + ":" + esc(x.mint)}">Open tracked token</a>` : `<p class="faint small">Untracked token · genuine market evidence only; no ranking slot is created.</p>`}</article>`).join("")}</section>`;
  }
  async function triggerLookup(q) {
    if (!looksLikeContract(q) || lookupBusy || lookupQuery === q) return;
    lookupQuery = q; lookupBusy = true; lookupResult = null; render();
    try {
      const data = await json(`/api/lookup?q=${encodeURIComponent(q)}`);
      if (ui.q === q) lookupResult = data;
    } catch { if (ui.q === q) lookupResult = { query: q, results: [], notes: ["Lookup request failed; try again shortly."] }; }
    finally { lookupBusy = false; lookupQuery = ""; if (ui.q === q) render(); }
  }
  function signals(t) {
    const prov = t.provisionalSignals;
    if (prov && typeof prov === "object" && Object.values(prov).some((v) => Number.isFinite(v))) {
      const items = [
        ["Liquidity growth · 25%", prov.liqGrowth],
        ["Holder growth · 25%", prov.holderGrowth],
        ["Buy pressure · 25%", prov.buyPressure],
        ["Early stage · 25%", prov.earlyStage],
      ];
      return `<div class="sigs">${items.map(([name, v]) => {
        const pct = Number.isFinite(v) ? Math.round(v * 100) : null;
        return `<div class="sig"><span>${name}${pct != null ? " · " + pct : " · —"}</span>${pct != null ? `<div class="bar"><i style="width:${Math.max(0, Math.min(100, pct))}%"></i></div>` : ""}</div>`;
      }).join("")}</div>`;
    }
    return `<div class="sigs">${["Security", "Growth", "Entry", "Confidence"].map((name, i) => {
      const v = t.signals?.[i];
      return `<div class="sig"><span>${name} · ${v ?? "—"}</span>${Number.isFinite(v) ? `<div class="bar"><i style="width:${Math.max(0, Math.min(100, v))}%"></i></div>` : ""}</div>`;
    }).join("")}</div>`;
  }

  function heldCard(t) {
    const blocking = (t.gates || []).slice().sort((a,b)=>Number(b.state==="fail")-Number(a.state==="fail")).filter((g) => g.state === "fail" || g.state === "warn" || g.state === "missing").slice(0, 3);
    return `<a class="held" href="#/token/${esc(t.id)}">${tokenLogo(t, 32)}<div><b>${esc(t.symbol)}</b> ${statusPill(t)}
      <p>${esc(t.reason || "More evidence needed")}</p>
      ${blocking.length ? `<ul>${blocking.map((g) => `<li><span class="g ${esc(g.state)}">${GATE_ICON[g.state] || "?"}</span><span><b>${esc(g.label)}:</b> ${esc(g.detail)}</span></li>`).join("")}</ul>` : ""}
      ${t.nextCheckAt ? `<span class="g-next">Next check: ${esc(fmtShortTime(t.nextCheckAt))}</span>` : ""}
    </div></a>`;
  }

  function viewResearch() {
    const tab = [["top", "Top 10"], ["gems", "Gems"], ["momentum", "Momentum"]];
    const ranked = (feed?.views?.[research] || []).filter((r) => !failed && r.until > Date.now())
      .map((r) => byId[r.id]).filter((t) => t?.eval.status === "pass" && !t.stale);
    const held = TOKENS.filter((t) => t.eval.status === "warn" || t.eval.status === "missing");
    const rejected = TOKENS.filter((t) => t.eval.status === "fail");
    const slotInfo = feed?.slotBreakdown;
    const reasons=new Map();
    for(const t of TOKENS){
      const label=t.gates?.find(g=>g.state==="fail")?.label??(t.stale?"Expired or missing price":t.gates?.find(g=>g.state==="missing")?.label);
      if(label)reasons.set(label,(reasons.get(label)??0)+1);
    }
    const grouped=[...reasons.entries()].sort((a,b)=>b[1]-a[1]).slice(0,3);

    return heading(tr("research.title"), tr("research.desc")) +
      `<div class="chips" role="group" aria-label="Research list">${tab.map(([k, v]) => `<button class="chip" data-research="${k}" aria-pressed="${research === k}">${v}</button>`).join("")}</div>
      ${slotInfo ? `<p class="muted small">Last research batch · ${slotInfo.priority} priority · ${slotInfo.newlyDiscovered} new · ${slotInfo.rotating} rotating</p>` : ""}
      <p class="notice">${{
        top: "Public Top 10 uses autonomous research and mandatory security checks (no manual project review required).",
        gems: "Elite Gems additionally require independent project review and early launch age.",
        momentum: "Risk-cleared autonomous-qualified tokens with positive, accelerating five-minute changes. Independent review is not required for Momentum.",
      }[research]}</p>
      <ol class="top10">${ranked.map((t, i) => `<li class="rcard">
        <a class="trow-link" href="#/token/${esc(t.id)}" aria-label="Open ${esc(t.name)}"></a>
        <div class="rank mono">${String(i + 1).padStart(2, "0")}</div>
        <div class="rmain"><div class="rhead">${tokenLogo(t, 36)}<div class="tname"><b>${esc(t.symbol)}${launchpadBadge(t)}</b><span class="faint">${esc(t.name)} · ${esc((CHAINS[t.chain] || { name: t.chain }).name)}</span></div>
          <div class="rscore"><span>Score</span><b class="mono">${t.score ?? "—"}</b></div></div>
          <p class="why">${esc(t.reason || "Current evidence passed")}</p>${signals(t)}
          <div class="rfoot mono">${fmtUsd(t.mcap)} cap · ${fmtUsd(t.liq)} liquidity · ${fmtPct(t.ch5m)} 5m</div>
        </div></li>`).join("")}</ol>
      <p class="muted"><b>${ranked.length} of 10</b> slots filled.${ranked.length === 0 ? " Waiting for tokens that pass all mandatory security gates with fresh market evidence." : ""}</p>
      ${grouped.length?`<div class="pulse-head"><strong>Leading blockers</strong>${grouped.map(([k,v])=>`<span>${esc(k)} · ${v}</span>`).join("")}</div>`:""}
      ${radarPanel()}
      ${watch()}
      <details class="panel research-detail"><summary>${esc(tr("held.back"))} · ${held.length}</summary>
      <div class="heldlist">${held.sort((a,b)=>Number(a.stale)-Number(b.stale)||b.liq-a.liq).slice(0,5).map(heldCard).join("")}</div></details>
      <details class="panel research-detail risk-archive"><summary>${esc(tr("rejected.title"))} · Risk archive · ${rejected.length}</summary>
      <p class="muted small">Separate archive of tokens rejected by a mandatory gate.</p>
      <div class="compact-list archive-list" role="list">${rejected.sort((a,b)=>b.vol24-a.vol24).slice(0,archiveTake).map(t=>compactRow(t,{why:true})).join("")}</div>
      ${rejected.length>archiveTake?`<button class="btn more" data-more-archive>Show more · ${archiveTake} of ${rejected.length}</button>`:""}</details>`;
  }

  function radarPanel() {
    if (!radarInfo?.ok) return "";
    const rad = radarInfo.radar || {}, fs = radarInfo.freshness || {}, vp = radarInfo.virtualPortfolio || {};
    const seg = (label, s) => `<div class="kpi"><span class="faint">${esc(label)}</span><b class="mono">${s?.fresh ?? 0}/${s?.total ?? 0} · ${s?.pct == null ? "—" : s.pct + "%"}</b></div>`;
    return `<section class="panel" style="margin-top:14px"><h2 class="ph">Intelligence radar</h2>
      <p class="small muted">Evidence-based module mean: <b>${rad.score ?? "—"}/100</b> · coverage ${rad.coverage ?? 0}% over ${rad.totalModules ?? 0} modules. Unknown evidence never scores.</p>
      <div class="kpis" style="margin:8px 0">${seg("Registry fresh", fs.registry)}${seg("Priceable priority fresh", fs.priceablePriorityPool)}${seg("Ranking candidates fresh", fs.rankingCandidates)}</div>
      <p class="small muted">Low-frequency observation list: ${fs.observationList?.total ?? 0} rows (${fs.observationList?.confirmedRejected ?? 0} confirmed high-risk).</p>
      <p class="small muted">Virtual portfolio: ${esc(String(vp.state || "unavailable"))} · ${vp.simulated ?? 0} simulated of ${vp.independentPositions ?? 0} independent delayed positions · mean ${Number.isFinite(vp.meanReturnPct) ? vp.meanReturnPct.toFixed(2) + "%" : "—"}. ${esc(vp.scope || "")}</p>
    </section>`;
  }
  function tokenModules(t) {
    const mods = Array.isArray(t.intelligenceModules) ? t.intelligenceModules : [];
    if (!mods.length) return "";
    return `<section class="panel wide"><h2 class="ph">Intelligence modules <span class="pill neutral mono">${t.intelligence?.score ?? "—"}/100</span></h2>
      <p class="small muted">Eight deterministic evidence modules. Missing evidence stays unknown; this is not a safety guarantee.</p>
      <div class="sigs">${mods.map((m) => `<div class="sig"><span>${esc(m.label)} · ${m.score ?? "—"} · ${esc(m.state)}</span>${Number.isFinite(m.score) ? `<div class="bar"><i style="width:${Math.max(0, Math.min(100, m.score))}%"></i></div>` : ""}<small class="faint">${esc(m.evidence?.map((e) => `${e.label}: ${e.detail}`).slice(0, 2).join(" · ") || "Evidence unavailable")}</small></div>`).join("")}</div>
      ${Array.isArray(t.rejection?.reasons) && t.rejection.reasons.length ? `<p class="small down">Early rejection: ${esc(t.rejection.reasons.join("; "))}</p>` : ""}</section>`;
  }
  function news() {
    return (feed?.announcements || []).map((a) => `<article class="notice"><b>${esc(a.title)}</b><p>${esc(a.body)}</p><small>${esc(when(a.publishedAt))}</small></article>`).join("");
  }

  function viewAlerts() {
    return heading(tr("alerts.title"), tr("alerts.desc")) +
      `<div class="alert-setup"><div><b>Telegram delivery</b><p class="muted">Open @GemRadarPawanBot to manage live push alerts. Automatic updates follow qualification and delivery preferences.</p></div>
        <a class="btn primary" href="${bot}?start=alerts" target="_blank" rel="noopener">${esc(tr("open.tg"))}</a></div>
      <div class="alert-types">${[
        ["Price", "Significant 5m / 1h moves on watched tokens"],
        ["Security", "Risk firewall flags and exclusions"],
        ["Ranking", "Material Top 10 entries and exits"],
        ["Liquidity", "Sudden pool additions or removals"],
      ].map(([a, b]) => `<div class="atype"><b>${a}</b><span class="muted small">${b}</span></div>`).join("")}</div>
      <h2 class="h2">Local device preferences</h2>
      <div class="aprefs" aria-label="Alert preferences">
        <div class="apref-row">
          <label><input type="checkbox" data-pref="price" ${alertPrefs.price ? "checked" : ""}> Price alerts</label>
          <label><input type="checkbox" data-pref="security" ${alertPrefs.security ? "checked" : ""}> Security alerts</label>
          <label><input type="checkbox" data-pref="ranking" ${alertPrefs.ranking ? "checked" : ""}> Ranking changes</label>
          <label><input type="checkbox" data-pref="liquidity" ${alertPrefs.liquidity ? "checked" : ""}> Liquidity shifts</label>
        </div>
        <div class="apref-row">
          <span class="muted small">Quiet hours (local device preference only)</span>
          <div style="display:flex;gap:8px;align-items:center">
            <input type="time" data-pref="quietStart" aria-label="Quiet hours start" value="${esc(alertPrefs.quietStart)}">
            <span class="faint">to</span>
            <input type="time" data-pref="quietEnd" aria-label="Quiet hours end" value="${esc(alertPrefs.quietEnd)}">
          </div>
        </div>
      </div>
      ${news()}${evidenceAlerts()}<h2 class="h2">Recent decisions</h2>
      <ul class="feed">${(feed?.events || []).map((e) => {
        const id = String(e.key || "").replace(/^solana:/, "sol:").replace(/^ethereum:/, "eth:").replace(/^bsc:/, "bnb:");
        const t = byId[id];
        return `<li><a href="${t ? "#/token/" + esc(t.id) : "#/methodology"}"><span class="g missing">◆</span><div><b>${esc(t?.symbol || shortAddr(id))}</b> · ${esc(String(e.code || "Update").replaceAll("_", " "))}<span class="muted small d">${esc(e.reason || "")}</span></div><small>${esc(when(e.at))}</small></a></li>`;
      }).join("") || '<li class="panel muted">No recent public decisions available.</li>'}</ul>`;
  }

  /* ---------------- Token Intelligence Inspector ---------------- */
  function normCandles(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    for (const r of raw) {
      const vol=Array.isArray(r)?r[5]:r?.v;
      if(vol==null||String(vol).trim()===""||!Number.isFinite(Number(vol))||Number(vol)<0)continue;
      if (Array.isArray(r) && r.length >= 6) {
        const [t, o, h, l, c, v] = r.map(Number);
        if (Number.isFinite(t) && Number.isFinite(o) && Number.isFinite(h) && Number.isFinite(l) && Number.isFinite(c) && o > 0 && h > 0 && l > 0 && c > 0) {
          out.push({ t: t < 1e12 ? t * 1000 : t, o, h, l, c, v, buy:r.buy, sell:r.sell });
        }
      } else if (r && typeof r === "object") {
        const t = Number(r.t), o = Number(r.o), h = Number(r.h), l = Number(r.l), c = Number(r.c), v = Number(r.v);
        if (Number.isFinite(t) && Number.isFinite(o) && Number.isFinite(h) && Number.isFinite(l) && Number.isFinite(c) && o > 0 && h > 0 && l > 0 && c > 0) {
          out.push({ t: t < 1e12 ? t * 1000 : t, o, h, l, c, v, buy:r.buy, sell:r.sell });
        }
      }
    }
    return out.sort((a, b) => a.t - b.t);
  }

  function candleKey(t, tf = candleTf) {
    return t ? `${t.chain}:${t.address}:${tf}` : "";
  }

  function clampZoom(total, key) {
    if (chartZoom.key !== key) chartZoom = { key, span: Math.min(total, 60), offset: 0 };
    const span = Math.max(Math.min(2, total), Math.min(total, Math.round(chartZoom.span || total)));
    const maxOffset = Math.max(0, total - span);
    const offset = Math.max(0, Math.min(maxOffset, Math.round(chartZoom.offset || 0)));
    chartZoom = { key, span, offset };
    return chartZoom;
  }

  async function fetchCandles(t, period = candleTf, force = false) {
    if (document.hidden || !navigator.onLine || !t || !t.chain || !t.address) return;
    const key = candleKey(t, period);
    const prev = candleCache.get(key);
    if (prev?.loading) return;
    if(candleCache.size>48)candleCache.delete(candleCache.keys().next().value);
    if(t.candles?.length>=2&&period==="15m"&&!force)return;
    if (!force && prev && Date.now() - (prev.fetchedAt || 0) < (prev.ok===false?60000:period === "1m" || period === "5m" ? 300000 : 600000)) return;
    candleCache.set(key, { loading: true, ok: false, state: "loading", reason: "Requesting live OHLCV candles from Bitget getKline…", candles: prev?.candles || [] });
    render();
    try {
      const url = `/api/candles?chain=${encodeURIComponent(t.chain)}&contract=${encodeURIComponent(t.address)}&period=${encodeURIComponent(period)}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        candleCache.set(key, { loading: false, ok: false, state: "error", reason: data?.reason || `Candle endpoint returned HTTP ${res.status}.`, candles: [], fetchedAt: Date.now() });
      } else {
        const bars = normCandles(data.candles);
        candleCache.set(key, {
          loading: false,
          ok: Boolean(data.ok) && bars.length >= 2,
          state: data.state || (bars.length >= 2 ? "ok" : "unavailable"),
          reason: data.reason || (bars.length >= 2 ? "" : "Fewer than 2 genuine OHLCV bars returned."),
          source: (data.stale?"Historical · ":"")+(data.source || "Bitget Web3 getKline"),
          at: data.at || null,
          candles: bars.length>=2?bars:prev?.candles||[],
          fetchedAt: Date.now(),
        });
      }
    } catch {
      candleCache.set(key, { loading: false, ok: false, state: "network-error", reason: "Unable to reach /api/candles (network timeout or offline).", candles: [], fetchedAt: Date.now() });
    }
    if (route().name === "token" && route().arg === t.id && candleTf===period) render();
  }

  function candlestickSvg(rawCandles, t = null, meta = null) {
    const all = normCandles(rawCandles);
    const tfs = TFS;
    const key = candleKey(t, candleTf) || `inline:${candleTf}:${all.length}`;
    const { span, offset } = clampZoom(all.length, key);
    const end = all.length - offset;
    const start = Math.max(0, end - span);
    const candles = all.slice(start, end);
    const controls = `<div class="tfs">${tfs.map((tf) => `<button class="chip sm" data-tf="${tf}" aria-pressed="${candleTf === tf}">${tf}</button>`).join("")}</div>`;
    const tools = `<div class="chart-tools" role="group" aria-label="Chart zoom controls">
      <button class="zbtn" type="button" data-zoom="out" aria-label="Zoom out" title="Zoom out">−</button>
      <button class="zbtn" type="button" data-zoom="in" aria-label="Zoom in" title="Zoom in">+</button>
      <button class="zbtn" type="button" data-zoom="reset" aria-label="Reset zoom" title="Reset view">Reset</button>
      ${t ? `<button class="zbtn" type="button" data-candle-retry="1" aria-label="Refresh candles" title="Refresh candles">↻</button>` : ""}
      <button class="zbtn" type="button" data-chart-view aria-pressed="${chartView === "table"}" title="Toggle candle table">${chartView === "table" ? "Chart" : "Table"}</button>
      ${t ? `<button class="zbtn" type="button" data-chart-full aria-pressed="${chartFull}" title="Toggle fullscreen chart">${chartFull ? "Close" : "Full"}</button>` : ""}
    </div>`;
    const W = 600, H = 260, pTop = 18, pBot = 200, vTop = 212, vBot = 250;
    const min = Math.min(...candles.map((c) => c.l));
    const max = Math.max(...candles.map((c) => c.h));
    const priceSpan = max - min || max * 0.01 || 1;
    const maxVol = Math.max(...candles.map((c) => c.v || 0), 1);
    const step = (W - 70) / candles.length;
    const cw = Math.max(2, Math.min(12, step * 0.65));
    const yP = (v) => pBot - ((v - min) / priceSpan) * (pBot - pTop);
    const yV = (v) => vBot - (v / maxVol) * (vBot - vTop);
    const last = candles.at(-1);
    const lastY = yP(last.c);
    const grid = [0, 0.25, 0.5, 0.75, 1].map((f) => {
      const val = min + priceSpan * f, y = yP(val);
      return `<line class="gl" x1="8" x2="${W - 62}" y1="${y}" y2="${y}"/><text class="axis" x="${W - 56}" y="${y + 3}">${esc(fmtPrice(val))}</text>`;
    }).join("");
    const bars = candles.map((c, i) => {
      const cx = 12 + i * step + step / 2;
      const up = c.c >= c.o;
      const top = yP(Math.max(c.o, c.c)), botY = yP(Math.min(c.o, c.c));
      const bh = Math.max(1.5, botY - top);
      const vh = vBot - yV(c.v || 0);
      return `<g class="${up ? "cu" : "cd"}" data-candle-i="${i}">
        <line x1="${cx}" x2="${cx}" y1="${yP(c.h)}" y2="${yP(c.l)}" stroke-width="1.4"/>
        <rect x="${cx - cw / 2}" y="${top}" width="${cw}" height="${bh}" rx="0.8"/>
        <rect class="vb" x="${cx - cw / 2}" y="${yV(c.v || 0)}" width="${cw}" height="${vh}"/>
      </g>`;
    }).join("");
    const split=candles.filter(c=>Number.isFinite(c.buy)&&Number.isFinite(c.sell)&&c.buy>=0&&c.sell>=0);
    const buy=split.reduce((n,c)=>n+c.buy,0),sell=split.reduce((n,c)=>n+c.sell,0);
    const pressure=buy+sell>0?`<p class="small muted">Buys accounted for <b>${(100*buy/(buy+sell)).toFixed(1)}%</b> of reported turnover across ${split.length} visible bars. Independent buyers unverified.</p>`:"";
    const srcLabel = meta?.source || "Bitget Web3 getKline";
    const tableHtml = `<div class="chart-table-wrap" role="region" aria-label="OHLCV candle table" tabindex="0"><table class="chart-table"><thead><tr><th>Time</th><th>Open</th><th>High</th><th>Low</th><th>Close</th><th>Volume</th></tr></thead><tbody>${candles.slice().reverse().map(c=>`<tr><td>${esc(fmtShortTime(c.t))}</td><td class="mono">${fmtPrice(c.o)}</td><td class="mono">${fmtPrice(c.h)}</td><td class="mono">${fmtPrice(c.l)}</td><td class="mono">${fmtPrice(c.c)}</td><td class="mono">${fmtUsd(c.v)}</td></tr>`).join("")}</tbody></table></div>`;
    const chartHtml = `<div class="chart" data-candles="${esc(JSON.stringify(candles))}" data-total-candles="${all.length}" data-candle-key="${esc(key)}">
        <svg class="kline" viewBox="0 0 ${W} ${H}" role="img" aria-label="Token OHLC candlestick chart. Scroll to zoom and drag to pan.">
          ${grid}${bars}
          <line class="lastline" x1="8" x2="${W - 62}" y1="${lastY}" y2="${lastY}"/>
          <rect class="lasttag" x="${W - 60}" y="${lastY - 9}" width="58" height="18" rx="4"/>
          <text class="lasttxt" x="${W - 31}" y="${lastY + 3}" text-anchor="middle">${esc(fmtPrice(last.c))}</text>
          <line class="xh" id="xh-h" x1="12" x2="542" y1="0" y2="0" hidden/>
          <line class="xh" id="xh-v" x1="0" x2="0" y1="${pTop}" y2="${vBot}" hidden/>
        </svg>
        <div class="ohlc mono small" id="ohlc-readout">${esc(fmtShortTime(last.t))} · O ${fmtPrice(last.o)} · H ${fmtPrice(last.h)} · L ${fmtPrice(last.l)} · C ${fmtPrice(last.c)} · Vol ${fmtUsd(last.v)}</div>
        ${pressure}<small class="faint">Drag horizontally to pan · Scroll or use +/− to zoom · Hover for OHLC readout</small>
      </div>`;
    return `<div class="pricebar" style="margin-bottom:6px;gap:8px;flex-wrap:wrap"><span class="faint small">${esc(srcLabel)} · ${candles.length}/${all.length} bars (${esc(candleTf)})${meta?.loading ? " · Refreshing…" : ""} · Latest bar ${esc(when(all.at(-1).t))}</span><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">${controls}${tools}</div></div>
      ${chartView === "table" ? tableHtml : chartHtml}`;
  }

  function chart(points = [], candles = null, t = null, meta = null) {
    const cached = t ? candleCache.get(candleKey(t, candleTf)) : null;
    const activeMeta = meta || cached || null;
    const activeCandles = normCandles(activeMeta?.candles?.length >= 2 ? activeMeta.candles : candleTf==="15m"?candles:null);
    if (activeCandles.length >= 2) return candlestickSvg(activeCandles, t, activeMeta);

    const tfs = TFS;
    const tfBar = t ? `<div class="tfs" aria-label="Candle timeframes">${tfs.map((tf) => `<button class="chip sm" data-tf="${tf}" aria-pressed="${candleTf === tf}">${tf}</button>`).join("")}</div>` : "";
    const fallbackTools = t ? `<div class="chart-tools"><button class="zbtn" type="button" data-chart-full aria-pressed="${chartFull}">${chartFull ? "Close" : "Full"}</button></div>` : "";
    const valid = points.filter(([at, p]) => Number.isFinite(p) && p > 0 && Number.isFinite(at) && at <= Date.now()).sort((a, b) => a[0] - b[0]);
    const inRange = windowMinutes === 0 ? valid : valid.filter(([at]) => at >= Date.now() - windowMinutes * 60000);
    const historical = windowMinutes !== 0 && inRange.length < 2 && valid.length >= 2;
    const data = historical ? valid : inRange;
    const controls = `<div class="pricebar" style="margin-bottom:8px;gap:8px;flex-wrap:wrap"><div class="chips">${[[15, "15m"], [60, "60m"], [120, "120m"], [0, "All"]].map(([m, l]) => `<button class="chip sm" data-range="${m}" aria-pressed="${windowMinutes === m}">${l}</button>`).join("")}</div>${tfBar}${fallbackTools}</div>`;
    const noteText = activeMeta?.loading
      ? "Checking for genuine OHLCV candles…"
      : activeMeta ? "No genuine OHLCV bars for this interval. Honest fallback shows only observed price samples; no synthetic candles." : "Checking for genuine OHLCV candles…";
    const note = t ? `<div class="candle-note">${esc(noteText)}${activeMeta?.reason?` <span class="faint">${esc(activeMeta.reason)}</span>`:""}</div>` : "";
    if (data.length < 2) return controls + '<p class="muted panel">Fewer than two comparable observed prices are available. No chart is drawn without evidence.</p>' + note;
    const prices = data.map((p) => p[1]), low = Math.min(...prices), high = Math.max(...prices);
    const x = (tm) => 12 + 576 * (tm - data[0][0]) / (data.at(-1)[0] - data[0][0] || 1);
    const y = (p) => (high === low ? 100 : 182 - 160 * (p - low) / (high - low));
    const path = data.map(([at, p], i) => (!i || at - data[i - 1][0] > 360000 ? "M" : "L") + x(at) + " " + y(p)).join(" ");
    const label = historical ? `<p class="muted small">Historical · no fresh points in ${windowMinutes}m · last observed ${esc(when(data.at(-1)[0]))}</p>` : "";
    return controls + label +
      `<p class="small mono muted" style="margin:4px 0 8px">Low ${fmtPrice(low)} · High ${fmtPrice(high)} · Real sampled USD prices (no synthetic candles)</p>
      <div class="chart chart-fallback" data-fallback="true"><svg viewBox="0 0 600 205" role="img" aria-label="Sampled USD prices"><path stroke="var(--accent)" fill="none" stroke-width="3" d="${path}"/>${data.map(([at, p]) => `<circle cx="${x(at)}" cy="${y(p)}" r="4" fill="var(--accent)"><title>${esc(when(at))} · ${esc(fmtPrice(p))}</title></circle>`).join("")}</svg></div>
      <small class="faint">${esc(when(data[0][0]))} — ${esc(when(data.at(-1)[0]))}</small>${note}`;
  }

  function holderBar(label, val, maxPct) {
    const known = Number.isFinite(val);
    const width = known ? Math.max(0, Math.min(100, (val / Math.max(maxPct, val, 1)) * 100)) : 0;
    const tick = known ? Math.min(100, (maxPct / Math.max(maxPct, val, 1)) * 100) : 50;
    const tone = !known ? "" : val > maxPct ? "bad" : val > maxPct * 0.65 ? "meh" : "";
    return `<div><div class="hl"><span>${label}</span><b class="mono">${known ? val.toFixed(1) + "%" : "Unknown"}</b></div>
      <div class="bar ${tone}">${known ? `<i style="width:${width}%"></i>` : ""}<em style="left:${tick}%" title="Limit ${maxPct}%"></em></div>
      <small class="faint">Max threshold: ${maxPct}%</small></div>`;
  }

  function viewToken(id) {
    const t = byId[id];
    if (!t&&!feed&&!failed) return '<p class="panel">Loading token observations…</p>';
    if (!t) return `<a class="btn" href="#/explore">← Explore</a><p class="panel" style="margin-top:12px">This contract is unavailable in the current snapshot.</p>`;
    const ch = CHAINS[t.chain] || { name: t.chain, short: t.chain.toUpperCase(), color: "#387990" };
    const gates = Array.isArray(t.gates) ? t.gates : [];
    const hd = t.holderDist || {};
    const dest = buildLinks(t);
    const buys = t.buys, sells = t.sells;
    const hasBs = Number.isFinite(buys) && Number.isFinite(sells) && buys + sells > 0;
    const buyPct = hasBs ? (100 * buys) / (buys + sells) : 50;
    const perfPct = t.priceAtDiscovery > 0 && t.price > 0 ? 100 * (t.price / t.priceAtDiscovery - 1) : null;
    const liqGrowth = t.liq1h > 0 && t.liq != null ? 100 * (t.liq / t.liq1h - 1) : null;
    const holdGrowth = t.holders1h > 0 && t.holders != null ? 100 * (t.holders / t.holders1h - 1) : null;
    const blockers = gates.filter((g) => g.state === "fail").map((g) => g.label);
    const missingEv = gates.filter((g) => g.state === "missing").map((g) => g.label);

    return `<div class="dtop">
        <a class="btn back-btn" href="#/explore" aria-label="Back to Explore">${ICON.back}</a>
        <div class="dtitle">${tokenLogo(t, 46)}<div>
          <h1>${esc(t.symbol)}${launchpadBadge(t)}</h1>
          <div class="dmeta">
            <span class="muted">${esc(t.name)}</span>
            <span class="pill neutral">${esc(ch.name)}</span>
            ${t.ageMin != null ? `<span class="pill neutral mono">${fmtAge(t.ageMin)}</span>` : ""}
            ${statusPill(t)}
          </div>
        </div></div>
        <div class="dactions">${favBtn(t)}<button class="btn" id="shareBtn">${ICON.share}<span>${esc(tr("share"))}</span></button></div>
      </div>
      ${contract(t.address)}
      <p class="brief"><b>${gates.filter(x=>x.state==="pass").length}/8 passed</b> · ${esc(insight(t))}${missingEv.length?" · "+missingEv.length+" checks pending":""}</p>
      <div class="dgrid">
        <section class="panel chart-panel${chartFull ? " fullscreen" : ""}">
          <div class="pricebar">
            <b class="big mono">${fmtPrice(t.price)}</b>
            <div class="chs mono">
              <span>5m <b class="${t.stale ? "faint" : cls(t.ch5m)}">${t.stale ? "—" : fmtPct(t.ch5m)}</b></span>
              <span>1h <b class="${t.stale ? "faint" : cls(t.ch1h)}">${t.stale ? "—" : fmtPct(t.ch1h)}</b></span>
              <span>24h <b class="${t.stale ? "faint" : cls(t.ch24h)}">${t.stale ? "—" : fmtPct(t.ch24h)}</b></span>
            </div>
          </div>
          <p class="faint small" style="margin:0 0 10px">${t.stale ? (t.at ? "Stale · " : "No quote · ") : ""}${esc(t.source || "Source unavailable")} · ${esc(when(t.at))}</p>
          ${chart(t.points, t.candles, t)}
        </section>

        <section class="panel">
          <h2 class="ph">${esc(tr("market.title"))}</h2>
          <dl class="stats">
            <div><dt>Market cap</dt><dd class="mono">${fmtUsd(t.mcap)}</dd></div>
            <div><dt>FDV</dt><dd class="mono">${fmtUsd(t.fdv)}</dd></div>
            <div><dt>Liquidity</dt><dd class="mono">${fmtUsd(t.liq)}${liqGrowth != null ? ` <small class="${cls(liqGrowth)}">(${fmtPct(liqGrowth)} 1h)</small>` : ""}</dd></div>
            <div><dt>Volume 24h</dt><dd class="mono">${fmtUsd(t.vol24)}</dd></div>
            <div><dt>Volume 5m</dt><dd class="mono">${fmtUsd(t.vol5m)}</dd></div>
            <div><dt>Holders</dt><dd class="mono">${fmtNum(t.holders)}${holdGrowth != null ? ` <small class="${cls(holdGrowth)}">(${fmtPct(holdGrowth)} 1h)</small>` : ""}</dd></div>
            <div><dt>Circulating supply</dt><dd class="mono">${fmtNum(t.circ)}</dd></div>
            <div><dt>Total supply</dt><dd class="mono">${fmtNum(t.supply)}</dd></div>
          </dl>
          <div class="bs">
            ${hasBs
              ? `<div class="bs-row"><span>Buys <b class="mono up">${fmtNum(buys)}</b>${t.buyVol != null ? ` · ${fmtUsd(t.buyVol)}` : ""}</span><span>Sells <b class="mono down">${fmtNum(sells)}</b>${t.sellVol != null ? ` · ${fmtUsd(t.sellVol)}` : ""}</span></div>
                 <div class="bs-bar"><i style="width:${buyPct}%"></i></div>`
              : `<div class="bs-sub">Buy / sell transaction counts unavailable from current provider observation.</div>`}
          </div>
          <div style="margin-top:14px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            ${socials(t)}
            <small class="faint">${t.reviewed ? "Social links independently reviewed." : "Source-listed links · ownership unverified."}</small>
          </div>
        </section>

        <section class="panel">
          <h2 class="ph">${esc(tr("risk.title"))} ${statusPill(t)}</h2>
          <p class="small muted" style="margin:0 0 10px">${esc(t.reason || "Evidence incomplete")}</p>
          ${gates.length
            ? `<ul class="gates">${gates.map((g) => `<li><span class="g ${esc(g.state)}">${GATE_ICON[g.state] || "?"}</span><div>
                <b>${esc(g.label)} · ${esc(statusLabel(g.state))}</b>
                <span class="small muted">${esc(g.detail)}</span>
                <span class="gate-meta">Threshold: ${esc(g.threshold || "—")}${g.source ? " · Source: " + esc(g.source) : ""}${g.checkedAt ? " · Checked: " + esc(fmtShortTime(g.checkedAt)) : ""}${g.nextCheckAt ? " · Next: " + esc(fmtShortTime(g.nextCheckAt)) : ""}</span>
              </div></li>`).join("")}</ul>`
            : `<p class="muted small">Gate details unavailable in this snapshot.</p>`}
        </section>

        <section class="panel">
          <h2 class="ph">${esc(tr("holders.title"))}</h2>
          <div class="hbars">
            ${holderBar("Top 10 holders", hd.top10, 40)}
            ${holderBar("Developer wallet", hd.dev, 10)}
            ${holderBar("Insiders", hd.insider, 15)}
            ${holderBar("Snipers", hd.sniper, 20)}
          </div>
          <div style="margin-top:14px">${signals(t)}</div>
        </section>

        ${tokenModules(t)}
        <section class="panel wide">
          <h2 class="ph">${esc(tr("summary.title"))}</h2>
          <div class="summary">
            <div><h3>Discovery &amp; verdict</h3>
              <p>Discovered ${t.discoveredAt ? esc(when(t.discoveredAt)) : "—"} via ${esc(t.source || "tracked feed")}.</p>
              <p style="margin-top:6px">Status: <b>${esc(statusLabel(t.eval.status))}</b>. ${esc(t.reason || "")}</p>
            </div>
            <div><h3>Blockers &amp; missing evidence</h3>
              <ul>
                ${blockers.length ? `<li>Failed gates: ${esc(blockers.join(", "))}</li>` : "<li>No failed hard gates recorded.</li>"}
                ${missingEv.length ? `<li>Missing: ${esc(missingEv.join(", "))}</li>` : "<li>All 8 security gates populated.</li>"}
              </ul>
            </div>
            <div><h3>Performance since discovery</h3>
              <p class="mono">${perfPct != null ? `<b class="${cls(perfPct)}">${fmtPct(perfPct)}</b> (${fmtPrice(t.priceAtDiscovery)} → ${fmtPrice(t.price)})` : "Baseline price unavailable"}</p>
              <p class="small faint" style="margin-top:6px">Next scheduled check: ${t.nextCheckAt ? esc(when(t.nextCheckAt)) : "Pending alarm"}</p>
            </div>
          </div>
        </section>

        <section class="panel wide">
          <h2 class="ph">${esc(tr("links.title"))}</h2>
          <div class="lgroup"><span class="lg-l">Research</span><div class="lbtns">
            ${dest.research.map((l) => `<a class="lbtn" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)} ${ICON.ext}</a>`).join("")}
          </div></div>
          <div class="lgroup"><span class="lg-l">Trade</span><div class="lbtns">
            ${dest.trade.length
              ? dest.trade.map((l) => l.pending
                ? `<span class="lbtn pending" aria-disabled="true">${esc(l.label)} <small>Validating</small></span>`
                : `<a class="lbtn" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)} ${ICON.ext}</a>`).join("")
              : `<span class="muted small">Trade links are hidden because this token failed mandatory security checks.</span>`}
          </div></div>
          ${t.eval.status !== "pass" ? `<p class="trade-warn">Not a recommended purchase. This token has not passed all 8 mandatory security gates. Verify every contract independently before interacting.</p>` : ""}
        </section>
      </div>`;
  }

  /* ---------------- $GRADAR & Ecosystem Pages ---------------- */
  const launched = () => coin?.verified && coin.launched && !coin.previewMode && coin.identity?.network?.toLowerCase() === "solana" && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(coin.identity.mintAddress);

  function viewGradar() {
    const live = launched(), m = live ? coin.market : null, a = live ? coin.identity.mintAddress : null;
    const buy = live && coin.buyEnabled === true && !coin.stale && m?.priceUsd > 0 && m.liquidityUsd > 0 && Date.parse(m.fetchedAt) <= Date.now() && Date.now() - Date.parse(m.fetchedAt) < 180000;
    return `<div class="gradar-hero"><img width="72" height="72" alt="$GRADAR token icon" src="/brand/GemRadarAI-GRADAR-Token.webp"><div><h1>$GRADAR</h1><p class="muted" style="margin:2px 0 0">${esc(coin?.statusLabel || "Token Not Yet Launched")}</p></div></div>
      <p class="notice"><b>Independent ranking policy:</b> $GRADAR never receives a promotional advantage inside GemRadar AI research rankings. No launch or purchase is live without explicit owner authorization and a verified Solana mint.</p>
      ${live ? contract(a) : ""}
      <div class="dgrid">
        <section class="panel"><h2 class="ph">Solana · Pump.fun</h2>
          ${live
            ? `<p class="mono">${fmtPrice(m.priceUsd)} · Liquidity ${fmtUsd(m.liquidityUsd)}</p><p class="small muted">${esc(m.source || "Market unavailable")} · ${esc(when(m.fetchedAt))}</p>${chart(m.history)}<p><a href="https://solscan.io/token/${esc(a)}" target="_blank" rel="noopener noreferrer">Verify contract on Solscan ↗</a></p>`
            : `<p class="muted">Market data requires a verified launch and exact Solana mint address. No contract address is active yet.</p>`}
          ${buy ? `<a class="btn primary" rel="noopener noreferrer" href="https://pump.fun/coin/${esc(a)}">Buy on Pump.fun ↗</a>` : `<button class="btn" disabled>${esc(tr("buy.unavail"))}</button>`}
          <p class="faint small" style="margin-top:10px">Digital assets can lose their entire value. Verify every transaction independently.</p>
        </section>
        <section class="panel"><h2 class="ph">Proposed tokenomics</h2>
          <p class="muted small">1 billion proposed supply. Subject to funding, launch mechanics, and owner approval. Actual allocations and vesting remain unverified until launch.</p>
          ${[["Public circulation", 80], ["Community", 10], ["Development", 5], ["Founder", 5]].map(([k, n]) => `<p style="margin:10px 0 4px">${k} · <b>${n}%</b></p><div class="bar"><i style="width:${n}%"></i></div>`).join("")}
        </section>
        ${["utility", "roadmap"].map((k) => `<section class="panel"><h2 class="ph">${k === "utility" ? "Planned utilities" : "Token roadmap"}</h2>${(coin?.[k] || []).map((x) => `<p style="margin:8px 0"><b>${esc(x.feature || x.phase)}</b> · <span class="pill neutral">${esc(x.status)}</span><br><span class="small muted">${esc(x.detail)}</span></p>`).join("") || `<p class="muted small">Status details unavailable.</p>`}</section>`).join("")}
        <section class="panel"><h2 class="ph">Security &amp; transparency center</h2>
          <ul class="sec-list">
            <li>Founder: <b>Pawan Upadhyay</b></li>
            <li>Public source code on <a href="https://github.com/pawansatoshi/GemRadar-AI" target="_blank" rel="noopener">GitHub</a></li>
            <li>Official X: <a href="https://x.com/GemRadar_AI" target="_blank" rel="noopener">@GemRadar_AI</a></li>
            <li>Official Telegram bot: <a href="${bot}" target="_blank" rel="noopener">@GemRadarPawanBot</a></li>
            <li>Zero wallet custody · zero auto-connect · zero hidden fees</li>
          </ul>
        </section>
        <section class="panel"><h2 class="ph">FAQ</h2>
          <div class="faq">
            <details><summary>Is $GRADAR live yet?</summary><p>No. $GRADAR stays locked in pre-launch mode until verified launch authorization and a confirmed Solana mint address are published.</p></details>
            <details><summary>Will $GRADAR get boosted in Top 10?</summary><p>Never. All tokens including $GRADAR are evaluated under the exact same 8-gate risk firewall.</p></details>
            <details><summary>Is mining or staking active?</summary><p>No. GRADAR Earn is a future proposal only, with zero live payouts or token conversion.</p></details>
          </div>
        </section>
        <section class="notice wide"><b>GRADAR Earn · Future proposal</b><p style="margin:4px 0 0">Mining and staking are inactive. No payouts, guaranteed rewards, points ledger, or token conversion is live. Separate approval and funding are required.</p></section>
      </div>`;
  }

  function viewAudit() {
    const slot = feed?.slotBreakdown || { priority: 20, newlyDiscovered: 15, rotating: 15, total: 50 };
    return heading("Independent audit & architecture", "Summary of the December 2026 architecture audit, Bitget-first data budget, and current verification status.") +
      `<div class="eco-grid">
        <div class="eco-card"><h3>Bitget-first pipeline</h3><p>Primary market and full-info coverage via Bitget Web3 <code>batchGetFullInfo</code> (up to 50 tokens/call) with independent authority and exit checks on Solana, BNB Chain, and Ethereum.</p></div>
        <div class="eco-card"><h3>Zero paid external AI</h3><p>All discovery, 8-gate risk evaluation, ranking, and anomaly checks run deterministically in native code with zero required LLM API cost.</p></div>
        <div class="eco-card"><h3>Shared snapshot delivery</h3><p>Website visitors and Telegram users read shared cached snapshots. Traffic never multiplies upstream provider calls.</p></div>
      </div>
      <section class="panel" style="margin-top:14px">
        <h2 class="ph">Zero-cost daily call budget (proposed operating model)</h2>
        <div class="budget-bar" role="img" aria-label="288 discovery, 480 research, 24 enrichment, 216 reserve out of 1008">
          <i class="b1" style="flex:288"></i><i class="b2" style="flex:480"></i><i class="b3" style="flex:24"></i><i class="b4" style="flex:216"></i>
        </div>
        <div class="tbl-wrap"><table>
          <thead><tr><th>Operation</th><th>Frequency</th><th>Calls / day</th></tr></thead>
          <tbody>
            <tr><td>New token discovery (<code>historical-coins</code>)</td><td>Every 5 min</td><td class="mono">288</td></tr>
            <tr><td>Full research batch (50 tokens)</td><td>Every 3 min</td><td class="mono">480</td></tr>
            <tr><td>Additional enrichment</td><td>Shared reserve</td><td class="mono">24</td></tr>
            <tr><td><b>Planned total</b></td><td></td><td class="mono"><b>792</b></td></tr>
            <tr><td>Safety reserve (internal 1,008 cap)</td><td></td><td class="mono">216</td></tr>
          </tbody>
        </table></div>
        <p class="faint small" style="margin:8px 0 0">Note: 792 calls/day is a proposed operating budget, not a confirmed Bitget account allowance. Real endpoint completeness and account quotas require authenticated verification.</p>
      </section>
      <section class="panel" style="margin-top:14px">
        <h2 class="ph">50 active research slots</h2>
        <div class="slot-grid">
          <div class="slot-box"><b class="mono">${slot.priority ?? 20}</b><span>Highest priority</span></div>
          <div class="slot-box"><b class="mono">${slot.newlyDiscovered ?? 15}</b><span>Newly discovered</span></div>
          <div class="slot-box"><b class="mono">${slot.rotating ?? 15}</b><span>Rotating research</span></div>
        </div>
        <p class="muted small" style="margin:0">Historical candidates remain preserved alongside the active 50-slot rotation.</p>
      </section>
      <section class="panel" style="margin-top:14px">
        <h2 class="ph">Visitor capacity model (cached snapshot reads)</h2>
        <div class="tbl-wrap"><table>
          <thead><tr><th>Daily visitors</th><th>Dynamic requests / day</th><th>Est. monthly transfer</th></tr></thead>
          <tbody>
            <tr><td class="mono">100</td><td class="mono">400</td><td class="mono">1.08 GB</td></tr>
            <tr><td class="mono">1,000</td><td class="mono">4,000</td><td class="mono">10.8 GB</td></tr>
            <tr><td class="mono">10,000</td><td class="mono">40,000</td><td class="mono">108 GB</td></tr>
            <tr><td class="mono">100,000</td><td class="mono">400,000</td><td class="mono">1,080 GB</td></tr>
          </tbody>
        </table></div>
      </section>`;
  }

  function viewMethodology() {
    const gateRows = [
      ["1. Sellability", "No honeypot · sell tax ≤5% pass / ≤10% max", "Fail-closed if blocked or tax >10%"],
      ["2. Developer history", "0 prior rugs · ≤5 prior launches", "Missing stays Unverified"],
      ["3. Developer holding", "≤5% pass / ≤10% max", "Warns above 5%, fails above 10%"],
      ["4. Holder concentration", "Top 10 ≤20% pass / ≤40% max", "Warns above 20%, fails above 40%"],
      ["5. Insiders & snipers", "≤5% pass / Insiders ≤15% · Snipers ≤20%", "Clustered wallets flagged"],
      ["6. Liquidity lock", "On-chain bonding curve or ≥90% LP lock", "Fails below 50% lock"],
      ["7. Exit liquidity", "≥$5K DEX / ≥$500 curve · ≥8% of mcap", "Low depth blocks qualification"],
      ["8. Contract authority", "SOL mint & freeze revoked / EVM owner clear", "Dangerous admin rights fail"],
    ];
    return heading("Research methodology", "Mandatory security gates first. Statistical ranking second. Unknown risk never passes.") +
      `<div class="panel"><h2 class="ph">Option B ranking policy</h2>
        <p class="muted">Market coverage spans Bitget’s supported networks. Independent authority and exit checks cover Solana, BNB Chain, and Ethereum; other networks remain observation-only.</p>
        <p class="muted"><b>Public Top 10</b> admits autonomous research-qualified tokens without mandatory manual project review, while enforcing all 8 security gates and fresh evidence (≤240s market TTL). <b>Elite Gems</b> additionally require independent project review.</p>
        <p class="muted"><b>Provisional 25/25/25/25 signals</b> weight Liquidity growth, Holder growth, Buy pressure, and Early stage equally until enough historical outcomes exist to calibrate new weights. Legacy <code>early-alpha-v3</code> scores remain visible when provisional inputs are absent.</p>
      </div>
      <section class="panel" style="margin-top:14px"><h2 class="ph">8-gate mandatory risk firewall</h2>
        <div class="tbl-wrap"><table><thead><tr><th>Gate</th><th>Threshold</th><th>Rule</th></tr></thead>
          <tbody>${gateRows.map(([a, b, c]) => `<tr><td><b>${a}</b></td><td class="mono">${b}</td><td class="muted">${c}</td></tr>`).join("")}</tbody>
        </table></div>
      </section>
      <p style="margin-top:14px"><a class="btn" href="#/audit">View audit report</a> <a class="btn ghost" href="/privacy.html">Privacy policy</a></p>`;
  }

  function viewRoadmap() {
    const phases = [
      ["P0 · Core recovery", ["Verify live Bitget batchGetFullInfo / getKline responses", "Keep read governor & scheduler healthy", "Maintain fail-closed holder and sellability checks"]],
      ["P1 · Unified platform", ["4-tab responsive desktop/mobile/PWA experience", "8-gate inspector, real charts, and verified outbound links", "7-language local UI including Arabic RTL"]],
      ["P2 · Autonomous live ops", ["Populate genuine Top 10 when all gates clear", "Telegram fast webhook alerts & quiet-hour controls", "Continuous 24–48h live reliability validation"]],
      ["P3 · Intelligence & GRADAR", ["Out-of-sample calibration against historical outcomes", "Owner-approved GRADAR launch readiness checklist", "GRADAR Earn remains proposal-only until funded"]],
    ];
    return heading("Roadmap", "One unified platform shipped in disciplined, evidence-verified stages.") +
      `<div class="phase-grid">${phases.map(([t, items]) => `<section class="phase-card"><b class="ptag">${esc(t.split(" · ")[0])}</b><h3 style="margin:0">${esc(t.split(" · ")[1])}</h3><ul>${items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></section>`).join("")}</div>`;
  }

  function viewAbout() {
    return heading("About GemRadar AI", "Autonomous, security-first multi-chain token intelligence built for transparent research.") +
      `<div class="eco-grid">
        <div class="eco-card"><h3>Founder</h3><p><b>Pawan Upadhyay</b> — building GemRadar AI as an open, zero-custody research engine focused on explainable risk checks over hype.</p></div>
        <div class="eco-card"><h3>Core principles</h3><p>Mandatory risk firewall before ranking. Never fabricate missing prices or candles. Never connect wallets or execute trades. Zero mandatory paid external AI.</p></div>
        <div class="eco-card"><h3>Official channels</h3><p style="display:grid;gap:6px;margin-top:4px"><a href="${bot}" target="_blank" rel="noopener">Telegram · @GemRadarPawanBot</a><a href="https://x.com/GemRadar_AI" target="_blank" rel="noopener">X · @GemRadar_AI</a><a href="https://github.com/pawansatoshi/GemRadar-AI" target="_blank" rel="noopener">GitHub · pawansatoshi/GemRadar-AI</a></p></div>
      </div>`;
  }

  function viewHelp() {
    return heading("Help & tutorial", "Quick guide to exploring tokens, reading security gates, and installing GemRadar AI.") +
      `<div class="eco-grid">
        <div class="eco-card"><h3>1. Explore &amp; filter</h3><p>Use the quick chips (All, Movers, New, Qualified), chain selector, search bar, and Hide rejected toggle to scan live market activity.</p></div>
        <div class="eco-card"><h3>2. Inspect every gate</h3><p>Open any token to review market cap vs FDV, liquidity, holder bars, and all 8 risk firewall gates with exact thresholds, sources, and timestamps.</p></div>
        <div class="eco-card"><h3>3. Telegram bot commands</h3><p>Message <a href="${bot}" target="_blank" rel="noopener">@GemRadarPawanBot</a> with <code>/alpha</code> for Top 10 summaries, <code>/check &lt;mint&gt;</code> for token checks, or <code>/start alerts</code> to manage notifications.</p></div>
        <div class="eco-card"><h3>4. Install as an app (PWA)</h3><p><b>Android Chrome:</b> Menu → Install app.<br><b>iPhone / iPad Safari:</b> Share → Add to Home Screen.</p></div>
      </div>
      <h2 class="h2">Common questions</h2>
      <div class="faq">
        <details><summary>Why are there 0 tokens in Top 10 right now?</summary><p>GemRadar never lowers security floors to fill empty slots. If tokens lack fresh market quotes, sellability simulations, or holder checks, they stay in Held back until verified.</p></details>
        <details><summary>Why do some tokens show “—” instead of $0 or a candle chart?</summary><p>Missing provider values are displayed honestly as “—” or “Unavailable”. Candle charts appear only when genuine OHLC bars are supplied by the feed.</p></details>
        <details><summary>Does GemRadar ever ask for my wallet seed or signature?</summary><p>No. GemRadar never connects a wallet, requests signatures, or submits transactions.</p></details>
      </div>`;
  }

  /* ---------------- routing & rendering ---------------- */
  const ROUTES = ["explore", "movers", "research", "saved", "alerts", "token", "gradar", "audit", "methodology", "roadmap", "about", "help"];
  function route() {
    const h = location.hash.replace(/^#\/?/, "");
    const [name, arg] = h.split("/");
    return { name: ROUTES.includes(name) ? name : "explore", arg };
  }
  const main = $("#main");
  function render() {
    const r = route();
    const views = {
      explore: viewExplore, movers: viewMovers, research: viewResearch, saved: viewSaved,
      alerts: viewAlerts, gradar: viewGradar, audit: viewAudit, methodology: viewMethodology,
      roadmap: viewRoadmap, about: viewAbout, help: viewHelp, token: () => viewToken(r.arg),
    };
    const focus = document.activeElement;
    const editing = focus?.id === "q";
    const cursor = editing ? focus.selectionStart : 0;
    main.innerHTML = views[r.name]();
    if (editing && $("#q")) { $("#q").focus({ preventScroll: true }); $("#q").setSelectionRange(cursor, cursor); }
    const activeNav = r.name === "token" || r.name === "movers" ? "explore" : r.name;
    document.querySelectorAll("[data-nav]").forEach((a) => a.setAttribute("aria-current", a.dataset.nav === activeNav ? "page" : "false"));
    const t = r.name === "token" && byId[r.arg];
    document.body.classList.toggle("noscroll", Boolean(chartFull && t));
    if(t&&!failed)queueMicrotask(()=>{if(route().name==="token"&&route().arg===t.id)fetchCandles(t,candleTf);});
    document.title = t ? `${t.symbol} — GemRadar AI` : `${r.name[0].toUpperCase() + r.name.slice(1)} — GemRadar AI`;
  }

  /* ---------------- events ---------------- */
  document.addEventListener("click", (e) => {
    const fav = e.target.closest("[data-fav]");
    if (fav) { e.preventDefault(); toggleSaved(fav.dataset.fav); return; }
    const chip = e.target.closest("[data-chain]");
    if (chip) { ui.chain = ui.chain === chip.dataset.chain ? "all" : chip.dataset.chain; store.set("explore", ui); render(); return; }
    if(e.target.closest("[data-more]")){take+=24;render();return;}
    if(e.target.closest("[data-more-compact]")){compactTake+=24;render();return;}
    if(e.target.closest("[data-more-archive]")){archiveTake+=20;render();return;}
    if(e.target.closest("[data-reset]")){Object.assign(ui,{chain:"all",sort:"priority",hideRejected:false,q:"",filter:"all"});take=24;compactTake=18;archiveTake=12;render();return;}
    if(e.target.closest("[data-chart-view]")){chartView=chartView==="table"?"chart":"table";render();return;}
    if(e.target.closest("[data-chart-full]")){chartFull=!chartFull;render();return;}
    const flt = e.target.closest("[data-filter]");
    if (flt) { ui.filter = flt.dataset.filter; store.set("explore", ui); render(); return; }
    const choice = e.target.closest("[data-research],[data-range],[data-tf]");
    if (choice) {
      if (choice.dataset.range) windowMinutes = Number(choice.dataset.range);
      else if (choice.dataset.tf) {
        candleTf = choice.dataset.tf;
        render();return;
      } else research = choice.dataset.research;
      render();
      return;
    }
    const retryCandle = e.target.closest("[data-candle-retry]");
    if (retryCandle) {
      const t = route().name === "token" ? byId[route().arg] : null;
      if (t) fetchCandles(t, candleTf, true);
      return;
    }
    const zbtn = e.target.closest("[data-zoom]");
    if (zbtn) {
      const box = zbtn.closest(".chart-panel")?.querySelector(".chart");
      const total = Number(box?.dataset?.totalCandles) || 60;
      const key = box?.dataset?.candleKey || chartZoom.key;
      const cur = clampZoom(total, key);
      if (zbtn.dataset.zoom === "in") chartZoom = { key, span: Math.max(2, Math.round(cur.span * 0.72)), offset: cur.offset };
      else if (zbtn.dataset.zoom === "out") chartZoom = { key, span: Math.min(total, Math.round(cur.span * 1.4)), offset: cur.offset };
      else chartZoom = { key, span: Math.min(total, 60), offset: 0 };
      render();
      return;
    }
    const cp = e.target.closest("[data-copy]");
    if (cp) {
      navigator.clipboard?.writeText(cp.dataset.copy).then(() => {
        const s = cp.querySelector("span"); s.textContent = tr("copied"); setTimeout(() => (s.textContent = tr("copy")), 1400);
      });
      return;
    }
    if (e.target.closest("#shareBtn")) {
      const t = byId[route().arg]; if (!t) return;
      const data = { title: `${t.symbol} — GemRadar AI research`, text: `${t.name} (${t.symbol}): ${statusLabel(t.eval.status)} by the GemRadar risk firewall.`, url: location.href };
      if (navigator.share) navigator.share(data).catch(() => {});
      else navigator.clipboard?.writeText(location.href).then(() => toast("Report link copied"));
      return;
    }
    if (e.target.closest("[data-menu-open]")) { openMenu(true); return; }
    if (e.target.closest("[data-menu-close]") || e.target.classList.contains("scrim")) { openMenu(false); return; }
    if (e.target.closest("[data-theme-toggle]")) { setTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light"); return; }
  });

  // Candlestick drag pan, wheel zoom, and crosshair readout
  document.addEventListener("pointerdown", (e) => {
    const svg = e.target.closest?.("svg.kline");
    if (!svg) return;
    const box = svg.parentElement;
    const total = Number(box?.dataset?.totalCandles) || 0;
    const key = box?.dataset?.candleKey || chartZoom.key;
    if (total < 11) return;
    const cur = clampZoom(total, key);
    dragPan = { x: e.clientX, offset: cur.offset, span: cur.span, total, key, width: svg.getBoundingClientRect().width || 530 };
    svg.classList.add("grabbing");
    try { svg.setPointerCapture(e.pointerId); } catch {}
  });
  document.addEventListener("pointerup", () => {
    if (!dragPan) return;
    dragPan = null;
    document.querySelectorAll("svg.kline.grabbing").forEach((el) => el.classList.remove("grabbing"));
  });
  document.addEventListener("pointercancel", () => {
    if (!dragPan) return;
    dragPan = null;
    document.querySelectorAll("svg.kline.grabbing").forEach((el) => el.classList.remove("grabbing"));
  });
  document.addEventListener("pointermove", (e) => {
    if (dragPan) {
      const dx = e.clientX - dragPan.x;
      const barPx = Math.max(4, (dragPan.width * (530 / 600)) / Math.max(1, dragPan.span));
      const shift = Math.round(dx / barPx);
      const maxOffset = Math.max(0, dragPan.total - dragPan.span);
      const nextOffset = Math.max(0, Math.min(maxOffset, dragPan.offset + shift));
      if (nextOffset !== chartZoom.offset) {
        chartZoom = { key: dragPan.key, span: dragPan.span, offset: nextOffset };
        render();
      }
      return;
    }
    const svg = e.target.closest?.("svg.kline");
    if (!svg) return;
    const box = svg.parentElement;
    const raw = box?.dataset?.candles;
    const readout = $("#ohlc-readout", box);
    if (!raw || !readout) return;
    try {
      const candles = JSON.parse(raw);
      const rect = svg.getBoundingClientRect();
      const relX = Math.max(0, Math.min(1, ((e.clientX - rect.left) / rect.width * 600 - 12) / 530));
      const idx = Math.max(0, Math.min(candles.length - 1, Math.floor(relX * candles.length)));
      const c = candles[idx];
      const yh=$("#xh-h",svg);
      if(yh){
        const y=Math.max(10,Math.min(192,(e.clientY-rect.top)*svg.viewBox.baseVal.height/rect.height));
        yh.setAttribute("y1",y);yh.setAttribute("y2",y);yh.removeAttribute("hidden");
      }
      const xh = $("#xh-v", svg);
      if (xh) {
        const step = 530 / candles.length;
        const cx = 12 + idx * step + step / 2;
        xh.setAttribute("x1", cx); xh.setAttribute("x2", cx); xh.removeAttribute("hidden");
      }
      readout.textContent = `${fmtShortTime(c.t)} · O ${fmtPrice(c.o)} · H ${fmtPrice(c.h)} · L ${fmtPrice(c.l)} · C ${fmtPrice(c.c)} · Vol ${fmtUsd(c.v)}`;
    } catch {}
  });
  document.addEventListener("wheel", (e) => {
    const svg = e.target.closest?.("svg.kline");
    if (!svg) return;
    const box = svg.parentElement;
    const total = Number(box?.dataset?.totalCandles) || 0;
    if (total < 11) return;
    e.preventDefault();
    const key = box?.dataset?.candleKey || chartZoom.key;
    const cur = clampZoom(total, key);
    const factor = e.deltaY > 0 ? 1.2 : 0.82;
    const nextSpan = Math.max(2, Math.min(total, factor>1?Math.ceil(cur.span * factor):Math.floor(cur.span * factor)));
    if (nextSpan !== cur.span) {
      chartZoom = { key, span: nextSpan, offset: Math.min(Math.max(0, total - nextSpan), cur.offset) };
      render();
    }
  }, { passive: false });

  let qTimer;
  document.addEventListener("input", (e) => {
    if (e.target.id === "q") {
      ui.q = e.target.value;
      clearTimeout(qTimer);
      qTimer = setTimeout(() => {
        ui.q = e.target.value; store.set("explore", ui);
        const pos = e.target.selectionStart; render();
        const q = $("#q"); if (!q) return; q.focus(); q.setSelectionRange(pos, pos);
        if (looksLikeContract(ui.q) && !TOKENS.some((t) => t.address.toLowerCase() === ui.q.toLowerCase() || t.address === ui.q)) triggerLookup(ui.q);
      }, 160);
    }
  });
  document.addEventListener("change", (e) => {
    if (e.target.id === "network") { ui.chain = e.target.value; store.set("explore", ui); render(); }
    if (e.target.id === "sort") { ui.sort = e.target.value; store.set("explore", ui); render(); }
    if (e.target.id === "hideRejected") { ui.hideRejected = e.target.checked; store.set("explore", ui); render(); }
    if (e.target.matches("[data-lang-select]")) { applyLang(e.target.value); render(); }
    if (e.target.matches("[data-pref]")) {
      const k = e.target.dataset.pref;
      alertPrefs[k] = e.target.type === "checkbox" ? e.target.checked : e.target.value;
      store.set("alertPrefs", alertPrefs);
      toast("Preference saved locally");
    }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { openMenu(false); if (chartFull) { chartFull = false; render(); } } });

  function openMenu(open) {
    const m = $("#menu");
    m.hidden = !open;
    document.body.classList.toggle("noscroll", open);
    if (open) m.querySelector("a,button,select").focus();
  }
  function setTheme(th) {
    document.documentElement.dataset.theme = th;
    store.set("theme", th);
    document.querySelectorAll("[data-theme-label]").forEach((el) => (el.textContent = tr(th === "light" ? "theme.dark" : "theme.light")));
  }
  function toast(msg) {
    const el = $("#toast"); el.textContent = msg; el.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => (el.hidden = true), 1800);
  }
  window.addEventListener("hashchange", () => { openMenu(false); chartFull=false; document.body.classList.remove("noscroll"); render(); window.scrollTo(0, 0); });

  /* ---------------- data projection & polling ---------------- */
  function project() {
    for (const n of feed?.networks || []) CHAINS[n.chain] ??= { name: n.name, short: n.chain.slice(0, 3).toUpperCase(), color: "#387990" };
    TOKENS = (feed?.rows || []).filter((r) => Object.hasOwn(CHAINS, r.chain) && /^[-\w:.]{1,128}$/.test(r.address)).map((row) => {
      const id = row.chain + ":" + row.address;
      const createdMs = Date.parse(row.created), ageMin = Math.floor((Date.now() - createdMs) / 60000);
      const stale = failed || row.stale === true || !row.at || Date.now() - row.at > 240000 || row.at > Date.now();
      const status = row.status === "pass" && (stale || !(row.until > Date.now())) ? "missing" : row.status;
      return {
        ...row, id, stale, eval: { status }, createdMs: Number.isFinite(createdMs) ? createdMs : null,
        ageMin: ageMin >= 0 ? ageMin : null, hue: [...id].reduce((v, c) => (v * 31 + c.charCodeAt(0)) % 360, 0),
        symbol: row.symbol || shortAddr(row.address), name: row.name || shortAddr(row.address),
        links: Object.fromEntries(Object.entries(row.links || {}).filter(([, v]) => safeHref(v))),
      };
    });
    byId = Object.fromEntries(TOKENS.map((t) => [t.id, t]));
    $("#connection").textContent = failed ? (feed?.rows?.length?"Last observations · rankings hidden until refreshed":"Feed unavailable. Retrying automatically.") : feed ? "" : "Loading market observations…";
    $("#quote").textContent = !coin ? "Launch status unavailable" : launched() ? (coin.stale ? "Market unavailable" : fmtPrice(coin.market?.priceUsd)) : coin.statusLabel;
    render();
  }
  async function json(path) {
    const r = await fetch(path, { signal: AbortSignal.timeout(12000) });
    if (!r.ok) throw Error();
    return r.json();
  }
  let busy = false, tokenDue = 0;
  async function refresh() {
    if (busy || document.hidden || !navigator.onLine) return;
    busy = true;
    try {
      if(Date.now()>=tokenDue){
        tokenDue=Date.now()+60000;
        json("/api/token").then(value=>{
          coin=navigator.onLine?value:null;
          if(coin&&!coin.launched)tokenDue=Date.now()+300000;
        }).catch(()=>{coin=null;}).finally(()=>{
          $("#quote").textContent=!coin?"Launch status unavailable":launched()?(coin.stale?"Market unavailable":fmtPrice(coin.market?.priceUsd)):coin.statusLabel;
          if(route().name==="gradar")render();
        });
      }
      if (Date.now() >= radarDue) {
        radarDue = Date.now() + 120000;
        json("/api/radar").then((value) => { radarInfo = value; if (route().name === "research") render(); }).catch(() => {});
      }
      const pending=window.firstMarketRead;
      delete window.firstMarketRead;
      const markets=await (pending??json("/api/markets").catch(()=>null));
      failed=!Array.isArray(markets?.rows)||!navigator.onLine||(!markets.rows.length&&!!feed?.rows?.length);
      if(!failed){
        feed=markets;
        const snapshot=feed.rows.filter(r=>r.price>0).sort((a,b)=>b.at-a.at).slice(0,50)
          .map(({chain,address,name,symbol,at,created,price,liq,mcap,vol24,status,points})=>({chain,address,name,symbol,at,created,price,liq,mcap,vol24,
            status:status==="fail"?"fail":"missing",stale:true,points:points?.slice(-6)??[],links:{},gates:[]}));
        if(snapshot.length)store.set("lastObservations",{at:Date.now(),rows:snapshot});
      }
      project();
    } finally { busy = false; }
  }
  if (!location.hash) {
    const [, path, chain, mint] = location.pathname.split("/");
    if (path === "token" && /^[-\w:.]+$/.test(mint || "")) {
      const tag = { solana: "sol", bsc: "bnb", ethereum: "eth" }[chain] ?? chain;
      location.hash = "/token/" + tag + ":" + mint;
    } else if (new URLSearchParams(location.search).get("view") === "token") location.hash = "/gradar";
  }
  setTheme(store.get("theme", "dark"));
  applyLang(lang);
  updateSavedBadge();
  const recent=store.get("lastObservations",null);
  if(route().name==="explore"&&recent?.at<=Date.now()&&recent.at>Date.now()-86400000&&Array.isArray(recent.rows)){
    const rows=recent.rows.filter(r=>r&&typeof r.address==="string"&&typeof r.symbol==="string"&&typeof r.name==="string"&&
      [r.price,r.liq,r.vol24,r.mcap,r.at].every(v=>v==null||Number.isFinite(v))&&Array.isArray(r.points)&&r.points.every(Array.isArray));
    feed={rows:rows.map(r=>({chain:r.chain,address:r.address,name:r.name,symbol:r.symbol,at:r.at,created:r.created,price:r.price,liq:r.liq,mcap:r.mcap,vol24:r.vol24,points:r.points,links:{},gates:[],logo:null,active:false,until:null,stale:true,status:r.status==="fail"?"fail":"missing"}))};
    failed=true;
  }
  project();
  refresh();

  let timer, delay = 30000;
  function schedule() {
    clearTimeout(timer);
    delay = failed ? Math.min(300000, delay * 2) : feed?.slower ? 90000 : 60000;
    timer = setTimeout(async () => { if (!document.hidden && navigator.onLine) await refresh(); schedule(); }, delay);
  }
  schedule();
  setInterval(() => {
    if (document.hidden) return;
    if (route().name === "gradar" && document.querySelector('a[href^="https://pump.fun/"]') && Date.now() - Date.parse(coin?.market?.fetchedAt) >= 180000) render();
    if (TOKENS.some((t) => (!t.stale && Date.now() - t.at > 240000) || (t.eval.status === "pass" && t.until <= Date.now())) ||
        Object.values(feed?.views || {}).flat().some((v) => v.until <= Date.now() && v.until > Date.now() - 2000)) project();
  }, 1000);
  window.addEventListener("offline", () => { failed = true; coin = null; tokenDue = 0; project(); });
  window.addEventListener("online", () => { refresh(); schedule(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { project(); refresh(); schedule(); } else clearTimeout(timer); });
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
})();
