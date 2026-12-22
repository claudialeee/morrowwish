/* Parcel Panic VIP upgrade: Career and hub level. Registers in MWParcelHub.MODS (see the mod notes at the top of parcel-hub.js). */
/* Every run, finished or failed, earns hub XP (saved under the Web Storage key "pp-career-v1"; the page guard adds the mwvip: prefix). Hub levels unlock features: other
   upgrades gate themselves on opts.level (the board passes HUB.career.level() to createSim); this file owns the unlock
   table, the XP curve, the district days (from level 5 each run gets a twist picked from the run seed) and their display.
   API: HUB.career = {level(), xp(), next(), add(run), district(seed, level), unlocks, ...}. Text only, no new art. */
(()=>{"use strict";
const HUB=window.MWParcelHub=window.MWParcelHub||{MODS:[]};HUB.MODS=HUB.MODS||[];HUB.RESULT_EXTRA=HUB.RESULT_EXTRA||[];
const KEY="pp-career-v1",DISTRICT_LEVEL=5;
// XP to reach level L (cumulative): A*(L-1)+B*(L-1)^2. A strong player earns about 450 XP a run (a full day plus some
// overtime): level 2 after 1 day, level 5 after about 7, level 10 after about 30.
const A=200,B=140,MAX_LEVEL=99;
const xpAt=L=>L<=1?0:A*(L-1)+B*(L-1)*(L-1);
const levelOf=xp=>{let L=1;while(L<MAX_LEVEL&&xpAt(L+1)<=xp)L++;return L;};
// One run's XP: parcels delivered, 20 a cleared shift, 50 a star, 100 for completing the day.
const num=v=>Number.isFinite(+v)&&+v>0?Math.floor(+v):0;
const xpFor=r=>!r?0:num(r.delivered)+20*Math.min(5,num(r.shifts))+50*Math.min(3,num(r.stars))+(r.dayDone?100:0);
const runOf=s=>({delivered:s.stats.delivered,shifts:Math.min(s.shift,(HUB.SHIFTS||[]).length||5),stars:s.dayDone?s.stars:0,dayDone:!!s.dayDone});
const unlocks=[
 {level:2,id:"fragile",en:"FRAGILE",zh:"易碎"},
 {level:3,id:"heavy",en:"HEAVY",zh:"重件"},
 {level:4,id:"orders2",en:"HARDER ORDERS",zh:"更难的订单"},
 {level:5,id:"districts",en:"DISTRICTS",zh:"街区"},
 {level:7,id:"districts2",en:"MORE DISTRICTS",zh:"更多街区"}
];
// District days: one twist per run from level 5, picked from the run seed (the daily roster), applied through tune.
// No district moves the gold ×2 or white ? signs, so the drawn marks stay true.
const DISTRICTS=[
 {id:"rainy",min:5,en:"RAINY MONDAY",zh:"雨天周一",tip:{en:"BELT 8% FASTER",zh:"传送带快 8%"},tune:{T:v=>v*.92}},
 {id:"holiday",min:5,en:"HOLIDAY RUSH",zh:"节日高峰",tip:{en:"EXPRESS PAYS ×2",zh:"加急件得分 ×2"},tune:{gain:(v,x)=>x&&x.parcel&&x.parcel.kind==="express"?v*2:undefined}},
 {id:"night",min:5,en:"NIGHT SHIFT",zh:"夜班",tip:{en:"MORE MYSTERY BOXES",zh:"盲盒更多"},mystery:.15},
 {id:"light",min:5,en:"LIGHT LOAD",zh:"轻货日",tip:{en:"TRUCKS BACK SOONER",zh:"货车回得更快"},tune:{trip:v=>v*.8}},
 {id:"payday",min:5,en:"BIG PAYDAY",zh:"发薪日",tip:{en:"TRUCKS PAY ×1.2",zh:"货车收入 ×1.2"},tune:{pay:v=>v*1.2}},
 {id:"storm",min:7,en:"STORM WARNING",zh:"风暴预警",tip:{en:"FAST BELT · TRUCK PAY ×1.3",zh:"传送带更快 · 货车收入 ×1.3"},tune:{T:v=>v*.9,pay:v=>v*1.3}},
 {id:"market",min:7,en:"MARKET DAY",zh:"赶集日",tip:{en:"MORE PARCELS · SHIFT BONUS ×2",zh:"包裹更密 · 收班奖励 ×2"},tune:{I:v=>v*.92,shiftBonus:v=>v*2}}
];
const hash=str=>{let n=2166136261;for(const ch of String(str))n=Math.imul(n^ch.charCodeAt(0),16777619);n^=n>>>13;n=Math.imul(n,0x5bd1e995);return(n^n>>>15)>>>0;};
const pool=L=>DISTRICTS.filter(d=>L>=d.min);
const district=(seed,L)=>{L=L==null?career.level():L;if(!(L>=DISTRICT_LEVEL)||seed==null)return null;const p=pool(L);return p[hash(seed+"|district")%p.length];};
// Storage: plain key (the page prefixes it); every access in try/catch, and a corrupt or missing store starts a fresh career.
const fresh=()=>({v:1,xp:0,runs:0,days:0});
function read(){try{const raw=localStorage.getItem(KEY);if(!raw)return fresh();const o=JSON.parse(raw);
  if(!o||typeof o!=="object"||!Number.isFinite(o.xp)||o.xp<0)return fresh();return{v:1,xp:Math.floor(o.xp),runs:num(o.runs),days:num(o.days)};}catch{return fresh();}}
function write(c){try{localStorage.setItem(KEY,JSON.stringify(c));}catch{}}
let cur=read(),last=null;
const career={
 KEY,DISTRICTS,DISTRICT_LEVEL,unlocks,xpAt,levelOf,xpFor,runOf,pool,
 level:()=>levelOf(cur.xp),xp:()=>cur.xp,runs:()=>cur.runs,
 // The next level: the XP it needs, progress inside this level, and the next unlock still ahead (or null).
 next(){const L=levelOf(cur.xp),from=xpAt(L),at=xpAt(L+1);return{level:L+1,at,left:at-cur.xp,into:cur.xp-from,span:at-from,unlock:unlocks.find(u=>u.level>L)||null};},
 // Add one run ({delivered, shifts, stars, dayDone} or a sim state); returns the XP gained, the level change and new unlocks.
 add(run){if(run&&run.stats)run=runOf(run);cur=read();const gain=xpFor(run),from=levelOf(cur.xp);
  cur.xp+=gain;cur.runs++;if(run&&run.dayDone)cur.days++;write(cur);const to=levelOf(cur.xp);
  last={gain,from,to,xp:cur.xp,unlocks:unlocks.filter(u=>u.level>from&&u.level<=to)};return last;},
 district,last:()=>last,reload(){cur=read();return cur;}
};
HUB.career=career;
const L2=(zh,o)=>zh?o.zh:o.en;
const T={
 lv:(zh,n)=>zh?"仓库 "+n+" 级":"HUB LV "+n,
 xp:(zh,a,b)=>a+"/"+b+(zh?" 经验":" XP"),
 next:(zh,u)=>zh?"下一级解锁："+u.level+" 级 · "+u.zh:"NEXT: LV "+u.level+" · "+u.en,
 togo:(zh,n)=>zh?"下一级：还差 "+n.left+" 经验":"NEXT: LV "+n.level+" · "+n.left+" XP TO GO",
 today:(zh,d)=>zh?"今日街区："+d.zh+" · "+d.tip.zh:"TODAY: "+d.en+" · "+d.tip.en
};
// Result card clause: "+180 XP · LV 3 → 4 · NEW: HEAVY" / "+180 经验 · 等级 3 → 4 · 解锁：重件".
HUB.RESULT_EXTRA.push((lang,r)=>{if(!last)return "";const zh=lang==="zh";
 let s="+"+last.gain+(zh?" 经验 · 等级 ":" XP · LV ")+last.from+(last.to>last.from?" → "+last.to:"");
 if(last.unlocks.length)s+=(zh?" · 解锁：":" · NEW: ")+last.unlocks.map(u=>L2(zh,u)).join(zh?"、":", ");
 return s;});
HUB.MODS.push({id:"career",
 // Sim: the run's level comes from opts.level (missing = level 1, so nothing changes); the district from opts.seed when the
 // board passes it, else from this mod's own seeded stream (still fixed by the seed). No district = no hooks at all.
 sim(sim,ctx){
  const o=ctx.opts||{},lv=Number.isFinite(o.level)?o.level:1;last=null;
  let d=null;if(lv>=DISTRICT_LEVEL){d=o.seed!=null?district(o.seed,lv):(p=>p[Math.floor(ctx.rng()*p.length)])(pool(lv));}
  sim.state.career={level:lv,district:d?d.id:null};
  if(!d)return null;
  const tn=d.tune||{};
  return{tune(k,v,x){
   if(k==="kind"&&d.mystery)return v==="normal"&&x&&x.shift>=3&&ctx.rng()<d.mystery?"mystery":undefined;
   return tn[k]?tn[k](v,x):undefined;}};
 },
 board:{
  draw(ctx){
   const {g,s,P,pl,zh,txt}=ctx,cs=s.career||{},lv=cs.level||career.level(),d=cs.district?DISTRICTS.find(x=>x.id===cs.district):null;
   if(s.phase==="play"){
    // A tiny level tag: phones at the right end of the lives row (clear of the timer bar), desktop under the lives.
    if(P)txt(520,95,T.lv(zh,lv),14,pl.sub,"right");
    else{txt(26,64,T.lv(zh,lv),14,pl.sub,"left");if(d)txt(26,83,L2(zh,d),13,pl.sub,"left");}
    return;
   }
   if(s.phase!=="intro"&&s.phase!=="break")return;
   const n=career.next(),head=T.lv(zh,career.level())+" · "+T.xp(zh,n.into,n.span),nx=n.unlock?T.next(zh,n.unlock):T.togo(zh,n);
   const bottom=d?T.today(zh,d):"";
   if(s.choice){
    // A perk choice fills the lanes: the hub line goes between the truck text and the bottom line.
    txt(g.w/2,P?907:659,head,P?15:14,pl.sub);
    txt(g.w/2,g.bottomY,bottom||nx,g.bottomSize,pl.bottom);return;
   }
   // The break text is centred on the lanes; these lines sit at the lane top, above it.
   txt(g.w/2,g.laneTop+(P?24:18),head,P?18:16,pl.text);
   txt(g.w/2,g.laneTop+(P?50:38),nx,P?16:14,pl.sub);
   // The district: on the bottom line at the first intro; at a break the orders upgrade uses the bottom line, so it goes on the
   // free line between the truck text and the bottom line.
   if(bottom){if(s.phase==="intro")txt(g.w/2,g.bottomY,bottom,g.bottomSize,pl.bottom);else txt(g.w/2,P?907:659,bottom,P?15:14,pl.bottom);}
  },
  // Exactly one award per run, when the run ends.
  handle(ctx,e){if(e.type!=="over"||!ctx.s||ctx.s.careerAwarded)return;ctx.s.careerAwarded=true;career.add(runOf(ctx.s));}
 }});
})();
