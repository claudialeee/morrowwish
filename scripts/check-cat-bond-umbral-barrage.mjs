// Run: node scripts/check-cat-bond-umbral-barrage.mjs
import fs from 'node:fs';
const w={};for(const n of ['data.js','skills.js','battle.js','skill-fx.js'])new Function('window','Skills',fs.readFileSync(new URL('../public/cat-bond/js/'+n,import.meta.url),'utf8'))(w,w.Skills);
function run(w){
 const S=w.Skills,P=w.Battle.CaptureBattle.prototype,F=w.CatBondSkillFX,sk=S.skillById('arcanePulse'),tests=[];
 const check=(v,n)=>{if(!v)throw Error(n);tests.push(n)};
 const cat=(species,role,level=5)=>({species,buildType:role,level,affinity:70,learned:[]});
 const d=cat('youling','dps');
 check(sk.name==='暗星轰击'&&sk.kind==='aoe'&&sk.lobCount===3&&!sk.pulseHoming&&!sk.appliesTag,'legacy ID, new ground-only artillery data');
 check(S.canLearn(d,sk)&&!S.canLearn(cat('youling','dps',4),sk),'dark DPS level 5');
 check(S.BUILD_ORDER.filter(r=>S.canLearn(cat('youling',r),sk)).join(',')==='dps','strict DPS-only gate');
 check(!S.canLearn(cat('xianluo','dps'),sk),'electric DPS blocked');
 check(S.learnSkill(d,sk.id).ok&&S.recommendLoadout(d,'dps').includes(sk.id),'learn and recommend authored artillery');
 S.applyBuild(d,'control');check(!d.loadout.includes(sk.id)&&d.learned.includes(sk.id),'old learned ID retained, forbidden equip stripped');
 check(S.enemyKitFor('youling',5).rotation.some(s=>s.id===sk.id)&&!S.enemyKitFor('xingchen',12).attacks.some(s=>s.id===sk.id),'wild role-specific rotation');
 const actor=(x,y,i)=>({x,y,i,alive:true,cat:{species:'youling',uid:'a'+i}});
 const a=actor(100,150,0),e=actor(300,150,1),outside=actor(300,250,2),mid=actor(200,150,3);
 let hits=[];
 const b=Object.assign(Object.create(P),{W:800,H:550,topMargin:50,bottomMargin:50,game:{isTouch:false,mouse:{x:300,y:150}},team:[a],enemies:[e,outside,mid],_umbralLobs:[],skillStrokes:[],vfx:{muzzle(){}},me(){return a},liveEnemies(){return this.enemies.filter(e=>e.alive)},resolveHit(...args){hits.push(args)}});
 // Phase 2 snapshot pipeline: engine reads sk._cast.mouse at cast time rather
 // than live b.game.mouse. Mirror that here so the cursor-lock contract is tested.
 const castSk=()=>({...sk,_cast:{mouse:{...b.game.mouse},target:null}});
 const cast=()=>b.castUmbralBarrage(a,0,castSk(),10,'#b89cff');
 // Since 38e7ecd05 shells 2 and 3 get their landing spot at LAUNCH (launchUmbralLob),
 // not at cast, so record each launch spot instead of reading tx/ty at cast time.
 let launched=[];const launchLob=P.launchUmbralLob;b.launchUmbralLob=function(x){launchLob.call(this,x);launched.push({i:x.index,tx:x.tx,ty:x.ty})};
 const reset=()=>{b._umbralLobs=[];b.skillStrokes=[];hits=[];launched=[];a.alive=true;e.x=300;e.y=150;b.game.mouse={x:300,y:150};b.team=[a];b.enemies=[e,outside,mid]};
 cast();check(b._umbralLobs.length===3&&b._umbralLobs.filter(x=>x.launched).length===1,'three shells scheduled, first immediate');
 check(launched.length===1&&launched[0].ty===150&&b._umbralLobs.slice(1).every(x=>x.ty===undefined),'precise first shell; later shells aim at launch');
 const s=b._umbralLobs[0],p0=F.umbralLobPosition(s,0),p5=F.umbralLobPosition(s,.5),p1=F.umbralLobPosition(s,1);
 check(p0.x===s.sx&&p1.x===s.tx&&p1.y===s.ty&&p5.y<p5.gy-60,'true parabolic elevation and exact endpoint');
 b.tickUmbralLobs(.4);check(!hits.length,'no in-flight collision');
 b.tickUmbralLobs(.36);check(hits.length===1,'first landing at 0.76');
 b.tickUmbralLobs(.42);check(hits.length===2,'second landing at 1.18');
 b.tickUmbralLobs(.42);check(hits.length===3,'third landing at 1.60');
 check(!b._umbralLobs.length&&b.skillStrokes.length===3,'three actual ground impact effects and queue expires');
 // lobSpread 24 -> 32 with a520dc3bd (owner-asked), so the fixed scatter launch spots moved from 174/126 to 182/118.
 check(launched.map(x=>x.ty).join(',')==='150,182,118','precise first, two fixed scatter launch spots');
 check(hits.every(x=>x[0]===e&&x[1]==='me'&&x[2]._traitCaster===a&&x[3]===10),'only in-radius enemy, caster attribution, per-shell damage');
 reset();cast();e.y=400;b.game.mouse={x:600,y:400};b.tickUmbralLobs(2);check(!hits.length&&b.skillStrokes.length===3,'moving out dodges, cursor does not retarget, large frame no extra impacts');
 reset();cast();a.alive=false;b.tickUmbralLobs(2);check(hits.length===1&&b.skillStrokes.length===1,'faint cancels unlaunched shells only');
 // 60 fps frames: in-flight tracking only runs on frames shorter than the flight, so one big frame would hide it.
 reset();b.game.mouse={x:1000,y:150};cast();for(let i=0;i<120;i++)b.tickUmbralLobs(1/60);const farImpacts=b.skillStrokes.map(x=>({x:x.x,y:x.y}));
 check(launched.length===3&&launched.every(x=>Math.hypot(x.tx-a.x,x.ty-a.y)<=sk.reach+1e-8),'max range cap at launch');
 reset();b.team=[e,outside];b.enemies=[a];b.castUmbralBarrage(a,0,sk,10,'#b89cff','wild',e);b.tickUmbralLobs(2);
 check(hits.length===3&&hits.every(x=>x[0]===e&&x[1]==='wild'&&!x[2]._traitCaster),'wild same geometry and three impacts');
 // Kept last so every other contract above still reports. Not a stale check: this is the
 // shell-reach contract, and it catches a real game regression when it fails.
 const farthest=Math.max(...farImpacts.map(x=>Math.hypot(x.x-a.x,x.y-a.y)));
 check(farImpacts.length===3,'far-cursor cast lands three shells');
 check(farthest<=sk.reach+1e-8,'max range cap at impact. If this fails it is a GAME REGRESSION, not a stale check: '+
  'in-flight tracking in battle.js tickUmbralLobs (added in 38e7ecd05) must re-apply the reach cap from the launch origin and the arena clamp after each step; '+
  'farthest impact '+farthest.toFixed(1)+' px vs reach '+sk.reach+' px');
 // A cursor over the HUD strip (inside reach) must not pull shells out of the arena while they fly.
 reset();b.game.mouse={x:300,y:10};cast();for(let i=0;i<120;i++)b.tickUmbralLobs(1/60);
 check(b.skillStrokes.length===3&&b.skillStrokes.every(x=>x.x>=46&&x.x<=b.W-46&&x.y>=b.topMargin&&x.y<=b.H-b.bottomMargin),
  'impacts stay inside the arena when the cursor is over the HUD: '+JSON.stringify(b.skillStrokes.map(x=>[+x.x.toFixed(1),+x.y.toFixed(1)])));
 // Owner accuracy fix (38e7ecd05) kept: a target walking inside reach during the salvo is still hit by all three shells.
 reset();b.game.mouse=null;const tgtSk={...sk,_cast:{mouse:null,target:e}};b.castUmbralBarrage(a,0,tgtSk,10,'#b89cff');
 for(let i=0;i<120;i++){e.y=150+Math.min(120,i*5);b.tickUmbralLobs(1/60);}
 check(hits.filter(x=>x[0]===e).length===3,'in-reach moving target still tracked: '+hits.filter(x=>x[0]===e).length+'/3 shells hit');
 return {tests,count:tests.length};
}
console.log(JSON.stringify(run(w),null,2));
