// starbell-9c review r3 (adversarial review of 7eb3a6ffc..a5bd14de3) + director 22:36Z failsafe. Red on a5bd14de3, green after.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'../game');const src=f=>fs.readFileSync(path.join(root,f),'utf8');
const rc=src('js/resonance/regional-combat.mjs'),bt=src('js/battle.js');
let n=0;const bad=[];const check=(name,fn)=>{try{fn();n++;}catch(e){bad.push(name+': '+e.message.split('\n')[0]);}};
check('#1 blocker (story-1): fight 1 keeps lunging until 3 lunges are dodged (no soft-lock: the lunges never stop early)',()=>{assert.match(rc,/\(guidedFirst\(b\)&&!b\.coach&&\(b\._sbDodges\|0\)<J\.dodges\)/);assert.match(rc,/if\(guidedFirst\(b\)&&\(b\._sbDodges\|0\)>=J\.dodges\)return false;/);});
check('#2 (starbell-10): there is no 30% hold at all',()=>{assert.doesNotMatch(bt,/_sbJHold/);});
check('#3: in fight 1 the J count is the player own dodge (an ally in the zone does not void it)',()=>{assert.match(rc,/if\(b\._vipWild\|\|guidedFirst\(b\)\)hit=meHit;/);});
check('story-1 (bar A): no 40 s self-finish; the armour still breaks at 30 s; the beast is worn out after the 3rd dodge',()=>{assert.doesNotMatch(rc,/if\(since>J\.endFailsafe\)tired/);assert.match(rc,/if\(pState\(b\)\.armour&&!armourAfter\(\{perfects:r\?\.lunge\?\.perfects\|0,since\}\)\)breakArmour\(b\);/);assert.match(rc,/if\(b\._sbDodges>=J\.dodges\)tired\(b,L\.e\);/);});
const wc=await import(pathToFileURL(path.join(root,'js/rpg/win-card.mjs')).href);
check('#5 (starbell-10): the card mark is n/2 like the HUD',()=>{assert.deepEqual(wc.JMARK(4),['准 2/2：干净！+1 铃音','Perfect 2/2: clean! +1 Chime']);assert.deepEqual(wc.JMARK(0),['准 0/2 · 等圈合上再闪','Perfect 0/2 · dodge as the ring closes']);});
console.log('review-9c-r3: '+n+' passed'+(bad.length?', '+bad.length+' failed:\n - '+bad.join('\n - '):''));if(bad.length)process.exit(1);
