/* Only explicit GamePix hosted URLs load the real GamePix v3 SDK.
   Do not change ordinary website, ZIP builds, CrazyGames or itch.io. */
(()=>{
'use strict';
const q=new URLSearchParams(location.search),slug=location.pathname.split('/').filter(Boolean)[0];
if(q.get('platform')!=='gamepix'||q.get('delivery')!=='hosted'||!['tiny-town','elsewhere','flip-dash','parcel-panic','pocket-aquarium'].includes(slug))return;
const root=document.documentElement;root.classList.add('mw-gamepix-hosted');root.dataset.mwGamepix=slug;
window.ARCADE_COLLECTOR='/api/preview-disabled';
let sdk,loaded=false,started=false,pending=false,pausedAt=0,musicWasPlaying=false,dreamWasPlaying=false;
const reasons=new Set();
function pause(reason,on){
 const was=reasons.size>0;
 if(on)reasons.add(reason);else reasons.delete(reason);
 const now=reasons.size>0;
 window.__MW_GAMEPIX_PAUSED__=window.__CAT_BOND_HOSTED_PAUSED__=now;
 if(now&&!was){
  pausedAt=performance.now();root.classList.add('mw-gamepix-paused');
  musicWasPlaying=!!window.MorrowwishMusic?.status?.().playing;
  dreamWasPlaying=window.DreamAudio?.status?.().paused===false;
  window.MorrowwishMusic?.stop?.();window.MorrowwishAudio?.stop?.();window.DreamAudio?.stop?.();
  window.dispatchEvent(new Event('mw-gamepix-pause'));
 }else if(was&&!now){
  root.classList.remove('mw-gamepix-paused');
  window.dispatchEvent(new CustomEvent('mw-gamepix-resume',{detail:performance.now()-pausedAt}));
  window.MorrowwishAudio?.start?.();
  if(musicWasPlaying)window.MorrowwishMusic?.start?.();
  if(dreamWasPlaying)window.DreamAudio?.start?.();
 }
}
function start(){pending=true;if(!loaded||started)return;try{sdk.lifecycle.gameStart();started=true;window.__MW_GAMEPIX_STARTED__=true}catch(e){console.warn('[GamePix] start',e)}}
window.MWGamePix=Object.freeze({start,get loaded(){return loaded},get paused(){return reasons.size>0}});
document.addEventListener('visibilitychange',()=>pause('hidden',document.hidden));
window.addEventListener('blur',()=>pause('blur',true));window.addEventListener('focus',()=>pause('blur',false));
const external='a[href]:not([href^="#"]),#shareGame,#shareEnding,#savePostcard,[data-share],.mw-settings-share,.lab-top-share,#lab-share,#lab-next,#mw-fullscreen-toggle,#mw-mini-fullscreen';
for(const type of ['pointerdown','pointermove','pointerup','touchstart','touchmove','touchend','mousedown','mouseup','keydown','keyup','click']){
 window.addEventListener(type,e=>{if(window.__MW_GAMEPIX_PAUSED__||(type==='click'&&e.target?.closest?.(external))){e.preventDefault();e.stopImmediatePropagation()}},{capture:true,passive:false});
}
if(document.hidden)pause('hidden',true);
window.GamePixConfig={lifecycle:'manual'};
const script=document.createElement('script');script.src='https://integration.gamepix.com/sdk/v3/gamepix.sdk.js';
script.onload=()=>{
 sdk=window.GamePix;if(!sdk)return;
 sdk.events.on('pause',()=>pause('sdk',true));sdk.events.on('resume',()=>pause('sdk',false));sdk.lifecycle.loading(0);
 const ready=async()=>{
  // All normal source scripts, artwork and controls mount before loading completes.
  try{await document.fonts?.ready;sdk.lifecycle.loading(100);await sdk.lifecycle.loaded();loaded=true;window.__MW_GAMEPIX_LOADED__=true;if(pending)start()}catch(e){console.warn('[GamePix] loaded',e)}
 };
 if(document.readyState==='complete')ready();else window.addEventListener('load',ready,{once:true});
};
script.onerror=()=>console.warn('[GamePix] SDK unavailable; guest gameplay remains available');
document.head.appendChild(script);
})();
