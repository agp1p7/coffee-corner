(function(){
'use strict';
const B=['bean','roaster','origin','process','roast','roastDate','openDate'],copy=x=>JSON.parse(JSON.stringify(x));
const FLAVOR='beanFlavor',flavor=b=>b&&typeof b[FLAVOR]==='string'?b[FLAVOR]:'';
function snapshotFlavor(r){return r&&typeof r[FLAVOR]==='string'?r[FLAVOR]:flavor(r&&r.beanSnapshot);}
function pinnedFlavor(r){return r&&typeof r[FLAVOR]==='string'?r[FLAVOR]:r&&r.beanSnapshot?flavor(r.beanSnapshot):null;}
function catalogFlavor(r,items){if(!r)return '';const id=r.beanId||(r.beanSnapshot&&r.beanSnapshot.id);if(id){const b=items.find(x=>x.id===id);return flavor(b);}if(typeof r.bean!=='string'||!r.bean.trim())return '';const matches=items.filter(b=>same(b,r));return matches.length===1?flavor(matches[0]):'';}
function beanOK(b){return b&&typeof b.id==='string'&&b.id.length>0&&b.id.length<160&&typeof b.active==='boolean'&&B.every(k=>typeof b[k]==='string'&&b[k].length<=5000)&&(b[FLAVOR]===undefined||typeof b[FLAVOR]==='string'&&b[FLAVOR].length<=3000)&&(b.varietal===undefined||(typeof b.varietal==='string'&&b.varietal.length<=120))&&(b.altitude===undefined||(typeof b.altitude==='string'&&b.altitude.length<=80))&&(b.rebuy===undefined||b.rebuy===''||b.rebuy==='yes'||b.rebuy==='maybe'||b.rebuy==='no')&&(b.reflectionNote===undefined||(typeof b.reflectionNote==='string'&&b.reflectionNote.length<=1000))&&b.bean.trim();}
function catalogOK(c){return c&&c.version===1&&Array.isArray(c.items)&&c.items.length<=1000&&c.items.every(beanOK)&&new Set(c.items.map(b=>b.id)).size===c.items.length;}
function normalizeBeanCatalog(data){
 const raw=data&&data.beanCatalog;if(!raw||typeof raw!=='object'||Array.isArray(raw)){data.beanCatalog={version:1,items:[]};return data.beanCatalog;}
 const seen=new Set(),items=[];
 const genId=()=>typeof uid==='function'?uid():('bean_'+Date.now().toString(36)+Math.random().toString(36).slice(2));
 if(Array.isArray(raw.items))for(const b of raw.items){
  if(items.length>=1000||!b||typeof b!=='object'||Array.isArray(b))continue;
  const name=String(b.bean??'').trim().slice(0,5000);if(!name)continue;
  let bid=typeof b.id==='string'?b.id.trim():'';if(!bid||bid.length>=160||seen.has(bid))bid=genId();
  seen.add(bid);
  const out={id:bid,active:typeof b.active==='boolean'?b.active:true};
  for(const k of B)out[k]=String(b[k]??'').trim().slice(0,5000);
  if(b.varietal!==undefined&&b.varietal!==null){const v=String(b.varietal).trim().slice(0,120);if(v)out.varietal=v;}
  if(b.altitude!==undefined&&b.altitude!==null){const a=String(b.altitude).trim().slice(0,80);if(a)out.altitude=a;}
  if(b[FLAVOR]!==undefined&&b[FLAVOR]!==null)out[FLAVOR]=String(b[FLAVOR]).trim().slice(0,3000);
  if(Number.isFinite(Number(b.bagWeight))&&Number(b.bagWeight)>0)out.bagWeight=Math.round(Number(b.bagWeight)*10)/10;
  if(Number.isFinite(Number(b.bagPrice))&&Number(b.bagPrice)>0)out.bagPrice=Math.round(Number(b.bagPrice));
  if(typeof b.finishedDate==='string'&&b.finishedDate.trim())out.finishedDate=b.finishedDate.trim().slice(0,32);
  if(b.rebuy==='yes'||b.rebuy==='maybe'||b.rebuy==='no')out.rebuy=b.rebuy;
  if(b.reflectionNote!==undefined&&b.reflectionNote!==null){const rn=String(b.reflectionNote).trim().slice(0,1000);if(rn)out.reflectionNote=rn;}
  if(beanOK(out))items.push(out);
 }
 data.beanCatalog={version:1,items};return data.beanCatalog;
}
function clean(r){
 const n=copy(r);
 for(const k of ['guideEvents','guideCursor','guideMode'])delete n[k];
 if(Array.isArray(n.beanComponents)){
  const comps=[];
  for(const x of n.beanComponents){
   if(!x||typeof x!=='object')continue;
   const g=Number(x.grams);
   if(!Number.isFinite(g)||g<=0)continue;
   comps.push({beanId:String(x.beanId||'').trim().slice(0,160),bean:String(x.bean||'').trim().slice(0,500),grams:Math.round(g*10)/10});
  }
  if(comps.length)n.beanComponents=comps;else delete n.beanComponents;
 }
 if(Array.isArray(n.steps)){
  for(const st of n.steps){
   if(!st||typeof st!=='object')continue;
   if(st.stepTemp!==undefined){const tv=Number(st.stepTemp);if(Number.isFinite(tv)&&tv>=15&&tv<=100)st.stepTemp=Math.round(tv*10)/10;else delete st.stepTemp;}
   if(st.valve!==undefined){const vv=String(st.valve||'').trim().slice(0,32);if(vv)st.valve=vv;else delete st.valve;}
  }
 }
 return n;
}
function same(a,b){return B.every(k=>(a[k]||'')===(b[k]||''));}
function stepState(type){const manual=['後加水（bypass）','後加冰塊'].includes(type),pour=['悶蒸注水','注水','繞圈注水','中心注水'].includes(type);return{manual,amount:manual||pour,kind:type==='後加水（bypass）'};}
function configureStep(type,sec,water,kind){const f=stepState(type.value);sec.disabled=f.manual;sec.required=!f.manual;sec.min=f.manual?'0':'1';if(f.manual)sec.value='0';else if(Number(sec.value)<=0)sec.value='20';water.disabled=!f.amount;water.required=f.amount;water.min=f.amount?'.1':'0';if(!f.amount)water.value='0';else if(Number(water.value)<=0)water.value='30';kind.parentElement.hidden=!f.kind;return f;}
function stepValue(x){const f=stepState(x.type.value),s={type:x.type.value,sec:f.manual?0:Number(x.sec.value),water:Number(x.water.value),note:x.note.value.trim()};if(f.kind)s.waterKind=x.kind.value;if(x.stepTemp!==undefined&&Number.isFinite(Number(x.stepTemp))&&Number(x.stepTemp)>=15&&Number(x.stepTemp)<=100)s.stepTemp=Number(x.stepTemp);if(typeof x.valve==='string'&&x.valve.trim())s.valve=x.valve.trim();return s;}
function postAmounts(r){let water=Number(r.cold)||0,ice=Number(r.ice)||0;for(const s of r.steps){if(s.type==='後加水（bypass）')water+=Number(s.water)||0;else if(s.type==='後加冰塊')ice+=Number(s.water)||0;}return{water,ice};}
function computeBeanCupStatsMap(allBeans,cups,formatDateFn){
 const list=Array.isArray(allBeans)?allBeans:[];
 const fmtDate=typeof formatDateFn==='function'?formatDateFn:(ms=>{const dt=new Date(ms);return `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`;});
 const map=new Map(),byId=new Map();
 for(const b of list){
  if(!b||!b.id)continue;
  byId.set(b.id,b);
  map.set(b.id,{count:0,usedGrams:0,rSum:0,rCnt:0,lastMs:0});
 }
 const cupList=Array.isArray(cups)?cups:[];
 for(const c of cupList){
  if(!c||c.incomplete||!c.recipe)continue;
  const t=Date.parse(c.date);
  const rt=Number(c.rating);
  const hasRt=Number.isFinite(rt)&&rt>=1&&rt<=5;
  const comps=Array.isArray(c.recipe.beanComponents)&&c.recipe.beanComponents.length?c.recipe.beanComponents:null;
  if(comps){
   const seenInCup=new Set();
   for(const comp of comps){
    if(!comp||typeof comp!=='object')continue;
    let target=comp.beanId?byId.get(comp.beanId):null;
    if(!target&&comp.bean)target=list.find(b=>b.bean===comp.bean);
    if(!target)continue;
    const st=map.get(target.id);
    if(!st)continue;
    const g=Number(comp.grams);
    if(Number.isFinite(g)&&g>0)st.usedGrams+=g;
    if(!seenInCup.has(target.id)){
     seenInCup.add(target.id);
     st.count++;
     if(Number.isFinite(t)&&t>st.lastMs)st.lastMs=t;
     if(hasRt){st.rSum+=rt;st.rCnt++;}
    }
   }
   continue;
  }
  let target=c.recipe.beanId?byId.get(c.recipe.beanId):null;
  if(!target)target=list.find(b=>same(c.recipe,b));
  if(!target)continue;
  const st=map.get(target.id);
  if(!st)continue;
  st.count++;
  st.usedGrams+=Number(c.recipe.dose)||0;
  if(Number.isFinite(t)&&t>st.lastMs)st.lastMs=t;
  if(hasRt){st.rSum+=rt;st.rCnt++;}
 }
 const out=new Map();
 for(const [id,st] of map){
  out.set(id,{count:st.count,usedGrams:Math.round(st.usedGrams*10)/10,avgRating:st.rCnt?Math.round((st.rSum/st.rCnt)*10)/10:null,lastDate:st.lastMs?fmtDate(st.lastMs):''});
 }
 return out;
}
if(typeof module!=='undefined'&&module.exports)module.exports={beanOK,catalogOK,normalizeBeanCatalog,clean,same,stepState,configureStep,stepValue,postAmounts,flavor,snapshotFlavor,pinnedFlavor,catalogFlavor,computeBeanCupStatsMap};
if(typeof document==='undefined'||document.getElementById('coffeeWorkspace'))return;
const $=id=>document.getElementById(id),L=(a,b)=>document.documentElement.lang==='en'?b:a,E=(t,s)=>{const x=document.createElement(t);if(s!==undefined)x.textContent=s;return x;};
const cardModuleBase=new URL('.',document.currentScript?document.currentScript.src:document.baseURI);
function additionText(r){const x=postAmounts(r);return(x.water>0?' · '+L('後加水 ','Bypass water ')+x.water+' g':'')+(x.ice>0?' · '+L('後加冰 ','Ice added ')+x.ice+' g':'');}
function grindGuideText(r){const g=typeof window!=='undefined'?window.CoffeeGrinderGuide:null;if(g)return g.formatGrindGuide(r,{lang:document.documentElement.lang});if(r.grindGuide||r.grindGuideEn)return L(r.grindGuide||r.grindGuideEn,r.grindGuideEn||r.grindGuide);const mNote=String(r.notes||'').match(/【推薦研磨】([^。\n]+)/);if(mNote&&document.documentElement.lang!=='en')return mNote[1];if(r.method==='愛樂壓')return L('中研磨（C5 Pro 刻度 11–15.2）','Medium (C5 Pro dial 11–15.2)');if(r.method==='浸泡式')return L('中粗研磨（C5 Pro 刻度 1圈4.2 ～ 1圈12）','Medium-coarse (C5 Pro dial 1r 4.2 to 1r 12)');if(r.method==='越南滴濾壺')return L('中細研磨（C5 Pro 刻度 12.1 ～ 1圈1.2）','Medium-fine (C5 Pro dial 12.1 to 1r 1.2)');if(r.method==='手沖'&&r.shape==='平底')return L('中研磨（C5 Pro 刻度 1圈1.2 ～ 1圈8.1）','Medium (C5 Pro dial 1r 1.2 to 1r 8.1)');if(r.method==='手沖')return L('中細至中研磨（C5 Pro 刻度 14.2 ～ 1圈5.2）','Medium-fine to medium (C5 Pro dial 14.2 to 1r 5.2)');return L('中研磨（C5 Pro 刻度 1圈0.2 ～ 1圈8.1）','Medium (C5 Pro dial 1r 0.2 to 1r 8.1)');}
const C_LABEL_EN={name:'Recipe name',method:'Brew method',dripper:'Dripper / brewer model',shape:'Dripper shape',material:'Material',filter:'Paper / filter',grinder:'Grinder',grind:'Grind setting',dose:'Coffee dose (g)',temp:'Water temperature (°C)',waterSource:'Water source / recipe',cold:'Added cold water (g)',ice:'Ice (g)',bean:'Coffee name',roaster:'Roaster',origin:'Origin / farm',process:'Processing',roast:'Roast level',roastDate:'Roast date',openDate:'Opened on'};
const PREP_STEP_EN={'悶蒸注水':'Bloom pour','注水':'Pour','等待／斷水':'Wait / pause','攪拌／繞圈':'Stir / swirl','下壓':'Press','開關閥門':'Operate valve','滴濾／等待完成':'Drawdown / finish','繞圈注水':'Circle pour','中心注水':'Center pour','攪拌':'Stir','後加水（bypass）':'Bypass water','後加冰塊':'Add ice'};
const OPT_EN={'手沖':'Pour-over','愛樂壓':'AeroPress','浸泡式':'Immersion','越南滴濾壺':'Vietnamese phin','其他':'Other','錐形':'Conical','平底':'Flat-bottom','梯形':'Trapezoid','浸泡／閥門式':'Immersion / valve','其他／不適用':'Other / N/A','樹脂／塑膠':'Resin / plastic','陶瓷':'Ceramic','玻璃':'Glass','金屬':'Metal','其他／未填':'Other / unspecified','未填':'Not specified','淺焙':'Light','中淺焙':'Medium-light','中焙':'Medium','中深焙':'Medium-dark','深焙':'Dark','剛好':'Just right','太淡':'Too weak','太濃':'Too strong',...PREP_STEP_EN};
const labels=[];function prune(){for(let i=labels.length-1;i>=0;i--)if(!labels[i][0].isConnected)labels.splice(i,1);}function text(x,a,b){labels.push([x,a,b||a]);x.textContent=L(a,b||a);return x;}function own(x){x.setAttribute('data-coffee-user-text','true');return x;}function button(p,a,b,fn){const x=text(E('button'),a,b);x.type='button';x.onclick=fn;p.append(x);return x;}
function field(p,a,b,value,type='text'){const w=E('label'),s=text(E('span'),a,b),x=E(Array.isArray(type)?'select':type==='textarea'?'textarea':'input');if(Array.isArray(type)){for(const v of [...new Set([...type,value])]){const enOpt=OPT_EN[v];const o=enOpt?text(E('option'),v,enOpt):E('option',v);o.value=v;x.append(o);}}else{if(type!=='textarea')x.type=type;x.maxLength=5000;if(type==='number'){x.min='0';x.step='any';}}x.value=value??'';w.append(s,x);p.append(w);return x;}
function detail(p,a,b){const d=E('details');d.append(text(E('summary'),a,b));p.append(d);return d;}
function modal(){const d=own(E('dialog'));d.className='workspace-dialog';document.body.append(d);return d;}
let bound=null;function beans(){if(bound!==db){if(db.beanCatalog===undefined){const items=[];for(const r of [...db.recipes,...db.cups.map(c=>c.recipe)]){if(!r.bean||items.length>=1000)continue;const b={id:uid(),active:true,...Object.fromEntries(B.map(k=>[k,String(r[k]||'')])),[FLAVOR]:snapshotFlavor(r)};if(beanOK(b)&&!items.some(x=>same(x,b)))items.push(b);}db.beanCatalog={version:1,items};}else{const prev=JSON.stringify(db.beanCatalog);normalizeBeanCatalog(db);if(prev!==JSON.stringify(db.beanCatalog)&&typeof save==='function')try{save();}catch(e){}}if(!catalogOK(db.beanCatalog))throw Error('Invalid bean catalog');bound=db;}return db.beanCatalog.items;}
try{beans();}catch(e){msg('Invalid bean catalog; back up existing data first.');return;}
const oldMigrate=migrate;migrate=function(d){const n=oldMigrate(d);if(n.beanCatalog!==undefined){normalizeBeanCatalog(n);if(!catalogOK(n.beanCatalog))throw Error('Invalid bean catalog');}return n;};
function stampBean(r,id){if(id==='__snapshot')return;const b=beans().find(x=>x.id===id);for(const k of B)r[k]=b?b[k]:k==='roast'?'未填':'';r[FLAVOR]=b?flavor(b):'';r.beanId=b?b.id:'';r.beanSnapshot=b?copy(b):null;}
function beanSelect(s,r,opts){
 const includeFinished=Boolean(opts&&opts.includeFinished);
 s.replaceChildren();
 const empty=E('option',L('暫不指定','Not specified'));empty.value='';s.append(empty);
 const allBeans=beans();
 let match=allBeans.find(b=>r&&((r.beanId&&b.id===r.beanId)||same(b,r)));
 const fmtOpt=b=>{
  const rest=beanRestInfo(b);
  const ageTag=rest&&rest.days>45?L(` · ⚠ 老豆！已烘 ${rest.days} 天`,` · ⚠ AGED ${rest.days}d`):'';
  const o=E('option',b.bean+(b.roastDate?' · '+b.roastDate:'')+ageTag+(!b.active?L('（封存）',' (archived)'):''));
  o.value=b.id;
  return o;
 };
 const activeList=allBeans.filter(b=>b.active||(!includeFinished&&b===match));
 for(const b of activeList)s.append(fmtOpt(b));
 if(includeFinished){
  const finList=allBeans.filter(b=>!b.active).sort((a,b)=>String(b.finishedDate||'').localeCompare(String(a.finishedDate||'')));
  if(finList.length){
   const grp=E('optgroup');grp.label=L('沖完的咖啡（歷史封存）','Finished beans (archived)');
   for(const b of finList)grp.append(fmtOpt(b));
   s.append(grp);
  }
 }
 if(r&&r.bean&&!match){const o=E('option',r.bean+L('（配方快照）',' (recipe snapshot)'));o.value='__snapshot';s.append(o);s.value='__snapshot';}
 else s.value=match?match.id:'';
}
function gearSelect(s,r,t){s.replaceChildren();const empty=E('option',L('暫不指定','Not specified'));empty.value='';s.append(empty);const items=db.equipment?.items||[],match=items.find(x=>x.type===t&&x.name===r[t]&&(t==='dripper'?x.shape===r.shape&&x.material===r.material:x.unit===(r.grindUnit||'')));const sorted=items.filter(x=>x.type===t&&(x.active||x===match)).sort((a,b)=>Number(!!b.primary)-Number(!!a.primary));for(const x of sorted){const o=E('option',(x.primary?'★ ':'')+x.name);o.value=x.id;s.append(o);}if(r[t]&&!match){const o=E('option',r[t]+L('（配方快照）',' (recipe snapshot)'));o.value='__snapshot';s.append(o);s.value='__snapshot';}else s.value=match?match.id:'';}
function stampGear(r,t,id){if(id==='__snapshot')return;const x=(db.equipment?.items||[]).find(x=>x.id===id&&x.type===t);r[t]=x?x.name:'';r[t+'EquipmentId']=x?x.id:'';r.equipmentSnapshot=r.equipmentSnapshot||{};r.equipmentSnapshot[t]=x?copy(x):null;if(t==='dripper'){r.shape=x?x.shape:'其他／不適用';r.material=x?x.material:'其他／未填';}else{r.grind='';r.grindUnit=x?x.unit:'';}}
const nav=document.querySelector('nav'),history=$('history'),records=E('div'),my=own(E('div'));my.id='coffeeWorkspace';for(const child of [...history.children])records.append(child);history.append(my,records);const title=text(E('h2'),'我的咖啡','My coffee'),tabs=E('div'),beanPanel=E('div'),gearPanel=E('div');my.append(title,tabs,beanPanel,gearPanel);tabs.className='workspace-tabs';let sub='beans',logsDirty=false;const subButtons={};function showSub(v){sub=v;beanPanel.hidden=v!=='beans';gearPanel.hidden=v!=='gear';records.hidden=v!=='records';for(const k of Object.keys(subButtons))subButtons[k].setAttribute('aria-pressed',String(k===v));if(v==='records'&&history&&!history.hidden&&logsDirty&&typeof logs==='function')logs();}
for(const [v,a,b]of [['beans','咖啡豆','Coffee beans'],['gear','我的器材','Equipment'],['records','沖煮紀錄','Brew journal']])subButtons[v]=button(tabs,a,b,()=>{showSub(v);refresh();});
const toolbar=$('coffeeEquipmentManager');if(toolbar)gearPanel.append(toolbar);const gearList=E('div');gearPanel.append(gearList);
function go(id,push=true){const raw=id;if(id==='brew-edit')id='brew';if(!['brew','guide','history','settings'].includes(id))id='brew';const navId=id==='guide'?'brew':id;document.querySelectorAll('main>section').forEach(s=>s.hidden=s.id!==id);nav.querySelectorAll('button').forEach(b=>{if(b.dataset.tab==='guide')b.hidden=id!=='guide';const isCur=b.dataset.tab===navId;b.classList.toggle('coffee-current-tab',isCur);if(isCur)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});if(id==='history'){logs();refresh();}if(push&&location.hash!=='#'+id)window.history.pushState(null,'','#'+id);if(typeof window!=='undefined'&&typeof window.scrollTo==='function')try{window.scrollTo(0,0);}catch(e){}if(typeof window!=='undefined'&&typeof window.dispatchEvent==='function'&&typeof CustomEvent==='function')try{window.dispatchEvent(new CustomEvent('coffee-tab-change',{detail:{id,raw}}));}catch(e){}}
for(const b of nav.querySelectorAll('button')){b.onclick=()=>go(b.dataset.tab);if(b.dataset.tab==='history')text(own(b),'我的咖啡','My coffee');if(b.dataset.tab==='brew')text(own(b),'沖煮台','Brew');if(b.dataset.tab==='settings'){text(own(b),'設定','Settings');b.classList.add('workspace-settings');}}
for(const key of ['brew','history','guide','settings']){const b=nav.querySelector('[data-tab='+key+']');if(b){if(key==='guide'&&location.hash!=='#guide')b.hidden=true;nav.append(b);}}
for(const event of ['popstate','hashchange'])window.addEventListener(event,e=>{e.stopImmediatePropagation();go(location.hash.slice(1),false);},true);
const back=$('guide').querySelector('button');if(back){text(own(back),'← 返回沖煮台','← Back to Brew');back.onclick=()=>go('brew');}
const beanDialog=modal();function editBean(item=null,after=null,opts=null){
 beanDialog.replaceChildren();
 beanDialog.append(text(E('h2'),item?'編輯咖啡豆':'新增咖啡豆',item?'Edit coffee':'Add coffee'));
 const scanBox=E('div');scanBox.className='bean-scan-box';
 const scanActions=E('div');scanActions.className='bean-scan-actions';
 const camInput=E('input');camInput.type='file';camInput.accept='image/*';camInput.setAttribute('capture','environment');camInput.hidden=true;
 const fileInput=E('input');fileInput.type='file';fileInput.accept='image/*';fileInput.multiple=true;fileInput.hidden=true;
 const scanStatus=E('p');scanStatus.className='bean-scan-status hint';scanStatus.setAttribute('role','status');
 const scanPreview=E('img');scanPreview.className='bean-scan-preview';scanPreview.alt=L('豆袋預覽','Coffee bag preview');scanPreview.hidden=true;
 const stagingTray=E('div');stagingTray.className='bean-scan-tray';stagingTray.hidden=true;
 const scanHint=text(E('p'),'拍豆袋標籤自動填表（需登入 Google；可旋轉或裁切外緣 15% 避開宅配單個資，照片不存雲端）。','Snap bag labels to auto-fill (Google sign-in required; rotate or crop outer 15% margin to hide shipping labels; photos are not stored).');
 scanHint.className='hint bean-scan-hint';
 const form=E('form'),controls={};
 let scanning=false;
 const stagedSlots=[null,null];
 let pendingSlotTarget=null;
 function revokeSlot(idx){
  const sl=stagedSlots[idx];
  if(sl&&sl.objectUrl){try{URL.revokeObjectURL(sl.objectUrl);}catch(e){}}
  stagedSlots[idx]=null;
 }
 function clearStagedSlots(){
  revokeSlot(0);revokeSlot(1);pendingSlotTarget=null;
  renderStagingTray();
 }
 beanDialog.onclose=()=>{revokeSlot(0);revokeSlot(1);};
 function transformSlotCanvas(slot,maxEdge){
  return new Promise((resolve,reject)=>{
   if(!slot||!slot.objectUrl){reject(Error('IMAGE_INVALID'));return;}
   const img=new Image();
   img.onload=()=>{
    try{
     const nw=img.naturalWidth||img.width,nh=img.naturalHeight||img.height;
     if(!nw||!nh)throw Error('IMAGE_INVALID');
     const margin=slot.crop?0.15:0;
     const sx=Math.round(nw*margin),sy=Math.round(nh*margin);
     const sw=Math.max(1,Math.round(nw*(1-margin*2))),sh=Math.max(1,Math.round(nh*(1-margin*2)));
     const rot=((Number(slot.rot)||0)%360+360)%360;
     const swap=rot===90||rot===270;
     const scale=Math.min(1,maxEdge/Math.max(sw,sh));
     const dw=Math.max(1,Math.round(sw*scale)),dh=Math.max(1,Math.round(sh*scale));
     const cw=swap?dh:dw,ch=swap?dw:dh;
     const cv=E('canvas');cv.width=cw;cv.height=ch;
     const ctx=cv.getContext('2d');
     if(!ctx)throw Error('Canvas unavailable');
     ctx.fillStyle='#000000';ctx.fillRect(0,0,cw,ch);
     ctx.translate(cw/2,ch/2);
     ctx.rotate((rot*Math.PI)/180);
     ctx.drawImage(img,sx,sy,sw,sh,-dw/2,-dh/2,dw,dh);
     resolve(cv);
    }catch(err){reject(err);}
   };
   img.onerror=()=>reject(Error('IMAGE_INVALID'));
   img.src=slot.objectUrl;
  });
 }
 async function prepareSlotFile(slot){
  if(!slot||!slot.file)return null;
  if(!slot.rot&&!slot.crop)return slot.file;
  const cv=await transformSlotCanvas(slot,1400);
  const blob=await new Promise(res=>cv.toBlob(b=>res(b),'image/jpeg',0.88));
  if(!blob)return slot.file;
  return typeof File==='function'?new File([blob],(slot.file.name||'bag')+'.jpg',{type:'image/jpeg'}):blob;
 }
 function showLoginAction(){
  scanStatus.replaceChildren(document.createTextNode(L('請先登入 Google 帳號才能使用拍豆袋辨識：','Sign in with Google first to scan coffee bags: ')));
  const loginBtn=E('button',L('立即登入 Google','Sign in with Google'));loginBtn.type='button';loginBtn.className='bean-scan-login';
  loginBtn.onclick=async()=>{
   const scanner=window.CoffeeBeanScanner;
   if(!scanner||typeof scanner.signIn!=='function'){msg(L('雲端模組尚未載入完成，請稍後再試。','Cloud module is still loading; try again shortly.'));return;}
   loginBtn.disabled=true;
   try{await scanner.signIn();scanStatus.textContent=L('✓ 已登入！現在可以拍豆袋或選照片辨識。','✓ Signed in! You can now snap or choose a coffee bag photo.');scanStatus.classList.remove('is-error');scanStatus.classList.add('is-ok');}
   catch(err){scanStatus.textContent=L('登入未完成，請再試一次。','Sign-in was cancelled or failed.');loginBtn.disabled=false;}
  };
  scanStatus.append(loginBtn);
 }
 function ensureScannerReady(){
  const scanner=window.CoffeeBeanScanner;
  if(!scanner||typeof scanner.scanFile!=='function'){
   scanStatus.classList.remove('is-ok');scanStatus.classList.add('is-error');
   scanStatus.textContent=L('AI 辨識模組尚未載入完成，請稍候或重新整理頁面。','AI scanner module is not ready yet. Please wait or reload.');
   return false;
  }
  if(typeof scanner.isSignedIn==='function'&&!scanner.isSignedIn()){
   scanStatus.classList.remove('is-ok');scanStatus.classList.add('is-error');
   showLoginAction();
   return false;
  }
  return true;
 }
 const camBtn=button(scanActions,'📷 拍豆袋','📷 Snap bag',()=>{if(!scanning&&ensureScannerReady()){pendingSlotTarget=null;camInput.click();}});
 const pickBtn=button(scanActions,'🖼 選照片（最多 2 張）','🖼 Choose photo(s) (max 2)',()=>{if(!scanning&&ensureScannerReady()){pendingSlotTarget=null;fileInput.click();}});
 camBtn.className='bean-scan-btn';pickBtn.className='bean-scan-btn';
 function stageFiles(fileOrFiles){
  const list=(Array.isArray(fileOrFiles)?fileOrFiles:[fileOrFiles]).filter(Boolean).slice(0,2);
  if(!list.length)return;
  if(list.length===2){
   revokeSlot(0);revokeSlot(1);
   stagedSlots[0]={file:list[0],objectUrl:URL.createObjectURL(list[0]),rot:0,crop:false};
   stagedSlots[1]={file:list[1],objectUrl:URL.createObjectURL(list[1]),rot:0,crop:false};
  }else{
   const idx=pendingSlotTarget!==null?pendingSlotTarget:(!stagedSlots[0]?0:(!stagedSlots[1]?1:0));
   revokeSlot(idx);
   stagedSlots[idx]={file:list[0],objectUrl:URL.createObjectURL(list[0]),rot:0,crop:false};
  }
  pendingSlotTarget=null;
  scanPreview.hidden=true;
  scanStatus.classList.remove('is-error','is-ok');
  const count=stagedSlots.filter(Boolean).length;
  scanStatus.textContent=count===1
   ?L('已暫存正面照片：可旋轉／裁切外緣、補拍背面，或直接按「✨ 開始 AI 辨識」。','Front photo staged: rotate/crop, add back photo, or tap "✨ Start AI Scan".')
   :L('已暫存正反面 2 張照片：確認方向後按「✨ 開始 AI 辨識」。','Front & back photos staged: verify orientation and tap "✨ Start AI Scan".');
  renderStagingTray();
 }
 function renderStagingTray(){
  stagingTray.replaceChildren();
  const filledCount=stagedSlots.filter(Boolean).length;
  stagingTray.hidden=filledCount===0;
  if(!filledCount)return;
  const grid=E('div');grid.className='bean-scan-slots';
  const slotMeta=[
   {idx:0,zh:'正面 Front',en:'Front'},
   {idx:1,zh:'背面 Back（選填）',en:'Back (optional)'}
  ];
  for(const sm of slotMeta){
   const sl=stagedSlots[sm.idx];
   const card=E('div');card.className='bean-scan-slot'+(sl?' is-filled':' is-empty');
   const head=E('div');head.className='bean-scan-slot-head';
   head.append(E('span',L(sm.zh,sm.en)));
   if(sl&&sl.crop){const ct=E('span',L('已裁 15%','Cropped 15%'));ct.className='bean-scan-crop-tag';head.append(ct);}
   card.append(head);
   if(sl){
    const thumb=E('img');thumb.className='bean-scan-slot-thumb';thumb.alt=L(sm.zh,sm.en);
    if(!sl.rot&&!sl.crop){thumb.src=sl.objectUrl;}
    else{
     thumb.src=sl.objectUrl;
     transformSlotCanvas(sl,320).then(cv=>{if(stagedSlots[sm.idx]===sl)thumb.src=cv.toDataURL('image/jpeg',0.78);}).catch(()=>{});
    }
    const tools=E('div');tools.className='bean-scan-slot-tools';
    const rotBtn=E('button',L('↻ 旋轉 90°','↻ Rotate 90°'));rotBtn.type='button';rotBtn.disabled=scanning;
    rotBtn.onclick=()=>{sl.rot=(sl.rot+90)%360;renderStagingTray();};
    const cropBtn=E('button',L('✂ 裁切邊緣','✂ Crop edges'));cropBtn.type='button';cropBtn.disabled=scanning;
    cropBtn.setAttribute('aria-pressed',String(sl.crop));
    cropBtn.className=sl.crop?'is-active':'';
    cropBtn.onclick=()=>{sl.crop=!sl.crop;renderStagingTray();};
    const rmBtn=E('button','✕');rmBtn.type='button';rmBtn.disabled=scanning;rmBtn.title=L('移除此照片','Remove photo');
    rmBtn.onclick=()=>{revokeSlot(sm.idx);renderStagingTray();};
    tools.append(rotBtn,cropBtn,rmBtn);
    card.append(thumb,tools);
   }else{
    const addSlotBtn=E('button',sm.idx===1?L('＋ 補拍背面','＋ Snap back'):L('＋ 拍正面','＋ Snap front'));
    addSlotBtn.type='button';addSlotBtn.className='bean-scan-slot-add';addSlotBtn.disabled=scanning;
    addSlotBtn.onclick=()=>{if(!scanning&&ensureScannerReady()){pendingSlotTarget=sm.idx;camInput.click();}};
    const pickSlotBtn=E('button',L('從相簿選','From gallery'));
    pickSlotBtn.type='button';pickSlotBtn.className='bean-scan-slot-add';pickSlotBtn.disabled=scanning;
    pickSlotBtn.onclick=()=>{if(!scanning&&ensureScannerReady()){pendingSlotTarget=sm.idx;fileInput.click();}};
    card.append(addSlotBtn,pickSlotBtn);
   }
   grid.append(card);
  }
  const foot=E('div');foot.className='bean-scan-tray-foot';
  if(stagedSlots[0]&&!stagedSlots[1]){
   const backBtn=E('button',L('＋ 補拍背面','＋ Snap back'));backBtn.type='button';backBtn.disabled=scanning;
   backBtn.onclick=()=>{if(!scanning&&ensureScannerReady()){pendingSlotTarget=1;camInput.click();}};
   foot.append(backBtn);
  }
  const goScanBtn=E('button',scanning?L('辨識中…','Scanning…'):L(`✨ 開始 AI 辨識（${filledCount} 張）`,`✨ Start AI Scan (${filledCount})`));
  goScanBtn.type='button';goScanBtn.className='bean-scan-go-btn';goScanBtn.disabled=scanning;
  goScanBtn.onclick=async()=>{
   if(scanning||!ensureScannerReady())return;
   const activeSlots=stagedSlots.filter(Boolean);
   if(!activeSlots.length)return;
   try{
    scanning=true;renderStagingTray();
    const preparedFiles=(await Promise.all(activeSlots.map(prepareSlotFile))).filter(Boolean);
    scanning=false;
    await handleScanFile(preparedFiles);
   }catch(err){
    scanning=false;renderStagingTray();
    scanStatus.classList.remove('is-ok');scanStatus.classList.add('is-error');
    scanStatus.textContent=L('影像處理失敗，請重新選擇照片。','Could not process image; please choose again.');
   }
  };
  foot.append(goScanBtn);
  stagingTray.append(grid,foot);
 }
 async function handleScanFile(fileOrFiles){
  const list=Array.isArray(fileOrFiles)?fileOrFiles.filter(Boolean).slice(0,2):[fileOrFiles].filter(Boolean);
  if(!list.length||scanning)return;
  try{
   if(!ensureScannerReady())return;
   const scanner=window.CoffeeBeanScanner;
   scanning=true;camBtn.disabled=pickBtn.disabled=true;renderStagingTray();
   scanStatus.classList.remove('is-ok','is-error');
   scanStatus.textContent=list.length>1
    ?L('正在合讀正反面豆袋標籤，請稍候…','Reading front & back coffee bag labels…')
    :L('正在辨識豆袋標籤，請稍候…','Reading coffee bag label…');
   const res=await scanner.scanFile(list.length>1?list:list[0],{lang:document.documentElement.lang});
   if(res.previewDataUrl&&!stagedSlots.some(Boolean)){scanPreview.src=res.previewDataUrl;scanPreview.hidden=false;}
   const d=res.beanData||{};
   let filled=0;
   for(const k of ['bean','roaster','origin','process','roastDate']){
    if(d[k]){controls[k].value=d[k];filled++;}
   }
   if(d.varietal){varietalInput.value=String(d.varietal).trim().slice(0,120);filled++;}
   if(d.altitude){altitudeInput.value=String(d.altitude).trim().slice(0,80);filled++;}
   if(d.roast&&d.roast!=='未填'){controls.roast.value=d.roast;filled++;}
   if(d.beanFlavor){controls[FLAVOR].value=d.beanFlavor;filled++;}
   if(Number.isFinite(Number(d.bagWeight))&&Number(d.bagWeight)>0){bagWeightInput.value=String(d.bagWeight);filled++;}
   if(Number.isFinite(Number(d.bagPrice))&&Number(d.bagPrice)>0){bagPriceInput.value=String(d.bagPrice);filled++;}
   if(filled>0){
    scanStatus.classList.add('is-ok');
    scanStatus.textContent=L(`✓ 已自動填入 ${filled} 項豆袋資訊，請核對後按「儲存咖啡豆」。`,`✓ Auto-filled ${filled} fields. Review and click Save coffee.`);
    if(!controls.bean.value.trim())controls.bean.focus();
   }else{
    scanStatus.classList.add('is-error');
    scanStatus.textContent=L('未在照片中辨識出清楚的豆袋資訊，請換光線較亮、對焦清晰的照片再試。','No clear coffee label info detected. Try a brighter, sharper photo.');
   }
  }catch(err){
   scanStatus.classList.remove('is-ok');scanStatus.classList.add('is-error');
   const utils=window.CoffeeBeanScannerUtils;
   const info=utils&&typeof utils.classifyScanError==='function'?utils.classifyScanError(err):{code:'UNKNOWN',zh:'辨識失敗，請稍後再試。',en:'Scan failed. Please try again.'};
   if(info.code==='NOT_SIGNED_IN')showLoginAction();
   else scanStatus.textContent=L(info.zh,info.en);
  }finally{
   scanning=false;camBtn.disabled=pickBtn.disabled=false;camInput.value='';fileInput.value='';renderStagingTray();
  }
 }
 camInput.onchange=()=>{if(camInput.files&&camInput.files[0]){stageFiles(camInput.files[0]);camInput.value='';}};
 fileInput.onchange=()=>{if(fileInput.files&&fileInput.files.length){stageFiles(Array.from(fileInput.files).slice(0,2));fileInput.value='';}};
 scanBox.append(scanActions,camInput,fileInput,stagingTray,scanHint,scanPreview,scanStatus);
 beanDialog.append(scanBox);
 for(const k of B){const c=C.find(c=>c[0]===k);controls[k]=field(form,c[1],C_LABEL_EN[c[0]]||c[1],item?item[k]:c[3],c[2]);}
 if(controls.openDate){
  const openWrap=E('div');openWrap.className='ws-date-with-chip';
  controls.openDate.replaceWith(openWrap);
  const todayChip=text(E('button'),'今日開封','Today');
  todayChip.type='button';todayChip.className='ws-today-chip';
  todayChip.onclick=()=>{
   controls.openDate.value=localIsoDate();
   controls.openDate.dispatchEvent(new Event('input',{bubbles:true}));
   controls.openDate.dispatchEvent(new Event('change',{bubbles:true}));
  };
  openWrap.append(controls.openDate,todayChip);
 }
 const varietalInput=field(form,'品種（選填）','Varietal (optional)',item&&typeof item.varietal==='string'?item.varietal:'','text');
 varietalInput.maxLength=120;varietalInput.placeholder=L('例如 Geisha、SL28、74110','e.g. Geisha, SL28, 74110');
 const altitudeInput=field(form,'海拔（選填）','Altitude (optional)',item&&typeof item.altitude==='string'?item.altitude:'','text');
 altitudeInput.maxLength=80;altitudeInput.placeholder=L('例如 1900–2100 m','e.g. 1900–2100 m');
 const bagWeightInput=field(form,'袋重 / 總克數 g（選填）','Bag weight g (optional)',item&&Number.isFinite(Number(item.bagWeight))&&Number(item.bagWeight)>0?String(item.bagWeight):'','number');
 bagWeightInput.min='0';bagWeightInput.max='5000';bagWeightInput.step='0.1';bagWeightInput.placeholder=L('例如 227 或 200','e.g. 227 or 200');
 const bagPriceInput=field(form,'整袋價格 NT$（選填，用於計算每杯成本）','Bag price (optional, for cost per cup)',item&&Number.isFinite(Number(item.bagPrice))&&Number(item.bagPrice)>0?String(item.bagPrice):'','number');
 bagPriceInput.min='0';bagPriceInput.max='100000';bagPriceInput.step='1';bagPriceInput.placeholder=L('例如 480','e.g. 480');
 controls[FLAVOR]=field(form,'風味描述（選填）','Flavor description (optional)',item?flavor(item):'','textarea');
 controls[FLAVOR].maxLength=3000;controls[FLAVOR].rows=3;controls[FLAVOR].style.width='100%';
 form.append(text(E('p'),'記錄這支豆子的風味，與每杯品飲筆記分開。填寫袋重後，每沖一杯會自動計算剩餘克數。','Describe this coffee separately from cup notes. Adding bag weight auto-tracks remaining grams per brew.'));
 controls.bean.required=true;
 const beanSpan=controls.bean.closest('label')?.querySelector('span');
 if(beanSpan&&!beanSpan.textContent.includes('*'))beanSpan.textContent+=' *';
 const submitRow=E('div');submitRow.className='ws-bean-submit-row';
 const submit=text(E('button'),'儲存咖啡豆','Save coffee');submit.type='submit';submitRow.append(submit);
 function resetNewBeanForm(savedName){
  for(const k of B){const spec=C.find(c=>c[0]===k);controls[k].value=spec?spec[3]:'';}
  varietalInput.value='';altitudeInput.value='';bagWeightInput.value='';bagPriceInput.value='';controls[FLAVOR].value='';
  clearStagedSlots();
  scanPreview.hidden=true;scanPreview.removeAttribute('src');
  scanStatus.classList.remove('is-error');scanStatus.classList.add('is-ok');
  scanStatus.textContent=L(`✓ 已儲存「${savedName}」，可繼續拍下一包豆袋！`,`✓ Saved "${savedName}". Ready to scan the next bag!`);
  beanDialog.scrollTop=0;
  camBtn.focus();
 }
 function commitBean(scanNext){
  if(!form.reportValidity())return;
  const bwRaw=bagWeightInput.value.trim();const bwVal=bwRaw===''?null:Number(bwRaw);
  const bpRaw=bagPriceInput.value.trim();const bpVal=bpRaw===''?null:Number(bpRaw);
  const varVal=varietalInput.value.trim().slice(0,120);
  const altVal=altitudeInput.value.trim().slice(0,80);
  const b={id:item?item.id:uid(),active:item?item.active:true,...Object.fromEntries(B.map(k=>[k,controls[k].value.trim()])),[FLAVOR]:controls[FLAVOR].value.trim()};
  if(varVal)b.varietal=varVal;
  if(altVal)b.altitude=altVal;
  if(item&&item.finishedDate)b.finishedDate=item.finishedDate;
  if(item&&(item.rebuy==='yes'||item.rebuy==='maybe'||item.rebuy==='no'))b.rebuy=item.rebuy;
  if(item&&typeof item.reflectionNote==='string'&&item.reflectionNote.trim())b.reflectionNote=item.reflectionNote.trim().slice(0,1000);
  if(bwVal!==null&&Number.isFinite(bwVal)&&bwVal>0)b.bagWeight=Math.round(bwVal*10)/10;
  if(bpVal!==null&&Number.isFinite(bpVal)&&bpVal>0)b.bagPrice=Math.round(bpVal);
  if(!beanOK(b)||(!item&&beans().length>=1000)){msg(L('請確認豆名與資料數量','Check the coffee name and catalog limit'));return;}
  const list=beans(),i=list.findIndex(x=>x.id===b.id);
  const previous=i<0?null:list[i];
  if(i<0)list.push(b);else list[i]=b;
  if(!save()){
   if(i<0)list.splice(list.indexOf(b),1);else list[i]=previous;
   msg(L('未能儲存咖啡豆，原資料保留；請先備份並檢查儲存狀態。','Could not save the coffee. Original data was kept; back up and check storage.'));
   return;
  }
  if(after)after(b);
  refresh();
  if(scanNext&&!item){
   msg(L(`已儲存「${b.bean}」，可繼續掃描下一包`,`Saved "${b.bean}" — ready for next bag`));
   resetNewBeanForm(b.bean);
  }else{
   beanDialog.close();
  }
 }
 if(!item){
  const saveNextBtn=text(E('button'),'儲存並掃描下一包','Save & Scan Next');
  saveNextBtn.type='button';saveNextBtn.className='ws-bean-save-next';
  saveNextBtn.onclick=()=>commitBean(true);
  submitRow.append(saveNextBtn);
 }
 form.append(submitRow);
 beanDialog.append(form);
 button(beanDialog,'取消','Cancel',()=>beanDialog.close());
 form.onsubmit=e=>{e.preventDefault();commitBean(false);};
 beanDialog.showModal();
 if(opts&&opts.focusScan){
  if(window.CoffeeBeanScanner&&typeof window.CoffeeBeanScanner.isSignedIn==='function'&&!window.CoffeeBeanScanner.isSignedIn()){
   scanStatus.classList.remove('is-ok');scanStatus.classList.add('is-error');
   showLoginAction();
  }
  camBtn.focus();
 }
}
function localIsoDate(d=new Date()){
 const dt=d instanceof Date?d:new Date(d);
 return `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`;
}
let beanListTab='active';
function buildBeanCupStatsMap(){
 return computeBeanCupStatsMap(beans(),db.cups,localIsoDate);
}
function beanCupStats(b){
 const map=buildBeanCupStatsMap();
 return map.get(b.id)||{count:0,usedGrams:0,avgRating:null,lastDate:''};
}
function beanRestInfo(b){
 if(!b||!b.roastDate)return null;
 const t=Date.parse(b.roastDate+'T00:00:00');
 if(!Number.isFinite(t))return null;
 const days=Math.floor((Date.now()-t)/86400000);
 if(days<0)return null;
 const roast=String(b.roast||'');
 const minRest=/淺/.test(roast)?7:/中深|深/.test(roast)?3:5;
 const maxPeak=/深/.test(roast)?18:35;
 let tag='',tone='ok';
 if(days<minRest){tag=L(`排氣旺・建議再養 ${minRest-days} 天`,`Degassing · rest ${minRest-days}d`);tone='rest';}
 else if(days<=maxPeak){tag=L('賞味期','Peak window');tone='peak';}
 else if(days>45){tag=L('已過 45 天・風味可能老化','Aged >45d · flavor may fade');tone='old';}
 else{tag=L('風味漸緩','Past peak');tone='rest';}
 return{days,tag,tone};
}
if(typeof window!=='undefined')window.CoffeeBeanRestInfo=beanRestInfo;
function refresh(){
 const items=beans();
 const activeItems=items.filter(b=>b.active);
 const finishedItems=items.filter(b=>!b.active).sort((a,b)=>{
  const da=String(a.finishedDate||''),db2=String(b.finishedDate||'');
  if(da&&db2&&da!==db2)return db2.localeCompare(da);
  if(da!==db2)return db2?1:-1;
  return 0;
 });
 beanPanel.replaceChildren();
 prune();
 button(beanPanel,'＋新增咖啡豆','＋ Add coffee',()=>editBean());
 button(beanPanel,'📷 拍豆袋新增','📷 Scan coffee bag',()=>editBean(null,null,{focusScan:true}));
 const seg=own(E('div'));seg.className='ws-bean-seg';seg.setAttribute('role','group');
 const mkSeg=(id,zh,enLbl,cnt)=>{
  const bt=E('button',L(`${zh} (${cnt})`,`${enLbl} (${cnt})`));
  bt.type='button';bt.className='ws-bean-seg-btn';
  bt.setAttribute('aria-pressed',String(beanListTab===id));
  bt.onclick=()=>{beanListTab=id;refresh();};
  return bt;
 };
 seg.append(mkSeg('active','喝中','Active',activeItems.length),mkSeg('finished','沖完的咖啡','Finished',finishedItems.length));
 beanPanel.append(seg);
 const shown=beanListTab==='finished'?finishedItems:activeItems;
 const listWrap=own(E('div'));listWrap.className='ws-bean-list';
 if(!shown.length){
  const empty=E('p',beanListTab==='finished'
   ?L('這裡專門記錄喝完的豆子。在「喝中」清單按下「喝完了」，豆子就會移到這裡，選豆時不會再撈半天！','Finished beans live here. Tap "Finished" on any active bean to move it out of your brew picker.')
   :finishedItems.length
    ?L('目前沒有正在喝的豆子。點上方「＋新增咖啡豆」或去「沖完的咖啡」點「再喝一包」。','No active beans right now. Add a new coffee above or restore one from Finished.')
    :L('先新增咖啡豆，沖煮時就能直接選取。','Add a coffee to select it when brewing.'));
  empty.className='hint ws-bean-empty';
  listWrap.append(empty);
  if(beanListTab==='active'){
   const quickAdd=button(listWrap,'＋ 立即新增咖啡豆','＋ Add your first coffee',()=>editBean());
   quickAdd.style.marginTop='8px';
  }
 }
 const statsMap=buildBeanCupStatsMap();
 for(const b of shown){
  const box=E('article');box.className='box'+(b.active?'':' ws-bean-finished');box.dataset.beanId=b.id;
  const heading=E('h3',b.bean);
  if(!b.active&&(b.rebuy==='yes'||b.rebuy==='maybe'||b.rebuy==='no')){
   const rbLabels={yes:L('★ 必回購','★ Must rebuy'),maybe:L('◎ 可再試','◎ Maybe'),no:L('✕ 不回購','✕ Pass')};
   const rb=E('span',rbLabels[b.rebuy]);rb.className=`ws-rebuy-badge is-${b.rebuy}`;
   heading.append(' ',rb);
  }
  box.append(heading);
  const st=statsMap.get(b.id)||{count:0,usedGrams:0,avgRating:null,lastDate:''};
  const metaParts=[b.roaster,b.origin,b.varietal,b.altitude,b.process,b.roastDate];
  if(!b.active){
   if(b.finishedDate)metaParts.push(L('沖完 ','Finished ')+b.finishedDate);
   if(st.count>0)metaParts.push(L(`共沖 ${st.count} 杯`,`${st.count} brew${st.count>1?'s':''}`));
  }else if(st.count>0){
   metaParts.push(L(`已沖 ${st.count} 杯`,`${st.count} brew${st.count>1?'s':''}`));
  }
  if(st.avgRating)metaParts.push(L(`均分 ${st.avgRating} ★`,`Avg ${st.avgRating} ★`));
  const bpNum=Number(b.bagPrice),bwNum=Number(b.bagWeight);
  if(Number.isFinite(bpNum)&&bpNum>0){
   if(Number.isFinite(bwNum)&&bwNum>0){
    const savedRec=(db&&Array.isArray(db.recipes))?(db.recipes.find(x=>x&&x.id===selected)||db.recipes[0]):null;
    const curDose=(savedRec&&Number(savedRec.dose)>0)?Number(savedRec.dose):15;
    const perCup=Math.round((bpNum/bwNum)*curDose);
    metaParts.push(st.count>0
     ?L(`$${bpNum}（約 $${perCup}/杯・以目前 ${curDose}g 計）`,`$${bpNum} (~$${perCup}/cup at ${curDose}g)`)
     :L(`NT$${bpNum}（預估每杯約 NT$${perCup}・以目前 ${curDose}g 計）`,`NT$${bpNum} (est. ~NT$${perCup}/cup at ${curDose}g)`));
   }else metaParts.push(`$${bpNum}`);
  }
  box.append(E('p',metaParts.filter(Boolean).join(' · ')));
  if(b.active){
   const rest=beanRestInfo(b);
   const bw=Number(b.bagWeight);
   if(rest||(Number.isFinite(bw)&&bw>0)){
    const tracker=own(E('div'));tracker.className='ws-bean-tracker';
    if(rest){
     const restLine=E('div');restLine.className=`ws-bean-rest is-${rest.tone}`;
     restLine.textContent=L(`烘後第 ${rest.days} 天`,`Day ${rest.days} off roast`)+(rest.tag?` · ${rest.tag}`:'');
     tracker.append(restLine);
    }
    if(Number.isFinite(bw)&&bw>0){
     const rem=Math.max(0,Math.round((bw-st.usedGrams)*10)/10);
     const pct=Math.max(0,Math.min(100,Math.round((rem/bw)*100)));
     const stockRow=E('div');stockRow.className='ws-bean-stock-row';
     const stockLbl=E('span',L(`剩餘 ${rem} g / ${bw} g`,`${rem} g / ${bw} g left`));
     const stockState=E('span',rem===0?L('已用完','Empty'):rem<=30?L('快喝完','Running low'):`${pct}%`);
     stockState.className='ws-bean-stock-pct'+(rem<=30?' is-low':'');
     stockRow.append(stockLbl,stockState);
     const bar=E('div');bar.className='ws-bean-bar';
     const fillEl=E('div');fillEl.className='ws-bean-bar-fill'+(rem<=30?' is-low':'');fillEl.style.width=pct+'%';
     bar.append(fillEl);
     tracker.append(stockRow,bar);
    }
    box.append(tracker);
   }
  }
  if(flavor(b))box.append(E('p',flavor(b)));
  if(!b.active&&b.reflectionNote){
   const rnP=E('p',L('結案心得：','Reflection: ')+b.reflectionNote);
   rnP.className='hint ws-bean-reflection-preview';
   box.append(rnP);
  }
  button(box,'編輯','Edit',()=>editBean(b));
  button(box,b.active?'喝完了':'再喝一包',b.active?'Finished':'Brew again',()=>{
   const prevActive=b.active,prevDate=b.finishedDate;
   if(b.active){
    b.active=false;
    b.finishedDate=localIsoDate();
    save();refresh();
    msg(L(`已將「${b.bean}」移至沖完的咖啡`,`Moved "${b.bean}" to Finished`),()=>{
     b.active=prevActive;
     if(prevDate!==undefined)b.finishedDate=prevDate;else delete b.finishedDate;
     save();refresh();
    });
   }else{
    b.active=true;
    delete b.finishedDate;
    save();refresh();
    msg(L(`已將「${b.bean}」放回喝中清單`,`Moved "${b.bean}" back to Active`));
   }
  });
  if(!b.active&&window.CoffeeInsights&&typeof window.CoffeeInsights.buildBeanReflection==='function'){
   button(box,b.rebuy||b.reflectionNote?'編輯復盤／回購':'整理復盤手記',b.rebuy||b.reflectionNote?'Edit reflection':'Bag reflection',()=>{
    const noteText=window.CoffeeInsights.buildBeanReflection(b,db.cups,document.documentElement.lang);
    const refDlg=modal();
    refDlg.append(text(E('h3'),'本包復盤手記與回購評價','Finished Bag Reflection'));
    const sumLabel=E('p',L('系統整理摘要（可複製分享）','Auto-generated summary'));sumLabel.className='hint';sumLabel.style.margin='6px 0 4px';
    const ta=E('textarea');ta.value=noteText;ta.rows=3;ta.readOnly=true;ta.style.margin='0 0 10px';
    const rebuyWrap=E('div');rebuyWrap.style.margin='8px 0';
    const rebuyTitle=E('span',L('是否回購','Would rebuy?'));rebuyTitle.style.cssText='display:block;font-weight:600;margin-bottom:6px;';
    const rebuyRow=E('div');rebuyRow.className='ws-rebuy-row';
    let selectedRebuy=b.rebuy||'';
    const rebuyOpts=[
     ['yes','★ 必回購','★ Must rebuy'],
     ['maybe','◎ 可再試','◎ Maybe'],
     ['no','✕ 不回購','✕ Pass']
    ];
    const rebuyBtns=[];
    const syncRebuyBtns=()=>rebuyBtns.forEach(({val,btn})=>{
     const on=selectedRebuy===val;
     btn.setAttribute('aria-pressed',String(on));
     btn.classList.toggle('is-active',on);
    });
    for(const [val,zh,enLbl] of rebuyOpts){
     const btn=E('button',L(zh,enLbl));btn.type='button';btn.className=`ws-rebuy-opt is-${val}`;
     btn.onclick=()=>{selectedRebuy=selectedRebuy===val?'':val;syncRebuyBtns();};
     rebuyBtns.push({val,btn});rebuyRow.append(btn);
    }
    syncRebuyBtns();
    rebuyWrap.append(rebuyTitle,rebuyRow);
    const noteLbl=E('label');
    const noteSpan=E('span',L('結案心得（選填，最多 1000 字）','Closing reflection (optional, max 1000 chars)'));
    const noteInput=E('textarea');noteInput.rows=3;noteInput.maxLength=1000;noteInput.style.width='100%';
    noteInput.value=typeof b.reflectionNote==='string'?b.reflectionNote:'';
    noteInput.placeholder=L('記錄這包豆子最驚豔的沖法、風味變化或下次想怎麼調整…','Note the best brew spec, flavor evolution, or tweaks for next time…');
    noteLbl.append(noteSpan,noteInput);
    const actRow=E('div');actRow.style.cssText='display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;margin-top:12px;';
    button(actRow,'複製手記','Copy note',()=>{
     const full=[noteText,noteInput.value.trim()].filter(Boolean).join('\n');
     if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(full).then(()=>msg(L('已複製復盤手記','Reflection copied'))).catch(()=>{});
    });
    const saveRefBtn=button(actRow,'儲存復盤','Save reflection',()=>{
     const prevRebuy=b.rebuy,prevNote=b.reflectionNote;
     if(selectedRebuy==='yes'||selectedRebuy==='maybe'||selectedRebuy==='no')b.rebuy=selectedRebuy;
     else delete b.rebuy;
     const cleanNote=noteInput.value.trim().slice(0,1000);
     if(cleanNote)b.reflectionNote=cleanNote;else delete b.reflectionNote;
     if(!save()){
      if(prevRebuy!==undefined)b.rebuy=prevRebuy;else delete b.rebuy;
      if(prevNote!==undefined)b.reflectionNote=prevNote;else delete b.reflectionNote;
      msg(L('未能儲存復盤，原資料保留','Could not save reflection; original kept'));
      return;
     }
     refresh();
     msg(L('已儲存復盤心得與回購評價','Saved reflection & rebuy status'));
     refDlg.close();refDlg.remove();
    });
    saveRefBtn.className='ws-bean-save-next';
    button(actRow,'關閉','Close',()=>{refDlg.close();refDlg.remove();});
    refDlg.append(sumLabel,ta,rebuyWrap,noteLbl,actRow);
    refDlg.showModal();
   });
  }
  const delBeanBtn=button(box,'刪除','Delete',()=>{
   ask(L(`確定刪除「${b.bean}」？不影響既有沖煮紀錄（紀錄會保留豆名快照）。`,`Delete "${b.bean}"? Existing brew logs will keep their coffee name snapshot.`),()=>{
    const list=beans();
    const idx=list.indexOf(b);
    if(idx<0)return;
    list.splice(idx,1);
    if(!save()){list.splice(idx,0,b);msg(L('未能刪除咖啡豆，原資料保留','Could not delete bean; original kept'));return;}
    refresh();
    msg(L(`已刪除「${b.bean}」`,`Deleted "${b.bean}"`));
   });
  });
  delBeanBtn.className='cv-icon-danger';
  listWrap.append(box);
 }
 beanPanel.append(listWrap);
 gearList.replaceChildren();const eqItems=[...(db.equipment?.items||[])].sort((a,b)=>Number(!!b.primary)-Number(!!a.primary));if(!eqItems.length)gearList.append(text(E('p'),'點上方「我的器材／新增器材」即可從 66 款常見濾杯與磨豆機一鍵勾選加入，或手動建立器材。','Tap "My equipment / Add equipment" above to 1-tap pick from 66 common drippers & grinders, or add custom gear.'));for(const x of eqItems){const box=E('article');box.className='box';box.append(E('h3',(x.primary?'★ ':'')+x.name),E('p',[x.type==='dripper'?L('沖煮器具','Brewer'):L('磨豆機','Grinder'),x.primary?L('主力','Primary'):'',x.unit,x.active?'':L('已停用','Inactive')].filter(Boolean).join(' · ')));gearList.append(box);}refreshPickers();
}
const oldRead=read,oldFill=fill,restoredCountdownState=(window.CoffeeBrewFlow&&typeof window.CoffeeBrewFlow.consumeRestoredCountdown==='function')?window.CoffeeBrewFlow.consumeRestoredCountdown():null,initialBeanRecipe=(run||((restoredCountdownState&&restoredCountdownState.prepared)||db.recipes.find(r=>r.id===selected)||db.recipes[0]));let beanChoice=initialBeanRecipe.beanSnapshot||null,recipeBeanFlavor=pinnedFlavor(initialBeanRecipe);
read=function(){const r=oldRead();const b=beanChoice&&same(beanChoice,r)?beanChoice:beans().find(b=>same(b,r));r[FLAVOR]=beanChoice&&same(beanChoice,r)?flavor(beanChoice):recipeBeanFlavor!==null?recipeBeanFlavor:b?flavor(b):'';r.beanId=b?b.id:'';r.beanSnapshot=b?copy(b):null;if(r.beanSnapshot)r.beanSnapshot[FLAVOR]=r[FLAVOR];return r;};
fill=function(r){beanChoice=r.beanSnapshot||null;recipeBeanFlavor=pinnedFlavor(r);oldFill(r);if(defaultSelect)beanSelect(defaultSelect,read(),{includeFinished:true});};
const defaultBox=own(E('div')),defaultSelect=field(defaultBox,'預設咖啡豆（選填）','Default coffee (optional)','',[]);$('fields').append(defaultBox);defaultSelect.onchange=()=>{const r=read();stampBean(r,defaultSelect.value);beanChoice=r.beanSnapshot;recipeBeanFlavor=flavor(r);for(const k of B)$(k).value=r[k];render();};
const addBeanForRecipe=b=>{defaultSelect.value=b.id;const r=read();stampBean(r,b.id);beanChoice=r.beanSnapshot;recipeBeanFlavor=flavor(r);for(const k of B)$(k).value=r[k];render();};
button(defaultBox,'＋新增咖啡豆','＋ Add coffee',()=>editBean(null,addBeanForRecipe));
button(defaultBox,'📷 拍豆袋新增','📷 Scan coffee bag',()=>editBean(null,addBeanForRecipe,{focusScan:true}));
const oldBeanDetails=$('beans').closest('details');if(oldBeanDetails)oldBeanDetails.hidden=true;
const advanced=detail($('form'),'進階設定','Advanced settings');for(const k of ['filter','waterSource','cold','ice','notes']){const label=$(k).closest('label');if(label)advanced.append(label);}const scale=$('scale').closest('details');if(scale)advanced.append(scale);
const totals=own(E('p'));$('fields').after(totals);
const recordHeading=records.querySelector('h2');if(recordHeading)text(own(recordHeading),'沖煮紀錄','Brew journal');
const oldPrepare=$('flowPrepare'),begin=$('flowBegin'),mode=$('flowMode'),modeDetails=mode.closest('details'),prepHeading=text(E('h3'),'選配方，準備沖煮','Choose a recipe and brew'),prepGrid=E('div');prepGrid.className='fields';const recipePick=field(prepGrid,'配方','Recipe','',[]),beanPick=field(prepGrid,'咖啡豆','Coffee','',[]),dripperPick=field(prepGrid,'沖煮器具','Brewer','',[]),grinderPick=field(prepGrid,'磨豆機','Grinder','',[]),prepInfo=E('div');prepInfo.className='flow-prepare-summary';const tweak=detail(oldPrepare,'本次微調','Adjust this brew');const dose=field(tweak,'粉量 g','Coffee dose g',20,'number'),temp=field(tweak,'水溫 °C','Temperature °C',92,'number'),grind=field(tweak,'研磨刻度','Grind setting','');const tweakGrindHint=E('p');tweakGrindHint.className='hint';grind.closest('label').append(tweakGrindHint);dose.min='.1';dose.max='200';dose.required=true;temp.min='15';temp.max='100';temp.required=true;
let prepared=clean(run||(restoredCountdownState&&restoredCountdownState.prepared)||db.recipes.find(r=>r.id===selected)||db.recipes[0]),preparedDoseBase=prepared.dose,editorRun=null;
const prepIceCallout=own(E('div'));prepIceCallout.className='cv-ice-callout';prepIceCallout.hidden=true;
const autoScaleKey='yiyu-coffee-autoscale-dose';
const readAutoScale=()=>{try{return localStorage.getItem(autoScaleKey)!=='0';}catch(e){return true;}};
const saveAutoScale=v=>{try{localStorage.setItem(autoScaleKey,v?'1':'0');}catch(e){}};
function scaleRecipeAmounts(src,f){
 const scaled=copy(src);
 for(const s of scaled.steps){
  if(['悶蒸注水','注水','繞圈注水','中心注水','後加水（bypass）','後加冰塊'].includes(s.type))s.water=Math.round(s.water*f*10)/10;
  if(typeof window.CoffeeScaleGramText==='function'&&s.note)s.note=window.CoffeeScaleGramText(s.note,f).slice(0,1000);
 }
 scaled.cold=Math.round((Number(scaled.cold)||0)*f*10)/10;
 scaled.ice=Math.round((Number(scaled.ice)||0)*f*10)/10;
 if(typeof window.CoffeeScaleGramText==='function'&&scaled.notes)scaled.notes=window.CoffeeScaleGramText(scaled.notes,f).slice(0,3000);
 return scaled;
}
function scaleByTargetRatio(src,targetRatio){
 if(!(src&&src.dose>0&&targetRatio>0))return null;
 const pm=m(src);
 const baseWater=pm.postIce>0?pm.totalInput:pm.water;
 if(!(baseWater>0))return null;
 const targetTotal=src.dose*targetRatio;
 const f=targetTotal/baseWater;
 const scaled=scaleRecipeAmounts(src,f);
 return vr(scaled)?scaled:null;
}
window.CoffeeScaleRecipeByRatio=scaleByTargetRatio;
function scaleByTargetYield(src,targetYield){
 if(!(src&&src.dose>0&&Number.isFinite(targetYield)&&targetYield>=20&&targetYield<=5000))return null;
 const pm=m(src);
 const curYield=Math.max(1,pm.totalInput-2*src.dose);
 const f=targetYield/curYield;
 const scaled=scaleRecipeAmounts(src,f);
 scaled.dose=Math.max(0.1,Math.round(src.dose*f*10)/10);
 return vr(scaled)?scaled:null;
}
window.CoffeeScaleRecipeByYield=scaleByTargetYield;
const autoScaleLabel=own(E('label'));autoScaleLabel.className='ws-autoscale-label';
const autoScaleCheck=E('input');autoScaleCheck.type='checkbox';autoScaleCheck.id='wsAutoScaleDose';autoScaleCheck.checked=readAutoScale();
const autoScaleText=E('span',L('改粉量時自動等比連動水量與冰塊','Auto-scale water & ice when dose changes'));
autoScaleLabel.append(autoScaleCheck,autoScaleText);
const ratioWrap=own(E('div'));ratioWrap.className='ws-ratio-wrap';
const ratioLabel=E('span',L('粉水比（含冰總量／熱水與冰一起縮放）','Ratio (scales water & ice together)'));ratioLabel.className='hint';
const ratioRow=E('div');ratioRow.className='ws-ratio-row';
const RATIO_PRESETS=[14,15,16,17,18];
const ratioBtns=RATIO_PRESETS.map(rv=>{
 const bt=E('button','1:'+rv);bt.type='button';bt.className='ws-ratio-btn';bt.dataset.ratio=String(rv);
 bt.onclick=()=>{
  if(run)return;
  const scaled=scaleByTargetRatio(prepared,rv);
  if(!scaled){msg(L('縮放後超出範圍','Scaled amounts out of range'));return;}
  prepared=scaled;preparedDoseBase=prepared.dose;render();
  msg(L(`已調整粉水比為 1:${rv}`,`Scaled ratio to 1:${rv}`));
 };
 ratioRow.append(bt);
 return {rv,bt};
});
ratioWrap.append(ratioLabel,ratioRow);
function syncRatioBtns(){
 const pm=m(prepared);
 const curRatio=prepared.dose>0?(pm.postIce>0?pm.totalInput:pm.water)/prepared.dose:0;
 ratioBtns.forEach(({rv,bt})=>bt.setAttribute('aria-pressed',String(Math.abs(curRatio-rv)<0.35)));
}
const scalePrepBtn=button(tweak,'依粉量等比例縮放水量','Scale water to dose',()=>{
 if(run||!dose.reportValidity()||!(prepared.dose>0)||!(preparedDoseBase>0))return;
 const f=prepared.dose/preparedDoseBase;
 if(Math.abs(f-1)<1e-6){msg(L('粉量尚未變更，無須縮放','Dose is unchanged'));return;}
 const scaled=scaleRecipeAmounts(prepared,f);
 if(!vr(scaled)){msg(L('縮放後超出範圍','Scaled amounts out of range'));return;}
 prepared=scaled;preparedDoseBase=prepared.dose;render();
 msg(L('已依目前粉量等比例縮放本次水量','Water scaled proportionally to dose'));
});
scalePrepBtn.className='ws-scale-prep-btn';
autoScaleCheck.onchange=()=>{saveAutoScale(autoScaleCheck.checked);scalePrepBtn.hidden=autoScaleCheck.checked;};
scalePrepBtn.hidden=autoScaleCheck.checked;
const yieldWrap=own(E('div'));yieldWrap.className='ws-ratio-wrap';
const yieldLabel=E('span',L('依成品量反推粉量／水／冰（ml，含扣粉吸水量 ≈ 粉×2）','Reverse-scale by target yield (ml, accounts for ~2× dose absorption)'));yieldLabel.className='hint';
const yieldRow=E('div');yieldRow.className='ws-ratio-row';
[200,250,300,350,500].forEach(yv=>{
 const bt=E('button',yv+'ml');bt.type='button';bt.className='ws-ratio-btn';
 bt.onclick=()=>{
  if(run)return;
  const scaled=scaleByTargetYield(prepared,yv);
  if(!scaled){msg(L('反推結果超出範圍','Scaled amounts out of range'));return;}
  prepared=scaled;preparedDoseBase=prepared.dose;syncPrepared();render();
  msg(L(`已依目標成品 ${yv} ml 反推：粉 ${prepared.dose} g`,`Reverse-scaled for ${yv} ml yield: ${prepared.dose} g dose`));
 };
 yieldRow.append(bt);
});
yieldWrap.append(yieldLabel,yieldRow);
tweak.prepend(ratioWrap,yieldWrap,autoScaleLabel);
const prepStepsWrap=E('div');tweak.append(text(E('p'),'只影響這一杯，不覆蓋原配方；改粉量或點粉水比按鈕都會等比調整水量與冰塊。','Only this brew changes. Changing dose or tapping a ratio scales water and ice proportionally.'));oldPrepare.replaceChildren(prepHeading,prepInfo,prepIceCallout,begin,prepStepsWrap,prepGrid,tweak,modeDetails);
function syncPrepared(){beanSelect(beanPick,prepared,{includeFinished:true});gearSelect(dripperPick,prepared,'dripper');gearSelect(grinderPick,prepared,'grinder');dose.value=prepared.dose;temp.value=prepared.temp;grind.value=prepared.grind;}
function refreshPickers(){beanSelect(defaultSelect,read(),{includeFinished:true});recipePick.replaceChildren();const sorted=[...db.recipes].sort((a,b)=>Number(!!b.favorite)-Number(!!a.favorite));for(const r of sorted){const o=E('option',(r.favorite?'★ ':'')+r.name);o.value=r.id;recipePick.append(o);}if(!db.recipes.some(r=>r.id===prepared.id)||JSON.stringify(prepared)!==JSON.stringify(clean(db.recipes.find(r=>r.id===prepared.id)))){const o=E('option',L('本次設定：','This brew: ')+prepared.name);o.value='__current';recipePick.append(o);recipePick.value='__current';}else recipePick.value=prepared.id;syncPrepared();}
recipePick.onchange=()=>{const r=db.recipes.find(x=>x.id===recipePick.value);if(r){prepared=clean(r);preparedDoseBase=prepared.dose;syncPrepared();render();}};beanPick.onchange=()=>{stampBean(prepared,beanPick.value);render();};dripperPick.onchange=()=>{stampGear(prepared,'dripper',dripperPick.value);render();};grinderPick.onchange=()=>{stampGear(prepared,'grinder',grinderPick.value);grind.value=prepared.grind;render();};
dose.oninput=()=>{
 const nextDose=dose.value===''?NaN:Number(dose.value);
 if(!run&&autoScaleCheck.checked&&Number.isFinite(nextDose)&&nextDose>=0.1&&nextDose<=200&&preparedDoseBase>0){
  const f=nextDose/preparedDoseBase;
  const scaled=scaleRecipeAmounts(prepared,f);
  scaled.dose=nextDose;
  if(vr(scaled)){prepared=scaled;preparedDoseBase=nextDose;render();return;}
 }
 prepared.dose=nextDose;render();
};
for(const [x,k]of [[temp,'temp'],[grind,'grind']])x.oninput=()=>{prepared[k]=k==='grind'?x.value:x.value===''?NaN:Number(x.value);render();};
const addBeanForBrew=b=>{stampBean(prepared,b.id);syncPrepared();};button(oldPrepare,'＋新增咖啡豆','＋ Add coffee',()=>editBean(null,addBeanForBrew));button(oldPrepare,'📷 拍豆袋新增','📷 Scan coffee bag',()=>editBean(null,addBeanForBrew,{focusScan:true}));let newGearIds=null;button(oldPrepare,'管理／新增器材','Manage / add equipment',()=>{newGearIds=new Set((db.equipment?.items||[]).map(x=>x.id));toolbar.querySelector('button').click();});$('coffeeEquipmentDialog').addEventListener('close',()=>{newGearIds=null;});
const originalStart=$('start').onclick;
const countdownDialog=modal();countdownDialog.id='coffeePrepCountdown';countdownDialog.classList.add('prep-countdown-dialog');
let countdownTimer=null;
function stopCountdown(){if(countdownTimer){clearInterval(countdownTimer);countdownTimer=null;}if(countdownDialog.open)countdownDialog.close();}
countdownDialog.addEventListener('close',()=>{if(countdownTimer){clearInterval(countdownTimer);countdownTimer=null;}});
function primeAudioContext(){
 try{
  if(typeof window!=='undefined'&&window.CoffeeAudio&&typeof window.CoffeeAudio.prime==='function')window.CoffeeAudio.prime();
  if(typeof audio!=='undefined'){
   if(!audio){const AC=window.AudioContext||window.webkitAudioContext;if(AC)audio=new AC();}
   if(audio&&typeof audio.resume==='function')audio.resume().catch(()=>{});
  }
 }catch(err){}
}
function formatStepTypeLabel(step){
 if(!step)return '';
 const en=document.documentElement.lang==='en';
 if(step.type==='開關閥門'){
  const n=String(step.note||'');
  if(/關閥|關閉|close/i.test(n))return en?'Close valve':'關閉閥門';
  if(/開閥|開啟|打開|放流|open|release/i.test(n))return en?'Open valve':'開啟閥門';
 }
 return en?(PREP_STEP_EN[step.type]||step.type):step.type;
}
function startBrewNow(e){
 if(run)return;
 primeAudioContext();
 editorRun=copy(read());
 run=clean(prepared);
 lock(true);
 stats();
 live();
 originalStart.call($('start'),e);
 if(window.CoffeeBrewFlow){
  if(typeof window.CoffeeBrewFlow.persistActiveBrew==='function')window.CoffeeBrewFlow.persistActiveBrew(true);
  if(run&&run.steps&&run.steps[0]&&typeof window.CoffeeBrewFlow.speakStep==='function'&&typeof window.CoffeeBrewFlow.targetWater==='function'){
   window.CoffeeBrewFlow.speakStep(run.steps[0],window.CoffeeBrewFlow.targetWater(run.steps,0));
  }
 }
}
function runPrepCountdown(e,initialSec=10,opts=null){
 stopCountdown();
 let left=Math.max(1,Math.min(10,Math.ceil(Number(initialSec)||10)));
 if(window.CoffeeBrewFlow&&typeof window.CoffeeBrewFlow.persistPrepCountdown==='function'){
  window.CoffeeBrewFlow.persistPrepCountdown(prepared,Date.now()+left*1000);
 }
 const first=prepared.steps[0];
 const firstDesc=first?(formatStepTypeLabel(first)+(first.water>0?' · '+first.water+' g':'')+(first.sec>0?' · '+first.sec+L(' 秒',' s'):'')):'';
 const beanLine=prepared.bean?`${prepared.bean} · ${prepared.temp}°C`:`${prepared.temp}°C`;
 const recBadge=opts&&opts.recovered?own(E('div',L(`已恢復中斷的準備倒數（${beanLine}）`,`Recovered prep countdown (${beanLine})`))):null;
 if(recBadge){
  recBadge.id='prepRecoveryBadge';
  recBadge.style.cssText='padding:8px 10px;border-radius:6px;margin-bottom:8px;border:1px solid var(--accent-border,rgba(226,168,99,.55));background:var(--accent-soft,rgba(226,168,99,.14));color:var(--ink,#f4f1ea);font-size:13px;font-weight:600;';
 }
 const titleEl=E('h3',L('準備開始沖煮','Get ready to brew')),nameEl=E('p',`${prepared.name}（${beanLine}）`),numEl=E('div',String(left)),stepEl=E('p',firstDesc?L('第 1 步：','Step 1: ')+firstDesc:''),actions=E('div');
 nameEl.className='hint';numEl.className='prep-countdown-num';stepEl.className='prep-countdown-step';actions.className='prep-countdown-actions';
 const pmIce=m(prepared).postIce;
 const iceBanner=pmIce>0?own(E('div')):null;
 if(iceBanner){
  iceBanner.className='cv-ice-callout prep-countdown-ice';
  const b1=E('strong',L(`下壺先放 ${Math.round(pmIce*10)/10} g 冰塊`,`Put ${Math.round(pmIce*10)/10} g ice in carafe first`));
  iceBanner.append(b1);
 }
 // 沖前 1 鍵防呆檢核條
 const checkWrap=own(E('div'));
 checkWrap.style.cssText='display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:8px 0 4px;';
 const hasValve=Array.isArray(prepared.steps)&&prepared.steps.some(st=>st.type==='開關閥門')||/switch|聰明|clever/i.test(String(prepared.dripper||''));
 const checkItems=[
  [L('濾紙已潤濕','Filter rinsed')],
  [L('電子秤歸零','Scale tared')],
  ...(hasValve?[[L('確認閥門位置','Valve checked')]]:[]),
  ...(pmIce>0?[[L(`下壺已放 ${Math.round(pmIce*10)/10}g 冰`,`${Math.round(pmIce*10)/10}g ice in carafe`)]]:[])
 ];
 for(const [lbl] of checkItems){
  const ck=E('button','○ '+lbl);ck.type='button';
  ck.style.cssText='margin:0;min-height:32px;padding:4px 10px;font-size:12px;border-radius:999px;border:1px solid var(--rule-strong,#555);background:transparent;';
  ck.setAttribute('aria-pressed','false');
  ck.onclick=()=>{
   const on=ck.getAttribute('aria-pressed')!=='true';
   ck.setAttribute('aria-pressed',String(on));
   ck.textContent=(on?'✓ ':'○ ')+lbl;
   ck.style.borderColor=on?'var(--accent,#c88a4b)':'var(--rule-strong,#555)';
   ck.style.background=on?'var(--accent-soft,rgba(200,138,75,0.18))':'transparent';
  };
  checkWrap.append(ck);
 }
 const nowBtn=E('button',L('立即開始','Start now'));nowBtn.type='button';nowBtn.className='flow-primary';nowBtn.onclick=()=>{primeAudioContext();stopCountdown();startBrewNow(e);};
 const cancelBtn=E('button',L('放棄／取消','Cancel'));cancelBtn.type='button';cancelBtn.onclick=()=>{stopCountdown();if(window.CoffeeBrewFlow&&window.CoffeeBrewFlow.clearActiveBrew)window.CoffeeBrewFlow.clearActiveBrew();};
 actions.append(nowBtn,cancelBtn);
 countdownDialog.replaceChildren(...[recBadge,titleEl,nameEl,iceBanner,numEl,stepEl,checkWrap,actions].filter(Boolean));
 countdownDialog.showModal();
 countdownTimer=setInterval(()=>{
  left--;
  if(left<=0){
   stopCountdown();
   const played=window.CoffeeAudio&&typeof window.CoffeeAudio.playStep==='function'?window.CoffeeAudio.playStep():false;
   if(!played&&typeof beep==='function')try{beep();}catch(err){}
   startBrewNow(e);
   return;
  }
  numEl.textContent=String(left);
  if(left<=3){
   const played=window.CoffeeAudio&&typeof window.CoffeeAudio.playTick==='function'?window.CoffeeAudio.playTick(left):false;
   if(!played&&typeof beep==='function')try{beep();}catch(err){}
  }
 },1000);
}
begin.onclick=e=>{if(run)return;if(!dose.reportValidity()||!temp.reportValidity()||!vr(prepared)){msg(L('請確認本次參數與步驟','Check this brew’s parameters and steps'));return;}primeAudioContext();runPrepCountdown(e);};
const fillBeforeUndo=fill;fill=function(r){if(run&&r===run&&editorRun){selected=editorRun.id;fillBeforeUndo(editorRun);$('recipes').value=selected;}else fillBeforeUndo(r);};
$('coffeeEnterGuide').onclick=()=>{const r=valid();if(!r)return;prepared=clean(r);preparedDoseBase=prepared.dose;refreshPickers();go('guide');};
const scores=detail($('coffeeReviewPanel'),'進階品飲／測量（選填）','Advanced tasting / measurements (optional)');for(const k of [...S,'yieldMass','tds'])scores.append($(k).closest('label'));for(const k of S)$(k).value='';
function cupStepEditor(parent,steps){
const rows=[],list=E('div');parent.append(list);
const add=button(parent,'＋新增步驟','＋ Add step',()=>{if(rows.length>=60)return;create({type:'注水',sec:20,water:30,note:''});refresh();rows[rows.length-1].type.focus();});
function refresh(){rows.forEach((x,i)=>{x.caption[1]='步驟 '+(i+1);x.caption[2]='Step '+(i+1);x.heading.textContent=L(x.caption[1],x.caption[2]);x.up.disabled=i===0;x.down.disabled=i===rows.length-1;x.remove.disabled=rows.length<=1;list.append(x.row);});add.disabled=rows.length>=60;}
function move(x,delta){const i=rows.indexOf(x),j=i+delta;if(i<0||j<0||j>=rows.length)return;rows.splice(i,1);rows.splice(j,0,x);refresh();x.heading.focus();}
function create(step){const row=E('div'),heading=E('h3');row.className='box';heading.tabIndex=-1;row.append(heading);const caption=[heading,'',''];labels.push(caption);
const type=field(row,'動作','Action',step.type,T),sec=field(row,'秒數','Seconds',step.sec,'number'),water=field(row,'新增水量 g','Water added g',step.water,'number'),note=field(row,'提示','Instruction',step.note),kind=field(row,'後加水種類','Bypass water kind',step.waterKind||'cold',['cold','room','hot']),hint=text(E('p'),'本段由使用者確認完成，不強制倒數；後加量不計入萃取注水。','Confirm this step manually; no countdown. Post additions are separate from brew water.');
[['冷水','Cold water'],['常溫水','Room-temperature water'],['熱水','Hot water']].forEach((a,i)=>text(kind.children[i],...a));sec.max='7200';sec.step='1';water.max='3000';note.maxLength=1000;hint.className='hint';row.append(hint);
function waterUI(){const f=configureStep(type,sec,water,kind);hint.hidden=!f.manual;}type.onchange=waterUI;waterUI();
const x={row,heading,caption,type,sec,water,note,kind,stepTemp:step.stepTemp,valve:step.valve};x.up=button(row,'↑ 上移','↑ Move up',()=>move(x,-1));x.down=button(row,'↓ 下移','↓ Move down',()=>move(x,1));x.remove=button(row,'刪除此步驟','Delete step',()=>{const i=rows.indexOf(x);if(i<0||rows.length<=1)return;rows.splice(i,1);row.remove();refresh();rows[Math.min(i,rows.length-1)].heading.focus();});rows.push(x);}
steps.forEach(create);refresh();return rows;
}
const editDialog=modal();
function toLocalDatetimeValue(iso){const d=iso?new Date(iso):new Date();const dt=Number.isFinite(d.getTime())?d:new Date();const p=n=>String(n).padStart(2,'0');return `${dt.getFullYear()}-${p(dt.getMonth()+1)}-${p(dt.getDate())}T${p(dt.getHours())}:${p(dt.getMinutes())}`;}
function addCup(){
 if(!db.recipes.length){msg(L('請先建立至少一個配方','Create at least one recipe first'));return;}
 editDialog.replaceChildren();
 const form=E('form');
 editDialog.append(text(E('h2'),'補記沖煮紀錄','Log past brew'),form);
 let r=clean(db.recipes.find(x=>x.id===selected)||db.recipes[0]);
 const templatePick=field(form,'配方範本','Recipe template','',[]);
 templatePick.replaceChildren();
 for(const rec of db.recipes){const o=E('option',(rec.favorite?'★ ':'')+rec.name);o.value=rec.id;templatePick.append(o);}
 templatePick.value=r.id;
 const brewTime=field(form,'沖煮時間','Brew date & time',toLocalDatetimeValue(),'datetime-local');
 brewTime.required=true;
 const pickGrid=E('div');pickGrid.className='fields';form.append(pickGrid);
 const bPick=field(pickGrid,'咖啡豆','Coffee','',[]);
 const dPick=field(pickGrid,'沖煮器具','Brewer','',[]);
 const gPick=field(pickGrid,'磨豆機','Grinder','',[]);
 const quickGrid=E('div');quickGrid.className='fields';form.append(quickGrid);
 const qDose=field(quickGrid,'粉量 g','Coffee dose g',r.dose,'number');qDose.min='.1';qDose.max='200';qDose.required=true;
 const qTemp=field(quickGrid,'水溫 °C','Temperature °C',r.temp,'number');qTemp.min='15';qTemp.max='100';qTemp.required=true;
 const qGrind=field(quickGrid,'研磨刻度','Grind setting',r.grind);
 const seconds=field(quickGrid,'實際計時（秒）','Actual timed seconds',m(r).total,'number');seconds.min='0';seconds.max='86400';seconds.step='1';seconds.required=true;
 const secSpan=seconds.closest('label')?.querySelector('span');const syncSecLabel=()=>{if(!secSpan)return;const v=Number(seconds.value);secSpan.textContent=L('實際計時（秒）','Actual timed seconds')+(Number.isFinite(v)&&v>=0?' · '+fmt(v*1000):'');};seconds.addEventListener('input',syncSecLabel);syncSecLabel();
 const tastingSlot=E('div');form.append(tastingSlot);
 const rating=field(form,'喜歡程度','Enjoyment','',['','1','2','3','4','5']);
 const strength=field(form,'濃淡','Strength','',['','剛好','太淡','太濃']);
 const taste=field(form,'風味筆記','Tasting notes','','textarea');
 const next=field(form,'下次調整','Next change','');
 const more=detail(form,'進階參數與步驟（選填）','Advanced parameters & steps (optional)');
 const sc={},SL={acidity:['酸感 (1–5)','Acidity (1–5)'],sweetness:['甜感 (1–5)','Sweetness (1–5)'],bitterness:['苦感 (1–5)','Bitterness (1–5)'],body:['厚實度 (1–5)','Body (1–5)']};
 for(const k of S){sc[k]=field(more,SL[k][0],SL[k][1],'','number');sc[k].min='1';sc[k].max='5';sc[k].step='1';}
 const tastingCtrl=window.CoffeeTastingUI&&window.CoffeeTastingUI.mountTastingControls?window.CoffeeTastingUI.mountTastingControls({container:tastingSlot,ratingEl:rating,strengthEl:strength,axisEls:sc,tasteEl:taste,nextEl:next,getRecipe:()=>r}):{sync:()=>{}};
 const mass=field(more,'成品重 g','Beverage mass g','','number');
 const tds=field(more,'TDS %','TDS %','','number');
 const advFields=E('div');advFields.className='fields';more.append(advFields);
 const advSkip=new Set(['dose','temp','grind',...B]);
 const controls={};
 for(const spec of C){if(!advSkip.has(spec[0]))controls[spec[0]]=field(advFields,spec[1],C_LABEL_EN[spec[0]]||spec[1],r[spec[0]],spec[2]);}
 if(controls.name)controls.name.required=true;
 const stepWrap=E('div');more.append(stepWrap);
 let rows=cupStepEditor(stepWrap,r.steps);
 function syncFromTemplate(){
  beanSelect(bPick,r,{includeFinished:true});gearSelect(dPick,r,'dripper');gearSelect(gPick,r,'grinder');
  qDose.value=r.dose;qTemp.value=r.temp;qGrind.value=r.grind;seconds.value=m(r).total;
  for(const k of Object.keys(controls))controls[k].value=r[k]??'';
  stepWrap.replaceChildren();rows=cupStepEditor(stepWrap,r.steps);
 }
 const addCupBeanRow=own(E('div'));addCupBeanRow.style.cssText='display:flex;gap:6px;flex-wrap:wrap;margin:-4px 0 6px;';
 button(addCupBeanRow,'＋ 新增咖啡豆','＋ Add coffee',()=>editBean(null,nb=>{stampBean(r,nb.id);beanSelect(bPick,r,{includeFinished:true});tastingCtrl.sync();}));
 button(addCupBeanRow,'📷 拍豆袋','📷 Scan bag',()=>editBean(null,nb=>{stampBean(r,nb.id);beanSelect(bPick,r,{includeFinished:true});tastingCtrl.sync();},{focusScan:true}));
 pickGrid.after(addCupBeanRow);
 syncFromTemplate();
 templatePick.onchange=()=>{const chosen=db.recipes.find(x=>x.id===templatePick.value);if(!chosen)return;r=clean(chosen);syncFromTemplate();tastingCtrl.sync();};
 bPick.onchange=()=>{stampBean(r,bPick.value);tastingCtrl.sync();};
 dPick.onchange=()=>{stampGear(r,'dripper',dPick.value);};
 gPick.onchange=()=>{stampGear(r,'grinder',gPick.value);qGrind.value=r.grind;};
 form.append(text(E('p'),'補記只新增這筆沖煮紀錄，不會修改原配方。','Logging this brew adds a journal entry only; the source recipe is unchanged.'));
 const submit=text(E('button'),'新增紀錄','Add entry');submit.type='submit';form.append(submit);
 button(editDialog,'取消','Cancel',()=>editDialog.close());
 form.onsubmit=e=>{
  e.preventDefault();
  if(!form.reportValidity())return;
  if(db.cups.length>=20000){msg(L('紀錄已達上限，請備份清理','Journal limit reached; back up and clear old entries'));return;}
  const nRecipe=copy(r);
  for(const k of Object.keys(controls)){const spec=C.find(x=>x[0]===k);nRecipe[k]=spec&&spec[2]==='number'?Number(controls[k].value):controls[k].value.trim();}
  nRecipe.dose=Number(qDose.value);
  nRecipe.temp=Number(qTemp.value);
  nRecipe.grind=qGrind.value.trim();
  nRecipe.grindValue=nRecipe.grind!==''&&Number.isFinite(Number(nRecipe.grind))&&Number(nRecipe.grind)>=0?Number(nRecipe.grind):null;
  nRecipe.steps=rows.map(stepValue);
  const parsedTime=Date.parse(brewTime.value);
  const isoDate=Number.isFinite(parsedTime)?new Date(parsedTime).toISOString():new Date().toISOString();
  const c={
   id:uid(),
   date:isoDate,
   recipe:nRecipe,
   seconds:Math.round(Number(seconds.value)),
   breaks:m(nRecipe).breaks,
   markers:[],
   strength:strength.value||'',
   rating:rating.value?Number(rating.value):null,
   taste:taste.value.trim(),
   next:next.value.trim(),
   yieldMass:mass.value===''?null:Number(mass.value),
   tds:tds.value===''?null:Number(tds.value)
  };
  for(const k of S)c[k]=sc[k].value===''?null:Number(sc[k].value);
  if(!vd({...db,cups:[c]})){msg(L('請確認數值、步驟與欄位長度','Check values, steps and field lengths'));return;}
  db.cups.unshift(c);
  if(!save()){db.cups.splice(db.cups.indexOf(c),1);msg(L('未能儲存紀錄，請先備份並檢查儲存狀態。','Could not save the entry. Back up and check storage.'));return;}
  editDialog.close();
  logs();
  msg(L('已補記這筆沖煮紀錄','Past brew logged'));
 };
 editDialog.showModal();
}
function editCupTasting(c){
 editDialog.replaceChildren();
 const form=E('form');
 const cupSum=own(E('p'));cupSum.className='cv-edit-cup-meta';
 const cm=m(c.recipe);
 cupSum.textContent=[c.recipe.name,c.recipe.bean,`${c.recipe.dose}g / ${cm.water}g`,fmt((Number(c.seconds)||0)*1000)].filter(Boolean).join(' · ');
 editDialog.append(text(E('h2'),c.tastingPending?'補填品飲評價':'編輯品飲評價',c.tastingPending?'Add tasting notes':'Edit tasting notes'),cupSum,form);
 const tastingSlot=E('div');form.append(tastingSlot);
 const rating=field(form,'喜歡程度','Enjoyment',c.rating?String(c.rating):'',['','1','2','3','4','5']);
 const strength=field(form,'濃淡','Strength',c.strength||'',['','剛好','太淡','太濃']);
 const taste=field(form,'風味筆記','Tasting notes',c.taste,'textarea');
 const next=field(form,'下次調整','Next change',c.next);
 const measureMore=detail(form,'進階測量（成品重／TDS，選填）','Advanced measurements (yield / TDS, optional)');
 const sc={},SL={acidity:['酸感 (1–5)','Acidity (1–5)'],sweetness:['甜感 (1–5)','Sweetness (1–5)'],bitterness:['苦感 (1–5)','Bitterness (1–5)'],body:['厚實度 (1–5)','Body (1–5)']};
 for(const k of S){sc[k]=field(measureMore,SL[k][0],SL[k][1],c[k]??'','number');sc[k].min='1';sc[k].max='5';sc[k].step='1';}
 const mass=field(measureMore,'成品重 g','Beverage mass g',c.yieldMass??'','number');
 const tds=field(measureMore,'TDS %','TDS %',c.tds??'','number');
 if(window.CoffeeTastingUI&&window.CoffeeTastingUI.mountTastingControls)window.CoffeeTastingUI.mountTastingControls({container:tastingSlot,ratingEl:rating,strengthEl:strength,axisEls:sc,tasteEl:taste,nextEl:next,getRecipe:()=>c.recipe});
 const submit=text(E('button'),'儲存評價','Save tasting');submit.type='submit';form.append(submit);
 button(editDialog,'取消','Cancel',()=>editDialog.close());
 form.onsubmit=e=>{
  e.preventDefault();if(!form.reportValidity())return;
  const n=copy(c);
  n.rating=rating.value?Number(rating.value):null;n.strength=strength.value||'';n.taste=taste.value.trim();n.next=next.value.trim();
  for(const k of S)n[k]=sc[k].value===''?null:Number(sc[k].value);
  n.yieldMass=mass.value===''?null:Number(mass.value);n.tds=tds.value===''?null:Number(tds.value);
  delete n.tastingPending;
  if(!vd({...db,cups:[n]})){msg(L('請確認評分與數值範圍','Check rating and numeric ranges'));return;}
  n.updatedAt=new Date().toISOString();
  const i=db.cups.findIndex(x=>x.id===c.id);if(i<0)return;
  db.cups[i]=n;
  if(!save()){db.cups[i]=c;msg(L('未能儲存修改，原紀錄保留；請先備份並檢查儲存狀態。','Could not save the edit. The original entry was kept; back up and check storage.'));return;}
  editDialog.close();logs();msg(L('品飲評價已更新','Tasting notes saved'));
 };
 editDialog.showModal();
}
function editCupParams(c){
 editDialog.replaceChildren();
 const form=E('form');
 editDialog.append(text(E('h2'),'修正本次沖煮參數','Edit brew parameters'),form);
 const topGrid=E('div');topGrid.className='fields';form.append(topGrid);
 const brewTime=field(topGrid,'沖煮時間','Brew date & time',toLocalDatetimeValue(c.date),'datetime-local');
 brewTime.required=true;
 const seconds=field(topGrid,'實際計時（秒）','Actual timed seconds',c.seconds,'number');seconds.min='0';seconds.max='86400';seconds.step='1';seconds.required=true;
 const editSecSpan=seconds.closest('label')?.querySelector('span');const syncEditSec=()=>{if(!editSecSpan)return;const v=Number(seconds.value);editSecSpan.textContent=L('實際計時（秒）','Actual timed seconds')+(Number.isFinite(v)&&v>=0?' · '+fmt(v*1000):'');};seconds.addEventListener('input',syncEditSec);syncEditSec();
 const r=copy(c.recipe);
 const pickGrid=E('div');pickGrid.className='fields';form.append(pickGrid);
 const bPick=field(pickGrid,'選擇咖啡豆（豆庫，含已封存）','Select coffee (active & archived)','',[]);
 const dPick=field(pickGrid,'選擇濾杯（器材庫）','Select brewer (gear)','',[]);
 const gPick=field(pickGrid,'選擇磨豆機（器材庫）','Select grinder (gear)','',[]);
 beanSelect(bPick,r,{includeFinished:true});gearSelect(dPick,r,'dripper');gearSelect(gPick,r,'grinder');
 const beanQuickBar=own(E('div'));beanQuickBar.style.cssText='display:flex;gap:6px;flex-wrap:wrap;margin:-4px 0 4px;';
 const onQuickBeanAdded=nb=>{stampBean(r,nb.id);beanSelect(bPick,r,{includeFinished:true});for(const k of B)if(controls[k])controls[k].value=r[k]??'';};
 button(beanQuickBar,'＋ 就地新增咖啡豆','＋ Add coffee',()=>editBean(null,onQuickBeanAdded));
 button(beanQuickBar,'📷 拍豆袋新增','📷 Scan bag',()=>editBean(null,onQuickBeanAdded,{focusScan:true}));
 form.append(beanQuickBar);
 const controls={},paramGrid=E('div');paramGrid.className='fields';form.append(paramGrid);
 const beanDetailBox=detail(form,'手動編修豆履歷（選填，一般請直接用上方「選擇咖啡豆」）','Manual bean fields (optional; prefer the coffee picker above)');
 const beanDetailGrid=E('div');beanDetailGrid.className='fields';beanDetailBox.append(beanDetailGrid);
 const beanFieldSet=new Set(B);
 for(const spec of C){
  const host=beanFieldSet.has(spec[0])?beanDetailGrid:paramGrid;
  controls[spec[0]]=field(host,spec[1],C_LABEL_EN[spec[0]]||spec[1],r[spec[0]],spec[2]);
 }
 controls.name.required=true;
 if(controls.temp){controls.temp.min='15';controls.temp.max='100';}
 if(controls.grind&&typeof window!=='undefined'&&typeof window.CoffeeStepGrindText==='function'){
  const gRow=own(E('div'));gRow.style.cssText='display:flex;gap:6px;margin-top:4px;';
  button(gRow,'－ 細 1 格','−1 finer',()=>{controls.grind.value=window.CoffeeStepGrindText(controls.grind.value,-1,{grinder:controls.grinder?controls.grinder.value:r.grinder});});
  button(gRow,'＋ 粗 1 格','+1 coarser',()=>{controls.grind.value=window.CoffeeStepGrindText(controls.grind.value,+1,{grinder:controls.grinder?controls.grinder.value:r.grinder});});
  controls.grind.closest('label').append(gRow);
 }
 bPick.onchange=()=>{
  if(bPick.value==='__snapshot')return;
  stampBean(r,bPick.value);
  for(const k of B)if(controls[k])controls[k].value=r[k]??'';
 };
 dPick.onchange=()=>{
  if(dPick.value==='__snapshot')return;
  stampGear(r,'dripper',dPick.value);
  for(const k of ['dripper','shape','material'])if(controls[k])controls[k].value=r[k]??'';
 };
 gPick.onchange=()=>{
  if(gPick.value==='__snapshot')return;
  stampGear(r,'grinder',gPick.value);
  for(const k of ['grinder','grindUnit'])if(controls[k])controls[k].value=r[k]??'';
 };
 const stepsBox=detail(form,'分段注水與步驟','Pouring steps');
 const rows=cupStepEditor(stepsBox,r.steps);
 form.append(text(E('p'),'只更新這杯的參數與步驟，不改原配方與其他紀錄。','Only this entry’s parameters change; the source recipe and other entries are untouched.'));
 const submit=text(E('button'),'儲存參數','Save parameters');submit.type='submit';form.append(submit);
 button(editDialog,'取消','Cancel',()=>editDialog.close());
 form.onsubmit=e=>{
  e.preventDefault();if(!form.reportValidity())return;
  const n=copy(c);
  const parsedTime=Date.parse(brewTime.value);
  if(Number.isFinite(parsedTime))n.date=new Date(parsedTime).toISOString();
  n.recipe=copy(r);
  for(const spec of C)n.recipe[spec[0]]=spec[2]==='number'?Number(controls[spec[0]].value):controls[spec[0]].value.trim();
  n.recipe.steps=rows.map(stepValue);
  n.seconds=seconds.value===''?NaN:Number(seconds.value);
  if(!vd({...db,cups:[n]})){msg(L('請確認數值、步驟與欄位長度','Check values, steps and field lengths'));return;}
  const matchedBean=beans().find(b=>b.id===r.beanId&&same(b,n.recipe))||beans().find(b=>same(b,n.recipe));
  if(matchedBean){n.recipe.beanId=matchedBean.id;n.recipe.beanSnapshot=copy(matchedBean);n.recipe[FLAVOR]=flavor(matchedBean);}
  else if(!same(n.recipe,c.recipe)){delete n.recipe.beanId;delete n.recipe.beanSnapshot;delete n.recipe[FLAVOR];}
  for(const t of ['dripper','grinder']){
   const matchedGear=(db.equipment?.items||[]).find(x=>x.type===t&&x.id===r[t+'EquipmentId']&&x.name===n.recipe[t]);
   if(matchedGear){n.recipe[t+'EquipmentId']=matchedGear.id;n.recipe.equipmentSnapshot=n.recipe.equipmentSnapshot||{};n.recipe.equipmentSnapshot[t]=copy(matchedGear);}
   else if(n.recipe[t]!==c.recipe[t]){delete n.recipe[t+'EquipmentId'];if(n.recipe.equipmentSnapshot)delete n.recipe.equipmentSnapshot[t];}
  }
  if(n.recipe.grinder!==c.recipe.grinder&&!r.grinderEquipmentId)delete n.recipe.grindUnit;
  n.recipe.grindValue=n.recipe.grind.trim()!==''&&Number.isFinite(Number(n.recipe.grind))&&Number(n.recipe.grind)>=0?Number(n.recipe.grind):null;
  n.originalRecipe=n.originalRecipe||copy(c.recipe);
  if(JSON.stringify(n.recipe.steps)!==JSON.stringify(c.recipe.steps))for(const k of ['guideEvents','guideCursor','guideMode'])delete n.recipe[k];
  n.updatedAt=new Date().toISOString();
  const i=db.cups.findIndex(x=>x.id===c.id);if(i<0)return;
  db.cups[i]=n;
  if(!save()){db.cups[i]=c;msg(L('未能儲存修改，原紀錄保留；請先備份並檢查儲存狀態。','Could not save the edit. The original entry was kept; back up and check storage.'));return;}
  editDialog.close();logs();refresh();msg(L('本次沖煮參數已更新','Brew parameters saved'));
 };
 editDialog.showModal();
}
function editCup(c){editCupTasting(c);}
const shareDialog=modal();let activeCard=null,cardBlob=null,revision=0,shareBeanFlavor='';const shareQrCache=new Map();const canvas=E('canvas'),shareControls=E('div'),format=field(shareControls,'圖片版型','Image format','square',['square','story']),cardTheme=field(shareControls,'卡片風格','Card style','sumi',['sumi','ocean','nightrose','cocoa','washi','sakura','matcha','mocha','dusk','mint','current','encore']),publicNote=field(shareControls,'本杯風味筆記（分享用，可修改）','This cup’s tasting notes (editable for this card)','','textarea'),gearCheck=field(shareControls,'包含器材','Include equipment','','checkbox'),dateCheck=field(shareControls,'包含日期','Include date','','checkbox'),qrCheck=field(shareControls,'右下角印上配方匯入 QR Code','Stamp import QR code on card','','checkbox'),cardNotice=E('p');publicNote.maxLength=5000;publicNote.rows=3;publicNote.style.width='100%';text(format.children[0],'方形貼文','Square post');text(format.children[1],'直式限時動態','Portrait story');text(cardTheme.children[0],'深夜吧台（黑）','Sumi Dark');text(cardTheme.children[1],'海霧藍（深）','Ocean Mist Dark');text(cardTheme.children[2],'夜櫻星藍（深）','Night Rose Dark');text(cardTheme.children[3],'可可蜜桃（深）','Cocoa Peach Dark');text(cardTheme.children[4],'和紙手札（白）','Washi Light');text(cardTheme.children[5],'櫻花粉（淺）','Sakura Rose');text(cardTheme.children[6],'抹茶綠（淺）','Matcha Paper');text(cardTheme.children[7],'摩卡奶油（淺）','Mocha Cream');text(cardTheme.children[8],'暮色蜜桃（淺）','Peach Dusk');text(cardTheme.children[9],'薄荷朱紅（淺）','Mint Pop');text(cardTheme.children[10],'暖陽柑橘（橘藍）','Sunlit Citrus');text(cardTheme.children[11],'午夜深藍（藍黃）','Midnight Indigo');cardNotice.setAttribute('role','status');const shareLinkBox=E('textarea');shareLinkBox.readOnly=true;shareLinkBox.rows=2;shareLinkBox.hidden=true;shareLinkBox.style.cssText='width:100%;margin:8px 0;font-size:12px;';shareDialog.append(text(E('h2'),'沖煮參數分享卡','Brew parameter card'),shareControls,cardNotice,shareLinkBox,canvas);
function downloadCard(){if(!cardBlob)return;const u=URL.createObjectURL(cardBlob),a=E('a');a.href=u;a.download='coffee-brew.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),15000);}
const downloadButton=button(shareDialog,'下載 PNG','Download PNG',downloadCard),shareButton=button(shareDialog,'分享／下載','Share / download',async()=>{if(!cardBlob)return;try{const f=new File([cardBlob],'coffee-brew.png',{type:'image/png'});if(navigator.canShare&&navigator.canShare({files:[f]})&&navigator.share)await navigator.share({files:[f]});else downloadCard();}catch(e){if(e.name!=='AbortError'){msg(L('無法直接分享，改為下載圖片','Sharing unavailable; downloading instead'));downloadCard();}}});button(shareDialog,'複製配方匯入連結','Copy recipe import link',async()=>{if(!activeCard||!activeCard.recipe)return;const rs=window.CoffeeRecipeShare;if(!rs||typeof rs.buildShareUrl!=='function'){cardNotice.textContent=L('分享連結模組尚未載入，請重新整理頁面','Share link module not loaded; please reload');return;}cardNotice.textContent=L('正在產生配方匯入連結…','Creating recipe import link...');try{const res=await rs.buildShareUrl(activeCard.recipe,{includeBean:false,includeEquipment:gearCheck.checked,includeNotes:false,includeStepNotes:true});if(!res||!res.url){cardNotice.textContent=L('無法產生分享連結','Could not build share link');return;}shareLinkBox.value=res.url;shareLinkBox.hidden=false;let copied=false;try{if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(res.url);copied=true;}}catch(e){}if(!copied){try{shareLinkBox.focus();shareLinkBox.select();copied=document.execCommand('copy');}catch(e){}}cardNotice.style.cssText='padding:8px 10px;border-radius:6px;border:1px solid var(--accent-border,#c88a4b);background:var(--accent-soft,rgba(200,138,75,0.14));color:var(--ink,#fff);font-weight:600;margin:8px 0;';cardNotice.textContent=copied?L(res.short?'✓ 已複製極短匯入連結，傳給朋友點開就能直接匯入！':'✓ 已複製配方一鍵匯入連結，傳給朋友點開就能直接匯入！','✓ Copied 1-click recipe import link!'):L('已產生連結，請長按下方網址複製分享給朋友：','Link ready — copy the URL below:');if(copied)msg(L('已複製配方一鍵匯入連結','Copied recipe import link'));}catch(e){cardNotice.textContent=L('產生連結失敗：','Failed to create link: ')+(e&&e.message?e.message:'');}});button(shareDialog,'關閉','Close',()=>{shareLinkBox.hidden=true;shareDialog.close();});
let cardRendererPromise=null;
function isValidCardRenderer(mod){return Boolean(mod&&mod.flavorSections===true&&mod.dualTheme===true&&typeof mod.draw==='function');}
function loadCardRenderer(){
 if(isValidCardRenderer(window.CoffeeCardB))return Promise.resolve(window.CoffeeCardB);
 if(!cardRendererPromise){
  const loader=(typeof window!=='undefined'&&window.CoffeeLazy&&typeof window.CoffeeLazy.load==='function')
   ?window.CoffeeLazy.load('shareCard').then(mod=>{
    const resolved=mod||window.CoffeeCardB;
    if(isValidCardRenderer(resolved))return resolved;
    throw Error('Invalid card renderer');
   })
   :new Promise((resolve,reject)=>{
    const script=E('script');
    script.src=new URL('./coffee-share-card-renderer.js?v=layout-c-12theme-3',cardModuleBase).href;
    script.onload=()=>{if(isValidCardRenderer(window.CoffeeCardB))resolve(window.CoffeeCardB);else{script.remove();reject(Error('Invalid card renderer'));}};
    script.onerror=()=>{script.remove();reject(Error('Card renderer could not load'));};
    document.head.append(script);
   });
  cardRendererPromise=loader.catch(error=>{cardRendererPromise=null;throw error;});
 }
 return cardRendererPromise;
}
async function resolveShareQrUrl(cup,includeGear){
 if(!cup||!cup.recipe||!window.CoffeeRecipeShare||typeof window.CoffeeRecipeShare.buildShareUrl!=='function')return '';
 const r=cup.recipe;
 const key=`${cup.id||''}:${includeGear?'1':'0'}:${r.name||''}:${r.dose||''}:${r.temp||''}:${JSON.stringify(r.steps||[])}`;
 if(shareQrCache.has(key))return shareQrCache.get(key);
 try{
  const qrRes=await window.CoffeeRecipeShare.buildShareUrl(r,{includeBean:false,includeEquipment:includeGear,includeNotes:false,includeStepNotes:false});
  const url=qrRes&&qrRes.url?String(qrRes.url):'';
  if(url){
   if(shareQrCache.size>24)shareQrCache.clear();
   shareQrCache.set(key,url);
  }
  return url;
 }catch(e){return '';}
}
async function drawCard(){
 const rev=++revision;
 cardBlob=null;
 downloadButton.disabled=shareButton.disabled=true;
 if(!activeCard)return;
 const cupSnap=activeCard;
 try{
  const renderer=await loadCardRenderer();
  if(document.fonts){
   if(document.fonts.load){
    await Promise.all([
     document.fonts.load('600 30px "Noto Serif TC"','一隅咖啡').catch(()=>[]),
     document.fonts.load('600 24px "JetBrains Mono"').catch(()=>[])
    ]);
   }
   await document.fonts.ready;
  }
  if(rev!==revision)return;
  const cardStyle=(typeof window!=='undefined'&&window.__cvShareCardStyle)||'classic';
  let resolvedQrUrl='';
  if(qrCheck.checked){
   if(!window.CoffeeQR&&window.CoffeeLazy&&typeof window.CoffeeLazy.ensure==='function'){
    await window.CoffeeLazy.ensure('qr').catch(()=>{});
   }
   resolvedQrUrl=await resolveShareQrUrl(cupSnap,gearCheck.checked);
   if(rev!==revision)return;
  }
  canvas.width=1080;
  canvas.height=format.value==='story'?1920:1080;
  const ctx=canvas.getContext('2d');
  if(!ctx)throw Error('Canvas unavailable');
  const result=renderer.draw(ctx,cupSnap,{
   story:format.value==='story',
   theme:cardTheme.value,
   lang:document.documentElement.lang,
   note:publicNote.value,
   beanFlavor:shareBeanFlavor,
   gear:gearCheck.checked,
   date:dateCheck.checked,
   style:cardStyle,
   qrUrl:qrCheck.checked?resolvedQrUrl:''
  });
  cardNotice.textContent=result.fits
   ?L('豆子風味自動取自豆庫，沒有就留空；本杯筆記可修改，原紀錄不變。','Bean flavor comes from the catalog or stays empty. Cup note edits do not change the original entry.')
   :L('內容超出版面，請縮短本杯筆記、取消器材欄位或改用直式；豆子風味請至豆庫調整。原紀錄不變。','Content exceeds the layout. Shorten cup notes, hide equipment or use portrait; edit bean flavor in the catalog. The original entry is unchanged.');
  if(!result.fits)return;
  if(cardStyle==='classic'&&!(result&&result.qrDrawn)&&qrCheck.checked&&resolvedQrUrl&&window.CoffeeQR&&typeof window.CoffeeQR.drawOnContext==='function'){
   try{
    const isStory=format.value==='story';
    const box=isStory?184:162;
    const pad=12;
    const bx=1080-76-box-pad*2;
    const by=canvas.height-(isStory?124:84)-box-pad*2-22;
    ctx.save();
    ctx.fillStyle='#FFFFFF';
    ctx.shadowColor='rgba(0,0,0,0.22)';
    ctx.shadowBlur=12;
    if(ctx.roundRect){ctx.beginPath();ctx.roundRect(bx,by,box+pad*2,box+pad*2+22,12);ctx.fill();}
    else ctx.fillRect(bx,by,box+pad*2,box+pad*2+22);
    ctx.shadowBlur=0;
    window.CoffeeQR.drawOnContext(ctx,resolvedQrUrl,bx+pad,by+pad,box,{quietZone:2,ecc:resolvedQrUrl.length<220?'M':'L',bg:'#FFFFFF',fg:'#111111'});
    ctx.fillStyle='#222222';
    ctx.font='600 18px "Noto Sans TC",sans-serif';
    ctx.textAlign='center';
    ctx.textBaseline='alphabetic';
    ctx.fillText(L('掃碼匯入配方','Scan to import'),bx+(box+pad*2)/2,by+box+pad*2+14);
    ctx.restore();
   }catch(e){}
  }
  canvas.toBlob(blob=>{
   if(rev===revision){
    cardBlob=blob;
    downloadButton.disabled=shareButton.disabled=!blob;
    if(!blob)cardNotice.textContent=L('圖片產生失敗，請重試。','Image generation failed; please retry.');
   }
  },'image/png');
 }catch(e){
  cardNotice.textContent=L('無法產生圖片，請重試；未匯出，也未修改原紀錄。','Could not generate the image. Retry; nothing was exported or changed.');
 }
}
if(typeof window!=='undefined')window.__cvRedrawShareCard=()=>{if(shareDialog.open&&activeCard)drawCard();};

for(const x of [format,cardTheme,publicNote,gearCheck,dateCheck,qrCheck])x.oninput=drawCard;
function openShare(c){activeCard=copy(c);shareBeanFlavor=catalogFlavor(activeCard.recipe,beans());publicNote.value=String(c.taste||'');cardTheme.value=['sumi','ocean','nightrose','cocoa','washi','sakura','matcha','mocha','dusk','mint','current','encore'].includes(document.documentElement.dataset.theme)?document.documentElement.dataset.theme:'sumi';gearCheck.checked=dateCheck.checked=false;qrCheck.checked=true;shareLinkBox.hidden=true;cardNotice.style.cssText='';shareDialog.showModal();drawCard();}
let logSortDesc=true,logPendingOnly=false;
const sortButton=own(E('button'));sortButton.type='button';sortButton.id='logSortToggle';
function updateSortLabel(){sortButton.textContent=logSortDesc?L('時間：新 → 舊','Sort: Newest first'):L('時間：舊 → 新','Sort: Oldest first');}
sortButton.onclick=()=>{logSortDesc=!logSortDesc;updateSortLabel();logs();};
const pendingButton=own(E('button'));pendingButton.type='button';pendingButton.id='logPendingToggle';pendingButton.hidden=true;
pendingButton.onclick=()=>{logPendingOnly=!logPendingOnly;logs();};
const compareBtn=$('compare');if(compareBtn){compareBtn.after(sortButton);sortButton.after(pendingButton);const addCupBtn=own(E('button'));addCupBtn.type='button';addCupBtn.id='addCupEntry';text(addCupBtn,'＋補記紀錄','＋ Log past brew');addCupBtn.onclick=addCup;pendingButton.after(addCupBtn);}updateSortLabel();
let logPageLimit=30,searchDebounceTimer=null;
const cupSearchCache=new WeakMap();
function cupSearchText(c){
 let s=cupSearchCache.get(c);
 if(s===undefined){
  const r=c.recipe||{};
  const stepText=Array.isArray(r.steps)?r.steps.map(st=>[st.type,st.note,st.water,st.sec].filter(Boolean).join(' ')).join(' '):'';
  const compText=Array.isArray(r.beanComponents)?r.beanComponents.map(x=>x&&x.bean||'').filter(Boolean).join(' '):'';
  s=[r.name,r.bean,compText,r.roaster,r.origin,r.process,r.roast,r.dripper,r.shape,r.material,r.filter,r.grinder,r.grind,r.waterSource,r.method,r.dose,r.temp,r.notes,stepText,c.taste,c.next,c.strength,c.date].filter(v=>v!==undefined&&v!==null&&v!=='').join(' ').toLowerCase();
  cupSearchCache.set(c,s);
 }
 return s;
}
window.CoffeeCupSearchText=cupSearchText;
function updateCupCountText(){
 const compCount=db.cups.filter(c=>c&&!c.incomplete).length,incCount=db.cups.filter(c=>c&&c.incomplete).length;
 if($('count'))$('count').textContent=incCount?L(`已計 ${compCount} 杯（另 ${incCount} 筆未完成） · 已選 ${chosen.size}`,`${compCount} logged (+${incCount} incomplete) · ${chosen.size} selected`):L(`共 ${compCount} 杯 · 已選 ${chosen.size}`,`${compCount} cups · ${chosen.size} selected`);
}
function buildCupEntryArticle(c){
 const box=E('article');box.className='box';box.dataset.cupId=c.id;
 const l=E('label',L('加入比較','Compare')),ck=E('input');ck.type='checkbox';ck.checked=chosen.has(c.id);
 ck.onchange=()=>{if(ck.checked&&chosen.size>=2){ck.checked=false;msg(L('最多選兩杯','Select at most two cups'));return;}if(ck.checked)chosen.add(c.id);else chosen.delete(c.id);updateCupCountText();};
 l.append(ck);
 const h3=E('h3',c.recipe.name);
 if(c.incomplete){const inc=own(E('span'));inc.className='ws-pending-badge';inc.textContent=L('未完成（不計統計）','Incomplete');h3.append(' ',inc);}
 if(c.tastingPending){const badge=own(E('span'));badge.className='ws-pending-badge';badge.textContent=L('待補評','Pending');h3.append(' ',badge);}
 const sm=E('small',new Date(c.date).toLocaleString(L('zh-TW','en-US')));
 const infoText=typeof window.info==='function'?window.info(c):'';
 const detailText=typeof window.detail==='function'?window.detail(c):'';
 const det=E('details');det.append(E('summary',L('完整紀錄','Full record')),E('p',detailText));
 const delBtn=E('button',L('刪除紀錄','Delete entry'));delBtn.type='button';
 delBtn.onclick=()=>ask(L('刪除這筆紀錄？','Delete this entry?'),()=>{const sb=$('wsSavedCupBanner');if(sb)sb.remove();db.cups=db.cups.filter(x=>x.id!==c.id);chosen.delete(c.id);if($('comparison'))$('comparison').replaceChildren();save();logs();});
 const bar=own(E('div'));bar.className='ws-cup-bar';
 const editBtn=button(bar,c.tastingPending?'補填評價':'品飲評價',c.tastingPending?'Add tasting':'Tasting',()=>editCupTasting(c));
 if(c.tastingPending)editBtn.classList.add('ws-pending-edit');
 button(bar,'改參數','Params',()=>editCupParams(c));
 button(bar,'產生分享卡','Share card',()=>openShare(c));
 button(bar,'另存為配方','Save as recipe',()=>{if(run||db.recipes.length>=500){msg(L('請先重設計時，並確認配方數量上限','Reset the timer and check the recipe limit'));return;}const r=clean(c.recipe);r.id=uid();r.name=r.name.slice(0,250)+L('｜副本',' | Copy');db.recipes.push(r);selected=r.id;save();load();go('brew');});
 box.append(l,h3,sm,E('p',infoText),E('p',c.taste||L('未填風味','No tasting notes')),...(c.next?[E('p',L('下次只改：','Next change: ')+c.next)]:[]),det,delBtn,bar);
 return box;
}
const oldLogs=logs;logs=function(){
 if(history&&history.hidden){logsDirty=true;return;}
 logsDirty=false;
 prune();
 updateCupCountText();
 const pendingCount=db.cups.filter(c=>c&&c.tastingPending).length;
 if(!pendingCount)logPendingOnly=false;
 pendingButton.hidden=!pendingCount;
 pendingButton.textContent=L(`待補評（${pendingCount}）`,`Pending (${pendingCount})`);
 pendingButton.classList.toggle('is-active',logPendingOnly);
 pendingButton.setAttribute('aria-pressed',String(logPendingOnly));
 const q=($('search')?$('search').value:'').trim().toLowerCase();
 const entriesEl=$('entries');if(!entriesEl)return;
 const pairs=[];
 for(let i=0;i<db.cups.length;i++){
  const c=db.cups[i];
  if(!c||!c.recipe)continue;
  if(q&&!cupSearchText(c).includes(q))continue;
  if(logPendingOnly&&!c.tastingPending)continue;
  const t=Date.parse(c.date);
  pairs.push({c,i,t:Number.isFinite(t)?t:0});
 }
 pairs.sort((a,b)=>{if(a.t!==b.t)return logSortDesc?b.t-a.t:a.t-b.t;return logSortDesc?a.i-b.i:b.i-a.i;});
 const visible=pairs.slice(0,logPageLimit);
 const nodes=visible.map(({c})=>buildCupEntryArticle(c));
 if(pairs.length>logPageLimit){
  const moreBtn=own(E('button',L(`載入更多紀錄（還有 ${pairs.length-logPageLimit} 筆）`,`Show more logs (${pairs.length-logPageLimit} left)`)));
  moreBtn.type='button';moreBtn.style.cssText='width:100%;margin:10px 0;min-height:44px;';
  moreBtn.onclick=()=>{logPageLimit+=30;logs();};
  nodes.push(moreBtn);
 }
 entriesEl.replaceChildren(...nodes);
};
$('search').oninput=()=>{clearTimeout(searchDebounceTimer);searchDebounceTimer=setTimeout(()=>{logPageLimit=30;logs();},150);};
function showSavedCupBanner(savedCup){
 const host=$('entries');if(!host||!savedCup)return;
 const prev=$('wsSavedCupBanner');if(prev)prev.remove();
 const bar=own(E('div'));bar.id='wsSavedCupBanner';bar.className='ws-saved-banner';
 const txt=E('span',L(`已儲存「${savedCup.recipe?.name||'這杯沖煮'}」至沖煮紀錄`,`Saved "${savedCup.recipe?.name||'brew'}" to journal`));
 const acts=E('div');acts.className='ws-saved-banner-acts';
 const shareBtn=button(acts,'製作分享卡','Share card',()=>{bar.remove();openShare(savedCup);});
 shareBtn.className='ws-saved-share-btn';
 button(acts,'關閉','Close',()=>bar.remove());
 bar.append(txt,acts);
 host.before(bar);
}
const oldSaveCup=$('saveCup').onclick;$('saveCup').onclick=function(e){const n=db.cups.length;oldSaveCup.call(this,e);if(db.cups.length>n){const savedCup=db.cups[0];for(const k of S)$(k).value='';if(window.CoffeeTastingUI)window.CoffeeTastingUI.resetSheet();showSub('records');go('history');showSavedCupBanner(savedCup);setTimeout(()=>msg(savedCup.incomplete?L('已儲存為「未完成」紀錄（不計統計也不扣豆）','Saved as incomplete brew (excluded from stats & bean stock)'):L('這杯已儲存至沖煮紀錄','Brew saved to journal')),60);}};
window.CoffeeSavePendingCup=function(){const n=db.cups.length;['taste','next','yieldMass','tds',...S].forEach(k=>{if($(k))$(k).value='';});if($('strength'))$('strength').value='';if($('rating'))$('rating').value='';oldSaveCup.call($('saveCup'));if(db.cups.length>n){db.cups[0].tastingPending=true;db.cups[0].rating=null;db.cups[0].strength='';save();for(const k of S)$(k).value='';if(window.CoffeeTastingUI)window.CoffeeTastingUI.resetSheet();logs();msg(L('已存下沖煮紀錄，喝完可至日記補評','Saved brew log. Add tasting notes in Journal anytime.'));}};
const oldSave=save;let queued=false;save=function(){const ok=oldSave();if(!queued){queued=true;queueMicrotask(()=>{queued=false;if(newGearIds){for(const x of db.equipment?.items||[])if(!newGearIds.has(x.id)){stampGear(prepared,x.type,x.id);newGearIds.add(x.id);}}refresh();});}return ok;};
function buildPrepSteps(steps){
 const wrap=E('div');wrap.className='flow-prepare-steps';wrap.setAttribute('data-coffee-user-text','true');
 const list=Array.isArray(steps)?steps:[];
 const head=E('div');head.className='flow-prepare-steps-head';
 head.append(E('strong',L(`沖煮步驟（共 ${list.length} 步）`,`Brewing steps (${list.length})`)));
 wrap.append(head);
 const ol=E('div');ol.className='flow-prepare-steps-list';ol.setAttribute('role','list');
 let t=0,w=0,afterManual=false;
 list.forEach((s,idx)=>{
  const isManual=s.type==='後加水（bypass）'||s.type==='後加冰塊';
  const isPour=['悶蒸注水','注水','繞圈注水','中心注水'].includes(s.type);
  if(isPour)w=Math.round((w+Number(s.water||0))*10)/10;
  const timeText=isManual?L('手動確認','Manual'):afterManual?L('確認後 +','+')+fmt(t*1000):fmt(t*1000);
  const typeText=(()=>{const en=document.documentElement.lang==='en';if(s.type==='開關閥門'){const n=String(s.note||'');if(/關閥|關閉|close/i.test(n))return en?'Close valve':'關閉閥門';if(/開閥|開啟|打開|放流|open|release/i.test(n))return en?'Open valve':'開啟閥門';}return en?(PREP_STEP_EN[s.type]||s.type):s.type;})();
  const kindText=s.waterKind==='hot'?L('熱水','hot'):s.waterKind==='room'?L('常溫水','room'):L('冷水','cold');
  const amtText=isManual?('+'+s.water+'g'+(s.type==='後加水（bypass）'?' '+kindText:'')):isPour?('+'+s.water+'g → '+w+'g'):'';
  const durText=isManual?'':(s.sec>0?(s.sec+L('秒','s')):'');
  const item=E('div');item.className='flow-prepare-step-item';item.setAttribute('role','listitem');
  const top=E('div');top.className='flow-prepare-step-top';
  const timeEl=E('span',timeText);timeEl.className='flow-prepare-step-time';
  const titleEl=E('strong',typeText);titleEl.className='flow-prepare-step-type';
  const meta=E('span',[amtText,durText].filter(Boolean).join(' · '));meta.className='flow-prepare-step-meta';
  top.append(timeEl,titleEl,meta);
  item.append(top);
  if(s.note){const noteEl=E('p',s.note);noteEl.className='flow-prepare-step-note';item.append(noteEl);}
  ol.append(item);
  if(isManual){afterManual=true;t=0;}else t+=Number(s.sec||0);
 });
 wrap.append(ol);
 return wrap;
}
const baseRender=render;let prepSummaryKey='';render=function(){if(bound!==db){beans();if(!run){prepared=clean(db.recipes.find(r=>r.id===selected)||db.recipes[0]);preparedDoseBase=prepared.dose;}refresh();}baseRender();const r=read(),x=m(r);totals.textContent=L('萃取注水 ','Brew water ')+x.water+' g'+additionText(r)+' · '+L('粉水比 1:','Ratio 1:')+(r.dose>0?(x.water/r.dose).toFixed(1):'—')+' · '+L('預計 ','Target ')+fmt(x.total*1000);const pm=m(prepared),guideText=grindGuideText(prepared),gearLine=[prepared.dripper,prepared.grinder,prepared.grind?L('刻度 ','Setting ')+prepared.grind+(prepared.grindUnit?' '+prepared.grindUnit:''):L('推薦研磨：','Grind: ')+guideText].filter(Boolean).join(' · '),addLine=additionText(prepared),pKey=JSON.stringify([prepared.name,prepared.dose,pm.water,prepared.temp,pm.total,gearLine,addLine,prepared.steps,document.documentElement.lang]);if(pKey!==prepSummaryKey){prepSummaryKey=pKey;tweakGrindHint.textContent=L('推薦：','Recommended: ')+guideText;const h4=E('h4',prepared.name),grid=E('div');grid.className='flow-metrics';for(const [k,v]of [[L('粉量','Coffee'),(Number.isFinite(prepared.dose)?prepared.dose:'—')+' g'],[L('萃取水','Water'),pm.water+' g'],[L('水溫','Temp'),(Number.isFinite(prepared.temp)?prepared.temp:'—')+'°C'],[L('預計時間','Time'),fmt(pm.total*1000)]]){const box=E('div');box.className='flow-metric';box.append(E('span',k),E('strong',v));grid.append(box);}const gearP=E('p',gearLine+(addLine?addLine:''));gearP.className='flow-prepare-gear hint';const starterHint=(()=>{if(!prepared.bean||!window.CoffeeInsights||typeof window.CoffeeInsights.recommendForNewBean!=='function')return null;const curBean=beans().find(b=>(prepared.beanId&&b.id===prepared.beanId)||same(b,prepared));if(!curBean)return null;const rec=window.CoffeeInsights.recommendForNewBean(curBean,db.cups,document.documentElement.lang);if(!rec||!rec.text)return null;const sp=E('p',rec.text);sp.className='hint';sp.style.cssText='margin:4px 0 0;font-size:12.5px;color:var(--accent,#d98a4e);';return sp;})();prepInfo.replaceChildren(h4,grid,gearP,...(starterHint?[starterHint]:[]));if(pm.postIce>0){prepIceCallout.hidden=false;const iceVal=Math.round(pm.postIce*10)/10;prepIceCallout.replaceChildren(E('strong',L(`下壺先放 ${iceVal} g 冰塊`,`Put ${iceVal} g ice in carafe first`)),E('span',L('沖煮前先備好冰塊，直接對冰萃取','Chill your carafe with ice before pouring')));}else{prepIceCallout.hidden=true;}syncRatioBtns();prepStepsWrap.replaceChildren(buildPrepSteps(prepared.steps));}for(const p of [recipePick,beanPick,dripperPick,grinderPick])p.disabled=!!run;};
let language=document.documentElement.lang;new MutationObserver(()=>{if(language===document.documentElement.lang)return;language=document.documentElement.lang;for(let i=labels.length-1;i>=0;i--){const [x,a,b]=labels[i];if(x.isConnected)x.textContent=L(a,b);else labels.splice(i,1);}updateSortLabel();refresh();if(typeof logs==='function')logs();if(shareDialog.open)drawCard();}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
if(typeof window!=='undefined'&&typeof window.addEventListener==='function'){
 window.addEventListener('coffee-grinder-change',()=>{prepSummaryKey='';render();});
 window.addEventListener('coffee-storage-hydrated',()=>{
  bound=null;
  beans();
  if(!run){
   prepared=clean(db.recipes.find(r=>r.id===selected)||db.recipes[0]);
   preparedDoseBase=prepared.dose;
   prepSummaryKey='';
  }
  refresh();
  logs();
  render();
 });
}
// P1-1: 匯入 JSON 預覽與覆寫確認對話框
const importPreviewDialog=modal();importPreviewDialog.id='coffeeImportPreviewDialog';
async function previewAndImportBackupFile(f){
 if(!f)return;
 try{
  if(f.size>15000000)throw Error(L('檔案超過 15 MB 上限','File exceeds 15 MB limit'));
  const rawText=await f.text();
  let parsed;
  try{parsed=JSON.parse(rawText.replace(/^\uFEFF/,''));}catch(e){throw Error(L('JSON 格式錯誤，無法解析檔案','Invalid JSON syntax'));}
  if(parsed&&parsed.format==='coffee-corner.recipe'&&window.CoffeeRecipeShare&&typeof window.CoffeeRecipeShare.importFromText==='function'){
   await window.CoffeeRecipeShare.importFromText(rawText);
   return;
  }
  const d=migrate(parsed);
  const rCnt=Array.isArray(d.recipes)?d.recipes.length:0;
  const cCnt=Array.isArray(d.cups)?d.cups.length:0;
  const bCnt=d.beanCatalog&&Array.isArray(d.beanCatalog.items)?d.beanCatalog.items.length:0;
  const eCnt=d.equipment&&Array.isArray(d.equipment.items)?d.equipment.items.length:0;
  const cfCnt=Array.isArray(d.cafeLogs)?d.cafeLogs.length:(d.cafeLogs&&Array.isArray(d.cafeLogs.items)?d.cafeLogs.items.length:0);
  const latestMs=(Array.isArray(d.cups)?d.cups:[]).reduce((mx,c)=>{const t=Date.parse(c&&c.date);return Number.isFinite(t)&&t>mx?t:mx;},0);
  const dateStr=latestMs?localIsoDate(latestMs):(f.lastModified?localIsoDate(f.lastModified):L('未知','Unknown'));

  importPreviewDialog.replaceChildren();
  importPreviewDialog.append(text(E('h2'),'匯入備份預覽與覆寫確認','Import Backup Preview'));
  const warnBox=own(E('div'));
  warnBox.style.cssText='padding:10px 12px;border-radius:6px;border:1px solid var(--danger-border,rgba(255,107,107,.5));background:var(--danger-soft,rgba(255,107,107,.12));color:var(--danger,#fca5a5);font-size:13.5px;margin:8px 0 12px;';
  warnBox.textContent=L('警告：執行匯入將會覆寫目前裝置上的全部本機資料！建議先點下方按鈕備份目前資料。','Warning: Importing will overwrite ALL current local data on this device. Export a backup of your current data first.');
  const statsBox=own(E('div'));
  statsBox.style.cssText='padding:12px 14px;border-radius:6px;border:1px solid var(--rule,rgba(255,255,255,.15));background:var(--bg,#12100f);font-size:13.5px;line-height:1.8;margin-bottom:14px;';
  statsBox.innerHTML=`
   <div><strong>${L('檔案名稱：','File: ')}</strong>${String(f.name||'').replace(/[<>&]/g,'')}</div>
   <div><strong>${L('備份／最新紀錄日期：','Backup / latest date: ')}</strong>${dateStr}</div>
   <div><strong>${L('包含內容：','Contents: ')}</strong>${L(`配方 ${rCnt} 支 · 沖煮紀錄 ${cCnt} 筆 · 咖啡豆 ${bCnt} 支 · 器材 ${eCnt} 件 · 店家紀錄 ${cfCnt} 筆`,`${rCnt} recipes · ${cCnt} brews · ${bCnt} beans · ${eCnt} gear · ${cfCnt} café logs`)}</div>
  `;
  const acts=own(E('div'));acts.style.cssText='display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;';
  const backupBtn=button(acts,'先備份目前資料 (.json)','Back up current data first',()=>{
   if(typeof download==='function')download(JSON.stringify(db,null,2),'application/json','coffee-before-import-backup.json');
  });
  const confirmBtn=button(acts,'覆寫匯入','Overwrite & import',()=>{
   const prev=copy(db);
   noUndo();
   db=d;
   chosen.clear();
   if($('comparison'))$('comparison').replaceChildren();
   selected=d.recipes[0].id;
   reset();
   const ok=save();
   if(!ok){
    db=prev;selected=db.recipes[0].id;load();logs();refresh();
    importPreviewDialog.close();
    msg(L('寫入失敗，已完整還原原本資料','Save failed; original data restored'));
    return;
   }
   load();logs();refresh();
   importPreviewDialog.close();
   msg(L(`已匯入 ${rCnt} 個配方、${cCnt} 筆紀錄、${bCnt} 支咖啡豆`,`Imported ${rCnt} recipes, ${cCnt} brews, ${bCnt} beans`));
  });
  confirmBtn.className='cv-icon-danger';
  button(acts,'取消','Cancel',()=>{importPreviewDialog.close();msg(L('已取消匯入，現有資料未變動','Import cancelled; existing data unchanged'));});
  importPreviewDialog.append(warnBox,statsBox,acts);
  importPreviewDialog.showModal();
 }catch(err){
  importPreviewDialog.replaceChildren();
  importPreviewDialog.append(text(E('h2'),'無法匯入此備份檔','Cannot Import Backup'));
  const errBox=own(E('p'));
  errBox.style.cssText='color:var(--danger,#fca5a5);font-size:14px;line-height:1.6;';
  errBox.textContent=L(`錯誤原因：${err.message||'格式不符'}。現有本機資料完全未變動。`,`Error: ${err.message||'Invalid format'}. Existing local data is untouched.`);
  const okRow=own(E('div'));okRow.style.cssText='display:flex;justify-content:flex-end;margin-top:12px;';
  button(okRow,'關閉','Close',()=>importPreviewDialog.close());
  importPreviewDialog.append(errBox,okRow);
  importPreviewDialog.showModal();
  msg(L('匯入失敗：','Import failed: ')+(err.message||''));
 }
}
const uploadEl=$('upload');
if(uploadEl){
 uploadEl.onchange=async x=>{
  const f=x.target.files[0];if(!f)return;
  await previewAndImportBackupFile(f);
  x.target.value='';
 };
}
const style=E('style');style.textContent=String.raw`.workspace-tabs{display:flex;gap:6px;margin:16px 0;padding:4px;border-radius:16px;background:#14110f;border:1px solid rgba(245,222,195,.1)}.workspace-tabs button{flex:1;min-width:0;margin:0!important;border-color:transparent!important;background:transparent!important}.workspace-tabs [aria-pressed=true]{background:linear-gradient(135deg,#e7b26f,#d3944b)!important;color:#140e09!important;font-weight:700!important}.workspace-dialog{width:min(720px,calc(100vw - 24px));max-height:90vh;overflow:auto}.workspace-dialog form{display:grid;gap:12px}.workspace-dialog input,.workspace-dialog select{width:100%}.workspace-dialog canvas{display:block;width:100%;height:auto;margin:18px auto;max-width:480px}.workspace-dialog input[type=checkbox]{width:24px}.bean-scan-box{margin:12px 0 16px;padding:12px;border:1px dashed rgba(226,168,99,.38);border-radius:14px;background:rgba(226,168,99,.05)}.bean-scan-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px}.bean-scan-btn{margin:0!important;width:100%;font-size:15px}.bean-scan-hint{margin:8px 0 0;font-size:13px!important;line-height:1.5!important}.bean-scan-preview{display:block;max-width:100%;max-height:180px;margin:10px auto 0;border-radius:10px;border:1px solid rgba(245,222,195,.18);object-fit:contain}.bean-scan-status{margin:8px 0 0;font-size:14px!important}.bean-scan-status.is-ok{color:#86efac!important}.bean-scan-status.is-error{color:#fca5a5!important}.bean-scan-login{margin:8px 0 0!important;display:inline-block;padding:6px 12px!important;min-height:36px!important;font-size:14px!important}.bean-scan-tray{margin-top:10px;display:grid;gap:10px}.bean-scan-slots{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.bean-scan-slot{padding:8px;border-radius:10px;border:1px solid rgba(245,222,195,.16);background:rgba(0,0,0,.18);display:flex;flex-direction:column;gap:6px}.bean-scan-slot.is-empty{border-style:dashed;justify-content:center}.bean-scan-slot-head{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:12.5px;font-weight:600;color:var(--ink-2,#cfc4b4)}.bean-scan-crop-tag{font-size:11px;padding:2px 6px;border-radius:999px;background:rgba(226,168,99,.22);color:#f3cfa0}.bean-scan-slot-thumb{display:block;width:100%;max-height:140px;object-fit:contain;border-radius:8px;background:#0d0b0a}.bean-scan-slot-tools{display:flex;flex-wrap:wrap;gap:4px}.bean-scan-slot-tools button{margin:0!important;padding:4px 8px!important;min-height:32px!important;font-size:12px!important;flex:1 1 auto}.bean-scan-slot-tools button.is-active{border-color:#e2a863!important;background:rgba(226,168,99,.2)!important;color:#f3cfa0!important}.bean-scan-slot-add{margin:0!important;padding:6px 8px!important;min-height:36px!important;font-size:13px!important;width:100%}.bean-scan-tray-foot{display:flex;flex-wrap:wrap;gap:8px}.bean-scan-tray-foot button{margin:0!important;flex:1 1 140px}.bean-scan-go-btn{background:linear-gradient(135deg,#e7b26f,#d3944b)!important;color:#140e09!important;border-color:transparent!important;font-weight:700!important}.ws-date-with-chip{display:flex;gap:8px;align-items:center}.ws-date-with-chip input{flex:1;min-width:0}.ws-today-chip{flex:0 0 auto;margin:0!important;padding:6px 12px!important;min-height:38px!important;font-size:13px!important;white-space:nowrap;border-color:rgba(226,168,99,.45)!important;background:rgba(226,168,99,.12)!important;color:#f3cfa0!important}.ws-bean-submit-row{display:flex;flex-wrap:wrap;gap:8px;margin-top:4px}.ws-bean-submit-row button{margin:0!important;flex:1 1 180px}.ws-bean-save-next{border-color:rgba(226,168,99,.5)!important;background:rgba(226,168,99,.15)!important;color:#f3cfa0!important;font-weight:600!important}.ws-rebuy-badge{display:inline-block;margin-left:6px;padding:2px 8px;border-radius:999px;font-size:12px;font-weight:600;vertical-align:middle}.ws-rebuy-badge.is-yes{background:rgba(134,239,172,.16);border:1px solid rgba(134,239,172,.45);color:#86efac}.ws-rebuy-badge.is-maybe{background:rgba(250,204,21,.15);border:1px solid rgba(250,204,21,.42);color:#fde047}.ws-rebuy-badge.is-no{background:rgba(252,165,165,.14);border:1px solid rgba(252,165,165,.42);color:#fca5a5}.ws-rebuy-row{display:flex;flex-wrap:wrap;gap:8px}.ws-rebuy-opt{margin:0!important;flex:1 1 90px;min-height:40px!important}.ws-rebuy-opt.is-active.is-yes{border-color:#86efac!important;background:rgba(134,239,172,.2)!important;color:#86efac!important;font-weight:700!important}.ws-rebuy-opt.is-active.is-maybe{border-color:#fde047!important;background:rgba(250,204,21,.18)!important;color:#fde047!important;font-weight:700!important}.ws-rebuy-opt.is-active.is-no{border-color:#fca5a5!important;background:rgba(252,165,165,.18)!important;color:#fca5a5!important;font-weight:700!important}.ws-bean-reflection-preview{margin:4px 0 8px!important;font-size:13px!important;line-height:1.55!important}.ws-scale-prep-btn{width:100%;margin:6px 0 4px!important;background:rgba(226,168,99,.13)!important;border:1px solid rgba(226,168,99,.38)!important;color:#f3cfa0!important;font-weight:600!important}#history>div>h2:first-child{margin-top:20px}#coffeeWorkspace [hidden]{display:none!important}#coffeeWorkspace .box,#entries>.box{margin:14px 0}#entries .box h3{margin:6px 0 2px;font-size:1.15rem;color:#f5efe6}#entries .box small{color:#b5a899;display:inline-block;margin-bottom:6px}#guide #flowPrepare .fields{margin-bottom:18px}#guide #flowPrepare details{margin:12px 0}.flow-prepare-summary h4{margin:10px 0 8px;font-size:20px;color:#f5efe6}.flow-prepare-gear{margin:8px 0 0}.prep-countdown-dialog{text-align:center;max-width:420px!important}.prep-countdown-num{font-size:clamp(4.5rem,18vw,6.5rem);font-weight:700;line-height:1.1;margin:12px 0;color:#e2a863;text-shadow:0 0 28px rgba(226,168,99,.28);font-family:'JetBrains Mono',monospace;font-variant-numeric:tabular-nums}.prep-countdown-step{font-size:15px;color:#d6cbbd;margin:8px 0 16px}.prep-countdown-actions{display:grid;gap:8px}.prep-countdown-actions button{width:100%;margin:0!important}#coffeeReviewPanel>details label{margin:12px 0}nav .workspace-settings{font-size:.9em}@media(max-width:599px){nav{grid-template-columns:repeat(3,minmax(0,1fr))}nav button{font-size:15px}.workspace-tabs button{font-size:15.5px;padding:10px 6px}.bean-scan-actions{grid-template-columns:1fr}.bean-scan-slots{grid-template-columns:1fr}}`;
document.head.append(style);refresh();showSub(location.hash==='#history'?'records':'beans');logs();render();
if(run){go('guide',false);}
else if(restoredCountdownState&&restoredCountdownState.prepared){
 if(prepared.id&&db.recipes.some(x=>x.id===prepared.id))selected=prepared.id;
 refreshPickers();
 go('guide',false);
 const remSec=Math.ceil((Number(restoredCountdownState.countdownEndAt)-Date.now())/1000);
 setTimeout(()=>{
  if(run)return;
  if(remSec>0&&remSec<=10){
   runPrepCountdown(null,remSec,{recovered:true});
   msg(L('已恢復中斷的準備倒數（豆子與微調參數已保留）','Recovered prep countdown (coffee & tweaks kept)'));
  }else{
   if(window.CoffeeBrewFlow&&window.CoffeeBrewFlow.clearActiveBrew)window.CoffeeBrewFlow.clearActiveBrew();
   msg(L('已恢復準備中的沖煮設定（豆子與微調參數已保留）','Recovered prep brew settings (coffee & tweaks kept)'));
  }
 },140);
}
// PWA Shortcuts & Deep Links (#action=quick-brew | scan-bean | cafe-log | cold-brew | share-receive | import-file)
function handleDeepLinkAction(){
 const h=String(location.hash||'');
 if(!h.startsWith('#action='))return;
 const act=h.slice(8).split('&')[0];
 setTimeout(()=>{
  if(act==='quick-brew'&&!run){go('guide');}
  else if(act==='scan-bean'){go('history');showSub('beans');editBean(null,null,{focusScan:true});}
  else if(act==='cafe-log'&&window.CoffeeCafeLog&&window.CoffeeCafeLog.openDialog){go('history');window.CoffeeCafeLog.openDialog();}
  else if(act==='cold-brew'&&window.CoffeeColdBrew&&window.CoffeeColdBrew.openDialog){window.CoffeeColdBrew.openDialog();}
  else if(act==='share-receive'){
   const sp=new URLSearchParams(location.search);
   const sharedUrl=(sp.get('url')||sp.get('text')||sp.get('title')||'').trim();
   const rs=window.CoffeeRecipeShare;
   if(rs){
    if(sharedUrl&&typeof rs.importFromText==='function'){
     Promise.resolve(rs.importFromText(sharedUrl)).catch(()=>{
      if(typeof rs.openPasteImport==='function')rs.openPasteImport();
     });
    }else if(typeof rs.openPasteImport==='function'){
     rs.openPasteImport();
    }
   }
  }
  else if(act==='import-file'){
   go('settings');
  }
 },220);
}
if(typeof window!=='undefined'&&window.launchQueue&&typeof window.launchQueue.setConsumer==='function'){
 window.launchQueue.setConsumer(async launchParams=>{
  if(!launchParams||!Array.isArray(launchParams.files)||!launchParams.files.length)return;
  try{
   const handle=launchParams.files[0];
   const file=handle&&typeof handle.getFile==='function'?await handle.getFile():null;
   if(!file)return;
   if(run){msg(L('請先重設計時再匯入檔案','Reset the timer before importing a file'));return;}
   await previewAndImportBackupFile(file);
  }catch(err){
   msg(L('無法讀取開啟的檔案：','Could not read opened file: ')+(err&&err.message?err.message:''));
  }
 });
}
handleDeepLinkAction();
window.addEventListener('hashchange',handleDeepLinkAction);
})();