// Local-only scenarios. No external requests, secrets or real delivery.
import {chromium,firefox,webkit} from 'playwright';
import {strict as assert} from 'node:assert';
import {resolve} from 'node:path';
import {networks} from '../src/bitget-scanner.mjs';
import {marketFeed} from '../src/markets.mjs';
const engine=process.env.BROWSER||'chromium';
const browser=await ({chromium,firefox,webkit})[engine].launch(engine==='chromium'&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
try{
  for(const width of [360,390,768,1024,1440]){
    const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const now=Date.now(),mint='A'.repeat(44);
    const item={network:'solana',name:'Test <img onerror=alert(1)>',mint,symbol:'TEST',key:'solana:'+mint,
      autonomousQualified:true,publicExpiresAt:now+120000,qualified:true,decision:{state:'eligible',expires:now+120000},
      alpha:{market:{price:1,at:new Date(now).toISOString(),venue:'v',change5m:3}}};
    const baseRows=Array.from({length:20},(_,i)=>({chain:'base',contract:'example'+i,points:[[now,1+i]],symbol:'BASE'+i,name:'Base token '+i,links:{},security:{}}));
    const rejected={chain:'sol',contract:'REJECT1111111111111111111111111111111111',symbol:'BAD',name:'Rejected token',points:[[now,1]],links:{},security:{}};
    const feed=marketFeed({at:new Date(now).toISOString(),allCandidates:[item],publicTop10:[item],views:{all:{gems:[item],momentum:[item]}}},
      {rows:[...baseRows,rejected],flagged:{['sol:'+rejected.contract]:now}},
      {[item.key]:{sampleHistory:[{venue:'v',price:0.5,at:new Date(now-60000).toISOString()}]}});
    feed.announcements=[{title:'Official notice',body:'Text only',publishedAt:now}];
    let launched=false;
    const requests=[];
    await page.route('**/*',route=>{
      const u=new URL(route.request().url());
      if(u.hostname!=='localhost')return route.abort();
      if(u.pathname.startsWith('/api/'))requests.push(u.pathname);
      if(u.pathname==='/api/candles')return route.fulfill({json:{ok:true,at:new Date(now).toISOString(),candles:
        Array.from({length:20},(_,i)=>({t:now-(20-i)*900000,o:1,h:2,l:1,c:2,v:i}))}});
      if(u.pathname==='/api/markets')return route.fulfill({json:feed});
      if(u.pathname==='/api/token')return route.fulfill({json:launched?
        {verified:true,launched:true,buyEnabled:true,identity:{network:'Solana',mintAddress:mint},market:{priceUsd:1,liquidityUsd:100,fetchedAt:new Date(now).toISOString()}}:
        {statusLabel:'Not launched',verified:false}});
      return route.fulfill({path:resolve('dist',u.pathname==='/'?'index.html':u.pathname.slice(1))});
    });
    await page.goto('http://localhost/');
    await page.locator('.trow').first().waitFor();
    assert.equal(await page.locator('#network option').count(),networks.length+1);
    assert.equal(await page.locator('#main img').count(),0);
    assert.equal(await page.locator('.lower-section .compact-row').count(),18,'lower-priority list is paginated');
    assert.match(await page.locator('.lower-section .compact-row').first().innerText(),/BASE/i);
    await page.locator('[data-more-compact]').click();
    assert.equal(await page.locator('.lower-section .compact-row').count(),20,'compact list loads remaining rows');
    assert.equal(await page.locator('.risk-archive').count(),1,'rejected tokens live in a separate archive');
    assert.equal(await page.locator('.risk-archive[open]').count(),0,'risk archive starts collapsed');
    await page.locator('.risk-archive summary').click();
    assert.equal(await page.locator('.archive-list .compact-row').count(),1);
    assert.match(await page.locator('.archive-list').textContent(),/Provider reported material risk/i);
    await page.selectOption('#network','base');
    assert.equal(await page.locator('.trow').count(),0);
    assert.equal(await page.locator('.lower-section .compact-row').count(),20);
    await page.selectOption('#network','all');
    await page.fill('#q',mint);
    await page.locator('.trow').last().waitFor();
    await page.waitForFunction(()=>document.querySelectorAll('.trow').length===1);
    await page.locator('.fav').click();
    for(const route of ['saved','token/sol:'+mint,'research','movers','alerts','gradar','methodology','explore']){
      await page.goto('http://localhost/#/'+route);
      await page.waitForFunction(name=>document.title.toLowerCase().startsWith(name),route.startsWith('token')?'test':route);
      if(route==='saved')assert.equal(await page.locator('.trow').count(),1);
      if(route.startsWith('token')){
        await page.locator('svg.kline').waitFor();
        assert.equal(await page.locator('[data-candle-i]').count(),20);
        await page.locator('[data-zoom="in"]').click();
        assert.ok(await page.locator('[data-candle-i]').count()<20);
        await page.locator('svg.kline').hover();
        assert.equal(await page.locator('#xh-v[hidden]').count(),0);
        assert.equal(await page.locator('[data-tf]').count(),7);
        assert.equal(await page.locator('[data-tf="7d"]').count(),1);
        const sevenDay=page.waitForRequest(r=>r.url().includes('/api/candles')&&r.url().includes('period=7d'));
        await page.locator('[data-tf="7d"]').click();
        await sevenDay;
        await page.locator('svg.kline').waitFor();
        await page.locator('[data-chart-view]').click();
        await page.locator('.chart-table').waitFor();
        assert.equal(await page.locator('.chart-table tbody tr').count(),20);
        await page.locator('[data-chart-view]').click();
        await page.locator('svg.kline').waitFor();
        await page.locator('[data-chart-full]').click();
        await page.locator('.chart-panel.fullscreen').waitFor();
        await page.keyboard.press('Escape');
        assert.equal(await page.locator('.chart-panel.fullscreen').count(),0);
      }
      if(route==='research'){
        for(const k of ['gems','momentum','top']){
          await page.locator('[data-research="'+k+'"]').click();
          assert.equal(await page.locator('.rcard').count(),1);
        }
      }
      if(route==='gradar')assert.equal(await page.locator('button:disabled').count(),1);
      if(route==='movers')assert.equal(await page.locator('.trow').count(),1);
      if(route==='alerts')await page.getByText('Official notice').waitFor();
      if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))console.log(await page.evaluate(()=>[...document.querySelectorAll("body *")].filter(el=>el.getBoundingClientRect().right>innerWidth).slice(0,8).map(el=>[el.tagName,el.className,el.getBoundingClientRect().right])));
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),route+' overflow '+width);
    }
    assert.deepEqual(requests.sort(),['/api/candles','/api/candles','/api/markets','/api/token']);
    assert.equal(await page.locator('footer a[download]').count(),1);
    assert.equal(await page.locator('a[href*="owner"],script[src*="wallet"]').count(),0);
    launched=true;
    await page.goto('http://localhost/#/gradar');
    await page.reload();
    await page.locator('a[href="https://pump.fun/coin/'+mint+'"]').waitFor();
    await page.evaluate(()=>window.dispatchEvent(new Event('offline')));
    assert.equal(await page.locator('a[href^="https://pump.fun/"]').count(),0);
    assert.deepEqual(errors,[]);
    console.log('Product PASS',engine,width);
    await page.close();
  }
}finally{await browser.close();}
