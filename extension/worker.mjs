import {access,category,recent,today} from './interests.mjs';
const local=chrome.storage.local;
let tail=Promise.resolve();
function queue(fn){
  const result=tail.then(fn);
  tail=result.catch(()=>{});
  return result;
}
const off=()=>local.set({learning:false,views:{}});
async function change(action,tab){
  const state=await local.get(['learning','views']);
  if(action==='off'){await off();return {learning:false,views:{}};}
  if(action!=='enable'&&state.learning!==true)return {learning:false,views:{}};
  if(!await chrome.permissions.contains(access)){
    await off();return {learning:false,views:{}};
  }
  const views=action==='clear'||!state.learning?{}:recent(state.views);
  if(action==='visit'){
    const group=category(tab.url);
    if(!group||views[group]===today())return;
    views[group]=today();
  }
  const next={learning:true,views};
  if(action!=='status'||JSON.stringify(state.views)!==JSON.stringify(views))await local.set(next);
  return next;
}
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  if(sender.url!==chrome.runtime.getURL('popup.html')||!['status','enable','clear','off'].includes(msg?.interest))return;
  queue(()=>change(msg.interest)).then(reply,()=>reply({error:true}));
  return true;
});
chrome.permissions.onRemoved.addListener(p=>{
  if(p.origins?.length)queue(()=>change('off'));
});
chrome.tabs.onUpdated.addListener((id,info,tab)=>{
  if(info.status!=='complete'||!tab.active||tab.incognito)return;
  // Read a URL only after checking both consent and current permission.
  queue(()=>change('visit',tab));
});
chrome.runtime.onStartup.addListener(()=>queue(()=>change('status')));
