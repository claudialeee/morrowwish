
"use strict";
(()=>{
const params=new URLSearchParams(location.search),id=GAME,dt=new Date().toISOString().slice(0,10),seed=(params.get("seed")||dt).slice(0,32),beat=Math.max(0,parseInt(params.get("beat")||0)||0),names={"flip-dash":"Flip Dash","parcel-panic":"Parcel Panic","tiny-town":"Gone to the Sea","pocket-aquarium":"Pocket Aquarium"},ids=Object.keys(names),next=ids[(ids.indexOf(id)+1)%ids.length],dailyKey="lab-daily-"+id+"-"+seed,reduce=matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
let attempts=0,runAt=0,combo=0,particles=[],flash=0,shake=0,muted=localStorage.getItem("lab-muted")==="1",audio=null,first=localStorage.getItem("lab-first-"+id);
function seeded(s){let n=2166136261;for(const ch of s)n=Math.imul(n^ch.charCodeAt(0),16777619);return()=>{n+=0x6d2b79f5;let t=n;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
function event(name,fields={}){if(window.MWGamePix)return;window.arcadeMetric?.(name,fields);try{window.va?.("event",{name:"lab_"+name,game:id,...fields});}catch{}}
function tone(freq=400){if(window.MorrowwishAudio){window.MorrowwishAudio.note(freq);return;}if(muted)return;try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();audio.resume?.();const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=freq;o.type="sine";g.gain.setValueAtTime(.042,audio.currentTime);g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+.12);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+.14);}catch{}}
function vibrate(ms){if(!reduce)try{navigator.vibrate?.(ms);}catch{}}
function burst(x,y,col="#93f8ea",n=14){if(reduce)return;for(let i=0;i<n;i++){let a=Math.random()*6.283,v=75+Math.random()*175;particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.5+Math.random()*.3,color:col});}}
function fxTick(dt){flash=Math.max(0,flash-dt*2);shake=Math.max(0,shake-dt*17);for(const p of particles){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=210*dt;}particles=particles.filter(p=>p.life>0).slice(-190);}
function fxDraw(){for(const p of particles){c.globalAlpha=Math.min(1,p.life*2);circ(p.x,p.y,3,p.color);}c.globalAlpha=1;if(flash){c.fillStyle="rgba(255,247,255,"+(flash*.09)+")";c.fillRect(0,0,cv.width,cv.height);}}
function winEffect(x,y){combo++;burst(x,y,colors[combo%6],15);tone(350+Math.min(12,combo)*52);vibrate(10);if(combo%4===0){flash=.7;event("combo",{combo});}}
const previousStart=window.start,previousFinish=window.finish,previousTrack=window.track,overPanel=over.querySelector(".overlay-panel");
let extras=document.createElement("div");extras.className="lab-extra";extras.hidden=true;extras.innerHTML='<div class="lab-meta" id="lab-meta"></div><div class="lab-buttons"><button class="lab-primary" id="lab-again">↻ INSTANT REPLAY</button></div><div id="lab-share" class="lab-social-options"></div><div id="lab-next"></div><div id="lab-copy" role="status"></div>';overPanel.appendChild(extras);
const replay=extras.querySelector("#lab-again");let lastWin=false,overAt=0;
// Switch-track mode (parcel-track-*.js) unless classic is chosen (?classic=1 or the saved "pp-mode"); classic is the previous VIP build.
const TRACK=id==="parcel-panic"?window.MWParcelTrack:null,hasTrack=!!(TRACK&&typeof TRACK.createMode==="function"&&typeof TRACK.renderMapList==="function"),trackOn=hasTrack&&!TRACK.classic();
// Phones force overlay buttons to display:inline-flex!important, which beats [hidden]; hide them with an inline !important.
function showEl(el,on){if(!el)return;el.hidden=!on;if(on)el.style.removeProperty("display");else el.style.setProperty("display","none","important");}
let nextDay=null,allDays=null,pickBtns=[],pickTimer=0;
if(trackOn){const row=extras.querySelector(".lab-buttons");
 nextDay=document.createElement("button");nextDay.type="button";nextDay.className="lab-secondary pp-track-btn";nextDay.id="pp-next-day";showEl(nextDay,false);
 nextDay.onclick=()=>{if(!TRACK.hasNext())return;TRACK.selected=(TRACK.selected||0)+1;start();};
 allDays=document.createElement("button");allDays.type="button";allDays.className="lab-secondary pp-track-btn";allDays.id="pp-all-days";
 allDays.onclick=()=>{extras.hidden=true;const ach=document.querySelector(".mw-achievements");if(ach)ach.hidden=true;over.classList.remove("mw-ach-open");showReadyScreen();};
 // parcel-9 G11: after a cleared Day 2-7 the card offers two yard picks; each takes its pick and starts the next day.
 // Failsafe (PA 22:44Z rule): untouched for 20 s, the plain NEXT DAY button shows too and takes no pick.
 for(let k=0;k<2;k++){const b=document.createElement("button");b.type="button";b.className="lab-secondary pp-track-btn pp-pick";b.id="pp-pick-"+k;showEl(b,false);
  b.onclick=()=>{const p=(window.__ppOffers||[])[k];if(!p||!TRACK.hasNext())return;TRACK.takePick(p);TRACK.selected=(TRACK.selected||0)+1;start();};pickBtns.push(b);}
 row.append(nextDay,...pickBtns,allDays);}
// Exactly one primary button on the result card: NEXT DAY after a cleared day; otherwise the replay button (labelled
// Retry after a failed day). The others are small text links. NEXT DAY is hidden after a failed day.
function paintTrackButtons(){if(!trackOn)return;const l=TRACK.labels(language()),next=!!lastWin&&TRACK.hasNext();
 const offers=next&&TRACK.pickOffersNow?TRACK.pickOffersNow():[],zhL=language()==="zh"?"zh":"en";window.__ppOffers=offers;clearTimeout(pickTimer);
 pickBtns.forEach((b,k)=>{const p=offers[k];showEl(b,!!p&&offers.length===2);if(p)b.textContent=(zhL==="zh"?"下一天 · ":"Next day · ")+TRACK.pickText(p,zhL);});
 const picking=offers.length===2;if(picking)pickTimer=setTimeout(()=>{showEl(nextDay,true);},20000);
 nextDay.textContent=l.next;showEl(nextDay,next&&!picking);allDays.textContent=l.all;
 nextDay.className="pp-track-btn "+(next?"lab-primary pp-primary":"lab-secondary pp-link");
 replay.className=next?"lab-secondary pp-link":"lab-primary pp-primary";
 allDays.className="lab-secondary pp-track-btn pp-link";replayLabel();}
function replayLabel(){const zh=language()==="zh",retry=trackOn&&!extras.hidden&&!lastWin;
 replay.textContent=retry?(zh?"↻ 再试一次":"↻ RETRY"):(zh?"↻ 再玩一次":"↻ PLAY AGAIN");}
const goal=document.createElement("div");goal.className="lab-daily";document.querySelector(".game-frame").before(goal);
// Built from text nodes: ?seed= and ?beat= come from the URL and must never become markup.
function paintGoal(){const zh=language()==="zh",a=document.createElement("span"),b=document.createElement("span"),strong=document.createElement("strong");
 strong.textContent=seed;a.append(trackOn?(zh?"今日包裹 · ":"TODAY'S PARCELS · "):(zh?"今日班表 · ":"TODAY'S ROSTER · "),strong);
 const stars=Math.max(0,Math.min(3,Math.floor(+localStorage.getItem("pp-day-stars-"+seed)||0)));
 b.textContent=beat?(zh?"目标："+beat+" 分":"BEAT "+beat+" POINTS"):trackOn?TRACK.goalText(zh?"zh":"en"):stars?(zh?"今日最佳 "+stars+"/3 星":"TODAY'S BEST "+stars+"/3 STARS"):(zh?"完成今天的五个班次":"FINISH TODAY'S FIVE SHIFTS");
 goal.replaceChildren(a,b);}
const shareTop=document.createElement("button");shareTop.className="icon-btn lab-top-share";shareTop.textContent="SHARE";document.getElementById("help").before(shareTop);
const mute=document.createElement("button");mute.className="icon-btn lab-mute";mute.textContent=muted?"🔇":"🔊";mute.title="Toggle sound effects";document.getElementById("help").before(mute);mute.onclick=()=>{muted=!muted;localStorage.setItem("lab-muted",muted?"1":"0");mute.textContent=muted?"🔇":"♫";if(!muted)tone(650);};
function getLink(){const u=new URL(location.href);u.search="";if(["flip-dash","parcel-panic"].includes(id))u.searchParams.set("seed",seed);u.searchParams.set("beat",String(Math.floor(score)));return u.toString();}
const language=()=>window.MorrowwishI18n?.get?.()==="zh"||document.documentElement.lang.startsWith("zh")?"zh":"en";replayLabel();
paintGoal();
function shareOptions(){return{title:names[id],score:Math.floor(score),url:getLink(),language:language()};}
shareTop.onclick=()=>window.MorrowwishSocialShare?.open(shareOptions());
function refreshShare(){if(window.MWGamePix)return;window.MorrowwishSocialShare?.render(extras.querySelector("#lab-share"),shareOptions());}
window.addEventListener("morrowwish-language-change",()=>{paintGoal();paintNext();replayLabel();if(!extras.hidden){refreshShare();paintResult();}});
const zhNames={"flip-dash":"翻转冲刺","parcel-panic":"包裹大作战","tiny-town":"不再有星期一：小镇","pocket-aquarium":"口袋水族馆"};
function paintNext(){if(window.MWGamePix||self!==top)return;const box=extras.querySelector("#lab-next");let a=box.querySelector(".lab-next");
 if(!a){a=document.createElement("a");a.className="lab-next";a.href="/vip/content/"+next+"/";a.onclick=()=>event("next_game_click");box.append(a);}
 a.textContent=language()==="zh"?"下一款："+zhNames[next]+" →":"TRY NEXT: "+names[next].toUpperCase()+" →";}
paintNext();
const prevAdd=window.add;window.add=function(n){prevAdd(n);document.getElementById("best").textContent=Math.max(+(localStorage.getItem("arcade-high-"+id)||0),Math.floor(score));};window.track=function(name,props){previousTrack(name,props);if(name==="restart")event("restart_button");};
function enter(){
 // Landscape phones: the board fills the window height, so bring the board itself (not the HUD above it) into view.
 // Short portrait phones (600 px tall or less): the board is as tall as the window, so its top goes to the top.
 const shortTouch=matchMedia?.("(pointer:coarse) and (max-height:500px)")?.matches,shortPortrait=document.documentElement.classList.contains("pp-inline-portrait")&&innerHeight<=600;
 (shortTouch||shortPortrait?document.getElementById("game"):document.querySelector(".mw-mini-arcade-frame,.game-frame"))?.scrollIntoView({block:shortTouch&&!shortPortrait?"center":"start",behavior:reduce?"auto":"smooth"});attempts++;window.__MWMiniActive=true;runAt=performance.now();particles=[];flash=0;shake=0;combo=0;extras.hidden=true;goBtn.style.display="";if(mapBox)mapBox.hidden=true;if(modeBox)modeBox.hidden=true;localStorage.setItem("lab-seen-"+id,"1");event("run_start",{attempt:attempts});}
window.start=function(){if(window.__MWMiniActive)event("run_abandoned",{reason:"restart"});previousStart();enter();};goBtn.onclick=start;
function best(){const old=+(localStorage.getItem(dailyKey)||0),curr=Math.floor(score);if(curr>old)localStorage.setItem(dailyKey,String(curr));document.getElementById("best").textContent=Math.max(+(localStorage.getItem("arcade-high-"+id)||0),old,curr);if(curr>old)event("daily_best",{score:curr});}
let lastRunSeconds=0;
document.addEventListener("click",e=>{const h=e.target.closest?.(".overlay-panel .mw-social-heading");if(h&&h.parentElement)h.parentElement.classList.toggle("pp-share-open");});
function paintResult(){
 const zh=language()==="zh",r=trackOn?TRACK.resultText(zh?"zh":"en"):window.MWParcelHub?.resultText?.(zh?"zh":"en");paintTrackButtons();
 // Switch-track: the card shows the day clock the HUD showed (coach pauses excluded), not the wall time (e15c1dcc minor).
 const tr=trackOn&&window.mwTrackResult,lastSeconds=tr&&Number.isFinite(+tr.seconds)?Math.floor(+tr.seconds):lastRunSeconds;
 extras.querySelector("#lab-meta").textContent=zh
  ?lastSeconds+" 秒 · "+Math.floor(score)+" 分 · "+(beat?(score>=beat?"挑战成功！":"目标 "+beat+" 分"):trackOn?TRACK.metaText("zh"):"今日班表")
  :lastSeconds+"s  •  "+Math.floor(score)+" POINTS  •  "+(beat?(score>=beat?"FRIEND BEATEN!":"TARGET "+beat):trackOn?TRACK.metaText("en"):"TODAY'S ROSTER");
 if(r){document.getElementById("overlay-kicker").textContent=r.kicker;overTitle.textContent=r.title;overDesc.textContent=r.desc;}
 // fix 2: the day-1 card keeps one body line (no time/score/medal line); a friend challenge (?beat=) keeps only its result
 // there, in place of the next-yard caption, so it still shows in 2 lines (review round 2 N2).
 const d1Beat=!!(r&&r.dayOne&&beat);if(d1Beat)extras.querySelector("#lab-meta").textContent=zh?(score>=beat?"挑战成功！":"目标 "+beat+" 分"):(score>=beat?"FRIEND BEATEN!":"TARGET "+beat);
 extras.querySelector("#lab-meta").hidden=!!(r&&r.dayOne&&!beat);
 // Passed or failed colours the kicker (85dc56f6 stranger fix 1); the share buttons fold under their heading (fix 8).
 overPanel.dataset.ppOutcome=r&&r.outcome||"";
 // The next yard, drawn small under the card text, its new piece pulsing (the reason to play the next day).
 document.getElementById("pp-next-yard")?.remove();const ny=trackOn&&TRACK.nextYard?.();
 if(ny&&TRACK.drawYard){const fig=document.createElement("figure"),cv2=document.createElement("canvas"),cap=document.createElement("figcaption");fig.id="pp-next-yard";fig.className="pp-next-yard";
  cv2.setAttribute("role","img");const nz=zh?"zh":"en";cap.textContent=r&&r.dayOne&&ny.id==="m2"?(zh?"明天：第二个道岔":"Tomorrow: a second switch"):(zh?"下一天更难：":"Harder next: ")+ny.teach[nz]; /* fix 2: one line at 320 on the day-1 card */cv2.setAttribute("aria-label",cap.textContent);
  if(d1Beat)cap.hidden=true;fig.append(cv2,cap);overDesc.after(fig);try{TRACK.drawYard(cv2,ny,nz);}catch(e){fig.remove();}}
}
window.finish=function(w,msg,nextLevel){if(!running)return;window.__MWMiniActive=false;const seconds=Math.round((performance.now()-runAt)/1000);event("run_end",{duration:seconds,score:Math.floor(score),won:w?1:0,retries:attempts-1,delivered:id==="parcel-panic"?(window.mwMiniDelivered||0):0,...(window.mwMiniStats||{})});if(seconds>=60)event("over_60s");const k="lab-summary-"+id,prev=JSON.parse(localStorage.getItem(k)||"{}");prev.runs=(prev.runs||0)+1;prev.seconds=(prev.seconds||0)+seconds;prev.retries=(prev.retries||0)+(attempts>1?1:0);localStorage.setItem(k,JSON.stringify(prev));best();previousFinish(w,msg,nextLevel);extras.hidden=false;refreshShare();overPanel.classList.add("lab-completed");goBtn.style.display="none";lastRunSeconds=seconds;lastWin=w;overAt=performance.now();
 // A tap meant for a dock as the run ends must not land on a result-card button: see the click guard below (no
 // pointer-events switch or timer, so a click made once the card is up always reaches its button).
 const ov=document.getElementById("overlay");ov.style.pointerEvents="";cardAt=evNow();paintResult();paintGoal();
 // The card opens at its top: a page scrolled down during play would otherwise leave its title and stars behind the HUD.
 requestAnimationFrame(()=>{if(!overPanel)return;ov.scrollTop=0;overPanel.scrollTop=0;const hb=document.querySelector(".mw-mini-frame-hud")?.getBoundingClientRect(),
  floor=hb&&hb.top<=8&&hb.bottom<innerHeight/2?hb.bottom:0,top=overPanel.getBoundingClientRect().top;if(top<floor+4||top>innerHeight*.6)window.scrollBy(0,top-floor-12);});
replayLabel();replay.onclick=()=>{event("instant_replay");start();};burst(cv.width/2,cv.height*.32,w?"#a4ffde":"#ff8cac",30);vibrate(w?20:40);if(!window.MorrowwishAudio)tone(w?710:230);};
// Result-card click guard: a click whose press began before the card opened is dropped (it was meant for the board),
// and so is a press in the card's first 0.5 s (SPEC-human-pace A2: a tap right as the card appears must not skip it).
// The 0.5 s is measured on the browser's own event clock (e.timeStamp against document.timeline), not performance.now
// or Date, so a frozen or stubbed page clock cannot hold the card shut (the old 400 ms window on the page clock did).
let pressOnCard=false,pressAt=0,cardAt=null;
const evNow=()=>document.timeline&&document.timeline.currentTime!=null?+document.timeline.currentTime:performance.now();
window.addEventListener("pointerdown",e=>{pressOnCard=!extras.hidden;pressAt=e.timeStamp;},true);
over.addEventListener("click",e=>{if(extras.hidden||!e.detail||!e.target?.closest?.("button,a"))return;
 const at=pressOnCard&&pressAt?pressAt:e.timeStamp,early=cardAt!=null&&at-cardAt<500;
 if(!pressOnCard||early){e.preventDefault();e.stopImmediatePropagation();}},true);
// A key pressed while the last parcel lands must not skip the result card.
window.addEventListener("keydown",e=>{if(!running&&!extras.hidden&&(e.key===" "||e.key==="Enter")&&e.target?.tagName!=="BUTTON"){e.preventDefault();if(performance.now()-overAt>700)replay.click();}});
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
G["parcel-panic"]=()=>(trackOn?TRACK:window.MWParcelHub).createMode({seed,event,tone,vibrate,burst,finish:w=>window.finish(w,""),add:n=>window.add(n),info,
 shake:v=>{if(!reduce)shake=Math.max(shake,v);},flash:v=>{if(!reduce)flash=Math.max(flash,v);}});
const factory=G[id];G[id]=()=>{const m=factory();return{init(l){m.init(l);},tick(d){fxTick(d);m.tick(d);},draw(){if(shake){c.save();c.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);}m.draw();
  if(typeof portrait!=="undefined"&&portrait&&id==="flip-dash"){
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
  if(shake)c.restore();},down(x,y){m.down?.(x,y);},up(x,y){m.up?.(x,y);},move(x,y){m.move?.(x,y);},key(k){m.key?.(k);},get sim(){return m.sim;},get layout(){return m.layout;}};};
mode=G[id]();mode.init(1);document.getElementById("best").textContent=localStorage.getItem("arcade-high-"+id)||"0";document.querySelector(".score-chip:last-of-type span")?.textContent;
// Always show the instructions first, even for returning players.
 // No countdown, falling parcels or hazards are advanced until START is clicked.
// Ready-card extras: the map list (switch-track) and the button that switches between switch-track and classic.
let mapBox=null,modeBox=null,modeBtn=null;
// START sits right under the one-line intro and the day list below it, so START DAY 1 is above the fold at 390x844.
if(trackOn){mapBox=document.createElement("div");mapBox.className="pp-track-maps";mapBox.id="pp-track-maps";goBtn.after(mapBox);}
if(hasTrack){modeBox=document.createElement("div");modeBtn=document.createElement("button");modeBtn.type="button";modeBtn.className="lab-secondary pp-track-mode";modeBtn.id="pp-track-mode";
 modeBox.append(modeBtn);(mapBox||goBtn).after(modeBox);modeBtn.onclick=()=>TRACK.setClassic(trackOn);}
// The ? card explains the mode being played.
// The "?" card during a day: a visible close button (tap), Esc and a tap outside the card all resume the same day,
// exactly as RESUME does (running back on, nothing reset). Without it the card could only be left by restarting.
let helpX=null;
function closeHelp(e){if(!helpX)return;if(e){e.preventDefault();e.stopPropagation();}helpX.remove();helpX=null;document.removeEventListener("keydown",helpKey,true);over.removeEventListener("pointerdown",helpOut,true);running=true;over.hidden=true;}
function helpKey(e){if(e.key==="Escape")closeHelp(e);}
function helpOut(e){if(overPanel&&!overPanel.contains(e.target))closeHelp(e);}
if(trackOn)document.getElementById("help").onclick=()=>{const was=running;showInfo();overDesc.textContent=TRACK.ready(language()).desc;if(was){mapBox.hidden=true;modeBox.hidden=true;
 if(!helpX&&overPanel){const zh=language()==="zh",NS="http://www.w3.org/2000/svg",svg=document.createElementNS(NS,"svg"),p=document.createElementNS(NS,"path");
  helpX=document.createElement("button");helpX.type="button";helpX.id="pp-help-close";helpX.setAttribute("aria-label",zh?"关闭，继续这一天":"Close and resume the day");
  helpX.style.cssText="position:absolute;top:8px;right:8px;width:48px;height:48px;min-width:48px;padding:0;border-radius:14px;border:2px solid currentColor;background:#fff8ef;color:#3c2f52;display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:5";
  svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("width","24");svg.setAttribute("height","24");svg.setAttribute("aria-hidden","true");
  p.setAttribute("d","M6 6l12 12M18 6L6 18");p.setAttribute("stroke","currentColor");p.setAttribute("stroke-width","3");p.setAttribute("stroke-linecap","round");svg.append(p);helpX.append(svg);
  if(getComputedStyle(overPanel).position==="static")overPanel.style.position="relative";
  helpX.onclick=closeHelp;overPanel.append(helpX);document.addEventListener("keydown",helpKey,true);over.addEventListener("pointerdown",helpOut,true);
  const go=goBtn.onclick;goBtn.onclick=e=>{if(helpX){helpX.remove();helpX=null;document.removeEventListener("keydown",helpKey,true);over.removeEventListener("pointerdown",helpOut,true);}go&&go(e);};}}};
// The page header and footer describe the classic desk; in switch-track mode they describe the belt. Repainted on every
// language change, during a day too, so the zh page never keeps an English subtitle (and the en page no Chinese one).
function paintTrackChrome(){if(!trackOn)return;const zhL=language()==="zh";
 const sub=document.querySelector(".game-sub"),foot=document.getElementById("status")?.closest("footer")?.lastElementChild;
 if(sub)sub.textContent=zhL?"调度一整天的传送带：切换道岔，把每件包裹送上同色的货车。":"Run the belt for one busy day: flip the switches and send every parcel to the truck of its colour.";
 if(foot&&foot.querySelector("#status")===null)foot.textContent=zhL?"道岔调度 · 共\u00a08\u00a0天":"Switch Yard · 8\u00a0days";}
paintTrackChrome();
window.addEventListener("morrowwish-language-change",paintTrackChrome);
function showTrackReady(){
 TRACK.seed=seed;
 const lang=language(),r=TRACK.ready(lang);
 paintTrackChrome();
 running=false;window.__MWMiniActive=false;over.hidden=false;overPanel.classList.remove("lab-completed");
 document.getElementById("overlay-kicker").textContent=r.kicker;
 overTitle.textContent=lang==="zh"?zhNames[id]:names[id];
 overDesc.textContent=[r.why,r.short||r.desc,r.rule].filter(Boolean).join("\n");document.getElementById("pp-next-yard")?.remove();overPanel.dataset.ppOutcome="";
 // PP1: a new player (day 1 not cleared, r.fresh) gets the goal and START DAY 1 only; the day list, the daily route,
 // overtime and classic mode show once day 1 is cleared.
 TRACK.renderMapList(mapBox,lang,i=>{TRACK.selected=i;window.start();});mapBox.hidden=!!r.fresh;
 goBtn.textContent=r.start;goBtn.style.display="";goBtn.onclick=()=>window.start();
 modeBtn.textContent=r.classic;modeBox.hidden=!!r.fresh;
}
function showReadyScreen(){
 if(trackOn)return showTrackReady();
 const zh=language()==="zh";
 if(modeBtn){modeBtn.textContent=TRACK.ready(zh?"zh":"en").track;modeBox.hidden=false;}
 running=false;window.__MWMiniActive=false;over.hidden=false;overPanel.classList.remove("lab-completed");
 document.getElementById("overlay-kicker").textContent=zh?"玩法说明":"HOW TO PLAY";
 overTitle.textContent=names[id]||document.querySelector(".game-title")?.textContent||id;
 overDesc.textContent=zh?
  (id==="parcel-panic"?"包裹顺着通道滑下来，没人管就会落进下面的装货口。点和包裹同色的装货口"+(matchMedia("(pointer:coarse)").matches?"":"（或按 1、2、3）")+"，把它送对地方。过了金色「×2」标记再分拣，记「完美」。今天有五个班次，退货堆满就收工。":
   id==="flip-dash"?"点击画面或按空格键切换重力，避开粉色障碍。坚持越久，得分越高。":document.body.dataset.instructions):
  (id==="parcel-panic"?"Parcels slide down the lanes and land in the dock below if left alone. Tap the dock with the parcel's colour"+(matchMedia("(pointer:coarse)").matches?"":" (or press 1, 2, 3)")+" to send it there. Sort below the gold ×2 signs for PERFECT. Five shifts today; a full returns pile ends the run.":document.body.dataset.instructions);
 goBtn.textContent=zh?"开始上班":"START SHIFT";
 goBtn.style.display="";
 goBtn.onclick=()=>window.start();
}
showReadyScreen();
window.addEventListener("morrowwish-language-change",()=>{if(!running&&extras.hidden)showReadyScreen()});
})();
