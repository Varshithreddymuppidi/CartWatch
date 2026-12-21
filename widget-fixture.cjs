const c=require('@sparticuz/chromium'),{chromium}=require('playwright-core'),a=require('node:assert/strict');
(async()=>{
 const {paintWidget}=await import('./extension/shopping-widget.mjs');
 const b=await chromium.launch({executablePath:await c.executablePath(),args:['--disable-gpu',...c.args]});
 try{
 const p=await b.newPage({viewport:{width:960,height:640},deviceScaleFactor:1});
 await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><html><head><meta charset="utf-8"><title>Fictional storefront</title></head><body style="font-family:system-ui;padding:40px;background:#fbfaf6;color:#1b2b23"><h1>Sample shopping page</h1><p>Fictional store fixture · No merchant page or real offer</p><div style="display:flex;gap:24px"><div style="width:300px;height:360px;border-radius:22px;background:#d4dfcd;display:grid;place-items:center;font-size:80px">👕</div><div><h2>Cotton polo</h2><p>Product preview</p><strong>₹899 · sample price</strong></div></div></body></html>'}));
 await p.addInitScript(()=>{window.chrome??={};window.clicked=0;window.callbacks=[];Object.assign(chrome,{runtime:{sendMessage:async()=>{window.clicked++;return {ok:true}}},storage:{onChanged:{addListener:f=>callbacks.push(f),removeListener:f=>{window.callbacks=callbacks.filter(x=>x!==f)}}}})});
 await p.goto('https://www.myntra.com/tshirts/simon+carter+london/simon-carter-london-men-solid-maroon-polo-t-shirt/44302545/buy');
 a.equal(await p.evaluate(paintWidget,true),'visible');a.equal(await p.evaluate(paintWidget,true),'visible');
 a.equal(await p.locator('#cartwatch-shopping-widget').count(),1);
 const box=await p.locator('#cartwatch-shopping-widget').boundingBox();a.ok(box.x>770&&Math.abs(box.y+box.height/2-640*.46)<2);
 await p.screenshot({path:'widget.png'});
 await p.evaluate(()=>callbacks.forEach(cb=>cb({widgetEnabled:{newValue:false}},'local')));
 a.equal(await p.locator('#cartwatch-shopping-widget').count(),0);
 await p.goto('https://www.myntra.com/handbags/test+brand/shoulder-bag/12345678/buy');
 a.equal(await p.evaluate(paintWidget,true),'visible');
 await p.evaluate(()=>{document.getElementById('cartwatch-shopping-widget').style.setProperty('display','none','important')});
 a.equal(await p.evaluate(paintWidget,true),'blocked');
 for(const path of ['bag','checkout','billing','payments','profile','orders']){
   await p.goto('https://www.myntra.com/'+path);a.equal(await p.evaluate(paintWidget,true),'hidden');
 }
 await p.goto('https://www.myntra.com/orders');a.equal(await p.evaluate(paintWidget,true),'hidden');
 a.equal(await p.locator('#cartwatch-shopping-widget').count(),0);
 console.log('Widget fixture passed (synthetic page, mocked Chrome APIs).');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1)});
