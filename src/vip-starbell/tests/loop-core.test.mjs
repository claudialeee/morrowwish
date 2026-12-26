// starbell-9b core loop (director 16:13Z lines 2, 3, 5, 6): finish pick, banking, HP carry and bench.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'../game');const src=f=>fs.readFileSync(path.join(root,f),'utf8');
const m=await import(pathToFileURL(path.join(root,'js/rpg/loop-core.mjs')).href);let n=0;const check=(name,fn)=>{try{fn();n++;}catch(e){e.message=name+': '+e.message;throw e;}};
check('bank: every 25 energy is 1 Chime, at most 4',()=>{assert.equal(m.keepOf(0),0);assert.equal(m.keepOf(24),0);assert.equal(m.keepOf(25),1);assert.equal(m.keepOf(99),3);assert.equal(m.keepOf(100),4);assert.equal(m.keepOf(250),4);assert.equal(m.keepOf(-5),0);assert.equal(m.keepOf(NaN),0);});
check('HP carry: never enters wild fight 3 below 40%; rest +30%; heal full',()=>{assert.equal(m.enterHp(0,null),.4);assert.equal(m.enterHp(.2,'go'),.4);assert.equal(m.enterHp(.55,'go'),.55);assert.equal(m.enterHp(.2,'rest'),.5);assert.equal(m.enterHp(.9,'rest'),1);assert.equal(m.enterHp(.1,'heal'),1);assert.equal(m.enterHp(undefined,null),1);});
check('pick copy: both priced targets in zh and en; the 320 short forms',()=>{assert.deepEqual(m.TXT.ult,['必杀收尾 · 经验 ×1.5','Ultimate finish · XP ×1.5']);assert.deepEqual(m.TXT.hand(3),['手动打完 · 留下 3 铃音','Finish by hand · keep 3 Chimes']);assert.deepEqual(m.TXT.handShort(4),['手动收尾 留4铃音','By hand: keep 4']);/* starbell-10c item 10 wording */assert.deepEqual(m.TXT.idle,['选一个：必杀，或手动打完','Pick one: the Ultimate, or finish by hand']);});
check('bench: three options with the audit copy',()=>{assert.deepEqual(m.TXT.rest(30),['歇一下 · 免费 +30% 血','Rest · +30% HP, free']);/* starbell-9c: Rest names its real gain */assert.deepEqual(m.TXT.heal,['摇铃疗伤 · −1 铃音 · 回满血','Ring to heal · −1 Chime · full HP']);assert.deepEqual(m.TXT.go,['直接去 · 赢了多 +3 铃音','Go now · win for +3 Chimes']);/* starbell-9c item 7 */});
const lc=src('js/rpg/loop-core.mjs'),bj=src('js/battle.js'),gj=src('js/game.js'),html=src('index.html');
check('wiring: the pick opens at <=12% in wild fight 2 only; idle 6 s names the pick; idle never wins',()=>{
 assert.match(lc,/if\(this\._vipPickFight&&!this\.done\)\{if\(!this\._fp\)\{const es=this\.liveEnemies\(\);if\(es\.length===1&&es\[0\]\.hp<=es\[0\]\.maxhp\*PICK\.at\+\.01\)openPick\(this\);\}/);
 assert.match(lc,/if\(!f\.said&&\(b\.t\|\|0\)-f\.idleAt>=PICK\.idle\)/);
 assert.match(bj,/\|\| this\._fp\?\.open\) \{ const me = this\.me\(\); if \(me && me !== f\) \{/);
 assert.match(bj,/this\.finishPickFloor\?this\.finishPickFloor\(e,isDot\):0, this\.sbHandFloor\?this\.sbHandFloor\(e,e\.hp-scaled\):0\/\* story-1 round 11 \*\/, e\.hp - scaled\);/);
 assert.match(lc,/return this\._fp\.open&&isDot\?1:0;/);});
check('wiring: the Chimes on the ring are the Chimes banked; Ultimate finish is XP x1.5',()=>{
 assert.match(lc,/f\.n=keepOf\(b\.ult\);/);assert.match(lc,/if\(!fp\.choice\)\{fp\.choice="hand";fp\.n=keepOf\(this\.ult\);\}/);assert.match(lc,/bank=keepOf\(this\.ult\);if\(R\.bench==="go"\)bank\+=BENCH\.go;/);/* story-1: wild fight 2 hides the Ultimate and banks its energy; the pick is in wild fight 3 */assert.match(lc,/if\(loop===2\)\{bank=keepOf\(this\._vipW2Energy\|0\);why="bank";/);/* supervisor r3 #1: wild fight 2 charges no Ultimate */assert.match(lc,/BP\.gainUlt=function\(\.\.\.a\)\{if\(this\._vipWild===2\)return;/);assert.match(lc,/if\(!this\._vipPickFight\|\|!e\?\.maxhp/);assert.match(lc,/BP\.ultimate=function\(\.\.\.a\)\{if\(this\._vipWild===2\)return false;/);
 assert.match(gj,/\* \(b\._vipXpMult \|\| 1\)\);/);assert.match(lc,/f\.choice="ult";f\.n=0;this\._vipXpMult=PICK\.xp;/);
 assert.match(html,/<script type="module" src="js\/rpg\/loop-core\.mjs\?v=vip-pace-19"><\/script>/);});
check('wiring: wild fight 3 banks its unspent energy, +1 for Go now; HP carries from wild fight 2',()=>{
 /* story-1: wild fight 3 banks by its finish pick */assert.match(lc,/else if\(loop===3\)\{bank=keepOf\(this\.ult\);if\(R\.bench==="go"\)bank\+=BENCH\.go;/);assert.match(lc,/R\.carry\[f\.cat\.uid\]=/);assert.match(lc,/b\._vipGentle\?Math\.max\(\.7,enterHp/);});
const wc=src('js/rpg/win-card.mjs'),nw=src('js/resonance/npc-world.mjs'),bs=src('js/resonance/bell-score.mjs');
check('line 4: win-card story pull after fight 1 and wild fight 2, last above Continue; the late talk ends on the goal line',()=>{
 /* story build: the tassel is the doorbell clapper in the final text */assert.match(wc,/first:\["栖蓝受伤了 · 广场的野猫叼走了阿婆的铃锤"/);assert.match(wc,/hint:\["下一场：野猫会反击，你会学到一招新技能"/);/* rule J4 replaces the Chimes hint; the finish pick on the wild fight 2 prep card teaches Chimes */assert.match(wc,/w2:\(\)=>\["铃锤还差 1 场野猫战","1 wild-cat fight to go for the clapper"\]/);/* starbell-12: a status line, the quest bar is the one Next */
 assert.match(wc,/const F=!!card\.first,face=F\?more:box;/);/* starbell-10: the first card folds the pull into Details; every later card keeps it on the box, just above Continue */
 assert.match(wc,/if\(card\.pull\)face\.append\(el\(doc,"div","rc-line rc-pull",tr\(card\.pull\)\)\);if\(more\.children\.length>1\)box\.append\(more\);[^\n]*\n box\.append\(go\);/);
 /* starbell-9c (director 20:43Z): the replay is cut; its goal is on the quest bar (tests/taps-9c) */assert.doesNotMatch(nw,/cb-late-talk/);});
check('line 3: third talent point 7 (70% bank, director 19:16Z), second extra 14, priced beside the memory and the balance',()=>{assert.match(bs,/EXTRA_COSTS=\[7,14\]/);assert.match(bs,/第三天赋点 · "\+cost\+" 铃音（你有 "\+c\.bal\+"）/);assert.match(bs,/每段 3 铃音（你有 "\+c\.bal\+"）/);});
console.log('loop-core: '+n+' passed');
