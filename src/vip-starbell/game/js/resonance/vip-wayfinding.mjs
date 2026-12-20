// VIP Starbell wayfinding: the main-quest Starbell compass and bell ratings for the bridge and echo puzzles.
const KEY="starbell_vip_puzzle_bells_v1";
const names=["","一","二","三"];
function best(){try{return JSON.parse(localStorage.getItem(KEY)||"{}")||{};}catch(_){return {};}}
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
 if(r.bells>prev){all[sp.operation]=r.bells;try{localStorage.setItem(KEY,JSON.stringify(all));}catch(_){}}
 const top=Math.max(prev,r.bells);
 return {bells:r.bells,text:["星铃评价："+names[r.bells]+"铃 · "+r.unit[0]+" "+r.count+" 次"+(prev?" · 最佳 "+names[top]+"铃":""),"Starbell rating: "+r.bells+"/3 · "+r.count+" "+r.unit[1]+(prev?" · best "+top+"/3":"")]};
}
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
export function hintStep(sp,help){return [sp.operation,hintKey(sp,help),sp.node,sp.branch,sp.discoveries?.length||0,sp.shadowPhase??""].join("|");}
const say=(zh,en)=>[zh,en];
export function lunaHint(sp,help,tier){
 const glow=hintKey(sp,help),point=say("亮起的就是现在该按的那一步，由你来按。","The glowing control is the next step. Press it yourself.");
 if(help.type==="cross")return {text:say("这里都完成了，可以继续前进。","Everything here is done. You can move on."),glow};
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
  if(tier===2)return {text:glow==="aim:L"?say("灯光要往左。","The light needs to go left."):say("灯光要往右。","The light needs to go right.")};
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
// The library mirror: try a reply first, then the right answer glows.
export function mirrorHint(mirror,tier){
 const side=mirror.faces.findIndex(x=>x===mirror.position),glow="op:"+(!mirror.changes?1:side===0?0:2);
 if(tier===1)return {text:say("先回应一次，看镜子学的是你哪一面。","Reply once and watch which side the mirror copies.")};
 return {text:say("亮起的回应能让镜子停下，由你来选。","The glowing reply settles the mirror. The choice is yours."),glow};
}
// The Sunlit Garden is a classic script; it reaches the same trail through this global.
if(typeof window!=='undefined')window.VipStarbellCompassPaint=compassPaint;
