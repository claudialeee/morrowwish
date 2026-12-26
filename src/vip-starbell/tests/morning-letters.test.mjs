// VIP Starbell morning letters (story build): delivery rules, text limits, and the story lines that quote a letter.
import assert from 'node:assert/strict';import fs from 'node:fs';
import * as M from '../game/js/resonance/morning-letters.mjs';
const read=rel=>fs.readFileSync(new URL(rel,import.meta.url),'utf8');
let n=0;const bad=[];const check=(name,fn)=>{try{fn();n++;}catch(e){bad.push(name+': '+String(e.message).split('\n')[0]);}};
const CH=['harbor:H-05','forest:R-04','forge:E-04','sky:S-05','library:M-05','starfall:F-05'];
const save=(done=[],extra={})=>({resonance:{openingMet:true,completed:['prologue:P-05',...done]},...extra});
const all=()=>[...Object.values(M.LETTERS).map(l=>l.pages),...Object.values(M.ECHO_LETTERS),...M.DAY_LETTERS];

check('every page holds at most 2 paragraphs, each bilingual, and no letter runs past 4 paragraphs',()=>{
 for(const pages of all()){let k=0;for(const pg of pages){assert.ok(pg.length>=1&&pg.length<=2,'page of '+pg.length);for(const p of pg){k++;assert.ok(p.length===2&&/[\u4e00-\u9fff]/.test(p[0])&&p[1]&&!/[\u4e00-\u9fff]/.test(p[1]),String(p));}}assert.ok(k<=4,'letter of '+k);}});
check('L0-L4 end on "another tomorrow"; L5 and L6 do not (they are the turns)',()=>{
 for(const id of ['L0','L1','L2','L3','L4']){const L=M.LETTERS[id],last=L.pages.at(-1).at(-1);assert.match(last[0],/明天，还有一封/,id);}
 for(const id of ['L5','L6']){const last=M.LETTERS[id].pages.at(-1).at(-1);assert.doesNotMatch(last[0],/明天/,id);}});
check('a new save gets no rack letter before L0 is read in the opening',()=>{const S={resonance:{openingMet:false,completed:[]}};assert.equal(M.due(S,'2026-12-26'),null);assert.equal(M.letterState(S).got.includes('L0'),false);});
check('an old save that met Luna starts at L1, the morning after chapter 1 ends',()=>{const S=save(['harbor:H-05']);M.stamp(S,'2026-12-25');assert.equal(M.due(S,'2026-12-25'),null,'same day');assert.deepEqual(M.due(S,'2026-12-26'),{id:'L1',late:false});});
check('one letter a day, in order; a binge does not unlock two in one morning',()=>{const S=save(CH.slice(0,3));M.stamp(S,'2026-12-25');
 let d=M.due(S,'2026-12-26');assert.equal(d.id,'L1');assert.equal(d.late,true,'ch2 already done: late');M.markOpened(S,M.compose(S,d),'2026-12-26');
 assert.equal(M.due(S,'2026-12-26'),null,'second the same day');d=M.due(S,'2026-12-27');assert.equal(d.id,'L2');M.markOpened(S,M.compose(S,d),'2026-12-27');
 d=M.due(S,'2026-12-28');assert.equal(d.id,'L3');assert.equal(d.late,false,'ch4 not done');});
check('a letter never gates: the next chapter is not required, and the chapter itself must be done',()=>{const S=save([]);M.stamp(S,'2026-12-25');assert.equal(M.due(S,'2026-12-27'),null);});
check('after the ending: late letters first (with the late line), then L7, then Luna every day',()=>{const S=save([...CH,'finale:B-04','epilogue:E-03']);M.letterState(S).got.push('L6');M.stamp(S,'2026-12-25');
 let day=26;const next=()=>{const t='2026-12-'+(day++);const d=M.due(S,t);const c=M.compose(S,d,['tide-promise']);M.markOpened(S,c,t);return c;};
 for(const id of ['L1','L2','L3','L4','L5']){const c=next();assert.equal(c.id,id);assert.deepEqual(c.intro,M.LATE,id+' late line');}
 const l7=next();assert.equal(l7.id,'L7');assert.ok(l7.luna&&l7.sign);
 const d1=next();assert.equal(d1.id,'D');assert.equal(d1.echo,'first-bell','first Echo not heard');
 const d2=next();assert.equal(d2.echo,'root-nap','a heard Echo is skipped');});
check('scorer B: a late letter names Finn only after S-03 (where he is met as the courier) or the ending',()=>{const FINN=/远帆|Finn/;
 const S=save(CH.slice(0,2));M.stamp(S,'2026-12-25');const d=M.due(S,'2026-12-26');assert.equal(d.late,true,'ch2 done: L1 is late');
 const c=M.compose(S,d);assert.ok(c.intro,'late line shown');assert.doesNotMatch(c.intro.join(' '),FINN,'no Finn before S-03');assert.match(c.intro[0],/晚到/);assert.match(c.intro[1],/late/);
 const T=save([...CH.slice(0,3),'sky:S-01','sky:S-02','sky:S-03']);M.stamp(T,'2026-12-25');assert.deepEqual(M.compose(T,M.due(T,'2026-12-26')).intro,M.LATE,'after S-03: Finn');
 const U=save([...CH.slice(0,3),'sky:S-01','sky:S-02']);M.stamp(U,'2026-12-25');assert.doesNotMatch(M.compose(U,M.due(U,'2026-12-26')).intro.join(' '),FINN,'S-02 is not enough');
 for(const id of ['L0','L1','L2','L3','L4','L5','L6']){const L=M.LETTERS[id];for(const p of [L.intro,L.seal,...L.pages.flat()].filter(Boolean))assert.doesNotMatch(p.join(' '),FINN,id+' names Finn');}
 assert.ok(!FINN.test(M.letterOf('L1',true).intro.join(' ')),'a bare late letterOf stays neutral');});
check('the title line: today when due, tomorrow when a letter is coming, none when nothing is coming',()=>{const S=save(['harbor:H-05']);M.stamp(S,'2026-12-25');
 assert.deepEqual(M.titleLine(M.titleRecord(S),'2026-12-25'),M.UI.titleTomorrow);assert.deepEqual(M.titleLine(M.titleRecord(S),'2026-12-26'),M.UI.titleToday);
 M.markOpened(S,M.compose(S,M.due(S,'2026-12-26')),'2026-12-26');assert.equal(M.titleLine(M.titleRecord(S),'2026-12-27'),null,'ch2 not done: no promise');});
check('the save field survives junk',()=>{for(const v of [null,[],'x',{got:'x',stamp:3}]){const S=save([],{vipLetters:v});const st=M.letterState(S);assert.ok(Array.isArray(st.got)&&typeof st.stamp==='object');}});
check('letter art uses the four new slots only, all declared in vip-art-slots.mjs',()=>{const src=read('../game/js/resonance/vip-art-slots.mjs');for(const id of ['morning-letter','luna-letter','courier-bundle','starfall-empty-camp'])assert.match(src,new RegExp('"'+id+'":"assets/vip-art/'+id+'\\.webp"'),id);});
check('no letter page turns on a timer',()=>{const src=read('../game/js/resonance/morning-letters.mjs');assert.doesNotMatch(src.split('// ---- view ----')[1]||'',/setTimeout\([^)]*(advance|turn|next)/);});
if(bad.length){console.error(bad.join('\n'));process.exitCode=1;}else console.log('morning-letters: '+n+' checks passed');
