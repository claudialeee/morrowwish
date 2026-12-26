// VIP Starbell Ring Back integration: classic switch, duel tiers, save record, and a fake-engine
// end-to-end run of the battle hold and resolve on battle stubs (no browser, no real engine).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';

const D=await import(new URL('../game/js/duel/duel-integration.mjs',import.meta.url).href);
const failed=[];let passed=0;
async function check(name,fn){try{await fn();passed++;}catch(e){failed.push(name+': '+e.message.split('\n')[0]);}}
const store=()=>{const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),m};};

// A player past the early fights (director B3 rules for fights 1-3 do not apply): the classic tier, twist and goal rules.
const VET=()=>({vipDuels:{v:1,won:{yard:3},bells:{},wild:{},clean:{},fights:5}});
await check('firstFight: true on a new save and after the opening only; false once a story or wild fight is won.',()=>{
 const S={};assert.equal(D.firstFight(S),true);
 D.recordDuel(S,{kind:"opening",key:"opening",region:"opening",tier:0},true,1);assert.equal(D.firstFight(S),true);
 D.recordDuel(S,{kind:"story",key:"harbor-1",region:"harbor",tier:1},true,2);assert.equal(D.firstFight(S),false);
});
await check('Opening how-to: who you are and what to do in two short lines (GAME-CRAFT F4: <=40 zh chars, <=25 en words with the key line); zh and en.',()=>{
 const h=D.OPENING_HOWTO,pairs=[h.who,h.do,h.keys,h.start];
 for(const p of pairs){assert.equal(p.length,2);assert.match(p[0],/[\u4e00-\u9fff]/);assert.doesNotMatch(p[1],/[\u4e00-\u9fff]/);}
 const zh=[h.who,h.do,h.keys].map(p=>p[0].replace(/\s/g,'')).join('');assert.ok(zh.length<=40,zh.length);
 const en=[h.who,h.do,h.keys].map(p=>p[1]).join(' ').split(/\s+/).filter(Boolean).length;assert.ok(en<=25,en);
});
await check('Classic switch: ?classic=1 turns it on and remembers it, ?classic=0 turns it off, default is duel mode.',()=>{
 const s=store();
 assert.equal(D.readClassic('',s),false,'default is the Ring Back duel build');
 assert.equal(D.readClassic('?classic=1',s),true);assert.equal(s.getItem(D.CLASSIC_KEY),'1');
 assert.equal(D.readClassic('?lang=en',s),true,'remembered without the query');
 assert.equal(D.readClassic('?classic=0',s),false);assert.equal(s.getItem(D.CLASSIC_KEY),null);
 assert.equal(D.readClassic('',s),false);
 assert.equal(D.readClassic('?classic=1',{getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}}),true,'blocked storage still honours the query');
 assert.equal(D.readClassic('',null),false);
 assert.equal(D.toggleHref('https://x.test/vip/starbell/?classic=1&lang=zh',false),'https://x.test/vip/starbell/?classic=0&lang=zh');
 assert.equal(D.toggleHref('https://x.test/vip/starbell/',true),'https://x.test/vip/starbell/?classic=1');
 // RPG core (jxianhua 23:45 PST): the duel is off the main path; it runs only on ?ringback=1.
 assert.equal(D.ringBackOptIn(''),false);assert.equal(D.ringBackOptIn('?lang=zh'),false);assert.equal(D.ringBackOptIn('?classic=0'),false);assert.equal(D.ringBackOptIn('?ringback=1'),true);assert.equal(D.ringBackOptIn('?ringback=0'),false);
 const src=fs.readFileSync(fileURLToPath(new URL('../game/js/duel/duel-integration.mjs',import.meta.url)),'utf8');
 assert.match(src,/const classic=!ringBackOptIn\(win\.location\.search\);/,'default is the action battle; the opt-in is per load');
 assert.match(src,/mountToggle\(doc,true,win,false\)/,'main path mounts the language pill without the duel switch');
});
await check('Main path: a won action battle feeds the request records (wild wins, best bells, early-fight counter); 3 bells above half team HP, else 2.',()=>{
 const S={},b={regionalCombat:{region:'harbor'},enemies:[{}],team:[{alive:true,hp:80,maxhp:100},{alive:true,hp:60,maxhp:100}]};
 assert.equal(D.actionBells(b),3);assert.equal(D.actionBells({team:[{alive:true,hp:20,maxhp:100},{alive:false,hp:0,maxhp:100}]}),2);assert.equal(D.actionBells({}),2);
 const d=D.recordActionWin(S,b);assert.equal(d.wild.harbor,1);assert.equal(d.fights,1);assert.equal(Math.max(...Object.values(d.bells)),3);
});
await check('Tiers: opening 0; a region rises 1, 2, 3 one step per won duel, never skipping; only trials start at 3.',()=>{
 assert.equal(D.duelTier('opening'),0);assert.equal(D.duelTier('wild',0),1);assert.equal(D.duelTier('wild',1),2);
 assert.equal(D.duelTier('wild',2),3);assert.equal(D.duelTier('wild',7),3);assert.equal(D.duelTier('guardian',0),1);assert.equal(D.duelTier('hard',0),3);
 const S={};
 const wild={wild:{name:'金豆',nameEn:'Goldie'},_analyticsRegion:'harbor',enemies:[{}]};
 let p=D.planDuel(wild,S);assert.equal(p.kind,'wild');assert.equal(p.tier,1);assert.equal(p.region,'harbor');assert.deepEqual(p.foe.name,['金豆','Goldie']);
 D.recordDuel(S,p,true,2);
 p=D.planDuel(wild,S);assert.equal(p.tier,2,'the second wild duel in a region rises');
 assert.equal(D.planDuel({...wild,_analyticsRegion:'forest'},S).tier,1,'counters are per region');
 const guardian={wild:{name:'x'},libraryEncounter:{region:'harbor',bossId:'harbor'},enemies:[{combatName:['铃舌兽','Belltongue Beast']}]};
 p=D.planDuel(guardian,S);assert.equal(p.kind,'guardian');assert.equal(p.tier,2,'a story guardian after one won duel in its region is tier 2');
 assert.equal(D.planDuel({...guardian,libraryEncounter:{region:'harbor',bossId:'tidecave',optional:true}},S).tier,2,'an optional guardian rises like any fight (no 1 -> 3 jump)');
 assert.equal(D.planDuel({...guardian,libraryEncounter:{region:'sky',bossId:'sky',optional:true}},S).tier,1,'a region opening on its guardian starts at tier 1');
 {const T={};const fights=[wild,{...guardian,libraryEncounter:{region:'harbor',bossId:'tidecave',optional:true}},wild,wild];const seen=[];for(const f of fights){const q=D.planDuel(f,T);seen.push(q.tier);D.recordDuel(T,q,true,1);}assert.deepEqual(seen,[1,2,3,3],'tiers step 1,2,3 then hold');}
 assert.equal(D.planDuel({...guardian,libraryEncounter:{region:'forest',bossId:'forest',trial:{}}},S).tier,3,'trials are tier 3');assert.equal(p.key,'guardian:harbor');assert.deepEqual(p.foe.name,['铃舌兽','Belltongue Beast']);
 assert.equal(D.planDuel({resonanceFinale:{}},S),null,'an unknown finale scene stays an arena fight');
 for(const id of ['finale:B-01','finale:B-02','finale:B-03']){const q=D.planDuel({resonanceFinale:{id},enemies:[{}]},S);assert.equal(q.kind,'finale');assert.equal(q.tier,3);assert.ok(q.foe.hp>=400);}
});
await check('Save record: vipDuels v1, max bells per key, wins counted, losses ignored, bad state replaced.',()=>{
 const S={vipDuels:{v:0,junk:1}};
 assert.deepEqual(D.duelState(S),{v:1,won:{},bells:{},wild:{},clean:{}});
 {const T={};D.recordDuel(T,{kind:'wild',region:'forest',key:'wild:forest:1',tier:1},true,2,{fakesHit:0});D.recordDuel(T,{kind:'guardian',region:'harbor',key:'guardian:tidecave',tier:3},true,2,{fakesHit:1});
  assert.equal(T.vipDuels.wild.forest,1);assert.equal(T.vipDuels.wild.harbor,undefined);assert.equal(T.vipDuels.clean['wild:forest:1'],true);assert.equal(T.vipDuels.clean['guardian:tidecave'],undefined,'a rung fake is not clean');}
 const plan={kind:'wild',region:'harbor',key:'wild:harbor:1',tier:1};
 D.recordDuel(S,plan,true,3);D.recordDuel(S,plan,true,1);D.recordDuel(S,plan,false,3);
 assert.equal(S.vipDuels.bells['wild:harbor:1'],3);assert.equal(S.vipDuels.won.harbor,2);
 D.recordDuel(S,{kind:'opening',key:'opening'},true,0);assert.equal(S.vipDuels.bells.opening,1,'a win is at least one bell');
 assert.equal(D.duelState(null),null);
});

// Battle stub with the real end contract: finish(win) sets done/result and a voluntary flee
// when a cat still stands; the game loop calls update() then endBattle() once done.
function battleStub(extra={}){
 const proto={update(){this.ticks++;},finish(win){this.done=true;this.result=win?'win':'flee';if(!win)this._voluntaryFlee=!this._timeCapLoss&&this.team.some(f=>f.alive);}};
 return Object.assign(Object.create(proto),{ticks:0,done:false,result:null,t:0,wild:{name:'金豆',nameEn:'Goldie'},_analyticsRegion:'harbor',
  enemies:[{hp:50,maxhp:50,alive:true}],team:[{hp:30,maxhp:30,alive:true},{hp:20,maxhp:20,alive:true}],projectiles:[1],enemyProjectiles:[2]},extra);
}
function fakeEngine(){const calls=[];return {calls,startDuel(opts){calls.push(opts);return {stop(){},state:{}};}};}
const tick=()=>new Promise(r=>setImmediate(r));

await check('Hold: a held battle does not tick; release restores the prototype update.',()=>{
 const b=battleStub();D.holdBattle(b);b.update(1);b.update(1);assert.equal(b.ticks,0);
 D.releaseBattle(b);b.update(1);assert.equal(b.ticks,1);assert.equal(Object.prototype.hasOwnProperty.call(b,'update'),false);
});
await check('Fake engine, wild win: duel opens on the stage with tier/foe/loadout, then the real battle ends as a win (not a flee).',async()=>{
 const S={},State={S,saves:0,save(){this.saves++;return {ok:true};}},eng=fakeEngine(),live=[];
 const b=battleStub(),game={battle:b,keys:{w:true},mouse:{down:true},battleHelpOpen:true,_storyBossPause:true,setBattleHelpVisible(){}};
 D.holdBattle(b);
 const plan=await D.runBattleDuel(game,b,{getEngine:async()=>eng,host:()=>'STAGE',State,loadout:()=>['tide','root'],setLive:on=>live.push(on)});
 assert.equal(eng.calls.length,1);const o=eng.calls[0];
 assert.equal(o.host,'STAGE');assert.equal(o.tier,1);assert.equal(o.region,'harbor');assert.deepEqual(o.loadout,['tide','root']);assert.deepEqual(o.foe.name,['金豆','Goldie']);
 assert.equal(plan.key,'wild:harbor:1');
 b.update(1);assert.equal(b.ticks,0,'still held during the duel');assert.equal(b.done,false);
 o.onEnd({win:true,bells:3,stats:{}});
 assert.equal(b.done,true);assert.equal(b.result,'win');assert.ok(b.enemies.every(e=>!e.alive&&e.hp===0));
 assert.equal(b.__duelHold,false);assert.deepEqual(game.keys,{});assert.equal(game.battleHelpOpen,false);assert.equal(game._storyBossPause,false);
 assert.equal(S.vipDuels.bells['wild:harbor:1'],3);assert.equal(S.vipDuels.won.harbor,1);assert.ok(State.saves>=1);
 assert.deepEqual(live,[false]);
 o.onEnd({win:false});assert.equal(b.result,'win','a second onEnd is ignored');
});
await check('Fake engine, loss: the team falls and the battle ends as a defeat, not a voluntary retreat.',async()=>{
 const S={},eng=fakeEngine(),b=battleStub(),game={battle:b};
 D.holdBattle(b);await D.runBattleDuel(game,b,{getEngine:async()=>eng,host:()=>null,State:{S,save(){}}});
 eng.calls[0].onEnd({win:false,bells:0});
 assert.equal(b.done,true);assert.equal(b.result,'flee');assert.equal(b._voluntaryFlee,false);assert.ok(b.team.every(f=>!f.alive));
 assert.equal(S.vipDuels?.won?.harbor,undefined,'a loss records nothing');
});
await check('Fake engine, guardian win: library encounter is cleared and its own bell rating gets the duel accuracy.',async()=>{
 const S=VET(),eng=fakeEngine();
 const b=battleStub({libraryEncounter:{region:'harbor',bossId:'harbor',cleared:false,trial:{id:'swift'}},regionalCombat:{region:'harbor'},enemies:[{hp:900,maxhp:900,alive:true,combatName:['铃舌兽','Belltongue Beast']}]});
 const game={battle:b};D.holdBattle(b);await D.runBattleDuel(game,b,{getEngine:async()=>eng,host:()=>null,State:{S,save(){}}});
 assert.equal(eng.calls[0].tier,3);
 eng.calls[0].onEnd({win:true,bells:2,stats:{perfect:5,good:3,miss:2,chords:2}});
 assert.equal(b.result,'win');assert.equal(b.libraryEncounter.cleared,true);
 assert.deepEqual([b.regionalCombat.echo.eligible,b.regionalCombat.echo.hits,b.regionalCombat.echo.chords],[10,8,2]);
 assert.equal(S.vipDuels.bells['guardian:harbor'],2);
});
await check('No engine, a finale fight, or a replaced battle: the arena fight is released and plays as before.',async()=>{
 for(const [b,engine,swap] of [[battleStub(),null,false],[battleStub({resonanceFinale:{id:'finale:unknown'}}),fakeEngine(),false],[battleStub(),fakeEngine(),true]]){
  const game={battle:b};D.holdBattle(b);const live=[];
  const p=D.runBattleDuel(game,b,{getEngine:async()=>{if(swap)game.battle={};return engine;},host:()=>null,State:{S:{}},setLive:on=>live.push(on)});
  await p;assert.equal(b.__duelHold,false);assert.equal(b.done,false);assert.deepEqual(live,[false]);
  if(engine)assert.equal(engine.calls.length,0);
 }
 const b=battleStub(),game={battle:b},err=console.error;D.holdBattle(b);console.error=()=>{};
 try{await D.runBattleDuel(game,b,{getEngine:async()=>({startDuel(){throw Error('boom');}}),host:()=>null,State:{S:{}}});}finally{console.error=err;}
 assert.equal(b.__duelHold,false,'an engine that throws releases the arena fight');
});
await check('Finale duels: a won B-03 duel leaves replies the finale proof accepts; B-01/B-02 get their evidence flags.',async()=>{
 const R=await import(new URL('../game/js/resonance/canon22-finale-replies.mjs',import.meta.url).href);
 const regions=['harbor','forest','forge','sky','library','starfall'];
 const f={id:'finale:B-03',elapsed:3,done:false,nodes:regions.map((r,i)=>({region:r,done:false,integrity:0,reply:R.newReplyEdge(r,regions[(i+1)%regions.length])}))};
 const b={resonanceFinale:f,enemies:[{finaleActor:'central',hp:900,alive:true},{finaleActor:'reply-source',hp:50,alive:true}]};
 assert.equal(D.completeFinale(b,{elapsed:52,chordAt:[6,13,20,27,33,41,47]}),true);
 assert.equal(f.done,true);assert.ok(f.nodes.every(n=>n.done&&n.integrity>0));assert.ok(b.enemies.every(e=>!e.alive&&e.hp===0));
 assert.equal(R.validReplyProof(regions,f.nodes.map(n=>R.replyProof(n.reply)),f.elapsed),true,'B-03 reply proof is valid');
 const few={...f,elapsed:0,done:false,nodes:regions.map((r,i)=>({region:r,reply:R.newReplyEdge(r,regions[(i+1)%regions.length])}))};
 D.completeFinale({resonanceFinale:few,enemies:[]},{elapsed:20,chordAt:[4]});
 assert.equal(R.validReplyProof(regions,few.nodes.map(n=>R.replyProof(n.reply)),few.elapsed),true,'valid with fewer chords than bells');
 const b1={resonanceFinale:{id:'finale:B-01',nodes:[],elapsed:0},enemies:[{finaleActor:'ritual-shield',hp:80,alive:true}]};D.completeFinale(b1,{elapsed:30});
 assert.ok(b1.resonanceFinale.shieldBroken&&b1.resonanceFinale.extractionStopped&&b1.resonanceFinale.probeChanged&&b1.resonanceFinale.done);
 const b2={resonanceFinale:{id:'finale:B-02',nodes:[],elapsed:0,echoGroups:3,confirmed:new Set()},enemies:[]};D.completeFinale(b2,{elapsed:30});
 assert.equal(b2.resonanceFinale.confirmed.size,3);assert.ok(b2.resonanceFinale.extractionStopped&&b2.resonanceFinale.probeChanged);
 const S={};D.recordDuel(S,{kind:'finale',region:'finale',key:'finale:B-03',tier:3},true,3);assert.equal(S.vipDuels.won.finale,undefined,'finale wins do not raise a region tier');
});
await check('Stage guard: everything under the duel turns inert except the duel, the opening line and the Menu; release restores only what it set.',()=>{
 const el=(id,inner)=>({id,inert:false,dataset:{},matches(sel){return sel.split(',').includes('#'+id);},querySelector(sel){return inner&&sel.split(',').includes('#'+inner)?{}:null;}});
 const story=el('res-host'),garden=el('sg-root'),duel=el('sb-duel'),bar=el('cb-header-actions','map-menu'),pre=el('already');pre.inert=true;
 const host={children:[story,garden,duel,bar,pre]};
 assert.equal(D.guardStage(host,true),2);assert.equal(story.inert,true);assert.equal(garden.inert,true);assert.equal(duel.inert,false);assert.equal(bar.inert,false,'the Menu stays reachable');
 assert.equal(D.guardStage(host,false),2);assert.equal(story.inert,false);assert.equal(pre.inert,true,'an element inert before the duel stays inert');
});
await check('Early fights (director RETURN 07:29Z, B2/B3): no opening duel; fight 1 is the tutorial (waiting 1-bell practice, then 2 bells, safe); fight 2 safe 2 -> 3; fight 3 3 -> 4 and the first that can be lost; fight 4 tops out at tier 2; fights 1-4 have no twist or fake goal.',async()=>{
 const run=async(S,boss)=>{const eng=fakeEngine(),b=battleStub({libraryEncounter:{region:boss,bossId:boss,cleared:false},regionalCombat:{region:boss},enemies:[{hp:900,maxhp:900,alive:true,combatName:['x','x']}]});
  const game={battle:b};D.holdBattle(b);await D.runBattleDuel(game,b,{getEngine:async()=>eng,host:()=>null,State:{S,save(){}}});await tick();return eng.calls[0];};
 const at=n=>({vipDuels:{v:1,won:{yard:n},bells:{},wild:{},clean:{},fights:n}});
 const f1=await run({},'forest');assert.equal(f1.safe,true);assert.equal(f1.practice,true);assert.equal(f1.easy,true);assert.equal(f1.maxBells,2);assert.equal(f1.coach,true);assert.equal(f1.twist,undefined);assert.ok(f1.tier<=1);assert.equal(f1.goal,undefined);assert.ok(f1.foe.hp<=160);
 assert.ok(!/1\/3|1 of 3/.test(JSON.stringify(f1.foe.name)),'an easy early guardian is one duel, not three');assert.ok(/forest-arena/.test(f1.art?.backdrop||''),'the region arena is behind the duel');
 const f2=await run(at(1),'forest');assert.equal(f2.safe,true,'fight 2 cannot be lost either');assert.equal(f2.practice,undefined);assert.equal(f2.startBells,2);assert.equal(f2.maxBells,3);assert.equal(f2.twist,undefined);
 const f3=await run(at(2),'forest');assert.equal(f3.safe,undefined,'fight 3 is the first that can be lost');assert.equal(f3.startBells,3);assert.equal(f3.maxBells,4);assert.equal(f3.twist,undefined);
 const f4=await run(at(3),'tidecave');assert.equal(f4.twist,undefined,'a guardian keeps only the cracked note');assert.ok(f4.tier<=2&&f4.planTier<=2);assert.equal(f4.goal,undefined);assert.equal(f4.goalCard,undefined);
 assert.equal(globalThis.window?.StarbellOpeningDuel,undefined,'no opening duel hook');
});
await check('Rising duels: a story guardian with fewer than two won duels in its region plays tier 1 -> 2 -> 3 back to back; a win needs every verse.',async()=>{
 assert.deepEqual(D.risingVerses(1),[1,2,3]);assert.deepEqual(D.risingVerses(2),[2,3]);assert.deepEqual(D.risingVerses(3),[3]);
 const S=VET(),eng=fakeEngine();
 const b=battleStub({libraryEncounter:{region:'forest',bossId:'forest',cleared:false},regionalCombat:{region:'forest'},enemies:[{hp:900,maxhp:900,alive:true,combatName:['古根巨兽','Ancient Root']}]});
 const game={battle:b};D.holdBattle(b);const p=await D.runBattleDuel(game,b,{getEngine:async()=>eng,host:()=>null,State:{S,save(){}}});
 assert.deepEqual(p.verses,[1,2,3]);
 assert.equal(eng.calls[0].tier,1);assert.equal(eng.calls[0].foe.hp,D.VERSE_HP[1]);assert.match(eng.calls[0].foe.name[1],/duel\u00a01\u00a0of\u00a03$/);
 eng.calls[0].onEnd({win:true,bells:3,stats:{perfect:9,miss:0,chords:2,hpLeftPct:100},chordAt:[5,9],elapsed:20});
 assert.equal(b.done,false,'verse 1 won: the battle is still on');assert.equal(eng.calls[1].tier,2);assert.equal(eng.calls[1].setup,null,'the bell setup shows only before the first verse');
 eng.calls[1].onEnd({win:true,bells:2,stats:{perfect:10,miss:2,chords:2,hpLeftPct:80},chordAt:[6],elapsed:25});
 assert.equal(eng.calls[2].tier,3);
 eng.calls[2].onEnd({win:true,bells:3,stats:{perfect:12,miss:1,chords:3,hpLeftPct:70},chordAt:[4],elapsed:30});
 assert.equal(b.result,'win');assert.equal(S.vipDuels.bells['guardian:forest'],2,'bells = the weakest verse');assert.equal(S.vipDuels.won.forest,1);
 const m=D.mergeVerses([{win:true,bells:3,stats:{perfect:1},chordAt:[2],elapsed:10},{win:false,bells:0,stats:{perfect:2,miss:5},chordAt:[3],elapsed:8}]);
 assert.equal(m.win,false);assert.deepEqual(m.chordAt,[2,13]);assert.equal(m.stats.perfect,3);assert.equal(m.elapsed,18);
 const S2=VET(),e2=fakeEngine(),b2=battleStub({libraryEncounter:{region:'sky',bossId:'sky',cleared:false},regionalCombat:{region:'sky'},enemies:[{hp:9,maxhp:9,alive:true}]});
 const g2={battle:b2};D.holdBattle(b2);await D.runBattleDuel(g2,b2,{getEngine:async()=>e2,host:()=>null,State:{S:S2,save(){}}});
 e2.calls[0].onEnd({win:true,bells:2,stats:{},elapsed:10});e2.calls[1].onEnd({win:false,bells:0,stats:{},elapsed:5});
 assert.equal(b2.result,'flee');assert.equal(e2.calls.length,2,'a lost verse ends the fight');assert.equal(S2.vipDuels?.won?.sky,undefined);
});
await check('Won verses stay won: after a lost verse 2 and Continue, the next try starts at verse 2; a full win resets it.',async()=>{
 const S=VET(),mk=()=>battleStub({libraryEncounter:{region:'library',bossId:'library',cleared:false},regionalCombat:{region:'library'},enemies:[{hp:9,maxhp:9,alive:true}]});
 const e1=fakeEngine(),b1=mk();D.holdBattle(b1);await D.runBattleDuel({battle:b1},b1,{getEngine:async()=>e1,host:()=>null,State:{S,save(){}}});
 e1.calls[0].onEnd({win:true,bells:3,stats:{perfect:5},chordAt:[2],elapsed:10});e1.calls[1].onEnd({win:false,bells:0,stats:{miss:9},elapsed:6});
 assert.equal(b1.result,'flee');
 const e2=fakeEngine(),b2=mk();D.holdBattle(b2);const p2=await D.runBattleDuel({battle:b2},b2,{getEngine:async()=>e2,host:()=>null,State:{S,save(){}}});
 assert.equal(p2.resumedAt,1);assert.equal(e2.calls[0].tier,2,'resumes at the lost verse');assert.match(e2.calls[0].foe.name[1],/duel\u00a02\u00a0of\u00a03$/);assert.ok(e2.calls[0].setup!==undefined);
 e2.calls[0].onEnd({win:true,bells:2,stats:{perfect:6},chordAt:[3],elapsed:12});e2.calls[1].onEnd({win:true,bells:3,stats:{perfect:7},chordAt:[1],elapsed:9});
 assert.equal(b2.result,'win');assert.equal(S.vipDuels.bells['guardian:library'],2,'bells still count the verse won earlier');
 assert.equal(D.verseResume(S,'guardian:library',[1,2,3]),null,'a full win clears the resume point');
 assert.equal(D.verseResume({},'guardian:library',[1,2,3]),null);assert.equal(D.verseResume(null,'k',[1,2]),null);
});
await check('Mercy carries over Continue: each lost try at the same verse passes a higher opts.mercy; a win clears it.',async()=>{
 const S=VET(),mk=()=>battleStub({libraryEncounter:{region:'forge',bossId:'forge',cleared:false},regionalCombat:{region:'forge'},enemies:[{hp:9,maxhp:9,alive:true}]});
 const run=async()=>{const e=fakeEngine(),b=mk();D.holdBattle(b);await D.runBattleDuel({battle:b},b,{getEngine:async()=>e,host:()=>null,State:{S,save(){}}});return e;};
 let e=await run();assert.equal(e.calls[0].mercy,0);e.calls[0].onEnd({win:false,mercy:0,bells:0,stats:{},elapsed:5});
 e=await run();assert.equal(e.calls[0].mercy,1);e.calls[0].onEnd({win:false,mercy:2,bells:0,stats:{},elapsed:5});
 e=await run();assert.equal(e.calls[0].mercy,3,'in-duel retries count too');e.calls[0].onEnd({win:true,mercy:3,bells:1,stats:{},elapsed:5});
 assert.equal(e.calls[1].mercy,0,'the next verse starts without mercy');assert.equal(D.mercyFor(S,'guardian:forge#0'),0,'a win clears it');
});
await check('Reload mid-fight keeps won verses and mercy: both are in the save and written at once.',async()=>{
 let S=VET(),saves=0;const mk=()=>battleStub({libraryEncounter:{region:'harbor',bossId:'harbor',cleared:false},regionalCombat:{region:'harbor'},enemies:[{hp:9,maxhp:9,alive:true}]});
 const run=async()=>{const e=fakeEngine(),b=mk();D.holdBattle(b);const plan=await D.runBattleDuel({battle:b},b,{getEngine:async()=>e,host:()=>null,State:{S,save(){saves++;}}});return {e,plan};};
 let {e}=await run();e.calls[0].onEnd({win:true,bells:3,stats:{perfect:5,fakesHit:0},chordAt:[2],elapsed:10});
 assert.equal(saves,1,'a won verse is saved before the next one starts');
 e.calls[1].onEnd({win:true,bells:2,stats:{perfect:4},chordAt:[1],elapsed:9});assert.equal(saves,2);
 // Reload during verse 3: the page dies, the save is read back from JSON.
 S=JSON.parse(JSON.stringify(S));
 let r=await run();assert.equal(r.plan.resumedAt,2,'starts at verse 3 after a reload');assert.equal(r.e.calls[0].tier,3);
 r.e.calls[0].onEnd({win:false,mercy:0,bells:0,stats:{miss:9},elapsed:6});assert.ok(saves>=3,'a loss is saved');
 S=JSON.parse(JSON.stringify(S));
 r=await run();assert.equal(r.plan.resumedAt,2);assert.equal(r.e.calls[0].mercy,1,'mercy survives a reload');
 r.e.calls[0].onEnd({win:true,mercy:1,bells:1,stats:{perfect:6},chordAt:[],elapsed:8});
 assert.equal(D.verseResume(S,'guardian:harbor',[1,2,3]),null,'a full win clears the resume point');assert.equal(D.mercyFor(S,'guardian:harbor#2'),0);
 assert.deepEqual(S.vipDuels.resume,{});assert.deepEqual(S.vipDuels.mercy,{});
 // A broken stored point is ignored, never trusted.
 const B={vipDuels:{v:1,won:{},bells:{},resume:{'guardian:harbor':{i:2,parts:[{}],verses:'1>2>3'}},mercy:{'guardian:harbor#0':'x'}}};
 assert.equal(D.verseResume(B,'guardian:harbor',[1,2,3]),null);assert.equal(D.mercyFor(B,'guardian:harbor#0'),0);
});
await check('A Guardian Trial duel carries its rule to the engine (through StarbellVipTrials.duelRule).',async()=>{
 const rule={window:.75,pace:1/.85,crackEvery:0,decoy:false,noMercy:false,label:['急铃','Swift Bells'],text:['急铃：x','Swift Bells: x']};
 globalThis.StarbellVipTrials={duelRule:m=>m==='swift'?rule:null};
 try{const S={},e=fakeEngine(),b=battleStub({libraryEncounter:{region:'harbor',bossId:'harbor',cleared:false,trial:'swift'},regionalCombat:{region:'harbor'},enemies:[{hp:9,maxhp:9,alive:true}]});
  D.holdBattle(b);const plan=await D.runBattleDuel({battle:b},b,{getEngine:async()=>e,host:()=>null,State:{S,save(){}}});
  assert.equal(plan.rule,rule);assert.equal(e.calls[0].rule,rule,'the engine gets the rule');
  const story=D.planDuel(battleStub({libraryEncounter:{region:'harbor',bossId:'harbor',cleared:false},regionalCombat:{region:'harbor'},enemies:[{hp:9,maxhp:9,alive:true}]}),{});assert.equal(story.rule,undefined,'a story fight has no rule');
 }finally{delete globalThis.StarbellVipTrials;}
 const b2=battleStub({libraryEncounter:{region:'harbor',bossId:'harbor',cleared:false,trial:'swift'},regionalCombat:{region:'harbor'},enemies:[{hp:9,maxhp:9,alive:true}]});
 assert.equal(D.planDuel(b2,{}).rule,undefined,'no trials module: plain tier 3, no crash');
});
await check('Engine is looked up at call time from window.StarbellRingBack first.',async()=>{
 const eng=fakeEngine();globalThis.StarbellRingBack=eng;assert.equal(await D.loadEngine(),eng);delete globalThis.StarbellRingBack;
 globalThis.StarbellBellTones={equipped:()=>['tide','root','gale']};assert.deepEqual(D.loadout(),['tide','root']);delete globalThis.StarbellBellTones;
 assert.deepEqual(D.loadout(),[]);
});
await check('Bell setup: story duels get the setup card (owned tones, slots, picks via bell-tones toggle); opening and no tones get none.',async()=>{
 const S={id:'slot'},calls=[];let eq=['tide'];
 const tones={owned:x=>{calls.push(['owned',x]);return ['tide','gale'];},slots:x=>x===S?3:2,equipped:x=>x===S?[...eq]:[],toggle:(id,x)=>{calls.push(['toggle',id,x]);eq=[...eq,id];return {ok:true};}};
 const plan={kind:'wild',region:'harbor',key:'wild:harbor:1',tier:1};
 const st=D.setupFor(plan,tones,S);
 assert.equal(st.slots,3);assert.deepEqual(st.tones,['tide','gale']);assert.deepEqual(st.picked(),['tide']);
 assert.deepEqual(st.toggle('gale'),{ok:true});assert.deepEqual(calls.at(-1),['toggle','gale',S],'toggle saves on this save');assert.deepEqual(st.picked(),['tide','gale'],'the next card reads the same picks');
 assert.equal(D.setupFor({kind:'opening',key:'opening'},tones,S),null,'the opening duel has no card');
 assert.equal(D.setupFor(plan,{...tones,owned:()=>[]},S),null,'no owned tone: start directly');
 assert.equal(D.setupFor(plan,null,S),null);assert.equal(D.setupFor(null,tones,S),null);
 const eng=fakeEngine(),b=battleStub(),game={battle:b};D.holdBattle(b);
 await D.runBattleDuel(game,b,{getEngine:async()=>eng,host:()=>null,State:{S,save(){}},loadout:()=>['tide'],setup:(p,x)=>D.setupFor(p,tones,x)});
 const o=eng.calls[0];assert.ok(o.setup,'the engine gets the setup');assert.deepEqual(o.setup.tones,['tide','gale']);assert.deepEqual(o.loadout,['tide']);
 const b2=battleStub(),g2={battle:b2},e2=fakeEngine();D.holdBattle(b2);const warn=console.warn;console.warn=()=>{};
 try{await D.runBattleDuel(g2,b2,{getEngine:async()=>e2,host:()=>null,State:{S},setup:()=>{throw Error('x');}});}finally{console.warn=warn;}
 assert.equal(e2.calls.length,1,'a broken setup still runs the duel');assert.equal(e2.calls[0].setup,null);
 globalThis.StarbellBellTones={equipped:()=>['tide','root','gale'],slots:()=>3};assert.deepEqual(D.loadout(),['tide','root','gale'],'3 slots from Lv 5');delete globalThis.StarbellBellTones;
});
await check('Finale callback: the last fight (B-03) hears every owned tone once, past the 3 cap; B-01/B-02 use the normal card.',async()=>{
 const S={},own=['tide','mirror','root','lantern','gale','star'];
 const tones={owned:()=>own,slots:()=>2,equipped:()=>['tide'],toggle:()=>({ok:true})};
 const p3=D.planDuel({resonanceFinale:{id:'finale:B-03'},enemies:[{}]},S);assert.equal(p3.echo,true);assert.equal(D.isEchoFinale(p3),true);
 for(const id of ['finale:B-01','finale:B-02']){const q=D.planDuel({resonanceFinale:{id},enemies:[{}]},S);assert.equal(D.isEchoFinale(q),false);assert.equal(D.setupFor(q,tones,S).echo,undefined);}
 assert.deepEqual(D.setupFor(p3,tones,S),{echo:true,tones:own});
 assert.equal(D.setupFor(p3,{...tones,owned:()=>[]},S),null,'no tones earned: the duel starts directly');
 const eng=fakeEngine(),b=battleStub({resonanceFinale:{id:'finale:B-03',nodes:[],elapsed:0}}),game={battle:b};D.holdBattle(b);
 await D.runBattleDuel(game,b,{getEngine:async()=>eng,host:()=>null,State:{S,save(){}},loadout:()=>['tide'],setup:(p,x)=>D.setupFor(p,tones,x)});
 const o=eng.calls[0];assert.deepEqual(o.loadout,own,'every owned tone, not the 2-slot loadout');assert.equal(o.once,true);assert.equal(o.toneCap,6);assert.equal(o.setup.echo,true);
 const e2=fakeEngine(),b2=battleStub({resonanceFinale:{id:'finale:B-01',nodes:[],elapsed:0}}),g2={battle:b2};D.holdBattle(b2);
 await D.runBattleDuel(g2,b2,{getEngine:async()=>e2,host:()=>null,State:{S,save(){}},loadout:()=>['tide'],setup:(p,x)=>D.setupFor(p,tones,x)});
 assert.deepEqual(e2.calls[0].loadout,['tide']);assert.equal(e2.calls[0].once,undefined);assert.equal(e2.calls[0].toneCap,undefined);
});
await check('Guardian twists: each guardian (and its trial) carries its own twist to every verse; the cloud story boss and B-01/B-03 have none.',async()=>{
 const RB=await import(new URL('../game/js/duel/ring-back.mjs',import.meta.url).href);
 assert.deepEqual(Object.entries(D.GUARDIAN_TWISTS).filter(([,t])=>!RB.TWIST_IDS.includes(t)),[],'every twist exists in the engine');
 assert.equal(D.GUARDIAN_TWISTS.harbor,undefined,'Windchime stays a plain call and answer');
 assert.deepEqual(['tidecave','forest','forge','sky','library','starfall'].map(k=>D.GUARDIAN_TWISTS[k]),['mimic','swap','shadow','wind','mirror','gap'],'each later region brings its own story rule');
 const S=VET();
 const g=id=>D.planDuel({libraryEncounter:{region:'sky',bossId:id},regionalCombat:{region:'sky'},enemies:[{combatName:['x','x']}]},S);
 assert.equal(g('sky').twist,'wind');assert.equal(g('library').twist,'mirror');assert.equal(g('tidecave').twist,'mimic');assert.equal(g('harbor').twist,undefined);
 assert.equal(D.planDuel({forgeState:{},_analyticsRegion:'forge',enemies:[{}]},S).twist,'shadow');
 assert.equal(D.planDuel({storyBoss:true,enemies:[{}]},S).twist,undefined,'the cloud story boss keeps plain phrases');
 const eng=fakeEngine(),b=battleStub({libraryEncounter:{region:'library',bossId:'library',cleared:false},regionalCombat:{region:'library'},enemies:[{hp:9,maxhp:9,alive:true,combatName:['镜中幻灵','Mirror Wraith']}]}),game={battle:b};
 D.holdBattle(b);await D.runBattleDuel(game,b,{getEngine:async()=>eng,host:()=>null,State:{S,save(){}}});
 assert.equal(eng.calls[0].twist,'mirror');eng.calls[0].onEnd({win:true,bells:2,stats:{}});
 assert.equal(eng.calls.length,2,'verse 2 starts');assert.equal(eng.calls[1].twist,'mirror','every verse keeps the twist');
 const t=D.planDuel({libraryEncounter:{region:'forest',bossId:'forest',trial:{id:'swift'}},regionalCombat:{region:'forest'},enemies:[{}]},S);assert.equal(t.twist,'swap','a Guardian Trial keeps its guardian\'s rule');
});
await check('Region rules beyond the guardians: wild fights sing their region\'s rule at a light dose; B-02 (the false echoes) is Mimic; the opening, Windchime and the yard stay plain.',async()=>{
 const RB=await import(new URL('../game/js/duel/ring-back.mjs',import.meta.url).href);
 const S=VET();const wildIn=r=>D.planDuel({wild:{name:'a'},_analyticsRegion:r,enemies:[{}]},S);
 assert.deepEqual(['forest','forge','sky','library','starfall'].map(r=>[wildIn(r).twist,wildIn(r).light]),[['swap',true],['shadow',true],['wind',true],['mirror',true],['gap',true]],'each wild fight brings its guardian\'s rule, light');
 for(const r of['forest','forge','sky','library','starfall'])assert.equal(D.REGION_TWISTS[r],D.GUARDIAN_TWISTS[r],'same rule as the region\'s guardian: '+r);
 for(const r of['harbor','yard','creek','unknown','toString','__proto__']){const p=wildIn(r);assert.equal(p.twist,undefined,r+' stays plain');assert.equal(p.light,undefined);}
 assert.equal(wildIn('forest').key,'wild:forest:1','the save key is unchanged');
 assert.equal(D.planDuel({libraryEncounter:{region:'forest',bossId:'forest'},regionalCombat:{region:'forest'},enemies:[{}]},S).light,undefined,'the guardian sings its rule at full dose');
 const fin=id=>D.planDuel({resonanceFinale:{id},enemies:[{}]},S);
 assert.equal(fin('finale:B-02').twist,'mimic');assert.equal(fin('finale:B-02').light,undefined);assert.equal(fin('finale:B-01').twist,undefined);assert.equal(fin('finale:B-03').twist,undefined);
 assert.deepEqual(Object.values(D.FINALE_TWISTS).filter(t=>!RB.TWIST_IDS.includes(t)),[]);
 // old saves: B-02 without any story choice still plans the same foe, now with the rule
 assert.deepEqual(fin('finale:B-02').foe,{name:['虚假的回声','The false echoes'],hp:420});assert.equal(fin('finale:B-02').edges,undefined);
 // the engine gets them: a wild Rootsleep fight starts light; B-02 starts with Mimic at full dose
 let eng=fakeEngine(),b=battleStub({wild:{name:'a'},_analyticsRegion:'forest',enemies:[{hp:9,maxhp:9,alive:true,combatName:['x','x']}]});
 D.holdBattle(b);await D.runBattleDuel({battle:b},b,{getEngine:async()=>eng,host:()=>null,State:{S,save(){}}});
 assert.equal(eng.calls[0].twist,'swap');assert.equal(eng.calls[0].light,true);
 eng=fakeEngine();b=battleStub({resonanceFinale:{id:'finale:B-02'},enemies:[{hp:9,maxhp:9,alive:true,combatName:['x','x']}]});
 D.holdBattle(b);await D.runBattleDuel({battle:b},b,{getEngine:async()=>eng,host:()=>null,State:{S,save(){}}});
 assert.equal(eng.calls[0].twist,'mimic');assert.equal(eng.calls[0].light,undefined);
 eng=fakeEngine();b=battleStub({wild:{name:'a'},_analyticsRegion:'harbor',enemies:[{hp:9,maxhp:9,alive:true,combatName:['x','x']}]});
 D.holdBattle(b);await D.runBattleDuel({battle:b},b,{getEngine:async()=>eng,host:()=>null,State:{S,save(){}}});
 assert.equal(eng.calls[0].twist,undefined,'a Windchime wild fight stays plain');
});
await check('Skip to the story: story and guardian duels offer it after two losses in a row; a skip clears the fight for the story with no record and no bells; never in trials or wild fights.',async()=>{
 assert.deepEqual([...D.STORY_SKIP],['跳过，继续剧情','Skip to the story']);assert.equal(D.SKIP_AFTER,2);
 const S=VET();const run=async extra=>{const e=fakeEngine(),b=battleStub(extra);D.holdBattle(b);const plan=await D.runBattleDuel({battle:b},b,{getEngine:async()=>e,host:()=>null,State:{S,save(){}}});return {e,b,plan};};
 const G=()=>({libraryEncounter:{region:'harbor',bossId:'harbor',cleared:false},regionalCombat:{region:'harbor'},enemies:[{hp:9,maxhp:9,alive:true}]});
 // a guardian: offered with skipAfter 2 on every verse
 let {e,b,plan}=await run(G());assert.deepEqual(e.calls[0].skip,[...D.STORY_SKIP]);assert.equal(e.calls[0].skipAfter,2);
 e.calls[0].onEnd({win:true,bells:3,stats:{perfect:5},chordAt:[1],elapsed:9});assert.equal(e.calls[1].skipAfter,2,'verse 2 too');
 e.calls[1].onEnd({win:false,mercy:0,bells:0,stats:{miss:9}});assert.equal(D.mercyFor(S,'guardian:harbor#1'),1,'a loss counts like mercy');
 ({e,b,plan}=await run(G()));assert.equal(plan.resumedAt,1);assert.equal(e.calls[0].mercy,1,'the next try knows one loss is behind it');
 const before=JSON.stringify(S.vipDuels.bells);
 e.calls[0].onEnd({win:false,skipped:true,mercy:1,bells:2,stats:{miss:9}});
 assert.equal(b.done,true);assert.equal(b.result,'win','the story moves on as a cleared fight');assert.equal(b.libraryEncounter.cleared,true);
 assert.deepEqual(b.__duelResult,{win:true,bells:0,tier:plan.tier,key:'guardian:harbor',skipped:true});
 assert.equal(JSON.stringify(S.vipDuels.bells),before,'no duel bells');assert.equal(S.vipDuels.won?.harbor|0,0,'no duel record');
 assert.deepEqual(b.regionalCombat.echo,{eligible:0,hits:0,chords:0,skipped:true},'the regional rating sees a skip');
 assert.equal(D.mercyFor(S,'guardian:harbor#1'),0);assert.equal(D.verseResume(S,'guardian:harbor',[1,2,3]),null,'nothing to resume after a skip');
 // the finale: offered; a skip completes the scene's fight
 ({e,b}=await run({resonanceFinale:{id:'finale:B-02',echoGroups:2},enemies:[{hp:9,maxhp:9,alive:true}]}));assert.equal(e.calls[0].skipAfter,2);
 e.calls[0].onEnd({win:false,skipped:true,bells:0,stats:{}});assert.equal(b.result,'win');assert.equal(b.resonanceFinale.done,true);
 // the cloud story boss and the forge guardian: offered
 assert.equal((await run({storyBoss:true,enemies:[{hp:9,maxhp:9,alive:true}]})).e.calls[0].skipAfter,2);
 // a Guardian Trial and a wild fight: never; a stray skipped result there is just a loss
 for(const extra of[{libraryEncounter:{region:'forest',bossId:'forest',trial:{id:'swift'}},regionalCombat:{region:'forest'},enemies:[{hp:9,maxhp:9,alive:true}]},{wild:{name:'a'},_analyticsRegion:'forest',enemies:[{hp:9,maxhp:9,alive:true}]}]){
  const r=await run(extra);assert.equal(r.e.calls[0].skip,undefined);assert.equal(r.e.calls[0].skipAfter,undefined);
  r.e.calls[0].onEnd({win:false,skipped:true,bells:0,stats:{}});assert.equal(r.b.result,'flee','not a clear');assert.equal(r.b.__duelResult.win,false);assert.equal(r.b.__duelResult.skipped,undefined);}
 assert.equal(D.canSkip({kind:'opening'}),false,'the opening keeps its own skip');
});
await check('A skipped guardian rates 0 bells in the real regional-combat bellRating and writes no guardian or trial best; normal wins (and Classic, which never marks a skip) rate as before.',async()=>{
 const src=fs.readFileSync(fileURLToPath(new URL('../game/js/resonance/regional-combat.mjs',import.meta.url)),'utf8');
 const body=src.slice(src.indexOf(' function bellRating('),src.indexOf(' const bellSvg'));assert.ok(body.length>100,'bellRating found');
 const calls={g:0,t:0};const rate=new Function('recordGuardian','recordTrial',body+'return bellRating;')(()=>{calls.g++;return 0;},()=>{calls.t++;return {before:0};});
 const team=(ko=false)=>[{alive:true},{alive:!ko}];
 // the real duel path marks the skip
 const S=VET();const e=fakeEngine(),b=battleStub({libraryEncounter:{region:'forest',bossId:'forest',cleared:false},regionalCombat:{region:'forest'},enemies:[{hp:9,maxhp:9,alive:true}]});
 D.holdBattle(b);await D.runBattleDuel({battle:b},b,{getEngine:async()=>e,host:()=>null,State:{S,save(){}}});
 e.calls[0].onEnd({win:false,skipped:true,mercy:1,bells:3,stats:{perfect:9}});
 const v=rate(b,'forest',undefined);assert.equal(v.count,0,'0 bells');assert.equal(v.skipped,true);assert.equal(v.record,false);assert.deepEqual(calls,{g:0,t:0},'no best written');
 assert.equal(rate(b,'forest',{id:'swift'}).count,0);assert.deepEqual(calls,{g:0,t:0},'not even a trial best');
 // unchanged: a won duel feeds its echoes and rates as before
 const w=battleStub({libraryEncounter:{region:'forest',bossId:'forest',cleared:false},regionalCombat:{region:'forest'},enemies:[{hp:9,maxhp:9,alive:true}]});const e2=fakeEngine();
 D.holdBattle(w);await D.runBattleDuel({battle:w},w,{getEngine:async()=>e2,host:()=>null,State:{S,save(){}}});
 for(let i=0;i<3;i++)e2.calls[i].onEnd({win:true,bells:3,stats:{perfect:9,good:0,miss:1,chords:2},chordAt:[1],elapsed:9});
 assert.equal(rate(w,'forest',undefined).count,3);assert.equal(calls.g,1,'a normal win records the best');
 // Classic: the arena's own echo block, never marked
 assert.equal(rate({regionalCombat:{echo:{eligible:10,hits:9,chords:1}},team:team()},'forest').count,3);
 assert.equal(rate({regionalCombat:{echo:{eligible:10,hits:6}},team:team(true)},'forest').count,2);
 assert.equal(rate({regionalCombat:{echo:{eligible:10,hits:2}},team:team(true)},'forest').count,1);
 assert.equal(rate({regionalCombat:{},team:team()},'forest').count,2);assert.equal(calls.g,5);
 assert.ok(src.includes('if(f.bossId==="tidecave"&&!f.trial&&!f.bells.skipped){if(grantMemory("first-bell"))'),'a skipped Tidecave earns no first-bell memory or bonus chimes');
});
await check('B-01 "This time, I choose": B-03 keeps chords +20% and Luna joins only for the last phrase; "stop" keeps the full duet.',()=>{
 const S={resonance:{choices:{'finale:B-01':'challenge'}}};const p=D.planDuel({resonanceFinale:{id:'finale:B-03'},enemies:[{}]},S);
 const ed=p.edges.find(x=>x.id==='b01-challenge');assert.deepEqual(ed.fx,{chordMul:1.2,duetEnd:2});assert.equal(p.foe.hp,480);
 assert.match(ed.text[1],/chords \+20%; Luna joins for the final phrase$/);assert.match(ed.text[0],/到最后一句暮铃才加入$/);
 const q=D.planDuel({resonanceFinale:{id:'finale:B-03'},enemies:[{}]},{resonance:{choices:{'finale:B-01':'stop'}}});assert.deepEqual(q.edges.find(x=>x.id==='b01-stop').fx,{duet:2});
});
await check('Wiring: index.html loads the module after the game scripts; no static engine import; no drawn art.',()=>{
 const html=fs.readFileSync(fileURLToPath(new URL('../game/index.html',import.meta.url)),'utf8');
 const i=html.indexOf('js/duel/duel-integration.mjs?v=vip-letters-1')/* story build: cache tag bump */,j=html.indexOf('js/resonance/integration-entry.mjs');
 assert.ok(i>0&&j>0&&i>j,'module tag after integration-entry');
 const src=fs.readFileSync(fileURLToPath(new URL('../game/js/duel/duel-integration.mjs',import.meta.url)),'utf8');
 assert.doesNotMatch(src,/^import\s/m,'the engine is never statically imported');
 assert.doesNotMatch(src,/<svg|gradient\(|box-shadow|text-shadow|[;{]filter:|getContext\(/i,'no drawn art');
 assert.match(src,/min-height:44px/,'the title toggle is a 44px target');
 // The phone title block is pointer-events:none (rpg-portrait.css); the pills must take taps back.
 assert.match(src,/#sb-title-pills\{[^}]*pointer-events:auto/,'title pills are tappable inside the phone title block');
 assert.match(src,/#sb-title-lang\{[^}]*min-height:44px/,'the title language button is a 44px target');
 assert.match(src,/l\.includes\("#sb-title-"\)/,'classic mode keeps the pill styles');
 assert.match(src,/MorrowwishI18n;if\(!i18n\?\.set\)return;i18n\.set\(/,'the language button uses the game switch');
});

await check('Guardian goal: mergeVerses keeps the 3rd bell only with an echo x2 in some verse; no goal is unchanged.',()=>{
 const v=(b,e)=>({win:true,bells:b,rawBells:b,stats:{perfect:5,echoes:e},chordAt:[],elapsed:1});
 assert.equal(D.mergeVerses([v(3,0),v(3,0)],D.GUARDIAN_GOAL).bells,2);
 assert.equal(D.mergeVerses([v(3,1),v(3,0)],D.GUARDIAN_GOAL).bells,3);
 assert.equal(D.mergeVerses([v(3,0),v(3,0)]).bells,3);assert.equal(D.mergeVerses([v(2,1),v(3,1)],D.GUARDIAN_GOAL).bells,2);
 assert.equal(D.hasGoal({kind:'guardian'}),true);assert.equal(D.hasGoal({kind:'wild'}),false);assert.equal(D.hasGoal({kind:'finale'}),false);
});

if(failed.length){console.error('VIP Starbell Ring Back integration: '+failed.length+' failed\n - '+failed.join('\n - '));process.exit(1);}
console.log('VIP Starbell Ring Back integration tests passed ('+passed+'): classic switch, tiers, save record, battle hold and win/loss/guardian resolve on a fake engine, safe fallbacks.');
