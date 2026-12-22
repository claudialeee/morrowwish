// starbell-9c: director REFERENCES.md 22:24Z adds. (1) every Starbell ring is graded per tap with a word and its own sound; (2) a skill comment on the first card next to the J2 mark.
// Red on 28df90b99, green after.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'../game');const src=f=>fs.readFileSync(path.join(root,f),'utf8');
let n=0;const bad=[];const check=(name,fn)=>{try{fn();n++;}catch(e){bad.push(name+': '+e.message.split('\n')[0]);}};
const rc=src('js/resonance/regional-combat.mjs');
check('1: on beat reads 准, late reads 晚了, early 太早, perfect 完美',()=>{assert.match(rc,/hit:\["准","On beat"\],perfect:\["完美","Perfect"\],miss:\["失准","Missed"\],early:\["太早","Too early"\],late:\["晚了","Late"\]/);});
check('1: each grade has its own sound (early, late and miss pitches differ; perfect rings higher than on beat)',()=>{
 assert.match(rc,/chime\("c5",\{rate:grade==="early"\?\.84:grade==="late"\?\.6:\.71,volume:\.45,cracked:true\}\)/);assert.match(rc,/chime\("e5",\{rate:\(echoPitch\[r\.region\]\|\|1\)\*\(perfect\?1\.12:1\)\}\)/);});
const wc=await import(pathToFileURL(path.join(root,'js/rpg/win-card.mjs')).href).catch(()=>null);
check('2: JMARK words: 3+ dodges are clean and pay +1; fewer name the mark',()=>{assert.ok(wc?.JMARK,'JMARK exported');
 assert.deepEqual(wc.JMARK(4),['闪开 3/3：干净！+1 铃音','Dodged 3/3: clean! +1 Chime']);assert.deepEqual(wc.JMARK(3),['闪开 3/3：干净！+1 铃音','Dodged 3/3: clean! +1 Chime']);
 assert.deepEqual(wc.JMARK(1),['闪开 1/3 · 闪开 3 次得 +1 铃音','Dodged 1/3 · dodge 3 for +1 Chime']);
 assert.match(src('js/rpg/win-card.mjs'),/if\(card\.jmark\)box\.append\(el\(doc,"div","rc-line rc-jmark",tr\(card\.jmark\)\)\);/);});
console.log('refs-9c: '+n+' passed'+(bad.length?', '+bad.length+' failed:\n - '+bad.join('\n - '):''));if(bad.length)process.exit(1);
