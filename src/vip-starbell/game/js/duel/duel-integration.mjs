// VIP Starbell "Ring Back" integration: every fight becomes an echo duel (GAMEPLAY.md, G1).
// The duel engine lives in ./ring-back.mjs (another builder). This module only:
//  - reads the classic switch (?classic=1 / ?classic=0, remembered) and adds a title link to toggle it;
//  - auto-starts the pre-battle panel (no option wall);
//  - holds every real battle, runs a duel over it, then resolves the battle through its own end path;
//  - starts a tier-0 duel when a new game opens, and shows the opening story cards after the win.
// In classic mode only the title link is mounted; nothing else here runs.
// No art: text, borders and layout only.

export const CLASSIC_KEY="sb-vip-classic";
export const ENGINE_URL="./ring-back.mjs?v=vip-pace-18";
// The opening hook (appeal §1): an unnamed bell, a voice that asks to be answered, and one note too many at the end.
export const OPENING_FOE=Object.freeze({name:["某处的铃声","A bell somewhere"],hp:80}); // short: the practice plus about two phrases
export const OPENING_SKIP=Object.freeze(["跳过，直接看故事","Skip to the story"]);
// Story and guardian duels offer the same way past after two losses in a row on one fight (counted like mercy, per
// verse key). A skip moves the story on as a cleared fight but records no duel and no bells. Never in Guardian Trials
// or wild fights (there a loss is just Continue).
export const STORY_SKIP=Object.freeze(["跳过，继续剧情","Skip to the story"]);
export const SKIP_AFTER=2;
export const canSkip=plan=>!!plan&&(plan.kind==="finale"||(plan.kind==="guardian"&&!plan.trial));
export const OPENING_VOICE=Object.freeze(["远处有个声音","A voice, far off"]);
export const OPENING_LINE=Object.freeze(["听见了？跟我摇。","Hear me? Ring after me."]);
// The player's first answer is answered: the voice heard it, and keeps calling until the duel is won.
export const OPENING_REPLY=Object.freeze(["就是这样！别停。","That's it! Keep going."]);
// After the last phrase: the pendant answers, unasked (the "I rang once, but it rang twice" mystery).
// Before the first beat (jxianhua's phone playtest): who you are and what to do, then how this minigame is played,
// with its controls shown. The opening is also the easy duel (wider timing, slower beat) and coaches each action once.
export const OPENING_HOWTO=Object.freeze({
 who:Object.freeze(["你是戴星铃的猫，远处有声音在找你。","You're a cat with a star bell, answering a far-off call."]),
 do:Object.freeze(["先听，再点刚才亮的铃，点对就赢。","Listen, then tap the same bells. Right taps win."]),
 keys:Object.freeze(["键盘：Q\u00a0W\u00a0E\u00a0R","Keys: Q\u00a0W\u00a0E\u00a0R"]),
 start:Object.freeze(["好，我来试试","OK, let me try"]),
 auto:5000}); // starts on its own after 5 s, so the title tap is the only tap before play
export const OPENING_CODA=Object.freeze(["叮——你没摇的一声，又回来了","Ding. A note you never rang"]);
// The duel is dressed in existing art only (appeal B fix 3): the painted garden behind it, your cat, and the far bell.
const ART_BASE=new URL("../../assets/",import.meta.url);
export const DUEL_ART=Object.freeze({cat:"player-portraits/jinjc.webp",bell:"npc/props/bell-sunlit.webp",garden:"garden/sunlit-garden-portrait.webp"});
// Each region's own painted arena behind its duels (existing art; stranger r19: the fight screen was bare). No arena: the scene shows through.
export const REGION_ART=Object.freeze({opening:"garden/sunlit-garden-portrait.webp",yard:"garden/sunlit-garden-portrait.webp",harbor:"combat/harbor-arena.webp",tidecave:"combat/harbor-arena.webp",forest:"combat/forest-arena.webp",library:"combat/library-arena.webp",sky:"combat/sky-arena.webp",starfall:"combat/starfall-arena.webp",finale:"combat/star-bell-arena-portrait.webp"});
export const regionArt=r=>{const rel=REGION_ART[r];if(!rel)return "";try{return new URL(rel,ART_BASE).href;}catch{return "";}};
// Amendment 3: every win card shows the memories (Echoes of Before) found so far and the next one's hint.
let memMods=null;
export function loadMemories(){if(!memMods)memMods=Promise.all([import("../resonance/bell-score.mjs?v=vip-story-14h"),import("../resonance/vip-chimes.mjs?v=vip-story-45")]).then(([b,c])=>memMods={b,c},e=>{console.warn("memories not loaded",e);memMods=null;});return memMods;}
export function chapterOf(S,mods=memMods){const V=mods?.b?.VIGNETTES,c=mods?.c?.chimeState?.(S);if(!Array.isArray(V)||!c)return null;
 const have=new Set(Array.isArray(c.memories)?c.memories:[]),found=V.filter(v=>have.has(v.id)).length,next=V.find(v=>!have.has(v.id));
 return {found,total:V.length,...(next?{next:[...next.hint]}:{})};}
export const artUrl=k=>{try{return new URL(DUEL_ART[k],ART_BASE).href;}catch{return "";}};

const lang=()=>globalThis.MorrowwishI18n?.get?.()==="zh"?"zh":"en";
const tr=pair=>lang()==="zh"?pair[0]:pair[1];

// ---------- classic switch ----------
export function readClassic(search,storage){
 let q=null;try{q=new URLSearchParams(search||"").get("classic");}catch{}
 try{
  if(q==="1"){storage?.setItem?.(CLASSIC_KEY,"1");return true;}
  if(q==="0"){storage?.removeItem?.(CLASSIC_KEY);return false;}
  return storage?.getItem?.(CLASSIC_KEY)==="1";
 }catch{return q==="1";}
}
export function ringBackOptIn(search){try{return new URLSearchParams(search||"").get("ringback")==="1";}catch{return false;}}
export function toggleHref(href,toClassic){const u=new URL(href);u.searchParams.set("classic",toClassic?"1":"0");return u.href;}

// ---------- save state ----------
// No story, guardian or wild fight won yet (the opening is not counted in won).
// Early fights, with no opening duel (director RETURN 07:29Z): the first story fight is the tutorial duel.
// Fight 1: a waiting 1-bell practice, then 2 bells; cannot be lost. Fight 2: 2 -> 3 bells; cannot be lost (B2: no fail
// before level 3). Fight 3: 3 -> 4 bells, the first that can be lost. Fight 4: tier 2 at most (the cracked note).
// Fights 1-4 carry no twist and no fake-note goal, so no fight gains two new things (B3). A save from before the counter
// (wins but no d.fights) plays normally.
export function earlyFight(S){const d=duelState(S),n=firstFight(S)?0:d&&Number.isInteger(d.fights)?d.fights:99;
 const base={noGoal:true,noTwist:true};
 if(n===0)return {...base,easy:true,safe:true,practice:true,startBells:2,maxBells:2,capTier:1};
 if(n===1)return {...base,easy:true,safe:true,startBells:2,maxBells:3,capTier:1};
 if(n===2)return {...base,easy:true,startBells:3,maxBells:4,capTier:1};
 if(n===3)return {...base,capTier:2};
 return null;}
export const firstFight=S=>{const d=duelState(S);return !!d&&!Object.values(d.won).some(n=>(n|0)>0)&&!Object.values(d.wild||{}).some(n=>(n|0)>0);};
export function duelState(S){
 if(!S||typeof S!=="object")return null;
 const d=S.vipDuels;
 if(!d||typeof d!=="object"||d.v!==1||typeof d.won!=="object"||typeof d.bells!=="object"||!d.won||!d.bells)S.vipDuels={v:1,won:{},bells:{}};
 const v=S.vipDuels;if(!v.wild||typeof v.wild!=="object")v.wild={};if(!v.clean||typeof v.clean!=="object")v.clean={};
 return v;
}
// Tier 0: the opening echo. A region's fights rise one step per won duel (GAMEPLAY.md "3 rising duels"):
// its first duel is tier 1, the next tier 2, then tier 3. A step is never skipped, also not for an optional
// guardian or a region with fewer than three fights. Only Guardian Trials (post-story replays) start at tier 3.
export function duelTier(kind,wonInRegion=0){
 if(kind==="opening")return 0;
 if(kind==="hard")return 3;
 return Math.min(3,1+Math.max(0,wonInRegion|0));
}
const clampBells=n=>Math.max(0,Math.min(3,Math.round(Number(n)||0)));
// won[region]: every won duel there (drives the tier). wild[region]: won wild-cat duels there.
// clean[key]: won without ringing a fake note (fakesHit 0) — the "don't answer the decoy" goal.
export function recordDuel(S,plan,win,bells,stats){
 const d=duelState(S);if(!d||!plan||!win)return d;
 if(plan.kind==="wild"&&plan.region)d.wild[plan.region]=(d.wild[plan.region]|0)+1;
 if(stats&&typeof stats==="object"&&(stats.fakesHit|0)===0)d.clean[plan.key]=true;
 if(plan.kind!=="opening"&&plan.kind!=="finale"&&plan.region)d.won[plan.region]=(d.won[plan.region]|0)+1;
 if(plan.kind!=="opening")d.fights=(d.fights|0)+1; // fights won after the opening (the early bell steps below)
 if(plan.kind==="guardian")d.won[plan.key]=(d.won[plan.key]|0)+1;
 d.bells[plan.key]=Math.max(d.bells[plan.key]|0,Math.max(1,clampBells(bells)));
 return d;
}

// Main path (no duel): a won action battle feeds the same records the land requests read (wild wins, best bells, clean
// wins, the early-fight counter), so a request never asks for a fight the player cannot have. Bells: 3 when the team
// ends above half its HP, else 2 (a win always counts at least 2, the way a duel win does).
export function actionBells(b){const t=(b?.team||[]).filter(f=>f&&f.maxhp>0);if(!t.length)return 2;
 const r=t.reduce((k,f)=>k+Math.max(0,f.alive?f.hp:0)/f.maxhp,0)/t.length;return r>.5?3:2;}
export function recordActionWin(S,b){const plan=planDuel(b,S);if(!plan)return null;return recordDuel(S,plan,true,actionBells(b),{fakesHit:0});}
function hookActionWins(win){const BP=win.Battle?.CaptureBattle?.prototype;if(!BP||BP.__vipWinHook)return;BP.__vipWinHook=true;
 const fin=BP.finish;BP.finish=function(w,...rest){const first=!this.done,r=fin.call(this,w,...rest);
  if(w&&first){try{const S=win.State?.S;if(S&&recordActionWin(S,this))win.State.save?.();}catch(e){console.warn("VIP win record failed",e);}}return r;};}

// ---------- what a battle becomes ----------
function trialRule(mod){try{const r=globalThis.StarbellVipTrials?.duelRule?.(mod);return r&&typeof r==="object"?r:null;}catch{return null;}}
const pairName=(n,fallback)=>Array.isArray(n)&&n.length>=2?[String(n[0]),String(n[1])]:typeof n==="string"?[n,n]:fallback;
export function foeFor(b){
 const sp=b?.wild||{},kitten=["猫猫","Kitten"];
 const species=sp.name?[sp.name,sp.nameEn||sp.name]:kitten;
 const lead=(b?.enemies||[])[0];
 const guardian=b?.libraryEncounter||b?.forgeState||b?.storyBoss;
 const name=guardian?pairName(lead?.combatName,species):species;
 const foe={name};
 if(!guardian&&typeof sp.storyArt==="string")foe.portrait=sp.storyArt;
 return foe;
}
// Rising duels: a region's guardian always ends on tier 3 and never skips a step. If the region gave fewer
// than two won duels before it (most regions have one or no wild fight on the story path), the guardian
// fight is played as back-to-back rising duels: tier 1 -> 2 -> 3 (or 2 -> 3), each a shorter verse.
export const VERSE_HP=Object.freeze([0,140,160,180]);
export function risingVerses(tier){const t=Math.max(1,Math.min(3,tier|0));const out=[];for(let v=t;v<=3;v++)out.push(v);return out;}
export function verseFoe(foe,tier,i,n){
 if(n<=1)return foe;
 const name=Array.isArray(foe?.name)?foe.name:[String(foe?.name||""),String(foe?.name||"")];
 // No-break spaces keep the count on one line when a long name wraps (the duel title wraps to two lines on phones).
 return {...foe,name:[name[0]+" · 第\u00a0"+(i+1)+"/"+n+"\u00a0场",name[1]+" · duel\u00a0"+(i+1)+"\u00a0of\u00a0"+n],hp:VERSE_HP[tier]};
}
// Won verses stay won: if a player loses verse 2 or 3 and presses Continue, or reloads mid-fight, the next try at
// that guardian starts at the lost verse. Kept in the save (S.vipDuels.resume) so a reload keeps it; a full win clears it.
const peek=(S,name)=>{const d=S&&typeof S==="object"?S.vipDuels:null,m=d&&typeof d==="object"?d[name]:null;return m&&typeof m==="object"&&!Array.isArray(m)?m:null;};
const slot=(S,name)=>{const d=duelState(S);if(!d)return null;if(!peek(S,name))d[name]={};return d[name];};
const keepPart=r=>({win:!!r?.win,mercy:r?.mercy|0,bells:clampBells(r?.bells),stats:Object.fromEntries(Object.entries(r?.stats&&typeof r.stats==="object"?r.stats:{}).filter(([,v])=>typeof v==="number")),
 chordAt:Array.isArray(r?.chordAt)?r.chordAt.filter(n=>typeof n==="number"):[],elapsed:Number(r?.elapsed)||0});
export function verseResume(S,key,verses){const r=peek(S,"resume")?.[key];
 return r&&typeof r==="object"&&r.verses===verses.join(">")&&Number.isInteger(r.i)&&r.i>0&&r.i<verses.length&&Array.isArray(r.parts)&&r.parts.length===r.i?{i:r.i,parts:r.parts.map(keepPart)}:null;}
function keepVerses(S,key,verses,i,parts){if(i>0&&i<verses.length){const m=slot(S,"resume");if(m)m[key]={i,parts:parts.map(keepPart),verses:verses.join(">")};}else{const m=peek(S,"resume");if(m)delete m[key];}}
// Mercy carries over a Continue and a reload: losses in a row on the same fight (and verse) lower its miss damage next
// time (ring-back opts.mercy). Kept in the save (S.vipDuels.mercy). A win clears it.
export function mercyFor(S,key){return Math.min(9,Math.max(0,peek(S,"mercy")?.[key]|0));}
function setMercy(S,key,n){if(n>0){const m=slot(S,"mercy");if(m)m[key]=Math.min(9,n);}else{const m=peek(S,"mercy");if(m)delete m[key];}}
// A guardian's third bell needs its risk: at least one echo x2 landed somewhere in the fight (ring-back opts.goal).
export const GUARDIAN_GOAL=Object.freeze({need:1});
export const hasGoal=plan=>plan?.kind==="guardian";
const echoesIn=parts=>parts.reduce((n,r)=>n+(Number(r?.stats?.echoes)|0),0);
// goal: the merged rating checks the goal over every verse (a tier-1 verse has no fakes, so no echo to land there).
export function mergeVerses(parts,goal=null){
 const stats={};let t0=0;const chordAt=[];
 for(const r of parts){for(const [k,v] of Object.entries(r?.stats||{}))if(typeof v==="number")stats[k]=(stats[k]||0)+v;
  for(const c of r?.chordAt||[])chordAt.push(t0+Number(c));t0+=Number(r?.elapsed)||0;}
 const last=parts[parts.length-1]||{};if(typeof last.stats?.hpLeftPct==="number")stats.hpLeftPct=last.stats.hpLeftPct;
 let bells=Math.min(...parts.map(r=>clampBells(r?.rawBells??r?.bells)));
 if(goal&&bells>=3&&echoesIn(parts)<(Number(goal.need)|0))bells=2;
 return {...last,win:!!last.win,bells,stats,chordAt,elapsed:t0};
}
// Each guardian sings in its own shape (ring-back applyTwist), on every verse and in its Guardian Trial too.
// Windchime (harbor) stays a plain call and answer; every later region's guardian brings its own story's rule.
export const GUARDIAN_TWISTS=Object.freeze({tidecave:"mimic",forest:"swap",forge:"shadow",sky:"wind",library:"mirror",starfall:"gap",mastery:"gap"});
// A wild fight in a region sings its guardian's rule at a light dose (ring-back opts.light: every other phrase), so a
// wild Rootsleep fight teaches the swap before the guardian does. Windchime (harbor), the yard and the opening stay plain.
export const REGION_TWISTS=Object.freeze({forest:"swap",forge:"shadow",sky:"wind",library:"mirror",starfall:"gap"});
// The false echoes (B-02, "recognize the true voices"): the fakes copy the note before them, as Mockingtongue's did.
export const FINALE_TWISTS=Object.freeze({"finale:B-02":"mimic"});
// The finale's three fights are duels too (tier 3). Their foes, by scene:
export const FINALE_FOES=Object.freeze({
 "finale:B-01":Object.freeze({name:["暮铃的记忆交换","Luna's memory exchange"],hp:400}),
 "finale:B-02":Object.freeze({name:["虚假的回声","The false echoes"],hp:420}),
 "finale:B-03":Object.freeze({name:["噬忆兽","Memory Devourer"],hp:480})
});
export const ECHO_FINALE="finale:B-03";
// Earlier story choices shape later duels (ring-back opts.edges): the sky and starfall guardians right after a choice,
// and the three finale duels. Each pick gives one small, fair edge, named after
// the ally and the choice, on the setup card and as a duel chip. Every branch of a choice gives something (a different
// kind of help, or a trade-off), so no pick is "wrong". A save without the choice gets no edge; an old save that finished sky:S-02 before that choice existed reads as Wren (engine.mjs fills "train", as the story and classic mode do).
// [from scene, pick, edge]. fx keys: ring-back duelEdge.
// hpMul (optional): the choice also changes the foe's HP in that duel (B-01 "stop" lets Luna let go early).
const E=(from,pick,id,label,text,fx,cue,hpMul)=>Object.freeze({from,pick,...(hpMul?{hpMul}:{}),edge:Object.freeze({id,label:Object.freeze(label),text:Object.freeze(text),...(cue?{cue:Object.freeze(cue)}:{}),fx:Object.freeze(fx)})});
const FINN=E("sky:S-02","lead","s02-lead",["远帆的风路","Finn's wind route"],["远帆的风路：你让他自己挑风 · 判定稍宽","Finn's wind route — you let him pick: wider timing"],{window:1.15});
const WREN=E("sky:S-02","train","s02-train",["翎羽的稳风","Wren's steady wind"],["翎羽的稳风：你跟着她飞 · 原谅一次失误","Wren's steady wind — you flew behind her: one miss forgiven"],{forgive:1},["翎羽稳住了这次失误","Wren steadies that miss"]);
export const STORY_EDGES=Object.freeze({
 // The Riftwind Wyrm, straight after the sky choice (classic mode's sky guardian reads the same choice).
 "guardian:sky":Object.freeze([FINN,WREN]),
 // The Eclipse Wraith: how you took Luna's truth in the library (M-03).
 "guardian:starfall":Object.freeze([
  E("library:M-03","details","m03-details",["一起读的记录","Shared records"],["一起读的记录：你和暮铃一起去看 · 前 2 句敲回时按键不隐藏","Shared records — you went with Luna: keys stay shown for 2 phrases"],{showKeys:2},["记录还记得按键","The records keep the keys"]),
  E("library:M-03","hurt","m03-hurt",["说出口的委屈","Hurt said aloud"],["说出口的委屈：你问暮铃为什么装作不认识 · 和弦伤害 +20%","Hurt said aloud — you asked Luna why she hid it: chords +20%"],{chordMul:1.2},["委屈化成和弦 +20%","Hurt rings out: chord +20%"]),
  E("library:M-03","space","m03-space",["暮铃就在附近","Luna stays near"],["暮铃就在附近：你要一个人待会儿 · 原谅一次失误","Luna stays near — you asked for a moment: one miss forgiven"],{forgive:1},["暮铃在附近接住了","Luna catches that miss"])
 ]),
 // Luna's memory exchange: what you told her at the gates (B-01, chosen just before this fight) sets the shield,
 // and how you answered her in the library (M-04) decides how she sings against you.
 "finale:B-01":Object.freeze([
  E("finale:B-01","stop","b01-stop-shield",["暮铃松了手","Luna lets go"],["暮铃松了手：你先让她停下听你说 · 护罩弱了一截","Luna lets go — you made her stop and listen: the shield is weaker"],{},null,.7),
  E("finale:B-01","challenge","b01-challenge-shield",["独自破盾","The shield alone"],["独自破盾：你说「这次我自己选」 · 护罩满血，全靠你","The shield alone — \u201cThis time, I choose\u201d: full shield, all on you"],{}),
  E("library:M-04","understand","m04-understand",["暮铃的迟疑","Luna hesitates"],["暮铃的迟疑：你谢过她一路陪着你 · 她的铃声慢了一点","Luna hesitates — you thanked her for staying: her bells come a little slower"],{pace:.94}),
  E("library:M-04","distance","m04-distance",["想清楚了","A clear head"],["想清楚了：你先独自想过一遍 · 你的猫多 10 点生命","A clear head — you thought it over alone first: your cat has +10 HP"],{catHp:10}),
  E("library:M-04","anger","m04-anger",["那次的火气","That anger"],["那次的火气：你怪暮铃没早说 · 她唱得更急，你的和弦更重","That anger — you blamed Luna for not telling you: she sings faster, your chords hit harder"],{pace:1.05,chordMul:1.25},["火气：和弦更重","Anger: heavier chord"])
 ]),
 // The false echoes: who you flew behind in the sky (S-02), and what you did with Luna's extra can (S-04).
 "finale:B-02":Object.freeze([
  FINN,WREN,
  E("sky:S-04","joke","s04-joke",["暮铃的笑声","Luna's laugh"],["暮铃的笑声：你逗她笑过 · 每个和弦回 3 点生命","Luna's laugh — you made her laugh: each chord heals 3"],{chordHeal:3},["暮铃笑了 +{v}","Luna laughs +{v}"]),
  E("sky:S-04","company","s04-company",["那罐罐头","The shared can"],["那罐罐头：你陪暮铃吃过 · 你的猫多 15 点生命","The shared can — you ate with Luna: your cat has +15 HP"],{catHp:15}),
  E("sky:S-04","search","s04-search",["暮铃替你记着","Luna remembers"],["暮铃替你记着：你答应帮她找朋友 · 前 2 句敲回时按键不隐藏","Luna remembers — you offered to find her friend: keys stay shown for 2 phrases"],{showKeys:2},["暮铃替你记着按键","Luna keeps the keys shown"])
 ]),
 // The Memory Devourer: what you told Luna at the gates (B-01) is the plan you fight it with.
 "finale:B-03":Object.freeze([
  E("finale:B-01","stop","b01-stop",["二重唱","Duet"],["二重唱：你先让暮铃停下听你说 · 她的铃先答每句开头，噬忆兽更弱","Duet — you made Luna stop and listen: her bell opens each phrase; the Devourer is weaker"],{duet:2},null,.875),
  // "This time, I choose": the standard duel, chords +20%, and Luna joins on the phrase that can end the fight (ring-back
  // duetEnd: the foe is within one clean phrase of falling); if that phrase does not finish it, she stays to the end.
  E("finale:B-01","challenge","b01-challenge",["你自己选的路","Your own choice"],["你自己选的路：你说「这次我自己选」 · 和弦伤害 +20%；到最后一句暮铃才加入","Your own choice — \u201cThis time, I choose\u201d: chords +20%; Luna joins for the final phrase"],{chordMul:1.2,duetEnd:2},["你自己选：和弦 +20%","Your choice: chord +20%"])
 ])
});
// The story's choices for this save: the live story runtime (its snapshot has old-save fixes applied) when it reads this
// same save, else the saved story state. Anything unreadable is no choice at all.
export function storyChoices(S,win=globalThis){
 let c=null;
 try{if(win?.State?.S===S){const snap=win.CatBondResonance?.snapshot?.();if(snap&&typeof snap.choices==="object")c=snap.choices;}}catch{}
 if(!c){const r=S&&typeof S==="object"?S.resonance:null;if(r&&typeof r==="object"&&r.choices&&typeof r.choices==="object")c=r.choices;}
 return c&&!Array.isArray(c)?Object.fromEntries(Object.entries(c).filter(([,v])=>typeof v==="string")):{};
}
// The edges one finale duel gets from those choices (copies, safe to hand to the engine).
export function edgesFor(key,choices){
 const list=STORY_EDGES[key];if(!list||!choices||typeof choices!=="object")return [];
 return list.filter(x=>choices[x.from]===x.pick).map(({edge:e,hpMul})=>({id:e.id,label:[...e.label],text:[...e.text],...(e.cue?{cue:[...e.cue]}:{}),fx:{...e.fx},...(hpMul?{hpMul}:{})}));
}
// The foe HP after the choices' hpMul (rounded to 10s; never below half).
export const edgeHp=(hp,edges)=>{const m=(edges||[]).reduce((k,e)=>k*(Number(e?.hpMul)>0?Number(e.hpMul):1),1);return Math.round(hp*Math.max(.5,Math.min(1,m))/10)*10;};
export const isEchoFinale=plan=>plan?.kind==="finale"&&plan.key===ECHO_FINALE;
export function planDuel(b,S){
 if(!b)return null;
 if(b.resonanceFinale){const id=String(b.resonanceFinale.id||""),foe=FINALE_FOES[id];if(!foe)return null;
  // The last fight is the ending callback: every earned tone answers once (ring-back opts.once, cap lifted).
  const edges=edgesFor(id,storyChoices(S)),twist=FINALE_TWISTS[id]||null;
  return {kind:"finale",region:"finale",key:id,tier:3,foe:{name:[...foe.name],hp:edgeHp(foe.hp,edges)},...(id===ECHO_FINALE?{echo:true}:{}),...(twist?{twist}:{}),...(edges.length?{edges}:{})};}
 const d=duelState(S)||{won:{},bells:{}};
 const guardian=!!(b.libraryEncounter||b.forgeState||b.storyBoss);
 const region=String(b.libraryEncounter?.region||b.regionalCombat?.region||b._analyticsRegion||"yard");
 const won=d.won?.[region]|0;
 if(guardian){const id=b.libraryEncounter?.bossId||(b.forgeState?"forge":b.storyBoss?"story-boss":region),hard=!!b.libraryEncounter?.trial;
  const tier=duelTier(hard?"hard":"guardian",won);
  // A Guardian Trial keeps its rule in the duel (guardian-trials duelRule, read through the global: no static import).
  const rule=hard?trialRule(b.libraryEncounter.trial):null;
  const twist=GUARDIAN_TWISTS[id]||null;
  // Allies' edges from earlier choices; a No Ally trial (nobody helps) drops them.
  const edges=rule?.noMercy?[]:edgesFor("guardian:"+id,storyChoices(S));
  return {kind:"guardian",region,key:"guardian:"+id,tier,verses:risingVerses(tier),foe:foeFor(b),...(hard?{trial:true}:{}),...(rule?{rule}:{}),...(twist?{twist}:{}),...(edges.length?{edges}:{})};}
 const tier=duelTier("wild",won);
 const twist=Object.hasOwn(REGION_TWISTS,region)?REGION_TWISTS[region]:null;
 return {kind:"wild",region,key:"wild:"+region+":"+tier,tier,foe:foeFor(b),...(twist?{twist,light:true}:{})};
}

// ---------- hold and resolve the real battle ----------
// The game loop calls b.update(dt) and then endBattle() once b.done. An own no-op update
// overrides every prototype wrapper (regional, forge, finale, tones), so nothing ticks while held.
export function holdBattle(b){
 if(!b||b.__duelHold)return;
 b.__duelHold=true;
 b.__duelOwnUpdate=Object.prototype.hasOwnProperty.call(b,"update")?b.update:null;
 b.update=function(){};
}
export function releaseBattle(b){
 if(!b||!b.__duelHold)return;
 b.__duelHold=false;
 if(b.__duelOwnUpdate)b.update=b.__duelOwnUpdate;else delete b.update;
 delete b.__duelOwnUpdate;
}
// Feed a guardian's own bell rating (regional-combat bellRating reads regionalCombat.echo).
function feedGuardianEcho(b,res){
 const r=b.regionalCombat;if(!r)return;
 // A skipped guardian rang nothing: no echoes, and the mark regional-combat's bellRating reads to rate it 0 bells.
 if(res?.skipped){r.echo={eligible:0,hits:0,chords:0,skipped:true};return;}
 // Engine stats: {perfect,good,miss,chords,...} (ring-back.mjs resultOf).
 const st=res?.stats||{},bells=clampBells(res?.bells);
 const rung=(st.perfect|0)+(st.good|0),played=rung+(st.miss|0);
 const eligible=played||10,hits=played?rung:Math.round(10*(bells>=3?1:bells===2?.6:.3));
 r.echo={...(r.echo||{}),eligible,hits:Math.min(eligible,hits),chords:Number(st.chords)||r.echo?.chords||0};
}
// A won finale duel completes the finale fight in the battle's own terms, so finale-combat's endBattle
// commits it exactly as before. The duel's chords are the battle events: each chord lights the next
// regional bell (B-03 replies use the chord times), then the bells hold for the stable interval.
export function completeFinale(b,res={}){
 const f=b?.resonanceFinale;if(!f)return false;
 const T=Math.max(4,Number(res.elapsed)||0),chords=(res.chordAt||[]).map(Number).filter(Number.isFinite);
 const kill=pred=>{for(const e of b.enemies||[])if(pred(e)){e.hp=0;e.alive=false;}};
 if(f.id==="finale:B-01"){f.shieldBroken=true;f.extractionStopped=true;f.probeChanged=true;for(const n of f.nodes||[]){n.done=true;n.integrity=Math.max(1,Number(n.integrity)||0);}kill(()=>true);}
 else if(f.id==="finale:B-02"){f.extractionStopped=true;f.probeChanged=true;if(!(f.confirmed instanceof Set))f.confirmed=new Set();for(let g=0;g<(f.echoGroups|0);g++)f.confirmed.add(g);kill(()=>true);}
 else if(f.id==="finale:B-03"){
  const nodes=f.nodes||[],n=nodes.length;let last=0;
  nodes.forEach((node,i)=>{
   node.done=true;node.integrity=Math.max(1,Number(node.integrity)||0);
   const r=node.reply;if(!r)return;
   const at=Math.max(1,Math.min(T,chords[i]!=null?chords[i]:T*(i+1)/(n+1)));
   r.cleared=true;r.interference=0;r.interruptedAt=null;r.secondAt=at;r.firstAt=at-.5;r.clearAt=Math.max(0,r.firstAt-.3);r.progress=2;r.done=true;
   last=Math.max(last,at);
  });
  f.elapsed=Math.max(Number(f.elapsed)||0,T,last+1.2);
  kill(()=>true);
 }else return false;
 f.elapsed=Math.max(Number(f.elapsed)||0,T);
 f.done=true;b.projectiles=[];b.captureSeq=null;
 return true;
}
export function resolveBattle(game,b,win,res={}){
 releaseBattle(b);
 if(!b||b.done)return false;
 if(game){game.keys={};if(game.mouse)game.mouse.down=false;game.battleHelpOpen=false;game._storyBossPause=false;game.setBattleHelpVisible?.(false);}
 b.projectiles=[];b.enemyProjectiles=[];b.captureSeq=null;
 if(win){
  for(const e of b.enemies||[]){e.hp=0;e.alive=false;}
  b.captureReady=false;
  if(b.libraryEncounter){b.libraryEncounter.cleared=true;feedGuardianEcho(b,res);}
  if(b.resonanceFinale)completeFinale(b,res);
  b._timeCapLoss=false;
  b.finish(true);
 }else{
  for(const f of b.team||[]){f.hp=0;f.alive=false;}
  b._timeCapLoss=false;
  b.finish(false);
 }
 return true;
}

// ---------- engine lookup (at call time, so load order never matters) ----------
export async function loadEngine(){
 const g=globalThis.StarbellRingBack;if(typeof g?.startDuel==="function")return g;
 try{const m=await import(ENGINE_URL);return typeof m?.startDuel==="function"?m:(typeof m?.default?.startDuel==="function"?m.default:null);}catch(e){console.warn("Ring Back engine not loaded",e);return null;}
}
// ---------- the game Menu during a duel ----------
// Opening the Menu pauses the beat. In a battle the Menu has no Retreat/Title rows, so a duel adds its own
// "Leave the duel" row (the classic 撤退: the battle ends as a voluntary retreat). Closing the Menu resumes.
export const LEAVE_LABEL=Object.freeze(["离开对决（撤退）","Leave the duel (retreat)"]);
export function watchMenu(doc,ctl,onLeave){
 const menu=doc?.getElementById?.("cb-system-menu");if(!menu||!ctl)return()=>{};
 const sync=()=>{
  const open=!menu.hidden;
  if(open){ctl.pause?.();
   const card=menu.querySelector(".cb-system-card");
   if(onLeave&&card&&!card.querySelector("[data-sb-duel-leave]")){ // the opening (no onLeave) only pauses
    const b=doc.createElement("button");b.type="button";b.dataset.sbDuelLeave="1";b.className="sb-duel-leave";b.textContent=tr(LEAVE_LABEL);
    b.onclick=()=>{menu.querySelector('[data-system="close"]')?.click();if(!menu.hidden)menu.hidden=true;onLeave();};
    const head=card.querySelector("header");if(head)head.after(b);else card.prepend(b);
   }
  }else ctl.resume?.();
 };
 const mo=new (doc.defaultView?.MutationObserver||globalThis.MutationObserver)(sync);
 mo.observe(menu,{attributes:true,attributeFilter:["hidden"],childList:true,subtree:true});sync();
 return()=>{mo.disconnect();menu.querySelectorAll("[data-sb-duel-leave]").forEach(e=>e.remove());};
}
export function loadout(){const B=globalThis.StarbellBellTones,eq=B?.equipped?.();return Array.isArray(eq)?eq.slice(0,Math.max(2,Number(B?.slots?.())||2)):[];}
// The two-slot bell setup card before a story duel (ring-back.mjs opts.setup). Picks go through bell-tones
// toggle(), so they save and come back pre-selected next time. No owned tone (or no tones module): no card.
// The finale's last fight gets the echo card instead: every owned tone, listed, no choices.
export function setupFor(plan,tones,S){
 if(!plan||plan.kind==="opening"||!tones||typeof tones.owned!=="function")return null;
 const own=tones.owned(S);if(!Array.isArray(own)||!own.length)return null;
 if(isEchoFinale(plan))return {echo:true,tones:[...own]};
 if(typeof tones.toggle!=="function")return null;
 return {slots:Number(tones.slots?.(S))||2,tones:[...own],picked:()=>[...(tones.equipped?.(S)||[])],toggle:id=>tones.toggle(id,S),cost:id=>Number(tones.toneCost?.(id,S))||0};
}

// Run one duel over a held battle (the engine injects its own css/ring-back.css). deps: {getEngine, host, State, loadout, setLive, setup(plan,S)}
export async function runBattleDuel(game,b,deps){
 const S=deps.State?.S,live=on=>deps.setLive?.(on);
 const bail=()=>{releaseBattle(b);live(false);};
 if(!b||game?.battle!==b||b.done)return bail();
 const plan=planDuel(b,S);if(!plan)return bail();
 const engine=await deps.getEngine();
 if(!engine||game.battle!==b||b.done)return bail();
 let ended=false,unwatch=()=>{},ctl=null;
 const onEnd=(res={})=>{
  if(ended)return;ended=true;unwatch();
  const win=!!res.win,skipped=!win&&!!res.skipped&&canSkip(plan);
  if(win&&deps.State?.S===S){recordDuel(S,plan,true,res.bells,res.stats);try{deps.State.save?.();}catch{}}
  // A skip clears the fight for the story (as a win would) with no duel record and no bells.
  b.__duelResult={win:win||skipped,bells:win?clampBells(res.bells):0,tier:plan.tier,key:plan.key,...(skipped?{skipped:true}:{})};
  if(game.battle===b)resolveBattle(game,b,win||skipped,skipped?{...res,bells:0,skipped:true}:res);else releaseBattle(b);
  deps.later?deps.later(()=>live(false),160):live(false);
 };
 let setup=null;try{setup=deps.setup?.(plan,S)||null;}catch(e){console.warn("Ring Back bell setup skipped",e);}
 const echo=isEchoFinale(plan),tones=echo?(setup?.echo?[...setup.tones]:[]):(deps.loadout?.()||[]);
 const extra=echo?{toneCap:6,once:true}:{};
 const allVerses=Array.isArray(plan.verses)&&plan.verses.length?plan.verses:[plan.tier];
 // An easy early fight is one duel, not three in a row (stranger r19: 「第 1/3 场」 as the first fight was too long).
 const verses=earlyFight(S)?.easy?allVerses.slice(0,1):allVerses;
 const resume=verses.length>1?verseResume(S,plan.key,verses):null,first=resume?.i||0,parts=resume?.parts||[];
 if(resume)plan.resumedAt=first;
 // Verse progress and mercy are in the save: write them now, so a reload mid-fight keeps them (a full win saves in onEnd).
 const persist=()=>{if(deps.State?.S===S)try{deps.State.save?.();}catch{}};
 const startVerse=i=>{const early=earlyFight(S),tier=early?.capTier?Math.min(verses[i],early.capTier):verses[i];
  const mk=plan.key+"#"+i;
  // goalCard: the goal is named on the setup card (first verse) or the opening line and the HUD chip (every verse).
  const goal=hasGoal(plan)&&!early?.noGoal?{goalCard:true,...(i===verses.length-1?{goal:{...GUARDIAN_GOAL,have:echoesIn(parts)}}:{})}:{};
  // Each guardian's first verse opens with one slow demo phrase of its twist (not in a Trial replay).
  const demo=plan.kind==="guardian"&&!plan.trial&&plan.twist&&!early?.noTwist&&i===0?{demo:true}:{};
  const vf=verseFoe(plan.foe,tier,i,verses.length);
  return engine.startDuel({host:deps.host(),foe:early?.easy?{...vf,hp:Math.min(Number(vf?.hp)||160,160)}:vf,tier,region:plan.region,art:{cat:artUrl("cat"),bell:artUrl("bell"),backdrop:regionArt(plan.region)},chapter:()=>chapterOf(deps.State?.S||S),loadout:tones,setup:i===first?setup:null,...goal,...demo,planTier:early?.capTier?Math.min(Math.max(...verses),early.capTier):Math.max(...verses),mercy:mercyFor(S,mk),...(plan.rule?{rule:plan.rule}:{}),...(plan.edges?.length?{edges:plan.edges}:{}),...(plan.twist&&!early?.noTwist?{twist:plan.twist,...(plan.light?{light:true}:{})}:{}),...extra,
   ...(canSkip(plan)?{skip:[...STORY_SKIP],skipAfter:SKIP_AFTER}:{}),
   // Until the first story or wild fight is won, the duel coaches each action once, and each trick is said the moment it first appears.
   ...(firstFight(S)?{coach:true}:{}),
   ...(early?.maxBells?{maxBells:early.maxBells,startBells:early.startBells,...(early.easy?{easy:true}:{}),...(early.safe?{safe:true}:{}),...(early.practice?{practice:true}:{})}:{}),
   onEnd:res=>{if(ended)return;
    // Skipped: the whole fight is past. Its verse progress and mercy are cleared (nothing to resume).
    if(res?.skipped&&!res.win&&canSkip(plan)){setMercy(S,mk,0);if(verses.length>1)keepVerses(S,plan.key,verses,0,[]);persist();onEnd({...res,win:false,skipped:true});return;}
    parts.push(res||{});
    if(res?.win)setMercy(S,mk,0);else if(!res?.skipped)setMercy(S,mk,(Number(res?.mercy)|0)+1);
    if(res?.win&&i<verses.length-1){if(verses.length>1)keepVerses(S,plan.key,verses,i+1,parts);persist();try{ctl=b.__duelCtl=startVerse(i+1);}catch(e){console.error(e);onEnd(mergeVerses(parts,hasGoal(plan)?GUARDIAN_GOAL:null));}return;}
    if(res?.win&&verses.length>1)keepVerses(S,plan.key,verses,0,[]);
    if(!res?.win)persist();
    onEnd(verses.length>1?mergeVerses(parts,hasGoal(plan)?GUARDIAN_GOAL:null):res);}});};
 try{ctl=b.__duelCtl=startVerse(first);}
 catch(e){console.error("Ring Back duel failed to start; playing the arena fight",e);return bail();}
 // Leave through the Menu: stop the duel, then end the real battle the way the classic 撤退 button does.
 const leave=()=>{if(ended)return;ended=true;unwatch();try{ctl?.stop?.();}catch{}
  releaseBattle(b);b.__duelResult={win:false,left:true,tier:plan.tier,key:plan.key};
  if(game.battle===b&&!b.done){if(game){game.keys={};if(game.mouse)game.mouse.down=false;game._storyBossPause=false;game.battleHelpOpen=false;game.setBattleHelpVisible?.(false);}b.projectiles=[];b.enemyProjectiles=[];b.captureSeq=null;b._timeCapLoss=false;b.finish(false);}
  live(false);};
 unwatch=watchMenu(deps.doc,{pause:()=>ctl?.pause?.(),resume:()=>ctl?.resume?.()},leave);
 // The battle vanished under the duel (slot change, reload path): drop the overlay too.
 const guard=()=>{if(ended)return;if(game.battle!==b||b.done){ended=true;unwatch();try{ctl?.stop?.();}catch{}releaseBattle(b);live(false);return;}deps.later(guard,500);};
 if(deps.doc&&deps.later)deps.later(guard,500);
 return plan;
}

// ---------- stage guard ----------
// While the opening line or a duel is up, nothing under it takes input: the story dialogue, the garden quest
// bar and the intro cards cannot be tapped or focused through it (Q1 fix 1). Only the duel, the opening line
// and the game Menu (button and panel) stay live.
const GUARD_KEEP="#sb-duel,#sb-duel-opening-line,#cb-system-menu,#map-menu,#cb-system-toggle";
export function guardStage(host,on){
 if(!host?.children)return 0;let n=0;
 if(on){for(const c of host.children){if(c.matches?.(GUARD_KEEP)||c.querySelector?.(GUARD_KEEP)||c.inert)continue;c.inert=true;c.dataset.sbDuelInert="1";n++;}}
 else for(const c of [...host.children])if(c.dataset?.sbDuelInert){c.inert=false;delete c.dataset.sbDuelInert;n++;}
 return n;
}

// ---------- browser wiring ----------
const CSS=`
html.sb-duel #cb-player-first-intro:not([data-sb-duel-ok]){display:none!important}
html.sb-duel #panel:has(.prebattle-actions > #bp-go),html.sb-duel #panel:has(.prebattle-actions > #cp-go){visibility:hidden!important}
html.sb-duel-live #battle-ui,html.sb-duel-live #duo-burst,html.sb-duel-live #scene,html.sb-duel-live #battle-help,html.sb-duel-live #battle-coach-card{visibility:hidden!important}
html.sb-duel-live .toast-battle{display:none!important}
html.sb-duel-guard #stage>:not(#sb-duel):not(#sb-duel-opening-line):not(#cb-system-menu):not(#cb-system-toggle):not(#map-menu):not(:has(#map-menu,#cb-system-toggle,#cb-system-menu)){pointer-events:none!important}
html.sb-duel-live #cb-finale-hud,html.sb-duel-live #cb-finale-compact,html.sb-duel-live #cb-finale-ring{visibility:hidden!important}
html.sb-duel-live #cb-system-menu [data-system="skills"]{display:none!important}
#cb-system-menu .sb-duel-leave{display:flex;align-items:center;justify-content:center;box-sizing:border-box;width:calc(100% - 24px);min-height:48px;margin:8px 12px;padding:8px 14px;border:2px solid #8a3b2b;border-radius:12px;background:#fff3dc;color:#7a2e20;font:inherit;font-weight:800;cursor:pointer}
html.sb-duel-live #battle-ui .battle-tools,html.sb-duel-live #btn-auto,html.sb-duel-live #btn-flee,html.sb-duel-live #battle-help-toggle{display:none!important}
#sb-title-pills{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:10px auto 0;pointer-events:auto}
.cb-intro-titleblock>#sb-title-pills{margin:8px auto 0}
#sb-title-pills>#sb-duel-classic-toggle,#sb-title-pills>#sb-title-lang{margin:0}
#sb-duel-classic-toggle{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-height:44px;min-width:44px;margin:10px auto 0;padding:8px 16px;border:1px solid #bba780;border-radius:10px;background:#fff8e9;color:#443b2d;font:inherit;font-size:15px;line-height:1.25;cursor:pointer}
#sb-title-lang{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-height:44px;min-width:44px;margin:10px auto 0;padding:8px 16px;border:1px solid #bba780;border-radius:10px;background:#fff8e9;color:#443b2d;font:inherit;font-size:15px;line-height:1.25;cursor:pointer}
#sb-duel-opening-line .sb-duel-opening-voice{font-size:.7em;color:#cdbb96;margin-bottom:6px}
#sb-duel-opening-line{position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);z-index:70;box-sizing:border-box;width:min(92%,440px);padding:18px 16px;border:1px solid #cdbb96;border-radius:16px;background:#2c2635;color:#f6ecd8;text-align:center;font-size:clamp(18px,3.4vmin,26px);line-height:1.4}
`;
function mountToggle(doc,classic,win,showDuel=true){
 const host=doc.querySelector("#intro .cb-title-content")||doc.getElementById("intro");if(!host||doc.getElementById("sb-duel-classic-toggle"))return;
 const btn=doc.createElement("button");btn.type="button";btn.id="sb-duel-classic-toggle";
 const paint=()=>{btn.textContent=classic?tr(["回响对决版","Ring Back version"]):tr(["经典版","Classic version"]);/* one language per screen (GAME-CRAFT V9) */btn.setAttribute("aria-label",classic?tr(["切换到回响对决版","Switch to the Ring Back version"]):tr(["切换到经典版","Switch to the classic version"]));};
 btn.onclick=()=>{try{classic?win.localStorage.removeItem(CLASSIC_KEY):win.localStorage.setItem(CLASSIC_KEY,"1");}catch{}win.location.href=toggleHref(win.location.href,!classic);};
 // The game's own language switch (Menu > Settings > Language) one tap from the title; it never follows the browser locale.
 const lang=doc.createElement("button");lang.type="button";lang.id="sb-title-lang";
 const paintLang=()=>{const zhNow=win.MorrowwishI18n?.get?.()==="zh";lang.textContent=zhNow?"English":"中文";lang.lang=zhNow?"en":"zh";lang.setAttribute("aria-label",zhNow?"Switch to English · 切换到英文":"切换到中文 · Switch to Chinese");lang.hidden=!win.MorrowwishI18n?.set;};
 lang.onclick=()=>{const i18n=win.MorrowwishI18n;if(!i18n?.set)return;i18n.set(i18n.get?.()==="zh"?"en":"zh");};
 const wrap=doc.createElement("div");wrap.id="sb-title-pills";if(showDuel)wrap.append(btn,lang);else wrap.append(lang); // main path: the language pill only, no duel switch
 paint();paintLang();win.addEventListener("morrowwish-language-change",()=>setTimeout(()=>{paint();paintLang();},0));
 // lang.js loads deferred: label the button once it is there.
 if(!win.MorrowwishI18n)win.addEventListener?.("DOMContentLoaded",()=>setTimeout(paintLang,0),{once:true});
 // Phones: the title's parts are absolutely placed, so a loose pill rose to the top over the MORROW WISH line (Q2).
 // There it goes under the title and subtitle instead; desktop keeps it under the buttons.
 const mq=win.matchMedia?.("(max-width:760px),(pointer:coarse)");
 const place=()=>{const block=host.querySelector(".cb-intro-titleblock"),actions=host.querySelector(".cb-intro-actions");
  if(mq?.matches&&block){if(wrap.parentElement!==block)block.append(wrap);}else if(actions){if(wrap.previousElementSibling!==actions)actions.after(wrap);}else if(wrap.parentElement!==host)host.append(wrap);};
 place();mq?.addEventListener?.("change",place);
}
function install(win){
 loadMemories(); // warm the memory list for the win cards (amendment 3)
 const doc=win.document;
 // RPG core (Project Agent, jxianhua 23:40 PST): the duel is off the main path. Every fight is the shared battle (battle.js)
 // with its own first-battle tour. The duel runs only on an explicit opt-in (?ringback=1, kept for the
 // later optional 铃谱 challenge), and the title no longer offers a "Ring Back version" switch.
 const classic=!ringBackOptIn(win.location.search); // per load only: nothing stored, no in-game link sets it
 const style=doc.createElement("style");style.id="sb-duel-integration-css";style.textContent=CSS;
 if(classic){const pills=()=>mountToggle(doc,true,win,false);if(doc.readyState==="loading")doc.addEventListener("DOMContentLoaded",pills,{once:true});else pills();
  hookActionWins(win);style.textContent=CSS.split("\n").filter(l=>l.includes("#sb-duel-classic-toggle")||l.includes("#sb-title-")).join("\n");doc.head.append(style);return;}
 doc.documentElement.classList.add("sb-duel");doc.head.append(style);
 const startToggle=()=>mountToggle(doc,false,win,false); // opt-in: the language pill only; a plain load is the main game
 if(doc.readyState==="loading")doc.addEventListener("DOMContentLoaded",startToggle,{once:true});else startToggle();
 const guard=on=>{doc.documentElement.classList.toggle("sb-duel-guard",!!on);guardStage(doc.getElementById("stage"),!!on);};
 const setLive=on=>{doc.documentElement.classList.toggle("sb-duel-live",!!on);guard(on);};
 const host=()=>doc.getElementById("stage")||doc.body;
 const deps={getEngine:loadEngine,host,doc,guard,get State(){return win.State;},loadout,setLive,later:(fn,ms)=>win.setTimeout(fn,ms),
  setup:(plan,S)=>setupFor(plan,win.StarbellBellTones,S)};
 // 1. Every battle is a duel: hold at creation, plan once the caller has finished setting the battle up.
 const GP=win.Game?.prototype;
 if(GP&&!GP.__duelWrapped){
  const start=GP.startBattle;GP.__duelWrapped=true;
  GP.startBattle=function(...args){
   const r=start.apply(this,args),b=this.battle;
   if(b&&!b.__duelHooked){b.__duelHooked=true;holdBattle(b);setLive(true);Promise.resolve().then(()=>runBattleDuel(this,b,deps)).catch(e=>{console.error(e);releaseBattle(b);setLive(false);});}
   return r;
  };
 }
 // 2. No pre-fight modal: press its Start button the moment it is mounted (before paint).
 const panel=doc.getElementById("panel");
 if(panel)new win.MutationObserver(()=>{
  const go=panel.querySelector(".prebattle-actions > #bp-go, .prebattle-actions > #cp-go");
  if(go&&panel.classList.contains("open")&&!go.dataset.sbDuelPressed){go.dataset.sbDuelPressed="1";go.click();}
 }).observe(panel,{childList:true,subtree:true,attributes:true,attributeFilter:["class"]});
 // 3. A new game opens on a tier-0 duel; the opening cards wait for the win.
 const stage=doc.getElementById("stage");
 if(stage)new win.MutationObserver(()=>{
  const intro=doc.getElementById("cb-player-first-intro");
  if(!intro||intro.dataset.sbDuelOk||intro.dataset.sbDuelPending)return;
  intro.dataset.sbDuelOk="1";
 }).observe(stage,{childList:true});
 // No opening duel (director RETURN 07:29Z, jxianhua 23:33 PST: the music duel is our addition and must not be a fresh
 // player's first screen). The intro ends in the garden story; the first duel is the first story fight, and it is the tutorial.
}
async function openingDuel(win,intro,deps,done){
 const doc=win.document,owner=win.State?.S;let unwatch=()=>{};
 const show=()=>{const g=win.__game;if(g){g.keys={};if(g.mouse)g.mouse.down=false;} // duel keys never leak into garden walking
  unwatch();deps.guard?.(false);if(typeof done==="function")done();else{intro.hidden=false;intro.inert=false;}};
 const line=doc.createElement("div");line.id="sb-duel-opening-line";line.setAttribute("role","status");
 const who=doc.createElement("div");who.className="sb-duel-opening-voice";who.textContent=tr(OPENING_VOICE);
 const said=doc.createElement("div");said.textContent=tr(OPENING_LINE);line.append(who,said);
 deps.host().append(line);deps.guard?.(true);
 // The voice stays on screen: here while the engine loads, then pinned under the foe bar until the first answer.
 const engine=await deps.getEngine();
 line.remove();
 if(!engine||!intro.isConnected||win.State?.S!==owner)return show();
 let ended=false,mercy=0;
 const run=()=>{ended=false;try{ctl=engine.startDuel({host:deps.host(),foe:{...OPENING_FOE,portrait:artUrl("bell")},tier:0,region:"opening",loadout:[],pin:{who:[...OPENING_VOICE],line:[...OPENING_LINE],reply:[...OPENING_REPLY]},skip:[...OPENING_SKIP],coda:[...OPENING_CODA],mercy,easy:true,coach:true,loseContinue:false,
  // GAMEPLAY-PLAN (c): the opening cannot be lost. Phrase 1 waits for each tap; misses cost the chord, never HP.
  practice:true,safe:true,maxBells:2,chapter:()=>chapterOf(owner),art:{backdrop:artUrl("garden"),cat:artUrl("cat"),bell:artUrl("bell")},onEnd:(res={})=>{
  if(ended)return;ended=true;
  if(win.State?.S!==owner){deps.guard?.(false);return;}
  if(res.win){recordDuel(owner,{kind:"opening",key:"opening",region:"opening",tier:0},true,res.bells);try{win.State.save?.();}catch{}show();return;}
  // A loss offers Retry (engine, same duel) and Skip to the story (loseContinue false: no Continue).
  if(res.skipped){show();return;}
  mercy=Math.min(9,(Number(res.mercy)|0)+1);win.setTimeout(run,300);
 }});unwatch();unwatch=watchMenu(doc,{pause:()=>ctl?.pause?.(),resume:()=>ctl?.resume?.()},null);}catch(e){console.error("Ring Back opening duel failed; showing the story cards",e);show();}};
 let ctl=null;
 run();
}
if(typeof window!=="undefined"&&window.document)install(window);
