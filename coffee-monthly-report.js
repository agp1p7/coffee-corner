(function(){
'use strict';

function extractMonthKey(dateStr){
 const d=new Date(dateStr);
 if(!Number.isFinite(d.getTime()))return '';
 return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
}

function getAvailableMonths(cups,cafeLogsInput=null){
 const set=new Set();
 for(const c of Array.isArray(cups)?cups:[]){
  const k=extractMonthKey(c&&c.date);
  if(k)set.add(k);
 }
 const cafeList=Array.isArray(cafeLogsInput)?cafeLogsInput:getCafeLogsList();
 for(const cl of cafeList){
  const k=extractMonthKey(cl&&cl.date);
  if(k)set.add(k);
 }
 return [...set].sort((a,b)=>b.localeCompare(a));
}

function calcBrewWater(recipe){
 if(!recipe||!Array.isArray(recipe.steps))return 0;
 let w=0;
 for(const s of recipe.steps){
  if(s&&['悶蒸注水','注水','繞圈注水','中心注水'].includes(s.type))w+=Number(s.water)||0;
 }
 return w;
}

function countTop(list){
 const map=new Map();
 for(const raw of list){
  const k=String(raw||'').trim();
  if(!k)continue;
  map.set(k,(map.get(k)||0)+1);
 }
 let best=null;
 for(const [name,count] of map.entries()){
  if(!best||count>best.count)best={name,count};
 }
 return best;
}

function topFlavors(cups,limit=5){
 const map=new Map();
 for(const c of cups){
  const raw=String(c&&c.taste||'').trim();
  if(!raw)continue;
  const parts=raw.split(/[、,，\/｜|\s\n]+/).map(s=>s.trim()).filter(s=>s.length>0&&s.length<=12);
  for(const p of parts)map.set(p,(map.get(p)||0)+1);
 }
 return [...map.entries()].sort((a,b)=>b[1]-a[1]).slice(0,limit).map(([name,count])=>({name,count}));
}

function getCafeLogsList(){
 if(typeof db==='undefined'||!db)return [];
 if(Array.isArray(db.cafeLogs))return db.cafeLogs;
 if(db.cafeLogs&&Array.isArray(db.cafeLogs.items))return db.cafeLogs.items;
 return [];
}

function buildBeanLookup(catalog){
 const beanById=new Map();
 const beanByName=new Map();
 for(const b of Array.isArray(catalog)?catalog:[]){
  if(!b||typeof b!=='object')continue;
  if(b.id)beanById.set(b.id,b);
  const name=String(b.bean||'').trim();
  if(!name)continue;
  const prev=beanByName.get(name);
  const isActive=b.active!==false&&!b.archived;
  const prevActive=prev&&(prev.active!==false&&!prev.archived);
  if(!prev||(isActive&&!prevActive))beanByName.set(name,b);
 }
 return r=>{
  if(!r)return null;
  if(r.beanId&&beanById.has(r.beanId))return beanById.get(r.beanId);
  const name=String(r.bean||'').trim();
  return name?(beanByName.get(name)||null):null;
 };
}

function computeReport(cups,monthKey='all',cafeLogsInput=null){
 const list=(Array.isArray(cups)?cups:[]).filter(c=>{
  if(!c||!c.recipe||c.incomplete)return false;
  if(!monthKey||monthKey==='all')return true;
  return extractMonthKey(c.date)===monthKey;
 });
 const rawCafe=Array.isArray(cafeLogsInput)?cafeLogsInput:getCafeLogsList();
 const cafeList=rawCafe.filter(x=>{
  if(!x||typeof x!=='object')return false;
  if(!monthKey||monthKey==='all')return true;
  return extractMonthKey(x.date)===monthKey;
 });
 let cafeSpend=0;
 for(const x of cafeList){
  const p=Number(x.price);
  if(Number.isFinite(p)&&p>0)cafeSpend+=p;
 }
 cafeSpend=Math.round(cafeSpend);
 const avgCafeUnit=cafeList.length&&cafeSpend>0?Math.round(cafeSpend/cafeList.length):150;
 if(!list.length&&!cafeList.length)return{monthKey,count:0,totalDose:0,totalWater:0,avgRating:0,totalCost:0,avgCost:0,cafeCount:0,cafeSpend:0,totalSpend:0,savedVsCafe:0,topBean:null,topRoaster:null,topDripper:null,bestCup:null,flavors:[]};

 let totalDose=0,totalWater=0,ratingSum=0,ratingCount=0,totalCost=0,costCups=0;
 const beans=[],roasters=[],drippers=[];
 let bestCup=null;
 const catalog=(typeof db!=='undefined'&&db.beanCatalog&&Array.isArray(db.beanCatalog.items))?db.beanCatalog.items:[];
 const lookupBean=buildBeanLookup(catalog);
 for(const c of list){
  const r=c.recipe||{};
  const d=Number(r.dose)||0;
  totalDose+=d;
  totalWater+=Number(c.actualWater)>0?Number(c.actualWater):calcBrewWater(r);
  if(d>0&&catalog.length&&(r.beanId||r.bean)){
   const bm=lookupBean(r);
   if(bm&&Number(bm.bagPrice)>0&&Number(bm.bagWeight)>0){
    totalCost+=(Number(bm.bagPrice)/Number(bm.bagWeight))*d;
    costCups++;
   }
  }
  const rt=Number(c.rating);
  if(Number.isFinite(rt)&&rt>=1&&rt<=5){
   ratingSum+=rt;ratingCount++;
   if(!bestCup||rt>bestCup.rating||(rt===bestCup.rating&&Date.parse(c.date)>Date.parse(bestCup.date)))bestCup=c;
  }
  if(r.bean)beans.push(r.bean);
  if(r.roaster)roasters.push(r.roaster);
  if(r.dripper||r.method)drippers.push(r.dripper||r.method);
 }
 const homeCost=Math.round(totalCost);
 const totalSpend=homeCost+cafeSpend;
 const savedVsCafe=list.length>0?Math.max(0,Math.round(list.length*avgCafeUnit-homeCost)):0;
 return{
  monthKey,
  count:list.length,
  totalDose:Math.round(totalDose*10)/10,
  totalWater:Math.round(totalWater),
  avgRating:ratingCount?Math.round((ratingSum/ratingCount)*10)/10:0,
  totalCost:homeCost,
  avgCost:costCups?Math.round(totalCost/costCups):0,
  cafeCount:cafeList.length,
  cafeSpend,
  totalSpend,
  savedVsCafe,
  avgCafeUnit,
  topBean:countTop(beans),
  topRoaster:countTop(roasters),
  topDripper:countTop(drippers),
  bestCup,
  flavors:topFlavors(list,5)
 };
}

if(typeof module!=='undefined'&&module.exports)module.exports={extractMonthKey,getAvailableMonths,computeReport};
if(typeof document==='undefined'||window.CoffeeMonthlyReport)return;

const $=id=>document.getElementById(id);
const L=(a,b)=>document.documentElement.lang==='en'?b:a;
const E=(t,txt)=>{const x=document.createElement(t);if(txt!==undefined)x.textContent=txt;return x;};
const own=x=>{x.setAttribute('data-coffee-user-text','true');return x;};

const CARD_PALETTES={
 sumi:{bg:'#11100F',surface:'#1B1815',border:'#3A332C',ink:'#EFEAE1',ink2:'#A79E92',accent:'#C88A4B'},
 ocean:{bg:'#0E151D',surface:'#15202C',border:'#2B3F52',ink:'#E6EFF6',ink2:'#9AB3C7',accent:'#6EB2D4'},
 nightrose:{bg:'#232946',surface:'#2B3254',border:'#5E6899',ink:'#FFFFFE',ink2:'#B8C1EC',accent:'#EEBBC3'},
 cocoa:{bg:'#271C19',surface:'#55423D',border:'#8A716A',ink:'#FFFFFE',ink2:'#FFF3EC',accent:'#FFC0AD'},
 washi:{bg:'#F3EEE4',surface:'#FAF7F1',border:'#C9BFB0',ink:'#1D1A17',ink2:'#61584C',accent:'#A6542B'},
 sakura:{bg:'#FBF1F3',surface:'#FFFFFF',border:'#DEC1C9',ink:'#2B1A20',ink2:'#755560',accent:'#B84A6E'},
 matcha:{bg:'#EFF3EC',surface:'#F7FAF5',border:'#B8C9B5',ink:'#1B241C',ink2:'#556657',accent:'#47734B'},
 mocha:{bg:'#EFEDB6',surface:'#F7F6D9',border:'#C4B38E',ink:'#36251D',ink2:'#6E5042',accent:'#A47864'},
 dusk:{bg:'#FFF2EF',surface:'#FFECE3',border:'#D9A7A7',ink:'#262D42',ink2:'#5D688A',accent:'#5D688A'},
 mint:{bg:'#A8DBD9',surface:'#C4E8E6',border:'#2E1503',ink:'#2E1503',ink2:'#4E2B14',accent:'#FF0000'},
 current:{bg:'#FF6B1A',surface:'#FFFFFF',border:'#111418',ink:'#111418',ink2:'#1E293B',accent:'#FF6B1A'},
 encore:{bg:'#091B4C',surface:'#102868',border:'#38BDF8',ink:'#FFFFFF',ink2:'#D6E6FF',accent:'#FFD600'}
};

function monthLabel(key){
 if(!key||key==='all')return L('全部紀錄','All time');
 const [y,m]=key.split('-');
 return L(`${y} 年 ${Number(m)} 月`,`${y}-${m}`);
}

function wrapLines(ctx,text,maxW){
 const s=String(text||'—');
 const lines=[];
 let cur='';
 for(const ch of s){
  const test=cur+ch;
  if(cur&&ctx.measureText(test).width>maxW){lines.push(cur);cur=ch;}
  else cur=test;
 }
 if(cur)lines.push(cur);
 return lines.length?lines:['—'];
}

function drawReportCard(canvas,report){
 if(!canvas)return;
 const ctx=canvas.getContext('2d');
 if(!ctx)return;
 const W=1080,H=1350;
 canvas.width=W;canvas.height=H;
 const theme=document.documentElement.dataset.theme||'sumi';
 const p=CARD_PALETTES[theme]||CARD_PALETTES.sumi;
 const en=document.documentElement.lang==='en';

 ctx.fillStyle=p.bg;ctx.fillRect(0,0,W,H);
 ctx.fillStyle=p.surface;
 ctx.strokeStyle=p.border;
 ctx.lineWidth=3;
 ctx.beginPath();
 ctx.roundRect?ctx.roundRect(64,64,W-128,H-128,28):ctx.rect(64,64,W-128,H-128);
 ctx.fill();ctx.stroke();

 // Header
 ctx.fillStyle=p.ink;
 ctx.font='600 44px "Noto Serif TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
 ctx.fillText(en?'Coffee Corner':'一隅・咖啡角',120,164);

 ctx.fillStyle=p.accent;
 ctx.font='600 32px "JetBrains Mono","Noto Sans TC",sans-serif';
 ctx.fillText(monthLabel(report.monthKey),120,224);

 ctx.strokeStyle=p.border;ctx.lineWidth=2;
 ctx.beginPath();ctx.moveTo(120,268);ctx.lineTo(W-120,268);ctx.stroke();

 // Top 3 metrics: 沖煮杯數 / 總用豆量 / 平均評分
 const topMetrics=[
  [en?'BREWS':'沖煮杯數',String(report.count),''],
  [en?'COFFEE':'總用豆量',report.totalDose+' g',report.totalDose>0?`≈ ${(report.totalDose/227).toFixed(1)} ${en?'bags':'包'}`:''],
  [en?'AVG':'平均評分',report.avgRating?String(report.avgRating):'—',report.avgRating?'/ 5':'']
 ];
 const boxW=264,gap=24;
 topMetrics.forEach(([k,v,sub],idx)=>{
  const x=120+idx*(boxW+gap),y=330;
  ctx.fillStyle=p.bg;
  ctx.beginPath();
  ctx.roundRect?ctx.roundRect(x,y,boxW,220,18):ctx.rect(x,y,boxW,220);
  ctx.fill();
  ctx.strokeStyle=p.border;ctx.lineWidth=2;ctx.stroke();

  ctx.fillStyle=p.ink2;
  ctx.font='500 24px "Noto Sans TC",sans-serif';
  ctx.fillText(k,x+24,y+56);

  ctx.fillStyle=idx===2?p.accent:p.ink;
  let fSize=56;
  ctx.font=`700 ${fSize}px "JetBrains Mono","Noto Sans TC",sans-serif`;
  while(fSize>26&&ctx.measureText(v).width>boxW-48){
   fSize-=4;
   ctx.font=`700 ${fSize}px "JetBrains Mono","Noto Sans TC",sans-serif`;
  }
  ctx.fillText(v,x+24,y+136);

  if(sub){
   ctx.fillStyle=p.ink2;
   ctx.font='500 22px "Noto Sans TC",sans-serif';
   ctx.fillText(sub,x+24,y+182);
  }
 });

 // Bottom wrapped text blocks: 最常喝豆子 / 最常烘豆商 / Top 風味
 const blocks=[
  [en?'TOP BEAN':'最常喝豆子',report.topBean?report.topBean.name:'—',report.topBean?`${report.topBean.count} ${en?'brews':'杯'}`:''],
  [en?'TOP ROASTER':'最常烘豆商',report.topRoaster?report.topRoaster.name:'—',report.topRoaster?`${report.topRoaster.count} ${en?'brews':'杯'}`:'']
 ];
 if(Array.isArray(report.flavors)&&report.flavors.length){
  blocks.push([en?'TOP FLAVORS':'常見風味 Top 5',report.flavors.map(f=>`${f.name} (${f.count})`).join(' · '),report.totalSpend>0?(en?`Total spend ~$${report.totalSpend}`:`本月咖啡總支出約 $${report.totalSpend}`):'']);
 }
 const maxW=W-240-64;
 const footerTop=H-172;
 let textFont=38,lineH=54,curY=612;
 let measured=null;
 while(textFont>=24){
  ctx.font=`600 ${textFont}px "Noto Sans TC",sans-serif`;
  lineH=Math.round(textFont*1.42);
  measured=blocks.map(([lbl,val,cnt])=>{
   const lines=wrapLines(ctx,val||'—',maxW);
   const h=88+lines.length*lineH+(cnt?44:16);
   return{lbl,lines,cnt,h};
  });
  const totalH=measured.reduce((n,b)=>n+b.h,0)+28*(measured.length-1);
  if(curY+totalH<=footerTop||textFont<=24)break;
  textFont-=2;
 }
 for(const b of measured){
  ctx.fillStyle=p.bg;
  ctx.beginPath();
  ctx.roundRect?ctx.roundRect(120,curY,W-240,b.h,18):ctx.rect(120,curY,W-240,b.h);
  ctx.fill();
  ctx.strokeStyle=p.border;ctx.lineWidth=2;ctx.stroke();

  ctx.fillStyle=p.ink2;
  ctx.font='500 24px "Noto Sans TC",sans-serif';
  ctx.fillText(b.lbl,152,curY+48);

  ctx.fillStyle=p.ink;
  ctx.font=`600 ${textFont}px "Noto Sans TC",sans-serif`;
  b.lines.forEach((ln,i)=>ctx.fillText(ln,152,curY+92+i*lineH));

  if(b.cnt){
   ctx.fillStyle=p.accent;
   ctx.font='500 24px "JetBrains Mono","Noto Sans TC",sans-serif';
   ctx.fillText(b.cnt,152,curY+92+(b.lines.length-1)*lineH+42);
  }
  curY+=b.h+28;
 }

 // Minimal Footer
 ctx.strokeStyle=p.border;ctx.lineWidth=1.5;
 ctx.beginPath();ctx.moveTo(120,H-148);ctx.lineTo(W-120,H-148);ctx.stroke();
 ctx.fillStyle=p.ink2;
 ctx.font='400 24px "JetBrains Mono","Noto Sans TC",sans-serif';
 ctx.fillText(en?'MONTHLY REPORT':'咖啡月報',120,H-102);
 ctx.textAlign='right';
 ctx.fillText('yiyu coffee corner',W-120,H-102);
 ctx.textAlign='left';
}

let dialog=null,reportBlob=null;

function ensureDialog(){
 if(dialog)return dialog;
 dialog=own(E('dialog'));
 dialog.id='cvMonthlyReportDialog';
 dialog.className='workspace-dialog cv-report-dialog';
 dialog.onclick=e=>{if(e.target===dialog)dialog.close();};
 document.body.append(dialog);
 return dialog;
}

function openReport(initialMonth){
 const dlg=ensureDialog();
 dlg.replaceChildren();
 const cups=typeof db!=='undefined'&&Array.isArray(db.cups)?db.cups:[];
 const months=getAvailableMonths(cups);
 const defaultMonth=initialMonth&&months.includes(initialMonth)?initialMonth:(months[0]||'all');

 const head=E('div');head.className='cv-quick-head';
 const h3=E('h3',L('咖啡月報','Monthly Coffee Report'));
 const close=E('button',L('關閉','Close'));close.type='button';close.onclick=()=>dlg.close();
 head.append(h3,close);

 const sel=E('select');sel.className='cv-report-select';sel.setAttribute('aria-label',L('選擇月份','Select month'));
 const allOpt=E('option',L('全部紀錄','All time'));allOpt.value='all';
 sel.append(allOpt);
 for(const mKey of months){
  const o=E('option',monthLabel(mKey));o.value=mKey;sel.append(o);
 }
 sel.value=defaultMonth;

 const body=E('div');body.className='cv-report-body';
 const canvas=E('canvas');canvas.className='cv-report-canvas';
 const acts=E('div');acts.className='cv-report-actions';
 const dlBtn=E('button',L('下載月報圖卡 (PNG)','Download PNG Card'));dlBtn.type='button';dlBtn.className='cv-diag-btn-primary';
 const shareBtn=E('button',L('分享／匯出','Share / export'));shareBtn.type='button';shareBtn.className='cv-diag-btn-sec';
 acts.append(dlBtn,shareBtn);

 const downloadBlob=()=>{
  if(!reportBlob)return;
  const u=URL.createObjectURL(reportBlob),a=E('a');
  a.href=u;a.download=`coffee-report-${sel.value}.png`;
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(u),15000);
 };
 dlBtn.onclick=downloadBlob;
 shareBtn.onclick=async()=>{
  if(!reportBlob)return;
  try{
   const f=new File([reportBlob],`coffee-report-${sel.value}.png`,{type:'image/png'});
   if(navigator.canShare&&navigator.canShare({files:[f]})&&navigator.share)await navigator.share({files:[f]});
   else downloadBlob();
  }catch(e){
   if(e.name!=='AbortError')downloadBlob();
  }
 };

 const BUDGET_KEY='yiyu-coffee-monthly-budget';
 const readBudget=()=>{try{const n=Number(localStorage.getItem(BUDGET_KEY));return Number.isFinite(n)&&n>0?Math.round(n):0;}catch(e){return 0;}};
 const saveBudget=v=>{try{if(v>0)localStorage.setItem(BUDGET_KEY,String(Math.round(v)));else localStorage.removeItem(BUDGET_KEY);}catch(e){}};

 const render=()=>{
  const rep=computeReport(cups,sel.value);
  body.replaceChildren();
  if(!rep.count&&!rep.cafeCount){
   const emptyCard=E('div');
   emptyCard.style.cssText='display:flex;flex-direction:column;align-items:center;text-align:center;gap:10px;padding:24px 18px;margin:8px 0;border-radius:12px;border:1px dashed var(--rule-strong,rgba(239,234,225,.24));background:var(--bg,#12100f);';
   const plate=E('div');
   plate.style.cssText='width:min(176px,52%);display:flex;justify-content:center;align-items:center;';
   const img=E('img');
   img.className='cv-empty-art';
   img.src='./assets/empty-states/report.webp?v=2';
   img.alt='';
   img.loading='lazy';
   img.decoding='async';
   img.style.cssText='width:100%;height:auto;';
   img.onerror=()=>{plate.style.display='none';};
   plate.append(img);
   const title=E('strong',L('這個月還沒有沖煮或跑店紀錄','No brews or café visits this month yet'));
   title.style.cssText='font-size:15px;color:var(--ink,#f3efe8);';
   const desc=E('p',L('沖下第一杯或記一筆店家咖啡，月報會自動幫你統計風味 Top 5、單杯成本與預算進度。','Brew your first cup or log a café visit—your monthly report will automatically track Top 5 flavors, cost per cup, and budget progress.'));
   desc.className='hint';
   desc.style.cssText='margin:0;max-width:340px;font-size:13px;line-height:1.55;';
   const goBtn=E('button',L('前往沖煮台開始第一杯 →','Go to Brew Studio →'));
   goBtn.type='button';
   goBtn.style.cssText='margin:4px 0 0;min-height:40px;padding:8px 16px;background:var(--accent,#c88a4b);color:var(--accent-ink,#11100f);border-color:var(--accent,#c88a4b);font-weight:700;';
   goBtn.onclick=()=>{
    dlg.close();
    const brewTab=document.querySelector('nav button[data-tab="brew"]');
    if(brewTab)brewTab.click();
   };
   emptyCard.append(plate,title,desc,goBtn);
   body.append(emptyCard);
   canvas.hidden=true;acts.hidden=true;
   return;
  }
  canvas.hidden=false;acts.hidden=false;
  const grid=E('div');grid.className='cv-report-grid';
  const bags=rep.totalDose>0?`≈ ${(rep.totalDose/227).toFixed(1)} ${L('包','bags')}`:'';
  for(const [k,v,sub] of [
   [L('沖煮杯數','Brews'),rep.count+L(' 杯',''),rep.cafeCount?L(`＋外喝 ${rep.cafeCount} 杯`,`+${rep.cafeCount} café`):''],
   [L('總用豆量','Coffee'),rep.totalDose+' g',bags],
   [L('平均評分','Avg rating'),rep.avgRating?rep.avgRating+' / 5':L('尚無評分','Unrated'),'']
  ]){
   const card=E('div');card.className='cv-report-metric';
   card.append(E('span',k),E('strong',v));
   if(sub)card.append(E('small',sub));
   grid.append(card);
  }
  const hi=E('div');hi.className='cv-report-highlights';
  const addLine=(k,v)=>{
   const row=E('div');row.className='cv-report-row';
   row.append(E('span',k),E('strong',v));
   hi.append(row);
  };
  addLine(L('最常喝豆子','Top bean'),rep.topBean?`${rep.topBean.name}（${rep.topBean.count}${L(' 杯','x')}）`:'—');
  addLine(L('最常烘豆商','Top roaster'),rep.topRoaster?`${rep.topRoaster.name}（${rep.topRoaster.count}${L(' 杯','x')}）`:'—');
  if(rep.topDripper)addLine(L('最常用濾杯','Top brewer'),`${rep.topDripper.name}（${rep.topDripper.count}${L(' 杯','x')}）`);
  if(rep.bestCup)addLine(L('本月最高分','Highest rated'),`${rep.bestCup.recipe?.name||'—'}（${rep.bestCup.rating} ★）`);
  if(rep.totalCost>0)addLine(L('豆子花費','Bean spend'),L(`約 $${rep.totalCost}（均 $${rep.avgCost}/杯）`,`~$${rep.totalCost} (~$${rep.avgCost}/cup)`));
  if(rep.cafeCount>0)addLine(L('咖啡廳外喝','Café spend'),L(`${rep.cafeCount} 杯 · $${rep.cafeSpend}`,`${rep.cafeCount} cups · $${rep.cafeSpend}`));
  if(rep.totalSpend>0){
   addLine(L('本月咖啡總支出','Total coffee spend'),L(`約 NT$ ${rep.totalSpend}（自沖＋外喝）`,`~$${rep.totalSpend} (home + café)`));
  }
  if(rep.savedVsCafe>0){
   addLine(L('自沖估計省下','Est. saved vs café'),L(`約 NT$ ${rep.savedVsCafe}（以每杯外喝 $${rep.avgCafeUnit} 估算）`,`~$${rep.savedVsCafe} (vs $${rep.avgCafeUnit}/café cup)`));
  }

  // Monthly budget progress bar
  const budgetBox=E('div');
  budgetBox.style.cssText='margin-top:10px;padding:10px 12px;border-radius:6px;border:1px solid var(--rule,rgba(255,255,255,.15));background:var(--bg,#12100f);font-size:12.5px;';
  const curBudget=readBudget();
  const bHead=E('div');bHead.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;';
  const bTitle=E('strong',curBudget>0
   ?L(`月預算進度：$${rep.totalSpend} / $${curBudget}（${Math.round((rep.totalSpend/curBudget)*100)}%）`,`Budget: $${rep.totalSpend} / $${curBudget} (${Math.round((rep.totalSpend/curBudget)*100)}%)`)
   :L('月度咖啡預算（未設定）','Monthly coffee budget (not set)'));
  const bEdit=E('button',curBudget>0?L('改預算','Edit budget'):L('設定預算','Set budget'));
  bEdit.type='button';bEdit.style.cssText='margin:0;min-height:28px;padding:2px 10px;font-size:12px;';
  const bEditor=E('div');
  bEditor.hidden=true;
  bEditor.style.cssText='display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:8px;';
  const bInput=E('input');
  bInput.type='number';bInput.min='0';bInput.max='1000000';bInput.step='100';
  bInput.placeholder=L('每月預算（0 為清除）','Monthly budget (0 to clear)');
  bInput.value=curBudget?String(curBudget):'';
  bInput.style.cssText='flex:1 1 130px;min-height:34px;padding:4px 8px;font-size:13px;';
  const bSave=E('button',L('儲存','Save'));
  bSave.type='button';bSave.style.cssText='margin:0;min-height:34px;padding:4px 12px;font-size:12.5px;background:var(--accent,#c88a4b);color:var(--accent-ink,#11100f);border-color:var(--accent,#c88a4b);font-weight:600;';
  const bCancel=E('button',L('取消','Cancel'));
  bCancel.type='button';bCancel.style.cssText='margin:0;min-height:34px;padding:4px 10px;font-size:12.5px;';
  const commitBudget=()=>{
   const raw=bInput.value.trim();
   const num=raw===''?0:Number(raw);
   if(Number.isFinite(num)&&num>=0){saveBudget(num);render();}
  };
  bSave.onclick=commitBudget;
  bCancel.onclick=()=>{bEditor.hidden=true;bEdit.hidden=false;};
  bInput.onkeydown=e=>{
   if(e.key==='Enter'){e.preventDefault();commitBudget();}
   else if(e.key==='Escape'){e.stopPropagation();bEditor.hidden=true;bEdit.hidden=false;}
  };
  bEditor.append(bInput,bSave,bCancel);
  bEdit.onclick=()=>{
   bEdit.hidden=true;
   bEditor.hidden=false;
   bInput.value=curBudget?String(curBudget):'2000';
   bInput.focus();
   bInput.select();
  };
  bHead.append(bTitle,bEdit);
  budgetBox.append(bHead,bEditor);
  if(curBudget>0){
   const pct=Math.min(100,Math.round((rep.totalSpend/curBudget)*100));
   const bar=E('div');bar.style.cssText='height:8px;border-radius:999px;background:var(--rule,rgba(255,255,255,.12));margin-top:8px;overflow:hidden;';
   const fill=E('div');fill.style.cssText=`height:100%;width:${pct}%;background:${rep.totalSpend>curBudget?'var(--danger,#f87171)':'var(--accent,#c88a4b)'};transition:width .25s;`;
   bar.append(fill);
   budgetBox.append(bar);
  }

  // Top 5 flavors block
  const flavorBox=E('div');
  if(Array.isArray(rep.flavors)&&rep.flavors.length){
   flavorBox.style.cssText='margin-top:10px;padding:10px 12px;border-radius:6px;border:1px solid var(--rule,rgba(255,255,255,.15));background:var(--bg,#12100f);font-size:12.5px;';
   const fTitle=E('div',L('最常出現風味 Top 5','Top 5 Flavor Notes'));fTitle.style.cssText='font-weight:600;margin-bottom:6px;color:var(--ink,#fff);';
   const fRow=E('div');fRow.style.cssText='display:flex;flex-wrap:wrap;gap:6px;';
   rep.flavors.forEach(f=>{
    const chip=E('span',`${f.name} · ${f.count}`);
    chip.style.cssText='padding:3px 9px;border-radius:999px;border:1px solid var(--accent-border,rgba(226,168,99,.45));background:var(--accent-soft,rgba(226,168,99,.12));font-size:12px;';
    fRow.append(chip);
   });
   flavorBox.append(fTitle,fRow);
  }

  // Trend section (explicit minimum requirement when < 3 cups, sparkline when >= 3)
  const trendBox=E('div');
  trendBox.style.cssText='margin-top:10px;padding:10px 12px;border-radius:6px;border:1px solid var(--rule,rgba(255,255,255,.15));background:var(--bg,#12100f);font-size:12.5px;';
  const periodCups=(Array.isArray(cups)?cups:[]).filter(c=>c&&!c.incomplete&&c.recipe&&(sel.value==='all'||extractMonthKey(c.date)===sel.value)).slice(0,12).reverse();
  if(periodCups.length<3){
   trendBox.textContent=L(`評分與成本趨勢需至少 3 筆完整紀錄（目前 ${periodCups.length} 筆）`,`Trends require at least 3 completed brews (${periodCups.length} logged)`);
   trendBox.style.color='var(--ink-2,#a8a095)';
  }else{
   const ratedPts=periodCups.map(c=>Number(c.rating)||0);
   const hasAnyRating=ratedPts.some(v=>v>0);
   const catalog=(typeof db!=='undefined'&&db.beanCatalog&&Array.isArray(db.beanCatalog.items))?db.beanCatalog.items:[];
   const lookupBean=buildBeanLookup(catalog);
   const costPts=periodCups.map(c=>{
    const bm=(c.recipe&&(c.recipe.beanId||c.recipe.bean))?lookupBean(c.recipe):null;
    return (bm&&Number(bm.bagPrice)>0&&Number(bm.bagWeight)>0&&Number(c.recipe.dose)>0)?Math.round((Number(bm.bagPrice)/Number(bm.bagWeight))*Number(c.recipe.dose)):0;
   });
   const hasAnyCost=costPts.some(v=>v>0);
   const barsHtml=periodCups.map((c,i)=>{
    const rt=ratedPts[i],cost=costPts[i];
    const h=rt>0?Math.round((rt/5)*36):6;
    const tip=`${c.recipe.name}: ${rt>0?rt+'★':L('未評','unrated')}${cost>0?' · $'+cost:''}`;
    return `<div title="${tip.replace(/"/g,'')}" style="flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;"><div style="width:100%;max-width:18px;height:${h}px;border-radius:3px 3px 0 0;background:${rt>0?'var(--accent,#c88a4b)':'var(--rule-strong,#555)'};"></div><span style="font-size:10px;color:var(--ink-3,#888);">${cost>0?'$'+cost:(rt>0?rt:'·')}</span></div>`;
   }).join('');
   trendBox.innerHTML=`<div style="font-weight:600;margin-bottom:6px;color:var(--ink,#fff);">${L('近期評分與單杯成本趨勢','Recent Rating & Cost Trend')}${!hasAnyRating&&!hasAnyCost?' · '+L('尚未評分或填豆價','No ratings/prices yet'):''}</div><div style="display:flex;align-items:flex-end;gap:4px;height:56px;">${barsHtml}</div>`;
  }
  body.append(grid,hi,budgetBox);
  if(flavorBox.children.length)body.append(flavorBox);
  body.append(trendBox);

  drawReportCard(canvas,rep);
  reportBlob=null;dlBtn.disabled=shareBtn.disabled=true;
  if(typeof canvas.toBlob==='function'){
   canvas.toBlob(b=>{
    reportBlob=b;
    dlBtn.disabled=shareBtn.disabled=!b;
   },'image/png');
  }
 };

 sel.onchange=render;
 const extraBar=E('div');extraBar.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 4px;';
 const lazy=window.CoffeeLazy&&typeof window.CoffeeLazy.ensure==='function'?window.CoffeeLazy:null;
 if((window.CoffeeWrapped&&typeof window.CoffeeWrapped.openDialog==='function')||lazy){
  const wb=E('button',L('✨ 年度咖啡回顧','✨ Annual Wrapped'));wb.type='button';wb.className='cv-chip';
  wb.onclick=async()=>{
   dlg.close();
   try{
    if(lazy)await lazy.ensure(['wrapped','passport']);
    if(window.CoffeeWrapped&&typeof window.CoffeeWrapped.openDialog==='function')window.CoffeeWrapped.openDialog();
   }catch(e){}
  };
  extraBar.append(wb);
 }
 if(window.CoffeeInsights&&typeof window.CoffeeInsights.openDialog==='function'){
  const ib=E('button',L('🎯 味覺指紋與甜蜜點','🎯 Taste & Sweet-Spot'));ib.type='button';ib.className='cv-chip';
  ib.onclick=()=>{dlg.close();window.CoffeeInsights.openDialog();};
  extraBar.append(ib);
 }
 if((window.CoffeePassport&&typeof window.CoffeePassport.openDialog==='function')||lazy){
  const pb=E('button',L('🗺️ 世界產區護照','🗺️ Origin Passport'));pb.type='button';pb.className='cv-chip';
  pb.onclick=async()=>{
   dlg.close();
   try{
    if(lazy)await lazy.ensure('passport');
    if(window.CoffeePassport&&typeof window.CoffeePassport.openDialog==='function')window.CoffeePassport.openDialog();
   }catch(e){}
  };
  extraBar.append(pb);
 }
 dlg.append(head,sel,...(extraBar.children.length?[extraBar]:[]),body,canvas,acts);
 render();
 dlg.showModal();
}

function mountToolbarButton(){
 if(document.getElementById('openMonthlyReportBtn'))return;
 const anchor=document.getElementById('addCupEntry')||document.getElementById('compare');
 if(!anchor)return;
 const btn=own(E('button'));
 btn.type='button';
 btn.id='openMonthlyReportBtn';
 btn.textContent=L('咖啡月報','Monthly report');
 btn.onclick=()=>openReport();
 anchor.after(btn);
}

let lastLang=document.documentElement.lang;
new MutationObserver(()=>{
 const cur=document.documentElement.lang;
 if(cur===lastLang)return;
 lastLang=cur;
 const b=document.getElementById('openMonthlyReportBtn');
 if(b)b.textContent=L('咖啡月報','Monthly report');
}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mountToolbarButton);
else mountToolbarButton();
setTimeout(mountToolbarButton,400);

window.CoffeeMonthlyReport={extractMonthKey,getAvailableMonths,computeReport,openReport};
})();
