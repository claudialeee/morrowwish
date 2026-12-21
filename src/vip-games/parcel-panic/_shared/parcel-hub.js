/* Parcel Panic VIP: sorting-hub rules. Pure simulation (no DOM), so the renderer and tests share one rule set. */
/* Mods (VIP upgrades, one file each) register in MWParcelHub.MODS: {id, sim(sim,ctx)=>hooks, board:{...}}.
   Sim hooks: tune(name,value,x,state) returns a new value or undefined; onEvent(e,sim) sees every event.
   Tune names: T (belt seconds), I (spawn gap), perfect, reveal, pay (truck pay, x=truck), trip (truck trip, x=truck),
   maxReturns, missCost (x=parcel), gain (x={parcel,perfect,auto,fromShelf}), weight (truck slots a parcel fills),
   kind (x={k,cfg,shift}), parcel (the new parcel object), landMiss (true = a self-landing parcel is a miss), stars,
   shiftBonus. ctx = {rng (own seeded stream), emit, cfg, opts}. sim.addScore(n,reason,{label,dock}) adds a scored bonus;
   setting sim.state.choice = {id,title,options:[{title,desc}],pick(i)} during a break holds the break until sim.choose(i).
   Board hooks (parcel-board.js) get ctx {g,s,sim,P,pl,zh,kb,txt,wrap,pop,L,COL,api,py,dockTop}:
   draw(ctx), bottom(ctx) -> bottom-line text, handle(ctx,e), hit(ctx,x,y) -> function to run on tap, key(ctx,k) -> true if used. */
(()=>{"use strict";
const SHIFTS=[
 {id:"morning",quota:10,T:3.3,I:1.3,trucks:false,express:0,mystery:0,wild:0},
 {id:"trucks",quota:14,T:3.0,I:1.1,trucks:true,capMin:4,capMax:6,express:0,mystery:0,wild:0},
 {id:"express",quota:16,T:2.5,I:.9,trucks:true,capMin:5,capMax:7,express:.2,mystery:0,wild:0},
 {id:"mystery",quota:18,T:2.25,I:.82,trucks:true,capMin:5,capMax:7,express:.12,mystery:.25,wild:0},
 {id:"peak",quota:20,T:2.05,I:.74,trucks:true,capMin:5,capMax:8,express:.12,mystery:.18,wild:.12}
];
const OVERTIME={id:"overtime",quota:Infinity,T:2.0,I:.72,trucks:true,capMin:5,capMax:8,express:.14,mystery:.2,wild:.1};
const PERFECT=.78,REVEAL=.55,DANGER=.93,MAX_RETURNS=5,BREAK=2.4,FIRST_INTRO=1.4;
// Trucks: pay grows with the square of the load (x2 if every parcel was PERFECT); the trip grows with the load.
const MIN_SEND=2,PAY=4,TRIP0=.9,TRIP1=.3;
const truckPay=t=>PAY*t.load*t.load*(t.clean?2:1),tripTime=load=>TRIP0+TRIP1*load;
const FLOW=[[30,3],[20,2.5],[12,2],[6,1.5],[0,1]];
function rng(seed){let n=2166136261;for(const ch of String(seed))n=Math.imul(n^ch.charCodeAt(0),16777619);
 return()=>{n+=0x6d2b79f5;let t=n;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
function createSim(seed,opts={}){
 const r=rng(seed+"|parcel-hub"),mods=[];
 // Mods (VIP upgrades in their own files) adjust values through tune(name,value,ctx) and see every event.
 const tune=(k,v,x)=>{for(const m of mods)if(m.tune){const o=m.tune(k,v,x,s);if(o!==undefined)v=o;}return v;};
 const s={phase:"intro",timer:FIRST_INTRO,shift:0,inShift:0,parcels:[],shelf:null,returns:0,score:0,streak:0,time:0,spawn:0,made:0,
  trucks:[0,1,2].map(()=>({cap:0,load:0,away:0,trip:0,clean:true})),stars:0,dayDone:false,dayMisses:0,dayPerfects:0,dayDelivered:0,
  stats:{delivered:0,perfects:0,misses:0,trucks:0,holds:0,express:0,mystery:0,wild:0,maxStreak:0,shiftReached:1,overtime:0,stars:0,early:0},events:[]};
 const emit=e=>{s.events.push(e);for(const m of mods)if(m.onEvent)m.onEvent(e,sim);};
 const cfg=()=>s.shift<SHIFTS.length?SHIFTS[s.shift]:OVERTIME;
 const otSteps=()=>s.shift<SHIFTS.length?0:Math.floor(s.stats.overtime/10);
 const T=()=>tune("T",Math.max(1.45,cfg().T*Math.pow(.95,otSteps()))),I=()=>tune("I",Math.max(.52,cfg().I*Math.pow(.95,otSteps())));
 const maxR=()=>tune("maxReturns",MAX_RETURNS),pay=t=>Math.round(tune("pay",truckPay(t),t)),trip=(load,t)=>tune("trip",tripTime(load),t);
 const flow=()=>FLOW.find(([n])=>s.streak>=n)[1];
 function newTruck(i,first){const c=cfg(),t=s.trucks[i];t.cap=c.capMin+Math.floor(r()*(c.capMax-c.capMin+1));t.load=first?Math.min(t.cap-2,i):0;t.away=0;t.trip=0;t.clean=true;}
 function depart(i,early){const t=s.trucks[i],bonus=pay(t);s.score+=bonus;s.stats.trucks++;if(early)s.stats.early++;
  t.trip=t.away=trip(t.load,t);emit({type:"truck",dock:i,load:t.load,cap:t.cap,clean:t.clean,bonus,early:!!early,trip:t.trip});}
 function startShift(){
  const c=cfg();s.phase="play";s.inShift=0;s.parcels=[];s.spawn=0;
  if(c.trucks)for(let i=0;i<3;i++)if(!s.trucks[i].cap||s.shift===1)newTruck(i,s.shift===1);
  emit({type:"shiftStart",shift:s.shift});
 }
 function makeParcel(){
  const c=cfg(),k=s.made++;
  // The first three parcels of the day teach one dock each, in order.
  let color=k<3?k:Math.floor(r()*3),kind="normal";const roll=r();
  if(k>=3){if(roll<c.wild)kind="wild";else if(roll<c.wild+c.express)kind="express";else if(roll<c.wild+c.express+c.mystery)kind="mystery";}
  if(k>=3)kind=tune("kind",kind,{k,cfg:c,shift:s.shift});
  // The lane it falls down: left alone, it lands in that lane's dock. The first three start one lane off, so each needs a tap.
  const chute=k<3?(k+1)%3:Math.floor(r()*3);
  return tune("parcel",{id:k,color,kind,chute,p:0,revealed:kind!=="mystery",danger:false});
 }
 const front=()=>s.parcels.reduce((a,p)=>!a||p.p>a.p?p:a,null);
 function miss(p,cause,dock){
  s.parcels=s.parcels.filter(x=>x!==p);
  const cost=tune("missCost",p.kind==="express"?2:1,p);s.returns=Math.min(s.shift===0?maxR()-1:maxR(),s.returns+cost);s.streak=0;s.stats.misses++;if(!s.dayDone)s.dayMisses++;
  emit({type:"miss",cause,dock,kind:p.kind,color:p.color,cost});
  if(s.returns>=maxR()){s.phase="over";emit({type:"over"});}
 }
 function deliver(p,i,fromShelf,auto){
  const c=cfg(),perfect=!auto&&!fromShelf&&p.p>=tune("perfect",PERFECT,p),t=s.trucks[i];
  s.parcels=s.parcels.filter(x=>x!==p);
  s.streak++;s.stats.maxStreak=Math.max(s.stats.maxStreak,s.streak);
  const base=p.kind==="express"?30:p.kind==="normal"?10:15,mult=flow()*(perfect?2:1)*(s.shift>=SHIFTS.length?2:1);
  const gain=Math.round(tune("gain",base*mult,{parcel:p,perfect,auto:!!auto,fromShelf:!!fromShelf}));s.score+=gain;
  s.stats.delivered++;s.inShift++;if(perfect)s.stats.perfects++;
  if(p.kind!=="normal")s.stats[p.kind]++;
  if(s.shift>=SHIFTS.length)s.stats.overtime++;else{s.dayDelivered++;if(perfect)s.dayPerfects++;}
  emit({type:"sort",dock:i,perfect,gain,kind:p.kind,color:p.color,flow:flow(),fromShelf:!!fromShelf,auto:!!auto,shift:s.shift,delivered:s.stats.delivered,streak:s.streak});
  if(c.trucks){t.load=Math.min(t.cap,t.load+tune("weight",1,p));if(!perfect)t.clean=false;
   if(t.load>=t.cap)depart(i,false);}
  if(s.inShift>=c.quota)clearShift();
 }
 // A parcel nobody routed lands in the dock under its lane: right colour (or a wild parcel) is a plain delivery, otherwise a miss.
 function land(p){const i=p.chute;p.revealed=true;
  if(tune("landMiss",false,p)){miss(p,"break",i);return;}
  if(cfg().trucks&&s.trucks[i].away>0){miss(p,"closed",i);return;}
  if(p.kind==="wild"||p.color===i)deliver(p,i,false,true);else miss(p,"drop",i);}
 function clearShift(){
  const bonus=tune("shiftBonus",100*(s.shift+1));s.score+=bonus;const healed=s.returns>0;s.returns=Math.max(0,s.returns-1);
  s.parcels=[];s.shelf=null;
  if(s.shift===SHIFTS.length-1){
   const rate=s.dayDelivered?s.dayPerfects/s.dayDelivered:0;
   s.stars=tune("stars",s.dayMisses<=1&&rate>=.5?3:s.dayMisses<=3?2:1);s.stats.stars=s.stars;s.dayDone=true;
   const dayBonus=300+200*s.stars;s.score+=dayBonus;
   emit({type:"dayComplete",stars:s.stars,bonus:bonus+dayBonus,healed});
  }else emit({type:"shiftClear",shift:s.shift,bonus,healed});
  s.shift++;s.stats.shiftReached=Math.min(SHIFTS.length,s.shift+1);s.phase="break";s.timer=BREAK;
  s.trucks.forEach((t,i)=>{if(t.away>0)newTruck(i);});
 }
 const sim={state:s,SHIFTS,OVERTIME,PERFECT,REVEAL,DANGER,MAX_RETURNS,cfg,flow,front,
  speed:()=>1/T(),maxReturns:maxR,tune,mods,
  // For mods: extra score with a reason (shown as a pop), and resolving a break choice.
  addScore(n,reason,extra){n=Math.round(n);s.score+=n;emit(Object.assign({type:"bonus",amount:n,reason},extra||{}));},
  choose(i){const ch=s.choice;if(!ch||i<0||i>=ch.options.length)return false;s.choice=null;ch.pick(i);emit({type:"chosen",id:ch.id,index:i});return true;},
  step(dt){
   if(s.phase==="over")return;
   s.time+=dt;
   // A mod may hold the break open with a choice (sim.state.choice) until the player picks.
   if(s.phase!=="play"){if(s.choice&&s.phase==="break")return;s.timer-=dt;if(s.timer<=0)startShift();return;}
   const c=cfg(),v=1/T();
   if(c.trucks)s.trucks.forEach((t,i)=>{if(t.away>0){t.away-=dt;if(t.away<=0){newTruck(i);emit({type:"truckBack",dock:i});}}});
   s.spawn-=dt;if(s.spawn<=0){const np=makeParcel();s.parcels.push(np);emit({type:"spawn",kind:np.kind,color:np.color});s.spawn+=I();}
   for(const p of [...s.parcels]){
    p.p+=v*dt;
    if(!p.revealed&&p.p>=tune("reveal",REVEAL,p)){p.revealed=true;emit({type:"reveal",color:p.color});}
    if(!p.danger&&p.p>=DANGER){p.danger=true;if(p===front())emit({type:"danger"});}
    if(p.p>=1){land(p);if(s.phase!=="play")return;}
   }
  },
  route(i){
   if(s.phase!=="play")return null;const p=front();if(!p)return null;
   const t=s.trucks[i],c=cfg();
   if(c.trucks&&t.away>0){miss(p,"closed",i);return "closed";}
   if(p.kind!=="wild"&&p.color!==i){p.revealed=true;miss(p,"wrong",i);return "wrong";}
   deliver(p,i);return "sort";
  },
  // One shelf button: park the front parcel (only while its truck is out); when full, load the parked parcel into its own dock.
  hold(){
   if(s.phase!=="play"||!cfg().trucks)return null;
   const held=s.shelf;
   if(held){
    const i=held.color;
    if(s.trucks[i].away>0){emit({type:"shelfWait",dock:i});return "wait";}
    s.shelf=null;held.p=0;deliver(held,i,true);return "unpark";
   }
   const p=front();if(!p)return null;
   // Parking is only for a parcel whose own truck is out; otherwise the shelf would sort every parcel for the player.
   if(!p.revealed||p.kind==="wild"||s.trucks[p.color].away<=0){emit({type:"shelfNo",color:p.color});return "no";}
   s.parcels=s.parcels.filter(x=>x!==p);p.revealed=true;p.danger=false;s.shelf=p;s.stats.holds++;
   emit({type:"hold",color:p.color,kind:p.kind});return "hold";
  },
  // Send a present truck before it is full (needs MIN_SEND parcels aboard).
  send(i){
   if(s.phase!=="play"||!cfg().trucks)return null;const t=s.trucks[i];
   if(t.away>0||t.load<MIN_SEND){emit({type:"sendNo",dock:i,away:t.away>0});return null;}
   depart(i,true);return "send";
  },
  // A truck can go now and be back in time if no parcel of its colour is on the belt or shelf and its trip is shorter than one belt run.
  clearRoad(i){const t=s.trucks[i];return cfg().trucks&&t.away<=0&&t.load>=MIN_SEND&&!s.parcels.some(p=>p.revealed&&p.kind!=="wild"&&p.color===i)&&!(s.shelf&&s.shelf.color===i)&&!s.parcels.some(p=>!p.revealed)&&trip(t.load,t)<T();},
  pay,trip:load=>trip(load),MIN_SEND,
  take(){const e=s.events;s.events=[];return e;}
 };
 // Mods: factories (sim, ctx) => hooks {tune, onEvent}. Each gets its own seeded random stream so the base day is unchanged.
 for(const f of opts.mods||[]){const m=f(sim,{rng:rng(seed+"|mod|"+mods.length),emit,cfg,opts});if(m)mods.push(m);}
 return sim;
}
window.MWParcelHub={createSim,SHIFTS,OVERTIME,PERFECT,REVEAL,DANGER,MAX_RETURNS,MIN_SEND,MODS:[]};
})();
