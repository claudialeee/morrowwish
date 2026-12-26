// VIP Starbell starbell-7b: director fix order items left partial in starbell-7 (fix 3 corner button, fix 2 mode changeable, fix 7 shorter en card). Source checks; no DOM.
// SB7_ROOT may point at another checkout's src/vip-starbell/game (red-first run against ad7f921e3).
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=process.env.SB7_ROOT||path.join(path.dirname(fileURLToPath(import.meta.url)),'../game');
const src=f=>fs.readFileSync(path.join(root,f),'utf8');
let n=0,failed=0;const all=!!process.env.SB7_ALL;const check=(name,fn)=>{try{fn();n++;if(all)console.log('PASS '+name);}catch(e){e.message=name+': '+e.message;if(!all)throw e;failed++;console.log('FAIL '+e.message.split('\n')[0]);}};
const rc=src('js/resonance/regional-combat.mjs'),wc=src('js/rpg/win-card.mjs'),css=src('css/vip-polish.css');
check('fix 3: Gran\'s wild fights fold Help, Auto/Manual, Retreat and the region box into one corner button',()=>{
 assert.match(rc,/ui\.dataset\.sbFirst="wild";foldWildTools\(ui\);/);
 assert.match(rc,/b\.id="sb-hud-more"/);assert.match(rc,/ui\.classList\.toggle\("sb-more-open"\)/);assert.match(rc,/ui\.classList\.remove\("sb-more-open"\)/);
 // review 7b r1 #1: the hide rule must beat #battle-ui .battle-tools .tiny-btn (1,2,0), so it carries !important.
 assert.match(css,/#battle-ui \.battle-tools #sb-hud-more\{display:none!important\}/);
 assert.match(css,/#battle-ui\[data-sb-first=wild\] \.battle-tools #sb-hud-more\{display:inline-flex!important;min-height:44px!important/);
 assert.match(rc,/else ui\.classList\.remove\("sb-more-open"\)/);assert.match(rc,/morrowwish-language-change",\(\)=>\{moreLabel\(/);});
check('fix 2: Auto/Manual stays changeable in the wild fights (inside the corner button)',()=>{
 assert.match(css,/\[data-sb-first=wild\]\.sb-more-open #btn-auto/);assert.match(css,/\[data-sb-first=wild\]\.sb-more-open #cb-region-combat\{display:flex!important\}/);});
check('fix 7: the en first-win card is shorter (short lines; stat gains fold into Details in en, and on the first card in zh too)',()=>{
 assert.match(wc,/"First fight, and you drove off the beast!"/);
 // starbell-9c fix 5 (97250eeff) and starbell-10 (abbfad2a2): fight 1 has no Ultimate, so the dodge line names the 3 s stun, never a full Ultimate.
 assert.match(wc,/export const LUNGE_DODGE=Object\.freeze\(\["准！它晕住 3 秒，你反击打赢","Perfect! It was stunned 3 s and you countered"\]\);/);assert.doesNotMatch(wc,/Ultimate full/);
 // starbell-10 item 8 (71293c723): the first card keeps at most 4 lines on its face, so its stat gains fold into Details in both languages.
 assert.match(wc,/const F=!!card\.first,face=F\?more:box;/);assert.match(wc,/\(zh\(\)&&!F\?box:more\)\.append\(el\(doc,"div","rc-small rc-gains"/);assert.doesNotMatch(wc,/You just fought your first battle/);});
const nh=src('js/resonance/narrative-host.mjs'),wl=src('js/rpg/wild-loop.mjs');
check('fix 7 (from vip9-starbell-region1 e3c905843): one join toast, with no "pick them in Party" hint',()=>{assert.doesNotMatch(nh,/pick them in Party before a fight/);assert.match(nh,/const talent=detail\.joined\.map\(id=>companionTalents\[id\]\)/);});
check('fix 7 (from 135d433f9, story-1 4bbdbf526 rulings c, d): Gran is met on Skye\'s card with one short line and no doorbell tongue; the first card folds the waiting talent point into Details (starbell-10 item 8)',()=>{
 /* story build: the tassel is the doorbell clapper in the final text */assert.match(wl,/meet:\["回家的路我想不起来了……广场上的野猫还叼走了我家门铃的铃锤。门铃不响，我认不出哪扇门是我家的。","I can't remember my way home… and the square's wild cats took the clapper from my doorbell\. Without its ring, I can't tell which door is mine\."\]/);assert.doesNotMatch(wl,/doorbell's tongue|cliff:\[/);
 assert.match(wc,/box\.append\(face\(GRAN_ART,SKYE\.gran,GRAN\.meet\)/);
 assert.match(wc,/waiting:first&&points\(S\)>0/);assert.match(wc,/if\(card\.waiting\)\(zh\(\)&&!F\?box:more\)\.append\(el\(doc,"div","rc-small",tr\(WAITING\)\)\);/);});
check('residual from starbell-7 (from 87173fe3a): the cooldown badge sits on the button corner, clear of Dodge and two-line names',()=>{assert.match(css,/\.move \.cd\{top:-7px!important;bottom:auto!important;left:auto!important;right:-5px!important;transform:none!important/);});
if(failed){console.log(failed+' failed');process.exit(1);}console.log('starbell7b: '+n+' passed');
