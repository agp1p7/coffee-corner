(function(){
'use strict';
const model=typeof globalThis!=='undefined'?globalThis.CoffeeSteps:null;
function isPost(s){return model?model.isManual(s):!!s&&['後加水（bypass）','後加冰塊'].includes(s.type);}
function isPour(s){return model?model.isPour(s):!!s&&['悶蒸注水','注水','繞圈注水','中心注水'].includes(s.type);}
function inferValveState(steps,idx){
 if(model&&typeof model.inferValveState==='function')return model.inferValveState(steps,idx);
 if(!Array.isArray(steps)||!steps.length)return null;
 const end=idx===undefined?steps.length-1:Math.trunc(Number(idx));
 if(!Number.isFinite(end)||end<0)return null;
 const limit=Math.min(steps.length-1,end);
 let state=null;
 for(let i=0;i<=limit;i++){
  const s=steps[i];
  if(!s||typeof s!=='object')continue;
  if(s.valve==='closed'||s.valve==='open'){state=s.valve;continue;}
  if(s.type==='開關閥門'){
   const n=String(s.note||'');
   if(/關閥|關閉|close/i.test(n))state='closed';
   else if(/開閥|開啟|打開|放流|open|release/i.test(n))state='open';
  }
 }
 return state;
}
function advance(state,elapsed,steps,trigger='manual'){
 if(model)return model.advance(state,elapsed,steps,trigger);
 if(trigger==='timer'&&(state.mode!=='auto'||isPost(steps[state.i])||elapsed<state.start+steps[state.i].sec*1000))return false;
 if(state.i>=steps.length-1)return false;
 state.events.push({step:state.i,atMs:elapsed,trigger});state.i++;state.start=elapsed;return true;
}
function tick(state,elapsed,steps){
 if(model)return model.tick(state,elapsed,steps);
 let changed=false;
 if(state.mode==='auto')while(state.i<steps.length-1&&!isPost(steps[state.i])&&elapsed>=state.start+steps[state.i].sec*1000){const end=state.start+steps[state.i].sec*1000;advance(state,end,steps,'timer');changed=true;}
 return changed;
}
function rnd(n){return Math.round((Number(n)||0)*10)/10;}
function targetWater(steps,index){return rnd(steps.slice(0,index+1).reduce((n,s)=>n+(isPour(s)?s.water:0),0));}
function computeLiquidLevel(steps,stepIndex,elapsedMs,stepStartMs){
 const list=Array.isArray(steps)?steps:[];
 const totalWater=rnd(list.reduce((n,s)=>n+(isPour(s)?Math.max(0,Number(s.water)||0):0),0));
 if(!list.length||totalWater<=0)return{fillPct:0,isActivelyPouring:false,currentWater:0,totalWater:0};
 const idx=Math.max(0,Math.min(list.length-1,Math.trunc(Number(stepIndex)||0)));
 const prevW=idx>0?targetWater(list,idx-1):0;
 const cur=list[idx];
 const pour=isPour(cur);
 const sec=Math.max(0,Number(cur&&cur.sec)||0);
 const w=Math.max(0,Number(cur&&cur.water)||0);
 let curW=prevW;
 let isActivelyPouring=false;
 if(pour&&w>0){
  if(sec>0){
   const frac=Math.max(0,Math.min(1,((Number(elapsedMs)||0)-(Number(stepStartMs)||0))/(sec*1000)));
   curW=prevW+w*frac;
   isActivelyPouring=true;
  }else{
   curW=prevW+w;
  }
 }
 const fillPct=Math.max(0,Math.min(100,Math.round((curW/totalWater)*1000)/10));
 return{fillPct,isActivelyPouring,currentWater:rnd(curW),totalWater};
}
function createCoffeeAudio(opts){
 const o=opts||{};
 let localCtx=null;
 function getSoundEnabled(){
  if(typeof o.isEnabled==='function')return !!o.isEnabled();
  const doc=o.document||(typeof document!=='undefined'?document:null);
  const el=doc&&typeof doc.getElementById==='function'?doc.getElementById('sound'):null;
  return !el||el.checked!==false;
 }
 function isReducedMotion(){
  const win=o.window||(typeof window!=='undefined'?window:null);
  try{return Boolean(win&&typeof win.matchMedia==='function'&&win.matchMedia('(prefers-reduced-motion: reduce)').matches);}catch(e){return false;}
 }
 function getAudioCtx(){
  if(o.context)return o.context;
  try{if(typeof audio!=='undefined'&&audio)return audio;}catch(e){}
  if(localCtx)return localCtx;
  const win=o.window||(typeof window!=='undefined'?window:null);
  const AC=win&&(win.AudioContext||win.webkitAudioContext);
  if(!AC)return null;
  try{
   localCtx=new AC();
   try{if(typeof audio!=='undefined'&&!audio)audio=localCtx;}catch(e){}
   return localCtx;
  }catch(e){return null;}
 }
 function prime(){
  const ctx=getAudioCtx();
  if(ctx&&typeof ctx.resume==='function'){try{ctx.resume().catch(()=>{});}catch(e){}}
  return !!ctx;
 }
 function vibrate(pattern){
  if(!getSoundEnabled()||isReducedMotion())return false;
  const nav=o.navigator||(typeof navigator!=='undefined'?navigator:null);
  if(nav&&typeof nav.vibrate==='function'){try{nav.vibrate(pattern);return true;}catch(e){}}
  return false;
 }
 function playTone(ctx,freq,delay,dur,peak,overtoneRatio,overtoneGain){
  const t0=(Number(ctx.currentTime)||0)+delay;
  const osc=ctx.createOscillator(),gain=ctx.createGain();
  osc.type='sine';
  osc.frequency.setValueAtTime(freq,t0);
  gain.gain.setValueAtTime(0.0001,t0);
  gain.gain.linearRampToValueAtTime(peak,t0+0.009);
  gain.gain.exponentialRampToValueAtTime(0.0008,t0+dur);
  osc.connect(gain);gain.connect(ctx.destination);
  osc.start(t0);osc.stop(t0+dur+0.02);
  if(overtoneRatio&&overtoneGain){
   const ov=ctx.createOscillator(),og=ctx.createGain();
   ov.type='triangle';
   ov.frequency.setValueAtTime(freq*overtoneRatio,t0);
   og.gain.setValueAtTime(0.0001,t0);
   og.gain.linearRampToValueAtTime(peak*overtoneGain,t0+0.006);
   og.gain.exponentialRampToValueAtTime(0.0006,t0+Math.max(0.06,dur*0.45));
   ov.connect(og);og.connect(ctx.destination);
   ov.start(t0);ov.stop(t0+Math.max(0.08,dur*0.5));
  }
 }
 function playSequence(notes,vib){
  if(!getSoundEnabled())return false;
  const ctx=getAudioCtx();
  if(!ctx||typeof ctx.createOscillator!=='function'||typeof ctx.createGain!=='function')return false;
  if(ctx.state==='suspended'&&typeof ctx.resume==='function'){try{ctx.resume().catch(()=>{});}catch(e){}}
  try{
   for(const n of notes)playTone(ctx,n[0],n[1],n[2],n[3],n[4]||0,n[5]||0);
   if(vib)vibrate(vib);
   return true;
  }catch(e){return false;}
 }
 return {
  prime,
  isEnabled:getSoundEnabled,
  playTick(n){
   const f=n===0?783.99:n===1?659.25:523.25;
   return playSequence([[f,0,0.16,0.11,2.0,0.18]],[15]);
  },
  playPreCue(){
   return playSequence([[587.33,0,0.14,0.085,2.0,0.16],[739.99,0.11,0.17,0.095,2.0,0.16]],[18,55,18]);
  },
  playStep(){
   return playSequence([[440,0,0.34,0.12,2.0,0.22],[659.25,0.045,0.36,0.095,2.0,0.14]],[30]);
  },
  playComplete(){
   return playSequence([[523.25,0,0.45,0.12,2.0,0.2],[659.25,0.09,0.48,0.11,2.0,0.18],[783.99,0.18,0.52,0.11,2.0,0.16],[1046.5,0.28,0.65,0.10,1.5,0.1]],[40,70,40,70,80]);
  }
 };
}
if(typeof module!=='undefined'&&module.exports)module.exports={advance,tick,isPost,isPour,inferValveState,targetWater,computeLiquidLevel,createCoffeeAudio};
if(typeof document==='undefined'||document.getElementById('coffeeBrewFlow'))return;
const $=id=>document.getElementById(id),L=(a,b)=>document.documentElement.lang==='en'?b:a,copy=x=>JSON.parse(JSON.stringify(x));
const guide=$('guide'),timer=$('coffeeTimerPanel'),review=$('coffeeReviewPanel');if(!guide||!timer||!review)return;
const workspace=guide.querySelector('.coffee-guide-grid'),startButton=$('start'),finishButton=$('finish'),resetButton=$('resetTimer');if(!workspace||!startButton||!finishButton||!resetButton)return;
const oldRender=render,oldStart=startButton.onclick;let engine=null,prepKey='',timelineKey='',stage='prepare',lastNotifiedRun=null,pendingTargetMs=null;
const coffeeAudio=createCoffeeAudio();
if(typeof window!=='undefined')window.CoffeeAudio=coffeeAudio;
function playBrewCue(kind){
 const played=coffeeAudio&&typeof coffeeAudio[kind]==='function'?coffeeAudio[kind]():false;
 if(!played&&typeof beep==='function'){try{beep();}catch(e){}}
 return played;
}
const AUTO_FINISH_KEY='yiyu-coffee-auto-finish';
const VOICE_CUE_KEY='yiyu-coffee-voice-cue';
const VOICE_ALT_KEY='yiyu-coffee-voice';
const PRE_CUE_KEY='yiyu-coffee-pre-cue';
const ACTIVE_BREW_KEY='yiyu-coffee-active-brew-v1';
let lastPersistAt=0;
let restoredCountdown=null;
let recoveredInfo=null;
let autoWakeSentinel=null;
let lastPreCueStep=-1;
let lastPreCueRun=null;
let lastHalfwayStep=-1;
let lastHalfwayRun=null;
let bleScaleLive=null;
let bleScaleBound=null;
function recordSplit(stepIdx,durMs){
 if(!engine||!Number.isInteger(stepIdx)||stepIdx<0)return;
 if(!Array.isArray(engine.splits))engine.splits=[];
 engine.splits[stepIdx]=Math.max(0,Math.round(Math.max(0,Number(durMs)||0)/1000));
 if(run)run.stepSplits=engine.splits.slice();
}
function syncSplitsFromTick(prevEventLen,prevStepStart){
 if(!engine||!Array.isArray(engine.events))return;
 let cursorStart=prevStepStart;
 for(let k=prevEventLen;k<engine.events.length;k++){
  const ev=engine.events[k];
  if(ev&&Number.isInteger(ev.step)&&Number.isFinite(ev.atMs)){
   recordSplit(ev.step,ev.atMs-cursorStart);
   cursorStart=ev.atMs;
  }
 }
}
function getStepSplits(){
 if(engine&&Array.isArray(engine.splits))return engine.splits.slice();
 return run&&Array.isArray(run.stepSplits)?run.stepSplits.slice():[];
}
function readBleScale(){
 const s=typeof window!=='undefined'?window.CoffeeBleScale:null;
 if(s){
  try{
   const st=typeof s.getState==='function'?s.getState():s;
   const conn=typeof s.isConnected==='function'?Boolean(s.isConnected()):Boolean(st&&(st.connected||st.isConnected));
   if(conn){
    const rawW=st&&st.weight!==undefined?st.weight:st&&st.grams!==undefined?st.grams:(bleScaleLive?bleScaleLive.weight:NaN);
    const rawF=st&&st.flowRate!==undefined?st.flowRate:st&&st.flow!==undefined?st.flow:(bleScaleLive?bleScaleLive.flowRate:0);
    const w=Number(rawW),f=Number(rawF);
    if(Number.isFinite(w))return{connected:true,weight:w,flowRate:Number.isFinite(f)?f:0};
   }
  }catch(e){}
 }
 if(bleScaleLive&&bleScaleLive.connected&&Number.isFinite(bleScaleLive.weight))return bleScaleLive;
 return null;
}
function handleBleUpdate(payload){
 if(!payload||typeof payload!=='object')return;
 const conn=payload.connected!==undefined?Boolean(payload.connected):payload.isConnected!==undefined?Boolean(payload.isConnected):true;
 const w=Number(payload.weight!==undefined?payload.weight:payload.grams);
 const f=Number(payload.flowRate!==undefined?payload.flowRate:payload.flow);
 bleScaleLive=conn&&Number.isFinite(w)?{connected:true,weight:w,flowRate:Number.isFinite(f)?f:0}:null;
 if(run&&!done)render();
}
function bindBleScale(){
 if(typeof window==='undefined')return;
 const s=window.CoffeeBleScale;
 if(!s||bleScaleBound===s)return;
 bleScaleBound=s;
 try{
  if(typeof s.subscribe==='function')s.subscribe(handleBleUpdate);
  else if(typeof s.on==='function'){
   s.on('weight',handleBleUpdate);
   s.on('reading',handleBleUpdate);
   s.on('state',handleBleUpdate);
  }
 }catch(e){}
}
async function acquireBrewWakeLock(){
 if(typeof navigator==='undefined'||!navigator.wakeLock||typeof navigator.wakeLock.request!=='function')return;
 if(autoWakeSentinel)return;
 try{
  autoWakeSentinel=await navigator.wakeLock.request('screen');
  if(autoWakeSentinel&&typeof autoWakeSentinel.addEventListener==='function'){
   autoWakeSentinel.addEventListener('release',()=>{autoWakeSentinel=null;});
  }
 }catch(e){}
}
function releaseBrewWakeLock(){
 if(!autoWakeSentinel)return;
 const s=autoWakeSentinel;
 autoWakeSentinel=null;
 try{if(typeof s.release==='function')s.release().catch(()=>{});}catch(e){}
}
function readPreCue(){try{return typeof localStorage==='undefined'||localStorage.getItem(PRE_CUE_KEY)!=='0';}catch(e){return true;}}
function savePreCue(v){try{if(typeof localStorage!=='undefined')localStorage.setItem(PRE_CUE_KEY,v?'1':'0');}catch(e){}}
function speakPreCue(nextStep,nextCumWater){
 if(!readVoiceCue()||typeof window==='undefined'||!window.speechSynthesis||typeof SpeechSynthesisUtterance==='undefined')return;
 try{
  const en=document.documentElement.lang==='en';
  const label=type(nextStep.type,nextStep.note);
  const msgText=isPour(nextStep)?(en?`In 3 seconds, ${label}, pour to ${nextCumWater} grams`:`3 秒後，${label}，注水至 ${nextCumWater} 克`):(en?`In 3 seconds, ${label}`:`3 秒後，${label}`);
  window.speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(msgText);
  u.lang=en?'en-US':'zh-TW';
  u.rate=1.05;
  window.speechSynthesis.speak(u);
 }catch(e){}
}
function clearActiveBrew(){
 if(typeof localStorage==='undefined')return;
 try{localStorage.removeItem(ACTIVE_BREW_KEY);}catch(e){}
}
function persistPrepCountdown(prepRecipe,countdownEndAt){
 if(typeof localStorage==='undefined'||!prepRecipe||!Array.isArray(prepRecipe.steps)||!prepRecipe.steps.length)return;
 try{
  localStorage.setItem(ACTIVE_BREW_KEY,JSON.stringify({
   version:2,
   phase:'countdown',
   savedAt:Date.now(),
   countdownEndAt:Number(countdownEndAt)||Date.now()+10000,
   prepared:copy(prepRecipe)
  }));
 }catch(e){}
}
function persistActiveBrew(force=false){
 if(typeof localStorage==='undefined'||!run)return;
 const t=Date.now();
 if(!force&&t-lastPersistAt<1000)return;
 lastPersistAt=t;
 try{
  localStorage.setItem(ACTIVE_BREW_KEY,JSON.stringify({
   version:2,
   phase:done?'done':(running?'running':'paused'),
   savedAt:t,
   run:copy(run),
   selectedBeanId:run.beanId||(run.beanSnapshot&&run.beanSnapshot.id)||'',
   running:!!running,
   startAt:Number(startAt)||0,
   ms:Number(ms)||0,
   done:!!done,
   marks:Array.isArray(marks)?copy(marks):[],
   stepSplits:getStepSplits(),
   engine:engine?{i:engine.i,start:engine.start,mode:engine.mode,events:Array.isArray(engine.events)?copy(engine.events):[],splits:Array.isArray(engine.splits)?engine.splits.slice():[]}:null
  }));
 }catch(e){}
}
function consumeRestoredCountdown(){
 const out=restoredCountdown;
 restoredCountdown=null;
 return out;
}
function updateRecoveryBanner(){
 if(!recoveryBanner)return;
 if(!recoveredInfo||!run||done){
  recoveryBanner.hidden=true;
  return;
 }
 const beanLbl=run.bean||L('未指定咖啡豆','No coffee selected');
 const tempLbl=Number.isFinite(Number(run.temp))?`${run.temp}°C`:'';
 const stepLbl=engine&&run.steps?L(`第 ${engine.i+1}/${run.steps.length} 步`,`Step ${engine.i+1}/${run.steps.length}`):'';
 const stateLbl=!running?L(' · 暫停中',' · Paused'):'';
 const detail=[beanLbl,tempLbl,stepLbl].filter(Boolean).join(' · ')+stateLbl;
 set(recoveryText,L(`已恢復中斷的沖煮（${detail}）`,`Recovered interrupted brew (${detail})`));
 set(recoveryAbandonBtn,L('放棄這杯','Abandon cup'));
 set(recoveryDismissBtn,L('知道了','Dismiss'));
 recoveryBanner.hidden=false;
}
function restoreActiveBrew(){
 if(typeof localStorage==='undefined'||run)return false;
 let s=null;
 try{
  const raw=localStorage.getItem(ACTIVE_BREW_KEY);
  if(!raw)return false;
  s=JSON.parse(raw);
 }catch(e){clearActiveBrew();return false;}
 if(!s||(Date.now()-(Number(s.savedAt)||0))>7200000){
  clearActiveBrew();
  return false;
 }
 if(s.phase==='countdown'&&s.prepared&&Array.isArray(s.prepared.steps)&&s.prepared.steps.length){
  restoredCountdown=s;
  return false;
 }
 if(!s.run||!Array.isArray(s.run.steps)||!s.run.steps.length){
  clearActiveBrew();
  return false;
 }
 const prevState={
  run,
  selected:typeof selected!=='undefined'?selected:undefined,
  ms,
  running,
  done,
  startAt,
  marks,
  engine,
  recoveredInfo
 };
 try{
  run=s.run;
  if(typeof selected!=='undefined'&&run.id)selected=run.id;
  ms=Math.max(0,Number(s.ms)||0);
  running=!!s.running&&!s.done;
  done=!!s.done;
  startAt=running?(Number(s.startAt)||Date.now()-ms):(Date.now()-ms);
  marks=Array.isArray(s.marks)?s.marks:[];
  const curNow=now();
  const savedSplits=Array.isArray(s.stepSplits)?s.stepSplits.slice():(s.engine&&Array.isArray(s.engine.splits)?s.engine.splits.slice():[]);
  engine=s.engine?{ref:run,i:Math.min(Math.max(0,Math.trunc(Number(s.engine.i)||0)),run.steps.length-1),start:Math.min(curNow,Math.max(0,Number(s.engine.start)||0)),mode:['auto','manual'].includes(s.engine.mode)?s.engine.mode:'auto',events:Array.isArray(s.engine.events)?s.engine.events:[],splits:savedSplits}:null;
  if(!engine)initialize();
  if(savedSplits.length)run.stepSplits=savedSplits.slice();
  if(engine.start>curNow)engine.start=curNow;
  if(!done&&running){
   const prevEvLen=engine.events.length,prevStepStart=engine.start;
   if(tick(engine,curNow,run.steps))syncSplitsFromTick(prevEvLen,prevStepStart);
   run.guideCursor={i:engine.i,start:engine.start};
  }
  recoveredInfo={savedAt:s.savedAt,phase:s.phase||(running?'running':'paused')};
  if(typeof fill==='function')try{fill(run);}catch(e){}
  if(typeof lock==='function')try{lock(true);}catch(e){}
  render();
  const showGuide=()=>{
   if(typeof document.querySelectorAll==='function')document.querySelectorAll('main>section').forEach(sec=>sec.hidden=sec.id!=='guide');
   const guideTab=typeof document.querySelector==='function'?document.querySelector('nav button[data-tab="guide"]'):null;
   if(guideTab)guideTab.click();
   else if(typeof location!=='undefined')location.hash='#guide';
  };
  showGuide();
  if(typeof setTimeout==='function'){
   setTimeout(()=>{
    showGuide();
    updateRecoveryBanner();
    if(typeof msg==='function')msg(L('已恢復中斷的沖煮','Recovered interrupted brew'));
   },120);
  }
  return true;
 }catch(e){
  run=prevState.run;
  if(typeof selected!=='undefined')selected=prevState.selected;
  ms=prevState.ms;
  running=prevState.running;
  done=prevState.done;
  startAt=prevState.startAt;
  marks=prevState.marks;
  engine=prevState.engine;
  recoveredInfo=prevState.recoveredInfo;
  if(typeof lock==='function')try{lock(!!run);}catch(err){}
  clearActiveBrew();
  return false;
 }
}
function readAutoFinish(){try{return typeof localStorage!=='undefined'&&localStorage.getItem(AUTO_FINISH_KEY)==='1';}catch(e){return false;}}
function saveAutoFinish(v){try{if(typeof localStorage!=='undefined')localStorage.setItem(AUTO_FINISH_KEY,v?'1':'0');}catch(e){}}
function readVoiceCue(){
 try{
  const el=typeof document!=='undefined'&&typeof document.getElementById==='function'?document.getElementById('cvVoiceToggle'):null;
  if(el&&typeof el.checked==='boolean')return el.checked;
  if(typeof localStorage!=='undefined'){
   if(localStorage.getItem(VOICE_CUE_KEY)==='1')return true;
   if(localStorage.getItem(VOICE_ALT_KEY)==='1')return true;
  }
 }catch(e){}
 return false;
}
function speakHalfwayCue(cumWater){
 if(!readVoiceCue()||typeof window==='undefined'||!window.speechSynthesis||typeof SpeechSynthesisUtterance==='undefined')return false;
 try{
  const en=document.documentElement.lang==='en';
  const msgText=en?`Halfway, target ${cumWater} grams`:`已過半，目標累計 ${cumWater} 克`;
  window.speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(msgText);
  u.lang=en?'en-US':'zh-TW';
  u.rate=1.04;
  window.speechSynthesis.speak(u);
  return true;
 }catch(e){return false;}
}
function announceStep(step,idx,totalSteps,cumWater){
 if(!step)return;
 const lbl=type(step.type,step.note);
 const txt=isPour(step)?L(`第 ${idx+1} 步，${lbl}，注水至 ${cumWater} 克`,`Step ${idx+1} of ${totalSteps}, ${lbl}, pour to ${cumWater} grams`):L(`第 ${idx+1} 步，${lbl}`,`Step ${idx+1} of ${totalSteps}, ${lbl}`);
 set(srAnnounce,txt);
}
function speakStep(step,cumWater){
 if(!readVoiceCue()||typeof window==='undefined'||!window.speechSynthesis||typeof SpeechSynthesisUtterance==='undefined')return;
 try{
  const en=document.documentElement.lang==='en';
  const label=type(step.type,step.note);
  const msgText=isPour(step)?(en?`${label}, pour to ${cumWater} grams`:`${label}，注水至 ${cumWater} 克`):isPost(step)?(en?`${label}, ${rnd(step.water)} grams`:`${label}，${rnd(step.water)} 克`):label;
  window.speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(msgText);
  u.lang=en?'en-US':'zh-TW';
  u.rate=1.02;
  window.speechSynthesis.speak(u);
 }catch(e){}
}
function E(tag,text){const x=document.createElement(tag);if(text!==undefined)x.textContent=text;return x;}
function owned(x){x.setAttribute('data-coffee-user-text','true');return x;}
function set(x,text){if(x.textContent!==text)x.textContent=text;}
function clock(v){const s=Math.max(0,Math.floor(v/1000));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');}
function clockRounded(v){const s=Math.max(0,Math.round((Number(v)||0)/1000));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');}
function type(s,note,valve){const en=document.documentElement.lang==='en';if(s==='開關閥門'){if(valve==='closed')return en?'Close valve':'關閉閥門';if(valve==='open')return en?'Open valve':'開啟閥門';const n=String(note||'');if(/關閥|關閉|close/i.test(n))return en?'Close valve':'關閉閥門';if(/開閥|開啟|打開|放流|open|release/i.test(n))return en?'Open valve':'開啟閥門';}return en?({'悶蒸注水':'Bloom pour','注水':'Pour','等待／斷水':'Wait / pause pouring','攪拌／繞圈':'Stir / swirl','下壓':'Press','開關閥門':'Operate valve','滴濾／等待完成':'Drawdown / finish','繞圈注水':'Circle pour','中心注水':'Center pour','攪拌':'Stir','後加水（bypass）':'Bypass water','後加冰塊':'Add ice'}[s]||s):s;}
function kind(s){return s.waterKind==='hot'?L('熱水','hot water'):s.waterKind==='room'?L('常溫水','room-temperature water'):L('冷水','cold water');}
function now(){return running?Math.max(0,Date.now()-startAt):ms;}
const root=E('div');root.id='coffeeBrewFlow';
const fsSupported=typeof document!=='undefined'&&!!(document.documentElement&&(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen));
const fsBtn=owned(E('button'));fsBtn.type='button';fsBtn.id='flowFullscreenBtn';fsBtn.className='flow-fs-btn';
function isFs(){return !!(document.fullscreenElement||document.webkitFullscreenElement);}
function syncFsBtn(){if(!fsSupported){fsBtn.hidden=true;return;}fsBtn.hidden=false;set(fsBtn,isFs()?L('✕ 退出全螢幕','✕ Exit fullscreen'):L('⛶ 全螢幕','⛶ Fullscreen'));}
fsBtn.onclick=async()=>{try{if(isFs()){if(document.exitFullscreen)await document.exitFullscreen();else if(document.webkitExitFullscreen)document.webkitExitFullscreen();}else{const el=document.documentElement;if(el.requestFullscreen)await el.requestFullscreen();else if(el.webkitRequestFullscreen)el.webkitRequestFullscreen();}}catch(e){if(typeof msg==='function')msg(L('此瀏覽器目前不支援一鍵全螢幕，請改用 Chrome 安裝為應用程式','Fullscreen is unavailable in this browser; install via Chrome instead'));}syncFsBtn();};
if(typeof document!=='undefined'&&typeof document.addEventListener==='function'){document.addEventListener('fullscreenchange',syncFsBtn);document.addEventListener('webkitfullscreenchange',syncFsBtn);}
const backBtnInGuide=guide&&typeof guide.querySelector==='function'?guide.querySelector(':scope > button:first-child'):null;
if(backBtnInGuide&&fsSupported&&typeof backBtnInGuide.before==='function'){const topBar=E('div');topBar.className='flow-top-bar';backBtnInGuide.before(topBar);topBar.append(backBtnInGuide,fsBtn);syncFsBtn();}
const progress=owned(E('div'));progress.className='flow-progress';progress.setAttribute('aria-label','Brewing stages');const stages=['prepare','brew','taste'],stageLabels=stages.map(()=>E('span'));progress.append(...stageLabels);
const prepare=owned(E('article'));prepare.id='flowPrepare';prepare.className='card flow-prepare';const prepTitle=E('h3'),recipeTitle=E('h3'),prepInfo=E('div'),prepEquipment=E('p'),prepHelp=E('p'),begin=E('button');begin.type='button';begin.id='flowBegin';begin.className='flow-primary';const settings=E('details'),settingsTitle=E('summary'),mode=E('select');for(const v of ['auto','manual']){const o=E('option');o.value=v;mode.append(o);}mode.id='flowMode';mode.value='auto';mode.setAttribute('aria-label','Step progression / 步驟控制');const autoFinishLabel=E('label'),autoFinish=E('input'),autoFinishText=E('span');autoFinishLabel.className='flow-autofinish-label';autoFinish.type='checkbox';autoFinish.id='flowAutoFinish';autoFinish.checked=readAutoFinish();autoFinish.onchange=()=>saveAutoFinish(autoFinish.checked);autoFinishLabel.append(autoFinish,autoFinishText);const preCueLabel=E('label'),preCueCheck=E('input'),preCueText=E('span');preCueLabel.className='flow-autofinish-label';preCueCheck.type='checkbox';preCueCheck.id='flowPreCue';preCueCheck.checked=readPreCue();preCueCheck.onchange=()=>savePreCue(preCueCheck.checked);preCueLabel.append(preCueCheck,preCueText);settings.append(settingsTitle,mode,autoFinishLabel,preCueLabel);prepare.append(prepTitle,recipeTitle,prepInfo,prepEquipment,prepHelp,settings,begin);
const brew=E('div');brew.id='flowBrewing';brew.className='flow-brewing';const focus=owned(E('div'));focus.className='flow-focus';const liquidBackdrop=E('div');liquidBackdrop.className='flow-liquid-backdrop';liquidBackdrop.setAttribute('aria-hidden','true');const liquidFill=E('div');liquidFill.className='flow-liquid-fill';const pourRing=E('div');pourRing.className='flow-pour-ring';liquidBackdrop.append(liquidFill,pourRing);const recoveryBanner=owned(E('div'));recoveryBanner.id='flowRecoveryBanner';recoveryBanner.className='flow-recovery-banner';recoveryBanner.hidden=true;const recoveryText=E('span');const recoveryActs=E('div');recoveryActs.className='flow-recovery-acts';const recoveryAbandonBtn=E('button');recoveryAbandonBtn.type='button';recoveryAbandonBtn.id='flowAbandonRecovered';recoveryAbandonBtn.className='flow-recovery-abandon';const recoveryDismissBtn=E('button');recoveryDismissBtn.type='button';recoveryDismissBtn.id='flowDismissRecovered';recoveryDismissBtn.className='flow-recovery-dismiss';recoveryActs.append(recoveryAbandonBtn,recoveryDismissBtn);recoveryBanner.append(recoveryText,recoveryActs);const brewMetaLine=owned(E('p'));brewMetaLine.id='flowBrewMeta';brewMetaLine.className='flow-brew-meta hint';const hudBadges=owned(E('div'));hudBadges.id='flowHudBadges';hudBadges.className='flow-hud-badges';hudBadges.hidden=true;const valveBadge=E('span');valveBadge.id='flowValveBadge';valveBadge.className='flow-hud-pill';valveBadge.hidden=true;const tempBadge=E('span');tempBadge.id='flowStepTempBadge';tempBadge.className='flow-hud-pill is-temp';tempBadge.hidden=true;hudBadges.append(valveBadge,tempBadge);const srAnnounce=E('div');srAnnounce.id='flowSrAnnounce';srAnnounce.className='flow-sr-only';srAnnounce.setAttribute('aria-live','polite');srAnnounce.setAttribute('aria-atomic','true');const counter=E('p'),action=E('h3'),targetLabel=E('p'),targetNumber=E('div'),added=E('p'),paceGuide=owned(E('p')),remaining=E('div'),nextHint=E('p'),instruction=E('p'),next=E('button'),prevStepBtn=owned(E('button')),finishTarget=E('button'),stickyPauseBtn=owned(E('button')),actionsBar=E('div'),actionsSub=E('div'),totalLabel=E('span'),total=E('div');targetNumber.id='flowTarget';targetNumber.className='flow-target';paceGuide.id='flowPaceGuide';paceGuide.className='flow-pace-guide';paceGuide.hidden=true;remaining.id='flowRemaining';remaining.className='flow-remaining';next.type='button';next.id='flowNext';next.className='flow-primary';prevStepBtn.type='button';prevStepBtn.id='flowPrev';prevStepBtn.className='flow-prev-btn';prevStepBtn.hidden=true;finishTarget.type='button';finishTarget.id='flowFinishTarget';finishTarget.className='flow-finish-target';finishTarget.hidden=true;stickyPauseBtn.type='button';stickyPauseBtn.id='flowStickyPause';stickyPauseBtn.className='flow-sticky-pause';finishButton.classList.toggle('flow-early-finish',true);actionsBar.className='flow-actions';actionsSub.className='flow-actions-sub';actionsSub.append(stickyPauseBtn,finishButton,prevStepBtn);actionsBar.append(next,finishTarget,actionsSub);action.setAttribute('aria-live','polite');total.className='flow-total';total.append(totalLabel,$('timer'));focus.append(liquidBackdrop,recoveryBanner,brewMetaLine,hudBadges,srAnnounce,counter,action,targetLabel,targetNumber,added,paceGuide,remaining,instruction,nextHint,actionsBar,startButton,resetButton,total);
const extras=E('details'),extrasTitle=owned(E('summary'));extras.append(extrasTitle,$('mark'),$('unmark'),$('actual'));const warning=owned(E('p'));warning.className='hint';extras.append(warning);
for(const x of [...timer.children])if(x.tagName==='H2'||x.classList.contains('hint'))x.hidden=true;
$('phase').hidden=true;$('target').hidden=true;const oldSteps=$('coffeeGuideSteps');if(oldSteps)oldSteps.hidden=true;
timer.prepend(focus);timer.append(extras);
const aside=owned(E('aside'));aside.className='flow-timeline';const timelineButton=E('button');timelineButton.type='button';timelineButton.id='flowTimelineToggle';timelineButton.className='flow-timeline-toggle';timelineButton.setAttribute('aria-expanded','false');const timelineTitle=E('h3'),timelineNote=E('p'),timeline=E('div');timelineNote.className='hint';timeline.setAttribute('role','list');aside.append(timelineButton,timelineTitle,timelineNote,timeline);brew.append(timer,aside);
const reviewSummary=owned(E('p')),again=owned(E('button'));again.type='button';review.prepend(reviewSummary);review.append(again);
root.append(progress,prepare,brew,review);workspace.replaceChildren(root);
const oldGuideSummary=$('coffeeGuideRecipe');if(oldGuideSummary)oldGuideSummary.hidden=true;
function show(value){const changed=stage!==value;stage=value;prepare.hidden=value!=='prepare';brew.hidden=value!=='brew';review.hidden=value!=='taste';progress.setAttribute('aria-label',L('沖煮階段','Brewing stages'));for(let i=0;i<stages.length;i++){set(stageLabels[i],[L('準備','Prepare'),L('沖煮','Brew'),L('品飲','Taste')][i]);stageLabels[i].classList.toggle('active',stages[i]===value);if(stages[i]===value)stageLabels[i].setAttribute('aria-current','step');else stageLabels[i].removeAttribute('aria-current');}if(changed&&!guide.hidden&&typeof window!=='undefined'&&typeof window.scrollTo==='function'){try{window.scrollTo({top:0,behavior:'smooth'});}catch(e){window.scrollTo(0,0);}}}
function grindHint(r){const g=typeof window!=='undefined'?window.CoffeeGrinderGuide:null;if(g)return g.formatGrindGuide(r,{lang:document.documentElement.lang});if(r.grindGuide||r.grindGuideEn)return L(r.grindGuide||r.grindGuideEn,r.grindGuideEn||r.grindGuide);const mNote=String(r.notes||'').match(/【推薦研磨】([^。\n]+)/);if(mNote&&document.documentElement.lang!=='en')return mNote[1];if(r.method==='愛樂壓')return L('中細研磨（C5 Pro 刻度 8.1–11.2）','Medium-fine (C5 Pro dial 8.1–11.2)');if(r.method==='浸泡式')return L('中研磨（C5 Pro 刻度 13 ～ 1圈2.1）','Medium (C5 Pro dial 13 to 1r 2.1)');if(r.method==='越南滴濾壺')return L('中細研磨（C5 Pro 刻度 10–13.1）','Medium-fine (C5 Pro dial 10–13.1)');if(r.method==='手沖'&&r.shape==='平底')return L('中研磨（C5 Pro 刻度 12.1 ～ 1圈1.2）','Medium (C5 Pro dial 12.1 to 1r 1.2)');if(r.method==='手沖')return L('中細至中研磨（C5 Pro 刻度 10.2–15.1）','Medium-fine to medium (C5 Pro dial 10.2–15.1)');return L('中研磨（C5 Pro 刻度 11.2 ～ 1圈0.2）','Medium (C5 Pro dial 11.2 to 1r 0.2)');}
function prep(){const r=read(),x=m(r),key=JSON.stringify([r.name,r.dose,x.water,r.temp,x.total,r.dripper,r.grinder,r.grind,r.grindUnit,r.grindGuide,r.grindGuideEn,r.method,r.shape,r.notes,document.documentElement.lang]);if(key===prepKey)return;prepKey=key;set(prepTitle,L('確認這杯配方','Confirm this recipe'));set(recipeTitle,r.name);prepInfo.className='flow-metrics';prepInfo.replaceChildren(...[[L('粉量','Coffee'),rnd(r.dose)+' g'],[L('萃取水','Water'),rnd(x.water)+' g'],[L('水溫','Temp'),r.temp+'°C'],[L('預計時間','Time'),clock(x.total*1000)]].map(([k,v])=>{const box=E('div');box.className='flow-metric';const a=E('span',k),b=E('strong',v);box.append(a,b);return box;}));set(prepEquipment,[r.dripper,r.grinder,r.grind?L('刻度 ','Setting ')+r.grind+(r.grindUnit?' '+r.grindUnit:''):L('推薦研磨：','Grind: ')+grindHint(r)].filter(Boolean).join(' · '));set(prepHelp,L('準備好器材、粉與水即可開始計時。','Ready your gear, coffee, and water, then start the timer.'));set(begin,L('開始計時','Start timer'));set(settingsTitle,L('步驟控制設定','Step progression'));set(mode.children[0],L('自動提示下一步','Automatic step progression'));set(mode.children[1],L('手動按下一步','Advance steps manually'));set(autoFinishText,L('最後一步時間到自動結束沖煮','Auto-finish when final step timer ends'));set(preCueText,L('段尾 3 秒語音／提示音預告下一步','3-second pre-step cue before next step'));}
function drawTimeline(r){const key=JSON.stringify([r.steps,r.temp,document.documentElement.lang]);if(timelineKey!==key){timelineKey=key;timeline.replaceChildren();let t=0,w=0,afterManual=false;r.steps.forEach(s=>{const manual=isPost(s);if(isPour(s))w=rnd(w+s.water);const time=manual?L('手動確認','Confirm manually'):afterManual?L('確認後 +','After confirmation +')+clock(t*1000):clock(t*1000);const amount=manual?' +'+rnd(s.water)+' g'+(s.type==='後加水（bypass）'?' '+kind(s):''):isPour(s)?' → '+w+' g':'';const tempTag=Number.isFinite(Number(s.stepTemp))&&Number(s.stepTemp)!==Number(r.temp)?` · ${s.stepTemp}°C`:'';const row=E('div');row.className='flow-step';row.setAttribute('role','listitem');row.append(E('span'),E('span',time+' · '+type(s.type,s.note,s.valve)+amount+tempTag+(s.note?' · '+s.note:'')));timeline.append(row);if(manual){afterManual=true;t=0;}else t+=s.sec;});}Array.from(timeline.children).forEach((row,i)=>{const past=i<engine.i||done&&i===engine.i,current=!done&&i===engine.i;const wasCurrent=row.classList.contains('current');set(row.children[0],past?'✓':current?'▶':'○');row.classList.toggle('current',current);if(current){row.setAttribute('aria-current','step');if(!wasCurrent&&aside&&aside.scrollHeight>aside.clientHeight&&typeof row.scrollIntoView==='function'){try{row.scrollIntoView({block:'nearest',behavior:'smooth'});}catch(e){}}}else row.removeAttribute('aria-current');});set(timelineTitle,L('配方時間軸（目標）','Recipe timeline (targets)'));set(timelineNote,L('時間與水量是配方目標；後加量不計入萃取注水，手動步驟不預設完成時間。','Times and weights are recipe targets. Post additions are separate from brew water; manual steps have no preset completion time.'));set(timelineButton,L('查看／收合完整流程','Show / hide full timeline'));}
function initialize(){const cursor=run.guideCursor,elapsed=now();engine={ref:run,i:cursor&&Number.isInteger(cursor.i)&&cursor.i>=0&&cursor.i<run.steps.length?cursor.i:0,start:cursor&&Number.isFinite(cursor.start)&&cursor.start>=0&&cursor.start<=elapsed?cursor.start:0,mode:['auto','manual'].includes(run.guideMode)?run.guideMode:mode.value,events:Array.isArray(run.guideEvents)?run.guideEvents:[],splits:Array.isArray(run.stepSplits)?run.stepSplits.slice():[]};run.guideMode=engine.mode;run.guideEvents=engine.events;run.stepSplits=engine.splits.slice();timelineKey='';}
render=function(){
 if(!run){engine=null;lastNotifiedRun=null;pendingTargetMs=null;recoveredInfo=null;lastPreCueStep=-1;lastPreCueRun=null;lastHalfwayStep=-1;lastHalfwayRun=null;hudBadges.hidden=true;valveBadge.hidden=true;tempBadge.hidden=true;releaseBrewWakeLock();if(recoveryBanner)recoveryBanner.hidden=true;oldRender();show('prepare');mode.disabled=false;autoFinish.disabled=false;preCueCheck.disabled=false;prep();return;}
 if(!engine||engine.ref!==run)initialize();bindBleScale();mode.disabled=true;autoFinish.disabled=true;preCueCheck.disabled=true;const elapsed=now();
 if(running&&!done)acquireBrewWakeLock();else releaseBrewWakeLock();
 if(engine.start>elapsed)engine.start=elapsed;
 const prevEvLen=engine.events.length,prevStepStart=engine.start;
 if(!done&&running&&tick(engine,elapsed,run.steps)){syncSplitsFromTick(prevEvLen,prevStepStart);playBrewCue('playStep');speakStep(run.steps[engine.i],targetWater(run.steps,engine.i));persistActiveBrew(true);}run.guideCursor={i:engine.i,start:engine.start};persistActiveBrew(false);
 set($('timer'),clock(elapsed));set(totalLabel,L('總計時','Total time'));startButton.disabled=done;stickyPauseBtn.disabled=done;const pauseLabel=running?L('暫停計時','Pause timer'):L('繼續計時','Resume timer');set(startButton,pauseLabel);set(stickyPauseBtn,pauseLabel);set(resetButton,L('長按重設','Hold to reset'));set(extrasTitle,L('更多操作與停注紀錄','More actions & pause log'));set(warning,L('暫停只會停止App計時，不會停止咖啡萃取。','Pausing only stops the app timer, not extraction.'));set(again,L('重新準備一杯','Prepare another cup'));
 if(done){liquidBackdrop.classList.toggle('is-pouring',false);next.classList.toggle('is-complete-due',false);prevStepBtn.hidden=true;paceGuide.hidden=true;finishTarget.hidden=true;hudBadges.hidden=true;valveBadge.hidden=true;tempBadge.hidden=true;pendingTargetMs=null;if(recoveryBanner)recoveryBanner.hidden=true;show('taste');set(reviewSummary,L('本次實際計時 ','Actual timed duration ')+clockRounded(ms)+' · '+L('配方目標 ','Recipe target ')+clockRounded(Math.round(Number(m(run).total)||0)*1000)+(run.steps.some(isPost)?L('（不含手動後加等待）',' (excluding manual post-addition waiting)'):''));return;}
 show('brew');const liq=computeLiquidLevel(run.steps,engine.i,elapsed,engine.start);if(liquidBackdrop.style&&typeof liquidBackdrop.style.setProperty==='function')liquidBackdrop.style.setProperty('--flow-fill-pct',liq.fillPct+'%');liquidBackdrop.classList.toggle('is-pouring',Boolean(running&&!done&&liq.isActivelyPouring));const rm=typeof m==='function'?m(run):{water:0,postIce:0};const metaParts=[run.bean||L('未指定咖啡豆','No coffee selected'),`${rnd(run.dose)}g / ${rnd(rm.water)}g`,Number.isFinite(Number(run.temp))?`${run.temp}°C`:'',rm.postIce>0?`+${rnd(rm.postIce)}g ${L('冰','ice')}`:'',run.grind?`${L('刻度 ','Grind ')}${run.grind}${run.grindUnit?' '+run.grindUnit:''}`:''].filter(Boolean);set(brewMetaLine,metaParts.join(' · '));updateRecoveryBanner();const s=run.steps[engine.i],manual=isPost(s),pour=isPour(s),targetEndMs=engine.start+s.sec*1000,left=Math.max(0,Math.ceil((targetEndMs-elapsed)/1000)),over=Math.max(0,Math.floor((elapsed-targetEndMs)/1000)),water=targetWater(run.steps,engine.i);
 const valveState=inferValveState(run.steps,engine.i);
 if(valveState==='closed'){valveBadge.hidden=false;valveBadge.className='flow-hud-pill is-valve-closed';set(valveBadge,L('🔒 閥門：關閉（浸泡中）','🔒 Valve: Closed (Steeping)'));}
 else if(valveState==='open'){valveBadge.hidden=false;valveBadge.className='flow-hud-pill is-valve-open';set(valveBadge,L('🔓 閥門：開啟（放流中）','🔓 Valve: Open (Draining)'));}
 else{valveBadge.hidden=true;}
 if(Number.isFinite(Number(s.stepTemp))&&Number(s.stepTemp)!==Number(run.temp)){tempBadge.hidden=false;set(tempBadge,L(`🌡 本段水溫 ${s.stepTemp}°C`,`🌡 Step temp ${s.stepTemp}°C`));}
 else{tempBadge.hidden=true;}
 hudBadges.hidden=valveBadge.hidden&&tempBadge.hidden;
 set(counter,L('第 ','Step ')+(engine.i+1)+' / '+run.steps.length);set(action,type(s.type,s.note,s.valve));announceStep(s,engine.i,run.steps.length,water);
 const future=run.steps[engine.i+1];
 const isBedDryStep=!future&&s.type==='滴濾／等待完成';
 finishButton.classList.toggle('is-bed-dry',isBedDryStep);
 set(finishButton,isBedDryStep?L('💧 濾乾停錶','💧 Bed dry — stop'):L('提前結束','Finish early'));
 // Halfway voice callout for timed pour steps >= 20s
 if(running&&pour&&!manual&&s.sec>=20&&(elapsed-engine.start)>=(s.sec*500)&&left>3&&(lastHalfwayRun!==run||lastHalfwayStep!==engine.i)){
  lastHalfwayRun=run;lastHalfwayStep=engine.i;
  speakHalfwayCue(water);
 }
 // 3-second pre-step cue for upcoming step
 if(running&&future&&!manual&&s.sec>=6&&left<=3&&left>0&&preCueCheck.checked&&(lastPreCueRun!==run||lastPreCueStep!==engine.i)){
  lastPreCueRun=run;lastPreCueStep=engine.i;
  playBrewCue('playPreCue');
  speakPreCue(future,targetWater(run.steps,engine.i+1));
 }
 // Live BLE scale telemetry OR pace guide for pour steps
 const scaleLive=readBleScale();
 if(scaleLive&&scaleLive.connected){
  const wStr=scaleLive.weight.toFixed(1),fStr=Math.max(0,scaleLive.flowRate).toFixed(1);
  set(paceGuide,L(`⚖️ 實測 ${wStr}g / 目標 ${water}g · ${fStr} g/s`,`⚖️ Live ${wStr}g / Target ${water}g · ${fStr} g/s`));
  paceGuide.classList.toggle('is-ble-live',true);
  paceGuide.hidden=false;
 }else if(pour&&s.sec>0&&s.water>0){
  const prevW=engine.i>0?targetWater(run.steps,engine.i-1):0;
  const frac=Math.max(0,Math.min(1,(elapsed-engine.start)/(s.sec*1000)));
  const paceW=rnd(prevW+s.water*frac);
  const rate=(s.water/s.sec).toFixed(1);
  set(paceGuide,L(`配速導引：此刻應達 ${paceW} g / ${water} g（${rate} g/s）`,`Live pace: ${paceW} g / ${water} g now (${rate} g/s)`));
  paceGuide.classList.toggle('is-ble-live',false);
  paceGuide.hidden=false;
 }else{
  paceGuide.classList.toggle('is-ble-live',false);
  paceGuide.hidden=true;
 }
 prevStepBtn.hidden=engine.i<=0;
 set(prevStepBtn,L('← 退回上一步','← Previous step'));
 const isFinalTimedDue=!future&&!manual&&elapsed>=targetEndMs;
 if(isFinalTimedDue&&running&&lastNotifiedRun!==run){
  lastNotifiedRun=run;
  const played=playBrewCue('playComplete');
  if(!played&&typeof setTimeout==='function')setTimeout(()=>{if(running&&!done&&lastNotifiedRun===run)try{beep();}catch(e){}},220);
  if(!played&&typeof navigator!=='undefined'&&navigator.vibrate)try{navigator.vibrate([40,80,40]);}catch(e){}
  if(autoFinish.checked&&engine.mode==='auto'){
   finish(targetEndMs);
   if(typeof msg==='function')msg(L('沖煮時間到，已自動結束！','Brew timer complete — auto-finished!'));
   return;
  }
 }
 next.classList.toggle('is-complete-due',isFinalTimedDue);
 if(isFinalTimedDue&&over>=15){
  finishTarget.hidden=false;
  pendingTargetMs=targetEndMs;
  set(finishTarget,L(`忘記按了？改以預計時間（${clock(targetEndMs)}）完成`,`Forgot? Finish at target (${clock(targetEndMs)})`));
 }else{
  finishTarget.hidden=true;
  pendingTargetMs=null;
 }
 set(targetLabel,manual?(s.type==='後加冰塊'?L('本段後加冰量','Ice to add'):L('本段後加水量','Bypass water to add')):pour?L('注水至','Pour to'):L('本段倒數','Step countdown'));
 set(targetNumber,manual?rnd(s.water)+' g':pour?water+' g':clock(left*1000));
 set(added,manual?L('萃取注水目標維持 ','Brew water target remains ')+water+' g'+(s.type==='後加水（bypass）'?' · '+kind(s):''):pour?L('本段新增 ','Add in this step ')+rnd(s.water)+' g':'');
 set(remaining,manual?(!running?L('計時已暫停 · 手動確認','Timer paused · confirm manually'):L('手動確認 · 不強制倒數','Confirm manually · no countdown')):!running?L('計時已暫停','Timer paused'):left?L('剩餘 ','Remaining ')+left+L(' 秒',' s'):L('已達目標時間 · 超過 ','Target reached · +')+over+L(' 秒',' s'));
 set(instruction,s.note||'');set(nextHint,future?L('下一步：','Next: ')+type(future.type,future.note)+' · '+(isPost(future)?rnd(future.water)+' g · '+L('手動確認','Confirm manually'):isPour(future)&&future.water>0?'+'+rnd(future.water)+' g'+L('（至 ',' (to ')+targetWater(run.steps,engine.i+1)+L(' g）· ',' g) · ')+future.sec+L(' 秒',' s'):future.sec+L(' 秒',' s')):manual?L('完成本段後加操作後，再確認完成。','Confirm completion after making this addition.'):isFinalTimedDue?L('已達沖煮目標時間！請移開濾杯並按下完成。','Target brew time reached! Remove brewer and tap Finish.'):L('確認沖煮完成後，按下完成。','Confirm the brew is finished, then tap Finish.'));
 set(next,!running?L('暫停中（請先按繼續計時）','Paused (tap Resume first)'):manual?(future?L('確認本段後加完成','Confirm this addition'):L('確認後加完成，完成沖煮','Confirm addition & finish')):future?L('下一步','Next step'):L('完成沖煮','Finish brewing'));next.disabled=!running;drawTimeline(run);
};
function finish(overrideMs){if(!run)return;noUndo();ms=Number.isFinite(overrideMs)&&overrideMs>=0?overrideMs:now();const actualSec=Math.round(ms/1000),targetSec=Math.round(Number(m(run).total)||0);if(actualSec<30||(targetSec>=60&&actualSec<targetSec*0.45))run._incompleteBrew=true;else delete run._incompleteBrew;running=false;done=true;if(!engine||engine.ref!==run)initialize();recordSplit(engine.i,Math.max(0,ms-engine.start));engine.events.push({step:engine.i,atMs:ms,trigger:'finish'});persistActiveBrew(true);render();const h=review.querySelector('h2');if(h){h.tabIndex=-1;h.focus({preventScroll:true});}review.scrollIntoView({block:'start'});}
begin.onclick=event=>{coffeeAudio.prime();oldStart.call(startButton,event);persistActiveBrew(true);if(run&&run.steps&&run.steps[0])speakStep(run.steps[0],targetWater(run.steps,0));};
startButton.onclick=event=>{coffeeAudio.prime();if(typeof oldStart==='function')oldStart.call(startButton,event);persistActiveBrew(true);};
stickyPauseBtn.onclick=event=>{if(typeof startButton.onclick==='function')startButton.onclick(event);};
const oldMarkClick=$('mark')&&$('mark').onclick;if($('mark')&&oldMarkClick)$('mark').onclick=event=>{oldMarkClick.call($('mark'),event);persistActiveBrew(true);};
const oldUnmarkClick=$('unmark')&&$('unmark').onclick;if($('unmark')&&oldUnmarkClick)$('unmark').onclick=event=>{oldUnmarkClick.call($('unmark'),event);persistActiveBrew(true);};
const oldResetFn=typeof reset==='function'?reset:null;
if(oldResetFn){reset=function(){recoveredInfo=null;clearActiveBrew();return oldResetFn.apply(this,arguments);};}
recoveryAbandonBtn.onclick=()=>{recoveredInfo=null;clearActiveBrew();reset();if(typeof msg==='function')msg(L('已放棄這杯中斷的沖煮','Abandoned recovered brew'));};
recoveryDismissBtn.onclick=()=>{recoveredInfo=null;recoveryBanner.hidden=true;};
next.onclick=()=>{if(!run||!running)return;noUndo();const curMs=now(),stepIdx=engine.i,stepStart=engine.start;if(advance(engine,curMs,run.steps)){recordSplit(stepIdx,curMs-stepStart);playBrewCue('playStep');speakStep(run.steps[engine.i],targetWater(run.steps,engine.i));persistActiveBrew(true);render();}else finish();};
prevStepBtn.onclick=()=>{if(!run||done||!engine||engine.i<=0)return;noUndo();const curElapsed=now(),prevIdx=engine.i-1;if(engine.i===run.steps.length-1||lastNotifiedRun===run)lastNotifiedRun=null;engine.i=prevIdx;engine.start=curElapsed;engine.events.push({step:prevIdx,atMs:curElapsed,trigger:'back'});if(lastPreCueStep>=prevIdx)lastPreCueStep=-1;if(lastHalfwayStep>=prevIdx)lastHalfwayStep=-1;persistActiveBrew(true);render();if(typeof msg==='function')msg(L(`已退回第 ${prevIdx+1} 步`,`Moved back to step ${prevIdx+1}`));};
finishTarget.onclick=()=>{if(!run)return;finish(Number.isFinite(pendingTargetMs)?pendingTargetMs:undefined);};finishButton.onclick=()=>finish();
if(typeof window!=='undefined'&&typeof window.addEventListener==='function'){window.addEventListener('beforeunload',e=>{if(run&&!done){persistActiveBrew(true);e.preventDefault();e.returnValue='';}});window.addEventListener('pagehide',()=>{if(run)persistActiveBrew(true);releaseBrewWakeLock();});window.addEventListener('coffee-ble-weight',e=>handleBleUpdate(e&&e.detail));window.addEventListener('coffee-ble-scale',e=>handleBleUpdate(e&&e.detail));window.addEventListener('coffee-scale-reading',e=>handleBleUpdate(e&&e.detail));if(typeof document!=='undefined'&&typeof document.addEventListener==='function')document.addEventListener('visibilitychange',()=>{if(document.hidden){if(run)persistActiveBrew(true);}else if(run&&running&&!done){acquireBrewWakeLock();render();}});}
bindBleScale();
if(typeof window!=='undefined'){window.CoffeeBrewFlow={persistActiveBrew,persistPrepCountdown,clearActiveBrew,restoreActiveBrew,consumeRestoredCountdown,speakStep,speakHalfwayCue,targetWater,getStepSplits,inferValveState};}
resetButton.onclick=()=>{const saved=run?{r:copy(run),elapsed:now(),marks:copy(marks),done,stepSplits:getStepSplits(),engine:engine?{i:engine.i,start:engine.start,mode:engine.mode}:null}:null;reset();msg(L('已重設，配方與筆記保留','Reset; recipe and notes kept'),saved?()=>{if(run)return;run=saved.r;selected=run.id;ms=saved.elapsed;marks=saved.marks;done=saved.done;running=false;engine=saved.engine?{...saved.engine,ref:run,events:run.guideEvents||[],splits:Array.isArray(saved.stepSplits)?saved.stepSplits.slice():[]}:null;if(engine)run.stepSplits=engine.splits.slice();fill(run);lock(true);persistActiveBrew(true);render();}:null);};again.onclick=()=>resetButton.onclick();
timelineButton.onclick=()=>{const expanded=aside.classList.toggle('expanded');timelineButton.setAttribute('aria-expanded',String(expanded));};
let language=document.documentElement.lang;new MutationObserver(()=>{const next=document.documentElement.lang;if(next!==language){language=next;prepKey='';timelineKey='';syncFsBtn();render();}}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
if(typeof window!=='undefined'&&typeof window.addEventListener==='function')window.addEventListener('coffee-grinder-change',()=>{prepKey='';render();});
const style=E('style');style.textContent=String.raw`.flow-sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}.flow-hud-badges{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:8px;margin:6px auto 8px}.flow-hud-pill{display:inline-flex;align-items:center;gap:5px;padding:5px 12px;border-radius:999px;font-size:13px;font-weight:700;letter-spacing:.01em;border:1px solid var(--rule-strong,rgba(255,255,255,.22));background:var(--surface-2,rgba(255,255,255,.07));color:var(--ink,#f4f1ea)}.flow-hud-pill.is-valve-closed{border-color:rgba(245,158,11,.6);background:rgba(245,158,11,.16);color:#fcd34d}.flow-hud-pill.is-valve-open{border-color:rgba(52,211,153,.55);background:rgba(52,211,153,.14);color:#6ee7b7}.flow-hud-pill.is-temp{border-color:rgba(96,165,250,.55);background:rgba(96,165,250,.14);color:#93c5fd}.flow-actions{margin:12px 0 6px}.flow-actions-sub{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:8px;margin-top:6px}.flow-sticky-pause{display:none}.flow-early-finish{min-height:42px;padding:7px 14px;font-size:13.5px;border-radius:10px}.flow-early-finish.is-bed-dry{border-color:var(--accent-border,rgba(200,138,75,.65));background:var(--accent-soft,rgba(200,138,75,.16));color:var(--ink,#f4f1ea);font-weight:700}.flow-pace-guide.is-ble-live{border-color:rgba(52,211,153,.55);background:rgba(52,211,153,.14)}@media(max-width:700px){#flowBrewing .flow-focus{overflow:visible}#flowBrewing .flow-actions{position:sticky;bottom:max(8px,env(safe-area-inset-bottom));z-index:20;margin:14px -6px 6px;padding:10px;border-radius:14px;border:1px solid var(--rule-strong,rgba(255,255,255,.18));background:var(--surface,#171513);box-shadow:0 -8px 24px rgba(0,0,0,.35)}#flowBrewing .flow-actions #flowNext{margin:0 0 8px;min-height:58px;font-size:20px}#flowBrewing .flow-actions-sub{display:flex;gap:8px;margin-top:0}#flowBrewing .flow-actions-sub>button{flex:1 1 0;min-height:48px;margin:0}#flowBrewing .flow-sticky-pause{display:inline-flex;align-items:center;justify-content:center}}.flow-recovery-banner{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:10px 12px;margin:0 0 10px;border-radius:8px;border:1px solid var(--accent-border,rgba(226,168,99,.55));background:var(--accent-soft,rgba(226,168,99,.14));color:var(--ink,#f4f1ea);font-size:13.5px;text-align:left}.flow-recovery-acts{display:flex;gap:6px;flex-wrap:wrap}.flow-recovery-acts button{margin:0!important;min-height:34px!important;padding:4px 10px!important;font-size:12.5px!important}.flow-recovery-abandon{border-color:var(--danger-border,rgba(255,107,107,.55))!important;color:var(--danger,#fca5a5)!important;background:var(--danger-soft,rgba(255,107,107,.12))!important}.flow-brew-meta{margin:0 0 6px;font-size:13px;opacity:.9}.flow-pace-guide{margin:4px auto 8px;padding:6px 12px;border-radius:999px;display:inline-block;background:var(--accent-soft,rgba(226,168,99,.14));border:1px solid var(--accent-border,rgba(226,168,99,.4));color:var(--ink,#f4f1ea);font-size:13.5px;font-weight:600;font-variant-numeric:tabular-nums}.flow-prev-btn{display:inline-block;margin:6px auto 4px;padding:6px 14px;min-height:38px;font-size:13px;opacity:.88}#guide .coffee-guide-grid{display:block}#coffeeBrewFlow{min-width:0}.flow-progress{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:16px 0}.flow-progress span{padding:12px;text-align:center;border:1px solid var(--rule-strong,#555);border-radius:10px;color:var(--ink-2,#aaa)}.flow-progress .active{background:var(--ink,#f3efe8);color:var(--bg,#11100f);border-color:var(--ink,#f3efe8)}.flow-prepare{max-width:760px;margin:20px auto}.flow-prepare h3{font-size:26px}.flow-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:14px 0}.flow-metric{border:1px solid var(--rule,#444);border-radius:10px;padding:10px 8px;text-align:center;background:var(--surface,#171513)}.flow-metric span{display:block;font-size:13px;color:var(--ink-2,#aaa)}.flow-metric strong{display:block;font-size:20px;font-weight:600;margin-top:4px;color:var(--ink,#f3efe8)}@media(max-width:520px){.flow-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}}.flow-primary{display:block;width:100%;min-height:56px;background:var(--accent,#c88a4b);color:var(--accent-ink,#11100f);border-color:var(--accent,#c88a4b);font-size:22px;margin:16px 0}.flow-brewing{display:grid;grid-template-columns:minmax(0,1fr);gap:20px}.flow-focus{position:relative;overflow:hidden;border-radius:14px;text-align:center}.flow-focus>*:not(.flow-liquid-backdrop){position:relative;z-index:1}.flow-liquid-backdrop{position:absolute;inset:0;pointer-events:none;z-index:0;overflow:hidden;border-radius:inherit}.flow-liquid-fill{position:absolute;left:0;right:0;bottom:0;height:var(--flow-fill-pct,0%);background:linear-gradient(180deg,var(--accent-soft,rgba(200,138,75,.22)) 0%,rgba(200,138,75,.07) 100%);border-top:2px solid var(--accent-border,rgba(200,138,75,.4));transition:height 420ms cubic-bezier(0.23,1,0.32,1)}.flow-pour-ring{position:absolute;left:50%;top:36%;width:180px;height:180px;border-radius:50%;transform:translate(-50%,-50%) scale(.88);border:2px solid var(--accent-border,rgba(200,138,75,.38));opacity:0;transition:opacity 240ms ease}.flow-liquid-backdrop.is-pouring .flow-pour-ring{opacity:.55;animation:flowPourPulse 2.2s ease-in-out infinite}@keyframes flowPourPulse{0%,100%{transform:translate(-50%,-50%) scale(.88);opacity:.26}50%{transform:translate(-50%,-50%) scale(1.16);opacity:.6}}@media(prefers-reduced-motion:reduce){.flow-liquid-fill{transition:none}.flow-liquid-backdrop.is-pouring .flow-pour-ring{animation:none;opacity:.3}}.flow-focus h3{font-size:28px}.flow-target{font-size:clamp(2.5rem,8vw,5.5rem);line-height:1.25;overflow-wrap:anywhere}.flow-remaining{font-size:clamp(1.8rem,4vw,2.8rem);margin:18px 0}.flow-total{display:flex;align-items:center;justify-content:center;gap:12px;margin:16px 0}#guide .flow-total #timer{font-size:2rem}.flow-timeline{min-width:0;border:1px solid var(--rule-strong,#555);border-radius:16px;padding:20px;background:var(--surface,#171513)}.flow-step{display:grid;grid-template-columns:24px minmax(0,1fr);gap:10px;padding:14px;border:1px solid var(--rule,#444);border-radius:10px;margin:12px 0;overflow-wrap:anywhere;background:var(--surface-2,#1f1c19);color:var(--ink,#f3efe8)}.flow-step.current{border:2px solid var(--accent,#c88a4b)}.flow-timeline>h3,.flow-timeline>p,.flow-timeline>[role=list]{display:none}.flow-timeline.expanded>h3,.flow-timeline.expanded>p,.flow-timeline.expanded>[role=list]{display:block}#coffeeReviewPanel{max-width:900px;margin:20px auto}#coffeeReviewPanel #saveCup{width:100%;min-height:56px}#coffeeBrewFlow #coffeeTimerPanel{position:static;max-height:none;overflow:visible;margin:0}#coffeeBrewFlow details{margin-top:16px}@media(min-width:860px){.flow-brewing{grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);align-items:start}.flow-timeline-toggle{display:none}.flow-timeline>h3,.flow-timeline>p,.flow-timeline>[role=list]{display:block}}@media(pointer:coarse){#coffeeBrewFlow button{min-height:52px}}`;
document.head.append(style);if(!restoreActiveBrew())render();
})();
(function(){
if(typeof document==='undefined'||document.getElementById('coffeePwaLoader'))return;
const base=new URL('.',document.currentScript?document.currentScript.src:document.baseURI),script=document.createElement('script');script.id='coffeePwaLoader';script.src=new URL('coffee-pwa.js?v=13',base).href;script.defer=true;document.head.append(script);
})();
