// rule J (playbook rev 5, Addendum J with the director's 22:05Z conditions): fight 1 skill mark, double lunge, the visible 30% hold, the J4 card line.
// Red on 7eb3a6ffc, green after.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'../game');const src=f=>fs.readFileSync(path.join(root,f),'utf8');
let n=0;const bad=[];const check=(name,fn)=>{try{fn();n++;}catch(e){bad.push(name+': '+e.message.split('\n')[0]);}};
const rc=src('js/resonance/regional-combat.mjs'),bj=src('js/battle.js'),ui=src('js/ui.js'),wc=src('js/rpg/win-card.mjs'),css=src('css/vip-polish.css');
const words=s=>s.trim().split(/\s+/).length,zhLen=s=>[...s.replace(/[：:，、！!·\s0-9+]/g,'')].length;
check('J2: 4 lunges in fight 1; 3 dodges earn +1 Chime once per save; the mark is on the prep card and the HUD',()=>{
 assert.match(rc,/const J=Object\.freeze\(\{failsafe:45,lunges:4,mark:3,period:4\.5,second:\.6,/);
 assert.match(rc,/if\(guidedFirst\(b\)&&\(L\.count\|0\)>=J\.lunges\)return false;/);
 assert.match(rc,/if\(!b\._sbJMark&&\(L\.dodges\|0\)>=J\.mark\)\{b\._sbJMark=true;const paid=bonusChimes\("j:dodge3",1\);/);
 assert.match(ui,/j\.className='sub sb-j-prep';j\.textContent=en\?'Dodge 3: \+1 Chime':'闪开 3 次：\+1 铃音';/);
 assert.match(rc,/if\(guidedFirst\(b\)&&!b\.coach&&!b\.done\)jHud\(b,r\?\.lunge\);/);
 assert.ok(words('Dodge 3: +1 Chime')<=8&&zhLen('闪开 3 次：+1 铃音')<=8,'mark within 8 words');});
check('J3: the 3rd and 4th lunges dash twice, 0.6 s apart, named once by a short line; one lunge is dodged only if both dashes miss',()=>{
 assert.match(rc,/L\.double=guidedFirst\(b\)&&\(L\.count\|0\)>=2;/);
 assert.match(rc,/if\(L\.double&&!L\.second\)\{L\.second=true;me\.dodgeCd=0;\/\* starbell-9d \(H2\): Dodge is ready for the second dash \*\/L\.anyHit=hit;L\.phase="glow";L\.t=J\.second;/);assert.match(rc,/hit=hit\|\|!!L\.anyHit;/);
 assert.match(rc,/angry:\["它更凶了：连扑两次！","Angrier now: it lunges twice!"\]/);assert.ok(words('Angrier now: it lunges twice!')<=8);});
check('J1 + director condition 1 (H2): the guardian holds 30% until the 4th lunge; held hits show no number; the bar shows a lock with its line and the lock visibly lifts',()=>{
 assert.match(bj,/\(this\._guidedGuardian&&this\._firstSafe&&this\._sbJHold\)\?Math\.min\(e\.maxhp\*\.3,hpJ0\)/);assert.match(bj,/\(this\._firstSafe&&this\._sbJHold\)\?e\.maxhp\*\.3/);
 assert.equal((bj.match(/if\(!\(this\._sbJHold&&hpJ0-e\.hp<\.5\)\)this\.floater\(/g)||[]).length,2);
 assert.match(rc,/function jAfter\(b,L,me,n,hit\)\{b\._sbJHold=!b\._sbJFree&&n<J\.lunges;jLock\(b,b\._sbJHold\);/);
 assert.match(rc,/lock:\["🔒 还没完：躲过它的猛扑","🔒 Not yet: dodge its lunges"\]/);assert.match(rc,/k\.classList\.add\("sb-j-open"\)/);
 assert.match(css,/#sb-j-lock\.sb-j-open\{opacity:0;width:0\}/);
 assert.match(rc,/e\.staggerT=Math\.max\(e\.staggerT\|\|0,guidedFirst\(b\)\?3:LUNGE\.stagger\)/);});
check('J2/H2: no "hit it now" while the guardian is held; the lunge floats count the mark',()=>{
 assert.doesNotMatch(rc,/它晕住 3 秒，快打|它也累了，打倒它/);assert.match(rc,/\["躲开了！它晕住 3 秒 · 闪开 1\/3","Dodged! Stunned 3 s · dodged 1\/3"\]/);});
check('J4: the first result card names what gets harder next, and it is true in the first wild fight (a hit costs 15 Ultimate)',()=>{
 assert.match(wc,/hint:\["下一场：野猫会反击，被扑中会掉必杀","Next: wild cats hit back, and a hit costs Ultimate"\]/);
 assert.match(rc,/if\(b\._vipWild\)\{const u0=b\.ult\|\|0;if\(hit\)b\.ult=Math\.max\(0,u0-15\);/);});
check('cleanup: the mark and the lock leave with the bell at every fight end',()=>{
 assert.equal((rc.match(/document\.getElementById\("sb-j-mark"\)\?\.remove\(\);document\.getElementById\("sb-j-lock"\)\?\.remove\(\);/g)||[]).length,3);});
console.log('rule-j: '+n+' passed'+(bad.length?', '+bad.length+' failed:\n - '+bad.join('\n - '):''));if(bad.length)process.exit(1);
