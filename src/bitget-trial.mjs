import {collect,snapshot} from './bitget-scanner.mjs';
import {page} from './simple-page.mjs';

export class Scanner {
  constructor(ctx,env){this.storage=ctx.storage;this.env=env;}
  async fetch(req){
    const state=await this.storage.get('market')||{};
    if(req.method==='POST'){
      if(!this.busy)this.busy=collect(state,this.env).then(next=>next!==state?this.storage.put('market',next):null).finally(()=>{this.busy=null;});
      await this.busy;
      return new Response(null,{status:204});
    }
    return Response.json(snapshot(state),{headers:{'Cache-Control':'public, max-age=15'}});
  }
}
const scanner=env=>env.SCANNER.get(env.SCANNER.idFromName('market'));
export default {
  async scheduled(event,env){
    if(env.BITGET_ONLY==='true'&&!env.PREVIEW_MODE)
      await scanner(env).fetch('https://internal/tick',{method:'POST'});
  },
  fetch(req,env){
    if(req.method!=='GET')return new Response(null,{status:405});
    const path=new URL(req.url).pathname;
    if(path==='/api/markets')return scanner(env).fetch('https://internal/read');
    if(path!=='/')return new Response(null,{status:404});
    return new Response(page,{headers:{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; connect-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'"}});
  }
};
