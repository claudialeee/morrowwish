// VIP Starbell pacing (appeal §4 Feel): the quest bar walks the cat to the target and then acts, the "!" bubbles answer
// a 44 px tap, a dialogue that names the fight opens it with no walk, and the E-02 postgame follow-ups in the world bridge.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
const base=new URL('../game/js/resonance/',import.meta.url).href;
const read=p=>fs.readFileSync(fileURLToPath(new URL(p,base)),'utf8');
const rt=read('world-runtime.mjs'),sg=fs.readFileSync(fileURLToPath(new URL('../game/js/sunlit-garden.js',import.meta.url)),'utf8');
let n=0;const ok=(c,m)=>{assert.ok(c,m);n++;};

// 1. "!" bubbles: at least 44 CSS px each way, even when the drawn bubble is smaller; the main quest bubble wins an overlap.
{
  const {markerMetrics,layoutMarkerLabels,pickMarker}=await import(base+'map-affordances.mjs');
  for(const width of [320,390]){
    const zoom=1.65,metrics=markerMetrics(width,zoom),css=1/metrics.scale;
    const measure=(t,fs)=>t.length*fs*.55;
    const placed=layoutMarkerLabels([{x:300,y:300,k:'npc',t:'Skye',main:true},{x:700,y:300,k:'npc',t:'Gran',secondary:true}],metrics,measure);
    for(const m of placed){
      ok(m.bubble,'NPC markers are bubbles at '+width);
      const r=m.rect,cx=r.x+r.w/2,cy=r.y+r.h/2;
      // 22 CSS px from the centre in every direction is still the bubble.
      for(const [dx,dy] of [[0,-22],[0,22],[-22,0],[22,0]])ok(pickMarker(placed,cx+dx*css*.99,cy+dy*css*.99)?.t===m.t,width+': '+m.t+' answers 22 CSS px from its centre ('+dx+','+dy+')');
    }
    const sec=placed.find(m=>m.t==='Gran');ok(sec.rect.h/css<44,'the secondary bubble is drawn smaller than 44 px at '+width+', so the padding matters');
    ok(pickMarker(placed,sec.rect.x+sec.rect.w/2,sec.rect.y-4*css)?.t==='Gran','a tap just above the small bubble still talks at '+width);
    ok(pickMarker(placed,10,10)===null,'blank ground stays a walk tap at '+width);
  }
  // Overlapping padded areas: the main quest bubble wins.
  const {pickMarker:pick}=await import(base+'map-affordances.mjs');
  const a={k:'npc',t:'A',bubble:{},rect:{x:0,y:0,w:60,h:30},x:30,y:15,hit:22,main:false},b={k:'npc',t:'B',bubble:{},rect:{x:0,y:36,w:60,h:30},x:30,y:51,hit:22,main:true};
  ok(pick([a,b],30,33)?.t==='B','between two bubbles the main quest one answers');
  const label={k:'chest',t:'Cache',rect:{x:0,y:30,w:60,h:20},x:200,y:200,r:10,hit:22,main:false};
  ok(pick([label,b],30,40)?.t==='B','a side label overlapping the main bubble does not steal its tap');
  const side={k:'npc',t:'S',bubble:{},rect:{x:0,y:0,w:30,h:20},x:15,y:10,hit:22,main:false},plain={k:'chest',t:'P',rect:{x:0,y:24,w:60,h:16},x:300,y:300,r:10,hit:22,main:false};
  ok(pick([side,plain],10,30)?.t==='P'&&pick([plain,side],10,30)?.t==='P','between side items a plain label beats a bubble\'s padding, in any order');
}

// 2. The quest bar walks, then acts. Beside the target it acts at once; never while a dialogue or a duel is open.
{
  const go=rt.slice(rt.indexOf(' function go(p,fn)'),rt.indexOf(' function askLuna('));
  ok(/if\(dialoguePaused\(\)\|\|game\?\.battle\)return;/.test(go),'no walk while a dialogue or duel is open');
  ok(/<\.072\)\{fn\(\);return;\}/.test(go),'beside the target the press acts at once');
  ok(/pending=\{p:\[\.\.\.p\],fn,[^}]*quick\};beginWalk\(\);if\(!explorer\.walk\(\.\.\.p\)\)pending=null;/.test(go),'the press walks there and keeps the next step for arrival');
  ok(/const QUICK_WALK_SPEED=2\.5,QUICK_WALK_MS=2500;/.test(rt),'a quest walk is brisk and capped at 2.5 s');
  // Every named case runs through go(): the next NPC, the Star Bell, the region exit.
  ok(/action=\(\)=>visitNpc\(n\);label=tr\("主线 · 与"/.test(rt)&&/function visitNpc\(npc\)\{[^\n]*\(region==="harbor"&&!needsWalk\?talkHere:go\)\(npc\.point,\(\)=>\{/.test(rt),'Talk to <next NPC> walks to them, then talks (Windchime: at once, starbell-8 item 1)');
  ok(/const talkHere=\(p,fn\)=>\{if\(dialoguePaused\(\)\|\|game\?\.battle\)return;dropPending\(\);fn\(\);\};/.test(rt),'the Windchime talk opens with one tap and no camera walk');
  ok(/B\(tr\("前往中央星铃","Approach the Star Bell"\),\(\)=>go\(explorer\.layout\.paths\.at\(-1\),\(\)=>requestBattle\(battle,"finale"\)\)\)/.test(rt),'Approach the Star Bell walks there, then starts the duel');
  ok(/function walkChapterExit\(route\)\{\n  if\(!route\|\|pending\)return;\n  go\(route\.point,\(\)=>crossChapterExit\(route\)\);/.test(rt),'the region exit is walked to, then crossed');
  // Garden: the gate and Luna.
  const ring=sg.slice(sg.indexOf('  function ringGardenCompass('),sg.indexOf('  function syncGardenExit('));
  ok(+(ring.match(/const GATE_WALK_MS=(\d+);/)||[])[1]<=1000,'the garden gate walk is capped (starbell-7: at most 1 s, director 08423fd4 fix 6)');
  ok(/function approachHomeNpc\(id\)\{[^]*?game\.yardWalkTo\?\.\(hit\.x,hit\.groundY,talk\)/.test(sg),'Talk to the stranger walks over and talks');
}

// 3. A dialogue that names the fight opens it at once.
{
  const {campaign}=await import(base+'campaign.mjs?v=vip-letters-1');
  const at=id=>campaign.scenes.find(s=>s.id===id);
  ok(/mist is gathering/.test(at('harbor:H-03').lines.at(-1).text.en)&&at('harbor:H-04').requires[0]==='battle:chime-beast','H-03 ends naming the mist; H-04 opens with its duel');
  const chain=rt.slice(rt.indexOf(' const chainScenes='),rt.indexOf(' // Navigate to the next authored scene'));
  const {CHAIN_FROM,chainArms}=await import(base+'vip-wayfinding.mjs');
  ok(JSON.stringify(CHAIN_FROM)==='{"harbor:H-04":"harbor:H-03","forge:E-03":"forge:E-02","finale:B-01":"finale:B-01","finale:B-03":"finale:B-02"}','the chained scenes are the ones whose dialogue names the fight');
  for(const [id,from] of Object.entries(CHAIN_FROM)){ok(at(id).requires.some(op=>op.startsWith('battle:')),id+' has a duel');ok(id===from||at(id).previous===from,from+' comes right before '+id);}
  ok(/mist is gathering/.test(at('harbor:H-03').lines.at(-1).text.en)&&/huge shadow/.test(at('forge:E-02').lines.at(-1).text.en)&&/The mist speaks/.test(at('finale:B-02').lines.at(-2).text.en)/* story build: B-02 ends on the Devourer speaking in your forgotten words, right before the fight */,'each namer\'s last line names the fight');
  // Arming is behaviour, not text: only the frame where the story moved on from the naming dialogue, in the same save.
  const S1={},S2={},f=(owner,id,pend)=>({owner,id,pend});
  ok(chainArms(f(S1,'harbor:H-03',true),f(S1,'harbor:H-04',false)),'H-03 closing into H-04 arms the mist duel');
  ok(chainArms(f(S1,'harbor:H-03',false),f(S1,'harbor:H-04',false)),'also when H-03 was already read to its end');
  ok(!chainArms(f(S1,'harbor:H-04',false),f(S1,'harbor:H-04',false)),'staying in H-04 (a later chat, a lost duel) never arms it');
  ok(!chainArms(null,f(S1,'harbor:H-04',false)),'a reload into H-04 never arms it');
  ok(!chainArms(f(S2,'harbor:H-03',true),f(S1,'harbor:H-04',false)),'another save never arms it');
  ok(chainArms(f(S1,'finale:B-01',true),f(S1,'finale:B-01',false)),'B-01 arms when its lines and choice are done');
  ok(!chainArms(f(S1,'finale:B-01',false),f(S1,'finale:B-01',false))&&!chainArms(f(S1,'finale:B-01',false),f(S1,'finale:B-01',true)),'B-01 does not arm without finishing its dialogue');
  ok(!chainArms(f(S1,'starfall:F-05',false),f(S1,'finale:B-01',true))&&!chainArms(f(S1,'forest:R-03',true),f(S1,'forest:R-04',false)),'other transitions never arm');
  ok(/if\(dialoguePaused\(\)\)\{pointers\.clear\(\);drag=null;pinch=0;dragged=true;return;\}if\(armChain\(\)&&chainEncounter\(\)\)\{chainUntil=0;return;\}/.test(rt),'update() checks every frame it runs (it does not run under a story dialogue)');
  ok(/if\(chainArms\(p,seen\)\)\{chainUntil=now\+1500;chainOwner=State\.S;\}\n  return chainUntil>0&&now<chainUntil&&chainOwner===State\.S;/.test(rt),'an armed chain waits up to 1.5 s for the cat to be free, in its own save only');
  ok(/if\(!explorer\.near\(p\)&&!\(explorer\.walk\(\.\.\.p\)&&explorer\.finishWalk\(\)\)\)return false;\n  requestBattle\(op,w\.location\);/.test(chain),'the cat steps to the guardian (no walk) and the usual battle request runs');
  ok(/if\(chained===key\)return false;/.test(chain)&&/hasPendingDialogue\(v\)/.test(chain),'once per scene, and only after the whole dialogue');
  // M-04 "distance": Luna's sprite leaves the central ruin after F-03's first line.
  ok(/function lunaLeftCamp\(v\)\{return v\.current\?\.id==="starfall:F-03"&&v\.cursor>=1&&State\.S\?\.resonance\?\.choices\?\.\["library:M-04"\]==="distance";\}/.test(rt)&&rt.includes(':lunaLeftCamp(v)?"muling":null)'),'distance: Luna is hidden from F-03 line 1 on');
}

// 4. E-02 Gran's letter in the world bridge: "space" holds the repair spot, "help" pays the letter reward once.
{
  const {campaign}=await import(base+'campaign.mjs?v=vip-letters-1');
  const {makeEngine,GRAN_LETTER}=await import(base+'engine.mjs');
  const {developerCheckpoint}=await import(base+'developer-preview.mjs');
  const {createSlotRuntime}=await import(base+'slot-runtime.mjs');
  const {createWorldBridge,GRAN_PAID}=await import(base+'world-bridge.mjs');
  const last=campaign.scenes.at(-1),go=x=>assert.ok(x?.ok,x?.reason);
  const ended=pick=>{
    const s=developerCheckpoint(last.id).story;s.choices['epilogue:E-02']=pick;const e=makeEngine(campaign,s),late=new Set(['npc:second-garden-key']);
    for(const op of last.requires.filter(op=>!late.has(op)))if(e.view().objective.includes(op))go(e.record(last.id,op));
    while(e.view().cursor<last.lines.length)go(e.nextLine());
    for(const op of last.requires.filter(op=>late.has(op)))if(e.view().objective.includes(op))go(e.record(last.id,op));
    go(e.finish());return e.snapshot();
  };
  const world=pick=>{let saves=0;const State={S:{resonance:ended(pick),resonanceExploration:{location:null,positions:{},interactions:{}},coins:0,fish:0},activeSlot:()=>0,save:()=>{saves++;return {ok:true};}};
    const rtm=createSlotRuntime(State);return {State,bridge:createWorldBridge(State,{resolveNarrative:()=>rtm}),saves:()=>saves};};
  // space: the harbor letter spot is held and refuses before any puzzle or proof.
  {
    const {State,bridge}=world('space');
    go(bridge.enter('harbor'));
    const q=bridge.homeQuest('harbor');
    ok(q&&q.held===true&&!q.repaired,'space: the harbor letter spot is held');
    State.S.resonanceExploration.positions.harbor={x:q.point[0],y:q.point[1]};
    ok(bridge.finishHomeRepair('harbor',{},{adventureAction:true}).reason==='gran-needs-time','space: the repair refuses with Gran\'s reason, even with a finished puzzle');
    ok(State.S.coins===0,'space: no reward while held');
    const ex=read('world-exploration.mjs');
    ok(/const q=bridge\.homeQuest\(region\);if\(q\?\.held\)return \{ok:false,reason:"gran-needs-time"\};/.test(ex),'the puzzle never opens while held');
    ok(/function visitHomeRepair\(home\)\{if\(home\.held\)\{game\.toast\?\.\(\{zh:"阿婆还想再缓一缓。",en:"Gran needs a little more time."\}\);return;\}/.test(rt),'tapping the held spot shows Gran\'s line, no walk');
    ok(/"gran-needs-time":\["阿婆还想再缓一缓。","Gran needs a little more time."\]/.test(rt),'the refusal reason reads as Gran\'s line');
    ok(bridge.homeQuest('forest')===null||!bridge.homeQuest('forest').held,'only Gran\'s letter is held');
  }
  // help: the letter is recorded at the ending; the 25 coins and 2 fish arrive once, on the next region entry.
  {
    const {State,bridge}=world('help');
    ok(State.S.resonance.postgame.includes(GRAN_LETTER),'help: the engine has the letter at the ending');
    const r=bridge.enter('forest');go(r);
    ok(r.reward?.coins===25&&r.reward?.fish===2&&State.S.coins===25&&State.S.fish===2,'help: the letter reward is paid on the next region entry');
    ok(State.S.resonanceExploration.interactions[GRAN_PAID]===true,'help: the payment is recorded');
    const again=bridge.enter('harbor');go(again);
    ok(!again.reward&&State.S.coins===25&&State.S.fish===2,'help: never paid twice');
    ok(bridge.homeQuest('harbor').repaired===true,'help: the harbor spot shows as done, so the repair reward cannot follow');
  }
  // A released save that picked "help" and repaired the harbor (paid then) holds the letter with no granGift: never paid again.
  {
    const {State,bridge}=world('listen');
    const r0=bridge.enter('harbor');go(r0);
    const story=State.S.resonance,e=makeEngine(campaign,story);go(e.postgame(GRAN_LETTER,'postgame:repair-harbor'));
    State.S.resonance=e.snapshot();State.S.resonance.choices['epilogue:E-02']='help';State.S.coins=25;State.S.fish=2;
    ok(State.S.resonance.postgame.includes(GRAN_LETTER)&&State.S.resonance.granGift===undefined,'released repair: letter held, no grant mark');
    const r=bridge.enter('forest');go(r);
    ok(!r.reward&&State.S.coins===25&&State.S.fish===2,'released repair: no second payment');
  }
  // listen: nothing is paid on entry; the repair path marks the reward paid too.
  {
    const {State,bridge}=world('listen');
    const r=bridge.enter('harbor');go(r);
    ok(!r.reward&&State.S.coins===0,'listen: no gift on entry; the repair earns it');
    const wb=read('world-bridge.mjs');
    ok(/r=api\.postgame\(\{\.\.\.q\.letter,verified:true,token\},patch\(x=>region==="harbor"\?paidGran\(x\):x,reward\)\);/.test(wb),'the repair path marks Gran\'s reward paid');
  }
}
console.log('VIP Starbell quest walk: '+n+' checks passed (walk then act, 44 px bubbles, dialogue opens the named fight, Gran\'s letter held and paid once).');
