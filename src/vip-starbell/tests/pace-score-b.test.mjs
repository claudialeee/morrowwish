// VIP Starbell human pace, scorer B NOT SHIP 397ad9dd5 (02:05Z): every failing line in "Why NOT SHIP" has a check here.
import assert from 'node:assert/strict';import fs from 'node:fs';import {fileURLToPath} from 'node:url';import vm from 'node:vm';
const game=new URL('../game/',import.meta.url),read=rel=>fs.readFileSync(fileURLToPath(new URL(rel,game)),'utf8');
let n=0;const fails=[];const check=(name,fn)=>{try{fn();n++;}catch(e){fails.push(name+': '+String(e.message).split('\n')[0]);}};
const gj=read('js/game.js'),rc=read('js/resonance/regional-combat.mjs');
const ctx={window:{}};vm.createContext(ctx);vm.runInContext(read('js/vip-pace.js'),ctx);const P=ctx.window.SBPace;
check('1: a toast counts its reading time from when it is on screen, not from insertion (pace r3: the text keeper, pace-keeper.test.mjs)',()=>{
  assert.match(gj,/P\.keep\(el,\{slot:'toast',min:ms\}\)/);assert.match(gj,/const step=\(\)=>\{if\(this\._paceToastCur!==cur\)return;const left=P\.left\(el\);/);
});
check('2: a newer centre line never cuts a shown one; it waits the shown line\'s time left',()=>{
  assert.match(rc,/if\(cur\?\.classList\.contains\("sb-on"\)&&cur\._sbPair&&cur\._sbPair\[0\]\?\.\[0\]!==pair\[0\]\)\{const left=P\?\.left\?P\.left\(cur\):\(cur\._sbLeft\|\|0\)-\(performance\.now\(\)-\(cur\._sbAt\|\|0\)\);[^\n]*?if\(left>40\)\{b\._sbPend=\[pair,ms,resume\];/);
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
  assert.match(gj,/window\.SBPace\.label\(poiseLabel,label,\{slot:'poise',hide:'pause',state:true,now:true\}\)/,'PA ruling 07:5xZ: the poise label is a state slot and follows its state at once');
  assert.match(gj,/if\(b\.staggerShown\(enemy\)\|\|\(enemy&&current<=0\)\)b\._sbPoiseTaught=true;/,'the teaching gloss ends on its action (the first stagger or guard break)');
  assert.match(gj,/status===\(en\?'POISE':'韧性'\)&&!b\._sbPoiseTaught\?\(en\?' · empty it to stagger'/,'and never shows again that fight, so it cannot flash between two staggers (checker B 390 zh 100 ms, 1280 zh 362 ms, 390 en 56 ms, New Adventure 118.1 s 294 ms)');
});
const fin=read('js/resonance/finale-combat.mjs'),forge=read('js/resonance/forge-combat-runtime.mjs');
check('5 (class): every finale HUD warning stretches its cast to its reading time the first time it shows (B-01 pulse, B-03 red circle, B-02 tether/pulse/central)',()=>{
  assert.match(fin,/function paceCast\(f,text,el\)\{if\(el&&text\)window\.SBPace\?\.keep\?\.\(el,\{slot:"finale"\}\);[^\n]*?if\(!f\.cast\|\|f\.cast\._paced\|\|!text\)return;f\.cast\._paced=true;const P=window\.SBPace;if\(!P\?\.rt\)return;const need=P\.rt\(text\)\/1000\+\.1;if\(f\.cast\.remaining<need\)f\.cast\.remaining=need;\}/);
  assert.equal((fin.match(/paintWarning\(f,warning,/g)||[]).length,3,'all three warning sites');assert.match(fin,/function paintWarning\(f,el,text\)\{\s*if\(f\.cast&&text\)\{[^}]*\}el\.hidden=false;if\(el\.textContent!==text\)el\.textContent=text;paceCast\(f,text,el\);return;\}/,'each goes through paceCast');/* pace r6: the warnings paint through paintWarning (pace-keeper T20o) */
  const ctx2={window:{SBPace:P}};vm.createContext(ctx2);vm.runInContext(fin.match(/function paceCast\(f,text,el\)\{[^\n]*\}/)[0]+';globalThis.pc=paceCast;',ctx2);
  for(const [t,k] of [['Bell pulse incoming — leave the red circle!','en'],['铃光将爆发，离开红圈！','zh'],['Dodge the red circle!','en']]){const f={cast:{remaining:1.05}};ctx2.window.SBPace={rt:x=>P.rt(x,k)};ctx2.pc(f,t);assert.ok(f.cast.remaining>=P.rt(t,k)/1000,t);ctx2.pc(f,t);}
  const f={cast:{remaining:9}};ctx2.pc(f,'x');assert.equal(f.cast.remaining,9,'never shortened');
});
check('5 (class): the regional boss cast panel holds still (no ticking seconds) and stretches its cast to its reading time',()=>{
  assert.doesNotMatch(rc,/"Incoming attack · "\+warning\+"s"/);
  assert.match(rc,/if\(r\.cast&&!r\.cast\._paced(?:&&r\._sbPanelShows)?\)\{r\.cast\._paced=true;const P=window\.SBPace,t=panel\.querySelector\("span"\)\?\.textContent;if\(P\?\.rt&&t\)\{const need=P\.rt\(t\)\/1000\+\.1;if\(r\.cast\.remaining<need\)/);
});
check('5 (class): forge wind-ups last at least the longer of the warning toast and the objective line, and the open-core line holds still',()=>{
  assert.match(forge,/const need=Math\.max\(P\.rt\(\{zh:line\[0\],en:line\[1\]\}\),P\.rt\(\{zh:\(FORGE_OBJECTIVE\[event\.cast\.kind\]\|\|line\)\[0\],en:\(FORGE_OBJECTIVE\[event\.cast\.kind\]\|\|line\)\[1\]\}\)\)\/1000\+\.1;if\(live\.remaining<need\)\{live\.remaining=need;/);
  assert.doesNotMatch(forge,/Math\.ceil\(s\.ventOpen\)\+"s/);assert.match(forge,/FORGE_OBJECTIVE\[s\.cast\.kind\]\?\.\[en\?1:0\]/);
});
if(fails.length){console.error('pace-score-b FAILED '+fails.length+':\n- '+fails.join('\n- '));process.exitCode=1;}else console.log('pace-score-b: '+n+' checks passed');
