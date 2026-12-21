import {kinds,purchaseTypes,specificType} from './deal-engine.mjs';
import {mergedProfile,cleanImported} from './purchase-import.mjs';

export const orderPage=url=>/^https:\/\/www\.myntra\.com\/(?:my\/)?orders\/?(?:[?#].*)?$/.test(url);

// Self-contained for Chrome scripting. No requests, scrolling or page-wide text.
export function visibleDeliveries(){
  if(location.origin!=='https://www.myntra.com'||!/^\/(?:my\/)?orders\/?$/.test(location.pathname))return [];
  const cards=document.querySelectorAll('[data-order-item],[data-testid="order-item"],.order-item,.order-item-card,.orderItem,.orderCard');
  const items=new Map();
  const shown=node=>node.getClientRects().length&&getComputedStyle(node).visibility==='visible'&&
    !node.closest('[hidden],[aria-hidden="true"]');
  for(const card of [...cards].slice(0,250)){
    if(!shown(card))continue;
    const states=card.querySelectorAll('[data-order-status],[data-testid="order-status"],.order-status,.orderStatus,.delivery-status');
    if(states.length!==1||!shown(states[0])||!/^delivered$/i.test(states[0].innerText.trim()))continue;
    const products=new Map();
    for(const a of card.querySelectorAll('a[href]')){
      if(!shown(a))continue;
      let u;try{u=new URL(a.href);}catch{continue;}
      if(u.origin!==location.origin||u.username||u.password)continue;
      const m=u.pathname.match(/^\/([a-z-]+)\/[a-z0-9+_.%& -]+\/([a-z0-9+_.%& -]+)\/(\d{5,})\/buy\/?$/i);
      if(m)products.set(m[3],m[1]+' '+m[2]);
    }
    if(products.size===1)for(const [id,label] of products)items.set(id,label.slice(0,300));
  }
  // Only return recognized clothing/accessory classes to the popup.
  const labels=['Running shoes','Formal shoes','Polo shirts','T-shirts','Sneakers','Sandals','Shoes','Shirts','Hoodies','Jackets','Jeans','Trousers','Shorts','Joggers','Dresses','Backpacks','Handbags','Watches','Sunglasses','Belts','Bags','Tops'];
  const counts={};
  for(const raw of items.values()){
    const words=raw.toLowerCase().replace(/[^a-z]+/g,' ').trim().split(' ');
    const type=labels.find(label=>{
      const word=label.toLowerCase().replace(/[- ]/g,'');
      const single=word.replace(/(ch|ss)es$/,'$1').replace(/(?<!s)s$/,'');
      return words.some((x,i)=>[word,single].includes(x)||[word,single].includes(x+words[i+1]))||
        (word==='poloshirts'&&words.includes('polo')&&words.some(x=>['tshirts','tshirt','shirt','shirts'].includes(x)));
    });
    if(type)counts[type]=(counts[type]||0)+1;
  }
  return counts;
}

export function profileFor(rows,imports,read){
  const source=cleanImported(imports);
  for(const [key,count] of Object.entries(cleanImported(read)))source[key]=Math.max(source[key]||0,count);
  return mergedProfile(purchaseTypes(rows),source);
}
function itemType(item){
  const names=kinds[item.group]||[];
  const name=specificType({category:item.group},item.title);
  if(names.includes(name))return name;
  return item.row?specificType(item.row):item.group;
}
export function orderFirst(items,profile,plans=[],following=[]){
  const counts=new Map(profile.map(({type,count})=>[type,count]));
  return items.map(item=>{
    const type=itemType(item);
    const exact=type!==item.group&&counts.get(type)||0;
    const related=Math.max(counts.get(item.group)||0,...(kinds[item.group]||[]).map(t=>counts.get(t)||0));
    const tier=exact?2:related?1:0;
    return {...item,tier,weight:exact||related,reason:exact?'Previously bought · '+type:related?'Related to your orders · '+item.group:''};
  }).sort((a,b)=>b.tier-a.tier||b.weight-a.weight||
    Number(plans.includes(b.event))-Number(plans.includes(a.event))||
    Number(following.includes(b.group))-Number(following.includes(a.group))||
    b.amount/b.before-a.amount/a.before||b.checked-a.checked||b.amount-a.amount);
}
