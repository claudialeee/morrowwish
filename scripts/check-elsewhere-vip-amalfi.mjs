// Elsewhere VIP, the Amalfi life (life-amalfi.js on life-engine.js), played as logic in node only (no browser).
// Walks EVERY route (every reply, house, look, timed pick or timeout, and clue card) and asserts:
// every route ends; no ending is a loss (all >= 3 stars) and every ending plus the secret is reachable; level 1 cannot be
// lost; each level adds exactly one new thing; at most 2 instruction texts per screen, each <= 20 zh chars / 12 en words;
// one story sentence per tap; the outline's plants (tile, child's chair on the main path, Mum's text) and Marta's cancel
// land early; bilingual strings; the page loads the life; no new art; no cross-life traces.
import fs from 'node:fs';
import vm from 'node:vm';
const dir='src/vip-games/elsewhere/';
const fail=m=>{throw Error('Elsewhere VIP amalfi life: '+m)};
const ctx={console,setTimeout,clearTimeout,requestAnimationFrame:f=>f(),document:{addEventListener(){}},window:null};
ctx.window=ctx;vm.createContext(ctx);
for(const f of ['life-amalfi.js','life-engine.js'])vm.runInContext(fs.readFileSync(dir+f,'utf8'),ctx,{filename:f});
const E=ctx.ElsewhereLife,LIFE=ctx.ELSEWHERE_LIVES?.amalfi;
if(!E||!LIFE)fail('engine or story missing');
if(ctx.ELSEWHERE_LIVES.moon)fail('the check must load Amalfi alone');
const core=E._,val=(v,s)=>typeof v==='function'?v(s):v;
let LANG='zh';
const zhLen=t=>t.replace(/\s/g,'').length,enLen=t=>t.split(/\s+/).filter(Boolean).length,isZh=t=>/[\u4e00-\u9fff]/.test(t);
// Bilingual: every [zh,en] pair has Chinese first and plain English second.
let pairs=0;
(function walk(v,path){
  if(Array.isArray(v)&&v.length===2&&typeof v[0]==='string'&&typeof v[1]==='string'&&isZh(v[0])){pairs++;if(!v[1].trim()||isZh(v[1]))fail('bad en string at '+path);return}
  if(Array.isArray(v))v.forEach((x,i)=>walk(x,path+'.'+i));else if(v&&typeof v==='object')for(const k of Object.keys(v))walk(v[k],path+'.'+k);
})(LIFE,'amalfi');
// Sentence ends: zh 。！？ (a closing quote may follow); en . ! ? at a word end. Ellipses at the start are not ends.
// A sentence end counts only when more text follows it (a quoted sentence closing the line is one sentence).
const sentences=t=>{const x=t.replace(/^[…]+/,'').trim(),re=isZh(x)?/[。！？]+[」”』]*/g:/[.!?]+["”’]?(?=\s+\S)/g;let n=1,m;while((m=re.exec(x)))if(m.index+m[0].length<x.length)n++;return n};
// The engine hands back unsplit lines as their [zh,en] pair: read the language being checked.
const text=v=>Array.isArray(v)?v[LANG==='zh'?0:1]:v;
const INSTR_ZH=20,INSTR_EN=12;
const instrOk=(t,where)=>{const n=isZh(t)?zhLen(t):enLen(t);if(n>(isZh(t)?INSTR_ZH:INSTR_EN))fail('instruction too long ('+n+') at '+where+': '+t)};
// Engine UI strings the player reads as instructions on a screen.
const ENGINE_UI={coachClue:['线索都收在这里','Your clues live here'],wait:['读完再开始计时','The clock starts once you have read'],clock:['计时开始！','The clock is running!'],
  showClue:['出示哪条线索？','Which clue do you show?'],looks:['还能看 2 样','2 looks left'],look1:['还能看 1 样','1 look left']};
for(const [k,p] of Object.entries(ENGINE_UI))p.forEach(t=>instrOk(t,'engine '+k));
let screens=0,taps=0;
function checkScreen(s,first){
  const sc=LIFE.scenes[s.at];if(sc.kind==='end')return;
  for(const L of ['zh','en']){LANG=L;const groups=core.beats();
    groups.forEach((g,b)=>{taps++;const story=g.filter(l=>l[0]!=='clue'&&l[0]!=='pick'&&l[0]!=='fx').map(l=>[l[0],text(l[1])]).filter(([,t])=>{if(typeof t!=='string')fail('a line with no '+LANG+' text at '+s.at);return t.trim()});
      if(g.some(l=>l[0]==='pick'&&sentences(text(l[1]))>1))fail('your own line must be one sentence at '+s.at+': '+text(g.find(l=>l[0]==='pick')[1]));
      // Bar B: one story sentence per tap (your own pick and a feedback chip ride along).
      if(story.length>1)fail('more than one story line in a tap at '+s.at+': '+JSON.stringify(story));
      for(const [,t] of story){if(sentences(t)>1)fail('more than one sentence in a tap at '+s.at+': '+t);const n=isZh(t)?zhLen(t):enLen(t);if(n>(isZh(t)?24:14))fail('line over the per-tap cap at '+s.at+': '+t)}
      // Bar B: at most two instruction texts on a screen. Coach (first night) + the timer cue / clue-sheet heading / looks counter.
      const last=b===groups.length-1,coach=first&&(g.some(l=>l[0]==='clue')&&s.clues.length===1?1:(last&&val(sc.coach,s)&&!s.res?1:0));
      const extra=last&&!s.res?((val(sc.timer,s)&&sc.choices?1:0)+((sc.choices&&core.choicesOf().some(x=>x.c.card))?1:0)+(sc.kind==='search'?1:0)):0;
      if(coach+extra>2)fail('more than two instruction texts on a screen at '+s.at)})}
  screens++;if(sc.act>=4)l4seen++;
  LANG='zh';
  if(val(sc.coach,s))for(const t of val(sc.coach,s))instrOk(t,s.at+' coach');
}
// ---- exhaustive walk ----
const snap=()=>JSON.parse(JSON.stringify(core.s)),restore=x=>{const cur=core.s;for(const k of Object.keys(cur))delete cur[k];Object.assign(cur,JSON.parse(JSON.stringify(x)))};
function actions(){const sc=core.scene(),s=core.s,out=[];
  if(sc.kind==='end')return out;
  if(sc.kind==='jump'){if(core.s.at===LIFE.start&&!s.jumped){out.push(['jump']);if(sc.skip&&sc.skip.if(s))out.push(['skip'])}else if(s.at!==LIFE.start&&!s.f['tap_'+s.at])out.push(['jump']);else out.push(['next']);return out}
  if(sc.kind==='hub'){if(s.visited.length>=sc.max)return [['next']];return val(sc.spots,s).filter(p=>!s.visited.includes(p)).map(p=>['visit',p])}
  if(sc.kind==='search'){const last=Math.max(-1,...s.looked);if(core.lookLeft()>0)sc.spots.forEach((p,i)=>{if(i>last&&!s.looked.includes(i))out.push(['look',i])});out.push(['next']);return out}
  if(sc.choices&&!s.res){for(const x of core.choicesOf())out.push(['pick',x.i]);if(val(sc.timer,s))out.push(['timeout']);return out}
  return [['next']]}
function act(a){const sc=core.scene();
  if(a[0]==='jump')core.jump();else if(a[0]==='skip')core.skip();else if(a[0]==='visit')core.visit(a[1]);else if(a[0]==='look')core.look(a[1]);
  else if(a[0]==='pick')core.pick(a[1]);else if(a[0]==='timeout')core.pick(sc.timeout??-1,true);else core.next()}
const teases=new Set(),endings={},routes=new Set(),lvl1=new Set();let leaves=0,secret=0,cancelTap=Infinity,maxDepth=0;
let l4=0,l4seen=0;const stack=new Set();const screenSeen=new Set();const memo=new Set(),EXTRA_N=f=>Object.keys(f).filter(k=>/^x_/.test(k)).length;
const feats={1:new Set(),2:new Set(),3:new Set(),4:new Set()};
function walk(depth,first,trail){
  if(depth>120)fail('a route did not end: '+trail.join(' '));maxDepth=Math.max(maxDepth,depth);
  const s=core.s,sc=core.scene();
  // Routes that reach the same state play the same from there on (the pick vector is only telemetry): walk each state once.
  // Clue and house order, and the afternoon minutes once level 2 is over, never change what comes next either.
  // Past level 2, the looks' stored lines (out_*) and which extra dishes were found (only their count is said) drop out too.
  const late=sc.act>=3,lateS=()=>{const o={...s,picks:0,viewed:0,looked:0,clues:[...s.clues].sort(),visited:[...s.visited].sort(),entryClues:0,f:{...s.f,mins:0}};
    for(const k of Object.keys(o))if(/^out_/.test(k))delete o[k];o.f.dishes=sc.act>=4?0:EXTRA_N(o.f);for(const k of Object.keys(o.f))if(/^x_/.test(k))delete o.f[k];for(const k of ['tried1','tried2'])if(o.f[k])o.f[k]=[...o.f[k]].sort();return o};
  // After level 1, a second night plays exactly like a first one (only the first night's coaching differs, checked on the first).
  const key=JSON.stringify(late?{...lateS(),runs:0}:{...s,picks:0,viewed:0,runs:sc.act>=2?0:s.runs});// A state already on the current path is a loop (a route that never ends); a state finished elsewhere is skipped.
  if(stack.has(key))fail('a route loops forever at '+s.at+': '+trail.slice(-6).join(' '));if(memo.has(key))return;stack.add(key);
  // Every screen of levels 1-3 is checked; in level 4 (the same lines with different cards held) the first 4000 states are.
  // A screen is checked once per distinct content (its lines, result, looks, cards and clue count).
  const skey=JSON.stringify([s.at,first,s.clues.length===1,s.jumped,s.res,s.looked.map(i=>s['out_'+i]),s.entryClues,val(sc.lines,s),sc.choices&&!s.res?core.choicesOf().map(x=>x.c.card||x.i):0]);
  if(!screenSeen.has(skey)&&(sc.act<4||l4++<4000)){screenSeen.add(skey);checkScreen(s,first)}
  // What each level asks of the player (its "things").
  const f=feats[sc.act];if(sc.kind==='hub'||sc.kind==='search')f.add('time: houses and looks');if(sc.choices&&!val(sc.timer,s)&&!core.choicesOf().some(x=>x.c.card))f.add('choice');
  if(val(sc.timer,s)&&sc.choices)f.add('timer');if(sc.choices&&core.choicesOf().some(x=>x.c.card))f.add('clue cards');
  if(sc.kind==='end'){leaves++;const e=LIFE.endings.find(x=>x.id===s.ending);if(!e)fail('unknown ending '+s.ending);if(e.stars<3)fail('a losing ending: '+e.id);
    {const t=LIFE.tease(s);if(t)t.forEach(x=>teases.add(x))}
    endings[e.id]=(endings[e.id]||0)+1;if(s.secret)secret++;routes.add(s.picks.join('-'));
    for(const L of ['zh','en']){LANG=L;for(const l of LIFE.epilogue(s,s.ending)){const t=l[L==='zh'?0:1];if(!t)fail('empty epilogue line')}}LANG='zh';stack.delete(key);memo.add(key);return}
  // A screen that is not an ending but offers nothing to tap is a soft-lock: a route that never ends.
  const acts=actions();if(!acts.length)fail('a screen with nothing to tap at '+s.at+': '+trail.slice(-6).join(' '));
  const here=snap();
  for(const a of acts){restore(here);const before=core.s.at;act(a);
    if(sc.act===1&&LIFE.scenes[core.s.at].act>1)lvl1.add(core.s.at);
    walk(depth+1,first,trail.concat(before+':'+a.join('/')));}
  restore(here);stack.delete(key);memo.add(key)}
for(const runs of [0,1]){core.use('amalfi',{v:1,found:[],secret:false,runs,run:null},{lang:()=>LANG,track(){}});walk(0,runs===0,[])}
// Bar A: level 1 cannot be lost: every level-1 action leads on into level 2 (the hub), never to an ending.
if([...lvl1].some(id=>id!=='plan'))fail('level 1 leads somewhere other than the hub: '+[...lvl1]);
// Bar A: each level adds exactly one new thing.
const seen=new Set();for(const n of [1,2,3,4]){const fresh=[...feats[n]].filter(x=>!seen.has(x));if(fresh.length!==1)fail('level '+n+' must add exactly one new thing, got: '+fresh.join(', '));fresh.forEach(x=>seen.add(x))}
for(const e of LIFE.endings)if(!endings[e.id])fail('ending never reached: '+e.id);
// End-screen hints and the tease read as instructions: same limits.
for(const x of [...LIFE.endings.map(e=>e.hint),LIFE.secret.hint])x.forEach(t=>instrOk(t,'ending hint'));
for(const t of teases)instrOk(t,'tease');
if(!secret)fail('secret never reached');
// Level 1 timing (director fix): Marta's cancel lands within the first 30 s, one line per tap at about 3 s a tap.
{core.use('amalfi',null,{lang:()=>'zh',track(){}});LANG='zh';let t=0,found=false;
  for(let i=0;i<20&&!found;i++){const sc=core.scene(),g=core.beats();for(let b=0;b<g.length&&!found;b++){t++;if(g[b].some(l=>l[0]==='marta'&&/取消/.test(l[1])))found=true;core.s.beat=b+1}
    if(found)break;if(sc.kind==='jump'&&!core.s.jumped){core.jump();core.s.beat=0;continue}if(sc.choices&&!core.s.res){core.pick(0);continue}core.next()}
  if(!found||t>9)fail('Marta must cancel the dinner by tap 9 (~0:30), got tap '+t);cancelTap=t}
// Outline plants on the main path, before the reveal.
{const src=fs.readFileSync(dir+'life-amalfi.js','utf8'),sc=LIFE.scenes;
  if(!/歪歪扭扭的柠檬/.test(JSON.stringify(sc.gate.jumpedLines)))fail('plant 1: the crooked lemon on the tile, at the gate');
  if(!/儿童椅/.test(JSON.stringify(sc.terrace.lines)))fail('director fix: the child\'s chair on the main path (terrace)');
  if(sc.phone.clue!=='mom'||sc.marta.clue!=='letter')fail('both answering clues are free in level 1');
  if(!/小椅子，一直是你的/.test(JSON.stringify(sc.reveal.lines(core.s))))fail('the reveal pays off the chair');
  if(/☾|玛戈|Margot/.test(src))fail('cross-life traces are cut');
  if(Object.keys(LIFE.art||{}).length)fail('no new art: Amalfi scenes carry no picture yet');
  if(!/perTap:1/.test(src))fail('Amalfi shows one story line per tap')}
// Only the 17:00 scene is timed, and its timeout goes on (to staying and cooking).
for(const [id,sc] of Object.entries(LIFE.scenes))if(sc.timer&&id!=='five')fail('only 17:00 is timed, not '+id);
// Page, routing and language: index.html loads the life before the engine; dreams.js hands any life id to the engine with the page language.
{const page=fs.readFileSync(dir+'index.html','utf8'),dreams=fs.readFileSync(dir+'dreams.js','utf8');
  const a=page.indexOf('/elsewhere/life-amalfi.js?v='),e=page.indexOf('/elsewhere/life-engine.js?v=');if(a<0||e<0||a>e)fail('index.html must load life-amalfi.js (cache-busted) before life-engine.js');
  if(!/window\.ElsewhereLife\?\.has\(id\)/.test(dreams)||!/ElsewhereLife\.open\(id,lifeEl,\{lang:\(\)=>lang/.test(dreams))fail('dreams.js must route lives by id with the page language');
  if(!/localStorage\.getItem\("morrowwish\.language"\)/.test(dreams))fail('Elsewhere reads the homepage language key')}
// Each level as logic, printed for the evidence log.
console.log('Elsewhere VIP amalfi life ok:',leaves,'distinct finished states (routes merged where the rest plays the same),',routes.size,'distinct pick vectors; finished states per ending',JSON.stringify(endings),'secret',secret,
  '| distinct screens checked',screens,'(level 4:',l4seen+', cap 4000; zh+en tap groups',taps+')','| max depth',maxDepth,'| cancel at tap',cancelTap,'| levels',JSON.stringify(Object.fromEntries(Object.entries(feats).map(([k,v])=>[k,[...v]]))),'|',pairs,'bilingual pairs');
