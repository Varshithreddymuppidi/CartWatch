import test from 'node:test';
import assert from 'node:assert/strict';
import {parseOffers,observed,catalog,filterDeals,savings} from './extension/season.mjs';
import {shoppingPage} from './extension/shopping-widget.mjs';
const now=1780000000000;
const item={title:'Fixture item',variant:'L',category:'Tops',price:89900,sale_price:70400,currency:'INR',availability:'in_stock',link:'https://www.amazon.in/dp/B123456789',event:'Diwali',starts_at:now-86400000,checked_at:now,ends_at:now+86400000};
test('discount uses prior price, with conservative rounding and a small-drop label',()=>{
 assert.deepEqual(savings(89900,70400),{amount:19500,percent:'21.6%'});
 assert.equal(savings(200000,199999).percent,'<0.1%');
 for(const x of [0,-1,1.5,89900,90000])assert.equal(savings(89900,x),null);
});
test('observations exclude demo, pause, purchases, first save and invalid clocks',()=>{
 const r={url:'https://www.myntra.com/handbags/fixture+brand/shopping-bag/12345678/buy',checked:now,observations:[{time:now-1,price:89900},{time:now,price:70400}]};
 assert.equal(observed([r,{...r,paused:true},{...r,bought:true},{...r,checked:now+1},{observations:[r.observations[0]]},{observations:[{source:'demo'},r.observations[1]]}],now).length,1);
});
test('local merchant adapter rejects malformed fields, affiliate links and duplicate variants',()=>{
 for(const patch of [{event:'Fake'},{currency:'USD'},{availability:'backorder'},{checked_at:now+1},{sale_price:1.5},{title:'<img>'},{extra:'field'},{link:item.link+'?tag=bad'},{link:'https://www.amazon.in.evil.test/dp/B123456789'},{link:'https://www.myntra.com/checkout'},{link:'javascript:alert(1)'}])
   assert.throws(()=>parseOffers([{...item,...patch}],now));
 assert.throws(()=>parseOffers([item,item],now));
});
test('expiry, freshness, future start, filters and follows',()=>{
 const rows=parseOffers([item,{...item,link:'https://www.flipkart.com/fixture/p/itm123?pid=AAA',event:'Holi'},{...item,link:'https://www.myntra.com/handbags/a+b/shoulder-bag/12345678/buy',category:'Bags'}],now);
 const {offers}=catalog(rows,now);
 assert.equal(offers.length,3);assert.equal(catalog(rows,now+86400000).expired,3);assert.equal(catalog(rows,now+21600001).stale,3);
 assert.equal(catalog([{...item,starts_at:now+1}],now).pending,1);
 assert.equal(filterDeals(offers,'Myntra','Bags','Diwali',[],[]).length,1);
 assert.equal(filterDeals(offers,'','','',['Bags'],['Holi'])[0].store,'Flipkart');
});
test('bag and plus in public slugs, sensitive routes and encoded separators',()=>{
 for(const x of ['handbags/brand+co/shoulder-bag','handbags/brand%2Bco/shoulder+bag','tshirts/a%20b/cotton'])assert.ok(shoppingPage('https://www.myntra.com/'+x+'/12345678/buy'));
 for(const x of ['bag','bag/checkout','billing','login','profile','payments','address','checkout/foo/bar/12345678/buy','tshirts/a%252Fb/cotton/12345678/buy','tshirts/%6Cogin/cotton/12345678/buy'])assert.equal(shoppingPage('https://www.myntra.com/'+x),false);
});

test('planning label survives an update without inventing an offer',async()=>{
 const {record}=await import('./extension/core.mjs');
 const data={url:'https://www.myntra.com/handbags/a+b/canvas-bag/12345678/buy',variant:'Black',price:20000,target:15000};
 const saved=record([],data);saved.row.plan='Diwali';
 const rows=record(saved.rows,{...data,price:14000}).rows;
 const drops=observed(rows);
 assert.equal(drops[0].event,'Diwali');assert.equal(drops[0].percent,'30%');
 assert.equal(filterDeals(drops,'Myntra','Bags','Diwali',[],[]).length,1);
 assert.equal(filterDeals(drops,'','','Holi',[],[]).length,0);
});
