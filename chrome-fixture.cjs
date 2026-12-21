// Run with CHROME_BIN pointing at Chrome for Testing 131 and playwright-core 1.49.
const {chromium}=require('playwright-core'),a=require('node:assert/strict');
const dir=require('path').resolve(__dirname,'extension');
(async()=>{
 const ctx=await chromium.launchPersistentContext('',{executablePath:process.env.CHROME_BIN,headless:false,
   args:['--headless=new','--disable-gpu','--disable-extensions-except='+dir,'--load-extension='+dir],viewport:{width:420,height:600},deviceScaleFactor:2});
 try{
 const worker=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker',{timeout:10000});
 const p=await ctx.newPage();p.setDefaultTimeout(5000);p.on('pageerror',err=>{throw err});
 const popup=worker.url().replace('worker.mjs','popup.html');
 console.log('Native worker',worker.url());
 await p.goto(popup);
 const btn=t=>p.getByRole('button',{name:t,exact:true}).click(),click=x=>p.locator(x).click();
 const shot=async name=>{await p.mouse.move(0,0);await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(100);
 a.equal(await p.evaluate(()=>document.documentElement.scrollWidth),p.viewportSize().width);
 await p.screenshot({path:name+'.png',fullPage:false});};
 await click('.welcome .primary');
 for(const [k,v] of Object.entries({url:'https://www.myntra.com/handbags/fixture+brand/canvas-bag/12345678/buy',title:'Canvas tote · Test item',variant:'Olive · Medium',price:'2000',target:'1500'}))await p.fill('#'+k,v);
 await click('#save');await btn('Record price');await p.fill('#price','1400');await click('#save');await btn('Deals');
 await btn('+ Diwali');await p.waitForSelector('#offer-list:has-text("30% lower")');await shot('Chrome-Deals');
 await p.reload();await btn('Deals');await p.waitForSelector('#plans [aria-pressed=true]');
 await p.selectOption('#store-choice','Flipkart');await btn('Clear filters');
 await p.getByText('Import store offers',{exact:true}).click();
 await p.check('#offer-consent');const now=Date.now();
 const o={title:'Fixture shoe',variant:'Black 9',category:'Footwear',link:'https://www.amazon.in/dp/B123456789',price:300000,sale_price:210000,currency:'INR',availability:'in_stock',checked_at:now,starts_at:now-1000,ends_at:now+100000,event:'Diwali'};
 await p.setInputFiles('#offer-file',{name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify([o]))});
 await p.waitForSelector('#offer-list:has-text("Unverified import")');
 await p.selectOption('#event-choice','Diwali');a.equal(await p.locator('.offer').count(),1);await btn('Clear offers');await btn('Clear filters');
 await btn('Settings');await p.selectOption('#theme','dark');await p.waitForSelector('html[data-theme=dark]');
 await p.setViewportSize({width:320,height:600});await btn('Deals');await shot('Chrome-Narrow');
 await btn('Settings');
 console.log('Native popup, storage, filter and import passed');
 await p.waitForSelector('#widget-toggle:enabled');
 await click('#widget-toggle');await p.waitForTimeout(650);
 console.log('Host grant result',await p.locator('#widget-toggle').innerText(),await p.locator('#status').textContent());
 if(await p.locator('#widget-toggle').innerText()!=='On')return;
 const tab=await ctx.newPage();tab.setDefaultTimeout(4500);
 await tab.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<h1>Shopping fixture</h1><p>No live merchant data</p>'}));
 await tab.goto('https://www.myntra.com/handbags/fixture+brand/canvas-bag/12345678/buy');
 await tab.waitForSelector('#cartwatch-shopping-widget');await tab.screenshot({path:'Chrome-Widget.png'});
 await tab.goto('https://www.myntra.com/checkout');await tab.waitForTimeout(400);a.equal(await tab.locator('#cartwatch-shopping-widget').count(),0);
 console.log('Native widget passed');
 }finally{await ctx.close();}
})().catch(e=>{console.error(e);process.exit(1)});
