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
    const match=u.pathname.match(/^\/([a-z-]+)\/[a-z0-9-]+\/[a-z0-9-]+\/\d{5,}\/buy\/?$/i);
    if(!match||/\b(login|account|cart|checkout|payment|payments|billing|orders?|address|profile|wishlist|password)\b/i.test(u.pathname))return '';
    const segment=match[1].toLowerCase().replace(/-/g,'');
    return categories.find(k=>groups[k].split(' ').some(x=>segment===x||
      ['casual','running','sports','formal','walking','training','outdoor'].some(p=>segment===p+x)))||'';
  }catch{return '';}
}
export function recent(map={},day=today()){
  return Object.fromEntries(categories.filter(c=>Number.isInteger(map[c])&&day>=map[c]&&day-map[c]<30).map(c=>[c,map[c]]));
}
export function digest(rows,follows,views){
  return rows.flatMap(row=>{
    const last=row.observations.at(-1),prev=row.observations.at(-2);
    const group=row.category||category(row.url);
    const rank=follows.includes(group)?2:Object.hasOwn(views,group)?1:0;
    if(!rank||row.paused||!prev||last.price>=prev.price||last.price>row.target)return [];
    return [{row,group,rank,drop:prev.price-last.price,last}];
  }).sort((a,b)=>b.rank-a.rank||b.drop-a.drop||b.last.time-a.last.time);
}
