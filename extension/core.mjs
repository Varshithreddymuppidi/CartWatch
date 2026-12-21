export const rupees=c=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:c%100?2:0}).format(c/100);
export function listing(raw){
  try {
    const u=new URL(raw);
    const m=u.pathname.match(/\/(\d{5,})\/buy\/?$/);
    if(u.protocol!=='https:'||u.username||u.password||u.port||!['www.myntra.com','myntra.com'].includes(u.hostname)||!m)return null;
    return {id:m[1],url:'https://www.myntra.com'+u.pathname.replace(/\/$/,'')};
  } catch { return null; }
}
export function paise(input){
  const raw=String(input??'').trim().replace(/^₹\s*/,'');
  if(!/^(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{2})*,[0-9]{3})(?:\.[0-9]{1,2})?$/.test(raw))return null;
  const n=Math.round(Number(raw.replaceAll(',',''))*100);
  return Number.isSafeInteger(n)&&n>0&&n<=1000000000?n:null;
}
export function record(rows,{url,title,variant,price,target,source='manual',time=Date.now()}){
  const p=listing(url), v=String(variant??'').trim().replace(/\s+/g,' ').slice(0,80);
  if(!p||!v||!Number.isSafeInteger(price)||price<=0||price>1000000000||!Number.isSafeInteger(target)||target<=0||target>1000000000)throw Error('Use a Myntra product link, exact variant, and valid prices.');
  const id=p.id+'|'+v.toLowerCase(), old=rows.find(x=>x.id===id);
  const prior=old?.observations.at(-1), reached=!!prior&&prior.price>target&&price<=target&&price<prior.price;
  const observations=(prior?.price===price&&prior.source===source?old.observations:[...(old?.observations??[]),{price,time,source}]).slice(-40);
  const row={...p,id,plan:old?.plan||"",paused:!!old?.paused,bought:!!old?.bought,category:old?.category||"",checked:time,variant:v,title:String(title||'Myntra item').trim().slice(0,120)||'Myntra item',first:old?.first??price,target,observations};
  return {rows:[row,...rows.filter(x=>x.id!==id)].slice(0,60),row,reached};
}

export function summarize(row){
  const observations=row.observations;
  const values=observations.map(o=>o.price);
  const latest=observations.at(-1).price;
  return {latest,low:Math.min(row.first,...values),difference:latest-row.first,count:values.length,targetReached:latest<=row.target};
}

export function chartPoints(observations,width=300,height=48){
  if(!observations.length)return [];
  const values=observations.map(o=>o.price);
  const low=Math.min(...values),high=Math.max(...values),range=high-low;
  const first=observations[0].time,last=observations.at(-1).time;
  return observations.map((o,i)=>[
    values.length===1?width/2:4+(width-8)*(last>first?Math.max(0,Math.min(1,(o.time-first)/(last-first))):i/(values.length-1)),
    range?4+(height-8)*(high-o.price)/range:height/2
  ]);
}
