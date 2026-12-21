/* Deterministic check of the VIP Pawsibly cat tricks (src/vip-games/pawsibly-innocent/game.js), run headless in a vm like the pounce test.
   Each case boots a fresh copy of the game with its own saved progress. */
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const source=fs.readFileSync('src/vip-games/pawsibly-innocent/classic/game.js','utf8');
new vm.Script(source,{filename:'game.js'});
const SAVE='pawsibly-innocent-save-v1';
function boot(seed=null){
 const nop=()=>{},nodes=new Map(),listeners={},saved={};
 if(seed)saved[SAVE]=JSON.stringify(seed);
 const ctx=new Proxy({createLinearGradient:()=>({addColorStop:nop}),measureText:()=>({width:40})},{get(o,k){return o[k]??nop}});
 function element(id){return{id,style:{setProperty:nop},classList:{add:nop,remove:nop,toggle:nop,contains:()=>false},hidden:id==="resetConfirm",appendChild:nop,setAttribute:nop,getAttribute:()=>null,querySelectorAll:()=>[],
  addEventListener(type,callback){listeners[id+':'+type]=callback},getContext:()=>ctx,focus:nop,
  getBoundingClientRect:()=>({left:0,top:0,width:840,height:588})}}
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,element(id));return nodes.get(id)},createElement:element,querySelector:()=>null,querySelectorAll:()=>[],documentElement:element('html')};
 const window={MorrowwishI18n:{get:()=>'en'},arcadeMetric:nop,addEventListener(name,handler){listeners[name]=handler}};
 let frames=0;
 vm.runInNewContext(source,{window,document,performance:{now:()=>1000},navigator:{},Date,Math,console,URLSearchParams,location:{search:''},
  localStorage:{getItem:key=>saved[key]??null,setItem:(key,value)=>saved[key]=value,removeItem:key=>delete saved[key]},
  requestAnimationFrame:fn=>{if(frames++===0)fn(1250)},setInterval:()=>1,clearInterval:nop,setTimeout:()=>1,clearTimeout:nop},{timeout:2500});
 const test=window.__PAWSIBLY_TEST__;
 return {test,tricks:test?.vip?.tricks,nodes,listeners,saved,wait:()=>nodes.get('wait').onclick(),
  setLang:l=>listeners['morrowwish-language-change']({detail:{lang:l}})};
}
const key=p=>p.x+','+p.y;
const list=a=>Array.from(a||[]);
const open=(s,p)=>p.x>=0&&p.x<10&&p.y>=0&&p.y<7&&!['#','S'].includes(s.grid[p.y][p.x])&&key(p)!==key(s.human)&&!(s.vacuum&&key(p)===key(s.vacuum));
const DIRS=[[1,0],[0,1],[-1,0],[0,-1]];
// Put the owner right beside the cat at full alert, then spend a turn: the owner walks onto the cat (a capture).
function forceCapture(g){
 const s=g.test.getState();s.sleepTurns=0;s.distractionTurns=0;s.noise=null;s.invincible=0;s.guardMode='patrol';
 const side=DIRS.map(([dx,dy])=>({x:s.cat.x+dx,y:s.cat.y+dy})).find(p=>p.x>=0&&p.x<10&&p.y>=0&&p.y<7&&!['#','S'].includes(s.grid[p.y][p.x])&&!s.boxes.some(b=>key(b)===key(p))&&!(s.vacuum&&key(s.vacuum)===key(p)));
 s.human={...side};s.exposure=2;
 g.wait();
}
const results=[];
function check(name,fn){try{fn();results.push(['ok',name])}catch(e){results.push(['FAIL',name,e.message.split('\n')[0]])}}

check('API is exposed under VIPT.tricks',()=>{
 const g=boot();assert.ok(g.tricks,'window.__PAWSIBLY_TEST__.vip.tricks exists');
 for(const f of ['unlock','unlocked','loadout','carry','use','state','label','visibleNow','rows'])assert.equal(typeof g.tricks[f],'function',`tricks.${f}() exists`);
});

check('unlock gating: nothing in room 1, Innocent face from room 2, Loaf at unlocked>=2, Zoomies at unlocked>=4',()=>{
 let g=boot();g.test.choose(0,false);assert.deepEqual(list(g.tricks.unlocked()),[],'fresh save in room 1 has no tricks');
 g=boot();g.test.choose(1,false);assert.deepEqual(list(g.tricks.unlocked()),['face'],'entering room 2 unlocks Innocent face');
 g=boot({unlocked:1});g.test.choose(1,false);assert.deepEqual(list(g.tricks.unlocked()),['face']);
 g=boot({unlocked:2});g.test.choose(2,false);assert.deepEqual(list(g.tricks.unlocked()),['face','loaf'],'Loaf unlocks once unlocked>=2');
 g=boot({unlocked:3});g.test.choose(3,false);assert.deepEqual(list(g.tricks.unlocked()),['face','loaf'],'Zoomies still locked at unlocked 3');
 g=boot({unlocked:4});g.test.choose(4,false);assert.deepEqual(list(g.tricks.unlocked()),['face','loaf','zoomies'],'Zoomies unlocks once unlocked>=4');
 const stored=JSON.parse(g.saved[SAVE]);assert.deepEqual(stored.vip.tricks.unlocked,['face','loaf','zoomies'],'unlocks persist in save.vip.tricks');
 g=boot({unlocked:1});g.test.choose(1,false);g.tricks.unlock('zoomies');assert.ok(list(g.tricks.unlocked()).includes('zoomies'),'tricks.unlock(id) unlocks for a later rank module');
 assert.equal(g.tricks.unlock('nonsense'),false,'unknown ids are refused');
});

check('first unlock shows a one-line hint once, in en and zh',()=>{
 const g=boot();g.test.choose(1,false);
 assert.match(g.nodes.get('toast').textContent,/New cat trick: Innocent face/,'unlock toast in English');
 assert.match(g.nodes.get('visionTip').textContent,/Innocent face/,'unlock hint in the hint bar before the first move');
 assert.deepEqual(list(g.tricks.state().news),['face'],'news recorded for this room');
 g.test.choose(2,false);assert.equal(g.tricks.state().news,null,'no repeat hint in the next room');
 assert.doesNotMatch(g.nodes.get('visionTip').textContent||'',/New cat trick/,'hint bar back to normal');
 const z=boot({unlocked:2});z.setLang('zh');z.test.choose(2,false);assert.match(z.nodes.get('toast').textContent,/新把戏/,'unlock toast in Chinese');
});

check('room 1 is unaffected even with every trick unlocked',()=>{
 const g=boot({unlocked:4});g.test.choose(0,false);
 assert.equal(g.tricks.state().active,false,'tricks are inactive in room 1');
 assert.equal(g.tricks.button.hidden,true,'trick button hidden in room 1');
 const steps=g.test.getState().steps;assert.equal(g.tricks.use('loaf'),false,'Loaf refused in room 1');assert.equal(g.test.getState().steps,steps);
 assert.equal(g.tricks.use('zoomies'),false,'Zoomies refused in room 1');
 forceCapture(g);assert.equal(g.test.getState().lives,2,'a room-1 capture still costs a heart');
});

check('loadout: default first two, at most 2, swap only before the first move, saved',()=>{
 const g=boot({unlocked:4});g.test.choose(4,false);
 assert.deepEqual(list(g.tricks.loadout()),['face','loaf'],'default loadout is the first two unlocked');
 assert.equal(g.tricks.carry('zoomies'),true,'swap allowed before the first move');
 assert.equal(g.tricks.loadout().length,2,'still only two carried');
 assert.deepEqual(list(g.tricks.loadout()),['loaf','zoomies'],'the earliest pick is dropped');
 assert.equal(g.tricks.use('face'),false,'an uncarried trick cannot be used');
 assert.deepEqual(JSON.parse(g.saved[SAVE]).vip.tricks.loadout,['loaf','zoomies'],'loadout is saved');
 g.test.move(...DIRS.find(([dx,dy])=>open(g.test.getState(),{x:g.test.getState().cat.x+dx,y:g.test.getState().cat.y+dy})));
 assert.equal(g.tricks.carry('face'),false,'no swap after the first move');
 assert.deepEqual(list(g.tricks.loadout()),['loaf','zoomies']);
 g.test.choose(5,false);assert.deepEqual(list(g.tricks.loadout()),['loaf','zoomies'],'loadout carries over to the next room');
});

check('Innocent face absorbs one capture per room: no heart lost, owner pauses, exposure reset',()=>{
 const g=boot({unlocked:1});g.test.choose(1,false);
 forceCapture(g);let s=g.test.getState();
 assert.equal(s.lives,3,'no heart lost');assert.equal(s.caughtCount,0,'no capture counted');
 assert.equal(s.exposure,0,'exposure reset');assert.equal(s.distractionTurns,1,'owner pauses one turn');
 assert.notEqual(key(s.cat),key(s.human),'cat and owner do not share a tile');
 assert.equal(g.tricks.state().used.face,true,'face is spent');
 assert.match(g.nodes.get('toast').textContent,/too cute/,'aww reaction in English');
 forceCapture(g);assert.equal(g.test.getState().lives,2,'second capture in the same room costs a heart');
 g.test.choose(2,false);assert.equal(g.tricks.state().used.face,false,'ready again in the next room');
 const z=boot({unlocked:1});z.setLang('zh');z.test.choose(1,false);forceCapture(z);assert.match(z.nodes.get('toast').textContent,/好可爱，算了/,'aww reaction in Chinese');
});

check('Loaf: stays put for a turn, hidden unless the owner is adjacent, ends on the next move, once per room',()=>{
 const g=boot({unlocked:2});g.test.choose(1,false);let s=g.test.getState();
 const before={...s.cat},steps=s.steps;
 assert.equal(g.tricks.use('loaf'),true,'Loaf used');s=g.test.getState();
 assert.deepEqual({...s.cat},before,'cat stays put');assert.equal(s.steps,steps+1,'Loaf costs a turn');
 // Owner two tiles away in a clear straight line would normally see the cat.
 const c=s.cat,spot=DIRS.map(([dx,dy])=>({x:c.x+2*dx,y:c.y+2*dy,m:{x:c.x+dx,y:c.y+dy}})).find(p=>open(s,p)&&open(s,p.m));
 assert.ok(spot,'a clear spot two tiles away');s.human={x:spot.x,y:spot.y};s.guardMode='patrol';s.distractionTurns=0;s.sleepTurns=0;s.lightTurns=0;
 assert.equal(g.tricks.visibleNow(),false,'loafing cat unseen at distance 2');
 s.human={...spot.m};assert.equal(g.tricks.visibleNow(),true,'loafing cat seen by an adjacent owner');
 s.human={x:spot.x,y:spot.y};
 const away=DIRS.find(([dx,dy])=>open(s,{x:c.x+dx,y:c.y+dy})&&!(c.x+dx===spot.m.x&&c.y+dy===spot.m.y));
 g.test.move(...away);s=g.test.getState();assert.equal(g.tricks.state().loafing,false,'Loaf ends on the next move');
 assert.equal(g.tricks.use('loaf'),false,'Loaf only once per room');
});

check('Loaf lasts one owner turn: a Wait after it does not keep the cat hidden',()=>{
 const g=boot({unlocked:2});g.test.choose(1,false);let s=g.test.getState();
 assert.equal(g.tricks.use('loaf'),true,'Loaf used');s=g.test.getState();
 assert.equal(g.tricks.state().loafing,true,'loafing through the loaf turn');
 const c=s.cat,spot=DIRS.map(([dx,dy])=>({x:c.x+2*dx,y:c.y+2*dy,m:{x:c.x+dx,y:c.y+dy}})).find(p=>open(s,p)&&open(s,p.m));
 assert.ok(spot,'a clear spot two tiles away');
 assert.equal(g.tricks.visibleNow(),false,'hidden right after the loaf turn');
 g.nodes.get('wait').onclick();s=g.test.getState();
 assert.equal(g.tricks.state().loafing,false,'the next Wait ends Loaf');
 s.human={x:spot.x,y:spot.y};s.guardMode='patrol';s.distractionTurns=0;s.sleepTurns=0;s.lightTurns=0;
 assert.equal(g.tricks.visibleNow(),true,'after Loaf ends, an owner two tiles away in clear sight sees the cat');
});

check('Zoomies: two single steps in one owner turn, corners allowed, fish on the first tile count, once per room',()=>{
 const g=boot({unlocked:4});g.test.choose(4,false);g.tricks.carry('zoomies');
 let s=g.test.getState();
 // Control: without Zoomies the owner moves after a single step.
 const c0={...s.cat},h0={...s.human};
 const d1=DIRS.find(([dx,dy])=>open(s,{x:c0.x+dx,y:c0.y+dy})&&DIRS.some(([ex,ey])=>ex!==-dx&&ey!==-dy&&(ex!==dx||ey!==dy)&&open(s,{x:c0.x+dx+ex,y:c0.y+dy+ey})));
 const d2=DIRS.find(([ex,ey])=>(ex!==-d1[0]||ey!==-d1[1])&&(ex!==d1[0]||ey!==d1[1])&&open(s,{x:c0.x+d1[0]+ex,y:c0.y+d1[1]+ey}));
 const ctl=boot({unlocked:4});ctl.test.choose(4,false);ctl.test.move(...d1);assert.notEqual(key(ctl.test.getState().human),key(h0),'control: owner moves after one step');
 const steps=s.steps;assert.equal(g.tricks.use('zoomies'),true,'Zoomies armed');assert.equal(g.test.getState().steps,steps,'arming is free');
 g.test.move(...d1);s=g.test.getState();
 assert.deepEqual({...s.human},h0,'owner does not move after the first zoomies step');
 assert.equal(g.tricks.state().zoom,1,'one zoomies step left');
 g.test.move(...d2);s=g.test.getState();
 assert.deepEqual({...s.cat},{x:c0.x+d1[0]+d2[0],y:c0.y+d1[1]+d2[1]},'the second step turns a corner');
 assert.ok(Math.abs(s.human.x-h0.x)+Math.abs(s.human.y-h0.y)<=1,'owner takes a single turn for both steps');
 assert.equal(g.tricks.state().zoom,0,'zoomies spent');assert.equal(s.steps,steps+2,'two steps counted');
 assert.equal(g.tricks.use('zoomies'),false,'Zoomies only once per room');
 // A fish on the first zoomies tile is still stolen.
 const f=boot({unlocked:4});f.test.choose(4,false);f.tricks.carry('zoomies');s=f.test.getState();
 const fish=s.fish[0],side=DIRS.map(([dx,dy])=>({x:fish.x-dx,y:fish.y-dy,dx,dy})).find(p=>open(s,p));
 s.cat={x:side.x,y:side.y};const hf={...s.human};f.tricks.use('zoomies');f.test.move(side.dx,side.dy);s=f.test.getState();
 assert.equal(s.got,1,'fish on the first tile is taken');assert.deepEqual({...s.human},hf,'owner still holds after the fish step');
});

check('daily and Day 2 rooms use tricks too',()=>{
 const g=boot({unlocked:2});g.test.choose(0,true);assert.equal(g.tricks.state().active,true,'active in the daily room');
 assert.equal(g.tricks.use('loaf'),true,'Loaf works in the daily room');
 const d=boot({unlocked:9});d.test.choose(9,false);assert.equal(d.tricks.state().active,true,'active in Day 2');
});

check('labels exist in en and zh and follow the language switch',()=>{
 const g=boot({unlocked:4});g.test.choose(4,false);
 const want={face:['Innocent face','无辜脸'],loaf:['Loaf','揣手装抱枕'],zoomies:['Zoomies','跑酷']};
 for(const [id,[en,zh]] of Object.entries(want)){assert.equal(g.tricks.label(id,'en'),en);assert.equal(g.tricks.label(id,'zh'),zh)}
 assert.equal(g.tricks.button.hidden,false,'trick button shown from room 2');
 assert.match(g.tricks.button.textContent,/Tricks/,'English button label');
 assert.ok(list(g.tricks.rows()).every(r=>/Ready|Auto|Used|Not carried/.test(r)),'English rows show ready/used state');
 g.setLang('zh');assert.match(g.tricks.button.textContent,/把戏/,'Chinese button label');
 assert.ok(list(g.tricks.rows()).every(r=>/可用|自动|已用|未携带/.test(r)),'Chinese rows show ready/used state');
 const tx=g.tricks.strings();assert.deepEqual(Object.keys(tx.en).sort(),Object.keys(tx.zh).sort(),'every string exists in both languages');
 assert.ok(Object.values(tx.en).concat(Object.values(tx.zh)).every(v=>typeof v==='string'&&v.length>0),'no empty strings');
});

for(const r of results)console.log((r[0]==='ok'?'  ok   ':'  FAIL ')+r[1]+(r[2]?' -- '+r[2]:''));
const failed=results.filter(r=>r[0]!=='ok').length;
if(failed)throw Error(`VIP Pawsibly tricks test: ${failed} of ${results.length} cases failed.`);
console.log(`VIP Pawsibly tricks test passed: ${results.length} cases.`);
