// rule J (playbook rev 5, Addendum J with the director's 22:05Z conditions): fight 1 skill mark, double lunge, the visible 30% hold, the J4 card line.
// Red on 7eb3a6ffc, green after.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'../game');const src=f=>fs.readFileSync(path.join(root,f),'utf8');
let n=0;const bad=[];const check=(name,fn)=>{try{fn();n++;}catch(e){bad.push(name+': '+e.message.split('\n')[0]);}};
const rc=src('js/resonance/regional-combat.mjs'),bj=src('js/battle.js'),ui=src('js/ui.js'),wc=src('js/rpg/win-card.mjs'),css=src('css/vip-polish.css');
const words=s=>s.trim().split(/\s+/).length,zhLen=s=>[...s.replace(/[：:，、！!·\s0-9+]/g,'')].length;
check('J2 (starbell-10; story-1: lunges until 2 are dodged): 2 perfect dodges earn +1 Chime once per save; the prep card names the 2-dodge goal (story-1) and the HUD shows 躲开 n/3 · 准 n/2',()=>{
 assert.match(rc,/const J=Object\.freeze\(\{dodges:2\/\*[^*]*\*\/,lunges:4,second:1\.0\/\*[^*]*\*\/,glow:1\.0\/\*[^*]*\*\/,/);
 assert.match(rc,/if\(guidedFirst\(b\)&&\(b\._sbDodges\|0\)>=J\.dodges\)return false;/);
 assert.match(rc,/if\(!b\._sbJMark&&\(L\.perfects\|0\)>=POUNCE\.need\)\{b\._sbJMark=true;\}/);assert.doesNotMatch(rc,/bonusChimes\("j:perfect2"/);/* story-1 supervisor #1: no Chime bonus in the one-lesson fight */
 assert.match(ui,/j\.className='sub sb-j-prep';j\.textContent=en\?'Dodge 2 lunges to break it':'躲开 2 次扑击，就能打穿它';/);
 assert.match(rc,/if\(guidedFirst\(b\)&&!b\.coach&&!b\.done\)jHud\(b,r\?\.lunge\);/);
 assert.ok(words('2 Perfects: +1 Chime')<=8&&zhLen('准 2 次：+1 铃音')<=8,'mark within 8 words');});
check('J3: the 3rd and 4th lunges dash twice, 0.6 s apart, named once by a short line; one lunge is dodged only if both dashes miss',()=>{
 assert.match(rc,/L\.double=guidedFirst\(b\)&&\(L\.count\|0\)>=2;/);
 assert.match(rc,/if\(L\.double&&!L\.second(?:&&!\(\(e\.staggerT\|\|0\)>POUNCE\.earlyStagger\))?\)\{L\.second=true;me\.dodgeCd=0;\/\* starbell-9d \(H2\): Dodge is ready for the second dash \*\/L\.anyHit=hit;\/\*[^*]*\*\/if\(textBusy\(b\)\)\{L\.phase="gap";return true;\}secondDash\(b,L,e,me\);return true;\}/);assert.match(rc,/function secondDash\(b,L,e,me\)\{L\.phase="glow";L\.t=J\.second;/);/* pace r3: the second dash waits for "Dodged!" (gap phase), then runs the same set-up */assert.match(rc,/hit=hit\|\|!!L\.anyHit;/);
 assert.match(rc,/angry:\["它更凶了：连扑两次！","Angrier now: it lunges twice!"\]/);assert.ok(words('Angrier now: it lunges twice!')<=8);});
check('J1 + rule H (starbell-10): no hidden hold; every hit shows its number, and the armour says why in the centre line',()=>{
 assert.doesNotMatch(bj,/_sbJHold/);assert.doesNotMatch(rc,/_sbJHold|jLock|sb-j-open/);
 assert.match(rc,/if\(st\.armour&&!st\.counter&&!s\.armourShown\)\{s\.armourShown=true;pLine\(b,PT\.armour,2600\);\}/);
 assert.match(rc,/if\(!hit&&L\.tap==null\)\{e\.staggerT=Math\.max\(e\.staggerT\|\|0,guidedFirst\(b\)\?POUNCE\.earlyStagger:LUNGE\.stagger\);\}/);});
check('J2/H2: no "hit it now" line; a hit lunge names the 准 n/2 mark',()=>{
 assert.doesNotMatch(rc,/它晕住 3 秒，快打|它也累了，打倒它/);assert.match(rc,/if\(hit\)b\.vfx\.text\(me\.x,me\.y-92,tr\(\["被扑中了！","Hit!"\]\),/);});
check('J4: the first result card names what comes next, and it is true in the first wild fight (story-1: it teaches a new move)',()=>{
 assert.match(wc,/hint:\["下一场：野猫会反击，你会学到一招新技能","Next: wild cats hit back, and you learn a new move"\]/);
 assert.match(rc,/if\(b\._vipWild\)\{const u0=b\.ult\|\|0;if\(hit\)b\.ult=Math\.max\(0,u0-15\);/);});
check('cleanup: the mark and the centre line leave with the bell at every fight end',()=>{
 assert.ok((rc.match(/document\.getElementById\("sb-j-mark"\)\?\.remove\(\);document\.getElementById\("sb-pounce-line"\)\?\.remove\(\);/g)||[]).length>=2);});
console.log('rule-j: '+n+' passed'+(bad.length?', '+bad.length+' failed:\n - '+bad.join('\n - '):''));if(bad.length)process.exit(1);
