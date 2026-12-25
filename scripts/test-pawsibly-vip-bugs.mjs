/* VIP Pawsibly act.js: the two bugs jxianhua reported from the live site (IMG_4458, IMG_4459), each checked as a class.
   1. Silent guide: during the guided room, a tap that is not on the glowing ring was refused with only a ring pulse, so a tap
      on the fish (the stated goal) looked broken. Every guide step that refuses a tap must say why in the coach row.
   2. Sprite overlap: (a) the owner walked into the cat and the cat was drawn over them; the two bodies must keep SEP apart
      in every room, whoever moves; (b) the wall motif sits on one board tile and a sprite on that tile was drawn over it, so
      the motif is left out while that tile is taken, in landscape and portrait. Headless vm run with a fake DOM (1 tile = 84 px). */
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const FILE=process.env.PAWSIBLY_ACT_FILE||'src/vip-games/pawsibly-innocent/act.js';
const source=fs.readFileSync(FILE,'utf8');
const SAVE='pawsibly-innocent-save-v1';
const SEP=.8;
function boot({seed=null,lang='en',width=1280,height=860}={}){
 const nop=()=>{},nodes=new Map(),listeners={},saved={},texts=[];
 if(seed)saved[SAVE]=JSON.stringify(seed);
 const ctx=new Proxy({createLinearGradient:()=>({addColorStop:nop}),measureText:()=>({width:40}),fillText:t=>texts.push(String(t))},{get(o,k){return o[k]??nop}});
 const rect={left:0,top:0,width:840,height:588};
 function element(id){const attrs={},cls=new Set();return{id,style:{setProperty:nop},cls,classList:{add:c=>cls.add(c),remove:c=>cls.delete(c),toggle:(c,on)=>{on=on===undefined?!cls.has(c):!!on;on?cls.add(c):cls.delete(c);return on},contains:c=>cls.has(c)},hidden:false,disabled:false,textContent:'',appendChild:nop,replaceChildren(...k){this.textContent=k.map(n=>n.textContent).join('')},
  setAttribute:(k,v)=>attrs[k]=String(v),getAttribute:k=>attrs[k]??null,attrs,querySelectorAll:()=>[],focus:nop,setPointerCapture:nop,
  addEventListener(type,cb){listeners[id+':'+type]=cb},getContext:()=>ctx,width:840,height:588,getBoundingClientRect:()=>rect}}
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,element(id));return nodes.get(id)},createElement:element,createTextNode:t=>({textContent:t}),querySelector:()=>null,querySelectorAll:()=>[],documentElement:element('html')};
 const window={MorrowwishI18n:{get:()=>lang},arcadeMetric:nop,innerWidth:width,innerHeight:height,addEventListener(n,h){listeners[n]=h}};
 let frames=0;
 vm.runInNewContext(source,{PAWSIBLY_PACE:1,PAWSIBLY_PEN_WARN:0/* logic at pace 1, as the tutorial suite */,window,document,performance:{now:()=>1000},navigator:{language:'en-US'},Date,Math,console,URLSearchParams,location:{search:''},Event:class{constructor(t){this.type=t}},
  localStorage:{getItem:k=>saved[k]??null,setItem:(k,v)=>saved[k]=v,removeItem:k=>delete saved[k]},
  requestAnimationFrame:fn=>{if(frames++===0)fn(1250)},setInterval:()=>1,clearInterval:nop,setTimeout:()=>1,clearTimeout:nop},{timeout:2500});
 const test=window.__PAWSIBLY_TEST__;
 const ev=(x,y)=>({pointerId:1,pointerType:'touch',clientX:x,clientY:y,preventDefault:nop});
 const tap=(wx,wy)=>{const x=wx*84,y=wy*84;listeners['board:pointerdown'](ev(x,y));listeners['board:pointerup'](ev(x,y))};
 return {test,s:()=>test.getState(),tap,texts,coach:()=>document.getElementById('coach').textContent};
}
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const results=[];
function check(name,fn){try{fn();results.push(['ok',name])}catch(e){results.push(['FAIL',name,(process.env.FULL?e.stack:e.message.split('\n')[0])])}}
const MISS={en:/glowing ring/i,zh:/发光的圆圈/};
// A tile that is no glow target, not a wall and not the cat's: the tap the guide refuses.
function offTile(g){const s=g.s(),t=g.test.tutorial().target;for(const f of s.fish)if(!f.taken&&(Math.floor(f.x)!==t.x||Math.floor(f.y)!==t.y))return {x:f.x,y:f.y,what:'fish'};return {x:6.5,y:4.5,what:'floor'}}

check('bug 1: every guide step that refuses a tap says why in the coach row (en, zh), then goes back to its prompt',()=>{
 for(const lang of ['en','zh']){
  // Walk step, before the first move: the goal line stays, the second line explains.
  {const g=boot({lang});const o=offTile(g);g.tap(o.x,o.y);g.test.step(.1);const c=g.coach();
   assert.equal(g.test.tutorial().step,'walk',lang+': still the walk step');assert.match(c,MISS[lang],lang+' walk, pre-start, tap on the '+o.what+': '+c);
   assert.match(c.split('\n')[0],lang==='en'?/3 fish/:/3 条鱼/,lang+': the goal line stays: '+c);
   g.test.step(4);assert.doesNotMatch(g.coach(),MISS[lang],lang+': the line goes away: '+g.coach())}
  // Freeze step (jxianhua's IMG_4458 state): glow 2 is lit, the cat waits beside a fish.
  {const g=boot({lang});const t0=g.test.tutorial();g.tap(t0.target.x+.5,t0.target.y+.5);g.test.step(4);
   assert.equal(g.test.tutorial().step,'freeze',lang+': at glow 2');const before=g.coach();
   for(const o of [offTile(g),{x:g.s().cat.x,y:g.s().cat.y,what:'cat'}]){g.tap(o.x,o.y);g.test.step(.1);const c=g.coach();
    assert.match(c,MISS[lang],lang+' freeze step, tap on the '+o.what+' says why, not only "'+before+'": '+c);g.test.step(4)}
   assert.equal(g.coach(),before,lang+': back to the step prompt');
   const o=offTile(g);g.tap(o.x,o.y);g.test.step(.1);const t1=g.test.tutorial();g.tap(t1.target.x+.5,t1.target.y+.5);g.test.step(.1);
   assert.doesNotMatch(g.coach(),MISS[lang],lang+': a tap on the glow ends the line at once: '+g.coach())}
  // Fish step.
  {const g=boot({lang});let guard=0;while(g.test.tutorial()?.step!=='fish'&&guard++<300){const t=g.test.tutorial();if(t.wait){g.tap(g.s().cat.x,g.s().cat.y)}else g.tap(t.target.x+.5,t.target.y+.5);g.test.step(.5)}
   assert.equal(g.test.tutorial().step,'fish',lang+': reached the fish step');if(!g.test.tutorial().wait){g.tap(6.5,4.5);g.test.step(.1);assert.match(g.coach(),MISS[lang],lang+' fish step: '+g.coach())}}
 }
});

check('bug 1: the explaining line keeps the guide line limits (8 words / 12 characters) and does not stop the auto-skip',()=>{
 const en=boot().test.strings?.en?.tut_miss??'Only the glowing ring works now',zh=boot({lang:'zh'}).test.strings?.zh?.tut_miss??'现在只能点发光的圆圈';
 assert.ok(en.trim().split(/\s+/).length<=8,en);assert.ok((zh.match(/[\u4e00-\u9fff]/g)||[]).length<=12,zh);
 const g=boot();for(let i=0;i<4;i++){g.tap(6.5,4.5);g.test.step(.2)}assert.notEqual(g.test.tutorial().step,'walk','4 refused taps still skip the step');
});

// Owner and cat: track the closest the two centres get, in every room, with the cat standing in the owner's way and with a bot.
function minGap(g,{stand=false,seed=1,secs=40}={}){const s=g.s(),r=rng(seed);s.started=true;let gap=9,at=null;
 for(let k=0;k<secs*10;k++){if(s.done)break;
  if(stand&&k%20===0&&s.owner.path?.length>1){const n=s.owner.path[1];s.cat.x=n.x;s.cat.y=n.y;s.cat.vx=0;s.cat.vy=0}
  else if(!stand&&k%12===0)g.tap(Math.floor(r()*10)+.5,Math.floor(r()*7)+.5);
  for(let j=0;j<6;j++){g.test.step(1/60);const d=Math.hypot(s.cat.x-s.owner.x,s.cat.y-s.owner.y);if(d<gap){gap=d;at={t:s.time,mode:s.owner.mode,cat:[s.cat.x,s.cat.y],owner:[s.owner.x,s.owner.y]}}}}
 return {gap,at}}
check('bug 2a: the owner never walks into the cat and the cat never walks into the owner (gap >= 0.8, the sprites never overlap) in every room',()=>{
 const n=boot().test.stages.length,bad=[];
 for(let st=0;st<n;st++)for(const stand of [true,false])for(const seed of stand?[1]:[1,2,3]){
  const g=boot({seed:{act:{tut:1,unlocked:99}}});g.test.goStage(st);const {gap,at}=minGap(g,{stand,seed});
  if(gap<SEP-1e-6)bad.push(`stage ${st} ${stand?'cat in the way':'bot '+seed}: ${gap.toFixed(3)} ${JSON.stringify(at)}`)}
 assert.deepEqual(bad,[],bad.slice(0,4).join(' | '));
});
check('bug 2a: a cat that blocks the way does not freeze the owner for good: they go round or carry on within 4 s',()=>{
 const g=boot({seed:{act:{tut:1,unlocked:99}}});g.test.goStage(0);const s=g.s();s.started=true;
 let guard=0;while(!(s.owner.mode==='walk'&&s.owner.path.length>2)&&guard++<2000)g.test.step(1/60);
 const n=s.owner.path[1];s.cat.x=n.x;s.cat.y=n.y;const p0={x:s.owner.x,y:s.owner.y},stop0=s.owner.stop;let moved=0;
 for(let i=0;i<240;i++){s.cat.x=n.x;s.cat.y=n.y;s.cat.vx=0;s.cat.vy=0;g.test.step(1/60);if(s.seen||s.done)break}
 moved=Math.hypot(s.owner.x-p0.x,s.owner.y-p0.y);assert.ok(s.seen||moved>.3||s.owner.stop!==stop0||s.owner.mode!=='walk','owner stuck behind the cat: moved '+moved.toFixed(2));
});

check('bug 2a: a still cat that holds the owner up costs no more sightings or suspicion than before, and the owner never dwells off a chore',()=>{
 const n=boot().test.stages.length,bad=[];
 for(let st=0;st<n;st++){const g=boot({seed:{act:{tut:1,unlocked:99}}});g.test.goStage(st);const s=g.s();s.started=true;let k=0;
  while(!(s.owner.mode==='walk'&&s.owner.path.length>3)&&k++<3000)g.test.step(1/60);
  const nd=s.owner.path[2];s.cat.x=nd.x;s.cat.y=nd.y;s.cat.vx=0;s.cat.vy=0;const s0=s.susp,n0=s.sightings;const chores=g.test.chores;
  for(let i=0;i<600&&!s.done;i++){g.test.step(1/60);if(chores&&(s.owner.mode==='dwell'||s.owner.mode==='nap')&&!chores.some(c=>Math.floor(s.owner.x)===c.x&&Math.floor(s.owner.y)===c.y)){bad.push(`stage ${st}: dwells off a chore at ${s.owner.x.toFixed(2)},${s.owner.y.toFixed(2)}`);break}}
  if(s.sightings-n0>2||s.susp-s0>25)bad.push(`stage ${st}: +${s.sightings-n0} sightings, +${(s.susp-s0).toFixed(1)} suspicion`)}
 assert.deepEqual(bad,[],bad.join(' | '));
});

check('bug 2a (review): when the cat holds the only way out, the owner keeps their chore and waits; they never dwell off a chore',()=>{
 let ran=0;for(const st of [0,1,2,3]){const g=boot({seed:{act:{tut:1,unlocked:99}}});g.test.goStage(st);const s=g.s(),o=s.owner;s.started=true;let k=0;
  while(!(o.mode==='walk'&&o.path.length>3)&&k++<3000)g.test.step(1/60);if(o.mode!=='walk')continue;
  const A=o.path[0];o.x=A.x;o.y=A.y;o.path.shift();const B=o.path[0];s.cat.x=B.x;s.cat.y=B.y;s.cat.vx=0;s.cat.vy=0;
  const ax=Math.floor(A.x),ay=Math.floor(A.y),bx=Math.floor(B.x),by=Math.floor(B.y);
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=ax+dx,y=ay+dy;if(x===bx&&y===by)continue;if(s.grid[y]?.[x]==='.'&&!s.boxes.some(b=>b.x===x&&b.y===y))s.boxes.push({x,y})}
  const stop0=o.stop;ran++;
  for(let i=0;i<480&&!s.done;i++){s.cat.x=B.x;s.cat.y=B.y;s.cat.vx=0;s.cat.vy=0;g.test.step(1/60);
   assert.ok(!((o.mode==='dwell'||o.mode==='nap')&&!g.test.chores.some(c=>Math.floor(o.x)===c.x&&Math.floor(o.y)===c.y)),`stage ${st}: dwells off a chore at ${o.x.toFixed(2)},${o.y.toFixed(2)} (stop ${stop0} -> ${o.stop})`)}
  assert.equal(o.stop,stop0,`stage ${st}: the owner skipped a stop while boxed in by the cat`)}
 assert.ok(ran>=2,'the boxed-in case ran in '+ran+' rooms');
});

check('bug 2a (review 2): the sight rule is unchanged: a still cat right behind a turned-away owner, at the stop distance, is not seen',()=>{
 for(const st of [0,3]){const g=boot({seed:{act:{tut:1,unlocked:99}}});g.test.goStage(st);const s=g.s(),o=s.owner;s.started=true;
  o.mode='dwell';o.t=1e9;o.path=[];o.base=o.ang=0;s.cat.x=o.x-SEP-.01;s.cat.y=o.y;s.cat.vx=s.cat.vy=0;
  assert.equal(g.test.sees(),false,`stage ${st}: a cat ${SEP+.01} behind the owner is seen`);
  s.cat.x=o.x-.7;assert.equal(g.test.sees(),true,`stage ${st}: inside CFG.near (0.75) it is still seen`)}
});
check('bug 2a (review 2): a walk is planned round the owner\'s tile when that is no riskier; one held up by their body stops beside them, never inside',()=>{
 let ran=0;for(const st of [0,1,2,3]){
  const free=(s,x,y)=>s.grid[y]?.[x]==='.'&&!s.boxes.some(b=>b.x===x&&b.y===y)&&!s.items.some(i=>Math.floor(i.x)===x&&Math.floor(i.y)===y)&&!s.fish.some(f=>!f.taken&&Math.floor(f.x)===x&&Math.floor(f.y)===y);
  const find=s=>{for(let y=1;y<6;y++)for(let x=1;x<7;x++)if([0,1,2,3].every(i=>free(s,x+i,y))&&[0,1,2,3].every(i=>free(s,x+i,y-1)||free(s,x+i,y+1)))return {x,y};return null};
  // (1) In the guide no cell is risky, so the plan goes round the owner (room 1 only has a guide).
  if(st===0){const g=boot(),s=g.s(),o=s.owner,spot=find(s);if(spot){o.x=spot.x+1.5;o.y=spot.y+.5;s.cat.x=spot.x+.5;s.cat.y=spot.y+.5;const r=g.test.routes(spot.x+3,spot.y);
   assert.ok(r.safe&&!r.safe.some(p=>Math.floor(p.x)===spot.x+1&&Math.floor(p.y)===spot.y),'guide route goes through the owner: '+JSON.stringify(r.safe))}}
  // (2) Live play: whatever the plan, the cat never gets inside SEP and the walk ends (there, or stopped beside the owner).
  const g=boot({seed:{act:{tut:1,unlocked:99}}});g.test.goStage(st);const s=g.s(),o=s.owner;s.started=true;const spot=find(s);if(!spot)continue;ran++;
  o.x=spot.x+1.5;o.y=spot.y+.5;o.mode='dwell';o.t=1e9;o.path=[];o.base=o.ang=Math.PI/2;s.cat.x=spot.x+.5;s.cat.y=spot.y+.5;g.test.cfg.range=0;g.test.cfg.near=0;
  g.tap(spot.x+3.5,spot.y+.5);if(g.test.hold())g.tap(spot.x+3.5,spot.y+.5);let gap=9,i=0;for(;i<600&&g.test.walk();i++){g.test.step(1/60);gap=Math.min(gap,Math.hypot(s.cat.x-o.x,s.cat.y-o.y))}
  assert.ok(gap>=SEP-1e-6,`stage ${st}: gap ${gap.toFixed(3)}`);assert.ok(!g.test.walk(),`stage ${st}: the walk hangs`)}
 assert.ok(ran>=2,'open rows found in '+ran+' rooms');
});

// The wall motif and the sprite on its tile.
const MOTIFS=['♡'];
function motifDrawn(g){g.texts.length=0;g.test.draw(2000);return g.texts.some(t=>MOTIFS.includes(t))}
check('bug 2b: the wall motif is left out while a sprite stands on its tile, landscape and portrait; drawn when the tile is clear',()=>{
 for(const [w,h,tile] of [[1280,860,{x:9,y:0}],[390,844,{x:0,y:6}]]){
  const g=boot({seed:{act:{tut:1}},width:w,height:h});const s=g.s();s.fish=s.fish.filter(f=>Math.floor(f.x)!==tile.x||Math.floor(f.y)!==tile.y);
  s.items=s.items.filter(f=>Math.floor(f.x)!==tile.x||Math.floor(f.y)!==tile.y);
  assert.equal(motifDrawn(g),true,`${w}: the kitchen motif shows on a clear tile`);
  for(const [what,put,undo] of [['fish',()=>s.fish.push({x:tile.x+.5,y:tile.y+.5,taken:false}),()=>s.fish.pop()],
   ['pot',()=>s.items.push({...s.items[0],x:tile.x+.5,y:tile.y+.5}),()=>s.items.pop()],
   ['cat',()=>{s.cat.x=tile.x+.5;s.cat.y=tile.y+.5},()=>{s.cat.x=s.start.x;s.cat.y=s.start.y}]]){
   put();assert.equal(motifDrawn(g),false,`${w}: the motif is drawn under a ${what} on tile ${tile.x},${tile.y}`);undo()}
 }
});

check('bug 2: close owner and cat draw in both orientations, the seen cat keeps its tag (moved below when the owner stands above it)',()=>{
 for(const [w,h] of [[1280,860],[390,844]])for(const dy of [-.82,.82]){const g=boot({seed:{act:{tut:1}},width:w,height:h});const s=g.s();s.started=true;
  const tall=w<h;s.cat.x=4.5;s.cat.y=3.5;s.owner.x=s.cat.x+(tall?dy:0);s.owner.y=s.cat.y+(tall?0:dy);s.owner.mode='dwell';s.owner.t=9;s.seen=true;
  g.texts.length=0;g.test.draw(2000);assert.ok(g.texts.some(t=>/innocent|Stopped|Hold/i.test(t)),`${w} dy ${dy}: the cat tag is drawn: ${g.texts.slice(0,12).join('|')}`)}
});

const fails=results.filter(r=>r[0]==='FAIL');
for(const r of results)console.log(r[0]==='ok'?'ok  ':'FAIL',r[1],r[2]?'\n     '+r[2]:'');
if(fails.length){console.error(`test-pawsibly-vip-bugs: ${fails.length} of ${results.length} failed`);process.exitCode=1}
else console.log(`test-pawsibly-vip-bugs: ${results.length} checks ok`);
