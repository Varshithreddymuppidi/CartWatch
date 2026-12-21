import {categories,category} from './interests.mjs';
import {shoppingPage} from './shopping-widget.mjs';
export const seasons=['Diwali','Festive season','Republic Day','Holi','Onam'];
export const stores=['Myntra','Amazon','Flipkart'];
const validPrice=p=>Number.isSafeInteger(p)&&p>0&&p<=1000000000;
const hour=3600000;
export function savings(before,price){
  if(!validPrice(before)||!validPrice(price)||before<=price)return null;
  const amount=before-price, tenths=Math.floor(amount*1000/before);
  return {amount,percent:tenths?tenths/10+'%':'<0.1%'};
}
export function observed(rows,now=Date.now()){
  return rows.flatMap(row=>{
    const [prev,last]=row.observations.slice(-2);
    if(!shoppingPage(row.url)||!new URL(row.url).pathname.match(/\/buy\/?$/)||!last||row.bought||row.paused||prev.source==='demo'||last.source==='demo')return [];
    const diff=savings(prev.price,last.price), checked=row.checked??last.time;
    if(!diff||!Number.isSafeInteger(checked)||checked>now||checked<last.time||last.time<prev.time)return [];
    return [{...diff,row,event:seasons.includes(row.plan)?row.plan:'',store:'Myntra',group:row.category||category(row.url)||'Unclassified',
      title:row.title,variant:row.variant,price:last.price,before:prev.price,checked,baseline:prev.time,
      target:row.target,url:row.url}];
  }).sort((a,b)=>b.checked-a.checked||b.amount-a.amount);
}
function productUrl(raw){
  if(typeof raw!=='string'||raw.length>500||!/^https:\/\/[a-z.]+\/[a-zA-Z0-9_+./%-]+(?:\?pid=[A-Z0-9]{3,40})?$/.test(raw))return '';
  const u=new URL(raw);
  if(u.href!==raw||u.pathname.includes('//'))return '';
  if(u.host==='www.myntra.com'&&shoppingPage(raw)&&/\/buy\/?$/.test(u.pathname)&&!u.search)return 'Myntra';
  if(u.host==='www.amazon.in'&&/^\/dp\/[A-Z0-9]{10}\/?$/.test(u.pathname)&&!u.search)return 'Amazon';
  if(u.host==='www.flipkart.com'&&/^\/[a-z0-9_-]+\/p\/[a-z0-9_-]+\/?$/i.test(u.pathname))return 'Flipkart';
  return '';
}
const safe=(s,len)=>typeof s==='string'&&s.trim()===s&&s.length>0&&s.length<=len&&!/[\p{Cc}\p{Cf}<>]/u.test(s);
const fields=['title','variant','category','link','price','sale_price','currency','availability','checked_at','starts_at','ends_at','event'];
export function parseOffers(json,now=Date.now()){
  if(!Array.isArray(json)||!json.length||json.length>80)throw Error('Choose a JSON array with 1–80 offers.');
  const seen=new Set();
  return json.map((o,i)=>{
    const fail=()=>{throw Error('Invalid or duplicate offer at row '+(i+1)+'. Check fields, link and price dates.');};
    if(!o||Object.keys(o).some(k=>!fields.includes(k))||!safe(o.title,100)||!safe(o.variant,80)||
      !categories.includes(o.category)||o.currency!=='INR'||o.availability!=='in_stock'||!savings(o.price,o.sale_price)||
      !(o.event===''||seasons.includes(o.event)))fail();
    const store=productUrl(o.link);
    const key=o.link+'|'+o.variant.toLowerCase();
    if(!store||seen.has(key))fail();
    seen.add(key);
    for(const t of [o.checked_at,o.starts_at,o.ends_at])if(!Number.isSafeInteger(t)||t<1||t>8640000000000000)fail();
    if(o.checked_at>now||o.starts_at>=o.ends_at||o.checked_at>=o.ends_at)fail();
    return o;
  });
}
export function catalog(items,now=Date.now()){
  let expired=0,stale=0,pending=0;
  const offers=[];
  for(const o of items){
    if(o.ends_at<=now){expired++;continue;}
    if(o.starts_at>now){pending++;continue;}
    if(o.checked_at>now||now-o.checked_at>6*hour){stale++;continue;}
    offers.push({...savings(o.price,o.sale_price),store:productUrl(o.link),group:o.category,title:o.title,
      variant:o.variant,price:o.sale_price,before:o.price,checked:o.checked_at,event:o.event,ends:o.ends_at,url:o.link});
  }
  return {offers,expired,stale,pending};
}
export function filterDeals(items,store,group,event,followed,plans){
  return items.filter(o=>(!store||o.store===store)&&(!group||o.group===group)&&(!event||o.event===event))
    .sort((a,b)=>Number(plans.includes(b.event))-Number(plans.includes(a.event))||
      Number(followed.includes(b.group))-Number(followed.includes(a.group))||b.checked-a.checked);
}
