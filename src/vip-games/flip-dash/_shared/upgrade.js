
"use strict";
(()=>{
const params=new URLSearchParams(location.search),id=GAME,dt=new Date().toISOString().slice(0,10),seed=(params.get("seed")||dt).slice(0,32),beat=Math.max(0,parseInt(params.get("beat")||0)||0),names={"flip-dash":"Flip Dash","parcel-panic":"Parcel Panic","tiny-town":"No More Mondays: Tiny Town","pocket-aquarium":"Pocket Aquarium"},ids=Object.keys(names),next=ids[(ids.indexOf(id)+1)%ids.length],dailyKey="lab-daily-"+id+"-"+seed,reduce=matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
let paintResult=null,attempts=0,runAt=0,combo=0,particles=[],flash=0,shake=0,muted=localStorage.getItem("lab-muted")==="1",audio=null,first=localStorage.getItem("lab-first-"+id);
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
if(!window.MWGamePix&&self===top){extras.querySelector("#lab-next").innerHTML='<a href="/vip/content/'+next+'/" class="lab-next"></a>';const nextLink=extras.querySelector(".lab-next"),zhNames={"parcel-panic":"包裹分拣","tiny-town":"自由小镇","pocket-aquarium":"口袋水族箱","flip-dash":"翻转冲刺"};
 const paintNext=()=>{nextLink.textContent=language()==="zh"?"下一款："+(zhNames[next]||names[next])+" →":"TRY NEXT: "+names[next].toUpperCase()+" →";};paintNext();window.addEventListener("morrowwish-language-change",paintNext);nextLink.onclick=()=>event("next_game_click");}
const prevAdd=window.add;window.add=function(n){prevAdd(n);document.getElementById("best").textContent=Math.max(+(localStorage.getItem("arcade-high-"+id)||0),Math.floor(score));};window.track=function(name,props){previousTrack(name,props);if(name==="restart")event("restart_button");};
function enter(){attempts++;window.__MWMiniActive=true;document.documentElement.classList.add("fd-running");runAt=performance.now();particles=[];flash=0;shake=0;combo=0;extras.hidden=true;goBtn.style.display="";localStorage.setItem("lab-seen-"+id,"1");event("run_start",{attempt:attempts});}
window.start=function(){if(window.__MWMiniActive)event("run_abandoned",{reason:"restart"});previousStart();enter();};goBtn.onclick=start;
function best(){const old=+(localStorage.getItem(dailyKey)||0),curr=Math.floor(score);if(curr>old)localStorage.setItem(dailyKey,String(curr));document.getElementById("best").textContent=Math.max(+(localStorage.getItem("arcade-high-"+id)||0),old,curr);if(curr>old)event("daily_best",{score:curr});}
window.finish=function(w,msg,nextLevel){if(!running)return;window.__MWMiniActive=false;document.documentElement.classList.remove("fd-running");const seconds=Math.round((performance.now()-runAt)/1000);event("run_end",{duration:seconds,score:Math.floor(score),won:w?1:0,retries:attempts-1,delivered:id==="parcel-panic"?(window.mwMiniDelivered||0):0,...(window.mwMiniStats||{})});if(seconds>=60)event("over_60s");const k="lab-summary-"+id,prev=JSON.parse(localStorage.getItem(k)||"{}");prev.runs=(prev.runs||0)+1;prev.seconds=(prev.seconds||0)+seconds;prev.retries=(prev.retries||0)+(attempts>1?1:0);localStorage.setItem(k,JSON.stringify(prev));best();previousFinish(w,msg,nextLevel);extras.hidden=false;refreshShare();overPanel.classList.add("lab-completed");goBtn.style.display="none";
const finalScore=Math.floor(score),played=id==="flip-dash"&&window.mwFlipRun?window.mwFlipRun.seconds:seconds;paintResult=()=>{const resultZh=language()==="zh",score=finalScore;
extras.querySelector("#lab-meta").textContent=resultZh
 ?played+" 秒 · "+Math.floor(score)+" 分 · "+(beat?(score>=beat?"挑战成功！":"目标 "+beat+" 分"):"本局挑战")
 :played+"s PLAYED  •  "+Math.floor(score)+" POINTS  •  "+(beat?(score>=beat?"FRIEND BEATEN!":"TARGET "+beat):"TODAY'S CHALLENGE");
if(!resultZh){
 document.getElementById("overlay-kicker").textContent=w?"LEVEL COMPLETE":"GAME OVER";
 overTitle.textContent=w?"Nice work!":"One more try?";overDesc.textContent=msg+"  •  Score: "+score;
}else{
 document.getElementById("overlay-kicker").textContent=w?"挑战完成":"本局结束";
 overTitle.textContent=w?"漂亮！":id==="parcel-panic"?"快递分拣结束":"再挑战一次？";
 const fr=window.mwFlipRun;
 overDesc.textContent=id==="parcel-panic"?"成功送达 "+(window.mwMiniDelivered||0)+" 件 · 得分 "+Math.floor(score):(id==="flip-dash"&&fr?"抵达第 "+fr.sector+" 区「"+fr.cnName+"」· 得分 "+score:"坚持 "+seconds+" 秒 · 得分 "+score);
}
replay.textContent=resultZh?(w&&nextLevel?"下一关":"↻ 再玩一次"):(w&&nextLevel?"NEXT LEVEL":"↻ RETRY INSTANTLY");};paintResult();replay.onclick=()=>{event("instant_replay");if(w&&nextLevel){goBtn.onclick?.();enter();}else start();};burst(480,225,w?"#a4ffde":"#ff8cac",30);vibrate(w?20:40);if(!window.MorrowwishAudio)tone(w?710:230);};
window.addEventListener("keydown",e=>{if(!running&&!extras.hidden&&(e.key===" "||e.key==="Enter")&&e.target?.tagName!=="BUTTON"){e.preventDefault();replay.click();}});
over.addEventListener("pointerdown",e=>{if(!running&&!extras.hidden&&e.target===over)replay.click();});
if(!first)localStorage.setItem("lab-first-"+id,dt);else if(first!==dt){const days=Math.round((Date.parse(dt)-Date.parse(first))/86400000);if(days===1&&!localStorage.getItem("lab-day1-"+id)){localStorage.setItem("lab-day1-"+id,"yes");event("day1_return");}event("return_visit");}
if(beat)event("friend_challenge_open");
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
 const m=mult(),frac=(sec%SECTOR_LEN)/SECTOR_LEN,hx=P?270:480,hy=P?66:496;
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
   id==="flip-dash"?"点击画面或按空格键切换跑道。避开粉色方块和红色激光，连续收集星星提升倍率，闯过一个又一个区域。":document.body.dataset.instructions):
  document.body.dataset.instructions;
 goBtn.textContent=zh?"开始游戏":"START GAME";
 goBtn.style.display="";
 goBtn.onclick=()=>window.start();
}
showReadyScreen();
window.addEventListener("morrowwish-language-change",()=>{if(!running&&extras.hidden)showReadyScreen()});
})();
