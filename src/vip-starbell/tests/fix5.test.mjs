// starbell-9c: director 19:30Z fix 5 (repeated 20:13Z item 1). Fight 1 teaches only move, attack and dodge; the skill,
// the Ultimate, the Starbell and slot 2 each get their own first moment later. Red on 33eabf404, green after.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'../game');const src=f=>fs.readFileSync(path.join(root,f),'utf8');
const W=await import(pathToFileURL(path.join(root,'js/rpg/win-card.mjs')).href),L=await import(pathToFileURL(path.join(root,'js/rpg/wild-loop.mjs')).href);
let n=0;const bad=[];const check=(name,fn)=>{try{fn();n++;}catch(e){bad.push(name+': '+e.message.split('\n')[0]);}};
const bj=src('js/battle.js'),rc=src('js/resonance/regional-combat.mjs'),wl=src('js/rpg/wild-loop.mjs'),css=src('css/vip-polish.css');
check('story-1 (bar A): the guided coach has one lesson, the dodge (no move, attack or skill lesson)',()=>{
 assert.match(bj,/const one=\[\{\.\.\.steps\[3\],zh:touch\?'🌀 金圈快碰到小猫时闪避，再点「毛球出击」反击'/);/* story-1 round 11: one loop, dodge then claw */assert.match(bj,/return \{steps:one,i:0,_finishStamped:false,short:true\};\}/);
 assert.doesNotMatch(bj,/const selected=\[steps\[0\],steps\[1\],steps\[3\]\]/);});
check('the partner walks beside the player while the guided coach (the dodge practice) runs, not by a fixed index',()=>{
 assert.doesNotMatch(bj,/this\.coach\.i < 3/);assert.match(bj,/this\._guidedGuardian && this\.coach\/\* story-1: the guided coach is only the dodge practice \*\/\) \|\| this\._fp\?\.open/);/* story-1; starbell-13: the guided coach has one step, so no step-name list */
 assert.match(bj,/if\(step\.key==='attack'\)\{this\._coachUsedSkill=false;this\._coachDodged=false;\}/);});
check('fight 1 hides the skill, slot 2, the Ultimate and the Starbell for the whole fight; wild fights keep them',()=>{
 const rule=css.match(/([^{}]*)\{display:none!important\}\s*\/\* starbell-9c fix 5 \*\//);assert.ok(rule,'fix 5 rule');
 for(const id of ['mv-q','mv-e','ult-btn','ult-wrap','cb-echo-bell','duo-burst'])assert.match(rule[1],new RegExp('#battle-ui\\[data-sb-first="1"\\] #'+id+'\\b'));
 assert.doesNotMatch(rule[1],/data-sb-first\]|data-sb-first=wild/);assert.doesNotMatch(css,/data-sb-guided=skill/);});
check('fight 1 never fills the Ultimate: the meter stays 0 and the lunge pays a stagger, not a full meter',()=>{
 assert.match(bj,/if\(this\._guidedGuardian&&this\._firstSafe\)\{this\.ult=0;return;\}/);
 assert.doesNotMatch(rc,/gainUlt\?\.\(100\)/);assert.doesNotMatch(rc,/必杀充满/);
 assert.match(rc,/c\.hidden=guidedFirst\(b\)\|\|b\._vipWild===2;/);/* story-1 bar B: shorter subline */assert.match(rc,/if\(!hit&&L\.tap==null\)\{e\.staggerT=Math\.max\(e\.staggerT\|\|0,guidedFirst\(b\)\?POUNCE\.earlyStagger:LUNGE\.stagger\);\}/);});
check('the win card names the stagger, never a free Ultimate',()=>{
 for(const s of [...W.LUNGE_DODGE,...W.LUNGE_HIT(30,20)])assert.doesNotMatch(s,/必杀|Ultimate/);
 assert.match(W.LUNGE_DODGE[0],/晕住/);assert.match(W.LUNGE_DODGE[1],/stunned/);});
check('the Starbell lesson never starts in the guided first fight',()=>{assert.match(rc,/if\(!x\.cracked&&!b\.autoMode&&!\(b\._guidedGuardian&&b\._firstSafe\)&&!echoLearned\(\)\)\{x\.teach=/);});
check('wild fight 2 is the skill\'s first moment (a one-line lesson on Skill 1); story-1: slot 2 opens when wild fight 3 is won',()=>{
 assert.deepEqual(L.SKILL1.lesson('炫目光域','毛球出击'),['发光时点「炫目光域」打断，晕住时点「毛球出击」','Tap 炫目光域 when it glows, 毛球出击 while it is stunned']);/* story-1 round 11 (director 09:2xZ): at most 20 Han */
 assert.match(wl,/if\(n===2\)\{b\._vipNoLose=true;(?:if\(ui&&!doc\.getElementById\("sb-w1-chimes"\)\)\{[^}]*\}\/\*[^*]*\*\/)?\/\*[^*]*\*\/for\(const e of b\.enemies\|\|\[\]\)\{e\.maxhp=Math\.max\(1,Math\.round\(e\.maxhp\*W1\.hp\)\);e\.hp=Math\.min\(e\.hp,e\.maxhp\);\}if\(rpg\(s\)\.w1Lure===1\)\{rpg\(s\)\.w1Lure=2;b\._sbLure=true;\}\/\*[^*]*\*\/if\(me===lead&&!b\._vipSlot2Shown\)newSkillLesson\(b,"mv-q",SKILL1\.lesson\(name\(me\?\.qSkill\),doc\.querySelector\("#mv-basic \.mv-name"\)\?\.textContent\?\.trim\(\)\|\|tr\(\["毛球出击","Fluff Attack"\]\)\)\);\}/);
 assert.match(wl,/if\(n===3\)\{const q=rpg\(s\)\.w1Q&&win\.Skills\?\.skillById\?\.\(rpg\(s\)\.w1Q\);if\(me&&q&&me\.qSkill\?\.id!==q\.id\)\{me\.qSkill=q;g\.updateSkillLabels\?\.\(\);\}if\(me&&!rpg\(s\)\.slot2&&me\.eSkill\)\{me\.eSkill=null;g\.updateSkillLabels\?\.\(\);\}\/\*[^*]*\*\/\/\*[^*]*\*\/g\.toast\?\.\(\{zh:RISK\[0\],en:RISK\[1\]\}\);if\(me&&!me\.eSkill\)\{const sk=slot2Skill\(me\.cat,win\.Skills\);if\(sk\)b\._vipSlot2Next=name\(sk\);\}\}/);assert.doesNotMatch(wl,/me\.eSkill=sk;b\._vipSlot2=name\(sk\);if\(me===lead\)/);assert.match(wl,/if\(this\._vipWild===3\)R\.slot2=1;/);assert.match(wl,/if\(!R\.slot2Taught&&me===lead\)\{R\.slot2Taught=1;/);
 assert.match(wl,/newSkillLesson\(b,"mv-e",SLOT2\.lesson\(b\._vipSlot2\)\)/);});
check('story-1: the next-unlock line says slot 2 opens when wild fight 3 is won',()=>{
 assert.match(W.nextUnlock({vipRpg:{firstWin:1}})[0],/第二个技能槽.*2 场/);
 assert.deepEqual(W.nextUnlock({vipRpg:{firstWin:1,wild:1}}),['第二个技能槽：赢下一场野猫战就打开','Second skill slot: win your next wild-cat fight to open it']);});
console.log('fix5: '+n+' passed'+(bad.length?', '+bad.length+' failed:\n - '+bad.join('\n - '):''));if(bad.length)process.exit(1);
