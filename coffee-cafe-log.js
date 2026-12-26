(function(){
'use strict';

const STYLES=['手沖','冰手沖','美式','拿鐵','單品濃縮','特調','其他'];
const STYLE_EN={'手沖':'Pour-over','冰手沖':'Iced pour-over','美式':'Americano','拿鐵':'Latte','單品濃縮':'Espresso','特調':'Signature','其他':'Other'};

function validateCafeEntry(entry){
 if(!entry||typeof entry!=='object')return false;
 if(typeof entry.shop!=='string'||!entry.shop.trim()||entry.shop.length>200)return false;
 if(typeof entry.drink!=='string'||!entry.drink.trim()||entry.drink.length>200)return false;
 if(entry.price!==null&&entry.price!==undefined&&(!Number.isFinite(Number(entry.price))||Number(entry.price)<0||Number(entry.price)>100000))return false;
 const r=Number(entry.rating);
 if(!Number.isFinite(r)||r<1||r>5)return false;
 return true;
}

function summarizeCafeLogs(list){
 const items=Array.isArray(list)?list.filter(validateCafeEntry):[];
 let totalSpend=0,ratingSum=0;
 for(const x of items){
  if(Number.isFinite(Number(x.price))&&Number(x.price)>0)totalSpend+=Number(x.price);
  ratingSum+=Number(x.rating);
 }
 return{
  count:items.length,
  totalSpend:Math.round(totalSpend),
  avgRating:items.length?Math.round((ratingSum/items.length)*10)/10:0
 };
}

if(typeof module!=='undefined'&&module.exports)module.exports={STYLES,validateCafeEntry,summarizeCafeLogs};
if(typeof document==='undefined'||window.CoffeeCafeLog)return;

const $=id=>document.getElementById(id);
const L=(a,b)=>document.documentElement.lang==='en'?b:a;
const E=(t,txt)=>{const x=document.createElement(t);if(txt!==undefined)x.textContent=txt;return x;};
const own=x=>{x.setAttribute('data-coffee-user-text','true');return x;};
const uid=()=>'cafe_'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);

function ensureList(){
 if(typeof db==='undefined'||!db)return [];
 if(!Array.isArray(db.cafeLogs))db.cafeLogs=[];
 return db.cafeLogs;
}

function toLocalDT(iso){
 const d=iso?new Date(iso):new Date();
 const dt=Number.isFinite(d.getTime())?d:new Date();
 const p=n=>String(n).padStart(2,'0');
 return `${dt.getFullYear()}-${p(dt.getMonth()+1)}-${p(dt.getDate())}T${p(dt.getHours())}:${p(dt.getMinutes())}`;
}

let dlg=null;
function ensureDialog(){
 if(dlg)return dlg;
 dlg=own(E('dialog'));
 dlg.id='cvCafeLogDialog';
 dlg.className='workspace-dialog cv-cafe-dialog';
 dlg.onclick=e=>{if(e.target===dlg)dlg.close();};
 document.body.append(dlg);
 return dlg;
}

function openDialog(editing=null){
 const d=ensureDialog();
 d.replaceChildren();

 const head=E('div');head.className='cv-quick-head';
 const h3=E('h3',L('咖啡廳外喝紀錄','Café Log'));
 const close=E('button',L('關閉','Close'));close.type='button';close.onclick=()=>d.close();
 head.append(h3,close);

 // Summary bar
 const sum=summarizeCafeLogs(ensureList());
 const sumBar=E('div');sumBar.className='cv-cafe-sum';
 sumBar.textContent=sum.count
  ?L(`共 ${sum.count} 杯 · 累計 NT$ ${sum.totalSpend} · 平均 ${sum.avgRating} / 5`,`${sum.count} cups · Total $${sum.totalSpend} · Avg ${sum.avgRating}/5`)
  :L('記下在咖啡廳喝到的好豆子、店名與價格，不用綁定手沖配方。','Log café cups with shop name, price, and tasting notes—no brew recipe required.');

 // Quick add / edit form
 const formWrap=E('details');formWrap.className='cv-cafe-form-wrap';formWrap.open=!!editing||ensureList().length===0;
 const formSum=E('summary',editing?L('編輯這筆外喝紀錄','Edit café entry'):L('＋ 記一杯外喝','＋ Log a café cup'));
 const form=E('form');form.className='cv-cafe-form';
 const grid=E('div');grid.className='fields';

 const mkField=(parent,zh,enLbl,val,type='text')=>{
  const lbl=E('label');lbl.append(E('span',L(zh,enLbl)));
  const inp=E(Array.isArray(type)?'select':type==='textarea'?'textarea':'input');
  if(Array.isArray(type)){
   for(const v of type){
    const o=E('option',document.documentElement.lang==='en'?(STYLE_EN[v]||v):v);
    o.value=v;inp.append(o);
   }
  }else if(type==='textarea'){
   inp.rows=2;inp.maxLength=2000;
  }else{
   inp.type=type;inp.maxLength=200;
  }
  inp.value=val??'';
  lbl.append(inp);
  parent.append(lbl);
  return inp;
 };

 const shop=mkField(grid,'店名 *','Shop *',editing?editing.shop:'');shop.required=true;shop.placeholder=L('例如 Simple Kaffa','e.g. Simple Kaffa');
 const drink=mkField(grid,'豆名／品項 *','Bean / Drink *',editing?editing.drink:'');drink.required=true;drink.placeholder=L('例如 耶加雪菲 手沖','e.g. Yirgacheffe Pour-over');
 const style=mkField(grid,'類型','Style',editing?editing.style:'手沖',STYLES);
 const price=mkField(grid,'價格（元）','Price',editing&&editing.price!=null?String(editing.price):'','number');price.min='0';price.max='100000';price.step='1';price.placeholder=L('例如 180','e.g. 180');
 const roaster=mkField(grid,'烘豆／產地（選填）','Roaster / Origin (optional)',editing?editing.roaster:'');
 const visitDate=mkField(grid,'時間','Date & time',toLocalDT(editing?editing.date:null),'datetime-local');

 // Optional café tasting card photo scan
 const cardScanRow=E('div');cardScanRow.style.cssText='display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;';
 const cardFile=E('input');cardFile.type='file';cardFile.accept='image/*';cardFile.hidden=true;
 const cardScanBtn=E('button',L('📷 拍咖啡小卡／菜單填表','📷 Scan café card'));cardScanBtn.type='button';cardScanBtn.className='cv-chip';
 const cardScanStatus=E('span');cardScanStatus.className='hint';cardScanStatus.style.fontSize='12px';
 cardScanBtn.onclick=()=>{
  const sc=window.CoffeeBeanScanner;
  if(!sc||typeof sc.scanCafeCard!=='function'){cardScanStatus.textContent=L('辨識模組載入中…','Scanner loading…');return;}
  if(typeof sc.isSignedIn==='function'&&!sc.isSignedIn()){cardScanStatus.textContent=L('請先登入 Google 帳號以使用拍照辨識','Sign in with Google to scan');return;}
  cardFile.click();
 };
 cardFile.onchange=async()=>{
  const f=cardFile.files&&cardFile.files[0];if(!f)return;
  cardScanBtn.disabled=true;cardScanStatus.textContent=L('辨識小卡中…','Reading card…');
  try{
   const res=await window.CoffeeBeanScanner.scanCafeCard(f,{lang:document.documentElement.lang});
   const d=res&&res.cafeData?res.cafeData:{};
   if(d.shop&&!shop.value.trim())shop.value=d.shop;
   if(d.drink)drink.value=d.drink;
   if(d.roaster)roaster.value=d.roaster;
   if(d.price)price.value=String(Math.round(d.price));
   if(d.notes)notes.value=d.notes;
   cardScanStatus.textContent=L('✓ 已填入小卡資訊，請核對後儲存','✓ Filled from card; review & save');
  }catch(err){
   const info=window.CoffeeBeanScannerUtils&&typeof window.CoffeeBeanScannerUtils.classifyScanError==='function'
    ?window.CoffeeBeanScannerUtils.classifyScanError(err):null;
   cardScanStatus.textContent=info&&info.code!=='UNKNOWN'
    ?L(info.zh,info.en)
    :L('無法辨識小卡，請手動輸入','Could not read card; please enter manually');
  }finally{
   cardScanBtn.disabled=false;cardFile.value='';
  }
 };
 cardScanRow.append(cardScanBtn,cardFile,cardScanStatus);
 form.append(cardScanRow,grid);

 // Rating stars
 let ratingVal=editing?Number(editing.rating)||4:4;
 const starWrap=E('div');starWrap.className='cv-tasting-block';
 const starLbl=E('span',L('喜歡程度','Enjoyment'));starLbl.className='cv-tasting-label';
 const starRow=E('div');starRow.className='cv-stars-row';
 const starBtns=[];
 const syncStars=()=>starBtns.forEach(b=>b.classList.toggle('is-on',Number(b.dataset.v)<=ratingVal));
 for(let n=1;n<=5;n++){
  const b=E('button','★');b.type='button';b.className='cv-star-btn';b.dataset.v=String(n);
  b.onclick=()=>{ratingVal=n;syncStars();};
  starBtns.push(b);starRow.append(b);
 }
 syncStars();
 starWrap.append(starLbl,starRow);
 form.append(starWrap);

 const notes=mkField(form,'風味筆記（選填）','Tasting notes (optional)',editing?editing.notes:'','textarea');
 const quickFlavors=[
  ['花香','Floral'],['柑橘','Citrus'],['莓果','Berry'],['白桃','White peach'],
  ['焦糖','Caramel'],['可可','Cocoa'],['堅果','Nutty'],['茶感','Tea-like'],
  ['乾淨','Clean'],['甜感高','Sweet'],['厚實','Full body']
 ];
 const chipRow=E('div');chipRow.style.cssText='display:flex;flex-wrap:wrap;gap:5px;margin:-4px 0 8px;';
 quickFlavors.forEach(([zh,enLbl])=>{
  const tok=L(zh,enLbl);
  const cb=E('button','+ '+tok);cb.type='button';cb.className='cv-chip';
  cb.style.cssText='margin:0;min-height:28px;padding:2px 8px;font-size:12px;';
  cb.onclick=()=>{
   const cur=notes.value.trim();
   const sep=document.documentElement.lang==='en'?', ':'、';
   if(!cur.includes(tok))notes.value=cur?`${cur}${sep}${tok}`:tok;
  };
  chipRow.append(cb);
 });
 notes.closest('label').after(chipRow);

 const btnRow=E('div');btnRow.className='cv-cafe-form-btns';
 const saveBtn=E('button',editing?L('儲存修改','Save changes'):L('新增紀錄','Add entry'));
 saveBtn.type='submit';saveBtn.className='cv-diag-btn-primary';
 btnRow.append(saveBtn);
 if(editing){
  const cancelEdit=E('button',L('取消編輯','Cancel edit'));cancelEdit.type='button';cancelEdit.className='cv-diag-btn-sec';
  cancelEdit.onclick=()=>openDialog(null);
  btnRow.append(cancelEdit);
 }
 form.append(btnRow);

 form.onsubmit=e=>{
  e.preventDefault();
  if(!form.reportValidity())return;
  const priceRaw=price.value.trim();
  const parsedMs=Date.parse(visitDate.value);
  const entry={
   id:editing?editing.id:uid(),
   shop:shop.value.trim(),
   drink:drink.value.trim(),
   style:style.value,
   price:priceRaw===''?null:Number(priceRaw),
   roaster:roaster.value.trim(),
   rating:ratingVal,
   notes:notes.value.trim(),
   date:Number.isFinite(parsedMs)?new Date(parsedMs).toISOString():new Date().toISOString()
  };
  if(!validateCafeEntry(entry)){
   if(typeof msg==='function')msg(L('請確認店名、品項與價格','Check shop, drink, and price'));
   return;
  }
  const list=ensureList();
  if(editing){
   const idx=list.findIndex(x=>x.id===editing.id);
   if(idx>=0)list[idx]=entry;
  }else{
   list.unshift(entry);
  }
  if(typeof save==='function')save();
  if(typeof msg==='function')msg(editing?L('已更新外喝紀錄','Café entry updated'):L('已記下這杯外喝！','Café cup logged!'));
  openDialog(null);
 };
 formWrap.append(formSum,form);

 // Existing list with All / By Shop view switcher
 const listWrap=E('div');listWrap.className='cv-cafe-list';
 let viewMode='list';
 const modeBar=E('div');modeBar.style.cssText='display:flex;gap:6px;margin:8px 0;';
 const mkModeBtn=(m,zh,enLbl)=>{
  const bt=E('button',L(zh,enLbl));bt.type='button';
  bt.style.cssText='flex:1;margin:0;min-height:36px;font-size:13px;';
  bt.setAttribute('aria-pressed',String(viewMode===m));
  bt.onclick=()=>{viewMode=m;Array.from(modeBar.children).forEach((b,idx)=>b.setAttribute('aria-pressed',String((idx===0?'list':'shops')===viewMode)));renderCards();};
  return bt;
 };
 modeBar.append(mkModeBtn('list','全部紀錄','All entries'),mkModeBtn('shops','依店家檔案','By shop'));
 const search=E('input');search.type='search';search.className='cv-cafe-search';search.placeholder=L('搜尋店名、品項或風味…','Search shop, drink, or notes…');
 const cards=E('div');cards.className='cv-cafe-cards';

 const addToBeanCatalog=item=>{
  if(typeof db==='undefined'||!db)return;
  if(!db.beanCatalog||!Array.isArray(db.beanCatalog.items))db.beanCatalog={version:1,items:[]};
  const name=String(item.drink||'').trim();
  if(!name)return;
  if(db.beanCatalog.items.some(b=>b&&b.bean===name&&b.active)){
   if(typeof msg==='function')msg(L(`「${name}」已在喝中豆庫裡囉！`,`"${name}" is already in your active beans.`));
   return;
  }
  const nb={
   id:'bean_cafe_'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),
   active:true,
   bean:name,
   roaster:String(item.roaster||item.shop||'').trim(),
   origin:'',process:'',roast:'未填',roastDate:'',openDate:'',
   beanFlavor:String(item.notes||'').trim()
  };
  db.beanCatalog.items.push(nb);
  if(typeof save==='function')save();
  if(typeof msg==='function')msg(L(`已將「${name}」轉入自宅豆庫！`,`Added "${name}" to your home bean catalog!`));
  renderCards();
 };

 const findHomeComparison=item=>{
  if(typeof db==='undefined'||!db||!Array.isArray(db.cups))return null;
  const key=String(item.drink||'').trim().toLowerCase();
  if(key.length<2)return null;
  const match=db.cups.find(c=>c&&!c.incomplete&&c.recipe&&c.recipe.bean&&(c.recipe.bean.toLowerCase().includes(key)||key.includes(c.recipe.bean.toLowerCase())));
  return match||null;
 };

 const renderCards=()=>{
  const q=search.value.trim().toLowerCase();
  const items=[...ensureList()].sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).filter(x=>{
   if(!q)return true;
   return `${x.shop} ${x.drink} ${x.roaster||''} ${x.notes||''} ${x.style||''}`.toLowerCase().includes(q);
  });
  cards.replaceChildren();
  if(!items.length){
   const empty=E('p',q?L('找不到符合的外喝紀錄。','No matching café entries.'):L('還沒有外喝紀錄，快記下第一杯吧！','No café entries yet.'));
   empty.className='hint';cards.append(empty);return;
  }
  if(viewMode==='shops'){
   const byShop=new Map();
   for(const it of items){
    const sk=String(it.shop||'').trim();
    if(!byShop.has(sk))byShop.set(sk,[]);
    byShop.get(sk).push(it);
   }
   const shopArr=[...byShop.entries()].sort((a,b)=>b[1].length-a[1].length);
   for(const [shopName,list] of shopArr){
    const sSum=summarizeCafeLogs(list);
    const box=E('article');box.className='cv-cafe-card';
    const top=E('div');top.className='cv-cafe-card-top';
    top.append(E('strong',shopName),Object.assign(E('span',`★ ${sSum.avgRating}`),{className:'cv-cafe-stars'}));
    const meta=E('div',L(`造訪 ${sSum.count} 次 · 累計消費 NT$ ${sSum.totalSpend}`,`${sSum.count} visits · Total $${sSum.totalSpend}`));
    meta.className='cv-cafe-card-meta';
    const picks=E('p',L('點過品項：','Drinks: ')+list.slice(0,5).map(x=>`${x.drink} (${x.rating}★)`).join(' · '));
    picks.className='cv-cafe-card-notes';
    box.append(top,meta,picks);
    cards.append(box);
   }
   return;
  }
  for(const item of items){
   const card=E('article');card.className='cv-cafe-card';
   const top=E('div');top.className='cv-cafe-card-top';
   const title=E('strong',`${item.shop} · ${item.drink}`);
   const stars=E('span','★'.repeat(Math.round(Number(item.rating)||0)));stars.className='cv-cafe-stars';
   top.append(title,stars);
   const meta=E('div');meta.className='cv-cafe-card-meta';
   const dateStr=Number.isFinite(Date.parse(item.date))?new Date(item.date).toLocaleDateString(document.documentElement.lang==='en'?'en-US':'zh-TW'):'';
   const stLbl=document.documentElement.lang==='en'?(STYLE_EN[item.style]||item.style):item.style;
   meta.textContent=[dateStr,stLbl,item.price!=null?`NT$ ${item.price}`:'',item.roaster].filter(Boolean).join(' · ');
   card.append(top,meta);
   if(item.notes){
    const np=E('p',item.notes);np.className='cv-cafe-card-notes';card.append(np);
   }
   const homeCup=findHomeComparison(item);
   if(homeCup){
    const cmp=E('div',L(`店裡喝 (${item.rating}★) vs 自己沖 (${homeCup.rating||'—'}★ · ${homeCup.recipe.temp}°C)：${homeCup.taste||'尚無自宅筆記'}`,`Café (${item.rating}★) vs Home (${homeCup.rating||'—'}★ · ${homeCup.recipe.temp}°C): ${homeCup.taste||'No home notes'}`));
    cmp.style.cssText='font-size:12px;padding:6px 8px;border-radius:6px;margin:4px 0 6px;border:1px solid var(--accent-border,rgba(226,168,99,.4));background:var(--accent-soft,rgba(226,168,99,.1));';
    card.append(cmp);
   }
   const acts=E('div');acts.className='cv-cafe-card-acts';
   const toBeanB=E('button',L('＋ 轉入豆庫','＋ Add to beans'));toBeanB.type='button';toBeanB.onclick=()=>addToBeanCatalog(item);
   const editB=E('button',L('編輯','Edit'));editB.type='button';editB.onclick=()=>openDialog(item);
   const delB=E('button',L('刪除','Delete'));delB.type='button';delB.className='cv-icon-danger';
   delB.onclick=()=>{
    const doDelete=()=>{
     const arr=ensureList();
     const idx=arr.findIndex(x=>x.id===item.id);
     if(idx<0)return;
     arr.splice(idx,1);
     if(typeof save==='function')save();
     if(typeof msg==='function')msg(L('已刪除此筆跑店紀錄','Café log deleted'));
     openDialog(null);
    };
    if(typeof ask==='function')ask(L(`刪除「${item.shop} · ${item.drink}」這筆跑店紀錄？`,`Delete café log "${item.shop} · ${item.drink}"?`),doDelete);
    else doDelete();
   };
   acts.append(toBeanB,editB,delB);
   card.append(acts);
   cards.append(card);
  }
 };
 search.oninput=renderCards;
 renderCards();

 if(ensureList().length)listWrap.append(modeBar,search);
 listWrap.append(cards);

 d.append(head,sumBar,formWrap,listWrap);
 if(!d.open)d.showModal();
}

window.CoffeeCafeLog={STYLES,validateCafeEntry,summarizeCafeLogs,openDialog};
})();
