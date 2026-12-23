// Elsewhere VIP, the Tokyo life (OUTLINE-tokyo.md v2, signed 07:11Z with 3 build fixes): plays every level as logic, no browser.
// A: level 1 cannot be lost, each level adds one new thing, every route ends, the loss needs a nod plus credibility 0.
// B: one sentence per tap; at most 1 instruction text in the engine's html (the browser's "more options" cue is the 2nd),
//    each at most 20 Chinese characters or 12 English words.
// C: the game opens in the homepage's language (shared key, Chinese when nothing is saved).
import fs from 'node:fs';
import vm from 'node:vm';
const dir=process.env.EW_DIR||'src/vip-games/elsewhere/';
const fail=m=>{throw Error('Elsewhere VIP tokyo: '+m)};
const ctx={console,setTimeout,clearTimeout,requestAnimationFrame:f=>f(),document:{addEventListener(){}},window:null};
ctx.window=ctx;vm.createContext(ctx);
for(const f of ['life-moon.js','life-tokyo.js','life-engine.js'])vm.runInContext(fs.readFileSync(dir+f,'utf8'),ctx,{filename:f});
const LIFE=ctx.ELSEWHERE_LIVES.tokyo,core=ctx.ElsewhereLife?._;
if(!LIFE||!core)fail('engine or story missing');
if(!ctx.ELSEWHERE_LIVES.moon)fail('the moon life must still load beside tokyo');
const val=(v,st)=>typeof v==='function'?v(st):v;
// Bilingual: every [zh,en] pair has Chinese first and a non-empty English second with no Chinese in it.
let pairs=0;
(function walk(v,path){
 if(Array.isArray(v)&&v.length===2&&typeof v[0]==='string'&&typeof v[1]==='string'&&/[\u4e00-\u9fff]/.test(v[0])){pairs++;if(!v[1].trim()||/[\u4e00-\u9fff]/.test(v[1]))fail('bad en string at '+path);return}
 if(Array.isArray(v))v.forEach((x,i)=>walk(x,path+'.'+i));else if(v&&typeof v==='object')for(const k of Object.keys(v))walk(v[k],path+'.'+k);
})(LIFE,'tokyo');
// Every string a route shows, including those built by functions: Chinese first, English second, both non-empty.
const pair=(v,where)=>{if(!Array.isArray(v)||v.length!==2||typeof v[0]!=='string'||typeof v[1]!=='string'||!v[0].trim()||!v[1].trim()||!/[\u4e00-\u9fff]/.test(v[0])||/[\u4e00-\u9fff]/.test(v[1]))fail('bad bilingual string at '+where+': '+JSON.stringify(v))};
const ART=id=>'<svg><defs><linearGradient id="sky-'+id+'"/><filter id="glow"/></defs><rect fill="url(#sky-'+id+')" filter="url(#glow)"/></svg>';
const artOk=h=>{const a=(h.match(/<div class="lf-art[^>]*>([\s\S]*?)<\/svg>/)||[])[1];if(!a)return false;const ids=[...a.matchAll(/id="([^"]+)"/g)].map(m=>m[1]),refs=[...a.matchAll(/url\(#([^)]+)\)/g)].map(m=>m[1]);
 return ids.length&&ids.every(i=>i.startsWith('lf-cover-'))&&refs.every(r=>ids.includes(r))};
const INSTR=/<(?:p|div)[^>]*class="(lf-coach|lf-cue|lf-meter|lf-meta|lf-more)"[^>]*>([\s\S]*?)<\/(?:p|div)>/g;
const text=h=>h.replace(/<[^>]+>/g,'').replace(/&[a-z#0-9]+;/g,'x').trim();
const sentences=(t,zh)=>{const m=t.replace(/\b(Mr|Mrs|Ms|Dr|St)\./g,'$1').replace(/\b([ap])\.m\./g,'$1m').replace(zh?/「[^」]*」/g:/“[^”]*”/g,q=>/[。！？.!?][」”]$/.test(q)?'Q'+(zh?'。':'. '):'Q');return (m.match(zh?/[。！？]+/g:/[.!?]+(?=\s|$)/g)||[]).length};
const size=(t,zh)=>zh?t.replace(/\s/g,'').length:t.split(/\s+/).filter(Boolean).length;
// Which level a scene belongs to (outline section 4).
const LEVEL={wake:1,break:1,offer:2,desk:2,plan:3,merch:3,riko:3,dress:3,duel1:4,duel2:4,duel3:4,caught:4,show:4,lip:4,over:4,encore:4};
const firstSeen={};// level -> kinds of interaction seen
let seed=7;const rnd=n=>{seed=(seed*1103515245+12345)%2147483648;return Math.floor(seed/65536)%n};
const endings={},stats={runs:0,taps:0,screens:0,maxInstr:0,lost:0,nodRuns:0,shakeRuns:0,secret:0};
// policy: 'random' | 'careful' (always the clue that breaks the line) | 'sloppy' (always a wrong clue while one is left)
function play(lang,runs,policy,script={}){
 core.use('tokyo',{v:1,found:[],secret:false,runs,run:null},{track(){},lang:()=>lang,art:ART});core.playView?.();
 const trail=[];
 for(let step=0;step<800;step++){const st=core.s,sc=core.scene();
  if(!LEVEL[st.at]&&sc.kind!=='end')fail('scene with no level: '+st.at);
  if(sc.kind==='end'){trail.push('end');const eh=core.html();if(!/lf-end/.test(eh)||!/lf-stars/.test(eh))fail('ending screen did not render');if(!artOk(eh))fail('ending screen cover missing or ids not prefixed');
   for(const t of [...LIFE.epilogue(st,st.ending),...(LIFE.tease(st)?[LIFE.tease(st)]:[])])pair(t,'ending '+st.ending);return {st,trail}}
  for(const l of [...(val(sc.lines,st)||[]),...(st.res||[]),...st.looked.flatMap(i=>st['out_'+i]||[])])if(l&&l[0]!=='clue'&&l[0]!=='pick')pair(l[1],st.at);
  if(sc.choices&&!st.res)for(const {c} of core.choicesOf())pair(val(c.t,st),st.at+' choice');
  if(st.at==='duel3'&&st.res&&st.f.won3){stats.payoffs=(stats.payoffs||0)+1;if(!JSON.stringify(st.res).includes('18:28'))fail('the last round must pay off the surprise (18:28)')}
  if(sc.claim)pair(val(sc.claim,st)[1],st.at+' claim');if(sc.meter)for(const m of val(sc.meter,st))pair(m,st.at+' meter');
  trail.push(st.at);
  const h=core.html().replace(/<details[\s\S]*?<\/details>/g,'');stats.screens++;
  if(!artOk(h))fail(`${lang} ${st.at}: the cover picture is missing or its ids are not prefixed`);
  const ins=[...h.matchAll(INSTR)].map(m=>text(m[2])).filter(Boolean);stats.maxInstr=Math.max(stats.maxInstr,ins.length);
  if(ins.length>1)fail(`${lang} ${st.at}: ${ins.length} instruction texts in one screen: ${ins.join(' | ')}`);
  for(const t of ins){const n=lang==='zh'?(t.match(/[\u4e00-\u9fff]/g)||[]).length:t.split(/\s+/).filter(w=>/[A-Za-z]/.test(w)).length;if(n>(lang==='zh'?20:12))fail(`${lang} ${st.at}: instruction over the cap: ${t}`)}
  const cl=h.match(/<p class="lf-claim">([\s\S]*?)<\/p>/),body=(h.match(/<div class="lf-body"[^>]*>([\s\S]*?)<\/div>/)||[])[1]||'';
  if(cl){const c=text(cl[1].replace(/<b>[^<]*<\/b>/,'')).replace(/[\s。！？.!?」”，,]/g,''),bt=text(body).replace(/[\s。！？.!?」”，,]/g,'');if(c&&bt.includes(c.slice(-6)))fail(`${lang} ${st.at}: the claim is on screen twice`)}
  const g=core.beats(),b=st.beat||0;
  if(g.length){const story=(g[b]||[]).filter(l=>l&&l[0]!=='clue'&&l[1]);stats.taps++;
   if(story.length>1)fail(`${lang} ${st.at}: one tap shows ${story.length} lines`);
   for(const l of story){const t=String(Array.isArray(l[1])?l[1][lang==='zh'?0:1]:l[1]).replace(/\[\[|\]\]/g,''),zh=lang==='zh';
    if(sentences(t,zh)>1)fail(`${lang} ${st.at}: one tap shows more than one sentence: ${t}`);
    if(size(t,zh)>(zh?24:14))fail(`${lang} ${st.at}: tap line over ${zh?'24 characters':'14 words'}: ${t}`)}
   if(b<g.length-1){st.beat=b+1;continue}}
  const lv=LEVEL[st.at],kinds=firstSeen[lv]||(firstSeen[lv]=new Set());
  if(script.skip&&st.at===LIFE.start&&/data-lf="skip"/.test(h)){core.skip();continue}
  if(sc.kind==='jump'){kinds.add('jump');if(!(st.at===LIFE.start?st.jumped:st.f['tap_'+st.at]))core.jump();else core.next();continue}
  if(sc.kind==='hub'){kinds.add('hub');const left=val(sc.spots,st).filter(x=>!st.visited.includes(x));if(st.visited.length>=sc.max){core.next();continue}
   const want=script.places?.[st.visited.length];core.visit(want&&left.includes(want)?want:left[rnd(left.length)]);continue}
  if(sc.kind==='search'){kinds.add('search');const open=sc.spots.map((x,i)=>i).filter(i=>!st.looked.includes(i)&&core.lookLeft()>0);
   const want=script.looks?.[st.at];if(want){const i=want.find(i=>open.includes(i));if(i!=null){core.look(i);continue}}
   else if(open.length&&rnd(4)){core.look(open[rnd(open.length)]);continue}
   const hp=core.hops();if(hp.length&&script.places?.[1]&&hp.includes(script.places[1]))core.hop(script.places[1]);else if(hp.length&&!script.places)core.hop(hp[rnd(hp.length)]);else core.next();continue}
  if(sc.choices&&!st.res){const list=core.choicesOf();if(!list.length)fail(`${lang} ${st.at}: no choice offered`);
   const cards=list.filter(x=>x.c.card);if(cards.length)kinds.add('cards');else kinds.add('choice');
   if(sc.timer)fail(st.at+': the Tokyo outline has no timed choice');
   let pickI;
   if(st.at==='offer'&&script.nod!=null)pickI=list[script.nod?0:1].i;
   else if(cards.length){const n=+st.at.slice(-1),right=LIFE.rounds[n].right,good=cards.filter(x=>right.includes(x.c.card)),bad=cards.filter(x=>!right.includes(x.c.card));
    if(!good.length)fail(`${lang} ${st.at}: no clue in hand breaks the line (route ${trail.join('>')})`);
    pickI=(policy==='careful'?good[0]:policy==='sloppy'&&bad.length?bad[0]:list[rnd(list.length)]).i}
   else pickI=list[rnd(list.length)].i;
   core.pick(pickI);continue}
  core.next()}
 fail(`${lang}: a route never ends: ${trail.slice(-12).join('>')}`)}
function tally({st,trail}){stats.runs++;const e=st.ending;endings[e]=(endings[e]||0)+1;if(st.secret)stats.secret++;if(st.f.nod)stats.nodRuns++;if(st.f.shake)stats.shakeRuns++;
 // Level 1 cannot be lost: no ending is reached before level 4, and levels 1-3 hold no failing branch.
 const lv=trail.filter(x=>LEVEL[x]).map(x=>LEVEL[x]);for(let i=1;i<lv.length;i++)if(lv[i]<lv[i-1])fail('levels went backwards: '+trail.join('>'));
 if(!trail.includes('duel1'))fail('an ending without the face-off: '+trail.join('>'));
 if(e==='lip'){stats.lost++;if(!st.f.nod||(st.f.cred??3)>0)fail('the loss needs a nod and credibility 0')}
 if(e==='over'&&(!st.f.shake||(st.f.cred??3)>0))fail('over needs a shake and credibility 0');
 if((e==='five'||e==='late')&&!st.exposed)fail('a win without exposing him');
 if(st.secret&&!st.f.shake)fail('the secret ending is on the shake route only');
 // Level 2: both answers hand over the FX-3 clue. Level 3: every pair of places gives a clue for the last round.
 if(!st.clues.includes('fx3'))fail('level 2 did not give FX-3');
 if(!['alb','ship','set'].some(c=>st.clues.includes(c)))fail('level 3 gave no last-round clue: '+st.visited.join(','));
 if(st.f.nod&&trail.includes('duel2'))fail('a nod has two rounds');if(st.f.shake&&st.f.won1&&!trail.includes('duel2'))fail('a shake has three rounds')}
for(const lang of ['zh','en'])for(let run=0;run<300;run++)tally(play(lang,run%3,'random'));
// Every pair of places, in both orders, both answers at the rehearsal, a careful player: never loses, always five stars.
const PL=['merch','riko','dress'];let careful=0;
for(const lang of ['zh','en'])for(const a of PL)for(const b of PL)if(a!==b)for(const nod of [true,false])for(let k=0;k<6;k++){
 const r=play(lang,k%2,'careful',{places:[a,b],nod});tally(r);careful++;if(r.st.ending!=='five')fail(`careful player did not get five stars: ${lang} ${a},${b} nod=${nod} -> ${r.st.ending}`)}
// The sloppy player (always the wrong clue): loses only after a nod.
for(const nod of [true,false]){const r=play('zh',0,'sloppy',{nod});tally(r);if(r.st.ending!==(nod?'lip':'over'))fail('sloppy '+(nod?'nod':'shake')+' ended '+r.st.ending)}
// Secret: shake + the letter + asking Yuki.
{let got=false;for(let k=0;k<200&&!got;k++){const r=play('en',1,'careful',{nod:false,places:['dress','merch'],looks:{dress:[1,0]}});tally(r);got=r.st.secret}if(!got)fail('secret ending unreachable')}
for(const nod of [true,false]){const r=play('en',2,'careful',{skip:true,nod});tally(r);if(r.trail[0]!=='wake'||r.trail[1]!=='break'||r.st.ending!=='five')fail('a skipped night did not play through: '+r.trail.slice(0,3).join('>')+' '+r.st.ending)}
// Signed build fixes: one cause for the crack (no earpiece clue), the 18:00 sign is found at the merch stand, no crescent.
{const src=fs.readFileSync(dir+'life-tokyo.js','utf8');if(/☾|玛戈|Margot/.test(src))fail('the cross-life crescent and Margot are cut');if(LIFE.clues.ear||/耳返被扔|旧耳返|old earpiece|earpiece in the bin/i.test(src))fail('the broken voice has one cause: no old earpiece');
 if(LIFE.scenes.plan.clue)fail('the 18:00 sign is found, not handed over on entering the search');if(!LIFE.scenes.merch.spots.some(x=>x.clue==='alb'))fail('the 18:00 sign must be found at the merch stand');
 for(const [id,sc] of Object.entries(LIFE.scenes))if(sc.clue==='alb')fail('the 18:00 sign is never an entry clue: '+id);
 if(/18:00/.test(JSON.stringify(LIFE.scenes.plan)))fail('the search hub must not name the 18:00 sign')}
// The title screen (shown when a saved night resumes) uses the same prefixed cover as the scenes.
{const eng=fs.readFileSync(dir+'life-engine.js','utf8'),th=(eng.match(/function titleHtml\(\)\{[\s\S]*?\n\}/)||[''])[0];if(!/coverSvg\(\)/.test(th)||/opts\.art\?\.\(life\.id\)\|\|""/.test(th))fail('the title screen must use the prefixed cover')}
// Replay: the opening can be skipped from the second night; the skip lands on the rehearsal with the throat clue kept.
{core.use('tokyo',{v:1,found:['five'],secret:false,runs:1,run:null},{track(){},lang:()=>'zh'});if(!/data-lf="skip"/.test(core.html()))fail('no skip on a replay');core.skip();
 if(core.s.at!=='break')fail('skip landed on '+core.s.at);core.next();if(!core.s.clues.includes('v1'))fail('skip lost the throat clue')}
for(const e of LIFE.endings.map(x=>x.id))if(!endings[e])fail('ending never reached: '+e);
// A: each level adds one new kind of thing: 1 jump, 2 a choice, 3 the search (hub + looks), 4 the clue cards.
const want={1:['jump'],2:['choice'],3:['hub','search'],4:['cards','choice']};
for(const lv of [1,2,3,4]){const got=[...(firstSeen[lv]||[])].sort().join(',');if(got!==want[lv].sort().join(','))fail(`level ${lv} offers ${got}, outline says ${want[lv]}`)}
// C: the homepage language key, Chinese by default.
const dreams=fs.readFileSync(dir+'dreams.js','utf8'),idx=fs.readFileSync(dir+'index.html','utf8');
if(!/K=new Set\(\["morrowwish\.language"/.test(idx))fail('bar C: the VIP page must share the homepage language key unprefixed');
if(/navigator\.language/.test(dreams)||!/getItem\("morrowwish\.language"\)[\s\S]{0,200}return "zh"\}\)\(\);/.test(dreams))fail('bar C: with no saved choice the game must open in Chinese');
// Five lives load before the engine (integration 10), so order is checked, not adjacency.
{const iL=idx.search(/<script defer src="\/elsewhere\/life-tokyo\.js\?v=[^"]+"><\/script>/),iE=idx.indexOf('<script defer src="/elsewhere/life-engine.js');if(iL<0||iE<0||iL>iE)fail('index.html must load life-tokyo.js before the engine')}
if(!stats.payoffs)fail('no last-round payoff was ever shown');
console.log(`Elsewhere VIP tokyo: ${pairs} bilingual pairs; ${stats.runs} nights (${careful} careful) all end; endings ${JSON.stringify(endings)}, secret ${stats.secret}; `+
 `lost (★1) ${stats.lost}, only after a nod at credibility 0; level 1 never loses; 18:28 payoff on ${stats.payoffs} last-round screens; ${stats.taps} taps one sentence each; ${stats.screens} screens, at most ${stats.maxInstr} instruction text; bar C homepage language`);
