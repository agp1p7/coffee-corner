(function(){
'use strict';
if(typeof window==='undefined'||typeof document==='undefined'||document.getElementById('coffeePwaStyle'))return;
const root=document.documentElement,base=new URL('.',document.currentScript?document.currentScript.src:document.baseURI),mode=window.matchMedia('(display-mode: standalone)'),L=(a,b)=>root.lang==='en'?b:a;
let pending=null,installedHere=false,panel=null,title=null,note=null,help=null,install=null,languages=[];
let swState='checking',swDetail='',swReg=null;
const standalone=()=>mode.matches||navigator.standalone===true;
const secure=()=>location.protocol==='https:'||['localhost','127.0.0.1','[::1]'].includes(location.hostname);
async function hasCoreCache(){
 if(typeof caches==='undefined')return false;
 try{
  const keys=await caches.keys();
  const shellKeys=keys.filter(k=>k.startsWith('yiyu-coffee-shell-'));
  for(const k of shellKeys){
   const c=await caches.open(k);
   if(await c.match('./index.html')||await c.match('./')||await c.match(location.pathname))return true;
  }
  return false;
 }catch(e){return false;}
}
async function evaluateSwState(reg){
 if(reg)swReg=reg;
 if(!('serviceWorker' in navigator)){swState='unsupported';refresh();return;}
 if(!secure()){swState='insecure';refresh();return;}
 const r=swReg||(await navigator.serviceWorker.getRegistration().catch(()=>null));
 if(r)swReg=r;
 const controlled=Boolean(navigator.serviceWorker.controller);
 const active=Boolean(r&&r.active&&r.active.state==='activated');
 const cached=await hasCoreCache();
 if((controlled&&cached)||(controlled&&!('caches' in window))||(active&&cached)){
  swState='ready';
 }else if(r&&(r.installing||r.waiting)){
  swState='installing';
 }else if(controlled||active){
  swState='ready';
 }else{
  swState='installing';
 }
 refresh();
}
const onlineText=()=>{
 if(!navigator.onLine){
  return swState==='ready'
   ?L('離線狀態：目前斷網中，已透過離線快取開啟，仍可查看配方與計時。','Offline: running from offline cache. Recipes and timer remain available.')
   :L('離線狀態：目前斷網中，仍可正常查看已載入配方與計時。','Offline: you can still view loaded recipes and run the timer.');
 }
 if(swState==='unsupported')return L('此瀏覽器不支援離線快取（Service Worker），斷網時無法重新開啟。','This browser does not support offline caching (Service Worker).');
 if(swState==='insecure')return L('目前非 HTTPS 安全連線，無法啟用離線快取。','HTTPS or localhost is required to enable offline caching.');
 if(swState==='ready')return L('離線就緒：核心頁面已快取，斷網也能開啟。','Offline ready: core pages are cached and open offline.');
 if(swState==='error')return L(`離線快取啟用失敗（${swDetail||'註冊失敗'}），目前需保持連線。`,`Offline cache setup failed (${swDetail||'registration error'}); connection required.`);
 if(swState==='installing')return L('離線快取準備中：正在快取核心頁面，完成後將自動切換為離線就緒。','Caching core pages for offline use… will switch to Offline ready automatically.');
 return L('正在確認離線快取狀態…','Checking offline cache status…');
};
function refresh(){root.classList.toggle('coffee-installed',standalone());if(!panel)return;title.textContent=L('安裝到裝置與離線狀態','Install & offline status');install.textContent=L('安裝咖啡角','Install Coffee Corner');install.hidden=!pending||standalone()||installedHere||!secure();install.disabled=false;note.textContent=onlineText()+'\n'+(!secure()?L('安裝需要 HTTPS 或本機開發環境。','Installation requires HTTPS or a local development environment.'):standalone()?L('目前以獨立 App 模式開啟。','Currently running as a standalone app.'):installedHere?L('已完成安裝，請從裝置上的咖啡角圖示開啟。','Installed. Open Coffee Corner from its device icon.'):L('瀏覽器支援時會顯示安裝按鈕，也可使用瀏覽器的安裝／加入主畫面選項。','An install button appears when supported. You can also use the browser’s Install / Add to Home Screen option.'));help.textContent=L('iPhone／iPad：在 Safari 的分享選單選「加入主畫面」，並選擇以網頁 App 開啟。\n支援離線查看配方與計時；雲端同步與拍豆袋辨識需保持網路連線。若跨裝置未登入同步，建議定期使用 JSON 備份。','iPhone / iPad: use Safari’s Share menu, choose Add to Home Screen, then open as a web app.\nSupports offline recipe viewing and brewing timer; cloud sync and coffee bag scanning require an internet connection. Export a JSON backup regularly.');languages.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===0?root.lang!=='en':root.lang==='en')));const settings=document.querySelector('nav [data-tab="settings"]');if(settings)settings.setAttribute('aria-label',L('設定','Settings'));}
window.addEventListener('online',()=>evaluateSwState(swReg));window.addEventListener('offline',refresh);
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();pending=event;refresh();});
window.addEventListener('appinstalled',()=>{installedHere=true;pending=null;refresh();});
if(mode.addEventListener)mode.addEventListener('change',refresh);else if(mode.addListener)mode.addListener(refresh);
if(!document.querySelector('link[rel="manifest"]')){const link=document.createElement('link');link.rel='manifest';link.href=new URL('manifest.webmanifest?v=corner-2',base).href;document.head.append(link);}
for(const [name,content]of [['mobile-web-app-capable','yes'],['apple-mobile-web-app-capable','yes'],['apple-mobile-web-app-title','咖啡角'],['apple-mobile-web-app-status-bar-style','default']]){if(!document.querySelector('meta[name="'+name+'"]')){const m=document.createElement('meta');m.name=name;m.content=content;document.head.append(m);}}
const icon=document.createElement('link');icon.rel='icon';icon.type='image/svg+xml';icon.href=new URL('coffee-icon-192.svg?v=corner-1',base).href;if(!document.querySelector('link[rel="icon"]'))document.head.append(icon);
const style=document.createElement('style');style.id='coffeePwaStyle';style.textContent='html.coffee-installed body{padding-top:max(12px,env(safe-area-inset-top));padding-bottom:max(12px,env(safe-area-inset-bottom));padding-left:max(12px,env(safe-area-inset-left));padding-right:max(12px,env(safe-area-inset-right))}#coffeeInstallPanel{margin-top:20px}#coffeeInstallPanel p{white-space:pre-wrap}.coffee-pwa-languages{display:none}@media(max-width:599px){html.coffee-installed body>h1{font-size:1.5rem;margin:8px 0}html.coffee-installed body>small,html.coffee-installed #coffeeLayoutStatus,html.coffee-installed #coffeeLanguageSwitch{display:none}html.coffee-installed #guide>h2,html.coffee-installed #guide>p.hint,html.coffee-installed #guide>button:first-child{display:none}html.coffee-installed nav{grid-template-columns:repeat(3,minmax(0,1fr)) 44px;gap:6px}html.coffee-installed nav .workspace-settings{grid-column:auto;min-height:48px;width:44px;font-size:0;padding:8px}html.coffee-installed nav .workspace-settings::after{content:"⋯";font-size:24px}html.coffee-installed .coffee-pwa-languages{display:flex;gap:8px}}';document.head.append(style);
function init(){const settings=document.getElementById('settings');if(!settings||document.getElementById('coffeeInstallPanel'))return;panel=document.createElement('article');panel.id='coffeeInstallPanel';panel.className='card';panel.setAttribute('data-coffee-user-text','true');title=document.createElement('h3');note=document.createElement('p');note.className='hint';help=document.createElement('p');help.className='hint';install=document.createElement('button');install.type='button';install.onclick=async()=>{const prompt=pending;if(!prompt)return;pending=null;install.disabled=true;try{await prompt.prompt();await prompt.userChoice;}catch(error){}finally{refresh();}};const row=document.createElement('div');row.className='coffee-pwa-languages';row.setAttribute('role','group');row.setAttribute('aria-label','Language / 語言');for(const [label,language]of [['繁體中文','zh-Hant'],['English','en']]){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{if(window.CoffeeI18n)window.CoffeeI18n.setLanguage(language);};row.append(b);languages.push(b);}panel.append(title,note,install,help,row);settings.append(panel);refresh();}
let language=root.lang;new MutationObserver(()=>{if(root.lang!==language){language=root.lang;refresh();}}).observe(root,{attributes:true,attributeFilter:['lang']});
if(!('serviceWorker' in navigator)){swState='unsupported';}
else if(!secure()){swState='insecure';}
else{
 const hadController=!!navigator.serviceWorker.controller;
 let updateBar=null;
 function showUpdateBanner(){if(updateBar||!document.body)return;updateBar=document.createElement('div');updateBar.id='coffeeUpdateBanner';updateBar.setAttribute('role','status');updateBar.setAttribute('data-coffee-user-text','true');updateBar.style.cssText='position:fixed;bottom:16px;right:16px;z-index:60;display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:8px;background:var(--ink,#f4f1ea);color:var(--bg,#11100f);border:1px solid var(--rule-strong,#666);box-shadow:0 10px 28px rgba(0,0,0,0.38);font-size:13px;max-width:calc(100vw - 32px);';const txt=document.createElement('span');txt.textContent=L('已下載最新版本','A newer version is ready');const reloadBtn=document.createElement('button');reloadBtn.type='button';reloadBtn.textContent=L('重新整理套用','Reload');reloadBtn.style.cssText='margin:0 !important;min-height:32px !important;padding:4px 10px !important;background:var(--accent,#c78b4b) !important;color:var(--accent-ink,#140e09) !important;border-color:var(--accent,#c78b4b) !important;font-size:12.5px !important;font-weight:600 !important;';reloadBtn.onclick=()=>location.reload();const dismissBtn=document.createElement('button');dismissBtn.type='button';dismissBtn.textContent=L('稍後','Later');dismissBtn.style.cssText='margin:0 !important;min-height:32px !important;padding:4px 8px !important;background:transparent !important;color:inherit !important;border-color:currentColor !important;font-size:12px !important;opacity:0.8;';dismissBtn.onclick=()=>{updateBar.remove();updateBar=null;};updateBar.append(txt,reloadBtn,dismissBtn);document.body.append(updateBar);}
 function watchWorker(w,reg){if(!w)return;w.addEventListener('statechange',()=>{if(w.state==='activated'||w.state==='redundant')evaluateSwState(reg);else refresh();});}
 navigator.serviceWorker.addEventListener('controllerchange',()=>{evaluateSwState(swReg);if(hadController)showUpdateBanner();});
 navigator.serviceWorker.ready.then(reg=>evaluateSwState(reg)).catch(()=>{});
 navigator.serviceWorker.register(new URL('sw.js',base).href,{scope:base.pathname}).then(reg=>{
  swReg=reg;
  watchWorker(reg.installing,reg);
  watchWorker(reg.waiting,reg);
  reg.addEventListener('updatefound',()=>watchWorker(reg.installing,reg));
  evaluateSwState(reg);
 }).catch(err=>{
  swState='error';
  swDetail=(err&&err.message)||'';
  refresh();
 });
}
refresh();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
(function(){
if(typeof document==='undefined'||document.getElementById('coffeeRecipeShareLoader')||window.CoffeeRecipeShare)return;
const base=new URL('.',document.currentScript?document.currentScript.src:document.baseURI),script=document.createElement('script');script.id='coffeeRecipeShareLoader';script.src=new URL('coffee-recipe-share.js?v=8',base).href;script.defer=true;document.head.append(script);
})();
(function(){
if(typeof document==='undefined'||document.getElementById('coffeeHeaderSizeSheet'))return;
const link=document.createElement('link');link.id='coffeeHeaderSizeSheet';link.rel='stylesheet';link.href=new URL('coffee-header.css?v=1',document.currentScript?document.currentScript.src:document.baseURI).href;document.head.append(link);
})();