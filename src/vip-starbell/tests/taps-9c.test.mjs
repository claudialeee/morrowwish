// starbell-9c: director 20:34Z (rev 158) item 2. From the fight-1 win card's 继续 to the first frame of wild fight 2: at most
// 8 taps, at most 2 of them Continue. The bell-room aftermath (H-04) and Skye's return (H-05) each read on one card with
// one Continue on the first play; the Skye/Alder replay moves to after wild fight 2. Red on c8b1d38bd, green after.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'../game');const src=f=>fs.readFileSync(path.join(root,f),'utf8');
let n=0;const bad=[];const check=(name,fn)=>{try{fn();n++;}catch(e){bad.push(name+': '+e.message.split('\n')[0]);}};
const ui=src('js/resonance/dialogue-ui.mjs'),npc=src('js/resonance/npc-world.mjs'),css=src('css/vip-polish.css');
check('H-04 and H-05 merge into one card with one Continue after the first win',()=>{
 assert.match(ui,/const MERGED=new Set\(\["harbor:H-04","harbor:H-05"\]\),merged=v=>MERGED\.has\(v\.current\?\.id\)&&!!window\.State\?\.S\?\.vipRpg\?\.firstWin&&!hasDialogueChoice\(v\);/);
 assert.match(ui,/function next\(\)\{const v=engine\.view\(\);if\(merged\(v\)&&canAdvance\(\)\)\{skip\(\);return;\}/);
 assert.match(ui,/if\(l&&merged\(v\)\)\{panel\.dataset\.merged="1";name\.textContent=s\.title\[k\];line\.textContent=s\.lines\.slice\(v\.cursor\)\.filter\(x=>x\?\.text\)\.map\(x=>\(x\.narration\?"":displayName\(x\.speaker,s,k\)\+\(k==="zh"\?"：":": "\)\)\+x\.text\[k\]\)\.join\("\\n"\);\}else delete panel\.dataset\.merged;/);
 assert.match(ui,/if\(automatic&&l&&!merged\(v\)&&/);
 assert.match(css,/\.res-host \.res-dialogue\[data-merged\] \.res-line\{white-space:pre-line;/);});
check('the Skye/Alder replay waits until wild fight 2 is won and ends on the wild-3 goal',()=>{
 assert.match(npc,/if\(!R\?\.firstWin\|\|\(R\.wild\|0\)<1\|\|!Array\.isArray\(R\.lateTalk\)/);
 assert.match(npc,/text:\{zh:"下一步：在广场再赢 1 场野猫战，拿回阿婆的铃穗",en:"Next: win 1 more wild-cat fight in the square for Gran's tassel"\}/);
 assert.doesNotMatch(npc,/下一步：帮阿婆拿回铃穗 · 在广场赢野猫战/);});
console.log('taps-9c: '+n+' passed'+(bad.length?', '+bad.length+' failed:\n - '+bad.join('\n - '):''));if(bad.length)process.exit(1);
