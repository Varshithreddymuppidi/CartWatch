// Only public shopping pages. Read displayed prices only on a price-check click.
export function shoppingPage(raw){
 try{
  const u=new URL(raw);
  if(/%(?:2f|5c)/i.test(u.pathname))return false;const path=decodeURIComponent(u.pathname);
  if(u.origin!=='https://www.myntra.com'||u.username||u.password||/[%\\]/.test(path))return false;
  if(/^\/bag(?:\/|$)/i.test(path)||/(?:^|[\/_+ -])(login|signin|account|profile|orders?|checkout|cart|billing|payments?|addresses?|address|auth|myaccount|register|signup|wishlist|password)(?:[\/_+ -]|$)/i.test(path))return false;
  return path==='/'||/^\/(men|women|kids|home-living|beauty|shop|search|[a-z+ -]+\/[a-z0-9+_.& -]+\/[a-z0-9+_.& -]+\/\d{5,}\/buy)\/?$/i.test(path)||/^\/(shirts|tshirts|shoes|jeans|dresses|sneakers|tops|jackets|handbags)\/?$/i.test(path);
 }catch{return false;}
}
// Chrome serializes this function for injection. Do not depend on module scope.
export function paintWidget(enabled){
 const id='cartwatch-shopping-widget';
 const old=document.getElementById(id);
 let path;try{path=decodeURIComponent(location.pathname)}catch{if(old?.dataset.cartwatchMounted==='true'){old.dispatchEvent(new Event('cartwatch-remove'));old.remove()}return 'hidden';}
 const safe=location.origin==='https://www.myntra.com'&&!location.username&&!location.password&&!/%(?:2f|5c)/i.test(location.pathname)&&!/[%\\]/.test(path)&&
 !/^\/bag(?:\/|$)/i.test(path)&&!/(?:^|[\/_+ -])(login|signin|account|profile|orders?|checkout|cart|billing|payments?|addresses?|address|auth|myaccount|register|signup|wishlist|password)(?:[\/_+ -]|$)/i.test(path)&&
 (path==='/'||/^\/(men|women|kids|home-living|beauty|shop|search|[a-z+ -]+\/[a-z0-9+_.& -]+\/[a-z0-9+_.& -]+\/\d{5,}\/buy)\/?$/i.test(path)||/^\/(shirts|tshirts|shoes|jeans|dresses|sneakers|tops|jackets|handbags)\/?$/i.test(path));
 if(!enabled||!safe){if(old?.dataset.cartwatchMounted==='true'){old.dispatchEvent(new Event('cartwatch-remove'));old.remove()}return 'hidden';}
 function placement(node){
  const box=node.getBoundingClientRect();
  if(box.width<40||box.height<40||box.left<0||box.right>innerWidth+1||box.top<0||box.bottom>innerHeight)return 'blocked';
  return document.elementFromPoint(box.right-28,box.top+20)===node?'visible':'blocked';
 }
 if(old)old.dispatchEvent(new Event("cartwatch-route"));
 if(old?.isConnected)return old.dataset.cartwatchMounted==='true'?placement(old):'blocked';
 const host=document.createElement('div');host.id=id;host.dataset.cartwatchMounted='true';
 host.style.cssText='all:initial!important;position:fixed!important;right:10px!important;top:clamp(74px,34vh,100vh - 74px)!important;transform:translateY(-50%)!important;display:block!important;z-index:2147483647!important;visibility:visible!important;opacity:1!important;pointer-events:auto!important';
 const root=host.attachShadow({mode:'closed'});
 function make(tag,parent,label=''){
  const el=document.createElement(tag);el.textContent=label;parent.append(el);return el;
 }
 const css=make('style',root);
 css.textContent=`
 *{box-sizing:border-box;font:inherit;color:inherit}
 [hidden]{display:none!important}
 nav,section{font:600 14px/1.45 system-ui,sans-serif;color:#102e28}
 nav{display:grid;justify-items:center;gap:7px}
 button{display:grid;place-items:center;border:none;background:#102e28;color:white;cursor:pointer;font-weight:700;padding:0}
 button:focus-visible{outline:3px solid #008868;outline-offset:3px}
 nav button{width:46px;height:46px;border-radius:50%;box-shadow:0 3px 12px #102e2830;border:2px solid white}
 nav button:first-child{color:#102e28;background:#b7f56d;border-color:#102e28}
 nav button:last-child,header button{width:28px;height:28px;background:white;color:#102e28;font-size:19px;border-radius:50%}
 svg{width:25px;height:25px}
 section{position:absolute;right:56px;top:0;width:min(300px,100vw - 76px);max-height:calc(65vh - 8px);overflow:auto;overscroll-behavior:contain;background:white;border:1px solid #dce7de;border-radius:21px;box-shadow:0 12px 42px #102e2830}
 header{display:flex;gap:8px;align-items:center;background:#102e28;color:white;padding:14px 16px;font-size:17px;letter-spacing:-.4px}
 header svg{color:#b7f56d}header button{margin-left:auto}
 div{padding:16px}
 small{color:#396856;font-size:11px;letter-spacing:1.2px}
 strong{display:block;font-size:27px;line-height:1.25;margin:5px 0;overflow-wrap:anywhere}
 p{font-size:13px;font-weight:500;color:#415a52;margin:6px 0 12px}
 b{display:block;border-radius:10px;padding:9px;background:#e5f7df;color:#16583d;font-size:13px}
 div button{width:100%;border-radius:12px;padding:11px;margin-top:8px}
 div button:first-of-type{background:#b7f56d;color:#102e28}
 @keyframes open{from{opacity:.25;transform:translateX(10px)}}
 @media(prefers-reduced-motion:no-preference){
 nav:not(.still) + section{animation:open .19s ease-out}
 nav:not(.still) button{transition:transform .14s}
 nav:not(.still) button:hover{transform:scale(1.06)}
 }`;
 const rail=make('nav',root);rail.setAttribute('aria-label','CartWatch');rail.className='still';
 chrome.storage.local?.get('motion').then(x=>rail.classList.toggle('still',x.motion==='off')).catch(()=>{});
 const tag='M3 4h10l9 9-9 9-10-10Z M7 8h.1 M10 11l2 3 4-2';
 function icon(parent,d){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 25 25');svg.setAttribute('aria-hidden','true');
  const line=document.createElementNS(svg.namespaceURI,'path');
  for(const [k,v] of Object.entries({d,stroke:'currentColor',fill:'none','stroke-width':2,'stroke-linejoin':'round','stroke-linecap':'round'}))line.setAttribute(k,v);
  svg.append(line);parent.prepend(svg);
 }
 function button(parent,title,label,fn){
  const b=make('button',parent,label);b.type='button';b.title=title;b.setAttribute('aria-label',title);
  b.addEventListener('click',e=>{if(e.isTrusted)fn()});return b;
 }
 const toggle=button(rail,'CartWatch · Price check','',()=>panel.hidden?show():close());icon(toggle,tag);
 toggle.setAttribute('aria-expanded','false');
 icon(button(rail,'Open CartWatch deals','',()=>launch('open')),'M4 4v17h17 M8 9l5 5 7-8 M15 6h5v5');
 button(rail,'Hide CartWatch on this page','×',remove);
 const panel=make('section',root);panel.hidden=true;panel.setAttribute('aria-label','CartWatch price check');
 const header=make('header',panel,'CartWatch');icon(header,tag);
 const dismiss=button(header,'Close price check','×',close);
 const body=make('div',panel);
 make('small',body,'MYNTRA  /  PRICE CHECK');
 const value=make('strong',body),saving=make('b',body),note=make('p',body);
 const track=button(body,'Track this product','Track this product',()=>launch('track'));
 button(body,'See my deals','See my deals',()=>launch('open'));
 const mounted=location.pathname;
 function amount(selector){
  const node=document.querySelector(selector);
  if(!node?.getClientRects().length)return 0;
  const raw=node.innerText.trim();
  if(!/^(?:MRP\s*)?₹\s*(?:\d{1,8}|\d{1,3}(?:,\d{2})*,\d{3})(?:\.\d{1,2})?$/i.test(raw))return 0;
  return Number(raw.replace(/[^0-9.]/g,''));
 }
 function show(){
  if(location.pathname!==mounted)return remove();
  const product=/\/\d{5,}\/buy\/?$/i.test(path);
  const price=product&&amount('.pdp-price strong, .pdp-price:not(:has(strong))');
  const mrp=price&&amount('.pdp-mrp s, .pdp-mrp:not(:has(s))');
  const money=n=>'₹'+n.toLocaleString('en-IN',{maximumFractionDigits:2});
  value.textContent=price?money(price):product?'Check the price':'Your deals';
  saving.hidden=!(mrp>price);
  saving.textContent=saving.hidden?'':money(mrp-price)+' below MRP of '+money(mrp)+' · '+Math.floor((mrp-price)*100/mrp)+'% off';
  note.textContent=product?(price?'Page price now. Confirm your size, colour and price before saving.':'Price unclear. Enter the price yourself when tracking this product.'):'Open a product for a price check or explore your recorded deals.';
  track.hidden=!product;panel.hidden=false;toggle.setAttribute('aria-expanded','true');dismiss.focus({preventScroll:true});
 }
 function close(){panel.hidden=true;toggle.setAttribute('aria-expanded','false');toggle.focus({preventScroll:true});}
 async function launch(widget){
  if(location.pathname!==mounted)return remove();
  try{if((await chrome.runtime.sendMessage({widget}))?.ok){close();return}}catch{}
  show();note.textContent='Open CartWatch from the Chrome toolbar. After an update, refresh this page.';
 }
 root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.stopPropagation();close()}});
 const onChange=(changes,area)=>{
  if(area!=='local')return;
  if(changes.motion)rail.classList.toggle('still',changes.motion.newValue==='off');
  if(changes.widgetEnabled?.newValue===false)remove();
 };
 function remove(){host.remove();chrome.storage.onChanged.removeListener(onChange)}
 chrome.storage.onChanged.addListener(onChange);
 host.addEventListener('cartwatch-remove',remove);
 host.addEventListener('cartwatch-route',()=>{if(location.pathname!==mounted)remove()});
 document.documentElement.append(host);
 return placement(host);
}
export function recordedDealCount(rows,now=Date.now()){
 if(!Array.isArray(rows))return 0;
 return rows.filter(r=>{
  const last=r.observations?.at(-1),prev=r.observations?.at(-2);
  const checked=r.checked??last?.time;
  return !r.paused&&!r.bought&&last&&prev&&last.source!=='demo'&&prev.source!=='demo'&&
    Number.isSafeInteger(checked)&&checked<=now&&now-checked<=24*3600000&&
    last.price<prev.price&&last.price<=r.target;
 }).length;
}
