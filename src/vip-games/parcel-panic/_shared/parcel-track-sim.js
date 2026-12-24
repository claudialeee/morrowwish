/* Parcel Panic VIP, switch-track mode: pure simulation (no DOM, no unseeded randomness, no saving), shared by the board and the node tests.
   Rules: TRACK-SPEC.md "Sim API". All randomness comes from a seeded rng of (seed + map id), and the whole run's parcels
   are drawn up front, so the same seed gives the same parcels whatever the player does. */
(()=>{const TRACK=window.MWParcelTrack=window.MWParcelTrack||{};
const FAST=1.7,GAP=0.9,SUB=1/60,EPS=1e-9,RUSH_GAP=1.0,RUSH_PTS=10,FULL_PTS=20,SHIP_PTS=FULL_PTS/2,IDLE=0.8,FF=1.6;
// Belt speed within a day: +2% per parcel of streak (up to +24%, back to normal on a return), and +10% for 6 s after
// each early call (calls stack). A calm map (day 1) keeps its speed. A flip lands "just in time" when a parcel is under
// JUST s from the switch.
const STREAK_UP=0.02,STREAK_CAP=12,SURGE=0.1,SURGE_T=6,JUST=0.3;
// parcel-7c (C 795161c0 en #028): a box whose front touches a switch tile (ENTER cells, centre to centre) and whose way
// still reaches its colour is committed to that way; a tap after that sets the next box.
const ENTER=0.8;
function rngOf(str){let h=1779033703^str.length;
 for(let i=0;i<str.length;i++){h=Math.imul(h^str.charCodeAt(i),3432918353);h=h<<13|h>>>19;}
 h=Math.imul(h^h>>>16,2246822507);h=Math.imul(h^h>>>13,3266489909);let a=(h^h>>>16)>>>0;
 return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function shuffle(a,r){for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function graph(map){const N=map.nodes,E=[],outs={},ins={};
 for(const id in N){outs[id]=[];ins[id]=[];}
 for(const [a,b,o] of map.edges){const A=N[a],B=N[b];
  const e={from:a,to:b,fast:!!(o&&o.fast),len:Math.abs(A.x-B.x)+Math.abs(A.y-B.y),x1:A.x,y1:A.y,x2:B.x,y2:B.y};
  E.push(e);outs[a].push(e);ins[b].push(e);}
 return{N,E,outs,ins,edge:(a,b)=>outs[a].find(e=>e.to===b)};}
// Where a node sends a parcel for the given switch states (null for a truck).
function nextOf(g,id,sw){const n=g.N[id];
 if(n.type==="truck")return null;if(n.type==="switch")return n.out[sw[id]];if(n.type==="siding")return n.out;
 return g.outs[id][0]?g.outs[id][0].to:null;}

// paths(map)[node][colour] = {truck, states:{switchId:0|1}, dist, nodes} for the quickest way from node to a truck of that colour
// (dist in plain-belt cells, fast belts count 1/1.7). Also [node].scan (nearest scan point) and [node].siding (nearest other siding).
// A parcel stops at a truck or a siding, so the search never runs through them (a siding start leaves by its out).
TRACK.paths=map=>{const g=graph(map),N=map.nodes,res={};
 for(const s in N){const dist={[s]:0},prev={},done={};
  for(;;){let u=null;for(const k in dist)if(!done[k]&&(u===null||dist[k]<dist[u]))u=k;if(u===null)break;done[u]=1;
   const n=N[u];if(n.type==="truck"||(u!==s&&n.type==="siding"))continue;
   const opts=n.type==="switch"?n.out.map((to,k)=>[to,k]):n.type==="siding"?[[n.out,-1]]:g.outs[u].map(e=>[e.to,-1]);
   for(const [to,k] of opts){const e=g.edge(u,to);if(!e)continue;const d=dist[u]+e.len/(e.fast?FAST:1);
    if(dist[to]===undefined||d<dist[to]-EPS){dist[to]=d;prev[to]=[u,k];}}}
  const trace=t=>{const states={},nodes=[t];for(let c=t;c!==s;){const [u,k]=prev[c];if(k>=0)states[u]=k;nodes.unshift(u);c=u;}return{states,dist:dist[t],nodes};};
  const best=f=>{let b=null;for(const k in dist)if(f(N[k],k)&&(b===null||dist[k]<dist[b]))b=k;return b;};
  const r={};for(const c of [0,1,2]){const t=best(n=>n.type==="truck"&&n.colour===c);r[c]=t?{truck:t,...trace(t)}:null;}
  const sc=best(n=>n.type==="scan");r.scan=sc?{node:sc,...trace(sc)}:null;
  const sd=best((n,k)=>n.type==="siding"&&k!==s);r.siding=sd?{node:sd,...trace(sd)}:null;
  res[s]=r;}
 return res;};

TRACK.createSim=({map,seed})=>{
 const g=graph(map),N=map.nodes,P=map.parcels,rng=rngOf(String(seed)+"|"+map.id);
 // canReach[node] = the truck colours a box at that node can still reach by some setting of the switches.
 const outsOf=id=>{const v=N[id];return v.type==="switch"?v.out:v.type==="siding"?[v.out]:v.type==="truck"?[]:g.outs[id].map(e=>e.to);};
 const canReach={};const reach=(id,seen)=>{if(canReach[id])return canReach[id];if(seen.has(id))return new Set();seen.add(id);const v=N[id],out=new Set();
  if(v.type==="truck")out.add(v.colour);else for(const o of outsOf(id))for(const c of reach(o,seen))out.add(c);seen.delete(id);return out;};
 for(const id in N)canReach[id]=reach(id,new Set());
 const spawns=map.spawns||Object.keys(N).filter(k=>N[k].type==="spawn"),cols=P.colours||[0,1,2];let n=P.count;
 // The run's parcels: a shuffled bag of equal colour counts; express/mystery on random slots after the first two.
 const bag=shuffle(Array.from({length:n},(_,i)=>cols[i%cols.length]),rng),kinds=Array(n).fill("normal");
 // Day 1 ends on a squeeze (P.squeeze, two colours): one colour's truck fills with the box cap+1 from the end (the
 // fourth, for a 3-box truck), so its last cap boxes queue on the belt behind it while it is away. The head before that
 // tail holds k boxes of the colour with (k+1) a whole number of truckloads, k as near an even split as the run allows
 // (8 boxes: 2 of 4 in the head; 12 boxes: 2 of 8). The old rule (half-cap-1) only filled the truck when half was a
 // multiple of cap, so on the 8-box Day 1 the truck filled one box late and only one box queued.
 // The squeeze colour is the one the first switch does not start toward (parcel-11), so a player who never taps sends
 // most of the day wrong and an idle Day 1 stays at one star; rng() is still drawn once to keep the stream as it was.
 const idleTo=()=>{let id=(map.spawns||[])[0];for(let k=0;id&&k<60;k++){const v=N[id];if(!v)return null;if(v.type==="truck")return v.colour;
   const e=v.type==="switch"?v.out[v.start||0]:((map.edges||[]).find(x=>x[0]===id)||[])[1];id=e;}return null;};
 if(P.squeeze&&cols.length===2){const r0=cols[Math.floor(rng()*2)],i0=idleTo(),X=cols.includes(i0)?(i0===cols[0]?cols[1]:cols[0]):r0,Y=X===cols[0]?cols[1]:cols[0],
   tv=Object.values(N).find(v=>v.type==="truck"&&v.colour===X),cap=tv?tv.cap:3,h=n-cap-1,want=n/2-cap-1;
  let k=-1;for(let c=cap-1;c<=h;c+=cap)if(k<0||Math.abs(c-want)<Math.abs(k-want))k=c;
  if(k>=0){const head=shuffle([...Array(k).fill(X),...Array(h-k).fill(Y)],rng);bag.splice(0,n,...head,...Array(cap+1).fill(X));}}
 // P.intro: the day's first boxes use only the first two colours, so a new truck colour arrives after the new switch.
 if(P.intro&&cols.length>2){const two=bag.filter(c=>c!==cols[2]),head=two.splice(0,P.intro),tail=shuffle([...two,...bag.filter(c=>c===cols[2])],rng);
  // The first box after the intro is the new colour, so the bay that opens then is used at once (map.closed).
  if(map.closed){const k=tail.indexOf(cols[2]);if(k>0)tail.unshift(tail.splice(k,1)[0]);}bag.splice(0,n,...head,...tail);}
 const slots=shuffle(Array.from({length:Math.max(0,n-2)},(_,i)=>i+2),rng);let k=0;
 for(let i=Math.round(n*(P.express||0));i>0&&k<slots.length;i--)kinds[slots[k++]]="express";
 for(let i=Math.round(n*(P.mystery||0));i>0&&k<slots.length;i--)kinds[slots[k++]]="mystery";
 // An endless shift closes the gap along P.ramp, [[parcel index, gap s], ...] (straight lines between, the last gap after).
 const gapOf=i=>{const R=P.ramp;if(!R||!R.length)return P.gap;let k=0;while(k<R.length-1&&R[k+1][0]<=i)k++;
  const [i0,g0]=R[k],[i1,g1]=R[k+1]||R[k];return i1>i0?g0+(g1-g0)*Math.min(1,(i-i0)/(i1-i0)):g0;};
 // A day ends on a peak: the last quarter of its parcels drop 1.3x as often (P.peak=0 turns it off).
 const peakAt=map.endless||P.peak===0?n:n-Math.ceil(n/4),PEAK=P.peak||1.3;
 const plan=bag.map((colour,i)=>({colour,kind:kinds[i],spawn:spawns[Math.floor(rng()*spawns.length)],gap:gapOf(i)*(0.85+0.3*rng())/(i>=peakAt?PEAK:1)}));
 const s={t:0,phase:"play",parcels:[],switches:{},trucks:{},sidings:{},returns:0,maxReturns:map.maxReturns||5,delivered:0,spawned:0,total:n,
  score:0,streak:0,ships:0,expressOk:0,expressLate:0,wrong:0,rushes:0,early:0,earlyPts:0,surges:[],locks:{},speedMul:1,ff:1,opened:!map.closed,peak:false,peakAt,justs:0};
 for(const id in N){const v=N[id];
  if(v.type==="switch")s.switches[id]=v.start||0;
  if(v.type==="truck")s.trucks[id]={colour:v.colour,load:0,cap:v.cap,away:0};
  if(v.type==="siding")s.sidings[id]={held:[],cap:v.cap||2};}
 const fns=[],emit=e=>{for(const f of fns.slice())f(e);};
 let nextAt=P.first||1.2,uid=0,lastSpawn=-9;
 // Two chutes: each chute's ride to its first switch. A parcel from the quicker chute waits the difference, so the gap
 // between two parcels holds where their belts meet, not only at the chutes.
 const lead={};for(const sp of spawns){let id=sp,t=0;for(let k=0;k<20&&N[id].type!=="switch";k++){const e=g.outs[id][0];if(!e)break;
  t+=e.len/(map.speed*(e.fast?FAST:1));id=e.to;}lead[sp]=t;}
 const onEdge=(p,e)=>p.from===e.from&&p.to===e.to&&p.from!==p.to;
 const clear=e=>!s.parcels.some(q=>onEdge(q,e)&&q.d<GAP);
 const enter=(p,a,b)=>{const e=b!=null&&g.edge(a,b);if(!e||!clear(e))return false;p.from=a;p.to=b;p.d=0;p.len=e.len;p.waiting=false;return true;};
 const remove=p=>{const i=s.parcels.indexOf(p);if(i>=0)s.parcels.splice(i,1);};
 // Two stars: no more than map.allow2 returns (2 on days 1-4, 1 on days 5-6, 0 on days 7-8 and the daily route).
 // Three stars: a perfect day (no box to a wrong truck, no late express). The score target is a separate Rush medal
 // (result.medal), earned by calling boxes early, so a perfect day is never short of a star.
 // An endless shift always ends at the returns limit; its stars come from the parcels delivered (map.starAt).
 const stars=()=>s.phase!=="done"?0:map.endless?(map.starAt||[]).filter(v=>s.delivered>=v).length:s.wrong===0&&s.expressLate===0?3:s.returns<=(map.allow2!=null?map.allow2:1)?2:1;
 const forgives=p=>(map.forgive||(map.forgiveTillLesson&&!s.lessonDone)||(s.forgiven|0)<(map.forgiveFirst|0))&&!p.again;
 const result=()=>({mapId:map.id,done:s.phase==="done",stars:stars(),delivered:s.delivered,total:s.total,returns:s.returns,
  expressOk:s.expressOk,expressLate:s.expressLate,score:s.score,seconds:s.t,rushes:s.rushes,early:s.early,target:map.target||0,endless:!!map.endless,
  wrong:s.wrong,medal:s.phase==="done"&&!map.endless&&!!map.target&&s.score>=map.target});
 // A parcel at the end of its edge: true when it left that edge (entered the next one, parked, or reached a truck).
 function arrive(p){const id=p.to,v=N[id];
  if(v.type==="scan"&&!p.revealed){p.revealed=true;emit({type:"reveal",p});}
  if(v.type==="truck"){const tr=s.trucks[id];if(tr.away>0)return false;remove(p);
   if(p.colour!==tr.colour&&p.doomed){emit({type:"wrong",p,truck:id,landed:true});return true;}
   if(p.colour!==tr.colour){const lost=s.streak;s.wrong++;s.streak=0;
    // Day 1 (map.forgive): a box at the wrong truck rides round once more from the chute and is not a return; a second miss counts.
    // Day 2 (map.forgiveFirst): the first n wrong boxes of the day ride round the same way, so a Day 1 graduate learns the new switch.
    if(forgives(p)){s.forgiven=(s.forgiven|0)+1;plan.push({colour:p.colour,kind:"normal",spawn:spawns[0],gap:1.5,again:true});n++; // the same box again, so s.total (the day's box count) stays
     emit({type:"wrong",p,truck:id,streakLost:lost,forgiven:true});return true;}
    s.returns++;emit({type:"wrong",p,truck:id,streakLost:lost});return true;}
   const ex=p.kind==="express";s.delivered++;s.streak++;s.score+=10+2*Math.min(s.streak,10)+(ex?30:0);if(ex)s.expressOk++;
   emit({type:"deliver",p,truck:id,streak:s.streak,express:ex});
   if(++tr.load>=tr.cap){tr.load=0;tr.away=v.away;s.score+=FULL_PTS;emit({type:"truckOut",id,bonus:FULL_PTS});}
   return true;}
  if(v.type==="siding"){const sd=s.sidings[id];if(sd.held.length>=sd.cap)return false;
   sd.held.push(p.id);p.from=p.to=id;p.d=p.len=0;p.waiting=true;emit({type:"park",p,id});return true;}
  // Anti-stall: a parcel kept circling a loop is lost on its fourth pass of the same switch (counts as a return).
  if(v.type==="switch"){p.visits=p.visits||{};if((p.visits[id]=(p.visits[id]||0)+1)>3){const lost=s.streak;remove(p);s.returns++;s.wrong++;s.streak=0;
   emit({type:"wrong",p,truck:id,lost:true,streakLost:lost});return true;}}
  const nx=v.type==="switch"&&p.way!=null?v.out[p.way]:nextOf(g,id,s.switches),ok=enter(p,id,nx);if(ok)delete p.way;
  if(ok&&v.type==="switch"&&!p.doomed&&!canReach[p.to].has(p.colour)){const forgivable=forgives(p);
   if(!forgivable){const lost=s.streak;p.doomed=true;if(p.kind==="express"){p.kind="normal";p.deadline=null;}s.returns++;s.wrong++;s.streak=0;emit({type:"wrong",p,truck:null,early:true,streakLost:lost});}}
  return ok;}
 function substep(h){s.t+=h;
  // Once every box has dropped, away trucks come back twice as fast, so the day does not end on waiting.
  for(const id in s.trucks){const tr=s.trucks[id];if(tr.away>0&&(tr.away-=h*(s.spawned>=n?2:1))<=0){tr.away=0;emit({type:"truckBack",id});}}
  // An express is safe once it rides the last belt into its own colour's truck: its clock stops there, so a full truck
  // that drives off just ahead of it can't make it late. Being late is only ever a routing (or timing) choice.
  for(const p of s.parcels)if(p.kind==="express"&&N[p.to].type==="truck"&&N[p.to].colour===p.colour)p.deadline+=h;
  for(const p of s.parcels)if(p.kind==="express"&&s.t>p.deadline){
   p.kind="normal";p.deadline=null;s.returns++;s.expressLate++;s.streak=0;emit({type:"late",p});}
  // An empty belt does not wait: with nothing riding, the next box drops within IDLE s.
  if(s.spawned<n&&nextAt-s.t>IDLE&&!s.parcels.some(p=>p.from!==p.to))nextAt=s.t+IDLE;
  if(s.spawned<n&&s.t>=nextAt){const q=plan[s.spawned],e=g.outs[q.spawn][0];
   // map.closed {at,nodes}: those switches and trucks stay shut until box number at+1 drops; then the bay opens.
   if(!s.opened&&s.spawned>=map.closed.at){s.opened=true;emit({type:"open",nodes:map.closed.nodes.slice()});}
   if(clear(e)){const p={id:++uid,colour:q.colour,kind:q.kind,called:!!q.called,revealed:q.kind!=="mystery",from:q.spawn,to:e.to,d:0,len:e.len,
     again:!!q.again,waiting:false,deadline:q.kind==="express"?s.t+P.expressTime:null,born:s.t};
    s.parcels.push(p);if(s.spawned===peakAt&&!s.peak){s.peak=true;emit({type:"peak",left:n-peakAt});}s.spawned++;if(map.rampAfter!=null&&s.spawned===map.rampAfter+1)emit({type:"ramp",mul:map.rampMul||1});lastSpawn=s.t;const nx=plan[s.spawned];nextAt=s.t+q.gap+(nx?Math.max(0,lead[q.spawn]-lead[nx.spawn]):0);emit({type:"spawn",p});}}
  // Move the parcel nearest its node first, so the ones behind see where it went. Spacing: GAP cells along a belt, and
  // also around a node: a parcel waits for one that is closer to the same node on another belt (zipper merge) or just left it.
  s.surges=s.surges.filter(t=>t>s.t);
  // Overtime also speeds the belt by P.speedUp per parcel dropped (map.endless only).
  s.speedMul=map.calm?(map.rampAfter!=null&&s.spawned>map.rampAfter?map.rampMul||1:1):(1+STREAK_UP*Math.min(s.streak,STREAK_CAP))*(1+SURGE*s.surges.length)*(1+(P.speedUp||0)*s.spawned);
  const mv=s.parcels.filter(p=>p.from!==p.to).sort((a,b)=>(a.len-a.d)-(b.len-b.d)||a.id-b.id);
  // Fast-forward (plan (a), "slow and mostly waiting"): when every riding box is on its last belt into a truck, nothing
  // is left to decide, so the belt runs FF x. It is not part of speedMul, so the HUD's belt speed-up is unchanged.
  s.ff=mv.length>0&&mv.every(p=>N[p.to].type==="truck")?FF:1;
  // A merge node may ask for more room than GAP (node.gap, in cells): parcels leave it at least that far apart.
  for(const p of mv){const e=g.edge(p.from,p.to),step=map.speed*s.speedMul*s.ff*(map.soft&&s.spawned<=map.soft.n?map.soft.mul:1)*(e.fast?FAST:1)*h,rp=p.len-p.d,ng=N[p.to].gap||GAP;let cap=p.len;
   for(const q of s.parcels){if(q===p||q.from===q.to)continue;
    if(q.from===p.from&&q.to===p.to){if(q.d>p.d||(q.d===p.d&&q.id<p.id))cap=Math.min(cap,q.d-GAP);}
    else if(q.to===p.to){const rq=q.len-q.d;if(rq<rp||(rq===rp&&q.id<p.id))cap=Math.min(cap,p.len-ng+rq);}
    else if(q.from===p.to&&q.d<ng)cap=Math.min(cap,p.len-ng+q.d);}
   const d0=p.d;p.d=Math.max(p.d,Math.min(p.d+step,cap));
   if(p.d>=p.len-EPS){p.d=p.len;if(arrive(p))continue;}
   p.waiting=p.d-d0<step*0.5;}
  // A day never stalls on the siding: once every box has dropped and none is moving, a held box leaves by itself.
  if(s.spawned>=n&&s.parcels.length&&s.parcels.every(p=>p.from===p.to))for(const id in s.sidings){const sd=s.sidings[id];if(!sd.held.length)continue;
   const p=s.parcels.find(q=>q.id===sd.held[0]);if(p&&enter(p,id,N[id].out)){sd.held.shift();emit({type:"release",p,id,auto:true});}}
  // Days 1-2 (map.noFail) cannot be failed: returns cost stars, never the day.
  // Day 2 (map.passAtCap, director B2): the returns cap ends the day as a 1-star pass, never a fail.
  if(s.returns>=s.maxReturns&&!map.noFail){s.phase=map.endless||map.passAtCap?"done":"over";emit({type:s.phase,result:result()});}
  else if(s.spawned>=n&&!s.parcels.length){s.phase="done";emit({type:"done",result:result()});}}
 const sim={state:s,
  step(dt){if(s.phase!=="play"||!(dt>0))return;const k=Math.max(1,Math.ceil(dt/SUB-EPS)),h=dt/k;
   for(let i=0;i<k&&s.phase==="play";i++)substep(h);},
  // A map with lock (s) holds a switch that long after each flip; a tap in that time is refused (event "locked").
  flip(id){if(!(id in s.switches))return false;
   if(sim.closed(id)){emit({type:"closed",id});return false;}
   if(map.lock&&s.locks[id]>s.t){emit({type:"locked",id,left:s.locks[id]-s.t});return false;}
   // The visible lock (director 15:58Z item 3): a box on the switch tile (just through it) is past steering; the flip
   // sets the way for the next box and says so on that tile. A box still before the switch is steered, so it is not named.
   // A box entering the tile (its front on it) whose way still reaches its own colour is committed to that way: a tap
   // never pulls a box off its right way. One entering on a wrong way can still be rescued (that is "just in time").
   for(const q of s.parcels)if(q.to===id&&q.from!==q.to&&q.way==null&&q.len-q.d<ENTER&&canReach[N[id].out[s.switches[id]]]?.has(q.colour))q.way=s.switches[id];
   const on=sim.lockedBy(id);if(on)emit({type:"lockedBox",id,pid:on.id});
   s.switches[id]^=1;if(map.lock)s.locks[id]=s.t+map.lock;
   // Just in time: a box not yet committed reaches the tile within JUST s, and the flip now sends it toward its own colour.
   let just=false;const to=N[id].out[s.switches[id]];for(const p of s.parcels)if(p.to===id&&p.from!==p.to&&p.way==null){const e=g.edge(p.from,p.to),v=map.speed*s.speedMul*(e&&e.fast?FAST:1);
    if(v>0&&(p.len-p.d-ENTER)/v<JUST&&canReach[to]&&canReach[to].has(p.colour))just=true;}
   if(just)s.justs++;emit({type:"flip",id,state:s.switches[id],just});return true;},
  // The box a tap on this switch can no longer steer: one entering the tile (committed) or one just through it.
  lockedBy:id=>s.parcels.find(q=>q.from!==q.to&&((q.to===id&&q.way!=null)||(q.from===id&&q.d<0.8)))||null,enterAt:ENTER,
  closed:id=>!s.opened&&!!map.closed&&map.closed.nodes.includes(id),
  locked:id=>map.lock&&s.locks[id]>s.t?s.locks[id]-s.t:0,
  // Call the next parcel now instead of waiting for its slot (at most one per RUSH_GAP s). The time saved scores
  // RUSH_PTS a second; the cost: more parcels on the belt at once, and the belt runs SURGE faster for SURGE_T s.
  // Refused during the cooldown (RUSH_GAP after the last drop): a call never pays for a box that cannot drop yet.
  rush(){if(s.phase!=="play"||s.spawned>=n||lastSpawn+RUSH_GAP>s.t+EPS)return 0;const at=s.t,early=nextAt-at;
   if(early<0.25)return 0;nextAt=at;s.rushes++;s.early+=early;s.surges.push(s.t+SURGE_T);const pts=Math.round(early*RUSH_PTS);s.score+=pts;s.earlyPts+=pts;
   plan[s.spawned].called=true;
   emit({type:"rush",early,points:pts});return pts;},
  // Ship a truck now (a tap, from day 2): it drives off with what it has and pays SHIP_PTS (half a full truck's bonus) instead of the full
  // truck's FULL_PTS, so it is back sooner for the next run of its colour. Full trucks still leave by themselves.
  ship(id){const tr=s.trucks[id];if(!tr||map.calm||map.noShip||s.phase!=="play"||tr.away>0||!tr.load)return false;
   const b=SHIP_PTS;tr.load=0;tr.away=N[id].away;s.score+=b;s.ships=(s.ships||0)+1;emit({type:"truckOut",id,bonus:b,shipped:true});return true;},
  release(id){const sd=s.sidings[id];if(!sd||!sd.held.length||s.phase!=="play")return false;
   const p=s.parcels.find(q=>q.id===sd.held[0]);if(!p||!enter(p,id,N[id].out))return false;
   sd.held.shift();emit({type:"release",p,id});return true;},
  pos(p){if(p.from===p.to||!p.len)return{x:N[p.to].x,y:N[p.to].y};const A=N[p.from],B=N[p.to],f=p.d/p.len;
   return{x:A.x+(B.x-A.x)*f,y:A.y+(B.y-A.y)*f};},
  node:id=>N[id]?{id,...N[id]}:null,
  edges:()=>g.E.map(e=>({...e})),
  route:id=>N[id]?nextOf(g,id,s.switches):null,
  // The next n parcels still to enter the belt (a mystery parcel keeps its colour hidden).
  // What NEXT NOW would pay right now (0 when it would be refused): the board previews it before the first call.
  callValue(){if(s.phase!=="play"||s.spawned>=n||lastSpawn+RUSH_GAP>s.t+EPS)return 0;const early=nextAt-s.t;return early<0.25?0:Math.round(early*RUSH_PTS);},
  // Seconds of NEXT NOW cooldown left (0 when a call is open), for the button's ring timer; RUSH_GAP is the full ring.
  callIn(){return s.phase!=="play"||s.spawned>=n?0:Math.max(0,lastSpawn+RUSH_GAP-s.t);},callGap:RUSH_GAP,
  toCome(){return Math.max(0,n-s.spawned);}, // boxes still to drop, forgiven repeats included
  upcoming(n){return plan.slice(s.spawned,s.spawned+(n|0)).map(q=>({colour:q.kind==="mystery"?null:q.colour,kind:q.kind,spawn:q.spawn}));},
  on(fn){fns.push(fn);return()=>{const i=fns.indexOf(fn);if(i>=0)fns.splice(i,1);};},
  result};
 return sim;};
})();
