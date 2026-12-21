/* Parcel Panic VIP upgrade: Dispatch orders (送货单). Registers in MWParcelHub.MODS (see the mod notes at the top of parcel-hub.js).
   From the second shift (shift index 1, when trucks start) each shift posts 2 orders drawn with the mod's own seeded stream from
   a pool of 8 truck jobs (a colour's truck with N+, 2 express on one truck, a clean truck with N+, early sends, full trucks, no
   misses, three trucks out at once, shelf-and-load). A filled order pays a bonus at once; an unfilled one lapses at the end of
   its shift with no cost. Three stars also needs at least half of the day's orders filled. In overtime two orders stay posted
   and a filled one is replaced (they pay, but do not count toward the day).
   Board: the open orders with their progress on the bottom line during play; at a break, one line with what was filled. */
(()=>{"use strict";
const HUB=window.MWParcelHub;if(!HUB)return;
const NAMES={en:["CYAN","GOLD","PINK"],zh:["青色","黄色","粉色"]};
// Rewards before the shift scale (×1 in shift 2, +12% per later shift, ×1.6 in overtime), rounded to 10, kept in 120..300.
const HARD_LEVEL=4;
const REWARD={color:150,express:280,clean:180,early:130,full:160,nomiss:180,three:220,shelf:150};
const NUM_TXT_ZH=["零","一","两","三"];
// The order pool. need(shift,cfg) gives the count asked for; label(o) the short en/zh text; from = first shift index it posts in.
const POOL={
 // Send a truck of colour X with N or more parcels aboard (N never above the shift's smallest truck, so it is always possible).
 color:{from:1,need:(sh,c)=>Math.min(c.capMin,sh<=1?4:5),label:o=>({en:NAMES.en[o.dock]+" "+o.need+"+",zh:NAMES.zh[o.dock]+"满 "+o.need+" 件"})},
 // Two EXPRESS parcels on one truck when it leaves (only once express parcels exist).
 express:{from:2,need:()=>2,label:o=>({en:o.need+" EXPRESS",zh:(NUM_TXT_ZH[o.need]||o.need)+"件加急"})},
 // A clean truck (every parcel PERFECT) leaving with N or more.
 clean:{from:1,need:(sh,c)=>Math.min(c.capMin,sh<=1?4:5),label:o=>({en:"CLEAN "+o.need+"+",zh:"整车完美 "+o.need+" 件"})},
 // SEND N trucks before they are full.
 early:{from:1,need:(sh)=>sh<=2?2:3,label:o=>({en:o.need+" EARLY",zh:"提前发 "+o.need+" 车"})},
 // N trucks that fill exactly to capacity and leave on their own.
 full:{from:1,need:()=>2,label:o=>o.need>1?{en:o.need+" FULL",zh:"装满 "+o.need+" 车"}:{en:"FULL TRUCK",zh:"装满一车"}},
 // No misses this shift (checked when the shift ends; never posted in overtime, which has no end).
 nomiss:{from:1,need:()=>1,label:()=>({en:"NO MISS",zh:"零失误"})},
 // All three trucks out at the same time.
 three:{from:1,need:()=>3,label:()=>({en:"3 TRUCKS OUT",zh:"三车齐出"})},
 // Park N parcels on the shelf and load them into their truck.
 shelf:{from:1,need:(sh)=>sh<=2?1:2,label:o=>({en:"SHELF "+o.need,zh:"暂存装车 "+o.need+" 件"})}
};
const TYPES=Object.keys(POOL);
// The latest sim's order record, for the result card (the board runs one sim at a time).
let last=null;
function mod(sim,ctx){
 const s=sim.state,rng=ctx.rng,nDays=HUB.SHIFTS.length;
 // Per dock, what the present truck carries since it last left: express parcels.
 const carry=[0,1,2].map(()=>({express:0}));
 const R={open:[],day:{posted:0,filled:0},ot:{posted:0,filled:0},shift:{posted:0,filled:0,index:-1},closed:-1,
  sh:{early:0,full:0,shelf:0,miss:0},rewards:0};
 last=R;
 const reward=(type,sh)=>{const m=sh>=nDays?1.6:1+.12*(sh-1);return Math.max(120,Math.min(300,Math.round(REWARD[type]*m/10)*10));};
 // Hub level 4+ (career unlock "harder orders"): early, full and shelf orders ask for one more, express for three on
 // one truck, and every order pays 25% more. Colour and clean orders already ask for the smallest truck's size.
 const HARD=+(ctx.opts&&ctx.opts.level)>=HARD_LEVEL;
 function make(type,sh){const c=ctx.cfg(),o={type,need:POOL[type].need(sh,c),have:0,status:"open",shift:sh,reward:reward(type,sh),dock:-1};
  if(HARD){if(type==="early"||type==="full"||type==="shelf")o.need++;if(type==="express")o.need=3;o.reward=Math.round(o.reward*1.25/10)*10;}
  if(type==="color")o.dock=Math.floor(rng()*3);o.label=POOL[type].label(o);return o;}
 function draw(sh,n,except){
  const pool=TYPES.filter(k=>POOL[k].from<=sh&&!(sh>=nDays&&k==="nomiss")&&!except.includes(k)),out=[];
  for(let i=0;i<n&&pool.length;i++){const k=pool.splice(Math.floor(rng()*pool.length),1)[0];out.push(make(k,sh));}
  return out;
 }
 function post(list){for(const o of list){R.open.push(o);R.shift.posted++;if(o.shift>=nDays)R.ot.posted++;else R.day.posted++;}}
 function fill(o){if(o.status!=="open")return;o.status="done";o.have=o.need;R.shift.filled++;R.rewards+=o.reward;
  if(o.shift>=nDays)R.ot.filled++;else R.day.filled++;
  sim.addScore(o.reward,"order",{label:{en:"ORDER",zh:"订单"},order:o.type});
  // Overtime keeps two orders posted: a filled one is replaced by a new one of another type.
  if(o.shift>=nDays&&s.phase==="play"){R.open=R.open.filter(x=>x.status==="open");post(draw(s.shift,1,R.open.map(x=>x.type).concat(o.type)));}
 }
 function failNow(o){o.status="failed";}
 const present=i=>s.trucks[i].away<=0;
 // Live progress for the board (the count already met, capped at the need).
 function progress(o){
  const tr=s.trucks;let v=0;
  if(o.status==="done")return o.need;
  switch(o.type){
   case "color":v=present(o.dock)?tr[o.dock].load:0;break;
   case "express":v=Math.max(...[0,1,2].map(i=>present(i)?carry[i].express:0));break;
   case "clean":v=Math.max(...[0,1,2].map(i=>present(i)&&tr[i].clean?tr[i].load:0));break;
   case "early":v=R.sh.early;break;
   case "full":v=R.sh.full;break;
   case "three":v=tr.filter(t=>t.away>0).length;break;
   case "shelf":v=R.sh.shelf;break;
   default:v=0;
  }
  return Math.min(o.need,v);
 }
 // End of a shift: NO MISS pays if it held; everything still open lapses (no cost).
 function closeShift(sh){
  if(R.closed===sh)return;R.closed=sh;
  for(const o of R.open)if(o.status==="open"&&o.type==="nomiss"&&R.sh.miss===0)fill(o);
  for(const o of R.open)if(o.status==="open")o.status="lapsed";
 }
 const api={state:R,progress,
  // Open (and filled this shift) orders, in posting order.
  list:()=>R.open.filter(o=>o.status==="open"||o.status==="done"),
  open:()=>R.open.filter(o=>o.status==="open"),
  carry:i=>carry[i].express};
 sim.orders=api;
 return{
  tune(name,v){
   if(name!=="stars")return;
   // The stars are set when the last day shift clears: settle its orders first, then 3 stars needs half of the day's orders.
   closeShift(s.shift);
   if(v>=3&&R.day.posted>0&&R.day.filled*2<R.day.posted)return 2;
  },
  onEvent(e){
   switch(e.type){
    case "shiftStart":{
     const sh=e.shift;R.sh={early:0,full:0,shelf:0,miss:0};R.open=[];R.shift={posted:0,filled:0,index:sh};
     if(sh>=1&&ctx.cfg().trucks)post(draw(sh,2,[]));
     break;}
    case "shiftClear":closeShift(e.shift);break;
    case "sort":{
     if(e.kind==="express"&&e.dock>=0)carry[e.dock].express++;
     if(e.fromShelf){R.sh.shelf++;for(const o of api.open())if(o.type==="shelf"&&R.sh.shelf>=o.need)fill(o);}
     break;}
    case "miss":{R.sh.miss++;for(const o of api.open())if(o.type==="nomiss")failNow(o);break;}
    case "truck":{
     const i=e.dock,ex=carry[i].express;carry[i].express=0;
     if(e.early)R.sh.early++;else if(e.load>=e.cap)R.sh.full++;
     const out=s.trucks.filter(t=>t.away>0).length;
     for(const o of api.open()){
      if(o.type==="color"&&o.dock===i&&e.load>=o.need)fill(o);
      else if(o.type==="express"&&ex>=o.need)fill(o);
      else if(o.type==="clean"&&e.clean&&e.load>=o.need)fill(o);
      else if(o.type==="early"&&R.sh.early>=o.need)fill(o);
      else if(o.type==="full"&&R.sh.full>=o.need)fill(o);
      else if(o.type==="three"&&out>=3)fill(o);
     }
     break;}
   }
  }
 };
}
// ---- Board: text only. ----
const W={en:{order:"ORDER",orders:"ORDERS",done:"DONE",shift:"SHIFT",today:"TODAY"},
 zh:{order:"订单",orders:"订单",done:"完成",shift:"本班",today:"今日"}};
function lineFor(ctx,list,prog,maxW,size){
 const w=ctx.zh?W.zh:W.en,part=o=>ctx.L(o.label)+" "+(o.status==="done"?w.done:o.type==="nomiss"?"":prog(o)+"/"+o.need);
 // Open orders first, then filled ones.
 const ord=list.filter(o=>o.status==="open").concat(list.filter(o=>o.status==="done"));
 const make=k=>w.order+" · "+ord.slice(0,k).map(o=>part(o).trim()).join(" · ")+(k<ord.length?" · +"+(ord.length-k):"");
 const fits=str=>{try{if(typeof c==="undefined"||!c.measureText)return true;c.font="800 "+size+"px system-ui,Segoe UI,sans-serif";return c.measureText(str).width<=maxW;}catch{return true;}};
 for(let k=ord.length;k>=1;k--){const str=make(k);if(fits(str)||k===1)return str;}
 return "";
}
const board={
 bottom(ctx){
  const api=ctx.sim.orders;if(!api||ctx.s.phase!=="play")return "";
  const list=api.list();if(!list.length)return "";
  const g=ctx.g,size=g.bottomSize||17,maxW=ctx.P?500:g.w-60;
  return lineFor(ctx,list,api.progress,maxW,size);
 },
 draw(ctx){
  // At a break (no choice card up), the bottom line is free: say what the last shift's orders did.
  const api=ctx.sim.orders,s=ctx.s;if(!api||s.phase!=="break"||s.choice)return;
  const R=api.state;if(!R.shift.posted||R.shift.index<1)return;
  const w=ctx.zh?W.zh:W.en,g=ctx.g;
  const str=w.orders+" · "+w.shift+" "+R.shift.filled+"/"+R.shift.posted+(R.shift.index<HUB.SHIFTS.length?" · "+w.today+" "+R.day.filled+"/"+R.day.posted:"");
  ctx.txt(g.w/2,g.bottomY,str,g.bottomSize||17,R.shift.filled?ctx.pl.good:ctx.pl.bottom);
 }
};
HUB.MODS.push({id:"orders",sim:mod,board});
HUB.RESULT_EXTRA=HUB.RESULT_EXTRA||[];
HUB.RESULT_EXTRA.push(lang=>{const R=last;if(!R||!R.day.posted)return "";
 const zh=lang==="zh",ot=R.ot.filled?(zh?"（加班 +"+R.ot.filled+"）":" (+"+R.ot.filled+" overtime)"):"";
 return (zh?"订单 ":"ORDERS ")+R.day.filled+"/"+R.day.posted+ot;});
HUB.orders={POOL,TYPES,REWARD};
})();
