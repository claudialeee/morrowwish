// starbell-13 (PA 21:25Z order): a graze is not a dodge, so the boss bar and the arena do not flash the stagger after one.
// Runs the real fight-1 graded() and the real boss-bar status expression, not only source shapes.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.join(here,'../game');const src=f=>{try{return fs.readFileSync(path.join(root,f),'utf8');}catch{return '';}};
let n=0;const bad=[];const check=(name,fn)=>{try{fn();n++;}catch(e){bad.push(name+': '+e.message.split('\n')[0]);}};
const rc=src('js/resonance/regional-combat.mjs'),gj=src('js/game.js'),bj=src('js/battle.js');
const P=await import('../game/js/rpg/pounce.mjs');
const block=(s,head)=>{const i=s.indexOf(head);if(i<0)return '';let d=0;for(let j=s.indexOf('{',i);j<s.length;j++){if(s[j]==='{')d++;else if(s[j]==='}'&&!--d)return s.slice(i,j+1);}return '';};
const stub=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>'':stub,apply:()=>stub});
const env=new Proxy({POUNCE:P.POUNCE,TONE:P.TONE,PT:P.T},{has:(t,k)=>typeof k==="string"&&(!(k in globalThis)||k in t),get:(t,k)=>k===Symbol.unscopables?undefined:k in t?t[k]:stub});
const decl=re=>(rc.match(re)||[''])[0];
const gradedSrc=[decl(/const LUNGE=Object\.freeze\(\{[^}]*\}\);/),decl(/const guidedFirst=b=>[^;]*;/),decl(/const graceDodge=b=>[^;]*;/),block(rc,'function pState(b){'),block(rc,'function graded(b,L,e,me,g){')].join('\n');
const graded=Function('env','with(env){'+gradedSrc+'\nreturn graded;}')(env);
const statusExpr=(gj.match(/const status=([^;]*?);\n\s*const label=\(enemyName\?/)||[])[1]||'null';
const shownSrc=(bj.match(/\n\s*(staggerShown\(e\)\{[^\n]*\})\n/)||[])[1];
const battle=over=>{const b={_guidedGuardian:true,_firstSafe:true,coach:null,t:10,slowmo:0,flash:0,vfx:stub,hurt:0,hurtMe(){this.hurt++;},...over};if(shownSrc)Object.assign(b,Function('return {'+shownSrc+'}')());return b;};
const bar=(b,enemy,en=false)=>Function('b','enemy','current','en','return '+statusExpr)(b,enemy,enemy.poise,en);
const fight1=over=>{const b=battle(over),e={staggerT:0,x:0,y:0,poise:30,poiseMax:30},me={maxhp:100,x:0,y:0};return {b,e,me,L:{},grade:g=>graded(b,{},e,me,g)};};
check('the extracted fight-1 graded() and boss-bar status run in node',()=>{assert.equal(typeof graded,'function');assert.notEqual(statusExpr,'null');});
check('PA 21:25Z: after a graze (early dodge that costs HP) the boss bar does not say 虚弱 / Staggered',()=>{const f=fight1();f.grade('early');assert.equal(f.b.hurt,1,'the early dodge grazed');assert.ok(f.e.staggerT>0,'the beast still pauses (gameplay unchanged)');
 assert.doesNotMatch(bar(f.b,f.e),/虚弱/);assert.doesNotMatch(bar(f.b,f.e,true),/Staggered/);assert.match(bar(f.b,f.e),/韧性/);f.b.t+=.5;f.e.staggerT-=.5;assert.doesNotMatch(bar(f.b,f.e),/虚弱/,'still hidden half way through');});
check('after a perfect the boss bar still shows 虚弱 3.0s (no regression)',()=>{const f=fight1();f.grade('perfect');assert.equal(bar(f.b,f.e),'虚弱 3.0s');assert.equal(bar(f.b,f.e,true),'Staggered 3.0s');});
check('a perfect right after a graze shows the stun again',()=>{const f=fight1();f.grade('early');f.b.t+=.4;f.e.staggerT-=.4;f.grade('perfect');assert.match(bar(f.b,f.e),/^虚弱 3\.0s$/);});
check('a later clean stagger is shown, the old graze mark does not hide it',()=>{const f=fight1();f.grade('early');f.b.t+=1.5;f.e.staggerT=0;f.e.staggerT=P.POUNCE.earlyStagger;assert.match(bar(f.b,f.e),/^虚弱 1\.0s$/);});
check('an early dodge after 3 lunges with no perfect (grace, counts as a dodge) still shows the stagger',()=>{const f=fight1({_sbP:{noPerfect:3,counterUntil:-1}});f.grade('early');assert.equal(f.b.hurt,0);assert.match(bar(f.b,f.e),/^虚弱 1\.0s$/);});
check('the arena ring and the enemy tag use the same rule as the boss bar',()=>{assert.ok(shownSrc,'battle.js staggerShown(e)');assert.match(bj,/\n\s*if \(this\.staggerShown\(e\)\) \{\n\s*ctx\.save\(\);\n\s*ctx\.globalAlpha = 0\.5 \+ 0\.4/);assert.match(bj,/stagger:this\.staggerShown\(e\)\?e\.staggerT:0,recovering:e\.poiseRecovering/);assert.match(gj,/poiseTrack\.classList\.toggle\('is-staggered',!!b\.staggerShown\(enemy\)\)/);});
check('PA 21:25Z cleanup: the dead ECHO_TELL constant, the unreachable fight-1 move-lesson code and its CSS are gone',()=>{assert.doesNotMatch(rc,/ECHO_TELL/);assert.doesNotMatch(bj+gj,/_walkTo/);assert.doesNotMatch(bj,/_guidedGuardian && this\.coach\?\.steps\[this\.coach\.i\]\?\.key === 'move'|key !== 'move'\) this\.dashIn/);const css=src('css/vip-polish.css');assert.doesNotMatch(css,/data-sb-guided=(move|attack)/);assert.match(bj,/if\(this\._guidedGuardian\)\{[^\n]*const one=\[\{\.\.\.steps\[3\],/,'the guided coach is the one dodge step');});
check('PA 21:25Z cleanup: no stale comment says fight 1 claws or walks in by itself, or teaches move and attack',()=>{const all=bj+gj+src('css/vip-polish.css')+src('js/rpg/wild-loop.mjs')+src('js/rpg/win-card.mjs');assert.doesNotMatch(all,/claws by itself \*\/|the cat walks in and claws by itself|walks in by itself|teaches only move, attack and dodge|stick, then attack, skill, dodge|remembers the mist clearly|zh keeps the earned point on the face/);});
console.log('starbell-13: '+n+' passed'+(bad.length?', '+bad.length+' failed:\n - '+bad.join('\n - '):''));if(bad.length)process.exit(1);
