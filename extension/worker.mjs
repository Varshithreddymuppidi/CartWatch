import {shoppingPage,paintWidget,recordedDealCount} from './shopping-widget.mjs';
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
async function badge(){
  if(!chrome.action?.setBadgeText)return;
  const {cartwatchSavedV1}=await local.get('cartwatchSavedV1');
  const count=recordedDealCount(cartwatchSavedV1);
  await chrome.action.setBadgeText({text:count?String(Math.min(count,99)):''});
  await chrome.action.setBadgeBackgroundColor({color:'#225d40'});
  await chrome.action.setTitle({title:count?'CartWatch · '+count+' recently recorded drops':'CartWatch'});
}
async function widgetStatus(){
  const {widgetEnabled}=await local.get('widgetEnabled');
  return widgetEnabled===true&&await chrome.permissions.contains(access);
}
async function paintTab(tab,enabled){
  if(tab?.id==null||tab.incognito||!tab.url?.startsWith('https://www.myntra.com/'))return;
  try{const result=await chrome.scripting.executeScript({target:{tabId:tab.id},func:paintWidget,args:[enabled&&shoppingPage(tab.url)]});return result?.[0]?.result||'unknown';}catch{return 'failed';}
}
async function updateWidget(action){
  if(action==='status'){
    const enabled=await widgetStatus();
    if(!enabled)return {enabled};
    if(!chrome.tabs.query)return {enabled};
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
    if(!shoppingPage(tab?.url))return {enabled,pageStatus:'unsupported'};
    return {enabled,pageStatus:await paintTab(tab,true)};
  }
  const enabled=action==='enable'&&await chrome.permissions.contains(access);
  await local.set({widgetEnabled:enabled});
  if(chrome.tabs.query&&await chrome.permissions.contains(access)){
    const tabs=await chrome.tabs.query({url:'https://www.myntra.com/*'});
    await Promise.all(tabs.map(tab=>paintTab(tab,enabled)));
  }
  return {enabled};
}
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  if([chrome.runtime.getURL('popup.html'),chrome.runtime.getURL('popup.html?dashboard=1')].includes(sender.url)){
    if(['status','enable','clear','off'].includes(msg?.interest)){
      queue(()=>change(msg.interest)).then(reply,()=>reply({error:true}));return true;
    }
    if(['status','enable','off'].includes(msg?.widget)){
      queue(()=>updateWidget(msg.widget)).then(reply,()=>reply({error:true}));return true;
    }
  }
  if(['open','track'].includes(msg?.widget)&&sender.tab?.active&&!sender.tab.incognito&&sender.frameId===0&&shoppingPage(sender.url)&&shoppingPage(sender.tab.url)){
    queue(async()=>{
      if(!await widgetStatus())return {ok:false};
      try{
        if(chrome.action?.openPopup){
          await chrome.storage.session?.set({launchDeals:msg.widget==='track'?{track:Date.now(),tab:sender.tab.id}:Date.now()});
          await chrome.action.openPopup({windowId:sender.tab.windowId});
          return {ok:true};
        }
      }catch{ /* Fall back to an extension tab for this user click. */ }
      try{
        await chrome.storage.session?.remove('launchDeals');
        if(msg.widget==='track')return {ok:false};
        await chrome.tabs.create({url:chrome.runtime.getURL('popup.html?dashboard=1')});
        return {ok:true};
      }catch{return {ok:false};}
    }).then(reply,()=>reply({ok:false}));return true;
  }
});
chrome.permissions.onRemoved.addListener(p=>{
  if(p.origins?.length)queue(async()=>{await change('off');const {widgetEnabled}=await local.get('widgetEnabled');if(widgetEnabled)await local.set({widgetEnabled:false});});
});
chrome.tabs.onUpdated.addListener((id,info,tab)=>{
  if(tab.incognito)return;
  if(info.status==='complete'&&tab.active)queue(()=>change('visit',tab));
  if(info.status==='complete'||info.url)queue(async()=>{
    if(await widgetStatus())await paintTab({...tab,id},true);
  });
});
chrome.tabs.onActivated?.addListener(info=>queue(async()=>{
  if(await widgetStatus()&&chrome.tabs.get)await paintTab(await chrome.tabs.get(info.tabId),true);
}));
chrome.runtime.onStartup.addListener(()=>queue(async()=>{await change('status');await badge();}));
chrome.runtime.onInstalled?.addListener(()=>queue(badge));
chrome.storage.onChanged?.addListener((changes,area)=>{if(area==='local'&&changes.cartwatchSavedV1)queue(badge)});
