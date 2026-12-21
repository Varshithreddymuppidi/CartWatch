// Normalized offer matching, independent of any merchant network or account.
// The caller must supply authorized catalog records; this module makes no requests.
import {categories, category} from './interests.mjs';
export const kinds = {
  Tops: ['Polo shirts','T-shirts','Shirts','Hoodies','Jackets'],
  Footwear: ['Running shoes','Sneakers','Formal shoes','Sandals','Shoes'],
  Bottoms: ['Jeans','Trousers','Shorts','Joggers'],
  Dresses: ['Dresses'], Bags: ['Backpacks','Handbags','Bags'],
  Accessories: ['Watches','Sunglasses','Belts']
};
export function specificType(row,title){
  const group=row.category||category(row.url);
  if(!categories.includes(group))return '';
  let path=title?.toLowerCase();
  if(!path)try{path=new URL(row.url).pathname.toLowerCase().split('/').slice(1,4).join(' ')}catch{return group}
  const patterns={
    Tops:[[/\bpolo\b/, 'Polo shirts'],[/\btshirts\b|\bt-shirts?\b/,'T-shirts'],[/\bshirts?\b/,'Shirts'],[/\bhoodies?\b/,'Hoodies'],[/\bjackets?\b/,'Jackets']],
    Footwear:[[/\brunning\b/,'Running shoes'],[/\bsneakers?\b/,'Sneakers'],[/\bformal\b/,'Formal shoes'],[/\bsandals?\b/,'Sandals'],[/\bshoes?\b/,'Shoes']],
    Bottoms:[[/\bjeans\b/,'Jeans'],[/\btrousers\b/,'Trousers'],[/\bshorts\b/,'Shorts'],[/\bjoggers\b/,'Joggers']],
    Dresses:[[/\bdresses\b/,'Dresses']], Bags:[[/\bbackpacks\b/,'Backpacks'],[/\bhandbags\b/,'Handbags'],[/\bbags\b/,'Bags']],
    Accessories:[[/\bwatches\b/,'Watches'],[/\bsunglasses\b/,'Sunglasses'],[/\bbelts\b/,'Belts']]
  };
  return patterns[group]?.find(([pattern])=>pattern.test(path))?.[1]||group;
}
export function purchaseTypes(rows){
  const sets=new Map();
  for(const row of rows){
    if(row.bought!==true)continue;
    const type=specificType(row),id=row.id?.split('|')[0];
    if(!type||!id)continue;
    if(!sets.has(type))sets.set(type,new Set());
    sets.get(type).add(id);
  }
  return [...sets].map(([type,set])=>({type,count:set.size})).sort((a,b)=>b.count-a.count||a.type.localeCompare(b.type));
}
export function matchDeals(offers, {rows=[], follows=[], imported={}, minDiscount=25, now=Date.now(), mode='demo'}={}){
  if(!Number.isInteger(minDiscount)||minDiscount<1||minDiscount>90)return [];
  const profile=new Map(purchaseTypes(rows).map(x=>[x.type,x.count]));
  for(const label of [...categories,...Object.values(kinds).flat()]){
    const count=imported?.[label];
    if(Number.isInteger(count)&&count>0&&count<=10000)profile.set(label,Math.max(profile.get(label)||0,count));
  }
  const seen=new Set(), output=[];
  for(const offer of offers){
    if(!offer||offer.mode!==mode||!['demo','live'].includes(mode)||offer.inStock!==true)continue;
    if(typeof offer.id!=='string'||!offer.id||typeof offer.merchant!=='string'||!offer.merchant||typeof offer.title!=='string')continue;
    if(!categories.includes(offer.group)||!kinds[offer.group]?.includes(offer.type))continue;
    if(!Number.isSafeInteger(offer.price)||!Number.isSafeInteger(offer.referencePrice)||offer.price<=0||offer.referencePrice<=offer.price)continue;
    if(!Number.isSafeInteger(offer.checkedAt)||!Number.isSafeInteger(offer.expiresAt)||offer.checkedAt>now||now-offer.checkedAt>6*3600000||offer.expiresAt<=now)continue;
    const discount=Math.floor(100*(offer.referencePrice-offer.price)/offer.referencePrice);
    const count=profile.get(offer.type)||profile.get(offer.group)||0, followed=follows.includes(offer.group);
    if(discount<minDiscount||(!count&&!followed))continue;
    const key=JSON.stringify([offer.merchant,offer.id,offer.variant||'']);
    if(seen.has(key))continue;seen.add(key);
    output.push({...offer,key,discount,count,reason:count?'Confirmed purchase category':'Explicit follow'});
  }
  return output.sort((a,b)=>b.count-a.count||b.discount-a.discount||a.key.localeCompare(b.key));
}
// Caller can persist the returned ledger only after successfully sending alerts.
// No demo notification ever becomes a real desktop alert; explicit opt-in required.
export function selectAlerts(matches, {enabled=false,seen={},limit=3,now=Date.now()}={}){
  if(!enabled)return [];
  const used=new Set();
  return matches.filter(o=>{
    if(o.mode!=='live'||used.has(o.key))return false;
    const prev=seen[o.key];
    if(prev&&now-prev.time<86400000&&o.price>=prev.price)return false;
    used.add(o.key);return true;
  }).slice(0,Math.max(0,Math.min(3,limit)));
}
export function previewOffers(now=Date.now()){
  return [['polo','Polo shirts','Tops','Cotton polo',149900,89900],['run','Running shoes','Footwear','Running shoes',299900,199900],['bag','Backpacks','Bags','Canvas backpack',200000,100000]].map(([id,type,group,title,referencePrice,price])=>({id,mode:'demo',merchant:'Fictional shop',type,group,title,price,referencePrice,inStock:true,checkedAt:now,expiresAt:now+86400000}));
}
