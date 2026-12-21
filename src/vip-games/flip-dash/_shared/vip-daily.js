"use strict";
// Flip Dash VIP: game modes, built on window.FDVIP (vip-meta.js). Text and existing classes only.
// ENDLESS: a fresh course every run (a friend's share link keeps the friend's course).
// DAILY GAUNTLET: today's fixed course, 3 scored attempts per UTC day, then practice runs. It keeps today's best,
// a daily streak (consecutive UTC days with a scored attempt) and pays Sparks for each scored attempt.
(()=>{
const F=window.FDVIP;if(!F)return;
const MAX=3,DAY=86400000,STREAK_CAP=7,REWARD_CAP=150,BEST_BONUS=20;
const params=new URLSearchParams(location.search),friend=params.has("seed")||params.has("beat");
const friendBeat=Math.max(0,parseInt(params.get("beat")||"0",10)||0);
const L=(en,cn)=>F.L(en,cn);
const now=()=>Date.now();
const dayOf=t=>new Date(t).toISOString().slice(0,10);
const today=()=>dayOf(now()),yesterday=()=>dayOf(now()-DAY);
const num=v=>{v=Math.floor(+v);return isFinite(v)&&v>0?v:0;};
const isObj=v=>!!v&&typeof v==="object"&&!Array.isArray(v);
const p=F.profile();
// Today's gauntlet record; a new UTC day starts a fresh one (the streak carries over). Old or broken saves are repaired.
function daily(){
 if(!isObj(p.daily))p.daily={};
 const d=p.daily,t=today();
 if(d.date!==t){d.date=t;d.used=0;d.best=0;d.bestSector=0;d.sparks=0;}
 d.used=Math.min(MAX,num(d.used));d.best=num(d.best);d.bestSector=num(d.bestSector);d.sparks=num(d.sparks);d.streak=num(d.streak);
 if(typeof d.lastDay!=="string")d.lastDay="";
 return d;
}
// The streak is alive if the last scored attempt was today or yesterday.
function streakNow(){const d=daily();return d.lastDay===today()||d.lastDay===yesterday()?d.streak:0;}
function endlessBest(){if(!isObj(p.endlessBest))p.endlessBest={};const e=p.endlessBest;e.score=num(e.score);e.sector=num(e.sector);return e;}
const streakMult=s=>1+.1*(Math.min(Math.max(s,1),STREAK_CAP)-1);
// Sparks for a scored attempt: 15 + 10 per sector reached (up to 8), x1.0 .. x1.6 for a 1 .. 7 day streak,
// +20 for beating an earlier attempt today; at most 150.
function reward(sector,streak,beatEarlier){
 const base=15+10*Math.min(Math.max(sector,1),8);
 return Math.min(REWARD_CAP,Math.round(base*streakMult(streak))+(beatEarlier?BEST_BONUS:0));
}
function resetIn(){
 const t=now(),d=new Date(t),next=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()+1);
 const m=Math.max(1,Math.ceil((next-t)/60000)),h=Math.floor(m/60),mm=m%60;
 return F.zh()?(h?h+" 小时 ":"")+mm+" 分钟":(h?h+"h ":"")+mm+"m";
}
const days=n=>F.zh()?n+" 天":n+(n===1?" DAY":" DAYS");

// Mode: remembered in the profile. A friend's share link opens in Endless (their course) for this visit only.
F.mode=friend?"endless":p.mode==="daily"?"daily":"endless";
let cur=null,last=null,lastSeed="";
function setMode(m){
 if(F.running()||(m!=="daily"&&m!=="endless"))return;
 F.mode=m;p.mode=m;F.save();renderAll();F.emit("mode",{mode:m});
}
const randomSeed=()=>"e"+Math.random().toString(36).slice(2,10);
// Course seed for the next run (upgrade.js reads mods.seed at run init). Daily turns every perk modifier off so the
// Gauntlet is the same course and the same rules for everyone.
F.addMods(()=>{
 if(F.mode==="daily")return{seed:today()+"-gauntlet",startSector:0,startShield:0,steadyChain:0,laserWarn:0};
 return friend?{}:{seed:randomSeed()};
});

F.on("start",data=>{
 const mods=isObj(data)&&isObj(data.mods)?data.mods:{};
 cur={mode:F.mode,seed:typeof mods.seed==="string"?mods.seed:"",day:today(),scored:false,attempt:0};
 lastSeed=cur.seed;
 if(cur.mode==="daily"){
  const d=daily();
  // The attempt is used when the run starts, so restarting a bad run still costs it.
  if(d.used<MAX){
   d.used++;cur.scored=true;cur.attempt=d.used;
   if(d.lastDay!==cur.day){d.streak=d.lastDay===yesterday()?d.streak+1:1;d.lastDay=cur.day;}
   F.save();
  }
 }
 renderAll();
});

F.on("death",run=>{
 if(!cur)return;
 const scoreEl=document.getElementById("score");
 const score=num(scoreEl&&scoreEl.textContent),sector=num(isObj(run)&&run.sector)||1;
 const r={mode:cur.mode,scored:cur.scored,attempt:cur.attempt,score,sector,reward:0,newBest:false,prevBest:0,streak:0,mult:1};
 if(cur.mode==="daily"){
  const d=daily(),same=d.date===cur.day;
  if(cur.scored){
   r.prevBest=same?d.best:0;r.newBest=score>r.prevBest;
   if(same){if(score>d.best)d.best=score;if(sector>d.bestSector)d.bestSector=sector;}
   r.streak=streakNow();r.mult=streakMult(r.streak);
   r.reward=reward(sector,r.streak,r.newBest&&r.prevBest>0);
   if(same)d.sparks+=r.reward;
   F.save();F.award(r.reward,"daily");
  }else r.prevBest=d.best;
 }else{
  const e=endlessBest();r.prevBest=e.score;r.newBest=score>e.score;
  if(score>e.score)e.score=score;if(sector>e.sector)e.sector=sector;F.save();
 }
 last=r;cur=null;renderAll();
});

// Share links carry the seed of the course actually played (a random Endless course or today's Gauntlet),
// so a friend who opens the link plays the same course. A friend-link run keeps the link's seed.
const share=window.MorrowwishSocialShare;
if(isObj(share)&&typeof share.render==="function"&&typeof share.open==="function"){
 const fix=o=>!isObj(o)||typeof o.url!=="string"||!lastSeed||!/[?&]seed=/.test(o.url)?o:{...o,url:o.url.replace(/([?&]seed=)[^&#]*/,"$1"+encodeURIComponent(lastSeed))};
 const render0=share.render,open0=share.open;
 share.render=(el,o)=>render0(el,fix(o));share.open=o=>open0(fix(o));
}

// Panels: the mode switch (real buttons, 44 px minimum) and a few text rows. Built once, then only their text changes.
function el(tag,cls){const e=document.createElement(tag);if(cls)e.className=cls;return e;}
function makeSwitch(host,onResult){
 const wrap=el("div","lab-buttons");wrap.setAttribute("role","group");
 const make=m=>{const b=el("button");b.type="button";b.setAttribute("style","min-height:44px;min-width:44px");b.onclick=()=>setMode(m);return b;};
 const head=el("div"),rows=el("div"),bE=make("endless"),bD=make("daily");
 wrap.append(bE,bD);
 if(onResult)host.append(rows,head,wrap);else host.append(wrap,rows);
 return{wrap,head,rows,bE,bD,onResult};
}
function paintSwitch(s){
 const locked=F.running();
 for(const [b,m] of [[s.bE,"endless"],[s.bD,"daily"]]){
  const on=F.mode===m;
  b.textContent=(on?"● ":"○ ")+(m==="daily"?L("DAILY GAUNTLET","每日挑战"):L("ENDLESS","无尽模式"));
  b.className=on&&!s.onResult?"lab-primary":"lab-secondary";
  b.setAttribute("aria-pressed",on?"true":"false");b.disabled=locked;
 }
 s.wrap.setAttribute("aria-label",L("Game mode","游戏模式"));
 s.head.textContent=s.onResult?L("NEXT RUN","下一局模式"):"";
}
function setRows(s,list){
 s.rows.replaceChildren(...list.map((t,i)=>{const d=el(i?"div":"strong");d.textContent=t;if(!i){const w=el("div");w.append(d);return w;}return d;}));
}
// F.panel() places the panel at once and that emits "panels", which calls back here: build each panel only once.
let startUI=null,resultUI=null,building=false;
function ui(){
 if(building)return;building=true;
 try{
  if(!startUI){const h=F.panel("start","fd-daily",10);if(h)startUI=makeSwitch(h,false);}
  if(!resultUI){const h=F.panel("result","fd-daily-result",10);if(h)resultUI=makeSwitch(h,true);}
 }finally{building=false;}
}
function paintStart(){
 if(!startUI)return;paintSwitch(startUI);
 const rows=[];
 if(F.mode==="daily"){
  const d=daily(),left=MAX-d.used,s=streakNow();
  rows.push(L("DAILY GAUNTLET · TODAY'S FIXED COURSE · PERKS OFF","每日挑战 · 今日固定赛道 · 天赋关闭"));
  rows.push(L("ATTEMPTS LEFT "+left+"/"+MAX+" · TODAY'S BEST "+d.best+(d.bestSector?" (SECTOR "+d.bestSector+")":""),
   "今日剩余 "+left+"/"+MAX+" 次 · 今日最佳 "+d.best+" 分"+(d.bestSector?"（第 "+d.bestSector+" 区）":"")));
  rows.push(L("STREAK ","连续挑战 ")+days(s)+(s&&d.lastDay!==today()?L(" · PLAY TODAY TO KEEP IT"," · 今天玩一局保持连续"):"")+" · "+L("RESETS IN ","重置倒计时 ")+resetIn());
  rows.push(left?L("SPARKS PER ATTEMPT: SECTOR x STREAK BONUS (UP TO x1.6)","每次挑战奖励火花：区域越远、连续天数越多越高（最高 x1.6）")
   :L("ALL "+MAX+" ATTEMPTS USED · RUNS NOW ARE PRACTICE (UNSCORED)","今日 "+MAX+" 次已用完 · 现在是练习局（不计分）"));
 }else{
  const e=endlessBest();
  rows.push(friend?L("ENDLESS · YOUR FRIEND'S COURSE","无尽模式 · 好友的赛道"):L("ENDLESS · A FRESH COURSE EVERY RUN","无尽模式 · 每局全新赛道"));
  if(friend)rows.push(friendBeat?L("FRIEND CHALLENGE: BEAT "+friendBeat+" POINTS","好友挑战：超过 "+friendBeat+" 分"):L("FRIEND CHALLENGE: SAME COURSE AS YOUR FRIEND","好友挑战：与好友同一赛道"));
  rows.push(e.score?L("YOUR BEST "+e.score+" · BEST SECTOR "+e.sector,"个人最佳 "+e.score+" 分 · 最远第 "+e.sector+" 区"):L("NO ENDLESS RUN YET","还没有无尽模式记录"));
 }
 if(F.running())rows.push(L("THE MODE IS LOCKED DURING A RUN","比赛中不能切换模式"));
 setRows(startUI,rows);
}
function paintResult(){
 if(!resultUI)return;paintSwitch(resultUI);
 const r=last,rows=[];
 if(r&&r.mode==="daily"){
  const d=daily(),left=MAX-d.used;
  if(r.scored){
   rows.push(L("DAILY GAUNTLET · ATTEMPT "+r.attempt+"/"+MAX,"每日挑战 · 第 "+r.attempt+"/"+MAX+" 次"));
   rows.push(r.newBest?L("NEW DAILY BEST! "+r.score+(r.prevBest?" (WAS "+r.prevBest+")":""),"今日新纪录！"+r.score+" 分"+(r.prevBest?"（原 "+r.prevBest+"）":""))
    :L(r.score+" POINTS · TODAY'S BEST "+d.best,r.score+" 分 · 今日最佳 "+d.best));
   rows.push(L("+"+r.reward+" SPARKS · DAILY REWARD (SECTOR "+r.sector+", STREAK x"+r.mult.toFixed(1)+")","+"+r.reward+" 火花 · 每日奖励（第 "+r.sector+" 区，连续 x"+r.mult.toFixed(1)+"）"));
   rows.push(L("ATTEMPTS LEFT "+left+"/"+MAX+" · STREAK ","今日剩余 "+left+"/"+MAX+" 次 · 连续 ")+days(r.streak));
  }else{
   rows.push(L("DAILY GAUNTLET · PRACTICE RUN (NOT SCORED)","每日挑战 · 练习局（不计分）"));
   rows.push(L(r.score+" POINTS · TODAY'S BEST "+d.best,r.score+" 分 · 今日最佳 "+d.best));
  }
  if(!left)rows.push(L("Come back tomorrow for a new Gauntlet (in "+resetIn()+")","明天再来挑战新的赛道（"+resetIn()+"后）"));
 }else if(r){
  const e=endlessBest();
  rows.push(friend?L("ENDLESS · YOUR FRIEND'S COURSE","无尽模式 · 好友的赛道"):L("ENDLESS","无尽模式"));
  rows.push(r.newBest&&r.prevBest?L("NEW ENDLESS BEST! "+r.score+" (WAS "+r.prevBest+")","无尽模式新纪录！"+r.score+" 分（原 "+r.prevBest+"）")
   :L(r.score+" POINTS · YOUR BEST "+e.score+" · BEST SECTOR "+e.sector,r.score+" 分 · 个人最佳 "+e.score+" 分 · 最远第 "+e.sector+" 区"));
 }
 setRows(resultUI,rows);
}
// The bar above the canvas: in Daily, a Gauntlet line replaces upgrade.js's seed row, which is hidden, not removed.
// Endless says it is a fresh course; a friend link shows the original bar. Other children of the bar are left alone.
const bar=el("span");bar.id="fd-daily-bar";
function paintBar(){
 const g=document.querySelector(".lab-daily");if(!g)return;
 const seedRow=[...g.children].find(x=>x!==bar&&x.querySelector&&x.querySelector("strong"));
 if(F.mode==="daily"){
  const d=daily(),inRun=cur&&cur.mode==="daily";
  const practice=inRun?!cur.scored:d.used>=MAX,n=inRun?cur.attempt:d.used+1;
  bar.textContent=L("DAILY GAUNTLET","每日挑战")+" · "+(practice?L("PRACTICE ("+MAX+"/"+MAX+" USED)","练习（"+MAX+"/"+MAX+" 次已用）"):L("ATTEMPT "+n+"/"+MAX,"第 "+n+"/"+MAX+" 次"))+" · "+L("BEST ","最佳 ")+d.best;
  if(bar.parentNode!==g){if(seedRow)seedRow.before(bar);else g.prepend(bar);}
  if(seedRow)seedRow.hidden=true;
 }else if(!friend){
  // Endless plays a fresh course each run, so the bar must not claim the daily seed.
  bar.textContent=L("ENDLESS · A FRESH COURSE EVERY RUN","无尽模式 · 每局新赛道");
  if(bar.parentNode!==g){if(seedRow)seedRow.before(bar);else g.prepend(bar);}
  if(seedRow)seedRow.hidden=true;
 }else{
  if(bar.parentNode)bar.remove();
  if(seedRow)seedRow.hidden=false;
 }
}
function renderAll(){ui();paintStart();paintResult();paintBar();}
F.on("panels",renderAll);
// upgrade.js re-renders the bar on a language change; repaint after it.
F.on("language",()=>setTimeout(renderAll,0));
window.addEventListener("morrowwish-language-change",renderAll);
// Keep the countdown and the day rollover current while a card is showing.
setInterval(()=>{if(!F.running())renderAll();},30000);
renderAll();
})();
