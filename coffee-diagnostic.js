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
 const hasTemp=ctx.temp!==null&&ctx.temp!==undefined&&ctx.temp!==''&&Number.isFinite(Number(ctx.temp));
 const temp=hasTemp?Number(ctx.temp):null;
 const hasRatio=ctx.ratio!==null&&ctx.ratio!==undefined&&ctx.ratio!==''&&Number.isFinite(Number(ctx.ratio))&&Number(ctx.ratio)>0;
 const ratio=hasRatio?Math.round(Number(ctx.ratio)*10)/10:null;
 const actualSec=ctx.actualSec!==null&&ctx.actualSec!==undefined&&Number.isFinite(Number(ctx.actualSec))&&Number(ctx.actualSec)>0?Math.round(Number(ctx.actualSec)):null;
 const targetSec=ctx.targetSec!==null&&ctx.targetSec!==undefined&&Number.isFinite(Number(ctx.targetSec))&&Number(ctx.targetSec)>0?Math.round(Number(ctx.targetSec)):null;
 const roastDays=ctx.roastDays!==null&&ctx.roastDays!==undefined&&Number.isFinite(Number(ctx.roastDays))&&Number(ctx.roastDays)>=0?Math.floor(Number(ctx.roastDays)):null;
 const grind=typeof ctx.grind==='string'?ctx.grind.trim():'';
 const method=String(ctx.method||'手沖');
 const isAero=method==='愛樂壓';
 const en=ctx.lang==='en';
 const T=(a,b)=>en?b:a;

 // Build factual reference of THIS cup's actual recorded metrics (never fabricate missing ones)
 const factParts=[];
 const missingParts=[];
 if(actualSec!==null&&targetSec!==null){
  const diff=actualSec-targetSec;
  const cmp=Math.abs(diff)<=5?T('接近目標','on target'):diff<0?T(`快 ${Math.abs(diff)} 秒`,`${Math.abs(diff)}s faster`):T(`慢 ${diff} 秒`,`${diff}s slower`);
  factParts.push(T(`總時間 ${fmtSec(actualSec)}（目標 ${fmtSec(targetSec)}，${cmp}）`,`Time ${fmtSec(actualSec)} (target ${fmtSec(targetSec)}, ${cmp})`));
 }else if(actualSec!==null){
  factParts.push(T(`總時間 ${fmtSec(actualSec)}`,`Time ${fmtSec(actualSec)}`));
 }else{
  missingParts.push(T('實測時間','actual time'));
 }
 if(temp!==null)factParts.push(T(`水溫 ${temp}°C`,`Temp ${temp}°C`));
 else missingParts.push(T('水溫','temp'));
 if(ratio!==null)factParts.push(T(`粉水比 1:${ratio.toFixed(1)}`,`Ratio 1:${ratio.toFixed(1)}`));
 else missingParts.push(T('粉水比','ratio'));
 if(roastDays!==null)factParts.push(T(`豆齡 ${roastDays} 天`,`Bean age ${roastDays}d`));
 else missingParts.push(T('烘焙日／豆齡','roast date'));
 if(grind)factParts.push(T(`研磨 ${grind}`,`Grind ${grind}`));
 else missingParts.push(T('研磨刻度','grind setting'));

 const factSummary=factParts.length?T('本杯實測：','This cup: ')+factParts.join(' · '):T('本杯尚無實測參數','No measured parameters recorded');
 const missingSummary=missingParts.length?T('未記錄：','Not recorded: ')+missingParts.join(T('、',', ')):'';
 const briefRef=T(
  `本杯${actualSec!==null?` ${fmtSec(actualSec)}`+(targetSec!==null?`（目標 ${fmtSec(targetSec)}）`:''):'（未記時間）'}${temp!==null?`、水溫 ${temp}°C`:'（未記水溫）'}${ratio!==null?`、1:${ratio.toFixed(1)}`:''}${grind?`、研磨 ${grind}`:''}${roastDays!==null?`、豆齡 ${roastDays} 天`:''}`,
  `This cup (${actualSec!==null?fmtSec(actualSec)+(targetSec!==null?` vs ${fmtSec(targetSec)}`:''):'time unrecorded'}, ${temp!==null?`${temp}°C`:'temp unrecorded'}${ratio!==null?`, 1:${ratio.toFixed(1)}`:''}${grind?`, grind ${grind}`:''}${roastDays!==null?`, ${roastDays}d off roast`:''})`
 );
 const grindTag=grind?T(`（目前 ${grind}）`,` (current ${grind})`):'';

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
   T(`這杯 ${fmtSec(actualSec)} 就滴完（目標 ${fmtSec(targetSec)}），優先調細研磨 1–2 格${grindTag}`,`Finished in ${fmtSec(actualSec)} vs ${fmtSec(targetSec)} target — grind 1–2 clicks finer${grindTag}`),
   T(`${briefRef}：實際比目標快 ${targetSec-actualSec} 秒，水流偏快造成萃取不足，先磨細 1–2 格拉長接觸時間最直接。`,`${briefRef}: drawdown was ${targetSec-actualSec}s faster than planned, causing under-extraction. Grinding 1–2 clicks finer fixes contact time directly.`),
   T(`磨細 1–2 格${grindTag}（本杯 ${fmtSec(actualSec)} 太快，目標 ${fmtSec(targetSec)}）`,`Grind 1–2 clicks finer${grindTag} (${fmtSec(actualSec)} fast vs ${fmtSec(targetSec)})`),
   {kind:'grind',delta:-1}
  );
 }
 if(isSlowActual&&(has('bitter')||has('astringent')||has('heavy'))){
  push(105,'coarser',
   T(`這杯拖到 ${fmtSec(actualSec)}（比目標 ${fmtSec(targetSec)} 慢 ${actualSec-targetSec} 秒），優先調粗研磨 1–2 格${grindTag}`,`Took ${fmtSec(actualSec)} (+${actualSec-targetSec}s vs ${fmtSec(targetSec)} target) — grind 1–2 clicks coarser${grindTag}`),
   T(`${briefRef}：實際滴濾明顯拉長，通常是細粉阻塞導致尾段過萃苦澀，先調粗 1–2 格改善流速。`,`${briefRef}: significantly longer drawdown indicates fines choking and tail over-extraction; grind 1–2 clicks coarser.`),
   T(`磨粗 1–2 格${grindTag}（本杯 ${fmtSec(actualSec)} 偏慢，目標 ${fmtSec(targetSec)}）`,`Grind 1–2 clicks coarser${grindTag} (${fmtSec(actualSec)} slow vs ${fmtSec(targetSec)})`),
   {kind:'grind',delta:+1}
  );
 }
 if(roastDays!==null&&roastDays>=45&&(has('sour')||has('flat')||has('weak'))){
  const targetRatio=ratio!==null?clamp(Math.round(ratio)-1,14,17):15;
  push(96,'aged-bean',
   T(`豆子已烘 ${roastDays} 天（偏老豆），可改濃至 1:${targetRatio} 或提高粉量`,`Bean is ${roastDays} days off roast — try tightening ratio to 1:${targetRatio}`),
   T(`${briefRef}：超過 45 天的豆子芳香物質已明顯流失，空洞或尖酸感往往來自老化，改濃至 1:${targetRatio} 可補回厚實感。`,`${briefRef}: after 45 days off roast, muted aroma or hollow acidity often comes from staling; tightening to 1:${targetRatio} restores body.`),
   T(`老豆（${roastDays}天）改濃至 1:${targetRatio}`,`Aged bean (${roastDays}d): tighten to 1:${targetRatio}`),
   {kind:'ratio',target:targetRatio}
  );
 }
 if(roastDays!==null&&roastDays<=3&&(has('sour')||has('astringent')||has('flat'))){
  push(94,'fresh-degas',
   T(`豆子剛烘 ${roastDays} 天（排氣旺盛），先拉長悶蒸 15 秒`,`Very fresh (${roastDays}d off roast) — extend bloom by 15s`),
   T(`${briefRef}：剛烘好的豆子二氧化碳排氣強，容易阻礙水穿透粉層造成萃取不均或尖澀。`,`${briefRef}: heavy CO2 degassing blocks water contact and causes uneven extraction.`),
   T(`剛烘 ${roastDays} 天，悶蒸延長 15 秒`,`Fresh bean (${roastDays}d): extend bloom +15s`)
  );
 }

 // Combined high-signal cases
 if(has('slow')&&(has('bitter')||has('astringent'))){
  push(100,'coarser',
   T(`調粗研磨 1–2 格${grindTag}`,`Grind 1–2 clicks coarser${grindTag}`),
   T(`${briefRef}：流速偏慢又伴隨苦澀，通常是細粉塞住濾紙造成過度萃取，先調粗 1–2 格。`,`${briefRef}: slow drawdown with bitterness/dryness signals over-extraction from fines clogging.`),
   T(`磨粗 1–2 格${grindTag}`,`Grind 1–2 clicks coarser${grindTag}`)
  );
  push(65,'less-agit',
   T('減少攪拌與繞大圈，改穩柔注水','Reduce agitation & pour gentler'),
   T(`${briefRef}：過多擾動會把細粉沖向濾紙壁面，讓尾段拖慢變澀。`,`${briefRef}: heavy agitation pushes fines to the filter wall and slows the tail.`),
   T('減少擾動，水流放柔','Pour gentler with less agitation')
  );
 }

 if(has('fast')&&(has('sour')||has('weak'))){
  push(100,'finer',
   T(`調細研磨 1–2 格${grindTag}`,`Grind 1–2 clicks finer${grindTag}`),
   T(`${briefRef}：水流太快通過粉層，接觸時間不足導致萃取不夠、偏酸偏淡。`,`${briefRef}: water rushed through the bed too quickly, leaving the brew under-extracted.`),
   T(`磨細 1–2 格${grindTag}`,`Grind 1–2 clicks finer${grindTag}`)
  );
 }

 if(has('astringent')&&has('fast')){
  push(98,'channeling',
   T('先修通道效應（注水均勻、輕搖整平）','Fix channeling (even pours & gentle swirl)'),
   T(`${briefRef}：流速偏快卻喝到乾澀，代表部分水流走捷徑造成局部過萃。`,`${briefRef}: fast drawdown with dryness means water found shortcuts through the bed.`),
   T('注水更均勻，悶蒸後輕晃粉床','Pour evenly and swirl gently after bloom')
  );
 }

 if(has('sour')){
  if(temp!==null&&temp<=93&&!isAero){
   const nextTemp=clamp(Math.round((temp+2)*2)/2,80,99);
   push(temp<=89?90:74,'temp-up',
    T(`目前水溫 ${temp}°C，建議提高 +2°C 至 ${nextTemp}°C`,`Current temp ${temp}°C — raise +2°C to ${nextTemp}°C`),
    T(`${briefRef}：提高 2°C（${temp}°C → ${nextTemp}°C）能更快帶出甜感、柔化尖酸。`,`${briefRef}: raising temp +2°C (${temp}°C → ${nextTemp}°C) unlocks sweetness and softens sharp acidity.`),
    T(`水溫 ${temp}°C → ${nextTemp}°C`,`Raise temp ${temp}°C → ${nextTemp}°C`),
    {kind:'temp',target:nextTemp,delta:+2}
   );
  }
  push(84,'finer',
   T(`研磨調細 1–2 格${grindTag}`,`Grind 1–2 clicks finer${grindTag}`),
   T(`${briefRef}：尖酸通常代表萃取不足，調細 1–2 格拉長接觸時間能提高甜感平衡。`,`${briefRef}: sharp acidity usually indicates under-extraction; grinding 1–2 clicks finer boosts sweetness.`),
   T(`磨細 1–2 格${grindTag}`,`Grind 1–2 clicks finer${grindTag}`)
  );
  push(55,'bloom-longer',
   T('拉長悶蒸 10–15 秒','Extend bloom by 10–15s'),
   T(`${briefRef}：讓粉層充分排氣浸潤，後段萃取會更均勻圓潤。`,`${briefRef}: complete degassing helps subsequent pours extract more evenly.`),
   T('悶蒸延長 10 秒','Extend bloom by 10s')
  );
 }

 if(has('bitter')){
  if(temp!==null&&temp>=91){
   const nextTemp=clamp(Math.round((temp-2)*2)/2,78,98);
   push(temp>=93?92:74,'temp-down',
    T(`目前水溫 ${temp}°C，建議降低 -2°C 至 ${nextTemp}°C`,`Current temp ${temp}°C — lower -2°C to ${nextTemp}°C`),
    T(`${briefRef}：降溫 2°C（${temp}°C → ${nextTemp}°C）能保留香氣同時壓下苦韻。`,`${briefRef}: lowering temp -2°C (${temp}°C → ${nextTemp}°C) tames bitterness while keeping aroma.`),
    T(`水溫 ${temp}°C → ${nextTemp}°C`,`Lower temp ${temp}°C → ${nextTemp}°C`),
    {kind:'temp',target:nextTemp,delta:-2}
   );
  }
  push(85,'coarser',
   T(`研磨調粗 1–2 格${grindTag}`,`Grind 1–2 clicks coarser${grindTag}`),
   T(`${briefRef}：${temp!==null&&temp<91?`水溫 ${temp}°C 並不算高，苦味多半來自粉徑過細或細粉過萃，`:''}先調粗 1–2 格縮短萃取阻力、讓尾韻變乾淨。`,`${briefRef}: ${temp!==null&&temp<91?`temp ${temp}°C is already moderate, so bitterness likely comes from fine grind/fines; `:''}grinding 1–2 clicks coarser cleans up the finish.`),
   T(`磨粗 1–2 格${grindTag}${temp!==null?`（維持 ${temp}°C）`:''}`,`Grind 1–2 clicks coarser${grindTag}${temp!==null?` (keep ${temp}°C)`:''}`),
   {kind:'grind',delta:+1}
  );
  if(temp!==null&&temp<91&&temp>80){
   const nextTemp=clamp(Math.round((temp-2)*2)/2,78,98);
   push(64,'temp-down',
    T(`若仍偏苦，水溫再從 ${temp}°C 降至 ${nextTemp}°C`,`If still bitter, lower temp ${temp}°C → ${nextTemp}°C`),
    T(`${briefRef}：深焙或細粉多的豆子即使在 ${temp}°C 仍可能出苦，再降 2°C 至 ${nextTemp}°C 可柔化苦尾。`,`${briefRef}: dark roasts or fines can turn bitter even at ${temp}°C; dropping -2°C to ${nextTemp}°C softens the finish.`),
    T(`水溫 ${temp}°C → ${nextTemp}°C`,`Lower temp ${temp}°C → ${nextTemp}°C`),
    {kind:'temp',target:nextTemp,delta:-2}
   );
  }
  if(ratio!==null&&ratio<17.5){
   const nextR=clamp(Math.round(ratio)+1,15,18);
   push(58,'ratio-longer',
    T(`粉水比從 1:${ratio.toFixed(1)} 拉長至 1:${nextR}`,`Lengthen ratio 1:${ratio.toFixed(1)} → 1:${nextR}`),
    T(`${briefRef}：把比例從 1:${ratio.toFixed(1)} 拉長到 1:${nextR} 可稀釋苦韻並提升乾淨度。`,`${briefRef}: lengthening 1:${ratio.toFixed(1)} → 1:${nextR} reduces bitter intensity.`),
    T(`粉水比 1:${ratio.toFixed(1)} → 1:${nextR}`,`Ratio 1:${ratio.toFixed(1)} → 1:${nextR}`),
    {kind:'ratio',target:nextR}
   );
  }
 }

 if(has('astringent')){
  if(temp!==null){
   const nextTemp=clamp(Math.round((temp-2)*2)/2,78,98);
   push(82,'temp-down',
    T(`目前水溫 ${temp}°C，建議降溫 -2°C 至 ${nextTemp}°C`,`Current temp ${temp}°C — lower -2°C to ${nextTemp}°C`),
    T(`${briefRef}：乾澀感常來自尾段過萃或通道效應，將水溫從 ${temp}°C 降至 ${nextTemp}°C 並減少尾段擾動能明顯改善。`,`${briefRef}: astringency often comes from tail over-extraction; lowering ${temp}°C → ${nextTemp}°C smooths it out.`),
    T(`水溫 ${temp}°C → ${nextTemp}°C`,`Lower temp ${temp}°C → ${nextTemp}°C`),
    {kind:'temp',target:nextTemp,delta:-2}
   );
  }
  push(76,'coarser',
   T(`研磨調粗 1 格${grindTag}並減少尾段擾動`,`Grind 1 click coarser${grindTag} & pour gentler`),
   T(`${briefRef}：調粗 1 格並於最後一段改小水流中心注水，避免把粉壁雜澀味洗出。`,`${briefRef}: 1 click coarser plus a gentle center finish avoids washing astringent compounds from the wall.`),
   T(`磨粗 1 格${grindTag}，尾段改小水流`,`Grind 1 click coarser${grindTag}, gentle finish`)
  );
 }

 if(has('weak')){
  const baseRatio=Number.isFinite(Number(ctx.lastRatio))&&Number(ctx.lastRatio)>0?Number(ctx.lastRatio):(ratio!==null?ratio:16);
  const targetRatio=clamp(Math.round(baseRatio)-1,14,17);
  const lastRatioLabel=Number.isFinite(Number(ctx.lastRatio))&&Number(ctx.lastRatio)>0?`1:${Math.round(Number(ctx.lastRatio)*10)/10}`:'';
  if(baseRatio>14.5){
   push(88,'ratio-shorter',
    lastRatioLabel
     ?T(`上次 ${lastRatioLabel} 偏水感，這次可改濃為 1:${targetRatio}`,`Last cup was ${lastRatioLabel} & watery — tighten to 1:${targetRatio}`)
     :T(`粉水比從 1:${baseRatio.toFixed(1)} 改濃至 1:${targetRatio}`,`Tighten ratio 1:${baseRatio.toFixed(1)} → 1:${targetRatio}`),
    T(`${briefRef}：水感明顯時，直接把粉水比從 1:${baseRatio.toFixed(1)} 縮短到 1:${targetRatio}（增粉或減水）最有效。`,`${briefRef}: shortening ratio 1:${baseRatio.toFixed(1)} → 1:${targetRatio} is the most direct fix for watery cups.`),
    T(`粉水比 1:${baseRatio.toFixed(1)} → 1:${targetRatio}`,`Adjust ratio 1:${baseRatio.toFixed(1)} → 1:${targetRatio}`),
    {kind:'ratio',target:targetRatio}
   );
  }
  push(70,'finer',
   T(`研磨調細 1–2 格${grindTag}（提升濃度與甜感）`,`Grind 1–2 clicks finer${grindTag} (boost body & sweetness)`),
   T(`${briefRef}：若想維持現有比例，調細 1–2 格能提升萃取率與口感飽滿度。`,`${briefRef}: if keeping ratio unchanged, grinding 1–2 clicks finer lifts body and sweetness.`),
   T(`磨細 1–2 格${grindTag}`,`Grind 1–2 clicks finer${grindTag}`)
  );
 }

 if(has('heavy')){
  const curR=ratio!==null?ratio:15;
  const targetRatio=clamp(Math.round(curR)+1,15,18);
  if(curR<17.5){
   push(88,'ratio-longer',
    T(`粉水比從 1:${curR.toFixed(1)} 拉長至 1:${targetRatio}`,`Lengthen ratio 1:${curR.toFixed(1)} → 1:${targetRatio}`),
    T(`${briefRef}：太濃悶重時，將粉水比從 1:${curR.toFixed(1)} 拉長為 1:${targetRatio}（或後加 20–30g 熱水）最直覺。`,`${briefRef}: lengthening ratio 1:${curR.toFixed(1)} → 1:${targetRatio} (or small bypass) opens up heavy brews.`),
    T(`粉水比 1:${curR.toFixed(1)} → 1:${targetRatio}`,`Adjust ratio 1:${curR.toFixed(1)} → 1:${targetRatio}`),
    {kind:'ratio',target:targetRatio}
   );
  }
  push(62,'coarser',
   T(`研磨調粗 1 格${grindTag}，讓風味更乾淨`,`Grind 1 click coarser${grindTag} for clarity`),
   T(`${briefRef}：略粗的粉徑能降低阻力，層次感會更拉開。`,`${briefRef}: slightly coarser grinding lowers resistance and increases clarity.`),
   T(`磨粗 1 格${grindTag}`,`Grind 1 click coarser${grindTag}`)
  );
 }

 if(has('flat')){
  if(temp!==null){
   const nextTemp=clamp(Math.round((temp+2)*2)/2,80,99);
   push(78,'temp-up-flat',
    T(`目前水溫 ${temp}°C，試著提高 +2°C 至 ${nextTemp}°C`,`Current temp ${temp}°C — try raising +2°C to ${nextTemp}°C`),
    T(`${briefRef}：香氣悶住不開時，將水溫由 ${temp}°C 升至 ${nextTemp}°C 有助打開前段花果香。`,`${briefRef}: raising temp ${temp}°C → ${nextTemp}°C helps volatile aromatics open up.`),
    T(`水溫 ${temp}°C → ${nextTemp}°C`,`Raise temp ${temp}°C → ${nextTemp}°C`),
    {kind:'temp',target:nextTemp,delta:+2}
   );
  }
  push(58,'fresh-check',
   T(roastDays!==null?`目前豆齡 ${roastDays} 天，調整悶蒸 10–15 秒`:'未記錄烘焙日，建議確認豆齡並延長悶蒸 10 秒',roastDays!==null?`Bean age ${roastDays}d — adjust bloom by 10–15s`:'Roast date not recorded — check freshness & extend bloom 10s'),
   T(`${briefRef}：過新鮮或放太久的豆子都容易空洞，可微調悶蒸 10–15 秒或改濃粉水比。`,`${briefRef}: very fresh or aged beans can taste muted; adjust bloom or tighten ratio.`),
   T('確認豆齡，並延長悶蒸 10 秒','Check bean freshness & extend bloom 10s')
  );
 }

 if(has('fast')&&tips.length<2){
  push(75,'finer',
   T(`研磨調細 1–2 格${grindTag}`,`Grind 1–2 clicks finer${grindTag}`),
   T(`${briefRef}：拉長萃取時間讓水流更穩定。`,`${briefRef}: slowing drawdown slightly gives more even extraction.`),
   T(`磨細 1–2 格${grindTag}`,`Grind 1–2 clicks finer${grindTag}`)
  );
 }

 if(has('slow')&&tips.length<2){
  push(75,'coarser',
   T(`研磨調粗 1–2 格${grindTag}`,`Grind 1–2 clicks coarser${grindTag}`),
   T(`${briefRef}：避免細粉堆積阻塞，讓整體滴濾更順暢。`,`${briefRef}: reduces clogging for a cleaner, faster drawdown.`),
   T(`磨粗 1–2 格${grindTag}`,`Grind 1–2 clicks coarser${grindTag}`)
  );
 }

 tips.sort((a,b)=>b.prio-a.prio);
 return{primary:tips[0],alternatives:tips.slice(1,3),factSummary,missingSummary};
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
 const grindText=r.grind?String(r.grind).trim()+(r.grindUnit?` ${String(r.grindUnit).trim()}`:''):'';
 const targetSecVal=Number(pm.total)>0?Math.round(Number(pm.total)):null;
 return{temp:Number.isFinite(Number(r.temp))?Number(r.temp):null,ratio:r.dose>0&&effWater>0?effWater/r.dose:null,lastRatio,actualSec,targetSec:targetSecVal,roastDays,grind:grindText,lastNext:lastCup?String(lastCup.next||'').trim():'',lastStrength:lastCup?String(lastCup.strength||''):'',method:r.method,roast:r.roast,lang:document.documentElement.lang};
}

function applyActionToCurrentRecipe(action){
 if(!action)return false;
 const isFinishedRun=typeof run!=='undefined'&&run&&typeof done!=='undefined'&&done;
 if(typeof run!=='undefined'&&run&&!isFinishedRun){
  if(typeof msg==='function')msg(L('沖煮計時中無法修改配方，請結束或重設後再調整','Cannot modify recipe during active brew'));
  return false;
 }
 if(typeof read!=='function'||typeof fill!=='function')return false;
 const savedRec=isFinishedRun&&typeof db!=='undefined'&&Array.isArray(db.recipes)
  ?db.recipes.find(x=>x&&x.id===(typeof selected!=='undefined'?selected:run.id))
  :null;
 const cur=savedRec?JSON.parse(JSON.stringify(savedRec)):read();
 const commitRecipe=(next,zhLive,enLive,zhSaved,enSaved)=>{
  if(isFinishedRun&&typeof db!=='undefined'&&Array.isArray(db.recipes)){
   const idx=db.recipes.findIndex(x=>x&&x.id===cur.id);
   if(idx>=0&&(typeof vr!=='function'||vr(next))){
    if(Array.isArray(db.recipes[idx].versions))next.versions=db.recipes[idx].versions;
    db.recipes[idx]=next;
    if(typeof save==='function')save();
    fill(next);
    if(typeof msg==='function')msg(L(zhSaved,enSaved));
    return true;
   }
  }
  if(typeof noUndo==='function')noUndo();
  fill(next);
  if(typeof msg==='function')msg(L(zhLive,enLive));
  return true;
 };
 if(action.kind==='temp'){
  const next=JSON.parse(JSON.stringify(cur));
  next.temp=clamp(action.target,60,100);
  return commitRecipe(
   next,
   `已將目前配方水溫改為 ${next.temp}°C（記得儲存配方）`,
   `Updated recipe temp to ${next.temp}°C (save to keep)`,
   `已更新配方水溫為 ${next.temp}°C，下次沖煮生效`,
   `Saved recipe temp ${next.temp}°C for your next brew`
  );
 }
 if(action.kind==='ratio'&&typeof window.CoffeeScaleRecipeByRatio==='function'){
  const scaled=window.CoffeeScaleRecipeByRatio(cur,action.target);
  if(!scaled){
   if(typeof msg==='function')msg(L('縮放後超出範圍','Scaled amounts out of range'));
   return false;
  }
  return commitRecipe(
   scaled,
   `已將目前配方調整為 1:${action.target}（記得儲存配方）`,
   `Updated recipe ratio to 1:${action.target} (save to keep)`,
   `已更新配方比例為 1:${action.target}，下次沖煮生效`,
   `Saved recipe ratio 1:${action.target} for your next brew`
  );
 }
 if(action.kind==='grind'){
  if(!cur.grind||typeof window.CoffeeStepGrindText!=='function'){
   if(typeof msg==='function')msg(L('此配方尚未填寫具體研磨刻度，請先填入刻度後即可一鍵調格','Enter a grind dial setting on the recipe first to use 1-click grind step'));
   return false;
  }
  const next=JSON.parse(JSON.stringify(cur));
  next.grind=window.CoffeeStepGrindText(cur.grind,action.delta||0);
  return commitRecipe(
   next,
   `已將目前配方研磨調整為 ${next.grind}（記得儲存配方）`,
   `Updated recipe grind to ${next.grind} (save to keep)`,
   `已更新配方研磨為 ${next.grind}，下次沖煮生效`,
   `Saved recipe grind ${next.grind} for your next brew`
  );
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
  if(res.factSummary){
   const facts=E('p',res.factSummary+(res.missingSummary?`（${res.missingSummary}）`:''));
   facts.className='cv-diag-facts';
   facts.style.cssText='margin:0 0 8px;padding:6px 9px;border-radius:5px;background:var(--surface-2,rgba(255,255,255,.05));border:1px solid var(--rule,rgba(255,255,255,.12));font-size:12.5px;line-height:1.5;color:var(--ink-2,inherit);';
   card.append(facts);
  }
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
    :res.primary.action.kind==='grind'
     ?L(res.primary.action.delta<0?'直接調細研磨 1 格':'直接調粗研磨 1 格',res.primary.action.delta<0?'Step grind −1 click finer':'Step grind +1 click coarser')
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
 const sum=E('summary');
 let body=null;
 const mountBody=()=>{
  sum.textContent=L('不確定怎麼調？點症狀診斷','Not sure what to adjust? Diagnose by taste');
  const nextBody=buildDiagnosticBody({
   compact:true,
   getRecipe,
   onFillNext:txt=>{
    if(!nextEl)return;
    nextEl.value=txt;
    nextEl.dispatchEvent(new Event('input',{bubbles:true}));
   }
  });
  if(body)body.replaceWith(nextBody);
  else det.append(sum,nextBody);
  body=nextBody;
 };
 mountBody();
 anchorEl.before(det);
 const ctrl={
  el:det,
  reset:()=>{det.open=false;if(body&&body._reset)body._reset();},
  refresh:()=>{if(body&&body._refresh)body._refresh();},
  relocalize:()=>{mountBody();}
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
if(typeof MutationObserver==='function'&&document.documentElement){
 let lastDiagLang=document.documentElement.lang;
 new MutationObserver(()=>{
  const cur=document.documentElement.lang;
  if(cur===lastDiagLang)return;
  lastDiagLang=cur;
  for(let i=inlineControllers.length-1;i>=0;i--){
   if(!inlineControllers[i].el.isConnected){inlineControllers.splice(i,1);continue;}
   inlineControllers[i].relocalize();
  }
 }).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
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
