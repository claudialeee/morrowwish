/* Parcel Panic VIP: the phone shell during a day (gameplay director amendments A5/D1 and D2).
   On a touch phone (viewport 600 px wide or less), starting a day (PLAY, a day button, NEXT DAY, Retry, restart)
   enters the page's in-page immersive frame from mini-frame-fullscreen.js, so the site header goes away and the board
   fills the screen; the HUD toolbar folds into one 44 px menu button. Nothing is moved or removed: the toolbar stays
   in its HUD and is shown or hidden with root classes (pp-phone, pp-playing, pp-menu-open). Off on desktop.
   Opening the menu pauses the day; any panel button, a tap outside or Escape closes it and resumes. No storage. */
(()=>{"use strict";
if(document.body?.dataset.game!=="parcel-panic")return;
const root=document.documentElement,NS="http://www.w3.org/2000/svg";
const zh=()=>window.MorrowwishI18n?.get?.()==="zh"||root.lang.toLowerCase().startsWith("zh");
const touch=()=>navigator.maxTouchPoints>0||!!window.matchMedia?.("(pointer:coarse)")?.matches;
const phone=()=>touch()&&window.innerWidth<=600;
const playing=()=>window.__MWMiniActive===true;
// game.js keeps the run flag in a global `let running`; the menu pauses the day by clearing it and restores it on close.
const getRunning=()=>{try{return running===true;}catch{return false;}};
const setRunning=v=>{try{running=v;}catch{}};

const css=document.createElement("style");
const P='html.pp-phone.pp-playing body[data-game="parcel-panic"]';
css.textContent=
"#pp-menu-btn{display:none}"+
P+" #pp-menu-btn{display:inline-flex!important;align-items:center;justify-content:center;order:-1;flex:0 0 auto;box-sizing:border-box;"+
 "width:44px!important;min-width:44px!important;height:44px!important;min-height:44px!important;padding:0!important;margin:0!important;"+
 "border:1px solid #c9b5ce;border-radius:12px;background:#fff9f3;color:#4a3958;cursor:pointer;touch-action:manipulation;"+
 "-webkit-tap-highlight-color:transparent;box-shadow:0 2px 8px #0003;transition:transform .08s,background-color .08s}"+
"#pp-menu-btn:active{transform:scale(.9);background:#f2e1f2}#pp-menu-btn:focus-visible{outline:3px solid #db9ebd;outline-offset:2px}"+
"#pp-menu-btn svg{display:block;pointer-events:none}#pp-menu-btn .pp-ico-close{display:none}"+
"html.pp-menu-open #pp-menu-btn .pp-ico-menu{display:none}html.pp-menu-open #pp-menu-btn .pp-ico-close{display:block}"+
// The board area starts below a 52 px strip that holds only the menu button, so the button never covers the board.
P+" .mw-mini-arcade-frame{position:relative;padding-top:52px!important}"+
P+" .mw-mini-arcade-frame.mw-mini-fullscreen-fallback{padding-top:calc(env(safe-area-inset-top,0px) + 52px)!important}"+
P+" .mw-mini-arcade-frame>.mw-mini-frame-hud{position:absolute!important;top:4px!important;right:max(6px,env(safe-area-inset-right,0px))!important;left:auto!important;"+
 "width:auto!important;max-width:calc(100% - 12px)!important;margin:0!important;padding:0!important;background:transparent!important;border:0!important;box-shadow:none!important;"+
 "z-index:8!important;display:flex!important;flex-direction:row-reverse!important;flex-wrap:wrap!important;justify-content:flex-start!important;align-items:center!important;"+
 "gap:8px!important;overflow:visible!important;box-sizing:border-box!important}"+
P+" .mw-mini-arcade-frame.mw-mini-fullscreen-fallback>.mw-mini-frame-hud{top:calc(env(safe-area-inset-top,0px) + 4px)!important}"+
P+" .mw-mini-arcade-frame>.mw-mini-frame-hud>:not(#pp-menu-btn){display:none!important}"+
// Open: the HUD itself becomes the panel, over the top of the board, with the original controls at 44 px, 8 px apart.
"html.pp-phone.pp-playing.pp-menu-open body[data-game=\"parcel-panic\"] .mw-mini-arcade-frame>.mw-mini-frame-hud{left:max(6px,env(safe-area-inset-left,0px))!important;"+
 "padding:8px!important;background:#fff9f3!important;border:1px solid #c9b5ce!important;border-radius:16px!important;box-shadow:0 12px 36px #0007!important}"+
"html.pp-phone.pp-playing.pp-menu-open body[data-game=\"parcel-panic\"] .mw-mini-arcade-frame>.mw-mini-frame-hud>:is(#help,#restart,#mw-mini-fullscreen,#mw-game-settings){display:inline-flex!important}"+
P+" .mw-mini-frame-hud>:is(#help,#restart){width:44px!important;min-width:44px!important;height:44px!important;min-height:44px!important;padding:0!important;margin:0!important;font-size:18px!important}"+
P+" .mw-mini-frame-hud>#mw-mini-fullscreen{min-width:44px!important;min-height:44px!important;height:44px!important;margin:0!important}"+
P+" .mw-mini-frame-hud #mw-game-settings{gap:8px!important;margin:0!important;padding:0!important}"+
P+" .mw-mini-frame-hud #mw-game-settings button{width:44px!important;min-width:44px!important;height:44px!important;min-height:44px!important;font-size:16px!important}"+
P+" .mw-mini-frame-hud #mw-game-settings .mw-settings-language{width:52px!important;min-width:52px!important;font-size:14px!important}"+
P+" .mw-mini-frame-hud button:active{transform:scale(.92)}"+
// Only if the immersive frame is missing: hide the page header, seed line and badge line during a day instead.
"html.pp-phone.pp-playing.pp-no-immersive body[data-game=\"parcel-panic\"] :is(.game-top>div:not(.scoreboard),.lab-daily,.mw-ach-teaser){display:none!important}";
document.head.append(css);

function icon(cls,lines){const s=document.createElementNS(NS,"svg");
 for(const [k,v] of [["viewBox","0 0 24 24"],["width","24"],["height","24"],["aria-hidden","true"],["focusable","false"],["class",cls]])s.setAttribute(k,v);
 for(const [x1,y1,x2,y2] of lines){const l=document.createElementNS(NS,"line");
  for(const [k,v] of [["x1",x1],["y1",y1],["x2",x2],["y2",y2],["stroke","currentColor"],["stroke-width","2.4"],["stroke-linecap","round"]])l.setAttribute(k,String(v));
  s.append(l);}
 return s;}
let btn=null,wasPlaying=false,paused=false;
function label(){if(!btn)return;const open=root.classList.contains("pp-menu-open"),t=open?(zh()?"关闭菜单":"Close menu"):(zh()?"菜单":"Menu");
 btn.setAttribute("aria-label",t);btn.title=t;btn.setAttribute("aria-expanded",String(open));}
function setOpen(on){
 if(on===root.classList.contains("pp-menu-open"))return;
 root.classList.toggle("pp-menu-open",on);
 if(on){paused=getRunning();if(paused)setRunning(false);}
 else{if(paused&&playing())setRunning(true);paused=false;}
 label();
}
function hud(){return document.querySelector(".mw-mini-frame-hud")||document.querySelector(".game-top .scoreboard");}
function mount(){
 const h=hud();if(!h)return;
 if(!btn){btn=document.createElement("button");btn.type="button";btn.id="pp-menu-btn";btn.className="pp-menu-btn";
  btn.append(icon("pp-ico-menu",[[4,6,20,6],[4,12,20,12],[4,18,20,18]]),icon("pp-ico-close",[[6,6,18,18],[18,6,6,18]]));
  btn.addEventListener("click",e=>{e.stopPropagation();setOpen(!root.classList.contains("pp-menu-open"));});label();}
 if(btn.parentElement!==h){h.prepend(btn);
  // A tap on any panel button closes the menu (and resumes the day) before that button's own handler runs.
  if(!h.dataset.ppMenu){h.dataset.ppMenu="1";h.addEventListener("click",e=>{const b=e.target?.closest?.("button");if(b&&b!==btn)setOpen(false);},true);}}
}
function immerse(){
 if(root.classList.contains("mw-mini-fullscreen-on")){root.classList.remove("pp-no-immersive");return;}
 const fs=document.getElementById("mw-mini-fullscreen");
 if(fs)fs.click();
 const ok=root.classList.contains("mw-mini-fullscreen-on");
 root.classList.toggle("pp-no-immersive",!ok);
 if(!ok)document.querySelector(".mw-mini-arcade-frame,.game-frame")?.scrollIntoView({block:"start"});
}
function sync(){
 const ph=phone(),p=playing();
 root.classList.toggle("pp-phone",ph);root.classList.toggle("pp-playing",p);
 if(!p||!ph)setOpen(false);
 if(!p)root.classList.remove("pp-no-immersive");
 // Only when a day starts: a player who leaves the immersive frame mid-day stays out until the next day.
 if(p&&!wasPlaying&&ph)immerse();
 wasPlaying=p;mount();
}
// Tap outside the open panel: close it, and keep that tap off the board.
document.addEventListener("pointerdown",e=>{if(!root.classList.contains("pp-menu-open"))return;const h=hud();
 if(h&&h.contains(e.target))return;e.preventDefault();e.stopPropagation();setOpen(false);},true);
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&root.classList.contains("pp-menu-open")){e.preventDefault();e.stopPropagation();setOpen(false);}},true);
// Day starts come from clicks (PLAY, day buttons, NEXT DAY, Retry, restart) or keys; check right after their handlers.
document.addEventListener("click",()=>setTimeout(sync,0),true);
document.addEventListener("keyup",()=>setTimeout(sync,0),true);
window.addEventListener("resize",sync);
window.addEventListener("morrowwish-language-change",label);
setInterval(sync,150);
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",sync,{once:true});else sync();
})();
