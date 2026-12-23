// starbell-9c: review r1 (adversarial, 33eabf404..aecf9ff5e) items 1-5 and scorer F's 9b en file (guess points 1, 2, 5). Red on aecf9ff5e; review r2 checks red on 0b315e131; green after.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'../game');const src=f=>fs.readFileSync(path.join(root,f),'utf8');
const lc=await import(pathToFileURL(path.join(root,'js/rpg/loop-core.mjs')).href);
let n=0;const bad=[];const check=(name,fn)=>{try{fn();n++;}catch(e){bad.push(name+': '+e.message.split('\n')[0]);}};
const lcs=src('js/rpg/loop-core.mjs'),rc=src('js/resonance/regional-combat.mjs'),bj=src('js/battle.js'),css=src('css/vip-polish.css');
check('r1 #1: Rest says "already full" only at full HP; at the 40% floor it says it adds nothing',()=>{
 assert.deepEqual(lc.TXT.rest(0,true),['歇一下 · 免费（血已满）','Rest · free (HP already full)']);
 assert.deepEqual(lc.TXT.rest(0,false),['歇一下 · 免费（这次不加血）','Rest · free (adds no HP this time)']);
 assert.deepEqual(lc.TXT.rest(12,false),['歇一下 · 免费 +12% 血','Rest · +12% HP, free']);
 assert.match(lcs,/TXT\.rest\(Math\.round\(100\*enterHp\(carry,"rest"\)\)-Math\.round\(100\*enterHp\(carry,null\)\),Math\.round\(100\*enterHp\(carry,null\)\)>=100\)/);
 assert.ok(Math.round(100*lc.enterHp(.997,null))>=100,'r2 #4: a shown 100% is full');
 for(const c of [0,.05,.1,.105,.12,.165,.5,.98,1]){const g=Math.round(100*lc.enterHp(c,'rest'))-Math.round(100*lc.enterHp(c,null));assert.ok(g>=0&&Math.round(100*lc.enterHp(c,null))+g===Math.round(100*lc.enterHp(c,'rest')),'carry '+c);}});
check('r1 #2: the slot-2 note is on the wild fight 3 prep card, not wild fight 2',()=>{
 /* story-1: slot 2 opens after the fight-3 win, so no prep card carries a slot-2 note */assert.doesNotMatch(lcs,/prep2slot/);assert.doesNotMatch(lcs,/top\(note\(TXT\.prep2\)\)/);/* starbell-10 plan (scorer B 9d): the wild-1 "choose your finish" note is gone */});
check('r1 #3: the Starbell tip leaves with the bell at every removal',()=>{
 assert.equal((rc.match(/getElementById\("cb-echo-bell"\)\?\.remove\(\);document\.getElementById\("sb-echo-tip"\)\?\.remove\(\);/g)||[]).length,3);});
check('r1 #4: in fight 1 the Q, E and F keys obey the hidden buttons for the player cat',()=>{
 assert.match(bj,/castDuo\(\)\{\n.*if\(this\._guidedGuardian&&this\._firstSafe\)return false;/);
 assert.match(bj,/skillQ\(f, aim\) \{\n.*if\(this\._guidedGuardian&&this\._firstSafe&&\(f\|\|this\.me\?\.\(\)\)===this\.me\?\.\(\)\)return false;/);
 assert.match(bj,/skillE\(f, aim\) \{\n.*if\(this\._guidedGuardian&&this\._firstSafe&&\(f\|\|this\.me\?\.\(\)\)===this\.me\?\.\(\)\)return false;/);});
check('r1 #5: the dead fight-1 Ultimate clamp is gone',()=>{assert.doesNotMatch(bj,/Math\.min\(this\.ult,90\)/);});
check('F en guess 2 (H2): once the dodge makes the player safe, the lunge banner says Dodged instead of still asking for Dodge',()=>{
 assert.match(rc,/function lungeSafe\(L,me\)\{if\(!me\|\|!L\.safe\?\.has\(me\)\|\|L\.safeShown(?:\|\|L\.tap==null)?\)return;/);assert.match(rc,/\["✓ 躲开了！等它扑空","✓ Dodged! Let it miss"\]/);
 assert.equal((rc.match(/L\.safe\.add\(f\);lungeSafe\(L,me\);/g)||[]).length,2);assert.match(rc,/L\.safe=new Set\(\);L\.safeShown=false;/);});
check('F en guess 1 (H2): the shields after a missed echo are named on the cats as the allies\' one-time cover',()=>{
 assert.match(rc,/\["没答上 · 伙伴替你解围了这一次","Missed · team covered"\]/);});
check('r2 #2: the slot-2 note shows on the wild fight 3 prep card beside the bench (the bench rule hid it)',()=>{assert.match(css,/\.card:has\(\.sb-bench\)>:not\(h2\):not\(\.sb-bench\):not\(\.card-close\):not\(\.sb-prep-new\)\{display:none!important\}/);});
check('F en guess 5: the panel opens at once, never half-faded over the map',()=>{assert.match(css,/html #panel\.panel\.open\{animation:none!important;opacity:1!important\}/);});
console.log('review-9c: '+n+' passed'+(bad.length?', '+bad.length+' failed:\n - '+bad.join('\n - '):''));if(bad.length)process.exit(1);
