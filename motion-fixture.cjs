// Check the shipped UI with a fictional watchlist and mocked extension storage.
const {chromium}=require('playwright-core'),c=require('@sparticuz/chromium');
const a=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:await c.executablePath(),args:['--disable-gpu',...c.args],timeout:90000});
 try{
 const page=await browser.newPage({viewport:{width:420,height:600},deviceScaleFactor:1.5,reducedMotion:'no-preference'});
 page.setDefaultTimeout(35000);
 page.on('pageerror',e=>{throw e});
 await page.route('**/*',r=>{
  const u=new URL(r.request().url());
  if(u.hostname!=='cartwatch.test')return r.abort();
  return r.fulfill({path:path.join(__dirname,'extension',u.pathname),contentType:u.pathname.endsWith('mjs')?'application/javascript':undefined});
 });
 await page.addInitScript(()=>{
  const local={get:async()=>JSON.parse(localStorage.data||'{}'),set:async f=>localStorage.data=JSON.stringify({...await local.get(),...f})};
  window.chrome??={};Object.assign(chrome,{storage:{local},runtime:{sendMessage:async()=>({enabled:false,learning:false,views:{}})},permissions:{contains:async()=>false}});
 });
 await page.goto('https://cartwatch.test/popup.html');
 await page.waitForSelector('.welcome');
 const sample=async (name,trigger)=>{
  await page.evaluate(async trigger=>{
   document.getAnimations().forEach(a=>a.finish());
   if(trigger)document.querySelector(trigger).click();
   else {document.documentElement.dataset.motion='off';void document.body.offsetWidth;document.documentElement.dataset.motion='system'}
   const animations=document.getAnimations();
   for(const a of animations){a.pause();a.currentTime=0}
   window.effects=animations;
   await Promise.all([...document.images].map(img=>img.decode().catch(()=>{})));
  },trigger);
  const names=await page.evaluate(()=>effects.map(e=>e.animationName||e.transitionProperty));
  console.log(name,names);
  if(name==='demo')a.ok(names.includes('trace'));
  if(name==='settings')a.ok(names.includes('transform'));
  if(process.env.FRAMES){
   for(let i=0;i<=20;i++){
    await page.evaluate(time=>effects.forEach(e=>e.currentTime=time),i*50);
    await page.screenshot({path:name+'-'+String(i).padStart(2,'0')+'.png'});
   }
  }
  await page.evaluate(()=>effects.forEach(e=>e.finish()));
  await page.screenshot({path:name+'.png'});
 };
 await sample('welcome',null);
 await sample('demo','.welcome .quiet');
 await sample('settings','#tab-settings');
 await page.selectOption('#motion','off');await page.waitForSelector('html[data-motion=off]');
 await page.reload();await page.waitForSelector('.welcome');a.equal(await page.getAttribute('html','data-motion'),'off');
 const check=async()=>{
  await page.locator('.welcome .quiet').click();
  a.equal(await page.evaluate(()=>document.getAnimations().length),0);
  await page.click('#tab-settings');a.equal(await page.evaluate(()=>document.getAnimations().length),0);
 };
 await check();await page.selectOption('#motion','system');await page.waitForSelector('html[data-motion=system]');
 await page.emulateMedia({reducedMotion:'reduce',colorScheme:'dark'});await page.setViewportSize({width:320,height:600});await page.reload();await page.waitForSelector('.welcome');
 a.equal(await page.evaluate(()=>document.documentElement.scrollWidth),320);
 await page.screenshot({path:'welcome-dark.png'});await check();
 console.log('Motion and reduced-motion checks passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
