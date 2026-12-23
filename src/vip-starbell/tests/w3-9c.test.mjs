// starbell-9c: the one W3 damage tune (director 20:47Z order; pre-approved scope) and the choice bot's live recalibration at 7eb3a6ffc.
// Red on 28df90b99, green after.
import assert from 'node:assert/strict';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'../game');
const lc=await import(pathToFileURL(path.join(root,'js/rpg/loop-core.mjs')).href),cb=await import(pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)),'choice-bot.mjs')).href);
let n=0;const bad=[];const check=(name,fn)=>{try{fn();n++;}catch(e){bad.push(name+': '+e.message.split('\n')[0]);}};
check('W3 enemy damage is x4.6; starbell-10 lever A: the lunge share is .5 and the W3 lunge period 4.5 s',()=>{assert.deepEqual({...lc.W3},{dmg:6,lunge:.5,period:4.5});/* starbell-10c: x6.0 */});
check('the bot is recalibrated to the live W3 at 7eb3a6ffc',()=>{assert.deepEqual(cb.CAL.t3,[8,14]);assert.deepEqual(cb.CAL.chip3,[.004,.013]);assert.equal(cb.CAL.lungePeriod,6.4);assert.equal(cb.CAL.lungeEff,.55);});
console.log('w3-9c: '+n+' passed'+(bad.length?', '+bad.length+' failed:\n - '+bad.join('\n - '):''));if(bad.length)process.exit(1);
