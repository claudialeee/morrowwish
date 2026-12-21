// VIP Starbell Ring Back: earlier story choices shape the finale duels ("ally edges").
// Engine side (ring-back.mjs duelEdge / createDuel / press / tick) and integration side (duel-integration.mjs
// STORY_EDGES / storyChoices / edgesFor / planDuel / runBattleDuel), no DOM.
import assert from 'node:assert/strict';

const R=await import(new URL('../game/js/duel/ring-back.mjs',import.meta.url).href);
const D=await import(new URL('../game/js/duel/duel-integration.mjs',import.meta.url).href);
const {campaign}=await import(new URL('../game/js/resonance/campaign.mjs',import.meta.url).href);
const failed=[];let passed=0;
async function check(name,fn){try{await fn();passed++;}catch(e){failed.push(name+': '+e.message.split('\n')[0]+(process.env.DEBUG?e.stack:''));}}
const cjk=/[\u3400-\u9fff]/;
const edge=(id,fx,extra={})=>({id,label:['标签','Label'],text:['说明','Text'],fx,...extra});
// Step a duel to the response of the first phrase and return it.
function toResponse(s){let t=0;while(!s.phrase||s.phrase.called<s.phrase.n||t<s.phrase.respT0){R.tick(s,t);t+=4;if(t>60000)throw Error('no response');}return s.phrase;}
// Bot: answers every real note on time, presses every trick if hitTricks; skip(ph,i) leaves a note unanswered.
function run({tier=3,seed=5,edges=null,hitTricks=false,skip=()=>false,foeHp=99999,maxMs=60000}={}){
 const s=R.createDuel({tier,seed,foeHp,now:0,edges});const log=[];const done=new Set();
 for(let t=0;!s.over&&t<maxMs;t+=8){
  log.push(...R.tick(s,t));const p=s.phrase;
  if(p&&p.called===p.n)for(let i=0;i<p.n;i++){const k=p.index+':'+i,x=p.notes[i];if(done.has(k))continue;
   if(x.kind!=='note'&&!hitTricks){done.add(k);continue;}if(x.kind==='note'&&skip(p.index,i)){done.add(k);continue;}
   if(t>=R.beatTime(p,i)){done.add(k);log.push(...R.press(s,x.rail,t));}}
 }
 return {s,log,res:R.resultOf(s)};
}

// ---------------------------------------------------------------- engine
await check('No edges (old saves, every non-finale duel): the duel is exactly what it was.',()=>{
 assert.equal(R.duelEdge(),R.NO_EDGE);assert.equal(R.duelEdge([]),R.NO_EDGE);assert.equal(R.duelEdge([{id:'x'}]),R.NO_EDGE,'an edge without label/fx is dropped');
 const a=run({seed:9,maxMs:40000}),b=run({seed:9,maxMs:40000,edges:[]});
 assert.deepEqual(a.res,b.res);assert.equal(a.s.catMax,R.CAT_HP);assert.equal(a.res.edges,undefined);
 assert.ok(!a.log.some(e=>e.type==='edge'));
});
await check('Edge values are clamped one by one and in sum: small boons only.',()=>{
 const e=R.duelEdge([edge('a',{window:9,pace:.1,forgive:9,catHp:99,chordHeal:99,crackShield:9,chordMul:9,showKeys:9}),edge('b',{window:1.2,forgive:2,catHp:20})]);
 assert.deepEqual({...e},{window:1.25,pace:.9,forgive:2,showKeys:3,duet:0,duetEnd:0,chordMul:1.5,catHp:20,chordHeal:5,crackShield:2});
 assert.equal(R.duelEdge([edge('d',{duet:9})]).duet,2,'duet is clamped too');
 const n=R.duelEdge([edge('a',{window:.5,pace:'x',forgive:-3,chordMul:.2})]);assert.equal(n.window,1);assert.equal(n.pace,1);assert.equal(n.forgive,0);assert.equal(n.chordMul,1);
 assert.equal(R.edgeList([edge('a',{}),edge('a',{catHp:5})]).length,1,'one edge per id');
});
await check('window: a press 160 ms off the beat is a miss without the edge and Good with x1.15 timing.',()=>{
 for(const [edges,want] of [[null,'miss'],[[edge('w',{window:1.15})],'good']]){
  const s=R.createDuel({tier:3,seed:2,now:0,foeHp:9999,edges});const p=toResponse(s);const i=p.notes.findIndex(x=>x.kind==='note');
  const ev=R.press(s,p.notes[i].rail,R.beatTime(p,i)+160).find(e=>e.type==='judge');assert.equal(ev?.result,want,JSON.stringify(edges));}
});
await check('pace: .94 makes every beat longer; 1.05 makes it shorter.',()=>{
 const base=R.beatMs(R.createDuel({tier:3}),0);
 assert.ok(Math.abs(R.beatMs(R.createDuel({tier:3,edges:[edge('p',{pace:.94})]}),0)-base/.94)<1e-6);
 assert.ok(R.beatMs(R.createDuel({tier:3,edges:[edge('p',{pace:1.05})]}),0)<base);
});
await check('forgive 1: the first miss does no harm and names the edge; the next miss hurts as usual.',()=>{
 const {s,log}=run({tier:1,edges:[edge('wren',{forgive:1})],skip:()=>true,maxMs:20000});
 const j=log.filter(e=>e.type==='judge');assert.equal(j[0].result,'forgiven');assert.equal(j[0].by,'wren');
 assert.ok(log.some(e=>e.type==='edge'&&e.id==='wren'&&e.effect==='forgive'));
 assert.equal(j.filter(e=>e.result==='forgiven').length,1);assert.equal(j[1].result,'miss');assert.ok(s.catHp<s.catMax);
});
await check('catHp: +15 raises both max and start HP; HP % and bells use the new max.',()=>{
 const s=R.createDuel({tier:3,edges:[edge('can',{catHp:15})]});assert.equal(s.catMax,115);assert.equal(s.catHp,115);assert.equal(s.stats.hpLeftPct,100);
});
await check('chordMul and chordHeal: a clean phrase lands 15 x1.2 = 18 and heals a hurt cat by 3, never over max.',()=>{
 const {log}=run({tier:1,edges:[edge('mine',{chordMul:1.2}),edge('laugh',{chordHeal:3},{cue:['笑 +{v}','Laugh +{v}']})],maxMs:30000});
 const chords=log.filter(e=>e.type==='chord');assert.ok(chords.length>=1);assert.ok(chords.every(e=>e.dmg===18));
 assert.ok(log.some(e=>e.type==='edge'&&e.id==='mine'&&e.effect==='chordMul'));
 assert.ok(!log.some(e=>e.type==='edge'&&e.effect==='chordHeal'),'a full cat gains nothing, so no heal cue');
 const s=R.createDuel({tier:1,seed:4,now:0,foeHp:9999,edges:[edge('laugh',{chordHeal:3})]});s.catHp=90;
 let t=0,heal=null;const done=new Set();
 while(!heal&&t<30000){for(const e of R.tick(s,t))if(e.type==='edge')heal=e;const p=s.phrase;
  if(p&&p.called===p.n)for(let i=0;i<p.n;i++){const k=p.index+':'+i;if(!done.has(k)&&t>=R.beatTime(p,i)){done.add(k);for(const e of R.press(s,p.notes[i].rail,t))if(e.type==='edge')heal=e;}}t+=8;}
 assert.deepEqual([heal?.id,heal?.effect,heal?.value],['laugh','chordHeal',3]);assert.equal(s.catHp,93);
});
await check('crackShield 2: the first two cracked notes you ring do no harm; the third hurts.',()=>{
 const {log}=run({tier:3,seed:11,hitTricks:true,edges:[edge('halves',{crackShield:2})],maxMs:120000});
 const cracks=log.filter(e=>e.type==='crackHit');assert.ok(cracks.length>=3,'cracks rung '+cracks.length);
 assert.deepEqual(cracks.slice(0,3).map(e=>e.hurt),[0,0,R.DMG.crack]);assert.equal(cracks[0].shielded,'halves');
 assert.equal(log.filter(e=>e.type==='edge'&&e.effect==='crackShield').length,2);
});
await check('showKeys 2: at tier 3 the first two phrases keep their keys while you answer, the third hides them.',()=>{
 const {log}=run({tier:3,seed:3,edges:[edge('luna',{showKeys:2})],maxMs:40000});
 const ins=log.filter(e=>e.type==='countin');assert.ok(ins.length>=3);assert.deepEqual(ins.slice(0,3).map(e=>!!e.keys),[true,true,false]);
 assert.equal(log.filter(e=>e.type==='edge'&&e.effect==='showKeys').length,1,'one cue, not one per phrase');
 const plain=R.createDuel({tier:3});assert.equal(R.keysShown(plain,0),false);assert.equal(R.keysShown(R.createDuel({tier:1}),0),true,'tiers 0-1 always show them');
});
await check('Result and cue text: the result lists the edge ids; cues name the edge in zh and en.',()=>{
 const edges=[edge('wren',{forgive:1},{label:['翎羽的稳风',"Wren's steady wind"],cue:['翎羽稳住了','Wren steadies it']}),edge('laugh',{chordHeal:3},{label:['笑声','Laugh'],cue:['暮铃笑了 +{v}','Luna laughs +{v}']})];
 assert.deepEqual(R.resultOf(R.createDuel({edges})).edges,['wren','laugh']);
 const evs=[{type:'edge',id:'wren',effect:'forgive'},{type:'edge',id:'laugh',effect:'chordHeal',value:3},{type:'tone',tone:'gale'}];
 assert.equal(R.cueLine(evs,true,edges),'翎羽稳住了 · 暮铃笑了 +3 · 风音：这次失误不算');
 assert.equal(R.cueLine(evs,false,edges),"Wren steadies it · Luna laughs +3 · Gale: miss forgiven");
 assert.equal(R.cueLine([{type:'edge',id:'nope'}],false,edges),'','an unknown edge says nothing');
 assert.equal(R.edgeCue({type:'edge',id:'x'},[edge('x',{catHp:5},{label:['名','Name']})],false),'Name','no cue: the label');
 assert.deepEqual(R.edgeLines(edges,true),['说明','说明']);assert.equal(R.cueLine([{type:'tone',tone:'tide',value:3}],false),'Tide +3','old two-argument calls still work');
});

// ---------------------------------------------------------------- story -> duel
const scene=id=>campaign.scenes.find(x=>x.id===id);
// The story scene each duel is fought in: the finale's own scene, or the guardian's battle scene.
const FIGHT={'guardian:sky':'sky:S-03','guardian:starfall':'starfall:F-04','finale:B-01':'finale:B-01','finale:B-02':'finale:B-02','finale:B-03':'finale:B-03'};
const order=id=>campaign.scenes.findIndex(x=>x.id===id);
await check('Every edge points at a real story choice made before that fight, and every option of those choices gives an edge.',()=>{
 assert.deepEqual(Object.keys(D.STORY_EDGES).sort(),Object.keys(FIGHT).sort());
 for(const [key,list] of Object.entries(D.STORY_EDGES)){
  assert.ok(D.FINALE_FOES[key]||key.startsWith('guardian:'),key+' is a duel key');
  for(const x of list){const sc=scene(x.from);assert.ok(sc,x.from);assert.ok(sc.choices.some(c=>c.id===x.pick),x.from+' has '+x.pick);
   assert.ok(order(x.from)>=0&&order(x.from)<=order(FIGHT[key]),x.from+' comes before '+FIGHT[key]);}
  if(key!=='finale:B-03')for(const x of list)assert.ok(order(x.from)<order(FIGHT[key])||x.from===FIGHT[key],x.from);
  for(const from of new Set(list.map(x=>x.from)))for(const c of scene(from).choices)assert.ok(list.some(x=>x.from===from&&x.pick===c.id),from+' '+c.id+' gives an edge');
 }
 for(const list of Object.values(D.STORY_EDGES)){const ids=list.map(x=>x.edge.id);assert.equal(new Set(ids).size,ids.length,'edge ids are unique within a duel');}
 const byId=new Map();for(const x of Object.values(D.STORY_EDGES).flat()){if(byId.has(x.edge.id))assert.equal(byId.get(x.edge.id),x,'a shared id is the same edge (Finn/Wren: sky guardian and B-02)');byId.set(x.edge.id,x);}
});
await check('Edge text is natural zh/en, names the ally and fits: chips <= 7 zh / 20 en, card lines <= 40 zh / 90 en.',()=>{
 for(const {edge:e} of Object.values(D.STORY_EDGES).flat()){
  for(const p of [e.label,e.text,...(e.cue?[e.cue]:[])]){assert.ok(cjk.test(p[0]),e.id+' zh: '+p[0]);assert.ok(!cjk.test(p[1]),e.id+' en: '+p[1]);}
  assert.ok([...e.label[0]].length<=7&&e.label[1].length<=20,e.id+' chip fits');
  assert.ok([...e.text[0]].length<=40&&e.text[1].length<=90,e.id+' card line fits');
  assert.ok(e.text[0].startsWith(e.label[0])&&e.text[1].startsWith(e.label[1]),e.id+' card line starts with the chip name');
  assert.ok(/暮铃|远帆|翎羽/.test(e.text[0]+e.label[0])||['b01-challenge','b01-challenge-shield','m04-distance'].includes(e.id),'zh names the ally: '+e.id);
  assert.ok(/你/.test(e.text[0])&&/\byou\b|\bI choose\b/i.test(e.text[1]),e.id+' says what you chose');
  assert.deepEqual({...R.duelEdge([e])},{...R.duelEdge([{...e,fx:{...e.fx}}])});
  for(const [k,v] of Object.entries(e.fx))assert.ok(k in R.NO_EDGE&&typeof v===typeof R.NO_EDGE[k],e.id+' fx '+k);
 }
 const finn=D.STORY_EDGES['finale:B-02'].find(x=>x.pick==='lead').edge;
 assert.equal(finn.text[0],'远帆的风路：你让他自己挑风 · 判定稍宽');assert.equal(finn.text[1],"Finn's wind route — you let him pick: wider timing");
});
await check('storyChoices: the live story runtime for this save, else the saved story state; never another save; junk is no choice.',()=>{
 const S={resonance:{choices:{'sky:S-02':'lead','x':5}}};
 assert.deepEqual(D.storyChoices(S,{}),{'sky:S-02':'lead'});
 const live={State:{S},CatBondResonance:{snapshot:()=>({choices:{'sky:S-02':'train','finale:B-01':'stop'}})}};
 assert.deepEqual(D.storyChoices(S,live),{'sky:S-02':'train','finale:B-01':'stop'},'the runtime snapshot (old-save fixes applied) wins');
 assert.deepEqual(D.storyChoices(S,{...live,State:{S:{}}}),{'sky:S-02':'lead'},'a runtime on another save is not read');
 assert.deepEqual(D.storyChoices(S,{State:{S},CatBondResonance:{snapshot(){throw Error('x');}}}),{'sky:S-02':'lead'});
 for(const bad of [null,{},{resonance:null},{resonance:{choices:[1]}},{resonance:{choices:'x'}}])assert.deepEqual(D.storyChoices(bad,{}),{});
});
await check('Browser path: the story runtime snapshot of an old save (S-02 done before the flight choice existed) reads as Wren, like the story and classic mode do.',async()=>{
 const {makeEngine}=await import(new URL('../game/js/resonance/engine.mjs',import.meta.url).href);
 const st=makeEngine(campaign).snapshot(),i=campaign.scenes.findIndex(x=>x.id==='sky:S-02');
 st.completed=campaign.scenes.slice(0,i+1).map(x=>x.id);st.scene=campaign.scenes[i+1].id;st.choices={};delete st.fullCampaignPresentationVersion;
 const S={resonance:st},win={State:{S},CatBondResonance:{snapshot:()=>makeEngine(campaign,S.resonance).snapshot()}};
 assert.equal(D.storyChoices(S,{})['sky:S-02'],undefined,'the raw save has no choice');
 assert.equal(D.storyChoices(S,win)['sky:S-02'],'train','the runtime fills the old-save default');
 assert.deepEqual(D.edgesFor('guardian:sky',D.storyChoices(S,win)).map(e=>e.id),['s02-train']);
 const fresh={resonance:makeEngine(campaign).snapshot()};
 assert.deepEqual(D.edgesFor('finale:B-02',D.storyChoices(fresh,{State:{S:fresh},CatBondResonance:{snapshot:()=>makeEngine(campaign,fresh.resonance).snapshot()}})),[],'no choice made yet: nothing');
});
await check('edgesFor: each finale duel reads its own earlier choices; missing choices (old saves) give nothing.',()=>{
 const c={'library:M-04':'understand','sky:S-02':'lead','sky:S-04':'search','finale:B-01':'challenge'};
 assert.deepEqual(D.edgesFor('finale:B-01',c).map(e=>e.id),['b01-challenge-shield','m04-understand']);
 assert.deepEqual(D.edgesFor('finale:B-02',c).map(e=>e.id),['s02-lead','s04-search']);
 assert.deepEqual(D.edgesFor('finale:B-03',c).map(e=>e.id),['b01-challenge']);
 assert.deepEqual(D.edgesFor('finale:B-02',{'sky:S-02':'train','sky:S-04':'company'}).map(e=>e.id),['s02-train','s04-company']);
 assert.deepEqual(D.edgesFor('finale:B-03',{'finale:B-01':'stop'})[0].fx,{duet:2});
 for(const key of Object.keys(D.FINALE_FOES)){assert.deepEqual(D.edgesFor(key,{}),[]);assert.deepEqual(D.edgesFor(key,null),[]);assert.deepEqual(D.edgesFor(key,{'sky:S-02':'nope'}),[]);}
 assert.deepEqual(D.edgesFor('guardian:sky',c).map(e=>e.id),['s02-lead']);assert.deepEqual(D.edgesFor('guardian:forest',c),[]);
 const a=D.edgesFor('finale:B-03',c);a[0].fx.chordMul=9;a[0].label[0]='x';assert.equal(D.STORY_EDGES['finale:B-03'][1].edge.fx.chordMul,1.2,'copies, not the table');
});
await check('B-01 changes the finale fight (appeal §6.1): stop = weaker shield and a duet in B-03; challenge = full shield, no duet; no choice = as before.',()=>{
 const fin=(id,c)=>D.planDuel({resonanceFinale:{id},enemies:[{}]},{resonance:{choices:c}});
 const stop={'finale:B-01':'stop'},ch={'finale:B-01':'challenge'};
 assert.deepEqual([fin('finale:B-01',stop).foe.hp,fin('finale:B-01',ch).foe.hp,fin('finale:B-01',{}).foe.hp],[280,400,400],'B-01 shield HP');
 assert.deepEqual([fin('finale:B-03',stop).foe.hp,fin('finale:B-03',ch).foe.hp,fin('finale:B-03',{}).foe.hp],[420,480,480],'B-03 Devourer HP');
 assert.equal(fin('finale:B-03',stop).edges[0].fx.duet,2);assert.equal(fin('finale:B-03',ch).edges.some(e=>e.fx.duet),false);assert.equal(fin('finale:B-03',{}).edges,undefined);
 assert.deepEqual(fin('finale:B-01',stop).edges.map(e=>e.id),['b01-stop-shield']);assert.deepEqual(fin('finale:B-01',ch).edges.map(e=>e.id),['b01-challenge-shield']);
 const duet=D.STORY_EDGES['finale:B-03'].find(x=>x.pick==='stop').edge;assert.equal(duet.text[0],'二重唱：你先让暮铃停下听你说 · 她的铃先答每句开头，噬忆兽更弱');
 assert.equal(D.edgeHp(400,[{hpMul:.1}]),200,'never below half');assert.equal(D.edgeHp(480,[]),480);
 // The duet the engine runs from that plan: Luna rings the start of each phrase.
 const d=R.createDuel({tier:3,seed:2,now:0,foeHp:fin('finale:B-03',stop).foe.hp,edges:fin('finale:B-03',stop).edges});let t=0,duets=0;
 while(t<20000){for(const e of R.tick(d,t))if(e.type==='duet')duets++;t+=10;}assert.ok(duets>=1);assert.equal(d.foeMax,420);
});
await check('Guardians: the sky and starfall guardians read the choice made just before them; a No Ally trial drops it.',async()=>{
 const S={resonance:{choices:{'sky:S-02':'lead','library:M-03':'space'}}};
 const g=(id,trial)=>D.planDuel({libraryEncounter:{region:id,bossId:id,...(trial?{trial}:{})},regionalCombat:{region:id},enemies:[{}]},S);
 assert.deepEqual(g('sky').edges.map(e=>e.id),['s02-lead']);assert.deepEqual(g('starfall').edges.map(e=>e.id),['m03-space']);
 assert.equal(g('harbor').edges,undefined,'no choice before the harbor guardian: nothing');assert.equal(g('library').edges,undefined);
 assert.equal(D.planDuel({libraryEncounter:{region:'sky',bossId:'sky'},regionalCombat:{region:'sky'},enemies:[{}]},{}).edges,undefined,'old save: nothing');
 globalThis.StarbellVipTrials={duelRule:m=>m==='no-ally'?{noMercy:true,label:['无援','No Ally']}:m==='swift'?{pace:1.2}:null};
 try{assert.equal(g('sky','no-ally').edges,undefined,'No Ally: nobody helps');assert.deepEqual(g('sky','swift').edges.map(e=>e.id),['s02-lead'],'other trials keep the ally');}
 finally{delete globalThis.StarbellVipTrials;}
});
await check('planDuel and runBattleDuel: finale duels carry the edges to the engine; other fights and old saves do not.',async()=>{
 const S={resonance:{choices:{'sky:S-02':'train','sky:S-04':'joke','finale:B-01':'stop','library:M-04':'anger'}}};
 const p2=D.planDuel({resonanceFinale:{id:'finale:B-02'},enemies:[{}]},S);assert.deepEqual(p2.edges.map(e=>e.id),['s02-train','s04-joke']);
 const w=D.planDuel({wild:{name:'金豆'},_analyticsRegion:'sky',enemies:[{}]},S);assert.equal(w.edges,undefined,'a wild duel gets no story edge');
 assert.equal(D.planDuel({libraryEncounter:{region:'forest',bossId:'forest'},regionalCombat:{region:'forest'},enemies:[{}]},S).edges,undefined);
 const old=D.planDuel({resonanceFinale:{id:'finale:B-02'},enemies:[{}]},{});assert.equal(old.edges,undefined,'no story state: no edge');
 const stub=f=>({resonanceFinale:f,enemies:[{hp:1,alive:true}],team:[{hp:1,alive:true}],done:false,finish(win){this.done=true;this.result=win?'win':'flee';}});
 const calls=[],eng={startDuel(o){calls.push(o);return {stop(){}};}};
 for(const id of ['finale:B-01','finale:B-03']){const b=stub({id,nodes:[],elapsed:0}),game={battle:b};D.holdBattle(b);
  await D.runBattleDuel(game,b,{getEngine:async()=>eng,host:()=>null,State:{S,save(){}},loadout:()=>[]});}
 assert.deepEqual(calls.map(o=>o.edges.map(e=>e.id)),[['b01-stop-shield','m04-anger'],['b01-stop']]);
 assert.equal(calls[1].once,true,'B-03 is still the one-time echo duel');
 const c2=[],b=stub({id:'finale:B-02',nodes:[],elapsed:0}),game={battle:b};D.holdBattle(b);
 await D.runBattleDuel(game,b,{getEngine:async()=>({startDuel(o){c2.push(o);return {stop(){}};}}),host:()=>null,State:{S:{},save(){}},loadout:()=>[]});
 assert.equal('edges' in c2[0],false,'old save: the engine gets no edges option');
 // The edges change the fight the engine builds from those options.
 const d=R.createDuel({tier:3,edges:calls[0].edges});assert.ok(R.beatMs(d,0)<R.beatMs(R.createDuel({tier:3}),0),'anger: Luna sings faster');
});

console.log(`story-edges: ${passed} passed, ${failed.length} failed`);
if(failed.length){for(const f of failed)console.error(' FAIL '+f);process.exit(1);}
