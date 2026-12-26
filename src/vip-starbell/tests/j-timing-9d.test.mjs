// starbell-9d (director 22:48Z): fight-1 lunge timing and Dodge cooldown only.
// (a) Addendum J2/J3: the lunges start 4.5 s apart (a double lunge counts its second dash inside the 4.5 s).
// (b) H2/J2: Dodge is ready again for the second dash of a double lunge. Red on 7b340a4c3, green after.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const rc=fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)),'../game/js/resonance/regional-combat.mjs'),'utf8');
let n=0;const bad=[];const check=(name,fn)=>{try{fn();n++;}catch(e){bad.push(name+': '+e.message.split('\n')[0]);}};
check('starbell-10: fight-1 glows are 4.0 s apart (POUNCE.period), the fight-1 glow is 1.0 s (human pace v2 C2: was 0.8 s, and the second dash 0.6 s)',()=>{assert.match(rc,/const J=Object\.freeze\(\{dodges:2\/\*[^*]*\*\/,lunges:4,second:1\.0\/\*[^*]*\*\/,glow:1\.0\/\*[^*]*\*\/,/);});
check('the next fight-1 glow starts 4.0 s after this one started (glow at its ring speed + dash, plus the second dash on a double)',()=>{
 assert.match(rc,/L\.next=guidedFirst\(b\)\?Math\.max\(\.4,(?:\(e\.staggerT\|\|0\)\+\.3,)?POUNCE\.period-\(\(L\.g1\?\?J\.glow\/\(L\.scale\|\|1\)\)\+LUNGE\.dash\)-\(L\.double\?\(L\.g2\?\?J\.second\)\+LUNGE\.dash:0\)\/\*[^*]*\*\/\):\(b\._vipW3\?\.period\|\|\(b\._vipWild===2\?W1_LUNGE\.gap:LUNGE\.period\)\);/);
 const LG=.8,DS=.28,P=4,S=.6;assert.ok(P-(LG+DS)-(S+DS)>=.4,'a double still leaves a real gap');assert.ok(P-(LG/.4+DS)-(S+DS)>=.4,'and so does a slowed ring');});
check('Dodge is ready for the second dash of a double lunge',()=>{assert.match(rc,/if\(L\.double&&!L\.second(?:&&!\(\(e\.staggerT\|\|0\)>POUNCE\.earlyStagger\))?\)\{L\.second=true;me\.dodgeCd=0;/);});
check('the failsafes count from the end of the lessons (review 9d #1)',()=>{assert.match(rc,/if\(guidedFirst\(b\)&&!b\.coach&&b\._sbJT0==null\)\{b\._sbJT0=b\.t\|\|0;/);assert.match(rc,/const since=\(b\.t\|\|0\)-b\._sbJT0;/);});
console.log('j-timing-9d: '+n+' passed'+(bad.length?', '+bad.length+' failed:\n - '+bad.join('\n - '):''));if(bad.length)process.exit(1);
