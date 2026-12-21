import {savings,observed,parseOffers,catalog,filterDeals,seasons,stores} from './season.mjs';
import {visibleDeliveries,orderPage,profileFor,orderFirst} from './orders.mjs';
import {parseOrders,cleanImported} from './purchase-import.mjs';
import {matchDeals,previewOffers} from './deal-engine.mjs';
import {access,categories,category} from './interests.mjs';
import {rupees,listing,paise,record,summarize,chartPoints} from './core.mjs';
import {readVisibleProduct,paintShelf} from './page.mjs';
const $=id=>document.getElementById(id);
const db='cartwatchSavedV1', themeKey='cartwatchThemeV3';
let rows=[],demo=false,busy=false,targetOnly=false,view='watchlist',removing=null;
const setStatus=(s,bad=false)=>{$('status').textContent=s;$('status').hidden=!s;$('status').classList.toggle('error',bad);};
const sampleURL='https://www.myntra.com/shoes/fictional/demo/12345678/buy';
const sample1=[2499,2350,2399,2299,2199,2260,2069].reduce((list,price,i)=>record(list,{
  url:sampleURL,title:'Studio Runner',variant:'UK 9 · black',price:price*100,target:210000,
  source:'demo',time:Date.now()-(6-i)*86400000
}).rows,[]);
const sample=record(sample1,{url:sampleURL.replace('12345678','12345679'),title:'Weekend Canvas',variant:'UK 8 · cream',price:189900,target:160000,source:'demo'}).rows.reverse();
const el=(tag,s,c)=>{const e=document.createElement(tag);e.textContent=s;if(c)e.className=c;return e;};
let widgetOn=false,imported={},following=[],signals={learning:false,views:{}};
const groupOf=r=>r.category||category(r.url)||'Unclassified';
const stamp=r=>'Last checked by you · '+new Date(r.checked??r.observations.at(-1).time).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'});
function identity(group,content){
  const wrap=el('div','','identity');
  const art=el('img','','category-icon');
  art.alt='';art.setAttribute('data-group',group);
  art.src=['Tops','Bags','Footwear'].includes(group)?group+'.svg':'logo.svg';
  wrap.append(art,content);
  return wrap;
}
function control(title,run,style='quiet'){
  const button=el('button',title,style);
  button.type='button';button.addEventListener('click',run);return button;
}
function patch(r,values){
  return save(async()=>{
    const next=rows.map(x=>x.id===r.id?{...x,...values}:x);
    await chrome.storage.local.set({[db]:next});rows=next;targetOnly=false;removing=null;render();
    setStatus(values.bought?'Marked bought. Tracking paused.':values.bought===false?'Purchase label removed. Watch status unchanged.':'Watchlist updated.');
  });
}
function manage(r){
  const line=el('div','','controls');
  const select=el('select','');select.setAttribute('aria-label','Product type for '+r.title);
  for(const c of [...categories,'Unclassified']){
    const opt=el('option',c);opt.value=c;select.append(opt);
  }
  select.value=groupOf(r);
  select.addEventListener('change',()=>patch(r,{category:select.value}));
  line.append(select,control(r.paused?'Resume':'Pause',()=>patch(r,{paused:!r.paused})),
    control(r.bought?'Undo bought':'Mark bought',()=>patch(r,r.bought?{bought:false}:{bought:true,paused:true})));
  const plan=el('select','');plan.setAttribute('aria-label','Shopping plan for '+r.title);
  for(const name of ['',...seasons]){
    const opt=el('option',name||'No event');opt.value=name;plan.append(opt);
  }
  plan.value=r.plan||'';
  plan.addEventListener('change',()=>patch(r,{plan:plan.value}));
  line.append(plan);
  return line;
}
$('sample-deals').addEventListener('click',()=>{
  const result=$('sample-deal-results');result.replaceChildren();
  const matches=matchDeals(previewOffers(),{rows,follows:following,imported});
  if(!matches.length)result.append(el('p','No sample matches. Follow Tops, Footwear or Bags, or mark a matching purchase.','fine'));
  for(const offer of matches)result.append(el('div','DEMO · '+offer.title+' · '+offer.discount+'% off reference price · '+offer.reason,'result'));
});
let plans=[],feed=[],scanned={},review=[];
function dismissReview(){
  review=[];$('order-types').replaceChildren();$('order-preview').hidden=true;
}
$('read-orders').addEventListener('click',()=>save(async()=>{
  dismissReview();
  const note=$('order-note');
  try{
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
    if(!tab||tab.incognito||!orderPage(tab.url)){
      note.textContent='Use the CartWatch toolbar on the Myntra Orders list, or import a CSV below.';return;
    }
    const [{result}]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:visibleDeliveries});
    const types=Object.entries(cleanImported(result));
    if(!types.length){note.textContent='No supported delivered items found. Try a CSV or mark a watchlist item bought.';return;}
    note.textContent='Review these distinct delivered products. Exclude returns. Saving replaces your previous scan.';
    for(const [type,count] of types){
      const label=el('label','','consent'),box=el('input','');
      box.type='checkbox';box.checked=true;
      label.append(box,el('span',type+' · '+count));$('order-types').append(label);
      review.push({type,count,box});
    }
    $('order-preview').hidden=false;
  }catch{note.textContent='Could not read this page. Reopen the toolbar on your orders list or use a CSV.';}
}));
$('cancel-orders').addEventListener('click',()=>{dismissReview();$('order-note').textContent='Scan discarded.';});
async function setScan(data){
  await chrome.storage.local.set({orderTypes:data});scanned=data;dismissReview();drawInterests();
  $('order-note').textContent=Object.keys(data).length?'Order preferences updated on this device.':'Order scan removed.';
}
$('confirm-orders').addEventListener('click',()=>save(async()=>{
  const selected=review.filter(x=>x.box.checked).map(x=>[x.type,x.count]);
  if(!selected.length){$('order-note').textContent='Select at least one type or cancel.';return;}
  await setScan(Object.fromEntries(selected));
}));
$('clear-orders').addEventListener('click',()=>save(()=>setScan({})));
const timeText=t=>new Date(t).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'});
const filterIds=['store-choice','type-choice','event-choice'];
for(const [i,options] of [stores,[...categories,'Unclassified'],seasons].entries()){
  const menu=$(filterIds[i]);
  for(const value of options){const opt=el('option',value);opt.value=value;menu.append(opt);}
  menu.addEventListener('change',drawDeals);
}
function drawDeals(){
  const now=Date.now(),local=observed(rows,now),inventory=catalog(feed,now);
  const profile=profileFor(rows,imported,scanned);
  const matches=orderFirst(filterDeals([...local,...inventory.offers],...filterIds.map(id=>$(id).value),following,plans),profile,plans,following);
  const count=matches.filter(m=>m.tier).length;
  $('order-summary').textContent=profile.length?profile.length+' type'+(profile.length===1?'':'s')+' · '+count+' match'+(count===1?'':'es'):'Read or import';
  $('clear-orders').hidden=!Object.keys(scanned).length;
  $('store-shortcuts').open=!matches.length;
  const list=$('offer-list'),events=$('plans');list.replaceChildren();events.replaceChildren();
  for(const name of seasons){
    const on=plans.includes(name);
    const pick=control((on?'✓ ':'+ ')+name,()=>save(async()=>{
      const next=on?plans.filter(x=>x!==name):[...plans,name];
      await chrome.storage.local.set({eventPlans:next});plans=next;drawDeals();events.children[seasons.indexOf(name)].focus();
    }),'chip');
    pick.setAttribute('aria-pressed',String(on));events.append(pick);
  }
  $('feed-state').textContent=feed.length?
    'Unverified file · '+inventory.offers.length+' current by file dates · '+inventory.expired+' expired · '+inventory.stale+' stale · '+inventory.pending+' upcoming. Check the retailer.':
    'No merchant feed connected. Prices come from your records.';
  $('clear-offers').hidden=!feed.length;
  $('match-total').textContent=matches.length+' result'+(matches.length===1?'':'s');
  if(!matches.length){
    const none=el('div','','card');
    const filtered=filterIds.some(id=>$(id).value);
    none.append(el('h2',filtered?'No matches for these filters':'No price drops yet'),
      el('p',filtered?'Tag an item on your watchlist or import a matching offer.':'Save a product, then record a lower price for the same variant to see the difference.','fine'));
    none.append(filtered?control('Clear filters',()=>{filterIds.forEach(id=>$(id).value='');drawDeals();},'secondary'):
      control(rows.length?'Open watchlist':'Track a product',()=>rows.length?selectView('watchlist',true):addProduct(),'primary'));
    list.append(none);
  }
  let section='';
  for(const item of matches){
    const titleKey=item.tier?'Based on your orders':profile.length?'Other deals':'All deals';
    if(section!==titleKey){list.append(el('h2',titleKey,'deal-section'));section=titleKey;}
    const {row,store,group,title,variant,checked,amount,percent,before,price,event,ends,url}=item;
    const single=item.tier?count===1:matches.length-count===1;
    const card=el('article','',single?'card offer solo':'card offer'),top=el('div','','card-head');
    top.append(identity(group,el('span',[store,group,event&&row?'Plan · '+event:event].filter(Boolean).join(' · '),'label')));
    const money=el('div','','deal-price');
    money.append(el('strong',rupees(price)),el('span','Down '+rupees(amount),'down'),el('span',percent+' lower','badge hit'));
    card.append(top);if(item.reason)card.append(el('p',item.reason,'match-reason'));
    card.append(el('h2',title),el('div',variant,'fine'),money,
      el('p',row?'Previous record '+rupees(before)+' · '+timeText(item.baseline):'File reference price '+rupees(before),'fine'),
      el('p',(row?(now-checked>86400000?'Older than 24h · ':'')+'You checked ':'Unverified import · Checked ')+timeText(checked),'fine'),
      el('p',row?'Target '+rupees(item.target)+(price<=item.target?' · Reached':' · '+rupees(price-item.target)+' to go'):'File expiry · '+timeText(ends),'fine'));
    const actions=el('div','','actions');
    if(row)actions.append(control('Record price',()=>autofill(row),'secondary'));
    const link=el('a','View Deal ↗','view-deal');link.setAttribute('aria-label','View Deal on '+store+' for '+title);link.target='_blank';link.rel='noopener noreferrer';link.href=url;
    link.addEventListener('click',e=>{
      if(!row&&(Date.now()>=ends||Date.now()-checked>21600000)){
        e.preventDefault();drawDeals();setStatus('Offer expired or stale. Refresh the file.');
      }
    });
    top.append(link);if(row)card.append(actions);list.append(card);
  }
}
$('offer-consent').addEventListener('change',()=>{$('offer-file').disabled=!$('offer-consent').checked;});
$('offer-file').addEventListener('change',()=>save(async()=>{
  const file=$('offer-file').files?.[0];if(!file)return;
  try{
    if(!$('offer-consent').checked||file.size>100000)throw Error('Confirm the source and use a JSON file up to 100 KB.');
    let data;try{data=JSON.parse(await file.text());}catch{throw Error('The file is not valid JSON.');}
    const next=parseOffers(data);
    await chrome.storage.local.set({merchantFile:next});feed=next;drawDeals();
    $('offer-status').textContent='Replaced local offers. Source and prices remain unverified.';
  }catch(e){$('offer-status').textContent=e.message;}
  finally{$('offer-file').value='';$('offer-consent').checked=false;$('offer-file').disabled=true;}
}));
$('clear-offers').addEventListener('click',()=>save(async()=>{
  await chrome.storage.local.set({merchantFile:[]});feed=[];drawDeals();$('offer-status').textContent='File offers cleared.';
}));
if(typeof window!=='undefined')window.setInterval(()=>{
  if(view==='interests'&&feed.length&&!$('offer-list').contains(document.activeElement)&&!$('plans').contains(document.activeElement))drawDeals();
},30000);


function drawInterests(){
  drawDeals();
  $('sample-deal-results').replaceChildren();
  $('clear-import').hidden=Object.keys(imported).length===0;
  const picks=$('follows');picks.replaceChildren();
  for(const group of categories){
    const on=following.includes(group);
    const b=control((on?'✓ ':'+ ')+group,()=>save(async()=>{
      const next=on?following.filter(x=>x!==group):[...following,group];
      await chrome.storage.local.set({following:next});following=next;drawInterests();
      picks.children[categories.indexOf(group)].focus();
    }),'chip');
    b.setAttribute('aria-pressed',String(on));picks.append(b);
  }
  const list=$('digest'),buys=$('purchases');list.replaceChildren();buys.replaceChildren();
  const profile=$('purchase-profile');profile.replaceChildren();
  const purchased=profileFor(rows,imported,scanned).map(x=>({group:x.type,count:x.count}));
  if(!purchased.length)profile.append(el('p','Confirm a purchase to personalise your recommendations.','fine'));
  for(const {group,count} of purchased)profile.append(el('div',group+' · '+count+' purchased product'+(count===1?'':'s'),'result'));
  const drops=orderFirst(observed(rows).filter(o=>o.price<=o.target),profileFor(rows,imported,scanned),plans,following).filter(o=>o.tier||following.includes(o.group)||Object.hasOwn(signals.views,o.group));
  if(!drops.length)list.append(el('p','No matching drops in your recorded prices.','fine'));
  for(const {row:r,price,amount:drop,group,reason} of drops){
    const item=el('div','','result');
    item.append(el('strong',reason||group+' · '+(following.includes(group)?'Following':'Viewed')),
      el('div',r.title+' · '+r.variant),el('b',rupees(price)+'  ↓ '+rupees(drop)+' · Target '+rupees(r.target)),
      el('p',stamp(r),'fine'));
    list.append(item);
  }
  for(const r of rows.filter(x=>x.bought)){
    const item=el('div','','result');
    item.append(el('strong',groupOf(r)+' · '+(r.paused?'Paused':'Watching')),el('div',r.title+' · '+r.variant),
      control('Undo bought',()=>patch(r,{bought:false})));
    buys.append(item);
  }
  if(!buys.children.length)buys.append(el('p','No items marked bought.','fine'));
  $('views').textContent=signals.learning?Object.keys(signals.views).join(' · ')||'On · No recent categories':'Learning is off';
  $('learn').textContent=signals.learning?'Turn off & clear':'Enable learning';
  $('clear').hidden=!signals.learning;
}
async function syncSignals(action){
  const response=await chrome.runtime.sendMessage({interest:action});
  if(!response||response.error)throw Error('Could not update local interests.');
  signals=response;drawInterests();$('learn').disabled=false;
}
$('learn').addEventListener('click',()=>save(async()=>{
  if(signals.learning){
    await syncSignals('off');
    if(!widgetOn&&!await chrome.permissions.remove(access)&&await chrome.permissions.contains(access))
      setStatus('Learning stopped. Remove remaining site access in Chrome settings.',true);
    else setStatus('Learning off. Viewed types cleared.');
  }else{
    if(!await chrome.permissions.request(access)){setStatus('Access declined. Learning stays off.');return;}
    try{await syncSignals('enable');}catch(e){if(!widgetOn)await chrome.permissions.remove(access);throw e;}
  }
}));
$('clear').addEventListener('click',()=>save(()=>syncSignals('clear')));
$('history-file').addEventListener('change',()=>save(async()=>{
  const file=$('history-file').files?.[0];
  if(!file)return;
  try{
    if(file.size>100000)throw Error('Use a CSV under 100 KB.');
    const next=parseOrders(await file.text());
    await chrome.storage.local.set({importedPurchases:next});imported=next;
    drawInterests();$('import-status').textContent='Imported purchase counts for '+Object.keys(next).length+' types.';
  }catch(e){$('import-status').textContent=e.message||'Import failed.';}
  finally{$('history-file').value='';}
}));
$('clear-import').addEventListener('click',()=>save(async()=>{
  await chrome.storage.local.set({importedPurchases:{}});imported={};drawInterests();$('import-status').textContent='Imported counts cleared.';
}));
chrome.permissions.onRemoved?.addListener(info=>{
  if(info.origins?.length){signals={learning:false,views:{}};drawInterests();showWidget(false);}
});

function selectView(next,focus=false){
  if(demo&&['track','interests'].includes(next)){demo=false;targetOnly=false;render();}
  if(next!=='interests'&&review.length){dismissReview();$('order-note').textContent='';}
  if(next!==view&&removing){removing=null;render();}view=next;setStatus('');document.documentElement.scrollTop=0;
  for(const name of ['watchlist','track','interests','settings']){
    $('view-'+name).hidden=name!==next;
    $('tab-'+name)?.setAttribute('aria-pressed',String(name===next||(name==='watchlist'&&next==='track')));
  }
  $('demo').hidden=!demo&&!rows.length&&next==='watchlist';
  if(next==='interests')drawDeals();
  if(focus)(next==='track'?$('url'):$('tab-'+next)).focus();
}
function resetTrack(){
  $('watch').reset();$('form-title').textContent='Track a product';$('save').textContent='Save to watchlist';
}
function addProduct(){resetTrack();selectView('track',true);}
function autofill(r){resetTrack();selectView('track');$('form-title').textContent='Record a new price';$('save').textContent='Save price update';$('url').value=listing(r.url).url;$('title').value=r.title;$('variant').value=r.variant;$('target').value=r.target/100;$('price').focus();}
function metric(label,price){const wrap=el('div','','metric');wrap.append(el('span',label),el('strong',rupees(price)));return wrap;}
function render(){
  drawInterests();
  const root=$('items');root.replaceChildren();$('mode').hidden=!demo;$('demo').textContent=demo?'Exit demo':'Try demo';$('add').hidden=demo;
  $('all').setAttribute('aria-pressed',String(!targetOnly));$('hits').setAttribute('aria-pressed',String(targetOnly));
  const data=demo?sample:rows;
  $('hero').hidden=!!data.length;
  $('section').hidden=!data.length||demo;
  $('demo').hidden=!demo&&!data.length&&view==='watchlist';
  const hits=data.filter(x=>!x.paused&&summarize(x).targetReached);
  $('all').textContent='All items · '+data.length;
  $('hits').textContent='At target · '+hits.length;
  $('filters').hidden=!data.length;
  const all=targetOnly?hits:data;
  if(!all.length){
    const empty=el('div','','empty');
    if(!data.length){
      empty.className='welcome';
      const start=el('button','Track a product','primary wide');
      start.type='button';start.addEventListener('click',addProduct);
      const more=el('button','Try demo','quiet wide');more.type='button';
      more.addEventListener('click',()=>$('demo').click());
      empty.append(start,more);
    }else{
      const clear=el('button','Show all items','secondary');clear.type='button';
      clear.addEventListener('click',()=>{$('all').click();$('all').focus();});
      empty.append(el('h3','Nothing is at target yet'),clear);
    }
    root.append(empty);
  }
  for(const r of all){
    const stats=summarize(r), diff=stats.difference, card=el('article','','card');
    const head=el('div','','card-head'),label=el('div','');label.append(el('strong',r.title,'card-title'),el('p',r.variant,'meta'));head.append(identity(groupOf(r),label),el('span',r.paused?'Paused':stats.targetReached?'At target':'Watching',!r.paused&&stats.targetReached?'badge hit':'badge'));card.append(head);
    const prices=el('div','','prices');prices.append(metric('Latest',stats.latest),metric('Lowest',stats.low),metric('Target',r.target));card.append(prices);
    const reduction=savings(r.observations.at(-2)?.price,stats.latest);
    if(reduction)card.append(el('div',reduction.percent+' lower · Down '+rupees(reduction.amount)+' from '+rupees(r.observations.at(-2).price),'discount-strip'));
    if(stats.count>1)card.append(el('p',diff<0?rupees(-diff)+' below your first observation':diff>0?rupees(diff)+' above your first observation':'No change from your first observation',diff<0?'down':'meta'));
    if(stats.count>1){
      const ns='http://www.w3.org/2000/svg';
      const draw=(tag,attrs)=>{
        const node=document.createElementNS(ns,tag);
        for(const [key,val] of Object.entries(attrs))node.setAttribute(key,String(val));
        return node;
      };
      const prices=r.observations.map(o=>o.price);
      const high=Math.max(...prices,r.target),low=Math.min(...prices,r.target);
      const y=price=>high===low?24:4+40*(high-price)/(high-low);
      const points=chartPoints(r.observations).map(([x],i)=>[x,y(prices[i])]);
      const curve=points.map(pt=>pt.join(',')).join(' ');
      const svg=draw('svg',{viewBox:'-2 -2 304 54',role:'img','aria-label':
        'Observed prices from '+rupees(prices[0])+' to '+rupees(stats.latest)+'. Dashed line at '+rupees(r.target)});
      svg.classList.add('trend');
      const [cx,cy]=points.at(-1);
      svg.append(draw('polygon',{points:'4,52 '+curve+' 296,52',fill:'currentColor',opacity:0.09}),
        draw('line',{x1:2,x2:298,y1:y(r.target),y2:y(r.target),stroke:'var(--guide)','stroke-dasharray':'5 4','stroke-width':1.6}),
        draw('polyline',{pathLength:1,points:curve,fill:'none','stroke-width':2.6,'stroke-linejoin':'round','stroke-linecap':'round'}),
        draw('circle',{cx,cy,r:4,fill:'currentColor'}));
      const key=el('div','','legend');
      const date=t=>new Date(t).toLocaleDateString('en-IN',{day:'numeric',month:'short'});
      key.append(el('span',date(r.observations[0].time)),el('span','Target','key'),el('span',date(r.observations.at(-1).time)));
      card.append(svg,key);
    }
    if(!demo)card.append(el('p',stamp(r),'fine'));
    const detail=el('details','','history');detail.append(el('summary','Price history ('+stats.count+')'));
    const entries=el('ul','');for(const o of r.observations.slice().reverse())entries.append(el('li',rupees(o.price)+' · '+new Date(o.time).toLocaleString()+' · '+(o.source==='demo'?'sample':'confirmed by you')));detail.append(entries);card.append(detail);
    if(!demo){
      const actions=el('div','','actions'),a=el('a','Open product');a.href=r.url;a.target='_blank';a.rel='noopener noreferrer';
      const update=el('button','Record price','secondary');update.type='button';update.addEventListener('click',()=>autofill(r));
      const remove=el('button',removing===r.id?'Confirm remove':'Remove','quiet danger');remove.type='button';
      remove.addEventListener('click',()=>{if(removing!==r.id){removing=r.id;render();return;}save(async()=>{const next=rows.filter(x=>x.id!==r.id);await chrome.storage.local.set({[db]:next});rows=next;removing=null;targetOnly=false;render();setStatus('Removed from your watchlist.');$('tab-watchlist').focus();});});
      actions.append(update,a,remove);
      if(removing===r.id){const cancel=el('button','Cancel','secondary');cancel.type='button';cancel.addEventListener('click',()=>{removing=null;render();$('items').querySelectorAll('.danger')[all.indexOf(r)]?.focus();});actions.replaceChildren(remove);actions.append(cancel);card.append(el('p','Remove this item and its saved price history?','remove-note'));queueMicrotask(()=>cancel.focus());}
      card.append(actions);if(removing!==r.id)card.append(manage(r));
    }root.append(card);
  }
}
async function save(fn){if(busy)return;busy=true;try{await fn();}catch(e){setStatus(e instanceof Error?e.message:'Could not save this change.',true);}finally{busy=false;}}
$('watch').addEventListener('submit',e=>{e.preventDefault();save(async()=>{
  for(const [id,valid,message] of [
    ['url',listing,'Paste a Myntra product link ending in /buy.'],
    ['variant',v=>v.trim(),'Enter the exact size and colour.'],
    ['price',paise,'Enter a valid observed price in rupees.'],
    ['target',paise,'Enter a valid target price in rupees.']
  ]){
    if(!valid($(id).value)){
      $(id).focus();setStatus(message,true);return;
    }
  }
  const {rows:next,row,reached}=record(rows,{url:$('url').value,title:$('title').value,variant:$('variant').value,price:paise($('price').value),target:paise($('target').value)});
  await chrome.storage.local.set({[db]:next});rows=next;targetOnly=false;resetTrack();selectView('watchlist');render();$('tab-watchlist').focus();
  setStatus(row.paused?'Saved. This item is paused.':reached?'Target hit on this observation. Check the final price on Myntra.':'Price saved on this device.');
  if(!row.paused&&!row.bought&&reached&&await chrome.permissions.contains({permissions:['notifications']})){
    try{await chrome.notifications.create({type:'basic',iconUrl:chrome.runtime.getURL('icon.png'),title:'CartWatch target reached',message:(row.plan?row.plan+' plan · ':'')+row.title+' · '+row.variant+' · '+rupees(row.observations.at(-1).price)+' recorded · down '+rupees(row.observations.at(-2).price-row.observations.at(-1).price)});}catch{setStatus('Target hit. Desktop notification unavailable.');}
  }
});});
$('demo').addEventListener('click',()=>{demo=!demo;targetOnly=false;removing=null;selectView('watchlist');render();$('tab-watchlist').focus();});
$('add').addEventListener('click',addProduct);
$('back-watchlist').addEventListener('click',()=>selectView('watchlist',true));
for(const name of ['watchlist','interests','settings'])$('tab-'+name).addEventListener('click',()=>selectView(name));
function showWidget(enabled){
  widgetOn=enabled;$('button-help').hidden=enabled;$('recheck').hidden=!enabled;
  $('widget-toggle').textContent=enabled?'On':'Off';
  $('widget-toggle').setAttribute('aria-pressed',String(enabled));
}
$('widget-toggle').addEventListener('click',()=>save(async()=>{
  const enable=!widgetOn;
  if(enable&&!await chrome.permissions.request(access)){setStatus('Site access declined. Shopping button stays off.');return;}
  const r=await chrome.runtime.sendMessage({widget:enable?'enable':'off'});
  if(!r||r.error)throw Error('Could not change shopping button.');
  showWidget(r.enabled);if(r.enabled)await checkWidget();else $('widget-page-status').textContent='';
  if(!enable&&!signals.learning)await chrome.permissions.remove(access);
  setStatus(r.enabled?'CartWatch button enabled on supported Myntra shopping pages.':'CartWatch shopping button disabled.');
}));
const alertAccess={permissions:['notifications']};
let alerts=false;
function showAlerts(on){
  alerts=on;
  $('notify').textContent=on?'On':'Off';
  $('notify').setAttribute('aria-pressed',String(on));
}
$('notify').addEventListener('click',async()=>{
  $('notify').disabled=true;
  try{
    if(alerts)await chrome.permissions.remove(alertAccess);
    else await chrome.permissions.request(alertAccess);
    showAlerts(await chrome.permissions.contains(alertAccess));
    setStatus(alerts?'Desktop alerts are on for drops you record.':'Desktop alerts are off.');
  }catch{setStatus('Could not change alert permission.',true);}
  finally{$('notify').disabled=false;}
});
for(const [id,on] of [['all',false],['hits',true]])$(id).addEventListener('click',()=>{removing=null;targetOnly=on;render();});
async function currentProduct(){
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
  const p=listing(tab?.url);
  if(!p||tab.id==null)throw Error('Open a Myntra product page, then reopen CartWatch.');
  const [{result}]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:readVisibleProduct});
  if(listing(result?.url)?.id!==p.id)throw Error('The page changed. Reopen CartWatch and try again.');
  return {tab,p,result};
}
$('read').addEventListener('click',async()=>{try{
  const {p,result}=await currentProduct();
  const variant=[result.size,result.colour].filter(Boolean).join(' · ');
  $('url').value=p.url;$('title').value=result.title;$('variant').value=variant;
  $('price').value=paise(result.price)?String(paise(result.price)/100):'';
  setStatus($('price').value?'Confirm size, colour and price before saving.':'No clear sale price found. Enter the displayed price for your variant.');
}catch(e){setStatus(e.message||'Could not read this product page.');}});
$('shelf').addEventListener('click',async()=>{try{
  const {tab,p,result}=await currentProduct();
  const u=new URL(result.url), n=paise(result.price);
  const related=rows.filter(r=>listing(r.url)?.id===p.id).slice(0,5).map(r=>{
    const x=summarize(r);return r.variant+' • saved '+rupees(x.latest)+' • target '+rupees(r.target);
  });
  const [{result:state}]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:paintShelf,args:[{origin:u.origin,path:u.pathname.replace(/[/]$/,''),title:result.title||'Myntra product',current:n?'Page shows '+rupees(n)+' · verify variant':'No clear page price detected',rows:related}]});
  setStatus(state==='visible'?'Price panel opened on the product page.':state==='hidden'?'Price panel closed.':'Page changed; retry from the product tab.');
}catch(e){setStatus(e.message||'Could not open the panel.');}});
function applyMotion(value){
  const choice=value==='off'?'off':'system';
  document.documentElement.dataset.motion=choice;
  $('motion').value=choice;
}
$('motion').addEventListener('change',async()=>{
  const next=$('motion').value;
  try{await chrome.storage.local.set({motion:next});applyMotion(next);}
  catch{applyMotion(document.documentElement.dataset.motion);setStatus('Could not save motion preference.',true);}
});
function applyTheme(value){
  $('theme').value=['light','dark'].includes(value)?value:'system';
  if($('theme').value==='system')delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme=$('theme').value;
}
$('theme').addEventListener('change',async()=>{try{const value=$('theme').value;await chrome.storage.local.set({[themeKey]:value});applyTheme(value);}catch{setStatus('The theme could not be saved.',true);}});
try{const data=await chrome.storage.local.get([db,themeKey,'following','importedPurchases','eventPlans','merchantFile','orderTypes','motion']);applyMotion(data.motion);scanned=cleanImported(data.orderTypes);plans=seasons.filter(x=>data.eventPlans?.includes(x));try{feed=parseOffers(data.merchantFile);}catch{feed=[];}following=categories.filter(c=>data.following?.includes(c));imported=cleanImported(data.importedPurchases);rows=Array.isArray(data[db])?data[db]:[];applyTheme(data[themeKey]);}catch{setStatus('Browser storage is unavailable.',true);}
render();

try{showAlerts(await chrome.permissions.contains(alertAccess));}catch{$('notify').disabled=true;}

try{await syncSignals('status');}catch{$('views').textContent='Learning status unavailable. Reopen CartWatch.';}

async function checkWidget(){
  const status=$('widget-page-status');
  try{
    const widget=await chrome.runtime.sendMessage({widget:'status'});
    if(!widget||widget.error)throw Error();
    showWidget(widget.enabled);$('widget-toggle').disabled=false;
    status.textContent=widget.enabled?({
      visible:'Visible on the right edge of this tab.',
      unsupported:'Open a supported www.myntra.com product page. Account and checkout pages are excluded.',
      blocked:'The button is covered or outside the viewport. Close page overlays, then retry.',
      failed:'Chrome blocked placement. Check site access for www.myntra.com and reload the product page.',
      hidden:'Page changed. Check placement again.'
    })[widget.pageStatus]||'Could not confirm placement. Try a regular tab.':'';
  }catch{status.textContent='Worker unavailable. Reload CartWatch in chrome://extensions.';}
}
$('recheck').addEventListener('click',checkWidget);
await checkWidget();
$('button-help').addEventListener('click',()=>{selectView('settings');$('widget-toggle').focus();});
const full=typeof location!=='undefined'&&location.search==='?dashboard=1';
if(full){
  document.documentElement.classList.add('dashboard');
  $('dashboard').hidden=true;
  selectView('interests');
}else if(chrome.storage.session){
  try{
    const {launchDeals}=await chrome.storage.session.get('launchDeals');
    if(launchDeals){
      await chrome.storage.session.remove('launchDeals');
      if(launchDeals.track&&Date.now()-launchDeals.track<8000){
        const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
        if(tab?.id===launchDeals.tab){addProduct();$('read').click();}
      }else if(Date.now()-launchDeals<8000)selectView('interests');
    }
  }catch{ /* The toolbar remains usable without session storage. */ }
}
chrome.storage.onChanged?.addListener((changes,area)=>{
  if(area!=='local')return;
  if(changes.importedPurchases)imported=cleanImported(changes.importedPurchases.newValue);
  if(changes.orderTypes)scanned=cleanImported(changes.orderTypes.newValue);
  if(changes[db])rows=changes[db].newValue??[];
  if(changes.eventPlans)plans=changes.eventPlans.newValue??[];
  if(changes.following)following=changes.following.newValue??[];
  if(changes.merchantFile)feed=changes.merchantFile.newValue??[];
  if(changes.motion)applyMotion(changes.motion.newValue);
  if(changes[themeKey])applyTheme(changes[themeKey].newValue);
  if(changes.orderTypes||changes.importedPurchases||changes[db]||changes.eventPlans||changes.following||changes.merchantFile)render();
});
