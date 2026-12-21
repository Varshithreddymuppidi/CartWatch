import test from 'node:test';
import assert from 'node:assert/strict';
import {category,digest,recent,today,access,purchaseProfile} from './extension/interests.mjs';
import {record} from './extension/core.mjs';
import {readVisibleProduct} from './extension/page.mjs';
const url='https://www.myntra.com/shirts/example/shirt/44302545/buy';
test('synthetic size L, ₹704, no inferred colour',()=>{
 global.location={href:url};
 global.document={querySelector:s=>({'button.size-buttons-size-button-selected p':{textContent:'L'},'.pdp-price strong':{textContent:'₹704'}}[s])};
 const item=readVisibleProduct();assert.equal(item.size,'L');assert.equal(item.price,'₹704');assert.equal(item.colour,'');
});
test('strict page classes and 30 day expiry',()=>{
 assert.equal(category(url),'Tops');
 assert.equal(category('https://www.myntra.com/tshirts/simon+carter+london/simon-carter-london-men-solid-maroon-polo-t-shirt/44302545/buy'),'Tops');
 for(const s of ['login','orders','billing','payment','checkout','cart','account','address'])assert.equal(category(url.replace('example',s)),'');
 for(const s of [url.replace('www.', 'other.'),url.replace('buy','cart'),url.replace('shirts','other'),url.replace('https','http')])assert.equal(category(s),'');
 assert.deepEqual(recent({Tops:1,Bags:2,unknown:29},31),{Bags:2});
});
test('variant specific digest ranks explicit over inferred, excludes paused, unconfirmed and above target',()=>{
 let rows=[];
 const add=(price,variant='L · Maroon',path=url)=>{rows=record(rows,{url:path,variant,price,target:75000}).rows};
 add(89900);add(70400,'M');assert.equal(digest(rows,['Tops'],{}).length,0);
 add(80000);assert.equal(digest(rows,['Tops'],{}).length,0);add(70400);
 const other=url.replace('shirts','shoes').replace('44302545','12345678');
 add(99900,'XL',other);add(50000,'XL',other);
 const drops=digest(rows,['Tops'],{Footwear:today()});
 assert.deepEqual(drops.map(d=>d.drop),[9600,49900]);
 assert.equal(digest(rows,[],{}).length,0);
 const first=drops[0].row;first.paused=true;first.bought=true;add(65000);
 assert.equal(rows[0].paused,true);assert.equal(rows[0].bought,true);assert.equal(digest(rows,['Tops'],{}).length,0);
});
test('worker consent, deduplication, profile separation, reload, clearing and revocation',async()=>{
 let state={},allowed=false;
 const event=()=>({addListener(fn){this.emit=fn}});
 global.chrome={permissions:{contains:async p=>{assert.deepEqual(p,access);return allowed},onRemoved:event()},
 storage:{local:{get:async()=>structuredClone(state),set:async d=>Object.assign(state,structuredClone(d))}},
 runtime:{getURL:p=>p,onStartup:event(),onMessage:event()},tabs:{onUpdated:event()}};
 const request=interest=>new Promise(resolve=>chrome.runtime.onMessage.emit({interest},{url:'popup.html'},resolve));
 const load=(u=url,opts={})=>chrome.tabs.onUpdated.emit(7,{status:'complete'},{active:true,url:u,...opts});
 await import('./extension/worker.mjs');
 load();assert.equal((await request('status')).learning,false);assert.deepEqual(state,{});
 assert.equal((await request('enable')).learning,false);
 allowed=true;load();assert.equal((await request('status')).learning,false);await request('enable');
 load(url,{incognito:true});load(url,{active:false});load(url.replace('example','checkout'));assert.deepEqual((await request('status')).views,{});
 load();load();load(url+'?ref=private');assert.deepEqual((await request('status')).views,{Tops:today()});
 assert.deepEqual(state,{learning:true,views:{Tops:today()}});
 const a=state;state={};load();assert.equal((await request('status')).learning,false);state=a;
 await import('./extension/worker.mjs?reload');assert.deepEqual((await request('status')).views,{Tops:today()});
 await request('clear');assert.deepEqual(state.views,{});
 load();allowed=false;chrome.permissions.onRemoved.emit(access);await request('status');assert.deepEqual(state,{learning:false,views:{}});
});

test('confirmed purchase categories improve recommendations without treating views as purchases',()=>{
  const add=(rows,path,variant,price)=>record(rows,{url:path,variant,price,target:75000}).rows;
  const polo=url, another=url.replace('44302545','44302546'), sneaker=url.replace('shirts','shoes').replace('44302545','44444444');
  let rows=[];
  rows=add(rows,polo,'L',90000); rows[0].bought=true;rows[0].paused=true;
  rows=add(rows,polo,'M',90000); rows[0].bought=true;rows[0].paused=true;
  rows=add(rows,another,'L',85000);rows=add(rows,another,'L',70000);
  rows=add(rows,sneaker,'UK 8',95000);rows=add(rows,sneaker,'UK 8',65000);
  assert.deepEqual(purchaseProfile(rows),[{group:'Tops',count:1}]);
  assert.deepEqual(digest(rows,[],{Footwear:today()}).map(x=>[x.group,x.rank]),[['Tops',2],['Footwear',1]]);
  assert.deepEqual(digest(rows,['Footwear'],{}).map(x=>[x.group,x.rank]),[['Footwear',3],['Tops',2]]);
  assert.deepEqual(purchaseProfile(rows.filter(x=>!x.bought)),[]);
  for(const row of rows)row.bought=false;
  assert.deepEqual(digest(rows,[],{}),[]);
});
