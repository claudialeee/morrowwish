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
export const DMG=Object.freeze({perfect:10,good:6,chord:15,miss:12,crack:15,fake:8,tide:3,mirror:4,tideGood:3,rootHeal:5,echo:8,starCost:5,galePerfect:6});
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
// Every tone is a trade-off (a gain and a price): Gale forgives but blunts Perfects, Star pays only on a streak,
// Lantern punishes a miss twice, Root slows the beat but feeds the foe, Tide heals but weakens Goods, Mirror pays for
// skipped fakes but doubles the heal of a rung one.
export const DUEL_TEXT=Object.freeze({
 tide:Object.freeze(["完美回 3 血；不错只打 3","Perfect heals 3; a Good hits only 3"]),
 root:Object.freeze(["和弦后下句放慢，它回 5 血","After a chord: slower phrase, foe heals 5"]),
 lantern:Object.freeze(["和弦 +50%；失误连下一句也断","Chords +50%; a miss breaks the next one too"]),
 gale:Object.freeze(["每句原谅一次失误；完美只打 6","Forgives a miss per phrase; Perfects hit 6"]),
 mirror:Object.freeze(["假音标出、躲开反伤；敲中回双倍","Fakes shown, skips hurt it, hits heal it 2x"]),
 star:Object.freeze(["第三个连续和弦翻倍，其余 −5","3rd chord in a row x2; other chords -5"])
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
 tide:Object.freeze(["潮音 +{v}","Tide +{v}"]),root:Object.freeze(["根音：慢一句，它+{v}","Root: slower, foe +{v}"]),
 lantern:Object.freeze(["灯音：和弦 +50%","Lantern: chord +50%"]),gale:Object.freeze(["风音：这次失误不算","Gale: miss forgiven"]),
 mirror:Object.freeze(["镜音 +{v}","Mirror +{v}"]),star:Object.freeze(["星音：和弦翻倍","Star: chord doubled"])
});
// The price, when it is paid ({type:"tone",tone,cost:true}).
export const TONE_COST=Object.freeze({
 lantern:Object.freeze(["灯音：上句失误，这句和弦断了","Lantern: last miss broke this chord"]),
 mirror:Object.freeze(["镜音：敲中假音，它回 {v}","Mirror: fake rung, it heals {v}"])
});
export const cueText=(e,zh)=>{const t=e?.cost?TONE_COST[e?.tone]:TONE_CUE[e?.tone];return t?fill(pick(t,zh),{v:e.value|0}):"";};
// The finale's last fight hears every tone the player earned, each one once (GAMEPLAY.md "ending callback").
export const ECHO_TEXT=Object.freeze({
 lead:Object.freeze(["你走过的每一种铃音都来回应：","Every tone you earned answers: "]),
 once:Object.freeze(["每一种在这场对决里回响一次；平时的代价这里不算","Each one echoes once in this duel; their usual prices are off here"])
});
export const echoLine=(ids,zh)=>pick(ECHO_TEXT.lead,zh)+TONE_ORDER.filter(id=>knownTones(ids).includes(id)).map(id=>toneName(id,zh)).join(zh?"、":", ");
// An ally edge firing ({type:"edge",id,effect,value?}): its cue (or its label) from the duel's edge list.
export const edgeCue=(e,edges,zh)=>{const d=(edges||[]).find(x=>x?.id===e?.id);const pair=d?(e.effect==="duetEnd"?LUNA_JOINS:Array.isArray(d.cue)?d.cue:d.label):null;return Array.isArray(pair)?fill(pick(pair,zh),{v:e.value|0}):"";};
export const cueLine=(evs,zh,edges=[])=>[...new Set((evs||[]).map(e=>e?.type==="tone"?cueText(e,zh):e?.type==="edge"?edgeCue(e,edges,zh):"").filter(Boolean))].join(" · ");
// The ally-edge block on the setup / echo card (and on the duel line when there is no card).
export const EDGE_TEXT=Object.freeze({head:Object.freeze(["你之前的选择，这一战还记得：","Your earlier choices carry into this fight:"])});
export const edgeLines=(edges,zh)=>edgeList(edges).map(e=>pick(e.text,zh));
// The setup card names the foe's tricks up front, so the loadout is a plan (appeal §2): from its tier, its guardian
// rule and a trial rule. ids in order; trickLine words them.
export function foeTricks(tier,twist=null,rule=null){
 const t=Math.max(0,Math.min(3,tier|0)),r=rule&&typeof rule==="object"?duelRule(rule):NO_RULE,out=[];
 if(t>=3||r.decoy||(t>=1&&twistId(twist)==="mimic"))out.push("fake");
 if(t>=2||r.crackEvery)out.push("crack");
 if(t>=3)out.push("speed");
 if(r.pace>1)out.push("pace");if(r.window<1)out.push("window");
 return out;
}
export const TRICK_TEXT=Object.freeze({
 lead:Object.freeze(["它会用：","Its tricks: "]),none:Object.freeze(["它不耍花招：照着敲回就好","No tricks: just ring it back"]),
 fake:Object.freeze(["假音（别跟着敲；可敲回声翻倍）","fakes (don't ring them; echo for x2)"]),crack:Object.freeze(["裂音（跳过）","cracked notes (skip)"]),
 speed:Object.freeze(["加速（下句更快）","speed-ups (next phrase faster)"]),pace:Object.freeze(["更快的节拍","a faster beat"]),window:Object.freeze(["更窄的判定","tighter timing"])
});
// tier: the fight's top tier (a guardian's last verse), so the card plans for the whole fight.
export const trickLine=(tier,twist,rule,zh)=>{const ids=foeTricks(tier,twist,rule);
 if(ids.length)return pick(TRICK_TEXT.lead,zh)+ids.map(id=>pick(TRICK_TEXT[id],zh)).join(zh?"、":", ");
 return twistId(twist)?pick(TRICK_TEXT.lead,zh)+pick(TWIST_TEXT[twistId(twist)].label,zh):pick(TRICK_TEXT.none,zh);};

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
 const free=()=>notes.map((x,i)=>i>0&&x.kind==="note"&&!x.speed&&!x.gap&&!x.shadow?i:-1).filter(i=>i>0);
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
// notes that do no harm; duet 0..2 (Luna answers the first note(s) of every phrase herself); duetEnd 0..2 (the same, but only
// from the phrase that can end the fight: Luna joins for the closing phrase). Missing or unknown edges change nothing.
export const NO_EDGE=Object.freeze({window:1,pace:1,forgive:0,showKeys:0,duet:0,duetEnd:0,chordMul:1,catHp:0,chordHeal:0,crackShield:0});
// duetEnd: the most one phrase deals played clean (every real note Perfect, then the chord with the edges' chordMul).
// About how many phrases (this one included) a clean answer needs to win: the lines-left hint.
export const phrasesLeft=(s,notes)=>{const real=Math.max(1,notes.filter(x=>x.kind==="note").length),win=Math.ceil(s.foeHp/Math.max(1,phraseMax(s,notes))),lose=Math.ceil(s.catHp/Math.max(1,real*missDamage(s.tier,s.mercy)));return Math.max(1,Math.min(win,lose));};
export const phraseMax=(s,notes)=>notes.filter(x=>x.kind==="note").length*DMG.perfect+Math.round(DMG.chord*(s.edge?.chordMul||1));
export const LUNA_JOINS=Object.freeze(["这一仗，我们两个一起扛","This fight, we carry together"]);
const clampN=(v,lo,hi,d)=>{const n=Number(v);return Number.isFinite(n)?Math.max(lo,Math.min(hi,n)):d;};
const pairOf=p=>Array.isArray(p)&&p.length>=2&&typeof p[0]==="string"&&typeof p[1]==="string"?[p[0],p[1]]:null;
export function edgeList(edges){
 const seen=new Set();
 return (Array.isArray(edges)?edges:[]).filter(e=>e&&typeof e==="object"&&typeof e.id==="string"&&e.id&&pairOf(e.label)&&e.fx&&typeof e.fx==="object"&&!seen.has(e.id)&&seen.add(e.id))
  .map(e=>({id:e.id,label:pairOf(e.label),text:pairOf(e.text)||pairOf(e.label),cue:pairOf(e.cue),fx:{...e.fx}}));
}
export function duelEdge(edges){
 const list=edgeList(edges);if(!list.length)return NO_EDGE;
 let window=1,pace=1,forgive=0,showKeys=0,duet=0,duetEnd=0,chordMul=1,catHp=0,chordHeal=0,crackShield=0;
 for(const {fx} of list){window*=clampN(fx.window,1,1.25,1);pace*=clampN(fx.pace,.9,1.1,1);forgive+=clampN(fx.forgive,0,2,0)|0;showKeys+=clampN(fx.showKeys,0,3,0)|0;duet+=clampN(fx.duet,0,2,0)|0;duetEnd+=clampN(fx.duetEnd,0,2,0)|0;
  chordMul*=clampN(fx.chordMul,1,1.5,1);catHp+=clampN(fx.catHp,0,20,0)|0;chordHeal+=clampN(fx.chordHeal,0,5,0)|0;crackShield+=clampN(fx.crackShield,0,2,0)|0;}
 return Object.freeze({window:Math.min(1.25,window),pace:Math.max(.9,Math.min(1.1,pace)),forgive:Math.min(2,forgive),showKeys:Math.min(3,showKeys),duet:Math.min(2,duet),duetEnd:Math.min(2,duetEnd),chordMul:Math.min(1.5,chordMul),catHp:Math.min(20,catHp),chordHeal:Math.min(5,chordHeal),crackShield:Math.min(2,crackShield)});
}
// The edge that pays for an effect (its id goes on the {type:"edge"} event, so the view can name the ally).
const NEUTRAL=Object.freeze({window:1,pace:1,chordMul:1});
const edgeFor=(s,key)=>s.edges.find(e=>Number.isFinite(Number(e.fx[key]))&&Number(e.fx[key])!==(NEUTRAL[key]??0))?.id||null;
// easy (the opening only): a first-time player gets a wider timing window and a slower beat.
export const EASY=Object.freeze({window:1.6,beat:1.25,foeHp:160});
const winScale=s=>(s.rule?.window||1)*(s.edge?.window||1)*(s.easy?EASY.window:1);

// Guardian rules (opts.twist, one per guardian, duel-integration GUARDIAN_TWISTS), each taken from its region's story,
// so every region's fight asks the player to think about something different. Same 4 rails; tiers 1-3 only.
//  mimic  (Mockingtongue)  from phrase 2 one fake copies the rail of the real note just before it: the copy is the lie.
//  swap   (Rootsleep)      "Paths turn. Roots don't." From phrase 2, two rails swap places halfway through the call.
//                          Q/W/E/R stay on the positions; the note (name and colour) moves. Answer the note you heard.
//  shadow (Lantern City)   about 1 in 3 call notes (never the first) shows only a dim shadow: no light, no key. Listen.
//  wind   (Skyspine)       from phrase 2 the response beats drift: each beat comes a little earlier (or later) than the
//                          last. Follow the tick, not your own count.
//  mirror (Moonmirror)     ring the call back reversed (last heard, first rung). On one beat a false reflection rings the
//                          forward note; ignore it.
//  gap    (Starfall)       from phrase 2 one call note is silent and unlit; it is the note at the same spot in the
//                          phrase before. Remember it.
export const TWIST_IDS=Object.freeze(["mimic","swap","shadow","wind","mirror","gap"]);
export const TWIST_TEXT=Object.freeze({
 mimic:Object.freeze({label:Object.freeze(["学舌","Mimic"]),text:Object.freeze(["学舌：它会把前一声再学一遍——第二声是假音","Mimic: it repeats the note before — the copy is a fake"])}),
 swap:Object.freeze({label:Object.freeze(["路会转","Paths turn"]),text:Object.freeze(["路会转，根不会：唱到一半两条轨换位置，按音名敲，别按位置","Paths turn, roots don't: two rails swap mid-call. Ring the note, not the spot"])}),
 shadow:Object.freeze({label:Object.freeze(["影音","Shadow notes"]),text:Object.freeze(["影音：有几声只亮一道暗影、不显示按键——用耳朵听","Shadow notes: some notes show only a dim shadow and no key. Listen"])}),
 wind:Object.freeze({label:Object.freeze(["侧风","Crosswind"]),text:Object.freeze(["侧风：回敲的节拍会一拍比一拍提前或推后，跟着嘀嗒声敲","Crosswind: the answer beats drift earlier or later. Follow the tick"])}),
 mirror:Object.freeze({label:Object.freeze(["镜中回声","Mirror"]),text:Object.freeze(["镜中回声：倒着敲回（最后听到的最先敲）；顺着响的倒影别理","Mirror: ring it back reversed (last heard, first rung). Ignore the forward reflection"])}),
 gap:Object.freeze({label:Object.freeze(["记忆缺口","Memory gap"]),text:Object.freeze(["记忆缺口：有一声不响也不亮，它和上一句同一位置的音一样","Memory gap: one note is silent and dark. It is the same as that spot in the last phrase"])})
});
export const twistId=t=>TWIST_IDS.includes(t)?t:null;
// A wild fight in a guardian's region sings the same rule at a light dose (opts.light): only every other phrase
// (the 2nd, 4th, ...), so it teaches the rule before the guardian asks for it on every phrase.
export const TWIST_LIGHT=Object.freeze({label:Object.freeze(["·轻"," (light)"]),text:Object.freeze(["（轻：每隔一句才出现）"," (light: every other phrase)"])});
export function twistText(twist,light=false){const t=twistId(twist);if(!t)return null;const x=TWIST_TEXT[t];if(!light)return x;
 return Object.freeze({label:Object.freeze(x.label.map((l,i)=>l+TWIST_LIGHT.label[i])),text:Object.freeze(x.text.map((l,i)=>l+TWIST_LIGHT.text[i]))});}
const realAt=(notes,from=1)=>notes.map((x,i)=>i>=from&&x.kind==="note"?i:-1).filter(i=>i>=0);
// notes: a generated phrase (mutated and returned); prev: the phrase before (for gap). Deterministic for one rng.
// swap and wind are timing/layout rules (newPhrase/tick), not note shapes; mirror is the reversed call (newPhrase).
export function applyTwist(notes,twist,index,rng=Math.random,{prev=null}={}){
 const t=twistId(twist);if(!t||!Array.isArray(notes)||!notes.length)return notes;const n=notes.length;
 if(t==="mimic"){if(index>=1){const at=notes.map((x,i)=>i>=1&&x.kind==="note"&&!x.speed&&notes[i-1].kind==="note"?i:-1).filter(i=>i>0);
  const real=notes.filter(x=>x.kind==="note").length;if(at.length&&real>=3){const i=at[Math.floor(rng()*at.length)];notes[i]={rail:notes[i-1].rail,kind:"fake"};}}}
 else if(t==="shadow"){const at=realAt(notes);const k=Math.min(at.length-1,Math.max(1,Math.round(n/3)));
  for(let j=0;j<k;j++){const i=at.splice(Math.floor(rng()*at.length),1)[0];notes[i].shadow=true;}}
 else if(t==="gap"){if(index>=1&&Array.isArray(prev)){const at=realAt(notes).filter(i=>i<prev.length&&prev[i]?.kind==="note");
  if(at.length){const i=at[Math.floor(rng()*at.length)];notes[i].rail=prev[i].rail;notes[i].gap=true;}}}
 return notes;
}
// Crosswind: ms each response beat drifts from the one before (sign alternates at random; 8% of a beat).
export const WIND_DRIFT=.08;
// Swap: the pair of positions that trade places this phrase (from phrase 2), at call note floor(n/2).
function swapPair(rng){const a=Math.floor(rng()*4);let b=Math.floor(rng()*3);if(b>=a)b++;return[a,b];}
// Keyboard and pads stay on positions; a rail (a note) can move. railAt: the rail now at a position.
export const railAt=(s,pos)=>Array.isArray(s?.layout)?s.layout[pos]??pos:pos;
export const posOf=(s,rail)=>Array.isArray(s?.layout)?s.layout.indexOf(rail):rail;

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
export function bellsFor(stats,win,goal=null){
 if(!win)return 0;const r=hitRate(stats||{});
 if(r>=.9&&Number(stats?.hpLeftPct)>50)return goalMet(stats,goal)?3:2;
 return r>=.7?2:1;
}
// A guardian's bell goal (opts.goal, duel-integration GUARDIAN_GOAL): its third bell also needs the risk taken and won,
// e.g. {need:1} = land at least one echo x2. have = echoes already landed in earlier verses of the same fight.
export function goalMet(stats,goal){if(!goal||!(Number(goal.need)>0))return true;return (Number(stats?.echoes)|0)+(Number(goal.have)|0)>=Number(goal.need);}
export const GOAL_TEXT=Object.freeze({
 soon:Object.freeze(["第三个铃：等假音出现时，会教你怎么拿","3rd bell: you'll learn how when a fake note appears"]),
 card:Object.freeze(["第三个铃：至少敲中一次回声 ×2（有假音的句子，最后一拍再敲假音那条轨）","3rd bell: land at least one echo x2 (on a phrase with a fake, ring the fake's rail on the extra last beat)"]),
 missed:Object.freeze(["差一次回声 ×2，第三个铃没响","No echo x2 landed, so the 3rd bell stayed silent"]),
 chip:Object.freeze(["第三铃：回声×2","Bell 3: echo x2"])
});

// ---------------------------------------------------------------- pure duel state machine
// createDuel → state. tick(state,now) and press(state,rail,now) mutate it and return events for the view:
// {type:"phrase",index,notes,reverse?,drift?,echo?,luna?} {type:"call",i,note} {type:"countin"} {type:"beat",i,note}
// {type:"judge",i,rail,result:"perfect"|"good"|"miss"|"forgiven",dmg?,heal?,fooled?} {type:"fakeHit"|"crackHit"|"fakeSkip"|"crackSkip",i,rail}
// {type:"tap",rail,ignored:true} {type:"chord",dmg,echo?} {type:"phraseEnd",chord} {type:"end",win}
// {type:"tone",tone,value?,once?,cost?} whenever an equipped tone actually changes something (the view's cue).
// Guardian rules: {type:"swap",pos:[a,b],layout} {type:"reflect",i,rail}. Duet: {type:"duet",i,rail,dmg}.
// Echo note: {type:"echoBeat"} {type:"echo",ok,rail,hurt?}. Demo phrase (phrase event demo:true): {type:"demo"|"demoSkip",i,rail}.
// opts.toneCap lifts the 3-tone cap (finale only); opts.once makes every tone fire at most once in the duel.
export function createDuel({tier=1,loadout=[],seed=1,foeHp,now=0,lead=1600,toneCap=3,once=false,mercy=0,rule=null,edges=null,twist=null,light=false,demo=false,goal=null,easy=false,practice=false,safe=false,maxBells=4,startBells=2}={}){
 tier=Math.max(0,Math.min(3,tier|0));const rl=duelRule(rule);if(rl.noMercy)mercy=0;
 const edgeL=edgeList(edges),edge=duelEdge(edgeL),catMax=CAT_HP+edge.catHp;
 const foeMax=Number(foeHp)>0?Number(foeHp):easy&&tier>=1?EASY.foeHp:FOE_HP[tier]; // the easy first fight is short (playbook B5: 20-90 s)
 const cap=toneCap==null||!Number.isFinite(Number(toneCap))?3:Math.max(0,Math.min(TONE_IDS.length,Number(toneCap)|0));
 const s={tier,rule:rl,mercy:Math.max(0,mercy|0),loadout:new Set([...new Set((loadout||[]).filter(t=>TONE_IDS.includes(t)))].slice(0,cap)),once:!!once,spent:new Set(),rng:makeRng(seed),
  twist:twistId(twist),light:!!light&&!!twistId(twist),demo:!!demo&&!!twistId(twist)&&!light&&tier>=1,goal:goal&&Number(goal.need)>0?{need:Number(goal.need)|0,have:Number(goal.have)|0}:null,easy:!!easy,practice:!!practice,safe:!!safe,maxBells:Math.max(1,Math.min(4,maxBells|0||4)),startBells:Math.max(1,Math.min(4,startBells|0||2)),repractice:false,cleared:false,prevNotes:null,layout:[0,1,2,3],streak:0,lanternBreak:-1,
  edges:edgeL,edge,forgiveLeft:edge.forgive,shieldLeft:edge.crackShield,marked:false,
  foeMax,foeHp:foeMax,catMax,catHp:catMax,index:-1,phrase:null,nextT0:now+lead,
  speedNext:false,rootNext:false,chords:0,over:false,win:null,startT:now,lastT:now,chordAt:[],
  stats:{perfect:0,good:0,miss:0,chords:0,fakesSkipped:0,fakesHit:0,cracksSkipped:0,cracksHit:0,echoes:0,hpLeftPct:100}};
 return s;
}
// A tone is live while equipped and, in a one-time echo duel, not yet spent.
const has=(s,t)=>s.loadout.has(t)&&!(s.once&&s.spent?.has(t));
// A standing price (Tide's Good, Gale's Perfect, Star's other chords) only applies in a normal duel. In the once-only finale a tone
// that never fires would keep charging for the whole fight, so earning more tones would make the ending slower.
const priced=(s,t)=>has(s,t)&&!s.once;
export const toneLive=has;
function fire(s,ev,tone,value,extra){const e={type:"tone",tone,...(extra||{})};if(value!=null)e.value=value;if(s.once&&!e.cost){s.spent.add(tone);e.once=true;}ev.push(e);}
export function beatMs(s,index){
 let mul=s.tier>=1?1+Math.min(.12,index*.015):1;  // the duel tightens a little each phrase
 if(s.speedNext)mul*=SPEED_UP;
 if(s.rootNext)mul*=ROOT_SLOW;
 mul*=s.rule?.pace||1;
 mul*=s.edge?.pace||1;
 const firstTimed=s.practice&&index===1?1.3:1; // director build note: the first timed phrase after the practice is 30% slower
 return 60000/(BPM[s.tier]*mul)*(s.easy?EASY.beat:1)*firstTimed;
}
// A guardian's first verse (opts.demo) opens with one slow demo phrase: the foe sings its twist, then the bell answers
// itself so the player sees and hears the rule once before they must answer. It deals and costs nothing.
export const DEMO_SLOW=1.5;
// Duet (a story edge, B-03 after "stop"): Luna answers the first note(s) of each phrase herself.
export const duetCount=(n,duet)=>duet>0?Math.min(duet|0,Math.max(1,Math.floor(n/2)-1)):0;
function newPhrase(s,t0){
 const index=s.index+1,tw=s.tier>=1&&(!s.light||index%2===1)?s.twist:null; // light: every other phrase
 const demo=s.demo&&index===0,ti=demo?1:index; // the demo plays the rule as it will be from phrase 2
 const practice=(s.practice&&index===0||s.repractice)&&!demo; // opts.practice: the first phrase (and, in a safe duel, the one after an untouched phrase) waits for each tap
 s.repractice=false;
 const two=s.easy?!s.cleared:s.tier===0&&index===0; // easy: 2 bells until a timed phrase is cleared (GAME-CRAFT D3)
 const lanes=practice&&index===0?1:two?Math.min(s.startBells,s.maxBells):s.maxBells; // director B3: one bell more per step (1 -> 2 in the opening, 2 -> 3 in fight 1, 3 -> 4 in fight 2)
 const gen=generatePhrase(s.tier,s.rng,two?0:index),raw=lanes<4?gen.map(x=>({...x,rail:x.rail%lanes})):gen,shaped=tw?applyTwist(raw,tw,ti,s.rng,{prev:demo?raw.map(x=>({...x})):s.prevNotes}):raw;
 const notes=practice?shaped.map(x=>({rail:x.rail,kind:"note"})):applyRule(shaped,s.rule,index,s.rng),beat=beatMs(s,index)*(demo?DEMO_SLOW:1),n=notes.length;
 // (before prevNotes, mirror reflect and Luna's beats are read from the phrase) A bell goal must be reachable: until the fight has offered one echo, a real phrase without a fake gets one.
 if(!demo&&s.goal&&!s.goalChance&&s.tier>=1&&index>=1&&!notes.some(x=>x.kind==="fake")){const at=realAt(notes).filter(i=>!notes[i].gap&&!notes[i].shadow&&!notes[i].speed);if(at.length&&notes.filter(x=>x.kind==="note").length>=3){const i=at[Math.floor(s.rng()*at.length)];notes[i]={rail:notes[i].rail,kind:"fake"};}}
 s.prevNotes=notes.map(x=>({...x}));
 s.speedNext=false;s.rootNext=false;s.index=index;
 const reverse=tw==="mirror";
 const drift=tw==="wind"&&ti>=1?(s.rng()<.5?-1:1)*WIND_DRIFT*beat:0;
 const swap=tw==="swap"&&ti>=1&&n>=2?{at:Math.max(1,Math.floor(n/2)),pos:swapPair(s.rng),done:false}:null;
 let reflect=null;
 if(reverse){const at=[];for(let i=0;i<n;i++)if(notes[i].kind==="note"&&notes[n-1-i].rail!==notes[i].rail)at.push(i);
  if(at.length){const i=at[Math.floor(s.rng()*at.length)];reflect={i,rail:notes[n-1-i].rail};}}
 // duetEnd: Luna joins on the phrase that can end the fight (the foe's HP is at most what this phrase deals played clean:
 // every real note Perfect plus the chord), and once she has joined she stays.
 const late=!demo&&!(s.edge?.duet|0)&&(s.edge?.duetEnd|0)>0&&(s.lunaJoined||s.foeHp<=phraseMax(s,notes)),joins=late&&!s.lunaJoined;if(late)s.lunaJoined=true;
 const luna=demo?[]:realAt(notes,0).slice(0,duetCount(n,late?s.edge.duetEnd|0:s.edge?.duet|0)).filter((i,k)=>i===k);  // only a leading run
 const fakes=notes.map((x,i)=>x.kind==="fake"?i:-1).filter(i=>i>=0);
 const echo=!demo&&s.tier>=1&&fakes.length?{rail:notes[fakes[fakes.length-1]].rail,done:false,ok:null}:null;if(echo)s.goalChance=true;
 const respT0=t0+(n+1)*beat;                       // n call beats, one count-in beat, then the response
 s.phrase={index,notes,n,beat,drift,t0,respT0,endT:respT0+n*(beat+drift),called:0,countIn:false,ticked:0,reverse,swap,reflect,luna,echo,echoTicked:false,demo,practice,next:0,
  results:new Array(n).fill(null),forgiven:false,clean:true};
 return {type:"phrase",index,notes,lanes,...(two?{two:true}:{}),...(demo?{demo:true}:{}),...(practice?{practice:true}:{}),...(reverse?{reverse:true}:{}),...(drift?{drift:Math.sign(drift)}:{}),...(echo?{echo:true}:{}),...(luna.length?{luna:[...luna]}:{}),...(joins&&luna.length?{lunaJoins:true}:{})};
}
// Response beat i (a Crosswind phrase drifts each beat by p.drift ms). beatTime(p,n) is the echo-note slot.
export const beatTime=(p,i)=>p.respT0+i*(p.beat+(p.drift||0));
// Tiers 2-3 hide the called keys while you answer (memory); a showKeys edge keeps them for the first phrases.
export const keysShown=(s,index)=>s.tier<2||index-(s.demo&&index>0?1:0)<(s.edge?.showKeys|0); // the demo phrase does not use up a showKeys phrase
export function phaseOf(s,now){
 const p=s.phrase;if(s.over)return"over";if(!p||now<p.t0)return"lead";
 if(now<p.t0+p.n*p.beat)return"call";if(now<p.respT0-p.beat*.25)return"count";return"response";
}
// A hidden tab or a stalled frame should not turn into a burst of misses: push the timeline forward.
export function shiftTime(s,dt){s.nextT0+=dt;const p=s.phrase;if(p){p.t0+=dt;p.respT0+=dt;p.endT+=dt;}}

function hurtCat(s,v,ev){if(s.safe)return; // opts.safe (the opening): a miss costs the chord, never HP
 s.catHp=Math.max(0,s.catHp-v);s.stats.hpLeftPct=Math.round(s.catHp/s.catMax*100);checkEnd(s,ev);}
function healCat(s,v){s.catHp=Math.min(s.catMax,s.catHp+v);s.stats.hpLeftPct=Math.round(s.catHp/s.catMax*100);}
function hitFoe(s,v,ev){s.foeHp=Math.max(0,s.foeHp-v);checkEnd(s,ev);}
function checkEnd(s,ev){
 if(s.over)return;
 if(s.foeHp<=0){s.over=true;s.win=true;}else if(s.catHp<=0){s.over=true;s.win=false;}
 if(s.over)ev.push({type:"end",win:s.win});
}
function miss(s,i,ev,fooled=false){
 const p=s.phrase,rail=p.notes[i].rail;
 if(has(s,"gale")&&!p.forgiven){p.forgiven=true;p.results[i]="forgiven";ev.push({type:"judge",i,rail,result:"forgiven"});fire(s,ev,"gale");return;}
 if(s.forgiveLeft>0){s.forgiveLeft--;const by=edgeFor(s,"forgive");p.results[i]="forgiven";ev.push({type:"judge",i,rail,result:"forgiven",by});ev.push({type:"edge",id:by,effect:"forgive"});return;}
 p.results[i]="miss";p.clean=false;s.stats.miss++;
 if(has(s,"lantern"))s.lanternBreak=p.index+1; // Lantern's price: a miss breaks the next phrase's chord too
 const dmg=missDamage(s.tier,s.mercy);
 ev.push({type:"judge",i,rail,result:"miss",hurt:dmg,...(fooled?{fooled:true}:{})});hurtCat(s,dmg,ev);
}
function resolveTrick(s,i,hit,ev){
 const p=s.phrase,x=p.notes[i];
 if(x.kind==="fake"){
  p.results[i]=hit?"fakeHit":"fakeSkip";
  if(hit){p.clean=false;s.stats.fakesHit++;const heal=has(s,"mirror")?DMG.fake*2:DMG.fake;s.foeHp=Math.min(s.foeMax,s.foeHp+heal);ev.push({type:"fakeHit",i,rail:x.rail,heal});if(heal>DMG.fake)fire(s,ev,"mirror",heal,{cost:true});}
  else{s.stats.fakesSkipped++;const dmg=has(s,"mirror")?DMG.mirror:0;ev.push({type:"fakeSkip",i,rail:x.rail,dmg});if(dmg){fire(s,ev,"mirror",dmg);hitFoe(s,dmg,ev);}}
 }else{
  p.results[i]=hit?"crackHit":"crackSkip";
  if(hit&&s.shieldLeft>0){s.shieldLeft--;p.clean=false;s.stats.cracksHit++;const by=edgeFor(s,"crackShield");ev.push({type:"crackHit",i,rail:x.rail,hurt:0,shielded:by});ev.push({type:"edge",id:by,effect:"crackShield"});}
  else if(hit){p.clean=false;s.stats.cracksHit++;ev.push({type:"crackHit",i,rail:x.rail,hurt:DMG.crack});hurtCat(s,DMG.crack,ev);}
  else{s.stats.cracksSkipped++;ev.push({type:"crackSkip",i,rail:x.rail});}
 }
}
// Luna's duet beat: she rings it herself (a Good's damage); it never counts in your stats.
function lunaAnswers(s,i,ev){const p=s.phrase;p.results[i]="perfect";ev.push({type:"duet",i,rail:p.notes[i].rail,dmg:DMG.good});hitFoe(s,DMG.good,ev);}
function endPhrase(s,ev){
 const p=s.phrase;
 if(p.demo){ev.push({type:"phraseEnd",chord:false,index:p.index,demo:true});s.nextT0=p.endT+p.beat;s.phrase=null;return;}
 let chord=p.clean&&p.notes.every((x,i)=>x.kind!=="note"||["perfect","good","forgiven"].includes(p.results[i]));
 if(chord&&has(s,"lantern")&&s.lanternBreak===p.index){chord=false;fire(s,ev,"lantern",null,{cost:true});}
 if(chord){
  s.chords++;s.stats.chords++;s.streak++;
  const lantern=has(s,"lantern"),star=has(s,"star")&&s.streak%3===0,root=has(s,"root"),echo=!!p.echo?.ok;
  // Star's price: the chords that are not a 3rd in a row deal 5 less
  let dmg=DMG.chord;if(priced(s,"star")&&!star)dmg-=DMG.starCost;if(lantern)dmg*=1.5;if(star)dmg*=2;dmg*=s.edge?.chordMul||1;if(echo)dmg*=2;dmg=Math.round(dmg);
  s.chordAt.push(Math.max(0,(p.endT-s.startT)/1000));
  ev.push({type:"chord",dmg,count:s.chords,...(echo?{echo:true}:{})});
  if(lantern)fire(s,ev,"lantern");if(star)fire(s,ev,"star");
  if((s.edge?.chordMul||1)>1)ev.push({type:"edge",id:edgeFor(s,"chordMul"),effect:"chordMul"});
  const mend=Math.min(s.edge?.chordHeal|0,s.catMax-s.catHp);if(mend>0){healCat(s,mend);ev.push({type:"edge",id:edgeFor(s,"chordHeal"),effect:"chordHeal",value:mend});}
  hitFoe(s,dmg,ev);
  // Root's price: the slower phrase comes with the foe healing 5
  if(root){s.rootNext=true;fire(s,ev,"root",DMG.rootHeal);if(!s.over)s.foeHp=Math.min(s.foeMax,s.foeHp+DMG.rootHeal);}
 }else s.streak=0;
 if(p.notes.some(x=>x.speed))s.speedNext=true;
 if(chord&&!p.practice)s.cleared=true; // the untimed practice does not open the other bells
 if(s.safe&&!p.practice&&(!p.touched||!chord))s.repractice=true; // safe duel: after an untouched or missed phrase the next one waits again, so a struggling player always gets through (stranger r19: no endless loop)
 ev.push({type:"phraseEnd",chord,index:p.index});
 s.nextT0=p.endT+p.beat;s.phrase=null;
}
const echoOpen=(s,p,now)=>!!p.echo&&!p.echo.done&&now<=p.endT+WINDOW.good*winScale(s);
export function tick(s,now){
 const ev=[];if(s.over)return ev;s.lastT=Math.max(s.lastT||0,now);
 if(!s.phrase){if(now<s.nextT0)return ev;const pe=newPhrase(s,s.nextT0);ev.push(pe);if(pe.lunaJoins)ev.push({type:"edge",id:edgeFor(s,"duetEnd"),effect:"duetEnd"});}
 const p=s.phrase;
 // mirror: the call lights the dots from the right (i counts down); the response still runs left to right.
 // swap: halfway through the call two rails trade positions (the layout stays that way).
 while(p.called<p.n&&now>=p.t0+p.called*p.beat){
  if(p.swap&&!p.swap.done&&p.called===p.swap.at){p.swap.done=true;const [a,b]=p.swap.pos,L=s.layout;[L[a],L[b]]=[L[b],L[a]];ev.push({type:"swap",pos:[a,b],layout:[...L]});}
  const i=p.reverse?p.n-1-p.called:p.called;ev.push({type:"call",i,note:p.notes[i]});p.called++;}
 if(!p.countIn&&now>=p.t0+p.n*p.beat){p.countIn=true;const keep=s.tier>=2&&!p.demo&&keysShown(s,p.index);ev.push({type:"countin",...(keep?{keys:true}:{}),...(p.drift?{drift:Math.sign(p.drift)}:{})});
  if(keep&&!s.marked){s.marked=true;ev.push({type:"edge",id:edgeFor(s,"showKeys"),effect:"showKeys"});}}
 // keys:true = a showKeys edge keeps the called keys on the dots this phrase (cued once per duel)
 // Practice: no clock in the response. Beat k lights when note k is next; nothing is missed by waiting.
 if(p.practice){if(p.countIn&&now>=p.respT0&&p.ticked===p.next&&p.next<p.n){ev.push({type:"beat",i:p.next,note:p.notes[p.next],wait:true});p.ticked++;}
  if(p.next>=p.n&&p.results.every(Boolean))endPhrase(s,ev);return ev;}
 while(p.ticked<p.n&&now>=beatTime(p,p.ticked)){const i=p.ticked;ev.push({type:"beat",i,note:p.notes[i]});
  if(p.reflect?.i===i)ev.push({type:"reflect",i,rail:p.reflect.rail});
  if(p.luna.includes(i)&&!p.results[i]&&!s.over)lunaAnswers(s,i,ev);
  if(p.demo&&!p.results[i]){const x=p.notes[i];p.results[i]=x.kind==="note"?"perfect":x.kind==="fake"?"fakeSkip":"crackSkip";ev.push({type:x.kind==="note"?"demo":"demoSkip",i,rail:x.rail});}
  p.ticked++;}
 for(let i=0;i<p.n&&!s.over;i++){
  if(p.results[i])continue;const x=p.notes[i],late=now-beatTime(p,i);
  if(x.kind==="note"){if(late>WINDOW.good*winScale(s))miss(s,i,ev);}
  else if(late>WINDOW.ignore)resolveTrick(s,i,false,ev);
 }
 if(!s.over&&p.echo&&!p.echoTicked&&now>=p.endT){p.echoTicked=true;ev.push({type:"echoBeat"});}
 if(!s.over&&now>=p.endT&&p.results.every(Boolean)&&!echoOpen(s,p,now))endPhrase(s,ev);
 return ev;
}
export function press(s,rail,now){
 const ev=[],p=s.phrase;
 if(p)p.touched=true;
 if(s.over||!p||p.called<p.n||p.demo)return[{type:"tap",rail,ignored:true}];
 if(p.practice){if(p.ticked<=p.next||p.next>=p.n)return[{type:"tap",rail,ignored:true}];const i=p.next,x=p.notes[i];
  if(x.rail!==rail)return[{type:"practiceWrong",i,rail,want:x.rail}]; // no HP lost: the lit bell keeps waiting
  p.results[i]="perfect";s.stats.perfect++;p.next++;if(p.next>=p.n)p.endT=now;ev.push({type:"judge",i,rail,result:"perfect",dmg:DMG.perfect,heal:0,practice:true});hitFoe(s,DMG.perfect,ev);return ev;}
 // The optional echo note (a phrase with a fake): one beat after the last answer, ring the fake's rail.
 // Right: this phrase's chord doubles. Wrong rail: it hurts. Not ringing it: nothing happens.
 if(p.echo&&!p.echo.done&&p.results.every(Boolean)&&Math.abs(now-p.endT)<=WINDOW.good*winScale(s)){
  p.echo.done=true;
  if(rail===p.echo.rail){p.echo.ok=true;s.stats.echoes++;ev.push({type:"echo",ok:true,rail});}
  else{p.echo.ok=false;ev.push({type:"echo",ok:false,rail,hurt:DMG.echo});hurtCat(s,DMG.echo,ev);}
  return ev;
 }
 // the nearest response beat (answered or not); taps far from every beat are ignored
 let best=-1,bd=Infinity;for(let i=0;i<p.n;i++){const d=Math.abs(now-beatTime(p,i));if(d<bd){bd=d;best=i;}}
 if(best<0||bd>WINDOW.ignore||p.results[best])return[{type:"tap",rail,ignored:true}];
 const x=p.notes[best];
 if(x.kind!=="note"){
  if(x.rail!==rail)return[{type:"tap",rail,ignored:true}]; // a different rail on a trick beat: forgiven silently
  resolveTrick(s,best,true,ev);return ev;
 }
 const r=x.rail===rail?judge(now-beatTime(p,best),winScale(s)):"miss";
 if(r==="miss"){miss(s,best,ev,p.reflect?.i===best&&p.reflect.rail===rail);return ev;}
 p.results[best]=r;s.stats[r]++;
 // a one-time Tide waits for a perfect that can actually heal; Tide's price: a Good hits for less
 // Gale's price: a Perfect hits like a Good
 const tide=has(s,"tide"),dmg=r==="good"&&priced(s,"tide")?DMG.tideGood:r==="perfect"&&priced(s,"gale")?DMG.galePerfect:DMG[r],heal=r==="perfect"&&tide&&!(s.once&&s.catHp>=s.catMax)?DMG.tide:0,healed=Math.min(heal,s.catMax-s.catHp);
 ev.push({type:"judge",i:best,rail,result:r,dmg,heal});
 if(heal)healCat(s,heal);
 if(healed>0)fire(s,ev,"tide",healed); // a full cat gains nothing: no cue
 hitFoe(s,dmg,ev);
 return ev;
}
export function resultOf(s){return{win:!!s.win,mercy:s.mercy|0,...(s.twist?{twist:s.twist}:{}),...(s.edges?.length?{edges:s.edges.map(e=>e.id)}:{}),bells:s.safe&&s.win?3:bellsFor(s.stats,!!s.win,s.goal),rawBells:s.safe&&s.win?3:bellsFor(s.stats,!!s.win),stats:{...s.stats},chordAt:[...(s.chordAt||[])],elapsed:Math.max(0,((s.lastT||0)-(s.startT||0))/1000)};}

// ---------------------------------------------------------------- view (browser only below)
const zh=()=>globalThis.window?.MorrowwishI18n?.get?.()==="zh";
const T={
 line:["听它唱，然后按节拍敲回去","Listen, then ring it back on the beat"],
 listen:["听……","Listen…"],turn:["到你了！","Your turn!"],ready:["准备……","Get ready…"],
 cat:["你的猫","Your cat"],next:["下一句……","Next…"],coachWide:["现在有四个铃了","Now there are four bells"],coachThree:["多了一个铃","One more bell now"],left:["还剩约 {k} 句","about {k} to go"],practice:["练习","Practice"],wait:["点亮着的铃","Tap the glowing bell"],notThis:["点亮着的那个","The glowing one"],tap:["点","Tap"],phrase:["第 {n} 句","Phrase {n}"],
 perfect:["准！","On beat!"],good:["不错","Good"],goodEarly:["早了","Early"],goodLate:["晚了","Late"],miss:["失误","Miss"],/* starbell-9d REFERENCES 1.1: every tap graded with a word */forgiven:["风音护住","Gale forgives"],spared:["护住了","Spared"],shielded:["挡下了","Blocked"],
 chord:["和弦！","Chord!"],fake:["假","Fake"],crack:["裂","Cracked"],speed:["加速","Faster"],
 fakeHit:["假音！它回血了","Fake! It healed"],crackHit:["裂音！好疼","Cracked! Ouch"],skipped:["躲开","Dodged"],
 hintFake:["低沉的假音别跟着敲","Don't follow the low fake note"],hintCrack:["裂音别敲，跳过它","Skip the cracked note"],
 hintSpeed:["这句之后会加快","The next phrase is faster"],
 hintReverse:["镜中回声：倒着敲回——最后听到的最先敲","Mirror: ring it back reversed — last heard, first rung"],
 hintReflect:["顺着响的那声是倒影，别理它","The forward ring is a false reflection: ignore it"],reflect:["倒影","Reflection"],fooled:["上了倒影的当","Fooled by the reflection"],
 hintSwap:["路转了！两条轨换了位置——按音名敲","Paths turned! Two rails swapped — ring the note, not the spot"],
 hintShadow:["暗影音：没亮也没按键，用耳朵听是哪个音","Shadow note: no light, no key — listen for which note"],
 hintGap:["记忆缺口：没响的那声＝上一句同一位置的音","Memory gap: the silent note = that spot in the last phrase"],
 hintEarly:["侧风：节拍越来越早","Crosswind: the beats come earlier and earlier"],hintLate:["侧风：节拍越来越晚","Crosswind: the beats come later and later"],
 hintEcho:["可选回声：最后一拍再敲假音那条轨，和弦翻倍；敲错扣血","Optional echo: on the extra last beat, ring the fake's rail to double the chord; wrong costs HP"],
 hintDuet:["暮铃先替你答每句的开头，你接着敲","Luna answers each phrase's opening; you ring the rest"],
 echoDot:["回","Echo"],echoOk:["回声！和弦 ×2","Echo! Chord x2"],echoBad:["回声敲错了","Wrong echo"],luna:["暮铃","Luna"],gapDot:["?","?"],
 echoChord:["和弦！回声 ×2","Chord! Echo x2"],
 coachListen:["先听，铃会亮","Listen. Watch the bells light"],
 coachWait:["点亮着的铃","Tap the glowing bell"],
 coachTimed:["圈合上时点","Tap when the ring closes"],
 coachTurn:["铃闪时点它","Tap each bell as it flashes"],
 coachHit:["对！跟着节拍","Yes! Keep the beat"],
 coachMiss:["不急，等圈合上","No rush. Wait for the ring"],
 coachChord:["一句全对＝和弦","Whole phrase right = chord"],
 demo:["示范","Demo"],demoLine:["示范：先听它怎么出招，再看铃怎么答——这句不用敲","Demo: hear its trick, then watch the bell answer. No need to ring this one"],demoWatch:["看铃怎么答……","Watch the answer…"],
 win:["胜利","Victory"],lose:["再来一次","Try again"],cont:["继续","Continue"],leave:["先撤退，回地图","Retreat to the map"],retry:["再试","Retry"],gentle:["再试时铃声会放轻：失误伤害 {a} → {b}","Next try is gentler: a miss hurts {a} → {b}"],paused:["暂停中","Paused"],memories:["回忆 {n}/{t}","Memories {n}/{t}"],whyHp:["你的猫要剩一半以上的血，才得 ●●●","Keep your cat above half HP for ●●●"],why:["铃跟上了 {r}%：七成得 ●●，九成得 ●●●","You kept up with {r}% of the bells: 70% gives ●●, 90% gives ●●●"],nextMemory:["下一段：","Next: "],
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
 try{audio=await import("../resonance/echo-audio.mjs?v=vip-story-45");}catch{audio={chime(){},chord(){},unlockEcho(){}};}
 return audio;
}
function ring(rail,{fake=false,cracked=false,volume=.8}={}){
 const r=RAILS[rail];if(!r||!audio)return;
 audio.chime(r.note,{rate:r.rate*(fake?.75:1),cracked,volume:fake?volume*.7:volume});
}
/* starbell-9d (REFERENCES section 1, move 1): each judged tap gets its word and its own sound at once. Display and sfx only. */
export function gradeCue(result,offMs){if(result==="perfect")return{word:"perfect",sfx:"bright"};if(result==="good")return{word:offMs>0?"goodLate":"goodEarly",sfx:"plain"};if(result==="miss")return{word:"miss",sfx:"crack"};return{word:result,sfx:"plain"};}
function tickSound(){audio?.chime?.("e5",{rate:2,volume:.07});}
function injectCss(){
 if(cssDone||typeof document==="undefined")return;cssDone=true;
 if(document.querySelector("link[data-sb-duel-css]"))return;
 const l=document.createElement("link");l.rel="stylesheet";l.dataset.sbDuelCss="1";
 l.href=new URL("../../css/ring-back.css?v=vip-duel-31",import.meta.url).href;document.head.appendChild(l);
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
 let s=null,last=0,raf=0,ended=false,demoDone=false,practiceDone=false,unlocked=false,paused=false,seenTricks=new Set(),loadout=opts.loadout||[],setupOpen=false;
 const twist=twistId(opts.twist),light=!!opts.light&&!!twist,twistT=twistText(twist,light);
 const planTier=Math.max(tier,Math.min(3,Number(opts.planTier)|0)); // a rising guardian: the card plans for its last verse
 const edges=edgeList(opts.edges);let edgeCard=false; // edgeCard: the setup card already showed the ally edges
 const touch=!!(globalThis.matchMedia?.("(pointer: coarse)")?.matches||globalThis.matchMedia?.("(hover: none)")?.matches||(globalThis.navigator?.maxTouchPoints|0)>0||((globalThis.innerWidth|0)>0&&(globalThis.innerWidth|0)<=600)); // a touch screen: pads say Tap, dots name the note (GAME-CRAFT F5/F6)
 const timers=new Set();const later=(fn,ms)=>{const t=setTimeout(()=>{timers.delete(t);fn();},ms);timers.add(t);};
 /* human pace (SPEC A3, PA 12-24): a banner or cue with words stays at least its reading time; one-word beat grades keep their beat (ACCEPTANCE N5) */
 const paceRt=text=>globalThis.SBPace?.rt?.(text)??2500,paceGuardMs=()=>globalThis.SBPace?.GUARD??500;

 // ---- DOM
 const root=el("div","sbd");root.id="sb-duel";root.dataset.tier=String(tier);if(opts.region)root.dataset.region=opts.region;
 root.setAttribute("role","application");root.setAttribute("aria-label",foeName);root.dataset.lanes=opts.practice?"1":opts.easy?String(Math.max(1,Math.min(4,Number(opts.startBells)|0||2))):String(Math.max(1,Math.min(4,Number(opts.maxBells)|0||4)));if(root.dataset.lanes==="2")root.classList.add("two"); // the first frame already shows the bells the first phrase uses
 const top=el("div","sbd-top");
 const foeBox=el("div","sbd-foe");
 if(foe.portrait){const img=el("img","sbd-portrait");img.src=foe.portrait;img.alt="";foeBox.appendChild(img);}
 const foeInfo=el("div","sbd-info");const foeLabel=el("div","sbd-name",foeName);
 const foeBar=el("div","sbd-bar sbd-bar-foe");const foeFill=el("div","sbd-fill");foeBar.appendChild(foeFill);
 foeInfo.append(foeLabel,foeBar);foeBox.appendChild(foeInfo);
 // opts.pin {who,line,reply?}: a line pinned under the foe bar until the player's first answer (the opening's far-off voice).
 // With reply, the first answer is answered back: the pin then shows the reply until the duel ends.
 let pinEl=null;
 if(opts.pin&&Array.isArray(opts.pin.line)){pinEl=el("div","sbd-pin");pinEl.setAttribute("role","status");
  if(Array.isArray(opts.pin.who))pinEl.appendChild(el("span","sbd-pin-who",tr(opts.pin.who)+(zh()?"：":": ")));pinEl.appendChild(el("span","sbd-pin-line",tr(opts.pin.line)));foeInfo.appendChild(pinEl);}
 // opts.art {backdrop,cat,bell}: existing painted art only (GAMEPLAY-PLAN e). backdrop goes behind the lanes,
 // cat beside your HP bar (and on the end card), bell as the touch icon on every bell pad.
 const art=opts.art&&typeof opts.art==="object"?opts.art:{};
 if(art.backdrop){root.classList.add("painted");root.style.setProperty("--sbd-bg",'url("'+String(art.backdrop).replace(/"/g,"%22")+'")');}
 const artImg=(src,cls)=>{const i=el("img",cls);i.src=src;i.alt="";i.setAttribute("aria-hidden","true");i.decoding="async";return i;};
 const catBox=el("div","sbd-cat");const catLabel=el("div","sbd-name",tr(T.cat));
 const catBar=el("div","sbd-bar sbd-bar-cat");const catFill=el("div","sbd-fill");catBar.appendChild(catFill);
 const meta=el("div","sbd-meta");const counter=el("span","sbd-count");const chips=el("span","sbd-tones");
 meta.append(counter,chips);
 if(art.cat){catBox.classList.add("has-art");const ci=el("div","sbd-info");ci.append(catLabel,catBar,meta);catBox.append(artImg(art.cat,"sbd-portrait sbd-cat-art"),ci);}
 else catBox.append(catLabel,catBar,meta);
 top.append(foeBox,catBox);
 const line=el("div","sbd-line",tr(T.line));
 const status=el("div","sbd-status",tr(T.ready));
 const dots=el("div","sbd-dots");
 const cue=el("div","sbd-cue");cue.setAttribute("aria-live","polite");
 const railsBox=el("div","sbd-rails");
 const bellName=i=>(zh()?"第 "+(i+1)+" 个铃":"Bell "+(i+1))+(touch?"":" ("+RAILS[i].key+")"); // accessible name: never the note name
 if(art.bell)root.classList.add("bells");
 const rails=RAILS.map((r,i)=>{
  const d=el("div","sbd-rail");d.dataset.rail=String(i);
  const word=el("div","sbd-word");const tag=el("div","sbd-tag");const name=el("div","sbd-note",art.bell?"":r.name);
  if(art.bell){name.classList.add("icon");name.appendChild(artImg(art.bell,"sbd-bell-icon"));} // a round coloured bell, never G4 (jxianhua: the flat panels looked cheap)
  const pad=el("button","sbd-pad");pad.type="button";pad.tabIndex=-1;pad.textContent=touch?tr(T.tap):r.key;pad.setAttribute("aria-label",bellName(i));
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
 const lit=flash("lit",280),pulse=flash("cue",300),hit=flash("hit",200),dotOn=flash("now",240),shade=flash("shadow",320),dim=flash("reflect",320);
 function hintLine(texts){line.textContent=texts.join(" · ");line.classList.add("hint");}
 // Rootsleep: rails sit at positions (Q/W/E/R stay put on the positions); a rail element moves to its new position.
 function paintLayout(layout){const L=Array.isArray(layout)?layout:[0,1,2,3];L.forEach((rail,pos)=>{const r=rails[rail];if(!r)return;r.d.style.order=String(pos);r.pad.textContent=touch?tr(T.tap):RAILS[pos].key;r.pad.setAttribute("aria-label",bellName(rail));});}
 function word(rail,text,kind){const w=rails[rail]?.word;if(!w)return;w.textContent=text;w.className="sbd-word show "+kind;later(()=>{if(w.textContent===text)w.className="sbd-word";},650);}
 function showBanner(text,kind){banner.textContent=text;banner.className="sbd-banner show "+(kind||"");later(()=>{banner.className="sbd-banner";},Math.max(900,paceRt(text)));}
 function setStatus(t,kind){status.textContent=t;status.className="sbd-status "+(kind||"");}
 function renderChips(){chips.replaceChildren(...(ruleLabel?[(c=>{c.dataset.rule="1";return c;})(el("span","sbd-chip sbd-chip-rule",tr(ruleLabel)))]:[]),
  ...(twistT?[(c=>{c.dataset.twist=twist;c.title=tr(twistT.text);return c;})(el("span","sbd-chip sbd-chip-twist",tr(twistT.label)))]:[]),
  ...(opts.goal||opts.goalCard?[(c=>{c.dataset.goal="echo";c.title=tr(GOAL_TEXT.card);return c;})(el("span","sbd-chip sbd-chip-goal",tr(GOAL_TEXT.chip)))]:[]),
  ...edges.map(e=>{const c=el("span","sbd-chip sbd-chip-edge",tr(e.label));c.dataset.edge=e.id;c.title=tr(e.text);return c;}),
  ...[...s.loadout].map(t=>{const c=el("span","sbd-chip",tr(T.tones[t]));c.dataset.tone=t;return c;}));}
 const chipFlash=flash("fire",700);
 function toneCue(evs){
  const fired=evs.filter(e=>e.type==="tone"||e.type==="edge");if(!fired.length)return;
  for(const e of fired){const c=[...chips.children].find(x=>e.type==="edge"?x.dataset.edge===e.id:x.dataset.tone===e.tone);if(c){chipFlash(c);if(e.once)c.classList.add("spent");}}
  const text=cueLine(fired,zh(),edges);cue.textContent=text;cue.className="sbd-cue show";
  later(()=>{if(cue.textContent===text){cue.textContent="";cue.className="sbd-cue";}},Math.max(1400,paceRt(text)));
 }
 function buildDots(notes){
  const showAhead=has(s,"mirror");
  // Moonmirror: dot k is the k-th note HEARD, so the row reads in call order and the answer runs right to left.
  const order=s.phrase?.reverse?[...notes].reverse():notes;
  dots.replaceChildren(...order.map(x=>{const d=el("span","sbd-dot");if(showAhead&&x.kind==="fake"){d.classList.add("fake");d.textContent=tr(T.fake);}return d;}),
   ...(s.phrase?.echo?[el("span","sbd-dot sbd-dot-echo",tr(T.echoDot))]:[]));
  rails.forEach(r=>{r.tag.textContent="";r.d.classList.remove("fake","crack");});
 }
 // tier 0-1 keep the called keys visible during the response; tier 2-3 hide them (memory), tricks stay marked.
 const dotAt=i=>dots.children[s.phrase?.reverse?s.phrase.n-1-i:i]; // note index -> its dot (reversed on Moonmirror)
 function dotCall(i,x){
  const d=dotAt(i);if(!d)return;dotOn(d);
  d.classList.add("called");
  if(x.kind==="fake"){d.classList.add("fake");d.textContent=tr(T.fake);}
  else if(x.kind==="crack"){d.classList.add("crack");d.textContent=tr(T.crack);}
  else if(x.gap||x.shadow){d.classList.add(x.gap?"gap":"shadow");d.textContent=tr(T.gapDot);}
  else if(art.bell){d.textContent="";d.dataset.rail=String(x.rail);d.classList.add("col");} // phones: the dot takes its bell's colour
  else d.textContent=s.twist==="swap"||touch?RAILS[x.rail].name:RAILS[x.rail].key; // Rootsleep: the note's name, since rails move
  if(x.speed)d.classList.add("speed");
 }
 function dotsForResponse(){
  const keep=!s.phrase||keysShown(s,s.phrase.index);
  const p=s.phrase;[...dots.children].forEach((d,k)=>{const x=p?.notes[p.reverse?p.n-1-k:k];d.classList.remove("ok","bad");if(!keep&&x?.kind==="note"&&!x.gap&&!x.shadow)d.textContent="";});
 }
 function dotResult(i,good){const d=dotAt(i);if(d)d.classList.add(good?"ok":"bad");}

 function handle(evs){
  for(const e of evs){
   switch(e.type){
    case"phrase":{
     counter.textContent=e.demo?tr(T.demo):e.practice?tr(T.practice):tr(T.phrase,{n:e.index+1-(s.demo||s.practice?1:0)})+" · "+tr(T.left,{k:phrasesLeft(s,e.notes)});root.classList.toggle("practice",!!e.practice);buildDots(e.notes);root.classList.toggle("demo",!!e.demo);
     root.classList.toggle("two",e.lanes===2);root.dataset.lanes=String(e.lanes||4);
     setStatus(tr(T.listen),"listen");
     const hints=[];
     for(const k of["fake","crack"])if(e.notes.some(x=>x.kind===k)&&!seenTricks.has(k)){seenTricks.add(k);hints.push(tr(k==="fake"?T.hintFake:T.hintCrack));}
     if(e.notes.some(x=>x.speed)&&!seenTricks.has("speed")){seenTricks.add("speed");hints.push(tr(T.hintSpeed));}
     root.classList.toggle("reverse",!!e.reverse); // light dose: only the mirrored phrases get the mirror frame
     if(e.reverse&&!seenTricks.has("reverse")){seenTricks.add("reverse");hints.unshift(tr(T.hintReverse),tr(T.hintReflect));}
     for(const [k,hint] of [["shadow",T.hintShadow],["gap",T.hintGap]])if(e.notes.some(x=>x[k])&&!seenTricks.has(k)){seenTricks.add(k);hints.push(tr(hint));}
     if(e.echo&&!seenTricks.has("echo")){seenTricks.add("echo");hints.push(tr(T.hintEcho));}
     if(e.lunaJoins)hints.unshift(tr(LUNA_JOINS));
     else if(e.luna&&!seenTricks.has("duet")){seenTricks.add("duet");hints.unshift(tr(T.hintDuet));}
     if(!hints.length&&light&&e.reverse)hints.push(tr(T.hintReverse)); // light Moonmirror: say which phrases are mirrored
     if(e.demo)hints.splice(0,hints.length,tr(T.demoLine),...(twistT?[tr(twistT.text)]:[])); // the rule's own hints are said by the demo line
     line.textContent=hints.length?hints.join(" · "):tr(T.line);line.classList.toggle("hint",!!hints.length);line.classList.remove("coach");
     break;}
    case"swap":paintLayout(e.layout);if(!seenTricks.has("swap")){seenTricks.add("swap");hintLine([...(s.phrase?.demo?[tr(T.demo)]:[]),tr(T.hintSwap)]);}break;
    case"reflect":{const r=rails[e.rail];if(r){dim(r.d);word(e.rail,tr(T.reflect),"skip");}ring(e.rail,{volume:.35});break;}
    case"duet":{const r=rails[e.rail];if(r){lit(r.d);word(e.rail,tr(T.luna),"good");}dotResult(e.i,true);ring(e.rail,{volume:.7});hit(foeBar);break;}
    case"demo":{const r=rails[e.rail];if(r){lit(r.d);word(e.rail,tr(T.demo),"demo");}dotResult(e.i,true);ring(e.rail,{volume:.7});break;}
    case"demoSkip":word(e.rail,tr(T.skipped),"skip");dotResult(e.i,true);break;
    case"echoBeat":{const d=dots.querySelector?.(".sbd-dot-echo")||[...dots.children].find(x=>x.classList.contains("sbd-dot-echo"));if(d)dotOn(d);tickSound();break;}
    case"echo":{const d=[...dots.children].find(x=>x.classList.contains("sbd-dot-echo"));if(d)d.classList.add(e.ok?"ok":"bad");word(e.rail,tr(e.ok?T.echoOk:T.echoBad),e.ok?"perfect":"miss");if(!e.ok)hit(catBar);break;}
    case"call":{
     const x=e.note,r=rails[x.rail];dotCall(e.i,x);
     if(x.gap)break;                    // Starfall: silent and dark — remember it from the last phrase
     if(x.shadow){shade(railsBox);ring(x.rail,{});break;} // Lantern City: a dim shadow over every rail, so only the sound says which
     lit(r.d);
     r.d.classList.toggle("fake",x.kind==="fake");r.d.classList.toggle("crack",x.kind==="crack");
     r.tag.textContent=x.kind==="fake"?tr(T.fake):x.kind==="crack"?tr(T.crack):x.speed?tr(T.speed):"";
     ring(x.rail,{fake:x.kind==="fake",cracked:x.kind==="crack"});
     later(()=>{r.d.classList.remove("fake","crack");r.tag.textContent="";},s.phrase?s.phrase.beat*.9:500);
     break;}
    case"countin":setStatus(tr(s.phrase?.demo?T.demoWatch:s.phrase?.practice?T.wait:T.turn),s.phrase?.demo?"listen":"turn");dotsForResponse();tickSound();
     if(e.drift){const k=e.drift<0?"early":"late";if(!seenTricks.has("wind-"+k)){seenTricks.add("wind-"+k);hintLine([...(s.phrase?.demo?[tr(T.demo)]:[]),tr(e.drift<0?T.hintEarly:T.hintLate)]);}}break;
    case"beat":{
     const d=dotAt(e.i);if(d)dotOn(d);
     if(e.wait){rails.forEach(r=>r.d.classList.remove("want"));rails[e.note.rail].d.classList.add("want");} // practice: this bell glows until it is tapped
     if(tier===0&&e.note.kind==="note")pulse(rails[e.note.rail].d);
     tickSound();break;}
    case"judge":{
     if(e.practice)rails.forEach(r=>r.d.classList.remove("want"));
     const good=e.result!=="miss";word(e.rail,tr(e.fooled?T.fooled:e.by&&e.result==="forgiven"?T.spared:T[e.cue||e.result]),e.result);dotResult(e.i,good);
     if(e.result==="miss")hit(catBar);else if(e.result!=="forgiven")hit(foeBar);
     break;}
    case"practiceWrong":word(e.rail,tr(T.notThis),"skip");if(rails[e.want])pulse(rails[e.want].d);break;
    case"fakeHit":word(e.rail,tr(T.fakeHit),"miss");dotResult(e.i,false);break;
    case"crackHit":if(e.shielded){word(e.rail,tr(T.shielded),"skip");dotResult(e.i,false);break;}word(e.rail,tr(T.crackHit),"miss");dotResult(e.i,false);hit(catBar);break;
    case"fakeSkip":case"crackSkip":word(e.rail,tr(T.skipped),"skip");dotResult(e.i,true);break;
    case"chord":showBanner(tr(e.echo?T.echoChord:T.chord)+" +"+e.dmg,"chord");audio?.chord?.();hit(foeBar);break;
    case"phraseEnd":if(!s.over)setStatus(tr(T.next),"");break;
    case"end":
     // The opening's coda (opts.coda): after the last phrase one more, unasked note answers yours. Text and sound only.
     /* human pace (SPEC A1/A2): the coda line stays until the player taps 继续 (no 1.9 s timer); a tap in its first 0.5 s does not count */
     if(e.win&&Array.isArray(opts.coda)){later(()=>{ring(3,{volume:.55});setStatus("","");line.textContent=tr(opts.coda);line.classList.add("hint","coda");const at=Date.now(),go=el("button","sbd-btn sbd-coda-next",tr(T.cont));go.type="button";/* human pace v2 C4: a tap anywhere on the duel goes on too (same 0.5 s guard; buttons keep their own job) */const codaTap=ev=>{if(ev.target.closest?.("button,a,input,select,textarea"))return;go.click();};go.addEventListener("click",()=>{if(Date.now()-at<paceGuardMs())return;root.removeEventListener("click",codaTap);go.remove();showEnd();});root.addEventListener("click",codaTap);line.after?.(go);go.focus?.({preventScroll:true});},700);}
     else later(()=>showEnd(),650);break;
   }
  }
  if(opts.coach)coach(evs);
  status.classList.toggle("dup",!!status.textContent&&status.textContent===line.textContent); // one instruction line, never the same words twice
  toneCue(evs);
  bars();
 }
 // opts.coach (the first duel): one plain line, the first time each action is needed.
 let coached=new Set(),prevLanes=0;
 function coach(evs){
  for(const e of evs){
   if(e.type==="phrase"&&prevLanes&&e.lanes>prevLanes&&e.lanes>2&&!coached.has("Wide")){coached.add("Wide");prevLanes=e.lanes;line.textContent=tr(e.lanes===3?T.coachThree:T.coachWide);line.classList.add("hint","coach");continue;}
   if(e.type==="phrase")prevLanes=e.lanes;
   if(e.type==="countin"&&s.practice&&s.phrase&&!s.phrase.practice&&!coached.has("Timed")&&coached.has("Wait")){coached.add("Timed");coached.add("Turn");line.textContent=tr(T.coachTimed);line.classList.add("hint","coach");continue;}
   const k=e.type==="phrase"?"Listen":e.type==="countin"?(s.phrase?.practice?"Wait":"Turn"):e.type==="chord"?"Chord":e.type==="judge"?(e.practice?"":e.result==="miss"?"Miss":e.result==="forgiven"?"":"Hit"):"";
   // a trick's own one-line hint (said the moment it first appears) keeps the line; the coach line waits for a plain phrase
   if(!k||coached.has(k)||s?.over||line.classList.contains("hint")&&!line.classList.contains("coach"))continue;coached.add(k);line.textContent=tr(T["coach"+k]);line.classList.add("hint","coach");
  }
 }
 function input(rail,stamp){
  if(ended||!s||paused||setupOpen)return;
  if(!unlocked){unlocked=true;audio?.unlockEcho?.();loadAudio().then(a=>a.unlockEcho?.());}
  const now=performance.now(),t=Number.isFinite(stamp)&&stamp>0&&Math.abs(stamp-now)<500?stamp:now;
  if(s.over)return;
  const p0=s.phrase,evs=press(s,rail,t);
  if(pinEl&&evs.some(e=>e.type!=="tap")){const rep=opts.pin.reply;
   if(Array.isArray(rep)){const l=pinEl.querySelector(".sbd-pin-line");if(l)l.textContent=tr(rep);pinEl.classList.add("replied");}else pinEl.remove();pinEl=null;}
  const trick=evs.find(e=>e.type==="crackHit");
  const jd=evs.find(e=>e.type==="judge");const cue=jd?gradeCue(jd.result,p0?t-beatTime(p0,jd.i):0):null;if(jd)jd.cue=cue.word;
  ring(rail,{cracked:!!trick||cue?.sfx==="crack",volume:cue?.sfx==="crack"?.5:.8});if(cue?.sfx==="bright")audio?.chime?.("e5",{rate:2,volume:.22,delay:.05});if(cue?.sfx==="crack")audio?.chime?.("g4",{rate:.6,volume:.3,delay:.03});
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
  input(s?railAt(s,i):i,e.timeStamp); // keys are positions; after a Rootsleep swap a position holds another rail
 }
 function onKeyUp(e){
  if(!current||current.root!==root||e.ctrlKey||e.metaKey||e.altKey)return;
  if(["q","w","e","r","1","2","3","4"].includes((e.key||"").toLowerCase())){e.stopPropagation();e.stopImmediatePropagation?.();e.preventDefault();}
 }
 function frame(){
  if(ended)return; // a frame already queued when the duel was stopped must not tick it on
  raf=requestAnimationFrame(frame);
  const now=performance.now();
  if(paused){if(last)shiftTime(s,now-last);last=now;return;} // menu open: the beat waits
  if(last&&now-last>250)shiftTime(s,now-last-16); // tab hidden or a long stall: pause, don't punish
  last=now;
  if(!s.over)handle(tick(s,now));
  if(tier===0)approach(now);
 }
 // Tier 0: a ring closes onto the next bell over the beat before it (GAMEPLAY-PLAN b, "tap when the ring closes").
 let ringOn=-1;
 function approach(now){const p=s.phrase;let on=-1,k=1;
  if(p&&!p.practice&&!s.over&&p.called>=p.n){const i=p.results.findIndex((r,j)=>!r&&p.notes[j].kind==="note");
   if(i>=0){const dt=beatTime(p,i)-now;if(dt>-60&&dt<p.beat){on=p.notes[i].rail;k=Math.max(0,dt/p.beat);}}}
  if(on!==ringOn){if(ringOn>=0)rails[ringOn]?.d.classList.remove("approach");if(on>=0)rails[on]?.d.classList.add("approach");ringOn=on;}
  if(on>=0)rails[on].d.style.setProperty("--ring",k.toFixed(3));
 }
 function showEnd(){
  if(!s.over)return;
  const res=resultOf(s);
  endCard.replaceChildren();
  const h=el("div","sbd-end-title",res.win?tr(T.win)+" · "+"●".repeat(res.bells)+"○".repeat(3-res.bells):tr(T.lose));
  const st=el("div","sbd-end-stats",tr(T.stats,{p:s.stats.perfect,g:s.stats.good,m:s.stats.miss,c:s.stats.chords}));
  const row=el("div","sbd-end-row");
  const goalNote=res.win&&res.rawBells===3&&res.bells<3?el("div","sbd-end-goal",tr(GOAL_TEXT.missed)):null;
  // Playbook B4: every lost bell names its reason (stranger: 「1 of 3」 with no reason was the closest moment to quitting).
  const why=res.win&&res.rawBells<3&&!goalNote?el("div","sbd-end-why",hitRate(s.stats)>=.9?tr(T.whyHp):tr(T.why,{r:Math.round(hitRate(s.stats)*100)})):null;
  const a=missDamage(tier,mercy),b2=missDamage(tier,mercy+1),gentle=!res.win&&b2<a?el("div","sbd-end-gentle",tr(T.gentle,{a,b:b2})):null;
  if(!res.win){const rb=el("button","sbd-btn sbd-retry",tr(T.retry));rb.type="button";rb.addEventListener("click",retry);row.appendChild(rb);}
  // opts.skip: the opening offers it on every loss; story duels pass skipAfter 2, so it shows from the 2nd loss in a row
  // (mercy counts the losses before this one: the saved ones plus Retries here).
  const skipOk=!(Number(opts.skipAfter)>0)||mercy+1>=Number(opts.skipAfter);
  if(!res.win&&Array.isArray(opts.skip)&&skipOk){const sb=el("button","sbd-btn sbd-skip",tr(opts.skip));sb.type="button";sb.addEventListener("click",()=>finish({...res,skipped:true}));row.appendChild(sb);}
  // opts.loseContinue false (the opening): a loss offers only Retry and Skip, since Continue would ring the same duel again.
 const cb=el("button","sbd-btn sbd-continue",tr(res.win?T.cont:T.leave));cb.type="button";cb.addEventListener("click",()=>finish(res));if(res.win||opts.loseContinue!==false)row.appendChild(cb);
  if(art.cat)endCard.append(artImg(art.cat,"sbd-end-art"));
  // opts.chapter() -> {found,total,next:[zh,en]}: on a win, the memories found so far and the next one as a silhouette (amendment 3).
  let ch=null;if(res.win&&typeof opts.chapter==="function")try{ch=opts.chapter();}catch{}
  const strip=ch&&ch.total>0?(()=>{const w=el("div","sbd-chapter");w.append(el("div","sbd-chapter-head",tr(T.memories,{n:Math.min(ch.found,ch.total),t:ch.total})));
   const r=el("div","sbd-chapter-row");for(let k=0;k<ch.total;k++){const c=el("span","sbd-chapter-slot"+(k<ch.found?" found":k===ch.found?" next":""));if(art.bell&&k<=ch.found)c.appendChild(artImg(art.bell,"sbd-chapter-img"));else if(k>ch.found)c.textContent="";r.appendChild(c);}
   w.appendChild(r);if(Array.isArray(ch.next))w.appendChild(el("div","sbd-chapter-next",tr(T.nextMemory)+tr(ch.next)));return w;})():null;
  endCard.append(h,st,...(goalNote?[goalNote]:[]),...(why?[why]:[]),...(gentle?[gentle]:[]),...(strip?[strip]:[]),row);endCard.classList.add("show");root.classList.add("ended");
  /* human pace (SPEC A2): the end card's buttons ignore a tap in its first 0.5 s (the last pad tap of the duel cannot press Continue) */endCard.dataset.shownAt=String(Date.now());/* human pace v2 C4: after a win, a tap anywhere on the card off its buttons is Continue; after a loss the card is a choice (retry, skip, retreat) and a stray tap does nothing */endCard._paceAdvance=res.win?cb:null;if(!endCard.dataset.paceGuard){endCard.dataset.paceGuard="1";endCard.addEventListener("click",ev=>{if(Date.now()-Number(endCard.dataset.shownAt||0)<paceGuardMs()){ev.stopPropagation();ev.preventDefault();}},true);endCard.addEventListener("click",ev=>{if(Date.now()-Number(endCard.dataset.shownAt||0)<paceGuardMs())return;if(ev.target.closest?.("button,a,input,select,textarea,summary,details"))return;endCard._paceAdvance?.click?.();});}
  setStatus("", "");
  (res.win?cb:row.firstChild).focus?.({preventScroll:true});
 }
 function begin(){
  // No card showed the ally edges (no tones owned): say them on the duel line, with a longer lead to read them.
  // Same for a guardian's twist: it is said once before the first phrase.
  const tricks=tier>=1&&foeTricks(planTier,twist,opts.rule).length?[trickLine(planTier,twist,opts.rule,zh())]:[];
  const coachGoal=!!opts.coach&&!edgeCard&&!!(opts.goal||opts.goalCard); // the first fight names its goal chip once, in one line
  const say=(twistT||edges.length||tricks.length)&&!edgeCard&&!opts.coach?[...(twistT?[tr(twistT.text)]:[]),...tricks,...(opts.goalCard?[tr(GOAL_TEXT.card)]:[]),...edgeLines(edges,zh())].join(" · "):"";
  s=createDuel({tier,loadout,seed,foeHp:foe.hp,now:performance.now(),toneCap:opts.toneCap,once:!!opts.once,mercy,rule,edges,twist,light,demo:!!opts.demo&&!demoDone,goal:opts.goal||null,easy:!!opts.easy,practice:!!opts.practice&&!practiceDone,safe:!!opts.safe,maxBells:Number(opts.maxBells)|0||4,startBells:Number(opts.startBells)|0||2,...(say||coachGoal?{lead:3600}:{})});
  demoDone=true;practiceDone=true; // a Retry goes straight to the fight
  seenTricks=new Set();last=0;shown="";endCard.classList.remove("show");endCard.replaceChildren();root.classList.remove("ended","two","reverse");root.dataset.lanes=s.practice?"1":s.easy?String(Math.min(s.startBells,s.maxBells)):String(s.maxBells);if(root.dataset.lanes==="2")root.classList.add("two");
  dots.replaceChildren();counter.textContent="";cue.textContent="";cue.className="sbd-cue";setStatus(tr(T.ready),"");line.textContent=say||(coachGoal?tr(GOAL_TEXT.soon):tr(T.line));line.classList.toggle("hint",!!say);line.classList.toggle("coach",coachGoal&&!say);
  if(say||coachGoal)edgeCard=true; // once per duel: a retry starts on the usual line
  renderChips();bars();paintLayout(s.layout);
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
   box.append(head,...edgeBox,el("div","sbd-setup-tricks",trickLine(planTier,twist,opts.rule,zh())),el("div","sbd-echo-line",echoLine(setup.tones,zh())),el("div","sbd-setup-note",tr(ECHO_TEXT.once)),start);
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
  const trickEl=el("div","sbd-setup-tricks",trickLine(planTier,twist,opts.rule,zh()));
  const twistEl=twistT?(()=>{const d=el("div","sbd-setup-twist",tr(twistT.text));d.dataset.twist=twist;return d;})():null;
  const goalEl=opts.goalCard?el("div","sbd-setup-goal",tr(GOAL_TEXT.card)):null;
  box.append(head,...(twistEl?[twistEl]:[]),trickEl,...(goalEl?[goalEl]:[]),...(ruleEl?[ruleEl]:[]),...edgeBox,slotsEl,list,note,start);card.appendChild(box);root.appendChild(card);
  start.focus?.({preventScroll:true});
 }
 function startFromSetup(){
  if(!setupOpen||ended)return;
  setupOpen=false;delete root.dataset.setup;
  const picks=setup?.echo?setup.tones:setup?.picked?.();if(Array.isArray(picks))loadout=picks.slice();
  card?.remove();card=null;go();
 }
 // opts.howto: who you are and what to do (1-2 lines), the steps with the controls shown, then Start. In the setup frame.
 const howto=opts.howto&&typeof opts.howto==="object"&&Array.isArray(opts.howto.who)?opts.howto:null;
 function showHowto(){
  setupOpen=true;root.dataset.setup="1";
  card=el("div","sbd-setup sbd-howto");card.setAttribute("role","dialog");card.setAttribute("aria-label",tr(howto.who));
  const box=el("div","sbd-setup-box");
  const who=el("div","sbd-howto-who",tr(howto.who));
  const keys=el("div","sbd-howto-keys");keys.setAttribute("aria-hidden","true");
  const first=opts.easy&&tier===0?2:4;keys.dataset.n=String(first);
  RAILS.slice(0,first).forEach((r,i)=>{const k=el("div","sbd-howto-key");k.dataset.rail=String(i);k.append(el("span","sbd-howto-note",r.name),el("span","sbd-howto-pad",touch?tr(T.tap):r.key));keys.appendChild(k);});
  const steps=el("div","sbd-howto-steps",tr(howto.do||[]));if(!touch&&Array.isArray(howto.keys))steps.appendChild(el("div","sbd-howto-keyline",tr(howto.keys)));
  const start=el("button","sbd-btn sbd-start",tr(howto.start||SETUP_TEXT.start));start.type="button";start.addEventListener("click",startFromSetup);
  const auto=Math.max(0,Number(howto.auto)|0);if(auto){start.classList.add("sbd-auto");start.style.setProperty("--auto",auto+"ms");later(()=>{if(setupOpen&&card?.classList.contains("sbd-howto"))startFromSetup();},auto);}
  box.append(who,keys,steps,start);card.appendChild(box);root.appendChild(card);start.focus?.({preventScroll:true});
 }
 function go(){begin();raf=requestAnimationFrame(frame);}
 let pauseText="";
 const handleObj={stop(){if(!ended)cleanup();},state:null,get setupOpen(){return setupOpen;},
  pause(){if(ended||paused||s?.over)return;paused=true;root.classList.add("paused");pauseText=status.textContent;setStatus(tr(T.paused),"paused");},
  resume(){if(!paused)return;paused=false;root.classList.remove("paused");if(!ended&&!s?.over)setStatus(pauseText||tr(T.listen),"listen");},
  get paused(){return paused;}};
 window.addEventListener("keydown",onKey,true);window.addEventListener("keyup",onKeyUp,true);
 current={root,stop:handleObj.stop,handle:handleObj};
 if(setup&&Array.isArray(setup.tones)&&setup.tones.length)showSetup();else if(howto)showHowto();else go();
 return handleObj;
}

if(typeof window!=="undefined")window.StarbellRingBack={startDuel,isDuelOpen,isSetupOpen,beatTime,railAt,posOf,state:()=>current?.handle?.state||null,paused:()=>!!current?.handle?.paused};
