// Flip Dash VIP gravity levels: human timing tolerance check (the solver proves a path exists; this proves a person
// can follow one). It plays every level of window.FD_LEVELS with the factory's own pure step()
// (window.__flipDashLevels.sim, the function the game runs every 1/60 s) and a reactive player model that knows only
// what is on screen: each plan looks ahead over the visible stretch (735 px ahead of the runner, at most 2.3 s), never
// further, and the player re-plans after each tap (or short tap chain) it commits.
// The player model is the one the Q1 auditor used (staging/vip8-audit/tools/hook-fd-q1.mjs), run offline:
//  - good:   reacts in 250 ms +-30 ms, chained taps +-25 ms, picks timings that survive +-3 frames;
//  - sloppy: reacts in 600 ms (-80/+250 ms), chained taps +-100 ms, likes shields, cares less for stars.
// Checks:
//  (1) the RULE (exit 1 when it fails): a re-planning player whose every tap lands up to M ticks early or late
//      (M = 3 ticks = 50 ms on L01-L05, 2 ticks = 33 ms on L06-L15) can still clear the level. Proven by an
//      AND-OR search over the game's step(): at each moment the player either waits or commits to a tap, and a
//      committed tap must work for EVERY landing tick in its +-M window, each followed by a fresh plan (the next tap
//      may be committed 200 ms after the last one landed). States merge by the solver's hash; a search that finds no
//      such strategy within its node budget fails and reports the furthest x a robust strategy still reaches.
//      This player knows the level (as after a few tries); the players below see only the screen.
//  (2) the same shifts on the screen-only good player (reported, not a gate): its planner with every tap pressed
//      M ticks off: all early, all late, alternating both ways, 4 seeded random patterns in -M..+M; it re-plans
//      after every tap (a planned follow-up tap may come 200 ms later).
//  (3) the seeded offline sweep, gated by default (--min-good=L01-L05:6,L06-L15:4, --min-sloppy=L01:2,L02:2,L03:2; --no-gates
//      only reports): good player 8 runs per level, sloppy player 4 runs on L01-L03; clears, stars and how often star 3
//      (the time limit) is earned; and goodB, the same good player who also goes for boosts it sees (star 3), 8 runs.
//  (4) the opening-wall gate (needs (2) and (3); --max-opening-wall=3, 0 turns it off): in the first 25% of a level,
//      fewer than 3 of the shifted-bot failures and good-sweep deaths may fall within 2% of the same spot. A spot
//      where several timing patterns and seeds all die early is a wall a new player meets on every retry.
// Usage: node scripts/check-flip-dash-level-timing.mjs [levels.js] [--upgrade=path] [--only=L01,L02] [--runs=8]
//        [--sloppy-runs=4] [--seed=1] [--no-sweep] [--no-rule] [--no-bot] [--min-good=...] [--min-sloppy=...] [--max-opening-wall=3] [--no-gates] [--workers=6] [--verbose]
// Exported: timingCheck(levels,{...}) for scripts/check-flip-dash-levels.mjs --timing.
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';

export function loadSim(upgradeFile,levels){
 const noop=()=>{};const window={FD_LEVELS:levels,addEventListener:noop,FDVIP:null};
 const ctx={G:{},window,language:()=>'en',info:noop,add:noop,tone:noop,vibrate:noop,event:noop,setTimeout:noop,
  burst:noop,winEffect:noop,fxDraw:noop,finish:noop,shake:0,flash:0,combo:0,running:true,reduce:false,portrait:false,TAU:Math.PI*2,
  c:new Proxy({},{get:(_,k)=>k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop:noop}):noop,set:()=>true}),
  bg:noop,glow:noop,box:noop,circ:noop,txt:noop,line:noop,Math,Object,Array,Number,String,JSON,isFinite,Infinity,NaN,Error,Set,Map};
 const src=fs.readFileSync(upgradeFile,'utf8'),a=src.indexOf('const FDGRAVITY_SKINS='),b=src.indexOf('G["parcel-panic"]=()=>{',a);
 if(a<0||b<a)throw Error('levels factory (const FDGRAVITY_SKINS= ... G["parcel-panic"]) not found in '+upgradeFile);
 new Function('__scope','with(__scope){return (function(){"use strict";'+src.slice(a,b)+'return G["flip-dash-levels"]();})();}')(ctx);
 return window.__flipDashLevels.sim;
}
export function loadLevels(file){const window={};new Function('window','"use strict";'+fs.readFileSync(file,'utf8'))(window);return window.FD_LEVELS;}

// Seeded random numbers (mulberry32), so every run of the check plays the same taps.
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const SKILLS={
 good:{react:.25,rj:r=>(r()-.5)*.06,ej:r=>(r()-.5)*.05,starW:60,shieldW:45,distW:.03,margin:3},
 // goodB: the good player who also goes for star 3: a boost on screen that its current path misses is a reason to
 // plan, as a missed star is (the boost's extra distance is what it scores).
 goodB:{react:.25,rj:r=>(r()-.5)*.06,ej:r=>(r()-.5)*.05,starW:60,shieldW:45,distW:.03,margin:3,boosts:true,boostW:40},
 sloppy:{react:.6,rj:r=>-.08+r()*.33,ej:r=>(r()-.5)*.2,starW:12,shieldW:-6,distW:0,margin:3}
};
const VIEW=735,CHAIN_REACT=.2; // px of course visible ahead of the runner (960-wide board, runner at x 225)

export {playJob,context};
export function makePlayer(sim){
 const {STEP,PX}=sim,BT=sim.BOOST_T-1e-9;
 // Run a tap list (bx marks a run that touched a boost) (ticks from now) over the visible stretch only.
 function run(S0,W,flips,n,edge){const S=sim.clone(S0);let j=0;
  for(let k=0;k<n;k++){const f=j<flips.length&&flips[j]===k;if(f)j++;sim.step(S,W,STEP,f,null);if(S.boostT>=BT)S.bx=1;
   if(S.dead)return{dead:true,at:k,S};if(S.cleared||PX+S.dist>edge)return{dead:false,at:k,S};}
  return{dead:false,at:n,S};}
 // The same, continued from a recorded trajectory: tr[k] is the state before tick k; one flip at tick k0, then none.
 // With rec (a set of tick offsets), the new trajectory is recorded there too (so a chain shares its prefix instead of re-running it).
 function runOn(tr,W,k0,n,edge,rec){const S=sim.clone(tr[k0]),out=rec?[]:null;
  for(let k=k0;k<n;k++){if(rec&&rec.has(k-k0))out[k]=sim.clone(S);sim.step(S,W,STEP,k===k0,null);if(S.boostT>=BT)S.bx=1;
   if(S.dead)return{dead:true,at:k,S,tr:out};if(S.cleared||PX+S.dist>edge)return{dead:false,at:k,S,tr:out};}
  return{dead:false,at:n,S,tr:out};}
 // One plan from what is visible now (the auditor's planner). M: margin in ticks the chosen taps must survive;
 // corners: every tap of the chain shifted -M or +M on its own (else: the whole chain, or the later taps, by +-M).
 // react: the reaction in s (default: the skill's), the earliest tap the plan may start with.
 // prefer: the rest of the chain the player meant to tap (ticks from now); it stays the plan unless another is clearly (10 points) better.
 function plan(S,W,sk,M,corners,react=sk.react,prefer=null){
  const H=Math.round(Math.min(2.3,760/W.speed)/STEP),r=Math.max(1,Math.round(react/STEP)),RX=PX+S.dist,edge=RX+VIEW;
  let visStars=0;for(let i=0;i<W.stars.length;i++){const s=W.stars[i];if(!S.sg[i]&&s.x>RX-10&&s.x<Math.min(edge,RX+W.speed*H*STEP-80))visStars++;}
  const score=res=>res.dead?-1e6+res.at*10:(res.S.got-S.got)*sk.starW-(res.S.shieldTouched&&!S.shieldTouched?sk.shieldW:0)+res.S.dist*sk.distW+(res.S.cleared?500:0)+(sk.boostW&&res.S.bx?sk.boostW:0);
  const B=[],bS=sim.clone(S);let base={dead:false,at:H,S:bS};
  let bBoost=false;
  for(let k=0;k<H;k++){B[k]=sim.clone(bS);sim.step(bS,W,STEP,false,null);if(bS.boostT>=BT){bBoost=true;bS.bx=1;}if(bS.dead){base={dead:true,at:k,S:bS};break;}if(bS.cleared||PX+bS.dist>edge){base={dead:false,at:k,S:bS};break;}}
  const baseSc=score(base);
  let visBoost=false;if(sk.boosts&&!(S.boostT>0))for(const b of W.boosts)if(b.x+b.w>RX+20&&b.x<edge-60){visBoost=true;break;}
  const need=base.dead||(base.S.got-S.got)<visStars||(sk.shieldW>0&&base.S.shieldTouched&&!S.shieldTouched)||(visBoost&&!bBoost&&!base.S.cleared);
  if(!need)return null;
  const D2=[12,15,18,22,26,30,36,44,54],D3=[12,18,26,36],R2=new Set(D2),R3=new Set(D3);let best={sc:baseSc,flips:[]};
  const shifts=n=>{if(!corners)return [[-M],[M],[0,-M],[0,M]].map(sh=>Array.from({length:n},(_,i)=>i===0?sh[0]:(sh.length>1?sh[1]:sh[0])));
   const out=[];for(let m=0;m<1<<n;m++)out.push(Array.from({length:n},(_,i)=>m>>i&1?M:-M));return out;};
  const robust=(fl,sc0)=>{if(!M||sc0<=best.sc||sc0<-1e5)return sc0;let m=sc0;
   for(const sh of shifts(fl.length)){const f2=fl.map((k,i)=>k+sh[i]);if(f2[0]<1)continue;
    let ok=true;for(let i=1;i<f2.length;i++)if(f2[i]<=f2[i-1])ok=false;if(!ok)continue;
    m=Math.min(m,score(B[f2[0]]?(f2.length===1?runOn(B,W,f2[0],H,edge,false):run(B[f2[0]],W,f2.map(k=>k-f2[0]),H-f2[0],edge)):run(S,W,f2,H,edge)));if(m<=best.sc)return m;}
   return m;};
  if(prefer&&prefer.length&&prefer[0]>=1&&prefer.at(-1)<H){const sc=robust(prefer,score(run(S,W,prefer,H,edge))-2*prefer.length);if(sc>best.sc)best={sc:sc+10,flips:prefer};}
  const kmax=Math.min(H-1,r+48,base.dead?base.at:H-1);
  for(let k1=r;k1<=kmax;k1+=3){if(!B[k1])break;
   const p1=runOn(B,W,k1,H,edge,R2),s1=robust([k1],score(p1)-2);if(s1>best.sc)best={sc:s1,flips:[k1]};
   if(p1.dead&&p1.at<=k1+12)continue;
   for(const d of D2){const k2=k1+d;if(k2>=H)break;if(p1.dead&&p1.at<k2)break;if(!p1.tr[k2])break;
    const p2=runOn(p1.tr,W,k2,H,edge,R3),s2=robust([k1,k2],score(p2)-4);if(s2>best.sc)best={sc:s2,flips:[k1,k2]};
    if(p2.dead&&p2.at<=k2+12)continue;
    for(const e of D3){const k3=k2+e;if(k3>=H)break;if(p2.dead&&p2.at<k3)break;if(!p2.tr[k3])break;
     const p3=runOn(p2.tr,W,k3,H,edge,false),s3=robust([k1,k2,k3],score(p3)-6);if(s3>best.sc)best={sc:s3,flips:[k1,k2,k3]};}}}
  if(!best.flips.length)return null;
  if(best.flips[0]>r+4)return{wait:best.flips[0]-r-4};
  return{flips:best.flips,sc:best.sc};}
 // Play one level. err(i,isChain) gives the press error in seconds for tap i of the run. POLL: the player looks
 // (and may re-plan) every POLL ticks, as a browser poll loop does; while it waits for a tap that is still further
 // out than its reaction time, it looks again after at most 6 ticks (100 ms).
 // closed: the player commits only the first tap of a plan and re-plans right after it; a follow-up tap it meant to
 // make (the plan was a chain) may then come CHAIN_REACT s after the tap, as a planned double tap does, and the rest
 // of the chain it meant stays its plan unless a better one shows up.
 function play(W,sk,{err,M=sk.margin,corners=false,closed=false,POLL=3,trace=null}){
  const S=sim.fresh(W),max=Math.ceil((W.length/W.speed+10)/STEP);let q=[],taps=0,nextLook=0,chain=false,chainNext=false,meant=null,meantNext=null;
  const fire=k=>{q.shift();if(closed&&!q.length){chain=chainNext;meant=meantNext;nextLook=k+1;}return true;};
  for(let k=0;k<max;k++){let f=false;
   if(q.length){if(S.t>=q[0]-STEP/2-1e-9)f=fire(k);}
   else if(k>=nextLook){const p=plan(S,W,sk,M,corners,chain?CHAIN_REACT:sk.react,chain&&meant?meant.map(a=>a-k).filter(a=>a>0):null);nextLook=k+(p&&p.wait?Math.max(POLL,Math.min(6,p.wait)):POLL);
    if(!p){chain=false;meant=null;}
    if(trace&&p&&p.flips)trace.push('plan t'+S.t.toFixed(2)+' x'+Math.round(PX+S.dist)+' y'+Math.round(S.y)+' ['+p.flips+'] sc '+Math.round(p.sc)+(chain?' (follow-up)':''));
    if(p&&p.flips){const e0=err(taps,false),fl=closed?p.flips.slice(0,1):p.flips;chainNext=p.flips.length>1;meantNext=p.flips.slice(1).map(a=>a+k);
     q=fl.map((t,i)=>S.t+t*STEP+(i===0?e0:e0+err(taps+i,true)));
     for(let i=1;i<q.length;i++)q[i]=Math.max(q[i],q[i-1]+.09);taps+=q.length;
     if(S.t>=q[0]-STEP/2-1e-9)f=fire(k);}}
   if(trace&&f)trace.push('tap t'+S.t.toFixed(2)+' x'+Math.round(PX+S.dist)+' y'+Math.round(S.y)+' g'+S.g);
   sim.step(S,W,STEP,f,null);if(S.dead||S.cleared)break;}
  if(trace)trace.push((S.dead||'cleared')+' t'+S.t.toFixed(2)+' x'+Math.round(PX+S.dist)+' y'+Math.round(S.y)+' got '+S.got+(S.shieldTouched?' shield':''));
  return{cleared:S.cleared,dead:S.dead,pct:Math.min(100,Math.floor(S.dist/W.length*100)),t:S.t,got:S.got,shield:S.shieldTouched,
   stars:sim.starsOf(S,W),flips:S.flips};}
 return{plan,play};
}

const ruleM=i=>i<5?3:2;
// (1) Is there a strategy that clears the level (or reaches world x goalX) when every tap lands anywhere in
// [commit, commit+2M] ticks? R: ticks after a tap lands before the next may be committed; D: decision step.
export function robustStrategy(sim,W,M,{R=12,D=2,limit=6e5,goalX=Infinity}={}){
 const {STEP,PX}=sim,memo=new Map();let nodes=0;
 const keyOf=(S,cd)=>Math.round(S.y/3)+'|'+Math.round(S.vy/40)+'|'+S.dir+'|'+S.g+S.gp+'|'+Math.round(S.dist/4)+'|'+Math.ceil(S.boostT*10)+'|'+S.shield+'|'+(S.invuln>0?1:0)+'|'+(cd>=R?'r':cd);
 const done=S=>S.cleared||PX+S.dist>=goalX;
 function solve(S,cd){
  if(done(S))return true;
  const key=keyOf(S,cd),m=memo.get(key);if(m!==undefined)return m;
  if(++nodes>limit)throw Error('budget');
  memo.set(key,false);let ok=false;
  {const T=sim.clone(S);let dead=false;for(let k=0;k<D;k++){sim.step(T,W,STEP,false,null);if(T.dead){dead=true;break;}if(done(T))break;}
   if(!dead&&solve(T,cd+D))ok=true;}
  if(!ok&&cd>=R){ok=true;const T=sim.clone(S);
   for(let u=0;u<=2*M&&ok;u++){if(u>0){sim.step(T,W,STEP,false,null);if(T.dead){ok=false;break;}if(done(T))break;}
    const U=sim.clone(T);sim.step(U,W,STEP,true,null);if(U.dead||!solve(U,1))ok=false;}}
  memo.set(key,ok);return ok;}
 try{return{ok:solve(sim.fresh(W),R),nodes};}catch(e){if(e.message!=='budget')throw e;return{ok:false,budget:true,nodes};}
}
function robustJob(sim,W,M){
 const r=robustStrategy(sim,W,M);if(r.ok)return{ok:true,nodes:r.nodes};
 // Where does it break? The furthest goal x (binary search, 50 px) a robust strategy still reaches.
 let lo=sim.PX,hi=W.length+sim.PX;while(hi-lo>50){const mid=(lo+hi)/2;if(robustStrategy(sim,W,M,{goalX:mid,limit:2e5}).ok)lo=mid;else hi=mid;}
 return{ok:false,budget:!!r.budget,nodes:r.nodes,reach:Math.round(lo),pct:Math.floor((lo-sim.PX)/W.length*100)};
}
const RULES=['early','late','alt-','alt+','rand1','rand2','rand3','rand4'];
// One play, described by a plain job (so it can run in a worker thread): kind rule|good|sloppy, level index i, run n.
function playJob(ctx,{i,kind,n,seed,trace}){
 const {sim,P,levels}=ctx,{STEP}=sim,W=ctx.W[i]||(ctx.W[i]=sim.prep(levels[i]));
 if(kind==='robust')return robustJob(sim,W,ruleM(i));
 if(kind==='rule'){const M=ruleM(i),name=RULES[n];let f;
  if(name==='early')f=()=>-M;else if(name==='late')f=()=>M;else if(name==='alt-')f=k=>k%2?M:-M;else if(name==='alt+')f=k=>k%2?-M:M;
  else{const rr=rng(seed*104729+i*31+n),memo=[];f=k=>{while(memo.length<=k)memo.push(Math.floor(rr()*(2*M+1))-M);return memo[k];};}
  return{name,...P.play(W,SKILLS.good,{err:k=>f(k)*STEP,M,closed:true,trace})};}
 const sk=SKILLS[kind],rr=rng(kind==='good'||kind==='goodB'?seed*1000003+i*97+n:seed*7777+i*13+n);
 return P.play(W,sk,{err:(k,ch)=>ch?sk.ej(rr):sk.rj(rr),trace});
}
function context(upgradeFile,levels){const sim=loadSim(upgradeFile,levels);return{sim,P:makePlayer(sim),levels,W:[]};}
// Runs the jobs on a small pool of worker threads (--workers, default 6; 1 = in this thread).
async function runJobs(jobs,{upgradeFile,levelsFile,levels,workers}){
 if(workers<=1){const ctx=context(upgradeFile,levels);return jobs.map(j=>playJob(ctx,j));}
 const {Worker}=await import('node:worker_threads'),out=new Array(jobs.length);let next=0;
 await Promise.all(Array.from({length:Math.min(workers,jobs.length)},()=>new Promise((res,rej)=>{
  const w=new Worker(new URL(import.meta.url),{workerData:{upgradeFile,levelsFile}});let cur=-1;
  const feed=()=>{if(next>=jobs.length){w.terminate();res();return;}cur=next++;w.postMessage(jobs[cur]);};
  w.on('message',m=>{out[cur]=m;feed();});w.on('error',rej);w.once('online',feed);})));
 return out;
}
export async function timingCheck(levels,{levelsFile='src/vip-games/flip-dash/_shared/vip-levels.js',upgradeFile='src/vip-games/flip-dash/_shared/upgrade.js',
 only=null,runs=8,sloppyRuns=4,seed=1,sweep=true,rule=true,bot=true,minGood=null,minSloppy=null,maxOpeningWall=0,verbose=false,workers=6,log=console.log}={}){
 const problems=[],rows=[],T0=Date.now(),pick=only?new Set(String(only).split(',')):null,jobs=[];
 log('Flip Dash level timing check: '+levels.length+' levels. Rule: every tap pressed +-3 ticks (50 ms) off on L01-L05 and +-2 ticks (33 ms) on L06-L15,'+
  ' proven by an AND-OR strategy search (next tap committed 200 ms after the last lands); the screen-only good bot (sees '+VIEW+' px ahead) is also shown under 8 shift patterns.'+
  (sweep?' Sweep: good '+runs+' runs per level, sloppy '+sloppyRuns+' runs on L01-L03, seed '+seed+'.':''));
 for(let i=0;i<levels.length;i++){if(pick&&!pick.has(levels[i].id))continue;
  if(rule){jobs.push({i,kind:'robust',n:0,seed});if(bot)for(let n=0;n<RULES.length;n++)jobs.push({i,kind:'rule',n,seed});}
  if(sweep){for(let n=0;n<runs;n++)jobs.push({i,kind:'good',n,seed});for(let n=0;n<runs;n++)jobs.push({i,kind:'goodB',n,seed});if(i<3)for(let n=0;n<sloppyRuns;n++)jobs.push({i,kind:'sloppy',n,seed});}}
 const res=await runJobs(jobs,{upgradeFile,levelsFile,levels,workers});
 log(' id    M  rule     bot +-M patterns           | good clears  ★1 ★2 ★3  times (s)              | goodB ★3 times     | sloppy   deaths');
 for(let i=0;i<levels.length;i++){const lv=levels[i];if(pick&&!pick.has(lv.id))continue;
  const mine=k=>jobs.map((j,x)=>j.i===i&&j.kind===k?res[x]:null).filter(Boolean),row={id:lv.id,M:ruleM(i),limit:lv.timeLimit};
  if(rule){row.robust=mine('robust')[0];row.rule=mine('rule');row.ruleOk=row.robust.ok;
   if(!row.ruleOk)problems.push(lv.id+': no strategy clears it with every tap +-'+row.M+' ticks off'+(row.robust.budget?' (none found in the search budget)':'')+
    '; a robust strategy reaches only x '+row.robust.reach+' ('+row.robust.pct+'%), so the obstacle after it is too tight');}
  if(sweep){row.good=mine('good');row.goodB=mine('goodB');if(i<3&&sloppyRuns>0)row.sloppy=mine('sloppy');}
  rows.push(row);
  const gc=row.good?row.good.filter(x=>x.cleared):[],cnt=k=>gc.filter(x=>x.stars[k]).length;
  const rs=row.rule?(row.ruleOk?'PASS':'FAIL@'+row.robust.pct+'%').padEnd(9)+(row.rule.length?'bot '+row.rule.filter(x=>x.cleared).length+'/'+row.rule.length:'')+
   (row.rule.some(x=>!x.cleared)?' '+row.rule.filter(x=>!x.cleared).map(x=>x.name+'@'+x.pct+'%').join(' '):''):'-';
  const gs=row.good?(gc.length+'/'+row.good.length).padEnd(13)+String(cnt(0)).padEnd(3)+String(cnt(1)).padEnd(3)+String(cnt(2)).padEnd(3)+
   (gc.map(x=>x.t.toFixed(1)).join(' ')+(row.good.length>gc.length?' died '+row.good.filter(x=>!x.cleared).map(x=>x.pct+'%').join(','):'')).padEnd(23):'-'.padEnd(45);
  const bc=row.goodB?row.goodB.filter(x=>x.cleared):[],bs=row.goodB?((bc.length+'/'+row.goodB.length).padEnd(5)+String(bc.filter(x=>x.stars[2]).length).padEnd(3)+
   (bc.length?Math.min(...bc.map(x=>x.t)).toFixed(1)+'-'+Math.max(...bc.map(x=>x.t)).toFixed(1):'-')).padEnd(20):'';
  const ss=row.sloppy?(row.sloppy.filter(x=>x.cleared).length+'/'+row.sloppy.length).padEnd(9)+row.sloppy.filter(x=>!x.cleared).map(x=>x.pct+'%').join(','):'';
  log(' '+lv.id.padEnd(5)+' '+String(row.M).padEnd(2)+' '+rs.slice(0,44).padEnd(34)+' | '+gs+' | '+bs+'| '+ss.padEnd(16)+' plain '+(lv.length/lv.speed).toFixed(1)+' limit '+lv.timeLimit+' s');
  if(verbose)for(const x of [...(row.rule||[]),...(row.good||[]),...(row.goodB||[]),...(row.sloppy||[])])log('    '+JSON.stringify(x));
 }
 // Optional gates on the sweep, e.g. --min-good=L01-L05:6,L06-L15:4 --min-sloppy=L01:2.
 const gate=(spec,key)=>{if(!spec)return;for(const part of String(spec).split(',')){const [range,n]=part.split(':'),[a,b]=range.split('-');
  for(const row of rows){if(row.id<a||row.id>(b||a)||!row[key])continue;const c=row[key].filter(x=>x.cleared).length;
   if(c<+n)problems.push(row.id+': '+key+' player cleared '+c+'/'+row[key].length+' (needs '+n+')');}}};
 gate(minGood,'good');gate(minSloppy,'sloppy');
 if(maxOpeningWall>0)for(const row of rows){if(!row.rule||!row.good)continue;
  const at=[...row.rule,...row.good].filter(x=>!x.cleared&&x.pct<=25).map(x=>x.pct);
  for(const p of at){const near=at.filter(q=>Math.abs(q-p)<=2);
   if(near.length>=maxOpeningWall){problems.push(row.id+': opening wall at '+p+'%: '+near.length+' shifted-bot failures and good-sweep deaths within 2% of it (needs fewer than '+maxOpeningWall+')');break;}}}
 if(sweep){const cl=rs=>rs.flatMap(r=>(r.good||[]).filter(x=>x.cleared)),e=cl(rows.filter(r=>r.id<='L05')),a=cl(rows);
  log(' star 3 (time) earned on '+e.filter(x=>x.stars[2]).length+' of '+e.length+' good clears on L01-L05, '+a.filter(x=>x.stars[2]).length+' of '+a.length+' on all levels run.');
  const clB=rs=>rs.flatMap(r=>(r.goodB||[]).filter(x=>x.cleared)),eB=clB(rows.filter(r=>r.id<='L05')),aB=clB(rows);
  log(' goodB (the good player going for the boosts): star 3 on '+eB.filter(x=>x.stars[2]).length+' of '+eB.length+' clears on L01-L05, '+aB.filter(x=>x.stars[2]).length+' of '+aB.length+' on all levels run.');}
 return{problems,rows,secs:(Date.now()-T0)/1000};
}

const {isMainThread,parentPort,workerData}=await import('node:worker_threads');
if(!isMainThread&&workerData&&workerData.upgradeFile){
 const ctx=context(workerData.upgradeFile,loadLevels(workerData.levelsFile));parentPort.on('message',j=>parentPort.postMessage(playJob(ctx,j)));
}else if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const args=process.argv.slice(2),opt=k=>{const a=args.find(x=>x.startsWith('--'+k+'='));return a?a.slice(k.length+3):null;},has=k=>args.includes('--'+k);
 const levelsFile=args.find(a=>!a.startsWith('--'))||'src/vip-games/flip-dash/_shared/vip-levels.js';
 let levels;try{levels=loadLevels(levelsFile);}catch(e){console.error('FLIP DASH LEVEL TIMING: FAIL. Could not load '+levelsFile+': '+e.message);process.exit(1);}
 const res=await timingCheck(levels,{levelsFile,upgradeFile:opt('upgrade')||undefined,only:opt('only'),runs:+(opt('runs')??8),sloppyRuns:+(opt('sloppy-runs')??4),
  seed:+(opt('seed')??1),sweep:!has('no-sweep'),rule:!has('no-rule'),bot:!has('no-bot'),minGood:has('no-gates')?null:opt('min-good')??'L01-L05:6,L06-L15:4',minSloppy:has('no-gates')?null:opt('min-sloppy')??'L01:2,L02:2,L03:2',maxOpeningWall:has('no-gates')?0:+(opt('max-opening-wall')??3),verbose:has('verbose'),workers:+(opt('workers')??6)});
 if(res.problems.length){console.error('FLIP DASH LEVEL TIMING: FAIL ('+res.problems.length+' problems, '+res.secs.toFixed(1)+' s)\n - '+res.problems.join('\n - '));process.exit(1);}
 console.log('FLIP DASH LEVEL TIMING: PASS. '+res.rows.length+' levels: a re-planning player clears each with every tap +-3 ticks (L01-L05) / +-2 ticks (L06-L15) off ('+res.secs.toFixed(1)+' s).');
}
