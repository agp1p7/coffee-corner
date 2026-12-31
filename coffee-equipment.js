(function(){
'use strict';
const SH=['錐形','平底','梯形','浸泡／閥門式','其他／不適用'],MA=['樹脂／塑膠','陶瓷','玻璃','金屬','其他／未填'];
const copy=x=>JSON.parse(JSON.stringify(x)),id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2);
function number(v){const s=String(v??'').trim();return s!==''&&/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)&&Number.isFinite(Number(s))&&Number(s)>=0?Number(s):null;}
function itemOK(x){return x&&typeof x.id==='string'&&x.id.length>0&&x.id.length<160&&['dripper','grinder'].includes(x.type)&&['name','brand','model','shape','material','unit'].every(k=>typeof x[k]==='string'&&x[k].length<=160)&&(x.zeroOffset===undefined||(typeof x.zeroOffset==='string'&&x.zeroOffset.length<=160))&&x.name.trim()&&typeof x.active==='boolean'&&(x.review===undefined||typeof x.review==='boolean')&&(x.primary===undefined||typeof x.primary==='boolean');}
function catalogOK(c){return c&&c.version===1&&(c.legacyImported===undefined||typeof c.legacyImported==='boolean')&&Array.isArray(c.items)&&c.items.length<=1000&&c.items.every(itemOK)&&new Set(c.items.map(x=>x.id)).size===c.items.length;}
function key(x){return JSON.stringify([x.type,x.name,x.type==='dripper'?x.shape:'',x.type==='dripper'?x.material:'']);}
function snapshot(r,type){return {id:typeof r[type+'EquipmentId']==='string'?r[type+'EquipmentId']:'',type,name:String(r[type]||''),brand:'',model:'',shape:type==='dripper'?String(r.shape||SH[4]):'',material:type==='dripper'?String(r.material||MA[4]):'',unit:type==='grinder'?String(r.grindUnit||''):'',active:true,review:true};}
function str160(v,fallback=''){return typeof v==='string'?v.trim().slice(0,160):v===null||v===undefined?fallback:String(v).trim().slice(0,160);}
function normalizeItem(raw,seenIds){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
 const name=str160(raw.name);if(!name)return null;
 const type=raw.type==='grinder'||raw.type==='dripper'?raw.type:(str160(raw.unit)?'grinder':'dripper');
 let itemId=str160(raw.id);if(!itemId||itemId.length>=160||seenIds.has(itemId))itemId=id();
 seenIds.add(itemId);
 const shapeRaw=str160(raw.shape,SH[4]),matRaw=str160(raw.material,MA[4]);
 const out={id:itemId,type,name,brand:str160(raw.brand),model:str160(raw.model),shape:type==='dripper'?(SH.includes(shapeRaw)?shapeRaw:SH[4]):'',material:type==='dripper'?(MA.includes(matRaw)?matRaw:MA[4]):'',unit:type==='grinder'?str160(raw.unit):'',active:typeof raw.active==='boolean'?raw.active:true};
 if(typeof raw.zeroOffset==='string'&&raw.zeroOffset.trim())out.zeroOffset=str160(raw.zeroOffset);
 if(typeof raw.review==='boolean')out.review=raw.review;
 if(typeof raw.primary==='boolean')out.primary=raw.primary;
 return itemOK(out)?out:null;
}
function normalizeCatalog(data){
 const raw=data&&data.equipment;
 if(!raw||typeof raw!=='object'||Array.isArray(raw)){data.equipment={version:1,items:[]};return data.equipment;}
 const seenIds=new Set(),items=[];
 if(Array.isArray(raw.items))for(const x of raw.items){if(items.length>=1000)break;const clean=normalizeItem(x,seenIds);if(clean)items.push(clean);}
 const out={version:1,items};if(typeof raw.legacyImported==='boolean')out.legacyImported=raw.legacyImported;
 data.equipment=out;return out;
}
function seed(data){const had=data.equipment!==undefined,prev=had?JSON.stringify(data.equipment):'';if(!had)data.equipment={version:1,items:[]};else normalizeCatalog(data);if(!catalogOK(data.equipment))throw Error('Invalid equipment catalog');const c=data.equipment;c.legacyImported=true;if(had&&prev!==JSON.stringify(c)&&typeof save==='function')try{save();}catch(e){}return c;}
function resolveGrinderFormat(grinderOrOpts){
 const api=(typeof globalThis!=='undefined'&&globalThis.CoffeeGrinderGuide)||(typeof window!=='undefined'&&window.CoffeeGrinderGuide)||null;
 if(!api||typeof api.getGrinder!=='function')return null;
 let id=null;
 if(typeof grinderOrOpts==='string'&&grinderOrOpts.trim()){
  const raw=grinderOrOpts.trim();
  const byId=Array.isArray(api.GRINDERS)&&api.GRINDERS.some(g=>g.id===raw)?raw:null;
  id=byId||(typeof api.matchGrinderByName==='function'?api.matchGrinderByName(raw):null);
 }else if(grinderOrOpts&&typeof grinderOrOpts==='object'){
  if(grinderOrOpts.grinderId&&Array.isArray(api.GRINDERS)&&api.GRINDERS.some(g=>g.id===grinderOrOpts.grinderId)){
   id=grinderOrOpts.grinderId;
  }else if(typeof api.resolveGrinderId==='function'){
   id=api.resolveGrinderId(grinderOrOpts);
  }
 }else if(typeof api.resolveGrinderId==='function'){
  id=api.resolveGrinderId({});
 }
 return id?api.getGrinder(id):null;
}
function stepGrindText(raw,delta,grinderOrOpts){
 const s=String(raw||'').trim();
 if(!s)return delta>0?'1':'0';
 const spec=resolveGrinderFormat(grinderOrOpts);
 const fmt=spec?spec.format:'';
 // Format: X圈Y / X圈Y.Z / Xr Y / Xr Y.Z (Timemore C5 Pro: 48 clicks/rot, 3 clicks/num)
 const mRot=s.match(/^(\d+)\s*([圈r])(?:\s*(\d+)(?:\.(\d+))?)?(.*)$/i);
 if(mRot){
  const rot=Number(mRot[1]),unitChar=mRot[2],num=mRot[3]!==undefined?Number(mRot[3]):0,sub=mRot[4]!==undefined?Math.min(2,Math.max(0,Number(mRot[4]))):0,tail=mRot[5]||'';
  let tot=rot*48+num*3+sub+delta;
  if(tot<0)tot=0;
  const nr=Math.floor(tot/48),rem=tot%48,nn=Math.floor(rem/3),ns=rem%3;
  const sep=/^r$/i.test(unitChar)?'r ':'圈';
  return `${nr>0?nr+sep:''}${nn}${ns?'.'+ns:''}${tail}`;
 }
 // Format: X.Y.Z (1Zpresso X-Ultra / X-Pro: 60/rot, 10/num; Q Air: 30/rot, 3/num)
 const mDot3=s.match(/^(\d+)\.(\d+)\.(\d+)(.*)$/);
 if(mDot3){
  const r0=Number(mDot3[1]),n0=Number(mDot3[2]),s0=Number(mDot3[3]),tail=mDot3[4]||'';
  const isQAir=fmt==='1z-qair'||(fmt!=='1z-xultra'&&n0>=6&&s0<=2);
  const perRot=isQAir?30:60,perNum=isQAir?3:10;
  let tot=r0*perRot+n0*perNum+s0+delta;
  if(tot<0)tot=0;
  return `${Math.floor(tot/perRot)}.${Math.floor((tot%perRot)/perNum)}.${tot%perNum}${tail}`;
 }
 // Timemore C5 Pro below 1 rotation (0..15 with optional .0/.1/.2 sub-clicks)
 if(fmt==='timemore-c5'){
  const mC5=s.match(/^(\d+)(?:\.([0-2]))?(.*)$/);
  if(mC5&&Number(mC5[1])<=15&&!/^\.\d/.test(mC5[3]||'')){
   const num=Number(mC5[1]),sub=mC5[2]!==undefined?Number(mC5[2]):0,tail=mC5[3]||'';
   let tot=num*3+sub+delta;
   if(tot<0)tot=0;
   const nr=Math.floor(tot/48),rem=tot%48,nn=Math.floor(rem/3),ns=rem%3;
   return `${nr>0?nr+'圈':''}${nn}${ns?'.'+ns:''}${tail}`;
  }
 }
 // Fellow Ode (1–11, 3 sub-steps per number)
 if(fmt==='ode'){
  const mOde=s.match(/^(\d+)(?:\.([0-2]))?(.*)$/);
  if(mOde&&Number(mOde[1])>=1&&Number(mOde[1])<=11&&!/^\.\d/.test(mOde[3]||'')){
   const num=Number(mOde[1]),sub=mOde[2]!==undefined?Number(mOde[2]):0,tail=mOde[3]||'';
   let tot=Math.max(0,Math.min(30,(num-1)*3+sub+delta));
   const nn=1+Math.floor(tot/3),ns=tot%3;
   return `${nn}${ns?'.'+ns:''}${tail}`;
  }
 }
 // Format: decimal e.g. 4.3 (ZP6 / K-Ultra)
 const mDec=s.match(/^(\d+)\.(\d+)(.*)$/);
 if(mDec){
  const scale=Math.pow(10,mDec[2].length);
  const next=Math.max(0,Math.round(Number(mDec[1]+'.'+mDec[2])*scale)+delta)/scale;
  return next.toFixed(mDec[2].length)+(mDec[3]||'');
 }
 // Format: plain integer e.g. 24 (C40)
 const mInt=s.match(/^(\d+)(.*)$/);
 if(mInt)return Math.max(0,Number(mInt[1])+delta)+(mInt[2]||'');
 return s;
}
if(typeof module!=='undefined'&&module.exports)module.exports={number,itemOK,catalogOK,key,snapshot,seed,stepGrindText};
if(typeof document==='undefined'||document.getElementById('coffeeEquipmentManager'))return;
const $=x=>document.getElementById(x),en=()=>document.documentElement.lang==='en',L=(a,b)=>en()?b:a;
let bound=null,catalog,legacy='',busy=false,choice={dripper:null,grinder:null},target=null,editingId=null;
function ensure(){if(bound!==db){catalog=seed(db);bound=db;}return catalog;}
try{ensure();}catch(error){msg(L('器材資料格式不正確，原資料未更動；請先備份。','Invalid equipment data. Existing data was not changed; back up first.'));return;}
const oldRead=read,oldFill=fill,oldLock=lock,oldMigrate=migrate;
migrate=function(data){const next=oldMigrate(data);if(next.equipment!==undefined){normalizeCatalog(next);if(!catalogOK(next.equipment))throw Error('Invalid equipment catalog');}return next;};
function E(tag,text){const x=document.createElement(tag);if(text!==undefined)x.textContent=text;return x;}
const labels=[],fields=[],buttons=[];
function label(parent,a,b,input){const w=E('label'),s=E('span');labels.push([s,a,b]);w.append(s,input);parent.append(w);return w;}
function button(parent,a,b,fn){const x=E('button');x.type='button';buttons.push([x,a,b]);x.onclick=fn;parent.append(x);return x;}
function fixed(v,kind){const a=kind==='shape'?SH:MA,b=kind==='shape'?['Conical','Flat-bottom','Trapezoid','Immersion / valve','Other / N/A']:['Resin / plastic','Ceramic','Glass','Metal','Other / unspecified'],i=a.indexOf(v);return en()&&i>=0?b[i]:v;}
const picker={},addButtons={},summaries={};
for(const t of ['dripper','grinder']){
 const old=$(t),oldLabel=old.closest('label'),box=E('div'),select=E('select'),line=E('div'),small=E('p');box.className='equipment-field';line.className='equipment-line';small.className='hint';select.id='equipment-'+t;select.setAttribute('data-coffee-user-text','true');small.setAttribute('data-coffee-user-text','true');
 old.type='hidden';oldLabel.hidden=true;label(box,t==='dripper'?'濾杯／沖煮器材':'磨豆機',t==='dripper'?'Dripper / brewer':'Grinder',select);box.append(line,small);oldLabel.after(box);
 addButtons[t]=button(line,'＋新增','＋ Add',()=>openForm(null,t,t));picker[t]=select;summaries[t]=small;
 select.onchange=()=>{choice[t]=select.value==='__snapshot'?choice[t]:copy(ensure().items.find(x=>x.id===select.value)||null);const x=choice[t];$(t).value=x?x.name:'';if(t==='dripper'){$('shape').value=x?x.shape:SH[4];$('material').value=x?x.material:MA[4];}else{legacy='';$('grind').value='';}syncDescription();const fn=$(t).oninput;if(fn)fn.call($(t),new Event('input',{bubbles:true}));};
}
for(const k of ['shape','material'])$(k).closest('label').hidden=true;
function activeGrinderCtx(){
 const g=choice.grinder;
 const name=g?[g.brand,g.model,g.name].filter(Boolean).join(' '):($('grinder')?$('grinder').value:'');
 return name?{grinder:name}:{};
}
if(typeof window!=='undefined')window.CoffeeStepGrindText=(raw,delta,opts)=>stepGrindText(raw,delta,opts!==undefined?opts:activeGrinderCtx());
const grind=$('grind'),grindNote=E('p');grindNote.className='hint';grindNote.setAttribute('data-coffee-user-text','true');grind.type='text';grind.removeAttribute('min');grind.removeAttribute('step');grind.removeAttribute('max');grind.inputMode='text';grind.placeholder=L('例如 1圈2、4.3、1.5.2 或 24','e.g. 1r 2, 4.3, 1.5.2, or 24');grind.required=false;
const grindStepRow=E('div');grindStepRow.className='equipment-line';grindStepRow.setAttribute('data-coffee-user-text','true');
const grindFinerBtn=button(grindStepRow,'－ 調細 1 格','−1 finer',()=>{if(grind.disabled)return;grind.value=stepGrindText(grind.value,-1,activeGrinderCtx());grind.dispatchEvent(new Event('input',{bubbles:true}));});
const grindCoarserBtn=button(grindStepRow,'＋ 調粗 1 格','+1 coarser',()=>{if(grind.disabled)return;grind.value=stepGrindText(grind.value,+1,activeGrinderCtx());grind.dispatchEvent(new Event('input',{bubbles:true}));});
grind.closest('label').append(grindStepRow,grindNote);
const grindInput=grind.oninput;grind.oninput=function(event){legacy='';syncDescription();if(grindInput)grindInput.call(this,event);};
let guide={zh:'',en:'',minUm:null,maxUm:null,levelZh:'',levelEn:''};
const methodEl=$('method');if(methodEl)methodEl.addEventListener('change',()=>syncDescription());
function recommendedGrind(){const m=$('method')?$('method').value:'',sh=choice.dripper?choice.dripper.shape:($('shape')?$('shape').value:''),api=typeof window!=='undefined'?window.CoffeeGrinderGuide:null;if(api){const notesVal=$('notes')?$('notes').value:'';const ctx={method:m,shape:sh,grinder:choice.grinder?[choice.grinder.brand,choice.grinder.model,choice.grinder.name].filter(Boolean).join(' '):'',grindGuide:guide.zh,grindGuideEn:guide.en,grindMinUm:guide.minUm,grindMaxUm:guide.maxUm,grindLevel:guide.levelZh,grindLevelEn:guide.levelEn,notes:notesVal};return api.formatGrindGuide(ctx,{lang:document.documentElement.lang});}if(guide.zh||guide.en)return L(guide.zh||guide.en,guide.en||guide.zh);if(m==='愛樂壓')return L('中研磨（C5 Pro 刻度 8.1–11.2）','Medium (C5 Pro dial 8.1–11.2)');if(m==='浸泡式')return L('中研磨（C5 Pro 刻度 13 ～ 1圈2.1）','Medium (C5 Pro dial 13 to 1r 2.1)');if(m==='越南滴濾壺')return L('中細研磨（C5 Pro 刻度 10–13.1）','Medium-fine (C5 Pro dial 10–13.1)');if(m==='手沖'&&sh==='平底')return L('中研磨（C5 Pro 刻度 12.1 ～ 1圈1.2）','Medium (C5 Pro dial 12.1 to 1r 1.2)');if(m==='手沖')return L('中細至中研磨（C5 Pro 刻度 10.2–15.1）','Medium-fine to medium (C5 Pro dial 10.2–15.1)');return L('中研磨（C5 Pro 刻度 11.2 ～ 1圈0.2）','Medium (C5 Pro dial 11.2 to 1r 0.2)');}
function options(type,r){const s=picker[type],raw=snapshot(r,type),saved=r.equipmentSnapshot&&r.equipmentSnapshot[type];if(itemOK(saved)&&saved.name===raw.name&&(type!=='dripper'||saved.shape===raw.shape&&saved.material===raw.material)){raw.brand=saved.brand;raw.model=saved.model;raw.unit=saved.unit;}
 const match=ensure().items.find(x=>x.id===raw.id&&key(x)===key(raw))||ensure().items.find(x=>key(x)===key(raw));
 choice[type]=raw.name?copy(match&&key(match)===key(raw)?{...raw,id:match.id}:raw):null;s.replaceChildren();let o=E('option',L('請選擇器材','Choose equipment'));o.value='';s.append(o);
 const listSorted=ensure().items.filter(x=>x.type===type&&(x.active||choice[type]&&x.id===choice[type].id&&key(x)===key(choice[type]))).sort((a,b)=>Number(!!b.primary)-Number(!!a.primary));
 for(const x of listSorted){
  o=E('option',(x.primary?'★ ':'')+x.name+(type==='dripper'?' · '+fixed(x.material,'material'):'')+(!x.active?L('（已停用）',' (inactive)'):''));o.value=x.id;s.append(o);
 }
 if(choice[type]){const exact=match&&key(match)===key(raw);if(exact)s.value=match.id;else{o=E('option',raw.name+L('（配方快照）',' (recipe snapshot)'));o.value='__snapshot';s.append(o);s.value='__snapshot';}}else s.value='';
}
function syncDescription(){const d=choice.dripper,g=choice.grinder,rec=recommendedGrind();summaries.dripper.textContent=d?fixed(d.shape,'shape')+' · '+fixed(d.material,'material'):'';summaries.grinder.textContent=g?[g.brand,g.model,g.unit,g.zeroOffset?L('歸零偏移：','Zero offset: ')+g.zeroOffset:''].filter(Boolean).join(' · '):'';grindNote.textContent=(g&&g.unit?L('單位：','Unit: ')+g.unit+' · ':'')+(rec?L('推薦：','Recommended: ')+rec:'');}
function sync(r){ensure();options('dripper',r);options('grinder',r);guide={zh:String(r.grindGuide||''),en:String(r.grindGuideEn||''),minUm:Number.isFinite(Number(r.grindMinUm))?Number(r.grindMinUm):null,maxUm:Number.isFinite(Number(r.grindMaxUm))?Number(r.grindMaxUm):null,levelZh:String(r.grindLevel||''),levelEn:String(r.grindLevelEn||'')};legacy='';grind.value=String(r.grind||'');const cl=$('convertLegacy');if(cl)cl.hidden=!(Number(r.cold)>0||Number(r.ice)>0);syncDescription();}
read=function(){const r=oldRead();if(busy)return r;for(const t of ['dripper','grinder']){const x=choice[t];r[t]=x?x.name:'';r[t+'EquipmentId']=x?x.id:'';if(t==='dripper'){r.shape=x?x.shape:SH[4];r.material=x?x.material:MA[4];}}r.grind=grind.value.trim();r.grindValue=number(r.grind);r.grindUnit=choice.grinder?choice.grinder.unit:'';if(guide.zh)r.grindGuide=guide.zh;if(guide.en)r.grindGuideEn=guide.en;if(Number.isFinite(guide.minUm)&&Number.isFinite(guide.maxUm)){r.grindMinUm=guide.minUm;r.grindMaxUm=guide.maxUm;}if(guide.levelZh)r.grindLevel=guide.levelZh;if(guide.levelEn)r.grindLevelEn=guide.levelEn;r.equipmentSnapshot={dripper:copy(choice.dripper),grinder:copy(choice.grinder)};return r;};
fill=function(r){busy=true;try{oldFill(r);}finally{busy=false;}sync(r);stats();live();render();};
lock=function(v){oldLock(v);for(const t of ['dripper','grinder']){picker[t].disabled=v;addButtons[t].disabled=v;}grindFinerBtn.disabled=v;grindCoarserBtn.disabled=v;};
const COMMON_PRESETS=[
 // === 常見濾杯／沖煮器具 (36 款) ===
 {type:'dripper',name:'HARIO V60 NEO 01',brand:'HARIO',model:'VDN-01-B',shape:'錐形',material:'樹脂／塑膠'},
 {type:'dripper',name:'HARIO V60 NEO 02',brand:'HARIO',model:'VDN-02-B',shape:'錐形',material:'樹脂／塑膠'},
 {type:'dripper',name:'HARIO Suiren 睡蓮濾杯 02',brand:'HARIO',model:'VDSU-02',shape:'錐形',material:'樹脂／塑膠'},
 {type:'dripper',name:'HARIO V60 01',brand:'HARIO',model:'VD-01T',shape:'錐形',material:'樹脂／塑膠'},
 {type:'dripper',name:'HARIO V60 02',brand:'HARIO',model:'VD-02T',shape:'錐形',material:'樹脂／塑膠'},
 {type:'dripper',name:'HARIO V60 01 陶瓷',brand:'HARIO',model:'VDC-01',shape:'錐形',material:'陶瓷'},
 {type:'dripper',name:'HARIO V60 02 陶瓷',brand:'HARIO',model:'VDC-02',shape:'錐形',material:'陶瓷'},
 {type:'dripper',name:'HARIO V60 02 玻璃',brand:'HARIO',model:'VDG-02',shape:'錐形',material:'玻璃'},
 {type:'dripper',name:'HARIO Switch 02',brand:'HARIO',model:'SSD-200-B',shape:'浸泡／閥門式',material:'玻璃'},
 {type:'dripper',name:'HARIO Switch 03',brand:'HARIO',model:'SSD-360-B',shape:'浸泡／閥門式',material:'玻璃'},
 {type:'dripper',name:'HARIO Mugen 無限濾杯',brand:'HARIO',model:'VDMU-02',shape:'錐形',material:'樹脂／塑膠'},
 {type:'dripper',name:'HARIO Pegasus 雙孔濾杯',brand:'HARIO',model:'PED-02-T',shape:'梯形',material:'樹脂／塑膠'},
 {type:'dripper',name:'ORIGAMI S 摺紙濾杯',brand:'ORIGAMI',model:'S',shape:'錐形',material:'陶瓷'},
 {type:'dripper',name:'ORIGAMI M 摺紙濾杯',brand:'ORIGAMI',model:'M',shape:'錐形',material:'陶瓷'},
 {type:'dripper',name:'ORIGAMI Air S',brand:'ORIGAMI',model:'Air S',shape:'錐形',material:'樹脂／塑膠'},
 {type:'dripper',name:'ORIGAMI Air M',brand:'ORIGAMI',model:'Air M',shape:'錐形',material:'樹脂／塑膠'},
 {type:'dripper',name:'CAFEC Deep 27',brand:'CAFEC 三洋',model:'Deep 27',shape:'錐形',material:'樹脂／塑膠'},
 {type:'dripper',name:'CAFEC Flower 花瓣濾杯',brand:'CAFEC 三洋',model:'Flower Dripper',shape:'錐形',material:'樹脂／塑膠'},
 {type:'dripper',name:'KONO 名門濾杯 MDN-21',brand:'KONO 河野',model:'MDN-21',shape:'錐形',material:'樹脂／塑膠'},
 {type:'dripper',name:'Kalita Wave 155',brand:'Kalita',model:'Wave 155',shape:'平底',material:'金屬'},
 {type:'dripper',name:'Kalita Wave 185',brand:'Kalita',model:'Wave 185',shape:'平底',material:'金屬'},
 {type:'dripper',name:'Kalita 101 / 102 扇形濾杯',brand:'Kalita',model:'101 / 102',shape:'梯形',material:'陶瓷'},
 {type:'dripper',name:'OREA V4',brand:'OREA',model:'V4',shape:'平底',material:'樹脂／塑膠'},
 {type:'dripper',name:'OREA V3',brand:'OREA',model:'V3',shape:'平底',material:'樹脂／塑膠'},
 {type:'dripper',name:'Timemore B75 冰瞳平底',brand:'Timemore 泰摩',model:'B75',shape:'平底',material:'樹脂／塑膠'},
 {type:'dripper',name:'星芒濾杯 M1',brand:'星芒',model:'M1',shape:'錐形',material:'陶瓷'},
 {type:'dripper',name:'CT62 濾杯',brand:'CT62',model:'CT62',shape:'錐形',material:'陶瓷'},
 {type:'dripper',name:'Driver 黃金流速濾杯',brand:'Driver',model:'黃金流速',shape:'錐形',material:'玻璃'},
 {type:'dripper',name:'April Brewer',brand:'April',model:'Plastic',shape:'平底',material:'樹脂／塑膠'},
 {type:'dripper',name:'Fellow Stagg X / XF',brand:'Fellow',model:'Stagg X',shape:'平底',material:'金屬'},
 {type:'dripper',name:'Chemex 經典手沖壺',brand:'Chemex',model:'Classic 3-6 Cup',shape:'錐形',material:'玻璃'},
 {type:'dripper',name:'Clever 聰明濾杯',brand:'Mr. Clever',model:'L-500',shape:'浸泡／閥門式',material:'樹脂／塑膠'},
 {type:'dripper',name:'AeroPress 愛樂壓',brand:'AeroPress',model:'Standard',shape:'其他／不適用',material:'樹脂／塑膠'},
 {type:'dripper',name:'AeroPress Go / XL',brand:'AeroPress',model:'Go / XL',shape:'其他／不適用',material:'樹脂／塑膠'},
 {type:'dripper',name:'Melitta 梯形濾杯',brand:'Melitta',model:'102',shape:'梯形',material:'陶瓷'},
 {type:'dripper',name:'法蘭絨手沖濾布 (Nel Drip)',brand:'Nel Drip',model:'法蘭絨',shape:'錐形',material:'其他／未填'},
 {type:'dripper',name:'越南滴濾壺 Phin',brand:'Phin',model:'傳統越式',shape:'平底',material:'金屬'},
 // === 常見磨豆機 (30 款) ===
 {type:'grinder',name:'Timemore C5 Pro',brand:'Timemore 泰摩',model:'Chestnut C5 Pro',unit:'圈數與大格.小格（0–15，每圈48響）'},
 {type:'grinder',name:'Timemore C5 ESP Pro',brand:'Timemore 泰摩',model:'Chestnut C5 ESP Pro',unit:'格 (clicks)'},
 {type:'grinder',name:'Timemore C3 / C3 Pro',brand:'Timemore 泰摩',model:'Chestnut C3',unit:'格 (clicks)'},
 {type:'grinder',name:'Timemore C3S / C3 ESP',brand:'Timemore 泰摩',model:'Chestnut C3S',unit:'格 (clicks)'},
 {type:'grinder',name:'Timemore C2 / C2 Max',brand:'Timemore 泰摩',model:'Chestnut C2',unit:'格 (clicks)'},
 {type:'grinder',name:'Timemore S3',brand:'Timemore 泰摩',model:'Chestnut S3',unit:'刻度 (0–9)'},
 {type:'grinder',name:'Timemore Sculptor 064S / 078',brand:'Timemore 泰摩',model:'Sculptor',unit:'刻度 (0–16)'},
 {type:'grinder',name:'Comandante C40 MK4',brand:'Comandante',model:'C40 MK4',unit:'格 (clicks)'},
 {type:'grinder',name:'Comandante C40 Red Clix',brand:'Comandante',model:'C40 Red Clix',unit:'格 (Red Clix)'},
 {type:'grinder',name:'1Zpresso ZP6 Special',brand:'1Zpresso',model:'ZP6 Special',unit:'刻度 (號.小格)'},
 {type:'grinder',name:'1Zpresso K-Ultra',brand:'1Zpresso',model:'K-Ultra',unit:'刻度 (號.小格)'},
 {type:'grinder',name:'1Zpresso K-Max / K-Plus',brand:'1Zpresso',model:'K-Max',unit:'刻度 (號.小格)'},
 {type:'grinder',name:'1Zpresso X-Ultra',brand:'1Zpresso',model:'X-Ultra',unit:'圈.號.小格'},
 {type:'grinder',name:'1Zpresso X-Pro',brand:'1Zpresso',model:'X-Pro',unit:'圈.號.小格'},
 {type:'grinder',name:'1Zpresso Q Air / Q2',brand:'1Zpresso',model:'Q Air',unit:'圈.號.小格'},
 {type:'grinder',name:'1Zpresso J-Ultra / J-Max',brand:'1Zpresso',model:'J-Ultra',unit:'圈.號.小格'},
 {type:'grinder',name:'KINGrinder K6',brand:'KINGrinder',model:'K6',unit:'總響數 (clicks)'},
 {type:'grinder',name:'KINGrinder K4',brand:'KINGrinder',model:'K4',unit:'總響數 (clicks)'},
 {type:'grinder',name:'KINGrinder K2 / P2',brand:'KINGrinder',model:'K2 / P2',unit:'總響數 (clicks)'},
 {type:'grinder',name:'Fellow Ode Gen 2',brand:'Fellow',model:'Ode Gen 2',unit:'刻度 (1–11)'},
 {type:'grinder',name:'Fellow Ode Gen 1',brand:'Fellow',model:'Ode Gen 1',unit:'刻度 (1–11)'},
 {type:'grinder',name:'Fellow Opus',brand:'Fellow',model:'Opus',unit:'刻度 (1–11)'},
 {type:'grinder',name:'Baratza Encore ESP',brand:'Baratza',model:'Encore ESP',unit:'刻度 (1–40)'},
 {type:'grinder',name:'Baratza Encore',brand:'Baratza',model:'Encore',unit:'刻度 (1–40)'},
 {type:'grinder',name:'小飛馬 600N',brand:'楊家 Feima',model:'600N',unit:'刻度 (1–8)'},
 {type:'grinder',name:'小飛馬 610N 鬼齒',brand:'楊家 Feima',model:'610N',unit:'刻度 (1–8)'},
 {type:'grinder',name:'小飛鷹 CM-300AU',brand:'楊家 Feima',model:'CM-300AU',unit:'刻度 (1–8)'},
 {type:'grinder',name:'小富士 R-220 鬼齒',brand:'Fuji Royal',model:'R-220',unit:'刻度 (1–10)'},
 {type:'grinder',name:'DF54 / DF64 Gen 2',brand:'Turin / DF',model:'DF54 / DF64',unit:'刻度 (0–90)'},
 {type:'grinder',name:'Niche Zero',brand:'Niche',model:'Zero',unit:'刻度 (0–50)'}
];
const toolbar=E('div');toolbar.id='coffeeEquipmentManager';$('coffeeRecipePanel').querySelector('h2').after(toolbar);const manage=button(toolbar,'我的器材／新增器材','My equipment / Add equipment',()=>{presetSearch.value='';presetQuery='';form.hidden=true;renderDialog();dialog.showModal();});
const dialog=E('dialog');dialog.id='coffeeEquipmentDialog';dialog.setAttribute('data-equipment-ui','true');
const headRow=E('div');headRow.className='equip-head';const title=E('h2');labels.push([title,'我的器材','My equipment']);const closeTop=button(headRow,'關閉','Close',()=>dialog.close());headRow.prepend(title);
const typeTabs=E('div');typeTabs.className='equip-type-tabs';
const notice=E('div');notice.className='equip-notice';
const ownedSec=E('section');ownedSec.className='equip-section';const ownedHead=E('div');ownedHead.className='equip-sec-head';const ownedTitle=E('h3');const clearReviewBtn=button(ownedHead,'一鍵確認舊資料','Confirm all',()=>{const r=read();for(const item of ensure().items)if(item.review)item.review=false;const ok=save();sync(r);renderDialog();if(ok)msg(L('已清除全部待確認標記','Cleared all review tags'));});clearReviewBtn.hidden=true;ownedHead.prepend(ownedTitle);const list=E('div');list.className='equip-owned-list';ownedSec.append(ownedHead,list);
const presetPanel=E('section');presetPanel.id='coffeeEquipmentPresets';presetPanel.className='equip-presets';
const presetHead=E('div');presetHead.className='equip-preset-head';const presetTitle=E('h3');const presetSearch=E('input');presetSearch.type='search';presetSearch.className='equip-preset-search';presetSearch.placeholder=L('搜尋器材名稱、品牌或型號…','Search equipment...');presetSearch.setAttribute('aria-label',L('搜尋器材名稱、品牌或型號…','Search equipment...'));const presetBrands=E('div');presetBrands.className='equip-brand-pills';
presetHead.append(presetTitle,presetSearch,presetBrands);
const presetGrid=E('div');presetGrid.className='equip-preset-grid';
presetPanel.append(presetHead,presetGrid);
const customBar=E('div');customBar.className='equip-custom-bar';
const addCustomBtn=button(customBar,'＋ 找不到型號？手動新增自訂器材','＋ Not listed? Add custom gear',()=>{form.hidden=!form.hidden;if(!form.hidden)openForm(null,presetType,target);});
const form=E('form');form.className='equipment-edit';form.hidden=true;
dialog.append(headRow,typeTabs,notice,ownedSec,presetPanel,customBar,form);document.body.append(dialog);
let presetType='dripper',presetQuery='',presetBrand='all';
presetSearch.oninput=()=>{presetQuery=presetSearch.value.trim().toLowerCase();renderPresets();};
function syncGrinderCalibration(item){
 if(!item||item.type!=='grinder'||!item.primary)return;
 const api=typeof window!=='undefined'?window.CoffeeGrinderGuide:null;
 if(!api||typeof api.matchGrinderByName!=='function')return;
 const matched=api.matchGrinderByName([item.brand,item.model,item.name].filter(Boolean).join(' '));
 if(matched&&typeof api.setPreferredGrinderId==='function')api.setPreferredGrinderId(matched);
}
function togglePrimaryItem(item){
 const items=ensure().items;
 const next=!item.primary;
 for(const x of items)if(x.type===item.type)x.primary=false;
 item.primary=next;
 const r=read(),ok=save();sync(r);
 if(item.primary)syncGrinderCalibration(item);
 renderDialog();
 if(ok){
  if(item.primary&&item.type==='grinder'){
   const api=typeof window!=='undefined'?window.CoffeeGrinderGuide:null;
   const matched=api&&api.matchGrinderByName?api.matchGrinderByName([item.brand,item.model,item.name].filter(Boolean).join(' ')):null;
   msg(matched?L(`已設「${item.name}」為主力磨豆機，並同步全站刻度換算 ★`,`Set "${item.name}" as primary grinder & synced calibration ★`):L(`已設「${item.name}」為主力磨豆機 ★`,`Set "${item.name}" as primary grinder ★`));
  }else if(item.primary){
   msg(L(`已設「${item.name}」為主力濾杯 ★`,`Set "${item.name}" as primary dripper ★`));
  }else{
   msg(L(`已取消「${item.name}」的主力標記`,`Unstarred "${item.name}"`));
  }
 }
}
function togglePresetItem(p){
 const c=ensure();
 const existingIdx=c.items.findIndex(y=>y.type===p.type&&y.name.trim().toLowerCase()===p.name.toLowerCase());
 if(existingIdx>=0){
  const removed=c.items.splice(existingIdx,1)[0];
  const r=read(),ok=save();
  if(!ok){c.items.splice(existingIdx,0,removed);return;}
  sync(r);renderDialog();
  notice.textContent=L(`已從清單移除「${removed.name}」`,`Removed "${removed.name}"`);
  return;
 }
 if(c.items.length>=1000){notice.textContent=L('器材已達上限','Equipment limit reached');return;}
 const hasPrimary=c.items.some(y=>y.type===p.type&&y.primary);
 const item={id:id(),type:p.type,name:p.name,brand:p.brand,model:p.model,shape:p.type==='dripper'?p.shape:'',material:p.type==='dripper'?p.material:'',unit:p.type==='grinder'?p.unit:'',active:true,review:false,primary:!hasPrimary};
 c.items.push(item);
 const r=read(),ok=save();sync(r);
 if(item.primary)syncGrinderCalibration(item);
 if(!run&&target===p.type&&picker[target]){picker[target].value=item.id;picker[target].onchange();}
 renderDialog();
 notice.textContent=ok?L(`已勾選加入「${item.name}」`+(item.primary?'（已設為主力 ★）':''),`Added "${item.name}"`+(item.primary?' (set as primary ★)':'')):L('器材僅暫存於記憶體，請備份','Equipment is only in memory; export a JSON backup.');
}
function renderTypeTabs(){
 const items=ensure().items;
 const ownedD=items.filter(x=>x.type==='dripper').length;
 const ownedG=items.filter(x=>x.type==='grinder').length;
 typeTabs.replaceChildren();
 for(const [t,zh,enLbl] of [['dripper',`濾杯／器具 (${ownedD})`,`Drippers (${ownedD})`],['grinder',`磨豆機 (${ownedG})`,`Grinders (${ownedG})`]]){
  const tab=E('button',L(zh,enLbl));tab.type='button';tab.className='equip-tab-btn';tab.setAttribute('aria-pressed',String(presetType===t));
  tab.onclick=()=>{presetType=t;presetSearch.value='';presetQuery='';presetBrand='all';form.hidden=true;renderDialog();};
  typeTabs.append(tab);
 }
}
function renderPresets(){
 const items=ensure().items;
 const pool=COMMON_PRESETS.filter(x=>x.type===presetType);
 presetTitle.textContent=presetType==='dripper'?L(`快速勾選常見濾杯（共 ${pool.length} 款）`,`Quick-pick drippers (${pool.length})`):L(`快速勾選常見磨豆機（共 ${pool.length} 款）`,`Quick-pick grinders (${pool.length})`);
 presetSearch.setAttribute('aria-label',L('搜尋器材名稱、品牌或型號…','Search equipment...'));
 presetSearch.placeholder=presetType==='dripper'?L('搜尋器材名稱、品牌或型號…（如 V60、Switch、星芒）','Search equipment... (V60, Switch, OREA…)'):L('搜尋器材名稱、品牌或型號…（如 C5、1Z、小飛馬）','Search equipment... (C5, 1Zpresso, Ode…)');
 const brandCounts=new Map();
 for(const p of pool){const b=(p.brand||'其他').trim()||'其他';brandCounts.set(b,(brandCounts.get(b)||0)+1);}
 const majorBrands=[...brandCounts.entries()].filter(([,n])=>n>=2).sort((a,b)=>b[1]-a[1]).map(([b])=>b);
 const hasOther=pool.some(p=>!majorBrands.includes((p.brand||'其他').trim()||'其他'));
 if(presetBrand!=='all'&&presetBrand!=='__other__'&&!majorBrands.includes(presetBrand))presetBrand='all';
 presetBrands.replaceChildren();
 const brandChoices=[['all',L('全部','All'),pool.length],...majorBrands.map(b=>[b,b,brandCounts.get(b)]),...(hasOther?[['__other__',L('其他品牌','Other'),pool.filter(p=>!majorBrands.includes((p.brand||'其他').trim()||'其他')).length]]:[])];
 for(const [id,lbl,cnt] of brandChoices){
  const pill=E('button',`${lbl} (${cnt})`);pill.type='button';pill.className='equip-brand-pill';pill.setAttribute('aria-pressed',String(presetBrand===id));
  pill.onclick=()=>{presetBrand=id;renderPresets();};
  presetBrands.append(pill);
 }
 let filtered=pool;
 if(presetBrand==='__other__')filtered=filtered.filter(p=>!majorBrands.includes((p.brand||'其他').trim()||'其他'));
 else if(presetBrand!=='all')filtered=filtered.filter(p=>((p.brand||'其他').trim()||'其他')===presetBrand);
 if(presetQuery)filtered=filtered.filter(p=>[p.name,p.brand,p.model,p.shape,p.material].join(' ').toLowerCase().includes(presetQuery));
 presetGrid.replaceChildren();
 if(!filtered.length){
  const empty=E('p',L('找不到符合的常見型號，可點下方「手動新增自訂器材」。','No matching preset. Tap "Add custom gear" below.'));empty.className='hint';empty.style.margin='4px 0';presetGrid.append(empty);return;
 }
 const appendCard=p=>{
  const exists=items.some(y=>y.type===p.type&&y.name.trim().toLowerCase()===p.name.toLowerCase());
  const btn=E('button');btn.type='button';btn.className='equip-preset-btn';btn.setAttribute('aria-pressed',String(exists));
  const sub=p.type==='dripper'?fixed(p.shape,'shape')+' · '+fixed(p.material,'material'):p.unit;
  const top=E('strong',(exists?'✓ ':'＋ ')+p.name),bot=E('span',sub);
  btn.append(top,bot);
  btn.onclick=()=>togglePresetItem(p);
  presetGrid.append(btn);
 };
 if(presetBrand==='all'&&!presetQuery){
  const grouped=new Map();
  for(const b of majorBrands)grouped.set(b,[]);
  if(hasOther)grouped.set('__other__',[]);
  for(const p of filtered){
   const b=(p.brand||'其他').trim()||'其他';
   const key=majorBrands.includes(b)?b:'__other__';
   if(!grouped.has(key))grouped.set(key,[]);
   grouped.get(key).push(p);
  }
  for(const [k,list] of grouped){
   if(!list.length)continue;
   const h=E('div',k==='__other__'?L('其他品牌','Other brands'):k);
   h.className='equip-brand-group-title';
   presetGrid.append(h);
   for(const p of list)appendCard(p);
  }
 }else{
  for(const p of filtered)appendCard(p);
 }
}
const controls={};function input(k,a,b,type='text'){const x=E('input');x.type=type;x.id='equipment-form-'+k;x.maxLength=160;controls[k]=x;label(form,a,b,x);return x;}function select(k,a,b,values){const x=E('select');x.id='equipment-form-'+k;for(const [v,z,e] of values){const o=E('option',z);o.value=v;labels.push([o,z,e]);x.append(o);}controls[k]=x;return label(form,a,b,x);}
select('type','器材類別','Equipment category',[['dripper','濾杯／沖煮器材','Dripper / brewer'],['grinder','磨豆機','Grinder']]);input('name','名稱／暱稱','Name / nickname').required=true;input('brand','品牌（選填）','Brand (optional)');input('model','型號（選填）','Model (optional)');const shapeLabel=select('shape','類型','Shape',SH.map((x,i)=>[x,x,['Conical','Flat-bottom','Trapezoid','Immersion / valve','Other / N/A'][i]]));const materialLabel=select('material','材質','Material',MA.map((x,i)=>[x,x,['Resin / plastic','Ceramic','Glass','Metal','Other / unspecified'][i]]));const unitLabel=input('unit','刻度單位（例如格、點；選填）','Setting unit, e.g. clicks (optional)').parentElement;const zeroOffsetLabel=input('zeroOffset','歸零／紅點偏移備註（例如 ZP6 紅點在 0.2；選填）','Zero-point / red-dot offset note (optional)').parentElement;
function typeUI(){shapeLabel.hidden=materialLabel.hidden=controls.type.value!=='dripper';unitLabel.hidden=zeroOffsetLabel.hidden=controls.type.value!=='grinder';}controls.type.onchange=typeUI;
const submit=E('button');submit.type='submit';buttons.push([submit,'儲存器材','Save equipment']);form.append(submit);
function confirmLocal(text,action,host=null){dialog.querySelectorAll('.equipment-confirm').forEach(el=>el.remove());notice.replaceChildren();if(host){const wrap=E('div');wrap.className='equipment-confirm';wrap.append(E('p',text));button(wrap,'確定','Confirm',()=>{wrap.remove();action();});button(wrap,'取消','Cancel',()=>wrap.remove());host.append(wrap);localize(false);return;}notice.append(E('p',text));button(notice,'確定','Confirm',()=>{notice.replaceChildren();action();});button(notice,'取消','Cancel',()=>notice.replaceChildren());localize(false);}
function renderList(){
 const items=ensure().items.filter(x=>x.type===presetType).sort((a,b)=>Number(!!b.primary)-Number(!!a.primary));
 clearReviewBtn.hidden=!items.some(x=>x.review);
 ownedTitle.textContent=presetType==='dripper'?L('已擁有的濾杯（點 ★ 設為主力）','Your drippers (tap ★ for primary)'):L('已擁有的磨豆機（點 ★ 設為主力並連動刻度）','Your grinders (tap ★ for primary & calibration)');
 list.replaceChildren();
 if(!items.length){
  const empty=E('p',presetType==='dripper'?L('尚未加入濾杯，點下方常見型號即可一鍵勾選！','No drippers yet. Tap any common model below to add!'):L('尚未加入磨豆機，點下方常見型號即可一鍵勾選！','No grinders yet. Tap any common model below to add!'));
  empty.className='hint equip-empty';list.append(empty);return;
 }
 for(const x of items){
  const box=E('div');box.className='equip-owned-row'+(x.primary?' is-primary':'');
  const info=E('div');info.className='equip-owned-info';
  const name=E('strong',(x.primary?'★ ':'')+x.name),description=E('span',(x.type==='dripper'?fixed(x.shape,'shape')+' · '+fixed(x.material,'material'):[x.brand,x.model,x.unit,x.zeroOffset?L('歸零：','Zero: ')+x.zeroOffset:''].filter(Boolean).join(' · '))+(x.review?L('（舊資料）',' (legacy)'):''));
  name.setAttribute('data-coffee-user-text','true');description.setAttribute('data-coffee-user-text','true');
  info.append(name,description);
  const acts=E('div');acts.className='equip-owned-acts';
  const starBtn=E('button',x.primary?L('★ 主力','★ Primary'):L('☆ 主力','☆ Set primary'));starBtn.type='button';starBtn.className='equip-star-btn';starBtn.setAttribute('aria-pressed',String(!!x.primary));starBtn.onclick=()=>togglePrimaryItem(x);
  const editBtn=E('button',L('編輯','Edit'));editBtn.type='button';editBtn.onclick=()=>openForm(x);
  const delBtn=E('button',L('移除','Remove'));delBtn.type='button';delBtn.className='cv-icon-danger';delBtn.onclick=()=>confirmLocal(L('移除此器材？過去的配方與沖煮紀錄不受影響。','Remove this equipment? Past recipes and brew entries are unchanged.'),()=>{const curItems=ensure().items,idx=curItems.indexOf(x);if(idx<0)return;curItems.splice(idx,1);const r=read(),ok=save();if(!ok){curItems.splice(idx,0,x);msg(L('未能移除器材，原資料保留；請先備份並檢查儲存狀態。','Could not remove equipment; original data kept.'));return;}sync(r);renderDialog();msg(L('已移除器材','Equipment removed'));},box);
  acts.append(starBtn,editBtn,delBtn);
  box.append(info,acts);
  list.append(box);
 }
}
function renderDialog(){renderTypeTabs();renderList();renderPresets();localize(false);}
function openForm(x=null,type='dripper',pick=null){if(run&&pick){msg(L('請先重設計時','Reset the timer first'));return;}target=pick;editingId=x?x.id:null;presetType=(x?x.type:type)==='grinder'?'grinder':'dripper';for(const k of Object.keys(controls))controls[k].value=x?(x[k]??''):(k==='type'?presetType:k==='shape'?SH[0]:k==='material'?MA[0]:'');controls.type.disabled=!!x;typeUI();form.hidden=false;notice.replaceChildren();renderDialog();if(!dialog.open)dialog.showModal();form.scrollIntoView({behavior:'smooth',block:'nearest'});controls.name.focus();}
form.onsubmit=event=>{event.preventDefault();if(!form.reportValidity())return;const c=ensure(),previous=c.items.find(x=>x.id===editingId),x={id:previous?previous.id:id(),active:previous?previous.active:true,review:false,primary:previous?!!previous.primary:!c.items.some(y=>y.type===controls.type.value&&y.primary)};for(const k of Object.keys(controls))x[k]=controls[k].value.trim();if(x.type==='grinder'){x.shape='';x.material='';if(!x.zeroOffset)delete x.zeroOffset;}else{x.unit='';delete x.zeroOffset;}if(!itemOK(x)||!x.name.trim()){msg(L('請確認器材資料','Check equipment data'));return;}if(c.items.some(y=>y.id!==x.id&&y.type===x.type&&y.name.trim().toLowerCase()===x.name.toLowerCase())){msg(L('同類器材名稱已存在，請使用不同暱稱。','That name already exists in this category. Use a different nickname.'));return;}if(!previous&&c.items.length>=1000){msg(L('器材已達上限','Equipment limit reached'));return;}const r=read();if(previous)c.items[c.items.indexOf(previous)]=x;else c.items.push(x);const ok=save();sync(r);if(x.primary)syncGrinderCalibration(x);if(!run&&target){picker[target].value=x.id;picker[target].onchange();}form.hidden=true;renderDialog();notice.textContent=ok?L('器材已儲存','Equipment saved'):L('器材僅暫存於記憶體，請匯出JSON備份。','Equipment is only in memory; export a JSON backup.');};
function localize(refresh=true){for(const group of [labels,buttons])for(let i=group.length-1;i>=0;i--)if(!group[i][0].isConnected)group.splice(i,1);for(const [x,a,b]of [...labels,...buttons])x.textContent=L(a,b);presetSearch.setAttribute('aria-label',L('搜尋器材名稱、品牌或型號…','Search equipment...'));if(!dialog.open)presetSearch.placeholder=L('搜尋器材名稱、品牌或型號…','Search equipment...');syncDescription();if(refresh&&dialog.open){renderTypeTabs();renderList();renderPresets();}}
let lastLanguage=document.documentElement.lang;const languageObserver=new MutationObserver(()=>{const next=document.documentElement.lang;if(next!==lastLanguage){lastLanguage=next;const r=read();options('dripper',r);options('grinder',r);localize();}});languageObserver.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
const style=E('style');style.textContent='.equipment-line{display:flex;gap:8px}.equipment-field{min-width:0}#coffeeEquipmentDialog{width:min(760px,calc(100vw - 24px));max-height:88vh;overflow:auto}#coffeeEquipmentDialog input,#coffeeEquipmentDialog select{width:100%}.equip-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding-bottom:10px;border-bottom:1px solid var(--rule,rgba(245,222,195,.16));margin-bottom:12px}.equip-head h2{margin:0!important}.equip-head button{margin:0!important;min-height:36px!important;padding:4px 12px!important;font-size:13px!important}.equip-type-tabs{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:12px}.equip-tab-btn{margin:0!important;min-height:42px!important;font-size:14px!important;font-weight:600!important;background:var(--surface,transparent)!important;border:1px solid var(--rule-strong,rgba(245,222,195,.22))!important;color:var(--ink-2,#b5a899)!important}.equip-tab-btn[aria-pressed="true"]{background:var(--ink,#f5efe6)!important;color:var(--bg,#111)!important;border-color:var(--ink,#f5efe6)!important}.equip-notice{font-size:13px;color:var(--accent,#d98a4e);margin-bottom:8px;min-height:0}.equip-section{margin-bottom:14px}.equip-sec-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}.equip-sec-head h3,.equip-preset-head h3{margin:0!important;font-size:14px!important;color:var(--ink-2,#b5a899)!important}.equip-owned-list{display:grid;gap:8px}.equip-owned-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 12px;padding:10px 12px;border-radius:6px;background:var(--bg,#161311);border:1px solid var(--rule,rgba(245,222,195,.16))}.equip-owned-row.is-primary{border-color:var(--accent-border,rgba(217,138,78,.5));background:var(--accent-soft,rgba(217,138,78,.1))}.equip-owned-info{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1 1 180px}.equip-owned-info strong{font-size:14px;color:var(--ink,#f5efe6)}.equip-owned-info span{font-size:12px;color:var(--ink-2,#b5a899)}.equip-owned-acts{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.equip-owned-acts button{margin:0!important;min-height:34px!important;padding:4px 10px!important;font-size:12px!important}.equip-star-btn[aria-pressed="true"]{background:var(--accent,#d98a4e)!important;border-color:var(--accent,#d98a4e)!important;color:var(--accent-ink,#111)!important;font-weight:700!important}.equip-empty{margin:4px 0!important;font-size:13px!important}.equip-presets{margin:10px 0 12px;padding:12px;border-radius:6px;border:1px solid var(--rule,rgba(245,222,195,.16));background:var(--surface,rgba(245,222,195,.04))}.equip-preset-head{display:flex;flex-direction:column;gap:8px;margin-bottom:10px}.equip-brand-pills{display:flex;flex-wrap:wrap;gap:6px}.equip-brand-pill{margin:0!important;min-height:30px!important;padding:3px 10px!important;font-size:12px!important;border-radius:999px!important;background:var(--bg,#161311)!important;border:1px solid var(--rule-strong,rgba(245,222,195,.2))!important;color:var(--ink-2,#b5a899)!important}.equip-brand-pill[aria-pressed="true"]{background:var(--accent-soft,rgba(217,138,78,.14))!important;border-color:var(--accent,#d98a4e)!important;color:var(--accent,#d98a4e)!important;font-weight:600!important}.equip-brand-group-title{grid-column:1/-1;font-size:12px;font-weight:600;letter-spacing:.06em;color:var(--ink-2,#b5a899);padding:8px 2px 2px;border-bottom:1px solid var(--rule,rgba(245,222,195,.12))}.equip-brand-group-title:first-child{padding-top:0}.equip-preset-search{min-height:38px!important;font-size:13.5px!important}.equip-preset-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px;max-height:320px;overflow:auto;padding-right:2px}.equip-preset-btn{display:flex;flex-direction:column;align-items:flex-start;text-align:left;gap:2px;margin:0!important;padding:8px 10px!important;min-height:48px!important;border-radius:6px!important;background:var(--bg,#161311)!important;border:1px solid var(--rule-strong,rgba(245,222,195,.18))!important;transition:transform 140ms cubic-bezier(0.23,1,0.32,1),border-color 150ms ease,background-color 150ms ease}.equip-preset-btn strong{font-size:13px;color:var(--ink,#f5efe6)}.equip-preset-btn span{font-size:11px;color:var(--ink-2,#b5a899)}.equip-preset-btn[aria-pressed="true"]{border-color:var(--accent,#d98a4e)!important;background:var(--accent-soft,rgba(217,138,78,.14))!important}.equip-preset-btn[aria-pressed="true"] strong{color:var(--accent,#d98a4e)}.equip-custom-bar{margin:8px 0}.equip-custom-bar button{width:100%;margin:0!important}.equipment-edit{display:grid;gap:12px;margin:14px 0 6px;padding:12px;border-radius:6px;border:1px solid var(--rule-strong,rgba(245,222,195,.2));background:var(--surface,transparent)}#coffeeEquipmentManager{margin:12px 0}.equipment-confirm{flex:1 0 100%;margin-top:8px;padding:10px 12px;border-radius:6px;border:1px solid var(--accent-border,rgba(226,168,99,.38));background:var(--accent-soft,rgba(226,168,99,.08))}.equipment-confirm p{margin:0 0 8px;font-size:13.5px}';document.head.append(style);
const r=db.recipes.find(x=>x.id===selected)||db.recipes[0];sync(r);localize(false);
if(typeof window!=='undefined'){if(typeof window.addEventListener==='function'){window.addEventListener('coffee-grinder-change',()=>syncDescription());window.addEventListener('coffee-storage-hydrated',()=>{bound=null;ensure();sync(read());});}window.CoffeeEquipment={openManager:()=>manage.click(),openPresets:(type='dripper')=>{presetType=type==='grinder'?'grinder':'dripper';presetSearch.value='';presetQuery='';form.hidden=true;renderDialog();if(!dialog.open)dialog.showModal();},selectGrinder:(g)=>{if(!g||typeof g!=='object')return;const items=ensure().items;const gApi=window.CoffeeGrinderGuide;const matched=items.find(x=>x&&x.type==='grinder'&&((g.eqId&&x.id===g.eqId)||(g.name&&x.name===g.name)||(gApi&&g.id&&gApi.matchGrinderByName([x.brand,x.model,x.name].filter(Boolean).join(' '))===g.id)));const nextItem=matched?copy(matched):{id:'',type:'grinder',name:String(g.name||'').slice(0,160),brand:String(g.brand||'').slice(0,160),model:String(g.shortName||g.model||'').slice(0,160),shape:'',material:'',unit:String(g.unitZh||g.unit||'').slice(0,160),active:true,review:false};choice.grinder=nextItem;const curGrind=$('grind')?$('grind').value:'';const r=read();options('grinder',r);if($('grind'))$('grind').value=curGrind;syncDescription();stats();render();}};}
})();