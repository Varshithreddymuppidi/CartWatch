const c=require('@sparticuz/chromium'),{chromium}=require('playwright-core'),a=require('node:assert/strict');
const dir=require('path').resolve(__dirname,'extension');
(async()=>{
const b=await chromium.launch({executablePath:await c.executablePath(),args:['--disable-gpu',...c.args]});
const p=await b.newPage({viewport:{width:420,height:600},deviceScaleFactor:2});p.setDefaultTimeout(9000);
p.on('pageerror',e=>{console.error(e);process.exit(1)});
await p.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!=='https://cartwatch.test')return r.abort();return r.fulfill({path:dir+u.pathname,contentType:u.pathname.endsWith('mjs')?'application/javascript':undefined})});
await p.addInitScript(()=>{
 const local={get:async()=>JSON.parse(localStorage.data||'{}'),set:async f=>localStorage.data=JSON.stringify({...await local.get(),...f})};
 const event=()=>{const callbacks=[];return {addListener:f=>callbacks.push(f),emit:(...args)=>callbacks.forEach(f=>f(...args))}};
 const runtime={onMessage:event(),onStartup:event(),getURL:s=>location.origin+'/'+s,sendMessage:async msg=>{await import('/worker.mjs');return new Promise(resolve=>runtime.onMessage.emit(msg,{url:location.href},resolve))}};
 window.chrome??={};Object.assign(window.chrome,{storage:{local},runtime,tabs:{onUpdated:event()},permissions:{onRemoved:event(),contains:async x=>!!x.origins&&localStorage.allowed==='yes',request:async()=>{if(!window.allow)return false;localStorage.allowed='yes';return true},remove:async x=>{localStorage.allowed='';chrome.permissions.onRemoved.emit(x);return true}}});
});
await p.goto('https://cartwatch.test/popup.html');
const click=x=>p.locator(x).click(),btn=t=>p.getByRole('button',{name:t,exact:true}).click(),shot=async n=>{await p.mouse.move(2,2);await p.waitForTimeout(100);a.equal(await p.evaluate(()=>document.documentElement.scrollWidth),p.viewportSize().width);await p.screenshot({path:n+'.png',fullPage:true,timeout:30000})};
await btn('Try demo');await click('#hits');a.equal(await p.locator('article').count(),1);await click('#demo');
await click('.welcome .primary');a.equal(await p.evaluate(()=>document.activeElement.id),'url');
for(const [k,v] of Object.entries({url:'https://www.myntra.com/shirts/fictional/studio/12345678/buy',title:'Studio Oxford · Fixture',variant:'L · Maroon',price:'899',target:'750'}))await p.fill('#'+k,v);
await p.press('#target','Enter');await p.waitForSelector('article');await p.reload();await p.getByLabel('Shopping plan for Studio Oxford · Fixture').selectOption('Diwali');await p.waitForSelector('#status:has-text("updated")');await btn('Record price');await p.fill('#price','704');await click('#save');await p.waitForSelector('.trend');await shot('watch');
await click('#tab-interests');await btn('+ Diwali');await p.waitForSelector('#offer-list:has-text("21.6% lower")');await shot('Deals-fixture');
 await p.reload();await btn('Deals');await p.waitForSelector('#plans [aria-pressed=true]');
 await p.selectOption('#store-choice','Flipkart');await btn('Clear filters');
 await p.getByText('Import store offers',{exact:true}).click();
 await p.check('#offer-consent');const now=Date.now();
 const o={title:'Fixture shoe',variant:'Black 9',category:'Footwear',link:'https://www.amazon.in/dp/B123456789',price:300000,sale_price:210000,currency:'INR',availability:'in_stock',checked_at:now,starts_at:now-1000,ends_at:now+100000,event:'Diwali'};
 await p.setInputFiles('#offer-file',{name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify([o]))});
 await p.waitForSelector('#offer-list:has-text("Unverified import")');
 await p.selectOption('#store-choice','Amazon');await p.selectOption('#event-choice','Diwali');a.equal(await p.locator('.offer').count(),1);await btn('Clear offers');await btn('Clear filters');
 await p.getByText('Manage interests',{exact:true}).click();await p.getByText('Optional browsing-based learning',{exact:true}).click();await btn('+ Tops');await btn('Enable learning');await p.waitForSelector('text=Access declined.',{strict:false});
await p.evaluate(()=>window.allow=true);await btn('Enable learning');await btn('Clear views');
await p.evaluate(()=>chrome.tabs.onUpdated.emit(1,{status:'complete'},{active:true,url:'https://www.myntra.com/sneakers/demo/shoe/23456789/buy'}));
await p.waitForTimeout(100);await p.reload();await click('#tab-interests');await p.getByText('Optional browsing-based learning',{exact:true}).click();await p.waitForSelector('#views:has-text("Footwear")');await p.getByText('Personalised target matches',{exact:true}).click();await p.waitForSelector('#digest:has-text("₹704")');await p.evaluate(()=>scrollTo(0,0));a.equal(await p.evaluate(()=>scrollY),0);await shot('interests');
await click('#tab-watchlist');await btn('Mark bought');await btn('Resume');await btn('Pause');await click('#tab-interests');await p.waitForSelector('#purchases:has-text("Studio Oxford")');a.equal(await p.locator('#digest .result').count(),0);await btn('Undo bought');await p.getByText('Import previous purchases',{exact:true}).click();await p.locator('#history-file').setInputFiles({name:'counts.csv',mimeType:'text/csv',buffer:Buffer.from('product_type,quantity\nPolo shirts,2')});await p.waitForSelector('#purchase-profile:has-text("Polo shirts")');await p.getByText('Fictional demo',{exact:true}).click();await click('#sample-deals');await p.waitForSelector('#sample-deal-results:has-text("Cotton polo")');await btn('Clear imported counts');await p.waitForSelector('#import-status:has-text("cleared")');if(!await p.locator('#learn').isVisible())await p.getByText('Optional browsing-based learning',{exact:true}).click();await btn('Turn off & clear');
await p.setViewportSize({width:320,height:600});await shot('small');await click('#tab-settings');await p.selectOption('#theme','dark');await p.waitForSelector('html[data-theme=dark]');await p.reload();await p.waitForSelector('html[data-theme=dark]');await shot('dark');
await btn('Resume');await click('#tab-interests');await shot('darkinterests');await click('#tab-watchlist');await btn('Remove');await btn('Cancel');await btn('Remove');await btn('Confirm remove');await p.waitForSelector('.welcome');await btn('Track a product');await shot('track');
console.log('Passed',b.version());await b.close();
})().catch(e=>{console.error(e);process.exit(1)})
