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
// The Sunlit Garden is a classic script; it reaches the same trail through this global.
if(typeof window!=='undefined')window.VipStarbellCompassPaint=compassPaint;
