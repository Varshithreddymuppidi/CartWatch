import fs from 'node:fs';
import assert from 'node:assert/strict';
class E {
 constructor(tag='div'){this.tag=tag;this.children=[];this.listeners={};this.attrs={};this.hidden=false;this.value='';this.textContent='';this.classList={add(){},toggle(){}};}
 addEventListener(t,f){this.listeners[t]=f;}
 dispatch(t){return this.listeners[t]?.({preventDefault(){}});}
 click(){return this.dispatch('click');}
 append(...args){this.children.push(...args);}
 replaceChildren(...args){this.children=args;}
 setAttribute(k,v){this.attrs[k]=v;}
 querySelectorAll(){return [];}
 focus(){}
 reset(){for(const id of ['url','title','variant','price','target'])ui[id].value='';}
}
const html=fs.readFileSync('extension/popup.html','utf8');
const ui=Object.fromEntries([...html.matchAll(/\bid="([\w-]+)"/g)].map(m=>[m[1],new E()]));
const byText=(node,label)=>node.children.flatMap(n=>[n,...(n.children?byText(n,label):[])]).filter(n=>n.textContent===label);
const fixture={}, notifications=[];
let granted=false;
globalThis.document={getElementById:id=>ui[id],documentElement:{dataset:{}},createElement:t=>new E(t),createElementNS:(_,t)=>new E(t)};
globalThis.chrome={storage:{local:{get:async()=>structuredClone(fixture),set:async x=>Object.assign(fixture,structuredClone(x))}},permissions:{contains:async()=>granted,remove:async()=>{granted=false;return true;},request:async()=>{granted=true;return true;}},notifications:{create:async x=>notifications.push(x)},runtime:{getURL:x=>x}};
await import('./extension/popup.mjs');
assert.equal(ui.items.children.length,1);
ui.demo.click();assert.equal(ui.mode.hidden,false);assert.equal(ui.all.textContent,'All items · 2');
ui.hits.click();assert.equal(ui.items.children.length,1);assert.equal(byText(ui.items,'Studio Runner').length,1);
assert.ok(byText(ui.items,'₹2,069').length>=1);
ui.demo.click();assert.equal(ui.all.textContent,'All items · 0');
byText(ui.items,'Track a product')[0].click();assert.equal(ui['view-track'].hidden,false);
const fields={url:'https://www.myntra.com/shoes/test/shoe/12345679/buy?affiliate=test',title:'Test Trainer',variant:'UK 9 black',price:'2,499',target:'2,100'};
for(const [k,v] of Object.entries(fields))ui[k].value=v;
ui.watch.dispatch('submit');await new Promise(setImmediate);
assert.equal(ui.status.textContent,'Price saved on this device.');
assert.equal(ui['view-watchlist'].hidden,false);
assert.equal(fixture.cartwatchSavedV1[0].url,'https://www.myntra.com/shoes/test/shoe/12345679/buy');
ui['tab-settings'].click();
ui.theme.value='dark';await ui.theme.dispatch('change');
assert.equal(document.documentElement.dataset.theme,'dark');
await ui.notify.click();assert.equal(ui.notify.textContent,'On');
ui['tab-watchlist'].click();
byText(ui.items,'Record price')[0].click();assert.equal(ui.variant.value,'UK 9 black');
ui.price.value='2,069';ui.watch.dispatch('submit');await new Promise(setImmediate);
assert.match(ui.status.textContent,/Target hit/);
assert.equal(notifications.length,1);
await ui.notify.click();assert.equal(granted,false);assert.equal(ui.notify.textContent,'Off');
assert.equal(byText(ui.items,'₹430 below your first observation').length,1);
await byText(ui.items,'Mark bought')[0].click();
assert.equal(fixture.cartwatchSavedV1[0].paused,true);
assert.equal(fixture.cartwatchSavedV1[0].bought,true);
assert.equal(byText(ui['purchase-profile'],'Shoes · 1 purchased product').length,1);
ui['tab-interests'].click();
await byText(ui.follows,'+ Footwear')[0].click();
ui['sample-deals'].click();
assert.equal(ui['sample-deal-results'].children.length,1);
assert.match(ui['sample-deal-results'].children[0].textContent,/^DEMO · Running shoes/);
assert.equal(notifications.length,1);
ui['history-file'].files=[{size:42,text:async()=> 'product_type,quantity\nPolo shirts,2'}];
await ui['history-file'].dispatch('change');
assert.deepEqual(fixture.importedPurchases,{'Polo shirts':2});
assert.equal(byText(ui['purchase-profile'],'Polo shirts · 2 purchased products').length,1);
ui['sample-deals'].click();
assert.ok(ui['sample-deal-results'].children.some(x=>x.textContent.startsWith('DEMO · Cotton polo')));
await ui['clear-import'].click();
assert.deepEqual(fixture.importedPurchases,{});
assert.equal(byText(ui['purchase-profile'],'Polo shirts · 2 purchased products').length,0);
ui['tab-watchlist'].click();
await ui.notify.click();
for(const value of ['2499','1999']){
 byText(ui.items,'Record price')[0].click();
 ui.price.value=value;ui.watch.dispatch('submit');await new Promise(setImmediate);
}
assert.equal(notifications.length,1);
await byText(ui.items,'Undo bought')[0].click();
assert.equal(byText(ui['purchase-profile'],'Shoes · 1 purchased product').length,0);
assert.equal(fixture.cartwatchSavedV1[0].paused,true);
await byText(ui.items,'Resume')[0].click();
assert.equal(fixture.cartwatchSavedV1[0].paused,false);
byText(ui.items,'Remove')[0].click();byText(ui.items,'Cancel')[0].click();assert.equal(fixture.cartwatchSavedV1.length,1);
byText(ui.items,'Remove')[0].click();byText(ui.items,'Confirm remove')[0].click();await new Promise(setImmediate);
assert.equal(fixture.cartwatchSavedV1.length,0);
console.log('Simulated UI flow passed: demo isolation, filter, save, theme, target alert, and confirmed removal.');
