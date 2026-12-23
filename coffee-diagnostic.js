(function(){
'use strict';
const SYMPTOMS=[
 {id:'sour',zh:'尖酸／太酸',en:'Sharp / sour'},
 {id:'bitter',zh:'苦味重',en:'Bitter'},
 {id:'astringent',zh:'澀口／乾口',en:'Astringent / dry'},
 {id:'weak',zh:'水感／太淡',en:'Watery / weak'},
 {id:'heavy',zh:'濃重／厚悶',en:'Heavy / muddy'},
 {id:'flat',zh:'空洞／沒香氣',en:'Flat / muted'},
 {id:'fast',zh:'流速太快',en:'Drained too fast'},
 {id:'slow',zh:'阻塞／太慢',en:'Choked / too slow'}
];

function clamp(v,min,max){return Math.max(min,Math.min(max,v));}

function fmtSec(s){
 const n=Math.max(0,Math.round(Number(s)||0));
 return `${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`;
}

function diagnose(selected,ctx={}){
 const set=new Set(Array.isArray(selected)?selected:[]);
 if(!set.size)return null;
 const temp=Number.isFinite(Number(ctx.temp))?Number(ctx.temp):92;
 const ratio=Number.isFinite(Number(ctx.ratio))&&Number(ctx.ratio)>0?Number(ctx.ratio):16;
 const actualSec=Number.isFinite(Number(ctx.actualSec))&&Number(ctx.actualSec)>0?Math.round(Number(ctx.actualSec)):null;
 const targetSec=Number.isFinite(Number(ctx.targetSec))&&Number(ctx.targetSec)>0?Math.round(Number(ctx.targetSec)):null;
 const roastDays=Number.isFinite(Number(ctx.roastDays))&&Number(ctx.roastDays)>=0?Math.floor(Number(ctx.roastDays)):null;
 const method=String(ctx.method||'手沖');
 const isAero=method==='愛樂壓';
 const en=ctx.lang==='en';
 const T=(a,b)=>en?b:a;

 const tips=[];
 const push=(prio,key,title,why,nextText,action=null)=>{
  if(tips.some(x=>x.key===key))return;
  tips.push({prio,key,title,why,nextText,action});
 };

 const has=id=>set.has(id);
 const isFastActual=Boolean(actualSec&&targetSec&&targetSec>=60&&actualSec<targetSec*0.75);
 const isSlowActual=Boolean(actualSec&&targetSec&&targetSec>=60&&actualSec>targetSec*1.25);

 // Real-data high-signal diagnostics first
 if(isFastActual&&(has('sour')||has('weak')||has('flat'))){
  push(105,'finer',
   T(`這杯 ${fmtSec(actualSec)} 就滴完（遠快於目標 ${fmtSec(targetSec)}），優先調細研磨 1–2 格`,`Finished in ${fmtSec(actualSec)} vs ${fmtSec(targetSec)} target — grind 1–2 clicks finer`),
   T(`實際時間比計畫快了 ${targetSec-actualSec} 秒，水流太快造成萃取不足，先磨細拉長接觸時間最準確。`,`Drawdown was ${targetSec-actualSec}s faster than planned, causing under-extraction. Grinding finer fixes contact time directly.`),
   T(`磨細 1–2 格（實際 ${fmtSec(actualSec)} 太快，目標 ${fmtSec(targetSec)}）`,`Grind 1–2 clicks finer (${fmtSec(actualSec)} too fast vs ${fmtSec(targetSec)})`)
  );
 }
 if(isSlowActual&&(has('bitter')||has('astringent')||has('heavy'))){
  push(105,'coarser',
   T(`這杯拖到 ${fmtSec(actualSec)}（比目標 ${fmtSec(targetSec)} 慢 ${actualSec-targetSec} 秒），優先調粗研磨 1–2 格`,`Took ${fmtSec(actualSec)} (+${actualSec-targetSec}s vs ${fmtSec(targetSec)} target) — grind 1–2 clicks coarser`),
   T('實際滴濾時間明顯拉長，通常是細粉阻塞導致尾段過萃苦澀。','Significantly longer drawdown indicates fines choking and tail over-extraction.'),
   T(`磨粗 1–2 格（實際 ${fmtSec(actualSec)} 偏慢，目標 ${fmtSec(targetSec)}）`,`Grind 1–2 clicks coarser (${fmtSec(actualSec)} slow vs ${fmtSec(targetSec)})`)
  );
 }
 if(roastDays!==null&&roastDays>=45&&(has('sour')||has('flat')||has('weak'))){
  const targetRatio=clamp(Math.round(ratio)-1,14,17);
  push(96,'aged-bean',
   T(`豆子已烘 ${roastDays} 天（偏老豆），可改濃至 1:${targetRatio} 或提高粉量`,`Bean is ${roastDays} days off roast — try tightening ratio to 1:${targetRatio}`),
   T(`超過 45 天的豆子芳香物質已明顯流失，空洞或尖酸感往往來自老化，不一定是手法問題。`,`After 45 days off roast, muted aroma or hollow acidity often comes from staling rather than pouring error.`),
   T(`老豆（${roastDays}天）改濃至 1:${targetRatio}`,`Aged bean (${roastDays}d): tighten to 1:${targetRatio}`),
   {kind:'ratio',target:targetRatio}
  );
 }
 if(roastDays!==null&&roastDays<=3&&(has('sour')||has('astringent')||has('flat'))){
  push(94,'fresh-degas',
   T(`豆子剛烘 ${roastDays} 天（排氣旺盛），先拉長悶蒸 15 秒`,`Very fresh (${roastDays}d off roast) — extend bloom by 15s`),
   T('二氧化碳還沒排完會阻礙水穿透粉層，造成萃取不均或尖澀。','Heavy CO2 degassing blocks water contact and causes uneven extraction.'),
   T(`剛烘 ${roastDays} 天，悶蒸延長 15 秒`,`Fresh bean (${roastDays}d): extend bloom +15s`)
  );
 }

 // Combined high-signal cases first
 if(has('slow')&&(has('bitter')||has('astringent'))){
  push(100,'coarser',
   T('磨粗一點（調粗 1–2 格）','Grind coarser (1–2 clicks)'),
   T('流速偏慢又伴隨苦澀，通常是細粉塞住濾紙造成過度萃取。','Slow drawdown with bitterness/dryness usually signals over-extraction from fines clogging.'),
   T('磨粗 1–2 格','Grind 1–2 clicks coarser')
  );
  push(65,'less-agit',
   T('減少攪拌與繞大圈，改穩柔注水','Reduce agitation & pour gentler'),
   T('過多擾動會把細粉沖向濾紙壁面，讓尾段拖慢變澀。','Heavy agitation pushes fines to the filter wall and slows the tail.'),
   T('減少擾動，水流放柔','Pour gentler with less agitation')
  );
 }

 if(has('fast')&&(has('sour')||has('weak'))){
  push(100,'finer',
   T('磨細一點（調細 1–2 格）','Grind finer (1–2 clicks)'),
   T('水流太快通過粉層，接觸時間不足導致萃取不夠、偏酸偏淡。','Water rushed through the bed too quickly, leaving the brew under-extracted.'),
   T('磨細 1–2 格','Grind 1–2 clicks finer')
  );
 }

 if(has('astringent')&&has('fast')){
  push(98,'channeling',
   T('先修通道效應（注水均勻、輕搖整平）','Fix channeling (even pours & gentle swirl)'),
   T('流速快卻喝到乾澀，代表部分水流走捷徑造成局部過萃。','Fast drawdown with dryness means water found shortcuts through the bed.'),
   T('注水更均勻，悶蒸後輕晃粉床','Pour evenly and swirl gently after bloom')
  );
 }

 if(has('sour')){
  if(temp<=93&&!isAero){
   const nextTemp=clamp(Math.round((temp+2)*2)/2,80,99);
   push(temp<=89?90:74,'temp-up',
    T(`目前水溫 ${temp}°C，建議提高至 ${nextTemp}°C`,`Current temp is ${temp}°C — raise to ${nextTemp}°C`),
    T(`這杯水溫 ${temp}°C，提高 2°C 能更快帶出甜感、柔化尖酸。`,`Raising water temp from ${temp}°C to ${nextTemp}°C unlocks sweetness and softens sharp acidity.`),
    T(`水溫由 ${temp}°C 升至 ${nextTemp}°C`,`Raise temp ${temp}°C → ${nextTemp}°C`),
    {kind:'temp',target:nextTemp,delta:+2}
   );
  }
  push(84,'finer',
   T('磨細一點（調細 1–2 格）','Grind finer (1–2 clicks)'),
   T('尖酸通常代表萃取不足，稍微磨細能提高萃取率與甜感平衡。','Sharp acidity usually indicates under-extraction; grinding finer boosts sweetness and balance.'),
   T('磨細 1–2 格','Grind 1–2 clicks finer')
  );
  push(55,'bloom-longer',
   T('拉長悶蒸 10–15 秒','Extend bloom by 10–15s'),
   T('讓粉層充分排氣浸潤，後段萃取會更均勻圓潤。','Complete degassing helps subsequent pours extract more evenly.'),
   T('悶蒸延長 10 秒','Extend bloom by 10s')
  );
 }

 if(has('bitter')){
  if(temp>=91){
   const nextTemp=clamp(Math.round((temp-2)*2)/2,78,98);
   push(temp>=93?92:74,'temp-down',
    T(`目前水溫 ${temp}°C，建議降至 ${nextTemp}°C`,`Current temp is ${temp}°C — lower to ${nextTemp}°C`),
    T(`這杯水溫 ${temp}°C，降 2°C 是最容易保留香氣又壓下苦韻的方法。`,`Lowering temp from ${temp}°C to ${nextTemp}°C tames bitterness safely.`),
    T(`水溫由 ${temp}°C 降至 ${nextTemp}°C`,`Lower temp ${temp}°C → ${nextTemp}°C`),
    {kind:'temp',target:nextTemp,delta:-2}
   );
  }
  push(85,'coarser',
   T('磨粗一點（調粗 1–2 格）','Grind coarser (1–2 clicks)'),
   T('苦味重通常是過萃，稍微磨粗可縮短接觸時間、讓尾韻變乾淨。','Bitterness often means over-extraction; grinding coarser cleans up the finish.'),
   T('磨粗 1–2 格','Grind 1–2 clicks coarser')
  );
 }

 if(has('astringent')){
  push(82,'temp-down',
   T(`水溫降低 2°C（至 ${clamp(Math.round((temp-2)*2)/2,78,98)}°C）`,`Lower water temp -2°C (to ${clamp(Math.round((temp-2)*2)/2,78,98)}°C)`),
   T('乾澀感常來自尾段高溫過萃，降溫或最後 20% 提早結束能明顯改善。','Astringency often comes from tail over-extraction; cooler water smooths it out.'),
   T(`水溫降至 ${clamp(Math.round((temp-2)*2)/2,78,98)}°C`,`Lower temp to ${clamp(Math.round((temp-2)*2)/2,78,98)}°C`),
   {kind:'temp',target:clamp(Math.round((temp-2)*2)/2,78,98),delta:-2}
  );
  push(72,'less-agit',
   T('減少尾段攪拌，改小水流中心注水','Pour gently at center in the final stage'),
   T('降低最後一段的水流衝擊，能避免把粉壁上的雜澀味洗出來。','Gentle finishing pours avoid washing astringent compounds from the filter wall.'),
   T('尾段改小水流，不攪拌','Use gentle center pour at the end')
  );
 }

 if(has('weak')){
  const baseRatio=Number.isFinite(Number(ctx.lastRatio))&&Number(ctx.lastRatio)>0?Number(ctx.lastRatio):ratio;
  const targetRatio=clamp(Math.round(baseRatio)-1,14,17);
  const lastRatioLabel=Number.isFinite(Number(ctx.lastRatio))&&Number(ctx.lastRatio)>0?`1:${Math.round(Number(ctx.lastRatio)*10)/10}`:'';
  if(baseRatio>14.5){
   push(88,'ratio-shorter',
    lastRatioLabel
     ?T(`上次 ${lastRatioLabel} 偏水感，這次可試 1:${targetRatio}`,`Last cup was ${lastRatioLabel} & watery — try 1:${targetRatio}`)
     :T(`粉水比改濃一點（調整為 1:${targetRatio}）`,`Tighten brew ratio to 1:${targetRatio}`),
    T('水感明顯時，直接增加粉量或減少總水量（縮短比例）最有效。','Watery cups are solved most directly by shortening the brew ratio.'),
    T(`粉水比調整為 1:${targetRatio}`,`Adjust ratio to 1:${targetRatio}`),
    {kind:'ratio',target:targetRatio}
   );
  }
  push(70,'finer',
   T('磨細一點（提升濃度與甜感）','Grind finer (boost body & sweetness)'),
   T('如果不想改粉水比，微微磨細也能讓口感更飽滿。','If keeping the same ratio, a finer grind lifts body and sweetness.'),
   T('磨細 1–2 格','Grind 1–2 clicks finer')
  );
 }

 if(has('heavy')){
  const targetRatio=clamp(Math.round(ratio)+1,15,18);
  if(ratio<17.5){
   push(88,'ratio-longer',
    T(`粉水比拉長一點（調整為 1:${targetRatio}）`,`Lengthen brew ratio to 1:${targetRatio}`),
    T('覺得太濃悶重時，把總比例拉長 1 倍率（或後加 20–30g 熱水）最直覺。','A longer ratio (or a small bypass) opens up heavy, muddy brews.'),
    T(`粉水比調整為 1:${targetRatio}`,`Adjust ratio to 1:${targetRatio}`),
    {kind:'ratio',target:targetRatio}
   );
  }
  push(62,'coarser',
   T('稍微磨粗，讓風味更透明乾淨','Grind slightly coarser for clarity'),
   T('略粗的粉徑能降低阻力，層次感會更拉開。','Slightly coarser grinding increases clarity and separation.'),
   T('磨粗 1 格','Grind 1 click coarser')
  );
 }

 if(has('flat')){
  const nextTemp=clamp(Math.round((temp+2)*2)/2,80,99);
  push(78,'temp-up-flat',
   T(`試著提高水溫 2°C（至 ${nextTemp}°C）`,`Try raising water temp +2°C (to ${nextTemp}°C)`),
   T('香氣悶住不開時，稍微提高水溫能幫忙打開前段花果香。','Slightly hotter water helps volatile aromatics open up.'),
   T(`水溫升至 ${nextTemp}°C`,`Raise temp to ${nextTemp}°C`),
   {kind:'temp',target:nextTemp,delta:+2}
  );
  push(58,'fresh-check',
   T('確認豆子烘焙日與是否需要調整悶蒸','Check roast freshness & bloom'),
   T('過新鮮或放太久的豆子都容易感覺空洞，可試著調整悶蒸時間 10–15 秒。','Very fresh or aged beans can taste muted; adjust bloom duration.'),
   T('確認豆齡，並延長悶蒸 10 秒','Check bean freshness & extend bloom')
  );
 }

 if(has('fast')&&tips.length<2){
  push(75,'finer',
   T('磨細一點（調細 1–2 格）','Grind finer (1–2 clicks)'),
   T('拉長萃取時間讓水流更穩定。','Slowing the drawdown slightly gives more even extraction.'),
   T('磨細 1–2 格','Grind 1–2 clicks finer')
  );
 }

 if(has('slow')&&tips.length<2){
  push(75,'coarser',
   T('磨粗一點（調粗 1–2 格）','Grind coarser (1–2 clicks)'),
   T('避免細粉堆積阻塞，讓整體滴濾更順暢。','Reduces clogging for a cleaner, faster drawdown.'),
   T('磨粗 1–2 格','Grind 1–2 clicks coarser')
  );
 }

 tips.sort((a,b)=>b.prio-a.prio);
 return{primary:tips[0],alternatives:tips.slice(1,3)};
}

if(typeof module!=='undefined'&&module.exports)module.exports={SYMPTOMS,diagnose};
if(typeof document==='undefined'||window.CoffeeDiagnostic)return;

const $=id=>document.getElementById(id);
const L=(a,b)=>document.documentElement.lang==='en'?b:a;
const E=(t,txt)=>{const x=document.createElement(t);if(txt!==undefined)x.textContent=txt;return x;};
const own=x=>{x.setAttribute('data-coffee-user-text','true');return x;};

function findLastMatchingCup(r){
 if(!r||typeof db==='undefined'||!Array.isArray(db.cups)||!db.cups.length)return null;
 return db.cups.find(c=>c&&c.recipe&&((r.bean&&c.recipe.bean===r.bean)||(r.name&&c.recipe.name===r.name)))||db.cups[0]||null;
}

function readCtx(recipe){
 const r=recipe||(typeof run!=='undefined'&&run?run:typeof read==='function'?read():null);
 if(!r)return{temp:92,ratio:16,method:'手沖',lang:document.documentElement.lang};
 const pm=typeof m==='function'?m(r):{water:0,totalInput:0,postIce:0,total:0};
 const isActiveRun=Boolean(typeof run!=='undefined'&&run&&(!recipe||recipe===run));
 const actualWaterEl=isActiveRun?document.getElementById('actualWaterInput'):null;
 const actualWaterVal=actualWaterEl&&actualWaterEl.value!==''?Number(actualWaterEl.value):null;
 const effWater=(Number.isFinite(actualWaterVal)&&actualWaterVal>0)?actualWaterVal:(pm.postIce>0?pm.totalInput:pm.water);
 const ratio=r.dose>0?effWater/r.dose:16;
 const lastCup=findLastMatchingCup(r);
 let lastRatio=null;
 if(!isActiveRun&&lastCup&&lastCup.recipe&&lastCup.recipe.dose>0&&typeof m==='function'){
  const lm=m(lastCup.recipe);
  const w=Number(lastCup.actualWater)>0?Number(lastCup.actualWater):(lm.postIce>0?lm.totalInput:lm.water);
  if(w>0)lastRatio=w/lastCup.recipe.dose;
 }
 const actualSecEl=isActiveRun?document.getElementById('actualSecondsInput'):null;
 let actualSec=null;
 if(isActiveRun){
  if(actualSecEl&&actualSecEl.dataset&&actualSecEl.dataset.touched&&actualSecEl.value!==''&&Number(actualSecEl.value)>=0)actualSec=Math.round(Number(actualSecEl.value));
  else if(typeof ms!=='undefined'&&Number(ms)>0)actualSec=Math.round(ms/1000);
  else if(actualSecEl&&actualSecEl.value!==''&&Number(actualSecEl.value)>0)actualSec=Math.round(Number(actualSecEl.value));
 }else if(lastCup&&Number(lastCup.seconds)>0){
  actualSec=Number(lastCup.seconds);
 }
 let roastDays=null;
 const beanDate=r.roastDate||(typeof db!=='undefined'&&db.beanCatalog&&Array.isArray(db.beanCatalog.items)&&r.bean?(db.beanCatalog.items.find(b=>b&&b.bean===r.bean)?.roastDate||''):'');
 if(beanDate){
  const t=Date.parse(beanDate+'T00:00:00');
  if(Number.isFinite(t)){const d=Math.floor((Date.now()-t)/86400000);if(d>=0)roastDays=d;}
 }
 return{temp:r.temp,ratio,lastRatio,actualSec,targetSec:pm.total||null,roastDays,lastNext:lastCup?String(lastCup.next||'').trim():'',lastStrength:lastCup?String(lastCup.strength||''):'',method:r.method,roast:r.roast,lang:document.documentElement.lang};
}

function applyActionToCurrentRecipe(action){
 if(!action)return false;
 if(typeof run!=='undefined'&&run){
  if(typeof msg==='function')msg(L('沖煮計時中無法修改配方，請結束或重設後再調整','Cannot modify recipe during active brew'));
  return false;
 }
 if(typeof read!=='function'||typeof fill!=='function')return false;
 const cur=read();
 if(action.kind==='temp'){
  const next=JSON.parse(JSON.stringify(cur));
  next.temp=clamp(action.target,60,100);
  if(typeof noUndo==='function')noUndo();
  fill(next);
  if(typeof msg==='function')msg(L(`已將目前配方水溫改為 ${next.temp}°C（記得儲存配方）`,`Updated recipe temp to ${next.temp}°C (save to keep)`));
  return true;
 }
 if(action.kind==='ratio'&&typeof window.CoffeeScaleRecipeByRatio==='function'){
  const scaled=window.CoffeeScaleRecipeByRatio(cur,action.target);
  if(!scaled){
   if(typeof msg==='function')msg(L('縮放後超出範圍','Scaled amounts out of range'));
   return false;
  }
  if(typeof noUndo==='function')noUndo();
  fill(scaled);
  if(typeof msg==='function')msg(L(`已將目前配方調整為 1:${action.target}（記得儲存配方）`,`Updated recipe ratio to 1:${action.target} (save to keep)`));
  return true;
 }
 return false;
}

function buildDiagnosticBody({onFillNext,getRecipe,compact=false}={}){
 const wrap=own(E('div'));
 wrap.className='cv-diag-body'+(compact?' is-compact':'');
 const selected=new Set();

 const hint=E('p',L('點選這杯喝到的問題（可複選），建議一次只改一件事：','Select what tasted off (multi-select). Change one thing at a time:'));
 hint.className='cv-diag-hint';

 const chips=E('div');chips.className='cv-diag-chips';
 const out=E('div');out.className='cv-diag-result';out.hidden=true;

 const renderResult=()=>{
  const res=diagnose([...selected],readCtx(typeof getRecipe==='function'?getRecipe():null));
  if(!res){out.hidden=true;out.replaceChildren();return;}
  out.hidden=false;
  out.replaceChildren();

  const card=E('div');card.className='cv-diag-card';
  const k=E('span',L('優先建議（只改這一件）','Primary tweak (change one thing)'));k.className='cv-diag-kicker';
  const t=E('strong',res.primary.title);t.className='cv-diag-title';
  const w=E('p',res.primary.why);w.className='cv-diag-why';
  card.append(k,t,w);

  const acts=E('div');acts.className='cv-diag-actions';
  if(typeof onFillNext==='function'){
   const fillBtn=E('button',L('填入「下次只改一件事」','Fill "Next change"'));
   fillBtn.type='button';fillBtn.className='cv-diag-btn-primary';
   fillBtn.onclick=()=>{
    onFillNext(res.primary.nextText);
    if(typeof msg==='function')msg(L('已填入：','Filled: ')+res.primary.nextText);
   };
   acts.append(fillBtn);
  }
  if(res.primary.action){
   const label=res.primary.action.kind==='temp'
    ?L(`直接改配方水溫 → ${res.primary.action.target}°C`,`Set recipe temp → ${res.primary.action.target}°C`)
    :L(`直接改配方比例 → 1:${res.primary.action.target}`,`Set recipe ratio → 1:${res.primary.action.target}`);
   const appBtn=E('button',label);
   appBtn.type='button';appBtn.className='cv-diag-btn-sec';
   appBtn.onclick=()=>applyActionToCurrentRecipe(res.primary.action);
   acts.append(appBtn);
  }
  if(acts.children.length)card.append(acts);
  out.append(card);

  if(res.alternatives.length){
   const altBox=E('div');altBox.className='cv-diag-alts';
   const altLbl=E('span',L('其他可能方向','Also consider'));altLbl.className='cv-diag-alt-label';
   altBox.append(altLbl);
   res.alternatives.forEach(a=>{
    const row=E('div');row.className='cv-diag-alt-row';
    const txt=E('span',a.title);
    row.append(txt);
    if(typeof onFillNext==='function'){
     const b=E('button',L('改填這個','Use this'));b.type='button';b.className='cv-diag-alt-btn';
     b.onclick=()=>{onFillNext(a.nextText);if(typeof msg==='function')msg(L('已填入：','Filled: ')+a.nextText);};
     row.append(b);
    }
    altBox.append(row);
   });
   out.append(altBox);
  }
 };

 SYMPTOMS.forEach(sym=>{
  const b=E('button',L(sym.zh,sym.en));
  b.type='button';b.className='cv-chip';
  b.setAttribute('aria-pressed','false');
  b.onclick=()=>{
   if(selected.has(sym.id))selected.delete(sym.id);
   else selected.add(sym.id);
   const on=selected.has(sym.id);
   b.classList.toggle('is-active',on);
   b.setAttribute('aria-pressed',String(on));
   renderResult();
  };
  chips.append(b);
 });

 wrap.append(hint,chips,out);
 wrap._reset=()=>{
  selected.clear();
  chips.querySelectorAll('button').forEach(btn=>{
   btn.classList.remove('is-active');
   btn.setAttribute('aria-pressed','false');
  });
  out.replaceChildren();
  out.hidden=true;
 };
 wrap._refresh=()=>{if(selected.size)renderResult();};
 return wrap;
}

const inlineControllers=[];
function mountInline({anchorEl,nextEl,getRecipe}){
 if(!anchorEl)return null;
 const det=own(E('details'));det.className='cv-diag-details';
 const sum=E('summary',L('不確定怎麼調？點症狀診斷','Not sure what to tweak? Diagnose by taste'));
 const body=buildDiagnosticBody({
  compact:true,
  getRecipe,
  onFillNext:txt=>{
   if(!nextEl)return;
   nextEl.value=txt;
   nextEl.dispatchEvent(new Event('input',{bubbles:true}));
  }
 });
 det.append(sum,body);
 anchorEl.before(det);
 const ctrl={
  el:det,
  reset:()=>{det.open=false;if(body._reset)body._reset();},
  refresh:()=>{if(body._refresh)body._refresh();}
 };
 inlineControllers.push(ctrl);
 return det;
}
function resetInline(){
 for(let i=inlineControllers.length-1;i>=0;i--){
  if(!inlineControllers[i].el.isConnected){inlineControllers.splice(i,1);continue;}
  inlineControllers[i].reset();
 }
}
function refreshInline(){
 for(const c of inlineControllers)if(c.el.isConnected)c.refresh();
}

let dlg=null;
function openDialog(opts={}){
 if(!dlg){
  dlg=own(E('dialog'));
  dlg.id='cvDiagnosticDialog';
  dlg.className='workspace-dialog cv-diag-dialog';
  dlg.onclick=e=>{if(e.target===dlg)dlg.close();};
  document.body.append(dlg);
 }
 dlg.replaceChildren();
 const head=E('div');head.className='cv-quick-head';
 const h3=E('h3',L('萃取診斷小幫手','Extraction Diagnostic'));
 const close=E('button',L('關閉','Close'));close.type='button';close.onclick=()=>dlg.close();
 head.append(h3,close);

 const body=buildDiagnosticBody({
  compact:false,
  getRecipe:opts.getRecipe,
  onFillNext:opts.onFillNext
 });
 const foot=E('p',L('提示：每次調整後建議試沖一杯並記錄結果，最容易找出穩定好喝的甜蜜點。','Tip: Change one variable per brew and log it to dial in consistently.'));
 foot.className='hint';foot.style.margin='12px 0 0';
 dlg.append(head,body,foot);
 dlg.showModal();
}

window.CoffeeDiagnostic={SYMPTOMS,diagnose,mountInline,resetInline,refreshInline,openDialog};
})();
