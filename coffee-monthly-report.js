(function(){
'use strict';

function extractMonthKey(dateStr){
 const d=new Date(dateStr);
 if(!Number.isFinite(d.getTime()))return '';
 return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
}

function getAvailableMonths(cups){
 const set=new Set();
 for(const c of Array.isArray(cups)?cups:[]){
  const k=extractMonthKey(c&&c.date);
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

function computeReport(cups,monthKey='all'){
 const list=(Array.isArray(cups)?cups:[]).filter(c=>{
  if(!c||!c.recipe)return false;
  if(!monthKey||monthKey==='all')return true;
  return extractMonthKey(c.date)===monthKey;
 });
 if(!list.length)return{monthKey,count:0,totalDose:0,totalWater:0,avgRating:0,topBean:null,topRoaster:null,topDripper:null,bestCup:null,flavors:[]};

 let totalDose=0,totalWater=0,ratingSum=0,ratingCount=0;
 const beans=[],roasters=[],drippers=[];
 let bestCup=null;
 for(const c of list){
  const r=c.recipe||{};
  const d=Number(r.dose)||0;
  totalDose+=d;
  totalWater+=calcBrewWater(r);
  const rt=Number(c.rating);
  if(Number.isFinite(rt)&&rt>=1&&rt<=5){
   ratingSum+=rt;ratingCount++;
   if(!bestCup||rt>bestCup.rating||(rt===bestCup.rating&&Date.parse(c.date)>Date.parse(bestCup.date)))bestCup=c;
  }
  if(r.bean)beans.push(r.bean);
  if(r.roaster)roasters.push(r.roaster);
  if(r.dripper||r.method)drippers.push(r.dripper||r.method);
 }
 return{
  monthKey,
  count:list.length,
  totalDose:Math.round(totalDose*10)/10,
  totalWater:Math.round(totalWater),
  avgRating:ratingCount?Math.round((ratingSum/ratingCount)*10)/10:0,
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
 ctx.roundRect?ctx.roundRect(56,56,W-112,H-112,24):ctx.rect(56,56,W-112,H-112);
 ctx.fill();ctx.stroke();

 // Header
 ctx.fillStyle=p.ink;
 ctx.font='600 44px "Iansui","Noto Serif TC",serif';
 ctx.fillText(en?'Coffee Corner':'一隅・咖啡角',104,142);

 ctx.fillStyle=p.accent;
 ctx.font='600 28px "JetBrains Mono","Noto Sans TC",sans-serif';
 const titleTxt=(en?'MONTHLY REPORT · ':'咖啡月報 · ')+monthLabel(report.monthKey);
 ctx.fillText(titleTxt,104,196);

 ctx.strokeStyle=p.border;ctx.lineWidth=2;
 ctx.beginPath();ctx.moveTo(104,230);ctx.lineTo(W-104,230);ctx.stroke();

 // 2x2 Metrics
 const waterText=report.totalWater>=1000?(report.totalWater/1000).toFixed(2)+' L':report.totalWater+' g';
 const metrics=[
  [en?'BREWS':'沖煮杯數',String(report.count)+(en?' cups':' 杯')],
  [en?'COFFEE USED':'總用豆量',report.totalDose+' g'],
  [en?'AVG RATING':'平均評分',report.avgRating?report.avgRating+' / 5':'—'],
  [en?'BREW WATER':'總萃取水',waterText]
 ];
 metrics.forEach(([k,v],idx)=>{
  const col=idx%2,row=Math.floor(idx/2);
  const x=104+col*448,y=280+row*190;
  ctx.fillStyle=p.bg;
  ctx.beginPath();
  ctx.roundRect?ctx.roundRect(x,y,420,160,16):ctx.rect(x,y,420,160);
  ctx.fill();
  ctx.strokeStyle=p.border;ctx.lineWidth=1.5;ctx.stroke();
  ctx.fillStyle=p.ink2;ctx.font='500 24px "Noto Sans TC",sans-serif';
  ctx.fillText(k,x+28,y+52);
  ctx.fillStyle=p.ink;ctx.font='700 54px "JetBrains Mono","Noto Sans TC",sans-serif';
  ctx.fillText(v,x+28,y+122);
 });

 // Highlights
 let curY=700;
 const drawRow=(lbl,val)=>{
  ctx.fillStyle=p.ink2;ctx.font='500 24px "Noto Sans TC",sans-serif';
  ctx.fillText(lbl,104,curY);
  ctx.fillStyle=p.ink;ctx.font='600 32px "Noto Sans TC",sans-serif';
  const maxW=W-208;
  let out=val||'—';
  while(out.length>4&&ctx.measureText(out).width>maxW)out=out.slice(0,-2)+'…';
  ctx.fillText(out,104,curY+44);
  curY+=108;
 };
 drawRow(en?'TOP BEAN':'最常喝豆子',report.topBean?`${report.topBean.name}（${report.topBean.count}${en?'x':' 杯'}）`:'—');
 drawRow(en?'TOP ROASTER':'最常烘豆商',report.topRoaster?`${report.topRoaster.name}（${report.topRoaster.count}${en?'x':' 杯'}）`:'—');
 drawRow(en?'TOP BREWER':'最常使用器具',report.topDripper?`${report.topDripper.name}（${report.topDripper.count}${en?'x':' 杯'}）`:'—');
 const bestStr=report.bestCup?`${report.bestCup.recipe?.name||''}${report.bestCup.recipe?.bean?' · '+report.bestCup.recipe.bean:''}（${report.bestCup.rating}/5）`:'—';
 drawRow(en?'HIGHEST RATED':'最高分紀錄',bestStr);

 if(report.flavors.length){
  ctx.fillStyle=p.ink2;ctx.font='500 24px "Noto Sans TC",sans-serif';
  ctx.fillText(en?'TOP NOTES':'常見風味',104,curY);
  ctx.fillStyle=p.accent;ctx.font='600 28px "Noto Sans TC",sans-serif';
  ctx.fillText(report.flavors.map(f=>f.name).join(' · '),104,curY+44);
 }

 // Footer
 ctx.fillStyle=p.ink2;ctx.font='400 22px "JetBrains Mono","Noto Sans TC",sans-serif';
 ctx.fillText('yiyu coffee corner · '+new Date().toISOString().slice(0,10),104,H-96);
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

 const render=()=>{
  const rep=computeReport(cups,sel.value);
  body.replaceChildren();
  if(!rep.count){
   const empty=E('p',L('這段期間還沒有沖煮紀錄，先沖一杯再回來看看！','No brews logged in this period yet. Brew a cup first!'));
   empty.className='hint';
   body.append(empty);
   canvas.hidden=true;acts.hidden=true;
   return;
  }
  canvas.hidden=false;acts.hidden=false;
  const grid=E('div');grid.className='cv-report-grid';
  const waterTxt=rep.totalWater>=1000?(rep.totalWater/1000).toFixed(2)+' L':rep.totalWater+' g';
  const bags=rep.totalDose>0?`≈ ${(rep.totalDose/227).toFixed(1)} ${L('包','bags')}`:'';
  for(const [k,v,sub] of [
   [L('沖煮杯數','Brews'),rep.count+L(' 杯',''),monthLabel(rep.monthKey)],
   [L('總用豆量','Coffee used'),rep.totalDose+' g',bags],
   [L('平均評分','Avg rating'),rep.avgRating?rep.avgRating+' / 5':'—',''],
   [L('總萃取水','Brew water'),waterTxt,'']
  ]){
   const card=E('div');card.className='cv-report-metric';
   card.append(E('span',k),E('strong',v));
   if(sub)card.append(E('small',sub));
   grid.append(card);
  }
  const hi=E('div');hi.className='cv-report-highlights';
  const addLine=(k,v)=>{
   if(!v)return;
   const row=E('div');row.className='cv-report-row';
   row.append(E('span',k),E('strong',v));
   hi.append(row);
  };
  if(rep.topBean)addLine(L('最常喝豆子','Top bean'),`${rep.topBean.name}（${rep.topBean.count}${L(' 杯','x')}）`);
  if(rep.topRoaster)addLine(L('最常烘豆商','Top roaster'),`${rep.topRoaster.name}（${rep.topRoaster.count}${L(' 杯','x')}）`);
  if(rep.topDripper)addLine(L('最常濾杯','Top brewer'),`${rep.topDripper.name}（${rep.topDripper.count}${L(' 杯','x')}）`);
  if(rep.bestCup)addLine(L('最高分紀錄','Highest rated'),`${rep.bestCup.recipe?.name||''}${rep.bestCup.recipe?.bean?' · '+rep.bestCup.recipe.bean:''}（${rep.bestCup.rating}/5）`);
  if(rep.flavors.length)addLine(L('常見風味','Top notes'),rep.flavors.map(f=>f.name).join(' · '));
  body.append(grid,hi);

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
 dlg.append(head,sel,body,canvas,acts);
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
