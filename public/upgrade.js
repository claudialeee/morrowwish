
"use strict";
(()=>{
const params=new URLSearchParams(location.search),id=GAME,dt=new Date().toISOString().slice(0,10),seed=(params.get("seed")||dt).slice(0,32),beat=Math.max(0,parseInt(params.get("beat")||0)||0),names={"flip-dash":"Flip Dash","parcel-panic":"Parcel Panic","tiny-town":"No More Mondays: Tiny Town","echo-heist":"Echo Heist","orbit-escape":"Orbit Escape","tower-tuck":"Tower Tuck","traffic-tangle":"Traffic Tangle","color-current":"Color Current","perfect-pour":"Perfect Pour","grid-glider":"Grid Glider","mirror-mosaic":"Mirror Mosaic","pocket-aquarium":"Pocket Aquarium"},ids=Object.keys(names),next=ids[(ids.indexOf(id)+1)%ids.length],dailyKey="lab-daily-"+id+"-"+seed,reduce=matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
let attempts=0,runAt=0,combo=0,particles=[],flash=0,shake=0,muted=localStorage.getItem("lab-muted")==="1",audio=null,first=localStorage.getItem("lab-first-"+id);
function seeded(s){let n=2166136261;for(const ch of s)n=Math.imul(n^ch.charCodeAt(0),16777619);return()=>{n+=0x6d2b79f5;let t=n;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
function event(name,fields={}){if(window.MWGamePix)return;window.arcadeMetric?.(name,fields);try{window.va?.("event",{name:"lab_"+name,game:id,...fields});}catch{}}
function tone(freq=400){if(window.MorrowwishAudio){window.MorrowwishAudio.note(freq);return;}if(muted)return;try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();audio.resume?.();const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=freq;o.type="sine";g.gain.setValueAtTime(.042,audio.currentTime);g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+.12);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+.14);}catch{}}
function vibrate(ms){if(!reduce)try{navigator.vibrate?.(ms);}catch{}}
function burst(x,y,col="#93f8ea",n=14){if(reduce)return;for(let i=0;i<n;i++){let a=Math.random()*6.283,v=75+Math.random()*175;particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.5+Math.random()*.3,color:col});}}
function fxTick(dt){flash=Math.max(0,flash-dt*2);shake=Math.max(0,shake-dt*17);for(const p of particles){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=210*dt;}particles=particles.filter(p=>p.life>0).slice(-190);}
function fxDraw(){for(const p of particles){c.globalAlpha=Math.min(1,p.life*2);circ(p.x,p.y,3,p.color);}c.globalAlpha=1;if(flash){c.fillStyle="rgba(255,247,255,"+(flash*.09)+")";c.fillRect(0,0,W,H);}}
function winEffect(x,y){combo++;burst(x,y,colors[combo%6],15);tone(350+Math.min(12,combo)*52);vibrate(10);if(combo%4===0){flash=.7;event("combo",{combo});}}
const previousStart=window.start,previousFinish=window.finish,previousTrack=window.track,overPanel=over.querySelector(".overlay-panel");
let extras=document.createElement("div");extras.className="lab-extra";extras.hidden=true;extras.innerHTML='<div class="lab-meta" id="lab-meta"></div><div class="lab-buttons"><button class="lab-primary" id="lab-again">↻ INSTANT REPLAY</button></div><div id="lab-share" class="lab-social-options"></div><div id="lab-next"></div><div id="lab-copy" role="status"></div>';overPanel.appendChild(extras);
const replay=extras.querySelector("#lab-again");
const goal=document.createElement("div");goal.className="lab-daily";goal.innerHTML='<span>DAILY UTC SEED: <strong>'+seed+'</strong></span><span>'+((beat)?"BEAT "+beat+" POINTS":"BEAT YOUR PERSONAL BEST")+'</span>';document.querySelector(".game-frame").before(goal);if(!["flip-dash","parcel-panic"].includes(id)){goal.innerHTML="<span>EXPERIMENTAL GAME</span><span>SHARE YOUR SCORE</span>";}
const shareTop=document.createElement("button");shareTop.className="icon-btn lab-top-share";shareTop.textContent="SHARE";document.getElementById("help").before(shareTop);
const mute=document.createElement("button");mute.className="icon-btn lab-mute";mute.textContent=muted?"🔇":"🔊";mute.title="Toggle sound effects";document.getElementById("help").before(mute);mute.onclick=()=>{muted=!muted;localStorage.setItem("lab-muted",muted?"1":"0");mute.textContent=muted?"🔇":"♫";if(!muted)tone(650);};
function getLink(){const u=new URL(location.href);u.search="";if(["flip-dash","parcel-panic"].includes(id))u.searchParams.set("seed",seed);u.searchParams.set("beat",String(Math.floor(score)));return u.toString();}
const language=()=>window.MorrowwishI18n?.get?.()==="zh"||document.documentElement.lang.startsWith("zh")?"zh":"en";
function shareOptions(){return{title:names[id],score:Math.floor(score),url:getLink(),language:language()};}
shareTop.onclick=()=>window.MorrowwishSocialShare?.open(shareOptions());
function refreshShare(){if(window.MWGamePix)return;window.MorrowwishSocialShare?.render(extras.querySelector("#lab-share"),shareOptions());}
window.addEventListener("morrowwish-language-change",()=>{if(!extras.hidden)refreshShare();});
if(!window.MWGamePix&&self===top){extras.querySelector("#lab-next").innerHTML='<a href="/'+next+'/" class="lab-next">TRY NEXT: '+names[next].toUpperCase()+' →</a>';extras.querySelector(".lab-next").onclick=()=>event("next_game_click");}
const prevAdd=window.add;window.add=function(n){prevAdd(n);document.getElementById("best").textContent=Math.max(+(localStorage.getItem("arcade-high-"+id)||0),Math.floor(score));};window.track=function(name,props){previousTrack(name,props);if(name==="restart")event("restart_button");};
function enter(){attempts++;window.__MWMiniActive=true;runAt=performance.now();particles=[];flash=0;shake=0;combo=0;extras.hidden=true;goBtn.style.display="";localStorage.setItem("lab-seen-"+id,"1");event("run_start",{attempt:attempts});}
window.start=function(){if(window.__MWMiniActive)event("run_abandoned",{reason:"restart"});previousStart();enter();};goBtn.onclick=start;
function best(){const old=+(localStorage.getItem(dailyKey)||0),curr=Math.floor(score);if(curr>old)localStorage.setItem(dailyKey,String(curr));document.getElementById("best").textContent=Math.max(+(localStorage.getItem("arcade-high-"+id)||0),old,curr);if(curr>old)event("daily_best",{score:curr});}
window.finish=function(w,msg,nextLevel){if(!running)return;window.__MWMiniActive=false;const seconds=Math.round((performance.now()-runAt)/1000);event("run_end",{duration:seconds,score:Math.floor(score),won:w?1:0,retries:attempts-1,delivered:id==="parcel-panic"?(window.mwMiniDelivered||0):0,...(window.mwMiniStats||{})});if(seconds>=60)event("over_60s");const k="lab-summary-"+id,prev=JSON.parse(localStorage.getItem(k)||"{}");prev.runs=(prev.runs||0)+1;prev.seconds=(prev.seconds||0)+seconds;prev.retries=(prev.retries||0)+(attempts>1?1:0);localStorage.setItem(k,JSON.stringify(prev));best();previousFinish(w,msg,nextLevel);extras.hidden=false;refreshShare();overPanel.classList.add("lab-completed");goBtn.style.display="none";const resultZh=language()==="zh";
extras.querySelector("#lab-meta").textContent=resultZh
 ?seconds+" 秒 · "+Math.floor(score)+" 分 · "+(beat?(score>=beat?"挑战成功！":"目标 "+beat+" 分"):"本局挑战")
 :seconds+"s PLAYED  •  "+Math.floor(score)+" POINTS  •  "+(beat?(score>=beat?"FRIEND BEATEN!":"TARGET "+beat):"TODAY'S CHALLENGE");
if(resultZh){
 document.getElementById("overlay-kicker").textContent=w?"挑战完成":"本局结束";
 overTitle.textContent=w?"漂亮！":id==="parcel-panic"?"快递分拣结束":"再挑战一次？";
 overDesc.textContent=id==="parcel-panic"?"成功送达 "+(window.mwMiniDelivered||0)+" 件 · 得分 "+Math.floor(score):"坚持 "+seconds+" 秒 · 得分 "+Math.floor(score);
}
replay.textContent=resultZh?(w&&nextLevel?"下一关":"↻ 再玩一次"):(w&&nextLevel?"NEXT LEVEL":"↻ RETRY INSTANTLY");replay.onclick=()=>{event("instant_replay");if(w&&nextLevel){goBtn.onclick?.();enter();}else start();};burst(480,225,w?"#a4ffde":"#ff8cac",30);vibrate(w?20:40);if(!window.MorrowwishAudio)tone(w?710:230);};
window.addEventListener("keydown",e=>{if(!running&&!extras.hidden&&(e.key===" "||e.key==="Enter")&&e.target?.tagName!=="BUTTON"){e.preventDefault();replay.click();}});
over.addEventListener("pointerdown",e=>{if(!running&&!extras.hidden&&e.target===over)replay.click();});
if(!first)localStorage.setItem("lab-first-"+id,dt);else if(first!==dt){const days=Math.round((Date.parse(dt)-Date.parse(first))/86400000);if(days===1&&!localStorage.getItem("lab-day1-"+id)){localStorage.setItem("lab-day1-"+id,"yes");event("day1_return");}event("return_visit");}
if(beat)event("friend_challenge_open");
G["flip-dash"]=()=>{
let rnd=seeded(seed+"gravity");const tutorial=[0,1,0,1];let sec=0,side=0,py=410,haz=[],stars=[],sp=.8,k=0,lastHazSide=1;
function switchLane(){side=1-side;if(window.mwMiniStats)window.mwMiniStats.flips++;burst(223,py,"#76eaff",8);shake=4;vibrate(9);tone(side?590:465);}
return{init(){rnd=seeded(seed+"gravity");sec=0;side=0;py=410;haz=[];stars=[];sp=.8;k=0;lastHazSide=1;combo=0;window.mwMiniStats={flips:0,dodges:0,gems:0};info("TAP OR SPACE TO FLIP");},
tick(dt){
  sec+=dt;
  // Not a 20-second warm-up: the first obstruction arrives within roughly
  // three seconds and the rhythm tightens as the player survives.
  const speed=345+Math.min(375,Math.max(0,sec-4)*13);
  sp-=dt;
  py+=(side?126-py:410-py)*Math.min(1,dt*16);
  if(sp<=0){
    // Four readable teaching beats, then mostly alternating threats with
    // occasional repeats. Blindly tapping on every beat is NOT a strategy.
    const which=k<tutorial.length?tutorial[k]:(rnd()<.72?1-lastHazSide:lastHazSide);
    lastHazSide=which;
    haz.push({x:1040,side:which,passed:false});
    if(k%2===0||(k>=9&&k%3===1))stars.push({x:1145,side:1-which,got:false});
    const baseGap=Math.max(.52,1.02-Math.max(0,sec-5)*.016);
    // Short two-beat bursts raise difficulty without an impossible wall:
    // obstacle gaps never fall below .43 seconds.
    const doubleBeat=k>=5&&(k%9===5||k%9===6);
    sp=Math.max(.43,(doubleBeat?baseGap*.70:baseGap)+(rnd()-.5)*.06);
    k++;
  }for(const p of haz){p.x-=speed*dt;if(!p.passed&&p.x<225){p.passed=true;if(Math.abs(py-(p.side?126:410))<78){shake=11;flash=1;finish(false,"You reached "+Math.floor(sec)+" seconds. Learn the pattern, then beat it.");return;}add(4);window.mwMiniStats.dodges++;combo++;if(combo%4===0)winEffect(225,py);}}for(const g of stars){g.x-=speed*dt;if(!g.got&&Math.abs(g.x-225)<30&&Math.abs(py-(g.side?126:410))<50){g.got=true;window.mwMiniStats.gems++;add(22);winEffect(225,py);}}haz=haz.filter(v=>v.x>-60);stars=stars.filter(v=>v.x>-50&&!v.got);if(Math.floor(sec*3)>Math.floor((sec-dt)*3))add(1);info(Math.floor(sec)+"s  ·  STREAK "+combo+"  ·  SPEED "+Math.floor(speed)+(sec>=14?"  ·  RUSH":""));},
down(){switchLane();},key(key){if([" ","ArrowUp","ArrowDown"].includes(key))switchLane();},
draw(){if(typeof portrait!=="undefined"&&portrait){
 // Upgrade mode replaces the base renderer: draw BOTH lanes in 540x960.
 const g=c.createLinearGradient(0,0,0,960);
 g.addColorStop(0,"#352c63");g.addColorStop(1,"#7a5688");
 c.fillStyle=g;c.fillRect(0,0,540,960);
 const lx=145,rx=395,mapY=v=>lx+(v-126)*(rx-lx)/284;
 glow(270,482,370,"#c7a9ef23");
 for(const x of [lx,rx]){
  box(x-57,91,114,794,x===lx?"#d18bb725":"#7bbde425",18,"#cbb7df66");
  for(let i=0;i<15;i++){
   const y=120+((i*55+sec*155)%755+755)%755;
   line(x-42,y,x+42,y,"#ffffff1b",2);
  }
 }
 for(const o of haz){
  const x=o.side?lx:rx,y=960-o.x;
  if(y>-80&&y<1020){glow(x,y,58,"#fb648845");box(x-34,y-32,68,64,"#fe7297",10,"#ffb6c8");txt(x,y,"✦",28,"#4c163d");}
 }
 for(const star of stars){
  const x=star.side?lx:rx,y=960-star.x;
  if(y>-40&&y<1000){glow(x,y,32,"#ffe88a44");circ(x,y,15,"#ffce65");txt(x,y,"✧",24,"#fff");}
 }
 const px=mapY(py);glow(px,750,73,"#4ce8fd55");
 circ(px,750,22,"#70fff0");circ(px+8,745,5,"#142c51");
 for(let i=0;i<3;i++)circ(px-28-i*15,750+(i%2?5:-5),4.5-i,"#65d9ff");
 txt(270,46,sec<6?"TAP TO SWITCH LANES":combo>3?"STREAK x"+combo:"KEEP MOVING",19,"#f2eaff");
 return;
}bg("#101137","#202d5b");glow(490,265,320,"#676eff22");box(0,77,960,15,"#79ecff",6);box(0,455,960,15,"#79ecff",6);for(let i=0;i<17;i++){const x=(i*88-sec*140%1000+1000)%1000;line(x,97,x+40,97,"#85e9ff35",4);line(x,450,x+40,450,"#85e9ff35",4);}for(const o of haz){const y=o.side?126:410;glow(o.x,y,61,"#fb648850");box(o.x-27,y-43,54,86,"#fe7297",12,"#ffb6c8");txt(o.x,y,"✦",24,"#4c163d");}for(const g of stars){const y=g.side?126:410;glow(g.x,y,34,"#ffe88a44");circ(g.x,y,14,"#ffce65");txt(g.x,y,"✧",24,"#fff");}glow(225,py,78,"#4ce8fd66");circ(225,py,22,"#70fff0");circ(232,py-6,5,"#142c51");for(let i=0;i<4;i++)circ(180-i*14,py+(i%2?5:-5),5-i,"#65d9ff");txt(480,36,sec<6?"TAP TO FLIP GRAVITY":combo>3?"STREAK x"+combo:"KEEP MOVING",20,"#e0faff");if(sec<6)txt(480,268,"AVOID PINK BLOCKS",23,"#ffffff88");}
};};
G["parcel-panic"]=()=>{
let rnd=seeded(seed+"parcels");
const docks=[190,480,770],labels=["CYAN","GOLD","PINK"],zhLabels=["青色","黄色","粉色"];
let time=0,boxes=[],spawn=.42,life=4,delivered=0,press=null,drag=null,feedback=null,queue=[],planned=0;
const zh=()=>window.MorrowwishI18n?.get?.()==="zh"||document.documentElement.lang.startsWith("zh");
const L=(en,cn)=>zh()?cn:en;
const lane=x=>x<0||x>960?-1:Math.min(2,Math.floor(x/320));
// A longer runway plus a relaxed opening shift; difficulty ramps after the first 8 deliveries.
// Portrait keeps its full 9:16 runway; the taller desktop board provides a genuinely longer track.
const isPortrait=()=>typeof portrait!=="undefined"&&portrait;
const stageHeight=()=>typeof cv!=="undefined"?cv.height:(isPortrait()?960:720);
const runwayStart=()=>isPortrait()?108:120,runwayEnd=()=>isPortrait()?477:617;
const speed=p=>Math.min(235,108+Math.max(0,delivered-8)*2.8+Math.max(0,time-22)*.16)*(p?.kind==="express"?1.16:1);
// The next two orders are planned in advance so the player can anticipate a rush.
function plan(index){
 const color=index<3?index:Math.floor(rnd()*3);
 const kind=index>=5&&index%7===5?"express":index>=8&&index%9===8?"gift":"normal";
 return {x:480,y:runwayStart(),color,kind};
}
function fillQueue(){while(queue.length<2)queue.push(plan(planned++));}
function next(){
 if(boxes.length||spawn>0)return;
 fillQueue();const parcel=queue.shift();fillQueue();
 boxes.push(parcel);event("parcel_spawned",{kind:parcel.kind,color:parcel.color});
}
function kindLabel(p){return p?.kind==="express"?L("EXPRESS","加急"):p?.kind==="gift"?L("BONUS","奖励"):L("PARCEL","包裹");}
function nextLabel(){
 const p=queue[0];if(!p)return "";
 return L("UP NEXT: ","下一件：")+(zh()?zhLabels[p.color]:labels[p.color])+(p.kind==="normal"?"":" · "+kindLabel(p));
}
function shiftLabel(){return L("SHIFT ","班次 ")+(Math.floor(delivered/8)+1)+" · "+(delivered%8)+"/8";}
function miss(p,wrong=false){
 const i=boxes.indexOf(p);if(i<0)return;
 boxes.splice(i,1);press=null;drag=null;spawn=.29;life--;combo=0;window.mwMiniStats.misses++;window.mwMiniStats.streak=0;shake=8;
 event("parcel_missed",{cause:wrong?"wrong_lane":"timeout",color:p.color,kind:p.kind});
 burst(p.x,p.y,"#f67f97",13);tone(190);vibrate(22);
 feedback={x:480,y:286,text:wrong?L("TRY ANOTHER COLOR","颜色不对"):L("PACKAGE MISSED","超时未投递"),life:.9,good:false};
 if(!life)finish(false,L("You sorted "+delivered+" parcels. Try for a longer streak!","送达 "+delivered+" 件，下一局冲击更高连击！"));
}
function send(target,input="click"){
 const b=boxes[0];if(!b||target<0)return false;
 if(target!==b.color){miss(b,true);return false}
 boxes.shift();press=null;drag=null;spawn=.12;delivered++;window.mwMiniDelivered=delivered;window.mwMiniStats.delivered=delivered;window.mwMiniStats.streak++;window.mwMiniStats.maxStreak=Math.max(window.mwMiniStats.maxStreak,window.mwMiniStats.streak);if(delivered===5&&window.mwMiniStats.misses===0)window.mwMiniStats.clean5=1;if(delivered===10&&window.mwMiniStats.misses===0)window.mwMiniStats.clean10=1;
 if(b.kind==="express")window.mwMiniStats.express++;
 if(b.kind==="gift")window.mwMiniStats.gifts++;
 event("parcel_sorted",{input,color:target,delivered,kind:b.kind,shift:Math.floor((delivered-1)/8)+1});
 if(delivered===10)event("parcel_ten_sorted");
 const gain=14+Math.min(combo,12)*3+(b.kind==="express"?24:b.kind==="gift"?36:0);
 add(gain);winEffect(docks[target],isPortrait()?449:604);
 feedback={x:docks[target],y:isPortrait()?354:517,text:kindLabel(b)+" +"+gain,life:.85,good:true};
 if(delivered%8===0){
  const recovered=life<4;life=Math.min(4,life+1);add(80);
  window.mwMiniStats.shifts++;
  event("parcel_shift_clear",{shift:delivered/8,restoredLife:recovered?1:0});
  feedback={x:480,y:286,text:L("SHIFT CLEAR +80","班次完成 +80"),life:1.1,good:true};
 }
 return true;
}
function release(x,y,gesture){
 if(!gesture)return;
 const target=lane(x);
 if(gesture.dragged){
  // Drag-to-sort remains available for touch users.
  if(target>=0&&y>=95&&y<=stageHeight())send(target,"drag");
  else if(boxes[0]){boxes[0].x=480;boxes[0].y=Math.min(boxes[0].y,isPortrait()?380:560)}
 }else if(target>=0&&((typeof portrait!=="undefined"&&portrait)||y>=0&&y<=stageHeight())){
  // Tap wins even if a moving box happens to overlap this lane.
  send(target,"click");
 }else if(gesture.fromParcel){
  info(L("Tap the matching lane.","点击对应颜色的通道即可投递。"));
 }
}
return{
 init(){
  rnd=seeded(seed+"parcels");time=0;boxes=[];queue=[];planned=0;fillQueue();spawn=.42;life=4;delivered=0;window.mwMiniDelivered=0;
  press=null;drag=null;feedback=null;combo=0;window.mwMiniStats={delivered:0,streak:0,maxStreak:0,misses:0,clean5:0,clean10:0,express:0,gifts:0,shifts:0};
  info(L("Just click the matching color lane, or press 1 / 2 / 3.","看颜色，直接点击对应通道，或按 1 / 2 / 3。"));
 },
 tick(dt){
  time+=dt;spawn-=dt;
  if(feedback){feedback.life-=dt;if(feedback.life<=0)feedback=null}
  next();
  if(boxes[0]&&!drag){
   boxes[0].y+=speed(boxes[0])*dt;
   if(boxes[0].y>runwayEnd())miss(boxes[0]);
  }
  info(L(life+" LIVES · "+delivered+" DELIVERED · COMBO "+combo+" · "+shiftLabel(),life+" 次机会 · 已送达 "+delivered+" 件 · 连击 "+combo+" · "+shiftLabel()));
 },
 down(x,y){
  const b=boxes[0];press={x,y,fromParcel:!!b&&Math.abs(x-b.x)<52&&Math.abs(y-b.y)<42,dragged:false};
 },
 move(x,y){
  if(!press||!press.fromParcel||!boxes[0])return;
  if(Math.hypot(x-press.x,y-press.y)>15)press.dragged=true;
  if(press.dragged){drag=boxes[0];drag.x=clamp(x,95,865);drag.y=clamp(y,90,stageHeight()-22)}
 },
 up(x,y){const gesture=press;press=null;release(x,y,gesture);drag=null},
 key(k){
  if(k==="1"||k==="2"||k==="3"){send(Number(k)-1,"keyboard");return}
  if(k==="ArrowLeft")send(0,"keyboard");else if(k==="ArrowDown")send(1,"keyboard");else if(k==="ArrowRight")send(2,"keyboard");
 },
 draw(){
  if(typeof portrait!=="undefined"&&portrait){
   const g=c.createLinearGradient(0,0,0,960);
   g.addColorStop(0,"#4b3967");g.addColorStop(1,"#795978");
   c.fillStyle=g;c.fillRect(0,0,540,960);
   const xOf=x=>100+(x-190)*170/290,yOf=y=>144+(y-108)*1.64;
   for(let i=0;i<3;i++){
    const x=100+i*170,col=colors[i],selected=press&&lane(press.x)===i,hover=drag&&lane(drag.x)===i;
    box(x-72,104,144,779,hover||selected?col+"50":col+"1e",17,col+"ae");
    for(let j=0;j<12;j++)line(x-50,164+j*50,x+50,164+j*50,col+"23",2);
    box(x-73,765,146,117,col+"48",15,col);
    txt(x,811,String(i+1),30,"#fff");
    txt(x,845,zh()?zhLabels[i]:labels[i],17,col);
   }
   box(30,18,480,61,"#342b56",15,"#a98eaf");
   txt(270,43,shiftLabel(),20,"#f6eeff");
   txt(270,67,L("MATCH COLORS · PLAN THE NEXT ORDER","按颜色分拣 · 提前看下件"),13,"#ddcee9");
   for(let i=0;i<4;i++)circ(40+i*21,95,7,i<life?"#ff859c":"#735c83");
   const b=boxes[0];
   if(b){
    const x=xOf(b.x),y=yOf(b.y),col=colors[b.color];
    glow(x,y,59,col+"54");box(x-39,y-34,78,68,col,12,b.kind==="normal"?"#ffffffae":"#fff1ae");
    box(x-25,y-19,50,35,"#ffffff44",6);
    txt(x,y-8,kindLabel(b),11,"#24364c");
    txt(x,y+15,zh()?zhLabels[b.color]:labels[b.color],16,"#24364c");
    const ratio=Math.max(0,Math.min(1,(runwayEnd()-b.y)/(runwayEnd()-runwayStart())));
    box(112,84,316,7,"#796b86",4);box(112,84,316*ratio,7,col,4);
   }else txt(270,296,L("Next parcel incoming…","下一件快递马上到！"),17,"#f6edff");
   // Keep the upcoming order outside the active travel path.
   txt(270,923,nextLabel(),17,"#fff1b9");
   if(feedback)txt(xOf(feedback.x),yOf(feedback.y)-(.9-feedback.life)*20,feedback.text,22,feedback.good?"#b4ffdc":"#ffc4d2");
   return;
  }
  bg("#182b49","#283f61");
  for(let i=0;i<3;i++){
   const x=docks[i],selected=press&&lane(press.x)===i,hover=drag&&lane(drag.x)===i;
   box(x-108,94,216,593,hover||selected?colors[i]+"56":colors[i]+"19",20,hover||selected?colors[i]:colors[i]+"79");
   box(x-99,575,198,113,colors[i]+"46",15,colors[i]);
   for(let yy=132;yy<558;yy+=43)line(x-88,yy,x+88,yy,colors[i]+"24",2);
   txt(x,610,"123"[i],29,"#ffffff");
   txt(x,646,zh()?zhLabels[i]:labels[i],20,colors[i]);
   txt(x,670,L("CLICK","点击"),13,"#e8efff");
  }
  box(206,12,548,60,"#213c63",15,"#557497");
  txt(480,35,shiftLabel()+" · "+L("COMBO ","连击 ")+combo,18,"#f2f5ff");
  txt(480,55,nextLabel(),14,"#f6e4b4");
  for(let i=0;i<4;i++)circ(34+i*22,38,7,i<life?"#ff859c":"#59718d");
  const b=boxes[0];
  if(b){
   glow(b.x,b.y,64,colors[b.color]+"4e");box(b.x-52,b.y-39,104,78,colors[b.color],15,b.kind==="normal"?"#ffffffa0":"#fff1ae");
   box(b.x-30,b.y-20,60,40,"#ffffff55",7);
   txt(b.x,b.y-2,kindLabel(b),13,"#223652");
   txt(b.x,b.y+18,zh()?zhLabels[b.color]:labels[b.color],20,"#243755");
   // Time pressure increases gradually, not through complicated gestures.
   const ratio=Math.max(0,Math.min(1,(runwayEnd()-b.y)/(runwayEnd()-runwayStart())));
   box(323,81,314,9,"#54708c",5);
   box(323,81,314*ratio,9,colors[b.color],5);
  }else{
   txt(480,251,L("Next parcel incoming…","下一件快递马上到！"),19,"#e6f0ff");
  }
  if(feedback)txt(feedback.x,feedback.y-(.9-feedback.life)*27,feedback.text,26,feedback.good?"#a6f5c5":"#ff9aad");
 }
};};
const factory=G[id];G[id]=()=>{const m=factory();return{init(l){m.init(l);},tick(d){fxTick(d);m.tick(d);},draw(){if(shake){c.save();c.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);}m.draw();
  if(typeof portrait!=="undefined"&&portrait&&(id==="flip-dash"||id==="parcel-panic")){
    c.save();
    if(id==="flip-dash"){
      // Transform landscape gameplay particles into the upright course.
      const ratio=250/284;
      c.transform(0,-1,ratio,0,145-ratio*126,960);
    }else{
      const ratio=170/290;
      c.transform(ratio,0,0,1.64,100-ratio*190,144-1.64*108);
    }
    fxDraw();c.restore();
  }else fxDraw();
  if(shake)c.restore();},down(x,y){m.down?.(x,y);},up(x,y){m.up?.(x,y);},move(x,y){m.move?.(x,y);},key(k){m.key?.(k);}};};
mode=G[id]();mode.init(1);document.getElementById("best").textContent=localStorage.getItem("arcade-high-"+id)||"0";document.querySelector(".score-chip:last-of-type span")?.textContent;
// Always show the instructions first, even for returning players.
 // No countdown, falling parcels or hazards are advanced until START is clicked.
function showReadyScreen(){
 const zh=language()==="zh";
 running=false;window.__MWMiniActive=false;over.hidden=false;overPanel.classList.remove("lab-completed");
 document.getElementById("overlay-kicker").textContent=zh?"玩法说明":"HOW TO PLAY";
 overTitle.textContent=names[id]||document.querySelector(".game-title")?.textContent||id;
 overDesc.textContent=zh?
  (id==="parcel-panic"?"按颜色点击对应通道（或按 1、2、3）。注意下一件提示：加急包裹更快，奖励包裹加分。每送达 8 件完成一个班次，获得积分并恢复一次机会。":
   id==="flip-dash"?"点击画面或按空格键切换重力，避开粉色障碍。坚持越久，得分越高。":document.body.dataset.instructions):
  document.body.dataset.instructions;
 goBtn.textContent=zh?"开始游戏":"START GAME";
 goBtn.style.display="";
 goBtn.onclick=()=>window.start();
}
showReadyScreen();
window.addEventListener("morrowwish-language-change",()=>{if(!running&&extras.hidden)showReadyScreen()});
})();
