import {canonArt,paintArt,paintPlate,paintBridge} from "./canon22-art.mjs";
// Canon 2.2 spatial interactions. Each action is replayed before story evidence is granted.
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const ops={"puzzle:moonleaf-crossing":"bridge","puzzle:moonleaf-loop":"bridge","puzzle:lantern-show":"light","puzzle:shadow-bridge":"light","puzzle:star-steps":"stars","puzzle:chime-chase":"bellPattern"};
export const spatialKind=op=>ops[op]||null;
const bridgeNodes=[[.16,.52],[.36,.52],[.62,.32],[.62,.72],[.84,.52]];
const starNodes=[[.12,.54],[.27,.32],[.27,.70],[.49,.27],[.49,.75],[.70,.35],[.70,.65],[.87,.50]];
const starEdges=[[1,2],[0,3],[0,4],[1,5,7],[2,6],[3,7],[4,7],[5,6,3]];
const starPosition=(p,i)=>p.starLocks?.[i]||((p.walk?.action?.i===i)?p.walk.to:([3,6].includes(i)?[starNodes[i][0],starNodes[i][1]+Math.sin((p.visualClock||0)*2+i)*.034]:starNodes[i]));
export const spatialNodes=p=>p.kind==="bridge"?bridgeNodes:p.kind==="stars"?starNodes.map((_,i)=>starPosition(p,i)):[];
export function animateStarPlatforms(p,dt){if(p?.kind==="stars"&&!p.solved&&Number.isFinite(dt)&&dt>0)p.visualClock=(p.visualClock||0)+Math.min(.1,dt);}

export function newSpatial(op){
 const kind=spatialKind(op);if(!kind)return null;
 return {operation:op,kind,node:op==="puzzle:moonleaf-loop"?1:0,branch:0,angle:.5,shape:0,moves:0,route:null,trace:[],solved:false,warning:"",visited:[op==="puzzle:moonleaf-loop"?1:0],player:[.2,.73],target:[.2,.73],chime:[.30,.73],phase:0,chaseActive:false,readyPounce:false,pouncing:false,chimeWaypoints:[],frame:0,acc:0,waypoints:[],chaseRoute:null,jumping:false,wallCrossed:false,discoveries:[],audience:0,walk:null,visualClock:0,starLocks:{},patternRound:0,shadowRevision:op==="puzzle:shadow-bridge"?3:0,shadowPhase:0};
}
// Animation delays the actual node transition. Invalid edges never start motion;
// the underlying replay stays independent of frame rate.
export function startBridgeWalk(p,action){
 if(!["bridge","stars"].includes(p?.kind)||p.solved||p.walk||action?.type!=="step")return false;
 const copy=JSON.parse(JSON.stringify(p));spatialInput(copy,action);
 if(copy.node===p.node){spatialInput(p,action);return false;}
 const nodes=spatialNodes(p),from=nodes[p.node],to=nodes[copy.node];if(p.kind==="bridge"&&(copy.node===2||copy.node===3))p.branch=copy.node===2?0:1;p.warning="";p.walk={from:[...from],to:[...to],elapsed:0,duration:p.kind==="stars"?Math.max(.38,dist(from,to)/.9):Math.max(.60,dist(from,to)/.32),action:{...action}};return true;
}
export function bridgeWalkPosition(p){const w=p.walk;if(!w)return [...spatialNodes(p)[p.node]];const t=clamp(w.elapsed/w.duration,0,1);return w.from.map((v,i)=>v+(w.to[i]-v)*t);}
export function spatialTravelPose(p,lag=0){
 const w=p.walk;if(!w)return {point:[...spatialNodes(p)[p.node]],ground:[...spatialNodes(p)[p.node]],lift:0,moving:false,face:1};
 const t=clamp((w.elapsed-lag)/w.duration,0,1),ground=w.from.map((v,i)=>v+(w.to[i]-v)*t),lift=p.kind==="stars"?Math.sin(Math.PI*t)*.085:0;
 return {ground,point:[ground[0],ground[1]-lift],lift,moving:true,face:w.to[0]>=w.from[0]?1:-1};
}
export function advanceBridgeWalk(p,dt){if(!p?.walk||!Number.isFinite(dt)||dt<=0)return false;const w=p.walk;w.elapsed=Math.min(w.duration,w.elapsed+Math.min(.1,dt));if(w.elapsed<w.duration)return false;if(p.kind==="stars")p.starLocks[w.action.i]=[...w.to];p.walk=null;spatialInput(p,w.action);return true;}
const kittenPoint=[.70,.76];
// Portrait plate has a much closer dry right bank; keep the rescue party on it.
const portraitBridgeNodes=[[.15,.43],[.36,.43],[.62,.32],[.79,.58],[.87,.46]],portraitKitten=[.875,.64];
// Rescue blocking follows the actual root span; the kitten's visual anchor is
// also the existing hit target. Keep character centers separated in both layouts.
export function forestRescueStaging(portrait=false){
 return portrait?{luna:[.61,.52,1.20],hero:[...portraitBridgeNodes[3],1.28],kitten:[...portraitKitten,1.18]}:{luna:[.50,.63,.94],hero:[.62,.72,1.04],kitten:[...kittenPoint,.90]};
}
export function spatialDisplayNodes(p,portrait=false){return portrait&&p.kind==="bridge"?portraitBridgeNodes:spatialNodes(p);}
function bridgeDisplayPosition(p,portrait,lag=0){const nodes=spatialDisplayNodes(p,portrait);if(!p.walk)return nodes[p.node];const t=clamp((p.walk.elapsed-lag)/p.walk.duration,0,1),a=nodes[p.node],b=nodes[p.walk.action.i];return a.map((v,i)=>v+(b[i]-v)*t);}
const hiddenShadows=[[.19,.48],[.51,.37],[.82,.60]];
const shadowId=i=>"found-shadow-"+i;
const shadowTargets=[.19,.51,.68,.82,.18];
const shadowHints=[["左边传来窸窣声，照亮藏身处。","A rustle on the left. Light up its hiding place."],["第二只影子露出尾巴，跟上它！","A second tail appears. Follow it!"],["它跑向右边了，追上新的位置。","It darts right. Follow its new position."],["最后一只学着灯光移动，先照到它身上。","The last cat mimics the light. Shine on it first."],["留意影子留下的轨迹。","Watch the trail the shadow leaves behind."],["三只影子都找到了，跟它们去古铃。","All three shadows found. Follow them to the bell."]];
export const shadowHint=p=>p.shadowRevision===3?echoHint(p):p.shadowPhase===4&&p.shadowMisses>=2?["它朝灯光的反方向跑，试着照向另一侧。","It runs opposite the light. Try the other side."]:shadowHints[Math.min(5,p.shadowPhase||0)];
// VIP echo search: hidden shadow cats show no eyes. A tap that misses rings the Starbell there and
// the echo says how near the closest hidden cat is; after four quiet rings the nearest cat's eyes glimmer.
const aspectDist=(a,b)=>Math.hypot((a[0]-b[0])*1.6,a[1]-b[1]);
export function echoSearch(p){return p?.operation==="puzzle:shadow-bridge"&&p.shadowRevision===3;}
export function vipEchoRing(p,x,y,now){
 const left=hiddenShadows.filter((_,i)=>!p.discoveries.includes(shadowId(i)));if(!left.length)return null;
 const d=Math.min(...left.map(q=>aspectDist(q,[x,y]))),heat=d<.24?2:d<.42?1:0;
 p.vipRings=(p.vipRings||0)+1;p.vipQuiet=(p.vipQuiet||0)+1;p.vipFound=false;p.vipEcho=[...(p.vipEcho||[]).slice(-2),{x,y,heat,t:now}];
 return heat;
}
const nearestHidden=p=>{const last=p.vipEcho?.at(-1)||{x:.5,y:.5};return hiddenShadows.map((q,i)=>({q,i})).filter(({i})=>!p.discoveries.includes(shadowId(i))).sort((a,b)=>aspectDist(a.q,[last.x,last.y])-aspectDist(b.q,[last.x,last.y]))[0]?.i;};
const echoHint=p=>p.discoveries.length===3?["三只影子都找到了，点击前方的出口。","All three found. Tap the exit."]:p.vipFound?["找到一只！再摇铃找下一只。","Found one! Ring again for the next."]:[["没有回声。换个地方摇铃。","No echo. Ring somewhere else."],["有微弱的回声，影子猫就在附近。","A faint echo. A shadow cat is nearby."],["回声很响！就在这一带，点它藏身的地方。","A loud echo! Tap right where it hides."]][p.vipEcho?.at(-1)?.heat]||["轻点场景摇响星铃，听回声找影子猫：越近回声越响。","Tap the scene to ring the Starbell. The nearer a shadow cat, the louder the echo."];
function advanceShadow(p,x){const phase=p.shadowPhase;if(phase>=5)return false;if(Math.abs(shadowTargets[phase]-x)>=.065){p.shadowMisses=(p.shadowMisses||0)+1;return false;}p.shadowMisses=0;p.shadowPhase++;if(phase===0)p.discoveries.push(shadowId(0));if(phase===2)p.discoveries.push(shadowId(1));if(phase===4)p.discoveries.push(shadowId(2));return true;}
function starStep(p,i){
 if(!starEdges[p.node].includes(i)){p.warning="fall";return;}
 p.node=i;p.visited.push(i);p.route=p.route||(i===1?"upper":"lower");if((i===3||i===6)&&!p.discoveries.includes("starlight-"+i))p.discoveries.push("starlight-"+i);p.solved=i===7;
}
export function bridgeReachable(p){if(p.operation!=="puzzle:moonleaf-crossing")return ([[1],[2,3],[4],[4],[]])[p.node]||[];return p.node===0?[1]:p.node===1?[p.branch===0?2:3]:p.node===2?[1]:p.node===3?p.discoveries.includes("rescued-kitten")?[4]:[]:[];}
function bridgeStep(p,i){
 const edge=bridgeReachable(p);
 if(!edge.includes(i)){p.warning="gap";return;}
 if(i===2||i===3)p.branch=i===2?0:1;p.node=i;p.visited.push(i);if(i===2||i===3){p.route=i===2?"upper":"lower";const clue=i===2?"garden-view":"glowing-fungi";if(!p.discoveries.includes(clue))p.discoveries.push(clue);}p.solved=i===4;
}
// A finite, three-leg chase. The wisp waits at each destination; players never
// need to predict a circulating target or restart a completed leg.
// Preserve the old operation ID for saved chapter evidence only.
const bellPatterns=[[0,1,0,1],[2,0,2,0],[1,2,1,2]];
const bellGlyphs=["☀","☾","✦"];
const bellNames=[["太阳","Sun"],["月亮","Moon"],["星星","Star"]];
const bellOptions=[[.23,.68],[.5,.68],[.77,.68]];
const bellCorrect=p=>bellPatterns[p.patternRound]?.[3];
const chaseStages=[[[.5,.73]],[[.8,.73],[.8,.27],[.5,.27]],[[.2,.27]]];
export function chaseVisualY(y){return y<.5?.35+(y-.27)*(.15/.23):y;}
export function chaseLogicalY(y){return y<.5?.27+(y-.35)*(.23/.15):y;}
export function chasePoint(p){return [...p.chime];}
export function chaseTrail(p){return [p.chime,...p.chimeWaypoints];}
function followPath(point,queue,speed){const q=queue[0];if(!q)return point;const d=dist(point,q);if(d<=speed){queue.shift();return [...q];}return point.map((n,i)=>n+(q[i]-n)*speed/d);}
function routeChase(p,shortcut=false){
 if(p.chaseActive||p.phase>=chaseStages.length||shortcut&&p.phase!==1)return false;
 if(p.readyPounce){if(shortcut)return false;p.pouncing=true;p.chaseActive=true;p.waypoints=[[...p.chime]];p.moves++;return true;}
 const route=chaseStages[p.phase];
 p.chimeWaypoints=(shortcut?[[.5,.48],[.5,.27]]:route).map(q=>[...q]);
 p.waypoints=(shortcut?[[.5,.27]]:p.phase===2?[[.27,.27]]:route).map(q=>[...q]);
 p.chaseActive=true;p.moves++;p.jumping=shortcut;p.wallCrossed=p.wallCrossed||shortcut;
 return true;
}
function chaseStep(p){
 if(!p.chaseActive)return;
 p.frame++;
 const old=p.player;
 p.chime=followPath(p.chime,p.chimeWaypoints,.00225);
 p.player=followPath(p.player,p.waypoints,p.pouncing?.005:p.jumping?.0045:.0035);
 p.moving=dist(old,p.player)>.0001;
 if(!p.waypoints.length)p.jumping=false;
 if(!p.waypoints.length&&!p.chimeWaypoints.length){
  p.chaseActive=false;p.moving=false;
  if(p.pouncing){p.pouncing=false;p.readyPounce=false;p.phase=3;p.solved=true;p.route=p.wallCrossed?"shortcut":"lane";}
  else if(p.phase===2){p.readyPounce=true;}
  else {p.phase++;const next=chaseStages[p.phase][0],d=dist(p.chime,next);p.chime=p.chime.map((n,i)=>n+(next[i]-n)*Math.min(.08/d,1));}
 }
}
export function tickSpatial(p,dt){
 if(p?.kind!=="chase"||p.solved||!p.chaseActive||!Number.isFinite(dt)||dt<=0)return false;
 p.acc+=Math.min(.1,dt);
 while(p.acc+1e-9>=.02&&p.chaseActive){p.acc-=.02;chaseStep(p);if(p.solved)return true;}
 if(!p.chaseActive)p.acc=0;
 return false;
}
export function spatialInput(p,a){
 if(!p||p.solved||p.walk||!a||p.trace.length>=500)return false;
 p.warning="";
 if(p.kind==="bellPattern"&&a.type==="bell-tile"&&Number.isInteger(a.i)&&a.i>=0&&a.i<3){
  if(a.i!==bellCorrect(p)){p.warning="bell-mismatch";return false;}
  p.patternRound++;p.moves++;p.discoveries.push("bell-pattern-"+p.patternRound);
  if(p.patternRound===bellPatterns.length){p.solved=true;p.route="restored-pattern";}
 }else if(a.type==="step"&&Number.isInteger(a.i)){
  if(p.kind==="bridge"&&a.i>=0&&a.i<5){if(a.i===p.node)return false;if(!bridgeReachable(p).includes(a.i)){p.warning=p.operation==="puzzle:moonleaf-crossing"&&p.node===3&&!p.discoveries.includes("rescued-kitten")?"rescue-first":"gap";if(p.warning==="gap")p.vipSlips=(p.vipSlips||0)+1;return false;}bridgeStep(p,a.i);}
  else if(p.kind==="stars"&&a.i>=0&&a.i<8)starStep(p,a.i);
  else return false;
 }else if(a.type==="rescue"&&p.operation==="puzzle:moonleaf-crossing"){if(p.node!==3||p.discoveries.includes("rescued-kitten"))return false;p.discoveries.push("rescued-kitten");}
 else if(a.type==="leaf"&&p.kind==="bridge"){if(p.node!==1&&p.node!==4){p.warning="leaf";return false;}p.branch=1-p.branch;}
 else if(a.type==="aim"&&p.kind==="light"&&Number.isFinite(a.x)&&a.x>=0&&a.x<=1){if(Math.abs(p.angle-a.x)>.025){p.moves++;p.audience++;}p.angle=a.x;if(p.operation==="puzzle:shadow-bridge"){if(p.shadowRevision===2){if(!advanceShadow(p,a.x))return false;}else{const before=p.discoveries.length;hiddenShadows.forEach(([x],i)=>{if(Math.abs(x-a.x)<(p.shadowRevision===3?.11:.085)&&!p.discoveries.includes(shadowId(i)))p.discoveries.push(shadowId(i));});if(p.discoveries.length===before)return false;p.vipQuiet=0;p.vipFound=true;}}}
 else if(a.type==="shape"&&p.operation==="puzzle:lantern-show"&&Number.isInteger(a.i)&&a.i>=0&&a.i<3){p.shape=a.i;p.audience++;}
 else if(a.type==="cross"&&p.kind==="light"){
  if(p.operation==="puzzle:lantern-show"){p.solved=true;}
  else if(hiddenShadows.every((_,i)=>p.discoveries.includes(shadowId(i)))){p.solved=true;}else p.warning="dark";
 }else if(p.kind==="chase"&&a.type==="target"&&Number.isFinite(a.x)&&Number.isFinite(a.y)&&a.x>=.12&&a.x<=.88&&a.y>=.20&&a.y<=.80){if(dist([a.x,a.y],chasePoint(p))>.18||!routeChase(p))return false;a={...a,frame:p.frame};}
 else if(p.kind==="chase"&&a.type==="jump"){if(!routeChase(p,true))return false;a={...a,frame:p.frame};}
 else if(p.kind==="chase"&&a.type==="direction"&&[-1,0,1].includes(a.dx)&&[-1,0,1].includes(a.dy)&&Math.abs(a.dx)+Math.abs(a.dy)===1){if(!routeChase(p))return false;a={...a,frame:p.frame};}

 else return false;
 // Long optional lantern drags should never exceed the proof replay limit.
 if(p.operation==="puzzle:lantern-show"&&a.type==="aim"&&p.trace.at(-1)?.type==="aim")p.trace[p.trace.length-1]={...a};
 else p.trace.push({...a});return p.solved;
}
export function spatialProof(p){return p?.solved?{operation:p.operation,trace:p.trace.map(x=>({...x})),frames:p.frame,route:p.route,discoveries:[...p.discoveries],...(p.operation==="puzzle:lantern-show"?{shape:p.shape,angle:p.angle}: {}),...(p.shadowRevision?{shadowRevision:p.shadowRevision}:{})}:null;}
export function validSpatialProof(op,proof){
 const p=newSpatial(op);if(p?.shadowRevision===3){if(proof?.shadowRevision===undefined)p.shadowRevision=0;else if([2,3].includes(proof.shadowRevision))p.shadowRevision=proof.shadowRevision;else return false;}if(!p||proof?.operation!==op||!Array.isArray(proof.trace)||proof.trace.length<1||proof.trace.length>500||!Number.isInteger(proof.frames)||proof.frames<0||proof.frames>6000)return false;
 for(const a of proof.trace){if(p.solved)return false;if(p.kind==="chase"){if(!Number.isInteger(a.frame)||a.frame<p.frame||a.frame>=proof.frames)return false;while(p.frame<a.frame&&!p.solved&&p.chaseActive)chaseStep(p);if(p.solved||p.frame!==a.frame)return false;}const n=p.trace.length;spatialInput(p,a);if(p.trace.length!==n+1)return false;}
 if(p.kind==="chase")while(p.frame<proof.frames&&!p.solved&&p.chaseActive)chaseStep(p);
 return p.solved&&p.frame===proof.frames&&p.route===proof.route&&JSON.stringify(p.discoveries)===JSON.stringify(proof.discoveries||[])&&(op!=="puzzle:lantern-show"||p.shape===proof.shape&&p.angle===proof.angle);
}
export function spatialTap(p,x,y,portrait=false){
 if(p.kind==="bellPattern"){const i=bellOptions.findIndex(([a,b])=>Math.abs(x-a)<.12&&Math.abs(y-b)<.12);return i<0?null:{type:"bell-tile",i};}
 if(p.kind==="chase"){
  if(p.chaseActive)return null;
  const q=chasePoint(p);
  return dist([q[0],chaseVisualY(q[1])],[x,y])<.15?{type:"target",x:q[0],y:q[1]}:null;
 }
 if(p.walk)return null;
 if(p.operation==="puzzle:moonleaf-crossing"&&p.node===3&&!p.discoveries.includes("rescued-kitten")&&(()=>{const [kx,ky]=portrait?portraitKitten:kittenPoint;return Math.abs(x-kx)<.14&&Math.abs(y-ky)<.15;})())return {type:"rescue"};
 if(p.kind==="bridge"&&p.node===1&&Math.abs(x-.36)<.15&&Math.abs(y-.25)<.13)return {type:"leaf"};
 if(p.operation==="puzzle:shadow-bridge"&&p.shadowRevision===3){if(p.discoveries.length===3)return y>=.72&&y<=.86&&Math.abs(x-.5)<.28?{type:"cross"}:null;const hit=hiddenShadows.findIndex(([a,b],i)=>!p.discoveries.includes(shadowId(i))&&Math.abs(a-x)<.09&&Math.abs(b-y)<.10);return hit<0?(y<.86?{type:"echo",x,y}:null):{type:"aim",x:hiddenShadows[hit][0]};}
 if(p.kind==="light")return y>.79?null:{type:"aim",x:clamp(x,0,1)};
 const nodes=spatialDisplayNodes(p,portrait);
 if(p.kind==="stars"){
  const aspect=16/9, sx=portrait?1:aspect,sy=portrait?aspect:1;
  const candidates=starEdges[p.node].map(i=>({i,d:Math.hypot((nodes[i][0]-x)*sx,(nodes[i][1]-y)*sy)})).sort((a,b)=>a.d-b.d);
  return candidates[0]?.d<=.10?{type:"step",i:candidates[0].i}:null;
 }
 const i=nodes.findIndex(q=>dist(q,[x,y])<.095);return i<0?null:{type:"step",i};
}
// Optional assistance proposes only a legal next input; never sets solved or writes evidence.
export function spatialHelp(p){
 if(!p||p.solved||p.walk)return null;
 if(p.kind==="bellPattern")return {type:"bell-tile",i:bellCorrect(p)};
 if(p.operation==="puzzle:moonleaf-crossing"){
  if(p.node===0)return {type:"step",i:1};
  if(p.node===1)return p.branch===0?{type:"leaf"}:{type:"step",i:3};
  if(p.node===2)return {type:"step",i:1};
  if(p.node===3)return p.discoveries.includes("rescued-kitten")?{type:"step",i:4}:{type:"rescue"};
 }
 if(p.kind==="stars"){
  const next=[1,3,4,7,6,7,7][p.node];return starEdges[p.node]?.includes(next)?{type:"step",i:next}:null;
 }
 if(p.operation==="puzzle:shadow-bridge"&&p.shadowRevision===3){const next=hiddenShadows.findIndex((_,i)=>!p.discoveries.includes(shadowId(i)));return next<0?{type:"cross"}:{type:"aim",x:hiddenShadows[next][0]};}
 if(p.operation==="puzzle:shadow-bridge"&&p.shadowRevision===2)return p.shadowPhase<5?{type:"aim",x:shadowTargets[p.shadowPhase]}:{type:"cross"};
 return null;
}
export function spatialControls(p){
 if(p.kind==="bellPattern")return bellNames.map(([zh,en],i)=>({label:[bellGlyphs[i]+" "+zh,bellGlyphs[i]+" "+en],action:{type:"bell-tile",i}}));
 if(p.kind==="bridge")return [...bridgeNodes.map((_,i)=>({label:[["起点","岔路","树冠","地下","对岸"][i],["Start","Fork","Canopy","Roots","Far bank"][i]],action:{type:"step",i}})).filter((_,i)=>i!==p.node),...(p.node===1?[{label:["拨动月叶","Turn moonleaf"],action:{type:"leaf"}}]:[]),...(p.operation==="puzzle:moonleaf-crossing"&&p.node===3&&!p.discoveries.includes("rescued-kitten")?[{label:["帮小猫离开根丛","Free the trapped kitten"],action:{type:"rescue"}}]:[])];
 if(p.kind==="stars")return starEdges[p.node].filter(i=>!p.visited.includes(i)||starEdges[p.node].every(j=>p.visited.includes(j))).map(i=>({label:["跳向星石 "+(i+1),"Jump to stone "+(i+1)],action:{type:"step",i}}));
 if(p.operation==="puzzle:lantern-show")return [...["鱼","蝴蝶","猫"].map((x,i)=>({label:[x,["Fish","Butterfly","Cat"][i]],action:{type:"shape",i}})),{label:["结束表演","Finish the show"],action:{type:"cross"}}];
 if(p.operation==="puzzle:shadow-bridge"&&p.shadowRevision===3)return p.discoveries.length===3?[{label:["前往古铃","Continue to the ancient bell"],action:{type:"cross"}}]:[];
 if(p.kind==="light")return [{label:["灯光向左移","Sweep left"],action:{type:"aim",x:clamp(p.angle-.08,0,1)}},{label:["灯光向右移","Sweep right"],action:{type:"aim",x:clamp(p.angle+.08,0,1)}},{label:["追上逃走的影子","Follow the escaping shadows"],action:{type:"cross"},available:hiddenShadows.every((_,i)=>p.discoveries.includes(shadowId(i)))}];
 const [x,y]=chasePoint(p);
 return [{label:["追上铃光","Chase the light"],action:{type:"target",x,y},available:!p.chaseActive},...(p.phase===1?[{label:["翻过低墙","Jump the low wall"],action:{type:"jump"},available:!p.chaseActive}]:[])];
}
export function paintSpatial(c,p,W,H,lang,drawCat,drawNpc,time=0,nativeBackground=false){
 const tr=(a,b)=>lang==="zh"?a:b,pt=q=>[q[0]*W,q[1]*H],dot=(q,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(...pt(q),r,0,Math.PI*2);c.fill()},line=(a,b,col,w)=>{c.strokeStyle=col;c.lineWidth=w;c.lineCap="round";c.beginPath();c.moveTo(...pt(a));c.lineTo(...pt(b));c.stroke()},label=(s,q,size=18)=>{c.font="600 "+size+"px Cat Bond Nunito, Cat Bond WenKai GB, Yuanti SC, PingFang SC, Microsoft YaHei, Noto Sans CJK SC, sans-serif";c.textAlign="center";c.fillStyle="#fff5db";if(nativeBackground){c.strokeStyle="#263c43";c.lineWidth=3;c.strokeText(s,...pt(q),W*.92);}c.fillText(s,...pt(q),W*.92)};
 c.save();const painted=nativeBackground|| (p.kind==="bridge"?paintPlate(c,"forest-fork",W,H):p.kind==="light"?paintPlate(c,p.operation==="puzzle:lantern-show"?"lantern-theater":"lantern-vault",W,H):p.kind==="chase"?paintPlate(c,"windchime-chase",W,H):false);if(!nativeBackground){c.fillStyle=painted?"#182a3426":"#182a34b8";c.fillRect(0,0,W,H);}
 if(p.kind==="bellPattern"){
  const u=Math.min(W,H),round=Math.min(p.patternRound,2),pattern=bellPatterns[round],glyphSize=Math.max(23,u*.075);
  const panel=(x,y,w,h,r,fill,stroke)=>{c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();c.strokeStyle=stroke;c.lineWidth=2;c.stroke();};
  panel(W*.07,H*.18,W*.86,H*.64,u*.035,"#fff2dbea","#b39059");
  const tile=(x,y,g,active)=>{const size=Math.min(W*.17,H*.18),r=size*.15;panel(x*W-size/2,y*H-size/2,size,size,r,active?"#ffe2a2":"#fff9e9",active?"#a77531":"#cbb387");c.fillStyle="#75502c";c.font="700 "+glyphSize+"px Cat Bond Nunito, Cat Bond WenKai GB, Yuanti SC, PingFang SC, Microsoft YaHei, Noto Sans CJK SC, sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillText(g,x*W,y*H);};
  c.fillStyle="#60482f";c.font="700 "+Math.max(18,u*.042)+"px Cat Bond Nunito, Cat Bond WenKai GB, Yuanti SC, PingFang SC, Microsoft YaHei, Noto Sans CJK SC, sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillText(tr("补全路标图案","Complete the pattern"),W*.5,H*.27);
  pattern.slice(0,3).forEach((i,n)=>tile(.19+n*.205,.43,bellGlyphs[i],false));tile(.805,.43,"?",true);
  bellOptions.forEach(([x,y],i)=>tile(x,y,bellGlyphs[i],true));
  c.font="600 "+Math.max(14,u*.032)+"px Cat Bond Nunito, Cat Bond WenKai GB, Yuanti SC, PingFang SC, Microsoft YaHei, Noto Sans CJK SC, sans-serif";c.fillStyle="#75502c";c.fillText(tr("已修复 ","Restored ")+p.patternRound+"/3",W*.5,H*.77);
 }else if(p.kind==="bridge"){
  const a=p.operation==="puzzle:moonleaf-loop"?1-p.branch:p.branch,portrait=H>W,nodes=spatialDisplayNodes(p,portrait),kitten=portrait?portraitKitten:kittenPoint,unit=Math.min(W,H),height=unit*.13;
  // All traversable spans use the painted root-bridge asset, not diagram strokes.
  // No line-art fallback: wait for the actual artwork rather than show a green bar.
  const rootArt=canonArt("forest-root-bridge"),landingArt=canonArt("forest-landing"),leafArt=canonArt("forest-moonleaf-control");
  const routeSegments=[[0,1],[1,a===0?2:3],[3,4]];
  if(p.operation!=="puzzle:moonleaf-crossing")routeSegments.push([2,4]);
  if(rootArt){
   for(const [i,j] of routeSegments){c.save();c.shadowColor="#243c3566";c.shadowBlur=unit*.012;c.shadowOffsetY=unit*.009;paintBridge(c,"forest-root-bridge",nodes[i],nodes[j],W,H,height);c.restore();}
  }
  if(landingArt)for(const i of [0,1,2,3,4]){const [x,y]=pt(nodes[i]);c.save();if(i===3)c.filter="brightness(.82) saturate(.85)";paintArt(c,"forest-landing",x,y,unit*.24,unit*.13,.5,.20);c.restore();}
  nodes.forEach((q,i)=>{if(i!==p.node)return;const [x,y]=pt(q),r=unit*.021,g=c.createRadialGradient(x,y,0,x,y,r*2.5);g.addColorStop(0,"#fff4c4b0");g.addColorStop(1,"#fff4c400");c.fillStyle=g;c.fillRect(x-r*2.5,y-r*2.5,r*5,r*5);c.strokeStyle=i===p.node?"#f5d28c":"#f5efc4";c.lineWidth=Math.max(1.5,unit*.003);c.beginPath();c.ellipse(x,y,r,r*.42,0,0,Math.PI*2);c.stroke();});
  if(p.node===1&&!p.walk){const x=W*.36,y=H*.25,r=unit*.10;c.save();c.fillStyle="#fff2c9ed";c.strokeStyle="#a36b22";c.lineWidth=3;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();c.stroke();c.globalAlpha=.65+.25*Math.sin(time*3);c.strokeStyle="#ffe58c";c.lineWidth=4;c.beginPath();c.arc(x,y,r+5,0,Math.PI*2);c.stroke();c.restore();}
  if(leafArt)paintArt(c,"forest-moonleaf-control",W*.36,H*.25,unit*.19,unit*.19,.5,.55,Math.sin(time*2)*.12);
  if(p.node===1)label(p.branch===0?tr("点按转动月叶","Tap to turn moonleaf"):tr("月叶已转动","Moonleaf turned"),[.36,.14],Math.max(20,unit*.045));
  label(p.operation==="puzzle:moonleaf-crossing"?tr("树冠观景台","Canopy overlook"):tr("树冠日光台","Sunlit canopy"),[.62,.23],16);
  label(tr("反光菌群","Glowing fungi"),[.62,.83],16);
  if(!rootArt||!landingArt||!leafArt)label(tr("正在载入森林原画…","Loading forest artwork…"),[.5,.94],15);
  const pos=bridgeDisplayPosition(p,portrait);
  // Two actual environments react to the route and footsteps, rather than
  // a tiny schematic pretending to be a panoramic view.
  if(p.node===2||p.walk?.action.i===2){
   const bloom=p.walk?Math.min(1,p.walk.elapsed/p.walk.duration):1;
   c.save();c.globalAlpha=.35*bloom;const sun=c.createLinearGradient(W*.55,0,W*.78,H*.58);sun.addColorStop(0,"#fff3ba88");sun.addColorStop(1,"#fff3ba00");c.fillStyle=sun;c.beginPath();c.moveTo(W*.46,0);c.lineTo(W*.62,0);c.lineTo(W*.88,H*.59);c.lineTo(W*.67,H*.59);c.fill();c.restore();
   for(let j=0;j<7;j++){const a=time*.7+j*2.399,q=[.54+j*.035,.23+Math.sin(a)*.04];c.save();c.globalAlpha=.28+.24*Math.sin(a)**2;paintArt(c,"garden-moonleaf",q[0]*W,q[1]*H,unit*.042,unit*.042,.5,.5,a*.3);c.restore();}
   if(!p.walk)label(tr("从这里能看见花园山谷！","You can see the garden valley!"),[.62,.43],16);
  }
  const steadying=p.operation==="puzzle:moonleaf-crossing"&&p.node===3&&!p.walk&&!p.discoveries.includes("rescued-kitten");
  if(p.node===3||p.walk?.action.i===3){
   // Each cluster lights only when a cat comes near, with fading ripples.
   for(let j=0;j<12;j++){const q=[.46+(j%6)*.063,.72+Math.floor(j/6)*.055+Math.sin(j*2)*.011],d=dist(q,pos),lit=Math.max(0,1-d/.18),[x,y]=pt(q),rad=unit*(.022+lit*.03);
    const g=c.createRadialGradient(x,y,0,x,y,rad);g.addColorStop(0,"rgba(171,250,211,"+(.10+lit*.58)+")");g.addColorStop(1,"rgba(171,250,211,0)");c.fillStyle=g;c.fillRect(x-rad,y-rad,rad*2,rad*2);
    c.save();c.globalAlpha=.36+lit*.64;c.fillStyle="#baf0cf";c.beginPath();c.ellipse(x,y,unit*.009,unit*.004,0,0,Math.PI*2);c.fill();c.strokeStyle="#9ccfb7";c.lineWidth=1.5;c.beginPath();c.moveTo(x,y+1);c.lineTo(x,y+unit*.012);c.stroke();c.restore();
   }
   if(!p.walk&&!steadying)label(tr("脚边的蘑菇亮起来了！","The mushrooms light up by your paws!"),[.62,.89],15);
  }
  // Keep the stranded kitten visible from the moment the bridge opens.
  const awaitingRescue=p.operation==="puzzle:moonleaf-crossing"&&!p.discoveries.includes("rescued-kitten");
  if(awaitingRescue&&!steadying){
   const [kx,ky,ks]=forestRescueStaging(portrait).kitten;
   drawCat?.(kx,ky,false,"clover",ks,-1);
  }
  const follower=spatialTravelPose(p,.16),fp=bridgeDisplayPosition(p,portrait,.16);
  if(steadying){
   const stage=forestRescueStaging(portrait),[lx,ly,ls]=stage.luna,[hx,hy,hs]=stage.hero,[kx,ky,ks]=stage.kitten;
   // Put the unsteady root under the kitten, not over its face or paws.
   if(portrait&&landingArt)paintArt(c,"forest-landing",kx*W,ky*H,unit*.20,unit*.10,.5,.20);
   const sway=Math.sin(time*3)*.006;paintArt(c,"forest-root-bridge",kx*W,(ky+.025+sway)*H,unit*.16,unit*.06,.5,.5,-.15);
   c.save();c.strokeStyle="#fff0b4";c.lineWidth=Math.max(2,unit*.004);c.globalAlpha=.7+.25*Math.sin(time*3);c.beginPath();c.ellipse(kx*W,ky*H,unit*.038,unit*.012,0,0,Math.PI*2);c.stroke();c.restore();
   drawNpc?.("muling",lx,ly,ls,false,1);
   drawCat?.(hx,hy,false,null,hs,1);
   drawCat?.(kx,ky,false,"clover",ks,-1);
   // Single readable direction above the artwork; no text over the actors.
   const font=Math.max(19,Math.min(25,unit*.047)),lines=[tr("暮铃稳住了树根","Luna is holding the roots."),tr("快救出小猫，再一起过桥","Rescue the kitten, then cross.")],bh=font*2.8,bw=Math.min(W*.92,unit*1.16),by=H*.105;
   c.save();c.fillStyle="#243d38e8";c.strokeStyle="#e7cf93";c.lineWidth=1.5;c.beginPath();c.roundRect((W-bw)/2,by-bh/2,bw,bh,10);c.fill();c.stroke();c.font="600 "+font+"px Cat Bond Nunito, Cat Bond WenKai GB, Yuanti SC, PingFang SC, Microsoft YaHei, sans-serif";c.fillStyle="#fff5db";c.textAlign="center";c.textBaseline="middle";lines.forEach((s,i)=>c.fillText(s,W*.5,by+(i-.5)*font*1.18,bw-20));c.restore();
  }else{
   drawNpc?.("muling",clamp(fp[0]-.065,.05,.95),clamp(fp[1]+(portrait?.015:.038),.06,.94),portrait?1.08:.76,!!p.walk,follower.face);
   drawCat?.(pos[0],pos[1],!!p.walk,null,portrait?1.18:.9);
   if(p.operation==="puzzle:moonleaf-crossing"&&p.discoveries.includes("rescued-kitten")){
    drawCat?.(Math.max(.10,pos[0]-.11),Math.min(.91,pos[1]+(portrait?.035:.05)),!!p.walk,"clover",portrait?.80:.60);
    if(!p.walk&&p.node===3)label(tr("小猫跟上来啦！","The kitten is following!"),[.5,.13],19);
   }
   label(p.operation==="puzzle:moonleaf-crossing"?(p.node===2?tr("此处无法过河，返回岔路","No crossing here. Return to the fork"):tr("救出地下的小猫，再前往对岸","Rescue the kitten below, then cross")):tr("拨月叶改变桥的落点，再走过去","Turn the moonleaf, then cross"),[.5,.08],18);
  }
  if(awaitingRescue){
   const [kx,ky]=kitten,px=kx*W,py=ky*H;
   const font=Math.max(20,unit*.048),caption=steadying?tr("点按救小猫","Tap to rescue"):tr("待救小猫","Trapped kitten");
   c.save();c.font="700 "+font+"px Cat Bond Nunito, Cat Bond WenKai GB, sans-serif";
   const bw=Math.min(W*.54,c.measureText(caption).width+28),cx=clamp(px,bw/2+8,W-bw/2-8),cy=py-unit*.22;
   c.strokeStyle="#fff1a1";c.lineWidth=4;c.beginPath();c.ellipse(px,py-unit*.04,unit*.072,unit*.027,0,0,Math.PI*2);c.stroke();c.strokeStyle="#865326";c.lineWidth=1.5;c.stroke();
   c.fillStyle="#fff5df";c.strokeStyle="#805c37";c.lineWidth=2;c.beginPath();c.roundRect(cx-bw/2,cy-font*.9,bw,font*1.8,8);c.fill();c.stroke();
   c.fillStyle="#553c24";c.textAlign="center";c.textBaseline="middle";c.fillText(caption,cx,cy,bw-12);
   c.beginPath();c.moveTo(px-6,cy+font*1.15);c.lineTo(px+6,cy+font*1.15);c.lineTo(px,cy+font*1.65);c.closePath();c.fill();c.restore();
  }
 }else if(p.kind==="stars"){
  const pose=spatialTravelPose(p),unit=Math.min(W,H);
  // The trail remembers where the player actually jumped; two routes create
  // different constellations. Unvisited edges are never presented as earned.
  c.save();c.lineWidth=Math.max(1.5,unit*.004);c.strokeStyle="#f7e9baae";c.shadowColor="#efd7a9";c.shadowBlur=8;
  c.beginPath();p.visited.forEach((i,j)=>{const q=pt(starPosition(p,i));j?c.lineTo(...q):c.moveTo(...q);});if(p.walk)c.lineTo(...pt(pose.ground));c.stroke();c.restore();
  for(let i=0;i<starNodes.length;i++){const q=starPosition(p,i),visited=p.visited.includes(i),reachable=starEdges[p.node].includes(i),lit=i===p.node||reachable;const [x,y]=pt(q),radius=unit*(i===p.node?.055:reachable?.042:.024);
   c.save();c.globalAlpha=lit?1:visited?.65:.36;paintArt(c,"star-step-stone",x,y,unit*.115,unit*.079,.5,.34);c.restore();
   if(lit){c.save();const active=i===p.node,rx=unit*.055,ry=unit*.021,cy=y+unit*.009;const g=c.createRadialGradient(x,cy,1,x,cy,radius*1.7);g.addColorStop(0,active?"#a6efff90":"#ffe69a90");g.addColorStop(1,"#fff5ca00");c.fillStyle=g;c.fillRect(x-radius*1.7,cy-radius*1.7,radius*3.4,radius*3.4);c.beginPath();c.ellipse(x,cy,rx,ry,0,0,Math.PI*2);c.strokeStyle="#49334f";c.lineWidth=Math.max(5,unit*.013);c.stroke();c.strokeStyle=active?"#a9efff":"#ffec92";c.lineWidth=Math.max(2.5,unit*.006);c.shadowColor=active?"#70e5ff":"#ffce47";c.shadowBlur=unit*.018;c.stroke();c.restore();}

  }
  const [gx,gy]=pt(pose.ground);c.save();c.fillStyle="rgba(24,27,52,"+(.25-pose.lift*1.5)+")";c.beginPath();c.ellipse(gx,gy+unit*.015,unit*.032,unit*.008,0,0,Math.PI*2);c.fill();c.restore();
  drawCat?.(pose.point[0],pose.point[1],pose.moving,null,.86,pose.face);
  label(p.node===0?tr("高路更短 · 下方留有古代路标","High route is shorter · Old markers lie below"):p.node===3?tr("看见圣所了！高处星石直通对岸","The sanctuary is in sight! Leap straight across"):p.node===6?tr("旧路标指向中央圣所，留下星纹拓片","An old marker points to the sanctuary; take a rubbing"):tr("点击金色光圈，跳向下一块星石","Tap a golden ring to jump to the next stone"),[.5,.08],Math.max(13,Math.min(19,unit*.035)));
 }else if(p.kind==="light"){
  const angle=p.angle,show=p.operation==="puzzle:lantern-show";
  if(show){
   // The painted audience is already part of the theater. Do not scatter tiny
   // unrelated cat sprites over it. Animate the actual chosen shadow instead.
   const unit=Math.min(W,H),lightX=.24+.52*angle,shadowX=.5+(.5-angle)*.30;
   const phase=time*2,shadowY=.45+(p.shape===0?Math.sin(phase*.9)*.023:p.shape===1?Math.sin(phase*1.8)*.036:-Math.abs(Math.sin(phase*.75))*.034);
   const size=unit*(.27+Math.abs(angle-.5)*.28),lx=lightX*W,ly=.24*H;
   const glow=c.createRadialGradient(lx,ly,0,lx,ly,unit*.38);
   glow.addColorStop(0,"#ffdc9c77");glow.addColorStop(1,"#ffdc9c00");c.fillStyle=glow;c.fillRect(0,0,W,H);
   c.save();c.beginPath();c.rect(W*.23,H*.29,W*.54,H*.35);c.clip();
   const x=(shadowX+(p.shape===0?Math.sin(phase*.85)*.035:p.shape===2?Math.sin(phase*.75)*.022:Math.cos(phase*.9)*.018))*W,y=shadowY*H;
   c.globalAlpha=.86;c.translate(x,y);
   if(p.shape===1)c.scale(.62+.38*Math.abs(Math.sin(phase*3)),1); // butterfly opens and closes wings
   if(p.shape===2)c.scale(1+.06*Math.sin(phase*1.5),.94+.10*Math.abs(Math.sin(phase*.75))); // crouch and pounce
   paintArt(c,["shadow-fish","shadow-butterfly","shadow-cat"][p.shape],0,0,size*1.35,size*(p.shape===1?.68:.85),.5,.5,Math.sin(phase)*(p.shape===2?.08:p.shape===0?.12:.045)+(angle-.5)*.22);
   c.restore();
   // The original theater painting owns the cat faces and lanterns. Only the movable light glow is composited; no solid prop can obscure the artwork.
   // Gentle audience acknowledgment in the illustrated foreground, not fake
   // animated actors. The story response is delivered in the readable caption.
   if(p.audience){for(const [i,ax] of [.14,.87].entries()){const k=.5+.5*Math.sin(phase+i),ay=.68-k*.025;c.save();c.globalAlpha=.35+.45*k;dot([ax,ay],unit*.008,"#fff0b3");dot([ax+(i?-.035:.035),ay-.035],unit*.005,"#ffe0a2");c.restore();}}
  }else{
   const unit=Math.min(W,H),lamp=[angle,.25],[lx,ly]=pt(lamp);
   const glow=c.createRadialGradient(lx,ly,0,lx,ly,unit*.52);glow.addColorStop(0,"#ffdc9caa");glow.addColorStop(1,"#ffdc9c00");c.fillStyle=glow;c.fillRect(0,0,W,H);
   for(const [i,[x,y]] of hiddenShadows.entries()){
    const found=p.discoveries.includes(shadowId(i)),pulse=.5+.5*Math.sin(time*4+i);
    if(found){const nearActive=p.shadowRevision===2&&p.shadowPhase<5&&Math.abs(shadowTargets[p.shadowPhase]-x)<.10;if(!nearActive){c.save();c.globalAlpha=.72;paintArt(c,"shadow-cat-listen",x*W,y*H,unit*.14,unit*.13,.5,.65);c.restore();}dot([x,y+.05],unit*.009,"#ffdf8d");}
    else if(p.shadowRevision!==2&&!(echoSearch(p)&&((p.vipQuiet||0)<4||nearestHidden(p)!==i))){dot([x-.013,y],unit*.006,"#ffe6a2"+Math.round(120+pulse*100).toString(16));dot([x+.013,y],unit*.006,"#ffe6a2");}
   }
   if(p.shadowRevision===2&&p.shadowPhase<5){const phase=p.shadowPhase,x=shadowTargets[phase],y=[.48,.37,.39,.60,.56][phase];c.save();c.globalAlpha=.64+.3*Math.sin(time*4)**2;const name=phase===0?"shadow-cat-crouch":phase<3?"shadow-cat":"shadow-cat-listen",running=phase===1||phase===2;const bob=running?Math.abs(Math.sin(time*4))*.018:0;c.translate(x*W,(y-bob)*H);if(phase===2||phase===4)c.scale(-1,1);if(!paintArt(c,name,0,0,unit*.21,unit*.17,.5,.5,running?Math.sin(time*3)*.06:0)){c.fillStyle="#ffe6a2";for(const dx of [-1,1]){c.beginPath();c.arc(dx*unit*.012,0,unit*.006,0,Math.PI*2);c.fill();}}c.restore();}if(p.shadowRevision===3){if(p.discoveries.length===3){c.save();c.fillStyle="#493548e8";c.strokeStyle="#ffe3a0";c.lineWidth=2;c.beginPath();c.roundRect(W*.25,H*.72,W*.5,H*.14,12);c.fill();c.stroke();c.restore();label(tr("前往古铃 →","Continue to the ancient bell →"),[.5,.79],Math.max(14,unit*.034));}else if(echoSearch(p)){const now=performance.now()/1000;for(const e of p.vipEcho||[]){const age=now-e.t;if(age>1.6)continue;const k=age/1.6,col=["#a9c4d6","#ffe2a0","#ffd166"][e.heat];for(let j=0;j<3;j++){const r=unit*(.03+.16*Math.min(1,k+j*.16)*(1+e.heat*.25));c.save();c.globalAlpha=Math.max(0,(1-k)*(.85-j*.22));c.strokeStyle=col;c.lineWidth=Math.max(1.5,unit*(.004+.002*e.heat));c.beginPath();c.ellipse(e.x*W,e.y*H,r,r*.62,0,0,Math.PI*2);c.stroke();c.restore();}}}else for(const [i,[x,y]] of hiddenShadows.entries()){if(p.discoveries.includes(shadowId(i)))continue;c.save();c.strokeStyle="#ffdda0";c.lineWidth=2;c.globalAlpha=.55+.4*Math.sin(time*3+i)**2;c.beginPath();c.ellipse(x*W,y*H,unit*.048,unit*.038,0,0,Math.PI*2);c.stroke();c.restore();} }label(shadowHint(p)[lang==="zh"?0:1],[.5,.08],Math.max(13,Math.min(20,unit*.035)));
   label(tr("已找到 ","Found ")+p.discoveries.filter(x=>x.startsWith("found-shadow-")).length+"/3",[.5,.90],18);
  }
 }else{
  const project=([x,y])=>[x,chaseVisualY(y)];
  const trail=chaseTrail(p).map(project);for(let i=1;i<trail.length;i++)line(trail[i-1],trail[i],"#ffe5a17a",4);
  const q=project(chasePoint(p)),pulse=18+Math.sin(time*5)*5;
  dot(q,pulse,"#f3d68588");if(!paintArt(c,"windchime-wisp",q[0]*W,q[1]*H,52,52,.5,.5))dot(q,10,"#fff3b3");
  const player=project(p.player);drawCat?.(player[0],player[1]-((p.jumping||p.pouncing)?.045:0),!!p.moving||p.jumping||p.pouncing);
  if(!p.chaseActive)label(p.readyPounce?tr("扑住铃光！","Pounce now!"):tr("点铃光追上去","Tap the light to chase"),[q[0],Math.max(.12,q[1]-.10)],18);
  label(tr("街巷追逐 ","Street chase ")+(p.phase+1)+"/3",[.5,.09],20);

 }
 if(p.warning&&p.kind!=="bellPattern")label(p.warning==="dark"?tr("还有影子没找到","More shadows are hiding"):tr("这条路不通，换个办法","That route is blocked. Try another."),[.5,.94],16);c.restore();
}
