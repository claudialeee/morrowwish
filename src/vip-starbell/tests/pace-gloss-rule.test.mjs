// VIP Starbell pace r5: unit checks for the poise rule in pace-gloss-rule.mjs (PA ruling: state words are state slots; the
// teaching gloss ends only on its action and never shows again in the same fight). Cases from the r5 scan on a2a6dde46.
import assert from 'node:assert/strict';import {poiseCheck} from './pace-gloss-rule.mjs';
const rt=()=>2833,P=(text,at,end,scene='opening')=>({kind:'poise',text,at,end,scene});
let n=0;const fails=[];const check=(name,fn)=>{try{fn();n++;}catch(e){fails.push(name+': '+e.message.split('\n')[0]);}};
check('320 zh r5: a gloss in a later fight (after a 116 s gap) is a new hint, not "shown again"; the gloss is never a state slot',()=>{
  const ev=[P('韧性 · 打空它会虚弱',60710,77139),P('铃舌兽 · 虚弱',77139,82587),P('铃舌兽 · 韧性',82587,133454),P('韧性',133454,134835),P('韧性 · 打空它会虚弱',251036,257300)];
  const g=poiseCheck(ev,rt);assert.deepEqual(g.fails,[]);assert.deepEqual(g.states.sort(),['虚弱','韧性'].sort());});
check('the gloss coming back in the same fight after a stagger fails',()=>{
  const g=poiseCheck([P('韧性 · 打空它会虚弱',1000,5000),P('铃舌兽 · 虚弱',5000,8000),P('铃舌兽 · 韧性',8000,9000),P('韧性 · 打空它会虚弱',9000,13000)],rt);
  assert.equal(g.fails.length,1);assert.match(g.fails[0],/shown again in the same fight/);});
check('a gloss cut short with no stagger after it fails A3; one ended by its stagger passes',()=>{
  assert.match(poiseCheck([P('POISE · empty it to stagger',1000,1100),P('Belltongue Beast · POISE',1100,9000)],rt).fails[0]||'',/A3 teaching gloss 100 ms/);
  assert.deepEqual(poiseCheck([P('POISE · empty it to stagger',1000,1100),P('Belltongue Beast · Staggered',1100,9000)],rt).fails,[]);});
check('state words are never timed: a 100 ms "Staggered" passes and is listed',()=>{
  const g=poiseCheck([P('Belltongue Beast · POISE',1000,5000),P('Belltongue Beast · Staggered',5000,5100),P('Belltongue Beast · POISE',5100,9000)],rt);
  assert.deepEqual(g.fails,[]);assert.deepEqual(g.states.sort(),['POISE','Staggered']);});
if(fails.length){console.error('pace-gloss-rule FAILED '+fails.length+':\n- '+fails.join('\n- '));process.exitCode=1;}else console.log('pace-gloss-rule: '+n+' checks passed');
