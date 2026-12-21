/* VIP Pawsibly: owner suspicion (主人起疑), a learning owner (src/vip-games/pawsibly-innocent/game.js, module block "suspicion").
   Headless vm runs, like check-pawsibly. Covers the inputs (first sighting +20, further exposed turn +10, vase +15, heard
   footsteps +5, capture +25, external vipHook("suspicion",n)), wary at 50 (up to 2 seen tiles become extra patrol stops, sight +1
   once, one-time hint), on guard at 100 (4 owner turns at the nearest untaken fish, or by the cat flap with 3+ fish, then 70),
   the under-30 escape bonus (+60), the HUD meter and board tag in en and zh, the room-1 tutorial left exactly as it was, and a bot
   simulation over the 15 non-tutorial rooms and some daily boards (no wall walking, the guard always ends, every run ends). */
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const FILE='src/vip-games/pawsibly-innocent/classic/game.js',BASE_FILE='src/vip-games/pawsibly-innocent/game.js'; // classic since the act-innocent redo
const source=fs.readFileSync(FILE,'utf8');
const css=fs.readFileSync('src/vip-games/pawsibly-innocent/classic/single-screen.css','utf8');
new vm.Script(source,{filename:'game.js'});
const key=p=>p.x+','+p.y,eq=(a,b)=>!!a&&!!b&&a.x===b.x&&a.y===b.y,copy=p=>p?{x:p.x,y:p.y}:null;

function boot(src=source,date=null){
 const nop=()=>{},nodes=new Map(),listeners={},saved={},created=[],drawn=[];const raf=[];
 const target={createLinearGradient:()=>({addColorStop:nop}),measureText:t=>({width:[...String(t)].length*9}),fillText:t=>drawn.push(String(t))};
 const ctx=new Proxy(target,{get(o,k){return o[k]??nop},set(o,k,v){o[k]=v;return true}});
 function element(id){const el={id,style:{setProperty:nop,removeProperty:nop},classList:{add:nop,remove:nop,toggle:nop,contains:()=>false},hidden:id==="resetConfirm",children:[],dataset:{},
  removeChild(c){const i=el.children.indexOf(c);if(i>=0)el.children.splice(i,1);c.parentNode=null;return c},
  appendChild(c){if(c.parentNode&&c.parentNode!==el)c.parentNode.children.splice(c.parentNode.children.indexOf(c),1);if(!el.children.includes(c))el.children.push(c);c.parentNode=el;return c},
  setAttribute(k,v){el['@'+k]=String(v)},getAttribute:k=>el['@'+k]??null,removeAttribute(k){delete el['@'+k]},querySelectorAll:()=>[],querySelector:()=>null,closest:()=>null,
  addEventListener(type,cb){listeners[id+':'+type]=cb},getContext:()=>ctx,focus:nop,
  getBoundingClientRect:()=>({left:0,top:0,right:840,bottom:588,width:840,height:588})};return el}
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,element(id));return nodes.get(id)},
  createElement(tag){const el=element('');el.tagName=String(tag).toUpperCase();created.push(el);return el},
  querySelector:()=>null,querySelectorAll:()=>[],documentElement:element('html')};
 const window={MorrowwishI18n:{get:()=>'en'},arcadeMetric:nop,addEventListener(name,h){listeners[name]=h}};
 const RealDate=Date;const D=date?class extends RealDate{constructor(...a){super(...(a.length?a:[date+'T12:00:00Z']))}static now(){return new RealDate(date+'T12:00:00Z').getTime()}}:Date;
 vm.runInNewContext(src,{window,document,performance:{now:()=>1000},navigator:{},Date:D,Math,console,URLSearchParams,location:{search:''},
  localStorage:{getItem:k=>saved[k]??null,setItem:(k,v)=>saved[k]=v,removeItem:k=>delete saved[k]},
  requestAnimationFrame:fn=>{raf.push(fn);return raf.length},setInterval:()=>1,clearInterval:nop,setTimeout:()=>1,clearTimeout:nop},{timeout:5000});
 const test=window.__PAWSIBLY_TEST__;
 const g={test,nodes,listeners,created,drawn,
  get s(){return test.getState()},
  get sus(){return test.vip.suspicion},
  wait(){nodes.get('wait').onclick()},
  move(dx,dy){test.move(dx,dy)},
  frame(){const fs=raf.splice(0);drawn.length=0;for(const f of fs)f(2000);return [...drawn]},
  lang(l){listeners['morrowwish-language-change']({detail:{lang:l}})},
  meter(){return created.find(e=>e.id==='suspicionMeter')||null},
  toast(){return nodes.get('toast').textContent||''},
  intent(){return nodes.get('guardIntent').textContent||''}};
 return g;
}

// A deterministic open test room: all floor, a cat flap, chosen fish/boxes/vases/walls and a patrol. Room 2 rules (mechanic 1).
function arena(g,{cat,human,door={x:9,y:3},fish=[[0,0],[0,6],[9,0]],boxes=[],vases=[],walls=[],patrol=null,room=1}){
 g.test.choose(room,false);const s=g.s;
 // These cases test the owner, not the cat: spend the cat's tricks (Innocent face would absorb the captures counted here).
 if(s.tricks)Object.assign(s.tricks.used,{face:true,loaf:true,zoomies:true});
 s.grid=Array.from({length:7},()=>Array.from({length:10},()=>'.'));
 for(const [x,y] of walls)s.grid[y][x]='#';s.grid[door.y][door.x]='E';
 const P=([x,y])=>({x,y});
 Object.assign(s,{cat:P(cat),start:P(cat),catFrom:P(cat),human:P(human),humanStart:P(human),humanFrom:P(human),door:{...door},
  fish:fish.map(P),vases:vases.map(P),boxes:boxes.map(P),vacuum:null,yarnBall:null,relic:null,light:null,milk:null,creak:null,
  leafTiles:null,coverTiles:null,sleepTurns:0,guardMode:'patrol',lightTurns:0,patrol:0,room:{...s.room,patrol:patrol||[human]}});
 g.test.vip.suspicion.reset();
 return s;
}

const g=boot();
const S=g.sus;
assert.ok(S&&typeof S.value==='function','VIPT.suspicion is exposed on the test hook');
assert.deepEqual({WARY:S.WARY,GUARD:S.GUARD,AFTER_GUARD:S.AFTER_GUARD,CLEAN:S.CLEAN,BONUS:S.BONUS,GUARD_TURNS:S.GUARD_TURNS},
 {WARY:50,GUARD:100,AFTER_GUARD:70,CLEAN:30,BONUS:60,GUARD_TURNS:4},'thresholds');
assert.deepEqual({...S.GAIN},{spotted:20,exposed:10,vase:15,footsteps:5,caught:25},'input gains');

// 1. Inputs. First sighting +20, a further exposed turn +10, then an exposed-turn capture (+10 and +25).
let s=arena(g,{cat:[2,3],human:[5,3],boxes:[[0,0]]});
assert.equal(S.value(),0,'a room starts at 0');
g.move(1,0);s=g.s;
assert.equal(s.exposure,1,'the cat is spotted');assert.equal(S.value(),20,'first sighting of an episode: +20');
s.invincible=2;g.wait();s=g.s;
assert.equal(s.exposure,1);assert.deepEqual(copy(s.human),{x:4,y:3},'the owner steps toward the cat');
assert.equal(S.value(),30,'a further exposed turn: +10');
g.move(0,-1);s=g.s;
assert.equal(s.caughtCount,1,'the second exposed turn catches the cat');
assert.equal(S.value(),65,'that exposed turn +10 and the capture +25');
// 2. Wary at 50+: the two tiles where the cat was seen become patrol stops, sight +1 once, one-time hint.
assert.equal(S.state().wary,true,'wary from 50');
assert.deepEqual(Array.from(S.state().stops,copy),[{x:3,y:3},{x:3,y:2}],'the two seen tiles are remembered as patrol stops');
assert.equal(s.vipSight,1,'the wary owner sees 1 tile further');
const WARY_EN="The owner is suspicious: they'll recheck where they saw you";
s.cat={x:0,y:0};g.wait();s=g.s;
assert.equal(g.toast(),WARY_EN,'the wary hint shows once the capture message is cleared');
const visits=[];for(let i=0;i<12;i++){g.wait();s=g.s;visits.push(key(s.human));assert.ok(s.grid[s.human.y][s.human.x]==='.','owner stays on floor')}
assert.ok(visits.includes('3,3')&&visits.includes('3,2')&&visits.includes('5,3'),'the wary owner rechecks both seen tiles and keeps the old patrol: '+visits.join(' '));
assert.match(g.intent(),/rechecking where you were seen|Patrolling/,'owner status names the recheck');
let shown=0;for(let i=0;i<10;i++){g.wait();if(g.toast()===WARY_EN)shown++}
assert.equal(shown,0,'the wary hint is one-time');
// Footsteps +5 (the owner hears a cat within 4 tiles, out of sight). Fresh arena.
s=arena(g,{cat:[2,2],human:[5,0],walls:[[4,0],[4,1]]});s.steps=5;
g.move(1,0);s=g.s;
assert.equal(s.guardMode,'curious','the owner heard footsteps');assert.equal(S.value(),5,'footsteps: +5');
// Vase +15.
s=arena(g,{cat:[2,3],human:[9,6],vases:[[3,3]],walls:[[4,3],[3,4],[3,2]]});
g.move(1,0);assert.equal(g.s.broken.size,1);assert.equal(S.value(),15,'vase broken: +15');
// External vipHook("suspicion",n), clamped to 0-100.
S.emit('suspicion',12);assert.equal(S.value(),27,'external input');
S.emit('suspicion',500);assert.equal(S.value(),100,'capped at 100');

// 3. On guard at 100: 4 owner turns at the nearest untaken fish, then suspicion drops to 70.
s=arena(g,{cat:[0,3],human:[5,3],boxes:[[0,3]],fish:[[7,3],[2,6],[9,0]],patrol:[[5,3],[5,1]]});
S.emit('suspicion',100);
assert.equal(S.state().guard,true,'on guard at 100');
const modes=[],values=[],spots=[],toasts=[];
for(let i=0;i<5;i++){g.wait();s=g.s;modes.push(s.guardMode);values.push(S.value());spots.push(key(s.human));toasts.push(g.toast())}
assert.match(toasts[0],/guards a fish for 4 turns/,'the guard is announced with its counterplay');
assert.match(g.frame().join('|'),/^(?!.*Guarding the fish)/,'no guard tag once the guard is over');
assert.deepEqual(modes,['guard','guard','guard','guard','patrol'],'guard lasts 4 owner turns');
assert.deepEqual(values,[100,100,100,100,70],'then suspicion drops to 70');
assert.deepEqual(spots.slice(0,4),['6,3','7,3','7,3','7,3'],'the owner walks to the nearest untaken fish and stands on it');
assert.equal(S.summary().guards,1);
// With 3 fish the owner guards the cat flap instead (from a neighbouring floor tile; nobody stands on the flap).
s=g.s;s.got=3;S.emit('suspicion',30);
g.wait();s=g.s;
const post=S.state().post;
assert.ok(post&&Math.abs(post.x-9)+Math.abs(post.y-3)===1,'with 3 fish the guard post is next to the flap');
assert.match(g.intent(),/Guarding the flap/,'owner status: guarding the flap');
{const f=g.frame();assert.ok(f.includes('Guarding the flap'),'board tag on the flap (en)');
 assert.ok(f.includes('GUARD')&&!f.includes('PATROL'),'the owner tag says GUARD, not PATROL, while guarding')}
g.lang('zh');
assert.match(g.intent(),/守着猫门/,'owner status in zh');
assert.ok(g.frame().includes('守着')&&!g.frame().includes('巡逻'),'owner tag in zh while guarding');
assert.ok(g.frame().includes('守着猫门'),'board tag on the flap (zh)');
assert.match(g.meter().textContent,/^主人起疑 [▮▯]{5}$/,'zh meter');
g.lang('en');
assert.match(g.meter().textContent,/^Suspicion [▮▯]{5}$/,'en meter');
for(let i=0;i<6;i++){g.wait();s=g.s;assert.notEqual(s.grid[s.human.y][s.human.x],'E','the owner never stands on the flap')}
assert.equal(S.state().guard,false,'the flap guard also ends');
// A guard that started at the flap and moves to a fish (a capture dropped one) re-announces the fish, never a stale flap hint.
s=arena(g,{cat:[0,3],human:[5,3],boxes:[[0,3]],fish:[[7,3],[2,6],[9,0]],patrol:[[5,3],[5,1]]});
s.got=3;for(const f of [[2,6],[9,0],[7,3]])s.taken.add(f.join(','));S.emit('suspicion',100);g.wait();
assert.equal(S.state().postKind,'door');assert.match(g.toast(),/guards the cat flap/,'flap guard announced');
s=g.s;s.got=2;s.taken.delete('7,3');g.wait();
assert.equal(S.state().postKind,'fish','the post moved to the dropped fish');
assert.match(g.intent(),/fish/i,'owner status names the fish');
assert.match(g.toast(),/guards a fish/,'the hint follows the post: fish, not the flap');

// 4. Rewards: escaping under 30 earns +60 and says so. Same route twice, once with suspicion at 30.
function cleanRun(extra){s=arena(g,{cat:[0,1],human:[9,6],door:{x:9,y:0},fish:[[1,1],[2,1],[3,1]],patrol:[[9,6]]});if(extra)S.emit('suspicion',extra);
 for(let i=0;i<3;i++)g.move(1,0);
 assert.equal(g.s.got,3);
 const ready=g.toast();
 for(let i=0;i<6;i++)g.move(1,0);g.move(0,-1);
 assert.equal(g.s.done&&g.s.winning,true,'the clean run escapes');return {score:g.s.score,ready,end:g.toast(),sum:S.summary(),line:g.nodes.get('resultScore')?.textContent||''}}
const clean=cleanRun(0),seen=cleanRun(30);
assert.equal(clean.score-seen.score,60,'Not even suspicious: +60 score');
assert.equal(clean.sum.bonus,true);assert.equal(seen.sum.bonus,false);
assert.match(clean.ready,/Not even suspicious/,'the bonus is announced once the flap opens');
assert.match(clean.end,/Not even suspicious! \+60/,'and on escape');
assert.match(clean.line,/Not even suspicious! \+60/,'the result card score line names the +60');assert.doesNotMatch(seen.line,/suspicious/i,'no +60 line without the bonus');
assert.equal(clean.sum.value,0);assert.equal(clean.sum.peak,0);
assert.deepEqual(Object.keys(clean.sum).sort(),['bonus','daily','events','guards','peak','room','stops','value','wary'],'end-of-room summary');

// 5. HUD meter: 5 cells, hidden from room 1; CSS block present and the meter reuses existing colours.
s=arena(g,{cat:[0,0],human:[9,6]});S.emit('suspicion',50);g.wait();
assert.equal(g.meter().textContent,'Suspicion ▮▮▮▯▯','50 suspicion shows 3 of 5 cells');
assert.equal(g.meter().parentNode,g.nodes.get('heistStatus'),'the meter sits in the fish and hearts status');
assert.ok(css.includes('/* ==== VIP module: suspicion ==== */'),'CSS block');

// 6. Room 1 tutorial: module inactive, same play as the hook-bus base commit.
g.test.choose(0,false);
S.emit('suspicion',80);g.move(1,0);
assert.equal(S.active(),false);assert.equal(S.value(),0,'room 1 ignores suspicion');assert.equal(g.s.vipSight,undefined);
assert.ok(!g.nodes.get('heistStatus').children.includes(g.meter()),'no meter in room 1');
g.test.choose(0,true);assert.equal(S.active(),true,'daily boards use the module, even on the room-1 map');
let baseSrc=null;try{baseSrc=execFileSync('git',['show','76786485:'+BASE_FILE],{encoding:'utf8',stdio:['ignore','pipe','ignore']})}catch{}
if(baseSrc){
 const a=boot(),b=boot(baseSrc);let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const snap=x=>JSON.stringify({cat:x.s.cat,human:x.s.human,mode:x.s.guardMode,exp:x.s.exposure,lives:x.s.lives,score:x.s.score,steps:x.s.steps,got:x.s.got,caught:x.s.caughtCount,done:x.s.done,sight:x.s.vipSight??0,
  tip:x.nodes.get('visionTip').textContent,intent:x.intent(),heist:x.nodes.get('heistStatus').textContent,kids:x.nodes.get('heistStatus').children.length});
 for(let run=0;run<6;run++){a.test.choose(0,false);b.test.choose(0,false);
  for(let i=0;i<70&&!a.s.done;i++){const r=rnd();if(r<.15){a.wait();b.wait()}else{const [dx,dy]=[[1,0],[-1,0],[0,1],[0,-1]][Math.floor(r*4)%4];a.move(dx,dy);b.move(dx,dy)}
   assert.equal(snap(a),snap(b),`room 1 run ${run} turn ${i}: same as before the suspicion module`)}}
}else console.log('note: base commit 76786485 not available, room-1 differential skipped');

// 7. Every player-visible string in en and zh.
for(const [en,zh] of [[WARY_EN,'主人起疑了：会回去查看你被看到的地方'],['Guarding the flap','守着猫门'],['Guarding the fish','守着小鱼'],['Suspicion ','主人起疑 '],
 ['Not even suspicious! +60','毫无嫌疑！+60'],['Not even suspicious: escape now for +60','毫无嫌疑，现在逃走再得 +60'],['rechecking where you were seen','回去查看你被看到的地方']])
 assert.ok(source.includes(en)&&source.includes(zh),'en and zh: '+en);

// 8. Bot simulation over the 15 non-tutorial rooms and daily boards, normal and forced-messy (starting at 90, so the guard fires
//    early and again). Invariants every turn: the owner stays on floor (never a wall, sofa, box or the flap), moves at most 1
//    tile, the guard ends after 4 owner turns at 70 or more, the bar stays in 0-100, and every run ends.
function bot(x,label,maxTurns=400){const T=x.test;let s=x.s,turns=0,guardRun=0,prevCaught=0,prevGuards=0;const Sx=x.sus;const recent=[];
 const pass=p=>p.x>=0&&p.x<10&&p.y>=0&&p.y<7&&!['#','S'].includes(s.grid[p.y][p.x])&&!eq(p,s.human)&&!(s.vacuum&&eq(p,s.vacuum));
 const dist=(from,to)=>{const q=[from],seen=new Map([[key(from),0]]);for(let i=0;i<q.length;i++){const p=q[i];if(eq(p,to))return seen.get(key(p));for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const n={x:p.x+dx,y:p.y+dy};if(!seen.has(key(n))&&(pass(n)||eq(n,to))&&!(eq(n,s.door)&&!eq(n,to))){seen.set(key(n),seen.get(key(p))+1);q.push(n)}}}return 99};
 while(!s.done&&turns<maxTurns){turns++;
  const goals=s.got>=3?[s.door]:s.fish.filter(f=>!s.taken.has(key(f)));
  const near=p=>Math.abs(p.x-s.human.x)+Math.abs(p.y-s.human.y);
  const cost=(p,waiting)=>{const g0=Math.min(...goals.map(t=>dist(p,t)));const hid=s.boxes.some(b=>eq(b,p));return (Sx.sees(p)?60:0)+(near(p)<=1?80:near(p)<=2&&!hid?12:0)+g0+(waiting?(hid?0.5:2):0)+recent.filter(k=>k===key(p)).length*1.5};
  const opts=[[0,0,cost(s.cat,true)]];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const p={x:s.cat.x+dx,y:s.cat.y+dy};if(pass(p)&&(!eq(p,s.door)||s.got>=3))opts.push([dx,dy,cost(p,false)])}
  opts.sort((a,b)=>a[2]-b[2]);const [dx,dy]=opts[0];const before=copy(s.human);
  if(dx||dy)x.move(dx,dy);else x.wait();s=x.s;recent.push(key(s.cat));if(recent.length>12)recent.shift();
  if(s.done)break;
  const t=s.grid[s.human.y][s.human.x];
  assert.ok(t!=='#'&&t!=='S'&&t!=='E'&&!s.boxes.some(b=>eq(b,s.human)),`${label}: owner on floor (${key(s.human)} ${t})`);
  if(s.caughtCount===prevCaught)assert.ok(Math.abs(s.human.x-before.x)+Math.abs(s.human.y-before.y)<=1,`${label}: owner moves at most 1 tile a turn`);
  prevCaught=s.caughtCount;
  const st=Sx.state();assert.ok(st.guardUsed<=4,`${label}: guard turns ${st.guardUsed}`);
  if(st.guards!==prevGuards){prevGuards=st.guards;guardRun=0}
  if(st.guard)guardRun++;else{if(guardRun)assert.ok(Sx.value()>=70,`${label}: the guard ends at 70 or more (${Sx.value()})`);guardRun=0}
  assert.ok(guardRun<=5,`${label}: guard flag stays on ${guardRun} turns`);
  assert.ok(Sx.value()>=0&&Sx.value()<=100,`${label}: value in range`);
 }
 return {done:s.done,win:s.winning,turns,sum:Sx.summary(),spotted:s.spottedCount||0,caught:s.caughtCount};
}
const results=[];
for(let room=1;room<g.test.rooms.length;room++){g.test.choose(room,false);results.push({label:'room '+(room+1),...bot(g,'room '+(room+1))})}
for(const date of ['2026-12-21','2026-12-22','2026-12-23','2027-01-05','2027-02-14']){const d=boot(source,date);d.test.choose(0,true);results.push({label:'daily '+date+' (map '+(d.s.index+1)+')',...bot(d,'daily '+date)})}
// Forced-messy runs: start each room at 90 so the guard fires early and repeatedly; the bot must still finish every room.
for(let room=1;room<g.test.rooms.length;room++){g.test.choose(room,false);S.emit('suspicion',90);results.push({label:'room '+(room+1)+' messy',...bot(g,'room '+(room+1)+' messy')})}
if(process.env.SUS_DEBUG)console.log(results.map(r=>`${r.label}: ${r.win?'won':'lost'} in ${r.turns}, suspicion ${r.sum.value} (peak ${r.sum.peak}), guards ${r.sum.guards}, spotted ${r.spotted}, caught ${r.caught} ev ${JSON.stringify(r.sum.events)}`).join('\n'));
for(const r of results)assert.ok(r.done,`${r.label}: the run ends (${r.turns} turns)`);
const wins=results.filter(r=>r.win).length,guards=results.reduce((a,r)=>a+r.sum.guards,0),wary=results.filter(r=>r.sum.wary).length;
const cleanOnes=results.filter(r=>r.spotted===0&&r.caught===0&&!r.label.includes('messy'));
for(const r of cleanOnes)assert.ok(r.sum.value<30,`${r.label}: a run never spotted stays under 30 (got ${r.sum.value})`);
assert.ok(guards>=20&&wary>=10,`the bots exercise the guard (${guards}) and wary (${wary}) states`);

// 9. Winnability: a search over real game turns (snapshot and restore of the room state) must find an escape in every
//    non-tutorial room and the daily boards, both from 0 and when the owner starts on guard at 100.
function solve(x,label,start){const T=x.test,s0=x.s,Sx=x.sus;if(start)Sx.emit('suspicion',start);
 const REF=new Set(['room','scene','extras','grid']);
 const clone=v=>Object.prototype.toString.call(v)==='[object Set]'?new v.constructor(v):Array.isArray(v)?v.map(clone):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,w])=>[k,clone(w)])):v;
 const snap=()=>{const o={};for(const [k,v] of Object.entries(x.s))o[k]=REF.has(k)?v:clone(v);return o};
 const restore=o=>{const s=x.s;for(const k of Object.keys(s))delete s[k];for(const [k,v] of Object.entries(o))s[k]=REF.has(k)?v:clone(v)};
 const sig=s=>JSON.stringify([s.cat,s.human,s.got,[...s.taken].sort(),s.patrol,s.guardMode,s.noise,s.alert,s.lastSeen,s.searchTurns,s.curiosityCooldown,s.sleepTurns,s.distractionTurns,s.exposure,s.lives,s.invincible,s.vacuum,s.vacuumDir,s.steps%2,s.pressure,s.lightTurns>0,s.creakTriggered,s.finalAlert,s.catFrom,s.broken.size,s.pounce,s.sus.v,s.sus.guard,s.sus.guardUsed,s.sus.pt,s.sus.stops.length]);
 const D=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
 const h=s=>{const left=s.fish.filter(f=>!s.taken.has(key(f)));let at=s.cat,cost=0,need=Math.max(0,3-s.got);const pool=[...left];
  while(need-->0&&pool.length){pool.sort((a,b)=>D(at,a)-D(at,b));const f=pool.shift();cost+=D(at,f);at=f}return cost+D(at,s.door)+(3-s.lives)*25};
 const open=[{st:snap(),g:0,f:h(x.s)}],seen=new Set([sig(x.s)]);let expanded=0,won=null;
 while(open.length&&expanded<6000&&!won){open.sort((a,b)=>a.f-b.f);const node=open.shift();expanded++;
  for(const a of [[1,0],[-1,0],[0,1],[0,-1],null]){restore(node.st);const s=x.s;
   if(a){const p={x:s.cat.x+a[0],y:s.cat.y+a[1]};if(p.x<0||p.y<0||p.x>9||p.y>6||['#','S'].includes(s.grid[p.y][p.x])||eq(p,s.human)||(s.vacuum&&eq(p,s.vacuum)))continue;x.move(a[0],a[1])}else x.wait();
   const n=x.s;if(n.done){if(n.winning){won={steps:n.steps,score:n.score,sum:Sx.summary()};break}continue}
   const k=sig(n);if(seen.has(k))continue;seen.add(k);open.push({st:snap(),g:node.g+1,f:node.g+1+1.3*h(n)})}}
 return {label,start,won,expanded}}
const solved=[];
for(const start of [0,100]){
 for(let room=1;room<g.test.rooms.length;room++){g.test.choose(room,false);solved.push(solve(g,'room '+(room+1),start))}
 for(const date of ['2026-12-21','2026-12-22','2026-12-23','2027-01-05','2027-02-14']){const d=boot(source,date);d.test.choose(0,true);solved.push(solve(d,'daily '+date+' (map '+(d.s.index+1)+')',start))}}
for(const r of solved)assert.ok(r.won,`${r.label}${r.start?' starting on guard':''}: an escape exists (searched ${r.expanded} states)`);
const unseen=solved.filter(r=>!r.start&&r.won.sum.events.spotted===0&&r.won.sum.events.caught===0);
console.log(`VIP Pawsibly suspicion test passed: inputs, wary stops and sight, 4-turn guard then 70, +60 clean bonus, en/zh, room 1 unchanged${baseSrc?' (differential vs 76786485)':''}; bots ${wins}/${results.length} wins with ${guards} guards and ${wary} wary rooms, ${cleanOnes.length} unseen bot runs under 30; search escapes ${solved.length}/${solved.length} (from 0 and from an opening guard), ${unseen.filter(r=>r.won.sum.bonus).length}/${unseen.length} unseen escapes earn the clean bonus.`);
if(process.env.SUS_DEBUG)console.log(solved.map(r=>`${r.label} start ${r.start}: ${r.won?'escape in '+r.won.steps+' steps, suspicion '+r.won.sum.value+' peak '+r.won.sum.peak+' guards '+r.won.sum.guards+' '+JSON.stringify(r.won.sum.events):'none'} (${r.expanded} states)`).join('\n'));
