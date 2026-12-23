// starbell-10c (PA 04:33Z order on top of 87c745b8f): W3 must be winnable but not free; no glow inside the stun.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.join(here,'../game');const src=f=>{try{return fs.readFileSync(path.join(root,f),'utf8');}catch{return '';}};
let n=0;const bad=[];const check=(name,fn)=>{try{fn();n++;}catch(e){bad.push(name+': '+e.message.split('\n')[0]);}};
const rc=src('js/resonance/regional-combat.mjs');
const lc=await import('../game/js/rpg/loop-core.mjs').catch(()=>({}));
check('bar 5 (i): W3 enemy damage x6.0 on top of lever A (lunge share .5, period 4.5 s)',()=>{assert.deepEqual({...lc.W3},{dmg:6,lunge:.5,period:4.5});});
check('bar 6: a perfect on the first dash of a double ends the double (no dash from a stunned beast)',()=>{assert.match(rc,/if\(L\.double&&!L\.second&&!\(\(e\.staggerT\|\|0\)>POUNCE\.earlyStagger\)\)\{L\.second=true;/);});
check('bar 6: the next fight-1 glow waits until the stun has ended (+0.3 s)',()=>{assert.match(rc,/L\.phase="idle";\/\*[^*]*\*\/L\.next=guidedFirst\(b\)\?Math\.max\(\.4,\(e\.staggerT\|\|0\)\+\.3,POUNCE\.period-/);});
console.log('pounce-10c: '+n+' passed'+(bad.length?', '+bad.length+' failed:\n - '+bad.join('\n - '):''));if(bad.length)process.exit(1);
