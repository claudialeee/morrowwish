"use strict";
// Flip Dash VIP progression core: an event bus fed by the game (upgrade.js emits start, close, star, laser,
// pickup, shield-used, sector, death), a saved profile, run modifiers, and shared places for text panels.
// It draws nothing: panels use the game's existing classes (lab-daily, lab-meta, score-chip, overlay-copy).
(()=>{
const KEY="fd-vip-profile-v1";
const read=()=>{try{return JSON.parse(localStorage.getItem(KEY)||"{}")||{};}catch(e){return{};}};
const profile=Object.assign({sparks:0,xp:0},read());
const subs={},modSources=[],panels={start:[],result:[]},views={};
let view="classic";
const FDVIP=window.FDVIP={
 profile:()=>profile,
 save(){try{localStorage.setItem(KEY,JSON.stringify(profile));}catch(e){}},
 on(name,fn){(subs[name]=subs[name]||[]).push(fn);},
 emit(name,data){for(const fn of [...(subs[name]||[]),...(subs["*"]||[]).map(f=>d=>f(name,d))]){try{fn(data);}catch(e){console.error("FDVIP",name,e);}}},
 // Run modifiers: every source returns an object; later sources win on the same key.
 addMods(fn){modSources.push(fn);},
 mods(){const m={};for(const fn of modSources){try{Object.assign(m,fn()||{});}catch(e){console.error("FDVIP mods",e);}}return m;},
 award(n,reason){n=Math.max(0,Math.round(n));if(!n)return;profile.sparks+=n;profile.xp+=n;FDVIP.save();FDVIP.emit("sparks",{n,reason});},
 zh:()=>window.MorrowwishI18n?.get?.()==="zh"||document.documentElement.lang.startsWith("zh"),
 L:(en,cn)=>FDVIP.zh()?cn:en,
 // A text panel on the start card ("start", shown before a run) or the result card ("result"); order sorts them.
 panel(where,id,order=50){let el=document.getElementById(id);if(!el){el=document.createElement("div");el.id=id;el.className="lab-meta fd-vip-panel";el.dataset.order=order;panels[where].push(el);place();}return el;},
 // Views (vip-levels-ui.js): a panel tagged with a view shows only in that view; untagged panels show in every view.
 view:()=>view,
 setView(v){if(typeof v==="string"&&v!==view){view=v;place();}},
 panelView(id,v){views[id]=v;place();},
 running:()=>document.documentElement.classList.contains("fd-running"),
 // A Head Start run begins mid-course, so the best-run ghost (a full run from 0 s) would not match it: ghost.js
 // neither shows nor records the ghost on such a run.
 ghostOff:()=>!!(lastStart&&lastStart.mods&&lastStart.mods.startSector>0)
};
let lastStart=null;FDVIP.on("start",d=>{lastStart=d;});
function place(){
 const panel=document.querySelector("#overlay .overlay-panel");if(!panel)return;
 const extras=panel.querySelector(".lab-extra"),play=document.getElementById("play-btn");
 const result=extras&&!extras.hidden;
 // Result panels go right under the replay row, so RETRY stays near the top of the card on phones.
 let anchor=extras&&(extras.querySelector(".lab-buttons")||extras.firstElementChild);
 for(const el of [...panels.start,...panels.result].sort((a,b)=>a.dataset.order-b.dataset.order)){
  const mine=panels.result.includes(el),tag=views[el.id];el.hidden=mine!==result||(!!tag&&tag!==view);
  if(mine&&anchor){if(anchor.nextElementSibling!==el)anchor.after(el);anchor=el;}
  else if(mine&&extras&&el.parentNode!==extras)extras.prepend(el);
  else if(!mine&&play&&el.parentNode!==play.parentNode)play.before(el);
 }
 FDVIP.emit("panels",{result});
}
FDVIP.place=place;
new MutationObserver(place).observe(document.documentElement,{attributes:true});
document.addEventListener("DOMContentLoaded",()=>{const ex=document.querySelector(".lab-extra");if(ex)new MutationObserver(place).observe(ex,{attributes:true});place();});
window.addEventListener("morrowwish-language-change",()=>FDVIP.emit("language",{}));
})();
