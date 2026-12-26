// VIP Starbell Twin-Chime Echo rules and puzzle ratings, run on the real echo block from the VIP copy with DOM and battle stubs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';

const file=process.argv[2]||fileURLToPath(new URL('../src/vip-starbell/game/js/resonance/regional-combat.mjs',import.meta.url));
const src=fs.readFileSync(file,'utf8');
const start=src.indexOf(' // Twin-Chime Echo (VIP)'),end=src.indexOf(' // Bell Rating (VIP)');
assert.ok(start>0&&end>start,'echo block markers are missing');
let clock=0;
const BASE_TALENTS={echoUlt:()=>0,perfectPct:()=>.03,lateWiden:()=>0,chordAt:()=>3,chordUlt:()=>100,onEcho(){},onChord(){}};
const makeApi=bellTalents=>new Function('env',`const {notice,paintHud,useSupport,cinematicActive,chime,chord,unlockEcho,applyRegionalKeepsake,living,clamp,tr,window,document,performance,localStorage,navigator,bellTalents}=env;
${src.slice(start,end)}
return {echoState,echoClock,echoTick,echoTap};`)({
  notice(){},paintHud(){},cinematicActive:()=>false,chime(){},chord(){},unlockEcho(){},applyRegionalKeepsake(){},
  bellTalents,
  useSupport(b){const r=b.regionalCombat;if(!r.supportAvailable||r.supportUsed||!r.cast)return false;r.supportUsed=true;r.cast=null;return true;},
  living:b=>b.team,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),tr:x=>x[1],
  window:{addEventListener(){},State:{S:{}}},document:{getElementById:()=>null},performance:{now:()=>clock},
  localStorage:{getItem:()=>'1',setItem(){}},navigator:{}
});
// No talents picked: the base echo rules. The real talent effects are run further down.
let api=makeApi(BASE_TALENTS);

function battle(){
  const b={t:0,done:false,autoMode:false,game:{battleHelpOpen:false},team:[{x:0,y:0}],ult:0,gainUlt(n){this.ult=Math.min(100,this.ult+n);},
    liveEnemies:()=>[{x:0,y:0,maxhp:100,element:'grass'}],hurtEnemy(){},vfx:{ring(){}},
    regionalCombat:{region:'forest',kit:{period:6},balance:{period:6},cast:null,supportAvailable:false,supportUsed:false}};
  return b;
}
// Plays one cast at 50 fps game time and 20 ms wall frames; `tap` is ms after the second chime (null = no tap).
function cast(b,tap,{cracked=false,decoy=false}={}){
  const r=b.regionalCombat;r.cast={remaining:1.8,max:1.8,echo:{cracked,decoy,chime1:0,chime2:0,tap:null,done:false,teach:0}};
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
// Mockingtongue: a counterfeit chime rings 250 ms early; early tolerance on its casts is 100 ms.
const mock=hp=>{const b=battle(),e={x:0,y:0,hp,maxhp:100,dmg:10,element:'water'};b.libraryEncounter={bossId:'tidecave'};b.liveEnemies=()=>[e];b.enemy=e;return b;};
check('Decoy casts: answering the counterfeit misses, 100 ms early still hits.',()=>{
const b=mock(90);cast(b,-90,{decoy:true});assert.equal(stats(b).hits,1,'-90 ms on a decoy cast hits');
cast(b,-120,{decoy:true});assert.equal(stats(b).misses,1,'-120 ms on a decoy cast misses');
const n=battle();cast(n,-120);assert.equal(stats(n).hits,1,'-120 ms on a plain cast hits');
cast(b,-250,{decoy:true});assert.equal(stats(b).stolen|0,0,'phase 1 steals no note');
});
check('From phase 2 the counterfeit steals a note; a perfect echo takes one back.',()=>{
const b=mock(50);cast(b,-250,{decoy:true});cast(b,-250,{decoy:true});assert.equal(stats(b).stolen,2,'two counterfeit answers steal two notes');
cast(b,0);assert.equal(stats(b).stolen,1,'a perfect echo takes one back');
for(let i=0;i<5;i++)cast(b,-250,{decoy:true});assert.equal(stats(b).stolen,3,'at most three stolen notes');
assert.ok(Math.abs(b.enemy.dmg-13)<1e-9,'three stolen notes give the guardian +30% damage');
});
if(failed.length){console.error('VIP Starbell echo rules failed:\n- '+failed.join('\n- '));process.exit(1);}
console.log('VIP Starbell echo rules pass: on-time chord, late and early misses, ignored casts, cracked bells, Mockingtongue decoys.');

// VIP Starbell puzzles: bridge missteps, the echo search and the bell rating, run on the real VIP modules.
const store=new Map();
globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
// Three save slots behind the same State surface the game exposes.
const saves={slot1:{},slot2:{},slot3:{}},stamps={};let slot='slot1',saved=0;
globalThis.State={get S(){return saves[slot];},activeSlot:()=>slot,SAVE_SLOT_IDS:['slot1','slot2','slot3'],save(){saved++;stamps[slot]=saved;return {ok:true};},
  getSaveSlot:id=>saves[id]?.cats?{savedAt:stamps[id]||0,data:{snapshotVersion:1,state:JSON.parse(JSON.stringify(saves[id]))}}:null};
const game=(journey,uid)=>({analyticsJourneyId:journey,cats:[{uid,protagonist:true}]});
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
  assert.equal(puzzleRating({kind:'bridge',operation:'puzzle:one-slip',vipSlips:1,vipHelps:0}).text[1],'Starbell rating: 2/3 · 1 misstep','one misstep reads singular');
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
  // The quest button walks the cat to the target and then acts (appeal §4: new players stalled at the garden gate
  // when the bar only pointed). This replaces the point-only contract of c169f9e2/284eaf12.
  const rt=fs.readFileSync(fileURLToPath(new URL('../src/vip-starbell/game/js/resonance/world-runtime.mjs',import.meta.url)),'utf8');
  const body=rt.slice(rt.indexOf(' function addNextSceneControl('),rt.indexOf(' function point(e)'));
  assert.ok(body.length>500,'addNextSceneControl not found');
  assert.match(body,/if\(travel\)\{travelTo\(destination\);return;\}\n   action\(\);/,'the quest button travels or runs the next step');
  assert.match(body,/dialoguePaused\(\)\|\|game\.battle\|\|/,'no quest walk while a dialogue or a duel is open');
  const travel=rt.slice(rt.indexOf(' function travelTo('),rt.indexOf(' const chainScenes='));
  assert.ok(travel.includes('exitToYard()')&&travel.includes('enterRegion(destination)')&&travel.includes('walkChapterExit(route)'),'travel goes home, into the region, or out through the exit');
  assert.ok(travel.includes('return pointTravel(destination,"g4");\n }'),'with no open way the Starbell still points');
  const pt=rt.slice(rt.indexOf(' function pointTravel('),rt.indexOf(' function go(p,fn)'));
  for(const call of ['enterRegion(','walkChapterExit(','exitToYard','enterMap('])assert.ok(!pt.includes(call),'pointTravel itself only points, found '+call);
  assert.ok(pt.includes('  return false;\n }\n function mapCompass('),'a travel goal with no exit to point at points nowhere');
  const go=rt.slice(rt.indexOf(' function go(p,fn)'),rt.indexOf(' function askLuna('));
  assert.match(go,/^ function go\(p,fn\)\{if\(dialoguePaused\(\)\|\|game\?\.battle\)return;/,'go() never walks while a dialogue or a duel is open');
  assert.match(go,/distance\(\[saved\.x,saved\.y\],p\)<\.072\)\{fn\(\);return;\}/,'beside the target a press acts at once');
  assert.match(go,/const quick=!mapTap;/,'a ground tap walks at the tap pace; a button walks briskly');
  assert.match(go,/if\(quick\)\{compass=\{target:\[\.\.\.p\]/,'the Starbell trail still shows the way on a quest walk');
  assert.ok(!go.includes('pointCompass(p)'),'buttons no longer stop at pointing');
  assert.match(rt,/explorer\.tick\(dt,z,metric,\(portraitLayout\(\)\?140:245\)\*\(pending\?\.quick\?QUICK_WALK_SPEED:1\)\)/,'manual walks keep their pace');
  assert.match(rt,/pending\?\.quick&&explorer\.moving[^;]*>=QUICK_WALK_MS\)explorer\.finishWalk\(\);/,'a quest walk is capped');
  assert.match(rt,/function tap\(x,y\)\{mapTap=true;/,'map taps still walk by hand');
  const journey=rt.slice(rt.indexOf('tr("继续旅程 · "'),rt.indexOf('journey.classList.add'));
  assert.ok(journey.includes('travelTo(upcoming)'),'the Continue journey button travels too');
  const css=fs.readFileSync(fileURLToPath(new URL('../src/vip-starbell/game/css/vip-polish.css',import.meta.url)),'utf8');
  assert.ok(!rt.includes('cueNav("atlas"')&&!/kind==="atlas"/.test(rt)&&!css.includes('data-vip-nav-cue="atlas"'),'the unreachable World atlas menu cue is gone');
}
{
  // The Sunlit Garden quest bar walks too: to the gate and through to Windchime Town, or to the cat to talk.
  // The pinned refreshGuide block is unchanged; only the helpers it calls now walk.
  const sg=fs.readFileSync(fileURLToPath(new URL('../src/vip-starbell/game/js/sunlit-garden.js',import.meta.url)),'utf8');
  const quest=sg.slice(sg.indexOf('  function refreshGuide('),sg.indexOf('  function approachHomeNpc('));
  assert.ok(quest.length>2000,'garden quest bar not found');
  for(const call of ['walkGardenExit','enterRegion','yardWalkTo(','approachHomeNpc(','openWorldMap('])assert.ok(!quest.includes(call),'the pinned garden quest bar calls only the helpers, found '+call);
  assert.ok(quest.includes('pointGardenExit')&&quest.includes("pointHomeNpc('muling')"),'the garden quest bar uses the walking helpers');
  const ring=sg.slice(sg.indexOf('  function ringGardenCompass('),sg.indexOf('  function syncGardenExit('));
  const exit=ring.slice(ring.indexOf('  function pointGardenExit('),ring.indexOf('  function pointHomeNpc('));
  assert.ok(exit.includes('ringGardenCompass(p.x,p.y)')&&exit.includes('if(tryWalkExit())return true;')&&/if\(game\.worldDialogueOpen\?\.\(\)\)return false;if\(!walkGardenExit\(\)\)return crossGardenExit\(\);/.test(exit),'the gate tap shows the trail, walks, then crosses; beside the gate it crosses at once; never during dialogue');
  assert.ok(/game\._yardArrival\?\.callback===crossGardenExit&&!game\.worldDialogueOpen\?\.\(\)\)\{game\._yardArrival=null;crossGardenExit\(\);\}\},GATE_WALK_MS\)/.test(ring),'a long gate walk is cut short');
  assert.ok(/function pointHomeNpc\(id\)\{[^\n]*ringGardenCompass\(hit\.x,hit\.groundY\);if\(approachHomeNpc\(id\)\)return true;/.test(ring),'the talk tap shows the trail and walks to the cat (or talks at once if the cat cannot walk)');
  assert.ok(/b\.onclick=\(\)=>approachHomeNpc\(npc\.id\)/.test(sg)&&/exitMarker\.onclick=tapGardenExit/.test(sg),'tapping the cat or the gate by hand still works (starbell-8c item 3: the gate goes through on one tap)');
}
{
  // Luna's hint ladder: concept, method, then the next control glows (never in the echo search). It never acts.
  const {lunaHint,hintStep,hintKey,mirrorHint,climbRung}=await import(base+'vip-wayfinding.mjs');
  const rungs=(p,help,label)=>{const seen=new Set();return [1,2,3].map(tier=>{const r=lunaHint(p,help,tier);assert.ok(Array.isArray(r.text)&&r.text.length===2&&r.text.every(t=>t.length>8),label+' rung '+tier+' needs zh and en text');assert.ok(!('type' in r)&&!('i' in r),'a rung is not an action');seen.add(r.text[1]);if(tier<3)assert.ok(!r.glow,label+': only rung 3 may glow');return r;}).concat([seen.size]);};
  const puzzles=[['puzzle:moonleaf-crossing'],['puzzle:moonleaf-loop'],['puzzle:star-steps'],['puzzle:chime-chase'],['puzzle:shadow-bridge',2]];
  let walked=0;
  for(const [op,rev] of puzzles){
    const p=S.newSpatial(op);if(rev)p.shadowRevision=rev;
    for(let n=0;n<24;n++){
      const help=S.spatialHelp(p);if(!help)break;const label=op+' step '+n,before=JSON.stringify(p);
      const [, , r3,distinct]=rungs(p,help,label);
      assert.equal(distinct,3,label+': each rung says something new');
      assert.equal(JSON.stringify(p),before,label+': asking Luna changes nothing');
      if(help.type==='cross')assert.ok([1,2,3].every(t=>lunaHint(p,help,t).free),label+': nothing left to solve, so the hint is free');
      else assert.ok(r3.glow&&S.spatialControls(p).some(c=>hintKey(p,c.action)===r3.glow),label+': the rung-3 glow is a real control');
      if(help.type==='cross')break;
      S.spatialInput(p,help);for(let k=0;p.walk&&k<200;k++)S.advanceBridgeWalk(p,.1);walked++;
    }
  }
  assert.ok(walked>=10,'the ladder was checked along every puzzle route');
  const echo=S.newSpatial('puzzle:shadow-bridge');echo.shadowRevision=3;
  assert.ok(rungs(echo,S.spatialHelp(echo),'echo').slice(0,3).every(r=>!r.glow),'the echo search never glows');
  assert.ok([1,2,3].every(t=>!lunaHint(echo,{type:'cross'},t).glow),'echo: the finished search never glows either');
  // Same step climbs, any new step restarts, only a fresh ladder costs a bell.
  const o={},a=climbRung(null,'s',o),b=climbRung({step:'s',tier:1,owner:o},'s',o),c=climbRung({step:'s',tier:3,owner:o},'s',o),d=climbRung({step:'s',tier:2,owner:o},'t',o),e=climbRung({step:'s',tier:2,owner:{}},'s',o);
  assert.deepEqual([a,b,c,d,e].map(x=>[x.same,x.tier]),[[false,1],[true,2],[true,3],[false,1],[false,1]]);
  for(const m of [{changes:0,position:0,faces:[0,0]},{changes:1,position:1,faces:[0,1]},{changes:1,position:1,faces:[1,0]}]){
    const r=[1,2,3].map(t=>mirrorHint(m,t));assert.ok(!r[0].glow&&!r[1].glow&&new Set(r.map(x=>x.text[1])).size===3,'mirror: two hints before any glow');
    assert.equal(r[2].glow,!m.changes?'op:1':m.faces[0]===m.position?'op:0':'op:2','mirror: rung 3 lights the control that is right now');
  }
  const rt=fs.readFileSync(fileURLToPath(new URL('../src/vip-starbell/game/js/resonance/world-runtime.mjs',import.meta.url)),'utf8');
  const buttons=[...rt.matchAll(/B\(tr\("请暮铃提示","Ask Luna for a hint"\)[^]*?assist\.dataset\.storyAssist/g)];
  assert.equal(buttons.length,2,'both Luna buttons are hint ladders');
  for(const m of buttons)assert.ok(m[0].includes('askLuna(')&&!/spatialAct\(|operate\(/.test(m[0]),'Ask Luna must hint, not act');
  const ask=rt.slice(rt.indexOf('function askLuna('),rt.indexOf('function spatialAct('));
  assert.ok(ask.includes('climbRung(')&&/if\(!same&&live&&!r\.free\)/.test(ask)&&!/spatialAct\(|operate\(|explorer\./.test(ask),'askLuna charges only a fresh, non-free ladder and never acts');
  assert.ok(/r=explorer\?\.spatialAct\(action\);if\(!r\)return;lunaRung=null;/.test(rt)&&/function operate\(i\)\{[^}]*return;lunaRung=null;/.test(rt),'any move resets the ladder');
  assert.ok(!rt.includes('Ask Luna to help')&&!rt.includes('Ask Luna for another reply'),'the old solving helpers are gone');
}
{
  // Bell records belong to the save; the old device-wide record moves into the save that was active, never into a new game.
  const W=await import(base+'vip-wayfinding.mjs'),LEGACY='starbell_vip_puzzle_bells_v1',CLAIM='starbell_vip_puzzle_bells_claim_v1',op='puzzle:moonleaf-crossing';
  const cross=slips=>W.puzzleRating({kind:'bridge',operation:op,vipSlips:slips,vipHelps:0});
  const reset=()=>{saves.slot1=game('j1','c1');saves.slot2=game('j2','c2');saves.slot3={};for(const k in stamps)delete stamps[k];store.clear();};
  reset();slot='slot1';cross(1);slot='slot2';
  assert.doesNotMatch(cross(3).text[1],/best/,'slot 2 must not show the bells slot 1 just earned');
  reset();store.set(LEGACY,JSON.stringify({[op]:2}));slot='slot1';
  assert.equal(typeof W.claimDeviceBells,'function','the device record can be claimed');
  W.claimDeviceBells();
  assert.ok(!store.has(LEGACY)&&store.has(CLAIM),'the device-wide record becomes an earmark');
  slot='slot2';assert.doesNotMatch(cross(3).text[1],/best/,'another save never gets it');
  slot='slot1';assert.match(cross(3).text[1],/best 2\/3$/,'the save that was active keeps its 2 bells');
  assert.ok(!store.has(CLAIM),'the earmark is used up once saved');
  const before=saved;cross(0);
  assert.deepEqual([saves.slot1.vipPuzzleBells[op],saves.slot2.vipPuzzleBells[op]],[3,1],'a new best lands only in the active save');
  assert.ok(saved>before,'a new best is saved with the slot');
  // A new game started in the earmarked slot is a different save and starts with no bells.
  reset();store.set(LEGACY,JSON.stringify({[op]:2}));slot='slot1';W.claimDeviceBells();
  saves.slot1=game('j9','c9');
  assert.doesNotMatch(cross(3).text[1],/best/,'a new game in that slot does not inherit the old bells');
  assert.ok(store.has(CLAIM),'the earmark waits for its own save');
  // An empty active slot hands the record to the most recently saved game.
  reset();State.save();slot='slot2';State.save();slot='slot3';store.set(LEGACY,JSON.stringify({[op]:2}));W.claimDeviceBells();
  slot='slot2';assert.match(cross(3).text[1],/best 2\/3$/,'the latest saved game gets the record when the active slot is empty');
  // With no save at all when it moves, the record goes to the first game played.
  reset();saves.slot1={};saves.slot2={};slot='slot1';store.set(LEGACY,JSON.stringify({[op]:2}));W.claimDeviceBells();
  assert.equal(JSON.parse(store.get(CLAIM)).save,null,'no save to earmark yet');
  saves.slot1=game('j5','c5');
  assert.match(cross(3).text[1],/best 2\/3$/,'the first game played gets the record');
  assert.ok(!store.has(CLAIM),'and the earmark is used up');
  // If that first game's save fails, the record stays with it and never reaches a second game.
  reset();saves.slot1={};saves.slot2={};slot='slot1';store.set(LEGACY,JSON.stringify({[op]:2}));W.claimDeviceBells();
  saves.slot1=game('j6','c6');{const keep=State.save;State.save=()=>({ok:false});cross(3);State.save=keep;}
  assert.equal(JSON.parse(store.get(CLAIM)).save,'j6|c6','the first game is written into the earmark at once');
  slot='slot2';saves.slot2=game('j7','c7');
  assert.doesNotMatch(cross(3).text[1],/best/,'a second game does not get the record after the first save failed');
  // An old cached tab writing the device key again is merged, not lost.
  reset();store.set(LEGACY,JSON.stringify({[op]:1}));slot='slot1';W.claimDeviceBells();
  store.set(LEGACY,JSON.stringify({'puzzle:shadow-bridge':3}));slot='slot2';W.claimDeviceBells();
  assert.deepEqual(JSON.parse(store.get(CLAIM)),{save:'j1|c1',bells:{[op]:1,'puzzle:shadow-bridge':3}},'a later device write merges into the same earmark');
  // A save that fails (title screen, slot conflict) keeps the earmark for the next try.
  const save=State.save;State.save=()=>({ok:false});slot='slot1';cross(3);
  assert.ok(store.has(CLAIM),'a failed save keeps the earmark');
  State.save=save;cross(3);
  assert.ok(!store.has(CLAIM)&&saves.slot1.vipPuzzleBells[op]===1,'the next saved rating completes the move');
  assert.equal(saves.slot1.vipPuzzleBells['puzzle:shadow-bridge'],3);
  const src=fs.readFileSync(fileURLToPath(new URL('../src/vip-starbell/game/js/resonance/vip-wayfinding.mjs',import.meta.url)),'utf8');
  const rate=src.slice(src.indexOf('export function puzzleRating'));
  assert.ok(!/localStorage/.test(rate.slice(0,rate.indexOf('\n}'))),'ratings are never written device-wide again');
}
{
  // jxianhua: agents never draw icons. The emoji the seeded game showed (e295dc03) are back; no drawn replacement,
  // and phones without a colour-emoji font get one from the font stack, never from a drawing.
  const game=p=>fileURLToPath(new URL('../src/vip-starbell/game/'+p,import.meta.url));
  const html=fs.readFileSync(game('index.html'),'utf8');
  for(const e of ['🐠','🏡','🐾','🗺️','🏗️','🌿','🪶','🍖','🤖','🏳️','🐛','🧶','💨','🌀','🌪️','📖','🎁','🛒','🌙'])
    assert.ok(html.includes(e),'index.html shows its original emoji '+e);
  assert.doesNotMatch(html,/vip-sk-ico|vip-glyph|vip-tool-ico|vip-skill-icons\.js|vip-glyphs\.js/,'index.html loads no drawn icon set');
  for(const f of ['js/vip-glyphs.js','js/vip-skill-icons.js'])assert.ok(!fs.existsSync(game(f)),f+' is gone');
  const battleSrc=fs.readFileSync(game('js/battle.js'),'utf8');
  assert.match(battleSrc,/\{ fire: '🔥', water: '💧', grass: '🌿', elec: '⚡', dark: '🌑', light: '✨' \}/,'canvas element marks are the original emoji');
  assert.match(battleSrc,/const icons=\{burn:'🔥',soak:'💧',shock:'⚡',oil:'🛢️',chill:'❄️',/,'canvas status marks are the original emoji');
  for(const f of ['js/battle.js','js/game.js','js/ui.js','css/vip-polish.css'])assert.doesNotMatch(fs.readFileSync(game(f),'utf8'),/VipSkillIcons|VipGlyphs|vip-sk-ico|vip-tool-ico/,f+' uses no drawn icon');
  // A device without a font for an emoji leaves it out of the text instead of showing an empty box; nothing is drawn.
  const fb=fs.readFileSync(game('js/vip-emoji-fallback.js'),'utf8');
  assert.ok(html.indexOf('js/vip-emoji-fallback.js')>0&&html.indexOf('js/vip-emoji-fallback.js')<html.indexOf('js/data.js'),'the emoji fallback loads before any game script');
  const known=new Set(['🐾','❤','A']);let drawnCh='';
  const probeCtx={clearRect(){},fillText(ch){drawnCh=ch;},getImageData(){const d=new Uint8ClampedArray(40*40*4);if(known.has(drawnCh))for(let i=3;i<d.length;i+=40)d[i]=255;return {data:d};}};
  const fwin={};new Function('window','document','CanvasRenderingContext2D','NodeFilter','MutationObserver',fb)(fwin,{body:null,addEventListener(){},createElement:()=>({getContext:()=>probeCtx})},undefined,{SHOW_TEXT:4},function(){});
  const clean=fwin.VipEmojiFallback.clean;
  assert.equal(clean('🐾 出战队伍'),'🐾 出战队伍','an emoji the device can show stays');
  assert.equal(clean('🪶 逗猫'),'逗猫','a missing emoji and its own space go');
  assert.equal(clean('喂食 🍖'),'喂食','a trailing missing emoji goes');
  assert.equal(clean('用 ⚡ 电系'),'用 电系','words an emoji separated keep one space');
  assert.equal(clean('+5 ⚡Speed'),'+5 Speed','a space on one side still keeps the words apart');
  assert.equal(clean('A 🪶🪶 B'),'A B','two missing emoji in a row leave one space');
  assert.equal(clean('消耗 🪙80'),'消耗 🪙80','the coin emoji is left for gold-coins.js to swap for coin art');
  assert.equal(clean('🤖 智能自动 · ❤ 纽带'),'智能自动 · ❤ 纽带','each emoji is judged on its own');
  assert.doesNotMatch(fb,/\.fillRect\(|\.arc\(|<svg|createElementNS|Gradient\(/,'the fallback draws nothing');
  // Exploration toasts start under the main-quest bar (a two-line bar on a 390px phone reached the old toast line).
  const way=fs.readFileSync(game('js/resonance/vip-wayfinding.mjs'),'utf8');
  assert.match(way,/\.rw-head button\[data-next-scene\],\.sg-prologue-guide:not\(\[hidden\]\),\.sg-quest-toggle/,'the quest bar (any main-quest button) and the whole garden guide (Skip this encounter too) are cleared');
  assert.match(fs.readFileSync(game('css/vip-polish.css'),'utf8'),/#stage #cb-system-toggle,#stage #map-menu,#cb-home,#stage #intro-slot-close\{min-width:44px!important;min-height:44px!important/,'small chrome buttons are at least 44px');
  assert.match(fs.readFileSync(game('css/vip-polish.css'),'utf8'),/html\[data-mw-fullscreen-game\] body #stage #cb-header-actions>#map-menu,html body #stage #map-menu\{min-width:44px!important;max-width:none!important;min-height:44px!important;max-height:none!important\}[\s\S]*#cb-home\{min-width:44px!important;max-width:none!important/,'the 44px floor outranks the phone header caps on the menu and back link');
  assert.match(fs.readFileSync(game('css/vip-polish.css'),'utf8'),/#toasts\{top:max\(64px,[^}]*var\(--vip-quest-bottom,0px\) \+ 6px\)\)!important\}/,'toasts sit below the measured quest bar');
  const combatSrc=fs.readFileSync(game('js/resonance/regional-combat.mjs'),'utf8');
  assert.match(combatSrc,/if\(x\.decoy&&!x\.decoyRung&&x\.chime1&&c\.remaining<=ECHO2\)x\.decoyRung=true;/,'a frame that crosses the decoy and the true chime together stays silent on the decoy');
  const type=fs.readFileSync(game('css/rpg-storybook-type.css'),'utf8');
  assert.match(type,/--cb-font-body:[^;]*system-ui,sans-serif,"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji";/,'body font stack ends with colour-emoji fonts, after the text fonts');
  const canvasFonts=[...battleSrc.matchAll(/ctx\.font\s*=\s*([^;]+)/g)].map(m=>m[1]).filter(f=>/Noto Sans CJK SC/.test(f));
  assert.ok(canvasFonts.length>10&&canvasFonts.every(f=>/sans-serif, Apple Color Emoji, Segoe UI Emoji, Noto Color Emoji/.test(f)),'canvas text ends with colour-emoji fonts, after the text fonts');
  assert.match(fs.readFileSync(game('css/vip-polish.css'),'utf8'),/#btn-flee \.battle-top-label\{display:inline!important\}/,'phones show the retreat word beside its flag');
  // Battle toasts: a zh message and its en counterpart get the same priority.
  // The real toast() decision, run in each language: a localized toast gets one priority whatever the language.
  const toastSrc=fs.readFileSync(game('js/game.js'),'utf8');
  const decide=new Function('msg','window','document',toastSrc.slice(toastSrc.indexOf('const localized='),toastSrc.indexOf('if(routine&&!important)return;')+'if(routine&&!important)return;'.length)+"\nreturn important?'important':'normal';}");
  const priority=(msg,lang)=>decide.call({scene:'battle'},msg,{MorrowwishI18n:{get:()=>lang}},{documentElement:{lang}})||'dropped';
  for(const [zh,en] of [['蓄力被打断！','Cast interrupted!'],['野猫蓄力必杀 — 打断它！','Wild cat charging its ULTIMATE — interrupt it!'],['野猫在蓄力大招！','The wild cat is charging a big move!'],['重击来袭 — 离开红圈！','Heavy smash — leave the red circle!'],['手动战斗 · 移动与释放技能','Manual · move and use skills'],['自动战斗 · 指挥猫咪','Auto battle · command your cats'],['换猫还需 3 秒','Switch ready in 3s'],['古根巨兽改变战术，开始反击！','Ancient Root Beast changes tactics!'],['古根巨兽进入最后反击！','Ancient Root Beast makes a final stand!'],['古根巨兽 斗志耗尽！','Ancient Root Beast is out of morale!'],['小橘 倒下，暮铃 替补上场！','Luna subs in for Goldie!'],['余响耗血，抓住破绽快反击！','Echoes drain HP: counter fast!'],['地区伙伴已解除本次危险。','Local allies have cleared this hazard.'],['成功避开攻击！趁破绽反击。','Dodged! Now counter!'],['镜影即将反击，躲开标记！','Mirror counter: dodge the marks!'],['栖蓝 · 顺风领航，大招能量 +12','Skye · Tailwind, ultimate charge +12'],['技能：毛球散射','Skill activated'],['危险','calm']])
    assert.equal(priority({zh,en},'zh'),priority({zh,en},'en'),'same toast priority: '+zh+' / '+en);
  // The interrupt notice is routine like the en text was; a real warning stays important.
  for(const lang of ['zh','en']){
    assert.equal(priority({zh:'蓄力被打断！',en:'Cast interrupted!'},lang),'normal','蓄力被打断！ is routine like Cast interrupted! ('+lang+')');
    assert.equal(priority({zh:'野猫蓄力必杀 — 打断它！',en:'Wild cat charging its ULTIMATE — interrupt it!'},lang),'important','an enemy ultimate warning stays important ('+lang+')');
  }
  // Battle toasts hand both texts to toast(); a string picked by language would be judged in one language only.
  for(const file of ['js/battle.js','js/duo-bond.js','js/game.js']){
    const lines=fs.readFileSync(game(file),'utf8').split('\n'),picked=lines.map((l,i)=>l+(lines[i+1]?.trim().startsWith('?')?' ?':'')).filter(l=>/(?:toast\?*\.?\(|bondMoment\('\w+',)[^;]*?(?:\ben\(?\)?|english|zhHeal|get\?\.\(\)[!=]==?'zh')\s*\?/.test(l));
    assert.deepEqual(picked,[],file+': no battle toast picks its text by language');
  }
  // Text can reach i18n without its emoji, so every piece between emoji must still translate.
  const noop=()=>{},node={addEventListener:noop,setAttribute:noop,classList:{add:noop,remove:noop,toggle:noop},style:{},appendChild:noop};
  const iw={addEventListener:noop,MorrowwishI18n:{get:()=>'en'},location:{search:''}};
  new Function('window','document','localStorage','MutationObserver','CanvasRenderingContext2D','Node','NodeFilter',fs.readFileSync(game('js/i18n.js'),'utf8'))(
    iw,{readyState:'complete',addEventListener:noop,documentElement:{lang:'en',setAttribute:noop},querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>null,createElement:()=>node,body:null,head:node},
    {getItem:()=>null,setItem:noop},function(){return {observe:noop};},undefined,{TEXT_NODE:3},{SHOW_TEXT:4});
  const SPLIT=/(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F)(?:\uFE0F|[\u{1F3FB}-\u{1F3FF}]|\u200D(?:\p{Emoji_Presentation}|\p{Extended_Pictographic})\uFE0F?)*/u;
  const untranslated=Object.keys(iw.CatBondI18n.dict).filter(k=>SPLIT.test(k)).filter(k=>k.split(new RegExp(SPLIT.source,'gu')).some(p=>/[\u4e00-\u9fff]/.test(iw.CatBondI18n.toEnglish(p))));
  assert.deepEqual(untranslated,[],'every emoji-split piece of a dictionary key translates to English');
  assert.equal(iw.CatBondI18n.toEnglish(' 找到了一只野生猫猫！'),' Found a wild cat!','the text after an icon translates');
  // Phones: no boss tag over the sprite; the boss level sits first in the top bar so truncation keeps it.
  assert.match(battleSrc,/const bossOnPhone=this\.W<600&&e\.isBoss;/,'every boss hides its arena tag on phones');
  const gameSrc=fs.readFileSync(game('js/game.js'),'utf8');
  // Original art stays as public: VIP CSS never restyles the save-picker scrim over the title painting.
  const polish=fs.readFileSync(game('css/vip-polish.css'),'utf8');
  assert.doesNotMatch(polish,/#intro-slot-panel[^{]*\{[^}]*(?:background|backdrop-filter)/,'the save-picker scrim stays public (#55405960, blur 4px)');
  assert.match(gameSrc,/label=\(named\.level\?\(en\?'Lv\.':'等级 '\)\+named\.level\+' · ':''\)\+named\.combatName\[en\?1:0\]/,'top bar leads with the boss level');
}
{
  // VIP RPG loop: chimes pay improvements once, talents follow their gates, Bell Score spends with rollback and never names before M-03.
  const C=await import(base+'vip-chimes.mjs?v=vip-story-45'),T=await import(base+'bell-talents.mjs?v=vip-story-45'),B=await import(base+'bell-score.mjs?v=vip-story-45');
  store.clear();slot='slot3';saves.slot3={analyticsJourneyId:'j3',cats:[{uid:'c3',protagonist:true,level:1}],resonance:{completed:[]},vipPuzzleBells:{'puzzle:moonleaf-loop':2}};
  const S3=saves.slot3;
  assert.equal(C.syncChimes(),2,'existing puzzle bests pay once');assert.equal(C.syncChimes(),0,'and never twice');
  assert.equal(C.recordGuardian('harbor',2),0);assert.equal(C.recordGuardian('harbor',1),2,'returns the previous best');
  assert.equal(S3.vipChimes.bal,4,'a worse result pays nothing');
  C.recordGuardian('harbor',3);assert.equal(S3.vipChimes.bal,5,'an improvement pays only the difference');
  assert.equal(C.bonusChimes('tidecave',2),2);assert.equal(C.bonusChimes('tidecave',2),0,'a bonus pays once per save');
  assert.equal(C.spendChimes(99),false,'a short balance cannot spend');
  // Talents: level 1 has no points; each path opens in order at levels 2, 3, 5, 7.
  assert.equal(T.points(S3),0);S3.cats[0].level=2;
  assert.deepEqual(T.offers(S3).map(x=>x.id),['clear-note','shroud','two-voices'],'level 2 offers each path\'s first talent');
  assert.equal(T.pick('riposte'),false,'a gated talent cannot be picked');assert.equal(T.pick('clear-note'),true);
  S3.cats[0].level=3;assert.ok(T.offers(S3).some(x=>x.id==='lingering')&&!T.offers(S3).some(x=>x.id==='quick-chord'),'tier 2 opens at level 3, tier 3 waits');
  S3.vipBellTalents.picks.push('bogus');T.talentState(S3);assert.deepEqual(S3.vipBellTalents.picks,['clear-note'],'unknown picks are dropped');
  // Bell Score: echoes need their scene and 3 chimes; extra points cost 4 then 7, at most two.
  const bal=S3.vipChimes.bal;
  assert.equal(B.buyEcho('tide-promise',S3),false,'an echo waits for its scene');
  S3.resonance.completed.push('harbor:H-04','harbor:H-05');
  assert.equal(B.buyEcho('first-bell',S3),false,'#1 is Mockingtongue\'s gift, never sold');
  assert.equal(C.grantMemory('first-bell'),true);assert.equal(C.grantMemory('first-bell'),false,'the gift is given once');
  assert.equal(B.buyEcho('tide-promise',S3),true);assert.equal(S3.vipChimes.bal,bal-3);assert.equal(B.buyEcho('tide-promise',S3),false,'an echo is bought once');
  assert.equal(B.buyEcho('two-cans',S3),false,'#5 waits for M-03');
  S3.vipChimes.bal=30;assert.equal(B.extraCost(S3),7);assert.equal(B.buyExtra(S3),true);assert.equal(B.extraCost(S3),14);assert.equal(B.buyExtra(S3),true);
  assert.equal(B.extraCost(S3),null);assert.equal(B.buyExtra(S3),false,'at most two extra points');assert.equal(S3.vipChimes.bal,9);
  assert.equal(T.points(S3),3,'level 3 plus two extras, one picked');
  S3.vipChimes.extra=9;C.chimeState(S3);assert.equal(S3.vipChimes.extra,2,'extras are capped at two');
  const save=globalThis.State.save;globalThis.State.save=()=>({ok:false});
  assert.equal(B.buyEcho('root-nap',S3),false,'a failed save rolls the purchase back');
  S3.vipChimes.credited={};const total=S3.vipChimes.total;assert.equal(C.bonusChimes('again',2),0,'a failed save rolls a bonus back');
  globalThis.State.save=save;assert.equal(S3.vipChimes.bal,9);assert.equal(S3.vipChimes.total,total);assert.ok(!S3.vipChimes.memories.includes('root-nap')&&!('bonus:again' in S3.vipChimes.credited));
  // Before M-03 nothing names either cat or ties them to the player.
  const NAMES=/暮铃|Luna|小曦|Sunny|守铃者|Bellkeeper|小铃|little bell/i;
  for(const v of B.VIGNETTES){
    for(const l of B.echoLines(v,S3)){assert.ok(l.zh.length<=60,v.id+' zh line over 60: '+l.zh);if(B.VIGNETTES.indexOf(v)<4)assert.doesNotMatch(l.zh+' '+l.en,NAMES,v.id+' names a cat before M-03');}
    for(const t of [...v.title,...v.hint])assert.doesNotMatch(t,/小曦|Sunny|守铃者|Bellkeeper/,v.id+' title or hint spoils the reveal');
  }
  assert.ok(B.VIGNETTES.slice(4).every(v=>['library:M-03','library:M-04','starfall:F-05','finale:B-04'].includes(v.scene)),'#5-#8 open only after M-03');
  S3.resonance.completed.push('library:M-03');assert.match(B.echoLines(B.VIGNETTES[0],S3).map(l=>l.zh).join(''),/暮铃/,'names appear after M-03');
  // The echo block runs with the real talent effects: Clear Note, Quick Chord and Steady Ear change what the player feels.
  assert.deepEqual(Object.keys(BASE_TALENTS).filter(k=>typeof T.effects[k]!=='function'),[],'the test stub mirrors real effect names');
  api=makeApi(T.effects);
  const hero=()=>{const b=battle();b.team=[{x:0,y:0,alive:true,hp:100,maxhp:100,cat:{protagonist:true}}];b.healUnit=()=>{};b.hits=[];b.hurtEnemy=(e,d)=>b.hits.push(d);return b;};
  S3.cats[0].level=7;S3.vipBellTalents.picks=['clear-note','lingering','quick-chord'];
  let h=hero();cast(h,0);assert.equal(h.ult,20,'Clear Note: an echo gives 20 ult');assert.deepEqual(h.hits,[6],'Clear Note: a perfect echo deals 6% max HP');
  cast(h,30);assert.equal(stats(h).chords,1,'Quick Chord: two echoes ring the chord');
  S3.vipBellTalents.picks=['shroud','steady-ear'];
  h=hero();cast(h,220);assert.equal(stats(h).hits,1,'Steady Ear: +220 ms late still answers');
  S3.vipBellTalents.picks=[];h=hero();cast(h,220);assert.equal(stats(h).hits,0,'without Steady Ear +220 ms is late');
  h=hero();h.team[0].cat.protagonist=false;S3.vipBellTalents.picks=['clear-note'];cast(h,0);assert.equal(h.ult,10,'talents need the protagonist on the field');
  api=makeApi(BASE_TALENTS);
  // Mockingtongue is wired into every id-keyed boss table.
  const bosses=fs.readFileSync(fileURLToPath(new URL(base+'regional-bosses.mjs',import.meta.url)),'utf8');
  const maps=bosses.match(/\{\s*harbor:[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/g)||[];
  assert.ok(maps.length>=5,'boss tables found');for(const m of maps)assert.match(m,/\btidecave:/,'tidecave missing from '+m.slice(0,60));
  slot='slot1';
}
// Narrative v5 save migration: an old (v4) save inside a scene whose lines changed replays it from line 0,
// a save in an unchanged scene keeps its place, an already-v5 save is left alone and a finished campaign stays finished.
{
  const {campaign}=await import(base+'campaign.mjs');
  const {makeEngine}=await import(base+'engine.mjs');
  const {developerCheckpoint}=await import(base+'developer-preview.mjs');
  const byId=Object.fromEntries(campaign.scenes.map(x=>[x.id,x]));
  const at=(scene,cursor,rev)=>{const {story}=developerCheckpoint(scene);return {...story,cursor,narrativeRevision:rev};};
  const load=snap=>makeEngine(campaign,JSON.parse(JSON.stringify(snap))).snapshot();
  assert.equal(campaign.narrativeRevision,6,'campaign is at narrative v6');/* story build: v6 restarts the scenes the final story text rewrote (narrativeRevisedScenes6); a v4 save passes v5 then v6 */
  assert.ok(campaign.narrativeRevisedScenes6.length>0&&campaign.narrativeRevisedScenes6.every(id=>byId[id]),'every v6 revised scene exists');
  assert.ok(campaign.narrativeRevisedScenes.length>0&&campaign.narrativeRevisedScenes.every(id=>byId[id]),'every revised scene exists');
  for(const id of campaign.narrativeRevisedScenes){
    if(byId[id].chapter==='library'||byId[id].chapter==='starfall'||byId[id].chapter==='finale')continue; // v4 already rewinds these chapters
    const m=load(at(id,1,4));assert.equal(m.cursor,0,id+': a v4 save mid-scene replays the rewritten scene');assert.equal(m.narrativeRevision,6,id+': the save is marked v6');
  }
  // F-03 grew from 2 to 5 lines; an old cursor past the new end must not survive. B-01 (v5: 12 lines, story build: 14) is also a v6
  // rewritten scene, so a v5 cursor inside it replays (checked below with a v5 save, which v4's finale rewind does not cover).
  assert.equal(load(at('starfall:F-03',2,4)).cursor,0,'F-03: a v4 cursor at the old end replays');
  assert.equal(load(at('finale:B-01',13,4)).cursor,0,'B-01: a v4 cursor past the new end replays');
  const keep=campaign.scenes.find(x=>!campaign.narrativeRevisedScenes.includes(x.id)&&!campaign.narrativeRevisedScenes6.includes(x.id)&&x.chapter==='forest'&&x.lines.length>1&&x.choiceAt===undefined);
  const k=load(at(keep.id,1,4));assert.equal(k.cursor,1,keep.id+': an unchanged scene keeps its place');assert.equal(k.narrativeRevision,6);
  assert.equal(load(at('harbor:H-04',2,6)).cursor,2,'an already-v6 save is not rewound');assert.equal(load(at('finale:B-01',11,5)).cursor,0,'B-01: a v5 cursor inside the rewritten scene replays');assert.equal(load(at('harbor:H-04',2,5)).cursor,0,'a v5 save inside a v6 rewritten scene replays it');assert.equal(load(at('sky:S-04',1,5)).cursor,1,'a v5 save in a scene v6 left alone keeps its place');
  // A finished campaign stays finished.
  const last=campaign.scenes[campaign.scenes.length-1].id,{story}=developerCheckpoint(last),e=makeEngine(campaign,story);
  const ok=x=>assert.ok(x?.ok,x?.reason);
  if(byId[last].choiceTiming==='beforeAction'&&byId[last].choices?.length)ok(e.choose(byId[last].choices[0].id));
  // Same order as developerCheckpoint: early evidence, the lines, any choice, then the late evidence.
  const late=new Set(['mechanism:muling-unlock','npc:public-accountability','npc:second-garden-key']);
  for(const op of byId[last].requires.filter(op=>!late.has(op)))if(e.view().objective.includes(op))ok(e.record(last,op));
  while(e.view().cursor<byId[last].lines.length){if(byId[last].choiceAt===e.view().cursor&&!e.view().choice)ok(e.choose(byId[last].choices[0].id));ok(e.nextLine());}
  if(byId[last].choices?.length&&!e.view().choice)ok(e.choose(byId[last].choices[0].id));
  for(const op of byId[last].requires.filter(op=>late.has(op)))if(e.view().objective.includes(op))ok(e.record(last,op));
  ok(e.finish());
  const done={...e.snapshot(),narrativeRevision:4,cursor:0},d=makeEngine(campaign,done);
  assert.equal(d.view().ending,true,'a finished v4 save is still finished');assert.equal(d.snapshot().cursor,byId[d.snapshot().scene].lines.length,'a finished save rests at the end of its last scene');
  console.log('VIP Starbell narrative v5 migration tests passed.');
}
// Agents never draw art: new VIP art comes only through painted slots (vip-art-slots.mjs) that jxianhua fills.
{
  const {ART_SLOTS}=await import(base+'vip-art-slots.mjs');
  const game=fileURLToPath(new URL('../src/vip-starbell/game/',import.meta.url));
  for(const [id,rel] of Object.entries(ART_SLOTS)){
    assert.ok(rel===null||(/^assets\/vip-art\/[a-z0-9-]+\.(webp|png|jpg)$/.test(rel)&&fs.existsSync(game+rel)),'art slot '+id+' is empty or names a committed painted file');
  }
  for(const f of ['title-entry.mjs','narrative-host.mjs','bell-score.mjs']){
    const src=fs.readFileSync(fileURLToPath(new URL(base+f,import.meta.url)),'utf8');
    assert.doesNotMatch(src,/<svg\b|createElementNS\(|getContext\(/,f+' draws no art in code');
  }
  const combat=fs.readFileSync(fileURLToPath(new URL(base+'regional-combat.mjs',import.meta.url)),'utf8');
  assert.doesNotMatch(combat,/#8f96a3/,'the decoy has no drawn ring; the button label carries it');
  assert.match(combat,/x\.chime2=at\(ECHO2\);ringChime\(b,r,"c5",x\.cracked\);\n\s*if\(echoState\(b\)\.flash\?\.kind==="decoy"\)\{echoState\(b\)\.flash=null;/,'the true chime clears a Fake label left by a late frame');
  const intro=fs.readFileSync(fileURLToPath(new URL(base+'title-entry.mjs',import.meta.url)),'utf8');
  assert.match(intro,/a\.style\.display=card===i\?"block":"none"/,'a painted opening slot shows only on its own card (slotImage sets display inline)');
  console.log('VIP Starbell art slots: no code-drawn art in the VIP story cards.');
}
// The battle ticker is one line (about 216px on a 320px phone). Echo and promise notices must fit it,
// or the key word ("Fake", "Dodge") is cut off. Limits measured in the real CSS: 38 en / 17 zh characters.
{
  const combat=fs.readFileSync(fileURLToPath(new URL(base+'regional-combat.mjs',import.meta.url)),'utf8');
  const owned=['它在学','回响！现在','裂铃无法回响','星铃和弦','没答上','回响失准！','完美回响','回响成功','双猫合击','约好的搭档',
    // hazard warnings and openings (A5: these were cut off before)
    '余响耗血','星轨已破解','成功避开攻击','铃光横扫','影火即将','风切线','镜影将复制','星轨即将','暗相横向','光相纵向','镜影即将反击','伙伴替你挡下',
    // one-line clue versions shown in the ticker at fight start (full clues stay on the prep card)
    '避开预警光带再进攻','避开根须，再反击','引它进光圈','留意侧风和','换招式，躲开','先光后暗','显示「假铃」时别答','进入未标记的安全带！'];
  assert.match(combat,/if\(trial\)notice\(b,\.\.\.trialNotice\(trial\)\);else if\(balance\.pressure\)/,'a trial rule notice is not replaced by the pressure line in the same frame');
  assert.match(combat,/else if\(d\.clue\)notice\(b,\.\.\.\(CLUE_TICK\[id\]\|\|d\.clue\)\)/,'the ticker gets the short clue, not the prep-card sentence');
  const pairs=[...combat.matchAll(/\["([^"]+)","([^"]+)"\]|notice\(b,"([^"]+)","([^"]+)"\)/g)].map(m=>[m[1]??m[3],m[2]??m[4]]).filter(([zh])=>owned.some(k=>zh.includes(k)));
  for(const k of owned)assert.ok(pairs.some(([zh])=>zh.includes(k)),'battle notice found: '+k);
  for(const [zh,en] of pairs){
    assert.ok([...zh].length<=17,'zh battle notice fits the ticker: '+zh);
    assert.ok(en.length<=38,'en battle notice fits the ticker: '+en);
  }
  console.log('VIP Starbell battle notices fit the one-line ticker on 320px phones.');
}
// Phones keep the opening card cream (rpg-portrait.css), so its title cannot keep the light colour of the dark desktop card.
{
  const css=fs.readFileSync(fileURLToPath(new URL('../src/vip-starbell/game/css/rpg-portrait.css',import.meta.url)),'utf8');
  const intro=fs.readFileSync(fileURLToPath(new URL(base+'title-entry.mjs',import.meta.url)),'utf8');
  assert.match(intro,/title\.style\.color=/,'the desktop card colours its title inline');
  assert.match(css,/#cb-player-first-intro\{background:#fff8eb!important/,'phones keep the opening card cream');
  assert.match(css,/#cb-player-first-intro h2\{[^}]*color:#352b20!important/,'phones give the opening title a dark colour on the cream card');
  console.log('VIP Starbell opening card title stays readable on phones.');
}
console.log('VIP Starbell wayfinding tests passed: bridge missteps, echo search, bell rating, Luna hint ladder, quest button and garden quest bar walk then act, bell records per save slot, original emoji with no drawn icons, boss level in the phone top bar.');
// VIP gameplay upgrades (Bell Tones, Guardian Trials, Six-Land Requests) ride the same VIP gate.
if(!process.argv[2])for(const t of ['tones','trials','requests','duel-integration','ring-back','story-edges','garden-layout','book-tabs','choice-echoes','story-beats','quest-walk','win-card','wild-loop','loop-core','rule-h','card-before-map','fixes-1930','fix5','bench-9c','taps-9c','scorer-b-9b','review-9c','rule-j','refs-9c','w3-9c','duel-grade-9d','review-9c-r3','j-timing-9d','jlock-label-9d','pounce-10','pounce-10c','story-1','starbell7b','starbell8','starbell-13','story-14','morning-letters','story-letters'/* story build */])await import(new URL('../src/vip-starbell/tests/'+t+'.test.mjs',import.meta.url).href);
