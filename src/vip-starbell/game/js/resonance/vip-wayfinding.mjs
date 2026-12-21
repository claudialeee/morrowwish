// VIP Starbell wayfinding: the main-quest Starbell compass and bell ratings for the bridge and echo puzzles.
import {syncChimes} from "./vip-chimes.mjs?v=vip-story-16";
const LEGACY="starbell_vip_puzzle_bells_v1",CLAIM="starbell_vip_puzzle_bells_claim_v1";
const names=["","一","二","三"];
const read=k=>{try{const v=JSON.parse(localStorage.getItem(k)||"null");return v&&typeof v==="object"?v:null;}catch(_){return null;}};
// A save is identified by its journey id and hero, so a new game in the same slot is a different save.
const saveId=S=>S&&Array.isArray(S.cats)&&S.cats.length?[S.analyticsJourneyId||"",(S.cats.find(c=>c?.protagonist)||S.cats[0])?.uid||""].join("|"):null;
const slotState=id=>{const d=globalThis.State?.getSaveSlot?.(id)?.data;return d?.snapshotVersion===1?d.state:d;};
const maxInto=(to,from)=>{for(const [op,n] of Object.entries(from||{}))if(Number.isInteger(n)&&n>(to[op]||0))to[op]=n;return to;};
// The old device-wide record is earmarked for the save in the active slot, or the latest saved one if that slot is empty.
export function claimDeviceBells(){
 try{
  const st=globalThis.State,old=localStorage.getItem(LEGACY);if(old===null||!st?.SAVE_SLOT_IDS)return false;
  let claim=read(CLAIM);
  if(!claim){
   const ids=[st.activeSlot(),...[...st.SAVE_SLOT_IDS].sort((a,b)=>(st.getSaveSlot(b)?.savedAt||0)-(st.getSaveSlot(a)?.savedAt||0))];
   claim={save:ids.map(id=>saveId(slotState(id))).find(Boolean)||null,bells:{}};
  }
  maxInto(claim.bells,read(LEGACY));localStorage.setItem(CLAIM,JSON.stringify(claim));localStorage.removeItem(LEGACY);return true;
 }catch(_){return false;}
}
claimDeviceBells();
// Best bells live in each save, so another slot or a new game never shows them.
function best(){
 const st=globalThis.State,S=st?.S;if(!S)return {};
 if(!S.vipPuzzleBells||typeof S.vipPuzzleBells!=="object")S.vipPuzzleBells={};
 const claim=read(CLAIM);
 // A record migrated while no save existed goes to the first save played.
 // The choice is written at once, so a failed save cannot hand the same record to a second game.
 if(claim&&!claim.save&&(claim.save=saveId(S)))try{localStorage.setItem(CLAIM,JSON.stringify(claim));}catch(_){}
 if(claim?.save&&claim.save===saveId(S)){
  maxInto(S.vipPuzzleBells,claim.bells);
  // Keep the earmark until the merged record is really saved.
  if(st.save?.()?.ok)try{localStorage.removeItem(CLAIM);}catch(_){}
 }
 return S.vipPuzzleBells;
}
// Bridges: three bells for no missteps and no help. Echo search: three bells for at most four empty rings.
export function rateSpatial(sp){
 const helps=sp.vipHelps||0;
 if(sp.kind==="bridge"){const slips=sp.vipSlips||0,n=slips+helps;return {bells:n===0?3:n<=2?2:1,count:slips,unit:["踩空","missteps"]};}
 if(sp.operation==="puzzle:shadow-bridge"&&sp.shadowRevision===3){const rings=sp.vipRings||0;return {bells:rings<=4&&!helps?3:rings<=9&&helps<=1?2:1,count:rings,unit:["空铃","empty rings"]};}
 return null;
}
export function puzzleRating(sp){
 const r=rateSpatial(sp);if(!r)return null;
 const all=best(),prev=all[sp.operation]||0;
 if(r.bells>prev){all[sp.operation]=r.bells;globalThis.State?.save?.();syncChimes();}
 const top=Math.max(prev,r.bells);
 return {bells:r.bells,text:["星铃评价："+names[r.bells]+"铃 · "+r.unit[0]+" "+r.count+" 次"+(prev?" · 最佳 "+names[top]+"铃":""),"Starbell rating: "+r.bells+"/3 · "+r.count+" "+(r.count===1?r.unit[1].replace(/s$/,""):r.unit[1])+(prev?" · best "+top+"/3":"")]};
}
// A dialogue that names the fight opens it (world-runtime chainEncounter). Each chained scene maps to the scene whose
// dialogue names it. The chain arms only on the frame where the story moved on from that dialogue, seen by the same save:
// into the chained scene from its namer, or (B-01 names its own fight) from lines pending to lines done.
export const CHAIN_FROM=Object.freeze({"harbor:H-04":"harbor:H-03","forge:E-03":"forge:E-02","finale:B-01":"finale:B-01","finale:B-03":"finale:B-02"});
export function chainArms(prev,next){return !!(prev&&next&&prev.owner===next.owner&&CHAIN_FROM[next.id]===prev.id&&(prev.id!==next.id||prev.pend&&!next.pend));}
// Golden echo from the hero toward the objective: a dotted trail, a travelling spark and rings on the target.
// bold thickens the trail where the art is busy and seen small, such as the atlas on a phone.
export function compassPaint(c,from,to,W,H,t,bold=1){
 const life=3.2;if(t>life)return false;
 const fade=Math.min(1,(life-t)/.6),a=[from[0]*W,from[1]*H],b=[to[0]*W,to[1]*H],u=Math.min(W,H)*bold;
 const len=Math.hypot(b[0]-a[0],b[1]-a[1])||1,dir=[(b[0]-a[0])/len,(b[1]-a[1])/len];
 c.save();c.globalAlpha=fade;c.lineCap="round";
 // A dark underlay keeps the trail readable on bright art such as the world atlas.
 c.strokeStyle="rgba(74,46,10,.55)";c.lineWidth=Math.max(2,u*.006)*2.4;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();
 c.strokeStyle="#ffe7a3";c.lineWidth=Math.max(2,u*.006);c.setLineDash([u*.012,u*.02]);c.lineDashOffset=-t*u*.08;
 c.shadowColor="#c98f2a";c.shadowBlur=u*.012;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();c.setLineDash([]);
 const k=(t*.9)%1,sp=[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];
 c.fillStyle="#fff3c4";c.beginPath();c.arc(sp[0],sp[1],u*.011,0,Math.PI*2);c.fill();
 for(let i=0;i<3;i++){const q=((t*.8)+i/3)%1;c.globalAlpha=fade*(1-q);c.beginPath();c.ellipse(b[0],b[1],u*(.03+.07*q),u*(.018+.04*q),0,0,Math.PI*2);c.strokeStyle="rgba(74,46,10,.5)";c.lineWidth=Math.max(1.5,u*.004)+3;c.stroke();c.strokeStyle="#ffd77a";c.lineWidth=Math.max(1.5,u*.004);c.stroke();}
 // When the target is off screen the arrowhead near the hero still shows the heading.
 c.globalAlpha=fade;c.fillStyle="#ffe7a3";const tip=[a[0]+dir[0]*u*.09,a[1]+dir[1]*u*.09],side=[-dir[1],dir[0]];
 c.beginPath();c.moveTo(tip[0]+dir[0]*u*.022,tip[1]+dir[1]*u*.022);c.lineTo(tip[0]+side[0]*u*.016,tip[1]+side[1]*u*.016);c.lineTo(tip[0]-side[0]*u*.016,tip[1]-side[1]*u*.016);c.closePath();c.fill();
 c.restore();return true;
}
// Luna's hint ladder: concept, then method, then a glowing control. It never acts for the player.
export function hintKey(sp,action){
 if(!action)return "";
 if(action.type==="aim")return "aim:"+(sp.shadowRevision===3?"echo":action.x<(sp.angle??.5)?"L":"R");
 return action.type+(action.i!==undefined?":"+action.i:"");
}
// Asking again at the same step climbs a rung; any other step starts over.
export function climbRung(prev,step,owner){const same=prev?.owner===owner&&prev.step===step;return {same,tier:same?Math.min(3,prev.tier+1):1};}
export function hintStep(sp,help){return [sp.operation,hintKey(sp,help),sp.node,sp.branch,sp.discoveries?.length||0,sp.shadowPhase??""].join("|");}
const say=(zh,en)=>[zh,en];
export function lunaHint(sp,help,tier){
 const glow=hintKey(sp,help),point=say("亮起的就是现在该按的那一步，由你来按。","The glowing control is the next step. Press it yourself.");
 // Nothing is left to solve here, so this hint is free; the echo search never glows.
 if(help.type==="cross"){
  if(tier===1)return {text:say("这里都完成了，可以继续前进。","Everything here is done. You can move on."),free:true};
  if(tier===2||sp.shadowRevision===3)return {text:say("用下方继续前进的按钮离开这里。","Use the move-on button below to leave."),free:true};
  return {text:point,glow,free:true};
 }
 if(help.type==="bell-tile"){
  if(tier===1)return {text:say("看上方的图案按什么顺序重复，缺口处就是下一个。","Watch the order the symbols above repeat in. The gap is the next one in that order.")};
  if(tier===2)return {text:say("数出一组有几个图案，从缺口往前数同样多格，那里的图案就是答案。","Count how many symbols make one group, step back that many from the gap, and read the symbol there.")};
  return {text:point,glow};
 }
 if(help.type==="aim"&&sp.shadowRevision===3){
  const x=help.x,side=x<.38?say("左边","left"):x>.62?say("右边","right"):say("中间","middle");
  if(tier===1)return {text:say("点画面摇铃：回声越响，影子猫越近。","Tap the scene to ring. The louder the echo, the closer the shadow cat.")};
  if(tier===2)return {text:say("下一只藏在画面"+side[0]+"。","The next one hides on the "+side[1]+" of the scene.")};
  return {text:say("在"+side[0]+"多摇几次，跟着最响的回声走；空铃多了，猫眼会闪一下。","Ring a few times on the "+side[1]+" and follow the loudest echo. After a few empty rings its eyes glint.")};
 }
 if(help.type==="aim"){
  if(tier===1)return {text:say("移动灯光，让影子落到光圈里。","Move the light until the shadow lands in the ring.")};
  if(tier===2)return {text:glow==="aim:L"?say("要找的位置在灯光左边，把灯光往左扫。","The spot you need is left of the light. Sweep it left."):say("要找的位置在灯光右边，把灯光往右扫。","The spot you need is right of the light. Sweep it right.")};
  return {text:point,glow};
 }
 if(sp.kind==="stars"){
  if(tier===1)return {text:say("只能跳向相邻的星石，上方的路更短。","You can only jump to a neighbouring stone. The upper route is shorter.")};
  if(tier===2)return {text:say("在相邻的星石里，选离对岸最近的那颗。","Of the neighbouring stones, pick the one closest to the far side.")};
  return {text:point,glow};
 }
 if(tier===1)return {text:say("先看清脚下的树根桥连向哪里：没连上的桥会踩空。","First read where the root bridges from your spot connect. A span that isn't connected drops you.")};
 if(tier===2)return {text:help.type==="leaf"?say("从这里没有桥通向对岸时，在岔路拨动月叶能转动桥。","When no bridge from here leads on, turning the moonleaf at the fork swings them."):help.type==="rescue"?say("根丛里有动静，先看看那只被困的小猫。","Something stirs in the roots. Check on the trapped kitten first."):say("走连着的那座桥，让你离对岸更近。","Take the connected bridge that brings you closer to the far bank.")};
 return {text:point,glow};
}
// The library mirror: concept, then what to watch, then the next control glows.
export function mirrorHint(mirror,tier){
 const moved=mirror.changes>0,glow="op:"+(!moved?1:mirror.faces.findIndex(x=>x===mirror.position)===0?0:2);
 if(!moved){
  if(tier===1)return {text:say("镜中两只暮铃只有一只真的回应你。先换个位置摇一次铃。","Only one of the two Lunas in the mirror really answers you. Move and ring once first.")};
  if(tier===2)return {text:say("摇铃后看谁转身朝向你，没动的那只只是倒影。","After you ring, watch who turns to face you. The one that stays still is only a reflection.")};
 }else{
  if(tier===1)return {text:say("刚才摇铃时，有一只暮铃转身朝向了你。","When you rang, one Luna turned to face you.")};
  if(tier===2)return {text:say("没有转身的那只只是倒影。没看清就再换位置摇一次。","The one that didn't turn is only a reflection. If you missed it, move and ring again.")};
 }
 return {text:say("亮起的就是现在该按的那一步，由你来按。","The glowing control is the next step. Press it yourself."),glow};
}
// The Sunlit Garden is a classic script; it reaches the same trail through this global.
if(typeof window!=='undefined')window.VipStarbellCompassPaint=compassPaint;
// Toasts outside battle sit just under the main-quest bar, never over its text (a two-line bar on a 390px phone
// reached past the old fixed toast line). Layout only: the bar's bottom edge becomes a CSS variable.
export function questBarBottom(stage){
 // In the garden the quest pill, "Skip this encounter" and the guide stack in .sg-prologue-guide: clear all of them.
 const bars=[...stage.querySelectorAll(".rw-head button[data-next-scene],.sg-prologue-guide:not([hidden]),.sg-quest-toggle")].filter(e=>e.checkVisibility?.()??!!e.offsetParent);
 if(!bars.length)return 0;const s=stage.getBoundingClientRect();return Math.max(0,Math.round(Math.max(...bars.map(e=>e.getBoundingClientRect().bottom))-s.top));
}
if(typeof window!=='undefined'&&typeof document!=='undefined'){
 let last=-1;setInterval(()=>{const stage=document.getElementById("stage");if(!stage)return;const y=questBarBottom(stage);if(y!==last){last=y;stage.style.setProperty("--vip-quest-bottom",y+"px");}},250);
}
