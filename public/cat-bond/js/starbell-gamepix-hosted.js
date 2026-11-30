/* Starbell-only hosted integration, never the normal website or legacy Cat Bond. */
(()=>{
'use strict';
if(!window.CatBondPlatform?.hostedGamePix)return;
const root=document.documentElement;root.classList.add('starbell-gamepix-hosted');
window.ARCADE_COLLECTOR='/starbell/_api/preview-disabled';
const reasons=new Set(),tasks=new Map();let counter=0,pausedAt=0,pausedTotal=0,loaded=false,started=false,pending=false,sdk;
const realNow=()=>performance.now(),logicalNow=()=>realNow()-pausedTotal-(reasons.size?realNow()-pausedAt:0);
function schedule(task){
 if(reasons.size||!tasks.has(task.id))return;
 task.due=realNow()+task.remaining;task.handle=window.setTimeout(()=>{
  task.handle=null;
  if(!tasks.has(task.id))return;
  if(reasons.size){task.remaining=0;return;}
  if(!task.repeat)tasks.delete(task.id);
  try{task.fn(...task.args)}finally{if(task.repeat&&tasks.has(task.id)){task.remaining=task.delay;schedule(task)}}
 },task.remaining);
}
function add(fn,ms,repeat,args){if(typeof fn!=='function')throw TypeError('Function timer required');const delay=Math.max(0,Number(ms)||0),task={id:++counter,fn,args,delay,remaining:delay,repeat,handle:null,due:0};tasks.set(task.id,task);schedule(task);return task.id;}
function clear(id){const task=tasks.get(id);if(!task)return;window.clearTimeout(task.handle);tasks.delete(id)}
const clock=Object.freeze({now:logicalNow,setTimeout:(fn,ms,...args)=>add(fn,ms,false,args),setInterval:(fn,ms,...args)=>add(fn,ms,true,args),clearTimeout:clear,clearInterval:clear});
function pause(reason,on){
 const was=reasons.size>0;
 if(on)reasons.add(reason);else reasons.delete(reason);
 const now=reasons.size>0;
 if(now&&!was){
  pausedAt=realNow();root.classList.add('starbell-gamepix-paused');
  for(const task of tasks.values())if(task.handle!==null){task.remaining=Math.max(0,task.due-pausedAt);window.clearTimeout(task.handle);task.handle=null}
  window.MorrowwishAudio?.stop?.();
  const g=window.__game;if(g){g.keys={};if(g.mouse){g.mouse.down=false;g.mouse.active=false}if(g.joystick)g.joystick.active=false;}
 }else if(was&&!now){
  pausedTotal+=realNow()-pausedAt;root.classList.remove('starbell-gamepix-paused');
  for(const task of tasks.values())schedule(task);
  window.MorrowwishAudio?.start?.();
  window.MorrowwishMusic?.start?.();
 }
}
function start(){pending=true;if(!loaded||started)return;try{sdk.lifecycle.gameStart();started=true;window.__STARBELL_GPX_STARTED__=true}catch(e){console.warn('[GamePix] start',e)}}
window.StarbellGamePix=Object.freeze({start,clock,get paused(){return reasons.size>0},get loaded(){return loaded}});
document.addEventListener('visibilitychange',()=>pause('hidden',document.hidden));
window.addEventListener('blur',()=>pause('blur',true));window.addEventListener('focus',()=>pause('blur',false));
for(const type of ['pointerdown','pointermove','pointerup','touchstart','touchmove','touchend','mousedown','mouseup','keydown','keyup','click']){
 window.addEventListener(type,e=>{if(reasons.size||(type==='click'&&e.target?.closest?.('a[href]:not([href^="#"]),[data-system="leisure"],[data-system="share"],[data-system="fullscreen"],.mw-settings-share,#mw-fullscreen-toggle'))){e.preventDefault();e.stopImmediatePropagation()}},{capture:true,passive:false});
}
if(document.hidden)pause('hidden',true);
window.GamePixConfig={lifecycle:'manual'};
const script=document.createElement('script');script.src='https://integration.gamepix.com/sdk/v3/gamepix.sdk.js';
script.onload=()=>{
 sdk=window.GamePix;if(!sdk)return;
 sdk.events.on('pause',()=>pause('sdk',true));sdk.events.on('resume',()=>pause('sdk',false));sdk.lifecycle.loading(0);
 const deadline=realNow()+60000;
 async function ready(){
  if(realNow()>deadline){console.warn('[GamePix] Starbell readiness timeout');return;}
  if(!window.__CAT_BOND_READY__||!window.CatBondResonance||!window.CatBondCanonicalWorld||!window.CatBondTitlePrologue?.available?.()){requestAnimationFrame(ready);return}
  try{await document.fonts?.ready;sdk.lifecycle.loading(100);await sdk.lifecycle.loaded();loaded=true;window.__STARBELL_GPX_LOADED__=true;if(pending)start()}catch(e){console.warn('[GamePix] load',e)}
 }requestAnimationFrame(ready);
};
script.onerror=()=>console.warn('[GamePix] SDK unavailable; guest gameplay remains available');
document.head.appendChild(script);
})();
