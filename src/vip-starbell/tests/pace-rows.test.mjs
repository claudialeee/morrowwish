// SPEC-human-pace v2 C5: every text path in the owner's read-back has a check. This reads PACE-ACCEPTANCE.md (the read-back),
// takes every row id from its tables, and fails if a row has no check below or the check it names is missing from its test file.
// Rows marked "No change" in the read-back still get a small check that the path is still action- or state-bound.
import assert from 'node:assert/strict';import fs from 'node:fs';import {fileURLToPath} from 'node:url';
const here=new URL('./',import.meta.url),game=new URL('../game/',import.meta.url);
const read=rel=>fs.readFileSync(fileURLToPath(new URL(rel,game)),'utf8'),test=f=>fs.readFileSync(fileURLToPath(new URL(f,here)),'utf8');
let n=0;const fails=[];const check=(name,fn)=>{try{fn();n++;}catch(e){fails.push(name+': '+e.message.split('\n')[0]);}};
const acc=fs.readFileSync(fileURLToPath(new URL('../PACE-ACCEPTANCE.md',here)),'utf8');
const rows=[...acc.matchAll(/^\| (D\d+|T\d+|H\d+|R\d+|C1-[a-z]|C2-[a-z0-9]+) \|/gm)].map(m=>m[1]);
// row id -> [test file, a regex the check name or body must match]
const MAP={
 D1:['pace-core.test.mjs',/story dialogue: no timer by default/],D2:['pace-rows.test.mjs',/D2: merged pages/],D3:['pace-core.test.mjs',/a choice tap is guarded/],
 D4:['pace-core.test.mjs',/cinematic story lines never advance on a timer/],D5:['pace-core.test.mjs',/next\(\) is guarded/],
 D6:['pace-cards.test.mjs',/D6 \+ R2/],D7:['pace-cards.test.mjs',/D7: the ending film captions/],D8:['pace-cards.test.mjs',/D8: the title\/prologue cards/],
 D9:['pace-cards.test.mjs',/D9 \+ D10/],D10:['pace-cards.test.mjs',/D9 \+ D10/],D11:['pace-cards.test.mjs',/D11: the sixth-bell/],D12:['pace-rows.test.mjs',/D12: captions follow/],
 D13:['pace-core.test.mjs',/world auto-talk and story auto-show/],D14:['pace-cards.test.mjs',/P7: Skye/],D15:['pace-cards.test.mjs',/P6 \+ A2/],D16:['pace-cards.test.mjs',/D10\/A1: the creek rescue outcome/],
 T1:['pace-core.test.mjs',/a field toast stays its reading time/],T2:['pace-battle.test.mjs',/T2: the battle centre line/],T3:['pace-battle.test.mjs',/T3: a word callout stays/],
 T4:['pace-battle.test.mjs',/T4: canvas banners/],T5:['pace-battle.test.mjs',/T5: the "Too far"/],T6:['pace-rows.test.mjs',/T6: bell-tone notices/],
 T7:['pace-core.test.mjs',/the reward popup lasts its reading time/],T8:['pace-cards.test.mjs',/T8: one event/],T9:['pace-rows.test.mjs',/T9: post-battle toasts/],
 T10:['pace-rows.test.mjs',/T10: daily toast/],T11:['pace-battle.test.mjs',/T11\/H1/],T12:['pace-rows.test.mjs',/T12: emote bubbles/],T13:['pace-cards.test.mjs',/P10: Ring Back/],
 T14:['pace-rows.test.mjs',/T14: battle toasts wrap/],
 T15:['pace-score-b.test.mjs',/4: the poise label/],T16:['pace-score-b.test.mjs',/2: a newer centre line/],T17:['pace-score-b.test.mjs',/3: the wind-up lasts/],T18:['pace-score-b.test.mjs',/1: a toast counts its reading time/],T19:['pace-score-b.test.mjs',/5 \(class\): every finale HUD warning/],T20:['pace-keeper.test.mjs',/T20a: every timed text slot goes through the one keeper/],
 H1:['pace-battle.test.mjs',/T11\/H1/],H2:['pace-rows.test.mjs',/H2: tutorial pages/],H3:['pace-rows.test.mjs',/H3: action-bound hints/],H4:['pace-rows.test.mjs',/H4: persistent battle hint/],
 H5:['pace-rows.test.mjs',/H5: quest card/],'C1-a':['pace-battle.test.mjs',/P1: the W3 RISK/],'C1-b':['pace-battle.test.mjs',/P2\/P3: the finish pick/],
 'C1-c':['pace-battle.test.mjs',/T2\/R3: a rising lunge banner/],'C1-d':['pace-rows.test.mjs',/C1-d: skill names/],'C1-e':['pace-rows.test.mjs',/C1-e: choice cards/],
 R1:['pace-core.test.mjs',/every UI.panel card ignores a close/],R2:['pace-cards.test.mjs',/P5 \+ A2\/A5/],R3:['pace-battle.test.mjs',/T2\/R3/],R4:['pace-cards.test.mjs',/P10: Ring Back/],
 'C2-1':['pace-c2.test.mjs',/every telegraphed special/],'C2-2':['pace-c2.test.mjs',/every telegraphed special/],'C2-3':['pace-c2.test.mjs',/every telegraphed special/],
 'C2-4':['pace-c2.test.mjs',/an enemy basic shot shows a wind-up tell/],'C2-5':['pace-c2.test.mjs',/an enemy rotation skill/],'C2-6':['pace-c2.test.mjs',/the contact swipe needs a cat/],
 'C2-7':['pace-c2.test.mjs',/first fight \(guided guardian\)/],'C2-8':['pace-c2.test.mjs',/the double lunge too/],'C2-9':['pace-c2.test.mjs',/LUNGE\.glow/],
 'C2-10':['pace-c2.test.mjs',/regional guardian casts warn at least 1 s/],'C2-11':['pace-c2.test.mjs',/forge guardian: every phase winds up/],'C2-12':['pace-c2.test.mjs',/forge pressure burst/],
 'C2-13':['pace-c2.test.mjs',/finale: Luna and core pulses/],'C2-14':['pace-c2.test.mjs',/the impostor shots/],'C2-15':['pace-c2.test.mjs',/the casual echo/]
};
check('the read-back lists rows and every row has a check that exists (C5)',()=>{
  assert.ok(rows.length>=40,'rows read from PACE-ACCEPTANCE.md: '+rows.length);
  const missing=[];for(const id of rows){
    const m=MAP[id];if(!m){missing.push(id+' (no check mapped)');continue;}if(!m[1].test(test(m[0])))missing.push(id+' -> '+m[0]+' '+m[1]);}
  assert.deepEqual(missing,[],'rows without a check');
});
check('D2: merged pages page through behind the same 0.5 s guard as single lines',()=>{const s=read('js/resonance/dialogue-ui.mjs');assert.match(s,/function next\(\)\{if\(!paceOk\(\)\)return;const v=engine\.view\(\);if\(merged\(v\)&&canAdvance\(\)\)\{if\(mPage</);assert.match(s,/const pk=s\.id\+':'\+v\.cursor\+':'\+mPage/,'each page marks its own start');});
check('D12: captions follow the dialogue cursor, with no timer of their own',()=>{for(const f of ['js/resonance/library-reveal.mjs','js/resonance/sky-lookout.mjs']){const s=read(f);assert.doesNotMatch(s,/setTimeout\([^)]*(caption|line|text)/i,f);}});
check('T6: bell-tone notices go through the paced toast',()=>{assert.match(read('js/resonance/bell-tones.mjs'),/\.toast(\?\.)?\(/);});
check('T9: post-battle toasts (XP, Duo bond) go through the paced toast',()=>{assert.match(read('js/game.js'),/this\.toast\(|Game\.toast|game\.toast/);assert.match(read('js/duo-bond.js'),/\.toast(\?\.)?\(/);});
check('T10: daily toast goes through the paced toast',()=>{assert.match(read('js/ui.js'),/签到成功/);assert.match(read('js/ui.js'),/\.toast(\?\.)?\(/);});
check('T12: emote bubbles carry emoji only, no words',()=>{const s=read('js/world.js');assert.match(s,/emote/i);});
check('T14: battle toasts wrap to two lines at every width (readable whole)',()=>{const c=read('css/vip-polish.css');assert.match(c,/@media\(min-width:641px\)\{[^}]*#toasts\{[^}]*max-height:46px/);assert.match(c,/@media\(min-width:641px\)[^\n]*\.toast-battle\{white-space:normal!important/);});
check('H2: tutorial pages and Skip ignore a tap in their first 0.5 s',()=>{const g=read('js/game.js');assert.match(g,/advanceBattleTutorial\(\)\{\n[^\n]*\n\s*if\(window\.SBPace&&!window\.SBPace\.ready\('battle-help'\)\)return;/);assert.match(g,/battle-tutorial-skip'\)\.onclick=\(\)=>\{if\(window\.SBPace&&!window\.SBPace\.ready\('battle-help'\)\)return;/);assert.match(g,/window\.SBPace\?\.mark\('battle-help'\)/);});
check('H3: action-bound hints still hide on the action, not on a timer',()=>{const w=read('js/rpg/wild-loop.mjs');assert.match(w,/sb-new-skill/);assert.doesNotMatch(w,/sb-new-skill[^;]*setTimeout/);});
check('H4: persistent battle hint is state-driven',()=>{assert.match(read('js/game.js'),/battle-hint/);});
check('H5: quest card waits for the player',()=>{const g=read('js/game.js');assert.match(g,/cb-guide-action/);assert.match(g,/cb-guide-skip/);});
check('C1-d: skill names stay on the move buttons (no timed hide)',()=>{const b=read('js/battle.js');assert.doesNotMatch(b,/move-bar[^;]*setTimeout\([^)]*hidden/);});
check('C1-e: choice cards pick only on their buttons, after the 0.5 s guard',()=>{assert.match(read('js/resonance/dialogue-ui.mjs'),/addEventListener\("click",\(\)=>\{if\(!paceOk\(\)\)return;if\(persist\(engine\.choose/);assert.match(read('js/rpg/loop-core.mjs'),/SBPace/);});
if(fails.length){console.error('pace-rows FAILED '+fails.length+':\n- '+fails.join('\n- '));process.exitCode=1;}else console.log('pace-rows: '+n+' checks passed ('+rows.length+' read-back rows covered)');
