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
    return Response.json(snapshot(state),{headers:{'Cache-Control':'public, max-age=15, s-maxage=30'}});
  }
}
const scanner=env=>env.SCANNER.get(env.SCANNER.idFromName('market'));
export default {
  async scheduled(event,env){
    if(env.BITGET_ONLY==='true'&&!env.PREVIEW_MODE)
      await scanner(env).fetch('https://internal/tick',{method:'POST'});
  },
  async fetch(req,env,ctx){
    if(req.method!=='GET')return new Response(null,{status:405});
    const path=new URL(req.url).pathname;
    if(path==='/api/markets'){
      const cache=globalThis.caches?.default;
      const cacheKey=new Request(new URL(path,req.url));
      const cached=await cache?.match(cacheKey);
      if(cached)return cached;
      const response=await scanner(env).fetch('https://internal/read');
      if(cache&&response.ok)ctx.waitUntil(cache.put(cacheKey,response.clone()));
      return response;
    }
    if(path!=='/')return new Response(null,{status:404});
    return new Response(page,{headers:{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; connect-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'"}});
  }
};
