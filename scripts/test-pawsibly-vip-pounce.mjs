/* Deterministic check of the VIP Pawsibly Pounce rules (src/vip-games/pawsibly-innocent/game.js), run headless in a vm like check-pawsibly. */
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const source=fs.readFileSync('src/vip-games/pawsibly-innocent/classic/game.js','utf8');
new vm.Script(source,{filename:'game.js'});
const nop=()=>{},nodes=new Map(),listeners={},saved={};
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
// Arrays made inside the vm belong to its realm; copy them so strict comparisons see plain arrays.
const targets=()=>Array.from(test.pounceTargets(),t=>({x:t.x,y:t.y}));
assert.ok(test&&test.pounceTargets,'VIP test hook exposes pounceTargets');
const key=p=>p.x+','+p.y;
// A cat can enter a tile that is in bounds, not furniture/wall, and not where the owner or the vacuum stands.
const open=(s,p)=>p.x>=0&&p.x<10&&p.y>=0&&p.y<7&&!['#','S'].includes(s.grid[p.y][p.x])&&key(p)!==key(s.human)&&!(s.vacuum&&key(p)===key(s.vacuum));
const shiftKey=(k)=>listeners.keydown({key:k,code:k,shiftKey:true,repeat:false,preventDefault:nop,target:{tagName:'CANVAS'}});
const DIRS={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowUp:[0,-1]};
let checked=0,pounced=0,refilled=0,blocked=0,vacuumMoved=0;

// 1. Room 1 keeps its tutorial: no pounce offered while the guided route runs.
test.choose(0,false);
assert.deepEqual(targets(),[],'No pounce while the room-1 tutorial route is active');

for(let room=1;room<test.rooms.length;room++){
 test.choose(room,false);let s=test.getState();
 // 2. Every room starts with one charge.
 assert.equal(s.pounce,1,`room ${room+1} starts with one pounce charge`);
 // 3. Targets: exactly the straight 2-tile landings whose middle and landing tiles are both open (no leaping over or onto furniture, walls, the owner or the vacuum; no diagonals).
 const start={...s.cat};
 for(let y=0;y<7;y++)for(let x=0;x<10;x++){if(!open(s,{x,y}))continue;s.cat={x,y};
  const want=Object.values(DIRS).filter(([dx,dy])=>open(s,{x:x+dx,y:y+dy})&&open(s,{x:x+2*dx,y:y+2*dy})).map(([dx,dy])=>key({x:x+2*dx,y:y+2*dy})).sort();
  assert.deepEqual(targets().map(key).sort(),want,`room ${room+1} cat ${x},${y}: pounce targets`);checked++;}
 s.cat=start;
 // 4. A pounce from the start tile moves the cat 2 tiles, spends the charge, counts 2 steps, and the owner moves at most 1 tile.
 const dir=Object.entries(DIRS).find(([,d])=>targets().some(t=>t.x===s.cat.x+2*d[0]&&t.y===s.cat.y+2*d[1]));
 // Rooms whose start tile offers no straight pounce skip 4-5 but still run the refill check (6).
 if(dir){
 // Slow vacuums move on even step counts; leap from an odd count so the leap itself must give the vacuum its move.
 if(s.vacuum&&!s.fastVacuum)s.steps=1;
 const [name,[dx,dy]]=dir,before={...s.cat},human={...s.human},steps=s.steps,vac=s.vacuum?{...s.vacuum}:null,vacDir=s.vacuumDir;
 shiftKey(name);s=test.getState();pounced++;
 // The vacuum takes its one move on a leap turn (it moves, or turns around at a wall).
 if(vac&&!s.done){assert.ok(key(s.vacuum)!==key(vac)||s.vacuumDir!==vacDir,`room ${room+1}: the vacuum moves on a leap turn`);vacuumMoved++}
 // The first pounce is remembered so the one-time introduction does not come back.
 assert.equal(JSON.parse(saved['pawsibly-innocent-save-v1']||'{}').pounceSeen,true,`room ${room+1}: pounceSeen is saved`);
 assert.deepEqual({...s.cat},{x:before.x+2*dx,y:before.y+2*dy},`room ${room+1}: pounce lands 2 tiles away`);
 assert.equal(s.steps,steps+2,`room ${room+1}: a pounce counts 2 steps`);
 assert.ok(Math.abs(s.human.x-human.x)+Math.abs(s.human.y-human.y)<=1,`room ${room+1}: the owner takes at most 1 step during a pounce`);
 if(!s.done){
  assert.equal(s.pounce,s.got>0&&s.fish.some(f=>key(f)===key(s.cat))?1:0,`room ${room+1}: the pounce spends its charge unless it lands on a fish`);
  // 5. Without a charge nothing is offered and Shift+arrow does not move the cat.
  if(s.pounce===0){assert.deepEqual(targets(),[],`room ${room+1}: no targets without a charge`);
   const at={...s.cat};const d2=Object.entries(DIRS).find(([,d])=>open(s,{x:at.x+d[0],y:at.y+d[1]})&&open(s,{x:at.x+2*d[0],y:at.y+2*d[1]}));
   if(d2){shiftKey(d2[0]);assert.deepEqual({...test.getState().cat},at,`room ${room+1}: Shift+arrow without a charge does not move`);blocked++}}
 }
 }
 // 6. Stealing a fish refills the charge.
 test.choose(room,false);s=test.getState();s.pounce=0;
 const fish=s.fish.find(f=>!s.taken.has(key(f)));
 const side=fish&&Object.values(DIRS).map(([ax,ay])=>({x:fish.x-ax,y:fish.y-ay,ax,ay})).find(p=>open(s,p)&&key(p)!==key(s.human));
 if(side){s.cat={x:side.x,y:side.y};const got=s.got;test.move(side.ax,side.ay);s=test.getState();
  assert.equal(s.got,got+1,`room ${room+1}: the fish is taken`);assert.equal(s.pounce,1,`room ${room+1}: a fish refills the pounce charge`);refilled++}
}
// 7. The hint names the marks the board actually draws (route dot, dashed ring), in both languages.
assert.ok(source.includes('then a dotted tile')&&source.includes('tap a ringed tile'),'English pounce hints name the dot and ring marks');
assert.ok(source.includes('带圆点的落点')&&source.includes('点带圈的落点'),'Chinese pounce hints name the same marks');
assert.ok(!/glowing tile|亮起的落点/.test(source),'No hint refers to glowing tiles that are no longer drawn');
assert.ok(pounced>=12&&refilled>=12&&blocked>=6&&vacuumMoved>=1,`enough rooms exercised: pounced ${pounced}, refilled ${refilled}, blocked ${blocked}, vacuum ${vacuumMoved}`);
console.log(`VIP Pawsibly pounce test passed: ${test.rooms.length} rooms, ${checked} cat positions checked for pounce targets, ${pounced} pounces, ${blocked} no-charge refusals, ${refilled} fish refills, ${vacuumMoved} vacuum moves on leap turns.`);
