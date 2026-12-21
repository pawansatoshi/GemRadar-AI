export const page=`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>GemRadar · Markets</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f4f6fa;color:#12263d;font:15px system-ui;font-variant-numeric:tabular-nums}
main{max-width:850px;margin:auto;padding:20px 16px 44px}header,.line,button{display:flex;align-items:center;justify-content:space-between;gap:10px}
header{margin-bottom:26px}b{font-size:19px}em{font-style:normal;color:#067364}small,p,summary{color:#53657b;font-size:13px}
h1{font-size:30px;margin:0 0 5px;letter-spacing:-1px}p{margin:6px 0 16px}
input,select,button{font:inherit;min-width:0;border:1px solid #dae1eb;border-radius:13px;padding:12px;background:white;color:inherit}
input{flex:1}select{max-width:48%}section{background:white;margin:14px 0;border-radius:20px;border:1px solid #e1e7ee;overflow:hidden}
#detail{padding:18px;background:#10283c;color:white}#detail small,#detail p{color:#bdd1e3}#price{font-size:27px;margin-top:5px}
canvas{width:100%;height:160px;display:block;touch-action:pan-y}#address{overflow-wrap:anywhere;user-select:all;display:block;margin-top:10px}
button{border:0;border-bottom:1px solid #e5eaf0;width:100%;cursor:pointer;text-align:left;border-radius:0;padding:14px}
button[aria-pressed=true]{background:#e3f6ef;box-shadow:inset 4px 0 #00856d}button span{overflow-wrap:anywhere}button span:last-child{text-align:right}
small{display:block;margin-top:3px}summary{cursor:pointer;padding:10px 0}#empty{padding:20px}#asset{overflow-wrap:anywhere}
</style>
<main><header><b>◈ GemRadar <em>AI</em></b><small>Bitget · Trial</small></header>
<h1>Markets</h1><p id="status" role="status">Checking feed…</p>
<div class="line"><input id="query" type="search" placeholder="Token or address" aria-label="Token or address"><select id="chain" aria-label="Network"><option value="">All networks</option></select></div>
<section id="detail" hidden><div class="line"><b id="asset"></b><small id="age"></small></div>
<div id="price"></div><canvas id="plot" aria-label="Observed USD prices over time"></canvas>
<div class="line"><small id="start"></small><small id="point"></small></div>
<small id="evidence"></small><small id="address"></small></section>
<section id="list"></section>
<details><summary>Why are these tokens unranked?</summary><p>These are market observations. Top 10 needs independent evidence of ownership, sellability and other safety checks. A price or an audit alone cannot qualify a token.</p></details>
<small>Read-only · Prices sampled about every 2 min when available. Times are local. Gaps mean missing observations.</small>
</main>
<script>
const el=id=>document.getElementById(id), chart=el('plot'),net=el('chain'),search=el('query');
const usd=n=>n>0?'$'+n.toLocaleString('en-US',{maximumSignificantDigits:6}):'Unavailable';
const time=t=>new Date(t).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',second:'2-digit'});
const id=r=>r.chain+':'+r.contract;
let data={rows:[]},names={},chosen='',points=[],offline=false;
function draw(cursor){
 const w=chart.clientWidth,h=160,scale=devicePixelRatio||1;
 chart.width=w*scale;chart.height=h*scale;
 const ctx=chart.getContext('2d');ctx.scale(scale,scale);
 if(!points.length)return;
 const values=points.map(p=>p[1]),lo=Math.min(...values),hi=Math.max(...values);
 const first=points[0][0],last=points.at(-1)[0];
 const x=t=>last===first?w/2:6+(w-12)*(t-first)/(last-first);
 const y=v=>hi===lo?h/2:28+105*(hi-v)/(hi-lo);
 ctx.font='12px system-ui';ctx.fillStyle='#b5ccd9';ctx.fillText(usd(hi),4,15);
 if(lo!==hi)ctx.fillText(usd(lo),4,154);
 ctx.strokeStyle=ctx.fillStyle='#50e5bc';ctx.lineWidth=2;
 let selected=points.at(-1);
 points.forEach(([t,v],i)=>{
   const prev=points[i-1];
   if(prev&&t-prev[0]<180000){ctx.beginPath();ctx.moveTo(x(prev[0]),y(prev[1]));ctx.lineTo(x(t),y(v));ctx.stroke()}
   ctx.beginPath();ctx.arc(x(t),y(v),2.5,0,2*Math.PI);ctx.fill();
   if(Math.abs(x(t)-cursor)<Math.abs(x(selected[0])-cursor))selected=points[i];
 });
 ctx.strokeStyle='white';ctx.beginPath();ctx.arc(x(selected[0]),y(selected[1]),5,0,2*Math.PI);ctx.stroke();
 el('start').textContent=points.length===1?'First sample':time(first);
 el('point').textContent=time(selected[0])+' · '+usd(selected[1]);
}
function render(){
 const rows=data.rows.filter(r=>r.points.length&&(!net.value||r.chain===net.value)&&((r.symbol||'')+' '+r.contract).toLowerCase().includes(search.value.trim().toLowerCase()));
 const current=rows.find(r=>id(r)===chosen)||rows[0], list=el('list');
 el('status').textContent=(offline?'Offline · ':data.status==='degraded'?'Limited coverage · ':'')+(data.checked?'Last check '+time(data.checked)+' · '+rows.length+' tokens':'Waiting for Bitget observations');
 list.replaceChildren();el('detail').hidden=!current;
 if(!current){const msg=document.createElement('div');msg.id='empty';msg.textContent=data.rows.length?'No matching tokens.':'No price observations available yet.';list.append(msg);return}
 chosen=id(current);points=current.points;
 const label=r=>r.symbol||r.contract.slice(0,8)+'…';
 const stale=r=>offline||r.stale||Date.now()-r.points.at(-1)[0]>240000;
 el('asset').textContent=label(current)+' · '+names[current.chain];
 el('age').textContent=stale(current)?'Stale':'Recent';
 el('price').textContent=usd(points.at(-1)[1]);el('address').textContent=current.contract;
 el('evidence').textContent='Holders '+(current.holders??'unknown')+' · Verification '+current.risk;
 draw();
 for(const r of rows){
  const btn=document.createElement('button');btn.setAttribute('aria-pressed',String(r===current));
  const cell=(a,b)=>{const s=document.createElement('span'),sub=document.createElement('small');s.textContent=a;sub.textContent=b;s.append(sub);btn.append(s)};
  cell(label(r),names[r.chain]+' · …'+r.contract.slice(-5));
  cell(usd(r.points.at(-1)[1]),(stale(r)?'Stale · ':'')+r.risk);
  btn.onclick=()=>{chosen=id(r);render();el('detail').scrollIntoView({block:'nearest'})};list.append(btn);
 }
}
async function refresh(){
 try{
  const res=await fetch('/api/markets',{signal:AbortSignal.timeout(10000)});
  if(!res.ok)throw Error();
  const next=await res.json();
  if(!next.networks||!Array.isArray(next.rows))throw Error();
  if(net.options.length===1)for(const n of next.networks){names[n.chain]=n.name;net.add(new Option(n.name,n.chain))}
  data=next;offline=false;
 }catch{offline=true}
 render();
}
net.onchange=search.oninput=render;
chart.onpointermove=e=>draw(e.clientX-chart.getBoundingClientRect().left);
window.onresize=()=>draw();refresh();setInterval(()=>{if(!document.hidden)refresh()},30000);
</script></html>`;
