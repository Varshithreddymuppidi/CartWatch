import test from 'node:test';
import assert from 'node:assert/strict';
import {shoppingPage,recordedDealCount} from './extension/shopping-widget.mjs';
const page='https://www.myntra.com/tshirts/test/polo/12345678/buy';
const now=Date.now();
const recentRow={observations:[{price:10000,time:now-100,source:'manual'},{price:7000,time:now,source:'manual'}],target:8000,checked:now};
test('shopping launcher permits only approved public Myntra paths',()=>{
 for(const x of ['https://www.myntra.com/',page,'https://www.myntra.com/tshirts/simon+carter+london/simon-carter-london-men-solid-maroon-polo-t-shirt/44302545/buy','https://www.myntra.com/tshirts/simon%20carter/cotton/44302545/buy','https://www.myntra.com/men','https://www.myntra.com/search?q=polo'])assert.equal(shoppingPage(x),true,x);
 for(const x of ['https://www.myntra.com/checkout','https://www.myntra.com/orders','https://www.myntra.com/cart','https://www.myntra.com/login','https://www.myntra.com/account','https://www.myntra.com/tshirts/login/polo/12345678/buy','https://www.myntra.com/tshirts/a%2fb/polo/12345678/buy','https://other.com/men'])assert.equal(shoppingPage(x),false,x);
});
test('startup badge counts fresh recorded target drops only',()=>{
 assert.equal(recordedDealCount([recentRow,{...recentRow,paused:true},{...recentRow,bought:true},{...recentRow,checked:now-86400001},{...recentRow,target:6000},{...recentRow,observations:[{price:7000,time:now,source:'demo'}]}],now),1);
 assert.equal(recordedDealCount(undefined,now),0);
});
test('worker keeps widget permission independent, injects only approved pages and opens popup on valid sender',async()=>{
 let state={cartwatchSavedV1:[recentRow]},allowed=false;
 const event=()=>({addListener(f){this.emit=f}});
 let injected=[],badges=[],open=0;
 global.chrome={permissions:{contains:async()=>allowed,onRemoved:event()},storage:{local:{get:async()=>structuredClone(state),set:async o=>Object.assign(state,structuredClone(o))},onChanged:event()},runtime:{getURL:x=>x,onStartup:event(),onInstalled:event(),onMessage:event()},tabs:{onUpdated:event(),onActivated:event(),query:async()=>[{id:1,url:page,active:true}],get:async()=>({id:1,url:page,active:true})},scripting:{executeScript:async x=>injected.push(x)},action:{setBadgeText:async x=>badges.push(x.text),setBadgeBackgroundColor:async()=>{},setTitle:async()=>{},openPopup:async()=>{open++}}};
 await import('./extension/worker.mjs?widget');
 const msg=(payload,sender={url:'popup.html'})=>new Promise(resolve=>chrome.runtime.onMessage.emit(payload,sender,resolve));
 assert.equal((await msg({widget:'enable'})).enabled,false);
 allowed=true;assert.equal((await msg({widget:'enable'})).enabled,true);assert.equal(state.learning,undefined);
 assert.equal(injected.at(-1).args[0],true);
 chrome.tabs.onUpdated.emit(2,{status:'complete'},{url:'https://www.myntra.com/orders',active:true});await msg({widget:'status'});assert.ok(injected.some(x=>x.target.tabId===2&&x.args[0]===false));
 const sender={url:page,frameId:0,tab:{url:page,id:1,active:true,windowId:2}};
 assert.equal((await msg({widget:'open'},sender)).ok,true);assert.equal(open,1);
 let fallback;
 chrome.tabs.create=async opts=>{fallback=opts.url;};
 chrome.action.openPopup=async()=>{throw Error('Popup unavailable')};
 assert.equal((await msg({widget:'open'},sender)).ok,true);
 assert.equal(fallback,'popup.html?dashboard=1');
 chrome.runtime.onStartup.emit();await msg({widget:'status'});assert.equal(badges.at(-1),'1');
 await msg({interest:'enable'});await msg({widget:'off'});assert.equal(state.learning,true);
 assert.equal(state.widgetEnabled,false);
 assert.equal((await msg({widget:'open'},sender)).ok,false);
});
