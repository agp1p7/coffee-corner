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
 form.append(grid);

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

 // Existing list
 const listWrap=E('div');listWrap.className='cv-cafe-list';
 const search=E('input');search.type='search';search.className='cv-cafe-search';search.placeholder=L('搜尋店名、品項或風味…','Search shop, drink, or notes…');
 const cards=E('div');cards.className='cv-cafe-cards';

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
   const acts=E('div');acts.className='cv-cafe-card-acts';
   const editB=E('button',L('編輯','Edit'));editB.type='button';editB.onclick=()=>openDialog(item);
   const delB=E('button',L('刪除','Delete'));delB.type='button';delB.className='cv-icon-danger';
   delB.onclick=()=>{
    const arr=ensureList();
    const idx=arr.findIndex(x=>x.id===item.id);
    if(idx<0)return;
    arr.splice(idx,1);
    if(typeof save==='function')save();
    openDialog(null);
   };
   acts.append(editB,delB);
   card.append(acts);
   cards.append(card);
  }
 };
 search.oninput=renderCards;
 renderCards();

 if(ensureList().length)listWrap.append(search);
 listWrap.append(cards);

 d.append(head,sumBar,formWrap,listWrap);
 if(!d.open)d.showModal();
}

window.CoffeeCafeLog={STYLES,validateCafeEntry,summarizeCafeLogs,openDialog};
})();
