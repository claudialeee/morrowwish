/* Parcel Panic VIP, switch-track mode: the eight route maps (one "day" each). Format: see TRACK-SPEC.md "Map format".
   Belts run on columns/rows two cells apart so parallel belts keep one empty cell between them. Colours: 0 cyan, 1 yellow, 2 pink. */
(()=>{const TRACK=window.MWParcelTrack=window.MWParcelTrack||{};
const truck=(x,y,colour,cap,away)=>({x,y,type:"truck",colour,cap,away});
TRACK.MAPS=[
 {id:"m1",target:290,name:{en:"First Switch",zh:"第一个道岔"},
  tip:{en:"Tap the switch to send each box to the truck of its colour.",zh:"点道岔，把每个包裹送进同色的货车。"},
  calm:true,grid:[5,8],speed:0.82,
  nodes:{A:{x:2,y:0,type:"spawn"},S1:{x:2,y:3,type:"switch",out:["L1","R1"],start:0},
   L1:{x:0,y:3},R1:{x:4,y:3},T0:truck(0,7,0,3,5),T1:truck(4,7,1,3,5)},
  edges:[["A","S1"],["S1","L1"],["S1","R1"],["L1","T0"],["R1","T1"]],
  parcels:{count:8,gap:3.7,first:0.6,colours:[0,1],express:0,mystery:0,expressTime:14,squeeze:true},spawns:["A"],
  // parcel-8b (director 19:33Z DIFFICULTY 4): Day 1 is 8 boxes and its belt runs 15% faster from the 5th box on.
  // Human pace (SPEC-human-pace, PA 12-24): speed 0.82 (was 1.3), so each box is on the belt 3.7 s, then 3.2 s after the
  // ramp, before it reaches the switch: R 2.5 s to read its label plus 600 ms to react (spec v2 C3), with a margin.
  rampAfter:4,rampMul:1.15},

 {id:"m2",target:900,name:{en:"Three Bays",zh:"三个车位"},
  tip:{en:"Switches stay where you set them. The second switch sorts gold from pink.",zh:"道岔拨到哪边就停在哪边。第二个道岔分开黄色和粉色。"},
  // One new piece at a time (stranger runs at edbb7f16 and 85dc56f6): one switch and two bays for the first six boxes,
  // then the second switch and the pink bay open with a pink box; the truck tap is coached later (board).
  // parcel-6 (director 14:36Z fix 2): Day 2 adds one idea, the second switch. All three bays are open from the start, the
  // new switch is taught at its first wrong box, and sending a truck early waits for day 3.
  newSw:"S2",noShip:true,
  grid:[7,11],speed:1.1,
  nodes:{A:{x:3,y:0,type:"spawn"},S1:{x:3,y:3,type:"switch",out:["L1","S2"],start:1},L1:{x:1,y:3},
   S2:{x:3,y:5,type:"switch",out:["T1","R2"],start:0},R2:{x:5,y:5},
   T0:truck(1,10,0,4,5),T1:truck(3,10,1,4,5),T2:truck(5,10,2,4,5)},
  edges:[["A","S1"],["S1","L1"],["L1","T0"],["S1","S2"],["S2","T1"],["S2","R2"],["R2","T2"]],
  parcels:{count:16,gap:3.2,first:2.4,intro:6,ramp:[[0,5],[6,4.8],[12,4.2],[18,3.6]],colours:[0,1,2],express:0,mystery:0,expressTime:17},spawns:["A"]},

 {id:"m3",target:860,name:{en:"The Siding",zh:"暂存线"},
  tip:{en:"Truck gone? Park a box in the siding, then tap it to release.",zh:"货车开走了？先把包裹停进暂存线，再点击放行。"},
  // VIP first-play fix (PP4): one new thing on day 3, the siding. Below its gate (S1, at the top) the yard is day 2's: two
  // colour switches, three trucks that hold 4 each, and 20 boxes at day 2's pace (it was 3 colour switches, 3-box trucks
  // and 26 boxes at once). The ids stay, so saved stars still count. Medal 860: perfect no-call 570 plus the old margin
  // per box (370/26 x 20).
  grid:[7,12],speed:1.1,
  nodes:{A:{x:3,y:0,type:"spawn"},S1:{x:3,y:2,type:"switch",out:["J","H"],start:0},H:{x:5,y:2,type:"siding",cap:2,out:"Q"},Q:{x:5,y:4},J:{x:3,y:4,gap:3},
   S2:{x:3,y:6,type:"switch",out:["L1","S3"],start:1},L1:{x:1,y:6},
   S3:{x:3,y:8,type:"switch",out:["T1","R3"],start:0},R3:{x:5,y:8},
   T0:truck(1,11,0,4,6),T1:truck(3,11,1,4,6),T2:truck(5,11,2,4,6)},
  edges:[["A","S1"],["S1","J"],["S1","H"],["H","Q"],["Q","J"],["J","S2"],["S2","L1"],["L1","T0"],["S2","S3"],
   ["S3","T1"],["S3","R3"],["R3","T2"]],
  parcels:{count:20,gap:3.3,colours:[0,1,2],express:0,mystery:0,expressTime:16},spawns:["A"]},

 {id:"m4",target:1030,name:{en:"Mystery Boxes",zh:"问号包裹"},
  tip:{en:"A mystery box (?) shows its colour at SCAN. Set the switches after that.",zh:"问号包裹经过扫描点才显示颜色，之后再拨道岔。"},
  grid:[7,11],speed:1.22,
  nodes:{A:{x:3,y:0,type:"spawn"},SC:{x:3,y:2,type:"scan"},
   S1:{x:3,y:5,type:"switch",out:["L1","S2"],start:1},L1:{x:1,y:5},
   S2:{x:3,y:7,type:"switch",out:["T1","R2"],start:0},R2:{x:5,y:7},
   T0:truck(1,10,0,4,5),T1:truck(3,10,1,4,5),T2:truck(5,10,2,4,5)},
  edges:[["A","SC"],["SC","S1"],["S1","L1"],["L1","T0"],["S1","S2"],["S2","T1"],["S2","R2"],["R2","T2"]],
  parcels:{count:24,gap:2.6,colours:[0,1,2],express:0,mystery:0.35,expressTime:14},spawns:["A"]},

 {id:"m5",target:1320,name:{en:"The Loop",zh:"环形线"},
  tip:{en:"The loop takes a box back up past SCAN, so a box you sent the wrong way gets a second try.",zh:"环线把包裹经扫描点送回上游，走错的包裹还有一次机会。"},
  grid:[7,12],speed:1.0,
  nodes:{A:{x:3,y:0,type:"spawn"},M:{x:3,y:2,gap:2},S1:{x:3,y:4,type:"switch",out:["L1","S2"],start:1},L1:{x:1,y:4},
   S2:{x:3,y:7,type:"switch",out:["T1","S3"],start:0},S3:{x:5,y:7,type:"switch",out:["T2","U1"],start:0},
   U1:{x:6,y:7},SC:{x:6,y:4,type:"scan"},U2:{x:6,y:2},
   T0:truck(1,11,0,4,5),T1:truck(3,11,1,4,5),T2:truck(5,11,2,4,5)},
  edges:[["A","M"],["M","S1"],["S1","L1"],["L1","T0"],["S1","S2"],["S2","T1"],["S2","S3"],["S3","T2"],
   ["S3","U1"],["U1","SC"],["SC","U2"],["U2","M"]],
  parcels:{count:26,gap:3.9,colours:[0,1,2],express:0,mystery:0.3,expressTime:16},spawns:["A"]},

 {id:"m6",target:1140,name:{en:"Express Lane",zh:"快速通道"},
  tip:{en:"Send express boxes down ». Boxes take turns at the join.",zh:"加急包裹在倒计时，走 » 快速带。两条带汇合处，包裹轮流通过。"},
  grid:[7,12],speed:1.25,
  nodes:{A:{x:3,y:0,type:"spawn"},S1:{x:3,y:2,type:"switch",out:["P1","F1"],start:0},
   P1:{x:1,y:2},SC:{x:1,y:3,type:"scan"},P2:{x:1,y:4},F1:{x:5,y:2},F2:{x:5,y:4},J:{x:3,y:4,gap:2.6},
   S2:{x:3,y:7,type:"switch",out:["L2","S3"],start:1},L2:{x:1,y:7},
   S3:{x:3,y:9,type:"switch",out:["T1","R3"],start:0},R3:{x:5,y:9},
   T0:truck(1,11,0,4,5),T1:truck(3,11,1,4,5),T2:truck(5,11,2,4,5)},
  edges:[["A","S1"],["S1","P1"],["P1","SC"],["SC","P2"],["P2","J"],
   ["S1","F1",{fast:true}],["F1","F2",{fast:true}],["F2","J",{fast:true}],
   ["J","S2"],["S2","L2"],["L2","T0"],["S2","S3"],["S3","T1"],["S3","R3"],["R3","T2"]],
  parcels:{count:24,gap:2.5,colours:[0,1,2],express:0.2,mystery:0.04,expressTime:15},spawns:["A"]},

 {id:"m7",target:1290,name:{en:"Two Chutes",zh:"双入口"},
  tip:{en:"Two chutes feed one belt. Watch both before you flip.",zh:"两个入口汇入同一条传送带，两边都看好再拨。"},
  grid:[7,12],speed:1.25,
  nodes:{A:{x:1,y:0,type:"spawn"},B:{x:5,y:0,type:"spawn"},
   S1:{x:1,y:3,type:"switch",out:["N1","J"],start:0},S2:{x:5,y:3,type:"switch",out:["J","N2"],start:1},J:{x:3,y:3},
   S3:{x:3,y:6,type:"switch",out:["S4","N2"],start:0},N2:{x:5,y:6},
   S4:{x:3,y:8,type:"switch",out:["N1","T1"],start:1},N1:{x:1,y:8},
   T0:truck(1,11,0,4,5),T1:truck(3,11,1,4,5),T2:truck(5,11,2,4,5)},
  edges:[["A","S1"],["S1","N1"],["N1","T0"],["S1","J"],["B","S2"],["S2","J"],["S2","N2"],["J","S3"],
   ["S3","N2"],["N2","T2"],["S3","S4"],["S4","N1"],["S4","T1"]],
  parcels:{count:30,gap:2.32,colours:[0,1,2],express:0.12,mystery:0,expressTime:15},spawns:["A","B"]},

 {id:"m8",target:1180,name:{en:"Rush Hour",zh:"高峰时段"},
  tip:{en:"Everything at once. Plan two boxes ahead.",zh:"所有机关一起上。提前想好后面两个包裹。"},
  grid:[7,12],speed:0.9,
  nodes:{A:{x:2,y:0,type:"spawn"},B:{x:4,y:0,type:"spawn"},M:{x:2,y:1,gap:1.6},N:{x:4,y:1},U2:{x:6,y:1},
   S1:{x:2,y:3,type:"switch",out:["S2","H"],start:0},H:{x:0,y:3,type:"siding",cap:2,out:"Q"},Q:{x:0,y:5},
   S2:{x:2,y:5,type:"switch",out:["S3","R"],start:0},R:{x:4,y:5},SC:{x:4,y:7,type:"scan"},
   S3:{x:2,y:8,type:"switch",out:["L","T1"],start:1},L:{x:0,y:8},
   S4:{x:4,y:9,type:"switch",out:["T2","U"],start:0},U:{x:6,y:9},
   T0:truck(0,11,0,4,5),T1:truck(2,11,1,4,5),T2:truck(4,11,2,4,5)},
  edges:[["A","M"],["B","N"],["N","M",{fast:true}],["U2","N",{fast:true}],["M","S1"],
   ["S1","H"],["H","Q"],["Q","S2"],["S1","S2"],["S2","S3"],["S2","R",{fast:true}],
   ["S3","L"],["L","T0"],["S3","T1"],["R","SC"],["SC","S4"],["S4","T2"],["S4","U"],["U","U2",{fast:true}]],
  parcels:{count:26,gap:2.85,colours:[0,1,2],express:0.15,mystery:0.1,expressTime:19},spawns:["A","B"]}
];
// The daily route: one of days 3-8 picked by the date seed, with eight more parcels, a tighter gap and more express parcels.
// The gap is 0.65 x the base day's, never under 1.7 s (parcel-11: at 1.63 s the day-6 remix made express boxes late even
// for the careful bot), and the second star allows no returns, so the daily route is harder than day 8 for every player.
// The same seed always gives the same route (a shared ?seed= link plays the same daily route).
// Each day's target (the third star) is set from what early callers score on a clean day (tgt.mjs): a good caller
// (call while fewer than 6-8 boxes ride the belt) reaches it on most seeds of days 1-3, about 40% on days 4-5, and
// rarely on days 6-8; a player who never calls early never does. Calling more than that costs clean days. Perfect no-call days: m1 350, m2 900, m3 570 (TRACK.perfectScore; the PP4 day 3), m4 900, m5 870, m6/m7 1050, m8 930.
// The second star allows 2 returns on every day (parcel-11: one bar for the whole run; the daily route allows none).
// The rising bar is the days themselves (DIFFICULTY.md); the third star is the callers' bar.
// Day 1 cannot be lost (a box at the wrong truck rides round again) and days 1-2 never end on returns: the first
// possible fail is day 3.
TRACK.MAPS.forEach((m,i)=>{m.allow2=2;m.forgive=i===0;m.noFail=i<1;if(i===1){m.maxReturns=10;m.forgiveFirst=6;m.passAtCap=true;}
 // Day 3 cannot fail before the siding is taught: a wrong box rides round again until the siding has released a box once.
 if(i===2)m.forgiveTillLesson=true;});
// One new piece per day (GAMEPLAY-PLAN c; express waits for day 4, so days 2-3 add one thing each). The result card
// shows the next day's yard with this piece lit (kind: which nodes light up) and says what it is.
const TEACH={m2:["switch","A second switch sorts gold from pink","第二个道岔：分开黄色和粉色"],m3:["siding","The siding parks a box while its truck is away","暂存线，货车不在时让包裹先停一停"],
 m4:["scan","Mystery boxes (?) show their colour at SCAN","问号包裹经过扫描才显出颜色"],m5:["scan","The loop: a box rides back past SCAN","环线：包裹绕回扫描点"],
 m6:["spawn","Express boxes: beat the timer","加急包裹：赶在倒计时前送到"],m7:["spawn","Two chutes feed the yard at once","两个入口同时来货"],m8:["switch","Rush hour: every rule at once","高峰时段：所有规则一起来"]};
TRACK.MAPS.forEach(m=>{const t=TEACH[m.id];if(t)m.teach={kind:t[0],en:t[1],zh:t[2]};});
// Score of a perfect day without calling any parcel early (the sim's scoring: 10 + 2 x streak up to 10 per parcel, 30 per
// express, 20 per full truck; the colour bag is split evenly).
TRACK.perfectScore=m=>{const P=m.parcels,n=P.count,cols=P.colours||[0,1,2];let sc=0;for(let i=1;i<=n;i++)sc+=10+2*Math.min(i,10);
 sc+=30*Math.min(Math.round(n*(P.express||0)),Math.max(0,n-2));
 for(const v of Object.values(m.nodes))if(v.type==="truck"){const k=cols.indexOf(v.colour);if(k<0)continue;const got=Math.floor(n/cols.length)+(k<n%cols.length?1:0);sc+=20*Math.floor(got/v.cap);}
 return sc;};
TRACK.dailyMap=seed=>{const str=String(seed||"");let h=2166136261;for(const ch of str)h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;
 const base=TRACK.MAPS[2+h%6],P=base.parcels,count=P.count+8;
 const m={...base,id:"daily-"+str,daily:true,base:base.id,baseName:base.name,name:{en:"Daily Route · "+base.name.en,zh:"每日线路 · "+base.name.zh},
  parcels:{...P,count,gap:Math.max(1.7,+(P.gap*0.65).toFixed(2)),express:Math.max(P.express||0,0.12)},allow2:0};
 // The target is 0.35 of the base day's margin over a perfect no-call day: the tighter gap leaves less time to save.
 m.target=Math.ceil((TRACK.perfectScore(m)+0.35*Math.max(0,(P.target||base.target||0)-TRACK.perfectScore(base)))/10)*10;return m;};
// Overtime: an endless shift on day 8's yard, open once day 8 has a star. The gap closes from 3.2 s to 1.6 s over the first
// 40 parcels and to 0.5 s by parcel 120, and the belt runs 0.2% faster per parcel dropped; express and mystery parcels as
// on day 8. Five returns end the shift (no player outlasts the ramp); stars at 30, 60 and 100 parcels delivered.
TRACK.overtimeMap=()=>{const base=TRACK.MAPS[7],P=base.parcels;
 return {...base,id:"overtime",endless:true,target:0,starAt:[30,60,100],base:base.id,baseName:base.name,
  name:{en:"Overtime · "+base.name.en,zh:"加班 · "+base.name.zh},
  tip:{en:"Overtime: parcels come faster and faster. Five returns end the shift.",zh:"加班：包裹越来越快，退货满五件就下班。"},
  parcels:{...P,count:1000,gap:3.2,ramp:[[0,3.2],[40,1.6],[120,0.5]],speedUp:0.002}};};
// parcel-9 G11 (NEXT-ROUND-PLAN rev 1): the yard pick. After Days 2-7 the result card offers two upgrades for the next
// day's yard; the one taken stays for the rest of the run. Offers come from the date seed and the day, so a replay
// offers the same two. Kinds: a colour's truck back 2 s sooner; a colour's truck holds 1 more; the siding holds 1 more.
// (The plan's fourth, "NEXT NOW cools 1 s faster", is not offered: the cooldown is 1.0 s, so its line would be false.)
// TRACK.PICK_ON switches the pick on; off, no card offers it and no day applies one.
TRACK.PICK_ON=false; // parcel-9: off (G11a/b red in the 02:12Z sweep; plan rev 1 fallback)
const PCOL={en:["Cyan","Gold","Pink"],zh:["青色","黄色","粉色"]};
TRACK.pickText=(p,lang)=>{const z=lang==="zh",c=p.colour!=null?PCOL[z?"zh":"en"][p.colour]:"";
 return p.kind==="fast"?(z?c+"货车快回 2 秒":c+" truck back 2 s sooner"):p.kind==="big"?(z?c+"货车多装 1 件":c+" truck holds 1 more"):(z?"暂存多一格":"Siding holds 1 more");};
TRACK.pickChoices=m=>{const out=[],cols=[...new Set(Object.values(m.nodes).filter(n=>n.type==="truck").map(n=>n.colour))].sort();
 for(const c of cols){out.push({kind:"fast",colour:c});out.push({kind:"big",colour:c});}
 if(Object.values(m.nodes).some(n=>n.type==="siding"))out.push({kind:"siding"});return out;};
TRACK.applyPicks=(m,picks)=>{if(!TRACK.PICK_ON||!picks||!picks.length)return m;
 const c={...m,nodes:Object.fromEntries(Object.entries(m.nodes).map(([k,v])=>[k,{...v}])),picked:picks.slice()};
 for(const p of picks)for(const n of Object.values(c.nodes)){
  if(p.kind==="fast"&&n.type==="truck"&&n.colour===p.colour)n.away=Math.max(2,(n.away||0)-2);
  if(p.kind==="big"&&n.type==="truck"&&n.colour===p.colour)n.cap=(n.cap||3)+1;
  if(p.kind==="siding"&&n.type==="siding")n.cap=(n.cap||2)+1;}
 return c;};
// Two offers of different kinds where the next day allows it (a seeded shuffle of its choices).
TRACK.pickOffers=(m,seed)=>{if(!TRACK.PICK_ON||!m)return [];const ch=TRACK.pickChoices(m);
 let h=2166136261;for(const k of String(seed)+"|"+m.id)h=Math.imul(h^k.charCodeAt(0),16777619)>>>0;
 const r=()=>((h=Math.imul(h^h>>>15,2246822507)+0x9e3779b9>>>0)/4294967296),sh=ch.map(x=>[r(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
 const a=sh[0],b=sh.find(x=>x.kind!==a.kind)||sh[1];return [a,b].filter(Boolean);};
})();
