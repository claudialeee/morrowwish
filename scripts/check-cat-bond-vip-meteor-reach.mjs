// Run: node scripts/check-cat-bond-vip-meteor-reach.mjs
// VIP Cat Bond: Meteor (lobAoe) detonates where it was aimed at cast time, inside the battle arena.
// It must never follow its target's live position past where it was aimed (the homing-burst bug
// that VIP Starbell's burstAt/homeTo has). Runs the real VIP battle code, no browser.
// CB_BATTLE_SRC=<file> runs the same checks against another battle.js (used to prove it goes red).
import fs from 'node:fs';
const w={};
const src=n=>n==='battle.js'&&process.env.CB_BATTLE_SRC?fs.readFileSync(process.env.CB_BATTLE_SRC,'utf8')
  :fs.readFileSync(new URL('../src/vip-games/cat-bond/js/'+n,import.meta.url),'utf8');
for(const n of ['data.js','skills.js','battle.js','skill-fx.js'])new Function('window','Skills',src(n))(w,w.Skills);
const S=w.Skills,P=w.Battle.CaptureBattle.prototype,sk=S.skillById('meteor'),tests=[];
let failed=0;const check=(v,n)=>{console.log((v?'ok   ':'FAIL ')+n);if(v)tests.push(n);else failed++;};
const SIDE=46,TOP=50,BOTTOM=50,W=800,H=550;
const actor=(x,y,i)=>({x,y,i,alive:true,hp:100,maxhp:100,cat:{species:'huohuo',uid:'a'+i}});
function arena(me,team,enemies){
  const hits=[],blasts=[];
  const b=Object.assign(Object.create(P),{W,H,topMargin:TOP,bottomMargin:BOTTOM,game:{isTouch:false},team,enemies,projectiles:[],skillStrokes:[],fields:[],t:0,shakeT:0,
    vfx:{muzzle(){},ring(){},burst(){},shockwave(x,y){blasts.push({x,y});}},
    me(){return me},lockedEnemy(){return null},nearestEnemy(){return null},liveEnemies(){return this.enemies.filter(e=>e.alive)},
    resolveHit(t){hits.push(t)},spawnField(){},elemColor(){return '#f80'}});
  return {b,hits,blasts};
}
check(!!sk&&typeof P.lobAoe==='function'&&typeof P.burstAt==='function','Meteor, lobAoe and burstAt exist in the VIP battle code');
// A locked target runs 400 px away during the fall: the blast stays where it was aimed.
{const me=actor(150,275,0),e=actor(300,275,1),{b,hits,blasts}=arena(me,[me],[e]);
 b.lobAoe(me,0,{...sk,_cast:{target:{x:e.x,y:e.y},mouse:null,ray240:{x:390,y:275}}},50,'#f80');
 const p=b.projectiles[b.projectiles.length-1];
 check(!!p&&!!p.burst,'the cast makes one falling Meteor with a burst');
 e.x=700;e.y=275;            // the target flees while the meteor falls
 p.life=0;b.burstAt(p);
 const at=blasts[0]||{x:NaN,y:NaN};
 check(Math.hypot(at.x-300,at.y-275)<1e-6,`the blast lands where it was aimed, not on the target's live position (at ${at.x?.toFixed?.(1)},${at.y?.toFixed?.(1)})`);
 check(!hits.includes(e),'a target that ran out of the circle is not hit');}
// In range, a target that stays put is still struck.
{const me=actor(150,275,0),e=actor(300,275,1),{b,hits}=arena(me,[me],[e]);
 b.lobAoe(me,0,{...sk,_cast:{target:{x:e.x,y:e.y},mouse:null,ray240:{x:390,y:275}}},50,'#f80');
 const p=b.projectiles[b.projectiles.length-1];p.life=0;b.burstAt(p);
 check(hits.includes(e),'a target that stays in the circle is hit');}
// A wild Meteor at the player, who runs away: the blast stays at the aimed spot (no reach past it).
{const wild=actor(150,275,0),me=actor(300,275,1),{b,hits,blasts}=arena(me,[me],[wild]);
 b.lobAoe(wild,0,{...sk,_cast:{target:{x:me.x,y:me.y},mouse:null,ray240:{x:390,y:275}}},50,'#f80');
 const p=b.projectiles[b.projectiles.length-1];p.owner='wild';
 me.x=W-SIDE;p.life=0;b.burstAt(p);
 const at=blasts[0]||{x:NaN,y:NaN};
 check(Math.hypot(at.x-300,at.y-275)<1e-6&&!hits.includes(me),`a wild Meteor does not chase a fleeing player (at ${at.x?.toFixed?.(1)},${at.y?.toFixed?.(1)})`);}
console.log(failed?`FAIL: ${failed} check(s)`:`All ${tests.length} VIP Meteor reach checks passed`);
process.exit(failed?1:0);
