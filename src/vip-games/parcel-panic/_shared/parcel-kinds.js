/* Parcel Panic VIP upgrade: New parcel kinds (fragile, heavy). Registers in MWParcelHub.MODS (see the mod notes at the top of parcel-hub.js).
   FRAGILE: a fragile parcel that lands on its own breaks (a miss, cause "break"), so it must be tapped; a PERFECT sort pays ×3.
   HEAVY: fills 2 truck slots and pays ×2.
   They unlock by hub level (opts.level; undefined = level 1) and appear from the third shift (shift index 2) on, by converting
   some normal parcels. The mod takes exactly one draw from its own seeded stream (ctx.rng) per parcel, locked or not. */
(()=>{"use strict";
const HUB=window.MWParcelHub;if(!HUB)return;
// Tuning: the hub level each kind unlocks at, the first shift index it appears in, and its share of all parcels.
const UNLOCK={fragile:2,heavy:3},FROM_SHIFT=2;
const RATE={fragile:.12,heavy:.10},RATE_OT={fragile:.14,heavy:.12};
const FRAGILE_PERFECT=3,HEAVY_GAIN=2,HEAVY_WEIGHT=2;
// First sighting note: seconds on screen. Each note is a list of lines (each still wrapped to the board width if needed).
const NOTE_SECS=3;
const NOTES={
 fragile:{en:["FRAGILE: TAP IT —","IT BREAKS IF IT LANDS"],zh:["易碎件：要点它，自己落下会摔坏"]},
 heavy:{en:["HEAVY: 2 TRUCK SLOTS · ×2"],zh:["重件：占两个车位，得分翻倍"]}};
const levelOf=opts=>{const n=Number(opts&&opts.level);return Number.isFinite(n)&&n>=1?n:1;};
function sim(simObj,ctx){
 const level=levelOf(ctx.opts),open={fragile:level>=UNLOCK.fragile,heavy:level>=UNLOCK.heavy};
 const st=simObj.state.stats;st.fragile=0;st.heavy=0;st.broken=0;
 return{
  tune(name,v,x){
   if(name==="kind"){
    // One draw per parcel, always, so the stream stays aligned whatever is unlocked.
    const roll=ctx.rng();
    if(v!=="normal"||x.shift<FROM_SHIFT)return;
    const c=x.cfg,rate=x.shift>=HUB.SHIFTS.length?RATE_OT:RATE;
    // The rates are shares of all parcels; only normal parcels convert, so scale by the normal share.
    const normal=Math.max(.01,1-(c.wild||0)-(c.express||0)-(c.mystery||0));
    const f=rate.fragile/normal,h=rate.heavy/normal;
    if(roll<f)return open.fragile?"fragile":undefined;
    if(roll<f+h)return open.heavy?"heavy":undefined;
    return;
   }
   if(name==="landMiss")return x&&x.kind==="fragile"?true:undefined;
   if(name==="weight")return x&&x.kind==="heavy"?HEAVY_WEIGHT:undefined;
   if(name==="gain"){const p=x&&x.parcel;if(!p)return;
    if(p.kind==="fragile"&&x.perfect)return v*FRAGILE_PERFECT;
    if(p.kind==="heavy")return v*HEAVY_GAIN;}
  },
  onEvent(e){if(e.type==="miss"&&e.cause==="break")st.broken++;}
 };
}
// Board: the first time each new kind spawns in a run, a short text note near the top of the lanes for a few seconds.
const seen=new WeakMap();
const notesOf=s=>{let n=seen.get(s);if(!n){n={shown:{},list:[]};seen.set(s,n);}return n;};
const board={
 handle(ctx,e){
  if(e.type!=="spawn"||!NOTES[e.kind])return;
  const n=notesOf(ctx.sim);if(n.shown[e.kind])return;
  n.shown[e.kind]=true;n.list.push({kind:e.kind,until:ctx.s.time+NOTE_SECS});
 },
 draw(ctx){
  const n=seen.get(ctx.sim);if(!n||!n.list.length)return;
  const s=ctx.s;n.list=n.list.filter(q=>s.time<q.until);
  if(s.phase!=="play"||!n.list.length)return;
  const g=ctx.g,size=ctx.P?20:22,gap=size+6,maxW=ctx.P?g.w-40:g.w-240;
  let y=g.laneTop+(ctx.P?20:18);
  // Measured with the board's own wrap (same font as txt), so each line fits the 540 px phone board.
  for(const q of n.list)for(const part of ctx.L(NOTES[q.kind]))for(const l of ctx.wrap(part,maxW,size)){ctx.txt(g.w/2,y,l,size,"#fff1ae");y+=gap;}
 }
};
HUB.MODS.push({id:"kinds",sim,board});
HUB.KINDS={UNLOCK,FROM_SHIFT,RATE,RATE_OT,NOTES,levelOf};
})();
