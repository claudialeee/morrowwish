// Run: node scripts/check-cat-bond-vip-umbral-reach.mjs
// VIP Cat Bond: Umbral Barrage (arcanePulse) shells track their target in flight, but the
// landing spot must stay within the skill's reach of where the shell was launched and inside
// the battle arena. Runs the real VIP battle code (src/vip-games/cat-bond/js) on isolated
// actors, at 60 fps and on one large frame. No browser.
import fs from 'node:fs';
const w={};
for(const n of ['data.js','skills.js','battle.js','skill-fx.js'])new Function('window','Skills',fs.readFileSync(new URL('../src/vip-games/cat-bond/js/'+n,import.meta.url),'utf8'))(w,w.Skills);
const S=w.Skills,P=w.Battle.CaptureBattle.prototype,sk=S.skillById('arcanePulse'),tests=[];
const check=(v,n)=>{if(!v)throw Error(n);tests.push(n)};
const SIDE=46,TOP=50,BOTTOM=50,W=800,H=550;
const actor=(x,y,i)=>({x,y,i,alive:true,cat:{species:'youling',uid:'a'+i}});
function arena(me,team,enemies){
  const hits=[];
  const b=Object.assign(Object.create(P),{W,H,topMargin:TOP,bottomMargin:BOTTOM,game:{isTouch:false},team,enemies,_umbralLobs:[],skillStrokes:[],vfx:{muzzle(){}},
    me(){return me},lockedEnemy(){return null},nearestEnemy(){return null},liveEnemies(){return this.enemies.filter(e=>e.alive)},resolveHit(...a){hits.push(a)}});
  const launches=[];const launch=P.launchUmbralLob;
  b.launchUmbralLob=function(x){launch.call(this,x);launches.push(x.index)};
  return {b,hits,launches};
}
const frames={'60 fps':Array(150).fill(1/60),'one 2.5 s frame':[2.5]};
const inArena=s=>s.x>=SIDE-1e-8&&s.x<=W-SIDE+1e-8&&s.y>=TOP-1e-8&&s.y<=H-BOTTOM+1e-8;
// Desktop manual cast: the target is the cast-time cursor snapshot.
function cursorCast(cursor,dts){
  const a=actor(100,150,0),{b,hits,launches}=arena(a,[a],[]);
  b.castUmbralBarrage(a,0,{...sk,_cast:{mouse:{...cursor},target:null}},10,'#b89cff');
  for(const dt of dts)b.tickUmbralLobs(dt);
  return {a,b,hits,launches};
}
for(const [label,dts] of Object.entries(frames)){
  {const {a,b,launches}=cursorCast({x:700,y:150},dts);
   const far=Math.max(...b.skillStrokes.map(s=>Math.hypot(s.x-a.x,s.y-a.y)));
   check(b.skillStrokes.length===3&&launches.length===3&&far<=sk.reach+1e-6,`cursor beyond reach: every impact within ${sk.reach}px (${label}; farthest ${far.toFixed(1)})`);}
  // Every arena edge, each cursor within reach of its caster (from), so only the arena clamp can hold it.
  for(const [edge,from,cursor] of [['top HUD',[100,150],{x:300,y:10}],['bottom',[100,450],{x:300,y:545}],['left',[100,150],{x:5,y:150}],['right',[600,150],{x:795,y:150}]]){
   const a=actor(from[0],from[1],0),{b}=arena(a,[a],[]);
   b.castUmbralBarrage(a,0,{...sk,_cast:{mouse:{...cursor},target:null}},10,'#b89cff');
   for(const dt of dts)b.tickUmbralLobs(dt);
   check(b.skillStrokes.length===3&&b.skillStrokes.every(inArena),`cursor past the ${edge} edge: every impact inside the arena (${label}; ${b.skillStrokes.map(s=>s.x.toFixed(1)+','+s.y.toFixed(1)).join(' ')})`);}
  {const {a,b}=cursorCast({x:300,y:150},dts);
   check(b.skillStrokes.length===3&&b.skillStrokes.every(s=>Math.hypot(s.x-a.x,s.y-a.y)<=sk.reach+1e-6&&inArena(s)),`cursor in range: impacts stay in range and arena (${label})`);}
  // Wild cast at the player, who runs straight away from the caster: tracking may follow,
  // but no shell lands beyond reach of the caster's launch spot.
  {const wild=actor(100,275,0),me=actor(300,275,1),{b}=arena(me,[me],[wild]);
   b.castUmbralBarrage(wild,0,sk,10,'#b89cff','wild',me);
   let t=0;
   for(const dt of dts){t+=dt;me.x=Math.min(W-SIDE,300+250*t);b.tickUmbralLobs(dt);}
   const far=Math.max(...b.skillStrokes.map(s=>Math.hypot(s.x-wild.x,s.y-wild.y)));
   check(b.skillStrokes.length===3&&far<=sk.reach+1e-6&&b.skillStrokes.every(inArena),`wild cast at a fleeing player: impacts within reach (${label}; farthest ${far.toFixed(1)})`);}
}
// Owner-asked accuracy (38e7ecd05) still holds: in range, a moving target is still tracked.
{const a=actor(100,275,0),e=actor(300,275,1),{b,hits}=arena(a,[a],[e]);
 b.castUmbralBarrage(a,0,{...sk,_cast:{mouse:null,target:e}},10,'#b89cff');
 for(let i=0;i<150;i++){e.y=Math.min(H-BOTTOM,275+120*(i+1)/60);b.tickUmbralLobs(1/60);}
 check(hits.length===3&&hits.every(x=>x[0]===e),'in range, a moving locked target is still hit by all three shells');}
console.log(JSON.stringify({tests,count:tests.length},null,2));
