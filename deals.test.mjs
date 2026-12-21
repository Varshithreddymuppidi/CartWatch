import test from 'node:test';
import assert from 'node:assert/strict';
import {purchaseTypes,matchDeals,selectAlerts,previewOffers} from './extension/deal-engine.mjs';
const now=1700000000000;
const row=(id,slug,bought=true)=>({id:id+'|L',bought,url:'https://www.myntra.com/tshirts/example/'+slug+'/'+id+'/buy'});
const rows=[row('123456','cotton-polo'),row('123456','cotton-polo'),row('234567','regular-tshirt',false)];
test('learns distinct explicitly bought product types without mistaking views for purchases',()=>{
 assert.deepEqual(purchaseTypes(rows),[{type:'Polo shirts',count:1}]);
 const matches=matchDeals(previewOffers(now),{rows,now});
 assert.deepEqual(matches.map(x=>x.type),['Polo shirts']);
 assert.equal(matches[0].discount,40);
});
test('rejects unrelated offers, stale records, expired promotions and missing stock',()=>{
 const [offer]=previewOffers(now);
 for(const bad of [{...offer,type:'T-shirts'},{...offer,checkedAt:now-7*3600000},{...offer,expiresAt:now},{...offer,inStock:false},{...offer,price:offer.referencePrice},{...offer,price:140000}])
  assert.deepEqual(matchDeals([bad],{rows,now}),[]);
 assert.equal(matchDeals([offer,offer],{rows,now}).length,1);
});
test('demo never creates a real notification, and live notifications require consent, avoid spam',()=>{
 const demo=matchDeals(previewOffers(now),{rows,now});
 assert.deepEqual(selectAlerts(demo,{enabled:true,now}),[]);
 const live=matchDeals(previewOffers(now).map(x=>({...x,mode:'live'})),{rows,mode:'live',now});
 assert.deepEqual(selectAlerts(live,{now}),[]);
 assert.equal(selectAlerts(live,{enabled:true,now}).length,1);
 const seen={[live[0].key]:{price:live[0].price,time:now}};
 assert.deepEqual(selectAlerts(live,{enabled:true,now,seen}),[]);
});
