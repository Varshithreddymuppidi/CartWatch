import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHistory,cleanImported,mergedProfile} from './extension/purchase-import.mjs';
import {previewOffers,matchDeals} from './extension/deal-engine.mjs';
test('normalized purchase import validates only supported types and counts',()=>{
 const data=parseHistory('product_type,quantity\nRunning shoes,3\nPolo shirts,2\nrunning shoes,1');
 assert.deepEqual(data,{'Running shoes':4,'Polo shirts':2});
 for(const invalid of ['product_type,quantity,email\nShoes,3,abc@example.com','product_type,quantity\nunknown,3','product_type,quantity\nShoes,-1','product_type,quantity\nShoes,2.5'])assert.throws(()=>parseHistory(invalid));
 assert.deepEqual(cleanImported({Shoes:3,unknown:5,'Running shoes':0}),{Shoes:3});
});
test('imported profile matches categories locally and does not double-count confirmations',()=>{
 const imports={'Running shoes':4,'Polo shirts':2};
 assert.deepEqual(mergedProfile([{type:'Running shoes',count:2}],imports),[{type:'Running shoes',count:4},{type:'Polo shirts',count:2}]);
 const now=1700000000000;
 assert.deepEqual(matchDeals(previewOffers(now),{imported:imports,now}).map(x=>x.type),['Running shoes','Polo shirts']);
 assert.deepEqual(matchDeals(previewOffers(now),{imported:{},now}),[]);
});
