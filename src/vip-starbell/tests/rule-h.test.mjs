// starbell-9b: playbook rev 4 rule C6 (H1-H3), director 19:19Z. Red on 617abe659, green after.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'../game');const src=f=>fs.readFileSync(path.join(root,f),'utf8');
const lc=await import(pathToFileURL(path.join(root,'js/rpg/loop-core.mjs')).href),wl=await import(pathToFileURL(path.join(root,'js/rpg/wild-loop.mjs')).href);
let n=0;const bad=[];const check=(name,fn)=>{try{fn();n++;}catch(e){bad.push(name+': '+e.message.split('\n')[0]);}};
check('H1: a wild fight 3 loss names the lunge hits and their HP, or the plain hits and the entry HP',()=>{
 assert.equal(typeof wl.LOSS.causeLunge,'function');const [zh,en]=wl.LOSS.causeLunge(2,50);assert.match(zh,/扑中 2 次.*50% 血/);assert.match(en,/hit you 2 times, 50% HP/);
 assert.match(wl.LOSS.causeChip(40)[0],/进场时 40% 血/);assert.match(wl.LOSS.causeChip(null)[1],/^Why you lost: plain hits wore your HP down\. /);
 const w=src('js/rpg/wild-loop.mjs');assert.match(w,/lossPending=\{at:win\.performance\.now\(\),hits:this\._vipLungeHits\|0,pct:this\._vipLungeHitPct\|0,enter:this\._vipEnterPct\}/);assert.match(w,/cause\.className="sb-loss-cause"/);
 assert.match(src('js/rpg/loop-core.mjs'),/if\(f===b\.me\?\.\(\)\)b\._vipEnterPct=Math\.round\(100\*hp\)/);});
check('H2: the lunge float shows the HP and Ultimate really moved; the warning names caps, not a fixed cost',()=>{const rc=src('js/resonance/regional-combat.mjs');
 assert.match(rc,/const du=Math\.round\(\(b\.ult\|\|0\)-u0\),lost=Math\.round\(100\*Math\.max\(0,hp0-me\.hp\)\/Math\.max\(1,me\.maxhp\)\)/);
 assert.doesNotMatch(rc,/tr\(\["必杀 -15","Ultimate -15"\]\)/);assert.match(rc,/躲开：必杀充能 · 被扑中：掉血，必杀减少/);/* story-1 (FUN-CHECK r6): the banner names no numbers */assert.doesNotMatch(rc,/必杀最多 \+25/);});
check('H3: every bench row names the HP it starts wild fight 3 with, before the tap',()=>{assert.deepEqual(lc.TXT.enter(55),[' · 你进场 55% 血',' · you start at 55% HP']);
 assert.match(src('js/rpg/loop-core.mjs'),/row\("rest",tr\(TXT\.rest\(Math\.round\(100\*enterHp\(carry,"rest"\)\)-Math\.round\(100\*enterHp\(carry,null\)\),Math\.round\(100\*enterHp\(carry,null\)\)>=100\)\)\+at\("rest"\),true\),row\("heal",tr\(TXT\.heal\)\+at\("heal"\),false,bal<1\),row\("go",tr\(TXT\.go\)\+at\(null\),false\)/);});
console.log('rule-h: '+n+' passed'+(bad.length?', '+bad.length+' failed:\n - '+bad.join('\n - '):''));if(bad.length)process.exit(1);
