/* Elsewhere owns its current story surface. External portals own fullscreen. */
(()=>{
'use strict';
const q=new URLSearchParams(location.search);
if(window.MWGamePix||q.get('platform')==='gamepix'||q.get('platform')==='crazygames'||q.get('utm_source')==='crazygames')return;
const root=document.documentElement,main=document.querySelector('main');
if(!main)return;
main.classList.add('mw-immersive-target');
let fallback=false,wasActive=false,scrollY=0;
const button=document.createElement('button');
button.id='mw-fullscreen-toggle';button.type='button';button.className='elsewhere-fullscreen-toggle';
const active=()=>fallback||document.fullscreenElement===main;
// Inline icons: the ⛶ glyph has no coverage in many phone fonts and rendered as an empty box.
const svg=d=>'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>';
const ENTER=svg('M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5'),EXIT=svg('M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5');
function sync(){
 const on=active(),zh=root.lang.toLowerCase().startsWith('zh');
 const label=on?(zh?'退出全屏':'Exit fullscreen'):(zh?'游戏全屏':'Game fullscreen');
 root.classList.toggle('mw-fs-active',on);
 main.classList.toggle('mw-immersive-fallback',fallback);
 if(button.dataset.icon!==(on?'exit':'enter')){button.dataset.icon=on?'exit':'enter';button.innerHTML=on?EXIT:ENTER}button.title=label;
 button.setAttribute('aria-label',label);button.setAttribute('aria-pressed',String(on));
 if(on!==wasActive){wasActive=on;if(!on)requestAnimationFrame(()=>window.scrollTo(0,scrollY));window.dispatchEvent(new CustomEvent('morrowwish-fullscreen-change',{detail:{active:on,native:document.fullscreenElement===main,surfaceOnly:true}}));}
}
async function leave(){
 fallback=false;
 if(document.fullscreenElement===main){try{await document.exitFullscreen()}catch{}}
 sync();
}
async function enter(){
 scrollY=window.scrollY;
 if(!navigator.maxTouchPoints&&!matchMedia('(pointer:coarse)').matches&&typeof main.requestFullscreen==='function'){
  try{await main.requestFullscreen({navigationUI:'hide'});sync();main.scrollTop=0;return}catch{}
 }
 fallback=true;sync();main.scrollTop=0;
}
function mount(){
 const host=document.querySelector('#game:not([hidden]) .game-tools,#ending:not([hidden]) .game-tools');
 if(host){
  if(button.parentElement!==host)host.append(button);
 }else{
  if(button.isConnected)button.remove();
  if(active())void leave();
 }
 sync();
}
button.addEventListener('click',()=>{if(active())void leave();else void enter()});
document.addEventListener('fullscreenchange',sync);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&fallback){e.preventDefault();void leave()}});
new MutationObserver(mount).observe(main,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['lang']});
mount();
})();
