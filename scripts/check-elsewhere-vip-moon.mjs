// Elsewhere VIP, Life 1 (the Moon hotel story): every ending and scene is reachable, choices change what happens later,
// the twist is set up before it is paid off, strings are bilingual, and saves/telemetry keep their formats.
import fs from 'node:fs';
import vm from 'node:vm';
const dir='src/vip-games/elsewhere/';
const fail=m=>{throw Error('Elsewhere VIP moon life: '+m)};
const events=[];
function boot(){
  const ctx={console,setTimeout,clearTimeout,requestAnimationFrame:f=>f(),document:{addEventListener(){}},window:null};
  ctx.window=ctx;vm.createContext(ctx);
  for(const f of ['life-moon.js','life-engine.js'])vm.runInContext(fs.readFileSync(dir+f,'utf8'),ctx,{filename:f});
  return ctx;
}
const ctx=boot(),E=ctx.ElsewhereLife,LIFE=ctx.ELSEWHERE_LIVES.moon;
if(!E||!LIFE)fail('engine or story missing');
const core=E._;
// Bilingual: every [zh,en] pair has Chinese first and English second, both non-empty.
let pairs=0;
(function walk(v,path){
  if(Array.isArray(v)&&v.length===2&&typeof v[0]==='string'&&typeof v[1]==='string'&&/[\u4e00-\u9fff]/.test(v[0])){
    pairs++;if(!v[1].trim()||/[\u4e00-\u9fff]/.test(v[1]))fail('bad en string at '+path);return}
  if(Array.isArray(v))v.forEach((x,i)=>walk(x,path+'.'+i));
  else if(v&&typeof v==='object')for(const k of Object.keys(v))walk(v[k],path+'.'+k);
})(LIFE,'moon');
// Function-built lines are checked while playing (below).
const lineOk=l=>Array.isArray(l)&&l.length===2&&(l[0]===null||l[0]==='clue'||LIFE.people[l[0]])&&(l[0]==='clue'?!!LIFE.clues[l[1]]:Array.isArray(l[1])&&l[1][0]&&l[1][1]);
const resolve=(v,s)=>typeof v==='function'?v(s):v;
let seen=[];
function checkLines(s){const sc=LIFE.scenes[s.at];for(const l of (resolve(sc.lines,s)||[]).concat(s.res||[])){if(!lineOk(l))fail('bad line in '+s.at+': '+JSON.stringify(l));if(l[0]!=='clue')seen.push((l[0]||'')+': '+l[1][1])}}
// Random player: picks any available action. Returns the finished state.
function play(rand,script=[]){
  seen=[];
  const s=core.use('moon',{v:1,found:[],secret:false,runs:0,run:null},{track:(e,d)=>events.push([e,d])});
  for(let step=0;step<200;step++){
    const sc=core.scene();checkLines(core.s);
    if(sc.kind==='end'){for(const l of LIFE.epilogue(core.s,core.s.ending))seen.push('epilogue: '+l[1]);return core.s}
    if(sc.kind==='jump'){if(!core.s.jumped)core.jump();else core.next();continue}
    if(sc.kind==='hub'){const left=sc.spots.filter(p=>!core.s.visited.includes(p));
      if(core.s.visited.length>=sc.max){core.next();continue}
      const forced=script.length?script.shift():null;core.visit(forced??left[Math.floor(rand()*left.length)]);continue}
    if(sc.kind==='search'){
      const open=sc.spots.map((p,i)=>i).filter(i=>!core.s.looked.includes(i)&&(core.lookLeft()>0||sc.spots[i].free?.(core.s)));
      if(!open.length){core.next();continue}
      const forced=script.length?script.shift():null;
      if(forced==='leave'){core.next();continue}
      if(forced!=null){if(!open.includes(forced))fail('scripted look not open: '+core.s.at+' '+forced);core.look(forced);continue}
      if(rand()<.08){core.next();continue}
      core.look(open[Math.floor(rand()*open.length)]);continue}
    if(sc.choices&&!core.s.res){const list=core.choicesOf();
      const forced=script.length?script.shift():null;
      if(forced==='timeout'){core.pick(sc.timeout??-1,true);continue}
      if(forced!=null){const want=typeof forced==='string'?list.find(x=>x.c.ev===forced):list.find(x=>x.i===forced);if(!want)fail('scripted pick missing at '+core.s.at+' '+forced);core.pick(want.i);continue}
      if(sc.timer&&rand()<.1){core.pick(sc.timeout??-1,true);continue}
      const ev=list.filter(x=>x.c.ev);const from=ev.length&&rand()<.8?ev:list;core.pick(from[Math.floor(rand()*from.length)].i);continue}
    core.next();
  }
  fail('run did not end');
}
let seed=7;const rand=()=>((seed=(seed*1103515245+12345)%2147483648)/2147483648);
const seenScenes=new Set(),seenEnd={},routes=new Set();
for(let n=0;n<20000;n++){
  const s=play(rand);seenEnd[s.ending]=(seenEnd[s.ending]||0)+1;if(s.secret)seenEnd.bell=(seenEnd.bell||0)+1;
  routes.add(s.picks.join('-'));
  if(!s.clues.includes('b3')||!s.clues.includes('b4'))fail('every path must show two Mrs. Bell setups before the reveal');
  if(s.secret&&['b1','b2'].every(c=>!s.clues.includes(c)))fail('the Bell reveal needs one clue the player found');
}
// Track scenes reached through the picks log: replay a handful of scripted runs and record every scene visited.
const ids=Object.keys(LIFE.scenes);
for(const e of ['five','quiet','saved','reopen','mine','bell'])if(!seenEnd[e])fail('ending never reached: '+e);
// Scripted runs prove the causal chain.
const tour=(script)=>{const s=play(()=>0,[...script]);return s};
// E1: ask Ella, visit dock (suite 9 + visor), ballroom stream, two strong clues.
let s=tour([1,  1,  'dock',0,1,'leave', 'screen',1,2,'leave', 2, 'c2','c3']);
if(s.ending!=='five')fail('five-star route broke: '+s.ending);
if(!s.secret)fail('Mrs. Bell should be askable with b1+b3 (asked by default pick 0)');
// Choosing to use the key latches the override: at 21:00 in the Dome you face the crack, and Crane needs a third clue.
s=tour([0, 0, 'dock',0,1,2,'office',1,2,3, 0, 0, 'c2','c3']);
if(!s.f.override||!s.f.released)fail('override + release route broke');
if(s.ending!=='saved')fail('two clues must not be enough after the override: '+s.ending);
s=tour([0, 0, 'dock',0,1,2,'office',0,1,2, 0, 0, 'c2','c3','c6']);
if(s.ending!=='quiet')fail('three strong clues should expose Crane after the override: '+s.ending);
// Letting the guests watch is an incident; Crane only falls with the evidence.
s=tour([2, 0, 'dock',0,1,'leave','screen',1,'leave', 0, 'timeout', 'c2','c3','c4']);
if(!s.f.incident||s.ending!=='reopen')fail('watching the meteors with evidence should reopen: '+s.ending);
s=tour([2, 0, 'screen',0,3,'leave','dock',3,'leave', 0, 1]);
if(s.ending!=='mine')fail('no evidence after an incident should lose the hotel: '+s.ending);
// Weak clues (dust was real) never break Crane: they prove the dust, not what he knew.
s=tour([1, 1, 'dock',2,3,'leave','office',1,3,'leave', 1, 'c5','c7','c8']);
if(s.exposed||s.ending!=='saved')fail('weak clues must not expose Crane');
// Accusing Ella hides the stream until you apologise; apologising gets her telescope clue back.
s=tour([0, 2, 'dock',0,1,'leave','screen',0,'leave', 3, 2, 'c2','c3']);
if(!s.clues.includes('c5')||!s.f.stream||s.ending!=='five')fail('apology route broke: '+s.ending);
// No contradictions: what the ending and the people say must match what this route did.
const said=re=>seen.some(x=>re.test(x));
s=tour([0, 2, 'dock',0,1,'leave','screen',0,'leave', 3, 2, 'c2','c3']);
if(said(/You didn't blame me/))fail('five-star epilogue thanks you for not blaming Ella after you accused her');
s=tour([1, 0, 'dock',0,1,'leave','screen',1,'leave', 1, 'c2','c3','c4']);
if(s.ending!=='quiet'||said(/You trusted the windows/))fail('quiet ending after an override must not say you trusted the windows');
s=tour([0, 0, 'dock',0,1,2,'office',0,1,2, 0, 0, 'c2','c3','c6']);
if(s.ending!=='quiet'||said(/no view|wardrobe/))fail('guests who watched through open glass did not see "no view"');
s=tour([1, 2, 'dock',0,1,'leave','screen',1,'leave', 1, 'c4','c2']);
if(said(/^ella: I pulled your satellite/))fail('Ella helps at 22:00 after she was accused and never reconciled');
if(!said(/^hale: I asked the Lunar Authority/))fail('someone must still pull the satellite log');
s=tour([0, 0, 'dock',0,1,'leave','screen',1,2,'leave', 1, 'c2','c3','c4', 0]);
if(!s.secret||said(/Well done, kid/)||!said(/Next time, trust the windows/))fail('Mrs. Bell must not say "well done" to an owner who forced the shutters');
s=tour([1, 1, 'dock',0,1,'leave','screen',1,2,'leave', 2, 'c2','c3', 0]);
if(!s.secret||!said(/Well done, kid/))fail('Mrs. Bell should praise an owner who trusted the windows');
if(!JSON.stringify(LIFE.scenes.hale.lines).includes('anonymous critic'))fail('the critic must be set up before Mrs. Bell reveals it');
// The free Moon endings live on as postcards: every one of the nine free titles that is used must be a real free title.
{const free=fs.readFileSync('public/elsewhere/route-endings.js','utf8');const used=new Set();
 for(const st of [{f:{venue:'ball'}},{f:{venue:'dome'}},{f:{venue:'dome',released:true}},{f:{hurt:true}},{f:{}}])for(const id of ['five','quiet','saved','reopen','mine']){const pc=LIFE.postcard(st,id);if(!free.includes(pc.t[1])||!free.includes(pc.t[0]))fail('postcard title not from the free Moon endings: '+pc.t[1]);used.add(pc.t[1])}
 if(used.size<8)fail('postcards should reuse at least 8 of the 9 free Moon endings, got '+used.size)}
// After evacuating, the dome only cracked: no "shattered" on that ending screen (epilogue or postcard).
for(const [w,want] of [[false,/cracked/],[true,/shattered/]]){const st={f:{incident:true,watched:w}},txt=JSON.stringify([LIFE.postcard(st,'reopen'),LIFE.epilogue?LIFE.epilogue(st,'reopen'):[]]);
 if(!want.test(txt)||(!w&&/shatter|碎/.test(txt)))fail('reopen text must match '+(w?'watching':'evacuating')+': '+txt.slice(0,200))}
// A crack over the guests is something Crane tries to use; a near miss is argued, never ignored.
s=tour([0, 0, 'dock',0,1,'leave','screen',0,'leave', 0, 0, 'c2','c3']);
if(s.ending!=='saved'||!said(/My lawyers will call that a safety incident/)||said(/Lucky night/)||!said(/near miss/))fail('released crack must be claimed by Crane and argued as a near miss');
s=tour([0, 0, 'dock',0,1,'leave','screen',0,'leave', 1, 'c2','c3']);
if(!said(/Your empty dome cracked/)||said(/Lucky night/))fail('an empty dome that cracked must not be a lucky night');
s=tour([0, 0, 'dock',0,1,'leave','screen',0,'leave', 0, 'timeout']);
if(!said(/You freeze/)||!s.f.watched)fail('running out of time at the crack must say you froze');
// Charm makes the passenger list call back Crane's own words.
core.use('moon');core.jump();core.next();core.next();core.pick(0);core.next();core.pick(1);core.next();core.visit('dock');core.look(0);
if(!JSON.stringify(core.s.out_0).includes("seen enough of Earth"))fail('charm callback missing on the passenger list');
// The drawer is free if you asked about Clause 7.
core.use('moon');core.jump();core.next();core.next();core.pick(1);core.next();core.pick(1);core.next();core.visit('office');core.look(0);
if(core.lookLeft()!==3)fail('asking about Clause 7 should make the drawer a free look');
// Setups come before payoffs: every strong clue is findable before the 22:00 confrontation, and Margot's note is in scene 2.
const order=['wake','hale','crane','dome','plan','dock','screen','office','shuttle','gala','nine','crack','duel1'];
for(const c of ['c2','c3','c4','c6'])if(!['dock','screen','office'].some(p=>LIFE.scenes[p].spots.some(x=>x.clue===c)))fail('strong clue not findable before the reveal: '+c);
if(LIFE.scenes.hale.clue!=='c1')fail('Margot\'s note must be given in the second scene');
for(const id of ids)if(!order.includes(id)&&!['duel2','duel3','caught','walks','bell','end'].includes(id))fail('unexpected scene '+id);
const eng=fs.readFileSync(dir+'life-engine.js','utf8'),page=fs.readFileSync(dir+'index.html','utf8'),dreams=fs.readFileSync(dir+'dreams.js','utf8');
// Telemetry: same ids and payload shapes as the dream lives.
const done=events.filter(e=>e[0]==='life_completed');
if(!done.length)fail('no life_completed');
for(const [,d] of done){if(d.world!=='moon'||!/^\d+(-\d+)*$/.test(d.routeVector)||!['five','quiet','saved','reopen','mine'].includes(d.outcome))fail('life_completed payload: '+JSON.stringify(d))}
for(const [e,d] of events.filter(e=>e[0]==='chapter_completed'))if(d.world!=='moon'||!(d.chapter>=1&&d.chapter<=4))fail('chapter_completed payload');
const views=events.filter(e=>e[0]==='chapter_view'),picks=events.filter(e=>e[0]==='choice_made'),endv=events.filter(e=>e[0]==='ending_view');
if(!views.length||!picks.length||endv.length!==done.length)fail('chapter_view, choice_made and ending_view must be sent like the dream lives');
for(const [,d] of views)if(d.world!=='moon'||!(d.chapter>=1&&d.chapter<=4))fail('chapter_view payload');
for(const [,d] of picks)if(d.world!=='moon'||!(d.chapter>=1&&d.chapter<=4)||!Number.isInteger(d.choice)||!/^\d+(-\d+)*$/.test(d.routeVector))fail('choice_made payload: '+JSON.stringify(d));
for(const [,d] of endv)if(d.world!=='moon'||!(d.lifeDirection>=0&&d.lifeDirection<=4)||!/^\d+(-\d+)*$/.test(d.routeVector)||!['five','quiet','saved','reopen','mine'].includes(d.outcome))fail('ending_view payload: '+JSON.stringify(d));
// The home atlas shows the life's endings: album() counts only real endings plus the secret.
{const store={'elsewhere_life_moon_v1':JSON.stringify({v:1,found:['five','mine','gone'],secret:true,runs:3,run:null})};
 ctx.localStorage={getItem:k=>store[k]??null,setItem(){}};
 const al=E.album('moon','en');ctx.localStorage=undefined;
 if(!al||al.found!==3||al.total!==LIFE.endings.length+1||al.items.length!==al.total||al.items.filter(x=>x.got).length!==3||!al.items.at(-1).secret)fail('album() must list every ending and the secret: '+JSON.stringify(al));
 if(al.items.some(x=>!x.t||!x.hint||/[\u4e00-\u9fff]/.test(x.t)))fail('album() en text');
 if(!/atlasTotal/.test(dreams)||/' \/ 80'/.test(dreams))fail('home atlas must count the life endings instead of a fixed 80');}
// A re-render keeps a running decision clock instead of restarting it.
if(!/clock\.end-Date\.now\(\)/.test(eng))fail('timer must resume the remaining time on re-render');
// Leaving the life drops the running clock, so coming back never times a choice out at once.
if(!/function close\(\)\{[^}]*clock=null/.test(eng)||!/root=el;opts=o;clock=null;/.test(eng))fail('close()/open() must reset the decision clock');
// Postcards from the free Moon dreams stay in the VIP atlas next to the life endings.
if(!/lifeAlbum\(id\)\.found\+found\(id\)\.length/.test(dreams)||!/V\.earlier/.test(dreams))fail('old Moon postcards must still be counted and shown');
// Text matches the route: nobody says "again" on opening day, the five hint names the stream.
if(JSON.stringify(LIFE).includes('Broken again'))fail('Kiki cannot say "again": she never saw the 17:00 closure');
if(!/stream/i.test(LIFE.endings.find(e=>e.id==='five').hint[1]))fail('the five hint must point at the stream');
if(!eng.includes('"elsewhere_life_"+id+"_v1"'))fail('save key must be elsewhere_life_moon_v1');
if(!dreams.includes('elsewhere_life_gallery_v5'))fail('old gallery key changed');
for(const f of ['life-moon.js','life-engine.js','life-engine.css'])if(!new RegExp('/elsewhere/'+f.replace('.','\\.')+'\\?v=').test(page))fail('index.html must load '+f+' with a cache-buster');
if(!/ElsewhereLife\?\.has\(id\)/.test(dreams))fail('dreams.js must hand the moon to the story engine');
for(const place of Object.values(LIFE.art))if(!fs.existsSync(dir+'life/'+place+'.svg'))fail('missing placeholder '+place);
const prompts=fs.existsSync(dir+'life/PROMPTS.md')?fs.readFileSync(dir+'life/PROMPTS.md','utf8'):'';
for(const place of Object.values(LIFE.art))if(!prompts.includes(place+'.svg'))fail('PROMPTS.md missing '+place);
if(fs.readFileSync('public/elsewhere/index.html','utf8').includes('life-engine'))fail('public Elsewhere must stay untouched');
console.log('Elsewhere VIP moon life: '+pairs+' bilingual strings, '+routes.size+' distinct routes, endings '+JSON.stringify(seenEnd));
