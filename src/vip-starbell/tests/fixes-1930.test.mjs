// starbell-9b: director 19:30Z fixes 2, 3, 4 and 6 (PLAN-VERDICTS r137, scorer F starbell-9-2508df3a). Red on 2508df3ab, green after.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'../game');const src=f=>fs.readFileSync(path.join(root,f),'utf8');
globalThis.State={xpToNext:l=>20+l*l*8,save(){return {ok:true};}};const W=await import(pathToFileURL(path.join(root,'js/rpg/win-card.mjs')).href);
let n=0;const bad=[];const check=(name,fn)=>{try{fn();n++;}catch(e){bad.push(name+': '+e.message.split('\n')[0]);}};
check('fix 2: one story card at a time; Skye\'s card says who she is first',()=>{assert.ok(W.SKYE.intro,'no intro line');assert.match(W.SKYE.intro[0],/栖蓝是.*带路/);assert.match(W.SKYE.intro[1],/^Skye is /);
 const w=src('js/rpg/win-card.mjs');assert.match(w,/const askSkye=\(tries=0\)=>\{if\(!skyePending\(\)\|\|doc\.getElementById\("sb-rpg-card"\)\)return false;if\(talkOpen\(\)\)\{if\(\(tries\|0\)<240\)win\.setTimeout/);assert.match(w,/talkOpen=\(\)=>!!doc\.querySelector\("\.res-dialogue\[aria-modal=true\],\.cb-story-overlay\.is-visible/);
 assert.match(w,/el\(doc,"div","rc-who",tr\(SKYE\.who\)\),el\(doc,"div","rc-small rc-intro",tr\(SKYE\.intro\)\)/);});
check('fix 3: the wild label and the quest bar open the prep card on the first tap, with no walk and no pan',()=>{const r=src('js/resonance/world-runtime.mjs');const m=r.match(/function visitWild\(region\)\{[^\n]*\}/);assert.ok(m);assert.doesNotMatch(m[0],/go\(/);assert.match(m[0],/encounter\?\.\(wild\.species,region\)/);});
check('fix 4: a clean dodge names itself and the real gain',()=>{assert.match(src('js/resonance/regional-combat.mjs'),/du\?tr\(\["闪避 · 必杀 \+"\+du,"Dodged · Ultimate \+"\+du\]\)/);});
check('fix 6: joystick dead zone <= 8 px and a 20 px hold gives >= half speed, on both touch paths',()=>{const g=src('js/game.js');
 const a=g.match(/strength=Math\.max\(0,Math\.min\(1,\(len-(\d+)\)\/(\d+)\)\)/);assert.ok(a);assert.ok(+a[1]<=8);assert.ok((20-a[1])/a[2]>=.5,'mouse path: '+((20-a[1])/a[2]).toFixed(2));
 const b=g.match(/const len=Math\.hypot\(dx,dy\),max=(\d+),dead=(\d+);/);assert.ok(b);assert.ok(+b[2]<=8);assert.ok((20-b[2])/(b[1]-b[2])>=.5,'touch path: '+((20-b[2])/(b[1]-b[2])).toFixed(2));});
console.log('fixes-1930: '+n+' passed'+(bad.length?', '+bad.length+' failed:\n - '+bad.join('\n - '):''));if(bad.length)process.exit(1);
