// VIP Starbell Guardian Trials: rotation, modifier hooks in the real regional-combat code, records and rewards.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';

const root=new URL('../game/js/resonance/',import.meta.url);
const combat=fs.readFileSync(fileURLToPath(new URL('regional-combat.mjs',root)),'utf8');
let saves=0;
const S={cats:[{uid:'hero'}],vipGuardianBells:{harbor:2},resonance:{completed:['forge:E-03']},resonanceExploration:{interactions:{'regional-boss:tidecave':true}}};
globalThis.State={S,save(){saves++;return {ok:true};}};
const toasts=[];globalThis.__game={scene:'map',battle:null,toast:m=>toasts.push(m)};
const T=await import(new URL('guardian-trials.mjs?v=vip-story-12',root).href);
const failed=[];
function check(name,fn){try{fn();}catch(e){failed.push(name+': '+e.message.split('\n')[0]);}}

check('Rotation is deterministic, turns daily and differs between guardians.',()=>{
  const day=new Date(2026,11,21,9),late=new Date(2026,11,21,23,59);
  for(const id of T.GUARDIANS){assert.equal(T.dailyModifier(id,day),T.dailyModifier(id,late),'same local day, same rule: '+id);assert.ok(T.MOD_IDS.includes(T.dailyModifier(id,day)));}
  for(const id of T.GUARDIANS){const seen=new Set();for(let i=0;i<4;i++)seen.add(T.dailyModifier(id,new Date(2026,11,21+i)));assert.equal(seen.size,4,'four days cycle all four rules: '+id);}
  assert.notEqual(T.dailyModifier('harbor',day),T.dailyModifier('harbor',new Date(2026,11,22)),'the rule changes the next day');
  assert.ok(new Set(T.GUARDIANS.map(id=>T.dailyModifier(id,day))).size>1,'guardians do not all share one rule');
  assert.equal(T.dateKey(new Date(2026,0,5)),'2026-01-05','local date key');
  assert.equal(T.dailyModifier('nobody',day),null);
});

// The real Twin-Chime block, with the same stubs as the echo test, plus echoWindow.
const start=combat.indexOf(' // Twin-Chime Echo (VIP)'),end=combat.indexOf(' // Bell Rating (VIP)');
assert.ok(start>0&&end>start,'echo block markers are missing');
let clock=0;
const echo=new Function('env',`const {notice,paintHud,useSupport,cinematicActive,chime,chord,unlockEcho,applyRegionalKeepsake,living,clamp,tr,window,document,performance,localStorage,navigator,bellTalents}=env;
${combat.slice(start,end)}
return {echoState,echoClock,echoTick,echoTap,echoWindow};`)({
  notice(){},paintHud(){},cinematicActive:()=>false,chime(){},chord(){},unlockEcho(){},applyRegionalKeepsake(){},
  bellTalents:{echoUlt:()=>0,perfectPct:()=>0,lateWiden:()=>0,chordAt:()=>3,chordUlt:()=>100,onEcho(){},onChord(){}},
  useSupport:()=>false,living:b=>b.team,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),tr:x=>x[1],
  window:{addEventListener(){},State:{S:{}}},document:{getElementById:()=>null},performance:{now:()=>clock},
  localStorage:{getItem:()=>'1',setItem(){}},navigator:{}
});
const battle=mod=>{const b={t:0,done:false,autoMode:false,game:{battleHelpOpen:false},team:[{x:0,y:0,alive:true}],ult:0,gainUlt(){},
  liveEnemies:()=>[{x:0,y:0,maxhp:100,element:'grass'}],hurtEnemy(){},vfx:{ring(){}},libraryEncounter:mod?{bossId:'forest',trial:mod}:undefined,
  regionalCombat:{region:'forest',kit:{period:6},balance:{period:6},cast:null,supportAvailable:false,supportUsed:false}};
  b.regionalCombat.trial=mod?T.trialMod(b):null;return b;};
function cast(b,tap){
  const r=b.regionalCombat;r.cast={remaining:1.8,max:1.8,echo:{cracked:false,decoy:false,chime1:0,chime2:0,tap:null,done:false,teach:0}};
  let tapped=false;
  while(r.cast&&r.cast.remaining>0){clock+=20;const before=r.cast.remaining;r.cast.remaining-=.02;echo.echoClock(r);echo.echoTick(b,r,before);
    const x=r.cast?.echo;if(!tapped&&x?.chime2&&clock>=x.chime2+tap){tapped=true;echo.echoTap(b,x.chime2+tap);}}
  r.cast=null;
};
check('Swift Bells: the judged echo window is 25% shorter, the latency pad stays.',()=>{
  const plain=battle(),swift=battle('swift');
  assert.equal(echo.echoWindow(plain,false),150);assert.equal(echo.echoWindow(swift,false),112.5,'early side 150 -> 112.5 ms');
  assert.equal(echo.echoWindow(swift),152.5,'late side 112.5 + 40 ms pad');
  cast(plain,170);cast(swift,170);
  assert.equal(echo.echoState(plain).hits,1,'+170 ms hits normally');assert.equal(echo.echoState(swift).misses,1,'+170 ms misses under Swift Bells');
  for(const m of ['cracked','mimic','solo'])assert.equal(echo.echoWindow(battle(m),false),150,m+' keeps the window');
});
check('Swift Bells: casts come 15% faster; other rules keep the pace.',()=>{
  const line=combat.match(/ r\.next-=dt\*[^;]*;/)?.[0];assert.ok(line?.includes('trialMod(b).pace'),'cast pacing reads trialMod');
  const step=new Function('r','dt','b','mockPhase','trialMod',line);
  const gap=mod=>{const b=battle(mod),r={next:6};let t=0;while(r.next>0){step(r,.01,b,()=>0,T.trialMod);t+=.01;}return t;};
  assert.ok(Math.abs(gap('swift')/gap(null)-.85)<.01,'6 s gap -> 5.1 s');
  for(const m of ['cracked','mimic','solo'])assert.ok(Math.abs(gap(m)-gap(null))<.011,m+' keeps the pace');
});
// The real cracked/decoy choice made when a cast starts.
const choice=combat.match(/echo:\{cracked:(.+?),decoy:(.+?),chime1/);
assert.ok(choice,'cast echo choice found');
const pick=new Function('b','r','cycle','trialCracked','trialDecoy','decoyFor','return ['+choice[1]+','+choice[2]+'];');
const casts=(mod,region='forest',decoys=()=>false)=>[...Array(8).keys()].map(c=>pick(battle(mod),{region},c,T.trialCracked,T.trialDecoy,decoys));
check('Cracked Chorus: every second cast is cracked, in every region.',()=>{
  assert.deepEqual(casts('cracked').map(x=>x[0]),[false,true,false,true,false,true,false,true]);
  assert.deepEqual(casts('cracked','harbor').map(x=>x[0]),[false,true,false,true,false,true,false,true],'even in Windchime');
  assert.deepEqual(casts(null).map(x=>x[0]),[false,false,false,true,false,false,false,true],'normal fights keep every 4th');
  assert.deepEqual(casts(null,'harbor').map(x=>x[0]),Array(8).fill(false),'normal harbor has none');
});
check('Mimic Choir: a decoy chime on every cast; otherwise the Mockingtongue rule stands.',()=>{
  assert.ok(casts('mimic').every(x=>x[1]===true),'every cast has a Fake chime');
  assert.ok(casts(null).every(x=>x[1]===false),'no decoys outside the Mockingtongue');
  const mock=c=>c%3===2;assert.deepEqual(casts('swift','harbor',mock).map(x=>x[1]),casts(null,'harbor',mock).map(x=>x[1]),'other rules keep its decoys');
});
check('No Ally: the regional support call is unavailable; other rules keep it.',()=>{
  assert.ok(combat.includes('supportAvailable:!trialMod(b).noAlly'),'guardian fights read noAlly');
  assert.equal(T.trialMod(battle('solo')).noAlly,true);
  for(const m of [null,'swift','cracked','mimic'])assert.equal(T.trialMod(battle(m)).noAlly,false);
});

// The real bellRating, with the guardian best stubbed so a trial call is visible.
const br=combat.slice(combat.indexOf(' function bellRating('),combat.indexOf(' const bellSvg'));
let guardianCalls=0;
const bellRating=new Function('recordGuardian','recordTrial',br+'return bellRating;')((id,n)=>{guardianCalls++;const o=S.vipGuardianBells[id]||0;if(n>o)S.vipGuardianBells[id]=n;return o;},T.recordTrial);
const won=(hits,eligible)=>{const b=battle('swift');b.regionalCombat.echo={hits,eligible,chords:0};return b;};
check('Trials never touch vipGuardianBells and pay 1 chime per bell under a daily key.',()=>{
  const before=JSON.stringify(S.vipGuardianBells);
  const v=bellRating(won(4,4),'harbor','swift');
  assert.equal(v.count,3);assert.equal(guardianCalls,0,'recordGuardian not called');assert.equal(JSON.stringify(S.vipGuardianBells),before,'normal best untouched');
  assert.equal(S.vipTrials.best['harbor:swift'],3);assert.equal(v.trial.chimes,3,'3 bells, 3 chimes');assert.equal(v.trial.seals,1);
  assert.equal(S.vipChimes.credited['bonus:trial:harbor:swift:'+T.dateKey()],3,'daily key trial:<guardian>:<modifier>:<YYYY-MM-DD>');
  const again=bellRating(won(4,4),'harbor','swift');assert.equal(again.trial.chimes,0,'same day pays once');assert.equal(again.trial.seals,1,'one seal per rule per day');
  bellRating(won(1,4),'harbor',undefined);assert.equal(guardianCalls,1,'a normal fight still records the guardian best');
});
check('Next day pays again; a lower result keeps the best; seals count 3-bell clears.',()=>{
  const d1=new Date(2030,4,1),d2=new Date(2030,4,2);
  let r=T.recordTrial('forge','mimic',2,d1);assert.deepEqual([r.before,r.best,r.chimes,r.sealGained],[0,2,2,false]);
  r=T.recordTrial('forge','mimic',3,d1);assert.deepEqual([r.best,r.chimes,r.sealGained],[3,1,true],'improving the same day pays the difference');
  r=T.recordTrial('forge','mimic',1,d2);assert.deepEqual([r.before,r.best,r.chimes],[3,3,1],'a new day pays again, the best stays');
  const seals=r.seals;r=T.recordTrial('forge','mimic',3,d2);assert.equal(r.seals,seals+1,'a new day can earn the seal again');
  assert.equal(T.recordTrial('forge','bogus',3,d2).chimes,0,'unknown rules pay nothing');
  assert.deepEqual(T.clearedMods(S,'forge'),['mimic']);
});
check('Old saves default safely; beaten guardians come from bells, boss flags or story scenes.',()=>{
  const old={cats:[{uid:'a'}]};assert.equal(T.trialSeals(old),0);assert.equal(T.trialBest(old,'harbor','swift'),0);assert.deepEqual(T.beatenGuardians(old),[]);
  assert.equal(old.vipTrials,undefined,'reading does not write');
  const bad={vipTrials:{v:1,best:{'harbor:swift':9,'sky:solo':2},seals:-4}};assert.equal(T.trialBest(bad,'harbor','swift'),0,'bad values ignored');assert.equal(T.trialBest(bad,'sky','solo'),2);
  T.trialState(bad);assert.equal(bad.vipTrials.seals,0);assert.deepEqual(bad.vipTrials.sealed,{});
  const junk={vipTrials:'x'};T.trialState(junk);assert.deepEqual(junk.vipTrials,{v:1,best:{},seals:0,sealed:{}});
  assert.deepEqual(T.beatenGuardians(S),['harbor','tidecave','forge']);
});
check('A trial starts only for a beaten guardian, a rule it may pick, on the map.',()=>{
  const today=T.dailyModifier('sky');assert.ok(T.trialBlock(__game,'sky',today),'unbeaten guardian');
  const h=T.dailyModifier('harbor'),other=T.MOD_IDS.find(m=>m!==h&&!T.trialBest(S,'harbor',m));
  assert.equal(T.trialBlock(__game,'harbor',h),null,"today's rule is open");
  if(other)assert.ok(T.trialBlock(__game,'harbor',other),'an uncleared rule from another day is closed');
  assert.ok(T.trialBlock({scene:'yard'},'harbor',h),'not from the garden');assert.ok(T.trialBlock({scene:'map',battle:{}},'harbor',h),'not mid-battle');
  let started=null,closed=0;globalThis.ResonanceBook={close:()=>closed++};globalThis.CatBondRegionalArt={prepareTrial:(g,id,m)=>(started=[id,m],true)};
  assert.equal(T.startTrial('harbor',h),true);assert.deepEqual(started,['harbor',h]);assert.equal(closed,1,'the Book closes first');
  started=null;assert.equal(T.startTrial('sky',today),false);assert.equal(started,null,'blocked trials never reach the fight');
});
check('Trial battle notices fit the ticker (38 en / 17 zh).',()=>{
  for(const m of T.MOD_IDS){const [zh,en]=T.trialNotice(m);assert.ok([...zh].length<=17,'zh fits: '+zh);assert.ok(en.length<=38,'en fits: '+en);
    for(const pair of [T.MODIFIERS[m].name,T.MODIFIERS[m].rule])assert.ok(pair[0]&&pair[1]);}
});
check('The win path keeps first-clear rewards out of trials.',()=>{
  assert.ok(combat.includes('trial,reward:trial?[0,0,0]:'),'no coins, fish or xp');
  assert.ok(combat.includes('if(f.trial){saved=!!window.State.save()?.ok;}else if(f.optional)'),'no boss flags or story evidence');
  assert.ok(combat.includes('win&&encounter.optional&&!encounter.trial?'),'no "Won again" first-win line');
  assert.ok(combat.includes('bellRating(b,f.bossId||f.region,f.trial)'),'win records the trial');
  assert.ok(combat.includes('prepareTrial:(game,id,mod)=>prepareLibrary(game,id,true,mod)'),'Book start hook');
});
// Minimal DOM stand-ins for the Book's helpers.
const el=(tag,cl,txt)=>({tag,className:cl||'',textContent:txt??'',children:[],dataset:{},attrs:{},disabled:false,append(...k){this.children.push(...k);},setAttribute(k,v){this.attrs[k]=v;}});
const all=(n,out=[])=>{out.push(n);for(const c of n.children||[])all(c,out);return out;};
check('Bell Score lists one row per beaten guardian with a start button and seals.',()=>{
  const host=el('div'),button=(label,fn)=>{const b=el('button','rb-action',label);b.onclick=fn;return b;},stat=(k,v)=>el('span','',k+': '+v);
  T.renderTrials(host,{node:el,button,stat,tr:(zh,en)=>en});
  const nodes=all(host),rows=nodes.filter(n=>n.className.includes('rb-trial'));
  assert.deepEqual(rows.map(r=>r.dataset.trial),['harbor','tidecave','forge']);
  const starts=nodes.filter(n=>n.dataset.trialStart);assert.ok(starts.length>=3);
  assert.ok(starts.every(b=>b.className==='rb-action'),'44px Book buttons');assert.ok(starts.some(b=>b.textContent.startsWith('Start trial · ')));
  assert.ok(nodes.some(n=>n.textContent.startsWith('Trial Seals: ')),'seal count shown');
  assert.ok(nodes.some(n=>n.dataset.trialStart==='forge:mimic'),'a cleared rule can be picked again');
  globalThis.__game.scene='yard';const yard=el('div');T.renderTrials(yard,{node:el,button,stat,tr:(zh,en)=>en});
  assert.ok(all(yard).filter(n=>n.dataset.trialStart).every(b=>b.disabled),'garden: buttons disabled');globalThis.__game.scene='map';
});
check('Trials -> Requests: the Finish a Trial request shows its progress and a text button to the Requests tab.',()=>{
  const button=(label,fn)=>{const b=el('button','rb-action',label);b.onclick=fn;return b;},stat=(k,v)=>el('span','',k+': '+v);
  const draw=lang=>{const host=el('div');T.renderTrials(host,{node:el,button,stat,tr:(zh,en)=>lang==='zh'?zh:en});return all(host);};
  const saved=S.resonance;
  assert.ok(!draw('en').some(n=>n.dataset.trialRequests),'before Rootsleep is reached the request is not shown or named');
  S.resonance={scene:'forest:R-02',completed:['forge:E-03']};
  const trialsBefore=S.vipTrials;S.vipTrials={v:1,best:{},seals:0,sealed:{}};
  let nodes=draw('en'),box=nodes.find(n=>n.dataset.trialRequests);
  assert.ok(box,'related request block shown');
  assert.ok(nodes.some(n=>n.textContent==='Rowan: Finish any Guardian Trial in Bell Score.'),'giver and goal');
  assert.equal(nodes.find(n=>n.dataset.trialRequest==='forest-trial').textContent,'No Trial finished yet','progress before a Trial');
  const link=nodes.find(n=>n.dataset.openRequest==='forest-trial');
  assert.ok(link&&link.tag==='button'&&link.className==='rb-action'&&link.textContent==='Open Requests','44px Book text button');
  const picked=[];globalThis.ResonanceBook={select:id=>(picked.push(id),true),close(){}};link.onclick();assert.deepEqual(picked,['requests'],'opens the Requests tab');
  S.vipTrials.best['harbor:swift']=2;
  assert.equal(draw('en').find(n=>n.dataset.trialRequest==='forest-trial').textContent,'Ready to claim · 2 chimes','a cleared Trial makes it claimable');
  assert.equal(draw('zh').find(n=>n.dataset.trialRequest==='forest-trial').textContent,'可以领取 · 2 铃音');
  assert.ok(draw('zh').some(n=>n.dataset.openRequest&&n.textContent==='打开委托'),'zh button');
  S.vipRequests={v:1,claimed:['forest-trial'],read:[]};
  assert.equal(draw('en').find(n=>n.dataset.trialRequest==='forest-trial').textContent,'Claimed');
  delete S.vipRequests;S.vipTrials=trialsBefore;S.resonance=saved;
});
check('Trial Seals can be spent: 1 seal for 3 chimes through the bonus ledger, saved, rolled back on a failed save, never below zero.',()=>{
  assert.equal(T.SEAL_CHIMES,3,'one seal buys one Echo of Before (3 chimes)');
  const t=T.trialState(S),c=S.vipChimes,live=globalThis.State;
  t.seals=0;const bal0=c.bal;assert.equal(T.tradeSeal(S),0,'no seal, no trade');assert.equal(t.seals,0);assert.equal(c.bal,bal0);
  t.seals=2;delete t.traded;let n=saves;
  assert.equal(T.tradeSeal(S),3,'a trade pays 3');assert.equal(t.seals,1);assert.equal(c.bal,bal0+3);assert.equal(t.traded,1);
  assert.equal(c.credited['bonus:seal:1'],3,'paid under bonus:seal:1');assert.equal(saves,n+1,'saved once through State.save');
  live.save=()=>{saves++;return {ok:false};};const total=c.total;
  assert.equal(T.tradeSeal(S),0,'failed save pays nothing');assert.equal(t.seals,1,'the seal comes back');assert.equal(c.bal,bal0+3);assert.equal(c.total,total);
  assert.equal(t.traded,1,'trade counter rolled back');assert.ok(!('bonus:seal:2' in c.credited),'no ledger entry left behind');
  live.save=()=>{saves++;return {ok:true};};
  c.credited['bonus:seal:2']=3;assert.equal(T.tradeSeal(S),3,'a used ledger key is skipped, never paid twice');assert.equal(t.traded,3);assert.equal(t.seals,0);
  assert.equal(T.tradeSeal(S),0,'cannot go below zero');assert.equal(t.seals,0);
  t.seals=1;assert.equal(T.tradeSeal({...S}),0,'only the live save can trade');assert.equal(t.seals,1);
  t.seals=-3;T.trialState(S);assert.equal(T.tradeSeal(S),0,'a negative seal count is read as zero');assert.equal(t.seals,0);
  // The Trials view button: a 44px text button, disabled without seals; tapping trades, redraws, and a failure toasts.
  const button=(label,fn)=>{const b=el('button','rb-action',label);b.onclick=fn;return b;},stat=(k,v)=>el('span','',k+': '+v);
  let redraws=0;const draw=lang=>{const host=el('div');T.renderTrials(host,{node:el,button,stat,tr:(zh,en)=>lang==='zh'?zh:en,refresh:()=>redraws++});return all(host);};
  let b=draw('en').find(x=>x.dataset.tradeSeal);assert.ok(b&&b.tag==='button'&&b.className==='rb-action','trade button');assert.equal(b.textContent,'Trade 1 Trial Seal for 3 chimes');assert.equal(b.disabled,true,'disabled with 0 seals');
  assert.equal(draw('zh').find(x=>x.dataset.tradeSeal).textContent,'用 1 枚试炼印换 3 铃音');
  t.seals=1;b=draw('en').find(x=>x.dataset.tradeSeal);assert.equal(b.disabled,false);
  const bal1=c.bal;b.onclick();assert.equal(t.seals,0);assert.equal(c.bal,bal1+3);assert.equal(redraws,1,'redraws after a trade');
  t.seals=1;live.save=()=>{saves++;return {ok:false};};toasts.length=0;draw('en').find(x=>x.dataset.tradeSeal).onclick();
  assert.equal(t.seals,1);assert.equal(c.bal,bal1+3);assert.equal(toasts.at(-1)?.en,"Couldn't trade; seals and chimes unchanged.",'failure is told');
  live.save=()=>{saves++;return {ok:true};};
  assert.ok(fs.readFileSync(fileURLToPath(new URL('bell-score.mjs',root)),'utf8').includes('renderTrials(host,{node,button,stat,tr,refresh})'),'Bell Score passes refresh to the Trials view');
});
check('Result card lines show rule, best and seals.',()=>{
  const lines=T.resultLines({bossId:'harbor',trial:'swift',bells:{trial:{best:3,seals:2,sealGained:true,chimes:1}}});
  assert.deepEqual(lines,['Trial · Swift Bells · best 3/3','Trial Seals 2 (+1)','+1 chime']);
});
check('Trials draw no art: text and existing Book styles only.',()=>{
  const src=fs.readFileSync(fileURLToPath(new URL('guardian-trials.mjs',root)),'utf8');
  assert.doesNotMatch(src,/<svg\b|createElementNS\(|getContext\(|gradient|vfx\.|\p{Extended_Pictographic}/u);
});
check('Ring Back reads the same rules: duelRule mirrors fx, No Ally means no mercy, the Book shows the duel text in Ring Back.',()=>{
 for(const m of T.MOD_IDS){const r=T.duelRule(m),f=T.MODIFIERS[m].fx;assert.equal(r.window,f.window);assert.equal(r.pace,f.pace);assert.equal(r.crackEvery,f.crackEvery);assert.equal(r.decoy,f.decoy);assert.equal(r.noMercy,f.noAlly);
  assert.deepEqual(r.label,[...T.MODIFIERS[m].name]);assert.ok(r.text[0].startsWith(T.MODIFIERS[m].name[0]+'：')&&r.text[1].startsWith(T.MODIFIERS[m].name[1]+': '));}
 assert.equal(T.duelRule('nope'),null);
 const prev=globalThis.document;globalThis.document={documentElement:{classList:{contains:c=>c==='sb-duel'}}};
 try{assert.deepEqual(T.ruleText('solo'),[...T.MODIFIERS.solo.duel]);globalThis.document={documentElement:{classList:{contains:()=>false}}};assert.deepEqual(T.ruleText('solo'),[...T.MODIFIERS.solo.rule]);}
 finally{if(prev===undefined)delete globalThis.document;else globalThis.document=prev;}
});
if(failed.length){console.error(failed.join('\n'));process.exit(1);}
console.log('VIP Starbell Guardian Trials pass: daily rotation, Swift/Cracked/Mimic/No Ally hooks, separate trial bests, daily chimes, seals and the seal trade, Book rows and the Requests link.');
