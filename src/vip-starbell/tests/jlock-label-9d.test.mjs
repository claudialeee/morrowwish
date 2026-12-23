// starbell-9d: the rule-J lock label hangs under the boss bar, but .battle-enemy-track clips overflow (style.css), so the
// label was invisible in the live lane at 7b340a4c3 (fresh lunge-call-4 shot). While the lock is up the track shows overflow. Red on cd4f7b41c.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const css=fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)),'../game/css/vip-polish.css'),'utf8');
let n=0;const bad=[];const check=(name,fn)=>{try{fn();n++;}catch(e){bad.push(name+': '+e.message.split('\n')[0]);}};
/* starbell-10: the lock and its label are removed (rule H, scorer B 9d); the armour is said in one centre line instead */check('no lock label is left; the centre line is styled and hidden outside battle',()=>{assert.doesNotMatch(css,/#sb-j-lock/);assert.match(css,/#battle-ui #sb-pounce-line\{position:absolute;left:50%;top:40%;/);assert.match(css,/#battle-ui:not\(\.on\) #sb-pounce-line\{display:none\}/);});
console.log('jlock-label-9d: '+n+' passed'+(bad.length?', '+bad.length+' failed:\n - '+bad.join('\n - '):''));if(bad.length)process.exit(1);
