// starbell-9c: scorer B's starbell-9b file (evidence/vip8-appeal-b/starbell-9b-33eabf40.md), ranked fixes 1-3, 5, 6, 7.
// Red on 871309c78, green after.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'../game');const src=f=>fs.readFileSync(path.join(root,f),'utf8');
const lc=await import(pathToFileURL(path.join(root,'js/rpg/loop-core.mjs')).href);
let n=0;const bad=[];const check=(name,fn)=>{try{fn();n++;}catch(e){bad.push(name+': '+e.message.split('\n')[0]);}};
const rc=src('js/resonance/regional-combat.mjs'),bj=src('js/battle.js'),css=src('css/vip-polish.css'),vfx=src('js/vfx.js');
check('B fix 1: fight 1 has no guardian bell casts, so the 听铃/回响 rule never shows there',()=>{
 assert.match(rc,/if\(guidedFirst\(b\)\)return;\/\* scorer B 9b fix 1/);});
check('B fix 1: the Starbell rule is a pointer on the bell button when it first arms, never a mid-fight toast',()=>{
 assert.doesNotMatch(rc,/b\.game\?\.toast\?\.\(\{zh:ECHO_TELL\[0\]/);assert.match(rc,/echoTip\(b,state\)/);
 assert.match(rc,/const ECHO_TIP=\{armed:\["听铃：等它变成「回响！」再点","Listen: wait for Ring!, then tap"\],now:\["现在点星铃！","Tap the Starbell now!"\]\}/);
 assert.match(css,/#sb-echo-tip\{position:absolute;right:86px;bottom:var\(--cb-echo-bottom,178px\);/);});
check('B fix 2: one lunge float on the player, none piled on the boss',()=>{
 assert.match(rc,/if\(!guidedFirst\(b\)&&!b\._vipWild\)b\.vfx\.text\(L\.tx,L\.ty-60,/);
 assert.match(rc,/if\(hit\)b\.vfx\.text\(me\.x,me\.y-92,tr\(\["被扑中了！","Hit!"\]\)/);/* starbell-10b: the grade (准！/早了) floats on the player; a hit float stays short (the 准 mark is on the HUD) */assert.match(rc,/b\.vfx\.text\(me\.x,me\.y-70,tr\(PT\.perfect\),TONE\.gold,28\)/);
 assert.doesNotMatch(rc,/好闪避！打倒它！|它累了，现在打倒它！/);});
check('B fix 2: the finish-pick tag fits its button; the combo badge sits clear of the enemy card on phones',()=>{
 assert.deepEqual(lc.TXT.ultShort,['必杀 +经验','Ult +XP']);/* starbell-10c item 10: plan row 52 words */
 assert.match(bj,/const x=W-56,y=this\.game\.isTouch\?this\.H-this\.bottomMargin-26:Math\.max\(this\.topMargin\+60,115\);/);});
check('B fix 3: the prep card and battle banners are opaque',()=>{
 assert.match(css,/html #panel>\.card\{background:#fffaf0!important;backdrop-filter:none!important\}/);
 assert.match(css,/html \.toast\.toast-battle\{background:#fffbea!important;backdrop-filter:none!important\}/);});
check('B fix 6: fight 1 shows the attack range around the cat before 「太远」 bites',()=>{
 assert.match(bj,/drawRangeHint\(ctx\)\{const f=this\.me\?\.\(\);if\(!f\?\.alive\|\|this\.autoMode\|\|!\(this\._guidedGuardian&&this\._firstSafe\)\)return;/);assert.match(bj,/this\.drawRangeHint\(ctx\);/);});
check('B fix 7: a shrinking ring never draws a negative radius',()=>{assert.match(vfx,/ctx\.arc\(e\.x, e\.y, Math\.max\(0, e\.r\), 0, Math\.PI \* 2\)/);});
const sg=src('js/sunlit-garden.js'),wj=src('js/world.js'),te=src('js/resonance/title-entry.mjs');
check('B fix 5: the cats stay in the garden under the opening warning line (they vanished before the fight)',()=>{
 assert.match(wj,/const dialogueActive=window\.__CAT_BOND_CANONICAL_ACTIVE__&&this\.game\.worldDialogueOpen\?\.\(\)&&!document\.getElementById\('cb-traveler-encounter'\);/);
 assert.match(sg,/const warning=!!document\.getElementById\('cb-traveler-encounter'\);if\(!narrativeAdapter\|\|\(game\.worldDialogueOpen\?\.\(\)&&!warning\)\)return;/);
 assert.match(sg,/if\(!warning\)for\(const \{npc,x,y,scale,cell\} of talkPositions\)syncTalkMarker/);});
check('B fix 5: one bell tap is the whole shake; the card says so and names the answer',()=>{
 /* human pace (supervisor r1 #1): the 0.7 s "One ring is enough" line is gone; one tap is still the whole shake (the button is disabled and says Listen until the answer) */assert.match(te,/busy=true;play\.disabled=true;[\s\S]{0,400}label\.textContent=tr\("听……","Listen…"\);/);
 assert.match(te,/body\.textContent=tr\("叮——！远处有谁回了一声","Ding! Someone far off rang back"\);/);});
const gj=src('js/game.js');
check('B look: a button name in 「」 in the practice card never breaks mid-word',()=>{
 assert.match(gj,/text\.split\(\/\(「\[\^」\]\*」\)\/\)\.filter\(Boolean\)\.map\(part=>\{if\(!part\.startsWith\('「'\)\)return document\.createTextNode\(part\);const n=document\.createElement\('span'\);n\.style\.whiteSpace='nowrap';/);});
console.log('scorer-b-9b: '+n+' passed'+(bad.length?', '+bad.length+' failed:\n - '+bad.join('\n - '):''));if(bad.length)process.exit(1);
