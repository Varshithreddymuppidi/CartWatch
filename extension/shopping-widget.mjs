// Only public shopping pages. No page scraping is performed by the widget.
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
 let path;try{path=decodeURIComponent(location.pathname)}catch{if(old?.dataset.cartwatchMounted==='true')old.remove();return 'hidden';}
 const safe=location.origin==='https://www.myntra.com'&&!location.username&&!location.password&&!/%(?:2f|5c)/i.test(location.pathname)&&!/[%\\]/.test(path)&&
 !/^\/bag(?:\/|$)/i.test(path)&&!/(?:^|[\/_+ -])(login|signin|account|profile|orders?|checkout|cart|billing|payments?|addresses?|address|auth|myaccount|register|signup|wishlist|password)(?:[\/_+ -]|$)/i.test(path)&&
 (path==='/'||/^\/(men|women|kids|home-living|beauty|shop|search|[a-z+ -]+\/[a-z0-9+_.& -]+\/[a-z0-9+_.& -]+\/\d{5,}\/buy)\/?$/i.test(path)||/^\/(shirts|tshirts|shoes|jeans|dresses|sneakers|tops|jackets|handbags)\/?$/i.test(path));
 if(!enabled||!safe){if(old?.dataset.cartwatchMounted==='true')old.remove();return 'hidden';}
 function placement(node){
  const box=node.getBoundingClientRect();
  if(box.width<40||box.height<40||box.left<0||box.right>innerWidth+1||box.top<0||box.bottom>innerHeight)return 'blocked';
  return document.elementFromPoint(box.right-28,box.top+20)===node?'visible':'blocked';
 }
 if(old)return old.dataset.cartwatchMounted==='true'?placement(old):'blocked';
 const host=document.createElement('div');host.id=id;host.dataset.cartwatchMounted='true';
 // Store no product data on the merchant page. Closed shadow isolates styles.
 host.style.cssText='all:initial!important;position:fixed!important;right:0!important;top:46%!important;transform:translateY(-50%)!important;display:block!important;z-index:2147483647!important;visibility:visible!important;opacity:1!important;pointer-events:auto!important';
 const shadow=host.attachShadow({mode:'closed'});
 const button=document.createElement('button');button.type='button';button.textContent='CartWatch  ›  Deals';button.setAttribute('aria-label','Open CartWatch deals');
 button.style.cssText='border:2px solid #102e28!important;border-radius:17px 0 0 17px;background:#b7f56d;color:#102e28;font:760 14px system-ui,sans-serif;box-shadow:0 5px 22px #102e2850;cursor:pointer;min-height:50px;padding:10px 13px;display:block;margin-left:auto';
 const status=document.createElement('p');status.hidden=true;status.style.cssText='font:13px system-ui;color:#18372d;background:#fff;padding:8px;border-radius:8px;max-width:180px';
 const close=document.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label','Hide CartWatch on this page');close.style.cssText='display:block;margin:4px 2px 0 auto;border:1px solid #d0ded1;border-radius:99px;background:#fff;color:#173c2e;padding:5px 9px;cursor:pointer;font:700 14px system-ui';
 close.addEventListener('click',e=>{if(e.isTrusted){host.remove();chrome.storage.onChanged.removeListener(onChange)}});
 button.addEventListener('click',async e=>{if(!e.isTrusted)return;try{const r=await chrome.runtime.sendMessage({widget:'open'});if(r?.ok)return;}catch{}status.textContent='Open CartWatch from the toolbar and choose Deals. If you just updated, reload this page.';status.hidden=false;});
 shadow.append(status,button,close);document.documentElement.append(host);
 const onChange=(changes,area)=>{if(area==='local'&&changes.widgetEnabled?.newValue===false){host.remove();chrome.storage.onChanged.removeListener(onChange);}};
 chrome.storage.onChanged.addListener(onChange);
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
