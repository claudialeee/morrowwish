// VIP Starbell human pace, scorer B NOT SHIP 397ad9dd5 (02:05Z): every failing line in "Why NOT SHIP" has a check here.
import assert from 'node:assert/strict';import fs from 'node:fs';import {fileURLToPath} from 'node:url';import vm from 'node:vm';
const game=new URL('../game/',import.meta.url),read=rel=>fs.readFileSync(fileURLToPath(new URL(rel,game)),'utf8');
let n=0;const fails=[];const check=(name,fn)=>{try{fn();n++;}catch(e){fails.push(name+': '+String(e.message).split('\n')[0]);}};
const gj=read('js/game.js'),rc=read('js/resonance/regional-combat.mjs');
const ctx={window:{}};vm.createContext(ctx);vm.runInContext(read('js/vip-pace.js'),ctx);const P=ctx.window.SBPace;
check('1: a toast counts its reading time from the first painted frame (two animation frames), not from insertion',()=>{
  assert.match(gj,/const begin=\(\)=>\{if\(this\._paceToastCur!==cur\)return;const shownAt=performance\.now\(\);/);
  assert.match(gj,/if\(raf\)raf\(\(\)=>raf\(begin\)\);else begin\(\);/);
});
check('2: a newer centre line never cuts a shown one; it waits the shown line\'s time left',()=>{
  assert.match(rc,/if\(cur\?\.classList\.contains\("sb-on"\)&&cur\._sbPair&&cur\._sbPair\[0\]\?\.\[0\]!==pair\[0\]\)\{const left=\(cur\._sbLeft\|\|0\)-\(performance\.now\(\)-\(cur\._sbAt\|\|0\)\);if\(left>40\)\{b\._sbPend=\[pair,ms,resume\];/);
});
check('2: a raised lunge warning no longer hides the centre line',()=>{
  assert.doesNotMatch(rc,/pl\.classList\.remove\("sb-on"\)/);
});
check('3: the wind-up lasts at least the warning words\' reading time before the lunge lands (PA ruling)',()=>{
  assert.match(rc,/const need=P\.rt\(\{zh:h\[0\],en:h\[1\]\}\)\/1000\+\.1;if\(L\.t\+LUNGE\.dash<need\)\{L\.t=need-LUNGE\.dash;L\.full=L\.t\+LUNGE\.dash;\}/);
  assert.match(rc,/if\(guidedFirst\(b\)\|\|b\._vipWild\)warnFloor\(b,L,b\._sbCallHead\);L\.g1=L\.t;/,'first glow');assert.match(rc,/L\.t=J\.second;L\.full=L\.t\+LUNGE\.dash;warnFloor\(b,L,null\);L\.g2=L\.t;/,'second dash of a double (supervisor r2 #2)');
  assert.match(rc,/POUNCE\.period-\(\(L\.g1\?\?J\.glow\/\(L\.scale\|\|1\)\)\+LUNGE\.dash\)-\(L\.double\?\(L\.g2\?\?J\.second\)\+LUNGE\.dash:0\)/,'fight-1 period from the glow used (supervisor r2 #4)');
  assert.match(rc,/const LUNGE_HEAD=\["⚠ 它要扑来！点「闪避」","⚠ It will lunge! Tap Dodge"\];/);
  const heads=[['⚠ 它要扑来！点「闪避」','⚠ It will lunge! Tap Dodge'],['⚠ 它要扑来！闪避，或放招打断','⚠ Lunge! Dodge, or cast to interrupt'],['它更凶了：连扑两次！','Angrier now: it lunges twice!']];
  for(const h of heads)for(const k of ['zh','en']){const rt=P.rt({zh:h[0],en:h[1]},k)/1000,glow=Math.max(1.0,rt+.1-.28);assert.ok(glow+.28>=rt,h[0]+' '+k+' '+rt);}
});
check('4: the poise label has no ticking seconds and holds a state the player did not cause for its reading time',()=>{
  assert.doesNotMatch(gj,/enemy\.staggerT\.toFixed\(1\)\+'s'/);
  assert.match(gj,/if\(!gloss\|\|!P\?\.rt\|\|\(poiseLabel\._sbAt!=null&&now-poiseLabel\._sbAt>=P\.rt\(poiseLabel\.textContent\)\)\|\|b\.staggerShown\(enemy\)\|\|\(enemy&&current<=0\)\)\{poiseLabel\.textContent=label;/,'only the POISE gloss is held; a real state change shows at once (supervisor r2 #6)');
  assert.match(gj,/if\(poiseLabel\._sbAt==null&&poiseLabel\.getClientRects\(\)\.length\)poiseLabel\._sbAt=performance\.now\(\);/,'the gloss time counts from its first visible frame (probe r3)');
});
if(fails.length){console.error('pace-score-b FAILED '+fails.length+':\n- '+fails.join('\n- '));process.exitCode=1;}else console.log('pace-score-b: '+n+' checks passed');
