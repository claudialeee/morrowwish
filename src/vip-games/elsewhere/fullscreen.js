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
function sync(){
 const on=active(),zh=root.lang.toLowerCase().startsWith('zh');
 const label=on?(zh?'退出全屏':'Exit fullscreen'):(zh?'游戏全屏':'Game fullscreen');
 root.classList.toggle('mw-fs-active',on);
 main.classList.toggle('mw-immersive-fallback',fallback);
 const icon=on?'↙':'⛶';if(button.textContent!==icon)button.textContent=icon;button.title=label;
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
