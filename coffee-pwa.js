(function(){
'use strict';
const APP_VERSION='3.5';
const DIAG_KEY='yiyu-coffee-diag-errors-v1';
const DIAG_MAX=20;
const VISIT_COUNT_KEY='yiyu-coffee-visit-count-v1';
const VISIT_SESSION_KEY='yiyu-coffee-visit-counted';
const INSTALL_DISMISSED_KEY='yiyu-coffee-install-dismissed-v1';
const ISSUE_BASE_URL='https://github.com/agp1p7/coffee-corner/issues/new';

function sanitizeDiagnosticText(raw,maxLen=180){
 if(raw===null||raw===undefined)return '';
 return String(raw)
  .replace(/https?:\/\/[^\s?#]+(?:\?[^\s#]*)?(?:#[^\s]*)?/gi,m=>m.replace(/[?#].*$/,''))
  .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,'[redacted]')
  .replace(/[\r\n\t]+/g,' ')
  .replace(/\s{2,}/g,' ')
  .trim()
  .slice(0,maxLen);
}

function pushErrorEntry(list,entry,max=DIAG_MAX){
 const arr=Array.isArray(list)?list.slice():[];
 const clean={
  t:typeof entry?.t==='string'?entry.t:new Date().toISOString(),
  type:sanitizeDiagnosticText(entry?.type||'error',32)||'error',
  msg:sanitizeDiagnosticText(entry?.msg||entry?.message||'Unknown error',180),
  src:sanitizeDiagnosticText(entry?.src||entry?.filename||'',120),
  line:Number.isFinite(Number(entry?.line))?Number(entry.line):0,
  col:Number.isFinite(Number(entry?.col))?Number(entry.col):0
 };
 arr.push(clean);
 return arr.length>max?arr.slice(arr.length-max):arr;
}

function shouldInjectVercelAnalytics(loc,nav,win){
 const g=win!==undefined?win:(typeof window!=='undefined'?window:null);
 if(!g||g.__ENABLE_VERCEL_ANALYTICS__!==true)return false;
 const host=loc&&typeof loc.hostname==='string'?loc.hostname.toLowerCase():'';
 if(!host||!host.endsWith('.vercel.app'))return false;
 if(nav&&nav.onLine===false)return false;
 return true;
}

function shouldShowInstallBanner(opts){
 const o=opts||{};
 if(o.isStandalone||o.dismissed)return false;
 const visits=Number(o.visits)||0;
 const cups=Number(o.cupCount)||0;
 if(visits<2&&cups<1)return false;
 return Boolean(o.hasPrompt||o.isIosSafari);
}

function createDiagnostics(storage,env){
 const store=storage||null;
 function getErrors(){
  if(!store||typeof store.getItem!=='function')return [];
  try{
   const raw=store.getItem(DIAG_KEY);
   const parsed=raw?JSON.parse(raw):[];
   return Array.isArray(parsed)?parsed.slice(-DIAG_MAX):[];
  }catch(e){return [];}
 }
 function recordError(entry){
  const next=pushErrorEntry(getErrors(),entry,DIAG_MAX);
  if(store&&typeof store.setItem==='function'){
   try{store.setItem(DIAG_KEY,JSON.stringify(next));}catch(e){}
  }
  return next;
 }
 function clearErrors(){
  if(store&&typeof store.removeItem==='function'){
   try{store.removeItem(DIAG_KEY);}catch(e){}
  }
 }
 function getSummary(){
  const errors=getErrors();
  const doc=env&&env.document?env.document:(typeof document!=='undefined'?document:null);
  const win=env&&env.window?env.window:(typeof window!=='undefined'?window:null);
  const nav=env&&env.navigator?env.navigator:(typeof navigator!=='undefined'?navigator:null);
  return {
   app:'Coffee Corner (一隅・咖啡角)',
   version:APP_VERSION,
   lang:doc&&doc.documentElement?doc.documentElement.lang||'zh-Hant':'zh-Hant',
   theme:doc&&doc.documentElement&&doc.documentElement.dataset?doc.documentElement.dataset.theme||'sumi':'sumi',
   viewport:win?`${win.innerWidth||0}x${win.innerHeight||0}`:'unknown',
   standalone:Boolean(win&&win.matchMedia&&win.matchMedia('(display-mode: standalone)').matches||(nav&&nav.standalone===true)),
   online:nav?nav.onLine!==false:true,
   userAgent:sanitizeDiagnosticText(nav?nav.userAgent:'',140),
   errorCount:errors.length,
   recentErrors:errors.slice(-5)
  };
 }
 function buildIssueUrl(lang){
  const s=getSummary();
  const en=lang==='en'||s.lang==='en';
  const title=en?'[Feedback / Bug] ':'[問題回報／建議] ';
  const body=en
   ?`### What happened?\n(Describe your issue or suggestion here)\n\n### Environment (zero PII)\n- Version: ${s.version}\n- Viewport: ${s.viewport} · Standalone: ${s.standalone}\n- Theme / Lang: ${s.theme} / ${s.lang}\n- Recent local errors: ${s.errorCount}\n`
   :`### 問題描述或建議\n（請在此說明遇到的狀況或想法）\n\n### 環境資訊（不含個人資料）\n- 版本：${s.version}\n- 視窗：${s.viewport} · 獨立 App：${s.standalone}\n- 主題／語言：${s.theme} / ${s.lang}\n- 本機近期錯誤數：${s.errorCount}\n`;
  return `${ISSUE_BASE_URL}?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
 }
 return {DIAG_KEY,DIAG_MAX,getErrors,recordError,clearErrors,getSummary,buildIssueUrl,sanitizeDiagnosticText,pushErrorEntry};
}

if(typeof module!=='undefined'&&module.exports){
 module.exports={APP_VERSION,DIAG_KEY,DIAG_MAX,VISIT_COUNT_KEY,INSTALL_DISMISSED_KEY,sanitizeDiagnosticText,pushErrorEntry,shouldInjectVercelAnalytics,shouldShowInstallBanner,createDiagnostics};
}

if(typeof window==='undefined'||typeof document==='undefined'||document.getElementById('coffeePwaStyle'))return;

const root=document.documentElement,base=new URL('.',document.currentScript?document.currentScript.src:document.baseURI),mode=window.matchMedia('(display-mode: standalone)'),L=(a,b)=>root.lang==='en'?b:a;
const diag=createDiagnostics(typeof localStorage!=='undefined'?localStorage:null,{window,document,navigator});
window.CoffeeDiagnostics=diag;

window.addEventListener('error',ev=>{
 try{
  diag.recordError({
   type:'error',
   msg:ev&&(ev.message||(ev.error&&ev.error.message))||'Script error',
   src:ev&&ev.filename?ev.filename:'',
   line:ev&&ev.lineno?ev.lineno:0,
   col:ev&&ev.colno?ev.colno:0
  });
 }catch(e){}
});
window.addEventListener('unhandledrejection',ev=>{
 try{
  const r=ev&&ev.reason;
  const text=r&&typeof r==='object'?(r.message||r.code||String(r)):String(r||'Unhandled promise rejection');
  diag.recordError({type:'unhandledrejection',msg:text});
 }catch(e){}
});

// Conditional privacy-friendly Vercel Web Analytics (opt-in only via window.__ENABLE_VERCEL_ANALYTICS__ === true)
if(shouldInjectVercelAnalytics(location,navigator,window)&&!document.getElementById('coffeeVercelAnalytics')){
 try{
  const va=document.createElement('script');
  va.id='coffeeVercelAnalytics';
  va.defer=true;
  va.src='/_vercel/insights/script.js';
  va.onerror=()=>{try{va.remove();}catch(e){}};
  document.head.append(va);
 }catch(e){}
}

let pending=null,installedHere=false,panel=null,title=null,note=null,help=null,install=null,languages=[];
let supportPanel=null,supportTitle=null,supportDesc=null,feedbackBtn=null,copyDiagBtn=null,supportLegal=null;
let promptBanner=null,promptBannerDismissed=false;
let swState='checking',swDetail='',swReg=null;
const standalone=()=>mode.matches||navigator.standalone===true;
const secure=()=>location.protocol==='https:'||['localhost','127.0.0.1','[::1]'].includes(location.hostname);
const isIosSafari=()=>{
 const ua=navigator.userAgent||'';
 const isIos=/iphone|ipad|ipod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 return isIos&&!/crios|fxios|edgios/i.test(ua);
};

function readVisitCount(){
 let count=1;
 try{
  count=Math.max(0,Number(localStorage.getItem(VISIT_COUNT_KEY))||0);
  if(typeof sessionStorage==='undefined'||!sessionStorage.getItem(VISIT_SESSION_KEY)){
   count+=1;
   localStorage.setItem(VISIT_COUNT_KEY,String(count));
   if(typeof sessionStorage!=='undefined')sessionStorage.setItem(VISIT_SESSION_KEY,'1');
  }
 }catch(e){count=1;}
 return count;
}
const visitCount=readVisitCount();
try{promptBannerDismissed=localStorage.getItem(INSTALL_DISMISSED_KEY)==='1';}catch(e){}

function currentCupCount(){
 try{
  if(typeof db!=='undefined'&&db&&Array.isArray(db.cups))return db.cups.length;
 }catch(e){}
 return 0;
}

function renderInstallBanner(){
 const eligible=shouldShowInstallBanner({
  visits:visitCount,
  cupCount:currentCupCount(),
  isStandalone:standalone()||installedHere,
  dismissed:promptBannerDismissed,
  hasPrompt:Boolean(pending&&secure()),
  isIosSafari:isIosSafari()&&secure()
 });
 if(!eligible){
  if(promptBanner){promptBanner.remove();promptBanner=null;}
  return;
 }
 if(!document.body)return;
 if(!promptBanner){
  promptBanner=document.createElement('aside');
  promptBanner.id='coffeeInstallPromptBanner';
  promptBanner.setAttribute('role','region');
  promptBanner.setAttribute('data-coffee-user-text','true');
  document.body.append(promptBanner);
 }
 const iosMode=!pending&&isIosSafari();
 promptBanner.replaceChildren();
 const txt=document.createElement('div');
 txt.className='coffee-install-banner-copy';
 const strong=document.createElement('strong');
 strong.textContent=L('安裝一隅・咖啡角到主畫面','Install Coffee Corner');
 const sub=document.createElement('span');
 sub.textContent=iosMode
  ?L('點 Safari 底部分享按鈕 →「加入主畫面」，離線也能全螢幕手沖計時。','Tap Safari Share → Add to Home Screen for full-screen offline brewing.')
  :L('一鍵安裝成桌面／手機 App，離線也能快速啟動手沖計時。','Install as an app for 1-tap offline brewing and full-screen timer.');
 txt.append(strong,sub);
 const acts=document.createElement('div');
 acts.className='coffee-install-banner-acts';
 if(pending){
  const goBtn=document.createElement('button');
  goBtn.type='button';
  goBtn.className='coffee-install-banner-primary';
  goBtn.textContent=L('一鍵安裝','Install');
  goBtn.onclick=async()=>{
   const p=pending;
   if(!p)return;
   pending=null;
   goBtn.disabled=true;
   try{
    await p.prompt();
    const res=await p.userChoice;
    if(res&&res.outcome==='accepted')installedHere=true;
   }catch(e){}
   refresh();
  };
  acts.append(goBtn);
 }
 const dismissBtn=document.createElement('button');
 dismissBtn.type='button';
 dismissBtn.className='coffee-install-banner-dismiss';
 dismissBtn.textContent=L('不再顯示','Dismiss');
 dismissBtn.onclick=()=>{
  promptBannerDismissed=true;
  try{localStorage.setItem(INSTALL_DISMISSED_KEY,'1');}catch(e){}
  if(promptBanner){promptBanner.remove();promptBanner=null;}
 };
 acts.append(dismissBtn);
 promptBanner.append(txt,acts);
}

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
function refreshSupportPanel(){
 if(!supportPanel)return;
 supportTitle.textContent=L('💬 意見回饋、診斷與隱私條款','💬 Feedback, Diagnostics & Legal');
 const errCnt=diag.getErrors().length;
 supportDesc.textContent=L(
  `遇到問題或有新功能想法？歡迎直接送出回饋（本機近期技術錯誤：${errCnt} 筆，不含任何個人資料或配方內容）。`,
  `Found a bug or have a suggestion? Send feedback anytime (local sanitized error log: ${errCnt} entries, zero PII or recipe text).`
 );
 feedbackBtn.textContent=L('回報問題／意見回饋','Report issue / Feedback');
 copyDiagBtn.textContent=L('複製診斷資訊','Copy diagnostics');
 supportLegal.innerHTML=L(
  '<a href="./privacy.html" target="_blank" rel="noopener noreferrer">隱私權政策 (Privacy Policy)</a> · <a href="./terms.html" target="_blank" rel="noopener noreferrer">使用條款 (Terms of Use)</a>',
  '<a href="./privacy.html" target="_blank" rel="noopener noreferrer">Privacy Policy</a> · <a href="./terms.html" target="_blank" rel="noopener noreferrer">Terms of Use</a>'
 );
}
function refresh(){
 root.classList.toggle('coffee-installed',standalone());
 if(panel){
  title.textContent=L('安裝到裝置與離線狀態','Install & offline status');
  install.textContent=L('安裝咖啡角','Install Coffee Corner');
  install.hidden=!pending||standalone()||installedHere||!secure();
  install.disabled=false;
  note.textContent=onlineText()+'\n'+(!secure()?L('安裝需要 HTTPS 或本機開發環境。','Installation requires HTTPS or a local development environment.'):standalone()?L('目前以獨立 App 模式開啟。','Currently running as a standalone app.'):installedHere?L('已完成安裝，請從裝置上的咖啡角圖示開啟。','Installed. Open Coffee Corner from its device icon.'):L('瀏覽器支援時會顯示安裝按鈕，也可使用瀏覽器的安裝／加入主畫面選項。','An install button appears when supported. You can also use the browser\'s Install / Add to Home Screen option.'));
  help.textContent=L('iPhone／iPad：在 Safari 的分享選單選「加入主畫面」，並選擇以網頁 App 開啟。\n支援離線查看配方與計時；雲端同步與拍豆袋辨識需保持網路連線。若跨裝置未登入同步，建議定期使用 JSON 備份。','iPhone / iPad: use Safari\'s Share menu, choose Add to Home Screen, then open as a web app.\nSupports offline recipe viewing and brewing timer; cloud sync and coffee bag scanning require an internet connection. Export a JSON backup regularly.');
  languages.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===0?root.lang!=='en':root.lang==='en')));
 }
 refreshSupportPanel();
 renderInstallBanner();
 const settings=document.querySelector('nav [data-tab="settings"]');
 if(settings)settings.setAttribute('aria-label',L('設定','Settings'));
}
window.addEventListener('online',()=>evaluateSwState(swReg));window.addEventListener('offline',refresh);
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();pending=event;refresh();});
window.addEventListener('appinstalled',()=>{installedHere=true;pending=null;refresh();});
if(mode.addEventListener)mode.addEventListener('change',refresh);else if(mode.addListener)mode.addListener(refresh);
if(!document.querySelector('link[rel="manifest"]')){const link=document.createElement('link');link.rel='manifest';link.href=new URL('manifest.webmanifest?v=corner-2',base).href;document.head.append(link);}
for(const [name,content]of [['mobile-web-app-capable','yes'],['apple-mobile-web-app-capable','yes'],['apple-mobile-web-app-title','咖啡角'],['apple-mobile-web-app-status-bar-style','default']]){if(!document.querySelector('meta[name="'+name+'"]')){const m=document.createElement('meta');m.name=name;m.content=content;document.head.append(m);}}
const icon=document.createElement('link');icon.rel='icon';icon.type='image/svg+xml';icon.href=new URL('coffee-icon-192.svg?v=corner-1',base).href;if(!document.querySelector('link[rel="icon"]'))document.head.append(icon);
const style=document.createElement('style');style.id='coffeePwaStyle';style.textContent='html.coffee-installed body{padding-top:max(12px,env(safe-area-inset-top));padding-bottom:max(12px,env(safe-area-inset-bottom));padding-left:max(12px,env(safe-area-inset-left));padding-right:max(12px,env(safe-area-inset-right))}#coffeeInstallPanel,#coffeeSupportPanel{margin-top:20px}#coffeeInstallPanel p,#coffeeSupportPanel p{white-space:pre-wrap}.coffee-support-actions{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.coffee-support-actions button{margin:0!important}.coffee-support-legal{font-size:13px;margin:8px 0 0}.coffee-support-legal a{color:var(--accent,#c88a4b)}#coffeeInstallPromptBanner{position:fixed;top:64px;right:16px;z-index:55;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 12px;max-width:min(420px,calc(100vw - 24px));padding:12px 14px;border-radius:12px;background:var(--surface,#171513);color:var(--ink,#f3efe8);border:1px solid var(--accent-border,rgba(200,138,75,.42));box-shadow:0 12px 28px rgba(0,0,0,.32);font-size:13px}.coffee-install-banner-copy{display:flex;flex-direction:column;gap:2px;flex:1 1 200px;min-width:0}.coffee-install-banner-copy strong{font-size:13.5px;color:var(--ink,#f3efe8)}.coffee-install-banner-copy span{font-size:12px;color:var(--ink-2,#c8c0b4);line-height:1.45}.coffee-install-banner-acts{display:flex;gap:6px;flex-shrink:0}.coffee-install-banner-acts button{margin:0!important;min-height:34px!important;padding:4px 10px!important;font-size:12.5px!important}.coffee-install-banner-primary{background:var(--accent,#c88a4b)!important;color:var(--accent-ink,#11100f)!important;border-color:var(--accent,#c88a4b)!important;font-weight:600!important}.coffee-install-banner-dismiss{background:transparent!important;color:var(--ink-2,#c8c0b4)!important;border-color:var(--rule-strong,rgba(239,234,225,.24))!important}@media(max-width:640px){#coffeeInstallPromptBanner{top:max(10px,env(safe-area-inset-top));left:12px;right:12px;max-width:none}}.coffee-pwa-languages{display:none}@media(max-width:599px){html.coffee-installed body>h1{font-size:1.5rem;margin:8px 0}html.coffee-installed body>small,html.coffee-installed #coffeeLayoutStatus,html.coffee-installed #coffeeLanguageSwitch{display:none}html.coffee-installed #guide>h2,html.coffee-installed #guide>p.hint,html.coffee-installed #guide>button:first-child{display:none}html.coffee-installed nav{grid-template-columns:repeat(3,minmax(0,1fr)) 44px;gap:6px}html.coffee-installed nav .workspace-settings{grid-column:auto;min-height:48px;width:44px;font-size:0;padding:8px}html.coffee-installed nav .workspace-settings::after{content:"⋯";font-size:24px}html.coffee-installed .coffee-pwa-languages{display:flex;gap:8px}}';document.head.append(style);
function init(){
 const settings=document.getElementById('settings');
 if(!settings)return;
 if(!document.getElementById('coffeeInstallPanel')){
  panel=document.createElement('article');panel.id='coffeeInstallPanel';panel.className='card';panel.setAttribute('data-coffee-user-text','true');
  title=document.createElement('h3');note=document.createElement('p');note.className='hint';help=document.createElement('p');help.className='hint';
  install=document.createElement('button');install.type='button';
  install.onclick=async()=>{const prompt=pending;if(!prompt)return;pending=null;install.disabled=true;try{await prompt.prompt();const res=await prompt.userChoice;if(res&&res.outcome==='accepted')installedHere=true;}catch(error){}finally{refresh();}};
  const row=document.createElement('div');row.className='coffee-pwa-languages';row.setAttribute('role','group');row.setAttribute('aria-label','Language / 語言');
  for(const [label,language]of [['繁體中文','zh-Hant'],['English','en']]){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{if(window.CoffeeI18n)window.CoffeeI18n.setLanguage(language);};row.append(b);languages.push(b);}
  panel.append(title,note,install,help,row);
  settings.append(panel);
 }
 if(!document.getElementById('coffeeSupportPanel')){
  supportPanel=document.createElement('article');supportPanel.id='coffeeSupportPanel';supportPanel.className='card';supportPanel.setAttribute('data-coffee-user-text','true');
  supportTitle=document.createElement('h3');
  supportDesc=document.createElement('p');supportDesc.className='hint';
  const actRow=document.createElement('div');actRow.className='coffee-support-actions';
  feedbackBtn=document.createElement('button');feedbackBtn.type='button';
  feedbackBtn.onclick=()=>{window.open(diag.buildIssueUrl(root.lang),'_blank','noopener,noreferrer');};
  copyDiagBtn=document.createElement('button');copyDiagBtn.type='button';
  copyDiagBtn.onclick=async()=>{
   const payload=JSON.stringify(diag.getSummary(),null,2);
   try{
    if(navigator.clipboard&&navigator.clipboard.writeText){
     await navigator.clipboard.writeText(payload);
     if(typeof msg==='function')msg(L('已複製無個資診斷資訊','Copied sanitized diagnostic info'));
     return;
    }
   }catch(e){}
   if(typeof msg==='function')msg(L('無法存取剪貼簿，請直接點「回報問題」','Clipboard unavailable; use Report issue directly'));
  };
  actRow.append(feedbackBtn,copyDiagBtn);
  supportLegal=document.createElement('p');supportLegal.className='hint coffee-support-legal';
  supportPanel.append(supportTitle,supportDesc,actRow,supportLegal);
  settings.append(supportPanel);
 }
 refresh();
}
let language=root.lang;new MutationObserver(()=>{if(root.lang!==language){language=root.lang;refresh();}}).observe(root,{attributes:true,attributeFilter:['lang']});
window.addEventListener('coffee-tab-change',e=>{if(e&&e.detail&&e.detail.id==='settings')refreshSupportPanel();});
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
