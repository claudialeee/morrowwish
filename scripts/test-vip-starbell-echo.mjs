// VIP Starbell Twin-Chime Echo rules and puzzle ratings, run on the real echo block from the VIP copy with DOM and battle stubs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';

const file=process.argv[2]||fileURLToPath(new URL('../src/vip-starbell/game/js/resonance/regional-combat.mjs',import.meta.url));
const src=fs.readFileSync(file,'utf8');
const start=src.indexOf(' // Twin-Chime Echo (VIP)'),end=src.indexOf(' // Bell Rating (VIP)');
assert.ok(start>0&&end>start,'echo block markers are missing');
let clock=0;
const api=new Function('env',`const {notice,paintHud,useSupport,cinematicActive,chime,chord,unlockEcho,applyRegionalKeepsake,living,clamp,tr,window,document,performance,localStorage,navigator}=env;
${src.slice(start,end)}
return {echoState,echoClock,echoTick,echoTap};`)({
  notice(){},paintHud(){},cinematicActive:()=>false,chime(){},chord(){},unlockEcho(){},applyRegionalKeepsake(){},
  useSupport(b){const r=b.regionalCombat;if(!r.supportAvailable||r.supportUsed||!r.cast)return false;r.supportUsed=true;r.cast=null;return true;},
  living:b=>b.team,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),tr:x=>x[1],
  window:{addEventListener(){},State:{S:{}}},document:{getElementById:()=>null},performance:{now:()=>clock},
  localStorage:{getItem:()=>'1',setItem(){}},navigator:{}
});

function battle(){
  const b={t:0,done:false,autoMode:false,game:{battleHelpOpen:false},team:[{x:0,y:0}],ult:0,gainUlt(n){this.ult=Math.min(100,this.ult+n);},
    liveEnemies:()=>[{x:0,y:0,maxhp:100,element:'grass'}],hurtEnemy(){},vfx:{ring(){}},
    regionalCombat:{region:'forest',kit:{period:6},balance:{period:6},cast:null,supportAvailable:false,supportUsed:false}};
  return b;
}
// Plays one cast at 50 fps game time and 20 ms wall frames; `tap` is ms after the second chime (null = no tap).
function cast(b,tap,{cracked=false}={}){
  const r=b.regionalCombat;r.cast={remaining:1.8,max:1.8,echo:{cracked,chime1:0,chime2:0,tap:null,done:false,teach:0}};
  let tapped=tap===null;
  while(r.cast&&r.cast.remaining>0){
    clock+=20;const before=r.cast.remaining;r.cast.remaining-=.02;api.echoClock(r);api.echoTick(b,r,before);
    const x=r.cast?.echo;
    if(!tapped&&x?.chime2&&clock>=x.chime2+tap){tapped=true;api.echoTap(b,x.chime2+tap);}
    if(!tapped&&x?.chime1&&tap<-1000&&clock>=x.chime1+50){tapped=true;api.echoTap(b,clock);}
  }
  r.cast=null;
}
const stats=b=>api.echoState(b);
const failed=[];
function check(name,fn){try{fn();}catch(e){failed.push(name+': '+e.message.split('\n')[0]);}}

check('On time hits; three in a row ring the chord.',()=>{
const b=battle();cast(b,0);cast(b,20);cast(b,-40);
assert.deepEqual([stats(b).hits,stats(b).eligible,stats(b).chords],[3,3,1],'three on-time echoes ring the chord');
});
check('Late taps are misses: they count, reset the chain and widen the window after two.',()=>{
const b=battle();cast(b,250);cast(b,250);
assert.equal(stats(b).misses,2,'late taps count as misses');
assert.equal(stats(b).assist,true,'two misses widen the window');
});
check('Early taps are chances in the rating.',()=>{
const b=battle();cast(b,0);cast(b,0);cast(b,-5000);cast(b,-5000);cast(b,-5000);
assert.equal(stats(b).eligible,5,'early misses count as chances');
assert.equal(stats(b).hits,2);
});
check('An unanswered chime breaks the chain: hit, hit, ignored, hit is not a chord.',()=>{
const b=battle();cast(b,0);cast(b,0);cast(b,null);cast(b,0);
assert.equal(stats(b).chords,0,'an ignored cast breaks the chain');
assert.equal(stats(b).misses,0,'an ignored cast is not a miss');
});
check('Cracked bells cannot be echoed and are not chances.',()=>{
const b=battle();cast(b,0,{cracked:true});
assert.deepEqual([stats(b).hits,stats(b).eligible],[0,0],'cracked bells are not echoes');
});
if(failed.length){console.error('VIP Starbell echo rules failed:\n- '+failed.join('\n- '));process.exit(1);}
console.log('VIP Starbell echo rules pass: on-time chord, late and early misses, ignored casts, cracked bells.');

// VIP Starbell puzzles: bridge missteps, the echo search and the bell rating, run on the real VIP modules.
const store=new Map();
globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v))};
const base='../src/vip-starbell/game/js/resonance/';
const S=await import(base+'canon22-spatial.mjs');
const {rateSpatial,puzzleRating}=await import(base+'vip-wayfinding.mjs');

function step(p,i){const ok=S.startBridgeWalk(p,{type:'step',i});while(p.walk)S.advanceBridgeWalk(p,.1);return ok;}

// Bridge: a gap step is a counted misstep; the solved crossing still yields a valid proof.
{
  const p=S.newSpatial('puzzle:moonleaf-crossing');
  assert.deepEqual(S.spatialTap(p,...S.spatialNodes(p)[0]),{type:'step',i:0});assert.equal(S.spatialInput(p,{type:'step',i:0}),false);assert.equal(p.vipSlips||0,0,'tapping your own landing is not a misstep');
  assert.equal(step(p,2),false);assert.equal(p.warning,'gap');assert.equal(p.vipSlips,1);
  assert.ok(step(p,1));
  S.spatialInput(p,{type:'leaf'});assert.equal(p.branch,1);
  assert.ok(step(p,3));
  S.spatialInput(p,{type:'rescue'});assert.ok(p.discoveries.includes('rescued-kitten'));
  assert.equal(step(p,0),false);assert.equal(p.warning,'gap','after the rescue a wrong landing is a misstep');assert.equal(p.vipSlips,2);
  assert.ok(step(p,4));assert.equal(p.solved,true);
  assert.ok(S.validSpatialProof(p.operation,S.spatialProof(p)),'VIP fields must not break the replayed proof');
  assert.deepEqual(rateSpatial(p).bells,2);
  const first=puzzleRating(p);assert.match(first.text[1],/^Starbell rating: 2\/3 · 2 missteps$/);
  const clean=S.newSpatial('puzzle:moonleaf-crossing');[1].forEach(i=>step(clean,i));S.spatialInput(clean,{type:'leaf'});step(clean,3);S.spatialInput(clean,{type:'rescue'});step(clean,4);
  const best=puzzleRating(clean);
  const loop=S.newSpatial('puzzle:moonleaf-loop');S.spatialInput(loop,{type:'leaf'});step(loop,3);assert.equal(loop.node,3);assert.equal(step(loop,0),false);assert.equal(loop.warning,'gap','the loop has no kitten to rescue');assert.equal(loop.vipSlips,1);assert.equal(best.bells,3);assert.match(best.text[0],/最佳 三铃/);
}

// Echo search: rings report distance, taps away from a cat ring, only a tap on its hiding spot finds it.
{
  const p=S.newSpatial('puzzle:shadow-bridge');
  assert.ok(S.echoSearch(p));
  assert.equal(S.vipEchoRing(p,.51,.40,0),2,'next to a cat the echo is loud');
  assert.equal(S.vipEchoRing(p,.51,.80,0),0,'far away there is no echo');
  assert.equal(p.vipRings,2);
  assert.equal(S.spatialTap(p,.62,.37).type,'echo','a near miss rings instead of finding');
  const hit=S.spatialTap(p,.52,.38);assert.equal(hit.type,'aim');
  S.spatialInput(p,hit);assert.equal(p.discoveries.length,1);assert.equal(p.vipFound,true);assert.equal(p.vipQuiet,0);
  S.vipEchoRing(p,.2,.5,1);assert.equal(p.vipFound,false);
  for(const [x,y] of [[.19,.48],[.82,.60]])S.spatialInput(p,S.spatialTap(p,x,y));
  assert.equal(p.discoveries.length,3);assert.equal(S.vipEchoRing(p,.5,.5,2),null,'no rings once all are found');
  assert.ok(S.spatialInput(p,{type:'cross'}));assert.ok(S.validSpatialProof(p.operation,S.spatialProof(p)));
  assert.equal(rateSpatial(p).bells,3);
  p.vipRings=12;assert.equal(rateSpatial(p).bells,1);
}
{
  // The quest button points in every mode: it never enters a region, walks to an exit or leaves for the garden.
  const rt=fs.readFileSync(fileURLToPath(new URL('../src/vip-starbell/game/js/resonance/world-runtime.mjs',import.meta.url)),'utf8');
  const body=rt.slice(rt.indexOf(' function addNextSceneControl('),rt.indexOf(' function point(e)'));
  assert.ok(body.length>500,'addNextSceneControl not found');
  for(const call of ['enterRegion(','walkChapterExit(','exitToYard','crossChapterExit('])assert.ok(!body.includes(call),'quest button still calls '+call);
  assert.match(body,/if\(travel\)\{if\(pointTravel\(destination,note\)\)/);
  const pt=rt.slice(rt.indexOf(' function pointTravel('),rt.indexOf(' function go(p,fn)'));
  for(const call of ['enterRegion(','walkChapterExit(','exitToYard','enterMap('])assert.ok(!pt.includes(call),'pointTravel must only point, found '+call);
  const journey=rt.slice(rt.indexOf('tr("继续旅程 · "'),rt.indexOf('journey.classList.add'));
  assert.ok(journey.includes('pointTravel(')&&!/enterRegion\(|walkChapterExit\(/.test(journey),'the Continue journey button must point, not travel');
}
{
  // The Sunlit Garden quest bar points too: no button walks to the gate or a cat, or enters Windchime Town.
  const sg=fs.readFileSync(fileURLToPath(new URL('../src/vip-starbell/game/js/sunlit-garden.js',import.meta.url)),'utf8');
  const quest=sg.slice(sg.indexOf('  function refreshGuide('),sg.indexOf('  function approachHomeNpc('));
  assert.ok(quest.length>2000,'garden quest bar not found');
  for(const call of ['walkGardenExit','enterRegion','yardWalkTo(','approachHomeNpc(','openWorldMap('])assert.ok(!quest.includes(call),'garden quest bar still calls '+call);
  const ring=sg.slice(sg.indexOf('  function ringGardenCompass('),sg.indexOf('  function syncGardenExit('));
  assert.ok(ring.includes('pointGardenExit')&&ring.includes('pointHomeNpc')&&!/yardWalkTo\(|walkGardenExit\(\)|openWorldMap\(/.test(ring),'garden pointing helpers must only point');
}
{
  // Luna's hint ladder: three rungs per step that never carry an action and never change the puzzle.
  const {lunaHint,hintStep,mirrorHint}=await import(base+'vip-wayfinding.mjs');
  for(const op of ['puzzle:moonleaf-crossing','puzzle:moonleaf-loop','puzzle:star-steps','puzzle:shadow-bridge']){
    const p=S.newSpatial(op);if(op==='puzzle:shadow-bridge')p.shadowRevision=3;
    const help=S.spatialHelp(p);if(!help)continue;
    const before=JSON.stringify(S.spatialProof(p)),seen=new Set();
    for(const tier of [1,2,3]){const r=lunaHint(p,help,tier);assert.ok(Array.isArray(r.text)&&r.text.length===2&&r.text.every(t=>t.length>8),op+' rung '+tier+' needs zh and en text');assert.ok(!('type' in r),'a rung is not an action');seen.add(r.text[1]);}
    assert.equal(seen.size,3,op+': each rung says something new');
    assert.equal(JSON.stringify(S.spatialProof(p)),before,op+': asking Luna changes nothing');
    assert.equal(hintStep(p,help),hintStep(p,S.spatialHelp(p)),'same step, same ladder');
  }
  const m={changes:1,position:0,faces:[0,1]};assert.ok(!mirrorHint(m,1).glow&&mirrorHint(m,2).glow==='op:0','mirror: try first, then the answer glows');
  const rt=fs.readFileSync(fileURLToPath(new URL('../src/vip-starbell/game/js/resonance/world-runtime.mjs',import.meta.url)),'utf8');
  for(const m of rt.matchAll(/B\(tr\("请暮铃提示","Ask Luna for a hint"\)[^]*?assist\.dataset\.storyAssist/g))assert.ok(m[0].includes('askLuna(')&&!/spatialAct\(|operate\(/.test(m[0]),'Ask Luna must hint, not act');
  assert.equal([...rt.matchAll(/Ask Luna for a hint/g)].length,2,'both Luna buttons are hint ladders');
  assert.ok(!rt.includes('Ask Luna to help')&&!rt.includes('Ask Luna for another reply'),'the old solving helpers are gone');
}
console.log('VIP Starbell wayfinding tests passed: bridge missteps, echo search, bell rating, Luna hint ladder, quest button and garden quest bar point only.');
