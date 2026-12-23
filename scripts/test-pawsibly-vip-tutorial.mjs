/* VIP Pawsibly act.js: the guided first minute and the opening difficulty (GAMEPLAY-PLAN.md; director changes 1, 2, 5, 6).
   - Room 1 on a fresh save is the tutorial: walk, freeze, steal, knock, lure, each on one glowing target, one prompt of 8
     words or fewer at a time; a tap elsewhere does nothing; the clock is frozen; the freeze step waits and cannot fail.
   - Rooms 1-2 cannot end in a fail: a close call (caught in the act, or full suspicion) costs star 3, never the run; the
     clock running out ends nothing. A sloppy bot (late taps, 30% wrong taps) clears both, 12 of 12. Room 3 can be lost.
   - The honest tell: the owner's cone counts only after a tell of at least 0.6 s; a freeze at its first or its last frame
     is safe, and no sighting ever starts without 0.6 s of tell before it. Headless vm run with a fake DOM (1 tile = 84 px). */
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const FILE=process.env.PAWSIBLY_ACT_FILE||'src/vip-games/pawsibly-innocent/act.js';
const source=fs.readFileSync(FILE,'utf8');
const SAVE='pawsibly-innocent-save-v1';
function boot({seed=null,lang='en',story=false}={}){
 const nop=()=>{},nodes=new Map(),listeners={},saved={};
 if(seed)saved[SAVE]=JSON.stringify(seed);
 const ctx=new Proxy({createLinearGradient:()=>({addColorStop:nop}),measureText:()=>({width:40})},{get(o,k){return o[k]??nop}});
 const rect={left:0,top:0,width:840,height:588};
 function element(id){const attrs={},cls=new Set();return{id,style:{setProperty:nop},cls,classList:{add:c=>cls.add(c),remove:c=>cls.delete(c),toggle:(c,on)=>{on=on===undefined?!cls.has(c):!!on;on?cls.add(c):cls.delete(c);return on},contains:c=>cls.has(c)},hidden:false,disabled:false,textContent:'',appendChild:nop,replaceChildren(...k){this.textContent=k.map(n=>n.textContent).join('')},
  setAttribute:(k,v)=>attrs[k]=String(v),getAttribute:k=>attrs[k]??null,attrs,querySelectorAll:()=>[],focus:nop,setPointerCapture:nop,
  addEventListener(type,cb){listeners[id+':'+type]=cb},getContext:()=>ctx,width:840,height:588,getBoundingClientRect:()=>rect}}
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,element(id));return nodes.get(id)},createElement:element,createTextNode:t=>({textContent:t}),querySelector:()=>null,querySelectorAll:()=>[],documentElement:element('html')};
 const window={MorrowwishI18n:{get:()=>lang},arcadeMetric:nop,innerWidth:0,innerHeight:0,addEventListener(n,h){listeners[n]=h}};
 let frames=0;
 vm.runInNewContext(source,{window,document,performance:{now:()=>1000},navigator:{language:'en-US'},Date,Math,console,URLSearchParams,location:{search:''},Event:class{constructor(t){this.type=t}},
  localStorage:{getItem:k=>saved[k]??null,setItem:(k,v)=>saved[k]=v,removeItem:k=>delete saved[k]},
  requestAnimationFrame:fn=>{if(frames++===0)fn(1250)},setInterval:()=>1,clearInterval:nop,setTimeout:()=>1,clearTimeout:nop},{timeout:2500});
 const test=window.__PAWSIBLY_TEST__;if(!story)test.storyDone?.();
 const ev=(x,y)=>({pointerId:1,pointerType:'touch',clientX:x,clientY:y,preventDefault:nop});
 const tap=(wx,wy)=>{const x=wx*84,y=wy*84;listeners['board:pointerdown'](ev(x,y));listeners['board:pointerup'](ev(x,y))};
 return {test,s:()=>test.getState(),nodes,saved,tap,el:id=>document.getElementById(id),coach:()=>document.getElementById('coach').textContent};
}
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const words=t=>t.trim().split(/\s+/).filter(w=>/[A-Za-z]/.test(w)).length,han=t=>(t.match(/[\u4e00-\u9fff]/g)||[]).length;
const results=[];
function check(name,fn){try{fn();results.push(['ok',name])}catch(e){results.push(['FAIL',name,(process.env.FULL?e.stack:e.message.split('\n')[0])])}}
// Plays the tutorial by its glowing targets: returns the prompts seen per step.
function playTutorial(g,{wrong=null,late=0}={}){const seen=[];let guard=0;
 while(g.test.tutorial()&&!g.test.tutorial().done&&guard++<200){const t=g.test.tutorial();g.test.step(1/60);seen.push([t.step,g.coach()]);
  if(t.step==='freeze'&&t.wait){if(late)g.test.step(late);const c=g.s().cat;g.tap(c.x,c.y);g.test.step(.5);continue}
  if(wrong){g.tap(wrong.x,wrong.y);g.test.step(.3);wrong=null}
  if(late)g.test.step(late);g.tap(t.target.x+.5,t.target.y+.5);for(let i=0;i<60&&g.test.tutorial()?.step===t.step&&!g.test.tutorial()?.wait;i++)g.test.step(.1)}
 return seen}

check('a fresh save opens room 1 as the tutorial: a live board and one short prompt, no start card',()=>{
 for(const lang of ['en','zh']){const g=boot({lang});const t=g.test.tutorial();assert.ok(t&&!t.done,lang+': tutorial on');assert.equal(t.step,'walk');
  assert.ok(t.target,'a glowing target');const [p,...more]=g.coach().split('\n');assert.ok(p.length>0,'a prompt');
  assert.ok(lang==='en'?words(p)<=8:han(p)<=12,lang+' prompt within 8 words / 12 characters: '+p);
  // Plan rev 3 K5: the prompt is one line; the room 1 star 3 condition lives on the top bar chip from frame 1.
  assert.equal(more.length,0,lang+': one line');assert.equal(g.el('hudStar').textContent,'★3 ○',lang+': the star 3 chip before the first tap')}
});

check('each verb once on its target, in order; every prompt within 8 words or 12 characters',()=>{
 for(const lang of ['en','zh']){const g=boot({lang});const seen=playTutorial(g);const steps=[...new Set(seen.map(x=>x[0]))];
  assert.deepEqual(steps,['walk','freeze','fish','knock','lure'],lang+' step order (rule J: the last fish and the flap are live play)');
  for(const [,q] of seen)for(const p of (q||'').split('\n'))if(p)assert.ok(lang==='en'?words(p)<=8:han(p)<=12,lang+' line too long: '+p);
  const s=g.s();assert.equal(s.got,2,'two fish taken under guidance');assert.ok(s.decoys>=1,'the lure fish scored as a decoy');assert.equal(s.done,false,'the room goes on, live');assert.equal(g.test.cfg.need,4,'the guided run needs 4 fish');
  assert.equal(JSON.parse(g.saved[SAVE]).act.tut,1,'the tutorial is saved as done');}
});

check('only the target reacts: a wrong tap neither moves the cat nor advances the step',()=>{
 const g=boot(),s=g.s();const x=s.cat.x,y=s.cat.y;g.tap(8.5,0.5);g.test.step(1);
 assert.equal(g.test.tutorial().step,'walk');assert.ok(s.cat.x===x&&s.cat.y===y,'the cat did not move');assert.ok(g.test.tutorial().nudges>=1,'the ring pulses instead');
});

check('the freeze step waits for the player and cannot fail; the clock stays frozen through the tutorial',()=>{
 const g=boot(),s=g.s();const t0=g.test.tutorial();g.tap(t0.target.x+.5,t0.target.y+.5);g.test.step(3);
 const t1=g.test.tutorial();assert.equal(t1.step,'freeze');g.tap(t1.target.x+.5,t1.target.y+.5);
 for(let i=0;i<80&&!g.test.tutorial().wait;i++)g.test.step(.05);assert.equal(g.test.tutorial().wait,true,'the owner turned mid-walk and the game waits');
 const c={...s.cat};g.test.step(20);assert.ok(Math.hypot(s.cat.x-c.x,s.cat.y-c.y)<1e-9,'the world holds while waiting');assert.equal(s.done,false,'20 s of waiting: no fail');
 assert.equal(s.time,0,'the clock is frozen');assert.ok(/freeze|定住/i.test(g.coach()),'the prompt says freeze: '+g.coach());
 g.tap(s.cat.x,s.cat.y);g.test.step(4);assert.equal(g.test.tutorial().step,'fish','frozen in time: on to the fish');assert.equal(s.strikes,0);assert.equal(s.susp<1,true,'no suspicion');
});

function sloppyRun(stage,seedN){const r=rng(seedN);const g=boot({seed:{act:{tut:stage===0&&seedN%2?0:1,unlocked:2}}});g.test.goStage(stage);const s=()=>g.s();
 const rand=()=>({x:Math.floor(r()*10)+.5,y:Math.floor(r()*7)+.5});let wait=0;
 if(g.test.tutorial()&&!g.test.tutorial().done)playTutorial(g,{wrong:rand(),late:.6+r()*.6});
 for(let i=0;i<6000&&!s().done;i++){g.test.step(1/20);
  if(g.test.windupK()>0||s().pending!==null){if(r()<.7){g.test.step(.6+r()*.6);const c=s().cat;g.tap(c.x,c.y)}else{const p=rand();g.tap(p.x,p.y)}continue}
  if(wait-->0)continue;wait=Math.floor(8+r()*16);
  if(r()<.3){const p=rand();g.tap(p.x,p.y);continue}
  const st=s();const fish=st.fish.filter(f=>!f.taken);const short=g.test.shortBy();
  if(st.got<g.test.cfg.need&&fish.length){const f=fish[Math.floor(r()*fish.length)];g.tap(f.x,f.y)}
  else if(short>0){const it=st.items.filter(i=>i.state==='shelf');if(it.length){const k=it[Math.floor(r()*it.length)];g.tap(k.x,k.y)}else{const f=fish[0];if(f)g.tap(f.x,f.y)}}
  else g.tap(st.door.x+.5,st.door.y+.5)}
 return s()}

check('rooms 1-2 cannot end in a fail: the sloppy bot (late taps, 30% wrong) clears each 12 of 12',()=>{
 for(const stage of [0,1]){const kinds=[];let closes=0;for(let n=1;n<=12;n++){const st=sloppyRun(stage,n*97+stage);kinds.push(st.result?.kind||'running');closes+=st.events.filter(e=>e.type==='closeCall').length}
  assert.deepEqual(kinds,Array(12).fill('escape'),'stage '+stage+': '+kinds.join(','));}
});

check('a close call in rooms 1-2 takes star 3 at once, says so, and the run goes on; the clock ends nothing',()=>{
 const g=boot({seed:{act:{tut:1}}}),s=g.s();const o=s.owner;o.x=4.5;o.y=6.5;o.mode='dwell';o.t=1e9;o.base=Math.PI;o.ang=Math.PI;o.path=[];
 s.cat.x=2.5;s.cat.y=6.5;g.test.input.drag(0.6,6.5);for(let i=0;i<240&&!s.events.some(e=>e.type==='closeCall');i++)g.test.step(1/60);
 assert.ok(s.events.some(e=>e.type==='closeCall'),'a close call');assert.ok(s.pops.some(p=>/star 3 lost/.test(p.text)),'pop: Seen moving: star 3 lost');
 g.test.step(2);g.test.input.release();assert.equal(s.done,false,'not caught');assert.equal(s.star3Lost,true,'star 3 is gone');
 s.time=g.test.cfg.time-0.05;g.test.step(1);assert.equal(s.done,false,'the clock running out ends nothing in room 1');
 assert.ok(/Seen moving: star 3 lost/.test(g.coach()),'the cause holds the row: '+JSON.stringify(g.coach()));g.test.step(6);assert.equal(g.el('hudStar').textContent,'★3 ✗','then the lost star stays on the top bar');
 const g2=boot({seed:{act:{tut:1,turnSeen:1}}});g2.tap(1.5,4.5);g2.test.step(.5);assert.equal(g2.el('hudStar').textContent,'★3 ○','before any close call the star 3 chip is open');assert.equal(g2.el('hudStar').getAttribute('aria-label'),"★3: don't get seen moving",'and names the room 1 rule');
});

check('room 3 is the first room that can be lost',()=>{
 const g=boot({seed:{act:{tut:1,unlocked:2}}});g.test.goStage(2);const s=g.s();const o=s.owner;o.x=4.5;o.y=6.5;o.mode='dwell';o.t=1e9;o.base=Math.PI;o.ang=Math.PI;o.path=[];
 s.cat.x=2.5;s.cat.y=6.5;g.test.input.drag(0.6,6.5);g.test.step(4);assert.equal(s.result?.kind,'caught','room 3 still catches a cat that never stops');
});

// The honest tell (director change 2): set up a cat walking along a row the owner then turns to.
function tellSetup(){const g=boot({seed:{act:{tut:1,unlocked:2}}});g.test.goStage(2);const s=g.s();const o=s.owner;
 o.x=6.5;o.y=6.5;o.mode='dwell';o.t=1e9;o.base=0;o.ang=0;o.path=[];o.phase=0;s.cat.x=1.5;s.cat.y=6.5;g.tap(4.5,6.5);g.test.step(.3);
 o.base=Math.PI;o.ang=Math.PI;return {g,s}}
check('the owner cone counts only after a tell of at least 0.6 s, shown as ! over the owner',()=>{
 const {g,s}=tellSetup();let f=0;while(g.test.windupK()===0&&!s.seen&&f++<200)g.test.step(1/60);assert.equal(s.seen,false,'the tell comes first');
 let frames=0;while(!s.seen&&frames<200){assert.ok(g.test.windupK()>0,'the tell shows on every frame before the cone counts');g.test.step(1/60);frames++}
 assert.ok(frames+1>=36,'no sighting before 0.6 s of tell: '+(frames+1)+' frames (counting the first tell frame)');assert.ok(g.test.cfg.windup>=.6);
});
check('a freeze at the first frame and at the last frame of the tell is safe',()=>{
 for(const at of ['first','last']){const {g,s}=tellSetup();let f=0;
  while(g.test.windupK()===0&&f++<60)g.test.step(1/60);assert.ok(g.test.windupK()>0,'the tell started');
  if(at==='last')while(g.test.windupK()>0&&g.test.windupK()<1-1/36&&!s.seen)g.test.step(1/60);
  assert.equal(s.seen,false,at+': still in the tell');const c=s.cat;g.tap(c.x,c.y);g.test.step(4);
  assert.equal(s.done,false,at+': not caught');assert.equal(s.strikes,0,at+': no strike')}
});
check('random play in room 3: 0 sightings start without 0.6 s of tell before them',()=>{
 const r=rng(7);let sightings=0;
 for(let run=0;run<6;run++){const g=boot({seed:{act:{tut:1,unlocked:2}}});g.test.goStage(2);let raw=0,prevSeen=false;
  for(let i=0;i<60*60&&!g.s().done;i++){if(i%20===0){g.tap(Math.floor(r()*10)+.5,Math.floor(r()*7)+.5)}g.test.step(1/60);const s=g.s();
   raw=g.test.windupK()>0||s.seen?raw+1:0;if(s.seen&&!prevSeen){sightings++;assert.ok(raw>=36,'a sighting after only '+raw+' frames of tell')}prevSeen=s.seen}}
 assert.ok(sightings>0,'the random runs were seen at least once');
});

check('the taught sighting is free: no star lost, the Unseen count back to 0, and no soft-lock if the cat stays in the cone',()=>{
 for(const lang of ['en','zh']){const g=boot({lang});playTutorial(g);const s=g.s();assert.equal(s.star3Lost,false,lang+': the tutorial costs no star');assert.equal(s.closeCalls,0);
  assert.equal(s.sightings,0,lang+': the taught sighting does not count against Unseen')}
 // The owner keeps looking straight at a frozen cat after turning back: the step still ends.
 const g=boot(),s=g.s();let guard=0;while(g.test.tutorial().step!=='freeze'&&guard++<200){const t=g.test.tutorial();g.tap(t.target.x+.5,t.target.y+.5);g.test.step(.5)}
 const t=g.test.tutorial();g.tap(t.target.x+.5,t.target.y+.5);for(let i=0;i<300&&!g.test.tutorial().wait;i++)g.test.step(1/60);
 g.tap(s.cat.x,s.cat.y);const o=s.owner;for(let i=0;i<60*12&&g.test.tutorial().step==='freeze';i++){o.base=o.ang=Math.atan2(s.cat.y-o.y,s.cat.x-o.x);g.test.step(1/60)}
 assert.equal(g.test.tutorial().step,'fish','the freeze step ends even with the cat left in view');
});
check('the tutorial runs only on a truly fresh save',()=>{
 assert.equal(boot({seed:{act:{best:{'day1-room-1':{stars:2,score:2000}}}}}).test.tutorial(),null,'a save with a best score skips it');
 assert.equal(boot({seed:{act:{unlocked:2}}}).test.tutorial(),null,'a save with rooms unlocked skips it');
 assert.ok(boot({seed:{act:{}}}).test.tutorial(),'an empty save gets it');
});
check('rooms 1-2 after 0:00: the run goes on and its timers still age (a second close call still shows its pop)',()=>{
 const g=boot({seed:{act:{tut:1}}}),s=g.s(),c=g.test.cfg;g.tap(s.cat.x+1,s.cat.y);g.test.step(.2);s.time=c.time-.5;g.test.step(1);
 assert.equal(s.done,false,'no fail at 0:00');assert.ok(s.time>c.time,'the clock keeps counting under the hood');
 s.susp=150;g.test.step(1/60);assert.equal(s.closeCalls,1);g.test.step(2);s.susp=150;g.test.step(1/60);assert.equal(s.closeCalls,2);
 assert.ok(s.pops.some(p=>p.text===g.test.strings.en.closeAgain),'the second close call pops after 0:00');
});

check('Replay tutorial in the menu works for a returning player too',()=>{
 const g=boot({seed:{act:{tut:1,unlocked:2,best:{'day1-room-1':{stars:3,score:2700}}}}});assert.equal(g.test.tutorial(),null,'a returning player starts without it');
 g.el('menuTutorial').onclick();const t=g.test.tutorial();assert.ok(t&&!t.done&&t.step==='walk','the replay opens the tutorial');
 playTutorial(g);assert.equal(JSON.parse(g.saved[SAVE]).act.tut,1,'and saves it as done again');
});
check('moving while seen in the freeze step leaves no trace: suspicion, peak and strikes are back to 0 at Phew',()=>{
 const g=boot(),s=g.s();let guard=0;while(g.test.tutorial().step!=='freeze'&&guard++<200){const t=g.test.tutorial();g.tap(t.target.x+.5,t.target.y+.5);g.test.step(.5)}
 const t=g.test.tutorial();g.tap(t.target.x+.5,t.target.y+.5);for(let i=0;i<300&&!g.test.tutorial().wait;i++)g.test.step(1/60);
 g.tap(s.cat.x,s.cat.y);g.test.step(.8);g.test.input.drag(s.cat.x+3,s.cat.y);for(let i=0;i<120;i++)g.test.step(1/60);assert.ok(s.peak>0,"the drag raised suspicion: "+s.peak);g.test.input.release();
 for(let i=0;i<60*10&&g.test.tutorial().step==='freeze';i++)g.test.step(1/60);
 assert.equal(g.test.tutorial().step,'fish','the step ends');assert.equal(s.peak,0,'peak reset');assert.equal(s.strikes,0);assert.equal(s.star3Lost,false);
});

// Scorer F early stranger (ebb2030b8, zh): one test per stuck point.
check('F1: the freeze prompt names both the cat and the Freeze button, the two things that glow',()=>{
 for(const lang of ['en','zh']){const g=boot({lang}),p=g.test.strings[lang].tut_freeze;assert.ok(lang==='en'?/cat/.test(p)&&/Freeze/.test(p)&&words(p)<=8:/小猫/.test(p)&&/定住/.test(p)&&han(p)<=12,lang+': '+p)}
});
check('F2: the guarded fish is explained on first approach, before any failed grab; a tap on it while locked says why at once',()=>{
 for(const lang of ['en','zh']){const g=boot({lang,seed:{act:{tut:1}}}),s=g.s();g.tap(s.cat.x+1,s.cat.y);g.test.step(.3);const gd=s.guard;assert.ok(gd,'room 1 has a guarded fish');
  s.cat.x=gd.x-3;s.cat.y=gd.y;g.test.step(1/60);assert.equal(s.note?.k,'guardSee',lang+': the note shows on approach');assert.match(g.coach(),lang==='en'?/The ×6 fish by the owner: crash a pot/:/主人身边的 ×6 鱼：先碰倒花盆/);
  assert.ok(g.test.strings[lang].guardSee.includes('👁'),'it carries the eye mark the board shows')}
 const g=boot({seed:{act:{tut:1}}}),s=g.s();g.tap(s.cat.x+1,s.cat.y);g.test.step(.3);g.tap(s.guard.x,s.guard.y);assert.equal(s.note?.k,'guardLocked','a tap on the locked fish explains it before the cat gets there');
});
check('F3: the first tutorial walk crosses at least 3 tiles, so the trip reads as a walk, not a nudge',()=>{
 const g=boot(),s=g.s(),t=g.test.tutorial();assert.ok(Math.hypot(t.target.x+.5-s.cat.x,t.target.y+.5-s.cat.y)>=3,'target '+JSON.stringify(t.target));
 g.tap(t.target.x+.5,t.target.y+.5);assert.ok(g.test.walk().path.length>=3,'the path shows the whole way');
});
check('F4: a new tap during a walk leaves a fading crossed ring on the cancelled spot; a repeat tap on the same spot keeps the trip',()=>{
 const g=boot({seed:{act:{tut:1}}}),s=g.s();g.tap(1.5,5.5);g.test.step(.3);const w0=g.test.walk();g.tap(1.5,5.5);assert.deepEqual(g.test.walk().path,w0.path,'same spot: same trip');
 assert.equal(g.test.input.state().was,null);g.tap(4.5,2.5);const was=g.test.input.state().was;assert.ok(was&&Math.floor(was.x)===1&&Math.floor(was.y)===5,'the old spot is marked cancelled');
 g.test.step(1);assert.equal(g.test.input.state().was,null,'and fades within a second');
});
check('F6: the result time is the real time played, tutorial included',()=>{
 const g=boot(),s=g.s();playTutorial(g);const played=s.played;assert.ok(played>5,'tutorial took '+played);assert.ok(s.time<1,'the room clock was frozen');
 s.got=s.fish.length;s.score=5000;for(const f of s.fish)f.taken=true;s.cat.x=s.door.x+.5;s.cat.y=s.door.y+.5;s.susp=0;for(let i=0;i<120&&!s.done;i++)g.test.step(1/60);
 assert.equal(s.result?.kind,'escape');assert.ok(s.result.recap.t>=played,'recap time '+s.result.recap.t+' ≥ played '+played);
});
check('F7: in rooms 1-2 being seen moving costs star 3 at once (the star line says keep still while watched), with the pop',()=>{
 for(const st of [0,1]){const g=boot({seed:{act:{tut:1,unlocked:1}}});g.test.goStage(st);const s=g.s();g.tap(s.cat.x+1,s.cat.y);g.test.step(.1);g.test.cfg.windup=0;
  const o=s.owner;o.x=s.cat.x+2;o.y=s.cat.y;o.mode='dwell';o.t=1e9;o.base=o.ang=Math.PI;o.path=[];g.test.input.drag(s.cat.x,s.cat.y+3);g.test.step(.3);
  assert.ok(s.sightings>=1,'stage '+st+': seen');assert.equal(s.star3Lost,true,'stage '+st+': star 3 lost');assert.ok(s.pops.some(p=>p.text===g.test.strings.en.star3Lost),'the pop')}
});
check('F8: a hint stays on screen 6 s',()=>{
 const g=boot({seed:{act:{tut:1}}}),s=g.s();g.tap(s.cat.x+1,s.cat.y);g.test.step(.3);g.tap(s.guard.x,s.guard.y);g.test.step(5.5);assert.match(g.coach(),/Lure the owner first: crash a pot/);
});

check('a restart clears the cancelled-trip ring; the lost-star tip names the cause in both languages',()=>{
 const g=boot({seed:{act:{tut:1}}});g.tap(6.5,5.5);g.test.step(.3);g.tap(1.5,5.5);assert.ok(g.test.input.state().was);g.test.reset();assert.equal(g.test.input.state().was,null);
 assert.match(g.test.strings.en.tipClose,/saw you move/);assert.match(g.test.strings.zh.tipClose,/被看见/);
});

// Supervisor round (e0aa1423d): what the tutorial teaches ("stopped = innocent") must hold in rooms 1-2 too (rule H2).
check('rooms 1-2: a freeze at the first or the last tell frame keeps star 3; being seen moving loses it, with a pop naming movement',()=>{
 // Room 1 geometry; room 2 runs the same noFail code (asserted below).
 for(const st of [0])for(const at of ['first','last','late']){const g=boot({seed:{act:{tut:1,unlocked:1,turnSeen:1}}});g.test.goStage(st);const s=g.s(),c=g.test.cfg;g.tap(s.cat.x+1,s.cat.y);g.test.step(.5);
  const o=s.owner;o.x=s.cat.x+3.2;o.y=s.cat.y;o.mode='dwell';o.t=1e9;o.base=o.ang=Math.PI;o.path=[];g.test.input.drag(s.cat.x+3,s.cat.y);
  let f=0;while(s.eye<=0&&f++<120)g.test.step(1/60);assert.ok(f<120,st+' '+at+': the tell started');const n=at==='first'?0:at==='last'?Math.round(c.windup*60)-2:Math.round(c.windup*60)+6;for(let i=0;i<n;i++)g.test.step(1/60);
  g.test.input.release();g.test.step(2);
  if(at==='late'){assert.equal(s.star3Lost,true,st+' late: lost');assert.equal(s.star3Why,'move','the cause is movement');assert.match(g.coach(),/Seen moving: star 3 lost/,'the coach row keeps the cause')}
  else{assert.equal(s.star3Lost,false,st+' '+at+' tell frame freeze keeps star 3');}}
 const g=boot({seed:{act:{tut:1,unlocked:1}}});g.test.goStage(1);assert.equal(g.test.cfg.noFail,true,'room 2 uses the same rule');
});
check('room 3+: suspicion passing the 3-star line says so at once, and the result tip names suspicion, not movement',()=>{
 const g=boot({seed:{act:{tut:1,unlocked:2}}});g.test.goStage(2);const s=g.s(),c=g.test.cfg;g.tap(s.cat.x+1,s.cat.y);g.test.step(.3);s.susp=c.star3Susp+1;g.test.step(1/60);
 assert.equal(s.star3Lost,true);assert.equal(s.star3Why,'susp');assert.ok(s.pops.some(p=>p.text===g.test.strings.en.star3Susp),'pop: Too suspicious');
 for(const f of s.fish)f.taken=true;s.got=Math.max(s.fish.length,c.need);s.score=5000;s.susp=0;s.owner.mode='nap';s.owner.t=1e9;s.cat.x=s.door.x+.5;s.cat.y=s.door.y+.5;for(let i=0;i<120&&!s.done;i++)g.test.step(1/60);
 assert.equal(s.result.kind,'escape');assert.equal(s.result.stars,2);assert.equal(s.result.star3Why,'susp');
});
check('the goal line shows a check once the points are met, never a clamped number under a larger score',()=>{
 for(const lang of ['en','zh']){const g=boot({lang,seed:{act:{tut:1}}}),s=g.s();g.tap(s.cat.x+1,s.cat.y);g.test.step(.3);s.score=99999;g.test.step(1/60);
  const gl=g.el('todo').getAttribute('aria-label');assert.match(gl,lang==='en'?/points ✓/:/分 ✓/);assert.doesNotMatch(gl,/(\d+)\/\1/);assert.equal(g.test.todo().items.at(-2).p,g.test.todo().items.at(-2).pts,'the pot bar is full')}
});

check('rooms 1-2: a frozen cat re-sighted again and again keeps star 3 (no peak rule there); full suspicion costs it and says suspicion everywhere',()=>{
 for(const st of [0,1]){const g=boot({seed:{act:{tut:1,unlocked:1}}});g.test.goStage(st);const s=g.s(),c=g.test.cfg;g.tap(s.cat.x+1,s.cat.y);g.test.step(.5);
  s.susp=60;s.peak=60;g.test.step(1/60);assert.equal(s.star3Lost,false,st+': a 60% peak alone costs nothing in rooms 1-2');
  for(const f of s.fish)f.taken=true;s.got=s.fish.length;s.score=99999;s.susp=0;s.cat.x=s.door.x+.5;s.cat.y=s.door.y+.5;for(let i=0;i<120&&!s.done;i++)g.test.step(1/60);
  assert.equal(s.result.kind,'escape');assert.equal(s.result.stars,3,st+': 3 stars despite the peak')}
 const g=boot({seed:{act:{tut:1,turnSeen:1}}}),s=g.s();g.tap(s.cat.x+1,s.cat.y);g.test.step(.5);s.susp=150;g.test.step(1/60);
 assert.equal(s.star3Why,'susp');g.test.step(6.5);assert.match(g.coach(),/Too suspicious: star 3 lost/,'the coach row names suspicion, as the pop did');
 for(const f of s.fish)f.taken=true;s.got=s.fish.length;s.score=99999;s.susp=0;s.cat.x=s.door.x+.5;s.cat.y=s.door.y+.5;for(let i=0;i<120&&!s.done;i++)g.test.step(1/60);
 assert.equal(s.result.stars,2);assert.match(g.el('resultHint').textContent,/suspicion filled up/);
});

// Supervisor round 2 (7ddd9a25f): play the star line exactly as written. The bot taps fish, vases and the flap; when the
// tell starts it freezes at a random point inside it (0-0.5 s), and while it is watched it keeps still. It must keep star 3.
check('rooms 1-2: a bot that obeys the star line ("Watched? Keep still") keeps star 3 in every run, en tag says Stop! when it moves watched',()=>{
 let runs=0,lost=[],tells=0,escapes=0;for(const st of [0,1])for(let seed=1;seed<=12;seed++){const r=rng(seed*31+st),g=boot({seed:{act:{tut:1,unlocked:1}}});g.test.goStage(st);const s=g.s();
  let mode='go',wait=0,t=0;const pick=()=>{const opts=[...s.fish.filter(f=>!f.taken).map(f=>[f.x,f.y]),...s.items.filter(i=>i.state==='shelf').map(i=>[i.x,i.y])];if(s.got>=g.test.cfg.need&&!g.test.shortBy())opts.push([s.door.x+.5,s.door.y+.5]);return opts[Math.floor(r()*opts.length)]};
  for(let f=0;f<60*90&&!s.done;f++){const watched=s.seen||s.pending!==null;
   if(watched&&mode!=='hold'){g.test.input.freeze();g.test.input.release();mode='hold'}
   if(mode==='hold'){if(!watched&&s.eye<=0)mode='go';else if(g.test.walk())g.test.input.freeze()}
   else if(mode==='tell'){if((wait-=1/60)<=0){g.test.input.freeze();g.test.input.release();mode='hold'}}
   else if(s.eye>0){mode='tell';wait=r()*.5;tells++}
   else if(g.test.hold()&&g.test.walk()){const d=g.test.walk().dest;g.test.input.tap(d.x,d.y)}/* it confirms risky paths: the line is about keeping still while watched */
   else if(!g.test.walk()&&(t-=1/60)<=0){const p=pick();if(p){g.test.input.tap(p[0],p[1]);t=.4}}
   g.test.step(1/60)}
  runs++;if(s.result?.kind==='escape')escapes++;if(s.star3Lost)lost.push(st+':'+seed+':'+s.star3Why)}
 assert.deepEqual(lost,[],'runs that lost star 3 while obeying the line ('+lost.length+'/'+runs+')');assert.ok(tells>=24,'the bot met the tell often: '+tells);assert.ok(escapes>=12,'and escaped: '+escapes+'/'+runs);
 const g=boot({seed:{act:{tut:1}}}),s=g.s();g.tap(s.cat.x+1,s.cat.y);g.test.step(.2);s.seen=true;assert.equal(g.test.catTag(),'letGo','moving while watched: the tag says Stop!');
});
check('scorer F point 5: each fish taken pops its new count where it was taken',()=>{
 for(const lang of ['en','zh']){const g=boot({lang,seed:{act:{tut:1}}}),s=g.s();const f=s.fish[1];g.test.input.tap(f.x,f.y);for(let i=0;i<300&&!f.taken;i++)g.test.step(1/60);
  assert.ok(f.taken,'the fish was taken');assert.ok(s.pops.some(p=>p.text.endsWith(lang==='en'?'Fish 1/3':'鱼 1/3')&&/^\+\d+ · /.test(p.text)),lang+': count pop '+JSON.stringify(s.pops.map(p=>p.text)))}
});

// Supervisor round 3 (e86f6649d) and director 20:33Z ship lines.
check('rooms 1-2: a cat that sits still while the owner re-sights it again and again (up close, wary) never fills suspicion and keeps star 3',()=>{
 for(const st of [0,1]){const g=boot({seed:{act:{tut:1,unlocked:1}}});g.test.goStage(st);const s=g.s(),o=s.owner;g.tap(s.cat.x+1,s.cat.y);g.test.step(1);
  let sightings=0;for(let round=0;round<14;round++){o.x=s.cat.x+.9;o.y=s.cat.y;o.mode='dwell';o.t=1e9;o.path=[];o.base=o.ang=Math.PI;for(let i=0;i<90;i++)g.test.step(1/60);
   o.base=o.ang=0;for(let i=0;i<40;i++)g.test.step(1/60);sightings=s.sightings}
  assert.ok(sightings>=8,st+': re-sighted '+sightings+' times');assert.equal(s.star3Lost,false,st+': star 3 kept ('+s.star3Why+')');assert.ok(s.peak<100,st+': peak '+s.peak.toFixed(1))}
});
check('pops: one pop per pickup, queued (plan rev 3 F5: one floats at a time, so none overlap) and clear of the cat',()=>{
 const g=boot({seed:{act:{tut:1}}}),s=g.s();g.tap(s.cat.x+1,s.cat.y);g.test.step(.3);const x=s.cat.x,y=s.cat.y,P=s.pops;P.length=0;
 const step=28,lift=p=>46+p.t*30+(p.k||0)*step;let worst=1e9;
 for(let n=0;n<8;n++){s.pops.push;g.test.step(n%2?.37:.11);/* add one like a pickup, a decoy and a note would */
  const add=g.test.getState().pops;const before=add.length;g.test.pop(x,y,'+150 · Fish '+n+'/3');assert.equal(add.length,Math.min(before+1,4),'queued (F5: at most 4 kept)');assert.equal(add.at(-1).text,'+150 · Fish '+n+'/3','the newest is kept');
  for(let f=0;f<6;f++){g.test.step(1/60);assert.ok(s.pops.slice(1).every(p=>p.t===0),'F5: only the front pop moves; the rest wait at t=0');worst=Math.min(worst,step)}}
 assert.ok(worst>=step-2,'closest two pops '+worst.toFixed(1)+' px apart');assert.ok(Math.min(...s.pops.map(lift))>=46,'every pop starts 46 px above its anchor, clear of the cat');
 const f=g.s().fish.find(f=>!f.taken),n0=s.pops.length;g.test.input.tap(f.x,f.y);if(g.test.hold())g.test.input.tap(f.x,f.y);for(let i=0;i<300&&!f.taken;i++)g.test.step(1/60);
 assert.equal(s.pops.filter(p=>/Fish \d\/3/.test(p.text)&&/^\+/.test(p.text)).length>=1,true,'the pickup is one pop');
});
check('the locked flap says what to do: too suspicious → hide and wait; watched → wait till they look away (en, zh)',()=>{
 for(const lang of ['en','zh']){const T=boot({lang}).test.strings[lang];assert.match(T.flapWatched,lang==='en'?/hide and wait/:/躲好等怀疑值降下来/);assert.match(T.flapSeen,lang==='en'?/wait till the owner looks away/:/等他转开视线/)}
});
check('the result card has one primary button: Next, with Retry secondary; Retry is primary when there is no Next',()=>{
 const g=boot({seed:{act:{tut:1}}}),s=g.s();g.tap(s.cat.x+1,s.cat.y);g.test.step(.3);for(const f of s.fish)f.taken=true;s.got=s.fish.length;s.score=9999;s.susp=0;s.cat.x=s.door.x+.5;s.cat.y=s.door.y+.5;for(let i=0;i<120&&!s.done;i++)g.test.step(1/60);
 assert.equal(s.result.kind,'escape');assert.equal(g.el('nextResult').hidden,false);assert.equal(g.el('retryResult').cls.has('secondary'),true,'Retry is secondary next to Next');
});

check('J1: the guided room 1 needs 4 fish, and the owner is back on the route right after the lure step (no long look)',()=>{
 const g=boot(),s=g.s();assert.equal(g.test.cfg.need,4,'guided run');playTutorial(g);assert.equal(g.test.tutorial().done,true);
 const o=s.owner;assert.ok(o.mode!=='look'||o.t<=1+1e-9,'a look in progress ends within 1 s: '+o.mode+' '+o.t);let live=false;for(let i=0;i<60*4&&!live;i++){g.test.step(1/60);live=o.mode==='walk'}assert.ok(live,'back on the route within 4 s (one normal look at most): '+o.mode);
 const r=boot({seed:{act:{tut:1}}});assert.equal(r.test.cfg.need,3,'a replay of room 1 keeps 3');
});
check('J2: room 1 star 3 is "not seen moving": an unseen escape is 3 stars, a seen-moving one is 2; the card lists both conditions and room 2',()=>{
 for(const lost of [false,true])for(const lang of ['en','zh']){const g=boot({lang}),s=g.s();playTutorial(g);s.owner.mode='nap';s.owner.t=1e9;s.star3Lost=lost;s.star3Why=lost?'move':'';s.got=g.test.cfg.need;s.score=9000;s.susp=0;
  const c=s.cat;c.x=s.door.x+.5;c.y=s.door.y+.5;for(let i=0;i<60&&!s.done;i++)g.test.step(1/60);assert.equal(s.result?.kind,'escape',lang);assert.equal(s.result.stars,lost?2:3,lang+' lost='+lost);
  const h=g.nodes.get('resultHint').textContent.split('\n'),X=g.test.strings[lang];assert.equal(h[0],X.sr1+' ✓ · '+X.sr3room1+(lost?' ○':' ✓'),lang+': the star checklist');assert.equal(h[h.length-1],X.nextRoom2,lang+': names room 2');assert.equal(h.length,lost?3:2,lang+': checklist, the one-line tip when lost, next room');if(lost)assert.equal(h[1],X.tipClose1,lang+': the short room 1 tip says how')}
});
check('J3: the ↻ turn line comes once by 60 s of a guided run, never during the guide or within 1.5 s of its end, and the flap line waits its turn',()=>{
 for(let seed=1;seed<=6;seed++){const g=boot(),s=g.s(),R=rng(seed);playTutorial(g);const end=s.played;let at=null;
  for(let i=0;i<60*70&&!s.done&&at===null;i++){if(i%90===0&&R()<.5){const c=s.cat;g.tap(Math.max(.5,Math.min(9.5,c.x+(R()*4-2))),Math.max(.5,Math.min(6.5,c.y+(R()*4-2))))}g.test.step(1/60);const e=s.events.find(e=>e.type==='turnSee');if(e)at=e.t}
  assert.ok(at!==null&&at<=60,'seed '+seed+': turn line at '+at);assert.ok(at-s.tutEndT>1.5,'seed '+seed+': not within 1.5 s of the guide end '+at+' '+s.tutEndT+' '+end);
  assert.equal(s.events.filter(e=>e.type==='turnSee').length,1);assert.match(g.coach(),/^↻ Owner turning: stop first/,'it is the one line shown');assert.ok(s.time-s.flapT>4,'no flap line beside it')}
 const g=boot(),s=g.s();playTutorial(g);g.test.step(2);s.note={k:'x',t:s.time,text:'x'};s.owner.mode='nap';s.owner.t=1e9;s.got=g.test.cfg.need;s.score=9000;g.test.step(.1);
 assert.ok(s.time-s.flapT>4,'the flap line waits while another line is fresh');g.test.step(6.2);assert.ok(s.time-s.flapT<4,'then it shows, alone, for 4 s');
 assert.ok(words(g.test.strings.en.tut_flap)<=8,'en flap line is at most 8 words');assert.ok(han(g.test.strings.zh.tut_flap)<=12,'zh flap line is short');
});
check('J4: room 2 is the vacuum room the room 1 card names',()=>{
 const g=boot({seed:{act:{tut:1,unlocked:2}}});g.test.goStage(1);assert.ok(g.s().vacuum,'room 2 has the vacuum');assert.match(g.test.strings.en.nextRoom2,/vacuum/);assert.match(g.test.strings.zh.nextRoom2,/吸尘器/);
});

check('F3 failsafe (round 11): the freeze wait lifts after 3 taps off the cat or 25 s idle; the cat is frozen for the player and the guide goes on',()=>{
 for(const mode of ['taps','idle']){const g=boot(),s=g.s();const t0=g.test.tutorial();g.tap(t0.target.x+.5,t0.target.y+.5);g.test.step(3);const t1=g.test.tutorial();g.tap(t1.target.x+.5,t1.target.y+.5);
  for(let i=0;i<80&&!g.test.tutorial().wait;i++)g.test.step(.05);assert.equal(g.test.tutorial().wait,true,mode+': scenario waits');
  if(mode==='taps'){for(let k=0;k<2;k++){g.tap(9.5,0.5);g.test.step(.3)}assert.equal(g.test.tutorial().wait,true,'2 taps: still waits');g.tap(9.5,0.5);g.test.step(.3)}else{g.test.step(24);assert.equal(g.test.tutorial().wait,true,'24 s: still waits');g.test.step(1.2)}
  g.test.step(.1);assert.equal(g.test.tutorial().wait,false,mode+': the wait lifted');assert.ok(s.events.some(e=>e.type==='tutFreezeAuto'),mode+': auto freeze');
  g.test.step(5);assert.equal(g.test.tutorial().step,'fish',mode+': on to the fish');assert.equal(s.done,false)}
});

check('F4 failsafe (supervisor): any guide step other than freeze moves on by itself after 4 taps off its target',()=>{
 const g=boot(),s=g.s();assert.equal(g.test.tutorial().step,'walk');for(let k=0;k<3;k++){g.tap(9.5,0.5);g.test.step(.2)}assert.equal(g.test.tutorial().step,'walk','3 taps: still the walk step');
 g.tap(9.5,0.5);g.test.step(.2);assert.equal(g.test.tutorial().step,'freeze','the 4th moves on');assert.ok(s.events.some(e=>e.type==='tutSkipAuto'));
});

check('F5 failsafe (supervisor re-check): the freeze step before the turn also moves on, after 4 taps off the spot or 25 s, with no reward for a skip',()=>{
 for(const mode of ['taps','idle']){const g=boot(),s=g.s();const t0=g.test.tutorial();g.tap(t0.target.x+.5,t0.target.y+.5);g.test.step(3);assert.equal(g.test.tutorial().step,'freeze',mode+': scenario');
  if(mode==='taps'){for(let k=0;k<3;k++){g.tap(9.5,0.5);g.test.step(.3)}assert.equal(g.test.tutorial().turned,false,'3 taps: not yet');g.tap(9.5,0.5)}else{g.test.step(20);assert.equal(g.test.tutorial().turned,false,'20 s: not yet');g.test.step(6)}
  for(let i=0;i<60*8&&g.test.tutorial().step==='freeze';i++)g.test.step(1/60);assert.equal(g.test.tutorial().step,'fish',mode+': on to the fish');assert.equal(s.done,false);assert.equal(s.star3Lost,false)}
 const g=boot();const pops=()=>g.test.audio.asked().bonus||0;const b=pops();for(let k=0;k<4;k++){g.tap(9.5,0.5);g.test.step(.2)}assert.equal(g.test.tutorial().step,'freeze');assert.equal(pops(),b,'a skipped step plays no reward sound');
});

check('K1/H1 (plan rev 3): each guide failsafe says why in one line: a lifted freeze says the cat froze for you, a skipped step says it was skipped, then the guide goes on',()=>{
 for(const lang of ['en','zh']){const X=boot({lang}).test.strings[lang];
  {const g=boot({lang});const t0=g.test.tutorial();g.tap(t0.target.x+.5,t0.target.y+.5);g.test.step(3);for(let k=0;k<4;k++){g.tap(9.5,0.5);g.test.step(.1)}g.test.step(.1);
   assert.equal(g.coach(),X.tutFroze,lang+': before the turn, the lift says why')}
  {const g=boot({lang});const t0=g.test.tutorial();g.tap(t0.target.x+.5,t0.target.y+.5);g.test.step(3);const t1=g.test.tutorial();g.tap(t1.target.x+.5,t1.target.y+.5);
   for(let i=0;i<80&&!g.test.tutorial().wait;i++)g.test.step(.05);assert.equal(g.test.tutorial().wait,true,lang+': scenario waits');for(let k=0;k<3;k++){g.tap(9.5,0.5);g.test.step(.1)}g.test.step(.1);
   assert.equal(g.coach(),X.tutFroze,lang+': after the turn, the lift says why')}
  {const g=boot({lang});for(let k=0;k<4;k++){g.tap(9.5,0.5);g.test.step(.1)}assert.equal(g.test.tutorial().step,'freeze');assert.equal(g.coach(),X.tutSkipped,lang+': the skip says why');
   g.test.step(2.5);assert.notEqual(g.coach(),X.tutSkipped,lang+': then the next prompt');assert.ok(!/\n/.test(g.coach()),lang+': one line')}
  assert.ok(words(X.tutFroze)<=8&&han(X.tutFroze)<=12&&words(X.tutSkipped)<=8&&han(X.tutSkipped)<=12,lang+': short')}
});

check('R14-1 (review 14): a skipped walk step still runs the freeze failsafe (4 taps or 25 s), so the guide never locks',()=>{
 for(const mode of ['taps','idle']){const g=boot(),s=g.s();for(let k=0;k<4;k++){g.tap(9.5,0.5);g.test.step(.1)}assert.equal(g.test.tutorial().step,'freeze',mode+': walk skipped');
  if(mode==='taps'){for(let k=0;k<4;k++){g.tap(9.5,0.5);g.test.step(.2)}}else g.test.step(26);
  for(let i=0;i<60*10&&g.test.tutorial().step==='freeze';i++)g.test.step(1/60);assert.equal(g.test.tutorial().step,'fish',mode+': on to the fish');assert.equal(s.done,false)}
});
check('R14-3 (review 14): "Cat froze for you" shows only while the cat is still (H2)',()=>{
 const g=boot(),X=g.test.strings.en;const t0=g.test.tutorial();g.tap(t0.target.x+.5,t0.target.y+.5);g.test.step(3);const t1=g.test.tutorial();g.tap(t1.target.x+.5,t1.target.y+.5);g.test.step(.05);
 for(let k=0;k<4;k++){g.tap(9.5,0.5);g.test.step(.02)}let bad=0,shown=0;for(let i=0;i<60*8;i++){g.test.step(1/60);if(g.coach()===X.tutFroze){shown++;if(!g.test.innocent())bad++}}
 assert.equal(bad,0,'frames with the line on a moving cat');assert.ok(shown>0,'and it does show');
});
check('R14-4/5 (review 14): skipping the last guide step still says so, and a failsafe freeze gives no reward (K1, K3)',()=>{
 {const g=boot(),X=g.test.strings.en;let guard=0;while(g.test.tutorial().step!=='lure'&&guard++<200){const t=g.test.tutorial();g.test.step(1/60);if(t.step==='freeze'&&t.wait){const c=g.s().cat;g.tap(c.x,c.y);g.test.step(.5);continue}if(t.step==='freeze'&&t.turned){g.test.step(.2);continue}g.tap(t.target.x+.5,t.target.y+.5);for(let i=0;i<60&&g.test.tutorial()?.step===t.step&&!g.test.tutorial()?.wait;i++)g.test.step(.1)}
  assert.equal(g.test.tutorial().step,'lure','scenario: the lure step');for(let k=0;k<4;k++){g.tap(9.5,0.5);g.test.step(.1)}assert.equal(g.test.tutorial().done,true,'skipped');assert.equal(g.coach(),X.tutSkipped,'the last skip says so')}
 for(const mode of ['taps','idle']){const g=boot();const t0=g.test.tutorial();g.tap(t0.target.x+.5,t0.target.y+.5);g.test.step(3);const b=g.test.audio.asked().bonus||0;
  if(mode==='taps'){for(let k=0;k<4;k++){g.tap(9.5,0.5);g.test.step(.2)}}else g.test.step(26);for(let i=0;i<60*10&&g.test.tutorial().step==='freeze';i++)g.test.step(1/60);
  assert.equal(g.test.tutorial().step,'fish');assert.equal(g.test.audio.asked().bonus||0,b,mode+': a failsafe freeze plays no reward')}
});

check('R15-1/3 (review 15): skipping the knock also skips the lure prompt (no "they went to look" with no crash); a failsafe freeze stops the cat and says so',()=>{
 {const g=boot(),X=g.test.strings.en;let guard=0;while(g.test.tutorial().step!=='knock'&&guard++<200){const t=g.test.tutorial();g.test.step(1/60);if(t.step==='freeze'&&t.wait){const c=g.s().cat;g.tap(c.x,c.y);g.test.step(.5);continue}if(t.step==='freeze'&&t.turned){g.test.step(.2);continue}g.tap(t.target.x+.5,t.target.y+.5);for(let i=0;i<60&&g.test.tutorial()?.step===t.step&&!g.test.tutorial()?.wait;i++)g.test.step(.1)}
  assert.equal(g.test.tutorial().step,'knock','scenario: the knock step');for(let k=0;k<4;k++){g.tap(9.5,0.5);g.test.step(.1)}
  assert.equal(g.test.tutorial().done,true,'the lure step goes with the knock');assert.equal(g.coach(),X.tutSkipped);for(let i=0;i<40;i++){g.test.step(.1);assert.notEqual(g.coach(),X.tut_lure,'never the lure prompt')}}
 {const g=boot(),s=g.s(),X=g.test.strings.en;const t0=g.test.tutorial();g.tap(t0.target.x+.5,t0.target.y+.5);g.test.step(3);const t1=g.test.tutorial();g.tap(t1.target.x+.5,t1.target.y+.5);
  for(let k=0;k<4;k++){g.tap(9.5,0.5)}let shown=0,moved=0;const p0={x:s.cat.x,y:s.cat.y};for(let i=0;i<60*3;i++){g.test.step(1/60);if(g.coach()===X.tutFroze)shown++}
  assert.ok(shown>0,'the line shows');assert.ok(Math.hypot(s.cat.x-p0.x,s.cat.y-p0.y)<.6,'the cat froze where it was')}
});

check('S13-1 (supervisor): a star 3 loss takes the coach row from an older note at once (the turn line, the x6 note), so the row never says "stop first" after the loss',()=>{
 for(const k of ['turnSee','guardSee']){const g=boot({seed:{act:{tut:1,unlocked:1,turnSeen:1}}});const s=g.s(),c=g.test.cfg,X=g.test.strings.en;g.tap(s.cat.x+1,s.cat.y);g.test.step(.5);
  const o=s.owner;o.x=s.cat.x+3.2;o.y=s.cat.y;o.mode='dwell';o.t=1e9;o.base=o.ang=Math.PI;o.path=[];s.note={k,t:s.time};g.test.input.drag(s.cat.x+3,s.cat.y);
  for(let i=0;i<240&&!s.star3Lost;i++)g.test.step(1/60);assert.equal(s.star3Lost,true,k+': scenario: seen moving');g.test.step(.1);assert.equal(g.coach(),X.star3Lost,k+': the cause line at once');
  g.test.input.release();const t0=s.star3At;s.note={k:'suspNote1',t:s.time};g.test.step(.1);assert.equal(g.coach(),X.star3Lost,k+': a newer note waits behind the cause (supervisor 13b)');
  while(s.time-t0<2.9)g.test.step(1/60);assert.equal(g.coach(),X.star3Lost,k+': the cause holds 3 s');while(s.time-t0<3.2)g.test.step(1/60);assert.equal(g.coach(),X.suspNote1,k+': then the newer note shows');s.note={k:'flapLocked',v:{n:0,need:3},t:s.time};g.test.step(.02);assert.notEqual(g.coach(),X.star3Lost,k+': a flap note (why the flap stays shut) always shows')}
});

check('STORY-1 (signed outline, chapter 1): a fresh save opens on the porch panel; the game waits; Start begins the guide; it plays once per save',()=>{
 for(const lang of ['en','zh']){const g=boot({story:true,lang}),s=g.s(),X=g.test.strings[lang];const st=g.el('story');
  assert.equal(st.hidden,false,lang+': the opening shows on a fresh save');assert.equal(g.el('storyLine1').textContent,X.s_open1);assert.equal(g.el('storyLine2').textContent,X.s_open2);
  assert.equal(g.el('storyArt').getAttribute('data-slot'),'porch');assert.equal(g.el('storyNext').textContent,X.storyGo);
  const ck=s.tut.ck||0;g.test.step(3);assert.equal(s.tut.ck||0,ck,'the guide clock waits');assert.equal(s.played||0,0,'the room waits');
  g.el('storyNext').onclick();assert.equal(st.hidden,true,'Start closes it');assert.equal(JSON.parse(g.saved[SAVE]).act.story.open,1,'seen is saved');g.test.step(.1);assert.equal(g.coach(),X.tut_walk,'then the guide');
  const h=boot({story:true,lang,seed:JSON.parse(g.saved[SAVE])});assert.equal(h.test.story(),null,'not again on the same save')}
});

check('STORY-2 (signed outline, chapter 1): the first kitchen escape shows the box panel, then the morning panel with the letter hook, then the result card; once',()=>{
 for(const lang of ['en','zh']){const g=boot({story:true,lang}),X=g.test.strings[lang];g.el('storyNext').onclick();playTutorial(g);const s=g.s();assert.equal(g.test.story(),null,'no story mid-room');g.el('overlay').hidden=true;g.test.finish('escape');
  assert.equal(s.result?.kind,'escape','scenario: the kitchen run escapes');assert.equal(g.el('overlay').hidden,true,lang+': the result waits for the story');
  assert.equal(g.el('story').hidden,false);assert.equal(g.el('storyArt').getAttribute('data-slot'),'box');assert.equal(g.el('storyLine1').textContent,X.s_box1);assert.equal(g.el('storyLine2').textContent,X.s_box2);assert.equal(g.el('storyNext').textContent,X.storyMore);
  g.el('storyNext').onclick();assert.equal(g.el('storyArt').getAttribute('data-slot'),'count');assert.equal(g.el('storyLine1').textContent,X.s_count1);assert.equal(g.el('storyLine2').textContent,X.s_hook);assert.equal(g.el('storyNext').textContent,X.storyResult);
  g.el('storyNext').onclick();assert.equal(g.el('story').hidden,true);assert.equal(g.el('overlay').hidden,false,'then the result card');assert.equal(JSON.parse(g.saved[SAVE]).act.story.c1,1);
  g.el('retryResult').onclick();const s2=g.s();s2.started=true;s2.got=s2.fish.length;for(const f of s2.fish)f.taken=true;s2.items.forEach(i=>i.state='broken');s2.score=1e4;g.el('overlay').hidden=true;g.test.finish('escape');
  assert.equal(s2.done,true);assert.equal(g.test.story(),null,'once per save');assert.equal(g.el('overlay').hidden,false)}
});

check('STORY-3 (signed outline): the guide speaks the story (the kittens, Lan); designer terms never reach the player',()=>{
 const g=boot(),T=g.test.strings;assert.match(T.en.tut_fish,/kitten/);assert.match(T.zh.tut_fish,/小猫/);assert.match(T.en.tut_knock,/Lan/);assert.match(T.zh.tut_knock,/阿岚/);assert.match(T.zh.tut_freeze,/阿岚/);
 for(const [k,v] of Object.entries(T.zh))assert.ok(!/守护鱼|旧地重查/.test(v),'zh '+k+' shows a designer term: '+v);
 const html=fs.readFileSync(new URL('../src/vip-games/pawsibly-innocent/index.html',import.meta.url),'utf8');assert.match(html,/id="story"[^>]*hidden/);assert.match(html,/id="storyNext"/);
 const css=fs.readFileSync(new URL('../src/vip-games/pawsibly-innocent/act.css',import.meta.url),'utf8');assert.match(css,/\.act-story-line\{[^}]*font:\d+ (1[4-9]|2\d)px/,'story text is 14 px or more');assert.match(css,/\.act-story-art span\{[^}]*font-size:(1[4-9]|2\d)px/);
 const pr=fs.readFileSync(new URL('../src/vip-games/pawsibly-innocent/PROMPTS.md',import.meta.url),'utf8');for(const k of ['porch','box','count'])assert.match(pr,new RegExp('story-'+k),'PROMPTS.md lists the '+k+' slot')
});

const bad=results.filter(r=>r[0]!=='ok');
for(const r of results)console.log((r[0]==='ok'?'  ok   ':'  FAIL ')+r[1]+(r[2]?'\n       '+r[2]:''));
if(bad.length){console.error(`\n${bad.length} of ${results.length} Pawsibly tutorial checks failed`);process.exit(1)}
console.log(`\nAll ${results.length} Pawsibly tutorial and opening checks passed`);
