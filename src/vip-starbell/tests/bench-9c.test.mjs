// starbell-9c: director 20:13Z items 6 and 7 and the open H2 Rest wording. Red on 97250eeff, green after.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.join(here,'../game');const src=f=>fs.readFileSync(path.join(root,f),'utf8');
const lc=await import(pathToFileURL(path.join(root,'js/rpg/loop-core.mjs')).href);
let n=0;const bad=[];const check=(name,fn)=>{try{fn();n++;}catch(e){bad.push(name+': '+e.message.split('\n')[0]);}};
check('item 7: Go now pays +3 Chimes on a win, says so on the row, and the bank adds exactly that',()=>{
 assert.equal(lc.BENCH.go,3);assert.deepEqual(lc.TXT.go,['直接去 · 赢了多 +3 铃音','Go now · win for +3 Chimes']);
 assert.match(src('js/rpg/loop-core.mjs'),/if\(R\.bench==="go"\)bank\+=BENCH\.go;/);});
check('H2: Rest names the HP it really adds (capped at full), never a fixed +30% at high HP',()=>{
 assert.deepEqual(lc.TXT.rest(30),['歇一下 · 免费 +30% 血','Rest · +30% HP, free']);assert.deepEqual(lc.TXT.rest(2),['歇一下 · 免费 +2% 血','Rest · +2% HP, free']);
 assert.deepEqual(lc.TXT.rest(0,true),['歇一下 · 免费（血已满）','Rest · free (HP already full)']);
 assert.match(src('js/rpg/loop-core.mjs'),/row\("rest",tr\(TXT\.rest\(Math\.round\(100\*enterHp\(carry,"rest"\)\)-Math\.round\(100\*enterHp\(carry,null\)\),Math\.round\(100\*enterHp\(carry,null\)\)>=100\)\)\+at\("rest"\),true\)/);});
check('item 6: the choice bot reader reads only the screen (no hero level) and a searched screen reader is scored',()=>{
 const cb=fs.readFileSync(path.join(here,'choice-bot.mjs'),'utf8');assert.doesNotMatch(cb,/afford&&level===0/);assert.match(cb,/export function bestReader\(\)/);
 assert.match(cb,/\(iii\) reader vs "\+k\+" at 4800 runs/);/* rev 159 item 3 */assert.match(cb,/go:LC\.BENCH\.go/);});
console.log('bench-9c: '+n+' passed'+(bad.length?', '+bad.length+' failed:\n - '+bad.join('\n - '):''));if(bad.length)process.exit(1);
