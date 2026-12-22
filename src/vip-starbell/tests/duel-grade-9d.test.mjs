// starbell-9d: REFERENCES section 1 move 1 in the duel. Every judged tap is graded at once with a word and its own sound:
// on beat 准, a Good says early or late (晚了), a miss cracks. Display strings and sfx calls only; the duel engine is unchanged.
// Red on d3ac9505d, green after.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
const f=path.join(path.dirname(fileURLToPath(import.meta.url)),'../game/js/duel/ring-back.mjs'),src=fs.readFileSync(f,'utf8');
const R=await import(pathToFileURL(f).href);
let n=0;const bad=[];const check=(name,fn)=>{try{fn();n++;}catch(e){bad.push(name+': '+e.message.split('\n')[0]);}};
check('gradeCue: perfect is on beat with a bright sound; good splits early and late; miss cracks',()=>{assert.equal(typeof R.gradeCue,'function');
 assert.deepEqual(R.gradeCue('perfect',10),{word:'perfect',sfx:'bright'});assert.deepEqual(R.gradeCue('good',-90),{word:'goodEarly',sfx:'plain'});
 assert.deepEqual(R.gradeCue('good',90),{word:'goodLate',sfx:'plain'});assert.deepEqual(R.gradeCue('miss',300),{word:'miss',sfx:'crack'});assert.deepEqual(R.gradeCue('forgiven',0),{word:'forgiven',sfx:'plain'});});
check('words: on beat 准！, early 早了, late 晚了',()=>{assert.match(src,/perfect:\["准！","On beat!"\],good:\["不错","Good"\],goodEarly:\["早了","Early"\],goodLate:\["晚了","Late"\],miss:\["失误","Miss"\]/);});
check('the tap plays the cue sound and the judge word uses the cue',()=>{assert.match(src,/const cue=jd\?gradeCue\(jd\.result,p0\?t-beatTime\(p0,jd\.i\):0\):null;if\(jd\)jd\.cue=cue\.word;/);
 assert.match(src,/ring\(rail,\{cracked:!!trick\|\|cue\?\.sfx==="crack",volume:cue\?\.sfx==="crack"\?\.5:\.8\}\);/);assert.match(src,/if\(cue\?\.sfx==="bright"\)audio\?\.chime\?\.\("e5",\{rate:2,volume:\.22,delay:\.05\}\);/);
 assert.match(src,/T\[e\.cue\|\|e\.result\]/);});
console.log('duel-grade-9d: '+n+' passed'+(bad.length?', '+bad.length+' failed:\n - '+bad.join('\n - '):''));if(bad.length)process.exit(1);
