import test from 'node:test';
import assert from 'node:assert/strict';
import {profileFor,orderFirst,orderPage} from './extension/orders.mjs';
import {parseOrders} from './extension/purchase-import.mjs';
test('order reader accepts only Myntra order list routes',()=>{
 for(const p of ['/my/orders','/orders/','/my/orders?ref=menu'])assert.ok(orderPage('https://www.myntra.com'+p));
 for(const p of ['/checkout','/my/orders/1234','/orders/returns','/my/account','/login'])assert.ok(!orderPage('https://www.myntra.com'+p));
 assert.ok(!orderPage('https://example.com/my/orders'));
});
test('status CSV excludes uncertain, cancelled and returned rows and preserves old format',()=>{
 const s='product_type,quantity,status\nShoes,2,Delivered\nShoes,1,Completed\nTops,2,Cancelled\nShoes,1,Returned\nBags,3,Pending';
 assert.deepEqual(parseOrders(s),{Shoes:3});
 assert.deepEqual(parseOrders('product_type,quantity\nShoes,2'),{Shoes:2});
 assert.throws(()=>parseOrders('product_type,quantity,status\nTops,1,Not delivered'));
 assert.throws(()=>parseOrders('product_type,quantity,status,address\nTops,1,Delivered,private'));
});
test('previous purchase types lead, then related categories, then every remaining eligible deal',()=>{
 const offer=(title,group,amount,event='')=>({group,title,event,before:100,amount,checked:42});
 const items=[offer('Backpack','Bags',70,'Diwali'),offer('Formal shoes','Footwear',55),offer('Running shoes','Footwear',5),offer('Jeans','Bottoms',60)];
 const p=profileFor([],{'Running shoes':3},{'Running shoes':2});
 assert.deepEqual(p,[{type:'Running shoes',count:3}]);
 const ranked=orderFirst(items,p,['Diwali'],['Bags']);
 assert.deepEqual(ranked.map(x=>x.title),['Running shoes','Formal shoes','Backpack','Jeans']);
 assert.deepEqual(ranked.map(x=>x.tier),[2,1,0,0]);
 assert.equal(orderFirst(items,[])[0].title,'Backpack');
});
test('confirmed purchases count, views alone never count as orders',()=>{
 const r={id:'12345678|m',url:'https://www.myntra.com/tshirts/demo/polo-shirt/12345678/buy'};
 assert.deepEqual(profileFor([r],{},{}),[]);
 assert.deepEqual(profileFor([{...r,bought:true}],{},{}),[{type:'Polo shirts',count:1}]);
});
