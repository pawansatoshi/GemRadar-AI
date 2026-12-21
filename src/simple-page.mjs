export const page=`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>GemRadar · Markets</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#0a0d11;color:#f1f4f8;font:14px system-ui;font-variant-numeric:tabular-nums;color-scheme:dark}
:root{--mint:#52e3ba;--muted:#a3afbf;--line:#27303a}
main{max-width:1280px;margin:auto;padding:18px 3vw 40px}
header,.line,.tabs,.ranges,nav{display:flex;align-items:center;justify-content:space-between;gap:8px}
header{padding-bottom:17px;border-bottom:1px solid var(--line);margin-bottom:22px}
.brand{white-space:nowrap;font-size:20px;letter-spacing:-.8px}.brand i{display:inline-block;border:4px double var(--mint);width:17px;height:17px;transform:rotate(45deg);margin:0 9px 0 4px}
em{font-style:normal;color:var(--mint)}small,p,summary{color:var(--muted);font-size:12px}
h1{font-size:28px;margin:0;letter-spacing:-1px}p{margin:6px 0 16px}
input,select,button,a{font:inherit;min-width:0;border:1px solid var(--line);border-radius:10px;padding:11px;background:#151b22;color:inherit}
button,a,select,summary{cursor:pointer}a{text-decoration:none;color:var(--mint)}
button:hover,a:hover{background:#222f38}
input{flex:1}select{max-width:45%}button[aria-pressed=true]{color:var(--mint);background:#16362f}
.tabs,.ranges,nav{justify-content:flex-start;flex-wrap:wrap}.tabs{margin:14px 0}.tabs button{flex:1;font-weight:600;padding:10px 3px;font-size:13px}
.grid{display:grid;grid-template-columns:minmax(355px,42%) minmax(0,1fr);align-items:start;gap:20px}
section{background:#10151c;border-radius:16px;border:1px solid var(--line);overflow:hidden}
#detail{padding:20px;grid-column:2;grid-row:1;position:sticky;top:12px}
#market{grid-column:1;grid-row:1;min-width:0}
#price{font-size:clamp(21px,3vw,34px);letter-spacing:-.8px;font-weight:600;overflow-wrap:anywhere}
#asset{overflow-wrap:anywhere;font-size:17px}#age{white-space:nowrap}
canvas{width:100%;height:235px;display:block;touch-action:pan-y;margin:10px 0}
#address{overflow-wrap:anywhere;user-select:all;display:block;margin-top:10px;font:12px monospace}
#list button,.columns{display:grid;width:100%;grid-template-columns:1.1fr 1.15fr .85fr;align-items:center;text-align:right;gap:5px}
#list button{border-radius:0;border:none;border-top:1px solid var(--line);background:transparent;min-height:62px;padding:10px 12px}
#list button:hover,#list button[aria-pressed=true]{background:#16272b;box-shadow:inset 3px 0 var(--mint)}
#list span{overflow-wrap:anywhere;font-weight:550}#list span:first-child,.columns span:first-child{text-align:left}
.columns{padding:11px 12px;font-size:12px;color:var(--muted)}
small{display:block;font-weight:400}#list small{margin-top:3px}
.up{color:var(--mint)}.down{color:#ff8192}
.ranges button,nav a,#save{font-size:13px;padding:8px 12px}
.ranges{margin:15px 0 4px}#save{margin-left:auto}
#evidence{padding-top:16px;border-top:1px solid var(--line);margin-top:16px}
#social{margin-top:12px}#empty{padding:24px 12px;color:var(--muted)}
details{margin:15px 0}#status{max-width:60%;text-align:right}#hint{line-height:1.5}
@media(max-width:760px){main{padding:14px 12px 32px}.grid{display:flex;flex-direction:column;gap:12px}
#market{display:contents}#market>section{width:100%;order:3}#market>.line,.tabs{width:100%;margin:0}#detail{width:100%;position:static;order:2}#detail{padding:14px}canvas{height:158px}
header{margin-bottom:12px;padding-bottom:12px}h1{font-size:23px}#status{font-size:11px;max-width:49%}.brand{font-size:17px}
.tabs{margin:10px 0}#list button{font-size:13px}.ranges button,#save{padding:8px 10px}}
</style>
<main><header><b class="brand"><i></i>GemRadar <em>AI</em></b><small id="status" role="status">Checking feed…</small></header>
<div class="line"><h1>Markets</h1><small id="badge">Bitget · Trial</small></div>
<p id="hint">Market observations only. Ownership and sellability are unverified.</p>
<div class="grid">
<div id="market"><div class="line"><input id="query" type="search" placeholder="Search token or address" aria-label="Token or address"><select id="chain" aria-label="Network"><option value="">All networks</option></select></div>
<div class="tabs"><button id="all">All markets</button><button id="movers">Top 10 movers</button><button id="saved">★ Saved</button></div>
<section><div class="columns"><span>Asset</span><span>Price · USD</span><span>10 min</span></div><div id="list"></div></section></div>
<section id="detail" hidden><div class="line"><b id="asset"></b><small id="age"></small></div>
<div id="price"></div><div class="ranges"><button data-range="15">15m</button><button data-range="60">1h</button><button data-range="120">2h</button><button id="save">☆ Save</button></div>
<canvas id="plot" aria-label="Observed USD prices over time"></canvas>
<div class="line"><small id="start"></small><small id="point"></small></div>
<small id="evidence"></small><small id="address"></small><nav id="social"></nav><small id="notice"></small></section>
</div>
<details><summary>How are movers selected?</summary><p>Up to ten largest positive price changes over approximately ten minutes, using samples 9–11 minutes apart on the same network and contract. Stale data and recorded audit warnings are excluded. This is a price leaderboard. A verified Top 10 also needs ownership, sellability and other evidence.</p></details>
<small id="foot">Read-only · Local time · Missing observations leave gaps. Social links are unverified.</small>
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
function render(){
 let rows=data.rows.filter(r=>r.points.length&&(!net.value||r.chain===net.value)&&((r.symbol||'')+' '+r.contract).toLowerCase().includes(search.value.trim().toLowerCase()));
 if(tab==='saved')rows=rows.filter(r=>saved.has(id(r)));
 if(tab==='movers')rows=rows.filter(r=>r.risk!=='flagged'&&change(r)>0).sort((a,b)=>change(b)-change(a)).slice(0,10);
 for(const t of ['all','movers','saved'])el(t).setAttribute('aria-pressed',String(tab===t));
 const current=rows.find(r=>id(r)===chosen)||rows[0],list=el('list');
 el('status').textContent=(archived?'Archive · ':offline?'Offline · ':data.status==='paused'?'Paused · ':data.status==='degraded'?'Limited · ':'')+(data.checked?'Checked '+time(data.checked)+' · '+rows.length+' tokens':'Waiting for data');
 list.replaceChildren();el('detail').hidden=!current;
 if(!current){
   const msg=document.createElement('div');msg.id='empty';
   msg.textContent=tab==='saved'?'Use ☆ Save on a token to track it here.':tab==='movers'?'No fresh positive moves with comparable samples yet.':data.rows.length?'No matching tokens.':'No price observations available yet.';
   list.append(msg);return;
 }
 chosen=id(current);
 points=current.points.filter(p=>p[0]>=current.points.at(-1)[0]-range*60000);
 const label=r=>r.symbol||r.contract.slice(0,8)+'…';
 el('asset').textContent=label(current)+' · '+names[current.chain];
 el('age').textContent=stale(current)?'Stale':archived?'Archived':'Updated '+time(points.at(-1)[0]);
 el('price').textContent=usd(points.at(-1)[1]);el('address').textContent=current.contract;
 el('evidence').textContent='Holders '+(current.holders??'unknown')+' · '+(current.risk==='flagged'?'Risk flagged':'Verification incomplete');
 el('social').replaceChildren();
 for(const [name,url] of Object.entries(current.links||{})){
   if(!/^https:\\/\\//i.test(url))continue;
   const a=document.createElement('a');a.textContent=name+' ↗';a.href=url;a.rel='noopener noreferrer nofollow';a.target='_blank';el('social').append(a);
 }
 el('notice').textContent=el('social').childElementCount?'Unverified external links':'No social links reported';
 el('save').textContent=saved.has(chosen)?'★ Saved':'☆ Save';
 for(const b of document.querySelectorAll('[data-range]'))b.setAttribute('aria-pressed',String(+b.dataset.range===range));
 draw();
 for(const r of rows){
  const btn=document.createElement('button');btn.setAttribute('aria-pressed',String(id(r)===chosen));
  const cell=(a,b,cls='')=>{const s=document.createElement('span'),sub=document.createElement('small');s.textContent=a;sub.textContent=b;s.className=cls;s.append(sub);btn.append(s)};
  const pct=change(r);
  cell(label(r),names[r.chain]+' · …'+r.contract.slice(-4));
  cell(usd(r.points.at(-1)[1]),stale(r)?'Stale':r.risk==='flagged'?'Risk flagged':'');
  cell(pct===null?'—':(pct>0?'+':'')+pct.toFixed(2)+'%','',pct>0?'up':pct<0?'down':'');
  btn.onclick=()=>{chosen=id(r);render();el('detail').scrollIntoView({block:'nearest'})};list.append(btn);
 }
}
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
