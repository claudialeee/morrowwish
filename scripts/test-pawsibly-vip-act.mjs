/* Deterministic check of the VIP Pawsibly "Act innocent" core (src/vip-games/pawsibly-innocent/act.js), run headless in a
   vm with a fake DOM and canvas like the tricks test. Every case boots a fresh copy; step(dt) advances fixed 1/60 s steps. */
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const FILE=process.env.PAWSIBLY_ACT_FILE||'src/vip-games/pawsibly-innocent/act.js';
const source=fs.readFileSync(FILE,'utf8');
new vm.Script(source,{filename:'act.js'});
const SAVE='pawsibly-innocent-save-v1';
const ALLOWED=new Set(['game_start','cat_fish','cat_vase','cat_caught','cat_level_won','game_complete','game_over','game_retry']);
// Most checks test the base rules (rooms 3+) on the Kitchen board: rules:'base' undoes the Kitchen and Laundry easing
// (Day 1 rooms 1-3, pinned by its own check). rules:'room' keeps the room's own tuning.
const BASE_RULES={riseSit:15,evidenceMul:2,grace:.6,stars:[2400,3600,5000],noFail:false,fishOnly:false,noGuard:false};// room 1's sneak-only flags off too (the knock, lure and x6 rules are tested on the Kitchen board)
// windup:false (the default) turns the 0.25 s cone wind-up off, so rule checks time from the sighting itself; the
// wind-up has its own check (windup:true).
// tutorial:false (the default) marks the guided first minute as done (test-pawsibly-vip-tutorial.mjs covers it), so room 1
// plays as the plain Kitchen these checks were written for.
function boot({tutorial=false,windup=false,rules='base',seed=null,lang='en',width=0,height=0,rect={left:0,top:0,width:840,height:588},storedLang='en',navLang='en-US'}={}){
 const nop=()=>{},nodes=new Map(),listeners={},saved={},metrics=[],timers=[];
 if(seed)saved[SAVE]=JSON.stringify(seed);if(storedLang)saved['morrowwish.language']=storedLang;
 const ctx=new Proxy({createLinearGradient:()=>({addColorStop:nop}),measureText:()=>({width:40})},{get(o,k){return o[k]??nop}});
 function element(id){const attrs={};return{id,style:{setProperty:nop},classList:{add:nop,remove:nop,toggle:nop,contains:()=>false},hidden:false,textContent:'',appendChild:nop,replaceChildren(...k){this.kids=k;this.textContent=k.map(n=>n.textContent).join('')},
  setAttribute:(k,v)=>attrs[k]=String(v),getAttribute:k=>attrs[k]??null,attrs,querySelectorAll:()=>[],focus:nop,setPointerCapture:nop,
  addEventListener(type,callback){listeners[id+':'+type]=callback},getContext:()=>ctx,width:840,height:588,getBoundingClientRect:()=>rect}}
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,element(id));return nodes.get(id)},createElement:element,createTextNode:t=>({textContent:t}),querySelector:()=>null,querySelectorAll:()=>[],documentElement:element('html')};
 let current=lang;const i18n={get:()=>current,set:l=>{current=l;i18n.setTo=l}};
 const window={MorrowwishI18n:i18n,arcadeMetric:(name,payload)=>metrics.push([name,payload]),innerWidth:width,innerHeight:height,addEventListener(name,handler){listeners[name]=handler}};
 let frames=0;
 vm.runInNewContext(source,{PAWSIBLY_PACE:Number(process.env.PAWSIBLY_PACE||1),PAWSIBLY_PEN_WARN:Number(process.env.PAWSIBLY_PEN_WARN||0)/* logic checks at pace 1; test-pawsibly-vip-pace.mjs checks the shipped pace */,window,document,performance:{now:()=>1000},navigator:{language:navLang},Date,Math,console,URLSearchParams,location:{search:''},Event:class{constructor(t){this.type=t}},
  localStorage:{getItem:key=>saved[key]??null,setItem:(key,value)=>saved[key]=value,removeItem:key=>delete saved[key]},
  requestAnimationFrame:fn=>{if(frames++===0)fn(1250)},setInterval:()=>1,clearInterval:nop,setTimeout:(fn,ms)=>timers.push({fn,ms}),clearTimeout:nop},{timeout:2500});
 const test=window.__PAWSIBLY_TEST__;if(rules==='base'&&test.stage<=1){Object.assign(test.cfg,BASE_RULES);if(test.stage===0)test.reset()}if(!tutorial)test.skipTutorial();if(!windup)test.cfg.windup=0;
 return {test,s:()=>test.getState(),nodes,listeners,saved,metrics,i18n,timers,el:id=>document.getElementById(id),
  setLang:l=>{current=l;listeners['morrowwish-language-change']({detail:{lang:l}})}};
}
const plain=v=>JSON.parse(JSON.stringify(v));
const results=[];
function check(name,fn){try{fn();results.push(['ok',name])}catch(e){results.push(['FAIL',name,(process.env.FULL?e.stack:e.message.split('\n')[0])])}}
// The owner stands still at (ox,oy) facing `deg` (a long dwell, so only the +-30 degree sweep moves the cone).
function pin(g,ox,oy,deg){const o=g.s().owner;o.x=ox;o.y=oy;o.mode='dwell';o.t=1e9;o.base=deg*Math.PI/180;o.ang=o.base;o.phase=0;o.path=[]}
function place(g,x,y){const c=g.s().cat;c.x=x;c.y=y;c.vx=0;c.vy=0}
function start(g){g.test.input.key('ArrowLeft',true);g.test.input.key('ArrowLeft',false);g.s().started=true}

check('test seam: getState, step, input.drag/release/key, rooms',()=>{
 const g=boot();assert.equal(typeof g.test.getState,'function');assert.equal(typeof g.test.step,'function');
 for(const f of ['drag','release','key'])assert.equal(typeof g.test.input[f],'function');
 assert.equal(g.test.rooms.length,8,'classic ROOMS copied');const s=g.s();
 assert.equal(s.room.en,'Kitchen Caper','one non-tutorial room');assert.ok(s.fish.length>=3&&s.items.length>=3&&s.boxes.length>=1,'fish, shelf items and a box');
 assert.ok(s.grid.some(r=>r.includes('S')),'a sofa');assert.ok(g.test.chores.length>=4&&g.test.chores.length<=6,'4-6 chore stops');
 for(const st of g.test.chores)assert.ok(st.dwell>=1.5&&st.dwell<=3,'dwell 1.5-3 s');
 assert.equal(s.started,false,'nothing runs before the first input');g.test.step(2);assert.equal(s.time,0);
 g.test.input.drag(s.cat.x+1,s.cat.y);assert.equal(s.started,true);assert.deepEqual(plain(g.metrics[0]),['game_start',{level:2}]);
});

check('movement: drag at about 3.5 tiles/s, walls and sofas block, keys steer',()=>{
 const g=boot();const s=g.s();place(g,1.5,0.5);pin(g,9.5,6.5,90);g.test.input.drag(8.5,0.5);g.test.step(1);
 assert.ok(s.cat.x>3.9&&s.cat.x<5.1,'about 3.5 tiles in 1 s with smoothing: '+s.cat.x.toFixed(2));
 place(g,2.5,0.5);g.test.input.drag(2.5,1.6);g.test.step(1);assert.ok(s.cat.y<=1-g.test.cfg.catR+1e-6,'the sofa at (2,1) blocks: '+s.cat.y.toFixed(3));
 g.test.input.release();place(g,0.5,4.5);g.test.input.key('ArrowRight',true);g.test.step(.5);g.test.input.key('ArrowRight',false);
 assert.ok(s.cat.x>1.6,'arrow keys move the cat');const x=s.cat.x;g.test.step(.5);assert.equal(s.cat.x,x,'no keys held: the cat sits still');
});

check('innocent within 0.4 s: slow rise, no +30',()=>{
 const g=boot();const s=g.s();start(g);pin(g,2.5,0.5,0);place(g,4.5,0.5);
 g.test.input.drag(4.9,0.5);g.test.step(.2);assert.equal(s.seen,true,'in the cone');assert.equal(s.susp,0,'no rise during the 0.4 s grace');
 g.test.input.release();g.test.step(1);assert.equal(s.jumped,false,'no Caught in the act');
 {const r=g.test.cfg.riseSit;assert.ok(Math.abs(s.susp-r)<2,'innocent rise about '+r+'/s: '+s.susp.toFixed(2))}
});

check('late: still moving at the end of the 0.6 s grace is caught in the act at once',()=>{
 const g=boot();const s=g.s();start(g);pin(g,2.5,0.5,0);place(g,4.5,0.5);
 g.test.input.drag(4.9,0.5);g.test.step(.58);assert.equal(s.susp,0,'still in grace at 0.58 s');assert.equal(s.done,false);g.test.step(.04);
 assert.ok(s.events.some(e=>e.type==='inTheAct'));assert.equal(s.done,true);assert.equal(s.result.kind,'caught');assert.equal(s.strikes,1);
 assert.ok(s.pops.some(p=>p.text==='Caught in the act!'));
});

check('the 0.6 s grace counts from the sighting: dashing out of the cone still costs +30; a seen moving cat is stared at',()=>{
 const g=boot();const s=g.s();start(g);pin(g,2.5,0.5,0);place(g,4.5,0.5);g.test.input.drag(4.9,0.5);g.test.step(.1);assert.equal(s.seen,true);
 const o=s.owner;assert.equal(o.watch,true,'the owner stares');const ang=o.ang;place(g,4.5,1.6);g.test.step(.05);assert.ok(o.ang>ang,'the cone follows the cat');
 place(g,9.5,6.5);g.test.input.drag(9.5,6.4);s.door={x:-5,y:-5};g.test.step(.1);assert.equal(s.seen,false,'out of view');g.test.step(.5);
 assert.equal(s.jumped,true,'not innocent within 0.6 s of the sighting: +30 anyway');assert.ok(s.susp>=27,'+30, minus the unseen drain: '+s.susp);
 g.test.input.release();pin(g,2.5,0.5,0);place(g,4.5,0.5);g.test.step(g.test.cfg.doubt+.3);assert.equal(o.watch,false,'an innocent cat is stared at only for the doubt');
});

check('suspicion only rises while seen and drains when unseen; boxes hide, walls block the cone',()=>{
 const g=boot();const s=g.s();start(g);pin(g,2.5,0.5,0);place(g,0.5,0.5);s.susp=50;
 g.test.step(1);assert.equal(s.seen,false,'behind the owner');{const d=g.test.cfg.drain;assert.ok(Math.abs(s.susp-(50-d))<.2,'drains about '+d+'/s: '+s.susp.toFixed(2))}
 g.test.step(10);assert.equal(s.susp,0,'drains to zero, never below');
 pin(g,2.5,4.5,90);place(g,2.5,5.5);g.test.step(1);assert.equal(s.seen,false,'the box at (2,5) hides the cat');assert.equal(s.susp,0);
 pin(g,3.5,2.5,90);place(g,3.5,4.5);g.test.step(1);assert.equal(s.seen,false,'the counter at (3,3) blocks the cone');
 pin(g,2.5,0.5,0);place(g,4.5,0.5);g.test.step(1);assert.equal(s.seen,true);assert.ok(s.susp>10,'rises when seen');
});

check('the smarter owner: a sighting that ends at 40+ suspicion sends them to the last-seen spot',()=>{
 const g=boot();const s=g.s();start(g);pin(g,2.5,0.5,0);place(g,4.5,0.5);g.test.input.release();g.test.step(.2);assert.equal(s.seen,true);
 s.susp=45;place(g,4.5,4.5);g.test.step(1/60);assert.equal(s.seen,false,'out of view');
 assert.equal(s.owner.mode,'investigate','owner goes to look');assert.ok(Math.abs(s.owner.noise.x-4.5)<.6&&Math.abs(s.owner.noise.y-0.5)<.6,'at the last-seen spot');
});

check('suspicion 100 means caught, with a recap line naming the moment',()=>{
 const g=boot();const s=g.s();start(g);pin(g,2.5,0.5,0);place(g,4.5,0.5);s.time=41.2;s.susp=95;
 g.test.step(1);assert.equal(s.done,true);assert.equal(s.result.kind,'caught');s.score=5000;assert.equal(s.result.stars,0,'a caught run earns no stars');
 assert.equal(g.test.recap(),'Spotted in the open at 0:41 while sitting still','no landmark: a place the board shows, not the room name');
 assert.equal(g.nodes.get('overlay').hidden,false,'result card shown');assert.equal(g.nodes.get('resultRecap').textContent,g.test.recap());
 assert.ok(g.metrics.some(([n,p])=>n==='cat_caught'&&p.level===2));assert.ok(g.metrics.some(([n,p])=>n==='game_over'&&'stars' in p&&'duration' in p&&'steps' in p&&'bonus' in p));
 g.setLang('zh');assert.equal(g.nodes.get('resultRecap').textContent,'0:41 在空地上被看见（正在装乖）');
});

check('knock: tumble then broken, points x combo, crash noise pulls the owner off the route and back',()=>{
 const g=boot();const s=g.s();start(g);pin(g,8.5,5.5,90);s.combo=3;place(g,4.6,2.5);
 const vase=s.items.find(i=>!i.shelf);g.test.input.drag(5.6,2.5);let fell=false,rot=0,maxZ=0;
 for(let i=0;i<120&&vase.state!=='broken';i++){g.test.step(1/60);if(vase.state==='fall'){fell=true;maxZ=Math.max(maxZ,vase.z);rot=vase.rot}if(vase.state==='fall')g.test.input.release()}
 assert.ok(fell,'it tumbles first');assert.ok(maxZ>0.25&&rot!==0,'with height and rotation');assert.equal(vase.state,'broken','then breaks');
 assert.equal(s.score,300,'100 x combo 3');assert.equal(s.combo,4,'the unseen knock adds to the combo');
 assert.ok(g.metrics.some(([n])=>n==='cat_vase'));
 const o=s.owner;assert.equal(o.mode,'investigate','the crash draws the owner');assert.ok(Math.hypot(o.noise.x-vase.x,o.noise.y-vase.y)<.01);
 place(g,0.5,6.5);for(let i=0;i<600&&o.mode==='investigate';i++)g.test.step(1/60);
 assert.equal(o.mode,'look','reaches the noise and looks around');assert.ok(Math.hypot(o.x-vase.x,o.y-vase.y)<1.05,'at the noise');
 g.test.step(2.05);assert.equal(o.mode,'walk','after about 2 s, back on the chore route');assert.ok(o.path.length>0);
});

check('shelf items: bumping the counter knocks the item off onto the floor',()=>{
 const g=boot();const s=g.s();start(g);pin(g,9.5,0.5,0);place(g,3.5,2.5);const it=s.items.find(i=>i.shelf&&Math.floor(i.x)===3&&Math.floor(i.y)===3);
 g.test.input.drag(3.5,3.4);for(let i=0;i<40&&it.state==='shelf';i++)g.test.step(1/60);g.test.input.release();assert.equal(it.state,'fall');g.test.step(1.5);
 assert.equal(it.state,'broken');assert.deepEqual([Math.floor(it.x),Math.floor(it.y)],[3,4],'lands on the far side of the counter');
});

check('combo: +1 per unseen steal, x5 cap, reset when spotted even if innocent',()=>{
 const g=boot();const s=g.s();start(g);pin(g,9.5,0.5,0);
 const fish=s.fish.slice().sort((a,b)=>a.x-b.x||a.y-b.y);const take=f=>{place(g,f.x-.4,f.y);g.test.input.drag(f.x,f.y);g.test.step(.3);g.test.input.release();g.test.step(.05)};
 take(fish[0]);assert.equal(s.score,150);assert.equal(s.combo,2);take(fish[1]);assert.equal(s.score,450,'150 x 2');assert.equal(s.combo,3);
 pin(g,2.5,0.5,0);place(g,4.5,0.5);g.test.step(.1);assert.equal(s.seen,true);assert.equal(s.combo,1,'spotted while innocent still resets');
 pin(g,9.5,0.5,0);g.test.step(.1);take(fish[2]);assert.equal(s.score,600,'x1 after the reset');assert.equal(s.combo,1,'not unseen since the last action: no +1');
 take(fish[3]);assert.equal(s.score,750);assert.equal(s.combo,2,'unseen since the last steal: +1');
 s.combo=5;s.clean=true;s.fish.push({x:0.5,y:6.5,taken:false});take(s.fish[4]);assert.equal(s.combo,5,'capped at x5');
 assert.ok(g.metrics.filter(([n,p])=>n==='cat_fish'&&p.level===2&&'score' in p).length>=4);
});

check('the cat flap stays shut until 3 fish (classic rule)',()=>{
 const g=boot();const s=g.s();start(g);pin(g,0.5,0.5,180);s.got=2;place(g,8.6,6.5);
 g.test.input.drag(9.7,6.5);g.test.step(1);assert.equal(s.done,false,'2 fish: the flap is shut');
 assert.equal(s.note?.k,'flapLocked');assert.match(g.test.coach(),/3 fish open the cat flap/,'and says so in the coach row');
});

check('the cat flap ends the run with x1.5',()=>{
 const g=boot({seed:{cat:2,unlocked:5,best:{'room-0':{stars:3}},stats:{fish:7},achievements:{x:1}}});const s=g.s();start(g);pin(g,0.5,0.5,180);s.score=1700;s.got=3;place(g,8.6,6.5);
 g.test.input.drag(9.7,6.5);g.test.step(1);assert.equal(s.done,true);assert.equal(s.result.kind,'escape');assert.equal(s.result.score,2550);
 assert.ok(g.metrics.some(([n,p])=>n==='cat_level_won'&&p.score===2550));assert.ok(g.metrics.some(([n,p])=>n==='game_complete'&&p.score===2550&&p.stars===1&&p.bonus===0));
 assert.match(g.nodes.get('resultRecap').textContent,/Room time \d+:\d\d · out the cat flap: 1700 × 1\.5\. Time bonus: take and break everything first\./,'a 0 time bonus says how to earn one');
 const st=JSON.parse(g.saved[SAVE]);assert.equal(st.cat,2);assert.equal(st.unlocked,5);assert.deepEqual(st.best,{'room-0':{stars:3}});assert.deepEqual(st.stats,{fish:7});
 assert.deepEqual(st.achievements,{x:1},'every classic field kept');assert.deepEqual(plain(st.act.best['room-1']),{score:2550,stars:1,badges:['unseen']},'save.act.best[room] (never seen: the Unseen badge)');
 g.nodes.get('retryResult').onclick();assert.equal(g.s().done,false,'Retry starts a fresh run');assert.ok(g.metrics.some(([n])=>n==='game_retry'));
});

check('careless loses: keeping on moving through a sighting is caught at once, even at low suspicion',()=>{
 const f=boot();const u=f.s();start(f);u.susp=0;pin(f,2.5,0.5,0);place(f,4.5,0.5);f.test.input.drag(6.5,0.5);
 for(let i=0;i<60&&!u.done;i++)f.test.step(1/60);assert.equal(u.done,true);assert.equal(u.result.kind,'caught');assert.equal(u.strikes,1);assert.equal(u.result.recap.moving,true);
});

check('a flick is not innocence: a 0.1 s lift then moving on is a strike; the sighting clears only after 0.3 s sat still',()=>{
 const g=boot();const s=g.s();start(g);assert.equal(g.test.cfg.sitHold,.3);
 pin(g,2.5,0.5,0);place(g,4.5,0.5);g.test.input.drag(6.5,0.5);g.test.step(.2);assert.equal(s.seen,true);
 g.test.input.release();g.test.step(.1);g.test.input.drag(6.5,0.5);g.test.step(.4);assert.equal(s.strikes,1,'flick then go: struck');assert.equal(s.result.kind,'caught');
 const h=boot();const t=h.s();start(h);pin(h,2.5,0.5,0);place(h,4.5,0.5);h.test.input.drag(6.5,0.5);h.test.step(.5);h.test.input.release();h.test.step(.3);
 assert.equal(t.pending,null,'sat 0.3 s, past the grace: cleared');h.test.input.drag(6.5,0.5);h.test.step(.3);assert.equal(t.strikes,0,'moving after a real sit is no strike');
 const k=boot();const u=k.s();start(k);pin(k,2.5,0.5,0);place(k,4.5,0.5);k.test.input.drag(6.5,0.5);k.test.step(.5);k.test.input.release();k.test.step(.2);k.test.input.drag(6.5,0.5);k.test.step(.05);
 assert.equal(u.strikes,1,'sat only 0.2 s, moved after the grace: struck');
});
check('the 0.3 s sit is visible: a pending sighting tags the cat "Let go!" while moving, "Hold still…" while sitting, then "innocent"',()=>{
 const g=boot();const s=g.s();start(g);pin(g,2.5,0.5,0);place(g,4.5,0.5);assert.equal(g.test.catTag(),'innocent','unseen, still and 2 tiles from the owner: it reads innocent (pawsibly-10 A12)');
 g.test.input.drag(6.5,0.5);g.test.step(.2);assert.notEqual(s.pending,null);assert.equal(g.test.catTag(),'letGo');
 g.test.input.release();g.test.step(.1);assert.notEqual(s.pending,null,'0.1 s sat: still pending');assert.equal(g.test.catTag(),'holdStill');
 assert.equal(g.test.strings.en.holdStill,'Hold still…');assert.equal(g.test.strings.zh.holdStill,'别动…');assert.equal(g.test.strings.en.letGo,'Stop!');assert.equal(g.test.strings.zh.letGo,'快停下！');
 g.test.step(.25);assert.equal(s.pending,null,'cleared after 0.3 s');assert.equal(g.test.catTag(),'innocent');
});
check('careful play is not struck: letting go 0.5 s after a sighting (a human reaction) costs no strike',()=>{
 assert.equal(boot().test.cfg.grace,.6);
 const g=boot();const s=g.s();start(g);
 for(let k=0;k<4;k++){pin(g,9.5,6.5,90);place(g,0.5,0.5);g.test.input.release();g.test.step(1);
  pin(g,2.5,0.5,0);place(g,4.5,0.5);g.test.input.drag(6.5,0.5);g.test.step(.5);g.test.input.release();g.test.step(.3)}
 assert.equal(s.sightings,4);assert.equal(s.strikes,0);assert.equal(s.done,false);
});

check('the cat flap stays shut while the owner is suspicious or watching, then opens',()=>{
 const g=boot();const s=g.s();start(g);const C=g.test.cfg;pin(g,0.5,0.5,180);s.got=3;s.score=1600;s.susp=C.flapCalm+15;place(g,8.6,6.5);
 g.test.input.drag(9.6,6.5);g.test.step(.5);assert.equal(s.done,false,'too suspicious: shut');
 assert.match(g.test.coach(),/Too suspicious: hide and wait for it to drop/,'and says so in the coach row');
 g.test.input.release();for(let i=0;i<60*8&&!s.done;i++)g.test.step(1/60);assert.equal(s.done,true,'opens once suspicion drains');assert.equal(s.result.kind,'escape');
 assert.ok(s.result.recap.t>=2,'not before the drain');
 const h=boot();const t=h.s();start(h);pin(h,9.5,4.5,90);t.got=3;t.score=1600;t.susp=0;place(h,9.5,6.5);h.test.step(.1);assert.equal(t.seen,true);
 assert.equal(t.done,false,'seen on the flap: shut');pin(h,0.5,0.5,180);h.test.step(.1);assert.equal(t.done,false,'the sighting is not cleared yet (0.3 s sit)');h.test.step(.25);assert.equal(t.done,true,'out of sight, calm, sat still: through');
 // Spotted moving, then onto the flap out of sight inside the grace: shut, and still moving at the end of the grace is a strike.
 const d=boot();const u=d.s();start(d);u.got=3;u.score=1600;u.susp=0;pin(d,2.5,0.5,0);place(d,4.5,0.5);d.test.input.drag(4.9,0.5);d.test.step(.1);assert.equal(u.seen,true);
 pin(d,0.5,0.5,180);place(d,9.5,6.5);d.test.input.drag(9.5,6.4);d.test.step(.1);assert.equal(u.seen,false);assert.notEqual(u.pending,null);assert.equal(u.done,false,'in the grace: shut');
 for(let i=0;i<60&&!u.done;i++)d.test.step(1/60);assert.equal(u.result.kind,'caught','kept moving: caught in the act');
 // The same, but letting go on the flap: the grace clears and the cat slips out.
 const e=boot();const v=e.s();start(e);v.got=3;v.score=1600;v.susp=0;pin(e,2.5,0.5,0);place(e,4.5,0.5);e.test.input.drag(4.9,0.5);e.test.step(.1);
 pin(e,0.5,0.5,180);place(e,9.5,6.5);e.test.input.release();e.test.step(.35);assert.equal(v.done,true);assert.equal(v.result.kind,'escape');
});

check('no dead copy: the two-strike warning, the "barely" title and the trust-again flap line are gone (one strike is out)',()=>{
 const g=boot();for(const l of ['en','zh'])for(const k of ['strike','titleBarely','flapTrust'])assert.equal(g.test.strings[l][k],undefined,l+'.'+k);
 assert.equal(g.test.cfg.strikes,undefined);
});

check('the result title never says "Clean getaway!" after a sighting or a caught-in-the-act',()=>{
 const run=(sightings,strikes,lang)=>{const g=boot({lang,storedLang:lang});const s=g.s();start(g);pin(g,0.5,0.5,180);s.got=3;s.score=1600;s.sightings=sightings;s.strikes=strikes;place(g,8.6,6.5);
  g.test.input.drag(9.6,6.5);for(let i=0;i<60&&!s.done;i++)g.test.step(1/60);assert.equal(s.result.kind,'escape');return g.nodes.get('resultTitle').textContent};
 assert.equal(run(0,0,'en'),'Clean getaway!');assert.equal(run(2,0,'en'),'Out the cat flap!');
 assert.equal(run(0,0,'zh'),'完美开溜！');assert.equal(run(2,0,'zh'),'从猫门溜走！');
});

// Boot straight into stage i (0-7) with everything unlocked.
const bootStage=(i,o={})=>boot({seed:{act:{unlocked:7,stage:i}},...o});
check('content: two days x four classic rooms, each with its own chore route and twist; Day 2 is a warier owner',()=>{
 const g=boot();const S=g.test.stages.slice(0,8);assert.equal(g.test.stages.length,9,'8 stages + the daily room');assert.deepEqual(plain(S.map(s=>s.room)),[1,2,3,4,1,2,3,4]);assert.deepEqual(plain(S.map(s=>s.day)),[1,1,1,1,2,2,2,2]);
 assert.deepEqual(plain(S.slice(0,4).map(s=>s.twist)),['','noise','nap','creak']);
 const routes=new Set(S.map(s=>JSON.stringify(s.chores.map(c=>[c.x,c.y]))));assert.equal(routes.size,8,'every stage has its own route');
 for(let i=0;i<8;i++){const h=bootStage(i),s=h.s();assert.equal(h.test.stage,i);
  for(const c of S[i].chores)assert.ok(s.grid[c.y][c.x]!=='#'&&s.grid[c.y][c.x]!=='S','stop on the floor');
  assert.ok(h.test.route().line.length>=1);h.test.draw(1000);assert.equal(s.fish.length+s.queue.length>=4,true);
  const C=h.test.cfg;if(S[i].day===2&&(S[i].d2==='dog'||S[i].door2)){assert.ok(C.ownerSpeed>2&&C.hurry>3,'still the quicker Day 2 owner');assert.equal(C.time,110,'dog / door rooms: 110 s (D49, D50)');assert.equal(C.doubt,1.2);assert.equal(C.cone,S[i].door2?70:76)}
  else if(S[i].day===2){assert.ok(C.cone>70&&C.range>3.6&&C.ownerSpeed>2&&C.doubt>1.2,'warier');assert.equal(C.time,90,'Day 2: 90 s like Day 1 rooms 3-4 (Q3 clock)');assert.equal(C.doubt,1.4,'Day 2 doubt')}else{assert.equal(C.cone,70);assert.equal(C.time,90);assert.equal(C.doubt,1.2)}}
});

check('rooms 4-8 are longer: 2 fish out at a time, each one taken brings the next out across the room; 6 of 8 open the flap; rooms 1-3 keep 3 fish',()=>{
 for(const i of [0,1,2]){const h=bootStage(i,{rules:'room'}),s=h.s();assert.equal(h.test.cfg.need,3);assert.equal(s.queue.length,0);assert.equal(h.test.cfg.out,undefined)}
 const g=bootStage(3,{rules:'room'}),s=g.s(),C=g.test.cfg;assert.equal(C.need,6);assert.equal(C.out,2);assert.equal(s.fish.length,2);assert.equal(s.queue.length,6);assert.deepEqual([...C.stars],[3000,5600,8400]);
 start(g);s.owner.mode='nap';s.owner.t=1e9;const f=s.fish[0];place(g,f.x,f.y);g.test.step(1/60);assert.equal(f.taken,true);assert.equal(s.fish.length,3,'the next fish came out');assert.equal(s.queue.length,5);
 const n=s.fish[2],d=Math.hypot(n.x-s.cat.x,n.y-s.cat.y);for(const q of s.queue)assert.ok(Math.hypot(q.x-s.cat.x,q.y-s.cat.y)<=d+1e-9,'it is the farthest queued spot');
 assert.ok(s.events.some(e=>e.type==='fishOut'));
 // 5 fish and plenty of points: still shut; the 6th opens it.
 s.got=5;s.score=5000;s.susp=0;place(g,s.door.x+.5,s.door.y+.5);g.test.step(.1);assert.equal(s.done,false);assert.equal(g.test.coach(),'6 fish open the cat flap','the hint takes the coach row');assert.equal(g.el('todo').getAttribute('aria-label'),'Fish 5/6 · points ✓ · then the cat flap','the goal stays in the strip');
 s.got=6;g.test.step(.1);assert.equal(s.result?.kind,'escape');
 g.test.step(0);const z=bootStage(6,{lang:'zh',storedLang:'zh',rules:'room'});z.test.step(.1);assert.equal(z.el('todo').getAttribute('aria-label'),'鱼 0/6 · 分 0/2000 · 然后去猫门');
});

check('decoy: a crash sends the owner to check it, and fish taken meanwhile score x2 (a sighting search does not count); first time, a hint',()=>{
 const g=bootStage(1,{rules:'room'}),s=g.s();start(g);const it=s.items.find(i=>!i.shelf);g.test.step(1/60);
 // the crash: shatter the floor item far from the cat
 place(g,it.x+.3,it.y);for(let i=0;i<120&&it.state!=='broken';i++)g.test.step(1/60);assert.equal(it.state,'broken');assert.equal(s.owner.mode,'investigate');assert.equal(s.owner.lure,true);
 assert.equal(s.note?.k,'lureHint','first-time hint');assert.match(g.test.coach(),/^They went to check the crash\. Grab a fish now: ×2!(\n|$)/);assert.equal(JSON.parse(g.saved[SAVE]).act.lureHint,1);
 const f=s.fish.find(q=>!q.taken),c0=s.combo,sc=s.score;place(g,f.x,f.y);g.test.step(1/60);assert.equal(f.taken,true);assert.equal(s.score-sc,150*c0*2,'double');assert.equal(s.decoys,1);
 assert.ok(s.pops.some(p=>p.text==='Decoy! ×2'));
 // a sighting search is not a decoy
 const h=bootStage(1,{rules:'room'}),t=h.s();start(h);h.test.step(1/60);t.owner.mode='investigate';t.owner.lure=false;const q=t.fish[0],sc2=t.score;place(h,q.x,q.y);h.test.step(1/60);assert.equal(t.score-sc2,150*1,'no double');assert.equal(t.decoys,0);
 // the hint shows once per save
 const k=bootStage(1,{rules:'room',seed:{act:{unlocked:7,stage:0,lureHint:1}}}),u=k.s();start(k);const it2=u.items.find(i=>!i.shelf);place(k,it2.x+.3,it2.y);for(let i=0;i<120&&it2.state!=='broken';i++)k.test.step(1/60);
 assert.equal(u.pops.some(p=>/check the crash/.test(p.text)),false);
});

check('badges: an escape earns Unseen / Decoy / Clean sweep, kept per room in the save; the card names the next one; the room list counts them',()=>{
 const g=boot(),s=g.s();start(g);pin(g,0.5,0.5,180);s.got=3;s.score=1600;s.decoys=1;place(g,8.6,6.5);g.test.input.drag(9.6,6.5);for(let i=0;i<60&&!s.done;i++)g.test.step(1/60);
 assert.equal(s.result.kind,'escape');assert.deepEqual(plain(s.result.badges),['unseen','decoy']);assert.deepEqual(plain(JSON.parse(g.saved[SAVE]).act.best['room-1'].badges),['unseen','decoy']);
 assert.equal(g.nodes.get('resultBadges').hidden,false);assert.match(g.nodes.get('resultBadges').textContent,/^✓ Unseen \(new\)   ✓ Decoy \(new\)   ○ Clean sweep\nNext badge: take every fish, break everything, then escape\.\nNext cat: Mochi, 1 more badge to go!$/,'a new player (rooms 1-4) is not told about room 8');assert.equal(g.nodes.get('dailyResult').hidden,true,'no daily button while it is locked');
 {const kids=g.nodes.get('resultBadges').kids;if(kids)assert.deepEqual(kids.filter(k=>k.className).map(k=>k.className),['act-badge got','act-badge got','act-badge todo'],'earned and unearned badges look different')}
 // a later, lower run keeps the badges and adds a new one; a caught run shows no badge line
 const h=boot({seed:{act:{unlocked:1,stage:0,best:{'room-1':{score:9000,stars:3,badges:['decoy']}}}}}),t=h.s();start(h);pin(h,0.5,0.5,180);t.got=3;t.score=1600;place(h,8.6,6.5);h.test.input.drag(9.6,6.5);for(let i=0;i<60&&!t.done;i++)h.test.step(1/60);
 assert.deepEqual(plain(JSON.parse(h.saved[SAVE]).act.best['room-1']),{score:9000,stars:3,badges:['unseen','decoy']});assert.match(h.nodes.get('resultBadges').textContent,/^✓ Unseen \(new\)   ✓ Decoy   ○ Clean sweep/);
 const z=boot({lang:'zh',storedLang:'zh'}),u=z.s();start(z);u.susp=99;pin(z,u.cat.x-1,u.cat.y,0);z.test.step(1);assert.equal(u.result.kind,'caught');assert.equal(z.nodes.get('resultBadges').hidden,false,'a caught card still names the next cat');assert.match(z.nodes.get('resultBadges').textContent,/^下一只猫：糯米，还差 3 枚徽章。$/);
 assert.equal(z.test.strings.zh.next_decoy,'下一枚徽章：打碎东西引开主人，趁机偷鱼。');
});

check('Next room: an escape unlocks and offers the next stage; a caught run does not',()=>{
 const g=boot();let s=g.s();start(g);assert.equal(g.test.unlocked(),0);pin(g,0.5,0.5,180);s.got=3;s.score=1600;place(g,8.6,6.5);g.test.input.drag(9.6,6.5);
 for(let i=0;i<60&&!s.done;i++)g.test.step(1/60);assert.equal(s.result.kind,'escape');assert.equal(g.nodes.get('nextResult').hidden,false,'Next shown');
 assert.equal(g.test.unlocked(),1);assert.equal(JSON.parse(g.saved[SAVE]).act.unlocked,1,'saved');
 g.nodes.get('nextResult').onclick();assert.equal(g.test.stage,1);s=g.s();assert.equal(s.done,false);assert.equal(s.twist,'noise');assert.equal(JSON.parse(g.saved[SAVE]).act.stage,1);
 assert.match(g.nodes.get('roomTag').textContent,/^Room 2 · The Laundry Incident$/);
 // Room 2 cannot be lost: full suspicion is a close call there, with no result card.
 start(g);s.susp=99;pin(g,s.cat.x-1,s.cat.y,0);g.test.step(2);assert.equal(s.result,null,'(2 s: the 0.6 s tell comes first)');assert.ok(!s.events.some(e=>e.type==='closeCall'),'a sitting cat never fills suspicion in rooms 1-3');assert.ok(s.susp<100,'never full while sitting: '+s.susp);
 const c3=bootStage(4);const t3=c3.s();start(c3);t3.susp=99;pin(c3,t3.cat.x-1,t3.cat.y,0);c3.test.step(2);assert.equal(t3.result.kind,'caught');assert.equal(c3.nodes.get('nextResult').hidden,true,'no Next after a caught run');
 const h=boot({seed:{act:{unlocked:1,stage:5}}});assert.equal(h.test.stage,1,'a locked stage in the save falls back to the highest unlocked');
});

check('vacuum: it patrols, the cat cannot pass it, a bump is heard, and its hum covers a crash next to it',()=>{
 const g=bootStage(5);const s=g.s();start(g);pin(g,0.5,6.5,270);const v=s.vacuum;assert.ok(v);const x0=v.x,y0=v.y;g.test.step(1);assert.ok(Math.hypot(v.x-x0,v.y-y0)>.9,'moves about 1.1 tiles/s');
 place(g,v.x-1.2,v.y);g.test.input.drag(v.x+1,v.y);for(let i=0;i<40;i++)g.test.step(1/60);g.test.input.release();
 assert.ok(Math.hypot(s.cat.x-v.x,s.cat.y-v.y)>=g.test.cfg.vacR,'pushed back');assert.ok(s.events.some(e=>e.type==='bump'));assert.equal(s.owner.mode,'investigate','the bump is heard');
 const h=bootStage(5),t=h.s();start(h);pin(h,0.5,6.5,270);const it=t.items.find(i=>!i.shelf);t.vacuum.x=it.x+1;t.vacuum.y=it.y;h.test.cfg.vacSpeed=0;
 place(h,it.x-.6,it.y);h.test.input.drag(it.x+.3,it.y);for(let i=0;i<120&&it.state!=='broken';i++){h.test.step(1/60);if(it.state==='fall')h.test.input.release()}
 assert.equal(it.state,'broken');assert.ok(t.events.some(e=>e.type==='hummed'));assert.ok(!t.events.some(e=>e.type==='noise'),'no noise: the owner is not drawn');assert.equal(t.owner.mode,'dwell');
});

check('nap: the napping owner sees nothing, wakes at a crash or when brushed past, and naps again on the route',()=>{
 const g=bootStage(2);const s=g.s();start(g);const o=s.owner;assert.equal(o.mode,'nap');place(g,o.x+1.5,o.y);g.test.step(.2);assert.equal(s.seen,false,'asleep: no sight');
 g.test.noise(o.x+2,o.y+2);assert.equal(o.mode,'investigate','a crash wakes them');assert.ok(s.events.some(e=>e.type==='wake'));
 const h=bootStage(2),t=h.s();start(h);const p=t.owner;place(h,p.x-1.6,p.y+.5);h.test.input.drag(p.x+.2,p.y+.6);for(let i=0;i<30&&p.mode==='nap';i++)h.test.step(1/60);assert.equal(p.mode,'look','brushing past wakes them');
 const k=bootStage(2),u=k.s();start(k);place(k,0.5,6.5);k.test.step(4);assert.equal(u.owner.mode!=='nap',true,'the first nap ends');
 const n=k.test.chores.findIndex(c=>c.nap);let napped=false;for(let i=0;i<60*60&&!napped;i++){k.test.step(1/60);place(k,0.5,6.5);if(u.owner.mode==='nap')napped=true}
 assert.ok(napped,'back to the nap stop');assert.equal(u.owner.stop,n);
});

check('creaky floorboards: stepping on one is heard every time (not while standing on it)',()=>{
 const g=bootStage(3);const s=g.s();start(g);pin(g,9.5,6.5,90);const b=s.creaks[0];place(g,b.x-.5,b.y+.5);g.test.input.drag(b.x+.5,b.y+.5);
 for(let i=0;i<30;i++)g.test.step(1/60);assert.equal(s.events.filter(e=>e.type==='creak').length,1);assert.equal(s.owner.mode,'investigate');
 g.test.step(2);assert.equal(s.events.filter(e=>e.type==='creak').length,1,'standing on it: once');
 g.test.input.drag(b.x-.5,b.y+.5);g.test.step(.6);g.test.input.drag(b.x+.5,b.y+.5);g.test.step(.6);assert.equal(s.events.filter(e=>e.type==='creak').length,2,'stepping on again: heard again');
});

check('the goal is on screen in the opening, with the controls (first room) or the room twist; after the first move the goal line stays (under the board)',()=>{
 const g=boot({seed:{act:{turnSeen:1}}});const s=g.s();const coach=g.nodes.get('coach');const cls=new Set();coach.classList={toggle:(c,on)=>{if(on)cls.add(c);else cls.delete(c)},add(){},remove(){},contains:c=>cls.has(c)};
 g.test.step(1);assert.equal(coach.textContent,'Tap to walk · Stop to act innocent','before the first move: one line');assert.equal(cls.has('off'),false);
 start(g);g.test.step(.1);assert.equal(g.el('todo').hidden,false,'Kitchen: the to-do strip after the first move (plan rev 3)');assert.equal(coach.hidden,true);assert.equal(g.el('todo').getAttribute('aria-label'),'Fish 0/3 · points 0/1600 · then the cat flap','with the goal for a screen reader');
 {const r=boot({rules:'room',seed:{act:{turnSeen:1}}});start(r);r.test.step(.1);assert.equal(r.el('todo').getAttribute('aria-label'),'Fish 0/3 · then the cat flap','room 1 (sneak only): fish, then the flap')}
 const h=boot({rules:'room',seed:{act:{unlocked:7,stage:1,turnSeen:1}}}),c2=h.nodes.get('coach'),k=new Set();c2.classList={toggle:(c,on)=>{if(on)k.add(c);else k.delete(c)},add(){},remove(){},contains:c=>k.has(c)};
 h.test.step(.1);assert.equal(c2.textContent,h.test.strings.en.hint_noise,'room 2: one line, its one new thing');assert.equal(k.has('off'),false);
 start(h);h.test.step(.1);assert.equal(c2.textContent,h.test.strings.en.intro_noise,'the room\'s new rule comes at the first move, alone in the row');
 {const q=boot({rules:'room',seed:{act:{unlocked:7,stage:3,turnSeen:1}}});q.test.step(.1);assert.equal(q.nodes.get('coach').textContent,q.test.strings.en.intro_caught,'room 4: its one new rule (being caught)')}
 {const q=bootStage(4,{rules:'room'});start(q);q.test.step(.1);assert.equal(q.test.coach().split('\n')[0],q.test.strings.en.intro_evidence,'the evidence rule is taught where it starts (room 5)')}
 h.test.step(6.5);assert.equal(c2.textContent,h.test.strings.en.intro_noise,'C1 (pace spec v2): the rule stays past 6 s until the player has crashed something');h.s().broken=1;h.test.step(.1);assert.equal(h.el('todo').hidden,false,'then the to-do strip alone');assert.equal(c2.hidden,true);
 const d=bootStage(5);d.test.step(.1);assert.match(d.nodes.get('coach').textContent,/^Room 6 · Arms full: the basket blocks half their view$/);
});

check('touch: the target is lifted 44 CSS px above the finger while the cat is far, and is the finger itself up close; a mouse drags to the pointer',()=>{
 // Where the cat heads on the first step tells where the target is (board CSS px = world px here: 840x588).
 // A drag starts once the pointer has moved more than 12 px (here 20 px sideways, which leaves the lift alone).
 const at=(type,x,y,catDx,catDy)=>{const h=boot(),t=h.s();place(h,(x-catDx)/84,(y-catDy)/84);h.listeners['board:pointerdown']({pointerId:1,pointerType:type,clientX:x+20,clientY:y});h.listeners['board:pointermove']({pointerId:1,pointerType:type,clientX:x,clientY:y});const y0=t.cat.y;h.test.step(1/60);return t.cat.y-y0};
 assert.ok(at('touch',630,300,-150,30)<0,'touch, cat 1.8 tiles away and 30 px above the finger: the lifted target (44 px up) is above it: it moves up');
 assert.ok(at('mouse',630,300,-150,30)>0,'mouse: the target is the pointer: it moves down to it');
 assert.ok(at('touch',630,300,0,30)>0,'touch, cat 30 px above the finger: up close the target is the finger: it moves down onto it');
 // A tap on a fish walks the cat onto it and takes it (no lift: a tap routes to the tapped tile).
 const h=boot(),t=h.s();start(h);t.owner.mode='nap';const f=t.fish.find(q=>Math.hypot(q.x-t.cat.x,q.y-t.cat.y)<3.5)||t.fish[0];place(h,f.x-2,f.y);
 h.listeners['board:pointerdown']({pointerId:1,pointerType:'touch',clientX:f.x*84,clientY:f.y*84});h.listeners['board:pointerup']({pointerId:1,pointerType:'touch',clientX:f.x*84,clientY:f.y*84});for(let i=0;i<180&&!f.taken;i++)h.test.step(1/60);
 assert.equal(f.taken,true,'a tap on the fish takes it');
});

check('HUD goal chip: one stable line with both counts (fish n/3 and points p/needed), open when both are met; zh too',()=>{
 const g=boot(),t=g.s(),cls=new Set(),el=g.nodes.get('hudGoal')||g.el('hudGoal');el.classList={toggle:(c,on)=>{if(on)cls.add(c);else cls.delete(c)},add(){},remove(){},contains:c=>cls.has(c)};
 start(g);t.owner.mode='nap';g.test.step(1/60);assert.equal(el.textContent,'Fish 0/3 · 0/1600 pts');assert.equal(el.getAttribute('aria-label'),'Cat flap: Fish 0/3 · 0/1600 pts');
 t.got=2;g.test.step(1/60);assert.equal(el.textContent,'Fish 2/3 · 0/1600 pts');assert.equal(cls.has('open'),false);
 t.got=3;t.score=0;g.test.step(1/60);assert.equal(el.textContent,'Fish 3/3 · 0/1600 pts','3 fish but not enough points: same wording');assert.equal(el.getAttribute('aria-label'),'Cat flap: 1600 more points needed');
 t.score=700;g.test.step(1/60);assert.equal(el.textContent,'Fish 3/3 · 700/1600 pts');
 t.score=1600;g.test.step(1/60);assert.equal(el.textContent,'Fish 3/3 · pts ✓','met: a check, not a clamped number under a larger score');assert.equal(cls.has('open'),true);
 g.setLang('zh');g.test.step(1/60);assert.equal(el.textContent,'鱼 3/3 · 分 ✓');t.score=0;t.got=1;g.test.step(1/60);assert.equal(el.textContent,'鱼 1/3 · 分 0/1600');
});

check('Day 1 rooms 1-3 are forgiving (DIFFICULTY.md): sitting seen and next to breakage adds nothing; no evidence; Laundry flap bar 1200; all give 0.9 s',()=>{
 const k=bootStage(0,{rules:'room'}),c=k.test.cfg;assert.equal(c.riseSit,0);assert.equal(c.evidenceMul,1);assert.equal(c.grace,.9);assert.deepEqual([...c.stars],[1500,2000,2600],'Kitchen: a clean tutorial clear (about 2,625) is 3 stars; 3 fish alone (1,200) do not open the flap');assert.equal(c.noFail,true);assert.equal(c.fishOnly,true,'room 1: the flap opens on fish alone');assert.equal(c.noGuard,true);assert.equal(k.test.shortBy(),0);
 const s=k.s();start(k);const it=s.items.find(i=>!i.shelf);it.state='broken';place(k,it.x+.5,it.y);pin(k,s.cat.x-2,s.cat.y,0);k.test.step(3);
 assert.equal(s.seen,true);assert.equal(Math.round(s.susp),0,'Kitchen: frozen in view next to the mess for 3 s: no suspicion');assert.equal(s.pops.some(p=>p.text==='Right next to the mess!'),false);
 const l=bootStage(1,{rules:'room'}),d=l.test.cfg;assert.equal(d.riseSit,0,'room 2 adds only the noise lesson');{const q=bootStage(2,{rules:'room'}).test.cfg;assert.equal(q.noFail,true,'room 3 cannot be lost');assert.equal(q.riseSit,0);assert.equal(q.need,3)}assert.equal(d.evidenceMul,1);assert.equal(d.grace,.9);assert.deepEqual([...d.stars],[1800,3000,4400]);assert.equal(d.noFail,true);
 start(l);l.test.step(.1);assert.equal(l.el('todo').getAttribute('aria-label'),'Fish 0/3 · points 0/1200 · then the cat flap');
 // Moving in view past 0.9 s is caught in the act, which in rooms 1-3 is a close call (star 3 lost, the run goes on); 0.7 s then still is not.
 const m=bootStage(0,{rules:'room'}),u=m.s();start(m);pin(m,2.5,0.5,0);place(m,4.5,0.5);m.test.input.drag(6.5,0.5);m.test.step(.7);m.test.input.release();m.test.step(.5);assert.equal(u.strikes,0,'700 ms reaction: no strike');
 const n=bootStage(0,{rules:'room'}),v=n.s();start(n);pin(n,2.5,0.5,0);place(n,4.5,0.5);n.test.input.drag(6.5,0.5);n.test.step(1);assert.equal(v.result,null,'never stopping is not a fail in room 1');assert.ok(v.events.some(e=>e.type==='inTheAct')&&v.events.some(e=>e.type==='closeCall'),'it is a close call');assert.equal(v.star3Lost,true,'and costs star 3');
 // Room 4 (director 06:37Z, softened; first-play fix): being caught is its one new rule, so no clock (noClock) until room 5; 6 fish and creaks; sitting seen, evidence and the reaction time as room 3.
 {const b=bootStage(3,{rules:'room'}).test.cfg;assert.equal(b.noFail,false);assert.equal(b.noClock,true,'room 4: no clock');assert.equal(bootStage(4,{rules:'room'}).test.cfg.noClock,undefined,'room 5: the clock');assert.equal(b.time,90);assert.equal(b.need,6);assert.equal(b.riseSit,0);assert.equal(b.evidenceMul,1);assert.equal(b.grace,.9);assert.ok(!b.fishOnly&&!b.noGuard)}
check('review B1: room 4 (no clock) never soft-locks: every fish at combo 1, no lure, then nothing left to knock over: the flap opens, with a star',()=>{
 const g=bootStage(3,{rules:'room'}),s=g.s(),C=g.test.cfg;start(g);pin(g,0.5,0.5,180);assert.equal(C.noClock,true);assert.equal(C.noFail,false);
 for(const f of s.fish)f.taken=true;s.queue.length=0;s.got=C.need;s.decoys=0;s.score=150*8;assert.ok(s.guard&&!s.guard.taken,'scenario: the guarded fish is never lured');
 assert.ok(g.test.shortBy()>0,'items still standing: the points gate holds');for(const it of s.items)it.state='broken';s.score+=100*s.items.length;
 assert.ok(s.score<Math.ceil(C.stars[0]/C.flap),'scenario: combo-1 points ('+s.score+') are under the gate');assert.equal(g.test.shortBy(),0,'nothing left to knock over: no points gate');
 s.susp=0;place(g,s.door.x+.5,s.door.y+.5);g.test.step(.5);assert.equal(s.result?.kind,'escape','out the flap');assert.ok(s.result.stars>=1,'a lifted escape keeps a star');
});
 // Day 2 (room 5 on): the base rules.
 {const b=bootStage(4,{rules:'room'}).test.cfg;assert.equal(b.riseSit,15);assert.equal(b.evidenceMul,2);assert.equal(b.grace,.6)}
});

check('cone wind-up (the honest tell): the cone must stay on the cat 0.6 s before it is a sighting (a flick never counts); "!" over the owner and a deeper cone meanwhile; touching the owner waits for it too',()=>{
 const g=boot({windup:true}),s=g.s();assert.equal(g.test.cfg.windup,.6);start(g);pin(g,2.5,0.5,0);place(g,4.5,0.5);g.test.input.drag(5.5,0.5);
 g.test.step(.3);assert.equal(s.seen,false,'0.3 s in the cone: not yet seen');assert.ok(g.test.windupK()>.4&&g.test.windupK()<.6,'winding up: '+g.test.windupK());assert.equal(s.pending,null);
 g.test.step(.35);assert.equal(s.seen,true,'0.65 s: seen');assert.equal(g.test.windupK(),0);assert.notEqual(s.pending,null);
 // A flick: in the cone 0.15 s, out, in again 0.15 s: never a sighting.
 const h=boot({windup:true}),t=h.s();start(h);pin(h,2.5,0.5,0);place(h,4.5,0.5);h.test.input.drag(6.5,0.5);h.test.step(.15);t.owner.ang=Math.PI;h.test.step(.1);t.owner.ang=0;h.test.step(.15);
 assert.equal(t.sightings,0);assert.equal(t.pending,null);assert.equal(t.strikes,0);
 // Bumping into the owner: also after the tell, not at once.
 const k=boot({windup:true}),u=k.s();start(k);pin(k,2.5,0.5,0);place(k,3,0.5);k.test.step(1/60);assert.equal(u.seen,false,'touching: not at once');assert.ok(k.test.windupK()>0,'the tell shows');k.test.step(.6);assert.equal(u.seen,true,'seen once the tell is over');
 // Every room keeps it (setStage resets the tuning).
 for(let i=0;i<8;i++)assert.equal(bootStage(i,{windup:true}).test.cfg.windup,.6);
});

check('a caught or out-of-time card carries one tip (moving / sitting / next to the mess / the clock); an escape under 3 stars names the 3rd-star rule, a 3-star escape has none',()=>{
 const caught=(moving,ev)=>{const g=boot();const s=g.s();start(g);if(ev){const it=s.items.find(i=>!i.shelf);it.state='broken';place(g,it.x+.5,it.y)}else place(g,4.5,0.5);pin(g,s.cat.x-2,s.cat.y,0);
  if(moving)g.test.input.drag(s.cat.x+3,s.cat.y);s.susp=99.9;g.test.step(.6);assert.equal(s.result.kind,'caught');return g};
 const a=caught(true,false);assert.equal(a.nodes.get('resultHint').hidden,false);assert.match(a.nodes.get('resultHint').textContent,/^Tip: stop the moment/m);
 // The tip matches the rule: one in-the-act (strikes 1) is out, after the grace; no "twice".
 // Director 22:24Z: the first line lists the room's star conditions (none earned when caught); the tip follows on its own line.
 const al=a.nodes.get('resultHint').textContent.split('\n');assert.match(al[0],/^★1 2400 pts ○ · ★2 3600 pts ○ · ★3 5000 pts, suspicion under 25% ○$/);assert.equal(al[1],'Tip: stop the moment the owner shows !. Still moving '+a.test.cfg.grace+' s after being seen is out.');
 assert.equal(a.test.strings.zh.tipMoving,'提示：主人头上一出现！就停下。被看见后 {g} 秒还在走动就出局。');
 assert.match(caught(false,false).nodes.get('resultHint').textContent,/sitting in view still adds suspicion/);
 assert.match(caught(false,true).nodes.get('resultHint').textContent,/next to something you just broke/);
 const z=caught(false,false);z.setLang('zh');assert.match(z.nodes.get('resultHint').textContent,/^提示：/m);assert.match(z.nodes.get('resultHint').textContent,/^★1 2400 分 ○/);
 const e=boot();const s=e.s();start(e);pin(e,0.5,0.5,180);s.got=3;s.score=1600;place(e,8.6,6.5);e.test.input.drag(9.6,6.5);for(let i=0;i<60&&!s.done;i++)e.test.step(1/60);
 assert.equal(s.result.kind,'escape');assert.ok(s.result.stars<3);assert.equal(e.nodes.get('resultHint').hidden,false);assert.match(e.nodes.get('resultHint').textContent,/^★1 2400 pts ✓ · ★2 3600 pts [✓○] · ★3 5000 pts, suspicion under 25% ○$/m,'the card shows which star conditions were met');
 // 3 stars need the points AND a peak suspicion under 25%: the same 3-star score with a 30% peak gives 2.
 const q=(peak)=>{const g=boot();const t=g.s();start(g);pin(g,0.5,0.5,180);t.got=3;t.score=6000;t.peak=peak;place(g,8.6,6.5);g.test.input.drag(9.6,6.5);for(let i=0;i<60&&!t.done;i++)g.test.step(1/60);return g};
 const hi=q(30),lo=q(10);assert.equal(hi.s().result.stars,2,'peak 30%: capped at 2');assert.equal(lo.s().result.stars,3,'peak 10%: 3 stars');assert.match(lo.nodes.get('resultHint').textContent,/★3 5000 pts, suspicion under 25% ✓/,'a 3-star escape shows all three met');assert.doesNotMatch(lo.nodes.get('resultHint').textContent,/Tip:/,'and no tip');
 assert.match(hi.s().result.peak>=30?'ok':'',/ok/);
});

check('the timer matters: out of time is a loss (no stars, no Next) whatever the score',()=>{
 const g=boot();const s=g.s();start(g);pin(g,0.5,0.5,180);place(g,5.5,5.5);s.score=6000;s.got=3;s.time=g.test.cfg.time-.1;
 g.test.step(.2);assert.equal(s.done,true);assert.equal(s.result.kind,'time');assert.equal(s.result.score,6000);assert.equal(s.result.stars,0);
 assert.equal(g.nodes.get('nextResult').hidden,true);assert.equal(g.test.unlocked(),0,'nothing unlocked');
 assert.ok(g.metrics.some(([n,p])=>n==='game_over'&&p.score===6000&&p.stars===0));assert.match(g.test.recap(),/^Out of time: the owner is back/);
 assert.equal(g.nodes.get('resultTitle').textContent,'The owner is back');
});

check('a full sweep (every fish and every item) adds 10 points per second left before the x1.5; a partial run gets none',()=>{
 const run=sweep=>{const g=boot();const s=g.s();start(g);pin(g,0.5,0.5,180);s.score=3000;for(const f of s.fish)f.taken=true;if(s.guard)(s.guard.taken=true);s.got=s.fish.length;
  s.items.forEach((it,i)=>{if(sweep||i)it.state='broken'});s.time=30.4;place(g,8.6,6.5);g.test.input.drag(9.6,6.5);for(let i=0;i<60&&!s.done;i++)g.test.step(1/60);return s.result};
 const a=run(true),b=run(false);assert.equal(a.kind,'escape');const left=a.bonus/10;assert.ok(left>=58&&left<=59,'seconds left: '+left);assert.ok(a.recap.t<5,'the recap shows the real time played, not the room clock: '+a.recap.t);
 assert.equal(a.bonus,10*left);assert.equal(a.score,Math.round((3000+10*left)*1.5));assert.equal(b.bonus,0);assert.equal(b.score,4500);
 assert.equal(a.stars,3,'a fast full sweep is 3 stars');assert.equal(b.stars,2);
});

check('every string has en and zh; telemetry uses only existing event names',()=>{
 const g=boot();const {en,zh}=g.test.strings;assert.deepEqual(Object.keys(en).sort(),Object.keys(zh).sort());
 for(const k of Object.keys(en)){assert.ok(en[k].trim(),'en '+k);assert.ok(zh[k].trim(),'zh '+k)}
 for(const k of Object.keys(en))if(!['flap','back'].includes(k))assert.notEqual(en[k],zh[k],'zh is translated: '+k);
 g.test.step(.02);assert.equal(g.nodes.get('coach').textContent,'Tap to walk · Stop to act innocent');g.setLang('zh');g.test.step(.02);assert.equal(g.nodes.get('coach').textContent,'点地板走过去 · 停下就是装无辜');start(g);g.test.step(.02);assert.equal(g.el('todo').getAttribute('aria-label'),'鱼 0/3 · 分 0/1600 · 然后去猫门');
 assert.equal(g.nodes.get('resultClassic').textContent,'经典版');
 const names=source.match(/metric\("([a-z_]+)"/g).map(m=>m.slice(8,-1));for(const n of names)assert.ok(ALLOWED.has(n),'event '+n);
 assert.ok(!/[▮▯]/.test(source),'no box glyphs');
});

check('the game uses the language lang.js chose and never writes the site-wide key itself (first-visit rule: test-pawsibly-vip-lang)',()=>{
 for(const [lang,navLang,storedLang] of [['zh','en-US',null],['en','zh-CN',null],['zh','en-US','zh']]){
  const g=boot({lang,storedLang,navLang});assert.equal(g.i18n.setTo,undefined,'act.js does not call MorrowwishI18n.set');
 }
});

check('the chore route is visible: every stop, the next stop, and a path line from the owner even while dwelling',()=>{
 const g=boot();start(g);const n=g.test.chores.length;let dwellSeen=0;
 for(let i=0;i<60*30;i++){g.test.step(1/60);const o=g.s().owner;if(o.mode!=='walk'&&o.mode!=='dwell')continue;
  const r=g.test.route();assert.equal(r.stops.length,n,'all chore stops shown');
  assert.ok(r.line.length>=2,'a path line is drawn in '+o.mode);
  const first=r.line[0];assert.ok(Math.hypot(first.x-o.x,first.y-o.y)<.01,'the line starts at the owner');
  const last=r.line[r.line.length-1];assert.ok(Math.abs(last.x-(r.next.x+.5))<.01&&Math.abs(last.y-(r.next.y+.5))<.01,'the line ends at the marked next stop');
  if(o.mode==='dwell'){dwellSeen++;assert.ok(Math.hypot(r.next.x+.5-o.x,r.next.y+.5-o.y)>.5,'while dwelling the marked stop is the one after, not under the owner')}}
 assert.ok(dwellSeen>0,'the run included dwells');g.test.draw(1500);
});
check('the doubt: seen sitting, the owner stops and stares for cfg.doubt s while suspicion rises, then believes the cat',()=>{
 const g=boot();const s=g.s();start(g);const C=g.test.cfg;pin(g,2.5,0.5,0);place(g,4.5,0.5);g.test.step(.5);assert.equal(s.seen,true);
 const o=s.owner;assert.equal(o.watch,true,'an innocent cat is stared at too (the doubt)');g.test.step(C.doubt);
 const after=s.susp;assert.ok(Math.abs(after-C.riseSit*C.doubt)<2,'about riseSit x doubt during the stare: '+after.toFixed(1));
 assert.equal(o.watch,false,'then the owner shrugs');g.test.step(2);assert.ok(s.seen,'still in the cone');assert.ok(Math.abs(s.susp-after)<.01,'and believed: no further rise while sitting: '+s.susp.toFixed(1));
});
check('the owner grows warier: every sighting is a new doubt, and each one rises cfg.wary faster (up to cfg.waryMax), so freezing on sight is not free',()=>{
 const g=boot();const s=g.s();start(g);const C=g.test.cfg;pin(g,2.5,0.5,0);const cost=[];
 for(let i=0;i<8;i++){place(g,9.5,6.5);g.test.step(C.rearm+.2);s.susp=0;place(g,4.5,0.5);g.test.step(C.doubt+.3);cost.push(s.susp)}
 const want=k=>C.riseSit*C.doubt*Math.min(C.waryMax,1+C.wary*k);
 for(let k=0;k<cost.length;k++)assert.ok(Math.abs(cost[k]-want(k))<2.5,'sighting '+(k+1)+' costs '+cost[k].toFixed(1)+', want about '+want(k).toFixed(1));
 assert.ok(cost[3]>cost[0]*1.4,'the 4th sighting costs clearly more than the 1st');
 const h=boot();const t2=h.s();start(h);pin(h,2.5,0.5,0);for(let i=0;i<8&&!t2.done;i++){place(h,9.5,6.5);h.test.step(C.rearm+.2);place(h,4.5,0.5);h.test.step(C.doubt+.3)}
 assert.equal(t2.done,true,'eight quick freezes in view, back to back, get the cat caught');
});
check('the evidence line shows only while the faster rise applies (not once the owner believes the cat)',()=>{
 const g=boot();const s=g.s();start(g);const C=g.test.cfg;pin(g,2.5,0.5,0);const it=s.items[0];it.state='broken';it.x=5;it.y=.6;
 place(g,4.5,0.5);g.test.step(C.doubt+.5);assert.equal(s.events.filter(e=>e.type==='evidence').length,1,'one line during the doubt');
 const a=s.susp;g.test.step(1);assert.ok(Math.abs(s.susp-a)<.01,'believed: no rise after the doubt even by the mess');assert.equal(s.events.filter(e=>e.type==='evidence').length,1,'and no new line');
 // already believed, then a broken item turns up next to the sitting cat: no rise, so no evidence line either
 {const h=boot();const q=h.s();start(h);pin(h,2.5,0.5,0);place(h,4.5,0.5);h.test.step(C.doubt+.3);const v=q.items[0];v.state='broken';v.x=5;v.y=.6;const before=q.susp;h.test.step(1);
  assert.equal(q.events.filter(e=>e.type==='evidence').length,0,'no evidence line for a believed cat');assert.ok(Math.abs(q.susp-before)<.01,'and no rise')}
 // seen again soon after (out of view for 0.7 s): every evidence line must come with a real rise
 for(let i=0;i<3;i++){place(g,9.5,6.5);g.test.step(.7);const b=s.susp,n=s.events.filter(e=>e.type==='evidence').length;s.susp=Math.min(s.susp,40);const b2=s.susp;place(g,4.5,0.5);g.test.step(.5);
  const said=s.events.filter(e=>e.type==='evidence').length>n;if(said)assert.ok(s.susp>b2+5,'an evidence line on re-sighting '+(i+1)+' but suspicion '+b2.toFixed(1)+' -> '+s.susp.toFixed(1))}
});
check('evidence: sitting seen next to a broken item rises cfg.evidenceMul times faster and says so',()=>{
 const g=boot();const s=g.s();start(g);const C=g.test.cfg;pin(g,2.5,0.5,0);place(g,4.5,0.5);
 const it=s.items[0];it.state='broken';it.x=5;it.y=.6;g.test.step(.5);
 assert.ok(Math.abs(s.susp-C.riseSit*C.evidenceMul*.5)<2,'evidence rise: '+s.susp.toFixed(1));assert.ok(s.events.some(e=>e.type==='evidence'),'an evidence pop');
 assert.ok(g.test.strings.en.evidence&&g.test.strings.zh.evidence,'zh and en text');
});
check('the smarter owner searches the last-seen spot once per sighting, not on every flicker',()=>{
 const g=boot();const s=g.s();start(g);pin(g,2.5,0.5,0);place(g,4.5,0.5);s.susp=60;g.test.step(.2);
 for(let i=0;i<6;i++){place(g,i%2?4.5:9.5,i%2?0.5:6.5);g.test.step(.1)}
 assert.equal(s.events.filter(e=>e.type==='search').length,1,'one search for one sighting');
});
check('stars need mischief: even a flawless fish-only run is short of a star, so its flap stays shut',()=>{
 const g=boot();const C=g.test.cfg;const fishOnly=C.fish*(1+2+3+4)*C.flap,trivial=C.fish*(1+1+2+3)*C.flap;
 assert.ok(trivial<C.stars[0],'a fish run with one sighting: '+trivial+' < '+C.stars[0]);assert.ok(fishOnly<C.stars[0],'a flawless fish-only run: '+fishOnly+' < '+C.stars[0]);
});
check('the flap opens only for a run that clears the room: 3 fish and enough points for a star; short, it says how many points are missing',()=>{
 const g=boot();const s=g.s();start(g);const C=g.test.cfg,need=Math.ceil(C.stars[0]/C.flap);assert.equal(need,1600);
 pin(g,0.5,0.5,180);s.got=3;s.score=1000;s.susp=0;place(g,8.6,6.5);g.test.input.drag(9.6,6.5);g.test.step(.5);assert.equal(g.test.coach(),'Not enough mischief: 600 more points','says how many: '+g.test.coach());assert.equal(g.el('todo').getAttribute('aria-label'),'Fish 3/3 · points 1000/1600 · then the cat flap');
 g.test.input.release();g.test.step(1);assert.equal(s.done,false,'3 fish but short of a star: shut');
 s.score=need-1;g.test.step(.5);assert.equal(s.done,false,'one point short: still shut');
 s.score=need;g.test.step(.1);assert.equal(s.done,true);assert.equal(s.result.kind,'escape');assert.equal(s.result.stars,1,'every escape is at least one star');assert.equal(g.test.unlocked(),1);
 const z=boot({lang:'zh',storedLang:'zh'}),t=z.s();start(z);pin(z,0.5,0.5,180);t.got=3;t.score=1500;place(z,9.5,6.5);z.test.step(.2);assert.equal(z.test.coach(),'捣乱还不够：还差 100 分');
 const w=boot();const u=w.s();start(w);pin(w,0.5,0.5,180);u.got=3;for(const f of u.fish)f.taken=true;if(u.guard)(u.guard.taken=true);for(const i of u.items)i.state='broken';u.score=1000;u.time=C.time-61;place(w,9.5,6.5);w.test.step(.1);
 assert.equal(u.done,true,'a full sweep counts its time bonus toward the star');assert.equal(u.result.bonus,600);assert.ok(u.result.stars>=1);
 const k=boot();start(k);k.test.step(.1);assert.equal(k.el('todo').getAttribute('aria-label'),'Fish 0/3 · points 0/1600 · then the cat flap','the strip names the points bar');
});
check('route stops stay readable at 320 px: every stop dot at least 3.4 CSS px, the next stop 5.5, the path line 2',()=>{
 const g=boot({width:320,height:568,rect:{left:0,top:0,width:302,height:431}});g.test.draw(1500);const r=g.test.route();
 assert.ok(r.r&&r.k>0,'route() reports its radii (world px) and world px per CSS px');
 assert.ok(r.r.stop/r.k>=3.4,'stop dot '+(r.r.stop/r.k).toFixed(2)+' CSS px');assert.ok(r.r.next/r.k>=5.5,'next stop '+(r.r.next/r.k).toFixed(2)+' CSS px');assert.ok(r.r.line/r.k>=2,'line '+(r.r.line/r.k).toFixed(2));
 const d=boot();d.test.draw(1500);const q=d.test.route();assert.ok(q.r.stop>=4&&q.r.next>=7,'desktop keeps at least the old sizes');
});
check('portrait phones: transposed board, pointer mapped back to world tiles; draws in both orientations',()=>{
 const g=boot({width:390,height:844,rect:{left:0,top:0,width:382,height:546}});g.test.draw(1500);
 g.listeners['board:pointerdown']({pointerId:1,clientX:382*0.5,clientY:546*0.25,preventDefault(){}});g.listeners['board:pointerup']({pointerId:1,clientX:382*0.5,clientY:546*0.25});
 // a tap on the portrait board starts the run (the drag mapping itself is checked with the second board below)
 assert.ok(g.s().started);
 const w=boot({width:390,height:844,rect:{left:0,top:0,width:382,height:546}});w.test.draw(1500);
 w.listeners['board:pointerdown']({pointerId:2,clientX:20,clientY:546,preventDefault(){}});w.listeners['board:pointermove']({pointerId:2,clientX:0,clientY:546});
 w.test.step(2);assert.ok(w.s().cat.x>5,'dragging to the bottom-left of a portrait board walks to world +x: '+w.s().cat.x.toFixed(2));
 const L=boot();L.test.draw(1500);L.s().items[0].state='fall';L.s().items[0].z=.3;L.s().noises.push({x:3,y:3,t:.2});L.s().seen=true;L.test.draw(1600);
});

check('sound: the warning cues duck the music bed (35% for 1.2 s), then it comes back',()=>{
 const g=boot();const s=g.s();const m=g.el('catRecordedMusic');m.paused=false;m.volume=.16;start(g);
 pin(g,2.5,0.5,0);place(g,4.5,0.5);g.test.step(.05);assert.equal(s.seen,true);assert.ok(Math.abs(m.volume-.056)<1e-9,'ducked on spotted: '+m.volume);
 const t=g.timers.filter(x=>x.ms===1200).at(-1);assert.ok(t,'a restore is scheduled');t.fn();assert.equal(m.volume,.16,'restored');
 m.paused=true;m.volume=.16;g.test.input.drag(6.5,0.5);pin(g,9.5,6.5,90);g.test.step(1);pin(g,2.5,0.5,0);place(g,4.5,0.5);g.test.step(.05);assert.equal(m.volume,.16,'no duck while the music is off');
});

check('sound: classic foley table with the act cues',()=>{
 const g=boot();const cues=g.test.cues();for(const k of ['step','vase','fish','pickup','spotted','meow','caught','escape','win','heard'])assert.ok(cues.includes(k),k);
});

check('Day 2 twists of their own: lights out, arms full, a dog, over the shoulder; Day 1 has none; coach and room name say it',()=>{
 const S=boot().test.stages;assert.deepEqual(plain(S.slice(0,8).map(s=>s.day===2?s.d2:'')),['','','','','dark','basket','dog','glance']);
 for(const i of [0,1,2,3]){const s=bootStage(i,{rules:'room'}).s();assert.equal(s.d2,'');assert.equal(s.night,false)}
 for(const [i,re] of [[4,/Lights out/],[5,/Arms full/],[6,/A dog: it barks/],[7,/glance back/]]){const z=bootStage(i,{rules:'room'});z.test.step(.1);assert.match(z.nodes.get('coach').textContent,re)}
 // Lights out: in the dark the owner sees only darkRange; when the lamp clicks on (tick first, then "Lamp on!") the full range.
 {const g=bootStage(4,{rules:'room'}),s=g.s(),C=g.test.cfg;start(g);pin(g,1.5,0.5,0);place(g,1.5+3,0.5);g.test.step(1/60);
  assert.ok(C.darkRange<3&&C.range>3.5);assert.equal(g.test.sees(),false,'3 tiles away in the dark: unseen');
  s.lampClock=C.lampFirst-1;g.test.step(.3);assert.equal(s.lampWarned,0,'tick before the lamp');g.test.step(.8);assert.equal(s.lamp,true);assert.equal(s.night,false);assert.ok(s.events.some(e=>e.type==='lamp'));
  pin(g,1.5,0.5,0);place(g,1.5+3,0.5);assert.equal(g.test.sees(),true,'lamp on: seen at 3 tiles');g.test.step(C.lampOn);assert.equal(s.lamp,false);assert.equal(s.night,true)}
 // Arms full: the basket blocks one half of the cone.
 {const g=bootStage(5,{rules:'room'}),s=g.s();start(g);pin(g,6.5,1.5,0);
  place(g,8.5,1.0);const a=g.test.sees();place(g,8.5,2.0);const b=g.test.sees();assert.ok(a!==b,'one side seen, the other blocked: '+a+' '+b)}
 // Last seen (now only in the daily room's pool): any sighting, however calm, sends the owner back to check that spot.
 {const g=boot();const q=g.test.dailyStage(20261221);for(let k=0;k<40&&q.d2!=='lastseen';k++)Object.assign(q,g.test.dailyStage(20261221+k));assert.equal(q.d2,'lastseen');assert.equal(q.tune.search,0)}
 // Over the shoulder: dwelling, the owner turns to face behind for glanceFor s every glanceEvery s.
 {const g=bootStage(7,{rules:'room'}),s=g.s(),C=g.test.cfg;start(g);const o=s.owner;o.mode='dwell';o.t=1e9;o.base=0;o.ang=0;o.path=[];o.phase=0;
  g.test.step(C.glanceEvery-C.glanceFor+.8);assert.ok(Math.abs(Math.cos(o.ang)+1)<.2,'faces behind: '+o.ang.toFixed(2));g.test.step(C.glanceFor);assert.ok(Math.cos(o.ang)>.5,'back to the chore')}
 assert.match(boot().test.stages[4]&&bootStage(4).nodes.get('roomTag').textContent||'',/^Room 5 · .* · Lights out$/);
});

check('guarded fish: one per room on the owner\'s longest stop; locked (with a hint) unless the owner is checking a crash, then x6; a sweep needs it',()=>{
 assert.equal(bootStage(0,{rules:'room'}).s().guard,null,'room 1 (sneak only) has no x6 fish: it needs a lure');for(let i=1;i<8;i++){const s=bootStage(i,{rules:'room'}).s(),g=s.guard,t=s.grid[Math.floor(g.y)][Math.floor(g.x)];assert.ok(t!=='#'&&t!=='S','floor '+i);
  assert.ok(![...s.fish,...s.queue,...s.items].some(q=>Math.hypot(q.x-g.x,q.y-g.y)<.5),'not on another fish or item '+i)}
 const h=boot();const s=h.s();start(h);const g=s.guard;pin(h,0.5,0.5,180);s.owner.mode='dwell';s.owner.t=1e9;s.owner.lure=false;const sc=s.score,got=s.got;place(h,g.x,g.y);h.test.step(1/60);
 assert.equal(g.taken,false);assert.equal(s.score,sc);assert.ok(s.events.some(e=>e.type==='guardLocked'));assert.equal(s.note?.k,'guardLocked');assert.match(h.test.coach(),/The owner guards this fish: crash a pot to lure them/,'the hint is in the coach row (F1: lure wording; fresh player: it says why)');
 s.owner.mode='investigate';s.owner.lure=true;s.combo=1;place(h,g.x+.01,g.y);h.test.step(1/60);assert.equal(g.taken,true);assert.equal(s.score-sc,150*6);assert.equal(s.got,got+1);assert.ok(s.events.some(e=>e.type==='guard'));
});

check('cats: badges unlock the classic cats one by one, each trait changes the rules, a locked pick falls back, the card names a new cat',()=>{
 const best=n=>{const b={};let k=0;for(let i=0;i<8&&k<n;i++){const id=(i<4?'room-':'day2-room-')+((i%4)+1),bs=['unseen','decoy','sweep'].slice(0,Math.min(3,n-k));b[id]={score:1,stars:1,badges:bs};k+=bs.length}return b};
 const at=(n,cat)=>boot({seed:{act:{unlocked:7,stage:2,best:best(n),cat}}});
 const base=at(0,0).test.cfg;assert.equal(at(0,1).test.cfg.sitHold,base.sitHold,'Mochi locked at 0 badges: Marmalade rules');
 const g=at(2,1);g.test.input.key('Escape',true);const list=[...g.nodes.get('catList').children||[]];
 assert.equal(at(3,1).test.cfg.sitHold,.15,'Mochi at 3 badges sits fast');
 const sh=at(6,2).test.cfg;assert.equal(sh.quietCreaks,true);assert.ok(Math.abs(sh.range-(base.range-.6))<1e-9,'Shadow: owner sees less');
 const pe=at(10,3),t=pe.s();assert.equal(pe.test.cfg.comboKeep,.5);start(pe);t.combo=4;pin(pe,t.cat.x-1.5,t.cat.y,0);pe.test.step(.5);assert.ok(t.sightings>0);assert.equal(t.combo,2,'Peaches: a sighting halves the combo');
 assert.ok(Math.abs(at(15,4).test.cfg.speed-base.speed*1.15)<1e-9,'Blueberry is quicker');
 assert.equal(base.sitHold,.3);assert.equal(base.quietCreaks,undefined);
 // Earning the 3rd badge on an escape unlocks Mochi and the result card says so.
 const e=boot({seed:{act:{unlocked:7,stage:0,best:{'room-3':{score:1,stars:1,badges:['unseen','decoy']}}}}}),s=e.s();start(e);pin(e,0.5,0.5,180);s.got=3;s.score=1600;s.sightings=0;place(e,8.6,6.5);e.test.input.drag(9.6,6.5);for(let i=0;i<60&&!s.done;i++)e.test.step(1/60);
 assert.equal(s.result.kind,'escape');assert.equal(s.result.newCat,1);assert.match(e.nodes.get('resultBadges').textContent,/New cat: Mochi \(sits fast: 0.15 s/);
 assert.match(e.test.strings.zh.catNew,/新猫咪/);
});

check('daily room: unlocked by the finale, seeded by the UTC date (layout, a twist not its own, route order), best kept per date',()=>{
 const g=boot(),S=g.test.stages,d=S[8];assert.ok(d.daily>20260000&&d.day===2);assert.notEqual(d.d2,boot().test.stages[4+d.room-1].d2,'a twist the layout does not have on Day 2');
 assert.ok(['dark','basket','lastseen','glance','dog'].includes(d.d2));
 const h=boot({seed:{act:{unlocked:7,stage:8}}});assert.notEqual(h.test.stage,8,'locked until the finale is cleared');
 assert.equal(boot({seed:{act:{unlocked:7,stage:8,best:{'day2-room-4':{score:9000,stars:2}}}}}).test.stage,8,'a finale cleared before the daily existed opens it');
 const z=boot({seed:{act:{unlocked:8,stage:8}}});assert.equal(z.test.stage,8);z.test.step(.1);assert.match(z.nodes.get('coach').textContent,/^Daily room · /);assert.match(z.nodes.get('roomTag').textContent,/^Daily room · /);
 const s=z.s();start(z);pin(z,0.5,0.5,180);s.got=z.test.cfg.need;s.score=5000;s.sightings=0;place(z,s.door.x-.4+0.5,s.door.y+.5);z.test.input.drag(s.door.x+1.5,s.door.y+.5);for(let i=0;i<90&&!s.done;i++)z.test.step(1/60);
 assert.equal(s.result.kind,'escape');assert.ok(JSON.parse(z.saved['pawsibly-innocent-save-v1']).act.best['daily-'+d.daily],'best under daily-YYYYMMDD');
 assert.match(z.nodes.get('resultBadges').textContent,/A new daily room comes tomorrow\.$/);assert.equal(z.nodes.get('dailyResult').hidden,true);
 // Any card once the daily is open: a line and a button that goes there.
 {const y=boot({seed:{act:{unlocked:8,stage:4}}}),q=y.s();start(y);q.susp=99;pin(y,q.cat.x-1,q.cat.y,0);y.test.step(1);assert.equal(q.result.kind,'caught');assert.match(y.nodes.get('resultBadges').textContent,/Today's daily room is open/);
  const b=y.nodes.get('dailyResult');assert.equal(b.hidden,false);assert.equal(b.textContent,'Daily room');b.onclick();assert.equal(y.test.stage,8)}
 // Different dates give different rooms over a week.
 const fin=new Set();for(let k=0;k<7;k++){const q=g.test.dailyStage(20261221+k);fin.add(q.room+q.d2+q.chores[0].x)}assert.ok(fin.size>=4,'varies by date: '+fin.size);
});

check('dog (Day 2 Bedroom): patrols, ignores a still cat, barks at a moving one (wakes the owner, sends them, no x2), runs to a crash and sniffs',()=>{
 for(let i=0;i<8;i++)assert.equal(!!bootStage(i,{rules:'room'}).s().dog,i===6,'dog only in Day 2 Bedroom: '+i);
 const g=bootStage(6,{rules:'room'}),s=g.s(),C=g.test.cfg,d=s.dog;start(g);assert.equal(s.owner.mode,'nap','the Bedroom owner starts napping');
 assert.ok(C.dogRun>C.hurry&&C.dogSniffNose>C.dogNose);
 const x0=d.x;g.test.step(.5);assert.ok(d.x>x0,'walks its loop');
 place(g,d.x,d.y+1.1);g.test.step(1);assert.equal(s.barks,0,'a cat sitting still inside its nose: no bark');assert.equal(s.owner.mode,'nap');
 place(g,d.x,d.y+1.1);g.test.input.drag(d.x+2.5,d.y+1.1);g.test.step(.3);assert.equal(s.barks,1,'a moving cat: woof');
 assert.ok(s.events.some(e=>e.type==='bark')&&s.events.some(e=>e.type==='wake'),'the bark wakes the owner');assert.equal(s.owner.mode,'investigate');assert.equal(s.owner.lure,false,'a bark is not a decoy');
 assert.ok(s.pops.some(p=>p.text==='Woof!'));g.test.step(1);assert.equal(s.barks,1,'once per dogCool');g.test.input.release();
 // A crash brings the dog running, faster than the owner, to sniff there with a wider nose, then back to its loop.
 const h=bootStage(6,{rules:'room'}),t=h.s(),e=t.dog;start(h);h.test.noise(1.5,6.5);assert.equal(e.mode,'run');h.test.step(1.6);
 assert.ok(Math.hypot(e.x-1.5,e.y-6.5)<1.2&&e.mode==='sniff','at the crash, sniffing: '+e.mode+' '+e.x.toFixed(1)+','+e.y.toFixed(1));assert.equal(h.test.dogNose(),h.test.cfg.dogSniffNose);
 h.test.step(h.test.cfg.dogSniff+.1);assert.equal(e.mode,'back');h.test.step(6);assert.equal(e.mode,'patrol');
 // The board shows it in both languages; walls block its nose.
 assert.equal(h.test.strings.zh.woof,'汪！');assert.match(h.test.strings.zh.d2_dog,/狗狗/);
});

check('locked door (Day 2 Library): walls off the right side, blocks the cat, the owner and their view, until the vase on its frame breaks',()=>{
 const one=bootStage(3,{rules:'room'}).s();assert.equal(one.gate,null);assert.equal(one.grid[4][8],'.','Day 1 Library unchanged');
 const g=bootStage(7,{rules:'room'}),s=g.s();assert.ok(s.gate&&!s.gate.open);assert.equal(s.grid[4][8],'D');assert.equal(s.grid[4][7],'#');assert.equal(s.grid[4][9],'#');
 assert.ok(s.gate.key&&s.items.includes(s.gate.key)&&s.gate.key.shelf,'the key vase sits on the frame');
 g.test.step(.1);assert.match(g.nodes.get('coach').textContent,/Over the shoulder/);g.test.input.key('ArrowLeft',true);g.test.step(.1);g.test.input.key('ArrowLeft',false);assert.match(g.test.coach(),/Knock the vase on the locked door to open it/,'the door hint comes at the first move');
 const closed=g.test.path({x:8,y:3},{x:8,y:5}).length;start(g);pin(g,8.5,5.5,270);place(g,8.5,3.5);assert.equal(g.test.sees(),false,'the door blocks the view');
 // Knock the vase: it falls, breaks, is heard, and the door opens for good.
 place(g,9.5,3.4);g.test.input.drag(9.5,4.6);g.test.step(.25);g.test.input.release();place(g,1.5,1.5);g.test.step(1.2);
 assert.equal(s.gate.key.state,'broken');assert.equal(s.gate.open,true);assert.equal(s.grid[4][8],'.');assert.ok(s.events.some(e=>e.type==='door')&&s.events.some(e=>e.type==='noise'),'opened, and the crash was heard');
 const open=g.test.path({x:8,y:3},{x:8,y:5}).length;assert.ok(open===3&&closed>=7,'a shortcut: '+closed+' -> '+open);
 pin(g,8.5,5.5,270);place(g,8.5,3.5);assert.equal(g.test.sees(),true,'and the owner can see through it now');
 assert.match(g.test.strings.zh.hint_door,/门/);
});

check('K5/H1-HUD (plan rev 3): the star 3 chip is on the top bar from frame 1: open while it holds, crossed once seen moving, ticked out the flap with it kept; no xN combo on the bar',()=>{
 const html=fs.readFileSync(new URL('../src/vip-games/pawsibly-innocent/index.html',import.meta.url),'utf8');
 assert.match(html,/id="hudStar"[^>]*>★3 ○</,'the chip is in the markup, so it shows before the script runs');assert.doesNotMatch(html,/id="hudCombo"/,'the combo left the bar');
 {const g=boot();assert.equal(g.el('hudStar').textContent,'★3 ○','frame 1');start(g);g.test.step(.2);assert.equal(g.el('hudStar').textContent,'★3 ○','in play')}
 {const n=bootStage(0,{rules:'room'}),v=n.s();start(n);pin(n,2.5,0.5,0);place(n,4.5,0.5);n.test.input.drag(6.5,0.5);n.test.step(1);assert.equal(v.star3Lost,true);assert.equal(n.el('hudStar').textContent,'★3 ✗','seen moving: crossed');
  assert.equal(n.el('hudStar').getAttribute('aria-label'),n.test.strings.en.star3Lost,'and the chip says why to a screen reader')}
 {const g=boot({seed:{cat:2,unlocked:5,best:{'room-0':{stars:3}},stats:{fish:7},achievements:{x:1}}});const s=g.s();start(g);pin(g,0.5,0.5,180);s.score=9999;s.got=3;place(g,8.6,6.5);
  g.test.input.drag(9.7,6.5);g.test.step(1);assert.equal(s.result.kind,'escape');assert.equal(s.result.stars,3,'scenario: 3 stars');assert.equal(g.el('hudStar').textContent,'★3 ✓','star 3 earned out the flap: ticked')}
 {const g=boot();start(g);const s=g.s();s.combo=3;g.test.step(.1);assert.ok(!g.nodes.has('hudCombo')||!/×/.test(g.el('hudCombo').textContent),'no ×N on the bar')}
});

check('F2 (plan rev 3): the suspicion bar outline stays neutral when seen; red only on the fill, so an empty bar reads empty',()=>{
 const css=fs.readFileSync(new URL('../src/vip-games/pawsibly-innocent/act.css',import.meta.url),'utf8').replace(/\/\*[\s\S]*?\*\//g,'');
 const rules=[...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m=>[m[1].trim(),m[2]]);
 const track=rules.filter(([sel])=>sel.split(',').some(x=>/\.act-susp-track\s*$/.test(x.trim())));assert.ok(track.length>=1,'the track has a rule');
 for(const [sel,body] of track){const cols=[...body.matchAll(/border(?:-color)?\s*:[^;]*?(#[0-9a-f]{3,8})/gi)].map(m=>m[1].toLowerCase());for(const c of cols)assert.equal(c,'#f4e2d5',sel+': the outline is the neutral one, not '+c)}
 const seenFill=rules.find(([sel])=>/\.act-susp\.seen\s+\.act-susp-track\s+i\s*$/.test(sel));assert.ok(seenFill&&/#e76e7a/i.test(seenFill[1]),'seen: the fill goes red');
});

check('K4 (plan rev 3): no card, menu or HUD text in act.css is under 14 px (the music credit line excepted)',()=>{
 const css=fs.readFileSync(new URL('../src/vip-games/pawsibly-innocent/act.css',import.meta.url),'utf8').replace(/\/\*[\s\S]*?\*\//g,'');
 for(const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)){const sel=m[1].trim();if(/music-credit/.test(sel))continue;for(const f of m[2].matchAll(/font(?:-size)?\s*:[^;]*?(\d+(?:\.\d+)?)px/g))assert.ok(Number(f[1])>=14,sel+': '+f[1]+' px')}
});

check('R14-2/10 (review 14): the star 3 chip ticks only when star 3 is earned; a 1-star escape or a lost room crosses it',()=>{
 {const n=bootStage(1,{rules:'room'}),v=n.s();start(n);pin(n,0.5,0.5,180);for(const f of v.fish)f.taken=true;if(v.guard)v.guard.taken=true;v.got=n.test.cfg.need;for(const i of v.items)i.state='broken';v.score=Math.ceil(n.test.cfg.stars[0]/n.test.cfg.flap);place(n,v.door.x+.5,v.door.y+.5);
  for(let i=0;i<60&&!v.done;i++)n.test.step(1/60);assert.equal(v.result.kind,'escape');assert.ok(v.result.stars<3,'scenario: under 3 stars');assert.equal(v.star3Lost,false);assert.equal(n.el('hudStar').textContent,'★3 ✗','not earned: crossed');
  assert.equal(n.el('hudStar').getAttribute('aria-label'),n.test.strings.en.star3Missed)}
 {const n=bootStage(4),v=n.s();start(n);pin(n,0.5,0.5,180);v.time=n.test.cfg.time-0.01;n.test.step(.1);assert.equal(v.done,true,'scenario: out of time');assert.equal(n.el('hudStar').textContent,'★3 ✗')}
});

let failed=0;for(const [status,name,msg] of results){console.log((status==='ok'?'  ok   ':'  FAIL ')+name+(msg?'\n         '+msg:''));if(status!=='ok')failed++}
console.log(failed?`\n${failed} of ${results.length} Pawsibly act checks failed`:`\nAll ${results.length} Pawsibly act checks passed`);
// Exit only on a failure: check-source.mjs imports this file and runs more checks after it.
if(failed)process.exit(1);
