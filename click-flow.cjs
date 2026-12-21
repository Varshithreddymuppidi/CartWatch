// Isolated renderer test. Store origins are intercepted, extension APIs simulated.
const {chromium}=require('playwright-core'), c=require('@sparticuz/chromium'),assert=require('node:assert/strict'),path=require('path');
(async()=>{
 const b=await chromium.launch({executablePath:await c.executablePath(),args:['--disable-gpu',...c.args]});
 try{
 const ctx=await b.newContext({viewport:{width:1000,height:680},deviceScaleFactor:1.5});
 const base='https://cartwatch.test/popup.html',link='https://www.myntra.com/handbags/fixture+brand/shopping-bag/12345678/buy';
 await ctx.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.hostname==='cartwatch.test')return r.fulfill({path:path.join(__dirname,'extension',u.pathname),contentType:u.pathname.endsWith('mjs')?'application/javascript':undefined});
   return r.fulfill({contentType:'text/html',body:'<meta charset=utf-8><body style="background:#f9f7eb;color:#102e28;padding:50px;font:18px system-ui"><h1>Retailer fixture</h1><p>Synthetic product page · No live offer</p></body>'});
 });
 await ctx.addInitScript(({base,link})=>{
   const now=Date.now();
   const local={get:async()=>({widgetEnabled:true,eventPlans:['Diwali'],cartwatchSavedV1:[{id:'12345678|olive',url:link,title:'Canvas tote · Fixture',variant:'Olive',plan:'Diwali',target:150000,first:200000,checked:now,observations:[{price:200000,time:now-86400000,source:'manual'},{price:140000,time:now,source:'manual'}]}]}),set:async()=>{}};
   const event=()=>{const callbacks=[];return {addListener:f=>callbacks.push(f),removeListener:()=>{},emit:(...args)=>callbacks.forEach(f=>f(...args))}};
   let session={launchDeals:Date.now()};const runtime={onMessage:event(),onStartup:event(),getURL:s=>'https://cartwatch.test/'+s,sendMessage:async msg=>{
     await import('https://cartwatch.test/worker.mjs');
     const sender=location.hostname==='cartwatch.test'?{url:location.search==="?testTrack"?base:location.href}:{url:link,frameId:0,tab:{url:link,id:1,active:true,windowId:2}};
     return new Promise(resolve=>runtime.onMessage.emit(msg,sender,resolve));
   }};
   window.chrome??={};Object.assign(window.chrome,{storage:{local,session:{set:async data=>{session=data},get:async()=>location.search==="?testTrack"?{launchDeals:{track:Date.now(),tab:1}}:session,remove:async()=>{}},onChanged:event()},runtime,
     action:{openPopup:async()=>window.open(base+(session.launchDeals?.track?'?testTrack':''),'_blank')},scripting:{executeScript:async()=>[{result:{url:link,title:"Fixture polo",size:"L",price:"₹704"}}]},tabs:{query:async()=>[{id:1,url:link}],onUpdated:event()},permissions:{onRemoved:event(),contains:async x=>!!x.origins}});
 },{base,link});
 const p=await ctx.newPage();await p.goto(link);
 const {paintWidget}=await import('./extension/shopping-widget.mjs');
 assert.equal(await p.evaluate(paintWidget,true),'visible');
 const box=await p.locator('#cartwatch-shopping-widget').boundingBox();
 await p.screenshot({path:'shopping-button.png'});
 const newPage=async fn=>{const [tab]=await Promise.all([ctx.waitForEvent('page',{timeout:5000}),fn()]);await tab.waitForLoadState();tab.setDefaultTimeout(5000);return tab;};
 await p.mouse.click(box.x+23,box.y+23);
 await p.keyboard.press('Tab');
 const review=await newPage(()=>p.keyboard.press('Enter'));
 await review.waitForSelector('#price:visible');await review.waitForFunction(()=>document.getElementById('price').value==='704',null,{timeout:4000});
 assert.equal(await review.inputValue('#variant'),'L');await review.close();
 const popup=await newPage(()=>p.mouse.click(box.x+box.width/2,box.y+76));
 await popup.setViewportSize({width:420,height:600});await popup.waitForSelector('.view-deal');
 assert.equal(await popup.locator('#tab-interests').getAttribute('aria-pressed'),'true');
 const hit=await popup.locator('.view-deal').boundingBox();assert.ok(hit.y+hit.height<600);
 await popup.screenshot({path:'deals-popup.png',fullPage:true});
 const retailer=await newPage(()=>popup.locator('.view-deal').click());
 assert.equal(retailer.url(),link);await retailer.close();
 const dashboard=await newPage(()=>popup.locator('#dashboard').click());
 assert.equal(dashboard.url(),base+'?dashboard=1');await dashboard.waitForSelector('html.dashboard .view-deal');
 await dashboard.screenshot({path:'dashboard.png',fullPage:true});
 assert.equal((await newPage(()=>dashboard.locator('.view-deal').click())).url(),link);
 console.log('Track review and trusted click on widget → Deals → new retailer tab, plus full dashboard → new retailer tab passed. Mock browser APIs and local routes.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1)});
