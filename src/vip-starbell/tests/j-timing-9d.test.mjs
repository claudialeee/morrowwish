// starbell-9d (director 22:48Z): fight-1 lunge timing and Dodge cooldown only.
// (a) Addendum J2/J3: the lunges start 4.5 s apart (a double lunge counts its second dash inside the 4.5 s).
// (b) H2/J2: Dodge is ready again for the second dash of a double lunge. Red on 7b340a4c3, green after.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const rc=fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)),'../game/js/resonance/regional-combat.mjs'),'utf8');
let n=0;const bad=[];const check=(name,fn)=>{try{fn();n++;}catch(e){bad.push(name+': '+e.message.split('\n')[0]);}};
check('J.period is 4.5 s',()=>{assert.match(rc,/const J=Object\.freeze\(\{failsafe:45,lunges:4,mark:3,period:4\.5,second:\.6,/);});
check('the next fight-1 glow starts 4.5 s after this one started (glow + dash, plus the second dash on a double)',()=>{
 assert.match(rc,/L\.next=guidedFirst\(b\)\?Math\.max\(\.4,J\.period-\(LUNGE\.glow\+LUNGE\.dash\)-\(L\.double\?J\.second\+LUNGE\.dash:0\)\):LUNGE\.period;/);
 const LG=1.0,DS=.28,P=4.5,S=.6;assert.ok(Math.abs((P-(LG+DS))+LG+DS-P)<1e-9);assert.ok(P-(LG+DS)-(S+DS)>=.4,'a double still leaves a real gap');});
check('Dodge is ready for the second dash of a double lunge',()=>{assert.match(rc,/if\(L\.double&&!L\.second\)\{L\.second=true;me\.dodgeCd=0;/);});
check('the 45 s failsafe counts from the end of the lessons (review 9d #1: slow learners kept rule J)',()=>{assert.match(rc,/if\(guidedFirst\(b\)&&!b\.coach&&b\._sbJT0==null\)b\._sbJT0=b\.t\|\|0;/);assert.match(rc,/b\._sbJT0!=null&&\(b\.t\|\|0\)-b\._sbJT0>J\.failsafe\)\{/);});
console.log('j-timing-9d: '+n+' passed'+(bad.length?', '+bad.length+' failed:\n - '+bad.join('\n - '):''));if(bad.length)process.exit(1);
