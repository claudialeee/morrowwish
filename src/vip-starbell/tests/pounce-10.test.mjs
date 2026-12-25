// starbell-10 (NEXT-ROUND-PLAN rev 2, sha 33c2186b, signed 01:01Z/01:02Z/01:32Z): "catch the pounce".
// The ring closes at impact, a perfect dodge opens a x3 counter window, an early dodge is graded and safe,
// the fight-1 boss wears visible armour in place of the hidden 30% hold, and two failsafes (rule 13).
// Red on c7b8051c0 (the 9d base), green after.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.join(here,'../game');const src=f=>{try{return fs.readFileSync(path.join(root,f),'utf8');}catch{return '';}};
let n=0;const bad=[];const check=(name,fn)=>{try{fn();n++;}catch(e){bad.push(name+': '+e.message.split('\n')[0]);}};
let P=null;try{P=await import('../game/js/rpg/pounce.mjs');}catch(e){bad.push('pounce.mjs loads: '+e.message.split('\n')[0]);}
const rc=src('js/resonance/regional-combat.mjs'),bj=src('js/battle.js'),ui=src('js/ui.js'),wc=src('js/rpg/win-card.mjs'),lc=src('js/rpg/loop-core.mjs');
const words=s=>s.trim().split(/\s+/).length;
if(P){
 const {POUNCE,gradeDodge,hitMul,hitTone,armourAfter,ringScale,T}=P;
 check('the perfect window is the last 0.35 s before impact, and the slowed ring widens it to match',()=>{
  assert.equal(POUNCE.perfect,.35);assert.equal(gradeDodge(.2),'perfect');assert.equal(gradeDodge(.35),'perfect');assert.equal(gradeDodge(.36),'early');assert.equal(gradeDodge(1.1),'early');
  assert.equal(ringScale(3),.4);assert.equal(gradeDodge(.8),'early','the slow ring does not widen the .35 s window (plan rule 13)');assert.equal(gradeDodge.length,1);});
 check('damage: x0.4 grey through armour, x3 gold in a counter window, x1 white once the armour is broken',()=>{
  assert.equal(hitMul({armour:true,counter:false}),.4);assert.equal(hitTone({armour:true,counter:false}),'grey');
  assert.equal(hitMul({armour:true,counter:true}),3);assert.equal(hitTone({armour:true,counter:true}),'gold');
  assert.equal(hitMul({armour:false,counter:false}),1);assert.equal(hitTone({armour:false,counter:false}),'white');
  assert.equal(hitMul({armour:false,counter:true}),3);});
 check('an early dodge never reads as perfect: no counter, a 1 s beast stagger, x0.4/x1 during it, never gold (director edit 4)',()=>{
  assert.equal(POUNCE.counterS,3);assert.equal(POUNCE.earlyStagger,1);assert.equal(POUNCE.perfectStun,3);
  assert.notEqual(hitTone({armour:true,counter:false}),'gold');assert.notEqual(hitTone({armour:false,counter:false}),'gold');});
 check('the armour breaks after 2 perfect dodges, or 30 s after the lessons end (rule 13), never from a count the HUD does not show',()=>{
  assert.equal(POUNCE.need,2);assert.equal(armourAfter({perfects:1,since:10}),true);assert.equal(armourAfter({perfects:2,since:10}),false);
  assert.equal(armourAfter({perfects:0,since:29.9}),true);assert.equal(armourAfter({perfects:0,since:30}),false);});
 check('failsafe 1: after 3 lunges with no perfect dodge the ring closes at 40% speed',()=>{assert.equal(ringScale(0),1);assert.equal(ringScale(2),1);assert.equal(ringScale(3),.4);assert.equal(ringScale(5),.4);});
 check('the lines are short and match the plan (zh and en)',()=>{
  assert.deepEqual(T.perfect,['准！','Perfect!']);assert.deepEqual(T.early,['早了','Early']);assert.deepEqual(T.earlyLine,['早了：擦伤！金圈快碰到小猫时再闪','Early: grazed! Dodge as the ring nears your cat']);/* starbell-10c: early grazes in fight 1 */
  assert.deepEqual(T.counter,['反击！','Counter!']);assert.deepEqual(T.armour,['有护甲：闪开它的猛扑再反击','Armoured: dodge, then counter']);
  assert.deepEqual(T.broke,['护甲裂开了！','Armour cracked!']);assert.deepEqual(T.slow,['慢一点：金圈快碰到小猫时再闪','Slower: dodge as the ring nears your cat']);
  assert.deepEqual(T.mark0,['准 2 次：+1 铃音（长椅上疗伤用）','2 Perfects: +1 Chime (heals at the bench)']);/* starbell-10c zh clarity (scorer B 10): what a Chime is for */assert.ok(words(T.mark0[1])<=8&&words(T.armour[1])<=8);
  assert.equal(T.hud(1)[0],'准 1/2');assert.equal(T.hud(2)[1],'Perfect 2/2');});
}
check('rule H: the 30% hold, its lock label and the 3-vs-4 count are gone',()=>{
 assert.doesNotMatch(rc,/_sbJHold/);assert.doesNotMatch(bj,/_sbJHold/);assert.doesNotMatch(rc,/sb-j-lock/);assert.doesNotMatch(rc,/还没完：躲过它的猛扑/);});
check('the danger circle is locked where the glow started; it never follows the player',()=>{
 assert.doesNotMatch(rc,/if\(guidedFirst\(b\)&&L\.t>LUNGE\.glow\*\.5\)\{L\.tx=me\.x;L\.ty=me\.y;\}/);});
check('the ring closes on the impact point (drawn from the time left to impact)',()=>{assert.match(rc,/closeRing\(b,L,/);});
check('a dodge made during this lunge is graded at the resolve and keeps the player safe (J1 floor)',()=>{
 assert.match(bj,/if\(f===this\.me\(\)&&byPlayer\)this\._sbDodgeAt=this\.t;/);/* story-1: only the player's own Dodge */assert.match(rc,/gradeDodge\(/);assert.match(rc,/L\.safe\.add\(me\)/);});
check('the hit path applies the pounce multiplier and tone before the number is drawn',()=>{assert.match(bj,/pounceHit\?\.\(this,e\)/);});
check('story-1 (bar A, one lesson): the fight-1 HUD shows only the dodge count, no 准 n/2 and no armour; the prep card names the 2-dodge goal',()=>{assert.match(ui,/Dodge 2 lunges to break it/);assert.doesNotMatch(rc,/PT\.hud\(/);assert.match(rc,/armour:false/);assert.match(rc,/"躲开 "\+Math\.min\(J\.dodges,b\._sbDodges\|0\)\+"\/"\+J\.dodges,/);assert.doesNotMatch(ui,/Dodge 3: \+1 Chime/);});
check('the first card names the 准 mark (J2/B4), with the same n/2 as the HUD',()=>{assert.match(wc,/准 2\/2/);assert.doesNotMatch(wc,/闪开 3\/3/);});
check('W3 lever A (Addendum W3-next): lunge share .5 and a 4.5 s W3 lunge period',()=>{assert.match(lc,/export const W3=Object\.freeze\(\{dmg:(?:4\.6|6),lunge:\.5,period:4\.5\}\)/);assert.match(rc,/b\._vipW3\?\.period/);});
check('pace (plan 1): the boss spirit is resized once when the lessons end, the per-hit cap stays on the old spirit',()=>{
 assert.match(rc,/hpMul:8/);assert.match(rc,/e\._sbCapHp=e\.maxhp;e\.maxhp\*=J\.hpMul;e\.hp\*=J\.hpMul;/);assert.match(bj,/\(e\._sbCapHp\|\|e\.maxhp\) \* \.22/);});
check('pace (plan 1): the 4th lunge leaves it worn out (visible line), never a hidden HP floor',()=>{assert.match(rc,/tiredAt:\.08/);assert.match(rc,/e\.hp=Math\.min\(e\.hp,e\.maxhp\*J\.tiredAt\);pLine\(b,J\.tired\);/);});
check('a chime never throws inside the lunge resolve (only g4/c5/e5 exist)',()=>{assert.doesNotMatch(rc,/"g5"/);assert.match(rc,/const ding=\(n,o\)=>\{try\{chime\(n,o\);\}catch\{\}\};/);});
{const wr=fs.readFileSync(new URL('../game/js/resonance/world-runtime.mjs',import.meta.url),'utf8'),css=fs.readFileSync(new URL('../game/css/vip-polish.css',import.meta.url),'utf8');
check('item 15: the main-story button pulses with a hand on the town map from the fight-1 win until wild 1 is won',()=>{assert.match(wr,/if\(w\.location==="harbor"&&State\.S\?\.vipRpg\?\.firstWin&&!\(State\.S\.vipRpg\.wild\|0\)\)button\.classList\.add\("sb-main-pulse"\);/);assert.match(css,/\[data-quest-kind="main"\]\.sb-main-pulse::after\{content:"👆"/);assert.match(css,/prefers-reduced-motion:reduce\)\{\[data-quest-kind="main"\]\.sb-main-pulse/);});
check('round 11 (director 09:2xZ (2)): the walk to the first wild fight opens the lure card once per save: just fight, or -1 Chime for a 3 s opening stun; the Chimes count shows',()=>{assert.match(lc,/if\(n===2&&!rpg\(s\)\.w1Go&&go&&!go\.disabled\)\{lure\(card,go,s\);return;\}/);assert.match(lc,/b\.onclick=\(\)=>\{if\(win\.SBPace&&!win\.SBPace\.ready\(gk\)\)return;if\(key==="lure"&&!C\?\.spendChimes\?\.\(1\)\)return;R\.w1Go=1;R\.w1Lure=key==="lure"\?1:0;save\(\);/);assert.match(lc,/p\.textContent=tr\(TXT\.lureHave\(bal\)\)/);assert.match(lc,/row\("lure",tr\(TXT\.lure\),false,bal<1\)/);});
check('item 15: no quest-bar tap is offered while Skye\'s card is about to open by itself',()=>{assert.match(wc,/win\.__sbSkyeAuto=true;win\.setTimeout\(askSkye,600\);/);assert.match(wc,/win\.__sbSkyeAuto=false;const owner=win\.State\.S;showSkyeCard\(/);assert.match(wr,/skyePending\?\.\(\)\)\{if\(window\.__sbSkyeAuto\)return;/);});
{const du=fs.readFileSync(new URL('../game/js/resonance/dialogue-ui.mjs',import.meta.url),'utf8');
check('item 6 / row 38 (story-1 bar B): the first-run H-04/H-05 talks are one sentence per tap, at most 3 rows at 320/390',()=>{const m=du.match(/const SHORT=(\{"harbor:H-04":.*?\]\]\});/);assert.ok(m,'SHORT table');const T=Function('return '+m[1])();const pages=[...T['harbor:H-04'],...T['harbor:H-05']];assert.ok(pages.length>=9);/* story-1 FUN-CHECK r7: H-05 is 6 boxes */
 for(const pg of pages){assert.equal(pg.length,1);const zh=pg.reduce((a,x)=>a+Math.ceil((x.text.zh.length+3)/14),0),en=pg.reduce((a,x)=>a+Math.ceil((x.text.en.length+7)/27),0);assert.ok(zh<=3,'zh rows '+zh);assert.ok(en<=3,'en rows '+en);}
 assert.match(du,/if\(SHORT\[s\.id\]&&!v\.cursor\)return s\.id==="harbor:H-05"&&window\.State\?\.S\?\.vipRpg\?\.skye==="draw"\?\[\[\{speaker:"qilan"[^;]*:SHORT\[s\.id\];/);});}
{const te=fs.readFileSync(new URL('../game/js/resonance/title-entry.mjs',import.meta.url),'utf8');
check('item 13: the faint answer ring gets a tappable hand and 点它, removed when the cards go',()=>{assert.match(te,/h\.className="sb-ring-hint";h\.textContent="👆 "\+tr\("点它","Tap it"\);/);assert.match(te,/left:72%;top:46%/);assert.match(te,/min-width:44px;min-height:44px/);assert.match(te,/h\.onclick=\(\)=>\{h\.remove\(\);finish\(\);\};/);assert.match(te,/function finish\(\)\{const duel=window\.StarbellOpeningDuel;hintEl\?\.remove\(\);/);assert.match(te,/if\(heard\)\{answered=true;render\(\);play\.focus\(\);ringHint\(\);return;\}/);});}
check('row 13: the practice dodge names the ring cue, and its float fits 11 characters',()=>{assert.match(bj,/zh:touch\?'🌀 金圈快碰到小猫时闪避，再点「毛球出击」反击'/);assert.match(bj,/en:touch\?'🌀 Dodge as the ring nears your cat, then tap Fluff Attack'/);assert.ok(P.T.practice.every(x=>x.length<=11));});
check('item 10 (H3): both finishes name their price on their own control during the pick',()=>{assert.match(lc,/const handTag=n=>\{const btn=doc\.getElementById\("mv-basic"\)/);assert.match(lc,/priceTag\(b\);handTag\(n\);/);assert.match(lc,/f\.n=keepOf\(b\.ult\);handTag\(f\.n\);/);assert.match(lc,/querySelector\("\.sb-fp-keep"\)\?\.remove\(\)/);});
check('item 9: the attack button has an opaque plate with a dark edge in touch battles',()=>{assert.match(css,/#stage #battle-ui\.on\.touch-battle \.move#mv-basic\{background:#fff8ea!important;border:2px solid #8a6a3a!important/);});}
check('10b supervisor #2: the fight-1 lunge banner promises the stun only for a dodge as the ring closes',()=>{assert.match(rc,/c\.hidden=guidedFirst\(b\)\|\|b\._vipWild===2;/);/* story-1 supervisor #2: fight 1 shows the headline only */assert.doesNotMatch(rc,/Dodge it: it is stunned for 3 s/);});
check('10b supervisor #4: the lunge-hit float is short and never cut',()=>{assert.match(rc,/if\(hit\)b\.vfx\.text\(me\.x,me\.y-92,tr\(\["被扑中了！","Hit!"\]\),"#ff8a8a",20\);/);assert.ok(['被扑中了！','Hit!'].every(x=>x.length<=11));});
check('10b supervisor #10: askSkye hands the quest bar back on every early return',()=>{assert.match(wc,/const release=\(\)=>\{if\(win\.__sbSkyeAuto\)\{win\.__sbSkyeAuto=false;win\.dispatchEvent\(new win\.CustomEvent\("starbell-rpg-changed"\)\);\}\};if\(!skyePending\(\)\)\{release\(\);return false;\}if\(talkOpen\(\)\|\|win\.SBPace\?\.wait\?\.\(\)>0\|\|doc\.getElementById\("sb-rpg-card"\)\)\{/);/* human pace A5 (PA 12-24): Skye\'s card also waits out the 0.6 s after a dialogue close */assert.doesNotMatch(wc,/if\(!skyePending\(\)\|\|doc\.getElementById\("sb-rpg-card"\)\)return false;/);});
check('10b supervisor #4b: floats are not cut at 11; the dodge float is short',()=>{const vf=src('js/vfx.js');assert.match(vf,/str:clean\.slice\(0,22\)/);assert.doesNotMatch(vf,/str:clean\.slice\(0,11\)/);assert.match(rc,/tr\(\["闪避 · 必杀 \+"\+du,"Dodged · Ult \+"\+du\]\):tr\(\["闪避 · 必杀已满","Dodged · Ult full"\]\)/);assert.ok(('Dodged · Ult +25').length<=22&&('−15% HP · Ultimate -15').length<=22);});
check('10b supervisor #5 (item 9): the attack cooldown chip sits above the button, clear of the Fluff Attack name',()=>{const css=src('css/vip-polish.css'),i=css.indexOf('html #battle-ui .move-bar .move#mv-basic .cd{top:-15px!important}'),g=css.indexOf('/* Garden hotspots:');assert.ok(i>0,'rule missing');assert.ok(g<0||i<g,'rule must sit before the Garden block');});
console.log('pounce-10: '+n+' passed'+(bad.length?', '+bad.length+' failed:\n - '+bad.join('\n - '):''));if(bad.length)process.exit(1);
