/* Parcel Panic VIP, switch-track mode: the page side. Saved stars per route map (TRACK.store), the selected map,
   the classic switch, the map list on the ready card and the result-card text. The ready and result cards
   themselves are drawn by upgrade.js with the existing overlay elements; this file only supplies data, text and
   the buttons. Saved data lives under "pp-track-v1" (the page's storage guard adds the VIP prefix). */
(()=>{"use strict";
const TRACK=window.MWParcelTrack=window.MWParcelTrack||{};
const KEY="pp-track-v1",MODE_KEY="pp-mode";
const maps=()=>Array.isArray(TRACK.MAPS)?TRACK.MAPS:[];
const zh=lang=>lang?lang==="zh":window.MorrowwishI18n?.get?.()==="zh"||document.documentElement.lang.startsWith("zh");
const clampStars=v=>Math.max(0,Math.min(3,Math.floor(+v||0)));

// ---- Saved stars and best scores: {v:1, stars:{mapId:n}, best:{mapId:score}, plays:n, prev?:{id,best,stars}} ----
// prev is the last daily route dropped from the save, kept so the daily card can show its best.
const okPrev=p=>!!p&&typeof p==="object"&&typeof p.id==="string"&&typeof p.best==="number"&&Number.isFinite(p.best);
function read(){
 try{const d=JSON.parse(localStorage.getItem(KEY)||"null");
  if(d&&typeof d==="object"&&d.stars&&typeof d.stars==="object"){const o={v:1,stars:d.stars,best:d.best&&typeof d.best==="object"?d.best:{},plays:Math.max(0,Math.floor(+d.plays||0))};
   if(okPrev(d.prev))o.prev={id:d.prev.id,best:Math.max(0,Math.floor(d.prev.best)),stars:clampStars(d.prev.stars)};
   // parcel-9 G11: the yard picks, keyed by the day they first apply to (m3-m8).
   if(d.picks&&typeof d.picks==="object"){o.picks={};for(const [k,p] of Object.entries(d.picks))if(/^m[3-8]$/.test(k)&&p&&["fast","big","siding"].includes(p.kind)&&(p.colour==null||[0,1,2].includes(p.colour)))o.picks[k]={kind:p.kind,...(p.colour!=null?{colour:p.colour}:{})};}
   return o;}}catch{}
 return {v:1,stars:{},best:{},plays:0};
}
function write(d){try{localStorage.setItem(KEY,JSON.stringify(d));}catch{}}
const idOf=i=>maps()[i]?.id;
// The daily route has index maps().length and an id per date seed ("daily-<seed>"); TRACK.seed is set by upgrade.js.
const isDaily=id=>typeof id==="string"&&id.startsWith("daily-");
const dailyOpen=()=>typeof TRACK.dailyMap==="function"&&store.unlocked(2);
// Overtime (the endless shift) has index maps().length+1 and opens once the last day has a star.
const isOT=id=>id==="overtime";
const otOpen=()=>typeof TRACK.overtimeMap==="function"&&maps().length>0&&store.stars(idOf(maps().length-1))>=1;
const mapById=id=>isOT(id)?(typeof TRACK.overtimeMap==="function"?TRACK.overtimeMap():null):isDaily(id)?(typeof TRACK.dailyMap==="function"?TRACK.dailyMap(id.slice(6)):null):maps().find(x=>x.id===id);
const store={
 get:read,
 stars(id){return clampStars(read().stars[id]);},
 bestScore(id){return Math.max(0,Math.floor(+read().best[id]||0));},
 // The last daily route before `today`: an older one still in the save (not yet replaced), else the saved prev.
 prevDaily(today){const d=read(),ks=Object.keys(d.best).filter(k=>isDaily(k)&&k!==today).sort(),k=ks[ks.length-1];
  return k?{id:k,best:Math.max(0,Math.floor(+d.best[k]||0)),stars:clampStars(d.stars[k])}:d.prev||null;},
 unlocked(i){if(i<=0)return true;if(i>=maps().length)return false;const prev=idOf(i-1);return !!prev&&store.stars(prev)>=1;},
 // The first unlocked map that still lacks 3 stars; with every map at 3 stars, the last map.
 nextIndex(){const n=maps().length;for(let i=0;i<n;i++){if(!store.unlocked(i))break;if(store.stars(idOf(i))<3)return i;}return Math.max(0,n-1);},
 // Keeps the best stars per map. Also notes what this run changed, for the result card.
 record(r){
  if(!r||!r.mapId)return null;
  const d=read(),index=maps().findIndex(m=>m.id===r.mapId),before=clampStars(d.stars[r.mapId]),stars=r.done?clampStars(r.stars):0;
  // A best score counts only for a finished day.
  const score=Math.floor(+r.score||0),beforeScore=Math.max(0,Math.floor(+d.best[r.mapId]||0)),target=Math.floor(+r.target||0);
  // Only today's daily route is kept: older daily entries are dropped when a new one is saved.
  // The latest dropped one (ids are "daily-YYYY-MM-DD", so the largest id is the latest date) is kept as prev.
  if(isDaily(r.mapId)){const gone=[...new Set([...Object.keys(d.stars),...Object.keys(d.best)])].filter(k=>isDaily(k)&&k!==r.mapId).sort();
   if(gone.length){const k=gone[gone.length-1];d.prev={id:k,best:Math.max(0,Math.floor(+d.best[k]||0)),stars:clampStars(d.stars[k])};}
   for(const o of [d.stars,d.best])for(const k of gone)delete o[k];}
  d.plays++;if(stars>before)d.stars[r.mapId]=stars;if(r.done&&score>beforeScore)d.best[r.mapId]=score;write(d);
  const last={mapId:r.mapId,index,stars,before,best:Math.max(before,stars),score,target,bestScore:r.done?Math.max(beforeScore,score):beforeScore,
   newBest:!!r.done&&score>beforeScore&&beforeScore>0,targetMet:!!r.done&&target>0&&score>=target,
   newlyUnlocked:index>=0&&index+1<maps().length&&before<1&&stars>=1,
   otUnlocked:index>=0&&index===maps().length-1&&before<1&&stars>=1&&typeof TRACK.overtimeMap==="function"};
  store.last=last;return last;
 },
 total(){const d=read();return maps().reduce((a,m)=>a+clampStars(d.stars[m.id]),0);},
 last:null
};
TRACK.store=store;
// parcel-9 G11 (plan rev 1): the yard pick. picksFor(i): the picks that apply on day index i (taken after earlier days).
TRACK.picksFor=i=>{if(!TRACK.PICK_ON)return [];const d=read(),P=d.picks||{},out=[];for(let k=2;k<=i&&k<maps().length;k++){const p=P[idOf(k)];if(p)out.push(p);}return out;};
// The two offers after a cleared Day 2-7 whose next day is open, from the date seed; none otherwise.
TRACK.pickOffersNow=()=>{const r=window.mwTrackResult,m=r&&mapById(r.mapId),i=m?maps().indexOf(m):-1;
 if(!TRACK.PICK_ON||!r||!r.done||!m||m.daily||m.endless||i<1||i>6||!store.unlocked(i+1))return [];const nm=maps()[i+1];
 return TRACK.pickOffers(TRACK.applyPicks(nm,TRACK.picksFor(i)),String(r.seed||"")+"|"+nm.id);};
TRACK.takePick=p=>{const r=window.mwTrackResult,m=r&&mapById(r.mapId),i=m?maps().indexOf(m):-1;if(i<1||i>6||!p)return;
 const d=read();d.picks=d.picks||{};d.picks[idOf(i+1)]=p.colour!=null?{kind:p.kind,colour:p.colour}:{kind:p.kind};write(d);};
if(!Number.isInteger(TRACK.selected))TRACK.selected=store.nextIndex();

// ---- Classic switch ----
TRACK.classic=()=>{try{if(new URLSearchParams(location.search).get("classic")==="1")return true;}catch{}
 try{return localStorage.getItem(MODE_KEY)==="classic";}catch{return false;}};
TRACK.setClassic=on=>{
 try{if(on)localStorage.setItem(MODE_KEY,"classic");else localStorage.removeItem(MODE_KEY);}catch{}
 // Leaving classic must also drop ?classic=1, or the reload would land in classic again.
 const u=new URL(location.href);if(!on)u.searchParams.delete("classic");
 if(u.href===location.href)location.reload();else location.href=u.href;
};

// ---- Text ----
const T={
 en:{day:n=>"DAY "+n,stars:n=>n+"/3\u00a0STARS",locked:"LOCKED",start:n=>"START DAY "+n,startDaily:"START THE DAILY ROUTE",daily:"DAILY ROUTE",dailyDone:"DAILY ROUTE COMPLETE",classic:"Classic mode",track:"Switch Yard",
  next:"NEXT DAY →",all:"ALL DAYS",kicker:"HOW TO PLAY",
  // The "?" rules, three short lines. Trucks you can tap (day 2), locks (day 5) and the rush are taught by each day's tip.
  desc:kb=>"Tap a switch to turn it: it stays until you tap it again. Send each box to the truck of its colour. Tap a chute to drop boxes early for points. 3 stars: no box at a wrong truck."+(kb?" Keys: 1–9 switches, Space siding, Enter early.":""),
  intro:"Send each box to the truck of its colour.",ruleNew:n=>"All "+n+" boxes out and you pass.",rule:(cap,medal,n,ex,teach)=>"All "+n+" boxes out"+(cap?", under "+cap+" returns":"")+": pass · ★3: no wrong truck"+(ex?", none late":"")+(medal?teach?" · Score "+medal+" for the Rush medal":" · Medal at "+medal:""),lastWhy:m=>"Last try: the returns pile filled up ("+m+" of "+m+").",
  prevBest:(n,y)=>(y?" · yesterday ":" · last ")+n,
  done:n=>"DAY "+n+" COMPLETE",over:"RETURNS PILE FULL",passed:n=>"DAY "+n+" · PASSED",failed:n=>"DAY "+n+" · FAILED",whyDone:(n,cap,nf)=>n+" out"+(cap?", under "+cap+" returns":"")+": passed"+(nf?" (this day can't be failed)":""),whyCap:"Passed · too many returns: play again for 2★",whyOver:m=>"The returns pile is full ("+m+" of "+m+"): the day ends here.",sameOrder:"Play again: same boxes in the same order.",
  delivered:(a,b)=>a+"/"+b+" delivered",returns:n=>n===1?"1 return":n+" returns",express:(a,b)=>"express on time "+a+"/"+b,
  unlocked:n=>"NEXT: DAY "+n+" UNLOCKED",best:n=>"best "+n+"/3",
  target:(a,b)=>"score "+a+" · target "+b,met:(a,b)=>"TARGET BEATEN "+a+"/"+b,newBest:n=>"new best "+n,bestScore:n=>"best score "+n,
  listBest:(a,b)=>a?"best "+a+" · medal at "+b:"medal at "+b,overtime:"OVERTIME",startOT:"START OVERTIME",otDone:"OVERTIME OVER",
  otDelivered:n=>n+" delivered",otNext:(n,k)=>n+" more for star "+k,otList:a=>a?"best "+a:"stars at 30 · 60 · 100",otMeta:"STARS AT 30 · 60 · 100 PARCELS",
  otUnlocked:"OVERTIME UNLOCKED: AN ENDLESS SHIFT",need:n=>"3rd star: a day with no returns and "+n+" more points",needClean:"3rd star: the same score with no returns",wrongLost:(n,k)=>n+(n===1?" wrong truck":" wrong trucks")+": star 3 lost"+(k?" · "+k+(k===1?" not a return":" not returns"):""),need2:n=>n?"2nd star: at most "+n+(n===1?" return":" returns")+" on this day":"2nd star: no returns on this day",need3:"3rd star: a day with no wrong truck",need3late:"3rd star: every express on time",perfect:"PERFECT DAY!",medal:"RUSH MEDAL!",medalNeed:(n,seen)=>"Rush medal: "+n+(n===1?" more point":" more points")+(seen?" · tap NEXT NOW earlier":""),failHow:(a,b,r,m)=>a+" of "+b+" delivered · "+r+" returns of "+m,tipWrong:"Look at the next box, then flip before it arrives.",tipLate:"Send express boxes first: their timer cannot wait.",preview:(n,name)=>"Next: Day "+n+" · "+name,short:n=>"no returns! "+n+" more points for the 3rd star: tap a chute to drop parcels early",goal:(a,b)=>"SWITCH YARD · STARS\u00a0"+a+"/"+b,goalNew:n=>"SWITCH YARD · "+n+"\u00a0DAYS"},
 zh:{day:n=>"第 "+n+" 天",stars:n=>n+"/3\u00a0星",locked:"未解锁",start:n=>"开始第 "+n+" 天",startDaily:"开始每日线路",daily:"每日线路",dailyDone:"每日线路完成",classic:"经典模式",track:"道岔调度",
  next:"下一天 →",all:"全部关卡",kicker:"玩法说明",
  desc:kb=>"点道岔改方向，它会一直停在那边。把包裹送进同色货车。点入口提前放包裹能加分。三星：一件也不送错。"+(kb?"键盘：1–9 道岔，空格放行，回车提前放。":""),
  intro:"把每个包裹送进同色的货车。",ruleNew:n=>n+" 件全部放出就过关。",rule:(cap,medal,n,ex,teach)=>n+" 件全部放出"+(cap?"，退货少于 "+cap:"")+"：过关 · ★3：不装错车"+(ex?"、不超时":"")+(medal?teach?" · 得分到 "+medal+" 分拿冲刺奖章":" · 冲刺奖章 "+medal+" 分":""),lastWhy:m=>"上次：退货堆满了（"+m+"/"+m+" 件）。",
  prevBest:(n,y)=>(y?" · 昨天 ":" · 上次 ")+n,
  done:n=>"第 "+n+" 天完成",over:"退货堆满了",passed:n=>"第 "+n+" 天 · 通过",failed:n=>"第 "+n+" 天 · 未通过",whyDone:(n,cap,nf)=>n+" 件全部放出"+(cap?"，退货少于 "+cap:"")+"：过关"+(nf?"（这一天不会失败）":""),whyCap:"过关 · 退货太多：再来一次拿 2★",whyOver:m=>"退货堆满了（"+m+"/"+m+" 件）：今天到此结束。",sameOrder:"再玩一次：包裹和顺序都不变。",
  delivered:(a,b)=>"送达 "+a+"/"+b+" 件",returns:n=>"退货 "+n+" 件",express:(a,b)=>"加急准时 "+a+"/"+b,
  unlocked:n=>"已解锁第 "+n+" 天",best:n=>"最佳 "+n+"/3",
  target:(a,b)=>"得分 "+a+" · 目标 "+b,met:(a,b)=>"达成目标 "+a+"/"+b,newBest:n=>"新纪录 "+n,bestScore:n=>"最高分 "+n,
  listBest:(a,b)=>a?"最高 "+a+" · 冲刺奖章 "+b:"冲刺奖章 "+b,overtime:"加班",startOT:"开始加班",otDone:"加班结束",
  otDelivered:n=>"送达 "+n+" 件",otNext:(n,k)=>"再送 "+n+" 件拿第 "+k+" 颗星",otList:a=>a?"最高 "+a:"送达 30 · 60 · 100 件得星",otMeta:"送达 30 · 60 · 100 件各得一星",
  otUnlocked:"已解锁加班：没有尽头的班次",need:n=>"第三颗星：零退货，并再多得 "+n+" 分",needClean:"第三颗星：同样的分数，零退货",wrongLost:(n,k)=>"装错 "+n+" 件：第三颗星没了"+(k?" · 其中 "+k+" 件不算退货":""),need2:n=>n?"第二颗星：这一天最多退货 "+n+" 件":"第二颗星：这一天不能有退货",need3:"第三颗星：一件也不送错",need3late:"第三颗星：加急件全部准时",perfect:"完美的一天！",medal:"冲刺奖章！",medalNeed:(n,seen)=>"冲刺奖章：再得 "+n+" 分"+(seen?" · 早点按「提前放」":""),failHow:(a,b,r,m)=>"送达 "+a+"/"+b+" 件 · 退货 "+r+"/"+m+" 件",tipWrong:"先看下一件的颜色，到道岔前拨好。",tipLate:"加急件先送，它的倒计时等不了。",preview:(n,name)=>"下一天：第 "+n+" 天 · "+name,short:n=>"零退货！再得 "+n+" 分拿第三颗星：点入口提前放包裹",goal:(a,b)=>"道岔调度 · 星星\u00a0"+a+"/"+b,goalNew:n=>"道岔调度 · 共\u00a0"+n+"\u00a0天"}
};
const L=lang=>T[zh(lang)?"zh":"en"];
const starGlyphs=n=>"★".repeat(clampStars(n))+"☆".repeat(3-clampStars(n));
const mapName=(m,lang)=>m?.name?.[zh(lang)?"zh":"en"]||m?.name?.en||m?.id||"";
TRACK.TEXT=T;
// The ready card names the selected day's pass rule and medal (e15c1dcc fix 5), and after a failed try of that day keeps
// the one-line reason (fix 6).
// VIP first-play fix (PP1/PP2): until day 1 is cleared (fresh) the card is the goal, the pass rule and START DAY 1 only:
// no day list, no other modes, and no ★3 or medal (both are first explained on the day 1 result card).
TRACK.fresh=()=>!!maps().length&&store.stars(idOf(0))<1;
TRACK.ready=lang=>{const t=L(lang),kb=!matchMedia?.("(pointer:coarse)")?.matches,sel=TRACK.selected||0,m=maps()[sel],r=window.mwTrackResult,fresh=TRACK.fresh();
 // Rule J2 (director 22:03Z): the card before the day names what the third star needs (a perfect day: no wrong truck,
 // and on an express day no late box), the same rule the sim scores.
 // PP4: a day that cannot fail (day 1 noFail, day 2 passAtCap) names no returns cap.
 const n=(m&&m.parcels&&m.parcels.count)||0,rule=m?fresh&&sel===0?t.ruleNew(n):t.rule(m.noFail||m.passAtCap?0:m.maxReturns||5,sel===0&&!medalTaught()?0:m.target||0,n,!!(m.parcels&&m.parcels.express),sel===1&&store.stars(idOf(1))<1):"",why=m&&r&&r.mapId===m.id&&!r.done?t.lastWhy(m.maxReturns||5):"";
 return {kicker:t.kicker,desc:t.desc(kb),short:t.intro,rule,why,fresh,start:(TRACK.selected||0)>maps().length?t.startOT:(TRACK.selected||0)===maps().length?t.startDaily:t.start((TRACK.selected||0)+1),classic:t.classic,track:t.track};};
TRACK.goalText=lang=>TRACK.fresh()?L(lang).goalNew(maps().length):L(lang).goal(store.total(),maps().length*3); // no stars named before day 1 (PP2)
TRACK.labels=lang=>{const t=L(lang);return {next:t.next,all:t.all};};

// ---- Map list: one entry per map, for the ready card ----
// fix 2: the medal is taught on day 2 (its ready card and its HUD); the day list names it once day 2 is cleared.
const medalTaught=()=>store.stars(idOf(1))>=1;
TRACK.mapList=lang=>{const t=L(lang),sel=TRACK.selected||0;
 return maps().map((m,i)=>{const open=store.unlocked(i),s=store.stars(m.id);
  return {index:i,id:m.id,unlocked:open,stars:s,selected:i===sel,day:t.day(i+1),name:mapName(m,lang),mark:open?starGlyphs(s):t.locked,
   score:open&&m.target?medalTaught()?t.listBest(store.bestScore(m.id),m.target):(store.bestScore(m.id)?t.bestScore(store.bestScore(m.id)):""):"", // fix 2: no medal in the list before it is taught
   label:t.day(i+1)+" · "+mapName(m,lang)+" "+(open?starGlyphs(s):"· "+t.locked)};}).concat(dailyItem(t,lang,sel),otItem(t,lang,sel));};
// The overtime entry, after the daily route; it opens with a star on the last day.
function otItem(t,lang,sel){if(typeof TRACK.overtimeMap!=="function")return [];const i=maps().length+1,open=otOpen(),m=TRACK.overtimeMap(),s=store.stars(m.id);
 const name=mapName(maps().find(x=>x.id===m.base),lang);
 return [{index:i,id:m.id,unlocked:open,stars:s,selected:i===sel,day:t.overtime,name,mark:open?starGlyphs(s):t.locked,
  score:open?t.otList(store.bestScore(m.id)):"",label:t.overtime+" · "+name+" "+(open?starGlyphs(s):"· "+t.locked)}];}
// The calendar date before a "YYYY-MM-DD" seed, or "" for any other seed.
const dayBefore=s=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return "";const d=new Date(s+"T00:00:00Z");return isNaN(d)?"":new Date(d-864e5).toISOString().slice(0,10);};
// The daily route entry, after the eight days; it opens with day 3. It also shows the last daily route's best.
function dailyItem(t,lang,sel){if(typeof TRACK.dailyMap!=="function")return [];const i=maps().length,open=dailyOpen(),m=TRACK.dailyMap(TRACK.seed||""),s=store.stars(m.id);
 const name=mapName(maps().find(x=>x.id===m.base),lang),p=store.prevDaily(m.id),y=dayBefore(String(m.id).slice(6));
 const prev=p&&p.id!==m.id&&p.best>0?t.prevBest(p.best,!!y&&p.id==="daily-"+y):"";
 return [{index:i,id:m.id,unlocked:open,stars:s,selected:i===sel,day:t.daily,name,mark:open?starGlyphs(s):t.locked,
  score:open?t.listBest(store.bestScore(m.id),m.target)+prev:"",label:t.daily+" · "+name+" "+(open?starGlyphs(s):"· "+t.locked)}];}
TRACK.hasNext=()=>{const i=(TRACK.selected||0)+1;return i<maps().length&&store.unlocked(i);};

// Buttons are real <button>s with the overlay's own classes; this style only sets sizes (44 px or more) and the grid.
const css=document.createElement("style");
css.textContent=".pp-track-maps[hidden],.pp-track-mode[hidden]{display:none!important}.pp-track-maps{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin:0 auto 14px;max-width:420px}"+
 ".pp-track-maps button,.pp-track-mode,.pp-track-btn{min-height:44px;min-width:44px;border-radius:14px;border:1px solid transparent;padding:6px 8px;font-weight:900;font-size:12px;line-height:1.25;cursor:pointer}"+
 ".pp-track-maps button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}"+
 ".pp-track-maps button[disabled]{opacity:.55;cursor:default}.pp-track-maps .pp-day{font-size:10px;letter-spacing:.06em}.pp-track-maps .pp-mark{letter-spacing:.08em}.pp-track-maps .pp-best{font-size:10px;font-weight:800;opacity:.85}.pp-track-maps .pp-daily{grid-column:1/-1}"+
 ".pp-track-mode{display:block;margin:12px auto 0;border-radius:999px;padding:8px 16px;font-size:11px}"+
 ".pp-track-btn{border-radius:999px}";
document.head.append(css);

// Fills `box` with the map buttons; pick(i) is called with the chosen map index.
TRACK.renderMapList=(box,lang,pick)=>{
 const items=TRACK.mapList(lang);box.replaceChildren();
 for(const it of items){
  const b=document.createElement("button");b.type="button";b.className=(it.selected?"lab-primary":"lab-secondary")+(isDaily(it.id)||isOT(it.id)?" pp-daily":"");
  b.disabled=!it.unlocked;b.setAttribute("aria-label",it.label);if(it.selected)b.setAttribute("aria-pressed","true");
  const d=document.createElement("span");d.className="pp-day";d.textContent=it.day+(it.unlocked?" · "+it.mark:"");
  const n=document.createElement("span");n.className="pp-name";n.textContent=it.unlocked?it.name:it.name+" · "+it.mark;
  b.append(d,n);if(it.score){const sc=document.createElement("span");sc.className="pp-best";sc.textContent=it.score;b.append(sc);}
  if(it.unlocked)b.onclick=()=>pick(it.index);box.append(b);
 }
 box.hidden=!items.length;
};

// The result card's meta line in switch-track mode: the day's score target (the Rush medal, not a star) and whether this run met it.
TRACK.metaText=lang=>{const r=window.mwTrackResult,m=r&&mapById(r.mapId),z=zh(lang);
 if(r&&r.done&&m&&maps()[0]===m&&!medalTaught())return ""; // day 1: no meta line until the medal is taught (fix 2)
 if(m&&m.endless)return L(lang).otMeta;
 if(!m||!m.target)return z?"道岔调度":"SWITCH YARD";const sc=Math.floor(+r.score||0);
 return r.done&&sc>=m.target?(z?"达成目标 "+m.target+" 分":"TARGET "+m.target+" BEATEN"):(z?"冲刺奖章 "+m.target+" 分":"MEDAL AT "+m.target);};
// ---- The next yard, drawn small on the result card (GAMEPLAY-PLAN f) ----
// Placeholder art: belts, switches, trucks and the new piece as plain shapes in the board palette (src/vip-games/parcel-panic/PROMPTS.md, slot P9).
// The new piece (map.teach.kind) pulses; with reduced motion it is a still ring.
TRACK.nextYard=()=>{const r=window.mwTrackResult,m=r&&mapById(r.mapId),i=maps().indexOf(m),nm=maps()[i+1];
 return r&&r.done&&m&&!m.daily&&!m.endless&&nm&&nm.teach&&store.unlocked(i+1)?nm:null;};
TRACK.drawYard=(cv,m,lang)=>{const N=m.nodes,[C,R]=m.grid,dpr=Math.min(2,window.devicePixelRatio||1),W=240,cell=Math.min(W/C,200/R),H=Math.round(cell*R),c=cv.getContext("2d");
 cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);for(const [k,v] of [["width",W+"px"],["height",H+"px"],["aspect-ratio","auto"],["max-height",H+"px"]])cv.style.setProperty(k,v,"important");
 const X=n=>(n.x+.5)*cell+(W-cell*C)/2,Y=n=>(n.y+.5)*cell,COL=["#47ddfc","#ffcb68","#fd79a8"],kind=m.teach.kind,hot=k=>N[k].type===kind,
  still=matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
 const paint=t=>{c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);c.fillStyle="#342b56";c.beginPath();c.roundRect?c.roundRect(0,0,W,H,12):c.rect(0,0,W,H);c.fill();
  c.lineCap="round";for(const [a,b] of m.edges){c.strokeStyle="#9a7895";c.lineWidth=cell*.5;c.beginPath();c.moveTo(X(N[a]),Y(N[a]));c.lineTo(X(N[b]),Y(N[b]));c.stroke();
   c.strokeStyle="#342945";c.lineWidth=cell*.34;c.stroke();}
  for(const [k,n] of Object.entries(N)){const x=X(n),y=Y(n),sz=cell*.36;
   if(n.type==="truck"){c.fillStyle=COL[n.colour]||"#ddcee9";c.fillRect(x-sz*1.3,y-sz,sz*2.6,sz*2);}
   else if(n.type==="switch"){c.fillStyle="#f6eeff";c.beginPath();c.arc(x,y,sz*.8,0,7);c.fill();}
   else if(n.type==="siding"){c.strokeStyle="#ddcee9";c.lineWidth=2;c.setLineDash([3,3]);c.strokeRect(x-sz*1.2,y-sz,sz*2.4,sz*2);c.setLineDash([]);}
   else if(n.type==="scan"){c.fillStyle="#ffcb68";c.font="800 "+Math.round(sz*1.6)+"px system-ui,sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillText("?",x,y);}
   else if(n.type==="spawn"){c.fillStyle="#ddcee9";c.beginPath();c.moveTo(x-sz,y-sz*.6);c.lineTo(x+sz,y-sz*.6);c.lineTo(x,y+sz*.8);c.fill();}
   if(hot(k)){const p=still?1:.55+.45*Math.sin(t/260);c.strokeStyle="rgba(255,203,104,"+p.toFixed(2)+")";c.lineWidth=3;c.beginPath();c.arc(x,y,cell*(.62+(still?0:.08*Math.sin(t/260))),0,7);c.stroke();}}};
 paint(0);if(still)return;const loop=t=>{if(!cv.isConnected)return;paint(t);requestAnimationFrame(loop);};requestAnimationFrame(loop);};
// ---- Result card text ----
TRACK.resultText=lang=>{
 const r=window.mwTrackResult;if(!r)return null;const t=L(lang),m=mapById(r.mapId),i=Math.max(0,maps().indexOf(m)),last=store.last&&store.last.mapId===r.mapId?store.last:null;
 const stars=r.done?clampStars(r.stars):0,ot=!!(m&&m.endless);
 // VIP first-play fix 2 (verify HOLD 14:20Z): the day-1 result card is the kicker, the title with its stars and ONE
 // line that teaches what the stars need (the next star, or a perfect day). The medal is first taught on the day-2
 // HUD, so day 1 names no 冲刺奖章 and no forgiven count; once day 2 is cleared a day-1 card is the full card again.
 if(r.done&&i===0&&m&&!m.daily&&!ot&&maps()[0]===m&&!medalTaught()){const a2=m.allow2!=null?m.allow2:1; // until day 2 (the medal) is cleared
  return {kicker:t.passed(1),title:mapName(m,lang)+" · "+starGlyphs(stars)+"\u00a0"+t.stars(stars),desc:stars===3?t.perfect:stars===2?t.need3:t.need2(a2),outcome:"passed",dayOne:true};}
 const parts=[ot?t.otDelivered(r.delivered||0):t.delivered(r.delivered||0,r.total||0),t.returns(r.returns||0)];
 // parcel-8 (director 18:01Z and 18:10Z B4): beside the returns, a wrong truck is named with the star it cost; on a
 // forgiving day the boxes sent round are counted too, so 「退货 0 件」 never stands alone after a miss.
 if(!ot&&(r.wrong|0)>0)parts.push(t.wrongLost(r.wrong|0,r.forgiven|0));
 const ex=(r.expressOk||0)+(r.expressLate||0);if(ex)parts.push(t.express(r.expressOk||0,ex));
 if(last&&last.best>stars)parts.push(t.best(last.best));
 // The score target itself is on the meta line (TRACK.metaText); here a new best, or the best to beat.
 if(r.done&&m&&m.target){const sc=Math.floor(+r.score||0);
  if(last&&last.newBest)parts.push(t.newBest(sc));else if(last&&last.bestScore>sc)parts.push(t.bestScore(last.bestScore));
  // Every lost star names its reason; a perfect day is 3 stars, and the score target is the separate Rush medal.
  if(stars===3)parts.push(t.perfect);else if(stars===2)parts.push((r.expressLate>0&&!(r.wrong>0))?t.need3late:t.need3);
  if(stars===1&&m.allow2!=null&&(r.returns||0)>m.allow2)parts.push(t.need2(m.allow2));
  // parcel-9 G6 (2): the card names only controls the player has seen (rule H2/H1): no NEXT NOW tip when it never showed.
  parts.push(sc>=m.target?t.medal:t.medalNeed(m.target-sc,r.callSeen!==0));
  const nm=maps()[i+1];if(!m.daily&&nm&&!(TRACK.nextYard&&TRACK.nextYard()))parts.push(t.preview(i+2,mapName(nm,lang)));} // its new piece is the picture under the card text (TRACK.nextYard)
 // A failed day (day 3 on): how close it came, and one tip of at most 12 words.
 const cap=(m&&m.maxReturns)||5;
 if(!r.done&&!ot){parts.length=0;parts.push(t.failHow(r.delivered||0,r.total||0,r.returns||0,cap),(r.expressLate||0)*2>(r.returns||0)?t.tipLate:t.tipWrong);}
 // Overtime: the best score to beat, and how far the next star was.
 if(ot){const sc=Math.floor(+r.score||0),nx=(m.starAt||[]).find(v=>v>(r.delivered||0));
  if(last&&last.newBest)parts.push(t.newBest(sc));else if(last&&last.bestScore>sc)parts.push(t.bestScore(last.bestScore));
  if(nx)parts.push(t.otNext(nx-(r.delivered||0),stars+1));}
 if(last&&last.otUnlocked)parts.push(t.otUnlocked);
 // A newly opened day is named by the preview line above; only say it here when there was no preview.
 if(last&&last.newlyUnlocked&&!(r.done&&m&&m.target&&!m.daily&&maps()[i+1]))parts.push(t.unlocked(i+2));
 // The day's outcome and why it ended come first; the delivered/returns facts share one line, then one line per fact.
 // Under three stars, say the order repeats so a retry can be planned (e15c1dcc gameplay point: the player can get better).
 if(!ot&&!(m&&m.daily)&&stars<3)parts.push(t.sameOrder);
 if(!ot&&!(m&&m.daily)){const why=r.done?(m&&m.passAtCap&&(r.returns|0)>=cap?t.whyCap:t.whyDone(r.total||0,m&&(m.noFail||m.passAtCap)?0:cap,!!(m&&(m.noFail||m.passAtCap)))):t.whyOver(cap),facts=r.done?parts.splice(0,ex?3:2).join(" · "):parts.shift();
  return {kicker:r.done?t.passed(i+1):t.failed(i+1),title:mapName(m,lang)+" · "+starGlyphs(stars)+"\u00a0"+t.stars(stars),desc:[why,facts,...parts].join("\n"),outcome:r.done?"passed":"failed"};}
 return {kicker:ot?t.otDone:r.done?(m&&m.daily?t.dailyDone:t.done(i+1)):t.over,title:mapName(m,lang)+" · "+starGlyphs(stars)+"\u00a0"+t.stars(stars),desc:parts.join(" · ")};
};
})();
