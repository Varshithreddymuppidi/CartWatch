// Import only user-prepared, data-minimized purchase counts. No order IDs or raw file retention.
import {categories} from './interests.mjs';
import {kinds} from './deal-engine.mjs';
const recognized=[...categories,...Object.values(kinds).flat()];
const allowed=new Map(recognized.map(x=>[x.toLowerCase(),x]));
export function cleanImported(input){
 const result={};
 if(!input||typeof input!=='object')return result;
 for(const label of recognized){
  const count=input[label];
  if(Number.isInteger(count)&&count>0&&count<=10000)result[label]=count;
 }
 return result;
}
export function parseHistory(csv){
 if(typeof csv!=='string'||csv.length>100000)throw Error('Use a small CSV (100 KB maximum).');
 const lines=csv.replace(/^\uFEFF/,'').trim().split(/\r?\n/).filter(x=>x.trim());
 if(lines.shift()?.toLowerCase().replace(/\s/g,'')!=='product_type,quantity')throw Error('Use the template: product_type,quantity. No extra personal columns.');
 if(!lines.length||lines.length>1000)throw Error('Enter 1–1000 purchase-type rows.');
 const result={};
 for(const [index,line] of lines.entries()){
  const parts=line.split(',').map(x=>x.trim());
  const label=allowed.get(parts[0]?.toLowerCase()),quantity=Number(parts[1]);
  if(parts.length!==2||!label||!/^\d+$/.test(parts[1])||!Number.isInteger(quantity)||quantity<1||quantity>10000)throw Error('Invalid product type or quantity on row '+(index+2)+'.');
  const total=(result[label]||0)+quantity;
  if(total>10000)throw Error('Quantity limit exceeded for '+label+'.');
  result[label]=total;
 }
 return result;
}
export function mergedProfile(confirmed,imported){
 const map=new Map(confirmed.map(x=>[x.type,x.count]));
 for(const [type,count] of Object.entries(cleanImported(imported)))map.set(type,Math.max(map.get(type)||0,count));
 return [...map].map(([type,count])=>({type,count})).sort((a,b)=>b.count-a.count||a.type.localeCompare(b.type));
}
