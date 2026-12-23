// Elsewhere VIP, Life 1 (the Moon): the elsewhere-8 plan bars (staging NEXT-ROUND-PLAN.md rev 1, signed 01:01-01:33Z 12-23).
// The duel is a cross-examination: each claim underlines the phrase to break, each clue card says what it proves,
// a credibility bar shows what a wrong clue costs before the tap, and round 1's lie can always be broken by the shutter log.
import fs from 'node:fs';
import vm from 'node:vm';
const dir=process.env.EW_DIR||'src/vip-games/elsewhere/';
// RED=1 lists every failing bar instead of stopping at the first (the red-first run on the old commit).
const RED=process.env.RED==='1',reds=[];
const fail=m=>{if(RED){reds.push(m);return}throw Error('Elsewhere VIP 8: '+m)};
const ctx={console,setTimeout,clearTimeout,requestAnimationFrame:f=>f(),document:{addEventListener(){}},window:null};
ctx.window=ctx;vm.createContext(ctx);
for(const f of ['life-moon.js','life-engine.js'])vm.runInContext(fs.readFileSync(dir+f,'utf8'),ctx,{filename:f});
const LIFE=ctx.ELSEWHERE_LIVES.moon,core=ctx.ElsewhereLife._;
const val=(v,st)=>typeof v==='function'?v(st):v;
const en=l=>Array.isArray(l?.[1])?l[1][1]:String(l?.[1]??'');
const zh=l=>Array.isArray(l?.[1])?l[1][0]:String(l?.[1]??'');
const words=t=>String(t).split(/\s+/).filter(Boolean).length;
let seed=5;const rnd=n=>{seed=(seed*1103515245+12345)%2147483648;return seed%n};
if(typeof core.html!=='function'){fail('the engine must expose html() so the checks can read what the player sees');core.html=()=>''}
// Plays one night. pol(kind, options, st) returns the index into options; the log holds every line in order with its scene.
function night(pol,{runs=0,lang='en',save}={}){
 const d=save||{v:1,found:[],secret:false,runs,run:null};core.use('moon',d,{track(){},lang:()=>lang});
 const log=[],seen=new Set(),push=(at,ls)=>ls.forEach((l,i)=>{const k=at+'|'+(/^duel/.test(at)?core.s.picks.length+'|':'')+en(l)+'|'+zh(l);if(!seen.has(k)){seen.add(k);log.push({at,l})}});
 const htmls=[];let duelSeen=[];
 for(let step=0;step<600;step++){const st=core.s,sc=core.scene();
  if(sc.kind==='end'){htmls.push({at:'end',h:core.html()});break}
  push(st.at,(val(sc.lines,st)||[]).concat(st.entryClues||[]));if(st.res)push(st.at,st.res);
  const g=core.beats(),b=st.beat||0;if(g.length&&b<g.length-1){st.beat=b+1;continue}
  const n0=g.length,q=()=>{if(core.scene()===sc)st.beat=Math.min(n0,core.beats().length-1)};
  if(sc.kind==='jump'){if(!(st.at===LIFE.start?st.jumped:st.f['tap_'+st.at])){core.jump();if(sc.jumpedLines)push(st.at,val(sc.jumpedLines,st));q()}else core.next();continue}
  if(sc.kind==='hub'){htmls.push({at:st.at,h:core.html()});const left=val(sc.spots,st).filter(x=>!st.visited.includes(x));if(st.visited.length>=sc.max)core.next();else core.visit(left[pol('hub',left,st)]);continue}
  if(sc.kind==='search'){htmls.push({at:st.at,h:core.html()});const open=sc.spots.map((x,i)=>i).filter(i=>!st.looked.includes(i)&&(core.lookLeft()>0||sc.spots[i].free?.(st)));
   if(open.length){const i=open[pol('look',open,st)];core.look(i);push(st.at,st['out_'+i]||[]);q();continue}
   const h=core.hops();if(h.length)core.hop(h[0]);else core.next();continue}
  if(sc.choices&&!st.res){htmls.push({at:st.at,h:core.html(),cred:st.f.cred});const list=core.choicesOf();if(/^duel/.test(st.at))duelSeen.push(st.at);
   const i=pol(st.at,list,st);core.pick(i<0?-1:list[i].i,i<0);q();continue}
  core.next()}
 return {st:core.s,log,htmls,duelSeen}}
const first=(k,o)=>0;
const randPol=(k,o)=>rnd(o.length);
// The careful bot reads: in round 1 it shows the clue whose card says it breaks the underlined phrase.
const lieOf=st=>LIFE.lie1?.(st);
const carefulPol=(k,o,st)=>{if(k==='duel1'){const j=o.findIndex(x=>x.c.card&&x.c.card===lieOf(st));if(j>=0)return j}return k==='hub'||k==='look'?rnd(o.length):k.startsWith('duel')?rnd(o.length):0};
const sloppyPol=(k,o,st)=>{if(k.startsWith('duel')){const cards=o.map((x,i)=>i).filter(i=>o[i].c.card);if(cards.length)return cards[rnd(cards.length)]}return rnd(o.length)};
// J2: round 1's top mark ("called it") over 2000 first nights each.
const J2={careful:0,sloppy:0},LOST={careful:0,sloppy:0};
for(const [who,pol] of [['careful',carefulPol],['sloppy',sloppyPol]])for(let r=0;r<2000;r++){seed=r*7+3;const {st}=night(pol);if(st.f.called1)J2[who]++;if(st.ending==='mine')LOST[who]++}
if(J2.careful<1800)fail(`J2: the careful bot calls round 1's lie ${J2.careful}/2000 times, the bar is at least 1800`);
if(J2.sloppy>1000)fail(`J2: the sloppy bot calls round 1's lie ${J2.sloppy}/2000 times, the bar is at most 1000`);
if(LOST.careful||LOST.sloppy)fail('J1: a first night ended in the Mine '+JSON.stringify(LOST));
// The shutter log is found on every first night, before the duel.
for(let r=0;r<300;r++){seed=r*13+1;const {st}=night(randPol);if(!st.clues.includes('c9'))fail('J2: a first night reached the end without the shutter log')}
// Round 1 shows the lie hint and the credibility bar with its cost before the tap; claims underline one phrase; every card says what it proves.
let wordsTo=[],duelHtml=0,retry=0,walk0=0,calledCard=0,pipFx=0;
for(let r=0;r<400;r++){seed=r*31+9;const {st,htmls,log}=night(sloppyPol,{lang:r%2?'en':'zh'});
 for(const {at,h,cred} of htmls.filter(x=>/^duel/.test(x.at))){duelHtml++;
  if(!/class="lf-meter"/.test(h))fail(at+': the duel sheet needs the credibility bar');
  if(!/可信度|Credibility/.test(h)||!/−1|-1/.test(h))fail(at+': the credibility bar must say what a wrong clue costs, before the tap');
  if(!/<u>[^<]+<\/u>/.test(h))fail(at+': the claim must underline the phrase a clue breaks');
  const chips=[...h.matchAll(/class="lf-choice lf-chip"[^>]*>(.*?)<\/button>/g)].map(m=>m[1]);
  for(const c of chips){const p=/<small>(.*?)<\/small>/.exec(c);if(!p){fail(at+': a clue card has no "this proves" note: '+c);continue}
   const t=p[1];if(/[一-鿿]/.test(t)?t.length>14:words(t)>8)fail(at+': a proof note is too long: '+t)}
  if(at==='duel1'&&!st.f['retry1']&&cred==null&&!/当场拆穿：选对那条线索|Catch the lie: pick the right clue/.test(h))fail('round 1 must show the catch-the-lie hint before the first tap')}
 if(st.f.called1&&!/★ 当场拆穿|★ Called it/.test(htmls.at(-1).h))fail('a round-1 call must show on the ending card');if(st.f.called1)calledCard++;
 for(const {l} of log)if(l[0]==='fx'&&/可信度 −1|Credibility −1/.test(zh(l)+en(l)))pipFx++;
 if(log.some(x=>x.at==='duel1'&&/再试一条|Try another clue/.test(zh(x.l)+en(x.l))))retry++;
 if(st.f.cred===0){walk0++;if(st.ending==='mine')fail('0 credibility on a first night must not lose the hotel')}}
if(!duelHtml||!pipFx||!retry||!calledCard)fail(`the duel loop never showed: sheets ${duelHtml}, lost pips ${pipFx}, retries ${retry}, called cards ${calledCard}`);
// A wrong clue costs one pip at once with its cause, and at 0 the round ends with Crane walking.
{seed=99;let lost=0;const pol=(k,o,st)=>{if(k.startsWith('duel')){const weak=o.findIndex(x=>x.c.card&&!LIFE.clues[x.c.card].strong&&x.c.card!==lieOf(st));if(weak>=0)return weak;const g=o.findIndex(x=>x.c.ev==='gamble'&&!st.clues.includes('c8'));if(g>=0)return g;return 0}return rnd(o.length)};
 for(let r=0;r<200&&!lost;r++){seed=r+1;const {st,log}=night(pol);if(st.f.cred===0){lost++;
  const i=log.findIndex(x=>x.l[0]==='fx'&&/可信度 0|Credibility 0/.test(zh(x.l)+en(x.l)));if(i<0)fail('reaching 0 credibility must say so');
  if(!['walks','end','bell'].includes(st.at)&&st.at!=='end')fail('0 credibility must end in Crane walking, not '+st.at);
  if(!log.slice(i).some(x=>x.at==='walks'))fail('0 credibility must send Crane walking at once')}}
 if(!lost)fail('no night reached 0 credibility with only weak clues; the bar would never matter')}
// Trust choices land at once, and only where a later line depends on them.
{const want={crane:[0,1,2],dome:[0,1,2]};for(const [at,idx] of Object.entries(want))for(const i of idx){seed=3;
  const {log}=night((k,o)=>k===at?Math.min(i,o.length-1):0);const res=log.filter(x=>x.at===at&&x.l[0]==='fx').map(x=>zh(x.l)+'|'+en(x.l)).join(' ');
  if(!/记住了.*\|.*will remember/.test(res))fail(`${at} choice ${i}: the trust line 「…记住了」 must follow the pick`)}
 seed=3;const {log}=night((k,o,st)=>k==='dome'?Math.max(0,o.findIndex(x=>/用上线索/.test(val(x.c.t,st)[0]))):0);
 if(log.filter(x=>x.at==='dome'&&x.l[0]==='fx').some(x=>/记住了/.test(zh(x.l))))fail('using Margot\'s note changes nobody\'s trust: no remembered line');}
// The blackout choice says what each option protects before the tap; following Crane brings the scream back at 22:00.
{const fl=LIFE.scenes.flicker.choices;if(!fl.every(c=>/护住/.test(val(c.t)[0])&&/protects/.test(val(c.t)[1])))fail('each blackout option must say what it protects');
 seed=4;const {log}=night((k,o,st)=>k==='dome'?1:k==='gala'?o.findIndex(x=>/^岩层下的宴会厅 · /.test(val(x.c.t,st)[0])):k==='flicker'?1:0);
 const d1=log.filter(x=>x.at==='duel1').map(x=>en(x.l)).join(' ');if(!/scream/i.test(d1))fail('following Crane in the blackout must bring the scream back in round 1: '+d1.slice(0,200))}
// Criterion 2 (A 3e5e94cd zh #024, en #18): every venue and place control says what is at stake.
{const g=LIFE.scenes.gala.choices;if(!g.every(c=>{const t=val(c.t,{f:{lobby:false}});return / · /.test(t[0])&&/ · /.test(t[1])}))fail('each 20:15 venue option must say what is at stake');
 for(const p of Object.keys(LIFE.places))if(!LIFE.placeHint?.[p])fail('the place '+p+' must say what it holds');
 seed=8;const h=night(first).htmls.find(x=>x.at==='plan')?.h||'';const v=[...h.matchAll(/data-lf="visit"[^>]*>(.*?)<\/button>/g)].map(m=>m[1]);if(!v.length||!v.every(t=>/ · /.test(t)))fail('the hub buttons must show what each place holds: '+v.join(' / '))}
// Mrs. Bell is not named before she introduces herself at 20:00.
for(let r=0;r<200;r++){seed=r*17+5;const {log}=night(randPol,{lang:'zh'});const i=log.findIndex(x=>/贝尔|Bell/.test(zh(x.l)+en(x.l))||x.l[0]==='bell');
 const j=log.findIndex(x=>/我是贝尔/.test(zh(x.l)));if(j<0)fail('Mrs. Bell never introduces herself');
 if(i<j)fail('Mrs. Bell is named before 「我是贝尔」 at '+log[i].at+': '+zh(log[i].l));
 const cl=log.slice(0,j).filter(x=>x.l[0]==='clue').map(x=>LIFE.clues[x.l[1]]).filter(Boolean);if(cl.some(c=>/贝尔|Bell/.test(c.t.join()+c.d.join())))fail('a clue found before 20:00 names Mrs. Bell')}
// The recap stays folded behind a spoiler tap; the first ending card says what opens next time, and it does.
{seed=6;const {htmls}=night(first);const h=htmls.at(-1).h;if(!/<details class="lf-notes lf-truth">/.test(h)||/lf-truth"? open/.test(h))fail('the recap must be closed by default');
 if(!/看真相（会剧透）/.test(h)){seed=6;const e2=night(first,{lang:'zh'}).htmls.at(-1).h;if(!/看真相（会剧透）/.test(e2))fail('the recap summary must warn of spoilers')}
 const z=night(first,{lang:'zh'}).htmls.at(-1).h,e=night(first).htmls.at(-1).h;
 if(!/下一次：九号套房能进了/.test(z)||!/Next time: Suite 9 opens/.test(e))fail('J4: the first ending card must say Suite 9 opens next time');
 if(!val(LIFE.scenes.plan.spots,{runs:1,visited:[]}).includes('suite9'))fail('J4: Suite 9 must open on night 2');
 const z2=night(first,{lang:'zh',runs:1}).htmls.at(-1).h;if(/下一次：九号套房能进了/.test(z2))fail('J4: the Suite 9 line is for the first ending only')}
// J3: the look buttons show their cost before the tap.
{seed=8;const {htmls}=night(first,{lang:'zh'});const s1=htmls.find(x=>LIFE.scenes[x.at]?.kind==='search').h;
 const looks=[...s1.matchAll(/data-lf="look"[^>]*>(.*?)<\/button>/g)].map(m=>m[1]);if(!looks.length||!looks.every(t=>/（20 分钟）|免费/.test(t)))fail('J3: each look button must show 「（20 分钟）」: '+looks.join(' / '));
 const e=night(first).htmls.find(x=>LIFE.scenes[x.at]?.kind==='search').h;if(![...e.matchAll(/data-lf="look"[^>]*>(.*?)<\/button>/g)].every(m=>/\(20 min\)|free/.test(m[1])))fail('J3: en look buttons must show (20 min)')}
// At most 90 words of story before the 17:00 dome choice (en, every line the player reads, first night).
{seed=2;const {log}=night(first);const pre=log.filter(x=>['wake','tape','crane','dome'].includes(x.at)&&!(x.at==='dome'&&x.l[0]==='fx')&&x.l[0]!=='clue');
 let n=0;for(const x of pre){if(x.at==='dome'&&x.l[0]==='pick')break;n+=words(en(x.l))}
 // Every word read before the 17:00 dome choice, on every 16:50 answer: story lines, the answer, results and character cards.
 const cardW=Object.values(LIFE.cards||{}).filter(c=>['wake','tape','crane','dome'].includes(c.at)).reduce((a,c)=>a+words(c.d[1]),0);
 const domeEnd=log.findIndex(x=>x.at==='dome'&&x.l[0]==='pick');let n2=log.slice(0,domeEnd).filter(x=>x.l[0]!=='clue').reduce((a,x)=>a+words(en(x.l)),0)+cardW;
 for(const i of [1,2]){const L2=night((k,o)=>k==='crane'?i:0).log;const e2=L2.findIndex(x=>x.at==='dome'&&x.l[0]==='pick');n2=Math.max(n2,L2.slice(0,e2).filter(x=>x.l[0]!=='clue').reduce((a,x)=>a+words(en(x.l)),0)+cardW)}
 if(n2>90)fail(`plan §3B: at most 90 words before the 17:00 dome choice; the longest 16:50 answer reads ${n2}`);
 if(process.env.WORDS)console.log(log.slice(0,domeEnd).filter(x=>x.l[0]!=='clue').map(x=>x.at+' '+words(en(x.l))+' '+en(x.l)).join('\n'));
 // The source measure (the first-play audit's "about 130 words") counts the story before the first real choice, 16:50.
 const crane=log.findIndex(x=>x.at==='crane'&&x.l[0]==='pick');const n1=log.slice(0,crane).filter(x=>x.l[0]!=='clue').reduce((a,x)=>a+words(en(x.l)),0);
 wordsTo=[n1,n2];if(n1>90)fail(`at most 90 words before the first real choice (16:50); the first night reads ${n1}`)}
// The 320 "more below" cue exists in the engine and its CSS, with no keyframes.
{const eng=fs.readFileSync(dir+'life-engine.js','utf8'),css=fs.readFileSync(dir+'life-engine.css','utf8');
 if(!/lf-more/.test(eng)||!/↓ 还有选项/.test(eng)||!/↓ More options/.test(eng)||!/\.lf-more\{/.test(css))fail('the "↓ more options" cue for short screens is missing')}
if(RED){console.log('RED '+reds.length+' failing:\n- '+[...new Set(reds)].join('\n- '));process.exit(reds.length?1:0)}
console.log(`Elsewhere VIP 8: J2 called ${J2.careful}/2000 careful, ${J2.sloppy}/2000 sloppy; J1 lost 0; ${duelHtml} duel sheets with bar, proofs and an underlined claim; ${pipFx} lost pips, ${walk0} nights at 0; story words ${wordsTo[0]} before the first real choice, ${wordsTo[1]} before the 17:00 dome choice`);
