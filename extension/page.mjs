// Injected into the current tab only after an explicit toolbar action.
export function readVisibleProduct(){
  const clean=s=>String(s??'').trim().replace(/\s+/g,' ');
  const d=document;
  const exact=d.querySelector('h1.pdp-title')?.textContent;
  const subtitle=d.querySelector('h1.pdp-name')?.textContent;
  const title=clean([exact,subtitle].filter(Boolean).join(' ')||d.querySelector('meta[property="og:title"]')?.content||d.querySelector('h1')?.textContent).slice(0,120);
  const size=clean(d.querySelector('button.size-buttons-size-button-selected p')?.textContent||d.querySelector('button.size-buttons-size-button-selected')?.textContent||d.querySelector('button[aria-pressed=true][data-size]')?.getAttribute('data-size')).slice(0,40);
  const colour=clean(d.querySelector('meta[property="product:color"]')?.content||d.querySelector('meta[itemprop="color"]')?.content).slice(0,40);
  const primary=clean(d.querySelector('.pdp-price strong')?.textContent||d.querySelector('.pdp-price')?.textContent);
  const meta=clean(d.querySelector('meta[property="product:price:amount"]')?.content);
  const currency=clean(d.querySelector('meta[property="product:price:currency"]')?.content);
  // Never pull a number out of a range, an MRP discount string or checkout text.
  const raw=primary||(!currency||currency==='INR'?meta:'');
  const price=/^(?:₹\s*)?[0-9][0-9,]*(?:\.[0-9]{1,2})?$/.test(raw)?raw:'';
  return {url:location.href,title,size,colour,price,source:primary?'product price':'product metadata'};
}

export function paintShelf(input){
  // Recheck after script injection: redirects or a changed active tab must not receive the panel.
  if(location.origin!==input.origin||location.pathname.replace(/\/$/,'')!==input.path)return 'changed';
  const key='cartwatch-price-shelf-v2';
  const prior=document.getElementById(key);
  if(prior?.shadowRoot){prior.remove();return 'hidden';}
  if(prior)return 'unavailable';
  const host=document.createElement('div');host.id=key;
  for(const [k,v] of Object.entries({all:'initial',position:'fixed',bottom:'20px',right:'20px',width:'min(345px, calc(100vw - 40px))',zIndex:'2147483647'}))host.style.setProperty(k.replace(/[A-Z]/g,m=>'-'+m.toLowerCase()),v,'important');
  const s=host.attachShadow({mode:'open'});
  const make=(tag,t,css)=>{const n=document.createElement(tag);n.textContent=t;n.style.cssText=css||'';return n;};
  const card=make('aside','','background:#153b2e;color:#f6f8ec;border:1px solid #8dbc9b;border-radius:18px;padding:16px;box-shadow:0 12px 48px #0005;font:14px/1.45 system-ui,sans-serif;');
  card.setAttribute('aria-label','CartWatch price comparison');
  const top=make('div','','display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;');
  const brand=make('strong','','display:flex;align-items:center;gap:7px;color:#fff;font-size:16px;');
  // Inline the local logo geometry so the page needs no access to extension files.
  const ns='http://www.w3.org/2000/svg', mark=document.createElementNS(ns,'svg');
  mark.setAttribute('viewBox','0 0 64 64');
  mark.setAttribute('aria-hidden','true');
  mark.style.cssText='width:30px;height:30px';
  for(const [type,attrs] of [["path", {"fill": "#11523e", "stroke": "#b5efcc", "stroke-width": "2", "d": "M5 12Q5 5 12 5H33Q37 5 40 8L59 27Q65 33 59 39L39 59Q33 65 27 59L8 40Q5 37 5 33Z"}], ["circle", {"cx": "16", "cy": "16", "r": "4.5", "fill": "#fff"}], ["path", {"fill": "none", "stroke": "#bcf7c7", "stroke-width": "6", "stroke-linecap": "round", "stroke-linejoin": "round", "d": "M15 29L24 38L33 29L44 40M34 40H44V30"}]]){
    const part=document.createElementNS(ns,type);
    for(const [key,value] of Object.entries(attrs))part.setAttribute(key,value);
    mark.append(part);
  }
  brand.append(mark,make('span','CartWatch'));top.append(brand);
  const close=make('button','Close','background:#234c3d;color:#f6f8ec;border:1px solid #80aa98;border-radius:7px;padding:4px 9px;cursor:pointer;font:inherit;');
  close.type='button';close.addEventListener('click',()=>host.remove());top.append(close);card.append(top);
  card.append(make('div',input.title,'font-weight:750;font-size:19px;overflow-wrap:anywhere;'));
  card.append(make('p',input.current,'margin:6px 0 8px;font-weight:650;color:#c6f6d9;'));
  if(input.rows.length){
    for(const row of input.rows)card.append(make('div',row,'background:#1e3f33;padding:7px 9px;border-radius:8px;margin-top:5px;overflow-wrap:anywhere;'));
  }else card.append(make('p','No saved variants for this product. Open the toolbar popup to save one.','margin:5px 0;'));
  card.append(make('div','Saved prices are confirmed observations, not checkout quotes.','color:#b7d0c3;margin-top:9px;font-size:12px;'));
  s.append(card);document.documentElement.append(host);return 'visible';
}
