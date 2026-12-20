/* GamePix hosted URL delivery only. No SDK or behavior changes in the
 * website, CrazyGames, itch.io, or platform ZIP builds. */
(()=>{
 'use strict';
 if(!window.CatBondPlatform?.hostedGamePix)return;
 const reasons=new Set();let musicWasPlaying=false,loaded=false,started=false,startPending=!!window.__CAT_BOND_STARTED__,sdk;
 const pause=(reason,on)=>{
  const was=reasons.size>0;
  if(on)reasons.add(reason);else reasons.delete(reason);
  const now=reasons.size>0;
  window.__CAT_BOND_HOSTED_PAUSED__=now;
  if(now&&!was){
   musicWasPlaying=!!window.MorrowwishMusic?.status?.().playing;
   window.MorrowwishMusic?.stop?.();window.MorrowwishAudio?.stop?.();
   const game=window.__game;
   if(game){game.keys={};if(game.mouse)game.mouse.down=false;if(game.joystick)game.joystick.active=false;}
  }else if(was&&!now){
   window.MorrowwishAudio?.start?.();
   if(musicWasPlaying)window.MorrowwishMusic?.start?.();
  }
 };
 document.addEventListener('visibilitychange',()=>pause('hidden',document.hidden));
 window.addEventListener('blur',()=>pause('blur',true));
 window.addEventListener('focus',()=>pause('blur',false));
 for(const event of ['pointerdown','pointermove','pointerup','touchstart','touchmove','touchend','mousedown','mouseup','keydown','keyup','click']){
  document.addEventListener(event,e=>{if(window.__CAT_BOND_HOSTED_PAUSED__){e.preventDefault();e.stopImmediatePropagation();}else if(event==='click'&&e.target?.closest?.('a[href]')){e.preventDefault();e.stopImmediatePropagation();}},{capture:true,passive:false});
 }
 const removeLinks=()=>{for(const e of document.querySelectorAll('a[href],#fab-debug-unlock,#btn-debug')){e.hidden=true;e.tabIndex=-1;e.setAttribute('aria-hidden','true');}for(const e of document.querySelectorAll('.mw-settings-share'))e.remove();};
 const protectControls=()=>{removeLinks();new MutationObserver(records=>{if(records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&(n.matches?.('a[href],.mw-settings-share')||n.querySelector?.('a[href],.mw-settings-share')))))removeLinks()}).observe(document.body,{childList:true,subtree:true});};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',protectControls,{once:true});else protectControls();
 if(document.hidden)pause('hidden',true);
 function start(){if(!loaded||!startPending||started)return;try{sdk.lifecycle.gameStart();started=true;window.__CAT_BOND_GPX_STARTED__=true;}catch(e){console.warn('[GamePix] start',e)}}
 window.addEventListener('cat-bond-hosted-start',()=>{startPending=true;start()});
 window.GamePixConfig={lifecycle:'manual'};
 const script=document.createElement('script');script.src='https://integration.gamepix.com/sdk/v3/gamepix.sdk.js';
 script.onload=()=>{
  sdk=window.GamePix;if(!sdk)return;
  sdk.events.on('pause',()=>pause('sdk',true));sdk.events.on('resume',()=>pause('sdk',false));
  sdk.lifecycle.loading(0);
  const deadline=Date.now()+45000;
  const ready=async()=>{
   if(Date.now()>deadline){console.warn('[GamePix] loading timed out');return;}
   if(!window.__CAT_BOND_READY__||!window.CatBondArtworkStatus?.breedsLoaded||!window.CatBondPremiumCinematics?.ready){requestAnimationFrame(ready);return;}
   try{sdk.lifecycle.loading(100);await sdk.lifecycle.loaded();loaded=true;window.__CAT_BOND_GPX_LOADED__=true;start()}catch(e){console.warn('[GamePix] load',e)}
  };requestAnimationFrame(ready);
 };
 script.onerror=()=>console.warn('[GamePix] SDK unavailable; guest gameplay remains available');
 document.head.appendChild(script);
})();
