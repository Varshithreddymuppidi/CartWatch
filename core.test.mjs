import {test} from 'node:test';import assert from 'node:assert/strict';import {paise,listing,record} from './extension/core.mjs';
const url='https://www.myntra.com/shoes/brand/runner/12345678/buy';
const ob={url,title:'Runner',variant:'UK 9 black',price:249900,target:210000};
test('links discard referral and tracking data',()=>assert.equal(listing(url+'?tracking=hello#x').url,url));
test('rejects non-product and foreign links',()=>assert.ok(['https://www.myntra.com/cart','https://www.myntra.com.bad.test/a/12345678/buy','https://www.myntra.com:8443/a/12345678/buy','http://www.myntra.com/a/12345678/buy'].every(u=>!listing(u))));
test('parses Indian price safely',()=>{assert.equal(paise('₹ 1,29,999.95'),12999995);assert.equal(paise('2499'),249900);for(const value of ['1,00','0','-1','Infinity','₹179–₹299','2.345'])assert.equal(paise(value),null);});
test('tracks first price and exact variant independently',()=>{const a=record([],ob);const b=record(a.rows,{...ob,variant:'UK 10 black',price:206900});assert.equal(b.rows.length,2);assert.equal(b.reached,false);const c=record(b.rows,{...ob,price:206900});assert.equal(c.row.first,249900);assert.equal(c.reached,true);assert.equal(c.rows.length,2);});
test('avoids repeated notifications and duplicate observations',()=>{const a=record([],ob);const b=record(a.rows,{...ob,price:206900});const c=record(b.rows,{...ob,price:206900});assert.equal(c.reached,false);assert.equal(c.row.observations.length,2);});
test('requires valid target and a variant',()=>{for(const x of [{target:0},{variant:''},{price:1.1},{price:Infinity}])assert.throws(()=>record([],{...ob,...x}));});
import {summarize,chartPoints} from './extension/core.mjs';
import {readVisibleProduct} from './extension/page.mjs';
test('reports only the low and change actually observed',()=>{
const a=record([],ob),b=record(a.rows,{...ob,price:206900}),c=record(b.rows,{...ob,price:239900});
assert.deepEqual(summarize(c.row),{latest:239900,low:206900,difference:-10000,count:3,targetReached:false});
});
test('chart uses observation time and chronological value',()=>{
assert.deepEqual(chartPoints([{price:200,time:100},{price:100,time:125},{price:150,time:200}],108,48),[[4,4],[29,44],[104,24]]);
});
test('page read prefers visible sale price and recognizes selected size',()=>{
globalThis.location={href:url};const selectors={'.pdp-price strong':{textContent:'₹1,499'},'meta[property="product:price:amount"]':{content:'2999'},'button.size-buttons-size-button-selected p':{textContent:'UK 9'},'h1.pdp-title':{textContent:'Brand'},'h1.pdp-name':{textContent:'Runner'}};
globalThis.document={querySelector:k=>selectors[k]};const x=readVisibleProduct();
assert.equal(x.price,'₹1,499');assert.equal(x.title,'Brand Runner');assert.equal(x.size,'UK 9');
});
test('does not treat discount copy, price ranges or non-INR metadata as price',()=>{
globalThis.location={href:url};for(const selectors of [{'.pdp-price':{textContent:'₹1000–₹2000'}},{'.pdp-price':{textContent:'MRP ₹3000 (30% OFF)'}},{'meta[property="product:price:currency"]':{content:'USD'},'meta[property="product:price:amount"]':{content:'18'}}]){
globalThis.document={querySelector:k=>selectors[k]};assert.equal(readVisibleProduct().price,'');
}
});
