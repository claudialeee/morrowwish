// VIP Starbell 星铃回响 — "Ring Back" echo duel (GAMEPLAY.md, G1 core).
// The foe sings a phrase on 4 bell rails; the player rings it back on the beat.
// Layout: pure logic first (generatePhrase, judge, bellsFor, createDuel/tick/press — no DOM, node-testable),
// then the DOM view + input + audio (startDuel). Timing is all performance.now() milliseconds.
// Before a story duel, opts.setup shows the two-slot bell setup card (loadout words below); the beat waits for Start.

// ---------------------------------------------------------------- constants
export const RAILS=Object.freeze([
 {key:"Q",alt:"1",note:"g4",rate:1,name:"G4"},
 {key:"W",alt:"2",note:"c5",rate:1,name:"C5"},
 {key:"E",alt:"3",note:"e5",rate:1,name:"E5"},
 {key:"R",alt:"4",note:"c5",rate:1.4983,name:"G5"}
]);
export const BPM=Object.freeze([90,92,100,110]);           // per tier
export const FOE_HP=Object.freeze([100,320,360,400]);      // tuned for ~60 s at tier 1-3 (tier 0 ~3 phrases)
export const CAT_HP=100;
export const WINDOW=Object.freeze({perfect:70,good:150,ignore:200});
export const DMG=Object.freeze({perfect:10,good:6,chord:15,miss:12,crack:15,fake:8,tide:3,mirror:4});
// A miss costs the cat more as the tiers rise: a ~70% player wins tiers 1-2, a sloppy or idle one loses tier 1.
export const MISS_DMG=Object.freeze([6,6,9,12]);
// Mercy: every loss in a row on the same fight takes 2 off the miss damage, down to MERCY_FLOOR. The foe never
// takes damage without hits, so an idle player still cannot win; a sloppy one gets through in a few tries.
export const MERCY_STEP=2,MERCY_FLOOR=4;
export function missDamage(tier,mercy=0){const base=MISS_DMG[Math.max(0,Math.min(3,tier|0))]??6;return Math.max(Math.min(base,MERCY_FLOOR),base-MERCY_STEP*Math.max(0,Math.min(9,mercy|0)));}
export const TONE_IDS=Object.freeze(["tide","root","lantern","gale","mirror","star"]);
const LEN=[[3,3],[3,4],[4,5],[5,6]];
const SPEED_UP=1.12,ROOT_SLOW=.9;

// ---------------------------------------------------------------- loadout words (GAMEPLAY.md "Loadout")
// Each line says what the tone does to NOTES in a duel (createDuel/press/tick below), not its arena effect in bell-tones.mjs.
export const TONE_ORDER=Object.freeze(["tide","mirror","root","lantern","gale","star"]); // bell-tones TONES order
export const TONE_NAMES=Object.freeze({
 tide:Object.freeze(["潮音","Tide"]),root:Object.freeze(["根音","Root"]),lantern:Object.freeze(["灯音","Lantern"]),
 gale:Object.freeze(["风音","Gale"]),mirror:Object.freeze(["镜音","Mirror"]),star:Object.freeze(["星音","Star"])
});
export const DUEL_TEXT=Object.freeze({
 tide:Object.freeze(["完美时，你的猫回 3 点生命","A Perfect heals your cat 3"]),
 root:Object.freeze(["打出和弦后，下一句放慢","After a chord, the next phrase is slower"]),
 lantern:Object.freeze(["和弦伤害 +50%","Chords deal +50%"]),
 gale:Object.freeze(["每句原谅一次失误","Forgives one miss per phrase"]),
 mirror:Object.freeze(["假音提前标出，躲开还会反伤","Fakes are marked early and pay when skipped"]),
 star:Object.freeze(["每第 3 个和弦伤害翻倍","Every 3rd chord counts double"])
});
export const SETUP_TEXT=Object.freeze({
 slots:Object.freeze(["带上铃音 {n}/{max}","Bell tones {n}/{max}"]),
 tap:Object.freeze(["点一下带上或取下，下次会记住。取下的再带回要 1 铃音","Tap to take or drop; kept for next time. Wearing a dropped tone again costs 1 chime."]),
 cost:Object.freeze(["{n} 铃音","{n} chime"]),
 chimes:Object.freeze(["铃音不够：再带回要 {n} 铃音","Not enough chimes: wearing it again costs {n}"]),
 lv5:Object.freeze(["主角 5 级开第 3 格","3rd slot at hero Lv 5"]),
 full:Object.freeze(["格子满了，先取下一个","All slots used: drop one first"]),
 save:Object.freeze(["没能保存，请再试一次","Could not save. Try again."]),
 start:Object.freeze(["开始！","Ring!"]),
 on:Object.freeze(["已带","On"]),
 off:Object.freeze(["未带","Off"])
});

const pick=(pair,zh)=>pair[zh?0:1];
const fill=(t,vars)=>{for(const k in vars||{})t=t.split("{"+k+"}").join(String(vars[k]));return t;};
export const knownTones=ids=>[...new Set(Array.isArray(ids)?ids:[])].filter(id=>TONE_ORDER.includes(id));
export const toneName=(id,zh)=>TONE_NAMES[id]?pick(TONE_NAMES[id],zh):String(id);

// The setup card's model: one row per owned tone (bell-tones order), on when it is picked.
export function setupRows(owned,picked){
 const own=knownTones(owned),on=new Set(knownTones(picked));
 return TONE_ORDER.filter(id=>own.includes(id)).map(id=>({id,on:on.has(id),name:TONE_NAMES[id],duel:DUEL_TEXT[id]}));
}
export const slotLine=(n,max,zh)=>fill(pick(SETUP_TEXT.slots,zh),{n,max});
// The short cue when a tone actually fires in a duel ({type:"tone",tone,value?} events from press/tick).
export const TONE_CUE=Object.freeze({
 tide:Object.freeze(["潮音 +{v}","Tide +{v}"]),root:Object.freeze(["根音：下一句放慢","Root: next phrase slower"]),
 lantern:Object.freeze(["灯音：和弦 +50%","Lantern: chord +50%"]),gale:Object.freeze(["风音：这次失误不算","Gale: miss forgiven"]),
 mirror:Object.freeze(["镜音 +{v}","Mirror +{v}"]),star:Object.freeze(["星音：和弦翻倍","Star: chord doubled"])
});
export const cueText=(e,zh)=>TONE_CUE[e?.tone]?fill(pick(TONE_CUE[e.tone],zh),{v:e.value|0}):"";
// The finale's last fight hears every tone the player earned, each one once (GAMEPLAY.md "ending callback").
export const ECHO_TEXT=Object.freeze({
 lead:Object.freeze(["你走过的每一种铃音都来回应：","Every tone you earned answers: "]),
 once:Object.freeze(["每一种在这场对决里回响一次","Each one echoes once in this duel"])
});
export const echoLine=(ids,zh)=>pick(ECHO_TEXT.lead,zh)+TONE_ORDER.filter(id=>knownTones(ids).includes(id)).map(id=>toneName(id,zh)).join(zh?"、":", ");
// An ally edge firing ({type:"edge",id,effect,value?}): its cue (or its label) from the duel's edge list.
export const edgeCue=(e,edges,zh)=>{const d=(edges||[]).find(x=>x?.id===e?.id);const pair=d?(Array.isArray(d.cue)?d.cue:d.label):null;return Array.isArray(pair)?fill(pick(pair,zh),{v:e.value|0}):"";};
export const cueLine=(evs,zh,edges=[])=>[...new Set((evs||[]).map(e=>e?.type==="tone"?cueText(e,zh):e?.type==="edge"?edgeCue(e,edges,zh):"").filter(Boolean))].join(" · ");
// The ally-edge block on the setup / echo card (and on the duel line when there is no card).
export const EDGE_TEXT=Object.freeze({head:Object.freeze(["你之前的选择，这一战还记得：","Your earlier choices carry into this fight:"])});
export const edgeLines=(edges,zh)=>edgeList(edges).map(e=>pick(e.text,zh));

// Small seeded PRNG so a duel (and a retry with the same seed) is reproducible.
export function makeRng(seed=1){let a=(seed>>>0)||1;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}

// ---------------------------------------------------------------- pure rules
export function judge(offsetMs,scale=1){const d=Math.abs(Number(offsetMs)),k=Number(scale)>0?Number(scale):1;if(!(d<=WINDOW.good*k))return"miss";return d<=WINDOW.perfect*k?"perfect":"good";}
// Guardian Trial rules in a duel (opts.rule, same shape as guardian-trials MODIFIERS fx): window scales the perfect/good
// windows, pace speeds the beat, crackEvery puts a cracked note in every n-th phrase, decoy a fake in every phrase,
// noMercy (No Ally: nobody softens it) keeps miss damage at full strength on retries.
export const NO_RULE=Object.freeze({window:1,pace:1,crackEvery:0,decoy:false,noMercy:false});
export function duelRule(r){if(!r||typeof r!=="object")return NO_RULE;const w=Number(r.window),pc=Number(r.pace);
 return Object.freeze({window:w>0&&w<=1?w:1,pace:pc>=1&&pc<=2?pc:1,crackEvery:Math.max(0,Math.min(4,r.crackEvery|0)),decoy:!!r.decoy,noMercy:!!r.noMercy});}
// Adds the trial's tricks to a generated phrase (tiers 1-3; never the first beat; never touches an existing trick).
export function applyRule(notes,rule,index,rng=Math.random){
 if(!rule||rule===NO_RULE||notes.length<2)return notes;
 const free=()=>notes.map((x,i)=>i>0&&x.kind==="note"&&!x.speed?i:-1).filter(i=>i>0);
 const put=kind=>{if(notes.some(x=>x.kind===kind))return;const f=free();if(f.length>1)notes[f[Math.floor(rng()*f.length)]].kind=kind;};
 if(rule.decoy)put("fake");
 if(rule.crackEvery&&index%rule.crackEvery===rule.crackEvery-1)put("crack");
 return notes;
}

// Ally edges (opts.edges, the finale's duels): what the player chose earlier in the story gives one small, fair boon,
// named after the ally and the choice (duel-integration STORY_EDGES). Each edge: {id, label:[zh,en], text:[zh,en],
// cue?:[zh,en] ({v} = value), fx}. fx keys, all optional and clamped (the sum of every edge is clamped too):
// window x1..1.25 wider timing; pace .9..1.1 (<1 slower beat); forgive 0..2 misses that do no harm; showKeys 0..3 (at tiers 2-3 the
// first n phrases keep their called keys on the dots while you answer); chordMul 1..1.5; catHp 0..20 extra HP; chordHeal 0..5 HP per chord; crackShield 0..2 cracked
// notes that do no harm. Missing or unknown edges change nothing.
export const NO_EDGE=Object.freeze({window:1,pace:1,forgive:0,showKeys:0,chordMul:1,catHp:0,chordHeal:0,crackShield:0});
const clampN=(v,lo,hi,d)=>{const n=Number(v);return Number.isFinite(n)?Math.max(lo,Math.min(hi,n)):d;};
const pairOf=p=>Array.isArray(p)&&p.length>=2&&typeof p[0]==="string"&&typeof p[1]==="string"?[p[0],p[1]]:null;
export function edgeList(edges){
 const seen=new Set();
 return (Array.isArray(edges)?edges:[]).filter(e=>e&&typeof e==="object"&&typeof e.id==="string"&&e.id&&pairOf(e.label)&&e.fx&&typeof e.fx==="object"&&!seen.has(e.id)&&seen.add(e.id))
  .map(e=>({id:e.id,label:pairOf(e.label),text:pairOf(e.text)||pairOf(e.label),cue:pairOf(e.cue),fx:{...e.fx}}));
}
export function duelEdge(edges){
 const list=edgeList(edges);if(!list.length)return NO_EDGE;
 let window=1,pace=1,forgive=0,showKeys=0,chordMul=1,catHp=0,chordHeal=0,crackShield=0;
 for(const {fx} of list){window*=clampN(fx.window,1,1.25,1);pace*=clampN(fx.pace,.9,1.1,1);forgive+=clampN(fx.forgive,0,2,0)|0;showKeys+=clampN(fx.showKeys,0,3,0)|0;
  chordMul*=clampN(fx.chordMul,1,1.5,1);catHp+=clampN(fx.catHp,0,20,0)|0;chordHeal+=clampN(fx.chordHeal,0,5,0)|0;crackShield+=clampN(fx.crackShield,0,2,0)|0;}
 return Object.freeze({window:Math.min(1.25,window),pace:Math.max(.9,Math.min(1.1,pace)),forgive:Math.min(2,forgive),showKeys:Math.min(3,showKeys),chordMul:Math.min(1.5,chordMul),catHp:Math.min(20,catHp),chordHeal:Math.min(5,chordHeal),crackShield:Math.min(2,crackShield)});
}
// The edge that pays for an effect (its id goes on the {type:"edge"} event, so the view can name the ally).
const NEUTRAL=Object.freeze({window:1,pace:1,chordMul:1});
const edgeFor=(s,key)=>s.edges.find(e=>Number.isFinite(Number(e.fx[key]))&&Number(e.fx[key])!==(NEUTRAL[key]??0))?.id||null;
const winScale=s=>(s.rule?.window||1)*(s.edge?.window||1);

// Guardian twists (opts.twist, one per guardian, duel-integration GUARDIAN_TWISTS): each guardian sings its phrases in
// its own shape, so the six fights ask for different listening. Applied after generatePhrase, before a trial rule.
//  echo    (harbor)   a phrase ends on its first two notes again (one note on a 3-note phrase): listen for the return.
//  mimic   (tidecave) from phrase 2, one fake copies the rail of the real note just before it: the second ring is the lie.
//  root    (forest)   every other note goes back to one root rail; the notes between move around it.
//  hot     (forge)    a cracked note only ever falls on the last beat (every phrase from phrase 2; every 2nd at tier 1).
//  gust    (sky)      phrases take turns: a slower random one (x.94), then a fast sweep across the rails (x1.08 tempo).
//  mirror  (library)  every 2nd phrase is the one before it, mirrored (rail 1 <-> 4, 2 <-> 3), tricks and all.
//  eclipse (starfall) once it is below half HP it sings right to left: the call lights the dots from the right, and you
//                     still ring them back left to right (the last note you heard is the first you ring).
export const TWIST_IDS=Object.freeze(["echo","mimic","root","hot","gust","mirror","eclipse"]);
export const TWIST_TEXT=Object.freeze({
 echo:Object.freeze({label:Object.freeze(["潮回","Tide return"]),text:Object.freeze(["潮回：每句结尾会回到开头的音","Tide return: each phrase ends by returning to its opening notes"])}),
 mimic:Object.freeze({label:Object.freeze(["学舌","Mimic"]),text:Object.freeze(["学舌：它会把前一声再学一遍——第二声是假音","Mimic: it repeats the note before — the copy is a fake"])}),
 root:Object.freeze({label:Object.freeze(["根脉","Roots"]),text:Object.freeze(["根脉：每隔一声回到同一条根","Roots: every other note returns to one root rail"])}),
 hot:Object.freeze({label:Object.freeze(["炉口","Hot end"]),text:Object.freeze(["炉口：裂音只会落在一句的最后一声","Hot end: a cracked note only ever falls last"])}),
 gust:Object.freeze({label:Object.freeze(["阵风","Gusts"]),text:Object.freeze(["阵风：一句慢速乱飞，一句快速顺扫，轮流来","Gusts: a slow scatter, then a fast sweep, in turns"])}),
 mirror:Object.freeze({label:Object.freeze(["镜像","Mirrored"]),text:Object.freeze(["镜像：每第 2 句是上一句左右翻过来","Mirrored: every 2nd phrase is the last one flipped"])}),
 eclipse:Object.freeze({label:Object.freeze(["星蚀","Eclipse"]),text:Object.freeze(["星蚀：它半血后从右往左唱，你仍从左往右敲","Eclipse: below half HP it sings right to left; ring back left to right"])})
});
export const twistId=t=>TWIST_IDS.includes(t)?t:null;
const sweep=(n,rng)=>{const seq=[0,1,2,3,2,1];const start=Math.floor(rng()*6);return Array.from({length:n},(_,i)=>seq[(start+i)%6]);};
// notes: a generated phrase (mutated and returned); prev: the phrase before (for mirror). Deterministic for one rng.
export function applyTwist(notes,twist,index,rng=Math.random,{tier=1,prev=null}={}){
 const t=twistId(twist);if(!t||!Array.isArray(notes)||!notes.length)return notes;const n=notes.length;
 if(t==="echo"){if(n>=4){notes[n-2].rail=notes[0].rail;notes[n-1].rail=notes[1].rail;}else if(n>=2)notes[n-1].rail=notes[0].rail;}
 else if(t==="root"){const root=notes[0].rail;for(let i=0;i<n;i++){if(i%2===0)notes[i].rail=root;else if(notes[i].rail===root)notes[i].rail=(root+1+Math.floor(rng()*3))%4;}}
 else if(t==="gust"){if(index%2===1){const r=sweep(n,rng);notes.forEach((x,i)=>{x.rail=r[i];});}}
 else if(t==="mirror"){if(index%2===1&&Array.isArray(prev)&&prev.length)return prev.map(x=>({rail:3-x.rail,kind:x.kind,...(x.speed?{speed:true}:{})}));}
 else if(t==="mimic"){if(index>=1){const at=notes.map((x,i)=>i>=1&&x.kind==="note"&&!x.speed&&notes[i-1].kind==="note"?i:-1).filter(i=>i>0);
  const real=notes.filter(x=>x.kind==="note").length;if(at.length&&real>=3){const i=at[Math.floor(rng()*at.length)];notes[i]={rail:notes[i-1].rail,kind:"fake"};}}}
 else if(t==="hot"){for(let i=0;i<n-1;i++)if(notes[i].kind==="crack")notes[i].kind="note";
  if(index>=1&&(tier>=2||index%2===1)&&notes[n-1].kind==="note"&&notes.filter(x=>x.kind==="note").length>=3){delete notes[n-1].speed;notes[n-1].kind="crack";}}
 return notes;
}
// Hot end after a trial rule (Cracked Chorus drops its crack on any beat): the crack moves to the last beat, or, if that
// beat is a fake, becomes a plain note again, so "a cracked note only ever falls last" stays true.
export function hotLast(notes,twist){
 if(twist!=="hot"||!Array.isArray(notes)||!notes.length)return notes;const n=notes.length;
 for(let i=0;i<n-1;i++)if(notes[i].kind==="crack"){notes[i].kind="note";if(notes[n-1].kind==="note"){delete notes[n-1].speed;notes[n-1].kind="crack";}}
 return notes;
}
// Gusts: the slow scatter and the fast sweep take turns.
export const twistPace=(twist,index)=>twist==="gust"?(index%2===1?1.08:.94):1;
// Eclipse: below half HP the call runs right to left.
export const twistReverse=(s)=>s.twist==="eclipse"&&s.foeHp<=s.foeMax/2;

// [{rail:0..3, kind:"note"|"fake"|"crack", speed?:true}]
// tier 0: 3 notes, phrase 0 on rails 0-1 only, no tricks. tier 1: 3-4 notes, no tricks.
// tier 2: 4-5 notes, at most one cracked note (from phrase 1). tier 3: 5-6 notes, fakes, cracks, speed-ups.
export function generatePhrase(tier,rng=Math.random,index=0){
 tier=Math.max(0,Math.min(3,tier|0));
 const [lo,hi]=tier===0&&index>=3?[3,4]:LEN[tier];
 const n=lo+Math.floor(rng()*(hi-lo+1));
 const rails=tier===0&&index===0?2:4;
 const out=[];
 for(let i=0;i<n;i++){
  let r=Math.floor(rng()*rails);
  if(i>=2&&out[i-1].rail===r&&out[i-2].rail===r)r=(r+1+Math.floor(rng()*(rails-1)))%rails; // no 3 in a row
  out.push({rail:r,kind:"note"});
 }
 const slots=[];for(let i=1;i<n;i++)slots.push(i); // a trick is never the first beat
 const take=()=>slots.splice(Math.floor(rng()*slots.length),1)[0];
 if(tier===2&&index>=1&&rng()<.7)out[take()].kind="crack";
 if(tier===3){
  if(rng()<.75)out[take()].kind="fake";
  if(rng()<.45)out[take()].kind="crack";
  if(rng()<.4){const real=out.map((x,i)=>x.kind==="note"?i:-1).filter(i=>i>0);if(real.length)out[real[real.length-1]].speed=true;}
 }
 return out;
}

// 0 on a loss; a win gives 1; hit rate >= 70% gives 2; >= 90% with the cat above half HP gives 3.
// Hit rate counts every beat that was answered right: hit notes and skipped fakes/cracks.
export function hitRate(st){
 const ok=(st.perfect|0)+(st.good|0)+(st.fakesSkipped|0)+(st.cracksSkipped|0);
 const all=ok+(st.miss|0)+(st.fakesHit|0)+(st.cracksHit|0);
 return all?ok/all:1;
}
export function bellsFor(stats,win){
 if(!win)return 0;const r=hitRate(stats||{});
 if(r>=.9&&Number(stats?.hpLeftPct)>50)return 3;
 return r>=.7?2:1;
}

// ---------------------------------------------------------------- pure duel state machine
// createDuel → state. tick(state,now) and press(state,rail,now) mutate it and return events for the view:
// {type:"phrase",index,notes} {type:"call",i,note} {type:"countin"} {type:"beat",i,note}
// {type:"judge",i,rail,result:"perfect"|"good"|"miss"|"forgiven",dmg?,heal?} {type:"fakeHit"|"crackHit"|"fakeSkip"|"crackSkip",i,rail}
// {type:"tap",rail,ignored:true} {type:"chord",dmg} {type:"phraseEnd",chord} {type:"end",win}
// {type:"tone",tone,value?,once?} whenever an equipped tone actually changes something (the view's cue).
// opts.toneCap lifts the 3-tone cap (finale only); opts.once makes every tone fire at most once in the duel.
export function createDuel({tier=1,loadout=[],seed=1,foeHp,now=0,lead=1600,toneCap=3,once=false,mercy=0,rule=null,edges=null,twist=null}={}){
 tier=Math.max(0,Math.min(3,tier|0));const rl=duelRule(rule);if(rl.noMercy)mercy=0;
 const edgeL=edgeList(edges),edge=duelEdge(edgeL),catMax=CAT_HP+edge.catHp;
 const foeMax=Number(foeHp)>0?Number(foeHp):FOE_HP[tier];
 const cap=toneCap==null||!Number.isFinite(Number(toneCap))?3:Math.max(0,Math.min(TONE_IDS.length,Number(toneCap)|0));
 const s={tier,rule:rl,mercy:Math.max(0,mercy|0),loadout:new Set([...new Set((loadout||[]).filter(t=>TONE_IDS.includes(t)))].slice(0,cap)),once:!!once,spent:new Set(),rng:makeRng(seed),
  twist:twistId(twist),prevNotes:null,eclipsed:false,
  edges:edgeL,edge,forgiveLeft:edge.forgive,shieldLeft:edge.crackShield,marked:false,
  foeMax,foeHp:foeMax,catMax,catHp:catMax,index:-1,phrase:null,nextT0:now+lead,
  speedNext:false,rootNext:false,chords:0,over:false,win:null,startT:now,lastT:now,chordAt:[],
  stats:{perfect:0,good:0,miss:0,chords:0,fakesSkipped:0,fakesHit:0,cracksSkipped:0,cracksHit:0,hpLeftPct:100}};
 return s;
}
// A tone is live while equipped and, in a one-time echo duel, not yet spent.
const has=(s,t)=>s.loadout.has(t)&&!(s.once&&s.spent?.has(t));
export const toneLive=has;
function fire(s,ev,tone,value){const e={type:"tone",tone};if(value!=null)e.value=value;if(s.once){s.spent.add(tone);e.once=true;}ev.push(e);}
export function beatMs(s,index){
 let mul=s.tier>=1?1+Math.min(.12,index*.015):1;  // the duel tightens a little each phrase
 if(s.speedNext)mul*=SPEED_UP;
 if(s.rootNext)mul*=ROOT_SLOW;
 mul*=s.rule?.pace||1;
 mul*=s.edge?.pace||1;
 mul*=twistPace(s.twist,index);
 return 60000/(BPM[s.tier]*mul);
}
function newPhrase(s,t0){
 const index=s.index+1,raw=generatePhrase(s.tier,s.rng,index),shaped=s.tier>=1&&s.twist?applyTwist(raw,s.twist,index,s.rng,{tier:s.tier,prev:s.prevNotes}):raw;
 const notes=hotLast(applyRule(shaped,s.rule,index,s.rng),s.twist),beat=beatMs(s,index),n=notes.length,reverse=s.tier>=1&&twistReverse(s);
 s.prevNotes=notes.map(x=>({...x}));
 s.speedNext=false;s.rootNext=false;s.index=index;
 const respT0=t0+(n+1)*beat;                       // n call beats, one count-in beat, then the response
 s.phrase={index,notes,n,beat,t0,respT0,endT:respT0+n*beat,called:0,countIn:false,ticked:0,reverse,
  results:new Array(n).fill(null),forgiven:false,clean:true};
 return {type:"phrase",index,notes,...(reverse?{reverse:true}:{})};
}
export const beatTime=(p,i)=>p.respT0+i*p.beat;
// Tiers 2-3 hide the called keys while you answer (memory); a showKeys edge keeps them for the first phrases.
export const keysShown=(s,index)=>s.tier<2||index<(s.edge?.showKeys|0);
export function phaseOf(s,now){
 const p=s.phrase;if(s.over)return"over";if(!p||now<p.t0)return"lead";
 if(now<p.t0+p.n*p.beat)return"call";if(now<p.respT0-p.beat*.25)return"count";return"response";
}
// A hidden tab or a stalled frame should not turn into a burst of misses: push the timeline forward.
export function shiftTime(s,dt){s.nextT0+=dt;const p=s.phrase;if(p){p.t0+=dt;p.respT0+=dt;p.endT+=dt;}}

function hurtCat(s,v,ev){s.catHp=Math.max(0,s.catHp-v);s.stats.hpLeftPct=Math.round(s.catHp/s.catMax*100);checkEnd(s,ev);}
function healCat(s,v){s.catHp=Math.min(s.catMax,s.catHp+v);s.stats.hpLeftPct=Math.round(s.catHp/s.catMax*100);}
function hitFoe(s,v,ev){s.foeHp=Math.max(0,s.foeHp-v);checkEnd(s,ev);}
function checkEnd(s,ev){
 if(s.over)return;
 if(s.foeHp<=0){s.over=true;s.win=true;}else if(s.catHp<=0){s.over=true;s.win=false;}
 if(s.over)ev.push({type:"end",win:s.win});
}
function miss(s,i,ev){
 const p=s.phrase,rail=p.notes[i].rail;
 if(has(s,"gale")&&!p.forgiven){p.forgiven=true;p.results[i]="forgiven";ev.push({type:"judge",i,rail,result:"forgiven"});fire(s,ev,"gale");return;}
 if(s.forgiveLeft>0){s.forgiveLeft--;const by=edgeFor(s,"forgive");p.results[i]="forgiven";ev.push({type:"judge",i,rail,result:"forgiven",by});ev.push({type:"edge",id:by,effect:"forgive"});return;}
 p.results[i]="miss";p.clean=false;s.stats.miss++;
 const dmg=missDamage(s.tier,s.mercy);
 ev.push({type:"judge",i,rail,result:"miss",hurt:dmg});hurtCat(s,dmg,ev);
}
function resolveTrick(s,i,hit,ev){
 const p=s.phrase,x=p.notes[i];
 if(x.kind==="fake"){
  p.results[i]=hit?"fakeHit":"fakeSkip";
  if(hit){p.clean=false;s.stats.fakesHit++;s.foeHp=Math.min(s.foeMax,s.foeHp+DMG.fake);ev.push({type:"fakeHit",i,rail:x.rail,heal:DMG.fake});}
  else{s.stats.fakesSkipped++;const dmg=has(s,"mirror")?DMG.mirror:0;ev.push({type:"fakeSkip",i,rail:x.rail,dmg});if(dmg){fire(s,ev,"mirror",dmg);hitFoe(s,dmg,ev);}}
 }else{
  p.results[i]=hit?"crackHit":"crackSkip";
  if(hit&&s.shieldLeft>0){s.shieldLeft--;p.clean=false;s.stats.cracksHit++;const by=edgeFor(s,"crackShield");ev.push({type:"crackHit",i,rail:x.rail,hurt:0,shielded:by});ev.push({type:"edge",id:by,effect:"crackShield"});}
  else if(hit){p.clean=false;s.stats.cracksHit++;ev.push({type:"crackHit",i,rail:x.rail,hurt:DMG.crack});hurtCat(s,DMG.crack,ev);}
  else{s.stats.cracksSkipped++;ev.push({type:"crackSkip",i,rail:x.rail});}
 }
}
function endPhrase(s,ev){
 const p=s.phrase,chord=p.clean&&p.notes.every((x,i)=>x.kind!=="note"||["perfect","good","forgiven"].includes(p.results[i]));
 if(chord){
  s.chords++;s.stats.chords++;
  const lantern=has(s,"lantern"),star=has(s,"star")&&s.chords%3===0,root=has(s,"root");
  let dmg=DMG.chord;if(lantern)dmg*=1.5;if(star)dmg*=2;dmg*=s.edge?.chordMul||1;dmg=Math.round(dmg);
  s.chordAt.push(Math.max(0,(p.endT-s.startT)/1000));
  ev.push({type:"chord",dmg,count:s.chords});
  if(lantern)fire(s,ev,"lantern");if(star)fire(s,ev,"star");
  if((s.edge?.chordMul||1)>1)ev.push({type:"edge",id:edgeFor(s,"chordMul"),effect:"chordMul"});
  const mend=Math.min(s.edge?.chordHeal|0,s.catMax-s.catHp);if(mend>0){healCat(s,mend);ev.push({type:"edge",id:edgeFor(s,"chordHeal"),effect:"chordHeal",value:mend});}
  if(root){s.rootNext=true;fire(s,ev,"root");}
  hitFoe(s,dmg,ev);
 }
 if(p.notes.some(x=>x.speed))s.speedNext=true;
 ev.push({type:"phraseEnd",chord,index:p.index});
 s.nextT0=p.endT+p.beat;s.phrase=null;
}
export function tick(s,now){
 const ev=[];if(s.over)return ev;s.lastT=Math.max(s.lastT||0,now);
 if(!s.phrase){if(now<s.nextT0)return ev;ev.push(newPhrase(s,s.nextT0));if(s.phrase.reverse&&!s.eclipsed){s.eclipsed=true;ev.push({type:"twist",id:"eclipse"});}}
 const p=s.phrase;
 // eclipse: the call lights the dots from the right (i counts down); the response still runs left to right.
 while(p.called<p.n&&now>=p.t0+p.called*p.beat){const i=p.reverse?p.n-1-p.called:p.called;ev.push({type:"call",i,note:p.notes[i]});p.called++;}
 if(!p.countIn&&now>=p.t0+p.n*p.beat){p.countIn=true;const keep=s.tier>=2&&keysShown(s,p.index);ev.push({type:"countin",...(keep?{keys:true}:{})});
  if(keep&&!s.marked){s.marked=true;ev.push({type:"edge",id:edgeFor(s,"showKeys"),effect:"showKeys"});}}
 // keys:true = a showKeys edge keeps the called keys on the dots this phrase (cued once per duel)
 while(p.ticked<p.n&&now>=beatTime(p,p.ticked)){ev.push({type:"beat",i:p.ticked,note:p.notes[p.ticked]});p.ticked++;}
 for(let i=0;i<p.n&&!s.over;i++){
  if(p.results[i])continue;const x=p.notes[i],late=now-beatTime(p,i);
  if(x.kind==="note"){if(late>WINDOW.good*winScale(s))miss(s,i,ev);}
  else if(late>WINDOW.ignore)resolveTrick(s,i,false,ev);
 }
 if(!s.over&&now>=p.endT&&p.results.every(Boolean))endPhrase(s,ev);
 return ev;
}
export function press(s,rail,now){
 const ev=[],p=s.phrase;
 if(s.over||!p||p.called<p.n)return[{type:"tap",rail,ignored:true}];
 // the nearest response beat (answered or not); taps far from every beat are ignored
 let best=-1,bd=Infinity;for(let i=0;i<p.n;i++){const d=Math.abs(now-beatTime(p,i));if(d<bd){bd=d;best=i;}}
 if(best<0||bd>WINDOW.ignore||p.results[best])return[{type:"tap",rail,ignored:true}];
 const x=p.notes[best];
 if(x.kind!=="note"){
  if(x.rail!==rail)return[{type:"tap",rail,ignored:true}]; // a different rail on a trick beat: forgiven silently
  resolveTrick(s,best,true,ev);return ev;
 }
 const r=x.rail===rail?judge(now-beatTime(p,best),winScale(s)):"miss";
 if(r==="miss"){miss(s,best,ev);return ev;}
 p.results[best]=r;s.stats[r]++;
 // a one-time Tide waits for a perfect that can actually heal
 const dmg=DMG[r],heal=r==="perfect"&&has(s,"tide")&&!(s.once&&s.catHp>=s.catMax)?DMG.tide:0,healed=Math.min(heal,s.catMax-s.catHp);
 ev.push({type:"judge",i:best,rail,result:r,dmg,heal});
 if(heal)healCat(s,heal);
 if(healed>0)fire(s,ev,"tide",healed); // a full cat gains nothing: no cue
 hitFoe(s,dmg,ev);
 return ev;
}
export function resultOf(s){return{win:!!s.win,mercy:s.mercy|0,...(s.twist?{twist:s.twist}:{}),...(s.edges?.length?{edges:s.edges.map(e=>e.id)}:{}),bells:bellsFor(s.stats,!!s.win),stats:{...s.stats},chordAt:[...(s.chordAt||[])],elapsed:Math.max(0,((s.lastT||0)-(s.startT||0))/1000)};}

// ---------------------------------------------------------------- view (browser only below)
const zh=()=>globalThis.window?.MorrowwishI18n?.get?.()==="zh";
const T={
 line:["听它唱，然后按节拍敲回去","Listen, then ring it back on the beat"],
 listen:["听……","Listen…"],turn:["到你了！","Your turn!"],ready:["准备……","Get ready…"],
 cat:["你的猫","Your cat"],phrase:["第 {n} 句","Phrase {n}"],
 perfect:["完美","Perfect"],good:["不错","Good"],miss:["失误","Miss"],forgiven:["风音护住","Gale forgives"],spared:["护住了","Spared"],shielded:["挡下了","Blocked"],
 chord:["和弦！","Chord!"],fake:["假","Fake"],crack:["裂","Cracked"],speed:["加速","Faster"],
 fakeHit:["假音！它回血了","Fake! It healed"],crackHit:["裂音！好疼","Cracked! Ouch"],skipped:["躲开","Dodged"],
 hintFake:["低沉的假音别跟着敲","Don't follow the low fake note"],hintCrack:["裂音别敲，跳过它","Skip the cracked note"],
 hintSpeed:["这句之后会加快","The next phrase is faster"],
 hintReverse:["星蚀！它从右往左唱了——你仍从左往右敲","Eclipse! It sings right to left now — still ring left to right"],
 win:["胜利","Victory"],lose:["再来一次","Try again"],cont:["继续","Continue"],retry:["再试","Retry"],gentle:["再试时铃声会放轻：失误伤害 {a} → {b}","Next try is gentler: a miss hurts {a} → {b}"],paused:["暂停中","Paused"],
 stats:["完美 {p} · 不错 {g} · 失误 {m} · 和弦 {c}","Perfect {p} · Good {g} · Miss {m} · Chords {c}"],
 bells:["铃","bells"],
 tones:TONE_NAMES
};
const tr=(pair,vars)=>{let t=pair[zh()?0:1];for(const k in vars||{})t=t.replace("{"+k+"}",vars[k]);return t;};

let current=null,cssDone=false,audio=null;
export function isDuelOpen(){return!!current;}
export function isSetupOpen(){return!!current?.handle?.setupOpen;}

async function loadAudio(){
 if(audio)return audio;
 try{audio=await import("../resonance/echo-audio.mjs?v=vip-story-10");}catch{audio={chime(){},chord(){},unlockEcho(){}};}
 return audio;
}
function ring(rail,{fake=false,cracked=false,volume=.8}={}){
 const r=RAILS[rail];if(!r||!audio)return;
 audio.chime(r.note,{rate:r.rate*(fake?.75:1),cracked,volume:fake?volume*.7:volume});
}
function tickSound(){audio?.chime?.("e5",{rate:2,volume:.07});}
function injectCss(){
 if(cssDone||typeof document==="undefined")return;cssDone=true;
 if(document.querySelector("link[data-sb-duel-css]"))return;
 const l=document.createElement("link");l.rel="stylesheet";l.dataset.sbDuelCss="1";
 l.href=new URL("../../css/ring-back.css?v=vip-duel-6",import.meta.url).href;document.head.appendChild(l);
}
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};

export function startDuel(opts={}){
 if(current)current.stop();
 injectCss();loadAudio();
 const host=opts.host||document.getElementById("stage")||document.body;
 const foe=opts.foe||{name:["回声","Echo"]};
 const foeName=Array.isArray(foe.name)?tr(foe.name):String(foe.name||"");
 const tier=Math.max(0,Math.min(3,opts.tier|0));
 let seed=Number.isFinite(opts.seed)?opts.seed:(Date.now()&0xffffff),attempts=1,rule=duelRule(opts.rule),ruleLabel=Array.isArray(opts.rule?.label)?opts.rule.label:null,mercy=rule.noMercy?0:Math.max(0,opts.mercy|0);
 let s=null,last=0,raf=0,ended=false,unlocked=false,paused=false,seenTricks=new Set(),loadout=opts.loadout||[],setupOpen=false;
 const twist=twistId(opts.twist),twistT=twist?TWIST_TEXT[twist]:null;
 const edges=edgeList(opts.edges);let edgeCard=false; // edgeCard: the setup card already showed the ally edges
 const timers=new Set();const later=(fn,ms)=>{const t=setTimeout(()=>{timers.delete(t);fn();},ms);timers.add(t);};

 // ---- DOM
 const root=el("div","sbd");root.id="sb-duel";root.dataset.tier=String(tier);if(opts.region)root.dataset.region=opts.region;
 root.setAttribute("role","application");root.setAttribute("aria-label",foeName);
 const top=el("div","sbd-top");
 const foeBox=el("div","sbd-foe");
 if(foe.portrait){const img=el("img","sbd-portrait");img.src=foe.portrait;img.alt="";foeBox.appendChild(img);}
 const foeInfo=el("div","sbd-info");const foeLabel=el("div","sbd-name",foeName);
 const foeBar=el("div","sbd-bar sbd-bar-foe");const foeFill=el("div","sbd-fill");foeBar.appendChild(foeFill);
 foeInfo.append(foeLabel,foeBar);foeBox.appendChild(foeInfo);
 const catBox=el("div","sbd-cat");const catLabel=el("div","sbd-name",tr(T.cat));
 const catBar=el("div","sbd-bar sbd-bar-cat");const catFill=el("div","sbd-fill");catBar.appendChild(catFill);
 const meta=el("div","sbd-meta");const counter=el("span","sbd-count");const chips=el("span","sbd-tones");
 meta.append(counter,chips);catBox.append(catLabel,catBar,meta);
 top.append(foeBox,catBox);
 const line=el("div","sbd-line",tr(T.line));
 const status=el("div","sbd-status",tr(T.ready));
 const dots=el("div","sbd-dots");
 const cue=el("div","sbd-cue");cue.setAttribute("aria-live","polite");
 const railsBox=el("div","sbd-rails");
 const rails=RAILS.map((r,i)=>{
  const d=el("div","sbd-rail");d.dataset.rail=String(i);
  const word=el("div","sbd-word");const tag=el("div","sbd-tag");const name=el("div","sbd-note",r.name);
  const pad=el("button","sbd-pad");pad.type="button";pad.tabIndex=-1;pad.textContent=r.key;pad.setAttribute("aria-label",r.key+" "+r.name);
  d.append(word,tag,name,pad);railsBox.appendChild(d);
  d.addEventListener("pointerdown",e=>{e.preventDefault();input(i,e.timeStamp);});
  return{d,word,tag,pad};
 });
 const banner=el("div","sbd-banner");
 const endCard=el("div","sbd-end");
 root.append(top,line,status,dots,cue,railsBox,banner,endCard);
 host.appendChild(root);

 const pct=(v,m)=>Math.max(0,Math.min(100,v/m*100))+"%";
 let shown="";
 function bars(){const k=s.foeHp+"/"+s.catHp;if(k===shown)return;shown=k;
  foeFill.style.width=pct(s.foeHp,s.foeMax);catFill.style.width=pct(s.catHp,s.catMax);catBar.classList.toggle("low",s.catHp<=30);}
 function flash(cls,ms=260){return(elm)=>{elm.classList.remove(cls);void elm.offsetWidth;elm.classList.add(cls);later(()=>elm.classList.remove(cls),ms);};}
 const lit=flash("lit",280),pulse=flash("cue",300),hit=flash("hit",200),dotOn=flash("now",240);
 function word(rail,text,kind){const w=rails[rail]?.word;if(!w)return;w.textContent=text;w.className="sbd-word show "+kind;later(()=>{if(w.textContent===text)w.className="sbd-word";},650);}
 function showBanner(text,kind){banner.textContent=text;banner.className="sbd-banner show "+(kind||"");later(()=>{banner.className="sbd-banner";},900);}
 function setStatus(t,kind){status.textContent=t;status.className="sbd-status "+(kind||"");}
 function renderChips(){chips.replaceChildren(...(ruleLabel?[(c=>{c.dataset.rule="1";return c;})(el("span","sbd-chip sbd-chip-rule",tr(ruleLabel)))]:[]),
  ...(twistT?[(c=>{c.dataset.twist=twist;c.title=tr(twistT.text);return c;})(el("span","sbd-chip sbd-chip-twist",tr(twistT.label)))]:[]),
  ...edges.map(e=>{const c=el("span","sbd-chip sbd-chip-edge",tr(e.label));c.dataset.edge=e.id;c.title=tr(e.text);return c;}),
  ...[...s.loadout].map(t=>{const c=el("span","sbd-chip",tr(T.tones[t]));c.dataset.tone=t;return c;}));}
 const chipFlash=flash("fire",700);
 function toneCue(evs){
  const fired=evs.filter(e=>e.type==="tone"||e.type==="edge");if(!fired.length)return;
  for(const e of fired){const c=[...chips.children].find(x=>e.type==="edge"?x.dataset.edge===e.id:x.dataset.tone===e.tone);if(c){chipFlash(c);if(e.once)c.classList.add("spent");}}
  const text=cueLine(fired,zh(),edges);cue.textContent=text;cue.className="sbd-cue show";
  later(()=>{if(cue.textContent===text){cue.textContent="";cue.className="sbd-cue";}},1400);
 }
 function buildDots(notes){
  const showAhead=has(s,"mirror");
  dots.replaceChildren(...notes.map(x=>{const d=el("span","sbd-dot");if(showAhead&&x.kind==="fake"){d.classList.add("fake");d.textContent=tr(T.fake);}return d;}));
  rails.forEach(r=>{r.tag.textContent="";r.d.classList.remove("fake","crack");});
 }
 // tier 0-1 keep the called keys visible during the response; tier 2-3 hide them (memory), tricks stay marked.
 function dotCall(i,x){
  const d=dots.children[i];if(!d)return;dotOn(d);
  d.classList.add("called");
  if(x.kind==="fake"){d.classList.add("fake");d.textContent=tr(T.fake);}
  else if(x.kind==="crack"){d.classList.add("crack");d.textContent=tr(T.crack);}
  else d.textContent=RAILS[x.rail].key;
  if(x.speed)d.classList.add("speed");
 }
 function dotsForResponse(){
  const keep=!s.phrase||keysShown(s,s.phrase.index);
  [...dots.children].forEach((d,i)=>{const x=s.phrase?.notes[i];d.classList.remove("ok","bad");if(!keep&&x?.kind==="note")d.textContent="";});
 }
 function dotResult(i,good){const d=dots.children[i];if(d)d.classList.add(good?"ok":"bad");}

 function handle(evs){
  for(const e of evs){
   switch(e.type){
    case"phrase":{
     counter.textContent=tr(T.phrase,{n:e.index+1});buildDots(e.notes);
     root.classList.toggle("two",tier===0&&e.index===0);
     setStatus(tr(T.listen),"listen");
     const hints=[];
     for(const k of["fake","crack"])if(e.notes.some(x=>x.kind===k)&&!seenTricks.has(k)){seenTricks.add(k);hints.push(tr(k==="fake"?T.hintFake:T.hintCrack));}
     if(e.notes.some(x=>x.speed)&&!seenTricks.has("speed")){seenTricks.add("speed");hints.push(tr(T.hintSpeed));}
     if(e.reverse&&!seenTricks.has("reverse")){seenTricks.add("reverse");hints.unshift(tr(T.hintReverse));root.classList.add("reverse");}
     line.textContent=hints.length?hints.join(" · "):tr(T.line);line.classList.toggle("hint",!!hints.length);
     break;}
    case"call":{
     const x=e.note,r=rails[x.rail];lit(r.d);dotCall(e.i,x);
     r.d.classList.toggle("fake",x.kind==="fake");r.d.classList.toggle("crack",x.kind==="crack");
     r.tag.textContent=x.kind==="fake"?tr(T.fake):x.kind==="crack"?tr(T.crack):x.speed?tr(T.speed):"";
     ring(x.rail,{fake:x.kind==="fake",cracked:x.kind==="crack"});
     later(()=>{r.d.classList.remove("fake","crack");r.tag.textContent="";},s.phrase?s.phrase.beat*.9:500);
     break;}
    case"countin":setStatus(tr(T.turn),"turn");dotsForResponse();tickSound();break;
    case"beat":{
     const d=dots.children[e.i];if(d)dotOn(d);
     if(tier===0&&e.note.kind==="note")pulse(rails[e.note.rail].d);
     tickSound();break;}
    case"judge":{
     const good=e.result!=="miss";word(e.rail,tr(e.by&&e.result==="forgiven"?T.spared:T[e.result]),e.result);dotResult(e.i,good);
     if(e.result==="miss")hit(catBar);else if(e.result!=="forgiven")hit(foeBar);
     break;}
    case"fakeHit":word(e.rail,tr(T.fakeHit),"miss");dotResult(e.i,false);break;
    case"crackHit":if(e.shielded){word(e.rail,tr(T.shielded),"skip");dotResult(e.i,false);break;}word(e.rail,tr(T.crackHit),"miss");dotResult(e.i,false);hit(catBar);break;
    case"fakeSkip":case"crackSkip":word(e.rail,tr(T.skipped),"skip");dotResult(e.i,true);break;
    case"chord":showBanner(tr(T.chord)+" +"+e.dmg,"chord");audio?.chord?.();hit(foeBar);break;
    case"phraseEnd":if(!s.over)setStatus(tr(T.listen),"listen");break;
    case"end":later(()=>showEnd(),650);break;
   }
  }
  toneCue(evs);
  bars();
 }
 function input(rail,stamp){
  if(ended||!s||paused||setupOpen)return;
  if(!unlocked){unlocked=true;audio?.unlockEcho?.();loadAudio().then(a=>a.unlockEcho?.());}
  const now=performance.now(),t=Number.isFinite(stamp)&&stamp>0&&Math.abs(stamp-now)<500?stamp:now;
  if(s.over)return;
  const evs=press(s,rail,t);
  const trick=evs.find(e=>e.type==="crackHit");
  ring(rail,{cracked:!!trick});
  pulse(rails[rail].d);
  handle(evs.filter(e=>e.type!=="tap"));
 }
 function onKey(e){
  if(!current||current.root!==root)return;
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  const k=(e.key||"").toLowerCase();
  const i=["q","w","e","r"].indexOf(k)>=0?["q","w","e","r"].indexOf(k):["1","2","3","4"].indexOf(k);
  if(e.key==="Tab")return;
  e.stopPropagation();e.stopImmediatePropagation?.();
  // the setup card: Enter/Space start the duel unless a card button has focus (its own click does it)
  if(setupOpen&&(e.key==="Enter"||e.key===" ")&&!(e.target?.closest?.(".sbd-setup button"))){e.preventDefault();if(!e.repeat)startFromSetup();return;}
  if(i<0)return; // other keys stay silent for the game but keep their default (Enter/Space on end buttons)
  e.preventDefault();if(e.repeat)return;
  input(i,e.timeStamp);
 }
 function onKeyUp(e){
  if(!current||current.root!==root||e.ctrlKey||e.metaKey||e.altKey)return;
  if(["q","w","e","r","1","2","3","4"].includes((e.key||"").toLowerCase())){e.stopPropagation();e.stopImmediatePropagation?.();e.preventDefault();}
 }
 function frame(){
  raf=requestAnimationFrame(frame);
  const now=performance.now();
  if(paused){if(last)shiftTime(s,now-last);last=now;return;} // menu open: the beat waits
  if(last&&now-last>250)shiftTime(s,now-last-16); // tab hidden or a long stall: pause, don't punish
  last=now;
  if(!s.over)handle(tick(s,now));
 }
 function showEnd(){
  if(!s.over)return;
  const res=resultOf(s);
  endCard.replaceChildren();
  const h=el("div","sbd-end-title",res.win?tr(T.win)+" · "+"●".repeat(res.bells)+"○".repeat(3-res.bells):tr(T.lose));
  const st=el("div","sbd-end-stats",tr(T.stats,{p:s.stats.perfect,g:s.stats.good,m:s.stats.miss,c:s.stats.chords}));
  const row=el("div","sbd-end-row");
  const a=missDamage(tier,mercy),b2=missDamage(tier,mercy+1),gentle=!res.win&&b2<a?el("div","sbd-end-gentle",tr(T.gentle,{a,b:b2})):null;
  if(!res.win){const rb=el("button","sbd-btn sbd-retry",tr(T.retry));rb.type="button";rb.addEventListener("click",retry);row.appendChild(rb);}
  if(!res.win&&Array.isArray(opts.skip)){const sb=el("button","sbd-btn sbd-skip",tr(opts.skip));sb.type="button";sb.addEventListener("click",()=>finish({...res,skipped:true}));row.appendChild(sb);}
  const cb=el("button","sbd-btn sbd-continue",tr(T.cont));cb.type="button";cb.addEventListener("click",()=>finish(res));row.appendChild(cb);
  endCard.append(h,st,...(gentle?[gentle]:[]),row);endCard.classList.add("show");root.classList.add("ended");
  setStatus("", "");
  (res.win?cb:row.firstChild).focus?.({preventScroll:true});
 }
 function begin(){
  // No card showed the ally edges (no tones owned): say them on the duel line, with a longer lead to read them.
  // Same for a guardian's twist: it is said once before the first phrase.
  const say=(twistT||edges.length)&&!edgeCard?[...(twistT?[tr(twistT.text)]:[]),...edgeLines(edges,zh())].join(" · "):"";
  s=createDuel({tier,loadout,seed,foeHp:foe.hp,now:performance.now(),toneCap:opts.toneCap,once:!!opts.once,mercy,rule,edges,twist,...(say?{lead:3600}:{})});
  seenTricks=new Set();last=0;shown="";endCard.classList.remove("show");endCard.replaceChildren();root.classList.remove("ended","two","reverse");
  dots.replaceChildren();counter.textContent="";cue.textContent="";cue.className="sbd-cue";setStatus(tr(T.ready),"");line.textContent=say||tr(T.line);line.classList.toggle("hint",!!say);
  if(say)edgeCard=true; // once per duel: a retry starts on the usual line
  renderChips();bars();
  if(handleObj)handleObj.state=s;
 }
 function retry(){attempts++;if(!rule.noMercy)mercy++;seed=(seed+7919)>>>0;begin();}
 function finish(res){
  if(ended)return;
  const out={...res,retry:attempts>1};
  cleanup();
  try{opts.onEnd?.(out);}catch(err){console.error(err);}
 }
 function cleanup(){
  ended=true;cancelAnimationFrame(raf);for(const t of timers)clearTimeout(t);timers.clear();
  window.removeEventListener("keydown",onKey,true);window.removeEventListener("keyup",onKeyUp,true);
  root.remove();if(current&&current.root===root)current=null;
 }
 // ---- bell setup card (opts.setup: {slots, tones:[owned ids], picked()->ids, toggle(id)->{ok,reason,cost}, cost(id)->chimes})
 // or, for the finale's last fight, the echo card (opts.setup: {echo:true, tones:[every owned id]}): one line, no choices.
 const setup=opts.setup&&typeof opts.setup==="object"?opts.setup:null;
 let card=null;
 function showSetup(){
  setupOpen=true;root.dataset.setup="1";
  card=el("div","sbd-setup");card.setAttribute("role","dialog");card.setAttribute("aria-label",foeName);
  const box=el("div","sbd-setup-box");
  const head=el("div","sbd-setup-foe",foeName);const slotsEl=el("div","sbd-setup-slots");
  const list=el("div","sbd-setup-list");const note=el("div","sbd-setup-note");note.setAttribute("aria-live","polite");
  const start=el("button","sbd-btn sbd-start",tr(SETUP_TEXT.start));start.type="button";start.addEventListener("click",startFromSetup);
  // Ally edges from earlier story choices: one bordered line each, under the foe name.
  const edgeEl=edges.length?(()=>{const w=el("div","sbd-setup-edges");w.append(el("div","sbd-setup-edges-head",tr(EDGE_TEXT.head)),...edges.map(e=>{const d=el("div","sbd-setup-edge",tr(e.text));d.dataset.edge=e.id;return d;}));edgeCard=true;return w;})():null;
  const edgeBox=edgeEl?[edgeEl]:[];if(twistT&&!setup.echo)edgeCard=true;
  if(setup.echo){
   card.classList.add("sbd-echo");
   box.append(head,...edgeBox,el("div","sbd-echo-line",echoLine(setup.tones,zh())),el("div","sbd-setup-note",tr(ECHO_TEXT.once)),start);
   card.appendChild(box);root.appendChild(card);start.focus?.({preventScroll:true});return;
  }
  const max=Math.max(1,setup.slots|0||2);
  function paint(msg){
   const rows=setupRows(setup.tones,setup.picked?.()||[]),n=rows.filter(r=>r.on).length;
   slotsEl.textContent=slotLine(n,max,zh())+(max<3?" · "+tr(SETUP_TEXT.lv5):"");
   list.replaceChildren(...rows.map(r=>{
    const b=el("button","sbd-tone"+(r.on?" on":""));b.type="button";b.dataset.tone=r.id;b.setAttribute("aria-pressed",String(r.on));
    const fee=r.on?0:Number(setup.cost?.(r.id))|0;
    b.append(el("span","sbd-tone-name",tr(r.name)+" · "+tr(r.on?SETUP_TEXT.on:SETUP_TEXT.off)+(fee?" · "+tr(SETUP_TEXT.cost,{n:fee}):"")),el("span","sbd-tone-text",tr(r.duel)));
    b.addEventListener("click",()=>{const res=setup.toggle?.(r.id)||{ok:false};
     paint(res.ok?"":res.reason==="full"?tr(SETUP_TEXT.full):res.reason==="save"?tr(SETUP_TEXT.save):res.reason==="chimes"?tr(SETUP_TEXT.chimes,{n:res.cost|0||1}):"");
     list.querySelector('[data-tone="'+r.id+'"]')?.focus?.({preventScroll:true});});
    return b;}));
   note.textContent=msg||tr(SETUP_TEXT.tap);
  }
  paint("");
  const ruleEl=Array.isArray(opts.rule?.text)?el("div","sbd-setup-rule",tr(opts.rule.text)):null;
  const twistEl=twistT?(()=>{const d=el("div","sbd-setup-twist",tr(twistT.text));d.dataset.twist=twist;return d;})():null;
  box.append(head,...(twistEl?[twistEl]:[]),...(ruleEl?[ruleEl]:[]),...edgeBox,slotsEl,list,note,start);card.appendChild(box);root.appendChild(card);
  start.focus?.({preventScroll:true});
 }
 function startFromSetup(){
  if(!setupOpen||ended)return;
  setupOpen=false;delete root.dataset.setup;
  const picks=setup?.echo?setup.tones:setup?.picked?.();if(Array.isArray(picks))loadout=picks.slice();
  card?.remove();card=null;go();
 }
 function go(){begin();raf=requestAnimationFrame(frame);}
 let pauseText="";
 const handleObj={stop(){if(!ended)cleanup();},state:null,get setupOpen(){return setupOpen;},
  pause(){if(ended||paused||s?.over)return;paused=true;root.classList.add("paused");pauseText=status.textContent;setStatus(tr(T.paused),"paused");},
  resume(){if(!paused)return;paused=false;root.classList.remove("paused");if(!ended&&!s?.over)setStatus(pauseText||tr(T.listen),"listen");},
  get paused(){return paused;}};
 window.addEventListener("keydown",onKey,true);window.addEventListener("keyup",onKeyUp,true);
 current={root,stop:handleObj.stop,handle:handleObj};
 if(setup&&Array.isArray(setup.tones)&&setup.tones.length)showSetup();else go();
 return handleObj;
}

if(typeof window!=="undefined")window.StarbellRingBack={startDuel,isDuelOpen,isSetupOpen,beatTime,state:()=>current?.handle?.state||null,paused:()=>!!current?.handle?.paused};
