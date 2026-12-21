export const access={origins:['https://www.myntra.com/*']};
const groups={
  Footwear:'shoes sneakers flats heels sandals flipflops loafers boots footwear',
  Tops:'shirts tshirts tops kurtas sweatshirts sweaters jackets hoodies',
  Bottoms:'jeans trousers shorts skirts trackpants joggers',
  Dresses:'dresses jumpsuits',
  Bags:'backpacks handbags bags wallets',
  Accessories:'watches sunglasses belts caps'
};
export const categories=Object.keys(groups);
export const today=()=>Math.floor(Date.now()/86400000);
export function category(raw){
  try{
    const u=new URL(raw);
    if(u.origin!=='https://www.myntra.com'||u.username||u.password)return '';
    if(/%(?:2f|5c)/i.test(u.pathname))return '';const path=decodeURIComponent(u.pathname);
    if(/%(?:2f|5c)/i.test(path))return '';
    const match=path.match(/^\/([a-z-]+)\/[a-z0-9+_.& -]+\/[a-z0-9+_.& -]+\/\d{5,}\/buy\/?$/i);
    if(!match||/\b(login|account|cart|checkout|payment|payments|billing|orders?|address|profile|wishlist|password)\b/i.test(path))return '';
    const segment=match[1].toLowerCase().replace(/-/g,'');
    return categories.find(k=>groups[k].split(' ').some(x=>segment===x||
      ['casual','running','sports','formal','walking','training','outdoor'].some(p=>segment===p+x)))||'';
  }catch{return '';}
}
export function recent(map={},day=today()){
  return Object.fromEntries(categories.filter(c=>Number.isInteger(map[c])&&day>=map[c]&&day-map[c]<30).map(c=>[c,map[c]]));
}
// Use only explicit, local purchase confirmations. Never infer orders from browsing.
export function purchaseProfile(rows){
  const counts=new Map(), distinct=new Map();
  for(const row of rows){
    const group=row.category||category(row.url);
    if(row.bought!==true||!categories.includes(group))continue;
    const key=group;
    if(!distinct.has(key))distinct.set(key,new Set());
    // Different sizes of one listing should not inflate a category.
    const id=row.id?.split('|')[0]||row.url;
    if(id)distinct.get(key).add(id);
  }
  for(const [group,ids] of distinct)counts.set(group,ids.size);
  return [...counts].map(([group,count])=>({group,count})).sort((a,b)=>b.count-a.count||a.group.localeCompare(b.group));
}
export function digest(rows,follows,views){
  const bought=new Map(purchaseProfile(rows).map(({group,count})=>[group,count]));
  return rows.flatMap(row=>{
    const last=row.observations.at(-1),prev=row.observations.at(-2);
    const group=row.category||category(row.url);
    const purchaseCount=bought.get(group)||0;
    const rank=follows.includes(group)?3:purchaseCount?2:Object.hasOwn(views,group)?1:0;
    if(!rank||row.paused||row.bought||!prev||last.price>=prev.price||last.price>row.target)return [];
    return [{row,group,rank,purchaseCount,drop:prev.price-last.price,last}];
  }).sort((a,b)=>b.rank-a.rank||b.purchaseCount-a.purchaseCount||b.drop-a.drop||b.last.time-a.last.time);
}
