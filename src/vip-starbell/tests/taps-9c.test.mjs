// starbell-9c: director 20:34Z (rev 158) item 2. From the fight-1 win card's 继续 to the first frame of wild fight 2: at most
// 8 taps, at most 2 of them Continue. The bell-room aftermath (H-04) and Skye's return (H-05) each read on one card with
// one Continue on the first play; the Skye/Alder replay moves to after wild fight 2. Red on c8b1d38bd, green after.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'../game');const src=f=>fs.readFileSync(path.join(root,f),'utf8');
let n=0;const bad=[];const check=(name,fn)=>{try{fn();n++;}catch(e){bad.push(name+': '+e.message.split('\n')[0]);}};
const ui=src('js/resonance/dialogue-ui.mjs'),npc=src('js/resonance/npc-world.mjs'),css=src('css/vip-polish.css');
check('H-04 and H-05 merge into one card with one Continue after the first win',()=>{
 assert.match(ui,/const MERGED=new Set\(\["harbor:H-04","harbor:H-05"\]\),merged=v=>MERGED\.has\(v\.current\?\.id\)&&!!window\.State\?\.S\?\.vipRpg\?\.firstWin&&!hasDialogueChoice\(v\);/);
 assert.match(ui,/function next\(\)\{if\(!paceOk\(\)\)return;const v=engine\.view\(\);if\(merged\(v\)&&canAdvance\(\)\)\{if\(mPage<mPages\(v\.current,v\)\.length-1\)\{mPage\+\+;render\(\);return;\}skip\(\);return;\}/);/* starbell-10: at most 2 boxes of 3 lines; the 2nd tap ends the scene (human pace A2: after the 0.5 s guard) */
 assert.match(ui,/const out=rest\.map\(x=>\[x\]\);\/\* story-1 \(jxianhua bar B\): one sentence per tap \*\/return out\.length\?out:\[\[\]\];/);/* starbell-10c item 6: no line dropped */assert.match(ui,/\+\(mPage<pages\.length-1\?"\\n▼":""\);/);
 assert.match(ui,/if\(automatic&&l&&!merged\(v\)&&/);
 assert.match(css,/\.res-host \.res-dialogue\[data-merged\] \.res-line\{white-space:pre-line;/);});
check('director 20:43Z: the Skye/Alder replay is cut (it contradicted H-05) and its goal moved to the quest bar after wild fight 2',()=>{
 assert.match(npc,/function replayLateTalk\(\)\{const R=window\.State\?\.S\?\.vipRpg;if\(R&&Array\.isArray\(R\.lateTalk\)&&!R\.lateTalkDone\)\{R\.lateTalkDone=true;try\{window\.State\.save\?\.\(\);\}catch\{\}\}return false;\}/);
 assert.doesNotMatch(npc,/cb-late-talk|没见过你呢/);
 /* story build: tassel -> clapper (review r2 #2) */assert.match(src('js/resonance/world-runtime.mjs'),/label=n>=1\?tr\("帮阿婆拿回铃锤 · 在广场再赢 1 场野猫战（"\+n\+"\/2）","Gran's clapper · win 1 more wild-cat fight in the square \("\+n\+"\/2\)"\):/);});
check('every game script the 9c edits touch parses (a split word in world-runtime.mjs broke the whole map at b288d02c1)',()=>{
 for(const f of ['js/resonance/world-runtime.mjs','js/resonance/npc-world.mjs','js/resonance/dialogue-ui.mjs','js/resonance/regional-combat.mjs','js/rpg/loop-core.mjs','js/rpg/wild-loop.mjs','js/rpg/win-card.mjs','js/battle.js','js/vfx.js','js/ui.js','js/game.js','js/world.js','js/sunlit-garden.js','js/resonance/title-entry.mjs']){const r=spawnSync(process.execPath,['--check',path.join(root,f)],{encoding:'utf8'});assert.equal(r.status,0,f+': '+(r.stderr||'').split('\n').slice(0,4).join(' '));}});
console.log('taps-9c: '+n+' passed'+(bad.length?', '+bad.length+' failed:\n - '+bad.join('\n - '):''));if(bad.length)process.exit(1);
