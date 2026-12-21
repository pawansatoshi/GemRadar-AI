"use strict";
const login=document.querySelector("#login"), workspace=document.querySelector("#workspace"),statusLine=document.querySelector("#status");
let session, draft;
function lock(){
  draft=session=null;
  workspace.replaceChildren();
  login.hidden=false;
  document.querySelector("h1").textContent="Owner sign-in";
}
async function request(action,body){
  const headers={"Content-Type":"application/json","X-Requested-With":"GemRadar-Admin"};
  if(session)headers.Authorization="Bearer "+session;
  const response=await fetch("/api/admin/"+action,{method:body?"POST":"GET",body:JSON.stringify(body),headers,cache:"no-store",redirect:"error"});
  if(response.status===401||response.status===403)lock();
  const result=await response.json();
  if(!response.ok||!result.ok)throw Error(result.error||"Request failed");
  return result;
}
function run(fn){
  return async e=>{
    e.preventDefault();
    const button=e.currentTarget.querySelector("button")||e.currentTarget;
    button.disabled=true;
    try{await fn();}catch(err){statusLine.textContent=err.message;}finally{button.disabled=false;}
  };
}
login.onsubmit=run(async()=>{
  const token=login.elements.token.value;
  login.reset();
  session=(await request("session",{token})).token;
  if(!session)throw Error("Authentication required");
  login.hidden=true;
  document.querySelector("h1").textContent="Owner announcements";
  statusLine.textContent="";
  workspace.innerHTML=`<form><label>Title <input name="title" required></label><p><label>Message <textarea name="body" required rows="6"></textarea></label></p><button class="btn">Create preview</button></form>
    <pre></pre><button class="btn" id="publish" disabled>Publish to website and opted-in Telegram subscribers</button>
    <button class="btn" id="budget">Check usage</button><button class="btn" id="logout">Sign out</button>`;
  const form=workspace.querySelector("form"),publish=workspace.querySelector("#publish");
  form.oninput=()=>{draft=null;publish.disabled=true;};
  form.onsubmit=run(async()=>{
    const r=await request("announcements/draft",{title:form.elements.title.value,body:form.elements.body.value,language:"all",audience:"all"});
    draft=r.announcement.id;
    workspace.querySelector("pre").textContent=r.announcement.title+"\n"+r.announcement.body;
    publish.disabled=false;
  });
  publish.onclick=run(async()=>{
    if(!draft||!confirm("Publish this preview to the website and queue delivery to all opted-in subscribers?"))return;
    await request("announcements/confirm",{id:draft});
    draft=null;
    statusLine.textContent="Published. Telegram delivery queued.";
    workspace.querySelector("pre").textContent="";
    form.reset();
  });
  workspace.querySelector("#budget").onclick=run(async()=>{
    const b=(await request("announcements")).bitgetBudget;
    statusLine.textContent="Provisional Bitget daily usage including lost reservations · "+b.charged+" / "+b.limit;
  });
  workspace.querySelector("#logout").onclick=run(async()=>{
    try{await request("logout",{});}finally{lock();statusLine.textContent="Signed out.";}
  });
});
window.addEventListener("pagehide",lock);
