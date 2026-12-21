"use strict";
// Flip Dash VIP: Dash input. A press held for 0.28 s on the board (canvas or its frame), or Shift, the Right arrow or
// D, spends a full Dash meter (window.__flipDash.dash(); the dash itself lives in the game factory in upgrade.js).
// It remembers that the player has dashed before, so the in-run teaching line stops, and it writes a one-line dash
// summary on the result card. Text only. Built on window.FDVIP (vip-meta.js).
(()=>{
const hub=window.FDVIP;if(!hub)return;
const HOLD=280,KEYS=["Shift","ArrowRight","d","D"];
const tryDash=()=>hub.running()&&!!window.__flipDash?.dash?.();
let timer=0,pressId=null;
const release=e=>{if(e&&pressId!==null&&e.pointerId!==pressId)return;clearTimeout(timer);timer=0;pressId=null;};
document.addEventListener("pointerdown",e=>{
 const board=document.getElementById("game");
 if(!board||!hub.running()||pressId!==null||(e.target!==board&&e.target!==board.parentElement))return;
 pressId=e.pointerId;timer=setTimeout(()=>{timer=0;if(pressId!==null)tryDash();},HOLD);
},true);
for(const name of ["pointerup","pointercancel"])window.addEventListener(name,release,true);
window.addEventListener("blur",()=>release());
window.addEventListener("keydown",e=>{if(!e.repeat&&KEYS.includes(e.key))tryDash();});
// Teach the dash until the player has used it once.
hub.addMods(()=>({dashKnown:(hub.profile().dashes||0)>0}));
hub.on("dash",()=>{const p=hub.profile();p.dashes=(p.dashes||0)+1;hub.save();});
let last=null;
const paint=()=>{if(!last)return;const el=hub.panel("result","fd-vip-dash",40),n=last.dashes||0,b=last.smashes||0;
 el.textContent=n?hub.L("DASH x"+n+"  ·  "+b+(b===1?" BLOCK SMASHED":" BLOCKS SMASHED"),"冲刺 "+n+" 次  ·  撞碎 "+b+" 个方块")
  :hub.L("DASH: close calls, stars and dodged lasers fill it. When full, hold or press Shift.","冲刺：险过、星星和躲过激光都能充能，充满后长按或按 Shift。");};
hub.on("death",run=>{last=run;paint();});
hub.on("language",paint);
})();
