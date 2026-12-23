// Elsewhere VIP, the Maldives life (the floating island): plays every level as logic, no browser.
// Bars: level 1 cannot be lost and each level adds one new thing; every route ends; at most 2 instruction texts per
// screen, each at most 20 Chinese characters or 12 English words; one story sentence per tap; zh and en; the game opens
// in the homepage language (Chinese by default). Also the director's three build fixes on the signed outline.
import fs from 'node:fs';
import vm from 'node:vm';
const dir='src/vip-games/elsewhere/';
const fail=m=>{throw Error('Elsewhere VIP maldives life: '+m)};
const quiet=process.argv.includes('--quiet')||!import.meta.url.endsWith(process.argv[1]?.split('/').pop()||'');
const log=m=>{if(!quiet)console.log(m)};
const ctx={console,setTimeout,clearTimeout,requestAnimationFrame:f=>f(),document:{addEventListener(){}},window:null};
ctx.window=ctx;vm.createContext(ctx);
for(const f of ['life-moon.js','life-maldives.js','life-engine.js'])vm.runInContext(fs.readFileSync(dir+f,'utf8'),ctx,{filename:f});
const E=ctx.ElsewhereLife,LIFE=ctx.ELSEWHERE_LIVES.maldives,core=E._;
if(!E||!LIFE)fail('engine or story missing');
if(LIFE.perTap!==1)fail('one story sentence per tap needs perTap:1');
const zhRe=/[\u4e00-\u9fff]/;
// Bilingual: every [zh,en] pair has Chinese first and a non-empty English second.
let pairs=0;
(function walk(v,path){
  if(Array.isArray(v)&&v.length===2&&typeof v[0]==='string'&&typeof v[1]==='string'&&zhRe.test(v[0])){
    pairs++;if(!v[1].trim()||zhRe.test(v[1]))fail('bad en string at '+path);return}
  if(Array.isArray(v))v.forEach((x,i)=>walk(x,path+'.'+i));
  else if(v&&typeof v==='object')for(const k of Object.keys(v))walk(v[k],path+'.'+k);
})(LIFE,'maldives');
const resolve=(v,s)=>typeof v==='function'?v(s):v;
const size=t=>zhRe.test(t)?t.replace(/\s/g,'').length:t.split(/\s+/).filter(Boolean).length;
// Instruction texts: a coach line, the looks counter, the clue-sheet heading, a skip link. At most 2, each short.
const instrOk=(t,where)=>{if(!t)return;const z=zhRe.test(t),n=size(t);if(n>(z?20:12))fail('instruction text too long at '+where+' ('+n+'): '+t)};
let LANG='zh';
const sentences=t=>zhRe.test(t)?(t.replace(/「[^」]*」/g,'Q').match(/[。！？]/g)||[]).length:(t.replace(/“[^”]*”/g,'Q').replace(/\b(Mr|Mrs|Ms|Dr|St)\./g,'$1').match(/[.!?](\s|$)/g)||[]).length;
let groups=0;const shown=new Set();
let deep=true;// screens are checked in full on the first runs and every scripted run
function checkScreen(){
  if(!deep)return;
  const s=core.s,sc=LIFE.scenes[s.at];
  for(const L of ['zh','en']){LANG=L;
    for(const g of core.beats()){groups++;
      // A short line stays a [zh,en] pair; a split one is a string. Read both in the current language.
      const story=g.filter(l=>l[0]!=='clue'&&l[0]!=='pick'&&l[0]!=='fx').map(l=>[l[0],Array.isArray(l[1])?l[1][L==='zh'?0:1]:l[1]]).filter(l=>typeof l[1]==='string'&&l[1]);
      if(story.length>1)fail('more than one story line on one tap in '+s.at+': '+JSON.stringify(story));
      for(const [,t] of story){if(size(t)>(zhRe.test(t)?24:14))fail('line over the per-tap cap in '+s.at+': '+t);
        if(sentences(t)>1)fail('more than one sentence on one tap in '+s.at+': '+t)}}
    // Instruction texts on this screen.
    const ins=[];const coach=resolve(sc.coach,s);if(coach&&!s.runs)ins.push(coach[L==='zh'?0:1]);
    if(sc.kind==='search'){const ui=LIFE.ui.looks;ins.push(ui[L==='zh'?0:1].replace('%n','3'))}
    if((s.res||[]).filter(l=>l[0]==='fx').length>1)fail('one fx line per result in '+s.at);
    if(sc.choices&&!s.res&&core.choicesOf().some(x=>x.c.card))ins.push(L==='zh'?'出示哪条线索？':'Which clue do you show?');
    if(sc.skip&&sc.skip.if(s))ins.push(L==='zh'?'跳过开场（这段你看过了）':"Skip the opening (you've seen it)");
    if(ins.length>2)fail('more than 2 instruction texts on '+s.at+': '+ins.join(' | '));
    ins.forEach(t=>instrOk(t,s.at))}
  LANG='zh';
  for(const l of (resolve(sc.lines,s)||[]).concat(s.res||[],sc.kind==='jump'?resolve(sc.jumpedLines,s)||[]:[])){const ok=Array.isArray(l)&&l.length===2&&(l[0]===null||['clue','pick','fx'].includes(l[0])||LIFE.people[l[0]])&&(l[0]==='clue'?!!LIFE.clues[l[1]]:Array.isArray(l[1])&&l[1][0]&&l[1][1]);
    if(!ok)fail('bad line in '+s.at+': '+JSON.stringify(l));
    if(Array.isArray(l[1]))shown.add(l[1][0]);
    // Authored story lines fit one tap whole (the engine would otherwise split a sentence across two taps).
    if(!['clue','pick'].includes(l[0]))for(const x of l[1])if(size(x)>(zhRe.test(x)?24:14))fail('authored line over the cap in '+s.at+': '+x)}
}
// A player: script entries are place ids, look indexes, 'leave', choice ev ids; otherwise random.
function play(rand,script=[],runs=0){
  core.use('maldives',{v:1,found:[],secret:false,runs,run:null},{track:()=>{},lang:()=>LANG});
  const trail=[];
  for(let step=0;step<300;step++){
    const s=core.s,sc=core.scene();checkScreen();trail.push(s.at);
    if(sc.act===1&&sc.choices)fail('level 1 must have no choices (it cannot be lost): '+s.at);
    if(sc.kind==='end')return {s,trail};
    if(sc.kind==='jump'){if(!(s.at===LIFE.start?s.jumped:s.f['tap_'+s.at]))core.jump();else core.next();continue}
    if(sc.kind==='hub'){const left=resolve(sc.spots,s).filter(p=>!s.visited.includes(p));
      if(s.visited.length>=sc.max){core.next();continue}
      const f=script.length&&left.includes(script[0])?script.shift():null;core.visit(f??left[Math.floor(rand()*left.length)]);continue}
    if(sc.kind==='search'){const open=sc.spots.map((p,i)=>i).filter(i=>!s.looked.includes(i)&&core.lookLeft()>0);
      if(script[0]==='leave'){script.shift();core.next();continue}
      if(typeof script[0]==='number'){const i=script.shift();if(!open.includes(i))fail('scripted look not open: '+s.at+' '+i);core.look(i);continue}
      if(!open.length||rand()<.15){core.next();continue}
      core.look(open[Math.floor(rand()*open.length)]);continue}
    if(sc.choices&&!s.res){const list=core.choicesOf();if(!list.length)fail('no choice offered at '+s.at);
      if(typeof script[0]==='string'&&list.some(x=>x.c.ev===script[0])){const w=script.shift();core.pick(list.find(x=>x.c.ev===w).i);continue}
      core.pick(list[Math.floor(rand()*list.length)].i);continue}
    core.next();
  }
  fail('run did not end: '+trail.slice(-12).join(' > '));
}
let seed=11;const rand=()=>((seed=(seed*1103515245+12345)%2147483648)/2147483648);
const ends={},scenes=new Set();let secret=0;
for(let n=0;n<20000;n++){deep=n<3000;const {s,trail}=play(rand,[],n%5===0?1:0);ends[s.ending]=(ends[s.ending]||0)+1;if(s.secret)secret++;trail.forEach(x=>scenes.add(x));
  // Level 1 cannot be lost: every run passes plane > letter > slow > cut (or skips to cut on a replay) and nobody leaves early.
  const i=trail.indexOf('cut');if(i<0)fail('a run never reached level 2');
  if(trail.slice(0,i).some(x=>LIFE.scenes[x].act!==1))fail('level 1 left early');
  if(!s.clues.includes('sprout'))fail('both 10:00 choices must give the buds on the rope');
  if(s.f.cut&&s.ending==='home')fail('five stars only if no rope was cut');
  if(!s.f.cut&&s.ending==='empty')fail('the empty island needs a cut rope');}
deep=true;
for(const e of LIFE.endings)if(!ends[e.id])fail('ending never reached: '+e.id);
if(!secret)fail('the secret ending was never reached');
for(const id of Object.keys(LIFE.scenes))if(!scenes.has(id))fail('scene never reached: '+id);
// Level 3 cannot be lost: whichever two places, every showdown round has a clue that breaks it, without spending a look.
for(const cut of [true,false])for(const a of ['chart','engine','suite'])for(const b of ['chart','engine','suite']){if(a===b)continue;
  const {s,trail}=play(()=>0.99,[cut?'cut':'keep',a,'leave',b,'leave','steer']);
  const need=cut?[1,2]:[1,2,3];
  for(const r of need)if(!LIFE.right[r].some(c=>s.clues.includes(c)))fail('round '+r+' has no clue via '+a+'+'+b+(cut?' (cut)':''));
  if(cut&&trail.includes('duel3'))fail('round 3 only when every rope was kept');}
// Scripted routes prove the causal chain.
const right=(n,s)=>LIFE.right[n].find(c=>s.clues.includes(c));
function showdown(first,places,picks,runs=0){// picks: per round, 'R' = a right clue first, 'W' = one wrong then right, 'L' = all wrong.
  core.use('maldives',{v:1,found:[],secret:false,runs,run:null},{track:()=>{},lang:()=>LANG});
  for(let step=0;step<300;step++){const s=core.s,sc=core.scene();checkScreen();
    if(sc.kind==='end')return s;
    if(sc.kind==='jump'){if(!(s.at===LIFE.start?s.jumped:s.f['tap_'+s.at]))core.jump();else core.next();continue}
    if(sc.kind==='hub'){if(s.visited.length>=sc.max)core.next();else core.visit(places[s.visited.length]);continue}
    if(sc.kind==='search'){const want=(picks.looks?.[s.at]||[]).filter(i=>!s.looked.includes(i)&&core.lookLeft()>0);if(want.length){core.look(want[0]);continue}core.next();continue}
    if(sc.choices&&!s.res){const list=core.choicesOf();
      if(s.at==='cut'){core.pick(list.find(x=>x.c.ev===first).i);continue}
      if(s.at==='gap'){const w=(picks.secret&&list.find(x=>x.c.ev==='photo'))||list.find(x=>x.c.ev==='steer');core.pick(w.i);continue}
      const n=+s.at.slice(-1),mode=picks[n-1];const r=right(n,s);
      const wrongs=list.filter(x=>!LIFE.right[n].includes(x.c.ev));
      if(mode==='L'||mode==='W'&&!s.f['try'+n]){core.pick((wrongs[0]||list.find(x=>x.c.ev!==r)||list[0]).i);continue}
      core.pick(list.find(x=>x.c.ev===r).i);continue}
    core.next()}
  fail('scripted run did not end')}
const v=(id,s,want)=>{if(s.ending!==want)fail(id+': expected '+want+', got '+s.ending)};
let s=showdown('keep',['chart','suite'],['R','R','R']);v('keep, all right',s,'home');
if(s.secret)fail('the secret needs the close look at the photo');
s=showdown('keep',['engine','suite'],Object.assign(['R','R','R'],{secret:true,looks:{suite:[4]}}));v('secret run',s,'home');if(!s.secret)fail('asking Hassan about the boy at the gap must give the secret');
// The secret is earned: the photo alone (no close look) does not offer it.
s=showdown('keep',['engine','suite'],Object.assign(['R','R','R'],{secret:true}));if(s.secret)fail('the secret needs the close look at the photo');
// The cut rope buys a fourth look in the first place, and the cut route has no third round (Vic says why).
core.use('maldives',null,{track:()=>{},lang:()=>LANG});core.jump();core.next();core.next();core.next();
if(core.s.at!=='cut')fail('expected 10:00 after the opening, at '+core.s.at);core.pick(0);core.next();core.visit('suite');if(core.lookLeft()!==4)fail('cutting one rope must give four looks in the first place');
s=showdown('keep',['chart','engine'],['R','W','R']);v('keep, one wrong',s,'sunset');if(core.s.at!=='end')fail('run must end');
s=showdown('cut',['chart','engine'],['R','R']);v('cut, all right',s,'sunset');
s=showdown('cut',['chart','engine'],['L','L']);v('cut, trust lost',s,'empty');
s=showdown('keep',['chart','engine'],['R','L','L']);v('keep, trust lost',s,'moonlit');
s=showdown('keep',['chart','suite'],['L']);v('keep, lost at round 1',s,'moonlit');
// A replay may skip the opening; the letter's clue still goes into the notebook.
core.use('maldives',{v:1,found:['home'],secret:false,runs:1,run:null},{track:()=>{},lang:()=>LANG});core.skip();
if(core.s.at!=='cut'||!core.s.clues.includes('l1'))fail('replay skip must land at 10:00 with the letter clue');
// Director's build fixes (OUTLINE-VERDICTS.md, Maldives row).
const src=fs.readFileSync(dir+'life-maldives.js','utf8');
const opening=['plane','letter','slow'].flatMap(id=>[...(resolve(LIFE.scenes[id].lines,{f:{}})||[]),...(LIFE.scenes[id].jumpedLines||[])]).map(l=>l[1][0]).join('');
if(!/褪了色/.test(opening))fail('fix 1: plant a bleaching hint on the main path before the reveal');
for(const c of LIFE.scenes.cut.choices){const r=JSON.stringify(c.res);if(!r.includes('艾莎记住了')||!r.includes('Aisha will remember'))fail('fix 2: each 10:00 result names Aisha')}
if(/维克记住了/.test(src))fail('fix 2: the 10:00 card must not name Vic');
const goal=LIFE.scenes.cut.coach;if(!/每根绳子/.test(goal[0])||!/every rope/i.test(goal[1])||!/日落前/.test(goal[0]))fail('fix 3: the goal reads "by sunset, with every rope"');
// The surprise is planted earlier than its reveal: buds at 10:00, the scratched gloves at 09:20, the letter's line.
if(!/别剪岛底的绳子/.test(opening)||!/划痕/.test(opening))fail('the surprise must be planted in the opening');
// Free-story text is not reused; existing art untouched; the cover is the card art.
const free=fs.readFileSync(dir+'dream-lives.js','utf8')+fs.readFileSync(dir+'casefiles-a.js','utf8')+fs.readFileSync(dir+'casefiles-b.js','utf8');
for(const t of shown)if(t.length>8&&free.includes(t))fail('free-story text reused: '+t);
if(!fs.existsSync(dir+'life/maldives-cover.svg'))fail('the scenes use the cover art file');
// Routing: loaded before the engine, and the language follows the homepage key with Chinese by default.
const page=fs.readFileSync(dir+'index.html','utf8'),dreams=fs.readFileSync(dir+'dreams.js','utf8');
const iL=page.indexOf('/elsewhere/life-maldives.js'),iE=page.indexOf('/elsewhere/life-engine.js');
if(iL<0||iE<0||iL>iE)fail('index.html must load life-maldives.js before life-engine.js');
if(!/localStorage\.getItem\("morrowwish\.language"\)/.test(dreams)||/navigator\.language/.test(dreams)||!/return "zh"\}\)\(\);/.test(dreams))fail('bar C: homepage language key, Chinese by default');
// Bar A, one new thing per level: level 1 only taps (jump); level 2 adds one remembered choice; level 3 adds the timed
// two-of-three search; level 4 adds showing a clue against a claim (with trust). Nothing of a later kind appears earlier.
const kinds={1:new Set(),2:new Set(),3:new Set(),4:new Set()};
for(const [id,sc] of Object.entries(LIFE.scenes)){const k=sc.kind==='hub'||sc.kind==='search'?'search':sc.claim?'show':sc.choices?'choice':sc.kind==='jump'?'tap':'story';kinds[sc.act].add(k)}
const order=['tap','choice','search','show'];
for(let a=1;a<=4;a++){const nw=[...kinds[a]].filter(k=>k!=='story'&&!Array.from({length:a-1},(_,i)=>[...kinds[i+1]]).flat().includes(k));
  if(nw.length!==1||nw[0]!==order[a-1])fail('level '+a+' must add exactly one new thing ('+order[a-1]+'), got '+JSON.stringify([...kinds[a]]))}
// Regression guards from review round 2.
// Timers would be a further new thing in some level; this life has none.
for(const [id,sc] of Object.entries(LIFE.scenes))if(sc.timer)fail('no timers in this life (Bar A counts kinds without them): '+id);
// Clue sheet texts and name cards are one sentence each, in both languages.
const one=(v,where)=>{for(const x of v)if(sentences(x)>1)fail('more than one sentence in '+where+': '+x)};
for(const [id,c] of Object.entries(LIFE.clues)){one(c.d,'clue '+id);if(c.say)one(c.say,'clue say '+id)}
for(const [id,c] of Object.entries(LIFE.cards))one(c.d,'name card '+id);
// The 10:00 results open with the buds; the duels have no coach.
for(const c of LIFE.scenes.cut.choices){const r=resolve(c.res,{f:{}});if(!/芽|五颜六色/.test(r[0][1][0])||!/bud|colourful/i.test(r[0][1][1]))fail('the buds come first in each 10:00 result')}
for(const n of [1,2,3])if(LIFE.scenes['duel'+n].coach)fail('the duels have no coach: duel'+n);
// Free-story text: every authored zh string in the source, not only the lines a walk showed (look results, spot labels, cards).
for(const m of src.matchAll(/L\("([^"]+)","/g))if(m[1].length>8&&free.includes(m[1]))fail('free-story text reused: '+m[1]);
// Render pass: the real engine HTML for every tap of scripted runs (keep/cut, right/wrong), both languages, first run.
// Counts instruction texts (coach, counters/sheet headings, timer cue, skip link) and story lines per screen.
function renderWalk(first,places,wrong,LG){
  const root={innerHTML:'',querySelector:()=>null,querySelectorAll:()=>[],contains:()=>true};const store={};
  const c2={console,setTimeout:()=>0,clearTimeout(){},requestAnimationFrame:()=>0,Date,localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)}},
    document:{addEventListener(){},querySelector:()=>null,hidden:false},getComputedStyle:()=>({}),window:null};c2.window=c2;vm.createContext(c2);
  for(const f of ['life-maldives.js','life-engine.js'])vm.runInContext(fs.readFileSync(dir+f,'utf8'),c2,{filename:f});
  const E2=c2.ElsewhereLife,k2=E2._,R2=c2.ELSEWHERE_LIVES.maldives.right;let screens=0;
  E2.open('maldives',root,{lang:()=>LG,track(){}});
  const look=()=>{const n=k2.beats().length;for(let b=0;b<n;b++){k2.s.beat=b;E2.render();screens++;const h=root.innerHTML.replace(/<details[\s\S]*?<\/details>/g,'');
    const ins=[...h.matchAll(/<p class="(lf-coach|lf-meta|lf-cue)"[^>]*>([^<]*)<\/p>/g)].map(m=>m[2]).concat(h.includes('data-lf="skip"')?['skip']:[]);
    if(ins.length>2)fail('render: more than 2 instruction texts at '+k2.s.at+' ('+LG+'): '+ins.join(' | '));
    for(const x of ins)if(x!=='skip'&&size(x)>(zhRe.test(x)?20:12))fail('render: instruction text too long at '+k2.s.at+': '+x);
    const lines=[...h.matchAll(/<p class="lf-line(?: is-narr| has-face)?">/g)].length;if(lines>1)fail('render: '+lines+' story lines on one tap at '+k2.s.at)}};
  for(let i=0;i<300;i++){const s=k2.s,sc=k2.scene();if(sc.kind==='end'){E2.render();if(!/lf-end/.test(root.innerHTML))fail('render: no end screen');return screens}
    look();
    if(sc.kind==='jump'){if(!s.jumped)k2.jump();else k2.next();continue}
    if(sc.kind==='hub'){if(s.visited.length>=sc.max)k2.next();else k2.visit(places[s.visited.length]);continue}
    if(sc.kind==='search'){if(k2.lookLeft()>0&&!s.looked.length){k2.look(0);continue}k2.next();continue}
    if(sc.choices&&!s.res){const l=k2.choicesOf();let c=l[0];const n=+s.at.slice(-1);
      if(s.at==='cut')c=l.find(x=>x.c.ev===first);else if(sc.claim)c=(wrong&&!s.f['try'+n]&&l.find(x=>!R2[n].includes(x.c.ev)))||l.find(x=>R2[n].includes(x.c.ev))||l[0];
      k2.pick(c.i);continue}
    k2.next()}
  fail('render walk did not end')}
let rendered=0;for(const LG of ['zh','en'])for(const [f,p,w] of [['keep',['chart','suite'],false],['keep',['engine','suite'],true],['cut',['suite','engine'],true],['cut',['chart','engine'],false]])rendered+=renderWalk(f,p,w,LG);
// The Moon keeps its old pacing (perTap unset): three lines a tap.
if(ctx.ELSEWHERE_LIVES.moon.perTap)fail('the Moon must keep its pacing');
log('maldives life: '+pairs+' zh/en pairs, '+groups+' tap screens checked, '+rendered+' rendered screens, endings '+JSON.stringify(ends)+', secret '+secret+' / 20000, scenes '+scenes.size+'/'+Object.keys(LIFE.scenes).length);
log('maldives life: level 1 has no choices and every run passes it; every route ended; all checks passed');
