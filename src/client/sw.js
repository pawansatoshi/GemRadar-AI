// Offline fallback is self-contained. Never intercept API requests or cache account data.
self.addEventListener("fetch",event=>{
  const req=event.request,url=new URL(req.url);
  if(req.method!=="GET"||req.mode!=="navigate"||url.origin!==self.location.origin||
     url.pathname!=="/"||url.search)return;
  event.respondWith(fetch(req).catch(()=>new Response(`<!doctype html><html lang="en">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta charset="utf-8"><title>GemRadar AI · Offline</title>
<style>body{background:#0a0b0e;color:#fff;font:18px/1.5 system-ui;max-width:34rem;margin:15vh auto;padding:24px}a{color:#75edcb}</style>
<h1>GemRadar AI</h1><p>Offline · Live rankings are hidden.</p>
<p id="last"></p><a href="/">Try again</a>
<script>try{const last=JSON.parse(localStorage.getItem("gemradar-coverage"));
if(last&&Number.isSafeInteger(last.total)&&Number.isFinite(last.at))
document.getElementById("last").textContent="Outdated coverage · "+last.total+" tokens evaluated on "+new Date(last.at).toLocaleString();
}catch{}</script></html>`,{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"}})));
});
