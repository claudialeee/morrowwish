/* GamePix URL mode only. The approved website and ZIP editions are unchanged. */
(()=>{
'use strict';
const q=new URLSearchParams(location.search);
if(q.get('platform')!=='gamepix'||q.get('delivery')!=='hosted')return;
window.PawsiblyGamePixHosted=true;
// Existing shared SFX pause guard and analytics opt-out; no cross-site visitor tracking.
window.ARCADE_COLLECTOR='/api/preview-disabled';
document.documentElement.classList.add('cg-embedded','paws-gamepix-hosted');
let sdk,loaded=false,started=false,pending=false,music=false,pausedAt=0;
const reasons=new Set();
function pause(reason,on){
 const was=reasons.size>0;
 if(on)reasons.add(reason);else reasons.delete(reason);
 const now=reasons.size>0;
 window.__PAWSIBLY_HOSTED_PAUSED__=window.__CAT_BOND_HOSTED_PAUSED__=now;
 if(now&&!was){
  pausedAt=performance.now();music=!!window.MorrowwishCatMusic?.status?.().playing;
  window.MorrowwishCatMusic?.stop?.();window.MorrowwishAudio?.stop?.();
  window.dispatchEvent(new Event('pawsibly-hosted-pause'));
 }else if(was&&!now){
  window.dispatchEvent(new CustomEvent('pawsibly-hosted-resume',{detail:performance.now()-pausedAt}));
  window.MorrowwishAudio?.start?.();if(music)window.MorrowwishCatMusic?.start?.();
 }
}
document.addEventListener('visibilitychange',()=>pause('hidden',document.hidden));
window.addEventListener('blur',()=>pause('blur',true));window.addEventListener('focus',()=>pause('blur',false));
for(const name of ['pointerdown','pointermove','pointerup','touchstart','touchmove','touchend','mousedown','mouseup','keydown','keyup','click']){
 window.addEventListener(name,e=>{if(window.__PAWSIBLY_HOSTED_PAUSED__||(name==='click'&&e.target?.closest?.('a[href],#shareResult,.mw-settings-share'))){e.preventDefault();e.stopImmediatePropagation();}},{capture:true,passive:false});
}
if(document.hidden)pause('hidden',true);
function start(){if(!loaded||started||!pending)return;try{sdk.lifecycle.gameStart();started=true;window.__PAWSIBLY_GPX_STARTED__=true}catch(e){console.warn('[GamePix] start',e)}}
window.addEventListener('pawsibly-hosted-start',()=>{pending=true;start()});
window.GamePixConfig={lifecycle:'manual'};
const script=document.createElement('script');script.src='https://integration.gamepix.com/sdk/v3/gamepix.sdk.js';
script.onload=()=>{
 sdk=window.GamePix;if(!sdk)return;
 sdk.events.on('pause',()=>pause('sdk',true));sdk.events.on('resume',()=>pause('sdk',false));sdk.lifecycle.loading(0);
 const deadline=Date.now()+45000;
 const ready=async()=>{if(Date.now()>deadline)return;
  if(!window.__PAWSIBLY_READY__){requestAnimationFrame(ready);return}
  try{sdk.lifecycle.loading(100);await sdk.lifecycle.loaded();loaded=true;window.__PAWSIBLY_GPX_LOADED__=true;start()}catch(e){console.warn('[GamePix] load',e)}
 };requestAnimationFrame(ready);
};
script.onerror=()=>console.warn('[GamePix] SDK unavailable; guest gameplay remains available');
document.head.appendChild(script);
})();
