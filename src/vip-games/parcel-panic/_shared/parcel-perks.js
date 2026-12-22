/* Parcel Panic VIP upgrade: Shift perks. Registers in MWParcelHub.MODS (see the mod notes at the top of parcel-hub.js).
   After each cleared shift (not the end of the day) the break shows 3 perk cards drawn with the mod's own seeded stream; the
   break waits for the pick. Every perk works through tune hooks only and lasts the whole run; some stack (max), the rest are
   offered once. Taken perks are kept in sim.state.perks (ids in the order taken, a stacked perk appears once per pick). */
(()=>{"use strict";
const HUB=window.MWParcelHub;if(!HUB)return;
// fx(name,value,x,state,n) -> new value or undefined; n = how many times this perk was taken.
const PERKS=[
 {id:"fastTrucks",max:2,title:{en:"FAST TRUCKS",zh:"快速回车"},desc:{en:"Trucks come back 30% sooner",zh:"卡车回程快 30%"},
  fx:(k,v,x,s,n)=>k==="trip"?v*Math.pow(.7,n):undefined},
 {id:"widePerfect",max:2,title:{en:"WIDE PERFECT",zh:"完美放宽"},desc:{en:"The PERFECT stretch starts earlier",zh:"「完美」区段提前开始"},
  fx:(k,v,x,s,n)=>k==="perfect"?v-.06*n:undefined},
 {id:"express2",max:1,title:{en:"EXPRESS ×2",zh:"加急翻倍"},desc:{en:"Express parcels score double",zh:"加急件得分 ×2"},
  fx:(k,v,x)=>k==="gain"&&x&&x.parcel&&x.parcel.kind==="express"?v*2:undefined},
 {id:"extraReturn",max:2,title:{en:"+1 RETURN",zh:"多一次机会"},desc:{en:"One more return before the run ends",zh:"退货上限 +1"},
  fx:(k,v,x,s,n)=>k==="maxReturns"?v+n:undefined},
 {id:"freeMiss",max:1,title:{en:"FREE MISS",zh:"免罚一次"},desc:{en:"The first miss each shift costs no return",zh:"每班第一次失误不扣机会"},
  fx:null},// handled in the sim hook (needs the once-per-shift flag)
 {id:"fullLoad",max:1,title:{en:"FULL LOAD",zh:"满载加薪"},desc:{en:"A full truck pays +50%",zh:"装满的卡车多赚 50%"},
  fx:(k,v,t)=>k==="pay"&&t&&t.cap&&t.load>=t.cap?v*1.5:undefined},
 {id:"slowBelt",max:2,title:{en:"SLOW BELT",zh:"慢速传送带"},desc:{en:"The belt runs 10% slower",zh:"传送带慢 10%"},
  fx:(k,v,x,s,n)=>k==="T"?v*Math.pow(1.1,n):undefined},
 {id:"wideGaps",max:2,title:{en:"WIDE GAPS",zh:"间隔拉大"},desc:{en:"More space between parcels",zh:"包裹之间的间隔更大"},
  fx:(k,v,x,s,n)=>k==="I"?v*Math.pow(1.12,n):undefined},
 {id:"clean3",max:1,title:{en:"CLEAN ×3",zh:"完美车 ×3"},desc:{en:"Clean trucks pay ×3 instead of ×2",zh:"整车完美的卡车 ×3，不再是 ×2"},
  fx:(k,v,t)=>k==="pay"&&t&&t.clean?v*1.5:undefined},
 {id:"hotStreak",max:1,title:{en:"HOT STREAK",zh:"连击奖励"},desc:{en:"+20% points while your streak is 10+",zh:"连续分拣 10 件以上，得分 +20%"},
  fx:(k,v,x,s)=>k==="gain"&&s.streak>=10?v*1.2:undefined},
 {id:"bigBonus",max:1,title:{en:"BIG BONUS",zh:"班次奖金翻倍"},desc:{en:"Shift-clear bonus ×2",zh:"每班完成奖励 ×2"},
  fx:(k,v)=>k==="shiftBonus"?v*2:undefined},
 {id:"earlyReveal",max:1,title:{en:"EARLY REVEAL",zh:"盲盒早揭"},desc:{en:"Mystery boxes show their colour sooner",zh:"盲盒更早显出颜色"},
  fx:(k,v)=>k==="reveal"?v-.12:undefined}
];
const BY=Object.fromEntries(PERKS.map(p=>[p.id,p]));
const CHOICE_TITLE={en:"PICK A PERK",zh:"选一项升级"};
const count=(s,id)=>{let n=0;for(const x of s.perks||[])if(x===id)n++;return n;};
// The run of the most recent sim, for the result card.
let lastState=null;
function simHook(sim,ctx){
 const s=sim.state;s.perks=[];lastState=s;let freeUsed=false;
 function offer(){
  const pool=PERKS.filter(p=>count(s,p.id)<p.max),opts=[];
  while(opts.length<3&&pool.length)opts.push(pool.splice(Math.floor(ctx.rng()*pool.length),1)[0]);
  const ch={id:"perks",title:CHOICE_TITLE,
   options:opts.map(p=>{const n=count(s,p.id);return{perk:p.id,title:n?{en:p.title.en+" ×"+(n+1),zh:p.title.zh+" ×"+(n+1)}:p.title,desc:p.desc};}),
   pick(i){s.perks.push(opts[i].id);}};
  // Another mod's choice already waiting: show ours after it.
  const prev=s.choice;
  if(prev&&prev.pick){const p0=prev.pick;prev.pick=i=>{p0.call(prev,i);if(!s.choice)s.choice=ch;};}else s.choice=ch;
 }
 return{
  tune(k,v,x,st){
   if(!s.perks.length)return undefined;
   if(k==="missCost"){if(!freeUsed&&count(s,"freeMiss")){freeUsed=true;return 0;}return undefined;}
   let out=v;
   for(const p of PERKS){if(!p.fx)continue;const n=count(s,p.id);if(!n)continue;const o=p.fx(k,out,x,st||s,n);if(o!==undefined)out=o;}
   return out===v?undefined:out;
  },
  onEvent(e){
   if(e.type==="shiftStart")freeUsed=false;
   else if(e.type==="shiftClear")offer();
  }
 };
}
// Short list for text: "FAST TRUCKS ×2", ... in the order first taken.
function names(perks,zh){const seen=[];for(const id of perks||[])if(!seen.includes(id))seen.push(id);
 return seen.map(id=>{const n=count({perks},id),t=BY[id]?BY[id].title[zh?"zh":"en"]:id;return n>1?t+" ×"+n:t;});}
// One line that fits maxW: drop the oldest names (shown as "…") until it fits.
function line(ctx,maxW,size){
 const zh=ctx.zh,items=names(ctx.s.perks,zh);if(!items.length)return "";
 const head=zh?"升级：":"PERKS: ",sep=zh?"、":" · ";
 for(let k=0;k<items.length;k++){const str=head+(k?"…":"")+items.slice(k).join(sep);if(k===items.length-1||ctx.wrap(str,maxW,size).length<=1)return str;}
 return "";
}
const board={
 draw(ctx){
  const s=ctx.s;if(!s.perks||!s.perks.length||s.phase==="over")return;
  if(ctx.P){
   // Phone: the free line at the foot of the shelf band, under the shelf words (x 52, y 135 and 163) and left of a parked
   // parcel (x 421-499, y 113-181), above the lanes (y 194). The shelf band is only drawn once trucks start (shift 2 on).
   if(!ctx.sim.cfg().trucks)return;
   const str=line(ctx,360,14);if(str)ctx.txt(52,184,str,14,ctx.pl.sub,"left");
  }else if(s.phase==="break"&&s.choice&&s.choice.id==="perks"){
   // Desktop: no free line during play, so the taken perks show on the perk card only, between its title and first row.
   const str=line(ctx,ctx.g.w-300,15);if(str)ctx.txt(ctx.g.w/2,ctx.g.laneTop+54,str,15,ctx.pl.sub);
  }
 },
 handle(ctx,e){
  // A miss forgiven by FREE MISS says so, above the miss word.
  if(e.type==="miss"&&e.cost===0&&count(ctx.s,"freeMiss")){const g=ctx.g,x=e.dock>=0?g.lane(e.dock):g.w/2;
   ctx.pop(ctx.L({en:"FREE MISS",zh:"免罚一次"}),x,ctx.dockTop()-56,true);}
 }
};
HUB.MODS.push({id:"perks",sim:simHook,board,PERKS});
HUB.RESULT_EXTRA=HUB.RESULT_EXTRA||[];
HUB.RESULT_EXTRA.push(lang=>{
 const zh=lang==="zh",items=lastState?names(lastState.perks,zh):[];if(!items.length)return "";
 const shown=items.slice(0,3).join(zh?"、":", ")+(items.length>3?(zh?" 等 "+items.length+" 项":" +"+(items.length-3)+" MORE"):"");
 return (zh?"升级：":"PERKS: ")+shown;
});
})();
