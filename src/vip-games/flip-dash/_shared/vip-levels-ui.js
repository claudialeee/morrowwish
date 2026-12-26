"use strict";
// Flip Dash VIP gravity core: level select, view switch (LEVELS / CLASSIC), skins, level result card.
// Built on window.FDVIP (vip-meta.js). Text panels with the game's existing classes (lab-buttons, lab-primary,
// lab-secondary, lab-meta) and real buttons of 44 px or more; inline CSS is layout only. It draws nothing.
// Progress: FDVIP.profile().levels = {best:{L01:[s1,s2,s3,cleared]}, time:{L01:38.7}, skin, view, pick}; stars are
// kept per star, the best across tries; time is the fastest clear (as level-end gives it, rounded up to 0.1 s).
// DAILY LEVEL: profile.levels.daily = {day, id (today's pick), last (UTC day of the last daily clear), streak}. It consumes window.FD_LEVELS, window.__fdMode / __fdModeName, window.__flipDashLevels
// and the "level-end" event; it provides FDVIP.levelStart(), FDVIP.skin() and FDVIP.levelsUI.
// The upright LEVELS field (A8, assets/vip/gravity-field-portrait.png, 1080x1920): loaded here and handed to the
// levels factory through FDVIP.fieldArt() once it has loaded; until then (or if it fails) the field is the public one.
if(typeof Image==="function"){const im=new Image(),src=document.currentScript&&document.currentScript.src;let ok=false;im.onload=()=>{ok=im.naturalWidth>0;};
 im.src=String(src||location.href).replace(/[^/?#]*([?#].*)?$/,"")+"../assets/vip/gravity-field-portrait.png";if(window.FDVIP)window.FDVIP.fieldArt=()=>ok?im:null;}
(()=>{
const F=window.FDVIP;if(!F)return;
const L=(en,cn)=>F.L(en,cn);
const VIEWS=["levels","classic"];
const CLASSIC_PANELS=["fd-daily","fd-daily-result","fd-missions","fd-missions-result","fd-perks","fd-perks-result","fd-vip-dash"];
const isObj=v=>!!v&&typeof v==="object"&&!Array.isArray(v);
const levels=()=>Array.isArray(window.FD_LEVELS)?window.FD_LEVELS:[];
function skins(){const e=window.__flipDashLevels,a=isObj(e)&&Array.isArray(e.skins)?e.skins:null;
 if(a&&a.length)return a;return Array.isArray(window.FDGRAVITY_SKINS)?window.FDGRAVITY_SKINS:[];}
const engineOk=()=>typeof window.__fdMode==="function";
const ready=()=>engineOk()&&levels().length>0;
const words=n=>isObj(n)?L(String(n.en||""),String(n.cn||n.en||"")):String(n||"");
const nameOf=i=>{const v=levels()[i];return v?words(v.name)||String(v.id||""):"";};
const idOf=i=>{const v=levels()[i];return v&&typeof v.id==="string"?v.id:"";};
const secs=t=>{t=+t;return isFinite(t)?String(Math.round(t*10)/10):"?";};
// A run's time as the engine shows it everywhere else (HUD, status line, the card's meta line): its timeText().
const runSecs=t=>{t=+t;if(!isFinite(t))return "?";try{const e=window.__flipDashLevels;if(e&&typeof e.timeText==="function")return e.timeText(t);}catch(e){}return t.toFixed(1);};
const starsIn=v=>{let n=0;for(const o of (v&&Array.isArray(v.objects)?v.objects:[]))if(o&&o.t==="star")n++;return n;};
// Star counts fill from the left (2 stars reads ★★☆, never ★☆★); which goal earned each star is in the goal list (director, flip-dash-7).
const starText=b=>{const n=(b[0]?1:0)+(b[1]?1:0)+(b[2]?1:0);return "★".repeat(n)+"☆".repeat(3-n);};

// Saved progress, repaired for old or broken saves.
function prog(){
 const p=F.profile();if(!isObj(p.levels))p.levels={};
 const s=p.levels;if(!isObj(s.best))s.best={};
 for(const k of Object.keys(s.best)){const v=Array.isArray(s.best[k])?s.best[k]:[];
  const b=[!!v[0],!!v[1],!!v[2],!!v[3]];if(b[0]||b[1]||b[2])b[3]=true;s.best[k]=b;}
 if(!isObj(s.time))s.time={};
 for(const k of Object.keys(s.time)){const v=+s.time[k];if(isFinite(v)&&v>0)s.time[k]=v;else delete s.time[k];}
 if(!VIEWS.includes(s.view))s.view="levels";
 if(typeof s.skin!=="string")s.skin="";
 s.pick=Math.max(0,Math.floor(+s.pick)||0);
 if(!isObj(s.daily))s.daily={};const d=s.daily;
 for(const k of ["day","id","last"])if(typeof d[k]!=="string")d[k]="";
 d.streak=Math.max(0,Math.floor(+d.streak)||0);
 return s;
}
const bestOf=id=>prog().best[id]||[false,false,false,false];
const timeOf=id=>prog().time[id]||0;
// Best clear time and the time-star target: "best 38.7 s · target 37.7 s"; before a first clear only the target.
// First play round 2: the target only where time earns a star (not on guided L02 or easy L03, where it never counts).
function timeParts(i){const v=levels()[i]||{},bt=timeOf(idOf(i)),lim=+v.timeLimit,out=[],noT=!v.daily&&!v.rule&&(Array.isArray(v.guide)||v.safe===true||v.easy===true);
 if(bt>0)out.push(L("best "+runSecs(bt)+" s","最佳 "+runSecs(bt)+" 秒"));
 if(!noT&&isFinite(lim)&&lim>0)out.push(L("target "+secs(lim)+" s","目标 "+secs(lim)+" 秒"));
 return out;}
const timeLine=i=>timeParts(i).join(" · ");
const countOf=b=>(b[0]?1:0)+(b[1]?1:0)+(b[2]?1:0);
function total(){const list=levels(),best=prog().best;let n=0;
 if(list.length){for(let i=0;i<list.length;i++)n+=countOf(best[idOf(i)]||[]);}
 else for(const k of Object.keys(best))n+=countOf(best[k]);
 return n;}
const maxStars=()=>levels().length*3;
const unlocked=i=>i===0||(i>0&&i<levels().length&&!!bestOf(idOf(i-1))[3]);
// The chosen level: the saved pick when it is unlocked, else the furthest unlocked level.
function pick(){const n=levels().length;if(!n)return 0;let i=Math.min(prog().pick,n-1);
 while(i>0&&!unlocked(i))i--;return i;}
// Plan (f): the progression strip, "★ 3 / 10 → NEW COLOUR": the stars toward the next locked runner colour, or ""
// when every colour is open.
function nextColour(){const t=total(),x=skinList().find(k=>!k.open);return x?L("★ "+t+" / "+x.need+" → NEW COLOUR","★ "+t+" / "+x.need+" → 新配色"):"";}
function skinList(){const t=total(),cur=prog().skin,out=[];
 skins().forEach((k,i)=>{if(!isObj(k))return;const need=Math.max(0,Math.floor(+k.need)||0),id=String(k.id||i);
  out.push({k,id,need,open:i===0||t>=need,on:false});});
 let on=null;for(const x of out)if(x.open&&x.id===cur){on=x;break;}
 if(!on&&out.length)on=out[0];if(on)on.on=true;
 return out;}
// DAILY LEVEL: one unlocked level per UTC day, the same pick for players with the same levels open (a hash of the
// date over the unlocked levels), kept for the whole day once picked. Its run is that level at speed x1.1, and a
// clear earns the daily star (once a day) and grows the daily streak (consecutive UTC days with a daily clear).
// A daily run leaves the level's own stars, best time and the map pick as they were.
const DAY=86400000,DAILY_SPEED=1.1;
const dayOf=t=>new Date(t).toISOString().slice(0,10);
const today=()=>dayOf(Date.now()),yesterday=()=>dayOf(Date.now()-DAY);
function hashDay(t){let h=2166136261;for(let k=0;k<t.length;k++){h^=t.charCodeAt(k);h=Math.imul(h,16777619);}return h>>>0;}
function daily(){const n=levels().length;if(!n)return null;
 const d=prog().daily,t=today();let i=d.day===t&&d.id?levels().findIndex(v=>v&&v.id===d.id):-1;
 if(i<0||!unlocked(i)){const open=[];for(let k=0;k<n;k++)if(unlocked(k))open.push(k);
  i=open[hashDay(t)%open.length];d.day=t;d.id=idOf(i);F.save();}
 return{index:i,id:idOf(i),done:d.last===t,streak:d.last===t||d.last===yesterday()?d.streak:0};}
// The daily run's level: a copy of the level with the speed twist (the level data itself is not changed).
const dailyCopy=v=>Object.assign({},v,{daily:true,speed:Math.round((isFinite(+v.speed)&&+v.speed>0?+v.speed:320)*DAILY_SPEED*10)/10});
const view=()=>prog().view;
// Panels follow the chosen view only when the level engine is there; without it PLAY still plays CLASSIC.
const shownView=()=>view()==="levels"&&ready()?"levels":"classic";

// The level a run plays: the engine plays FD_LEVELS[levelStart()+(l-1)], and game.js's NEXT LEVEL raises l without
// calling start(). So every start() (level 1 again) sets the base: the chosen level from the start card, the level
// just played on RETRY, the level being played on a restart mid-run, or a level picked on the result card.
// dailyWant: the pending start is the daily run; dailyLive: the run under way (until its level-end) is the daily one.
let base=pick(),want=null,last=null,dailyWant=false,dailyLive=false;
const resultShown=()=>{const ex=document.querySelector(".lab-extra");return !!ex&&!ex.hidden;};
function playing(){try{const s=window.__flipDashLevels&&window.__flipDashLevels.state;if(s&&Number.isInteger(s.index))return s.index;}catch(e){}return base;}
F.levelStart=()=>{const n=levels().length;return n?Math.min(Math.max(0,base),n-1):0;};
F.skin=()=>{const on=skinList().find(x=>x.on);return on?on.k:null;};
// A daily run starts the same way with one change: while start() runs (the engine reads window.FD_LEVELS when the run
// starts, at level 1), FD_LEVELS is a copy whose daily entry is the x1.1 speed copy; the real list is back right after.
const start0=window.start;
if(typeof start0==="function")window.start=function(){
 replayView="";let dl=false;
 if(view()==="levels"){
  if(want!=null){base=want;dl=dailyWant;}else if(F.running()){base=playing();dl=dailyLive;}
  else if(resultShown()&&last){base=last.index;dl=!!last.daily;}else base=pick();
  want=null;dailyWant=false;}
 const list=window.FD_LEVELS;dailyLive=dl&&ready()&&base>=0&&base<list.length&&isObj(list[base]);
 if(dailyLive){const copy=list.slice();copy[base]=dailyCopy(list[base]);window.FD_LEVELS=copy;}
 let out;try{out=start0.apply(this,arguments);}finally{if(dailyLive)window.FD_LEVELS=list;}
 fitBoard();return out;
};
// The level index of the daily run now playing (its speeded copy lives only in the engine), else -1; the music reads it.
F.dailyLevel=()=>dailyLive?base:-1;
// Desktop (mouse) fit: when a run starts, scroll just enough that the whole board is on screen (Q1 item 4: at
// 1280x860 the board's bottom rail sat below the fold). Phones keep their own layout.
function fitBoard(){try{if(!window.matchMedia||!window.matchMedia("(pointer:fine)").matches)return;
 setTimeout(()=>{const cv=document.getElementById("game");if(!cv)return;const r=cv.getBoundingClientRect(),vh=window.innerHeight;
  if(r.height>vh)return;const need=r.bottom>vh-6?r.bottom-vh+6:r.top<0?r.top-6:0;if(need)window.scrollBy(0,need);},40);}catch(e){}}
// Desktop: the capped canvas leaves empty play area at its sides. A mouse press there is passed on to
// the canvas (clamped to its edge), so the whole play area still flips as before the cap. Phones keep their own path.
(function(){let fwd=false;const cvOf=()=>document.getElementById("game"),fine=()=>window.matchMedia&&window.matchMedia("(pointer:fine)").matches;
 const pass=(type,e)=>{const cv=cvOf();if(!cv)return;const r=cv.getBoundingClientRect();
  try{cv.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:e.pointerId,pointerType:e.pointerType,isPrimary:true,button:e.button,buttons:e.buttons,
   clientX:Math.max(r.left+1,Math.min(r.right-1,e.clientX)),clientY:Math.max(r.top+1,Math.min(r.bottom-1,e.clientY))}));}catch(_){}};
 document.addEventListener("pointerdown",e=>{const cv=cvOf();if(!cv||e.target!==cv.parentElement||!fine()||!F.running()||document.documentElement.classList.contains("fd-inline-portrait"))return;
  e.preventDefault();fwd=true;pass("pointerdown",e);});
 window.addEventListener("pointerup",e=>{if(!fwd)return;fwd=false;pass("pointerup",e);});})();
// Show the chosen level (and skin) behind the start card: the engine restarts it at level 1.
function toEngine(){
 if(F.running()||!engineOk())return;
 // On the result card the base stays, so its NEXT LEVEL (level+1 on the same base) still plays the next level.
 const v=view();if(v==="levels"&&!resultShown())base=pick();
 try{window.__fdMode(shownView());}catch(e){console.error("fd-levels",e);}
}

function setView(v){
 if(F.running()||!VIEWS.includes(v))return;
 const s=prog(),was=s.view;s.view=v;F.save();
 if(was!==v){restoreBar();toEngine();if(resultShown())replayAs(v);}
 F.setView&&F.setView(shownView());
 render();F.emit("view",{view:v});
}
function select(i){
 i=Math.floor(+i);if(F.running()||!(i>=0&&i<levels().length)||!unlocked(i))return;
 // A pick is not a pending start: on the result card only the map's own PLAY LEVEL button plays it, so RETRY and
 // NEXT LEVEL keep playing the level they name.
 prog().pick=i;F.save();want=null;toEngine();render();
}
function selectSkin(id){
 if(F.running())return;const x=skinList().find(k=>k.id===id);if(!x||!x.open)return;
 prog().skin=id;F.save();toEngine();render();
}
// After a view switch on the result card, its replay button starts a fresh run in the new view (not NEXT LEVEL).
let replayView="";
function replayAs(v){const r=document.getElementById("lab-again");if(!r)return;
 replayView=v;if(v==="levels")want=pick();r.onclick=()=>window.start();paintReplay();}
// After a daily run the replay button plays the daily level again (never NEXT LEVEL: the next level may still be locked).
function paintReplay(){const r=document.getElementById("lab-again");if(!r)return;
 if(!replayView){if(last&&last.daily&&resultShown()&&shownView()==="levels"){setText(r,L("↻ DAILY AGAIN","↻ 再玩每日关卡"));r.onclick=()=>window.start();}return;}
 r.textContent=replayView==="levels"?L("▶ PLAY LEVEL "+(pick()+1),"▶ 开始第 "+(pick()+1)+" 关"):L("▶ PLAY CLASSIC","▶ 开始经典模式");}

// Results: best per star across tries; stars count only on a run that reaches the finish.
// cardHold: until then (0.5 s after a clear or a loss) the card ignores Space / Enter and a tap on its backdrop; auto-repeat of a
// held Space / Enter never presses a card button. Both only while the card is up (not running), never in the next run.
let cardHold=0;
window.addEventListener("keydown",e=>{if(!F.running()&&(e.key===" "||e.key==="Enter")&&(Date.now()<cardHold||e.repeat)){e.preventDefault();e.stopImmediatePropagation();}},true);
window.addEventListener("pointerdown",e=>{if(!F.running()&&Date.now()<cardHold&&e.target===document.getElementById("overlay"))e.stopImmediatePropagation();},true);
F.on("level-end",d=>{
 if(!isObj(d))return;
 if(UI)UI.more=false;document.documentElement.classList.remove("fd-share-open");
 // A clear card holds Space / Enter and backdrop taps for 0.5 s (see cardHold), so input still going from the run cannot
 // skip it. Its buttons stay live: a touch tap on NEXT LEVEL acts at once (stranger en #045: a tap inside the old 0.5 s
 // button hold did nothing).
 // Human pace (A2): the loss card holds them too (a tap still going from the run closed it at once).
 cardHold=Date.now()+500;
 const list=levels();let i=-1;
 if(typeof d.id==="string")for(let k=0;k<list.length;k++)if(list[k]&&list[k].id===d.id){i=k;break;}
 if(i<0&&Number.isInteger(d.index)&&d.index>=0&&d.index<list.length)i=d.index;
 const id=typeof d.id==="string"&&d.id?d.id:idOf(i);const wasDaily=dailyLive;dailyLive=false;if(!id||i<0)return;
 if(wasDaily){endDaily(d,i,id);return;}
 const totalBefore=total(),openBefore=skinList().map(x=>x.open),nextBefore=i+1<list.length&&unlocked(i+1);
 const before=bestOf(id).slice(),cleared=!!d.cleared,st=Array.isArray(d.stars)?d.stars:[];
 const got=[0,1,2].map(k=>cleared&&!!st[k]);
 const after=[before[0]||got[0],before[1]||got[1],before[2]||got[2],before[3]||cleared];
 const s=prog();s.best[id]=after;s.pick=cleared&&i+1<list.length?i+1:i;
 // A rewound clear (guided levels 1-2: a crash took the run back, erasing its crash seconds) sets no best time.
 const tm=+d.time,timeBefore=+s.time[id]||0,rw=d.rewound===true;if(cleared&&!rw&&isFinite(tm)&&tm>0&&!(s.time[id]>0&&s.time[id]<=tm))s.time[id]=tm;
 F.save();
 const newSkins=[];skinList().forEach((x,k)=>{if(x.open&&!openBefore[k])newSkins.push(x.k);});
 // fd-8: the teaching forks passed with no tap (1-9, at most 5), as level-end reports them.
 const forksOf=m=>{const o=[];if(Array.isArray(m))for(const n of m)if(Number.isInteger(n)&&n>0&&n<10&&o.length<5)o.push(n);return o;};
 last={index:i,id,cleared,got,before,after,time:+d.time,starsGot:Math.max(0,Math.floor(+d.starsGot)||0),
  starsTotal:Number.isInteger(d.starsTotal)?d.starsTotal:starsIn(list[i]),shieldTouched:!!d.shieldTouched,helped:d.helped===true,air:d.air===false?false:d.air===true?true:undefined,missed:forksOf(d.missed),rewound:rw,crashes:Array.isArray(d.crashes)?d.crashes.slice(-20):[],
  newBest:countOf(after)>countOf(before)||(after[3]&&!before[3]),totalBefore,total:total(),
  nextOpened:cleared&&i+1<list.length&&!nextBefore,hasNext:i+1<list.length,newSkins,fromCp:!!d.checkpoint,assisted:d.assist===true,canResume:!cleared&&!!d.canResume,fork:d.fork===true,railBoost:d.railBoost===true,cause:["laser","beam","beams","block"].includes(d.cause)?d.cause:"",
  ghostNew:cleared&&d.ghostNew===true,ghostBest:Number.isFinite(d.ghostBest)?d.ghostBest:null};
 // beatBest: a level cleared before, cleared again with more stars or faster than its stored best time (a first
 // clear is not one; the ghost is not used, since assisted, checkpoint and rewound clears save none).
 last.bestTime=cleared&&!rw&&timeBefore>0&&isFinite(tm)&&tm>0&&tm<timeBefore;
 last.beatBest=!!before[3]&&cleared&&(countOf(after)>countOf(before)||last.bestTime);
 // newBestLine: the card says NEW BEST TIME only for a time that beats the stored best, or for a first clear that set
 // the ghost (a rewound, assisted or checkpoint clear sets none).
 last.newBestLine=last.bestTime||last.ghostNew&&!(timeBefore>0);
 replayView="";render();
 // The result card opens at its top (heading, FROM CHECKPOINT, RETRY in view): the overlay and its panel are put back
 // to the top while the card fills in, and FROM CHECKPOINT takes the focus without scrolling.
 for(const ms of [0,60,250])setTimeout(cardTop,ms);
});
function cardTop(){const o=document.getElementById("overlay");if(!o||o.hidden)return;o.scrollTop=0;
 const p=o.querySelector(".overlay-panel");if(p)p.scrollTop=0;
 const u=UI;if(u&&u.cpBtn&&!u.cpBtn.hidden&&u.cpBtn.focus)u.cpBtn.focus({preventScroll:true});}

function endDaily(d,i,id){
 const list=levels(),cleared=!!d.cleared,st=Array.isArray(d.stars)?d.stars:[],dd=prog().daily,t=today();let first=false;
 if(cleared&&dd.last!==t){dd.streak=dd.last===yesterday()?dd.streak+1:1;dd.last=t;first=true;F.save();}
 const b=bestOf(id).slice(),x=daily();
 last={index:i,id,cleared,daily:true,dailyFirst:first,streak:x?x.streak:0,got:[0,1,2].map(k=>cleared&&!!st[k]),before:b,after:b,
  time:+d.time,starsGot:Math.max(0,Math.floor(+d.starsGot)||0),starsTotal:Number.isInteger(d.starsTotal)?d.starsTotal:starsIn(list[i]),
  shieldTouched:!!d.shieldTouched,newBest:false,totalBefore:total(),total:total(),nextOpened:false,hasNext:i+1<list.length,newSkins:[]};
 replayView="";render();
 for(const ms of [0,60,250])setTimeout(cardTop,ms);
}

// DOM: built once, then only texts and states change (focus stays put).
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
function btn(cls,lay){const b=el("button",cls);b.type="button";b.setAttribute("style","min-height:44px;min-width:44px;"+(lay||""));return b;}
function setText(e,t){if(e.textContent!==t)e.textContent=t;}
// First play round 2 (320 px): a row breaks only between its " · " parts and its speaker clauses. Each short part
// (<= 28 units, a CJK character counts 2) stays on one line; text-wrap:pretty keeps a last word from standing alone.
function segs(t){const out=[];t.split(" · ").forEach((p,i)=>{if(i)out.push(" · ");
 for(const c of p.replace(/』(?=.)/g,"』\u0001").replace(/" (?=[A-Z])/g,'" \u0001').split("\u0001")){let w=0;for(const ch of c)w+=ch.codePointAt(0)>0x2e7f?2:1;
  if(w>28)out.push(c);else{const s=el("span",null,c);s.setAttribute("style","white-space:nowrap");out.push(s);}}});return out;}
function segText(e,t){if(e.dataset.k===t)return;e.dataset.k=t;e.replaceChildren(...segs(t));}
function rows(host,list){const k=list.join("\n");if(host.dataset.k===k)return;host.dataset.k=k;
 host.replaceChildren(...list.map((t,i)=>{const d=el("div");if(i===0&&t){const b=el("strong");segText(b,t);d.append(b);}else segText(d,t);
  d.setAttribute("style","margin:3px 0;line-height:1.35;text-wrap:pretty");return d;}));}
const GRID="display:grid;grid-template-columns:repeat(5,minmax(44px,1fr));gap:6px;margin:8px 0";
const WRAP="flex-wrap:wrap;gap:8px;margin:8px 0";
function makeSwitch(host){
 const wrap=el("div","lab-buttons");wrap.setAttribute("role","group");wrap.setAttribute("style",WRAP);
 const bL=btn("","flex:1 1 40%"),bC=btn("","flex:1 1 40%");bL.onclick=()=>setView("levels");bC.onclick=()=>setView("classic");
 wrap.append(bL,bC);host.append(wrap);return{wrap,bL,bC};
}
function paintSwitch(s){
 const v=view(),busy=F.running();
 for(const [b,m] of [[s.bL,"levels"],[s.bC,"classic"]]){const on=v===m;
  setText(b,(on?"● ":"○ ")+(m==="levels"?L("LEVELS","关卡模式"):L("CLASSIC","经典模式")));
  b.className=on?"lab-primary":"lab-secondary";b.setAttribute("aria-pressed",on?"true":"false");b.disabled=busy;}
 s.wrap.setAttribute("aria-label",L("Game view","玩法"));
}
function makeGrid(host){const g=el("div","lab-buttons");g.setAttribute("role","group");g.setAttribute("style",GRID);host.append(g);return{g,btns:[]};}
function paintGrid(o){
 const n=levels().length,cur=pick(),busy=F.running();
 if(o.btns.length!==n){o.btns=[];for(let i=0;i<n;i++){const b=btn("","padding:6px 2px;line-height:1.2;overflow-wrap:anywhere");b.dataset.level=String(i);
  // number, stars, then best time and target as two short lines that wrap inside the tile (it never widens).
  b.onclick=()=>select(i);b.append(el("strong"),el("br"),el("small"),el("br"),el("small"),el("br"),el("small"));o.btns.push(b);}o.g.replaceChildren(...o.btns);}
 o.g.setAttribute("aria-label",L("Levels","关卡"));
 o.btns.forEach((b,i)=>{const open=unlocked(i),bs=bestOf(idOf(i)),boss=!!(levels()[i]&&levels()[i].boss);
  setText(b.children[0],String(i+1)+(boss?" "+L("BOSS","首领"):""));
  setText(b.children[2],open?starText(bs):L("LOCKED","未解锁"));
  const tp=open?timeParts(i):[];
  for(let k=0;k<2;k++){const br=b.children[3+2*k],sm=b.children[4+2*k],on=k<tp.length;setText(sm,on?tp[k]:"");
   if(br.hidden===on)br.hidden=!on;if(sm.hidden===on)sm.hidden=!on;}
  b.className=i===cur?"lab-primary":"lab-secondary";b.disabled=busy||!open;
  b.setAttribute("aria-pressed",i===cur?"true":"false");
  b.setAttribute("aria-label",L("Level "+(i+1)+" "+nameOf(i)+", ","第 "+(i+1)+" 关 "+nameOf(i)+"，")
   +(open?L(countOf(bs)+" of 3 stars",countOf(bs)+"/3 星")+(tp.length?L(", ","，")+tp.join(" · "):""):L("locked","未解锁")));});
}
function goals(i){const v=levels()[i]||{};
 // fd-8 levels (rule): the clear, gold >= G, time <= T.
 if(!v.daily&&v.rule)return[L("CLEAR","过关"),L("GOLD "+v.rule.gold+"+","金星 ≥"+v.rule.gold),v.rule.air?L("★3: UNDER "+secs(v.timeLimit)+"s + MID-AIR GOLD","★3："+secs(v.timeLimit)+" 秒内 + 空中接金星"):L("TIME "+secs(v.timeLimit)+"s","用时 ≤"+secs(v.timeLimit)+" 秒")];
 // Guided levels (1-2): the clear, every pickup, and a run with no crash (a crash rewinds and auto-flips).
 if(!v.daily&&(Array.isArray(v.guide)||v.safe===true))return[L("REACH THE FINISH","到达终点"),L("GET ALL "+starsIn(v)+" GOLD","拿到全部 "+starsIn(v)+" 颗金星"),
  L("NO CRASH (NO AUTO FLIP)","不撞（不用自动翻转）")];
 // Early levels (easy): any clear earns all three stars, so the three lines say so.
 if(v.easy===true){const g=L("REACH THE FINISH","到达终点");return[g,g,g];}
 return[L("GET ALL "+starsIn(v)+" GOLD","拿到全部 "+starsIn(v)+" 颗金星"),L("NEVER TOUCH A SHIELD","不碰护盾"),
  L("FINISH WITHIN "+secs(v.timeLimit)+" S","在 "+secs(v.timeLimit)+" 秒内到达终点")];}
// One short goal line for a level (the start card, above PLAY LEVEL n): the same goals as goals(i), shortened.
function goalLine(i){const v=levels()[i]||{};
 if(!v.daily&&v.rule)return L("GOALS: GOLD "+v.rule.gold+"+ · UNDER "+secs(v.timeLimit)+"s","目标：金星 ≥"+v.rule.gold+" · "+secs(v.timeLimit)+" 秒内");
 if(!v.daily&&(Array.isArray(v.guide)||v.safe===true))return L("GOALS: GET ALL "+starsIn(v)+" GOLD · NO CRASH","目标：拿到全部 "+starsIn(v)+" 颗金星 · 不撞");
 if(v.easy===true)return L("GOAL: REACH THE FINISH","目标：到达终点");
 return L("GOALS: GET ALL GOLD · NO SHIELD · "+secs(v.timeLimit)+"s","目标：拿到全部金星 · 不碰护盾 · "+secs(v.timeLimit)+" 秒内");}
// DAILY LEVEL entry at the top of a level map: one button (with today's daily star and the streak) and one info line.
function makeDaily(host){const w=el("div"),bw=el("div","lab-buttons");bw.setAttribute("style",WRAP);
 const b=btn("lab-secondary","flex:1 1 100%;line-height:1.25");b.dataset.daily="1";b.onclick=playDaily;
 const info=el("div");info.setAttribute("style","margin:3px 0;line-height:1.35;text-wrap:pretty");bw.append(b);w.append(bw,info);host.append(w);return{w,b,info};}
function playDaily(){if(F.running()||!ready())return;const x=daily();if(!x)return;
 want=x.index;dailyWant=true;replayView="";window.start&&window.start();}
function paintDaily(o){const x=ready()?daily():null;o.w.hidden=!x;if(!x)return;
 setText(o.b,L("▶ DAILY LEVEL","▶ 每日关卡")+(x.done?" · "+L("★ today","今日 ★"):"")+(x.streak?" · "+L("streak "+x.streak,"连续 "+x.streak+" 天"):""));
 o.b.disabled=F.running();
 o.b.setAttribute("aria-label",L("Daily level: level "+(x.index+1)+" "+nameOf(x.index)+" at speed x1.1","每日关卡：第 "+(x.index+1)+" 关 "+nameOf(x.index)+"，速度 x1.1")
  +(x.done?L(", daily star earned today","，今日之星已获得"):"")+(x.streak?L(", streak "+x.streak,"，连续 "+x.streak+" 天"):""));
 segText(o.info,L("LEVEL "+(x.index+1)+" · ","第 "+(x.index+1)+" 关 · ")+nameOf(x.index)+" · "+L("SPEED x1.1","速度 x1.1")+" · "
  +(x.done?L("cleared today, a new one tomorrow","今日已通过，明天换新关卡"):L("clear it for today's ★","通过即得今日 ★")));}
function makeSkins(host){const w=el("div","lab-buttons");w.setAttribute("role","group");w.setAttribute("style",WRAP);host.append(w);return{w,btns:[],ids:""};}
function paintSkins(o){
 const list=skinList(),busy=F.running(),ids=list.map(x=>x.id).join(" ");
 if(o.ids!==ids){o.ids=ids;o.btns=list.map(x=>{const b=btn("","flex:1 1 40%;padding:8px 10px;line-height:1.25");b.dataset.skin=x.id;
  b.onclick=()=>selectSkin(x.id);return b;});o.w.replaceChildren(...o.btns);}
 o.w.setAttribute("aria-label",L("Runner colours","跑者配色"));
 list.forEach((x,i)=>{const b=o.btns[i];
  setText(b,x.open?(x.on?"● ":"○ ")+words(x.k.name):words(x.k.name)+" · "+L("★ "+x.need+" TO UNLOCK","★ "+x.need+" 解锁"));
  b.className=x.on?"lab-primary":"lab-secondary";b.disabled=busy||!x.open;b.setAttribute("aria-pressed",x.on?"true":"false");});
}

let UI=null,building=false;
function build(){
 if(UI||building)return;building=true;
 try{
  for(const id of CLASSIC_PANELS)F.panelView&&F.panelView(id,"classic");
  F.panelView&&F.panelView("fd-levels","levels");F.panelView&&F.panelView("fd-levels-result","levels");
  F.setView&&F.setView(shownView());
  const u={};
  u.vs=F.panel("start","fd-view",1);u.vr=F.panel("result","fd-view-result",90);
  u.sw=makeSwitch(u.vs);u.swR=makeSwitch(u.vr);
  // PLAY LEVEL n right under the view switch, above the level grid, so a phone shows it on the first screen (the
  // start card's own START GAME sits below the grid, goals and colours). It starts the selected level, as START GAME.
  u.goRow=el("div");const gw=el("div","lab-buttons");gw.setAttribute("style",WRAP);u.goBtn=btn("lab-primary","flex:1 1 100%");
  u.goBtn.onclick=()=>{if(F.running()||!ready())return;want=pick();replayView="";window.start&&window.start();};
  // First play: the level's goals in one short line right above PLAY LEVEL n (no run starts without them said once).
  u.goal=el("div");u.goal.setAttribute("style","margin:2px 0 4px;line-height:1.35");
  gw.append(u.goBtn);u.goRow.append(u.goal,gw);u.vs.append(u.goRow);
  // The daily level sits right under PLAY LEVEL, so it is one tap from the first screen.
  u.dl=makeDaily(u.goRow);
  u.note=el("div");u.vs.append(u.note);
  u.st=F.panel("start","fd-levels",5);u.stHead=el("div");u.st.append(u.stHead);
  u.grid=makeGrid(u.st);u.stInfo=el("div");u.st.append(u.stInfo);
  u.skHead=el("div");u.st.append(u.skHead);u.sk=makeSkins(u.st);
  u.rs=F.panel("result","fd-levels-result",5);u.rsRows=el("div");u.rs.append(u.rsRows);
  const tw=el("div","lab-buttons");tw.setAttribute("style",WRAP);u.mapBtn=btn("lab-secondary","flex:1 1 40%");u.mapBtn.onclick=()=>{u.open=!u.open;render();};
  // MORE folds away star rules, totals, the view switch, share and feedback; the card shows the result, its buttons and one hint.
  u.moreBtn=btn("lab-secondary","flex:1 1 40%");u.moreBtn.id="fd-more";u.moreBtn.onclick=()=>{u.more=!u.more;render();};u.more=false;
  // SHARE: only after beating an earlier personal best (more stars or a faster clear of a level cleared before; never on a first clear), small and secondary; it opens the share grid.
  u.shareBtn=btn("lab-secondary","flex:0 1 auto;min-width:44px");u.shareBtn.id="fd-share";u.shareBtn.hidden=true;
  u.shareBtn.onclick=()=>{const rt=document.documentElement;if(rt.classList.contains("fd-share-open"))rt.classList.remove("fd-share-open");else rt.classList.add("fd-share-open");};
  tw.append(u.mapBtn,u.moreBtn,u.shareBtn);
  // A tap on the board behind a death card (outside the card) retries: it presses the card's primary button.
  const ov=document.getElementById("overlay");if(ov)ov.addEventListener("click",e=>{if(e.target!==ov||F.running()||!resultShown()||!last||last.cleared||shownView()!=="levels")return;
   const cp=document.getElementById("fd-checkpoint"),r=document.getElementById("lab-again"),b=cp&&!cp.hidden?cp:r;if(b&&!b.disabled)b.click();});u.rs.append(tw);u.rsMore=el("div");u.rs.append(u.rsMore);
  u.map=el("div");u.dlR=makeDaily(u.map);u.gridR=makeGrid(u.map);u.mapInfo=el("div");u.map.append(u.mapInfo);
  const pw=el("div","lab-buttons");pw.setAttribute("style",WRAP);u.playBtn=btn("lab-primary","flex:1 1 40%");
  u.playBtn.onclick=()=>{if(F.running()||!ready())return;want=pick();replayView="";window.start&&window.start();};
  pw.append(u.playBtn);u.map.append(pw);u.rs.append(u.map);u.open=false;
  UI=u;
 }finally{building=false;}
}
function startRows(){
 const i=pick(),v=levels()[i]||{},b=bestOf(idOf(i)),g=goals(i);
 const it=Object(v.intro)===v.intro?v.intro:null;
 const out=[L("LEVEL "+(i+1)+" · ","第 "+(i+1)+" 关 · ")+nameOf(i)+(v.boss?" · "+L("LASER BOSS","激光首领关"):""),it?L(it.en,it.cn):"",
  (b[0]?"✓ ":"✗ ")+g[0],(b[1]?"✓ ":"✗ ")+g[1],(b[2]?"✓ ":"✗ ")+g[2],timeLine(i),
  b[3]?L("CLEARED · REPLAY IT FOR THE STARS YOU MISSED","已通过 · 可重玩补齐星星"):L("NOT CLEARED YET","尚未通过"),
  L("START GAME PLAYS LEVEL "+(i+1),"点「开始游戏」进入第 "+(i+1)+" 关")];
 // Empty rows (no time line yet) are left out.
 const rows=[];for(const x of out)if(x!=="")rows.push(x);return rows;
}
function resultRows(){
 const r=last;if(!r)return[L("LEVELS","关卡模式"),L("Pick a level below and play it for 3 stars.","在下方选择关卡，争取 3 颗星。")];
 const n=r.index+1,g=goals(r.index),out=[],hint=[];const H=x=>{hint.push(x);out.push(x);};
 if(r.daily){
  out.push((r.cleared?L("DAILY LEVEL CLEARED · ","每日关卡通过 · "):L("DAILY LEVEL NOT CLEARED · ","每日关卡未通过 · "))+L("LEVEL "+n+" · ","第 "+n+" 关 · ")+nameOf(r.index));
  out.push(L("SPEED x1.1","速度 x1.1")+(isFinite(r.time)&&r.cleared?" · "+runSecs(r.time)+L(" S"," 秒"):""));
  if(r.cleared)H(r.dailyFirst?L("★ DAILY STAR EARNED · streak "+r.streak,"★ 获得今日之星 · 连续 "+r.streak+" 天")
   :L("★ today (already earned) · streak "+r.streak,"今日 ★（已获得）· 连续 "+r.streak+" 天"));
  else H(L("Reach the finish today for the daily star.","今天跑到终点即可获得今日之星。"));
  out.push(L("Daily runs leave your level stars and best times as they are.","每日关卡不影响各关的星星和最佳时间。"));
  out.push(L("DAILY AGAIN plays it once more; a new daily level comes each UTC day.","点「再玩每日关卡」再来一次；每个 UTC 日换一个新关卡。"));
  return lead(out,hint);}
 out.push((r.cleared?L("LEVEL "+n+" CLEARED · ","第 "+n+" 关通过 · "):L("LEVEL "+n+" NOT CLEARED · ","第 "+n+" 关未通过 · "))+nameOf(r.index));
 // Story chapter 1 (director 05:28Z): a cleared level's letter line and its hook to the next level, under the header
 // (render() shows two more face rows for them, stR).
 {const sy=(levels()[r.index]||{}).story;if(r.cleared&&sy){if(sy.letter)out.push(L(sy.letter.en,sy.letter.cn));if(sy.hook)out.push(L(sy.hook.en,sy.hook.cn));}}
 // Plan rev 2 (C3): a lost run's card (from L03, every 3rd loss in a row) gives one tip for what ended it, under the header.
 // lead() puts the hint row 2nd, so the tip is row 3: render() shows one more row on the card face for it (tipR).
 if(!r.cleared&&r.cause)out.push(r.cause==="beams"?L("TIP: beams on both rails never go off, pass them mid-flip, in the middle","提示：两边常亮光束不会熄灭，翻转到一半时从中间穿过"):r.cause==="beam"?L("TIP: a steady beam never goes off, flip to its open side early","提示：常亮光束不会熄灭，提前翻到空着的一边"):r.cause==="laser"?L("TIP: wait for the beam's countdown, cross while it is off","提示：看光束倒计时，熄灭时再过"):L("TIP: flip a beat earlier, before the pink block reaches you","提示：早一点翻转，别等方块到面前"));
 // fd-8 levels: one checklist row, each goal with its number, then one line that says how to earn a missing star.
 const lvF=levels()[r.index]||{};
 if(!lvF.daily&&lvF.rule&&r.cleared){const G=lvF.rule.gold,T=+lvF.timeLimit,tm=+r.time,ok=x=>x?" ✓":" ✗";
  // Director 19:01Z item 2 / 21:01Z line 1: each row is ✓ when its goal is met, also on a helped run; the cap is said
  // beside the gold row (金星 5/4 ✓ · 有帮助：最多 1 星).
  const gMet=r.starsGot>=G,tMet=isFinite(tm)&&tm<=T+1e-9;
  H(L("CLEAR","过关")+ok(r.cleared)+" · "+(r.starsGot>G?L("GOLD "+r.starsGot+" (need "+G+")","金星 "+r.starsGot+"（要 "+G+"）"):L("GOLD "+r.starsGot+"/"+G,"金星 "+r.starsGot+"/"+G))+ok(gMet)+(r.helped?L(" · helped: 1 star max"," · 有帮助：最多 1 星"):"")+" · "+
   L("TIME "+runSecs(tm)+"/"+secs(T)+"s","用时 "+runSecs(tm)+"/"+secs(T)+" 秒")+ok(tMet)+(lvF.rule.air?" · "+L("MID-AIR GOLD","空中金星")+ok(r.air!==false):""));
  // Director 17:35Z: a teaching fork passed with no tap is named on the fix line.
  const ms=(r.missed||[]).length&&(!r.got[1]||!r.got[2])?L(" · fork "+r.missed.join(", ")+": neither side taken"," · 岔口 "+r.missed.join("、")+"：两边都没走"):"";
  if(r.helped){if(ms)out.push(ms.slice(3));}
  else if(!r.got[1]&&!r.got[2]&&!tMet)out.push(L((G-r.starsGot)+" gold short and "+runSecs(tm-T)+"s slow: pick a side at each fork","还差 "+(G-r.starsGot)+" 颗金星、慢 "+runSecs(tm-T)+" 秒：每个岔口选一边")+(r.air===false?L(" · missed the mid-air gold"," · 没接到空中金星"):"")+ms);
  else if(!r.got[1])out.push(L((G-r.starsGot)+" gold short: take the gold side at a fork","还差 "+(G-r.starsGot)+" 颗金星：岔口走金星那边")+(!r.got[2]&&r.air===false?L(" · missed the mid-air gold"," · 没接到空中金星"):"")+ms);
  else if(!r.got[2]&&tMet&&r.air===false)out.push(L("Missed the mid-air gold: tap, then tap again at NOW","没接到空中金星：点一下，等「就是现在」再点")+ms);
  else if(!r.got[2]){const n2=Math.max(1,Math.ceil((tm-T)/1.2-1e-9));out.push(L(runSecs(tm-T)+"s short: take "+n2+" more boost"+(n2>1?"s":""),"差 "+runSecs(tm-T)+" 秒：再走 "+n2+" 次加速道")+(r.air===false?L(" · missed the mid-air gold"," · 没接到空中金星"):"")+ms);}
  // Rule J4: the first result card says what gets harder next (L02's speed step is in its data).
  if(r.index===0&&r.cleared){const nx=levels()[1];if(nx&&nx.step)out.push(L("Level 2 speeds up 15% mid-way","第 2 关跑到一半会加速 15%"));}
  return lead(out,hint);}
 const lvR=levels()[r.index]||{},gdR=!lvR.daily&&(Array.isArray(lvR.guide)||lvR.safe===true),easy=lvR.easy===true&&!gdR,
  cnt=" ("+L("GOLD ","金星 ")+r.starsGot+"/"+r.starsTotal+")";
 // The pickup count sits on the star row it earns: star 1 (collect all) on normal levels, star 2 on guided levels.
 out.push((r.got[0]?"✓ ":"✗ ")+g[0]+(easy||gdR?"":cnt));
 out.push((r.got[1]?"✓ ":"✗ ")+g[1]+(gdR?cnt:"")+(!gdR&&r.shieldTouched&&!r.got[1]?L(" (SHIELD TOUCHED)","（碰了护盾）"):""));
 out.push((r.got[2]?"✓ ":"✗ ")+g[2]+(isFinite(r.time)&&r.cleared?" ("+runSecs(r.time)+L(" S)"," 秒)"):""));
 // The pickup count: on the "collect all" star row where pickups earn that star; on easy levels (any clear earns all
 // three) a line of its own that says the pickups are a bonus, so "5/7" never reads as the level's three stars.
 if(easy&&r.starsTotal>0)out.push(L("GOLD ","金星 ")+r.starsGot+"/"+r.starsTotal+L(" · A BONUS, NOT THE LEVEL ★★★"," · 加分，不算关卡星"));
 // Stars the help cost, said on the card (first, as its one hint): the assist shield costs no star; a checkpoint run
 // never earns the time star, except on easy levels, where any clear earns all three (so the hint shows only when the
 // time star really is missing).
 const why=[];
 if(r.fromCp&&!r.got[2])why.push(L("CHECKPOINT RUN: NO TIME STAR","从检查点继续：不计时间星"));
 // A rewound clear says where the (last) crash was: "block n/N" (one line at 390) counts the level's blocks by x in order (a stack
 // at one x is one), as the coach lines name them (director, flip-dash-4).
 if(gdR&&r.cleared&&r.rewound){const cr=r.crashes||[],k=isObj(cr[cr.length-1])?cr[cr.length-1]:null,many=cr.length>1;
  const at=!k?null:k.laser?["A LASER AT "+k.pct+"%","撞上 "+k.pct+"% 处的激光"]:k.n>0?["BLOCK "+k.n+"/"+k.of,"撞在第 "+k.n+"/"+k.of+" 个粉色方块"]
   :["THE TRACK AT "+k.pct+"%","撞在 "+k.pct+"% 处"];
  why.push(!at?L("A CRASH REWOUND THE RUN: STAR 1 ONLY","撞了被倒回：只得 1 颗星")
   :many?L(cr.length+" CRASHES, LAST AT "+at[0]+": STAR 1 ONLY","撞了 "+cr.length+" 次，最后"+at[1]+"：只得 1 颗星")
   :L((k.laser?"HIT ":"CRASHED INTO ")+at[0]+": STAR 1 ONLY",at[1]+"：只得 1 颗星"));}
 if(why.length)H(why.join(" · "));
 // A clear that missed the time star by under 3 s: say by how much (rounded up to 0.1 s, at least 0.1) and how to gain it.
 // Not on guided levels: there star 3 is "no crash", not time (review R13-I).
 const lim=+(levels()[r.index]||{}).timeLimit;
 if(!gdR&&r.cleared&&!r.fromCp&&!r.got[2]&&isFinite(r.time)&&lim>0&&r.time>lim){const off=Math.max(1,Math.ceil((r.time-lim)*10-1e-6))/10;
  if(off<3)out.push(L(off.toFixed(1)+" s off the time star · boost rails save time","离时间星只差 "+off.toFixed(1)+" 秒 · 走加速轨道能省时间"));}
 // A star-vs-boost fork (L04, L07): a clear that skipped the one-rail boost says what that lane saves.
 const lv=levels()[r.index]||{},save=+lv.forkSave;
 if(r.cleared&&r.fork&&!r.railBoost&&save>0)out.push(L("BOOST LANE SKIPPED · IT SAVES ABOUT "+save.toFixed(1)+" S FOR ★ TIME","没走加速道 · 走它约快 "+save.toFixed(1)+" 秒，能拿时间星"));
 else if(r.cleared&&r.fork&&r.railBoost&&save>0)out.push(L("BOOST LANE TAKEN · ABOUT "+save.toFixed(1)+" S SAVED","走了加速道 · 约快 "+save.toFixed(1)+" 秒"));
 // Boss arc: each boss's defeat line; level 1's clear teases the first boss.
 const dl=Object(lv.defeat)===lv.defeat?lv.defeat:null;
 if(r.cleared&&dl)H(L(dl.en,dl.cn));
 if(r.cleared&&r.index===0)H(L("LEVEL 5: A LASER BOSS AWAITS","第 5 关 · 激光首领守门者在等你"));
 if(!r.cleared)out.push(L("Stars count only when you reach the finish.","到达终点才会计星。"));
 out.push(L("THIS TRY ","本次 ")+starText(r.got)+" · "+L("BEST ","最佳 ")+starText(r.after)+(r.newBest?" · "+L("NEW BEST!","新纪录！"):""));
 // The level's best-run ghost (the engine saves the fastest clear and replays it on the next try).
 if(r.newBestLine)out.push(r.ghostNew?L("NEW BEST TIME · YOUR BEST GHOST RACES YOU NEXT TRY","最佳用时新纪录 · 下次与你的最佳纪录残影比赛"):L("NEW BEST TIME","最佳用时新纪录"));
 else if(r.ghostBest!=null)out.push(L("BEST GHOST "+runSecs(r.ghostBest)+" S · BEAT IT TO REPLACE IT","最佳纪录残影 "+runSecs(r.ghostBest)+" 秒 · 跑得更快即可替换"));
 // While a colour is locked the strip stands in for the all-levels total (it carries the same count, and fits 320 px).
 out.push(nextColour()||L("ALL LEVELS ★ ","全部关卡 ★ ")+r.total+"/"+maxStars());
 if(r.nextOpened)H(L("NEW: LEVEL "+(n+1)+" UNLOCKED","新解锁：第 "+(n+1)+" 关"));
 for(const k of r.newSkins)out.push(L("NEW RUNNER COLOUR: ","新跑者配色：")+words(k.name)+L(" (pick it on the level map)","（在关卡地图中选择）"));
 if(r.cleared&&r.hasNext)out.push(L("NEXT LEVEL: tap NEXT LEVEL to play level "+(n+1)+" · "+nameOf(r.index+1),"下一关：点「下一关」进入第 "+(n+1)+" 关 · "+nameOf(r.index+1)));
 else if(r.cleared)out.push(L("ALL LEVELS CLEARED! RETRY, or open the level map to chase stars.","全部关卡已通过！再玩一次，或打开关卡地图收集星星。"));
 else out.push(L("RETRY: tap RETRY to play level "+n+" again","再试一次：点「再玩一次」重玩第 "+n+" 关"));
 if(!r.cleared&&r.canResume)hint.unshift(L("FROM CHECKPOINT: resume at the halfway checkpoint (no time star)","从检查点继续：从半程检查点接着跑（不计时间星）"));
 if(r.cleared&&countOf(r.after)<3)out.push(L("Missing a star? Replay this level any time from the level map.","还差星星？随时可在关卡地图重玩本关。"));
 // The line after the result: the checkpoint, a boss line, an unlock, else this try's stars against the best.
 hint.push(L("THIS TRY ","本次 ")+starText(r.got)+" · "+L("BEST ","最佳 ")+starText(r.after)+(r.newBest?" · "+L("NEW BEST!","新纪录！"):""));
 return lead(out,hint);
}
// Folded result card: row 0 (the result) and one hint first, every other row after them (behind MORE).
function lead(out,hint){const h=hint[0];if(!out.length||h==null)return out;const res=[out[0],h];for(let k=1;k<out.length;k++)if(out[k]!==h)res.push(out[k]);return res;}
function render(){
 build();const u=UI;if(!u)return;
 F.setView&&F.setView(shownView());
 paintSwitch(u.sw);paintSwitch(u.swR);
 const ok=ready(),v=view();
 rows(u.note,v==="levels"&&!ok?[L("LEVELS LOADING… CLASSIC PLAYS UNTIL THEY ARE READY","关卡加载中… 加载完成前开始的是经典模式")]
  :F.running()?[L("THE VIEW IS LOCKED DURING A RUN","比赛中不能切换玩法")]:[]);
 u.goRow.hidden=shownView()!=="levels";
 if(ok){const i=pick();setText(u.goBtn,L("▶ PLAY LEVEL "+(i+1),"▶ 开始第 "+(i+1)+" 关"));}u.goBtn.disabled=F.running();
 rows(u.goal,ok?[goalLine(pick())]:[]);
 // First play F3: the help and restart buttons say what they do (they were bare "?" and "↻"); round 2: the wide
 // toolbar's SHARE takes the same casing (Share, Help, Restart, Fullscreen game).
 for(const [id,en,cn] of [["help","Help","帮助"],["restart","Restart","重来"]]){const b=document.getElementById(id);if(b)setText(b,L(en,cn));}
 {const b=document.querySelector(".lab-top-share");if(b)setText(b,L("Share","分享"));}
 // The how-to line is the card's own text above (F4): the map head is the star total only.
 rows(u.stHead,[L("LEVELS · ★ ","关卡 · ★ ")+total()+"/"+maxStars()].concat(nextColour()?[nextColour()]:[]));
 paintDaily(u.dl);paintDaily(u.dlR);
 // A new player (level 1 not cleared yet) sees one button: PLAY LEVEL 1. The view switch, the daily level, the map and the
 // card's START GAME come back once level 1 is cleared (index.html hides #fd-levels and #play-btn under html.fd-new).
 const fresh=ok&&shownView()==="levels"&&!resultShown()&&!F.running()&&!bestOf(idOf(0))[3],rt=document.documentElement;
 if(rt.classList.contains("fd-new")!==fresh){if(fresh)rt.classList.add("fd-new");else rt.classList.remove("fd-new");}
 u.sw.wrap.hidden=fresh;if(fresh)u.dl.w.hidden=true;
 if(ok){paintGrid(u.grid);rows(u.stInfo,startRows());}
 rows(u.skHead,skins().length?[L("RUNNER COLOURS","跑者配色")]:[]);paintSkins(u.sk);
 // fd-8 levels: the title, the goal checklist and its fix line all on the card face (director 17:12Z item 2).
 const lvC=last&&!last.daily&&(levels()[last.index]||{}).rule,rr=resultRows(),tipR=last&&!last.daily&&!last.cleared&&last.cause?1:0,stR=last&&!last.daily&&last.cleared&&(levels()[last.index]||{}).story?2:0,cut=Math.min((lvC?(last.index===0&&last.cleared?4:3):2)+tipR+stR,rr.length);rows(u.rsRows,rr.slice(0,cut));rows(u.rsMore,u.more?rr.slice(cut):[]);
 setText(u.moreBtn,u.more?L("LESS ▴","收起 ▴"):L("MORE ▾","更多 ▾"));u.moreBtn.setAttribute("aria-expanded",u.more?"true":"false");
 u.moreBtn.hidden=rr.length<=cut&&!u.more;
 u.shareBtn.hidden=!(shownView()==="levels"&&last&&resultShown()&&last.beatBest===true);setText(u.shareBtn,L("SHARE ↗","分享 ↗"));
 const fold=shownView()==="levels"&&!u.more,root=document.documentElement;if(root.classList.contains("fd-fold")!==fold){if(fold)root.classList.add("fd-fold");else root.classList.remove("fd-fold");}
 setText(u.mapBtn,u.open?L("HIDE LEVEL MAP","收起关卡地图"):L("LEVEL MAP","关卡地图"));
 u.mapBtn.setAttribute("aria-expanded",u.open?"true":"false");
 u.map.hidden=!u.open;
 if(ok){paintGrid(u.gridR);const i=pick();rows(u.mapInfo,[L("LEVEL "+(i+1)+" · ","第 "+(i+1)+" 关 · ")+nameOf(i)+" · "+starText(bestOf(idOf(i)))]);
  setText(u.playBtn,L("▶ PLAY LEVEL "+(i+1),"▶ 开始第 "+(i+1)+" 关"));u.playBtn.disabled=F.running();}
 paintReplay();paintCheckpoint();paintBar();paintLeftovers();
}
// Checkpoint (boss levels at the boss's halfway gate; other levels at half the level from the 3rd death in a row):
// after a death past it, FROM CHECKPOINT stands before the result
// card's RETRY and restarts the level from the engine's stored checkpoint (window.__flipDashLevels.resumeCheckpoint());
// RETRY still plays the whole level. A checkpoint run never earns the time star.
function fromCheckpoint(){const e=window.__flipDashLevels;
 if(F.running()||!isObj(e)||typeof e.resumeCheckpoint!=="function"||!e.resumeCheckpoint())return;
 window.start&&window.start();}
function paintCheckpoint(){const u=UI;if(!u)return;
 if(!u.cpBtn){const r=document.getElementById("lab-again");if(!r||!r.parentNode)return;
  u.cpBtn=btn("lab-secondary");u.cpBtn.id="fd-checkpoint";u.cpBtn.onclick=fromCheckpoint;u.cpBtn.hidden=true;r.before(u.cpBtn);}
 const e=window.__flipDashLevels,has=isObj(e)&&typeof e.hasCheckpoint==="function"&&!!e.hasCheckpoint();
 // It comes first; cardTop() gives it the focus once the card is shown, so Enter / Space resumes from the checkpoint.
 u.cpBtn.hidden=!(shownView()==="levels"&&!replayView&&!!last&&!last.cleared&&last.canResume&&has);
 // Shown, it is the main action: it takes the primary style and RETRY the secondary one; hidden, RETRY is primary again.
 const r=document.getElementById("lab-again");u.cpBtn.className=u.cpBtn.hidden?"lab-secondary":"lab-primary";
 if(r)r.className=u.cpBtn.hidden?"lab-primary":"lab-secondary";
 setText(u.cpBtn,L("↻ FROM CHECKPOINT","↻ 从检查点继续"));}

// The bar above the board: in LEVELS one line replaces its other children (hidden, not removed); CLASSIC gets them back.
const barEl=el("span");barEl.id="fd-levels-bar";
const hid=new Set();let watched=null;
function barText(){
 if(!ready())return L("LEVELS LOADING","关卡加载中");
 const i=F.running()?playing():resultShown()&&last?last.index:pick();
 const dl=F.running()?dailyLive:resultShown()&&last&&last.daily;
 // Level stars are named in words here, so this total never reads as the in-level pickup count "★ n/7" (director,
 // flip-dash-5 RETURN item 5).
 return (dl?L("DAILY · ","每日 · "):"")+L("LEVEL ","第 ")+(i+1)+L(""," 关")+" · "+nameOf(i)+" · "+L("LEVEL STARS ","关卡星 ")+total()+"/"+maxStars();
}
function restoreBar(){const g=document.querySelector(".lab-daily");if(barEl.parentNode)barEl.remove();
 for(const k of hid)if(g&&k.parentNode===g)k.hidden=false;hid.clear();}
function paintBar(){
 const g=document.querySelector(".lab-daily");if(!g)return;
 if(watched!==g){watched=g;new MutationObserver(()=>{if(shownView()==="levels")paintBar();}).observe(g,{childList:true,subtree:true,attributes:true});}
 if(shownView()!=="levels"){if(barEl.parentNode||hid.size)restoreBar();return;}
 setText(barEl,barText());
 if(barEl.parentNode!==g)g.prepend(barEl);
 if(barEl.hidden)barEl.hidden=false;
 for(const k of [...g.children])if(k!==barEl&&!k.hidden){k.hidden=true;hid.add(k);}
}

// Classic leftovers around a level run (Q1 item 6). In LEVELS the page root gets the class fd-view-levels, and the
// index.html rules for it hide the SCORE/BEST chips (a level has no score), the badge teaser and the badge card
// (classic-run badges and its "Run 0 pts · Personal best 0" line), and the classic subtitle ("Beat the daily
// challenge"); CLASSIC shows them as before. The classic subtitle is hidden, not changed (lang.js keeps translating
// it): a level-aware one (#fd-levels-sub) stands beside it in LEVELS only. Shared scripts are not edited, and their
// own hidden states are left alone (CSS hides their nodes whenever they are added).
const subEl=el("div","game-sub");subEl.id="fd-levels-sub";
function paintLeftovers(){
 const lv=shownView()==="levels",root=document.documentElement;
 if(root.classList.contains("fd-view-levels")!==lv){if(lv)root.classList.add("fd-view-levels");else root.classList.remove("fd-view-levels");}
 const sub=[...document.querySelectorAll(".game-sub")].find(e=>e!==subEl);
 if(!lv||!sub){if(subEl.parentNode)subEl.remove();return;}
 if(sub.nextElementSibling!==subEl)sub.after(subEl);
 const n=levels().length;setText(subEl,L("Flip gravity. Clear "+n+" levels. Aim for ★★★ on each.","翻转重力，闯过 "+n+" 关，每关争取 ★★★。"));
}

// First play (? on a result card): game.js showInfo() put the how-to over the stale result and took over PLAY's
// handler, which the card's NEXT LEVEL button calls, so NEXT LEVEL replayed the level. Here the result is hidden, and
// the how-to's button says and does what the card's button did (its handler is put back first).
{const hb=document.getElementById("help"),pb=document.getElementById("play-btn"),ag=document.getElementById("lab-again");let keep=null,wrap=null,wrapT="";
 if(hb&&pb&&ag){window.addEventListener("click",e=>{if(e.target===hb)keep=!F.running()&&(resultShown()||(wrap&&pb.onclick===wrap))?pb.onclick:null;},true);
  hb.addEventListener("click",()=>{if(!keep)return;const k=keep;keep=null;if(k!==wrap){const ex=ag.closest(".lab-extra");if(ex)ex.hidden=true;wrapT=ag.textContent;
   wrap=()=>{pb.onclick=k;wrap=null;ag.click();};}pb.textContent=wrapT;pb.removeAttribute("style");pb.onclick=wrap;});}}
F.levelsUI={view,setView,select,selectSkin,pick,total,best:bestOf,time:timeOf,unlocked,skins:skinList,daily,playDaily,last:()=>last,render};
F.on("panels",()=>{if(!building)render();});
F.on("language",()=>{render();setTimeout(render,0);});
window.addEventListener("morrowwish-language-change",()=>setTimeout(render,0));
// The first switch waits until every page script ran: ghost.js wraps the classic object that is `mode` at its load.
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>{toEngine();render();},{once:true});else setTimeout(()=>{toEngine();render();},0);
render();
})();
