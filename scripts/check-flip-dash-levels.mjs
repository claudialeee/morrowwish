// Flip Dash VIP gravity levels: a solver that proves every hand-made level is fair and can be fully starred.
// It loads the level data (window.FD_LEVELS) and the levels factory G["flip-dash-levels"] from the VIP upgrade.js in a
// sandbox (helpers are no-ops) and drives the factory's own pure physics step (window.__flipDashLevels.sim.step, the
// same function the game runs every 1/60 s), so what it proves is what the game plays.
// For every level it searches over flip timings (tick 1/60 s; flip or not every few ticks; states merged by a hash of
// height, speed, gravity, ground, distance, boost, shield and stars; a beam keeps the best ones) and proves:
//  (a) the level can be cleared;
//  (b) all 3 stars can be earned in one run (every star, no shield touched, finish within timeLimit);
//  (c) the plain run (length/speed) lasts 30-60 s and timeLimit is below it (star 3 needs the boosts; on the guided
//      tutorial L01 it is at least the plain run, so a clean run without boosts earns star 3);
//  (d) fair play: every free gap at least 84 px tall, the first 3 s empty, and both paths keep every two flips at
//      least --min-gap s apart (default 0.35 s, so no flip inside 0.35 s of the previous one is ever forced).
// Both found paths are replayed through the real factory object (init/tick/down, as game.js calls it) and must end
// with the same result ("level-end" event).
//  (e) levels with airTwice:true: a restricted search (at most one airborne flip per air phase, any flip gap, every
//      tick) finds no clear, so some laser gate there really needs two flips in mid-air;
//  (f) the human timing check (scripts/check-flip-dash-level-timing.mjs): every level still clears
//      with each tap pressed +-3 ticks (L01-L05) or +-2 ticks (L06-L15) off while the player re-plans the rest.
// Usage: node scripts/check-flip-dash-levels.mjs [levels.js] [--upgrade=path] [--min-gap=0.35] [--beam=1000]
//        [--decide=3] [--only=L03] [--beam-restricted=4000] [--restricted-all] [--no-timing]   (exit 1 on any failure; FD_DEBUG=1 prints search sizes)
import fs from 'node:fs';

const args=process.argv.slice(2),opt=k=>{const a=args.find(x=>x.startsWith('--'+k+'='));return a?a.slice(k.length+3):null;};
const levelsFile=args.find(a=>!a.startsWith('--'))||'src/vip-games/flip-dash/_shared/vip-levels.js';
const upgradeFile=opt('upgrade')||'src/vip-games/flip-dash/_shared/upgrade.js';
const MIN_GAP=+(opt('min-gap')??.35),BEAM=+(opt('beam')??1000),DECIDE=+(opt('decide')??3),ONLY=opt('only'),BEAM_R=+(opt('beam-restricted')??4000),RALL=args.includes('--restricted-all');
const T0=Date.now();

// 1. Sandbox: the level file, then the levels factory (from FDGRAVITY_SKINS to the next factory).
function sandbox(levels,lang='en'){
 const noop=()=>{},events=[],finishes=[];
 const window={FD_LEVELS:levels,addEventListener:noop,FDVIP:null,__fdStorySeen:true};
 const ctx={G:{},window,language:()=>lang,info:noop,add:noop,tone:noop,vibrate:noop,event:noop,setTimeout:noop,
  burst:noop,winEffect:noop,fxDraw:noop,finish:(w,msg,next)=>{finishes.push({w,msg,next});ctx.running=false;},
  shake:0,flash:0,combo:0,running:true,reduce:false,portrait:false,TAU:Math.PI*2,
  c:new Proxy({},{get:(_,k)=>k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop:noop}):noop,set:()=>true}),
  bg:noop,glow:noop,box:noop,circ:noop,txt:noop,line:noop,Math,Object,Array,Number,String,JSON,isFinite,Infinity,NaN,Error,Set,Map};
 const src=fs.readFileSync(upgradeFile,'utf8'),a=src.indexOf('const FDGRAVITY_SKINS='),b=src.indexOf('G["parcel-panic"]=()=>{',a);
 if(a<0||b<a)throw Error('levels factory (const FDGRAVITY_SKINS= ... G["parcel-panic"]) not found in '+upgradeFile);
 const raw=new Function('__scope','with(__scope){return (function(){"use strict";'+src.slice(a,b)+'return G["flip-dash-levels"]();})();}');
 const game=raw(ctx);
 window.FDVIP={levelStart:()=>ctx.levelStart||0,emit:(name,data)=>events.push([name,data]),skin:()=>null};
 return {game,ctx,window,events,finishes,api:window.__flipDashLevels};
}
function loadLevels(file){
 const window={};new Function('window','"use strict";'+fs.readFileSync(file,'utf8'))(window);
 return window.FD_LEVELS;
}

const problems=[];const fail=(id,m)=>problems.push(id+': '+m);
let levels;
try{levels=loadLevels(levelsFile);}catch(e){console.error('FLIP DASH LEVELS: FAIL. Could not load '+levelsFile+': '+e.message);process.exit(1);}
let usingDemo=false;
if(!Array.isArray(levels)||!levels.length){
 // An empty FD_LEVELS means the game plays its built-in demo levels, so those are what must be proven.
 usingDemo=true;levels=sandbox([]).api.demo;
}
const probe=sandbox(levels),sim=probe.api.sim,{STEP,PX}=sim;

// 2. Static rules.
const KNOWN=new Set(['block','wall','plat','star','shield','laser','boost','text','boss','lock','beat']);
const isNum=v=>typeof v==='number'&&isFinite(v);
function staticChecks(lv,i){
 const id=lv&&lv.id||'#'+(i+1),out=[];
 if(!lv||typeof lv!=='object'){fail(id,'not an object');return out;}
 if(typeof lv.id!=='string'||!lv.id)fail(id,'missing id');
 if(!lv.name||typeof lv.name.en!=='string'||typeof lv.name.cn!=='string'||!lv.name.en||!lv.name.cn)fail(id,'name needs {en,cn}');
 for(const k of ['speed','timeLimit','length'])if(!isNum(lv[k])||lv[k]<=0)fail(id,k+' must be a positive number');
 if(typeof lv.boss!=='boolean')fail(id,'boss must be true or false');
 if(!Array.isArray(lv.objects)){fail(id,'objects must be an array');return out;}
 const plain=lv.length/lv.speed;
 if(!(plain>=30&&plain<=60))fail(id,'plain run '+plain.toFixed(1)+' s is outside 30-60 s');
 // The tutorial (L01, guided) is the one exception (first-play fix F2): a clean run without boosts earns star 3 there,
 // so its limit is at least the plain run; on every other level star 3 needs the boosts.
 if(Array.isArray(lv.guide)){if(!(lv.timeLimit>=plain))fail(id,'timeLimit '+lv.timeLimit+' s is below the plain run '+plain.toFixed(1)+' s (on the guided tutorial a clean run without boosts must earn star 3)');}
 else if(!(lv.timeLimit<plain))fail(id,'timeLimit '+lv.timeLimit+' s is not below the plain run '+plain.toFixed(1)+' s (star 3 must need the boosts)');
 const bosses=lv.objects.filter(o=>o&&o.t==='boss');
 if(lv.boss&&!bosses.length)fail(id,'boss:true but no {t:"boss"} object');
 if(!lv.boss&&bosses.length)fail(id,'has a boss object but boss:false');
 if(levels.length>=5&&i%5===4&&!lv.boss)fail(id,'every 5th level must be a laser boss level');
 for(const o of lv.objects){
  if(!o||!KNOWN.has(o.t)){fail(id,'unknown object '+JSON.stringify(o).slice(0,80));continue;}
  if(!isNum(o.x))fail(id,o.t+' without a numeric x');
  const need={block:['y'],wall:['n'],plat:['y','w'],star:['y'],shield:['y'],laser:['w','y0','y1','on'],boost:['w'],text:['y'],boss:['n'],lock:['w'],beat:['w']}[o.t];
  for(const k of need)if(!isNum(o[k]))fail(id,o.t+' at x='+o.x+' needs a numeric '+k);
  if(o.t==='wall'&&o.from!=='floor'&&o.from!=='ceil')fail(id,'wall at x='+o.x+' needs from:"floor"|"ceil"');
  if(o.t==='text'&&(typeof o.en!=='string'||typeof o.cn!=='string'||!o.en||!o.cn))fail(id,'text at x='+o.x+' needs en and cn');
  if(o.t==='boost'&&o.rail!==undefined&&o.rail!=='floor'&&o.rail!=='ceil')fail(id,'boost at x='+o.x+' needs rail "floor"|"ceil" when set');
  if(o.t==='beat'&&o.every!==undefined&&!(isNum(o.every)&&o.every>0))fail(id,'beat at x='+o.x+' needs a positive every (s)');
  if(o.t==='laser'&&!(o.y1>o.y0))fail(id,'laser at x='+o.x+' needs y1 > y0');
  if(o.t==='plat'&&isNum(o.dy)&&o.dy>0&&!(isNum(o.period)&&o.period>0))fail(id,'moving plat at x='+o.x+' needs a period');
 }
 // First 3 s empty: nothing but text before the runner's world x at 3 s.
 const W=sim.prep(lv),early=PX+3*W.speed,left=[...W.blocks.map(b=>b.x-sim.BLOCK_W),...W.plats.map(p=>p.x),...W.stars.map(s=>s.x-14),
  ...W.shields.map(s=>s.x-17),...W.lasers.map(l=>l.x),...W.boosts.map(b=>b.x)];
 const first=Math.min(...left);if(first<early)fail(id,'an object starts at x='+first+', inside the first 3 s (x < '+early+')');
 // Gaps: at every x (4 px steps) the free heights between static obstacles (blocks, still platforms, always-on lasers),
 // inside the runner's span 104-432, must be at least 84 px unless they are closed (under 24 px).
 const always=W.lasers.filter(l=>sim.laserPhase(l,0).fire&&sim.laserPhase(l,.37).fire&&sim.laserPhase(l,1.13).fire);
 let bad=null,nBad=0;
 for(let x=0;x<=W.length+PX;x+=4){const iv=[];
  for(const b of W.blocks)if(Math.abs(x-b.x)<=sim.BLOCK_W)iv.push([b.y-sim.BLOCK_H,b.y+sim.BLOCK_H]);
  for(const p of W.plats)if(!(p.dy>0)&&x>=p.x&&x<=p.x+p.w)iv.push([p.y-sim.PH,p.y+sim.PH]);
  for(const l of always)if(x>=l.x&&x<=l.x+l.w)iv.push([l.y0,l.y1]);
  if(!iv.length)continue;iv.sort((a,b)=>a[0]-b[0]);
  let y=104;const gaps=[];for(const [a,b] of iv){if(a>y)gaps.push([y,Math.min(a,432)]);y=Math.max(y,b);if(y>=432)break;}if(y<432)gaps.push([y,432]);
  for(const [a,b] of gaps){const h=b-a;if(h>=24&&h<84){nBad++;if(!bad)bad='x='+x+' gap '+a+'-'+b+' ('+h.toFixed(0)+' px)';}}
  if(!gaps.some(([a,b])=>b-a>=84)){nBad++;if(!bad)bad='x='+x+' no gap of 84 px at all';}}
 if(bad)fail(id,'gap under 84 px: '+bad+(nBad>1?' (and '+(nBad-1)+' more x samples)':''));
 return out;
}

// 3. The search.
// restrict: the airTwice proof search: at most one airborne flip per air phase (a flip made while S.g is "" counts;
// landing on the floor, the ceiling or a platform starts a new air phase), flips any tick apart, a decision every
// tick and a finer state merge, so its failure is not an artefact of a coarse search.
function search(W,goal,BEAM,restrict=false){
 const GAP=restrict?1:Math.round(MIN_GAP/STEP),D=restrict?1:DECIDE,maxTicks=Math.ceil((W.length/W.speed+8)/STEP),total=W.stars.length;
 let front=[{S:sim.fresh(W),cd:GAP,path:null,sp:0,af:0}],ticks=0,steps=0,peak=1,far=0;const why={};
 const jitter=k=>{let h=2166136261;for(let i=0;i<k.length;i++)h=Math.imul(h^k.charCodeAt(i),16777619);return ((h>>>0)%1000)/1e6;};
 while(front.length&&ticks<maxTicks){
  const next=new Map();
  for(const n of front)for(const f of [false,true]){
   if(f&&n.cd<GAP)continue;
   if(f&&restrict&&n.S.g===''&&n.af>=1)continue;
   let af=n.S.g===''?n.af:0;if(f&&n.S.g==='')af++;
   const S=sim.clone(n.S);let cd=f?0:n.cd;
   for(let k=0;k<D;k++){sim.step(S,W,STEP,f&&k===0,null);cd++;steps++;if(S.g!=='')af=0;if(S.dead||S.cleared)break;}
   if(S.dead){why[S.dead]=(why[S.dead]||0)+1;continue;}
   const path=f?{tick:ticks,prev:n.path}:n.path;let sp=n.sp;
   // fd-8 levels (lv.rule): a shield costs no star and gold is counted, not every star, so neither prunes there.
   if(goal==='three'&&!(W.lv&&W.lv.rule)){
    if(S.shieldTouched){why.shield=(why.shield||0)+1;continue;}
    const RX=PX+S.dist;let missed=false;while(sp<total&&W.stars[sp].x+sim.STAR_R<RX-1){if(!S.sg[sp]){missed=true;break;}sp++;}
    if(missed){why['missed star']=(why['missed star']||0)+1;continue;}
   }
   // Even boosted all the way, could it still make the time limit?
   if(goal==='three'&&S.t+Math.max(0,W.length-S.dist)/(2*W.speed)>W.limit+1e-9){why['too slow']=(why['too slow']||0)+1;continue;}
   // fd-8 levels (lv.rule): all 3 stars = the clear, gold >= rule.gold and the time limit (a shield costs no star there).
   if(S.cleared){if(goal==='clear'||(W.lv&&W.lv.rule?S.got>=W.lv.rule.gold:S.got===total&&!S.shieldTouched)&&S.t<=W.limit+1e-9)return{S,path,steps,peak};continue;}
   far=Math.max(far,S.dist);
   const key=(restrict?Math.round(S.y)+'|'+Math.round(S.vy/10)+'|'+af+'|':Math.round(S.y/3)+'|'+Math.round(S.vy/40)+'|')+S.dir+'|'+S.g+S.gp+'|'+Math.round(S.dist/4)+'|'+Math.ceil(S.boostT*10)+'|'+S.shield+'|'+(S.invuln>0?1:0)+'|'+S.got+'|'+(cd>=GAP?'r':Math.floor(cd/6));
   const score=(goal==='three'?(W.lv&&W.lv.rule?Math.min(S.got,W.lv.rule.gold):S.got)*1e6:S.shield*400)+S.dist-S.flips*3+jitter(key)*1e3;
   const old=next.get(key);if(!old||score>old.score)next.set(key,{S,cd,path,sp,score,af});
  }
  ticks+=D;if(next.size)for(const k in why)delete why[k];front=[...next.values()];peak=Math.max(peak,front.length);
  if(front.length>BEAM){front.sort((a,b)=>b.score-a.score);front.length=BEAM;}
 }
 return {fail:true,steps,peak,far:far+PX,t:ticks*STEP,why};
}
const flipsOf=path=>{const a=[];for(let p=path;p;p=p.prev)a.push(p.tick);return a.reverse();};

// 4. Replay a found path through the real factory object, as game.js drives it (down() then tick(1/60)).
// Sideways and upright (the physics are the same; upright only draws differently), en and zh, with draw() called
// every few ticks so a drawing error in any state the run reaches fails here too.
function replay(index,flips,portrait,lang){
 const sb=sandbox(usingDemo?[]:levels,lang);sb.ctx.levelStart=index;sb.ctx.portrait=portrait;sb.game.init(1);sb.game.draw();
 // Each flip is pressed when the game itself has run that many fixed steps (game time state.t / STEP), so a stretch the
 // game slows for a player (the L01 mid-air teaching window runs at 30%) does not move the replayed taps. With no slow
 // stretch one tick is one step, the same as the old per-tick replay (FD_REPLAY_MODE=tick keeps that one; the
 // neutrality log compares both, FD_REPLAY_LOG=1 prints each replay's stars).
 const byTick=process.env.FD_REPLAY_MODE==='tick';
 let tick=0,j=0;const max=Math.ceil(160/STEP);
 while(sb.ctx.running&&tick<max){const done=byTick?tick:Math.round((sb.api.state?.t||0)/STEP);
  // Pace hold: on a guided level the game holds the run at the last step a tap still saves and waits for the tap; a
  // flip the path makes within the next 4 steps is pressed there (a player taps the held prompt).
  const held=!byTick&&sb.api.state&&sb.api.state.hold&&j<flips.length&&flips[j]<=done+4;
  if(j<flips.length&&(flips[j]<=done||held)){sb.game.down();j++;}sb.game.tick(STEP);if(tick%5===0)sb.game.draw();tick++;}
 sb.game.draw();
 const endEv=sb.events.find(e=>e[0]==='level-end');
 if(process.env.FD_REPLAY_LOG)console.log('  replay',(byTick?'tick':'step'),'L'+String(index+1).padStart(2,'0'),portrait?'upright':'sideways',lang,'stars',JSON.stringify(endEv&&endEv[1]&&endEv[1].stars),'cleared',!!(endEv&&endEv[1]&&endEv[1].cleared));
 return {end:endEv&&endEv[1],finish:sb.finishes[0],state:sb.api.state};
}

const rows=[];
console.log('Flip Dash levels solver: '+(usingDemo?'FD_LEVELS is empty, checking the built-in demo levels':levels.length+' levels from '+levelsFile)+
 '. Step 1/60 s, decision every '+DECIDE+' ticks, flips at least '+MIN_GAP+' s apart, beam '+BEAM+'.');
for(let i=0;i<levels.length;i++){
 const lv=levels[i],id=lv&&lv.id||'#'+(i+1);if(ONLY&&id!==ONLY)continue;
 const before=problems.length,t1=Date.now();staticChecks(lv,i);
 let W;try{W=sim.prep(lv);}catch(e){fail(id,'prep threw '+e.message);continue;}
 // A 3-star run is also a clear; the clear-only search runs when no 3-star run exists (to tell the two apart).
 // A search that fails is retried once with a three times wider beam before it counts as a failure.
 const wide=goal=>{const r=search(W,goal,BEAM);return r.fail?search(W,goal,BEAM*3):r;};
 const three=wide('three'),clear=three.fail?wide('clear'):three;
 const row={id,plain:W.length/W.speed,limit:W.limit,stars:W.stars.length};
 for(const [name,res] of [['clear',clear],['three',three]]){
  if(res.fail){row[name]=null;fail(id,(name==='clear'?'no flip sequence clears the level':'no single run earns all 3 stars (every star, no shield, <= '+W.limit+' s)')+
   '; every path ends by world x='+Math.round(res.far)+' (t='+res.t.toFixed(2)+' s): '+JSON.stringify(res.why));continue;}
  const flips=flipsOf(res.path),gaps=flips.slice(1).map((t,k)=>(t-flips[k])*STEP);
  if(process.env.FD_DEBUG)console.log("  ",name,"steps",res.steps,"peak",res.peak);
  row[name]={t:res.S.t,flips:flips.length,minGap:gaps.length?Math.min(...gaps):null,got:res.S.got,shield:res.S.shieldTouched,steps:res.steps,peak:res.peak};
  // The real game object must reach the same end, sideways and upright.
  if(name==='clear'&&clear===three)continue;
  for(const [P,lang] of [[false,'en'],[true,'zh']]){const tag=(P?'upright':'sideways')+'/'+lang;let r;
   try{r=replay(i,flips,P,lang);}catch(err){fail(id,name+' replay '+tag+' threw: '+String(err&&err.message).slice(0,160));continue;}
   const e=r.end;
   if(!e||!e.cleared)fail(id,name+' path did not clear when replayed '+tag+' through the game factory ('+(r.finish?r.finish.msg:'no finish')+')');
   else if(name==='three'&&!(e.stars[0]&&e.stars[1]&&e.stars[2]))fail(id,'3-star path replayed '+tag+' through the game factory earned '+JSON.stringify(e.stars));
   // The game reports the time rounded up to 0.1 s (the result card shows the same number).
   else if(Math.abs(e.time-Math.ceil(res.S.t*10-1e-6)/10)>1e-6)fail(id,name+' replay '+tag+' time '+e.time+' differs from the solver '+res.S.t.toFixed(2)+' rounded up to 0.1 s');
   else if(!r.finish||!r.finish.w)fail(id,name+' replay '+tag+' did not call finish(true)');}
 }
 if(process.env.FD_PATHS&&!three.fail)(globalThis.__paths||={})[id]=flipsOf(three.path);
 // airTwice levels have laser gates that need two airborne flips in one air phase: the restricted search (at most one
 // airborne flip per air phase) must find no way to clear the level, while the normal search above clears it.
 if(lv.airTwice===true||RALL){const t2=Date.now(),r=search(W,'clear',BEAM_R,true);
  if(!r.fail&&lv.airTwice!==true)row.airTwice='(not flagged) a run with at most one airborne flip per air phase clears it ('+flipsOf(r.path).length+' flips)';
  else if(!r.fail){fail(id,'airTwice: a run with at most one airborne flip per air phase clears it ('+flipsOf(r.path).length+' flips), so no gate needs two');}
  else{const gate=W.lasers.filter(l=>l.x+l.w>=r.far-60&&l.x<=r.far+80).map(l=>'x '+l.x+'-'+(l.x+l.w)+' y '+l.y0+'-'+l.y1);
   if(!gate.length)fail(id,'airTwice: the restricted search stops at x='+Math.round(r.far)+', not at a laser gate: '+JSON.stringify(r.why));
   row.airTwice='restricted search (<= 1 airborne flip per air phase, any flip gap, decision every tick, beam '+BEAM_R+') finds no clear: every path ends by x='+
    Math.round(r.far)+' at the gate '+gate.join(' + ')+' ('+JSON.stringify(r.why)+', '+((Date.now()-t2)/1000).toFixed(1)+' s); the normal search clears';}}
 row.ms=Date.now()-t1;row.ok=problems.length===before;rows.push(row);
 const f=x=>x?x.t.toFixed(1)+' s, '+x.flips+' flips'+(x.minGap!==null?', min gap '+x.minGap.toFixed(2)+' s':''):'-';
 console.log(' '+id.padEnd(5)+' cleared '+(row.clear?'yes':'NO ')+'  3-star '+(row.three?'yes':'NO ')+'  plain '+row.plain.toFixed(1)+' s, limit '+row.limit+' s, '+row.stars+' stars'+
  ' | clear run: '+f(row.clear)+' | 3-star run: '+f(row.three)+' | '+(row.ms/1000).toFixed(1)+' s'+(row.ok?'':'  << FAIL'));
 if(row.airTwice)console.log('       airTwice proof: '+row.airTwice);
}
// 5. Guided levels cannot be lost (the opening: level 1 has lv.guide, level 2 lv.safe; the first possible death is
// in level 3). Each guided level is played through the real factory by players who never tap, tap every frame, tap on a
// fixed beat, or tap at random (seeded), at 60 and 30 frames a second: every run must clear within 120 s of play.
if(!usingDemo){const guidedLv=lv=>!!lv&&!lv.daily&&(Array.isArray(lv.guide)||lv.safe===true);
 for(const k of [0,1])if(levels[k]&&!guidedLv(levels[k])&&(!ONLY||levels[k].id===ONLY))fail(levels[k].id||'#'+(k+1),'level '+(k+1)+' must be guided (lv.guide or lv.safe): the first possible death is in level 3');
 let seed=1;const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;};
 const pols=[['never',()=>false],['every frame',()=>true],['every 7',n=>n%7===0],['every 20',n=>n%20===0],['every 45',n=>n%45===0]];
 for(const p of [.02,.05,.1,.3])for(let r=0;r<5;r++)pols.push(['random '+p+' #'+(r+1),()=>rnd()<p]);
 for(let i=0;i<levels.length;i++){const lv=levels[i],id=lv&&lv.id||'#'+(i+1);if(!guidedLv(lv)||ONLY&&id!==ONLY)continue;
  let runs=0,bad=0,slowN=0,b2='';
  for(const [name,pol] of pols)for(const dt of [1/60,1/30]){const sb=sandbox(levels),prof={};sb.window.FDVIP.profile=()=>prof;sb.window.FDVIP.save=()=>{};sb.ctx.levelStart=i;sb.game.init(1);let t=0,n=0;runs++;
   while(sb.ctx.running&&t<120){if(pol(n))sb.game.down();sb.game.tick(dt);t+=dt;n++;}
   const e=sb.events.find(x=>x[0]==='level-end');
   if(!e||!e[1].cleared){bad++;fail(id,'guided level lost or stuck: a player tapping '+name+' at '+Math.round(1/dt)+' fps '+(e?'ended it ('+(sb.finishes[0]?sb.finishes[0].msg:'no finish')+')':'had not cleared after 120 s'));}
   // A rewound run's taps no longer replay from the start, so it must not set the ghost (the run has a profile to save
   // one in). Pace: a never-tap run is now held at each guide point and auto flipped (no crash, no rewind); it must say
   // helped:true (its auto flips are steps in its tap list, so its ghost replays) and on a rule level earn star 1 only.
   else if(e[1].rewound&&e[1].ghostNew){bad++;fail(id,'a rewound guided run ('+name+') set the best-run ghost');}
   else if(name==='never'&&!e[1].rewound&&e[1].helped!==true){bad++;fail(id,'a never-tap guided run was neither rewound nor auto flipped (helped)');}
   else if(name==='never'&&!e[1].rewound&&lv.rule&&!lv.daily&&(e[1].stars||[])[1]){bad++;fail(id,'an auto-flipped never-tap run earned more than star 1');}
   // Rule B2 (fd-8 levels): the time limit and the 1.5 s crash cost only withhold the TIME star; a slow or crashed run
   // still clears with star 1.
   else if(lv.rule&&!(e[1].stars&&e[1].stars[0]===1)){bad++;fail(id,'B2: a cleared run tapping '+name+' did not earn star 1 ('+JSON.stringify(e[1].stars)+')');}
   else if(lv.rule&&(e[1].time>lv.timeLimit||(e[1].crashes||[]).length))slowN++;}
  if(lv.rule)b2=', B2: '+slowN+' of them over '+lv.timeLimit+' s or crashed, all cleared with star 1';
  console.log(' '+id.padEnd(5)+' guided: '+(runs-bad)+'/'+runs+' never-tap, mashing, fixed-beat and random-tap runs clear'+b2+(bad?'  << FAIL':''));}}
// The human timing rule (the solver proves a path exists; this proves a player who presses each tap a little off
// and re-plans can still clear). Only the rule runs here; the seeded player sweep is in the timing script itself.
if(!args.includes('--no-timing')&&!usingDemo){const {timingCheck}=await import('./check-flip-dash-level-timing.mjs');
 const res=await timingCheck(levels,{levelsFile,upgradeFile,only:ONLY,sweep:false,bot:false,log:s=>console.log(' timing'+s.replace(/^ ?/,' '))});
 for(const p of res.problems)problems.push('timing '+p);}
// FD_PATHS=file writes the found 3-star flip ticks per level (for browser playtests).
if(process.env.FD_PATHS)fs.writeFileSync(process.env.FD_PATHS,JSON.stringify(globalThis.__paths||{}));
const secs=((Date.now()-T0)/1000).toFixed(1);
if(problems.length){console.error('FLIP DASH LEVELS: FAIL ('+problems.length+' problems, '+secs+' s)\n - '+problems.join('\n - '));process.exit(1);}
console.log('FLIP DASH LEVELS: PASS. '+rows.length+' levels: every one can be cleared and fully starred in one run, plain runs 30-60 s, gaps >= 84 px, first 3 s empty, flips >= '+MIN_GAP+' s apart, guided levels 1-2 cannot be lost'+(args.includes('--no-timing')?'':', and a re-planning player still clears each with every tap +-3 ticks (L01-L05) / +-2 ticks (L06-L15) off')+(levels.some(l=>l&&l.airTwice===true)?', airTwice gates need two airborne flips':'')+' ('+secs+' s).');
