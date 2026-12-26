/* VIP Pawsibly human pace (evidence/plan/SPEC-human-pace.md v2, jxianhua: "整体放慢约三成，危险前先预警").
   Runs the shipped act.js at its shipped PACE (set PAWSIBLY_PACE=1 to see the old pace fail) in the same fake DOM as the bot.
   - P1 one scale: every speed is x PACE and every owner/dog/lamp time / PACE against the same room at pace 1; owner stops too.
   - P2 B1: the warning before suspicion (the "!" wind-up plus the grace to stop) is >= 1.2 s in every room, measured live too.
   - P3 B3: the Day 2 lamp and every owner turn are telegraphed >= 1.2 s ahead (turns: never under 1 s).
   - P4 A3/C1: word pops stay their reading time, score numbers stay short; a rule note stays until its decision; a note cut
     short comes back; the result card cannot be skipped by the tap that ended the room (A2).
   - P5 C3: a human-paced bot (600 ms reaction to any danger or prompt, reads every new coach line before it acts, empty save,
     tutorial on) clears Day 1 room 1 on the first or second try in >= 8 of 10 runs. A try fails if the cat is caught in the
     act (a strike) or is not out in 240 s.
   - P6 C5/A3: every coach-row note in zh and en stays max(6 s, its reading time) and is not cut by a routine line.
   - P7 checker F: a sitting rise, the star 3 loss and the close call come >= 1.2 s after the "!"; the creak pop shows 2.5 s unbroken. */
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const FILE=process.env.PAWSIBLY_ACT_FILE||'src/vip-games/pawsibly-innocent/act.js';
const source=fs.readFileSync(FILE,'utf8');
const SAVE='pawsibly-innocent-save-v1';
const ENV_PACE=process.env.PAWSIBLY_PACE!==undefined?Number(process.env.PAWSIBLY_PACE):undefined;
function boot({seed=null,lang='zh',pace=ENV_PACE}={}){
 const nop=()=>{},nodes=new Map(),listeners={},saved={};
 if(seed)saved[SAVE]=JSON.stringify(seed);
 const ctx=new Proxy({createLinearGradient:()=>({addColorStop:nop}),measureText:()=>({width:40})},{get(o,k){return o[k]??nop}});
 const rect={left:0,top:0,width:840,height:588};
 function element(id){const attrs={},cls=new Set();return{id,style:{setProperty:nop},cls,classList:{add:c=>cls.add(c),remove:c=>cls.delete(c),toggle:(c,on)=>{on=on===undefined?!cls.has(c):!!on;on?cls.add(c):cls.delete(c);return on},contains:c=>cls.has(c)},hidden:false,disabled:false,textContent:'',appendChild:nop,replaceChildren(...k){this.textContent=k.map(n=>n.textContent).join('')},
  setAttribute:(k,v)=>attrs[k]=String(v),getAttribute:k=>attrs[k]??null,attrs,querySelectorAll:()=>[],focus:nop,setPointerCapture:nop,
  addEventListener(type,cb){listeners[id+':'+type]=cb},getContext:()=>ctx,width:840,height:588,getBoundingClientRect:()=>rect}}
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,element(id));return nodes.get(id)},createElement:element,createTextNode:t=>({textContent:t}),querySelector:()=>null,querySelectorAll:()=>[],documentElement:element('html')};
 const window={MorrowwishI18n:{get:()=>lang},arcadeMetric:nop,innerWidth:0,innerHeight:0,addEventListener(n,h){listeners[n]=h}};
 let frames=0;const timers=[];
 const g={window,document,performance:{now:()=>1000},navigator:{language:'en-US'},Date,Math,console,URLSearchParams,location:{search:''},Event:class{constructor(t){this.type=t}},
  localStorage:{getItem:k=>saved[k]??null,setItem:(k,v)=>saved[k]=v,removeItem:k=>delete saved[k]},
  requestAnimationFrame:fn=>{if(frames++===0)fn(1250)},setInterval:()=>1,clearInterval:nop,setTimeout:(fn,ms)=>{timers.push({fn,ms});return timers.length},clearTimeout:nop};
 if(pace!==undefined)g.PAWSIBLY_PACE=pace;
 vm.runInNewContext(source,g,{timeout:2500});
 const test=window.__PAWSIBLY_TEST__;
 const ev=(x,y)=>({pointerId:1,pointerType:'touch',clientX:x,clientY:y,preventDefault:nop});
 const tap=(wx,wy)=>{const x=wx*84,y=wy*84;listeners['board:pointerdown'](ev(x,y));listeners['board:pointerup'](ev(x,y))};
 return {test,s:()=>test.getState(),tap,timers,el:id=>document.getElementById(id),coach:()=>test.coach()};
}
let failed=0;const check=(name,fn)=>{try{fn();console.log('  ok   '+name)}catch(e){failed++;console.log('  FAIL '+name+'\n       '+String(e.message).split('\n')[0])}};
const near=(a,b,eps=1e-6)=>Math.abs(a-b)<=eps*Math.max(1,Math.abs(b));
const PACE=boot().test.cfg.speed/boot({pace:1}).test.cfg.speed;
const STAGES=boot().test.stages.length;
const readT=(t,lang)=>{if(/^[\s+\-\d×x.,%]*$/.test(t))return 1.1;const h=(t.match(/[\u4e00-\u9fff]/g)||[]).length,w=(t.match(/[A-Za-z0-9']+/g)||[]).length;return Math.max(2.5,lang==='zh'&&h?1+h/6:1+w/3)};
console.log(`VIP Pawsibly human pace, PACE ${PACE.toFixed(3)}`);

check('P1 one scale: speeds x PACE, owner/dog/lamp/clock times / PACE, room by room against pace 1 (shapes unchanged)',()=>{
 assert.ok(near(PACE,ENV_PACE??.7,1e-9),'shipped PACE is 0.7: '+PACE);
 const RATE=['speed','ownerSpeed','hurry','track','turn','riseSit','riseMove','drain','vacSpeed','dogSpeed','dogRun','timeBonus'],
  DUR=['sweepPeriod','look','glanceEvery','glanceFor','lampEvery','lampOn','lampFirst','windup','rearm','doubt','dogSniff','dogCool','bumpCool','creakCool','time','tutLook'],
  SAME=['cone','range','sweep','lookSweep','catR','sitHold','need','stars','darkRange','dogNose','hum','wakeNear','preview'];
 for(let st=0;st<STAGES;st++){const a=boot({seed:{act:{tut:1,unlocked:9}}}),b=boot({seed:{act:{tut:1,unlocked:9}},pace:1});a.test.goStage(st);b.test.goStage(st);const A=a.test.cfg,B=b.test.cfg;
  for(const k of RATE)assert.ok(near(A[k],B[k]*PACE),`stage ${st} ${k}: ${A[k]} vs ${B[k]} x ${PACE}`);
  for(const k of DUR)assert.ok(near(A[k],B[k]/PACE),`stage ${st} ${k}: ${A[k]} vs ${B[k]} / ${PACE}`);
  assert.ok(A.grace>=B.grace/PACE-1e-9,`stage ${st} grace`);
  for(const k of SAME)assert.equal(JSON.stringify(A[k]),JSON.stringify(B[k]),`stage ${st} ${k} keeps its shape`);
  const oa=a.s().owner,ob=b.s().owner;if(oa.mode==='nap'||oa.mode==='dwell')assert.ok(near(oa.t,ob.t/PACE),`stage ${st} owner stop ${oa.t} vs ${ob.t}`)}
});

check('P2 B1: "!" wind-up plus the grace to stop is >= 1.2 s in every room; measured live, suspicion and the strike wait that long',()=>{
 for(let st=0;st<STAGES;st++){const g=boot({seed:{act:{tut:1,unlocked:9}}});g.test.goStage(st);const C=g.test.cfg;assert.ok(C.windup+C.grace>=1.2-1e-9,`stage ${st}: ${C.windup}+${C.grace}`)}
 let rose=0;for(const st of [0,1,3,4,6]){const g=boot({seed:{act:{tut:1,unlocked:9}}});g.test.goStage(st);const s=g.s();s.started=true;const o=s.owner,free=(x,y)=>s.grid[y]?.[x]==='.';
  let spot=null;for(let y=0;y<7&&!spot;y++)for(let x=2;x<8&&!spot;x++)if(free(x-2,y)&&free(x-1,y)&&free(x,y)&&free(x+1,y)&&free(x+2,y))spot={x,y};assert.ok(spot,`stage ${st}: a free row`);
  Object.assign(o,{x:spot.x-1.5,y:spot.y+.5,mode:'dwell',t:1e9,path:[]});o.base=o.ang=0;s.cat.x=spot.x+.5;s.cat.y=spot.y+.5;const A=spot.x+.6,B=spot.x+2.4;g.test.input.drag(B,spot.y+.5);
  let t0=null,t1=null;for(let i=0;i<60*6&&t1===null;i++){g.test.step(1/60);if(t0===null&&g.test.windupK()>0)t0=i/60;if(t0!==null&&(s.susp>0||s.strikes>0||s.events.some(e=>e.type==='inTheAct'||e.type==='closeCall')))t1=i/60;
   if(s.cat.x>B-.25)g.test.input.drag(A,spot.y+.5);if(s.cat.x<A+.25)g.test.input.drag(B,spot.y+.5)}
  console.log('       P2 stage',st,'warning',t0,t1);g.test.input.release();assert.ok(t0!==null,`stage ${st}: scenario, the owner sees the walking cat`);if(t1!==null){rose++;assert.ok(t1-t0>=1.2-1/60,`stage ${st}: the warning lasted ${(t1-t0).toFixed(2)} s`)}}
 assert.ok(rose>=3,`scenario: suspicion rose in ${rose} of 5 rooms (need 3)`)
});

check('P3 B3: the Day 2 lamp warns >= 1.2 s before it clicks on, and every owner turn is told >= 1 s ahead (>= 1.2 s typical)',()=>{
 let lampDone=false;for(let st=0;st<STAGES&&!lampDone;st++){const g=boot({seed:{act:{tut:1,unlocked:9}}});g.test.goStage(st);const s=g.s();if(s.d2!=='dark')continue;lampDone=true;s.started=true;s.cat.x=.5;s.cat.y=.5;
  for(let i=0;i<60*40;i++)g.test.step(1/60);const w=s.events.filter(e=>e.type==='lampWarn').map(e=>e.t),l=s.events.filter(e=>e.type==='lamp').map(e=>e.t);assert.ok(l.length>=2,'scenario: the lamp clicks on');
  for(const t of l){const before=w.filter(x=>x<=t).at(-1);assert.ok(before!==undefined&&t-before>=1.2-1/30,`lamp at ${t.toFixed(2)}: warned ${before===undefined?'never':(t-before).toFixed(2)+' s'} ahead`)}}
 assert.ok(lampDone,'a dark room exists');
 // A turn starts when the owner, after 0.3 s of near stillness (under 1.5 rad/s, the dwell sweep included), turns faster. Its lead
 // is how long the tell (turnSoon) had been showing without a break at that moment.
 for(const st of [0,4,7]){const g=boot({seed:{act:{tut:1,unlocked:9}}});g.test.goStage(st);const s=g.s();s.started=true;const o=s.owner;s.cat.x=9.5;s.cat.y=6.5;
  const dA=(x,y)=>Math.abs(Math.atan2(Math.sin(x-y),Math.cos(x-y))),dt=1/60,hist=[];let tellStart=null,quiet=0,prev=o.ang;
  for(let i=0;i<60*45;i++){const t=i*dt,on=g.test.turnSoon()!==null;if(on&&tellStart===null)tellStart=t;if(!on)tellStart=null;g.test.step(dt);s.susp=0;
   const w=dA(o.ang,prev)/dt;prev=o.ang;hist.push({t,ang:o.ang,w,lead:tellStart===null?0:t-tellStart,quiet,watch:o.watch});quiet=w<1.5?quiet+dt:0}
  // One turn = an unbroken run of fast frames (gaps up to 2 frames); it counts when its whole swing is over 35 degrees.
  // Skipped: a stare ending (the owner looks away from the cat it watched, back to the route; not a danger turn) and a turn in
  // the first 1.2 s (the lead is capped by the clock; the tell and route line show from the first frame). A tell that ended at
  // most 0.1 s before the swing still counts: the owner reached the stop whose facing it showed.
  const leads=[];for(let i=1;i<hist.length;i++){const h=hist[i];if(!(h.w>=1.5&&h.quiet>=.3)||h.t<1.2||hist.slice(Math.max(0,i-6),i+1).some(e=>e.watch))continue;let j=i,gap=0;while(j+1<hist.length&&gap<=2){j++;gap=hist[j].w>=1.5?0:gap+1}
   if(dA(hist[j].ang,hist[i-1].ang)>35*Math.PI/180)leads.push(Math.max(...hist.slice(Math.max(0,i-6),i+1).map(e=>e.lead)));i=j}
  console.log('       P3 stage',st,'turn leads',leads.map(x=>x.toFixed(2)).join(' '));assert.ok(leads.length>=3,`stage ${st}: scenario, the owner turns (${leads.length})`);const sorted=leads.slice().sort((x,y)=>x-y);
  assert.ok(sorted[0]>=1-1/30,`stage ${st}: shortest turn tell ${sorted[0].toFixed(2)} s`);assert.ok(sorted[Math.floor(sorted.length/2)]>=1.2-1/30,`stage ${st}: median turn tell ${sorted[Math.floor(sorted.length/2)].toFixed(2)} s`)}
});

check('P4 A3/C1/A2: pops stay their reading time, rule notes stay until their decision, a cut note comes back, the card ignores the ending tap',()=>{
 for(const lang of ['zh','en']){const g=boot({lang}),s=g.s(),X=g.test.strings[lang];s.started=true;s.played=10;
  for(const k of ['bump','creak','decoy','doorOpen','evidence','guardGot','hummed','inTheAct','lampOn','lured','phew','wake','woof','closeAgain','star3Lost','star3Susp']){if(!X[k])continue;s.pops.length=0;g.test.pop(3.5,3.5,X[k]);const p=s.pops.at(-1);assert.ok(p.life>=readT(X[k],lang)-1e-9,`${lang} ${k}: ${p.life} s for "${X[k]}"`)}
  s.pops.length=0;g.test.pop(3.5,3.5,'+150 ×2');assert.ok(s.pops.at(-1).life<=1.1,'a score number is short');
  // Review fix: a pop ages by game time at any frame rate (here 20 fps: 3 updates per draw), not only on the update after a draw.
  {const g=boot({lang,seed:{act:{tut:1,unlocked:9}}});g.test.goStage(1);const s=g.s();g.tap(s.cat.x+1,s.cat.y);g.test.step(.3);s.note=null;s.noteQ=null;s.cat.x=.5;s.cat.y=.5;
   s.pops.length=0;g.test.pop(3.5,3.5,X.phew);const life=s.pops[0].life,t0=s.time;let shown=0;while(s.pops.length&&s.time-t0<3*life){g.test.draw(s.time*1000);if(s.pops[0]?.vis)shown++;g.test.step(3/60);s.susp=0}
   assert.ok(shown>0,`${lang}: scenario, the pop is drawn (coach: ${JSON.stringify(g.coach())})`);assert.ok(Math.abs(s.time-t0-life)<.2,`${lang}: a ${life.toFixed(2)} s pop lasted ${(s.time-t0).toFixed(2)} s at 20 fps`)}}
 {const g=boot({seed:{act:{tut:1,unlocked:2}}});g.test.goStage(1);const s=g.s();g.tap(s.cat.x+1,s.cat.y);g.test.step(.3);g.tap(s.guard.x,s.guard.y);assert.equal(s.note?.k,'guardLocked','scenario');
  s.cat.x=s.guard.x-2;s.cat.y=s.guard.y;for(let i=0;i<60*12;i++){g.test.step(1/60);s.susp=0}assert.equal(s.note?.k,'guardLocked','C1: the locked-fish rule is still up after 12 s near it');assert.match(g.coach(),/主人/);
  s.cat.x=s.guard.x>5?s.guard.x-5:s.guard.x+5;s.cat.y=s.guard.y;g.tap(s.cat.x,s.cat.y);g.test.step(1/60);assert.doesNotMatch(g.coach(),new RegExp(g.test.strings.zh.guardLocked.slice(0,6)),'walking away ends it')}
 {const g=boot({seed:{act:{tut:1,unlocked:2}}});g.test.goStage(1);const s=g.s();g.tap(s.cat.x+1,s.cat.y);g.test.step(.2);assert.equal(s.note?.k,'intro_noise','scenario: the room rule');
  g.tap(s.guard.x,s.guard.y);assert.equal(s.note?.k,'guardLocked','a tap is answered at once');assert.equal(s.noteQ?.k,'intro_noise','the cut rule waits in line');
  s.cat.x=s.guard.x>5?s.guard.x-5:s.guard.x+5;g.tap(s.cat.x,s.cat.y);for(let i=0;i<60*8&&s.note?.k!=='intro_noise';i++)g.test.step(1/60);assert.equal(s.note?.k,'intro_noise','and comes back')}
 {const g=boot({seed:{act:{tut:1,unlocked:2}}});const s=g.s();s.started=true;s.got=3;for(const f of s.fish)f.taken=true;const o=s.owner;Object.assign(o,{x:.5,y:.5,mode:'dwell',t:1e9});o.base=o.ang=Math.PI;
  s.cat.x=s.door.x+.5;s.cat.y=s.door.y+.5;g.tap(s.door.x+.5,s.door.y+.5);for(let i=0;i<120&&!s.done;i++)g.test.step(1/60);assert.ok(s.done,'scenario: out the flap');
  for(const id of ['nextResult','retryResult'])assert.equal(g.el(id).disabled,true,id+' ignores presses at first');assert.ok(g.timers.some(t=>t.ms===600),'and wakes after 0.6 s')}
});

// P5: the human bot. React = 600 ms after the danger (wind-up "!", a pending sighting, a turn tell while moving, a held risky walk) or a new
// prompt shows; it reads each new coach line (A3 time) before its next move.
function humanTry(g,rand){const s=()=>g.s(),R=.6,dt=1/60;let t=0,act=null,busy=0,lastCoach='',frozen=false,goal=null,freezes=0;
 const danger=()=>g.test.windupK()>0||s().pending!==null||g.test.turnSoon()!==null&&!g.test.innocent();
 for(let i=0;i<60*240&&!s().done;i++){g.test.step(dt);t+=dt;const c=g.coach();if(c&&c!==lastCoach){busy=Math.max(busy,t+readT(c.split('\n')[0],'zh'));lastCoach=c}
  const tu=g.test.tutorial();
  if(tu&&!tu.done){if(act===null)act=t+R;if(t<act)continue;act=null;if(tu.step==='freeze'&&tu.wait){const k=s().cat;g.tap(k.x,k.y)}else if(!(tu.step==='freeze'&&tu.turned))g.tap(tu.target.x+.5,tu.target.y+.5);continue}
  if(danger()&&!frozen){if(act===null)act=t+R;if(t>=act){const k=s().cat;if(!g.test.innocent())g.tap(k.x,k.y);frozen=true;freezes++;act=null}continue}
  if(frozen){if(danger()||g.test.windupK()>0){act=null;continue}if(act===null)act=t+R;if(t<act)continue;frozen=false;act=null;goal=null}
  if(g.test.hold()){if(act===null)act=t+R;if(t<act||g.test.turnSoon()!==null)continue;act=null;if(goal)g.tap(goal.x,goal.y);continue}
  if(t<busy||g.test.walk())continue;if(act===null)act=t+R*(1+rand());if(t<act)continue;act=null;
  const st=s(),fish=st.fish.filter(f=>!f.taken);if(st.got<g.test.cfg.need&&fish.length){const f=fish.slice().sort((p,q)=>Math.hypot(p.x-st.cat.x,p.y-st.cat.y)-Math.hypot(q.x-st.cat.x,q.y-st.cat.y))[0];goal={x:f.x,y:f.y}}else goal={x:st.door.x+.5,y:st.door.y+.5};g.tap(goal.x,goal.y)}
 const st=s();return {out:st.result?.kind==='escape',strikes:st.strikes,freezes,t:+t.toFixed(1)}}
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5>>>0;let x=a;x=Math.imul(x^x>>>15,x|1);x^=x+Math.imul(x^x>>>7,x|61);return((x^x>>>14)>>>0)/4294967296}}
check('P6 C5/A3/C1: every coach-row note, zh and en, stays at least max(6 s, its reading time) and is not replaced by a routine line',()=>{
 const keys=['boxSee','c_door','guardLocked','guardSee','hatchSee','hint_creak','hint_vacuum','lureHint','turnSee','intro_noise','intro_caught','intro_vacuum','intro_evidence'];
 for(const lang of ['zh','en'])for(const k of keys){const X=boot({lang}).test.strings[lang];assert.ok(X[k],`${lang} ${k}: string exists`);
  const g=boot({lang,seed:{act:{tut:1,unlocked:9}}});g.test.goStage(0);const s=g.s();s.started=true;s.cat.x=.5;s.cat.y=.5;g.test.note(k);const t0=s.time,need=Math.max(6,readT(X[k],lang));
  while(s.time-t0<need-.05){g.test.step(1/60);s.susp=0;assert.equal(s.note?.k,k,`${lang} ${k}: replaced by ${s.note?.k} after ${(s.time-t0).toFixed(2)} s`);assert.ok(g.test.noteLive(),`${lang} ${k}: hidden after ${(s.time-t0).toFixed(2)} s (needs ${need.toFixed(2)})`)}}
 // C1: the "you can get caught, stop when seen" rule stays until the first sighting, then goes.
 {const g=boot({seed:{act:{tut:1,unlocked:9}}});g.test.goStage(0);const s=g.s();s.started=true;s.cat.x=.5;s.cat.y=.5;g.test.note('intro_caught');
  // Up = shown and live, or cut by a one-time tip and waiting in line to come back.
  const up=()=>s.note?.k==='intro_caught'&&g.test.noteLive()||s.noteQ?.k==='intro_caught';
  for(let i=0;i<60*15;i++){g.test.step(1/60);s.susp=0;s.sightings=0}assert.ok(up(),'C1: intro_caught is still up after 15 s unseen');
  s.sightings=1;for(let i=0;i<60*8;i++){g.test.step(1/60);s.susp=0}assert.ok(!up(),'C1: intro_caught goes after the first sighting')}
});
// Checker F (PA 01:36Z): every penalty comes >= 1.2 s after its "!" shows, for every cat state; a word pop is never cut.
function rowScene(st){const g=boot({seed:{act:{tut:1,unlocked:9}}});g.test.goStage(st);const s=g.s();s.started=true;const o=s.owner,free=(x,y)=>s.grid[y]?.[x]==='.';
 let spot=null;for(let y=0;y<7&&!spot;y++)for(let x=2;x<8&&!spot;x++)if(free(x-2,y)&&free(x-1,y)&&free(x,y)&&free(x+1,y)&&free(x+2,y))spot={x,y};assert.ok(spot,`stage ${st}: a free row`);
 Object.assign(o,{x:spot.x-1.5,y:spot.y+.5,mode:'dwell',t:1e9,path:[]});o.base=o.ang=0;return {g,s,spot}}
check('P7 checker F: a sitting cat\'s suspicion, the star 3 loss and the strike all come >= 1.2 s after the "!"; the creak pop stays 2.5 s and no later pop cuts it',()=>{
 // 1. Sitting in view: suspicion waits 1.2 s after the "!" (rooms with a sitting rise: 4 on; 6 is the checker's room).
 let rose=0;for(const st of [3,4,5,6,7]){const {g,s,spot}=rowScene(st);s.cat.x=spot.x+.5;s.cat.y=spot.y+.5;let t0=null,t1=null;
  for(let i=0;i<60*6&&t1===null;i++){g.test.step(1/60);if(t0===null&&g.test.windupK()>0)t0=s.time-1/60;if(t0!==null&&s.susp>0)t1=s.time}
  assert.ok(t0!==null,`stage ${st}: scenario, the owner sees the sitting cat`);if(t1!==null){rose++;assert.ok(t1-t0>=1.2-1/60,`stage ${st}: a sitting cat's suspicion rose ${(t1-t0).toFixed(2)} s after the "!"`)}}
 assert.ok(rose>=3,`scenario: a sitting rise in ${rose} of 5 rooms`);
 // 2. Rooms 1-3 (no fail): still moving when seen loses star 3, but not before 1.2 s after the "!" (checker: 0.85 s, room 2).
 for(const st of [0,1,2]){const {g,s,spot}=rowScene(st);s.cat.x=spot.x+.5;s.cat.y=spot.y+.5;const A=spot.x+.6,B=spot.x+2.4;g.test.input.drag(B,spot.y+.5);let t0=null,t1=null,strike=null;
  for(let i=0;i<60*6&&(t1===null||strike===null);i++){g.test.step(1/60);if(t0===null&&g.test.windupK()>0)t0=s.time-1/60;if(t1===null&&s.star3Lost)t1=s.time;if(strike===null&&s.closeCalls>0)strike=s.time;
   if(s.cat.x>B-.25)g.test.input.drag(A,spot.y+.5);if(s.cat.x<A+.25)g.test.input.drag(B,spot.y+.5)}
  g.test.input.release();assert.ok(t0!==null&&t1!==null,`stage ${st}: scenario, star 3 is lost for moving`);assert.ok(t1-t0>=1.2-1/60,`stage ${st}: star 3 lost ${(t1-t0).toFixed(2)} s after the "!"`);
  assert.ok(strike!==null&&strike-t0>=1.2-1/60,`stage ${st}: the close call came ${strike===null?'never':(strike-t0).toFixed(2)+' s'} after the "!"`)}
 // 3. Day 1 room 4: the creak pop shows 2.5 s without a break at 390 zh; a word pop and a warning pop added at 0.5 s wait behind it.
 for(const lang of ['zh','en']){const X=boot({lang}).test.strings[lang],g=boot({lang,seed:{act:{tut:1,unlocked:9}}});g.test.goStage(3);const s=g.s();const k=s.creaks[0];
  g.tap(s.cat.x+1,s.cat.y);g.test.step(.2);g.tap(k.x+.5,k.y+.5);let on=null,off=null,added=false;
  for(let i=0;i<60*10&&off===null;i++){g.test.draw(s.time*1000);const p=s.pops[0],vis=!!(p&&p.text===X.creak&&p.vis);if(vis&&on===null)on=s.time;if(on!==null&&!vis)off=s.time;
   if(on!==null&&!added&&s.time-on>=.5){added=true;g.test.pop(s.cat.x,s.cat.y,X.phew);g.test.pop(s.cat.x,s.cat.y,X.closeAgain,'#ae3e60')}g.test.step(1/60);s.susp=0}
  assert.ok(on!==null,`${lang}: scenario, the creak pop shows`);assert.ok(added,`${lang}: scenario, later pops were added`);
  assert.ok(off-on>=2.5-1/30,`${lang}: the creak pop "${X.creak}" showed ${(off-on).toFixed(2)} s without a break`)}
});
const humanRuns=[];
check('P5 C3: a human-paced bot (600 ms reaction, reads every line) clears Day 1 room 1 on the first or second try in >= 8 of 10 runs',()=>{
 for(let k=1;k<=10;k++){const r=rng(k*977),g=boot();const tries=[];for(let n=0;n<2;n++){const x=humanTry(g,r);tries.push(x);if(x.out&&x.strikes===0)break;g.test.reset()}humanRuns.push(tries)}
 const ok=humanRuns.filter(tr=>tr.some(x=>x.out&&x.strikes===0)).length;console.log('       human bot runs: '+JSON.stringify(humanRuns));
 assert.ok(ok>=8,`cleared on try 1 or 2 in ${ok} of 10`);
 assert.ok(humanRuns.every(tr=>tr.some(x=>x.freezes>0)),'scenario: every run meets a danger it has to freeze for')});

console.log(failed?`${failed} Pawsibly pace checks failed`:'All Pawsibly pace checks passed');
// Exit only on a failure: check-source.mjs imports this file and runs more checks after it.
if(failed)process.exit(1);
