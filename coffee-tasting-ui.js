(function(){
'use strict';
if(typeof document==='undefined'||document.getElementById('cvTastingShell'))return;
const $=id=>document.getElementById(id);
const review=$('coffeeReviewPanel');
if(!review)return;
const L=(a,b)=>document.documentElement.lang==='en'?b:a;
const E=(t,txt)=>{const x=document.createElement(t);if(txt!==undefined)x.textContent=txt;return x;};
const own=x=>{x.setAttribute('data-coffee-user-text','true');return x;};

const RATING_LABELS_ZH=['','不合胃口','尚可','順口','喜歡','驚豔'];
const RATING_LABELS_EN=['','Not for me','Fair','Pleasant','Really good','Memorable'];
const STRENGTH_OPTS=[
  {val:'太淡',zh:'太淡',en:'Too light'},
  {val:'剛好',zh:'剛好',en:'Balanced'},
  {val:'太濃',zh:'太濃',en:'Too strong'}
];
const AXIS_OPTS=[
  {id:'acidity',zh:'酸感',en:'Acidity'},
  {id:'sweetness',zh:'甜感',en:'Sweetness'},
  {id:'bitterness',zh:'苦感',en:'Bitterness'},
  {id:'body',zh:'厚實度',en:'Body'}
];
const FLAVOR_GROUPS=[
  {id:'core',zh:'常用',en:'Core',items:[
    {zh:'花香',en:'Floral'},{zh:'柑橘',en:'Citrus'},{zh:'莓果',en:'Berry'},{zh:'核果',en:'Nutty'},
    {zh:'焦糖',en:'Caramel'},{zh:'可可',en:'Cocoa'},{zh:'茶感',en:'Tea-like'},{zh:'乾淨',en:'Clean'},
    {zh:'滑順',en:'Silky'},{zh:'尾韻長',en:'Long finish'},{zh:'酸質明亮',en:'Bright acidity'},{zh:'醇厚',en:'Full-bodied'}
  ]},
  {id:'fruit',zh:'花果',en:'Floral & Fruit',items:[
    {zh:'白花',en:'White floral'},{zh:'茉莉',en:'Jasmine'},{zh:'橙花',en:'Orange blossom'},{zh:'玫瑰',en:'Rose'},
    {zh:'佛手柑',en:'Bergamot'},{zh:'檸檬',en:'Lemon'},{zh:'柳丁',en:'Orange'},{zh:'葡萄柚',en:'Grapefruit'},
    {zh:'水蜜桃',en:'Peach'},{zh:'杏桃',en:'Apricot'},{zh:'百香果',en:'Passionfruit'},{zh:'芒果',en:'Mango'},
    {zh:'鳳梨',en:'Pineapple'},{zh:'草莓',en:'Strawberry'},{zh:'藍莓',en:'Blueberry'},{zh:'覆盆子',en:'Raspberry'},
    {zh:'黑醋栗',en:'Blackcurrant'},{zh:'葡萄',en:'Grape'},{zh:'紅蘋果',en:'Red apple'},{zh:'西洋梨',en:'Pear'},
    {zh:'酒香發酵',en:'Winey / boozy'}
  ]},
  {id:'sweet',zh:'甜感堅果',en:'Sweet & Nutty',items:[
    {zh:'蜂蜜',en:'Honey'},{zh:'焦糖',en:'Caramel'},{zh:'黑糖',en:'Brown sugar'},{zh:'太妃糖',en:'Toffee'},
    {zh:'楓糖',en:'Maple'},{zh:'香草',en:'Vanilla'},{zh:'奶油',en:'Butter'},{zh:'杏仁',en:'Almond'},
    {zh:'榛果',en:'Hazelnut'},{zh:'核桃',en:'Walnut'},{zh:'花生',en:'Peanut'},{zh:'牛奶巧克力',en:'Milk chocolate'},
    {zh:'黑巧克力',en:'Dark chocolate'},{zh:'可可',en:'Cocoa'},{zh:'烤吐司',en:'Toasted bread'}
  ]},
  {id:'tea',zh:'茶感香料',en:'Tea & Spice',items:[
    {zh:'紅茶',en:'Black tea'},{zh:'伯爵茶',en:'Earl Grey'},{zh:'烏龍茶',en:'Oolong'},{zh:'綠茶',en:'Green tea'},
    {zh:'鐵觀音',en:'Tieguanyin'},{zh:'洋甘菊',en:'Chamomile'},{zh:'薄荷',en:'Mint'},{zh:'草本',en:'Herbal'},
    {zh:'肉桂',en:'Cinnamon'},{zh:'丁香',en:'Clove'},{zh:'木質調',en:'Woody'},{zh:'煙燻',en:'Smoky'}
  ]},
  {id:'texture',zh:'口感尾韻',en:'Body & Finish',items:[
    {zh:'乾淨',en:'Clean'},{zh:'透明感',en:'Transparent'},{zh:'明亮果酸',en:'Bright fruit acid'},{zh:'柔和酸質',en:'Soft acidity'},
    {zh:'果汁感',en:'Juicy'},{zh:'糖漿感',en:'Syrupy'},{zh:'奶油滑順',en:'Creamy'},{zh:'茶感輕盈',en:'Tea-like body'},
    {zh:'醇厚飽滿',en:'Full-bodied'},{zh:'甜感持久',en:'Lingering sweet'},{zh:'回甘',en:'Sweet aftertaste'},{zh:'尾韻綿長',en:'Long finish'}
  ]}
];
const NEXT_CHIPS=[
  {zh:'磨細一點',en:'Grind finer',bias:'太淡'},
  {zh:'磨粗一點',en:'Grind coarser',bias:'太濃'},
  {zh:'水溫升 2°C',en:'Raise temp 2°C',bias:'太淡'},
  {zh:'水溫降 2°C',en:'Lower temp 2°C',bias:'太濃'},
  {zh:'拉長悶蒸',en:'Extend bloom',bias:'太淡'},
  {zh:'減少攪動',en:'Less agitation',bias:'太濃'},
  {zh:'粉量微調',en:'Adjust dose',bias:'剛好'},
  {zh:'維持這個配方',en:'Keep this recipe',bias:'剛好'}
];

function fmtClock(msVal){
  const s=Math.max(0,Math.round((Number(msVal)||0)/1000));
  return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
}

function parseBeanFlavors(recipe){
  const snap=recipe&&recipe.beanSnapshot;
  const raw=String((recipe&&(recipe.beanFlavor||recipe.flavor))||(snap&&(snap.beanFlavor||snap.flavor))||'').trim();
  if(!raw)return [];
  const parts=raw.split(/[、,，\/｜|\n]+/).map(s=>s.trim()).filter(s=>s.length>0&&s.length<=16);
  return [...new Set(parts)].slice(0,8);
}

function localIsoDate(d){
  const dt=d instanceof Date?d:new Date(d||Date.now());
  return `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`;
}

function readBrewStepSplits(){
  const bf=typeof window!=='undefined'?window.CoffeeBrewFlow:null;
  if(!bf||typeof bf.getStepSplits!=='function')return null;
  try{
    const splits=bf.getStepSplits();
    return Array.isArray(splits)&&splits.length>0?splits:null;
  }catch(e){return null;}
}

function readBlePourTrace(){
  const ble=typeof window!=='undefined'?window.CoffeeBleScale:null;
  if(!ble)return null;
  try{
    let trace=null;
    if(typeof ble.getPourTrace==='function')trace=ble.getPourTrace();
    else if(typeof ble.consumePourTrace==='function')trace=ble.consumePourTrace();
    else if(Array.isArray(ble.pourTrace))trace=ble.pourTrace;
    return Array.isArray(trace)&&trace.length>0?trace:null;
  }catch(e){return null;}
}

function readActiveExperiment(){
  const ex=typeof window!=='undefined'?window.CoffeeExperiments:null;
  if(!ex||typeof ex.getActiveExperiment!=='function')return null;
  try{return ex.getActiveExperiment()||null;}catch(e){return null;}
}

function findPreviousSameBeanCup(r){
  if(!r||typeof db==='undefined'||!db||!Array.isArray(db.cups)||!db.cups.length)return null;
  const bid=r.beanId||(r.beanSnapshot&&r.beanSnapshot.id)||'';
  const bName=String(r.bean||'').trim().toLowerCase();
  if(!bid&&!bName)return null;
  const validCups=db.cups.filter(c=>c&&c.recipe&&!c.incomplete);
  let matches=[];
  if(bid){
    matches=validCups.filter(c=>(c.recipe.beanId&&c.recipe.beanId===bid)||(c.recipe.beanSnapshot&&c.recipe.beanSnapshot.id===bid));
  }
  if(!matches.length&&bName){
    matches=validCups.filter(c=>String(c.recipe.bean||'').trim().toLowerCase()===bName);
  }
  if(!matches.length)return null;
  matches.sort((a,b)=>(Date.parse(b.date)||0)-(Date.parse(a.date)||0));
  return matches[0];
}

function findActiveCatalogBean(r){
  if(!r||typeof db==='undefined'||!db||!db.beanCatalog||!Array.isArray(db.beanCatalog.items))return null;
  const items=db.beanCatalog.items;
  const bid=r.beanId||(r.beanSnapshot&&r.beanSnapshot.id)||'';
  if(bid){
    const byId=items.find(b=>b&&b.id===bid);
    if(byId)return byId;
  }
  const bName=String(r.bean||'').trim();
  if(!bName)return null;
  const bKeys=['bean','roaster','origin','process','roast','roastDate','openDate'];
  const exact=items.find(b=>b&&b.active!==false&&bKeys.every(k=>String(b[k]||'')===String(r[k]||'')));
  if(exact)return exact;
  const byName=items.filter(b=>b&&b.active!==false&&String(b.bean||'').trim()===bName);
  return byName.length===1?byName[0]:null;
}

function computeRemainingGramsAfterCup(beanItem,dose){
  if(!beanItem||beanItem.active===false)return null;
  const bw=Number(beanItem.bagWeight);
  const cupDose=Number(dose)||0;
  if(!Number.isFinite(bw)||bw<=0||cupDose<=0)return null;
  let used=0;
  const cups=(typeof db!=='undefined'&&db&&Array.isArray(db.cups))?db.cups:[];
  const bKeys=['bean','roaster','origin','process','roast','roastDate','openDate'];
  for(const c of cups){
    if(!c||c.incomplete||!c.recipe)continue;
    const matchId=c.recipe.beanId&&c.recipe.beanId===beanItem.id;
    const matchSame=!c.recipe.beanId&&bKeys.every(k=>String(c.recipe[k]||'')===String(beanItem[k]||''));
    if(matchId||matchSame)used+=Number(c.recipe.dose)||0;
  }
  return Math.max(0,Math.round((bw-used-cupDose)*10)/10);
}

function buildCurrentCupPreview(r){
  const statsInfo=(r&&typeof m==='function')?m(r):{water:0,total:0};
  const actualMs=(typeof ms!=='undefined'&&Number.isFinite(ms))?ms:0;
  const awRaw=actualWaterInp&&actualWaterInp.value!==''?Number(actualWaterInp.value):NaN;
  const asRaw=actualSecInp&&actualSecInp.value!==''?Number(actualSecInp.value):NaN;
  const actualSec=Number.isFinite(asRaw)&&asRaw>=0?Math.round(asRaw):Math.max(0,Math.round(actualMs/1000));
  const actualWaterVal=Number.isFinite(awRaw)&&awRaw>0?Math.round(awRaw*10)/10:(statsInfo.water>0?statsInfo.water:undefined);
  const optNum=id=>{const el=$(id);if(!el||String(el.value||'').trim()==='')return null;const n=Number(el.value);return Number.isFinite(n)?n:null;};
  const mk=Array.isArray(typeof marks!=='undefined'?marks:null)?marks:[];
  const splits=readBrewStepSplits();
  const trace=readBlePourTrace();
  const preview={
    id:'__current_preview__',
    date:new Date().toISOString(),
    isPreview:true,
    recipe:r?JSON.parse(JSON.stringify(r)):{},
    seconds:actualSec,
    breaks:mk.length,
    markers:[...mk],
    strength:$('strength')?.value||'',
    rating:$('rating')?.value?Number($('rating').value):null,
    taste:($('taste')?.value||'').trim(),
    next:($('next')?.value||'').trim(),
    acidity:optNum('acidity'),
    sweetness:optNum('sweetness'),
    bitterness:optNum('bitterness'),
    body:optNum('body'),
    yieldMass:optNum('yieldMass'),
    tds:optNum('tds')
  };
  if(actualWaterVal!==undefined)preview.actualWater=actualWaterVal;
  if(splits)preview.stepSplits=JSON.parse(JSON.stringify(splits));
  if(trace)preview.pourTrace=JSON.parse(JSON.stringify(trace));
  return preview;
}

// Wrap existing form controls inside a dedicated tasting sheet container
const shell=own(E('div'));
shell.id='cvTastingShell';
shell.className='cv-tasting-shell';

// Phase A: Calm Brew Complete Card
const completeCard=own(E('section'));
completeCard.id='cvBrewCompleteCard';
completeCard.className='cv-complete-card';
const completeEyebrow=E('p');completeEyebrow.className='cv-complete-eyebrow';
const completeTitle=E('h3');completeTitle.className='cv-complete-title';
const completeSub=E('p');completeSub.className='cv-complete-sub';
const completeMetrics=E('div');completeMetrics.className='cv-complete-metrics';
const btnComparePrev=E('button');btnComparePrev.type='button';btnComparePrev.id='cvComparePrevCupBtn';btnComparePrev.className='cv-btn-quiet';btnComparePrev.hidden=true;
btnComparePrev.style.cssText='width:100%;margin:0 0 12px !important;min-height:40px !important;font-size:13.5px !important;display:flex;align-items:center;justify-content:center;gap:6px;';
const completeNote=E('p');completeNote.className='cv-complete-note';
const completeActions=E('div');completeActions.className='cv-complete-actions';
const btnSaveLater=E('button');btnSaveLater.type='button';btnSaveLater.id='cvSavePendingCup';btnSaveLater.className='cv-btn-quiet';
const btnStartTaste=E('button');btnStartTaste.type='button';btnStartTaste.id='cvOpenTastingBtn';btnStartTaste.className='cv-btn-primary';
completeActions.append(btnSaveLater,btnStartTaste);
completeCard.append(completeEyebrow,completeTitle,completeSub,completeMetrics,btnComparePrev,completeNote,completeActions);

// Phase B: Interactive Tasting Sheet
const tasteSheet=own(E('section'));
tasteSheet.id='cvTastingSheet';
tasteSheet.className='cv-tasting-sheet';
tasteSheet.hidden=true;

const sheetHead=E('div');sheetHead.className='cv-tasting-head';
const sheetTitle=E('h3');sheetTitle.className='cv-tasting-title';
const btnCollapseSheet=E('button');btnCollapseSheet.type='button';btnCollapseSheet.className='cv-tasting-back';
sheetHead.append(sheetTitle,btnCollapseSheet);

const experimentBadge=own(E('div'));
experimentBadge.id='cvExperimentBadge';
experimentBadge.hidden=true;
experimentBadge.style.cssText='padding:8px 12px;border-radius:6px;border:1px solid var(--accent-border,rgba(217,138,78,0.45));background:var(--accent-soft,rgba(217,138,78,0.14));color:var(--ink,#ECE8E0);font-size:13px;line-height:1.5;font-weight:600;';

// 1. Rating Stars
const ratingBlock=E('div');ratingBlock.className='cv-tasting-block';
const ratingHead=E('div');ratingHead.className='cv-tasting-label-row';
const ratingLabel=E('span');ratingLabel.className='cv-tasting-label';
const ratingHint=E('span');ratingHint.className='cv-tasting-value-hint';
ratingHead.append(ratingLabel,ratingHint);
const starsRow=E('div');starsRow.className='cv-stars-row';starsRow.setAttribute('role','group');
const starBtns=[];
for(let n=1;n<=5;n++){
  const b=E('button','★');
  b.type='button';
  b.className='cv-star-btn';
  b.dataset.value=String(n);
  b.setAttribute('aria-label',String(n));
  b.onclick=()=>{
    const sel=$('rating');
    if(sel){sel.value=sel.value===String(n)?'':String(n);sel.dispatchEvent(new Event('change',{bubbles:true}));}
    syncFromNative();
  };
  starBtns.push(b);
  starsRow.append(b);
}
ratingBlock.append(ratingHead,starsRow);

// 2. Strength Segmented Control
const strengthBlock=E('div');strengthBlock.className='cv-tasting-block';
const strengthLabel=E('span');strengthLabel.className='cv-tasting-label';
const strengthGroup=E('div');strengthGroup.className='cv-seg-group';strengthGroup.setAttribute('role','group');
const strengthBtns=STRENGTH_OPTS.map(opt=>{
  const b=E('button');
  b.type='button';
  b.className='cv-seg-btn';
  b.dataset.value=opt.val;
  b.onclick=()=>{
    const sel=$('strength');
    if(sel){sel.value=sel.value===opt.val?'':opt.val;sel.dispatchEvent(new Event('change',{bubbles:true}));}
    syncFromNative();
  };
  strengthGroup.append(b);
  return {opt,btn:b};
});
strengthBlock.append(strengthLabel,strengthGroup);

// 3. Taste Structure (4 axes x 1..5 tactile segments, tap again to clear)
const axisBlock=E('div');axisBlock.className='cv-tasting-block';
const axisHead=E('div');axisHead.className='cv-tasting-label-row';
const axisTitle=E('span');axisTitle.className='cv-tasting-label';
const axisSub=E('span');axisSub.className='cv-tasting-sub-hint';
const cvaToggle=E('button',L('CVA 強弱／喜好分離','CVA Split Mode'));
cvaToggle.type='button';cvaToggle.className='cv-chip';
cvaToggle.style.cssText='font-size:11.5px;min-height:28px;padding:2px 8px;';
let cvaMode=false;
axisHead.append(axisTitle,axisSub,cvaToggle);
const axisGrid=E('div');axisGrid.className='cv-axis-grid';
const CVA_PREFS=[{zh:'喜愛',en:'Like'},{zh:'普通',en:'Neutral'},{zh:'略過',en:'Too much'}];
const axisControls=AXIS_OPTS.map(ax=>{
  const row=E('div');row.className='cv-axis-row';
  const nameEl=E('span');nameEl.className='cv-axis-name';
  const pips=E('div');pips.className='cv-axis-pips';pips.setAttribute('role','group');
  const btns=[];
  for(let v=1;v<=5;v++){
    const b=E('button',String(v));
    b.type='button';
    b.className='cv-axis-pip';
    b.dataset.value=String(v);
    b.onclick=()=>{
      const inp=$(ax.id);
      if(!inp)return;
      const cur=inp.value.trim();
      inp.value=(cur===String(v))?'':String(v);
      inp.dispatchEvent(new Event('input',{bubbles:true}));
      syncFromNative();
    };
    btns.push(b);
    pips.append(b);
  }
  const prefWrap=E('div');prefWrap.style.cssText='display:flex;gap:4px;margin-left:6px;';prefWrap.hidden=true;
  const prefBtns=CVA_PREFS.map(pf=>{
    const pb=E('button',L(pf.zh,pf.en));pb.type='button';pb.className='cv-chip';
    pb.style.cssText='font-size:11px;min-height:26px;padding:1px 6px;margin:0;';
    pb.onclick=()=>{
      const tok=`${L(ax.zh,ax.en)}:${L(pf.zh,pf.en)}`;
      toggleTokenInField($('taste'),tok);
      renderFlavorChips();
      syncFromNative();
    };
    prefWrap.append(pb);
    return {pf,pb};
  });
  row.append(nameEl,pips,prefWrap);
  axisGrid.append(row);
  return {ax,nameEl,btns,prefWrap,prefBtns};
});
cvaToggle.onclick=()=>{
  cvaMode=!cvaMode;
  cvaToggle.classList.toggle('is-active',cvaMode);
  cvaToggle.setAttribute('aria-pressed',String(cvaMode));
  axisControls.forEach(c=>{c.prefWrap.hidden=!cvaMode;});
};
axisBlock.append(axisHead,axisGrid);

// 4. Flavor Quick Chips (placed right above #taste)
const flavorChipsWrap=E('div');flavorChipsWrap.className='cv-chips-block';
const flavorHeaderRow=E('div');flavorHeaderRow.className='cv-tasting-label-row';
const flavorChipsLabel=E('span');flavorChipsLabel.className='cv-chips-label';
const flavorHitBadge=E('span');flavorHitBadge.className='cv-tasting-value-hint';flavorHitBadge.hidden=true;
const flavorWheelToggle=E('button',L('🎯 開啟 SCA 互動風味輪','🎯 Open SCA Flavor Wheel'));flavorWheelToggle.type='button';flavorWheelToggle.className='cv-chip';
const flavorWheelHost=E('div');flavorWheelHost.hidden=true;
let inlineWheelCtrl=null;
flavorWheelToggle.onclick=()=>{
  const nextOpen=flavorWheelHost.hidden;
  flavorWheelHost.hidden=!nextOpen;
  flavorWheelToggle.classList.toggle('is-active',nextOpen);
  flavorWheelToggle.textContent=nextOpen?L('🎯 收合互動風味輪','🎯 Hide Flavor Wheel'):L('🎯 開啟 SCA 互動風味輪','🎯 Open SCA Flavor Wheel');
  if(nextOpen&&window.CoffeeFlavorWheel&&typeof window.CoffeeFlavorWheel.mountWheel==='function'){
    if(!inlineWheelCtrl)inlineWheelCtrl=window.CoffeeFlavorWheel.mountWheel(flavorWheelHost,{textarea:$('taste'),onChange:renderFlavorChips});
    else inlineWheelCtrl.refresh();
  }
};
flavorHeaderRow.append(flavorChipsLabel,flavorHitBadge);
const flavorFeatureBar=E('div');flavorFeatureBar.className='cv-tasting-feature-bar';
flavorFeatureBar.append(flavorWheelToggle);
const tempStageRow=E('div');tempStageRow.className='cv-chips-list';tempStageRow.style.margin='6px 0 8px';
const TEMP_STAGES=[
  {tagZh:'[熱] ',tagEn:'[Hot] ',zh:'＋ 熱（剛沖好）',en:'+ Hot'},
  {tagZh:'[溫] ',tagEn:'[Warm] ',zh:'＋ 溫（3–5分）',en:'+ Warm'},
  {tagZh:'[涼] ',tagEn:'[Cool] ',zh:'＋ 涼（8分後）',en:'+ Cool'}
];
let coolDownTimers=[];
function clearCoolDownTimers(){coolDownTimers.forEach(id=>clearTimeout(id));coolDownTimers=[];}
const coolRemindBtn=E('button');coolRemindBtn.type='button';coolRemindBtn.className='cv-chip';
coolRemindBtn.style.marginLeft='auto';
function insertTempStage(el,tag){
  if(!el)return;
  const val=el.value||'';
  if(val.includes(tag.trim())){el.focus();return;}
  const prefix=val.trim()?(val.endsWith('\n')?'':'\n'):'';
  el.value=val+prefix+tag;
  el.dispatchEvent(new Event('input',{bubbles:true}));
  el.focus();
}
function computeBeanFlavorHitRate(tasteText,beanNotes){
  const notes=Array.isArray(beanNotes)?beanNotes.filter(Boolean):[];
  if(!notes.length)return null;
  const hay=String(tasteText||'').toLowerCase();
  const matched=notes.filter(n=>hay.includes(String(n).toLowerCase()));
  return {matched,total:notes.length,pct:Math.round((matched.length/notes.length)*100)};
}
function renderTempStageBar(rowEl,targetTextarea,withReminder){
  rowEl.replaceChildren();
  TEMP_STAGES.forEach(st=>{
    const b=E('button',L(st.zh,st.en));
    b.type='button';b.className='cv-chip';
    const tag=L(st.tagZh,st.tagEn);
    const active=(targetTextarea?.value||'').includes(tag.trim());
    b.classList.toggle('is-active',active);
    b.onclick=()=>{insertTempStage(targetTextarea,tag);renderTempStageBar(rowEl,targetTextarea,withReminder);};
    rowEl.append(b);
  });
  if(withReminder){
    const active=coolDownTimers.length>0;
    coolRemindBtn.textContent=active?L('🔔 溫涼提醒中（點取消）','🔔 Cool-down alerts ON'):L('🔔 設 3/8 分溫涼提醒','🔔 3m / 8m cool-down alerts');
    coolRemindBtn.classList.toggle('is-active',active);
    coolRemindBtn.onclick=()=>{
      if(coolDownTimers.length>0){
        clearCoolDownTimers();
        renderTempStageBar(rowEl,targetTextarea,true);
        return;
      }
      if(typeof Notification!=='undefined'&&Notification.permission==='default'){
        Notification.requestPermission().catch(()=>{});
      }
      const fire=(zh,en)=>{
        const alertText=L(zh,en);
        if(typeof Notification!=='undefined'&&Notification.permission==='granted'){
          try{new Notification(L('一隅・咖啡角','Coffee Corner'),{body:alertText});}catch(e){}
        }
        if(typeof msg==='function')msg(alertText);
      };
      coolDownTimers.push(setTimeout(()=>fire('☕ 咖啡降到溫飲（3 分鐘），適合記下中段甜感與果酸','☕ 3 min — Warm stage: note mid-palate sweetness & acidity'),180000));
      coolDownTimers.push(setTimeout(()=>{fire('☕ 咖啡進入涼飲（8 分鐘），適合記下乾淨度與餘韻','☕ 8 min — Cool stage: note clarity & finish');clearCoolDownTimers();renderTempStageBar(rowEl,targetTextarea,true);},480000));
      renderTempStageBar(rowEl,targetTextarea,true);
      if(typeof msg==='function')msg(L('已設定 3 分鐘（溫）與 8 分鐘（涼）品飲提醒','Set 3m (warm) & 8m (cool) tasting reminders'));
    };
    if(!coolRemindBtn.parentElement||coolRemindBtn.parentElement!==flavorFeatureBar){
      coolRemindBtn.style.marginLeft='0';
      flavorFeatureBar.append(coolRemindBtn);
    }
  }
}
const flavorCatRow=E('div');flavorCatRow.className='cv-flavor-cats';
const flavorChipsList=E('div');flavorChipsList.className='cv-chips-list';
flavorChipsWrap.append(flavorHeaderRow,flavorFeatureBar,flavorWheelHost,tempStageRow,flavorCatRow,flavorChipsList);
let activeFlavorGroup='core';

// 5. Next-change Quick Chips (placed right below #next)
const nextChipsWrap=E('div');nextChipsWrap.className='cv-chips-block';
const nextChipsLabel=E('span');nextChipsLabel.className='cv-chips-label';
const nextChipsList=E('div');nextChipsList.className='cv-chips-list';
nextChipsWrap.append(nextChipsLabel,nextChipsList);

// Mount into #coffeeReviewPanel without destroying original native elements
const nativeH2=review.querySelector('h2');
const tasteFields=$('tasteFields');
const tasteTextarea=$('taste');
const tasteLabelEl=tasteTextarea?tasteTextarea.closest('label'):null;
const nextInput=$('next');
const nextLabelEl=nextInput?nextInput.closest('label'):null;
const eyEl=$('ey');
const saveCupBtn=$('saveCup');
const advancedDetails=Array.from(review.querySelectorAll('details')).find(d=>d.querySelector('#yieldMass')||d.querySelector('#tds'));

// Hide legacy raw heading, reviewSummary paragraph, and native rating/strength selects (kept synced)
const legacySummary=review.firstElementChild&&review.firstElementChild.tagName==='P'?review.firstElementChild:null;
if(legacySummary)legacySummary.hidden=true;
if(nativeH2)nativeH2.hidden=true;
if(tasteFields)tasteFields.hidden=true;

// Hide raw number inputs for S inside advancedDetails so only yieldMass/tds/ey remain there
for(const ax of AXIS_OPTS){
  const el=$(ax.id);
  const lbl=el?el.closest('label'):null;
  if(lbl)lbl.hidden=true;
}
if(advancedDetails&&eyEl)advancedDetails.append(eyEl);

// 0. Actual Brew Measurements (pre-filled with planned water & timer seconds, editable)
const actualBlock=E('div');actualBlock.className='cv-tasting-block';
const actualTitle=E('span');actualTitle.className='cv-tasting-label';
const actualRow=E('div');actualRow.className='fields';actualRow.style.marginTop='6px';
const actualWaterLbl=E('label');const actualWaterSpan=E('span');const actualWaterInp=E('input');
actualWaterInp.type='number';actualWaterInp.id='actualWaterInput';actualWaterInp.min='1';actualWaterInp.max='5000';actualWaterInp.step='0.1';
actualWaterLbl.append(actualWaterSpan,actualWaterInp);
const actualSecLbl=E('label');const actualSecSpan=E('span');const actualSecInp=E('input');
actualSecInp.type='number';actualSecInp.id='actualSecondsInput';actualSecInp.min='0';actualSecInp.max='86400';actualSecInp.step='1';
actualSecLbl.append(actualSecSpan,actualSecInp);
actualRow.append(actualWaterLbl,actualSecLbl);
actualBlock.append(actualTitle,actualRow);

const incompleteWrap=E('label');incompleteWrap.id='cvIncompleteToggleWrap';incompleteWrap.hidden=true;
incompleteWrap.style.cssText='display:flex;align-items:center;gap:8px;font-size:13px;padding:8px 10px;border:1px dashed var(--accent-border);border-radius:6px;background:var(--accent-soft);margin:8px 0 4px;';
const incompleteChk=E('input');incompleteChk.type='checkbox';incompleteChk.id='countIncompleteToggle';incompleteChk.style.width='20px';incompleteChk.style.margin='0';
const incompleteTxt=E('span');
incompleteWrap.append(incompleteChk,incompleteTxt);

const autoArchiveWrap=E('label');autoArchiveWrap.id='cvAutoArchiveBeanWrap';autoArchiveWrap.hidden=true;
autoArchiveWrap.style.cssText='display:flex;align-items:center;gap:8px;font-size:13px;padding:8px 10px;border:1px solid var(--accent-border,rgba(217,138,78,0.45));border-radius:6px;background:var(--accent-soft,rgba(217,138,78,0.12));color:var(--ink,#ECE8E0);margin:8px 0 6px;cursor:pointer;';
const autoArchiveChk=E('input');autoArchiveChk.type='checkbox';autoArchiveChk.id='cvAutoArchiveBeanToggle';autoArchiveChk.style.width='20px';autoArchiveChk.style.margin='0';
const autoArchiveTxt=E('span');
autoArchiveWrap.append(autoArchiveChk,autoArchiveTxt);
let autoArchiveBeanId='';

// Assemble tasting sheet
tasteSheet.append(sheetHead,experimentBadge,actualBlock,ratingBlock,strengthBlock,axisBlock);
if(tasteLabelEl){
  tasteSheet.append(flavorChipsWrap,tasteLabelEl);
}
if(nextLabelEl){
  if(window.CoffeeDiagnostic&&window.CoffeeDiagnostic.mountInline){
    window.CoffeeDiagnostic.mountInline({anchorEl:nextLabelEl,nextEl:nextInput,getRecipe:()=>(typeof run!=='undefined'&&run)?run:(typeof read==='function'?read():null)});
  }
  tasteSheet.append(nextLabelEl,nextChipsWrap);
}
if(advancedDetails){
  advancedDetails.classList.add('cv-advanced-measure');
  tasteSheet.append(advancedDetails);
}
if(saveCupBtn){
  const saveRow=own(E('div'));saveRow.className='cv-tasting-save-row';
  saveRow.append(incompleteWrap,autoArchiveWrap,saveCupBtn);
  tasteSheet.append(saveRow);
}

// Find the "prepare another cup" button appended by coffee-brew-flow.js
const againBtn=Array.from(review.children).find(el=>el.tagName==='BUTTON'&&el!==saveCupBtn);
shell.append(completeCard,tasteSheet);
if(againBtn){
  const foot=own(E('div'));foot.className='cv-tasting-foot';
  againBtn.classList.add('cv-again-link');
  foot.append(againBtn);
  shell.append(foot);
}
review.prepend(shell);

let activeRunRef=null;
let sheetOpen=false;

function setSheetOpen(open){
  sheetOpen=!!open;
  tasteSheet.hidden=!sheetOpen;
  completeActions.hidden=sheetOpen;
  completeNote.hidden=sheetOpen;
  if(sheetOpen){
    renderFlavorChips();
    renderNextChips();
    syncFromNative();
    tasteSheet.scrollIntoView({behavior:'smooth',block:'nearest'});
  }
}

btnStartTaste.onclick=()=>setSheetOpen(true);
btnCollapseSheet.onclick=()=>setSheetOpen(false);

function openFallbackHistoryCompare(r){
  const histTab=document.querySelector('nav button[data-tab="history"]');
  if(histTab)histTab.click();
  else if(typeof location!=='undefined')location.hash='#history';
  const searchEl=$('search');
  if(searchEl&&r&&r.bean){
    searchEl.value=r.bean;
    searchEl.dispatchEvent(new Event('input',{bubbles:true}));
  }
  if(typeof msg==='function'){
    msg(L('已切換至沖煮紀錄，可勾選同豆紀錄進行比較','Switched to Journal to compare with previous cups of this bean'));
  }
}

btnComparePrev.onclick=()=>{
  const r=(typeof run!=='undefined'&&run)?run:(typeof read==='function'?read():null);
  const prevCup=findPreviousSameBeanCup(r);
  if(!prevCup)return;
  const preview=buildCurrentCupPreview(r);
  if(window.CoffeeExperiments&&typeof window.CoffeeExperiments.openCupDiffDialog==='function'){
    window.CoffeeExperiments.openCupDiffDialog(prevCup,preview);
    return;
  }
  if(window.CoffeeLazy&&typeof window.CoffeeLazy.load==='function'&&window.CoffeeLazy.MANIFEST&&window.CoffeeLazy.MANIFEST.experiments){
    window.CoffeeLazy.load('experiments')
      .then(mod=>{
        const api=mod||window.CoffeeExperiments;
        if(api&&typeof api.openCupDiffDialog==='function')api.openCupDiffDialog(prevCup,preview);
        else openFallbackHistoryCompare(r);
      })
      .catch(()=>openFallbackHistoryCompare(r));
    return;
  }
  openFallbackHistoryCompare(r);
};

function enrichNewlySavedCup(newCup,ctx){
  if(!newCup)return;
  let mutated=false;
  if(ctx&&Array.isArray(ctx.stepSplits)&&ctx.stepSplits.length>0){
    newCup.stepSplits=JSON.parse(JSON.stringify(ctx.stepSplits));
    mutated=true;
  }
  if(ctx&&Array.isArray(ctx.pourTrace)&&ctx.pourTrace.length>0){
    newCup.pourTrace=JSON.parse(JSON.stringify(ctx.pourTrace));
    mutated=true;
  }
  if(ctx&&ctx.shouldAutoArchive&&ctx.archiveBeanId&&!newCup.incomplete&&typeof db!=='undefined'&&db&&db.beanCatalog&&Array.isArray(db.beanCatalog.items)){
    const targetBean=db.beanCatalog.items.find(b=>b&&b.id===ctx.archiveBeanId);
    if(targetBean&&targetBean.active!==false){
      targetBean.active=false;
      targetBean.finishedDate=localIsoDate();
      mutated=true;
    }
  }
  if(mutated&&typeof save==='function'){
    try{save();}catch(err){}
  }
  if(ctx&&ctx.activeExp&&window.CoffeeExperiments&&typeof window.CoffeeExperiments.attachSavedCup==='function'){
    try{window.CoffeeExperiments.attachSavedCup(newCup);}catch(err){}
  }
  if(mutated&&typeof logs==='function'){
    try{logs();}catch(err){}
  }
}

function capturePreSaveContext(includeAutoArchive){
  return {
    prevLen:(typeof db!=='undefined'&&db&&Array.isArray(db.cups))?db.cups.length:0,
    stepSplits:readBrewStepSplits(),
    pourTrace:readBlePourTrace(),
    activeExp:readActiveExperiment(),
    shouldAutoArchive:Boolean(includeAutoArchive&&!autoArchiveWrap.hidden&&autoArchiveChk.checked),
    archiveBeanId:includeAutoArchive?autoArchiveBeanId:''
  };
}

if(saveCupBtn&&typeof saveCupBtn.onclick==='function'){
  const prevSaveCupHandler=saveCupBtn.onclick;
  saveCupBtn.onclick=function(e){
    const ctx=capturePreSaveContext(true);
    prevSaveCupHandler.call(this,e);
    if(typeof db!=='undefined'&&db&&Array.isArray(db.cups)&&db.cups.length>ctx.prevLen){
      enrichNewlySavedCup(db.cups[0],ctx);
    }
  };
}

// Save brew immediately as "pending tasting" without opening share card
btnSaveLater.onclick=()=>{
  if(typeof window.CoffeeSavePendingCup==='function'){
    const ctx=capturePreSaveContext(false);
    window.CoffeeSavePendingCup();
    if(typeof db!=='undefined'&&db&&Array.isArray(db.cups)&&db.cups.length>ctx.prevLen){
      enrichNewlySavedCup(db.cups[0],ctx);
    }
  }
};

const STAGE_PREFIX_RE=/^(\[(?:熱|溫|涼|Hot|Warm|Cool)\]\s*)/i;
function parseTasteLines(rawText){
  return String(rawText||'').split(/\r?\n/).map(line=>{
    const m=line.match(STAGE_PREFIX_RE);
    const prefix=m?m[1]:'';
    const rest=prefix?line.slice(prefix.length):line;
    const tokens=rest.split(/[、,，]+/).map(s=>s.trim()).filter(Boolean);
    return {prefix,tokens};
  });
}
function getTasteTokenSet(rawText){
  const set=new Set();
  for(const row of parseTasteLines(rawText)){
    for(const t of row.tokens)set.add(t);
  }
  return set;
}
function toggleTokenInField(el,token){
  if(!el||!token)return;
  const sep=document.documentElement.lang==='en'?', ':'、';
  const raw=String(el.value||'');
  if(!raw.trim()){
    el.value=token;
    if(typeof el.dispatchEvent==='function'&&typeof Event==='function')el.dispatchEvent(new Event('input',{bubbles:true}));
    return;
  }
  const rows=parseTasteLines(raw);
  let removed=false;
  for(const row of rows){
    row.tokens=row.tokens.filter(t=>{
      if(t===token){removed=true;return false;}
      return true;
    });
  }
  if(!removed){
    rows[rows.length-1].tokens.push(token);
  }
  const rebuilt=rows
    .filter(row=>row.prefix||row.tokens.length>0)
    .map(row=>{
      if(!row.prefix)return row.tokens.join(sep);
      if(!row.tokens.length)return row.prefix;
      const pfx=/\s$/.test(row.prefix)?row.prefix:row.prefix+' ';
      return pfx+row.tokens.join(sep);
    });
  el.value=rebuilt.join('\n');
  if(typeof el.dispatchEvent==='function'&&typeof Event==='function')el.dispatchEvent(new Event('input',{bubbles:true}));
}

function renderFlavorChips(){
  flavorCatRow.replaceChildren();
  FLAVOR_GROUPS.forEach(g=>{
    const tb=E('button',L(g.zh,g.en));
    tb.type='button';tb.className='cv-flavor-cat-btn';
    tb.setAttribute('aria-pressed',String(activeFlavorGroup===g.id));
    tb.onclick=()=>{activeFlavorGroup=g.id;renderFlavorChips();};
    flavorCatRow.append(tb);
  });
  flavorChipsList.replaceChildren();
  const r=(typeof run!=='undefined'&&run)?run:(typeof read==='function'?read():null);
  const beanNotes=parseBeanFlavors(r);
  const current=($('taste')?.value||'');
  const activeTokens=getTasteTokenSet(current);
  renderTempStageBar(tempStageRow,$('taste'),true);
  const hit=computeBeanFlavorHitRate(current,beanNotes);
  if(hit){
    flavorHitBadge.hidden=false;
    flavorHitBadge.textContent=L(`豆袋風味命中 ${hit.matched.length}/${hit.total}（${hit.pct}%）`,`Bag notes match ${hit.matched.length}/${hit.total} (${hit.pct}%)`);
  }else{
    flavorHitBadge.hidden=true;
  }
  if(inlineWheelCtrl&&!flavorWheelHost.hidden)inlineWheelCtrl.refresh();
  const seen=new Set();

  if(activeFlavorGroup==='core'){
    beanNotes.forEach(note=>{
      seen.add(note);
      const b=E('button',note);
      b.type='button';
      b.className='cv-chip cv-chip-bean';
      const active=activeTokens.has(note);
      b.classList.toggle('is-active',active);
      b.setAttribute('aria-pressed',String(active));
      b.onclick=()=>{toggleTokenInField($('taste'),note);renderFlavorChips();};
      flavorChipsList.append(b);
    });
  }

  const group=FLAVOR_GROUPS.find(g=>g.id===activeFlavorGroup)||FLAVOR_GROUPS[0];
  group.items.forEach(chip=>{
    const text=L(chip.zh,chip.en);
    if(seen.has(text))return;
    seen.add(text);
    const b=E('button',text);
    b.type='button';
    b.className='cv-chip';
    const active=activeTokens.has(text);
    b.classList.toggle('is-active',active);
    b.setAttribute('aria-pressed',String(active));
    b.onclick=()=>{toggleTokenInField($('taste'),text);renderFlavorChips();};
    flavorChipsList.append(b);
  });
}

function renderNextChips(){
  nextChipsList.replaceChildren();
  const strengthVal=$('strength')?.value||'剛好';
  const current=($('next')?.value||'').trim();
  const ordered=[...NEXT_CHIPS].sort((a,b)=>{
    const aMatch=a.bias===strengthVal?0:1;
    const bMatch=b.bias===strengthVal?0:1;
    return aMatch-bMatch;
  });
  ordered.forEach(chip=>{
    const text=L(chip.zh,chip.en);
    const b=E('button',text);
    b.type='button';
    b.className='cv-chip';
    const active=current===text;
    b.classList.toggle('is-active',active);
    b.setAttribute('aria-pressed',String(active));
    b.onclick=()=>{
      const inp=$('next');
      if(!inp)return;
      inp.value=active?'':text;
      renderNextChips();
    };
    nextChipsList.append(b);
  });
}

function syncFromNative(){
  const ratingVal=Number($('rating')?.value||0);
  starBtns.forEach(b=>{
    const n=Number(b.dataset.value);
    const on=ratingVal>0&&n<=ratingVal;
    b.classList.toggle('is-on',on);
    b.setAttribute('aria-pressed',String(ratingVal>0&&n===ratingVal));
  });
  ratingHint.textContent=ratingVal>0
    ?((document.documentElement.lang==='en'?RATING_LABELS_EN:RATING_LABELS_ZH)[ratingVal]||'')
    :L('未評分（點星星評分，選填）','Unrated (tap to rate, optional)');

  const strengthVal=$('strength')?.value||'';
  strengthBtns.forEach(({opt,btn})=>{
    btn.textContent=L(opt.zh,opt.en);
    const active=!!strengthVal&&opt.val===strengthVal;
    btn.classList.toggle('is-active',active);
    btn.setAttribute('aria-pressed',String(active));
  });

  axisControls.forEach(({ax,nameEl,btns})=>{
    nameEl.textContent=L(ax.zh,ax.en);
    const val=Number($(ax.id)?.value||0);
    btns.forEach(b=>{
      const n=Number(b.dataset.value);
      const selected=val>0&&n===val;
      const filled=val>0&&n<=val;
      b.classList.toggle('is-selected',selected);
      b.classList.toggle('is-filled',filled);
      b.setAttribute('aria-pressed',String(selected));
    });
  });

  renderNextChips();
}

function populateCompleteCard(){
  const r=(typeof run!=='undefined'&&run)?run:(typeof read==='function'?read():null);
  const actualMs=(typeof ms!=='undefined'&&Number.isFinite(ms))?ms:0;
  const actualSec=Math.max(0,Math.round(actualMs/1000));
  const statsInfo=(r&&typeof m==='function')?m(r):{water:0,total:0};
  const targetSec=Math.max(0,Math.round(Number(statsInfo.total)||0));
  const ratio=r&&r.dose>0?(statsInfo.water/r.dose).toFixed(1):'—';
  const diffSec=actualSec-targetSec;
  const diffText=Math.abs(diffSec)<=2
    ?L('與預計時間相符','Right on target')
    :diffSec>0
      ?L(`比預計慢 ${diffSec} 秒`,`+${diffSec}s vs target`)
      :L(`比預計快 ${Math.abs(diffSec)} 秒`,`-${Math.abs(diffSec)}s vs target`);

  completeEyebrow.textContent=L('沖煮完成','BREW COMPLETE');
  completeTitle.textContent=r?.name||L('本次沖煮','This brew');
  const subParts=[r?.bean,r?.roaster].filter(Boolean);
  completeSub.textContent=subParts.join(' · ');
  completeSub.hidden=!subParts.length;

  completeMetrics.replaceChildren(...[
    [L('實際時間','Actual time'),fmtClock(actualSec*1000),diffText],
    [L('粉水比','Ratio'),`1 : ${ratio}`,r?`${r.dose} g / ${statsInfo.water} g`:''],
    [L('水溫','Temp'),r?`${r.temp}°C`:'—',r?.dripper||r?.method||''],
    [L('研磨','Grind'),r?.grind?(r.grind+(r.grindUnit?' '+r.grindUnit:'')):L('依推薦','Guide'),r?.grinder||'']
  ].map(([k,v,sub])=>{
    const box=E('div');box.className='cv-complete-metric';
    const kEl=E('span',k);kEl.className='cv-cm-k';
    const vEl=E('strong',v);vEl.className='cv-cm-v';
    box.append(kEl,vEl);
    if(sub){const sEl=E('small',sub);sEl.className='cv-cm-s';box.append(sEl);}
    return box;
  }));

  const prevSameCup=findPreviousSameBeanCup(r);
  if(prevSameCup){
    btnComparePrev.hidden=false;
    btnComparePrev.textContent=L('📊 與同豆上一杯比較','📊 Compare with last cup of this bean');
  }else{
    btnComparePrev.hidden=true;
  }

  const activeExp=readActiveExperiment();
  if(activeExp){
    const expName=String(activeExp.title||activeExp.label||activeExp.variable||'').trim();
    const slotText=String(activeExp.slotLabel||activeExp.currentSlot||'').trim();
    const isBlind=Boolean(activeExp.blind||activeExp.isBlind||activeExp.mode==='blind');
    const detailText=[expName,slotText].filter(Boolean).join(' · ');
    experimentBadge.hidden=false;
    experimentBadge.textContent=isBlind
      ?L(`🧪 A/B 盲測進行中${detailText?'：'+detailText:''}（儲存後自動歸入對照實驗）`,`🧪 A/B Blind Test Active${detailText?': '+detailText:''} (auto-attaches on save)`)
      :L(`🧪 A/B 對照實驗進行中${detailText?'：'+detailText:''}（儲存後自動歸入實驗）`,`🧪 A/B Experiment Active${detailText?': '+detailText:''} (auto-attaches on save)`);
  }else{
    experimentBadge.hidden=true;
  }

  completeNote.textContent=L(
    '剛沖好的咖啡溫度較高，可先靜置片刻再慢慢品飲，或先存下紀錄待會再補評。',
    'Freshly brewed coffee opens up as it cools. Save now and taste later, or record notes whenever you are ready.'
  );
  btnSaveLater.textContent=L('先存紀錄，待會再評','Save now, taste later');
  btnStartTaste.textContent=L('開始品飲評價','Record tasting notes');

  sheetTitle.textContent=L('這杯的味道','Tasting notes');
  btnCollapseSheet.textContent=L('收合','Collapse');
  actualTitle.textContent=L('本次實測值（預填計畫值，可微調）','Actual brew values (editable)');
  actualWaterSpan.textContent=L('實際總水量 g','Actual total water g');
  actualSecSpan.textContent=L('實際滴濾秒數','Actual drawdown sec');
  if(!actualWaterInp.dataset.touched&&statsInfo.water>0)actualWaterInp.value=String(statsInfo.water);
  if(!actualSecInp.dataset.touched)actualSecInp.value=String(actualSec);
  const isShort=Boolean(r&&r._incompleteBrew);
  incompleteWrap.hidden=!isShort;
  if(!isShort)incompleteChk.checked=false;
  incompleteTxt.textContent=L('這杯時間較短（預設標記「未完成」，不計統計也不扣豆）；勾選則計入完整統計','Short brew (saved as Incomplete by default — excluded from stats & bean stock). Check to count as complete.');

  const activeBean=findActiveCatalogBean(r);
  const remAfter=activeBean?computeRemainingGramsAfterCup(activeBean,r&&r.dose):null;
  if(activeBean&&remAfter!==null&&remAfter<=5){
    autoArchiveBeanId=activeBean.id;
    autoArchiveWrap.hidden=false;
    autoArchiveTxt.textContent=L(
      `🫘 這包豆已接近清空（剩約 ${remAfter}g），儲存時順手移入「沖完的咖啡」`,
      `🫘 Bag is nearly empty (~${remAfter}g left) — move to "Finished" on save`
    );
  }else{
    autoArchiveBeanId='';
    autoArchiveWrap.hidden=true;
    autoArchiveChk.checked=false;
  }
  ratingLabel.textContent=L('整體喜歡程度','Overall enjoyment');
  strengthLabel.textContent=L('濃淡感受','Strength');
  axisTitle.textContent=L('風味結構','Taste profile');
  axisSub.textContent=L('選填，再點一次可取消','Optional, tap again to clear');
  flavorChipsLabel.textContent=L('點選風味詞（可多選）','Quick flavor notes');
  nextChipsLabel.textContent=L('常見微調方向','Quick next adjustments');

  const advSummary=advancedDetails?advancedDetails.querySelector('summary'):null;
  if(advSummary)advSummary.textContent=L('進階測量（成品重／TDS，選填）','Advanced measurements (yield / TDS, optional)');
}

function refreshView(){
  if(review.hidden){
    activeRunRef=null;
    return;
  }
  const currentRun=(typeof run!=='undefined'&&run)?run:null;
  if(currentRun!==activeRunRef){
    activeRunRef=currentRun;
    delete actualWaterInp.dataset.touched;
    delete actualSecInp.dataset.touched;
    incompleteChk.checked=false;
    autoArchiveChk.checked=false;
    autoArchiveBeanId='';
    if(window.CoffeeDiagnostic&&typeof window.CoffeeDiagnostic.resetInline==='function'){
      window.CoffeeDiagnostic.resetInline();
    }
    setSheetOpen(false);
  }
  populateCompleteCard();
  syncFromNative();
  if(sheetOpen)renderFlavorChips();
}

if(tasteTextarea)tasteTextarea.addEventListener('input',()=>{if(sheetOpen)renderFlavorChips();});
if(nextInput)nextInput.addEventListener('input',()=>{if(sheetOpen)renderNextChips();});

new MutationObserver(refreshView).observe(review,{attributes:true,attributeFilter:['hidden']});
let lastTastingLang=document.documentElement.lang;
new MutationObserver(()=>{const cur=document.documentElement.lang;if(cur===lastTastingLang)return;lastTastingLang=cur;if(!review.hidden)refreshView();}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});

function mountTastingControls(opts){
  const {container,ratingEl,strengthEl,axisEls,tasteEl,nextEl,getRecipe}=opts||{};
  if(!container)return {sync:()=>{}};

  const wrap=own(E('div'));
  wrap.className='cv-tasting-modal-block';

  // Hide raw selects & axis number inputs (kept synced in DOM for form submit)
  if(ratingEl&&ratingEl.closest('label'))ratingEl.closest('label').hidden=true;
  if(strengthEl&&strengthEl.closest('label'))strengthEl.closest('label').hidden=true;
  if(axisEls){
    for(const ax of AXIS_OPTS){
      const el=axisEls[ax.id];
      if(el&&el.closest('label'))el.closest('label').hidden=true;
    }
  }

  // 1. Stars
  const rBlock=E('div');rBlock.className='cv-tasting-block';
  const rHead=E('div');rHead.className='cv-tasting-label-row';
  const rLbl=E('span',L('整體喜歡程度','Overall enjoyment'));rLbl.className='cv-tasting-label';
  const rHint=E('span');rHint.className='cv-tasting-value-hint';
  rHead.append(rLbl,rHint);
  const sRow=E('div');sRow.className='cv-stars-row';sRow.setAttribute('role','group');
  const sBtns=[];
  for(let n=1;n<=5;n++){
    const b=E('button','★');
    b.type='button';b.className='cv-star-btn';b.dataset.value=String(n);b.setAttribute('aria-label',String(n));
    b.onclick=()=>{if(ratingEl)ratingEl.value=(ratingEl.value===String(n))?'':String(n);sync();};
    sBtns.push(b);sRow.append(b);
  }
  rBlock.append(rHead,sRow);

  // 2. Strength segmented control
  const stBlock=E('div');stBlock.className='cv-tasting-block';
  const stLbl=E('span',L('濃淡感受','Strength'));stLbl.className='cv-tasting-label';
  const stGrp=E('div');stGrp.className='cv-seg-group';stGrp.setAttribute('role','group');
  const stBtns=STRENGTH_OPTS.map(opt=>{
    const b=E('button',L(opt.zh,opt.en));
    b.type='button';b.className='cv-seg-btn';b.dataset.value=opt.val;
    b.onclick=()=>{if(strengthEl)strengthEl.value=(strengthEl.value===opt.val)?'':opt.val;sync();};
    stGrp.append(b);
    return {opt,btn:b};
  });
  stBlock.append(stLbl,stGrp);

  // 3. Taste profile 4 axes
  const axBlock=E('div');axBlock.className='cv-tasting-block';
  const axHead=E('div');axHead.className='cv-tasting-label-row';
  const axTitle=E('span',L('風味結構','Taste profile'));axTitle.className='cv-tasting-label';
  const axSub=E('span',L('選填，再點一次可取消','Optional, tap again to clear'));axSub.className='cv-tasting-sub-hint';
  axHead.append(axTitle,axSub);
  const axGrid=E('div');axGrid.className='cv-axis-grid';
  const axCtrls=AXIS_OPTS.map(ax=>{
    const row=E('div');row.className='cv-axis-row';
    const nameEl=E('span',L(ax.zh,ax.en));nameEl.className='cv-axis-name';
    const pips=E('div');pips.className='cv-axis-pips';pips.setAttribute('role','group');
    const btns=[];
    for(let v=1;v<=5;v++){
      const b=E('button',String(v));
      b.type='button';b.className='cv-axis-pip';b.dataset.value=String(v);
      b.onclick=()=>{
        const inp=axisEls&&axisEls[ax.id];
        if(!inp)return;
        inp.value=(inp.value.trim()===String(v))?'':String(v);
        sync();
      };
      btns.push(b);pips.append(b);
    }
    row.append(nameEl,pips);axGrid.append(row);
    return {ax,btns};
  });
  axBlock.append(axHead,axGrid);

  wrap.append(rBlock,stBlock,axBlock);
  container.append(wrap);

  // 4. Flavor chips right above tasteEl
  const fWrap=own(E('div'));fWrap.className='cv-chips-block';
  const fHeadRow=E('div');fHeadRow.className='cv-tasting-label-row';
  const fLbl=E('span',L('點選風味詞（可多選）','Quick flavor notes'));fLbl.className='cv-chips-label';
  const fHitBadge=E('span');fHitBadge.className='cv-tasting-value-hint';fHitBadge.hidden=true;
  const fWheelBtn=E('button',L('🎯 風味輪','🎯 Wheel'));fWheelBtn.type='button';fWheelBtn.className='cv-chip';
  const fWheelHost=E('div');fWheelHost.hidden=true;
  let modalWheelCtrl=null;
  fWheelBtn.onclick=()=>{
    const open=fWheelHost.hidden;
    fWheelHost.hidden=!open;
    fWheelBtn.classList.toggle('is-active',open);
    if(open&&window.CoffeeFlavorWheel&&typeof window.CoffeeFlavorWheel.mountWheel==='function'){
      if(!modalWheelCtrl)modalWheelCtrl=window.CoffeeFlavorWheel.mountWheel(fWheelHost,{textarea:tasteEl,onChange:drawFlavor});
      else modalWheelCtrl.refresh();
    }
  };
  fHeadRow.append(fLbl,fHitBadge,fWheelBtn);
  const fTempRow=E('div');fTempRow.className='cv-chips-list';fTempRow.style.margin='6px 0 8px';
  const fCatRow=E('div');fCatRow.className='cv-flavor-cats';
  const fList=E('div');fList.className='cv-chips-list';
  fWrap.append(fHeadRow,fWheelHost,fTempRow,fCatRow,fList);
  let modalFlavorGroup='core';
  const tasteLbl=tasteEl?tasteEl.closest('label'):null;
  if(tasteLbl&&tasteLbl.parentElement)tasteLbl.parentElement.insertBefore(fWrap,tasteLbl);

  // 5. Next-change chips right below nextEl
  const nWrap=own(E('div'));nWrap.className='cv-chips-block';
  const nLbl=E('span',L('常見微調方向','Quick next adjustments'));nLbl.className='cv-chips-label';
  const nList=E('div');nList.className='cv-chips-list';
  nWrap.append(nLbl,nList);
  const nextLbl=nextEl?nextEl.closest('label'):null;
  if(nextLbl&&nextLbl.parentElement){
    if(window.CoffeeDiagnostic&&window.CoffeeDiagnostic.mountInline){
      window.CoffeeDiagnostic.mountInline({anchorEl:nextLbl,nextEl,getRecipe});
    }
    nextLbl.after(nWrap);
  }

  function drawFlavor(){
    fCatRow.replaceChildren();
    FLAVOR_GROUPS.forEach(g=>{
      const tb=E('button',L(g.zh,g.en));
      tb.type='button';tb.className='cv-flavor-cat-btn';
      tb.setAttribute('aria-pressed',String(modalFlavorGroup===g.id));
      tb.onclick=()=>{modalFlavorGroup=g.id;drawFlavor();};
      fCatRow.append(tb);
    });
    fList.replaceChildren();
    const rec=typeof getRecipe==='function'?getRecipe():null;
    const beanNotes=parseBeanFlavors(rec);
    const current=tasteEl?tasteEl.value:'';
    const activeTokens=getTasteTokenSet(current);
    renderTempStageBar(fTempRow,tasteEl,false);
    const hit=computeBeanFlavorHitRate(current,beanNotes);
    if(hit){
      fHitBadge.hidden=false;
      fHitBadge.textContent=L(`豆袋風味命中 ${hit.matched.length}/${hit.total}（${hit.pct}%）`,`Bag notes match ${hit.matched.length}/${hit.total} (${hit.pct}%)`);
    }else{
      fHitBadge.hidden=true;
    }
    if(modalWheelCtrl&&!fWheelHost.hidden)modalWheelCtrl.refresh();
  const seen=new Set();
    if(modalFlavorGroup==='core'){
      beanNotes.forEach(note=>{
        seen.add(note);
        const b=E('button',note);
        b.type='button';b.className='cv-chip cv-chip-bean';
        const active=activeTokens.has(note);
        b.classList.toggle('is-active',active);b.setAttribute('aria-pressed',String(active));
        b.onclick=()=>{toggleTokenInField(tasteEl,note);drawFlavor();};
        fList.append(b);
      });
    }
    const grp=FLAVOR_GROUPS.find(g=>g.id===modalFlavorGroup)||FLAVOR_GROUPS[0];
    grp.items.forEach(chip=>{
      const text=L(chip.zh,chip.en);
      if(seen.has(text))return;
      seen.add(text);
      const b=E('button',text);
      b.type='button';b.className='cv-chip';
      const active=activeTokens.has(text);
      b.classList.toggle('is-active',active);b.setAttribute('aria-pressed',String(active));
      b.onclick=()=>{toggleTokenInField(tasteEl,text);drawFlavor();};
      fList.append(b);
    });
  }

  function drawNext(){
    nList.replaceChildren();
    const stVal=strengthEl?strengthEl.value:'剛好';
    const current=(nextEl?nextEl.value:'').trim();
    const ordered=[...NEXT_CHIPS].sort((a,b)=>(a.bias===stVal?0:1)-(b.bias===stVal?0:1));
    ordered.forEach(chip=>{
      const text=L(chip.zh,chip.en);
      const b=E('button',text);
      b.type='button';b.className='cv-chip';
      const active=current===text;
      b.classList.toggle('is-active',active);b.setAttribute('aria-pressed',String(active));
      b.onclick=()=>{if(nextEl)nextEl.value=active?'':text;drawNext();};
      nList.append(b);
    });
  }

  function sync(){
    const rv=Number(ratingEl?ratingEl.value:0);
    sBtns.forEach(b=>{
      const n=Number(b.dataset.value);
      b.classList.toggle('is-on',rv>0&&n<=rv);
      b.setAttribute('aria-pressed',String(rv>0&&n===rv));
    });
    rHint.textContent=rv>0
      ?((document.documentElement.lang==='en'?RATING_LABELS_EN:RATING_LABELS_ZH)[rv]||'')
      :L('未評分（選填）','Unrated (optional)');
    const sv=strengthEl?strengthEl.value:'';
    stBtns.forEach(({opt,btn})=>{
      const active=!!sv&&opt.val===sv;
      btn.classList.toggle('is-active',active);
      btn.setAttribute('aria-pressed',String(active));
    });
    axCtrls.forEach(({ax,btns})=>{
      const v=Number(axisEls&&axisEls[ax.id]?axisEls[ax.id].value:0);
      btns.forEach(b=>{
        const n=Number(b.dataset.value);
        b.classList.toggle('is-selected',v>0&&n===v);
        b.classList.toggle('is-filled',v>0&&n<=v);
        b.setAttribute('aria-pressed',String(v>0&&n===v));
      });
    });
    drawFlavor();
    drawNext();
  }

  if(tasteEl)tasteEl.addEventListener('input',drawFlavor);
  if(nextEl)nextEl.addEventListener('input',drawNext);
  sync();
  return {sync};
}

actualWaterInp.addEventListener('input',()=>{actualWaterInp.dataset.touched='1';if(window.CoffeeDiagnostic&&window.CoffeeDiagnostic.refreshInline)window.CoffeeDiagnostic.refreshInline();});
actualSecInp.addEventListener('input',()=>{actualSecInp.dataset.touched='1';if(window.CoffeeDiagnostic&&window.CoffeeDiagnostic.refreshInline)window.CoffeeDiagnostic.refreshInline();});

window.CoffeeTastingUI={
  refresh:refreshView,
  openSheet:()=>setSheetOpen(true),
  resetSheet:()=>{clearCoolDownTimers();activeRunRef=null;delete actualWaterInp.dataset.touched;delete actualSecInp.dataset.touched;actualWaterInp.value='';actualSecInp.value='';incompleteChk.checked=false;autoArchiveChk.checked=false;autoArchiveBeanId='';autoArchiveWrap.hidden=true;experimentBadge.hidden=true;if(window.CoffeeDiagnostic&&typeof window.CoffeeDiagnostic.resetInline==='function')window.CoffeeDiagnostic.resetInline();setSheetOpen(false);},
  mountTastingControls,
  computeBeanFlavorHitRate,
  toggleTokenInField,
  getTasteTokenSet,
  FLAVOR_GROUPS
};
refreshView();
})();
