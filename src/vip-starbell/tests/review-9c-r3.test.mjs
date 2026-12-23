// starbell-9c review r3 (adversarial review of 7eb3a6ffc..a5bd14de3) + director 22:36Z failsafe. Red on a5bd14de3, green after.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'../game');const src=f=>fs.readFileSync(path.join(root,f),'utf8');
const rc=src('js/resonance/regional-combat.mjs'),bt=src('js/battle.js');
let n=0;const bad=[];const check=(name,fn)=>{try{fn();n++;}catch(e){bad.push(name+': '+e.message.split('\n')[0]);}};
check('#1 blocker: fight 1 keeps lunging after the first until the 4th (was gated off by _postLungeDone, a soft-lock at 30%)',()=>{assert.match(rc,/\(guidedFirst\(b\)&&!b\.coach&&\(!b\._postLungeDone\|\|\(r\?\.lunge\?\.count\|0\)<J\.lunges\)\)/);});
check('#2: the 30% hold never raises the guardian HP',()=>{assert.match(bt,/_sbJHold\)\?Math\.min\(e\.maxhp\*\.3,hpJ0\)/);});
check('#3: in fight 1 the J count is the player own dodge (an ally in the zone does not void it)',()=>{assert.match(rc,/if\(b\._vipWild\|\|guidedFirst\(b\)\)hit=meHit;/);});
check('failsafe: past 45 s of fight 1 the hold lifts with 锁开了 and never comes back',()=>{assert.match(rc,/failsafe:45,lunges:4/);assert.match(rc,/b\._sbJHold=!b\._sbJFree&&n<J\.lunges;/);
 assert.match(rc,/if\(guidedFirst\(b\)&&!b\._sbJFree&&b\._sbJT0!=null&&\(b\.t\|\|0\)-b\._sbJT0>J\.failsafe\)\{b\._sbJFree=true;if\(b\._sbJHold\)\{b\._sbJHold=false;jLock\(b,false\);/);assert.match(rc,/open:\["锁开了！打倒它","Unlocked! Finish it"\]/);});
const wc=await import(pathToFileURL(path.join(root,'js/rpg/win-card.mjs')).href);
check('#5: the card mark is d/3 like the HUD',()=>{assert.deepEqual(wc.JMARK(4),['闪开 3/3：干净！+1 铃音','Dodged 3/3: clean! +1 Chime']);assert.deepEqual(wc.JMARK(1),['闪开 1/3 · 闪开 3 次得 +1 铃音','Dodged 1/3 · dodge 3 for +1 Chime']);});
console.log('review-9c-r3: '+n+' passed'+(bad.length?', '+bad.length+' failed:\n - '+bad.join('\n - '):''));if(bad.length)process.exit(1);
