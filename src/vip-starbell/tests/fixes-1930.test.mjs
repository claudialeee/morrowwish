// starbell-9b: director 19:30Z fixes 2, 3, 4 and 6 (PLAN-VERDICTS r137, scorer F starbell-9-2508df3a). Red on 2508df3ab, green after.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'../game');const src=f=>fs.readFileSync(path.join(root,f),'utf8');
globalThis.State={xpToNext:l=>20+l*l*8,save(){return {ok:true};}};const W=await import(pathToFileURL(path.join(root,'js/rpg/win-card.mjs')).href);
let n=0;const bad=[];const check=(name,fn)=>{try{fn();n++;}catch(e){bad.push(name+': '+e.message.split('\n')[0]);}};
check('fix 2: one story card at a time; Skye\'s card says who she is first',()=>{assert.ok(W.SKYE.intro,'no intro line');assert.match(W.SKYE.intro[0],/栖蓝是.*带路/);assert.match(W.SKYE.intro[1],/^Skye is /);
 const w=src('js/rpg/win-card.mjs');assert.match(w,/const askSkye=\(tries=0\)=>\{.*?if\(!skyePending\(\)\)\{release\(\);return false;\}if\(talkOpen\(\)\|\|doc\.getElementById\("sb-rpg-card"\)\)\{win\.clearTimeout\?\.\(skyeTimer\);if\(\(tries\|0\)<240\)skyeTimer=win\.setTimeout/);assert.match(w,/talkOpen=\(\)=>!!doc\.querySelector\("\.res-dialogue\[aria-modal=true\],\.cb-story-overlay\.is-visible/);
 assert.match(w,/el\(doc,"div","rc-who",tr\(SKYE\.who\)\),el\(doc,"div","rc-small rc-intro",tr\(SKYE\.intro\)\)/);});
check('fix 3: the wild label and the quest bar open the prep card on the first tap, with no walk and no pan',()=>{const r=src('js/resonance/world-runtime.mjs');const m=r.match(/function visitWild\(region\)\{[^\n]*\}/);assert.ok(m);assert.doesNotMatch(m[0],/go\(/);assert.match(m[0],/encounter\?\.\(wild\.species,region\)/);});
check('fix 4: a clean dodge names itself and the real gain',()=>{assert.match(src('js/resonance/regional-combat.mjs'),/du\?tr\(\["闪避 · 必杀 \+"\+du,"Dodged · Ult \+"\+du\]\)/);});
check('fix 6: joystick dead zone <= 8 px and a 20 px hold gives >= half speed, on both touch paths',()=>{const g=src('js/game.js');
 const a=g.match(/strength=Math\.max\(0,Math\.min\(1,\(len-(\d+)\)\/(\d+)\)\)/);assert.ok(a);assert.ok(+a[1]<=8);assert.ok((20-a[1])/a[2]>=.5,'mouse path: '+((20-a[1])/a[2]).toFixed(2));
 const b=g.match(/const len=Math\.hypot\(dx,dy\),max=(\d+),dead=(\d+);/);assert.ok(b);assert.ok(+b[2]<=8);assert.ok((20-b[2])/(b[1]-b[2])>=.5,'touch path: '+((20-b[2])/(b[1]-b[2])).toFixed(2));});
check('fix 3: a Skye pick is the answer in one tap (no separate 就这样)',()=>{const w=src('js/rpg/win-card.mjs');assert.match(w,/go\.disabled=false;go\.onclick\(\);\};row\.append\(b\);\}/);assert.match(w,/go\.hidden=true;box\.append\(row,go\)/);});
check('audit 19:34Z item 2: phones get the short price inside the Ultimate button',()=>{assert.match(src('js/rpg/loop-core.mjs'),/const narrow=\(\)=>\(win\.innerWidth\|\|390\)<=430;/);assert.match(src('css/vip-polish.css'),/@media \(max-width:430px\)\{html #stage #battle-ui #ult-btn \.sb-fp-price\{font-size:12px;white-space:nowrap\}html #stage #battle-ui #ult-btn:has\(\.sb-fp-price\)\{min-width:56px!important\}\}/);});
check('audit 19:34Z item 4: the first prep card says a real-time fight is next, in zh and en',()=>{const u=src('js/ui.js');assert.match(u,/className='sub sb-fight-bridge'/);assert.match(u,/实时战斗：你来闪避，猫会自己打。/);assert.match(u,/Real-time fight: you dodge, your cat attacks by itself\./);/* story-1: fight 1 teaches only the dodge */});
check('review r1: no idle auto-cast in the loop fights; the pick floor holds a second hit; Skye never over a fight; visitWild drops the walk',()=>{
 assert.match(src('js/battle.js'),/if\(this\._ultReadyT>=9 && !this\._ultAutoFired && !this\._vipWild\)\{/);
 assert.match(src('js/rpg/loop-core.mjs'),/if\(!this\._fp\)return Math\.min\(Math\.max\(0,e\.hp\),e\.maxhp\*PICK\.hold\);/);
 assert.match(src('js/rpg/win-card.mjs'),/\|\|win\.__game\?\.scene==="battle"\|\|!!win\.__game\?\.battle;/);
 assert.match(src('js/resonance/world-runtime.mjs'),/game\?\.battle\)return;dropPending\(\);encounter/);
 assert.match(src('js/rpg/loop-core.mjs'),/let slot=go;while\(slot\.parentElement&&slot\.parentElement!==card\)slot=slot\.parentElement;\(slot\.parentElement===card\?slot:go\)\.before\(box\);/,'the bench is a direct child of the card (lane 4 blocker)');});
console.log('fixes-1930: '+n+' passed'+(bad.length?', '+bad.length+' failed:\n - '+bad.join('\n - '):''));if(bad.length)process.exit(1);
