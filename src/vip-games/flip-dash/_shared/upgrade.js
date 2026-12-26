
"use strict";
(()=>{
const params=new URLSearchParams(location.search),id=GAME,dt=new Date().toISOString().slice(0,10),seed=(params.get("seed")||dt).slice(0,32),beat=Math.max(0,parseInt(params.get("beat")||0)||0),names={"flip-dash":"Flip Dash","parcel-panic":"Parcel Panic","tiny-town":"Gone to the Sea","pocket-aquarium":"Pocket Aquarium"},ids=Object.keys(names),next=ids[(ids.indexOf(id)+1)%ids.length],dailyKey="lab-daily-"+id+"-"+seed,reduce=matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
let paintResult=null,attempts=0,runAt=0,combo=0,particles=[],flash=0,shake=0,muted=localStorage.getItem("lab-muted")==="1",audio=null,first=localStorage.getItem("lab-first-"+id);
function seeded(s){let n=2166136261;for(const ch of s)n=Math.imul(n^ch.charCodeAt(0),16777619);return()=>{n+=0x6d2b79f5;let t=n;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
function event(name,fields={}){if(window.MWGamePix)return;window.arcadeMetric?.(name,fields);try{window.va?.("event",{name:"lab_"+name,game:id,...fields});}catch{}}
function tone(freq=400,kind){if(window.MorrowwishAudio){if(kind&&window.MorrowwishAudio.effect)window.MorrowwishAudio.effect(kind);else window.MorrowwishAudio.note(freq);return;}if(muted)return;try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();audio.resume?.();const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=freq;o.type="sine";g.gain.setValueAtTime(.042,audio.currentTime);g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+.12);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+.14);}catch{}}
function vibrate(ms){if(!reduce)try{navigator.vibrate?.(ms);}catch{}}
function burst(x,y,col="#93f8ea",n=14){if(reduce)return;for(let i=0;i<n;i++){let a=Math.random()*6.283,v=75+Math.random()*175;particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.5+Math.random()*.3,color:col});}}
function fxTick(dt){flash=Math.max(0,flash-dt*2);shake=Math.max(0,shake-dt*17);for(const p of particles){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=210*dt;}particles=particles.filter(p=>p.life>0).slice(-190);}
function fxDraw(){for(const p of particles){c.globalAlpha=Math.min(1,p.life*2);circ(p.x,p.y,3,p.color);}c.globalAlpha=1;if(flash){c.fillStyle="rgba(255,247,255,"+(flash*.09)+")";c.fillRect(0,0,W,H);}}
function winEffect(x,y){combo++;burst(x,y,colors[combo%6],15);tone(350+Math.min(12,combo)*52);vibrate(10);if(combo%4===0){flash=.7;event("combo",{combo});}}
const previousStart=window.start,previousFinish=window.finish,previousTrack=window.track,overPanel=over.querySelector(".overlay-panel");
let extras=document.createElement("div");extras.className="lab-extra";extras.hidden=true;extras.innerHTML='<div class="lab-meta" id="lab-meta"></div><div class="lab-buttons"><button class="lab-primary" id="lab-again">↻ INSTANT REPLAY</button></div><div id="lab-share" class="lab-social-options"></div><div id="lab-next"></div><div id="lab-copy" role="status"></div>';overPanel.appendChild(extras);
const replay=extras.querySelector("#lab-again");
const goal=document.createElement("div");goal.className="lab-daily";document.querySelector(".game-frame").before(goal);
function renderGoal(){const z=language()==="zh",strong=document.createElement("strong");strong.textContent=seed;
 const a=document.createElement("span"),b=document.createElement("span");a.append(z?"今日赛道种子：":"DAILY UTC SEED: ",strong);
 b.textContent=beat?(z?"目标 "+beat+" 分":"BEAT "+beat+" POINTS"):(z?"突破个人纪录":"BEAT YOUR PERSONAL BEST");goal.replaceChildren(a,b);}
const shareTop=document.createElement("button");shareTop.className="icon-btn lab-top-share";shareTop.textContent="SHARE";document.getElementById("help").before(shareTop);
const mute=document.createElement("button");mute.className="icon-btn lab-mute";mute.textContent=muted?"🔇":"🔊";mute.title="Toggle sound effects";document.getElementById("help").before(mute);mute.onclick=()=>{muted=!muted;localStorage.setItem("lab-muted",muted?"1":"0");mute.textContent=muted?"🔇":"♫";if(!muted)tone(650);};
function getLink(){const u=new URL(location.href);u.search="";if(["flip-dash","parcel-panic"].includes(id))u.searchParams.set("seed",seed);u.searchParams.set("beat",String(Math.floor(score)));return u.toString();}
const language=()=>window.MorrowwishI18n?.get?.()==="zh"||document.documentElement.lang.startsWith("zh")?"zh":"en";
renderGoal();window.addEventListener("morrowwish-language-change",renderGoal);
function shareOptions(){return{title:names[id],score:Math.floor(score),url:getLink(),language:language()};}
shareTop.onclick=()=>window.MorrowwishSocialShare?.open(shareOptions());
function refreshShare(){if(window.MWGamePix)return;window.MorrowwishSocialShare?.render(extras.querySelector("#lab-share"),shareOptions());}
window.addEventListener("morrowwish-language-change",()=>{if(!extras.hidden){refreshShare();paintResult?.();}});
if(!window.MWGamePix&&self===top){extras.querySelector("#lab-next").innerHTML='<a href="/vip/content/'+next+'/" class="lab-next"></a>';const nextLink=extras.querySelector(".lab-next"),zhNames={"parcel-panic":"包裹分拣","tiny-town":"辞职去海边","pocket-aquarium":"口袋水族箱","flip-dash":"翻转冲刺"};
 const paintNext=()=>{nextLink.textContent=language()==="zh"?"下一款："+(zhNames[next]||names[next])+" →":"TRY NEXT: "+names[next].toUpperCase()+" →";};paintNext();window.addEventListener("morrowwish-language-change",paintNext);nextLink.onclick=()=>event("next_game_click");}
const prevAdd=window.add;window.add=function(n){prevAdd(n);document.getElementById("best").textContent=Math.max(+(localStorage.getItem("arcade-high-"+id)||0),Math.floor(score));};window.track=function(name,props){previousTrack(name,props);if(name==="restart")event("restart_button");};
// A short window (a 1000x700 tab or a portal iframe) can leave the board's lower part below the fold: a run scrolls the frame into view.
function boardInView(){const fr=document.querySelector(".mw-mini-arcade-frame")||document.getElementById("game");const r=fr&&fr.getBoundingClientRect();
 if(r&&(r.bottom>innerHeight+1||r.top<0))try{fr.scrollIntoView({block:r.height>innerHeight?"start":"end"});}catch{}}
function enter(){attempts++;setTimeout(boardInView,40);window.__MWMiniActive=true;document.documentElement.classList.add("fd-running");runAt=performance.now();particles=[];flash=0;shake=0;combo=0;extras.hidden=true;goBtn.style.display="";localStorage.setItem("lab-seen-"+id,"1");event("run_start",{attempt:attempts});}
window.start=function(){if(window.__MWMiniActive)event("run_abandoned",{reason:"restart"});previousStart();enter();};goBtn.onclick=start;
function best(){const old=+(localStorage.getItem(dailyKey)||0),curr=Math.floor(score);if(curr>old)localStorage.setItem(dailyKey,String(curr));document.getElementById("best").textContent=Math.max(+(localStorage.getItem("arcade-high-"+id)||0),old,curr);if(curr>old)event("daily_best",{score:curr});}
window.finish=function(w,msg,nextLevel){if(!running)return;window.__MWMiniActive=false;document.documentElement.classList.remove("fd-running");const seconds=Math.round((performance.now()-runAt)/1000);event("run_end",{duration:seconds,score:Math.floor(score),won:w?1:0,retries:attempts-1,delivered:id==="parcel-panic"?(window.mwMiniDelivered||0):0,...(window.mwMiniStats||{})});if(seconds>=60)event("over_60s");const k="lab-summary-"+id,prev=JSON.parse(localStorage.getItem(k)||"{}");prev.runs=(prev.runs||0)+1;prev.seconds=(prev.seconds||0)+seconds;prev.retries=(prev.retries||0)+(attempts>1?1:0);localStorage.setItem(k,JSON.stringify(prev));best();previousFinish(w,msg,nextLevel);extras.hidden=false;refreshShare();overPanel.classList.add("lab-completed");goBtn.style.display="none";
const finalScore=Math.floor(score),lvl=window.__fdModeName?.()==="levels",played=lvl?(window.__flipDashLevels?.timeText?.()??seconds):id==="flip-dash"&&window.mwFlipRun?window.mwFlipRun.seconds:seconds;paintResult=()=>{const resultZh=language()==="zh",score=finalScore;
extras.querySelector("#lab-meta").textContent=lvl?(resultZh?played+" 秒":played+"s PLAYED"):resultZh
 ?played+" 秒 · "+Math.floor(score)+" 分 · "+(beat?(score>=beat?"挑战成功！":"目标 "+beat+" 分"):"本局挑战")
 :played+"s PLAYED  •  "+Math.floor(score)+" POINTS  •  "+(beat?(score>=beat?"FRIEND BEATEN!":"TARGET "+beat):"TODAY'S CHALLENGE");
// A cleared level's headline follows its stars: 3 "Perfect!", 2 "Nice work!", 1 "Level cleared" (no "Nice work!" on 1 star).
const nStar=lvl?window.__flipDashLevels?.lastStars??0:2;
if(!resultZh){
 document.getElementById("overlay-kicker").textContent=w?"LEVEL COMPLETE":"GAME OVER";
 overTitle.textContent=w?(lvl&&nStar===3?"Perfect!":lvl&&nStar<=1?"Level cleared":"Nice work!"):"One more try?";overDesc.textContent=lvl?msg:msg+"  •  Score: "+score;
}else{
 document.getElementById("overlay-kicker").textContent=w?"挑战完成":"本局结束";
 overTitle.textContent=w?(lvl&&nStar===3?"完美！":lvl&&nStar<=1?"过关了":"漂亮！"):id==="parcel-panic"?"快递分拣结束":"再挑战一次？";
 const fr=window.mwFlipRun;
 overDesc.textContent=lvl?msg:id==="parcel-panic"?"成功送达 "+(window.mwMiniDelivered||0)+" 件 · 得分 "+Math.floor(score):(id==="flip-dash"&&fr?"抵达第 "+fr.sector+" 区「"+fr.cnName+"」· 得分 "+score:"坚持 "+seconds+" 秒 · 得分 "+score);
}
replay.textContent=resultZh?(w&&nextLevel?"下一关":"↻ 再玩一次"):(w&&nextLevel?"NEXT LEVEL":"↻ RETRY INSTANTLY");};paintResult();replay.onclick=()=>{event("instant_replay");if(w&&nextLevel){goBtn.onclick?.();enter();}else start();};burst(480,225,w?"#a4ffde":"#ff8cac",30);vibrate(w?20:40);if(!window.MorrowwishAudio)tone(w?710:230);};
window.addEventListener("keydown",e=>{if(!running&&!extras.hidden&&(e.key===" "||e.key==="Enter")&&e.target?.tagName!=="BUTTON"){e.preventDefault();replay.click();}});
over.addEventListener("pointerdown",e=>{if(!running&&!extras.hidden&&e.target===over)replay.click();});
if(!first)localStorage.setItem("lab-first-"+id,dt);else if(first!==dt){const days=Math.round((Date.parse(dt)-Date.parse(first))/86400000);if(days===1&&!localStorage.getItem("lab-day1-"+id)){localStorage.setItem("lab-day1-"+id,"yes");event("day1_return");}event("return_visit");}
if(beat)event("friend_challenge_open");
// VIP gravity core (levels): runner colour schemes, every colour taken from the public Flip Dash art
// (public/upgrade.js): the public runner, the gold star, the pink block and the upright lane/status palette.
// need = total stars (best per level, all levels) that unlock the scheme. glowP is the upright glow colour (the public
// upright runner glow is the 55-alpha cyan).
const FDGRAVITY_SKINS=[
 {id:"default",name:{en:"CYAN",cn:"青色"},body:"#70fff0",glow:"#4ce8fd66",glowP:"#4ce8fd55",eye:"#142c51",trail:"#65d9ff",need:0},
 {id:"gold",name:{en:"GOLD",cn:"金色"},body:"#ffce65",glow:"#ffe88a44",glowP:"#ffe88a44",eye:"#4c163d",trail:"#fff1ae",need:10},
 {id:"pink",name:{en:"PINK",cn:"粉色"},body:"#fe7297",glow:"#fb648850",glowP:"#fb648845",eye:"#4c163d",trail:"#ffb6c8",need:22},
 {id:"lilac",name:{en:"LILAC",cn:"淡紫"},body:"#ffffff",glow:"#cbb7df66",glowP:"#cbb7df66",eye:"#352c63",trail:"#e0faff",need:36}];
G["flip-dash"]=()=>{
// VIP sectors: seeded, escalating patterns scheduled by the time they reach the player.
// Every required flip is at least MIN_GAP after the previous one; no block passes during a laser.
const L=(en,cn)=>language()==="zh"?cn:en;
const LANE=[410,126],PX=225,ENTRY=1040,SECTOR_LEN=20,MIN_GAP=.42,WARN=.9,FIRE=.45;
const SECTORS=[
 {en:"DRIFT",cn:"漂流",gap:.95},
 {en:"PULSE",cn:"脉冲",gap:.80},
 {en:"LASER GRID",cn:"激光阵",gap:.72},
 {en:"STORM",cn:"风暴",gap:.62},
 {en:"OVERDRIVE",cn:"超载",gap:.55}];
const ROMAN=["","II","III","IV","V","VI","VII","VIII","IX","X"];
const WEIGHTS=[{single:1},{single:45,stay:20,zig:20,risk:15},{single:30,stay:15,zig:20,risk:15,laser:20},
 {single:20,stay:15,zig:25,risk:15,laser:25},{single:15,stay:10,zig:30,risk:15,laser:20,double:10}];
const TUTORIAL=[0,1,0,1];
// VIP progression hooks (vip-meta.js sets window.FDVIP): run modifiers in, game events out. Without it the run is
// the base VIP game.
const hub=()=>window.FDVIP,emit=(name,data)=>hub()?.emit?.(name,data);
let mods={},warnT=WARN,startSec=0;
let rnd,sec,side,py,events,blocks,stars,shields,lasers,pops,cursor,last,k,genSector,chain,shield,invuln,sector,banner,flipAt,fromSide,dead,run,laserHints,dash,dashT;
const sectorOf=t=>Math.floor(t/SECTOR_LEN);
const gapOf=n=>n<SECTORS.length?SECTORS[n].gap:Math.max(MIN_GAP,.55-(n-4)*.03);
const speed=t=>Math.min(1100,340+Math.min(300,t*7)+Math.max(0,t-60)*2.5);
const STEP=4,CHAIN_MAX=16,mult=()=>1+Math.min(4,Math.floor(chain/STEP)),grow=()=>{chain=Math.min(CHAIN_MAX,chain+1);};
function sectorInfo(n){const s=SECTORS[Math.min(n,SECTORS.length-1)],over=n-SECTORS.length+1,tag=over>0?" "+(ROMAN[over]||over+1):"";
 return{...s,name:L(s.en,s.cn)+tag,enName:s.en+tag,cnName:s.cn+tag};}
function push(t,kind,s,extra){events.push({t,kind,side:s,...extra});}
function pick(n){const w=WEIGHTS[Math.min(n,WEIGHTS.length-1)];let r=rnd()*Object.values(w).reduce((a,b)=>a+b,0);
 for(const [key,v] of Object.entries(w)){r-=v;if(r<0)return key;}return "single";}
function laser(s,fire){push(fire-warnT,"laser",s,{fire,end:fire+FIRE});}
function pattern(){
 let n=sectorOf(cursor);
 if(n>genSector){genSector=n;cursor+=1;if(n>=1)push(cursor,"shield",1-last);n=sectorOf(cursor);}
 const g=gapOf(n),z=Math.max(MIN_GAP,g*.62),c=cursor+g,kind=k<TUTORIAL.length?"single":pick(n);k++;
 if(kind==="single"){
  const s=k<=TUTORIAL.length?TUTORIAL[k-1]:(rnd()<.75?1-last:last);
  push(c,"block",s);if(rnd()<(n?.35:.5))push(c,"star",1-s);last=s;cursor=c;
 }else if(kind==="stay"){
  const s=1-last;push(c,"block",s);push(c+z/2,"star",1-s);push(c+z,"block",s);last=s;cursor=c+z;
 }else if(kind==="zig"){
  const s=1-last;push(c,"block",s);push(c+z,"block",1-s);push(c+2*z,"block",s);last=s;cursor=c+2*z;
 }else if(kind==="risk"){
  // Optional risk: the star sits in the danger lane between two blocks.
  const s=1-last,d=Math.max(MIN_GAP,.46);push(c,"block",s);push(c+d,"star",s);push(c+2*d,"block",s);last=s;cursor=c+2*d;
 }else if(kind==="laser"){
  const s=rnd()<.5?0:1,fire=c+.5;laser(s,fire);push(fire+.2,"star",1-s);last=s;cursor=fire+FIRE+.15;
 }else{
  const s=rnd()<.5?0:1,f1=c+.5,f2=f1+FIRE+.45;laser(s,f1);laser(1-s,f2);last=1-s;cursor=f2+FIRE+.15;
 }
}
// Upright board: every pop sits at the player, so a new one replaces the old instead of printing over it.
function pop(text,color="#fff4b8",size=20){const p=typeof portrait!=="undefined"&&portrait;if(p)pops.length=0;pops.push({text,color,size,life:1,x:p?0:PX+40,y:py,top:side===1});}
function useShield(){shield=0;invuln=.6;flash=.8;shake=8;run.shields++;emit("shield-used",{});burst(PX,py,"#8fe3ff",24);pop(L("SHIELD SAVED YOU","护盾抵挡！"),"#bff2ff",22);tone(820);vibrate(25);}
function die(cause){
 const s=sectorInfo(sector);dead={cause};shake=11;flash=1;
 Object.assign(run,{sector:sector+1,seconds:Math.floor(sec-startSec),cause,enName:s.enName,cnName:s.cnName});emit("death",run);
 finish(false,"Reached sector "+(sector+1)+" · "+s.enName+". Chase the next sector!");
}
function hit(cause){if(invuln>0)return false;if(shield){useShield();return false;}die(cause);return true;}
// VIP Dash: close calls, stars and dodged lasers fill a meter (0..1). A full meter buys a 2 s dash: blocks in your
// lane are smashed for points instead of ending the run, lasers pass through you, and every point the run adds in
// those 2 s counts double. Feedback is text plus the shared effects (burst, flash, shake, tone, vibrate).
function gain(n){n*=dashT>0?2:1;add(n);return n;}
function charge(v){if(dashT>0||dash>=1)return;dash=Math.min(1,Math.round((dash+v*(mods.dashRate||1))*1000)/1000);if(dash>=1)pop(L("DASH READY","冲刺就绪"),"#ffe38a",19);}
function dashNow(){if(!running||dashT>0||dash<1)return false;dash=0;dashT=2;run.dashes++;emit("dash",{});burst(PX,py,"#9ff8ff",20);flash=.6;tone(1040);vibrate(30);pop(L("DASH!","冲刺！"),"#9ff8ff",24);return true;}
function smash(o){o.broken=true;run.smashes++;emit("smash",{});const pts=gain(25*mult());burst(PX,LANE[o.side],"#fe7297",18);shake=6;tone(300);vibrate(15);pop(L("SMASH ","撞碎 ")+run.smashes+" · +"+pts,"#ffb6c8",21);}
function switchLane(){fromSide=side;flipAt=sec;side=1-side;window.mwMiniStats.flips++;burst(223,py,"#76eaff",8);shake=4;vibrate(9);tone(side?590:465);}
function status(){const m=mult(),played=Math.floor(sec-startSec);info(L(played+"s  ·  SECTOR "+(sector+1)+"  ·  x"+m+(shield?"  ·  SHIELD":""),
 played+" 秒  ·  第 "+(sector+1)+" 区  ·  倍率 x"+m+(shield?"  ·  护盾":"")));}
window.addEventListener("morrowwish-language-change",()=>{if(!running&&run)status();});
window.__flipDash={get state(){return{sec,sector:sector+1,mult:mult(),chain,shield,speed:speed(sec),side,dead:!!dead,lasers:lasers.length,
 laserView:lasers.map(l=>({side:l.side,fire:sec>=l.fire&&sec<=l.end,warn:sec<l.fire})),banner:!!banner,pops:pops.map(p=>p.text),blocksView:blocks.map(o=>({x:o.x,side:o.side})),invuln:invuln>0,dash,dashing:dashT>0,dashT}},dash:dashNow};
return{init(){
 mods=hub()?.mods?.()||{};warnT=WARN+(mods.laserWarn||0);
 rnd=seeded((mods.seed||seed)+"gravity");sec=0;side=0;py=410;events=[];blocks=[];stars=[];shields=[];lasers=[];pops=[];
 cursor=2.2;last=1;k=0;genSector=0;chain=0;shield=0;invuln=0;sector=0;banner=null;flipAt=-9;fromSide=0;dead=null;laserHints=0;combo=0;dash=0;dashT=0;
 window.mwMiniStats={flips:0,dodges:0,gems:0};run=window.mwFlipRun={sector:1,seconds:0,near:0,lasers:0,shields:0,pickups:0,maxMult:1,dashes:0,smashes:0};
 // Head Start: begin at a checkpoint sector (tutorial skipped).
 startSec=0;
 if(mods.startSector>0){sector=genSector=mods.startSector;sec=startSec=sector*SECTOR_LEN;cursor=sec+2.2;k=TUTORIAL.length;run.sector=sector+1;run.startSector=sector+1;}
 if(mods.startShield)shield=1;
 emit("start",{mods,sector:sector+1});
 status();
},
tick(dt){
 sec+=dt;invuln=Math.max(0,invuln-dt);dashT=Math.max(0,dashT-dt);
 const v=speed(sec);
 // Upright board: the player is drawn at y=750 (as public draws it), i.e. track position 960-750=210, so hits are
 // judged there; landscape keeps PX.
 const HX=typeof portrait!=="undefined"&&portrait?960-750:PX;
 while(cursor<sec+4)pattern();
 const n=sectorOf(sec);
 if(n!==sector){sector=n;run.sector=n+1;emit("sector",{n:n+1});const bonus=gain(50*n);banner={n,life:2.2,bonus};flash=Math.max(flash,.5);burst(480,268,"#ffe38a",30);tone(660);setTimeout(()=>tone(880),120);}
 py+=(LANE[side]-py)*Math.min(1,dt*16);
 for(let i=events.length-1;i>=0;i--){
  const e=events[i];
  if(e.kind==="laser"){if(sec>=e.t){lasers.push({side:e.side,warn:e.t,fire:e.fire,end:e.end,done:false});events.splice(i,1);}continue;}
  if(sec>=e.t-(ENTRY-PX)/v){const o={x:PX+(e.t-sec)*v,side:e.side};(e.kind==="block"?blocks:e.kind==="star"?stars:shields).push(o);events.splice(i,1);}
 }
 for(const o of blocks){
  o.x-=v*dt;
  if(!o.passed&&o.x<HX){
   o.passed=true;
   if(Math.abs(py-LANE[o.side])<78){if(dashT>0){smash(o);continue;}o.broken=true;if(hit("block"))return;continue;}
   window.mwMiniStats.dodges++;gain(5*mult());combo++;if(combo%4===0)winEffect(225,py);
   if(o.side===fromSide&&sec-flipAt<.2){grow();run.near++;emit("close",{});const pts=gain(10*mult());pop(L("CLOSE! +","险过！+")+pts,"#9ff8ff",21);tone(940);charge(.25);}
  }
 }
 for(const s of stars){
  s.x-=v*dt;if(s.got||s.missed)continue;
  if(Math.abs(s.x-HX)<30&&Math.abs(py-LANE[s.side])<50){s.got=true;grow();window.mwMiniStats.gems++;emit("star",{});const pts=gain(20*mult());winEffect(PX,py);pop("+"+pts);charge(.1);}
  else if(s.x<HX-30){s.missed=true;const before=mult();chain=Math.max(0,chain-(mods.steadyChain?STEP/2:STEP));if(mult()<before)pop(L("MULTIPLIER -1","倍率 -1"),"#ffb2c4",17);}
 }
 for(const s of shields){
  s.x-=v*dt;if(s.got)continue;
  if(Math.abs(s.x-HX)<34&&Math.abs(py-LANE[s.side])<55){s.got=true;run.pickups++;emit("pickup",{});burst(PX,py,"#8fe3ff",16);tone(720);
   // Only one shield can be held; a spare one pays out instead.
   if(shield){const pts=gain(25*mult());pop(L("SPARE SHIELD +","备用护盾 +")+pts,"#bff2ff");}else{shield=1;pop(L("SHIELD READY","护盾就绪"),"#bff2ff");}}
 }
 for(const l of lasers){
  if(sec>=l.fire&&sec<=l.end&&Math.abs(py-LANE[l.side])<70){l.soaked=true;if(dashT<=0&&hit("laser"))return;}
  if(!l.done&&sec>l.end){l.done=true;if(l.soaked)continue;run.lasers++;emit("laser",{});const pts=gain(15*mult());pop(L("LASER DODGED +","躲过激光 +")+pts,"#ffd0dc",18);charge(.15);}
 }
 run.maxMult=Math.max(run.maxMult,mult());
 for(const p of pops){p.life-=dt*1.1;}
 if(banner){banner.life-=dt;if(banner.life<=0)banner=null;}
 blocks=blocks.filter(o=>o.x>-60&&!o.broken);stars=stars.filter(s=>s.x>-50&&!s.got);shields=shields.filter(s=>s.x>-50&&!s.got);
 lasers=lasers.filter(l=>sec<l.end+.3);pops=pops.filter(p=>p.life>0);
 if(Math.floor(sec*2)>Math.floor((sec-dt)*2))gain(1);
 status();
},
down(){switchLane();},key(key){if([" ","ArrowUp","ArrowDown"].includes(key))switchLane();},
draw(){
 const P=typeof portrait!=="undefined"&&portrait,SW=P?540:960,SH=P?960:540,info_=sectorInfo(sector),lx=145,rx=395;
 const at=(x,s)=>P?[s?lx:rx,960-x]:[x,LANE[s]];
 // Original art exactly as the public game draws it (public/upgrade.js draw()).
 if(P){const g=c.createLinearGradient(0,0,0,960);g.addColorStop(0,"#352c63");g.addColorStop(1,"#7a5688");c.fillStyle=g;c.fillRect(0,0,540,960);glow(270,482,370,"#c7a9ef23");}
 else{bg("#101137","#202d5b");glow(490,265,320,"#676eff22");}
 if(P){for(const x of [lx,rx]){box(x-57,91,114,794,x===lx?"#d18bb725":"#7bbde425",18,"#cbb7df66");
  for(let i=0;i<15;i++){const y=120+((i*55+sec*155)%755+755)%755;line(x-42,y,x+42,y,"#ffffff1b",2);}}}
 else{box(0,77,960,15,"#79ecff",6);box(0,455,960,15,"#79ecff",6);
  for(let i=0;i<17;i++){const x=(i*88-sec*140%1000+1000)%1000;line(x,97,x+40,97,"#85e9ff35",4);line(x,450,x+40,450,"#85e9ff35",4);}}
 // Lasers: a flashing warning, then a lane-wide beam.
 for(const l of lasers){
  const firing=sec>=l.fire&&sec<=l.end,left=Math.max(0,(l.fire-sec)/warnT),[cx,cy]=at(480,l.side);
  c.save();
  if(firing){c.globalAlpha=.88;if(P){box(cx-46,91,92,794,"#ff4f74",20);box(cx-9,91,18,794,"#fff0f4",9);}else{box(0,cy-40,960,80,"#ff4f74",20);box(0,cy-8,960,16,"#fff0f4",8);}}
  else if(sec<l.fire){c.globalAlpha=.22+.2*Math.abs(Math.sin(sec*14));
   if(P)box(cx-46,91,92,794,"#ff4f74",20);else box(0,cy-40,960,80,"#ff4f74",20);
   c.globalAlpha=1;
   if(P){txt(cx,120,"!",34,"#ffe1e8");box(cx-40,140,80*left,6,"#ffd0dc",3);}
   else{txt(918,cy,"!",36,"#ffe1e8");box(860,cy+30,80*left,6,"#ffd0dc",3);}}
  c.restore();
 }
 for(const o of blocks){const [x,y]=at(o.x,o.side);if(P){if(y<-80||y>1020)continue;glow(x,y,58,"#fb648845");box(x-34,y-32,68,64,"#fe7297",10,"#ffb6c8");txt(x,y,"✦",28,"#4c163d");}
  else{glow(x,y,61,"#fb648850");box(x-27,y-43,54,86,"#fe7297",12,"#ffb6c8");txt(x,y,"✦",24,"#4c163d");}}
 for(const s of stars){const [x,y]=at(s.x,s.side);if(P){glow(x,y,32,"#ffe88a44");circ(x,y,15,"#ffce65");}else{glow(x,y,34,"#ffe88a44");circ(x,y,14,"#ffce65");}txt(x,y,"✧",24,"#fff");}
 for(const s of shields){const [x,y]=at(s.x,s.side);glow(x,y,40,"#8fe3ff55");c.lineWidth=4;c.strokeStyle="#bff2ff";c.beginPath();c.arc(x,y,17,0,TAU);c.stroke();circ(x,y,9,"#8fe3ff");}
 // Player.
 // The public upright course draws the player at y=750 (public/upgrade.js), so the VIP does too.
 const [px,pyS]=P?[lx+(py-126)*(rx-lx)/284,750]:[PX,py];
 if(P){glow(px,pyS,73,"#4ce8fd55");circ(px,pyS,22,"#70fff0");circ(px+8,pyS-5,5,"#142c51");for(let i=0;i<3;i++)circ(px-28-i*15,pyS+(i%2?5:-5),4.5-i,"#65d9ff");}
 else{glow(PX,py,78,"#4ce8fd66");circ(PX,py,22,"#70fff0");circ(PX+7,py-6,5,"#142c51");for(let i=0;i<4;i++)circ(PX-45-i*14,py+(i%2?5:-5),5-i,"#65d9ff");}
 // The held-shield ring (VIP gameplay since #304); it also stays on for the 0.6 s of invulnerability after a
 // shield save, so that window is visible. The player is never faded.
 if(shield||invuln>0){c.lineWidth=3;c.strokeStyle="#bff2ffcc";c.beginPath();c.arc(px,pyS,31,0,TAU);c.stroke();}
 // The public status line (and landscape start hint), exactly as public/upgrade.js draws them.
 // Its streak is the VIP multiplier, so "STREAK xN" always matches the HUD multiplier.
 const streak=mult();
 if(P)txt(270,46,sec<6?"TAP TO SWITCH LANES":streak>3?"STREAK x"+streak:"KEEP MOVING",19,"#f2eaff");
 else{txt(480,36,sec<6?"TAP TO FLIP GRAVITY":streak>3?"STREAK x"+streak:"KEEP MOVING",20,"#e0faff");if(sec<6)txt(480,268,"AVOID PINK BLOCKS",23,"#ffffff88");}
 // Top-lane pops go below the player so they do not run into the rail.
 for(const p of pops){const yy=P?pyS-40-(1-p.life)*40:p.top?LANE[1]+62+(1-p.life)*24:p.y-36-(1-p.life)*40,xx=P?px:p.x+20;c.globalAlpha=Math.min(1,p.life*1.6);txt(xx,yy,p.text,p.size,p.color);c.globalAlpha=1;}
 // HUD (VIP since #304): sector + progress, multiplier + chain pips, shield. It sits clear of the public status
 // line and the ghost label (landscape: under the bottom rail; upright: under the status line).
 const m=mult(),frac=(sec%SECTOR_LEN)/SECTOR_LEN,hx=P?270:480,hy=P?72:496;
 txt(hx,hy,L("SECTOR ","第 ")+(sector+1)+L(" · "," 区 · ")+info_.name,P?18:17,"#f2eaff");
 box(hx-100,hy+16,200,6,"#ffffff26",3);box(hx-100,hy+16,200*frac,6,"#ffe38a",3);
 const mx=P?488:905,my=P?40:36;txt(mx,my,"x"+m,26,m>=5?"#ffe38a":m>1?"#9ff8ff":"#d8d2f0");
 if(m<5)for(let i=0;i<STEP;i++)circ(mx-21+i*14,my+24,4,i<chain%STEP?"#ffe38a":"#ffffff33");
 if(shield){const sx=P?52:780;c.lineWidth=3;c.strokeStyle="#bff2ff";c.beginPath();c.arc(sx,my,11,0,TAU);c.stroke();circ(sx,my,5,"#8fe3ff");}
 // VIP Dash meter, text only, in a free slot clear of the original labels and the HUD (landscape: under the bottom
 // rail, left; upright: under the lanes, above the hint line).
 if(running){const dx=P?270:120,dy=P?900:500,ds=P?16:17;
  if(dashT>0)txt(dx,dy,L("DASH ","冲刺 ")+dashT.toFixed(1)+L("s"," 秒"),ds,"#9ff8ff");
  else if(dash>=1)txt(dx,dy,L("DASH READY","冲刺就绪"),ds,"#ffe38a");
  else txt(dx,dy,L("DASH ","冲刺 ")+Math.floor(dash*100)+"%",ds,"#d8d2f0");}
 // Teaching lines, shown only when a new idea appears.
 const hint=sec<6?(P?L("TAP TO FLIP · AVOID PINK BLOCKS","点击翻转 · 避开粉色方块"):"")
  :sector===1&&sec<SECTOR_LEN+5?L("GRAB STARS TO RAISE YOUR MULTIPLIER","收集星星，提升倍率")
  :lasers.some(l=>sec<l.fire)&&run.lasers<2?L("FLASHING LANE = LASER · SWITCH AWAY","闪烁跑道 = 激光 · 立刻换道")
  :dash>=1&&!dashT&&!run.dashes&&!mods.dashKnown?(P?L("DASH READY · HOLD TO SMASH BLOCKS","冲刺就绪 · 长按撞碎方块"):L("DASH READY · HOLD OR PRESS SHIFT","冲刺就绪 · 长按或按 Shift")):"";
 if(hint&&!(banner&&!P)){if(P)txt(270,925,hint,17,"#ffffffcc");else txt(480,268,hint,22,"#ffffffa8");}
 if(banner){const a=Math.min(1,banner.life*1.5),s=sectorInfo(banner.n),by=P?838:SH/2;c.globalAlpha=a;
  // Portrait: below the player (already-passed track); landscape: between the lanes.
  if(P){box(SW/2-200,by-44,400,92,"#140c2ccc",18,"#ffe38a88");txt(SW/2,by-22,L("SECTOR ","第 ")+(banner.n+1)+L(""," 区")+"  ·  "+L("BONUS +","奖励 +")+banner.bonus,15,"#ffe38a");txt(SW/2,by+14,s.name,30,"#ffffff");}
  else{box(SW/2-190,by-70,380,128,"#140c2ccc",20,"#ffe38a88");
  txt(SW/2,by-34,L("SECTOR ","第 ")+(banner.n+1)+L(""," 区"),20,"#ffe38a");
  txt(SW/2,by+4,s.name,36,"#ffffff");txt(SW/2,by+40,L("BONUS +","奖励 +")+banner.bonus,16,"#cfe9ff");}c.globalAlpha=1;}
}
};};
G["flip-dash-levels"]=()=>{
// True gravity flip over hand-made levels (window.FD_LEVELS, vip-levels.js). The runner falls toward the floor or
// the ceiling; a tap flips gravity. Physics run in fixed 1/60 s steps through a pure step() that
// scripts/check-flip-dash-levels.mjs reuses for its solver, so the solver proves exactly what the game plays.
// Draws only public templates (backdrop, rail, rail dash, pink block, gold star, runner + trail), the #304 laser,
// shield pickup and ring, the classic HUD bar, and text.
const L=(en,cn)=>language()==="zh"?cn:en;
const PX=225,PXP=210,FLOOR=410,CEIL=126,R=22,GRAV=2600,VMAX=950,FLIPK=.35,HIT=16,LHIT=18,STAR_R=42,SHIELD_R=39,
 EDGE=10,VMAX_RUN=620,PH=7.5,BOOST_T=1.2,INVULN=.6,STEP=1/60,BLOCK_W=27,BLOCK_H=43,CLOSE=8,FAR=999,GRACE=.05;
// Feel: a block hurts within HIT=16 of the runner's centre (its body is R=22, so a pass that grazes the body is
// forgiven); a pulsing beam hurts only once it has been on for GRACE s (3 ticks), so a beam that lights up just as
// the runner leaves it is forgiven. LHIT stays 18: the thinnest rail beams (y1 110 / y0 426) must still hit a rail rider.
const hub=()=>window.FDVIP,emit=(name,data)=>hub()?.emit?.(name,data);
// Fallback levels: used only while window.FD_LEVELS is empty, so the mode always has something to play.
const DEMO=[
 {id:"D01",name:{en:"DEMO: FIRST FLIP",cn:"演示：第一次翻转"},speed:320,timeLimit:31.2,length:10400,boss:false,objects:[
  {t:"text",x:760,y:268,en:"TAP TO FLIP GRAVITY",cn:"点击翻转重力"},
  {t:"block",x:1400,y:410},{t:"star",x:1750,y:126},{t:"block",x:2150,y:126},
  {t:"text",x:2500,y:268,en:"FLIP TWICE TO HANG IN THE AIR",cn:"连点两次，悬在空中"},
  {t:"wall",x:3000,from:"floor",n:1},{t:"wall",x:3000,from:"ceil",n:1},{t:"star",x:3000,y:268},
  {t:"text",x:3500,y:268,en:"RIDE THE RAIL TO BOOST",cn:"贴着轨道冲刺加速"},
  {t:"boost",x:3800,w:600},{t:"star",x:4300,y:410},
  {t:"plat",x:5300,y:268,w:420,dy:0,period:0},{t:"block",x:5520,y:410},{t:"block",x:5520,y:126},{t:"star",x:5520,y:238},
  {t:"laser",x:6500,w:30,y0:104,y1:268,on:.9,off:1.1,phase:0},{t:"laser",x:6500,w:30,y0:268,y1:432,on:.9,off:1.1,phase:1},
  {t:"shield",x:7200,y:410},{t:"star",x:7200,y:126},
  {t:"laser",x:7900,w:40,y0:290,y1:432,on:1,off:0,phase:0},
  {t:"laser",x:8600,w:40,y0:104,y1:200,on:1,off:0,phase:0},{t:"laser",x:8600,w:40,y0:336,y1:432,on:1,off:0,phase:0},
  {t:"star",x:9300,y:410}]},
 {id:"D02",name:{en:"DEMO: LASER BOSS",cn:"演示：激光首领"},speed:340,timeLimit:31.6,length:11000,boss:true,objects:[
  {t:"text",x:800,y:268,en:"LASER BOSS AHEAD",cn:"前方激光首领"},
  {t:"block",x:1500,y:126},{t:"star",x:1500,y:410},
  {t:"plat",x:2200,y:268,w:500,dy:60,period:2.4},{t:"block",x:2450,y:410},{t:"star",x:2450,y:126},
  {t:"boost",x:3200,w:500},
  {t:"boss",x:4300,n:6},
  {t:"laser",x:4700,w:40,y0:260,y1:432,on:1,off:0,phase:0},{t:"star",x:4700,y:126},
  {t:"laser",x:5400,w:40,y0:104,y1:276,on:1,off:0,phase:0},
  {t:"laser",x:6100,w:30,y0:104,y1:268,on:.8,off:1,phase:.3},{t:"laser",x:6100,w:30,y0:268,y1:432,on:.8,off:1,phase:1.2},
  {t:"laser",x:6800,w:40,y0:104,y1:200,on:1,off:0,phase:0},{t:"laser",x:6800,w:40,y0:336,y1:432,on:1,off:0,phase:0},
  {t:"star",x:6800,y:268},
  {t:"shield",x:7700,y:126},{t:"block",x:8300,y:410},{t:"star",x:8300,y:126},
  {t:"wall",x:9200,from:"floor",n:1},{t:"wall",x:9200,from:"ceil",n:1},{t:"star",x:9200,y:268}]}];
const levels=()=>{const a=window.FD_LEVELS;return Array.isArray(a)&&a.length?a:DEMO;};
const num=(v,d)=>Number.isFinite(v)?v:d;
const byX=(a,b)=>a.x-b.x;
// The level as collision geometry (world x, landscape y), each kind sorted by x.
function prep(lv){
 const W={lv,speed:Math.max(60,num(lv.speed,320)),length:Math.max(200,num(lv.length,9600)),limit:num(lv.timeLimit,0),
  blocks:[],plats:[],stars:[],shields:[],lasers:[],boosts:[],texts:[],bosses:[],locks:[],beats:[],maxW:{plats:0,lasers:0,boosts:0,locks:0,beats:0}};
 for(const o of Array.isArray(lv.objects)?lv.objects:[]){
  if(!o)continue;const x=num(o.x,0);
  if(o.t==="block")W.blocks.push({x,y:num(o.y,FLOOR)});
  else if(o.t==="wall"){const n=Math.max(1,Math.min(4,Math.floor(num(o.n,1))));for(let i=0;i<n;i++)W.blocks.push({x,y:o.from==="ceil"?CEIL+i*86:FLOOR-i*86});}
  else if(o.t==="plat")W.plats.push({x,y:num(o.y,268),w:Math.max(20,num(o.w,200)),dy:Math.max(0,num(o.dy,0)),period:Math.max(0,num(o.period,0))});
  else if(o.t==="star")W.stars.push({x,y:num(o.y,FLOOR),air:o.air===true});
  else if(o.t==="shield")W.shields.push({x,y:num(o.y,FLOOR)});
  else if(o.t==="laser")W.lasers.push({x,w:Math.max(8,num(o.w,30)),y0:num(o.y0,104),y1:num(o.y1,432),on:Math.max(0,num(o.on,1)),off:Math.max(0,num(o.off,0)),phase:num(o.phase,0)});
  // rail:"floor"|"ceil" makes a boost count only on that rail (the other lane is the star lane); no rail: both.
  else if(o.t==="boost")W.boosts.push({x,w:Math.max(20,num(o.w,400)),rail:o.rail==="floor"?"f":o.rail==="ceil"?"c":""});
  // A text is a coach line (its own row, see draw) unless mark:true: then a label at (x, y) in the lanes, beside a thing.
  else if(o.t==="text")W.texts.push({x,y:num(o.y,268),en:String(o.en||""),cn:String(o.cn||o.en||""),arc:o.arc===true,mark:o.mark===true,coach:o.mark!==true,stop:o.stop===true,from:num(o.from,x-700),lane:o.lane==="floor"?"f":o.lane==="ceil"?"c":""});
  else if(o.t==="boss")W.bosses.push({x,n:Math.max(1,Math.floor(num(o.n,1)))});
  // Gravity lock: taps do nothing while the runner's world x is inside [x, x+w]. Its label is a level text line.
  else if(o.t==="lock"){const w=Math.max(20,num(o.w,400));W.locks.push({x,w});W.texts.push({x,y:268,en:"GRAVITY LOCKED",cn:"重力锁定"},{x:x+w,y:268,en:"FLIPS BACK ON",cn:"可以翻转了"});}
  // Auto-flip beat: inside [x, x+w] gravity flips by itself each time the runner crosses x + k*every*speed (k = 1,
  // 2, ...; base speed, so boosting only reaches the beats sooner). Its label is a level text line.
  else if(o.t==="beat"){const w=Math.max(20,num(o.w,400));W.beats.push({x,w,every:Math.max(.1,num(o.every,1))});W.texts.push({x,y:268,en:"AUTO FLIP",cn:"自动翻转"},{x:x+w,y:268,en:"BEAT ENDS",cn:"节拍结束"});}
 }
 for(const k of ["blocks","plats","stars","shields","lasers","boosts","texts","bosses","locks","beats"])W[k].sort(byX);
 for(const k of ["plats","lasers","boosts","locks","beats"])W.maxW[k]=W[k].reduce((m,o)=>Math.max(m,o.w),0);
 // A boss stretch is the n laser beams at or after its marker (n in the level data counts beams). The meter counts
 // gates: beams at the same x are one gate, passed once the runner is past its widest beam.
 for(const b of W.bosses){const gates=[];
  for(const l of W.lasers.filter(l=>l.x>=b.x).slice(0,b.n)){const o=gates.find(o=>o.x===l.x);if(o)o.end=Math.max(o.end,l.x+l.w);else gates.push({x:l.x,end:l.x+l.w});}
  b.gates=gates;b.n=gates.length||b.n;}
 return W;}
// bh: bosses whose halfway gate is passed (bit per boss); cp: the run was resumed from a checkpoint (no time star);
// clr: this step's smallest clearance to a block or firing laser beside the runner (FAR: none beside it); cmin: the
// smallest clearance of the pass under way.
// flips counts the player's flips only (a tap in a gravity lock is not one); beats counts the auto flips.
function fresh(W){return{t:0,dist:0,y:FLOOR,vy:0,dir:1,g:"f",gp:-1,boostT:0,shield:0,invuln:0,sg:W.stars.map(()=>0),hg:W.shields.map(()=>0),
 got:0,shieldTouched:false,dead:"",cleared:false,flips:0,beats:0,rb:0,ba:-1,bl:0,bd:0,bh:0,cp:0,clr:FAR,cmin:FAR};}
function clone(S){return{...S,sg:S.sg.slice(),hg:S.hg.slice()};}
// First index whose x is at least v (arrays are sorted by x).
function lower(a,v){let lo=0,hi=a.length;while(lo<hi){const m=(lo+hi)>>1;if(a[m].x<v)lo=m+1;else hi=m;}return lo;}
const platY=(p,t)=>p.dy>0&&p.period>0?p.y+p.dy*Math.sin(t*TAU/p.period):p.y;
// Laser cycle: "off" s warning, then "on" s firing; phase shifts it. off=0 (or on=0) is always firing.
function laserPhase(l,t){if(!(l.off>0)||!(l.on>0))return{fire:true,left:0,lit:FAR};const T=l.on+l.off,u=((t+l.phase)%T+T)%T;return u<l.off?{fire:false,left:(l.off-u)/l.off,lit:0}:{fire:true,left:0,lit:u-l.off};}
// A beam that can hurt: firing for at least GRACE s.
const hot=(l,t)=>{const p=laserPhase(l,t);return p.fire&&p.lit>=GRACE-1e-9;};
function rectGap(cx,cy,x0,y0,x1,y1){const dx=Math.max(x0-cx,0,cx-x1),dy=Math.max(y0-cy,0,cy-y1);return Math.hypot(dx,dy);}
// The shield takes one hit per charge (a pickup gives 1; the assist starts with 2, or 3 from the 3rd death in a row).
function hurt(S,cause,ev){if(S.invuln>0)return;if(S.shield){S.shield--;S.invuln=INVULN;if(ev)ev.push("saved");return;}S.dead=cause;if(ev)ev.push("die");}
// The zone of a (sorted by x, widest maxW) that holds world x v, or null.
function zoneAt(a,maxW,v){for(let i=lower(a,v-maxW);i<a.length;i++){const z=a[i];if(z.x>v)break;if(v<=z.x+z.w)return z;}return null;}
// Gravity flip: the same physics for a tap and an auto flip.
function turn(S,ev){S.dir=-S.dir;S.vy*=FLIPK;S.g="";if(ev)ev.push("flip");}
// One fixed step of the whole simulation. ev (optional) collects what happened, for effects and sound.
function step(S,W,dt,flip,ev){
 if(S.dead||S.cleared)return;
 // A tap inside a gravity lock (judged at the runner's world x when the tap is taken) is dropped: no flip, not kept.
 const RX0=PX+S.dist;
 if(flip&&!zoneAt(W.locks,W.maxW.locks,RX0)){turn(S,ev);S.flips++;}
 const t0=S.t,t1=S.t+dt;S.t=t1;S.invuln=Math.max(0,S.invuln-dt);S.boostT=Math.max(0,S.boostT-dt);
 // Human pace (SPEC v2 C2): the board shows 686 px ahead upright (643 px before a hit), so the run never goes past
 // VMAX_RUN = 620 px/s: every obstacle is on screen at least 1.04 s before it can hit, in a boost too.
 S.dist+=Math.min(W.speed*(S.boostT>0?2:1)*(W.lv.step&&!stepOff&&PX+S.dist>=W.lv.step.x?W.lv.step.k:1),Math.max(VMAX_RUN,W.speed))*dt;const RX=PX+S.dist,prevY=S.y;
 // Entering a lock or a beat zone (its start crossed in this step): the "lock" / "beat" event, for the notice.
 for(let i=lower(W.locks,RX0);i<W.locks.length&&W.locks[i].x<=RX;i++)if(W.locks[i].x>RX0&&ev)ev.push("lock");
 for(let i=lower(W.beats,RX0);i<W.beats.length&&W.beats[i].x<=RX;i++)if(W.beats[i].x>RX0&&ev)ev.push("beat");
 // Auto flip: a beat mark x + k*every*speed (k >= 1, inside the zone) crossed in this step flips gravity, before this
 // step's motion, as a tap taken in this step would.
 for(let i=lower(W.beats,RX0-W.maxW.beats);i<W.beats.length;i++){const z=W.beats[i];if(z.x>RX)break;if(RX0>z.x+z.w)continue;
  const p=z.every*W.speed,k0=Math.floor((RX0-z.x)/p),k1=Math.floor((Math.min(RX,z.x+z.w)-z.x)/p);if(k1>=1&&k1>k0){turn(S,ev);S.beats++;}}
 // Standing on a platform: follow it while it is under (or over) the runner, else fall.
 if(S.g==="p"){const p=W.plats[S.gp];
  if(p&&RX>=p.x-EDGE&&RX<=p.x+p.w+EDGE){const c=platY(p,t1);S.y=S.dir>0?c-PH-R:c+PH+R;S.vy=0;}else S.g="";}
 if(S.g==="f"){S.y=FLOOR;S.vy=0;}else if(S.g==="c"){S.y=CEIL;S.vy=0;}
 else if(S.g===""){
  S.vy=Math.max(-VMAX,Math.min(VMAX,S.vy+GRAV*S.dir*dt));S.y+=S.vy*dt;
  for(let i=lower(W.plats,RX-EDGE-W.maxW.plats);i<W.plats.length;i++){const p=W.plats[i];if(p.x-EDGE>RX)break;if(RX>p.x+p.w+EDGE)continue;
   const c0=platY(p,t0),c1=platY(p,t1),top0=c0-PH,top1=c1-PH,bot0=c0+PH,bot1=c1+PH;
   const fromAbove=prevY+R<=top0+1&&S.y+R>top1,fromBelow=prevY-R>=bot0-1&&S.y-R<bot1;
   if(fromAbove||(!fromBelow&&Math.abs(S.y-c1)<R+PH&&S.y<c1)){S.y=top1-R;if(S.vy>0)S.vy=0;if(S.dir>0){S.g="p";S.gp=i;S.vy=0;if(ev)ev.push("land");}}
   else if(fromBelow||Math.abs(S.y-c1)<R+PH){S.y=bot1+R;if(S.vy<0)S.vy=0;if(S.dir<0){S.g="p";S.gp=i;S.vy=0;if(ev)ev.push("land");}}
  }
 }
 if(S.y>=FLOOR){S.y=FLOOR;if(S.vy>0)S.vy=0;if(S.dir>0&&S.g===""){S.g="f";if(ev)ev.push("land");}}
 if(S.y<=CEIL){S.y=CEIL;if(S.vy<0)S.vy=0;if(S.dir<0&&S.g===""){S.g="c";if(ev)ev.push("land");}}
 const y=S.y;
 // Boost: touching the floor or the ceiling over a boost stretch doubles speed for 1.2 s.
 if(S.g==="f"||S.g==="c")for(let i=lower(W.boosts,RX-W.maxW.boosts);i<W.boosts.length;i++){const b=W.boosts[i];if(b.x>RX)break;
  if(RX<=b.x+b.w&&(!b.rail||b.rail===S.g)){if(S.boostT<=0&&ev)ev.push("boost");S.boostT=BOOST_T;if(b.rail)S.rb=1;break;}}
 for(let i=lower(W.stars,RX-STAR_R);i<W.stars.length;i++){const s=W.stars[i];if(s.x>RX+STAR_R)break;
  if(!S.sg[i]&&Math.hypot(RX-s.x,y-s.y)<STAR_R){S.sg[i]=1;S.got++;if(ev)ev.push("star");}}
 for(let i=lower(W.shields,RX-SHIELD_R);i<W.shields.length;i++){const s=W.shields[i];if(s.x>RX+SHIELD_R)break;
  if(!S.hg[i]&&Math.hypot(RX-s.x,y-s.y)<SHIELD_R){S.hg[i]=1;S.shieldTouched=true;S.shield=Math.max(S.shield,1);if(ev)ev.push("shield");}}
 for(let i=lower(W.blocks,RX-BLOCK_W-HIT);i<W.blocks.length;i++){const b=W.blocks[i];if(b.x-BLOCK_W-HIT>RX)break;
  if(rectGap(RX,y,b.x-BLOCK_W,b.y-BLOCK_H,b.x+BLOCK_W,b.y+BLOCK_H)<HIT){hurt(S,"block",ev);if(S.dead)return;}}
 for(let i=lower(W.lasers,RX-LHIT-W.maxW.lasers);i<W.lasers.length;i++){const l=W.lasers[i];if(l.x-LHIT>RX)break;
  if(RX<=l.x+l.w+LHIT&&hot(l,t1)&&rectGap(RX,y,l.x,l.y0,l.x+l.w,l.y1)<LHIT){hurt(S,"laser",ev);if(S.dead){const st=b=>!(b.on>0&&b.off>0);S.steady=!st(l)?0:W.lasers.some(o=>o!==l&&st(o)&&Math.abs(o.x-l.x)<=l.w&&(l.y0<=90?o.y1>=446:o.y0<=90))?2:1;return;}}}
 // Close call: clearance is the gap beyond the hit distance to a block or a firing laser within CLOSE px of the
 // runner's x. Once nothing is beside the runner any more, a pass whose smallest clearance was under CLOSE px (and
 // never an overlap, as through a shield's grace) is a close call: the "close" event.
 let clr=FAR;
 for(let i=lower(W.blocks,RX-BLOCK_W-HIT-CLOSE);i<W.blocks.length;i++){const b=W.blocks[i];if(b.x-BLOCK_W-HIT-CLOSE>RX)break;
  clr=Math.min(clr,rectGap(RX,y,b.x-BLOCK_W,b.y-BLOCK_H,b.x+BLOCK_W,b.y+BLOCK_H)-HIT);}
 for(let i=lower(W.lasers,RX-LHIT-CLOSE-W.maxW.lasers);i<W.lasers.length;i++){const l=W.lasers[i];if(l.x-LHIT-CLOSE>RX)break;
  if(RX<=l.x+l.w+LHIT+CLOSE&&laserPhase(l,t1).fire)clr=Math.min(clr,rectGap(RX,y,l.x,l.y0,l.x+l.w,l.y1)-LHIT);}
 S.clr=clr;
 if(clr<FAR)S.cmin=Math.min(S.cmin,clr);
 else if(S.cmin<FAR){if(S.cmin>=0&&S.cmin<CLOSE&&ev)ev.push("close");S.cmin=FAR;}
 // Boss stretch: it starts at its marker and counts down as the runner passes its gates.
 for(let i=0;i<W.bosses.length;i++){const b=W.bosses[i];if(S.bd&(1<<i)||RX<b.x)continue;
  const left=b.n-b.gates.filter(o=>o.end<RX).length;
  if(S.ba!==i){S.ba=i;S.bl=left;if(ev)ev.push("boss");}else if(left<S.bl){S.bl=left;if(ev)ev.push("gate");}
  // Halfway gate: half of the boss's gates (or more) are behind the runner, once per boss.
  if(left<=b.n/2&&!(S.bh&(1<<i))){S.bh|=1<<i;if(ev)ev.push("half");}
  if(left<=0){S.bd|=1<<i;S.ba=-1;S.bl=0;if(ev)ev.push("boss-clear");}}
 if(S.dist>=W.length){S.cleared=true;if(ev)ev.push("finish");}
}
// Stars of a run: all stars, no shield touched, time limit; earned only by clearing. A run resumed from a checkpoint
// never earns the time star.
// Guided levels (1-2, never daily): stars come from play. The clear earns star 1; all pickups star 2; a run with no
// crash (so no rewind and no auto flip, S.rw) star 3. A rewound run earns star 1 only, so auto-flip help never
// clears the level for the player. Other easy levels: any clear earns all three.
// fd-8 levels (lv.rule, L01-L04, never daily): star 1 the clear, star 2 gold >= rule.gold, star 3 time <= timeLimit
// (no checkpoint). A run the game helped (an auto flip or a crash pass-through, S.af) earns star 1 only.
// Rule J2: on a level with rule.air, star 3 also needs every air:true star (the mid-air one).
const airOk=(S,W)=>{if(!W.lv.rule||!W.lv.rule.air)return true;for(let i=0;i<W.stars.length;i++)if(W.stars[i].air&&!S.sg[i])return false;return true;};
const starsOf=(S,W)=>S.cleared&&W.lv&&!W.lv.daily&&W.lv.rule?(S.af?[1,0,0]:[1,S.got>=W.lv.rule.gold?1:0,!S.cp&&S.t<=W.limit+1e-9&&airOk(S,W)?1:0])
 :S.cleared&&W.lv&&!W.lv.daily&&(Array.isArray(W.lv.guide)||W.lv.safe===true)?(S.rw?[1,0,0]:[1,S.got===W.stars.length?1:0,1])
 :S.cleared&&W.lv&&W.lv.easy?[1,1,1]:S.cleared?[S.got===W.stars.length?1:0,S.shieldTouched?0:1,!S.cp&&S.t<=W.limit+1e-9?1:0]:[0,0,0];
// cpSave: the boss checkpoint of the level last played ({idx, S: a clone of the state just after the halfway gate});
// resumeNext: the next init() of that level starts from it.
let W=null,S=null,idx=0,lastIdx=-1,acc=0,pending=0,ended=false,toast=null,ev=[],cpSave=null,resumeNext=false,closeAt=-9;
// Assist: fails counts deaths in a row on one level (id; daily and checkpoint runs do not count); from the 2nd, the
// next try starts with a 2-hit shield (3-hit from the 3rd death; it does not cost the no-shield star), pulsing beams stay dark 15% longer and
// always-on beams are 40% shorter. A clear resets it; a daily run never gets it.
let fails={id:"",n:0};
// Director 22:31Z (REFERENCES 6): the furthest % a run of each level got this session (bestP[id], 100 once cleared).
// The HUD bar marks it with a tick; a lost run that beats it says NEW BEST on the death line.
let bestP={};
// Plan rev 2 (signed 01:10Z), the fun change: from L03 a lost run restarts by itself after 0.6 s (autoR) with its death
// line on the board; the card shows on a clear and on every 3rd loss in a row (fails.n). tries[id]: this run's try number.
let autoR=null,forceIdx=-1,API=null,tries={},tried=false,deathLab="",idleW=null;
// Plan rev 2 item 5: the "(·)" flip target stays from the guide prompt until the flip lands on that rail (tgtY), or
// 1.2 s after the prompt ends (tgtT), whichever is first; a crash, rewind or new try clears it.
let tgtY=null,tgtT=0;
// midCp: from the 3rd death in a row on a non-boss level, the run stores a checkpoint at half the level (FROM
// CHECKPOINT, as on a boss level; a checkpoint run never earns the time star).
let midCp=false;
// Guided levels (lv.guide: level 1; lv.safe: level 2) cannot be lost. A crash rewinds the run to a moment from which
// one flip gets the runner 0.6 s past the crash, and the game makes that flip for the player ("LIKE THIS!") unless
// they tap first; with no such flip, or from the 3rd crash in a row at one spot (within 40 px), the rewound run passes
// the crash point invulnerable. Level 1 also slows the world
// to 20% with a prompt whenever the runner would crash within 0.2 s and a flip right now would save it (level 2 only
// in the 3 s after a rewind). Any input (or none) clears both levels.
// rewound: this run was rewound at least once; its taps no longer replay from the start, so it never sets the ghost.
let guided=false,guideOn=false,helpN=0,helpUntil=-1,snaps=[],autoK=-1,crashX=-1,crashN=0,rewound=false;
// crash: a guided crash on screen ({t: freeze left, x, y}); crashes: where each one was ({pct, laser, n: wall number, of: walls}),
// for the card; wallXs: the level's wall positions in order (a wall of 2-4 blocks is one wall).
let crash=null,crashes=[],wallXs=[],lastStars=0;
// crashShow: wall seconds the crash flash stays up (the 0.5 s freeze and 1 s of the rewound run), so it is seen.
let crashShow=0,crashY=0,qT=[],qP=null,cH=null,tBack=[],dlg=null,calm=0,hold=false,holdT=0;const narSeen=new Set();
// preR: the rescue worked out at the hit (rewind uses it); hitCost: the hit takes 2 stars (1: the game's flip, 2: a pass-through) when the rewound run will
// pass through or the game's flip comes in the rewind's own step (no time to tap first), so the cap 3 -> 1 is said at
// the hit (director 21:01Z line 2: 「撞了：-2★」). A later game flip is warned with its cost when the run rewinds.
// PA 22:44Z failsafe: the speed step (rule J3) is lifted for the rest of the run after 3 hits past its start (stepHits).
let preR=null,hitCost=0,fkP=0,lostA=false,stepSaid=false,stepOff=false,stepHits=0,offSaid=false;
// The rewind after a crash's 0.5 s freeze: back to the rescue snapshot (see rescue), with the rescue flip queued.
function rewind(){const D=S,r=preR||rescue(D);preR=null;crashN=Math.abs(D.dist-crashX)<40?crashN+1:1;crashX=D.dist;S=clone(r.s);S.rw=1;if(D.af)S.af=1;if(W.lv.rule&&!W.lv.daily){S.pen=(D.pen||0)+1.5;S.t=r.s.t+S.pen-(r.s.pen||0);}untap(PX+S.dist);  // fd-8: a crash costs 1.5 s, the replayed stretch counts again
autoK=r.k;win=null;fork=null;teachWait=false;rewound=true;GH=null;arcD=null;arcT=null;arcJob=null;if(PX+S.dist<arcSeen)arcSeen=-1;
 // The invulnerability and the snapshot pruning use the rescue snapshot's own time (r.s.t), not the shifted S.t (R19-2/3).
 if(r.k<0||crashN>=3){S.af=1;S.invuln=Math.max(S.invuln,D.t-r.s.t+.6);}
 while(snaps.length&&snaps[snaps.length-1].t>r.s.t+1e-9)snaps.pop();
 guideOn=false;helpUntil=S.t+3;if(W.lv.rule&&!W.lv.daily){if(!goldGone())lostG=false;if(!timeGone())lostT=false;if(!airGone())lostA=false;}
 if(W.lv.rule&&!W.lv.daily&&(r.k<0||crashN>=3)){say("PASS-THROUGH: 1 STAR MAX THIS LEVEL","穿过去：这一关最多 1 星",1.8).wn=1;}else if(W.lv.rule&&!W.lv.daily&&!S.af&&r.k>0){say("TAP TO FLIP · OR AUTO FLIP: -2★","点一下 · 翻转 · 不然自动翻转：-2★",1.6).wn=1;}
 else{say("REWOUND · TAP TO FLIP","倒回来了 · 点击翻转",1.6).rw=1;}}
const doomed=(S0,W,n)=>{const T=clone(S0);for(let i=0;i<n;i++){step(T,W,STEP,false,null);if(T.dead)return true;if(T.cleared)return false;}return false;};
const flipSafe=(S0,W,n)=>{const T=clone(S0);for(let i=0;i<n;i++){step(T,W,STEP,i===0,null);if(T.dead)return false;if(T.cleared)return true;}return true;};
// A flip k steps from now is safe for n steps (the prompt keeps a margin: a tap lands a frame or two after it is seen).
const flipSafeIn=(S0,W,k,n)=>{const T=clone(S0);for(let i=0;i<k;i++){step(T,W,STEP,false,null);if(T.dead)return false;if(T.cleared)return true;}return flipSafe(T,W,n);};
// rescue(D): from the newest snapshot at least 0.3 s before the crashed state D (8 at most), the fewest no-tap steps k
// (0-44) before one flip after which no tap clears or passes 0.6 s beyond D: {s,k}; none: {s: the oldest tried, k:-1}.
const rescue=D=>{const goal=D.t+.6;let last=null,n=0;
 for(let j=snaps.length-1;j>=0&&n<8;j--){const s0=snaps[j];if(s0.t>D.t-.3)continue;last=s0;n++;
  for(let k=0;k<45;k++){const T=clone(s0);let ok=true;
   for(let i=0;i<k;i++){step(T,W,STEP,false,null);if(T.dead){ok=false;break;}}
   if(!ok)break;
   step(T,W,STEP,true,null);
   while(!T.dead&&!T.cleared&&T.t<goal)step(T,W,STEP,false,null);
   if(!T.dead)return{s:s0,k};}}
 return{s:last||snaps[0]||fresh(W),k:-1};};
// Path hints (a level text with arc:true; no shipped level has one since bar A, the fixture tests keep it): when the runner comes within 420 px of such
// a line, the run looks for two taps (the first 0.4-2 s ahead, the second 0.07-0.73 s after it, mid-air) that pick up every
// star in the 400 px after the line with no crash, and shows that path once as rail dashes (every 50 px) until the
// runner passes those stars. The search tries two first-tap times per frame (arcJob); a tap before the path's first
// tap point, or a rewind, drops it (a rewind re-arms the line).
let arcD=null,arcEnd=0,arcX1=0,arcSeen=-1,arcJob=null;
// arcT: the planned path's two tap points [[x,y],[x,y]], labelled on the board (TAP, then TAP AGAIN / 到中间再点) so
// the hint says where, and so when, the second tap goes (director, flip-dash-5 RETURN item 4).
let arcT=null;
// mkFrom..mkTo: from where a fork's side marks first drew to the pair's far x; the coach line stays off there (review 35).
let mkFrom=-1,mkTo=-1;
// L01 (the guide level): ownN/ownX count the player's own taps and where the last one was (the NOW cue needs one at
// the path's first tap point); nowN/nowX: the NOW cue at the path's second tap point (when to tap again). Zero taps
// still clears L01 at 1 star (playbook B2, director ruling 15:42Z; the levels check keeps it).
// win: the mid-air second tap window after the player's own first tap in L01, {a,b} world x of its first and last
// working tap (tapWin). The NOW cue shows from that first tap until b; the first time (until one success or two misses)
// the world runs at 30% meanwhile.
let ownN=0,ownX=-1,nowN=0,nowX=-1,l2=null,l2st=[],win=null,teachN=0,teachOK=false,teachRep=null,teachWait=false,nowT=null,nowOn=false,fork=null,forkTap=[],lostG=false,lostT=false;const forkDone=new Set();
// The forks (railed boosts, 1-based in order) this run passed taking neither side: its rail not touched (forkTap)
// and none of the gold on the other lane just after it taken (director 19:01Z item 3: the side taken, not a tap).
const missedForks=()=>{const m=[];let j=0;for(const b of W.boosts){if(!b.rail)continue;const lane=b.rail==="f"?CEIL:FLOOR;let gold=false;
  for(let i=0;i<W.stars.length;i++){const q=W.stars[i];if(q.x>=b.x-10&&q.x<=b.x+b.w+250&&Math.abs(q.y-lane)<60&&S.sg[i])gold=true;}if(!forkTap[j]&&!gold)m.push(j+1);j++;}return m;};  // fork: the teaching fork now on (lv.teach)  // l2: where the TAP AGAIN label was last drawn [x,y,half width]; l2st: open stars on screen then  // ownX: where the last own tap was (the NOW cue needs it at the first tap point)
const tapWin=S0=>{const base=clone(S0);for(let i=0;i<120;i++)step(base,W,STEP,false,null);let a=-1,b=-1,ya=0;
 for(let k=1;k<90;k++){const T=clone(S0);let dead=false;for(let i=0;i<k;i++){step(T,W,STEP,false,null);if(T.dead){dead=true;break;}}if(dead)break;
  const x=PX+T.dist,y0=T.y;step(T,W,STEP,true,null);for(let i=k;i<120;i++)step(T,W,STEP,false,null);
  const gain=!T.dead&&T.sg.some((v,j)=>v&&!base.sg[j]);if(gain){if(a<0){a=x;ya=y0;}b=x;}else if(a>=0)break;}
 return a<0?null:{a,b,ya};};
const arcStart=(S0,tx)=>{const want=[];for(let i=0;i<W.stars.length;i++){const o=W.stars[i];if(o.x>=tx&&o.x<=tx+400&&!S0.sg[i])want.push(i);}
 return want.length?{A:clone(S0),pre:[],k1:0,want,end:W.stars[want[want.length-1]].x+60,x0:PX+S0.dist}:null;};
// The second tap must come mid-air (the runner off both walls), so the hint teaches the double tap, not a wall ride.
// arcRun(J,n): n more first-tap times; the path found ({d,end,x1}), null while searching, false when there is none.
const arcRun=(J,n)=>{for(let m=0;m<n;m++){if(J.k1>=120)return false;
  if(J.k1>=24)for(let k2=4;k2<48;k2+=4){const T=clone(J.A),pts=J.pre.slice();let ok=true;
   let p2=null;for(let i=0;!T.cleared&&PX+T.dist<=J.end;i++){if(i===k2&&T.g!==""){ok=false;break;}if(i===k2)p2=[PX+T.dist,T.y];step(T,W,STEP,i===0||i===k2,null);if(T.dead){ok=false;break;}pts.push([PX+T.dist,T.y]);
    for(const j of J.want)if(!T.sg[j]&&PX+T.dist>W.stars[j].x+40){ok=false;break;}if(!ok)break;}
   if(ok&&J.want.every(j=>T.sg[j])){const d=[];let nx=Math.ceil((J.x0+40)/50)*50;
    for(const q of pts)if(q[0]>=nx){d.push([nx,q[1]]);nx+=50;}
    return{d,end:J.end,x1:PX+J.A.dist,t:[[PX+J.A.dist,J.A.y],p2]};}}
  for(let i=0;i<2;i++){step(J.A,W,STEP,false,null);if(J.A.dead||J.A.cleared)return false;J.pre.push([PX+J.A.dist,J.A.y]);}
  J.k1+=2;}
 return null;};
// bgT: real run time (slow-mo and rewinds do not hold it back); the backdrop dashes run on it.
let bgT=0;
// Best-run ghost of a level: the step numbers of the taps of its fastest clear, kept in FDVIP.profile().levels.ghost
// ({L01:{k:[steps],t:time}}, at most GHOST_TAPS taps). A run replays them through its own copy of the pure sim, one
// step() per run step (GH), and shows it with the public ghost.js look. No saved clear yet: no ghost.
const GHOST_TAPS=400;
let taps=[],steps=0,GH=null,gBest=null,gi=0,gSeen=null,gOk=false;
function ghostStore(make){const p=hub()?.profile?.();if(!p||Object(p)!==p)return null;
 if(!p.levels||Object(p.levels)!==p.levels){if(!make)return null;p.levels={};}
 const g=p.levels.ghost;if(g&&Object(g)===g&&!Array.isArray(g))return g;if(!make)return null;return p.levels.ghost={};}
// A saved ghost counts only while its taps still clear this level in its saved time (a changed level drops it);
// checked once per saved object.
function ghostFor(){const g=W.lv.daily?null:ghostStore(false),v=g&&W.lv.id?g[W.lv.id]:null;
 if(!v||Object(v)!==v||!Array.isArray(v.k)||!Number.isFinite(v.t)||v.k.length>GHOST_TAPS)return null;
 if(v!==gSeen){gSeen=v;const T=fresh(W),last=Math.ceil(v.t/STEP)+2;let j=0;
  for(let n=0;n<=last&&!T.dead&&!T.cleared;n++){const f=v.k[j]===n;if(f)j++;step(T,W,STEP,f,null);}
  gOk=T.cleared&&j===v.k.length&&Math.abs(T.t-v.t)<2e-3;}
 return gOk?v:null;}
// FDVIP.skin() gives a scheme from FDGRAVITY_SKINS (or its id); anything else is the default.
function skin(){const s=hub()?.skin?.(),id=s&&s.id||s;
 return FDGRAVITY_SKINS.find(k=>k.id===id)||s&&FDGRAVITY_SKINS.find(k=>k.body===s.body&&k.eye===s.eye)||FDGRAVITY_SKINS[0];}
const nameOf=()=>W?L(W.lv.name?.en||W.lv.id||"LEVEL",W.lv.name?.cn||W.lv.name?.en||W.lv.id||"关卡"):"";
const stars3=a=>{let n=0,s="";for(const v of a)if(v)n++;for(let i=0;i<a.length;i++)s+=i<n?"★":"☆";return s;};  // fill from the left (2 = ★★☆)
// One rounded level time for every surface (canvas HUD, status line, result card, level-end, the card's meta line):
// tenths, rounded up, so a time shown within the limit is always one that earned the time star, and over it never is.
const tText=t=>(Math.ceil(t*10-1e-6)/10).toFixed(1);
// Director 19:01Z item 4: on fd-8 levels the status line under the board explains the stake in words (DOM, so ✓ fits):
// 金星 3 (目标 4) · 比目标慢 0.4 秒. The board HUD keeps the short form (比目标慢 0.4 秒, director 21:01Z line 5).
function status(){if(!S)return;
 // Bar B (jxianhua 21:38 PST): the status line under the board names the level only. The live gold, pace and time
 // are on the board HUD (not stacked top and bottom), and the star-3 rule is on the level card.
 info(L("LEVEL "+(idx+1)+" · "+nameOf(),"第 "+(idx+1)+" 关 · "+nameOf()));}
window.addEventListener("morrowwish-language-change",()=>{if(!running&&S&&window.__fdModeName?.()==="levels")status();});
// A notice (1.4 s unless life says otherwise); then: an optional notice shown when this one ends.
// Human pace (SPEC-human-pace A3): a line that hides on its own stays at least its reading time in either language,
// zh max(2.5 s, 1 s + chars/6), en max(2.5 s, 1 s + words/3). Prompts (life >= 9: the guided tap, fork, NOW, AGAIN)
// stay until their tap or window. A newer line never cuts one before its time: it waits in one slot (the newest wins,
// dropped after 1.5 s so nothing stale shows); a prompt that comes up puts the line aside and it resumes after.
// A line's time only runs while it is on screen (not under the crash line, the dialogue or a guided hold).
function readT(t){const q=String(t||""),cj=[...q].filter(ch=>ch.charCodeAt(0)>=12288).length;
 return cj?Math.max(2.5,1+q.replace(/\s/g,"").length/6):Math.max(2.5,1+(q.match(/\S*[A-Za-z0-9]\S*/g)||[]).length/3);}
const lineT=(en,cn,life)=>Math.max(life||1.4,readT(en)+.1,readT(cn)+.1);
// say(..., then): then = the line now up means "cut in": the new line shows at once and the cut line comes back after
// it with its time left (it is put aside, not re-read); any other then is the line to follow it.
function say(en,cn,life,then,wait){const pr=(life||0)>=9,nt={en,cn,life:pr?life:lineT(en,cn,life),then:then&&then!==toast?then:null,pr};
 // Human pace (C1/A3, the 01:45Z scorer): a line on screen, or a coach line (cH) still short of its reading time,
 // is never cut by a newer line: the newer one waits (qT, in order; a guide prompt that holds the run, wait, in qP)
 // and then shows for its own full time. Only a timing prompt (NOW, GET READY, a fork) still cuts in; the cut line
 // is put aside and comes back after it.
 const busy=toast&&toast.life>1e-6,cOn=cHon();
 // A new prompt replaces a prompt on screen (as before). A line that used to cut in (then = the line up) waits at the
 // front instead.
 if(!pr&&(busy||cOn)||pr&&wait&&(busy&&!toast.pr||cOn)){if(pr)qP=nt;else{if(then&&then===toast)qT.unshift({t:nt,age:0});else qT.push({t:nt,age:0});if(qT.length>3)qT.pop();}return nt;}
 if(busy&&!toast.pr){tBack.push(toast);if(tBack.length>2)tBack.shift();}
 toast=nt;return nt;}
// The crash line (beside the runner): its words, and its time (A3: at least its reading time in either language).
const cHon=()=>!!cH&&(cH.sh||0)<lineT(cH.en,cH.cn);
function crashLab(Lf){const lz=crashes.length&&crashes[crashes.length-1].laser;return deathLab?deathLab:W.lv.rule&&!W.lv.daily?(hitCost?(hitCost===1?Lf("HIT: -2★ · AUTO FLIP","撞了：-2★ · 自动翻转"):Lf("HIT: -2★ · PASS-THROUGH","撞了：-2★ · 穿过去")):lz?Lf("LASER HIT · REWIND · +1.5s","被激光打中 · 倒带 · +1.5 秒"):Lf("HIT A BLOCK · REWIND · +1.5s","撞到方块 · 倒带 · +1.5 秒")):Lf("CRASH · REWIND","撞到了！倒带");}
function crashT(){return Math.max(1.5,readT(crashLab((e,c)=>e)),readT(crashLab((e,c)=>c)));}
// One tick of the line: its time runs only while shown; the next of its chain, then a waiting line, then a put-aside one.
// tToast: a held prompt and its rule warning (wn) stay while the guided hold waits for the tap (C1); the auto flip
// that ends the hold replaces the warning with its cap line at once.
// A waiting line ages only while the line in front counts down, and is dropped after 3 s of that (nothing stale shows).
// Any line stays up beside the crash line (2 texts, A6; it is never hidden early).
function tToast(dt){const fz=!!toast&&hold&&(toast.pr||toast.hw);
 // A waiting line ages while it waits (behind a line or a coach line) and is dropped after 3 s of that, so nothing
 // stale shows (a BOOST after its boost); a rule line (wn) always waits and shows.
 for(const q of qT)q.age+=dt;qT=qT.filter(q=>q.t.wn||q.age<=3);
 if(toast&&!fz){toast.life-=dt;
  while(toast&&toast.life<=1e-6){const n=toast.then;toast=n?(n.pr?n:{...n,life:lineT(n.en,n.cn,n.life)}):null;}}
 // Next, once nothing on screen (and no coach line) is short of its time: the waiting guide prompt, then the waiting
 // lines in order, then a put-aside one that still has 0.3 s or more.
 if(!(toast&&toast.life>1e-6)&&!cHon()){if(qP){toast=qP;qP=null;}else if(qT.length)toast=qT.shift().t;else{while(tBack.length&&!(toast&&toast.life>=.3))toast=tBack.pop();if(toast&&toast.life<.3)toast=null;}}}
// R20-2: a lost-star line never cuts into a cue the player needs now (fork prompt, AGAIN, NOW, the rewind's cost
// warning): it is queued after it. goldGone: the gold goal can no longer be met from this state. untap: fork rails
// at or after x are no longer touched (the run went back before them, R20-5).
// R22: no queue. The lost check runs every tick and says its line in the first tick with no cue up (fk/tw/wn/NOW,
// the cost notices, an earlier lost line: lq) and no crash on screen, so a line is never stale or dropped.
// Where a no-tap run from S0 dies within n steps: its cause and the runner's x at the hit (null if it lives).
const doomAt=(S0,W,n)=>{const T=clone(S0);for(let i=0;i<n;i++){step(T,W,STEP,false,null);if(T.dead)return{cause:T.dead,x:PX+T.dist};if(T.cleared)return null;}return null;};
// "No side is open, go through the middle", proved by the sim (review 42, not by the block layout): the no-tap run dies
// on a block at x d; the same runner set on the other rail (no shield) dies within BLOCK_W+HIT+R of d too; and one flip within 30
// steps carries it alive past d+120 while it is off both rails as it crosses d.
// One flip within 30 steps (the doomed() horizon), not only now: in a boost the prompt comes early and the pass-through
// flip is a little later, so the line names the way ("mid-flip"), not the moment.
const midWay=(S0,W)=>{const d=doomAt(S0,W,30);if(!d||d.cause!=="block")return false;const sp=BLOCK_W+HIT+R,e=d.x+sp;
 const O=clone(S0),up=O.g?O.g==="f":O.dir>0;O.g=up?"c":"f";O.y=up?CEIL:FLOOR;O.dir=up?-1:1;O.vy=0;O.shield=0;
 while(!O.dead&&!O.cleared&&PX+O.dist<=e)step(O,W,STEP,false,null);if(!O.dead||PX+O.dist<d.x-sp)return false;
 for(let k=0;k<=30;k++){const T=clone(S0);let ok=true,mid=false;for(let i=0;i<k;i++)step(T,W,STEP,false,null);if(T.dead)break;
  step(T,W,STEP,true,null);while(!T.dead&&!T.cleared&&PX+T.dist<=d.x+120){const x0=PX+T.dist;step(T,W,STEP,false,null);if(x0<d.x&&PX+T.dist>=d.x)mid=T.g==="";}
  if(T.dead)ok=false;if(ok&&mid)return true;}
 return false;};
const cueUp=()=>!!(toast&&toast.life>1e-6&&(toast.fk||toast.tw||toast.wn||toast.lq||toast.gd||toast===nowT));
const airGone=()=>{if(!W.lv.rule||!W.lv.rule.air)return false;const RX=PX+S.dist;for(let i=0;i<W.stars.length;i++)if(W.stars[i].air&&!S.sg[i]&&W.stars[i].x<RX-STAR_R)return true;return false;};
const timeGone=()=>S.t+Math.max(0,W.length-S.dist)/(2*W.speed)>W.limit+1e-9;
function goldGone(){const RXh=PX+S.dist;let left=0;for(let i=0;i<W.stars.length;i++)if(!S.sg[i]&&W.stars[i].x>RXh-STAR_R)left++;return S.got<W.lv.rule.gold&&S.got+left<W.lv.rule.gold;}
function untap(x){let j=0;for(const b of W.boosts){if(!b.rail)continue;if(forkTap[j]>x)forkTap[j]=0;j++;}}
// Boss taunts by level id: [id, at the boss's start, at half health (its halfway gate)], each [en, zh].
const TAUNTS=[["L05",["THE WARDEN SHUTS EVERY GATE","守门者：一道门都别想过"],["HALF MY GATES ARE GONE?!","守门者：门已经倒了一半？！"]],
 ["L10",["TWO EYES · ONE IS ALWAYS ON YOU","双子眼：总有一只眼盯着你"],["YOU CAN'T DODGE BOTH","双子眼：两只眼你躲不全"]],
 ["L15",["THE CORE SETS THE BEAT","核心：节拍由我来定"],["KEEP UP OR FALL","核心：跟不上就掉下去"]]];
const tauntOf=()=>TAUNTS.find(a=>a[0]===W.lv.id)||null;
// Effects: the shared burst / winEffect / flash / shake, tone and vibrate, as the classic VIP game uses them.
function effects(list){const HXe=typeof portrait!=="undefined"&&portrait?PXP:PX,y=S.y;
 for(const e of list){
  if(e==="flip"){burst(223,y,"#76eaff",8);shake=4;vibrate(9);tone(S.dir<0?590:465);}
  // Landing: a small puff and a light shake. Death: a burst, flash and shake at the runner (the card follows).
  else if(e==="land"){burst(HXe,y,"#76eaff",5);shake=Math.max(shake,2);}
  // A guided crash is heard too (tone 230, the classic death pitch); strangers missed a silent one. With studio audio
  // this is a soft note (review R15-1, open: the studio fail sound needs a reviewed sandbox key).
  else if(e==="die"){burst(HXe,y,"#f67f97",20);flash=Math.max(flash,.7);shake=10;vibrate(40);if(guided)tone(230,"crash_hit");}  // studio slot crash_hit (louder than a flip note); plain tone 230 without studio audio
  else if(e==="star"){combo=S.got%3;winEffect(HXe,y);if(W.lv.story&&W.lv.story.letter&&!W.lv.story.letter.late&&!W.lv.daily&&!S.lt)S.lq=1;}
  else if(e==="shield"){burst(HXe,y,"#8fe3ff",16);tone(720);say(W.lv.easy?"SHIELD READY":"SHIELD READY · STAR 2 LOST",W.lv.easy?"护盾就绪":"护盾就绪 · 失去第 2 颗星");}
  else if(e==="saved"){flash=.8;shake=8;burst(HXe,y,"#8fe3ff",24);tone(820);vibrate(25);say("SHIELD SAVED YOU","护盾抵挡！");}
  // Boost: a "BOOST!" flash on the touch (its line held 2 s) (a burst at the runner and a light screen flash), so a player sees the rail did it.
  else if(e==="boost"){flash=Math.max(flash,.6);burst(HXe,y,"#8fe3ff",24);tone(1040);vibrate(12);say("BOOST! x2 SPEED","加速！速度 x2",2);}
  else if(e==="boss"){flash=Math.max(flash,.5);tone(660);const tn=tauntOf();if(tn)say(tn[1][0],tn[1][1],2.2);else say("LASER BOSS","激光首领");}
  else if(e==="gate")tone(880);
  // Rule zones: one notice on entering (a notice it cuts into comes back after it).
  else if(e==="lock"){tone(330);say("LOCKED · NO FLIPS","锁定 · 不能翻转",1.4,toast);}
  else if(e==="beat"){tone(1180);say("THE BEAT FLIPS YOU · COUNTER IT","节拍会翻转你 · 跟上它",2,toast);}
  // Close call (from step()): a short tone and notice, at most once per 2 s of run time; a notice it cuts into (a
  // taunt, CHECKPOINT) comes back after it with the time it had left.
  else if(e==="close"){if(S.t-closeAt>=2){closeAt=S.t;tone(940);say("CLOSE!","好险！",.8,toast);}}
  // Boss levels: the halfway gate stores the checkpoint a death card can resume from (the time star is lost there).
  // Half health: CHECKPOINT first, then the boss's half-health taunt.
  else if(e==="half"&&W.lv.boss){cpSave={idx,S:clone(S)};const tn=tauntOf();say("CHECKPOINT","检查点",1.1,tn?{en:tn[2][0],cn:tn[2][1],life:2}:null);}
  else if(e==="boss-clear"){burst(480,268,"#ffe38a",30);flash=Math.max(flash,.5);tone(990);say("BOSS CLEARED","首领击破！");}
  // A crash shakes and flashes here; its sound plays from finish() (the result card code above): studio audio's
  // game-over notes through run_end, or tone(230) without studio audio, the same calls as a CLASSIC death.
  else if(e==="die"){shake=11;flash=1;}
 }}
function end(){if(ended)return;ended=true;crashShow=0;const tShow=+tText(S.t),stars=starsOf(S,W),all=levels(),next=S.cleared&&idx+1<all.length,pct=Math.min(100,Math.floor(S.dist/W.length*100));
 // A daily run keeps "Nice work!" (its card counts the daily star, not level stars): lastStars 2.
 lastStars=W.lv.daily?2:stars.reduce((a,b)=>a+(b?1:0),0);
 // A daily (x1.1 speed) or checkpoint run never sets the ghost. A clear faster than the saved ghost (at least one step, its time being kept to 0.1 ms) or the first clear becomes
 // the level's ghost.
 let ghostNew=false;
 if(S.cleared&&!rewound&&!S.cp&&!S.assist&&!W.lv.daily&&W.lv.id&&taps.length<=GHOST_TAPS&&(!gBest||S.t<gBest.t-.005)){const g=ghostStore(true);
  if(g){g[W.lv.id]={k:taps.slice(),t:Math.round(S.t*10000)/10000};ghostNew=true;hub()?.save?.();}}
 const ghostBest=ghostNew?tShow:gBest?+tText(gBest.t):null;
 const pb=bestP[W.lv.id]||0,newBest=!S.cleared&&!W.lv.daily&&pb>0&&pct>pb;if(!W.lv.daily&&W.lv.id)bestP[W.lv.id]=S.cleared?100:Math.max(pb,pct);
 // R36-3: a try the game restarted by itself that ends with no tap at all was never played: it is not a try (its count is
 // undone) and not a loss in a row (fails, so the assist does not start a real attempt early). Its card still shows.
 const idleEnd=!!idleW&&!S.cleared;if(idleEnd){const tid=W.lv.id||"#"+idx;if(tried&&tries[tid]>0)tries[tid]--;}
 if(!S.cp&&!W.lv.daily&&!idleEnd){if(S.cleared)fails={id:"",n:0};else fails=fails.id===W.lv.id?{id:fails.id,n:fails.n+1}:{id:W.lv.id,n:1};}
 emit("level-end",{index:idx,id:W.lv.id,cleared:S.cleared,starsGot:S.got,starsTotal:W.stars.length,shieldTouched:S.shieldTouched,helped:!!S.af,missed:missedForks(),time:tShow,stars,ghostNew,ghostBest,
   railBoost:!!S.rb,fork:W.boosts.some(b=>b.rail),checkpoint:!!S.cp,assist:!!S.assist,rewound,air:airOk(S,W),newBest,cause:S.cleared?"":S.dead==="laser"?(S.steady===2?"beams":S.steady?"beam":"laser"):"block",crashes:crashes.slice(),canResume:!S.cleared&&!!cpSave&&cpSave.idx===idx});
 if(S.cleared){combo=0;if(!W.lv.daily)tries[W.lv.id||"#"+idx]=0;winEffect(480,268);burst(480,268,"#ffe38a",30);
  finish(true,L("Level "+(idx+1)+" cleared · "+stars3(stars),"第 "+(idx+1)+" 关通过 · "+stars3(stars)),next);}
 else{const dLine=(S.dead==="laser"?L("Hit a laser at "+pct+"%","在 "+pct+"% 处撞上激光"):L("Hit a block at "+pct+"%","在 "+pct+"% 处撞上方块"))+(newBest?L(" · NEW BEST"," · 新纪录"):"");
  // Auto-restart (not on guided or daily levels, which have their own ends): every 3rd loss in a row shows the card.
  if(!guided&&!W.lv.daily&&!S.cp&&!idleW&&fails.id===W.lv.id&&fails.n%3!==0){{const hT=Math.max(AUTO_T,readT(dLine));autoR={t:hT,age:0};deathLab=dLine;crashShow=hT;}crashY=S.y;toast=null;}
  else finish(false,dLine,false);}}
const AUTO_T=.6;
// The auto-restart: the same level again (from its checkpoint when it holds one), as RETRY would start it.
// A try the game restarted by itself (no tap in the 0.6 s) that ends in a loss with still no tap shows the card at once
// (no 2nd self-restart). PA 19:05Z ruling A: there is no idle timer (the 5 s no-tap card fired while a careful player
// was still alive, director 05:16Z H2); the card comes only after a death, so never while a tap can still save the run.
function restartNow(byTap){if(!autoR)return;const k=idx,lab=deathLab;autoR=null;forceIdx=k;if(cpSave&&cpSave.idx===k)resumeNext=true;API.init(1);idleW=byTap?null:{lab};}
// timeText(t): the level time as every surface shows it (default: the current run's time).
window.__flipDashLevels={timeText:t=>tText(t==null?S?S.t:0:t),get lastStars(){return lastStars;},get state(){if(!S)return null;const RX=PX+S.dist,view=[];
  for(const k of ["blocks","plats","stars","shields","lasers","boosts","texts"])for(let i=0;i<W[k].length;i++){const o=W[k][i],w=o.w||0;
   if(o.x+w<RX-PX-120||o.x>RX+1100)continue;const v={t:k==="blocks"?"block":k.slice(0,-1),x:o.x,sx:o.x-RX+PX,y:o.y};
   if(k==="plats"){v.w=o.w;v.y=platY(o,S.t);}else if(k==="lasers"){Object.assign(v,{w:o.w,y0:o.y0,y1:o.y1},laserPhase(o,S.t));}
   else if(k==="boosts")v.w=o.w;else if(k==="stars")v.got=!!S.sg[i];else if(k==="shields")v.got=!!S.hg[i];else if(k==="texts")v.text=L(o.en,o.cn);view.push(v);}
  return{index:idx,id:W.lv.id,t:S.t,x:RX,y:S.y,vy:S.vy,dir:S.dir,dead:!!S.dead,cause:S.dead,cleared:S.cleared,dlg:!!dlg,hold:!!hold,stars:{got:S.got,total:W.stars.length},
   shieldTouched:S.shieldTouched,shield:S.shield,invuln:S.invuln,ghost:GH&&!GH.cleared&&!GH.dead?{x:PX+GH.dist,y:GH.y}:null,boss:S.ba>=0?{left:S.bl,total:W.bosses[S.ba].n}:null,speed:W.speed*(S.boostT>0?2:1)*(W.lv.step&&!stepOff&&PX+S.dist>=W.lv.step.x?W.lv.step.k:1),boost:S.boostT,again:nowN,nowOn,win:win?[Math.round(win.a),Math.round(win.b)]:null,slow:!!(win&&teachN<3&&!teachOK),l2,l2st,plan:arcT&&arcT[1]?[Math.round(arcT[0][0]),Math.round(arcT[1][0])]:null,
   ground:S.g,flips:S.flips,guideOn,crashN:crashes.length,length:W.length,timeLimit:W.limit,fromCheckpoint:!!S.cp,clearance:S.clr<FAR?S.clr:null,objectsView:view};},
 skins:FDGRAVITY_SKINS,levels,demo:DEMO,
 // Boss checkpoint: hasCheckpoint() says whether the level last played holds one; resumeCheckpoint() makes the next
 // start of that level (window.start(), the result card's FROM CHECKPOINT) begin from it. Both false without one.
 // Tests: resetAssist() clears the death count, so a scripted search of many tries plays unassisted.
 resetAssist(){fails={id:"",n:0};},
 hasCheckpoint:()=>!!cpSave&&cpSave.idx===lastIdx,resumeCheckpoint(){if(running||!cpSave||cpSave.idx!==lastIdx)return false;resumeNext=true;return true;},
 // The pure simulation, for the solver and tests (scripts/check-flip-dash-levels.mjs).
 sim:{prep,fresh,clone,step,starsOf,laserPhase,platY,STEP,PX,PXP,FLOOR,CEIL,R,GRAV,VMAX,FLIPK,HIT,LHIT,STAR_R,SHIELD_R,BOOST_T,BLOCK_W,BLOCK_H,PH,CLOSE}};
// A tap: the story dialogue takes it first (closed only 0.5 s after it shows, A2), then the 0.6 s calm after it (A5),
// then the death line (a restart only 0.5 s after it shows), then the run.
function tapIn(){if(dlg){if(dlg.age>=.5){narSeen.add(W.lv.id||"#"+idx);dlg=null;calm=.6;}return;}if(calm>0)return;
 if(autoR){if((autoR.age||0)>=.5)restartNow(true);return;}idleW=null;flipNow();}
function flipNow(){if(running&&S&&!ended)pending=Math.min(2,pending+1);}
return API={init(l){
 const all=levels(),want=Math.max(0,Math.floor(num(hub()?.levelStart?.(),0)));
 // NEXT LEVEL (l>1) plays the one after the last; a new start (l=1) plays FDVIP.levelStart() (the level UI sets it
 // to the pick, the level to RETRY, or the level being restarted).
 idx=forceIdx>=0?forceIdx:l>1&&lastIdx>=0?lastIdx+1:want;forceIdx=-1;autoR=null;deathLab="";tgtY=null;idleW=null;
 idx=Math.max(0,Math.min(all.length-1,idx));lastIdx=idx;tried=false;
 W=prep(all[idx]);S=fresh(W);forkTap=[];lostG=false;lostT=false;nowOn=false;fork=null;teachRep=null;teachWait=false;acc=0;pending=0;ended=false;toast=null;qT=[];qP=null;cH=null;tBack=[];combo=0;closeAt=-9;guided=!all[idx].daily&&(Array.isArray(all[idx].guide)||all[idx].safe===true);guideOn=false;helpN=0;helpUntil=-1;snaps=[];autoK=-1;crashX=-1;crashN=0;rewound=false;crash=null;crashes=[];crashShow=0;preR=null;hitCost=0;lostA=false;stepSaid=false;stepOff=false;stepHits=0;offSaid=false;wallXs=[];for(const b of W.blocks)if(wallXs[wallXs.length-1]!==b.x)wallXs.push(b.x);arcD=null;arcT=null;ownN=0;ownX=-1;nowN=0;nowX=-1;win=null;teachN=0;teachOK=false;fork=null;arcSeen=-1;arcJob=null;bgT=0;
 taps=[];steps=0;gi=0;gBest=null;GH=null;
 midCp=!all[idx].boss&&!all[idx].daily&&fails.id===all[idx].id&&fails.n>=3;
 // FROM CHECKPOINT: the stored state again, marked as a checkpoint run. Any other start keeps the checkpoint until
 // that run's first step (a level shown behind a card is not a run), so the card's button still works meanwhile.
 // The assist (see fails) changes this try's beams; a checkpoint try keeps it, its shield refilled to the assist's.
 const assist=!all[idx].daily&&fails.id===all[idx].id&&fails.n>=2;let slow=0;
 if(assist){
  // Each always-on gate pair (one beam on each rail at the same x) opens one half, alternating top and bottom,
  // so a late flip still gets through on the open side. Removing beams only makes the unassisted route easier.
  const open=[];for(const b of W.lasers)if(!(b.off>0&&b.on>0)&&b.y0<=90){const m=W.lasers.find(o=>o!==b&&!(o.off>0&&o.on>0)&&o.x===b.x&&o.y1>=446);if(m)open.push(open.length%2?m:b);}
  W.lasers=W.lasers.filter(b=>!open.includes(b));
  for(const b of W.lasers)if(b.off>0&&b.on>0){b.off*=1.15;slow=1;}
  // Always-on beams (rail gates) are 40% shorter, kept centred, so a late or early flip has more room,
  // and thinner toward their rail (84-110 / 426-452, still hitting a rail rider), so the gap between them is wider.
  else{const w=Math.min(b.w,Math.max(20,b.w*.6));b.x+=(b.w-w)/2;b.w=w;if(b.y0<=90)b.y1=Math.min(b.y1,b.y0+26);else if(b.y1>=446)b.y0=Math.max(b.y0,b.y1-26);}
  W.lasers.sort(byX);W.maxW.lasers=W.lasers.reduce((m,o)=>Math.max(m,o.w),0);}
 if(resumeNext&&cpSave&&cpSave.idx===idx){S=clone(cpSave.S);S.cp=1;
  if(assist){S.shield=Math.max(S.shield,Math.min(3,fails.n));S.assist=1;}say("CHECKPOINT","检查点");}
 // No ghost on a checkpoint run (it would start out of step).
 else if(assist){S.shield=Math.min(3,fails.n);S.assist=1;
  if(slow)say("ASSIST · SHIELD x"+S.shield+" · GATES HALF OPEN · SLOWER BEAMS","辅助 · 护盾 x"+S.shield+" · 光门半开 · 光束变慢",2.4);else say("ASSIST · SHIELD x"+S.shield+" · GATES HALF OPEN","辅助 · 护盾 x"+S.shield+" · 光门半开",2.4);}
 else{gBest=ghostFor();GH=gBest?fresh(W):null;
  if(gBest)say("RACE YOUR BEST GHOST · "+tText(gBest.t)+"s","挑战最佳纪录残影 · "+tText(gBest.t)+" 秒");}
 // Level 1 opens with which way things move (the runner holds its place; blocks slide at it).
 if(guided&&Array.isArray(all[idx].guide)&&!S.cp)say("TAP ANYWHERE · BLOCKS SLIDE AT YOU","点任意位置 · 方块朝你滑来",2.6,toast);
 resumeNext=false;dlg=null;calm=0;hold=false;holdT=0;
 // window.__fdStorySeen: logic checks that are not about the story set it to play levels without the dialogue.
 {const sy=all[idx].story;if(sy&&sy.nar&&!all[idx].daily&&!S.cp&&!window.__fdStorySeen&&!narSeen.has(all[idx].id||"#"+idx))dlg={en:sy.nar.en,cn:sy.nar.cn,age:0};}
 status();
},
tick(dt){
 if(autoR){crashShow=Math.max(0,crashShow-dt);autoR.age=(autoR.age||0)+dt;autoR.t-=dt;if(autoR.t<=1e-6)restartNow();return;}
 if(!S||ended)return;const dt0=dt;
 // Story dialogue up: the whole run waits (nothing moves, no clock); then 0.6 s of calm before the run goes on (A4/A5).
 if(dlg){dlg.age+=dt;pending=0;return;}if(calm>0){calm=Math.max(0,calm-dt);pending=0;return;}
 crashShow=Math.max(0,crashShow-dt);
 // A try counts from its first tick (a level shown behind a card is not a try); a clear resets the count.
 if(!tried&&!W.lv.daily){tried=true;const tid=W.lv.id||"#"+idx;tries[tid]=(tries[tid]||0)+1;}
 // A guided crash: the crashed frame holds for 0.5 s of wall time (taps ignored), with the flash at the spot, then rewinds.
 if(crash){crash.t-=dt;pending=0;if(crash.t>0){tToast(dt);status();return;}crash=null;rewind();}
 bgT+=dt;
 // The guide prompt shows up to 30 steps (0.5 s) before a crash, at the first step a flip is safe, so a player who taps
 // on it clears; at 12 steps it came at the last safe step, and a tap a step late crashed. A flip counts as safe for
 // 24 steps (0.4 s), so two walls close together (the L01 run-out) get a prompt each.
 if(guided){
  // Scorer A flip-dash-10 item 2 (H2, en #033-034): the prompt goes the moment a tap would no longer save the runner, so
  // it is never up while tapping cannot avoid the hit (the rewind and the auto flip follow, as before).
  if(guideOn){if(pending>0||!flipSafeIn(S,W,3,24)){if(pending===0)tgtY=null;guideOn=false;hold=false;if(toast&&toast.gd)toast=null;if(qP&&qP.gd)qP=null;}}
  else if(pending===0&&autoK<0&&(Array.isArray(W.lv.guide)||S.t<helpUntil)&&doomed(S,W,30)&&flipSafeIn(S,W,3,24)){
   const g=W.lv.guide,m=g&&g.length?g[Math.min(helpN,g.length-1)]:null;helpN++;guideOn=true;
   // Scorer A item 3: where the block it would hit has a partner on the other rail the generic line does not help: it names
   // the way through (review 39/42: only when midWay proves it on the sim).
   const b2=midWay(S,W);say(m?m.en:b2?"BOTH SIDES BLOCKED: GO THROUGH THE MIDDLE MID-FLIP":"TAP TO FLIP",m?m.cn:b2?"两边都有：翻转途中从中间穿过":"点一下 · 翻转",9,null,true).gd=1;if(Array.isArray(W.lv.guide)){tgtY=S.g==="f"?CEIL:FLOOR;tgtT=0;}}
  // Slow to 20% in the last 12 steps a tap still saves (it was the last 12 steps before the crash, when a tap no longer
  // could): a prompt alone never changes the pace of a player who taps in time.
  if(guideOn&&!flipSafeIn(S,W,15,24))dt*=.2;
  // Director 19:01Z item 1 (A3): the teaching try runs at 30% from the first tap until one in-window tap succeeds.
  if((win||teachWait)&&teachN<3&&!teachOK)dt*=.3;}
 // fd-8 teaching forks: slow to 30% with the prompt from lead px (default 300) before the fork until the player taps or it passes.
 if(S&&!ended&&!crash&&Array.isArray(W.lv.teach)&&!W.lv.daily){const RXf=PX+S.dist;
  // Director 18:35Z: a fork prompts on each try until one tap in it (either side); passed untapped it is marked
  // (key+"m0", "m1"), and the 3rd untapped try ends it, so the zero-tap star-1 path is not nagged forever.
  if(fork&&(pending>0||RXf>fork.x+fork.w)){const k=W.lv.id+fork.x;let n=0;while(forkDone.has(k+"m"+n))n++;forkDone.add(pending>0||n>=2?k:k+"m"+n);fork=null;fkP=0;if(toast&&toast.fk)toast=null;}
  if(!fork)for(const q of W.lv.teach)if(!forkDone.has(W.lv.id+q.x)&&RXf>=q.x-num(q.lead,300)&&RXf<=q.x+q.w){fork=q;fkP=1;break;}
  // R23-1: a cost notice (1.8 s) is read for at least 0.8 s before the fork prompt takes the row.
  if(fork&&fkP&&!(toast&&toast.wn&&toast.life>1)){say(fork.en,fork.cn,30).fk=1;fkP=0;}
  if(fork)dt*=.3;}
 acc+=dt;
 if(cpSave&&!S.cp&&S.t===0)cpSave=null;
 // Human pace (A3): a guided prompt is not withdrawn for a slow tap any more: at the last step a tap still saves,
 // the run holds (nothing moves) until the tap. hold: the run is held there.
 // A player who never taps is not stuck: after 4 s of hold (the prompt was up all along) the game flips for them once.
 if(hold){const h0=holdT,up=toast&&toast.life>1e-6;if(up?toast.pr||toast.hw:!cHon())holdT+=dt0;
  // Rule level, before its first auto flip: 0.4 s into the hold the cost is said (as the rewind does, H3); it has had
  // its reading time (3.4 s en, 3.8 s zh) when the flip comes at 4.3 s; it stays while the hold waits (C1).
  // The warning takes the held prompt's place (its words say TAP TO FLIP too).
  if(W.lv.rule&&!W.lv.daily&&!S.af&&h0<.4&&holdT>=.4){if(toast&&toast.pr)toast=null;{const w=say("TAP TO FLIP · OR AUTO FLIP: -2★","点一下 · 翻转 · 不然自动翻转：-2★",1.6);w.wn=1;w.hw=1;}}
  if(holdT>=4.3&&pending===0){holdT=0;hold=false;pending=1;
  // On a rule level (L01) it is the same auto flip as after a rewind: it caps the level at 1 star, and says so.
  if(W.lv.rule&&!W.lv.daily){S.af=1;if(toast&&toast.wn)toast=null;say("AUTO FLIP: 1 STAR MAX THIS LEVEL","自动翻转：这一关最多 1 星",1.8).wn=1;}else say("AUTO FLIP · LIKE THIS!","自动翻转 · 像这样！",1);}}else holdT=0;
 while(acc>=STEP-1e-9&&!ended){if(guided&&guideOn&&pending===0){const T=clone(S);step(T,W,STEP,false,null);if(T.dead||!flipSafeIn(T,W,3,24)&&doomAt(T,W,90)){hold=true;acc=0;break;}}hold=false;acc-=STEP;let f=pending>0;const o1=f;if(f){ownN++;ownX=PX+S.dist;if(teachWait){teachWait=false;if(toast&&toast.tw)toast=null;}}
  // fd-8: which railed fork boosts this run touched (forkTap); missedForks() adds the gold side.
  {let j=0;const RXk=PX+S.dist;for(const b of W.boosts){if(!b.rail)continue;if(RXk>=b.x&&RXk<=b.x+b.w&&S.g===b.rail&&!forkTap[j])forkTap[j]=RXk;j++;}}
  // After a rewind: the rescue flip, k steps on, unless the player taps first.
  if(autoK>=0){if(f&&!(autoK===0&&hitCost===1))autoK=-1;else if(autoK===0){f=true;autoK=-1;guideOn=false;S.af=1;S.invuln=Math.max(S.invuln,1.5);if(W.lv.rule&&!W.lv.daily){if(toast&&toast.wn)toast=null;say("AUTO FLIP: 1 STAR MAX THIS LEVEL","自动翻转：这一关最多 1 星",1.8).wn=1;}else say("AUTO FLIP · LIKE THIS!","自动翻转 · 像这样！",1);}else autoK--;}
  if(f){if(pending>0)pending--;taps.push(steps);if(arcD&&PX+S.dist<arcX1-40||arcJob){arcD=null;arcT=null;arcJob=null;arcSeen=-1;}}ev.length=0;
  // L01 mid-air tap: an own tap inside the window is a success; outside it a miss. An own first tap at the path's first
  // tap point opens a new window.
  // Director 19:01Z item 1: while teaching, a second tap before the window is not used (no flip); the cue says so and
  // GET READY stays. A late tap, or none, replays the step (teachRep) until one in-window tap succeeds, at most 3 misses.
  if(o1&&win&&!teachOK&&teachN<3&&PX+S.dist<win.a-1){f=false;if(toast&&toast.pr)toast=null;say("TOO EARLY · WAIT FOR NOW","太早 · 等「就是现在」",.9);nowT=null;win.inW=false;}
  const hadWin=!!win;if(o1&&f&&win){if(PX+S.dist>=win.a-1&&PX+S.dist<=win.b+1)teachOK=true;else{teachN++;if(teachN<3)teachRep={t:win.t0,x:win.x0};}win=null;if(toast===nowT)toast=null;nowOn=false;}
  step(S,W,STEP,f,ev);
  if(o1&&!win&&!hadWin&&Array.isArray(W.lv.guide)&&arcT&&arcT[1]&&PX+S.dist>=arcX1-40&&PX+S.dist<arcT[1][0]){win=tapWin(S);if(win){win.t0=S.t;win.x0=PX+S.dist;}}
  // The ghost takes the same step, tapping where its saved run tapped.
  if(GH){const g=gi<gBest.k.length&&gBest.k[gi]===steps;if(g)gi++;step(GH,W,STEP,g,null);}
  steps++;effects(ev);
  // Guided: a snapshot every 10 steps (the last 30 kept; those after a rewind's point are dropped); a crash rewinds.
  if(guided){if(steps%10===0&&!S.dead){snaps.push(clone(S));if(snaps.length>30)snaps.shift();}
   // The crash stays on screen for 0.5 s (see tick), then rewinds; the card later says where it was.
   if(S.dead){const RXd=PX+S.dist;let n=0;if(S.dead!=="laser")for(let i=0;i<wallXs.length;i++)if(!n||Math.abs(wallXs[i]-RXd)<Math.abs(wallXs[n-1]-RXd))n=i+1;
    if(W.lv.step&&!stepOff&&RXd>=W.lv.step.x&&++stepHits>=3)stepOff=true;
    crashes.push({pct:Math.min(99,Math.floor(S.dist/W.length*100)),laser:S.dead==="laser",n,of:wallXs.length});
    preR=rescue(S);{const pt=preR.k<0||(Math.abs(S.dist-crashX)<40?crashN+1:1)>=3;hitCost=W.lv.rule&&!W.lv.daily&&!S.af&&(pt||preR.k===0)?(pt?2:1):0;}
    crash={t:.5,x:RXd,y:S.y};tgtY=null;crashShow=crashT();crashY=S.y;acc=0;pending=0;guideOn=false;hold=false;tBack=[];if(toast&&toast.pr)toast=null;break;}}
  if(midCp&&!S.cp&&!S.dead&&!S.cleared&&!(cpSave&&cpSave.idx===idx)&&S.dist>=W.length*.5){cpSave={idx,S:clone(S)};say("CHECKPOINT","检查点",1.1);}
  if(S.dead||S.cleared)end();}
 // A notice that ends hands over to the one it cut into; one with no time left is skipped, never drawn at alpha 0.
 // Path hint: plan one when the runner comes near an arc line; drop it once the runner is past its stars.
 if(S&&!ended&&!crash){const RXn=PX+S.dist;if(arcD&&RXn>arcEnd){arcD=null;arcT=null;}
  // The NOW toast is re-shown if another toast ended it; only the NOW toast itself is cleared at the window end.
  // Director 17:12Z: GET READY from the first tap, NOW only inside the window [a, b], gone once the ball is past.
  if(win){if(RXn>win.b+1){if(!teachOK){teachN++;if(teachN<3)teachRep={t:win.t0,x:win.x0};}win=null;if(toast===nowT)toast=null;nowOn=false;}
   else{const inW=RXn>=win.a-1;if(inW!==win.inW||!toast){if(inW&&!win.inW)nowN++;win.inW=inW;
    if(inW)say("NOW · TAP AGAIN!","就是现在 · 再点！",30);else nowT=say("GET READY","准备",30);}nowOn=!!win.inW&&toast===nowT;}}
  else nowOn=false;
  if(guided&&!arcD&&!arcJob)for(const o of W.texts)if(o.arc&&o.x>arcSeen&&RXn>=o.x-420&&RXn<o.x){arcSeen=o.x;arcJob=arcStart(S,o.x);break;}
  // Two first-tap times a frame (4 steps): at 30 fps the runner takes 2 steps a frame, so the search stays ahead of it.
  // The job's path starts from where the runner was; it is shown only while its first tap is still ahead.
  if(arcJob){const r=arcRun(arcJob,2);if(r!==null)arcJob=null;if(r&&r.x1>RXn+10){arcD=r.d;arcEnd=r.end;arcX1=r.x1;arcT=r.t;}}}
 // The replay point: the last snapshot 0.5 s or more before the first tap, but past any earlier teaching fork's zone.
 if(teachRep!==null&&S&&!ended&&!crash){let ya=0,r=null;if(Array.isArray(W.lv.teach))for(const q of W.lv.teach)if(q.x+q.w<teachRep.x)ya=Math.max(ya,q.x+q.w+20);
  for(const q of snaps)if(q.t<=teachRep.t-.5&&PX+q.dist>=ya)r=q;
  if(r){const af=S.af,pen=S.pen||0;S=clone(r);if(af)S.af=1;S.t+=pen-(r.pen||0);S.pen=pen;untap(PX+S.dist);if(W.lv.rule&&!W.lv.daily){if(!goldGone())lostG=false;if(!timeGone())lostT=false;if(!airGone())lostA=false;}  // R20-1: the cap and the penalties stay
   while(snaps.length&&snaps[snaps.length-1].t>r.t+1e-9)snaps.pop();rewound=true;GH=null;arcD=null;arcT=null;arcJob=null;arcSeen=-1;fork=null;
   say("AGAIN · TAP, THEN TAP AGAIN AT NOW","再来一次 · 点一下，等「就是现在」再点",30).tw=1;teachWait=true;}teachRep=null;}
 // H1 (playbook C6): the gold or time star announces itself the moment it can no longer be earned this run.
 if(S&&!ended&&!crash&&W.lv.rule&&!W.lv.daily&&!S.af){
  if(!lostG&&!cueUp()&&goldGone()){lostG=true;say("GOLD STAR LOST · NOT ENOUGH GOLD LEFT","金星那颗星没了 · 前面的金星不够了",2.2).lq=1;}
  if(!lostT&&!cueUp()&&timeGone()){lostT=true;say("TIME STAR LOST · TOO FAR BEHIND","用时那颗星没了 · 追不上了",2.2).lq=1;}
  if(!lostA&&!cueUp()&&airGone()){lostA=true;say("MID-AIR GOLD MISSED · NO ★3 THIS RUN","空中金星没接到 · 这次没有三星",2.2).lq=1;}}
 // Rule J3: a level's speed step says itself once a run, where it starts; its notices wait for a cue or the rewind line (round 25).
 if(tgtY!==null&&!guideOn){tgtT+=dt;if(Math.abs(S.y-tgtY)<=6||tgtT>1.2)tgtY=null;}
 const spQ=!cueUp()&&!(toast&&toast.life>1e-6&&toast.rw);
 // A quiet step (L02, bar A: the speed-up is said on the L01 card instead) changes the speed with no toast.
 if(S&&!ended&&!crash&&spQ&&W.lv.step&&!W.lv.step.quiet&&!stepSaid&&!stepOff&&PX+S.dist>=W.lv.step.x){stepSaid=true;say("SPEED +15%","加速 15%",1.8).wn=1;}
 if(S&&!ended&&!crash&&spQ&&stepOff&&!offSaid&&!(W.lv.step&&W.lv.step.quiet)){offSaid=true;say("SPEED BACK TO NORMAL · 3 HITS","恢复原速 · 撞了 3 次",1.8).wn=1;}
 // Story chapter 1: the level's letter line, once a try, after its first gold star, as soon as no other line is up.
 // Scorer A item 1: it waits until the narrator's 5 s are over (both use the name row upright, see draw).
 // Human pace (A1/A4): the story letter is no longer said during the run; the cleared card shows it (vip-levels-ui).
 tToast(dt0);  // real time: a line is read in real seconds, slow-mo or not
 status();
},
down(){tapIn();},key(k){if([" ","ArrowUp","ArrowDown"].includes(k))tapIn();},
draw(){
 if(!S)return;
 const P=typeof portrait!=="undefined"&&portrait,sec=S.t,bgS=guided?bgT:S.t,lx=145,rx=395,RX=PX+S.dist,HX=P?PXP:PX,sk=skin();
 // Screen position of a world point: sideways (x, y); upright the lateral height maps to X, the track to Y.
 const sxOf=x=>x-RX+HX,mapX=y=>lx+(y-126)*(rx-lx)/284;
 const at=(x,y)=>P?[mapX(y),960-sxOf(x)]:[sxOf(x),y];
 const on=(x,w=0)=>{const s=sxOf(x);return s+w>-90&&s<1050;};
 // Scrolling labels (teaching lines, BOOST, FINISH) stop before they reach the runner: sideways once their left edge
 // (width estimated as the art check does) is within 60 px of the runner x, upright once they are within 120 px of the
 // runner row (Y 750). Upright, no object piece is drawn above the lane frames' top (Y 91, the stars/time row) or below
 // their bottom (Y 885, the level name, bar and boss rows); a long beam or platform is shortened there instead (a clip
 // would change the canvas state). Labels are drawn after the pieces, so a platform never hides one.
 const TOP=91,BOT=885,NEAR=750-120,labels=[],textW=(lab,z)=>[...lab].reduce((n,ch)=>n+(ch.charCodeAt(0)>=12288?1:.6),0)*z,
  ahead=(x,lab,z)=>x-textW(lab,z)/2>PX+60;
 // Backdrop exactly as public/upgrade.js draws it.
 if(P){const g=c.createLinearGradient(0,0,0,960);g.addColorStop(0,"#352c63");g.addColorStop(1,"#7a5688");c.fillStyle=g;c.fillRect(0,0,540,960);glow(270,482,370,"#c7a9ef23");
  // Upright LEVELS field (A8 image, when loaded) over the public gradient and glow; the public lane frames and dashes stay on top.
  const fa=hub()?.fieldArt?.();if(fa)c.drawImage(fa,0,0,540,960);}
 else{bg("#101137","#202d5b");glow(490,265,320,"#676eff22");}
 if(P){for(const x of [lx,rx]){box(x-57,91,114,794,x===lx?"#d18bb725":"#7bbde425",18,"#cbb7df66");
  for(let i=0;i<15;i++){const y=120+((i*55+bgS*155)%755+755)%755;line(x-42,y,x+42,y,"#ffffff1b",2);}}}
 else{box(0,77,960,15,"#79ecff",6);box(0,455,960,15,"#79ecff",6);
  for(let i=0;i<17;i++){const x=(i*88-bgS*140%1000+1000)%1000;line(x,97,x+40,97,"#85e9ff35",4);line(x,450,x+40,450,"#85e9ff35",4);}}
 // Upright: the public rail template along the ceiling and the floor (the sideways rails at y 77 and 455, mapped to X
 // like the runner), the full height of the lane frames, so the board reads as one track between two rails the runner
 // lands on. The public backdrop itself, lane frames included, stays as it is (a lane-free one is in PROMPTS.md).
 if(P)for(const y of [77,455])box(mapX(y),91,15,794,"#79ecff",6);
 // Boost stretches: the public rail dashes, set close together over the stretch, with a text label.
 // Every level draws the boost rail dashes six times over, 45 px apart (5 px gaps), so the stretch reads as one bright
 // rail (stranger en, flip-dash-4: "I couldn't tell where the rail was"; three times over, 60 px apart, was too faint).
 for(const b of W.boosts){if(!on(b.x,b.w))continue;
  for(let k=0;k<6;k++)for(let x=b.x;x<b.x+b.w-20;x+=45){if(P){const [X1,Y]=at(x,97),[X2]=at(x,450);if(Y-40>=TOP&&Y<=BOT){if(b.rail!=="f")line(X1,Y,X1,Y-40,"#85e9ff35",4);if(b.rail!=="c")line(X2,Y,X2,Y-40,"#85e9ff35",4);}}
   else{const s=sxOf(x);if(b.rail!=="f")line(s,97,s+40,97,"#85e9ff35",4);if(b.rail!=="c")line(s,450,s+40,450,"#85e9ff35",4);}}
  // The BOOST label sits on the boosted rail itself, every 120 px along the stretch (it was one label mid-lane, and a
  // stranger could not tell which rail it meant).
  const lab=L("BOOST","加速");for(let x=b.x+40;x<b.x+b.w-20;x+=120)for(const ry of b.rail==="f"?[430]:b.rail==="c"?[118]:[118,430]){
   const [bx,by]=at(x,ry);if(P?by>130&&by<NEAR:ahead(bx,lab,16))labels.push([bx,by,lab,16,0,0,"b"]);}}
 // Path hint (see arcStart): the public rail dash, drawn twice over so it reads on the board, along the planned path.
 // The path's two tap points, labelled like any lane label (cleared before the runner reaches them).
 // The teaching try: a dot where the ball will be when the window opens (the mid-column point to tap at).
 if(win&&teachN<3&&!teachOK){const [gx,gy]=at(win.a,win.ya);labels.push([gx,gy,"(·)",24,"#e0faff"]);}
 // The flip taught on a highlighted target (PA shared bar, director 22:15Z (c)): while level 1's guide prompt is up,
 // the same dot sits on the other lane just ahead of the runner, where the flip takes it.
 if(tgtY!==null&&Array.isArray(W.lv.guide)&&!crash){const [tx,ty]=at(PX+S.dist+150,tgtY);/* 150 px ahead: upright y 600, inside NEAR (630) */if(P?ty>130&&ty<NEAR:true)labels.push([tx,ty,"(·)",24,"#e0faff",1]);}
 // The boost seen while it bites (director 22:15Z (e)): public rail dashes streak across the board while boosted.
 if(S.boostT>0)for(let k=0;k<6;k++){const u=((bgT*1600+k*167)%1040+1040)%1040-40,v=150+k*50;
  if(P){const X=mapX(v),Y=960-u;if(Y-40>=TOP&&Y<=BOT)line(X,Y,X,Y-40,"#85e9ff35",4);}else line(u,v,u+40,v,"#85e9ff35",4);}
 // The planned path's TAP / TAP AGAIN words are not drawn on the field (director 19:01Z item 6, scorer E: they read
 // as places to tap); the path dashes and the teaching dot stay, and the words are in the one hint row.
 // Bar A: no shipped level has a path hint (arc text) any more, so its dashes are not drawn (original-art coverage).
 // Platforms: a public rail segment (moving ones bob up and down).
 for(const p of W.plats){if(!on(p.x,p.w))continue;const yc=platY(p,sec);
  if(P){const [X,Y]=at(p.x,yc),Yt=Math.max(TOP,Y-p.w),Ye=Math.min(BOT,Y);if(Ye>Yt)box(X-PH,Yt,15,Ye-Yt,"#79ecff",6);}else box(sxOf(p.x),yc-PH,p.w,15,"#79ecff",6);}
 // Laser gates: the #304 beam (warning pulse, then firing), across the gate's heights.
 for(const l of W.lasers){if(!on(l.x,l.w))continue;const ph=laserPhase(l,sec),s=sxOf(l.x);
  const [X0,Y0]=at(l.x,l.y0),[X1]=at(l.x,l.y1),Yb=Math.max(TOP,Y0-l.w),mid=(l.y0+l.y1)/2,[MX]=at(l.x,mid),MY=Y0-l.w/2,Ye=Math.min(BOT,Y0);
  // Upright, the warning "!" + countdown bar and the firing core sit at the beam's middle, kept inside the part of the
  // beam that is drawn (Y 91-885), so a wide gate still shows its countdown while the runner is inside it.
  if(P&&Ye<=Yb)continue;
  c.save();
  if(ph.fire){c.globalAlpha=.88;if(P){box(X0,Yb,X1-X0,Ye-Yb,"#ff4f74",20);const MC=Math.max(Yb+9,Math.min(Ye-9,MY));if(Ye-Yb>=18)box(X0,MC-9,X1-X0,18,"#fff0f4",9);}else{box(s,l.y0,l.w,l.y1-l.y0,"#ff4f74",20);box(s+l.w/2-8,l.y0,16,l.y1-l.y0,"#fff0f4",8);}}
  else{c.globalAlpha=.22+.2*Math.abs(Math.sin(sec*14));
   if(P)box(X0,Yb,X1-X0,Ye-Yb,"#ff4f74",20);else box(s,l.y0,l.w,l.y1-l.y0,"#ff4f74",20);
   c.globalAlpha=1;
   if(P){const MW=Math.max(Yb+17,Math.min(Ye-28,MY));if(Ye-Yb>=45){txt(MX,MW,"!",34,"#ffe1e8");box(MX-40,MW+22,80*ph.left,6,"#ffd0dc",3);}}
   else{txt(s+l.w/2,mid,"!",36,"#ffe1e8");box(s+l.w/2-40,mid+30,80*ph.left,6,"#ffd0dc",3);}}
  c.restore();}
 for(const o of W.blocks){if(!on(o.x))continue;const [x,y]=at(o.x,o.y);if(P&&(y-58<TOP||y+58>BOT))continue;if(P){glow(x,y,58,"#fb648845");box(x-34,y-32,68,64,"#fe7297",10,"#ffb6c8");txt(x,y,"✦",28,"#4c163d");}
  else{glow(x,y,61,"#fb648850");box(x-27,y-43,54,86,"#fe7297",12,"#ffb6c8");txt(x,y,"✦",24,"#4c163d");}}
 for(let i=0;i<W.stars.length;i++){const s=W.stars[i];if(S.sg[i]||!on(s.x))continue;const [x,y]=at(s.x,s.y);if(P&&(y-32<TOP||y+32>BOT))continue;if(P){glow(x,y,32,"#ffe88a44");circ(x,y,15,"#ffce65");}else{glow(x,y,34,"#ffe88a44");circ(x,y,14,"#ffce65");}txt(x,y,"✧",24,"#fff");}
 for(let i=0;i<W.shields.length;i++){const s=W.shields[i];if(S.hg[i]||!on(s.x))continue;const [x,y]=at(s.x,s.y);if(P&&(y-40<TOP||y+40>BOT))continue;glow(x,y,40,"#8fe3ff55");c.lineWidth=4;c.strokeStyle="#bff2ff";c.beginPath();c.arc(x,y,17,0,TAU);c.stroke();circ(x,y,9,"#8fe3ff");}
 // Teaching lines and the finish, text that scrolls with the course (kept off the HUD rows).
 // Sideways a line is drawn from when its left edge scrolls in (so a long line still has time to be read).
 // A level's own coach lines ("text" objects) are not drawn in the lanes: a row off the lanes shows them
 // (plan (e)); lock and beat labels and FINISH still mark their place on the course.
 // A label with a lane (the two-wall TAP labels) shows only while the ball is on that side, and upright it sits on
 // the ball's side, so it never reads "tap now" beside the far wall (director 17:12Z item 3).
 for(const o of W.texts){if(o.coach||o.lane&&o.lane!==S.g)continue;const lab=L(o.en,o.cn),[x,y]=P?[o.lane?at(o.x,o.lane==="f"?340:196)[0]:270,960-sxOf(o.x)]:[sxOf(o.x),Math.max(120,Math.min(420,o.y))];
  if(P?y>130&&y<NEAR:x-textW(lab,20)/2<990&&ahead(x,lab,20))labels.push([x,y,lab,20,0,0,o.mark?"m":"t",o.x]);}
 {const fx=W.length+PX;if(on(fx)){const s=sxOf(fx);
  for(let y=104;y<432;y+=64){if(P){const X=mapX(y);if(920-s>=TOP&&960-s<=BOT)line(X,960-s,X,920-s,"#85e9ff35",4);}else line(s,y,s+40,y,"#85e9ff35",4);}
  const [x,y]=P?[270,960-s-30]:[s,268],lab=L("FINISH","终点");if(P?y>130&&y<NEAR:ahead(x,lab,24))labels.push([x,y,lab,24,0,0,"f"]);}}
 // The flip target keeps its spot every frame (no blinking); a label that would sit on it (a BOOST label, a text) is skipped.
 // Bar B (jxianhua 21:38 PST, plan/PLAN.md): at most 2 instruction texts on screen at once. The hint row (a toast,
 // the crash line or the coach line) comes first; then the fork side marks, the lane labels and FINISH (nearest the
 // runner first); then the narrator line, the generic status line, the BOOST rail tags and the ghost label.
 // Symbols ((·), the target) do not count and always draw.
 // A fork's two side marks are one place (review 34): they draw together or not at all. While they are on screen they
 // take both slots and the coach line waits (a toast or the crash line hides them instead).
 // A line waits (hidden, its time stopped) under the story dialogue (see tToast); it stays beside the crash line.
 const tOn=!!(toast&&toast.life>1e-6&&!dlg),RXc=PX+S.dist;let coach=null;
 const tgL=labels.find(q=>q[5]),lsee=labels.filter(q=>!tgL||q===tgL||Math.abs(q[0]-tgL[0])>=70||Math.abs(q[1]-tgL[1])>=34),
  lnear=q=>P?Math.abs(q[1]-750):Math.abs(q[0]-PX),lkind=k=>lsee.filter(q=>q[6]===k).sort((a,b)=>lnear(a)-lnear(b)),lshow=new Set(),lmk0=lkind("m").slice(0,2),
  lmk=lmk0.length===1&&W.texts.some(o=>o.mark&&o.x!==lmk0[0][7]&&Math.abs(o.x-lmk0[0][7])<=200)?[]:lmk0;
 if(lmk.length>=2&&!(RXc>=mkFrom&&RXc<=mkTo)){mkFrom=RXc;mkTo=Math.max(...lmk.map(q=>q[7]));}
 // A coach line once up (cH) stays until its reading time even past its thing, beside the crash line too (2 texts,
 // A6); the story line or a cutting prompt hides it (its time stops then).
 if(cH&&(!cHon()||cH.stop&&RXc>cH.x+200))cH=null;
 if(cH){if(!dlg&&!tOn)coach=cH;}else if(!dlg&&!tOn&&!(crashShow>0)&&!lmk.length&&!(RXc>=mkFrom&&RXc<=mkTo))for(const o of W.texts)if(o.coach&&RXc>=o.from&&(RXc<=o.x+200||!o.stop&&RXc<=o.x+2400&&(o.sh||0)<lineT(o.en,o.cn)))coach=o;
 // Human pace (A3/C1): a coach line stays past its thing until it has been on screen its reading time (2200 px at most).
 if(coach)cH=coach;
 for(const o of W.texts)if(o.coach){if(o===coach){o.sh=(o.sh||0)+Math.max(0,bgT-(o.lb==null?bgT:o.lb));o.lb=bgT;}else o.lb=null;}
 const hintOn=tOn||crashShow>0||!!coach,tn=tries[W.lv.id||"#"+idx]||1,sty=W.lv.story,narW=false;
 // Two hint lines up at once (the crash line and a prompt or rule warning): no labels, so at most 2 texts (A6).
 let bud=dlg||(tOn||!!coach)&&crashShow>0||tOn&&!!coach?0:hintOn?1:2;
 if(lmk.length&&bud>=lmk.length)for(const q of lmk){lshow.add(q);bud--;}
 for(const q of [...lkind("t"),...lkind("f")])if(bud>0){lshow.add(q);bud--;}
 const narOn=narW&&bud>0;if(narOn)bud--;
 
 for(const q of lkind("b"))if(bud>0){lshow.add(q);bud--;}
 for(const q of lsee)if(!q[6]||lshow.has(q))txt(q[0],q[1],q[2],q[3],q[4]||"#e0faff");
 // A guided crash, held 0.5 s (see tick): the flash beside the runner where it hit, sideways 90 px off the rail it hit,
 // upright 70 px below the runner row (the block it hit is above it), so it never covers the runner or the block.
 // It stays 1 s into the rewound run, at the same place on screen (the crash height, beside the runner row).
 // One hint line at a time (see the status line): a toast up hides it (it was shown at once, the 0.5 s hold has no toast).
 if(crashShow>0&&!dlg){const lab=crashLab(L),[cx,cy]=at(PX+S.dist,crashY<268?crashY+90:crashY-90);
  if(P)txt(270,Math.min(BOT-20,cy+70),lab,24,"#ffb6c8");else txt(Math.max(130,Math.min(830,cx)),cy,lab,24,"#ffb6c8");}
 // The best-run ghost, just before the runner, with the public ghost.js look (body, eye, label) at its own track
 // place: shown while it is on the board (upright inside the lane frames) and still racing. Its label sits in the
 // ghost.js slot upright (270,105); sideways that slot holds the level name, so it goes under the status line.
 if(running&&GH&&!GH.cleared&&!GH.dead){const [gx,gy]=at(PX+GH.dist,GH.y);
  if(P?gy-18>=TOP&&gy+18<=BOT:gx>-18&&gx<978){c.save();c.globalAlpha=.33;circ(gx,gy,18,"#d9e6ff");circ(gx+5,gy-5,4,"#192b55");c.globalAlpha=.8;
   // The ghost.js name tag goes with the ghost (body + eye + label, original art); it names a figure, not an instruction (bar B).
   txt(P?270:480,P?105:60,L("BEST GHOST","最佳纪录残影"),13,"#b4d1ff");c.restore();}}
 // Runner and trail: the public template in the chosen colours.
 const [px,pyS]=P?[mapX(S.y),750]:[PX,S.y];
 if(P){glow(px,pyS,73,sk.glowP);circ(px,pyS,22,sk.body);circ(px+8,pyS-5,5,sk.eye);for(let i=0;i<3;i++)circ(px-28-i*15,pyS+(i%2?5:-5),4.5-i,sk.trail);}
 else{glow(PX,pyS,78,sk.glow);circ(PX,pyS,22,sk.body);circ(PX+7,pyS-6,5,sk.eye);for(let i=0;i<4;i++)circ(PX-45-i*14,pyS+(i%2?5:-5),5-i,sk.trail);}
 if(S.shield||S.invuln>0){c.lineWidth=3;c.strokeStyle="#bff2ffcc";c.beginPath();c.arc(px,pyS,31,0,TAU);c.stroke();}
 // The public status line, in its public slot.
 // One hint line at a time (director 19:01Z item 6, scorer E zh: "stacked on top of each other"): a toast first, then
 // the crash line (shown at once: a crash clears the toast), then the coach line; the status line only when none is up.
 // Human pace (A3): no status line on the levels board: "KEEP MOVING" flashed between hint lines, and "TAP TO FLIP
 // GRAVITY" never found a free slot in the first 6 s (the story line, the opener and the start card teach the tap).
 // Plan (e): the coach line for what is coming sits in its own row off the lanes, from 700 px before its x (or its own from:) until 200
 // px after it (its target sits about 130 px after it): upright between the status row and the lane tops (y 70),
 // sideways under the floor rail (y 505). It is shrunk to fit (500 px upright, 900 sideways; 12 px at the least).
 if(coach){const lab=L(coach.en,coach.cn);let z=P?17:20;c.font="800 "+z+"px system-ui,Segoe UI,sans-serif";
  const m=c.measureText&&c.measureText(lab),w=m&&m.width||0,room=P?500:900;if(w>room)z=Math.max(12,Math.floor(z*room/w));
  txt(P?270:480,P?70:505,lab,z,"#bff2ff");}
 // HUD, text and the classic HUD bar only, clear of the status line. Sideways, all in the top band above the top rail
 // (y < 77), so a 1280x860 desktop shows it all: level + progress bar and the boss meter top left (the ghost.js
 // BEST GHOST slot: ghost.js wraps only the classic mode object; a level ghost puts its label under the status line),
 // time and stars top right, notices under them. Upright (clear of the ghost label): stars top left, time top right,
 // then level, bar and boss meter in three separate rows under the lanes.
 // On guided levels (star 3 = no crash) the time never turns pink.
 const frac=Math.max(0,Math.min(1,S.dist/W.length)),over=!guided&&sec>W.limit,tStr=tText(sec)+" / "+W.limit+L("s"," 秒");
 const hx=P?270:180,hy=P?905:22,
  nameLine=narOn?L(sty.nar.en,sty.nar.cn):L("LEVEL ","第 ")+(idx+1)+L(" · "," 关 · ")+nameOf()+(tn>1&&!guided&&!W.lv.daily?L(" · TRY "+tn," · 第 "+tn+" 次"):"");
 // Story chapter 1 (director 05:28Z): the level's narrator line takes the name row for the first 5 s of its first try,
 // shrunk to fit (500 px upright, 330 sideways; 11 px at the least).
 let nz=17;if(narOn){c.font="800 17px system-ui,Segoe UI,sans-serif";const m=c.measureText&&c.measureText(nameLine),w=Math.max(m&&m.width||0,textW(nameLine,17)),room=P?500:330;if(w>room)nz=Math.max(11,Math.floor(17*room/w));}
 // Scorer A item 1 (stranger #005, #033-034): upright, the story letter takes this row too (the toast row y 858 is on
 // the lanes and blocks); the name line yields while it is up.
 const stRow=P&&!!(toast&&toast.life>1e-6&&toast.st);
 if(!stRow&&!(dlg&&P))txt(hx,hy,nameLine,nz,"#f2eaff");box(hx-100,hy+(P?18:16),200,6,"#ffffff26",3);box(hx-100,hy+(P?18:16),200*frac,6,"#ffe38a",3);
 // The best-% tick (a 2x12 notch in the fill colour across the track) at the best % this session; a cleared level
 // (best 100) keeps it at the bar's end (drawn at 99%, inside the track).
 {const bp=Math.min(99,bestP[W.lv.id]||0);if(bp>0&&!W.lv.daily)box(hx-101+2*bp,hy+(P?15:13),2,12,"#ffe38a",1);}
 // fd-8 levels (rule): the live stake instead of the pickup and crash counts. Left: gold against the goal; right: the
 // pace (elapsed - limit x progress), "SLOW" while behind. A goal met gets a ★ and turns cyan. Other levels unchanged.
 const RU=W.lv.rule&&!W.lv.daily;
 if(RU){const G=W.lv.rule.gold,gOk=S.got>=G&&!S.af,pace=sec-W.limit*frac,pOk=pace<=0;
  // Short board form (the status line under the board names the level only, bar B).
  // Scorer A item 4: the same "GOLD n/N" form as every other level (N is the goal here; over it "GOLD n ✓", never 5/4); a goal met turns it cyan.
  txt(P?62:880,P?46:36,L("GOLD ","金星 ")+S.got+(S.got>G?" ✓":"/"+G),P?20:22,gOk?"#bff2ff":"#ffce65");
  txt(P?452:730,P?46:36,pOk?L(tText(-pace)+"s AHEAD ★","比目标快 "+tText(-pace)+" 秒 ★"):L(tText(pace)+"s BEHIND","比目标慢 "+tText(pace)+" 秒"),P?16:18,pOk?(P?"#e0faff":"#bff2ff"):"#ffb6c8");}
 else{txt(P?62:880,P?46:36,L("GOLD ","金星 ")+S.got+"/"+W.stars.length,P?20:22,"#ffce65");
 // Crashes this run (guided levels), beside the pickup count, so a crash shows on the HUD until the end. It is named
 // (scorer A item 4: a bare "× 2" was unexplained until the first rewind).
 // First play F1: it sits under the pickup count ("GOLD 8/8" is wider than the old "★ 8/8"), so the two never touch
 // and it stays clear of the status line (from 162 upright, review 41).
 if(crashes.length)txt(P?62:880,P?74:62,L("HIT ×","撞 ×")+crashes.length,P?15:18,"#ffb6c8");
 txt(P?466:730,P?46:36,tStr,P?16:18,over?"#ffb6c8":"#f2eaff");}
 // The boss meter: upright in the top band over the HUD row (bar B: numbers are not stacked top and bottom).
 if(S.ba>=0)txt(P?270:180,P?20:60,L("LASER BOSS ","激光首领 ")+S.bl+"/"+W.bosses[S.ba].n,P?15:17,"#ffb6c8");
 if(tOn){c.globalAlpha=Math.min(1,toast.life*2);
  // Fit the line to the board: shrink the font past 500 px (portrait) / 560 px (landscape) and keep it inside the right edge.
  // Sideways the line keeps right of x 540, clear of the BEST GHOST tag (480,60): at most 400 px (review 36).
  const msg=L(toast.en,toast.cn),room=P?500:400,wide=z=>{c.font="800 "+z+"px system-ui,Segoe UI,sans-serif";const m=c.measureText&&c.measureText(msg);return Math.max(m&&m.width||0,textW(msg,z));};
  let size=P?18:17;const tw=wide(size);if(tw>room)size=Math.max(11,Math.floor(size*room/tw));
  txt(P?270:Math.max(545+textW(msg,size)/2,Math.min(800,940-wide(size)/2)),P?(toast.st?hy:858):60,msg,size,"#bff2ff");c.globalAlpha=1;}
 // Story dialogue (A1): the narrator line, off the lanes (upright in the name row, sideways under the floor rail),
 // shrunk to fit; the "continue" cue (→) under it once a tap can close it (0.5 s, A2). The run is paused meanwhile.
 if(dlg){const msg=L(dlg.en,dlg.cn),room=P?500:900;let z=P?17:20;c.font="800 "+z+"px system-ui,Segoe UI,sans-serif";
  const m=c.measureText&&c.measureText(msg),w=Math.max(m&&m.width||0,textW(msg,z));if(w>room)z=Math.max(11,Math.floor(z*room/w));if(!P&&z===19)z=18;
  txt(P?270:480,P?905:505,msg,z,P?"#f2eaff":"#bff2ff");if(dlg.age>=.5)txt(P?270:480,P?945:530,L("TAP TO CONTINUE →","点一下继续 →"),16,"#ffe38a");}
}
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
// The shake/particle wrapper, for the classic factory and (Flip Dash) the gravity levels factory alike.
const wrapMode=factory=>()=>{const m=factory();return{init(l){m.init(l);},tick(d){fxTick(d);m.tick(d);},draw(){if(shake){c.save();c.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);}m.draw();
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
G[id]=wrapMode(G[id]);if(id==="flip-dash")G["flip-dash-levels"]=wrapMode(G["flip-dash-levels"]);
mode=G[id]();mode.init(1);document.getElementById("best").textContent=localStorage.getItem("arcade-high-"+id)||"0";document.querySelector(".score-chip:last-of-type span")?.textContent;
// Mode router (VIP gravity core). "classic" is the previous VIP game and stays the page default (ghost.js wraps that
// object); "levels" is the gravity levels factory. Switching back to classic does not re-init it: its init announces a
// run start (FDVIP "start"), which would cost a daily attempt; start() inits it as before.
// The how-to-play text follows the mode (start card and the "?" card); lang.js translates it through MORROW_ZH_STORIES.
// Kept to about two lines on a 320 px phone, so PLAY LEVEL under the view switch is on the first screen; the start
// card lists the three star goals of the chosen level right below.
const FD_HOW_LEVELS="Tap to flip gravity. Reach the finish.";
const FD_HOW_LEVELS_ZH="点击翻转重力，跑到终点。";
if(id==="flip-dash"){const modes={classic:mode,levels:G["flip-dash-levels"]()},classicDash=window.__flipDash,howClassic=document.body.dataset.instructions;let modeName="classic",classicRun=null;
 const zhStories=window.MORROW_ZH_STORIES||(window.MORROW_ZH_STORIES={});zhStories[FD_HOW_LEVELS]=FD_HOW_LEVELS_ZH;
 window.__fdMode=name=>{name=name==="levels"?"levels":"classic";if(running)return modeName;const was=modeName;
  if(modeName==="classic")classicRun=window.mwFlipRun;
  modeName=name;mode=modes[name];window.__flipDash=name==="classic"?classicDash:undefined;
  if(name==="levels"){window.mwFlipRun=null;mode.init(1);}else window.mwFlipRun=classicRun;
  document.body.dataset.instructions=name==="levels"?FD_HOW_LEVELS:howClassic;
  // A switch always lands on the new mode's start card: the old mode's result card (and its footer) never carries over.
  if(!running&&name!==was){extras.hidden=true;for(const q of document.querySelectorAll(".mw-quick-feedback"))q.hidden=true;const st=document.getElementById("status");if(st)st.textContent=language()==="zh"?"就绪":"Ready";showReadyScreen();}else if(!running&&extras.hidden)showReadyScreen();
  return name;};
 window.__fdModeName=()=>modeName;
 // The best-run ghost is a classic run: it neither shows nor records on a level run.
 const hubV=window.FDVIP;if(hubV){const ghostOff=hubV.ghostOff;hubV.ghostOff=()=>modeName==="levels"||!!ghostOff?.();}}
// Always show the instructions first, even for returning players.
 // No countdown, falling parcels or hazards are advanced until START is clicked.
function showReadyScreen(){
 const zh=language()==="zh";
 running=false;window.__MWMiniActive=false;over.hidden=false;overPanel.classList.remove("lab-completed");
 document.getElementById("overlay-kicker").textContent=zh?"玩法说明":"HOW TO PLAY";
 overTitle.textContent=names[id]||document.querySelector(".game-title")?.textContent||id;
 overDesc.textContent=zh?
  (id==="parcel-panic"?"按颜色点击对应通道（或按 1、2、3）。注意下一件提示：加急包裹更快，奖励包裹加分。每送达 8 件完成一个班次，获得积分并恢复一次机会。":
   id==="flip-dash"?(window.__fdModeName?.()==="levels"?FD_HOW_LEVELS_ZH:"点击画面或按空格键切换跑道。避开粉色方块和红色激光，连续收集星星提升倍率，闯过一个又一个区域。"):document.body.dataset.instructions):
  document.body.dataset.instructions;
 goBtn.textContent=zh?"开始游戏":"START GAME";
 goBtn.style.display="";
 goBtn.onclick=()=>window.start();
}
showReadyScreen();
window.addEventListener("morrowwish-language-change",()=>{if(!running&&extras.hidden)showReadyScreen()});
})();
