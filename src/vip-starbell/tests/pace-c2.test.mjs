// VIP Starbell human pace v2, C2 (SPEC-human-pace.md "v2 changes"): every enemy attack is telegraphed at least 1 s
// before it can hurt, and on the first fight nothing is faster. Inventory: /var/tmp/sbpace/c2-inventory.md.
// Lead time = from the tell's first visible frame to the earliest moment damage can land, in battle seconds.
import assert from 'node:assert/strict';import fs from 'node:fs';import {fileURLToPath} from 'node:url';
const game=new URL('../game/',import.meta.url),read=rel=>fs.readFileSync(fileURLToPath(new URL(rel,game)),'utf8');
let n=0;const fails=[];const check=async(name,fn)=>{try{await fn();n++;}catch(e){fails.push(name+': '+String(e.message).split('\n')[0]);}};
const TELL=1.0;
const battle=read('js/battle.js'),regional=read('js/resonance/regional-combat.mjs'),finale=read('js/resonance/finale-combat.mjs'),forgeRt=read('js/resonance/forge-combat-runtime.mjs');
const num=(src,re,label)=>{const m=src.match(re);assert.ok(m,label+' found');return Number(m[1]);};

await check('battle.js has one shared tell length of at least 1 s',()=>{
  assert.ok(num(battle,/const ENEMY_TELL\s*=\s*([0-9.]+)/,'ENEMY_TELL')>=TELL);
});
await check('every telegraphed special (nova, barrage, lob, pounce, smash, charged ult) winds up at least 1 s, even with the fastest aiReact (0.78)',()=>{
  // today: Math.min(1.2, 0.8 + rIdx*0.1) * aiReact -> 0.62 s for a common wild cat against a skilled player
  assert.match(battle,/e\.telegraph = Math\.max\(ENEMY_TELL, \(kind === 'enemyUlt' \? 1\.7 : kind === 'smash' \? 1\.4 : Math\.min\(1\.2, 0\.8 \+ e\.rIdx \* 0\.1\)\) \* \(this\.aiReact \|\| 1\)\);/);
});
await check('an enemy basic shot shows a wind-up tell so tell + flight is at least 1 s',()=>{
  // today the pellet leaves the instant fireCd hits 0; at 100 px a 200 px/s shot lands in 0.5 s
  assert.match(battle,/e\._wind = \{[^}]*kind: 'basic'[^}]*speed: shotSpeed/,'basic fire starts a wind-up');
  assert.match(battle,/if \(W\.t >= ENEMY_TELL - flight\)/,'release only once tell time + flight time reaches the tell length');
  assert.doesNotMatch(battle.slice(battle.indexOf('// normal aimed fire'),battle.indexOf('  releaseEnemyWind(e, me, dt) {')),/this\.spawnProj\(mx, my, lead, shotSpeed/,'no shot fired in updateEnemyAI itself');
  assert.match(battle,/fire: tgt => this\.fireEnemyBasic\(e, tgt, shotSpeed\)/,'the shot is released only by the wind-up');
  assert.equal((battle.match(/this\.fireEnemyBasic\(/g)||[]).length,1,'fireEnemyBasic has no other caller');
});
await check('an enemy rotation skill (beam, melee, dash, volley, aoe, projectile) winds up a full tell before it is cast',()=>{
  // today castEnemySkill runs the same frame the skill is picked: a beam or a claw sweep hurts with no warning
  const rot=battle.slice(battle.indexOf('// REAL SKILL ROTATION'),battle.indexOf('// normal aimed fire'));
  assert.doesNotMatch(rot,/^\s*this\.castEnemySkill\(e, me, sk\);/m,'not cast on the spot');
  assert.match(rot,/e\._wind = \{[^}]*kind: 'skill'/,'a skill starts a wind-up');
});
await check('behaviour: the real releaseEnemyWind lets a basic shot or a skill hurt no sooner than 1 s after its tell starts',async()=>{
  const vm=await import('node:vm');const i=battle.indexOf('  releaseEnemyWind(e, me, dt) {');assert.ok(i>0);
  let j=battle.indexOf('{',i),d=0,end=-1;for(let k=j;k<battle.length;k++){if(battle[k]==='{')d++;else if(battle[k]==='}'){d--;if(!d){end=k+1;break;}}}
  const ctx={ENEMY_TELL:num(battle,/const ENEMY_TELL\s*=\s*([0-9.]+)/,'tell')};vm.createContext(ctx);
  vm.runInContext('globalThis.B={'+battle.slice(i,end).trim()+',nearestEnemyTeamCat(){return null;}};',ctx);
  const run=(kind,speed,dist,targetSpeed=0)=>{const e={x:0,y:0},me={x:dist,y:0,alive:true};let t=0,fired=null;
    e._wind={t:0,kind,speed,fire:()=>{fired=t;}};const dt=1/60;
    if(!ctx.B.releaseEnemyWind(e,me,0))fired=fired??0;
    while(fired==null&&t<5){t+=dt;me.x-=targetSpeed*dt;ctx.B.releaseEnemyWind(e,me,dt);}
    /* supervisor r1 #4: real flight, muzzle (e.r 18 + 4) to the hit radius (7 + 0.7 x 20) */const flight=speed?Math.max(0,me.x-22-21)/speed:0;return {fired,lead:fired+flight};};
  for(const [kind,speed,dist] of [['basic',200,30],['basic',200,60],['basic',200,120],['basic',200,100],['basic',268,180],['basic',200,320],['skill',0,40],['skill',0,300]]){
    const r=run(kind,speed,dist);assert.ok(r.lead>=1-1/60-1e-9,kind+' at '+dist+' px: tell+flight '+r.lead.toFixed(3)+' s');}
  const fast=run('skill',0,100);assert.ok(fast.fired>=1-1/60-1e-9,'a beam or claw waits the full second');
});
await check('the contact swipe needs a cat to stay in reach for the whole tell',()=>{
  // today a cat that touches a wild cat is clawed on the same frame
  assert.match(battle,/e\._swipeTell = \(e\._swipeTell \|\| 0\) \+ dt;/);assert.match(battle,/if \(e\._swipeTell >= ENEMY_TELL\)/);
});
await check('the wind-up and the swipe tell are drawn (a visible ring that closes as the attack nears)',()=>{
  assert.match(battle,/if \(e\._wind \|\| e\._swipeTell > 0\) \{/);
});
await check('a frozen or coach-held enemy drops a pending wind-up (it cannot fire the moment it is released)',()=>{
  assert.match(battle,/if \(coachHold\) \{ e\.pose = 'idle'; e\.telegraph = 0; e\._wind = null; e\._swipeTell = 0; \}/);
});
await check('first fight (guided guardian): each lunge glows at least 1 s, the double lunge too',()=>{
  // today J.glow 0.8 s and the second dash of a double 0.6 s
  assert.ok(num(regional,/const J=Object\.freeze\(\{[^]*?glow:([0-9.]+)/,'J.glow')>=TELL,'J.glow');
  assert.ok(num(regional,/const J=Object\.freeze\(\{[^]*?second:([0-9.]+)/,'J.second')>=TELL,'J.second');
  assert.ok(num(regional,/const LUNGE=Object\.freeze\(\{[^}]*glow:([0-9.]+)/,'LUNGE.glow')>=TELL,'LUNGE.glow');
});
await check('regional guardian casts warn at least 1 s',()=>{
  const m=regional.match(/warning=master\?([0-9.]+):[^?]*\?([0-9.]+):b\.game\?\.isTouch\?([0-9.]+):([0-9.]+);/);assert.ok(m,'warning found');
  for(const v of m.slice(1))assert.ok(Number(v)>=TELL,'warning '+v);
});
await check('forge guardian: every phase winds up at least 1 s before a release (driven through the real state machine)',async()=>{
  const F=await import(new URL('js/resonance/forge-combat-rules.mjs',game).href);
  for(const hp of [.95,.55,.2]){const s=F.createForgeState();let seen=0;
    for(let i=0;i<4000&&seen<4;i++){for(const ev of F.tickForgeState(s,.016,hp,{x:100,y:100}))if(ev.type==='windup'){seen++;assert.ok(ev.cast.remaining>=TELL,'phase at hp '+hp+': windup '+ev.cast.remaining);}}
    assert.ok(seen>0,'saw a windup at hp '+hp);}
});
await check('forge pressure burst: its marked zones wait at least 1 s before they hurt',()=>{
  // today impact(..., "pressure", .56, .88): 0.56 s from the first frame of the zone
  assert.match(forgeRt,/impact\(b,e,e\.x\+Math\.cos\(a\)\*118,e\.y\+Math\.sin\(a\)\*76,94,e\.dmg\*\.9,"pressure",([0-9.]+),/);
  assert.ok(num(forgeRt,/"pressure",([0-9.]+),/,'pressure delay')>=TELL);
});
await check('finale: Luna and core pulses warn at least 1 s; the impostor shots and the casual echo show a tell 1 s ahead',()=>{
  for(const m of finale.matchAll(/remaining:([0-9.]+)/g))assert.ok(Number(m[1])>=TELL,'pulse '+m[1]);
  assert.match(finale,/f\.impostorTellAt/,'impostor shots are told ahead');
  assert.match(finale,/f\.attritionTellAt/,'the casual echo is told ahead');
});
// Code review r1 (coordinator 00:3xZ) items, each with a check.
const method=(src,head)=>{const i=src.indexOf(head);assert.ok(i>0,head+' found');let j=src.indexOf('{',i+head.length-1),d=0;for(let k=j;k<src.length;k++){if(src[k]==='{')d++;else if(src[k]==='}'){d--;if(!d)return src.slice(i,k+1).trim();}}throw Error('unbalanced '+head);};
await check('review #1: a coach step the player cannot do (no Skill 1, its button hidden) is satisfied at once, never held forever',async()=>{
  const vm=await import('node:vm');const els={};const ctx={document:{getElementById:id=>els[id]||null}};vm.createContext(ctx);
  vm.runInContext('globalThis.B={'+method(battle,'  coachStepImpossible(step) {')+',me(){return globalThis.ME;}};',ctx);
  const skill={key:'skill',hl:'mv-q'},vis={hidden:false,getClientRects:()=>[1]},hid={hidden:false,getClientRects:()=>[]};
  ctx.ME={qSkill:null};els['mv-q']=vis;assert.equal(ctx.B.coachStepImpossible(skill),true,'no Skill 1');
  ctx.ME={qSkill:{id:'x'}};assert.equal(ctx.B.coachStepImpossible(skill),false,'a real, visible Skill 1 is still taught');
  els['mv-q']=hid;assert.equal(ctx.B.coachStepImpossible(skill),true,'its button is not on screen');
  delete els['mv-q'];assert.equal(ctx.B.coachStepImpossible(skill),true,'no button at all');
  assert.match(battle,/if\(step\.done\(this\)\|\|this\.coachStepImpossible\(step\)\)\{/,'the coach advances on it');
  assert.doesNotMatch(battle,/\/\/ Anti-stall: never let a gated step hold the fight hostage/,'the stale anti-stall comment is gone');
});
await check('review #2: a queued "Ultimate ready" banner is dropped once the ult has been used',async()=>{
  const vm=await import('node:vm');const ctx={window:{}};vm.createContext(ctx);
  vm.runInContext('globalThis.B={'+method(battle,'  _sbPumpBanner() {')+',_sbBannerText(){return "x";}};',ctx);
  Object.assign(ctx.B,{ult:40,_sbBannerQ:[{key:'ultReady',minSec:1.4}],_sbBannerCur:null,captureSeq:null,ultCd:0,coach:null});
  ctx.B._sbPumpBanner();assert.equal(ctx.B._sbBannerCur,null,'not shown');assert.equal(ctx.B._sbBannerQ.length,0,'dropped');
  Object.assign(ctx.B,{ult:100,_sbBannerQ:[{key:'ultReady',minSec:1.4}]});ctx.B._sbPumpBanner();assert.equal(ctx.B._sbBannerCur,'ultReady','still shown when the ult is ready');
});
await check('review #3: a wound-up enemy skill re-checks reach, reflect walls and walls against the target at release',()=>{
  const rot=battle.slice(battle.indexOf('// REAL SKILL ROTATION'),battle.indexOf('// normal aimed fire'));
  const fire=rot.slice(rot.indexOf("kind: 'skill'"),rot.indexOf('this.castEnemySkill(e, tgt, sk);'));
  assert.match(fire,/this\.skillEngageReach\(sk, 169\)/);assert.match(fire,/this\.reflectCovers\(tgt, e\.x, e\.y\)/);assert.match(fire,/this\.wallBlockingLine\(e\.x, e\.y, tgt\.x, tgt\.y, 'wild'\)/);
});
await check('review #4: a battle line that waits for the slot retries at least every 250 ms',()=>{
  assert.match(regional,/pLine\(b,q\[0\],q\[1\],q\[2\]\);\}\},Math\.min\(250,P\.busy\(\)\+40\)\)/);
});
await check('review C2-1: a word callout leaves the shared text slot free for a moment before the next one claims it',()=>{
  const vfx=read('js/vfx.js');assert.match(vfx,/if\(wordEnded\)\{window\.SBPace\?\.release\?\.\('vfx-word'\);this\._wordGap=0\.45;\}/);
  assert.match(vfx,/if\(this\._wordGap>0\)this\._wordGap-=dt;\n\s*else if\(this\._wordQ\?\.length\)this\._pumpWords\(\);/);assert.match(vfx,/this\._wordGap>0\|\|this\.fx\.some/);
});
await check('review C2-2: a shown "Ultimate ready" ends the frame the ult is spent and frees the banner slot',async()=>{
  const vm=await import('node:vm');let released=0;const ctx={window:{SBPace:{release:()=>released++,claim:()=>true}}};vm.createContext(ctx);
  vm.runInContext('globalThis.B={'+method(battle,'  _sbTickBanners(dt) {')+',_sbPumpBanner(){}};',ctx);
  Object.assign(ctx.B,{ult:40,ultCd:3,_sbBannerCur:'ultReady',_ultReadyBanner:1.2});ctx.B._sbTickBanners(1/60);
  assert.equal(ctx.B._sbBannerCur,null,'banner ended');assert.equal(released,1,'slot released');
});
await check('review C2-3: a claw tell that closes on dodging cats is spent (cooldown and a fresh tell)',()=>{
  assert.match(battle,/if \(e\._swipeTell >= ENEMY_TELL\) \{ e\.swipeCd = 0\.8; e\._swipeTell = 0; \}/);
});
await check('review C2-4: forge wind-up labels are attack warnings and jump the toast queue',()=>{
  for(const k of ['重锤锁定','Hammerfall','熔渣扇击','Slag fan','蒸汽喷口','Steam vents'])assert.ok(forgeRt.includes('"⚠ '+k)||forgeRt.includes('["⚠ '+k),k);
  assert.match(read('js/game.js'),/while\(i<q\.length&&[^\n]*\.test\(q\[i\]\.message\)\)i\+\+;q\.splice\(i,0,item\);/);
});
await check('review C2-5: the finale clock does not run while the fight is held',()=>{
  assert.match(finale,/if\(this\.resonanceFinale&&!this\._sbTextHold&&!this\.sbStoryHold\?\.\(\)\)tick\(this,dt\)/);
});
await check('review C2-6: a "Dodged!" close after the battle ended flushes no line or toast',()=>{
  assert.match(regional,/if\(!keep&&\(b\.done\|\|\(window\.__game&&window\.__game\.battle!==b\)\)\)\{b\._sbPend=null;b\._sbHeldToast=null;\}/);
});
if(fails.length){console.error('pace-c2 FAILED '+fails.length+':\n- '+fails.join('\n- '));process.exitCode=1;}else console.log('pace-c2: '+n+' checks passed');
