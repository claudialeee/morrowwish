// starbell-9d: the rule-J lock label hangs under the boss bar, but .battle-enemy-track clips overflow (style.css), so the
// label was invisible in the live lane at 7b340a4c3 (fresh lunge-call-4 shot). While the lock is up the track shows overflow. Red on cd4f7b41c.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const css=fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)),'../game/css/vip-polish.css'),'utf8');
let n=0;const bad=[];const check=(name,fn)=>{try{fn();n++;}catch(e){bad.push(name+': '+e.message.split('\n')[0]);}};
check('the track lets the lock label show while the lock is up',()=>{assert.match(css,/#battle-ui \.battle-enemy-track:has\(#sb-j-lock:not\(\.sb-j-open\)\)\{overflow:visible\}/);});
console.log('jlock-label-9d: '+n+' passed'+(bad.length?', '+bad.length+' failed:\n - '+bad.join('\n - '):''));if(bad.length)process.exit(1);
