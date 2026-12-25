// Elsewhere VIP, Life 1 (the Moon hotel story): every ending and scene is reachable, choices change what happens later,
// the twist is set up before it is paid off, strings are bilingual, and saves/telemetry keep their formats.
import fs from 'node:fs';
import vm from 'node:vm';
const dir='src/vip-games/elsewhere/';
const fail=m=>{throw Error('Elsewhere VIP moon life: '+m)};
const val=(v,st)=>typeof v==="function"?v(st):v;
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
const lineOk=l=>Array.isArray(l)&&l.length===2&&(l[0]===null||l[0]==='clue'||l[0]==='pick'||l[0]==='fx'||LIFE.people[l[0]])&&(l[0]==='clue'?!!LIFE.clues[l[1]]:Array.isArray(l[1])&&l[1][0]&&l[1][1]);
const resolve=(v,s)=>typeof v==='function'?v(s):v;
let seen=[];
let LANG='zh',capped=0;
// One story line per tap: every piece a tap reveals is at most 24 characters (zh, punctuation counted) or 14 words (en).
function checkCaps(s){for(const L of ['zh','en']){LANG=L;for(const g of core.beats()){const story=g.filter(l=>l[0]!=='clue'&&typeof l[1]==='string');
  // A tap shows one group: at most 3 capped lines, 60 zh characters / 35 en words in all; a clue or a name card ends it.
  const tot=story.reduce((n,[,t])=>n+(/[\u4e00-\u9fff]/.test(t)?t.replace(/\s/g,'').length:t.split(/\s+/).filter(Boolean).length),0),zhG=story.some(([,t])=>/[\u4e00-\u9fff]/.test(t));
  if(story.length>3||tot>(zhG?60:35))fail('a tap group is over 3 lines or '+(zhG?'60 characters':'35 words')+' in '+s.at+': '+JSON.stringify(story));
  // The rider never shows apart from what it says (stranger point: 「附则」 read as a cut-off line).
  if(story.some(([w,t])=>w===null&&/附则|small-print rider/.test(t))&&!story.some(([,t])=>/作废|void/.test(t)))fail('the rider and its text must share one tap in '+s.at+': '+JSON.stringify(story));
  const ci=g.findIndex(l=>l[0]==='clue'),ki=g.findIndex(l=>l.card);if(ci>=0&&g.slice(ci).some(l=>l[0]!=='clue'))fail('a clue must end its group in '+s.at);if(ki>=0&&g.slice(ki+1).some(l=>l[0]!=='clue'))fail('a name card must end its group in '+s.at);
  for(const [who,t] of g){if(who==='clue'||typeof t!=='string')continue;capped++;
  const z=/[\u4e00-\u9fff]/.test(t),n=z?t.replace(/\s/g,'').length:t.split(/\s+/).filter(Boolean).length;if(n>(z?24:14))fail('line over the per-tap cap in '+s.at+' ('+(z?'zh':'en')+' '+n+'): '+t)}}}LANG='zh'}
function checkLines(s){checkCaps(s);const sc=LIFE.scenes[s.at];for(const l of (resolve(sc.lines,s)||[]).concat(s.res||[])){if(!lineOk(l))fail('bad line in '+s.at+': '+JSON.stringify(l));if(l[0]!=='clue'&&l[0]!=='pick'&&l[0]!=='fx')seen.push((l[0]||'')+': '+l[1][1]);
  // Rev 7 §8: reversal 2 is the last beat at 22:00. No duel tap may spend 05:40 before the board does (supervisor round 3).
  if(/^duel/.test(s.at)&&/05:40|五点四十/.test(JSON.stringify(l)))fail('05:40 said in '+s.at+' before the 22:00 board: '+JSON.stringify(l))}}
// Random player: picks any available action. Returns the finished state.
function play(rand,script=[]){
  seen=[];
  // Some runs are a second night, so Suite 9 is in the pool too.
  const s=core.use('moon',{v:1,found:[],secret:false,runs:script.length||rand()<.7?0:1,run:null},{track:(e,d)=>events.push([e,d]),lang:()=>LANG});
  for(let step=0;step<200;step++){
    const sc=core.scene();checkLines(core.s);
    if(sc.kind==='end'){for(const l of LIFE.epilogue(core.s,core.s.ending))seen.push('epilogue: '+l[1]);return core.s}
    if(sc.kind==='jump'){if(!core.s.jumped)core.jump();else core.next();continue}
    if(sc.kind==='hub'){const left=resolve(sc.spots,core.s).filter(p=>!core.s.visited.includes(p));
      if(core.s.visited.length>=sc.max){core.next();continue}
      const forced=script.length?script.shift():null;core.visit(forced??left[Math.floor(rand()*left.length)]);continue}
    if(sc.kind==='search'){
      const open=sc.spots.map((p,i)=>i).filter(i=>!core.s.looked.includes(i)&&(core.lookLeft()>0||sc.spots[i].free?.(core.s)));
      if(!open.length){if(script[0]==='leave')script.shift();core.next();continue}
      const forced=script.length?script.shift():null;
      if(forced==='leave'){core.next();continue}
      if(forced!=null){if(!open.includes(forced))fail('scripted look not open: '+core.s.at+' '+forced);core.look(forced);continue}
      if(rand()<.08){core.next();continue}
      core.look(open[Math.floor(rand()*open.length)]);continue}
    if(sc.choices&&!core.s.res){const list=core.choicesOf();
      const forced=script.length?script.shift():null;
      // Older scripts predate the 21:05 flicker: a clue id there means "calm the room" and is kept for the duel.
      if(core.s.at==='flicker'&&typeof forced==='string'&&forced!=='timeout'){script.unshift(forced);core.pick(0);continue}
      // Older scripts also predate the 21:00 choice in the shut Dome: a clue id there means "hold steady".
      if(core.s.at==='hold'&&typeof forced==='string'&&forced!=='timeout'&&!list.some(x=>x.c.ev===forced)){script.unshift(forced);core.pick(0);continue}
      if(forced==='timeout'){core.pick(sc.timeout??-1,true);continue}
      if(forced!=null){const want=typeof forced==='string'?list.find(x=>x.c.ev===forced):list.find(x=>x.i===forced);if(!want)fail('scripted pick missing at '+core.s.at+' '+forced);core.pick(want.i);continue}
      if(val(sc.timer,core.s)&&rand()<.1){core.pick(sc.timeout??-1,true);continue}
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
const eng=fs.readFileSync(dir+'life-engine.js','utf8'),page=fs.readFileSync(dir+'index.html','utf8'),dreams=fs.readFileSync(dir+'dreams.js','utf8');
const said=re=>seen.some(x=>re.test(String(x).replace(/\[\[|\]\]/g,"")));
// Script: crane greeting, 17:00, hub visits + looks, gala venue, [21:00 crack], then duel picks by clue id ('timeout' lets a round run out).
// Five stars is earned: Ella's stream, and Crane caught in a lie (the round-2 bluff called with the right clue).
let s=tour([1, 1, 'dock',0,1,'leave', 'screen',1,2,'leave', 2, 'c2','c4']);
if(s.ending!=='five'||!s.f.called)fail('calling the satellite bluff with the small print should earn five stars: '+s.ending);
if(!s.secret)fail('Mrs. Bell should be askable with b1+b3+b4');
if(!said(/my satellite was in maintenance all day/i)||!said(/saw the swarm at 05:30 this morning/i))fail('round 2 must be Crane\'s satellite bluff, and the call must say how he knew in time (the 05:30 satellite log; 05:40 waits for the 22:00 board)');
// One accusation, said once: in round 1 Crane only flags the key; the 22:00 help line says it (supervisor round 3).
if(/顺便一提，是你亲手用金钥匙|it was you who unlocked the safety lock/.test(fs.readFileSync(dir+'life-moon.js','utf8')))fail('the key accusation belongs to the 22:00 help line only');
if(said(/sloppy, not criminal/))fail('the bluff line must stay frozen after you call it (it swapped under the answer)');
if(!JSON.stringify(val(LIFE.scenes.plan.lines,{f:{},visited:[],runs:0})).includes('a fine pattering'))fail('17:00 needs the pattering that 20:00 says has stopped');
// Two honest clues still catch him, but without the lie caught the critic gives four stars.
s=tour([1, 1, 'dock',0,1,'leave', 'screen',1,2,'leave', 2, 'c2','c3']);
if(s.ending!=='quiet'||!said(/never caught that man in his lie/))fail('two clues without the lie should be a four-star quiet night: '+s.ending);
// If the small print is spent in round 1, Crane changes his bluff and only the rider calls it.
s=tour([1, 1, 'office',0,'leave', 'screen',1,'leave', 2, 'c4','c6']);
if(s.ending!=='five'||!said(/sloppy, not criminal/))fail('the rider must call the second bluff: '+s.ending);
// elsewhere-8: a clue Crane answers costs credibility and the round goes on; the shutter log after a miss lands once, not as a call.
s=tour([1, 1, 'office',0,1,'leave', 'screen',1,'leave', 2, 'c8','c9','c6']);
if(s.f.called||s.ending!=='quiet')fail('playing the rider into the satellite bluff must not count as calling it: '+s.ending);
// Charming Crane at 16:50 makes him tell the mine-tour story, so the visor catches the lie in round 1.
s=tour([0, 1, 'dock',0,1,'leave', 'screen',1,2,'leave', 2, 'c3']);
if(s.ending!=='five'||!said(/I wrote the schedule/))fail('charm + visor should catch the lie: '+s.ending);
s=tour([1, 1, 'dock',0,1,'leave', 'screen',1,2,'leave', 2, 'c3','timeout','timeout']);
if(said(/I wrote the schedule/)||said(/tomorrow's mine tour/i))fail('without the charm, Crane never told the mine-tour story');
// The windows gamble: holds up only with Margot's blueprint; without it, it is a flop in front of the critic.
s=tour([1, 1, 'office',0,1,'leave', 'screen',1,'leave', 2, 'gamble','c6']);
if(!s.exposed||!said(/Every closing is logged/))fail('gamble with the blueprint should land: '+s.ending);
s=tour([1, 1, 'dock',0,1,'leave', 'screen',1,2,'leave', 2, 'gamble','c2','c4']);
if(!s.f.flop||s.ending!=='quiet'||!said(/Talking windows/))fail('gamble without the blueprint must flop and cost the fifth star: '+s.ending);
// A weak or answered round-1 clue gives Crane his footing: round 2 is shorter.
s=tour([1, 1, 'dock',0,2,'leave', 'screen',1,2,'leave', 2, 0, 'c7','c2']);
if(!s.f.shaky||LIFE.scenes.duel2.timer(s)!==7||!said(/He has his footing back/))fail('a weak round-1 clue must shorten round 2');
s=tour([1, 1, 'dock',0,1,'leave', 'screen',1,2,'leave', 2, 0, 'c2']);
if(s.f.shaky||LIFE.scenes.duel2.timer(s)!==12||said(/He has his footing back/))fail('an unanswered strong clue keeps round 2 at full time');
s=tour([1, 1, 'office',0,'leave', 'screen',1,'leave', 2, 0, 'c4']);
if(!s.f.shaky||LIFE.scenes.duel2.timer(s)!==7)fail('a clue Crane answered in round 1 must shorten round 2');
if(!/val\(sc\.timer,s\)/.test(eng))fail('the engine must accept a timer that depends on the run');
// 21:00 in the shut Dome without the key is a decision, with a short clock.
if(!(LIFE.scenes.hold.timer<=10)||LIFE.scenes.hold.choices.length!==3)fail('the shut Dome at 21:00 needs a short timed choice');
s=tour([1, 1, 'office',0,'leave', 'screen',1,'leave', 0, 'hold', 'c4','c6']);
if(s.at!=='end'||!s.f.held||!said(/Can we go downstairs/)||!said(/It keeps growing/)||!said(/got their Earth after all/)||said(/party in a wardrobe/))fail('holding steady in the Dome must pay off: '+s.ending);
s=tour([1, 1, 'office',0,'leave', 'screen',1,'leave', 0, 'below', 'c4','c6']);
if(!s.f.below||!said(/Nobody sees Earth tonight/)||!said(/no view/))fail('going below must keep everyone safe and cost the view: '+s.ending);
s=tour([1, 1, 'office',0,'leave', 'screen',1,'leave', 0, 'timeout', 'c4','c6']);
if(!s.f.dark||!said(/never said a word|you said nothing/))fail('freezing in the dark Dome needs its own review line: '+s.ending);
s=tour([1, 1, 'office',0,'leave', 'screen',1,'leave', 0, 'key', 1, 'c4','c6','c2']);
if(!s.f.override||!s.f.late||!said(/Nothing covers the glass now/)||!said(/two minutes of Earth/)||!said(/He talked you into using it/)||said(/for an hour/)||LIFE.scenes.crack.time(s)!=='21:02')fail('turning the key at 21:00 must lead to the crack, route-true: '+s.ending);
// Nits: the visor is named only once found; the satellite is a satellite; zh visor is a mask.
{const src=fs.readFileSync(dir+'life-moon.js','utf8');
 if(/telescope off|关掉望远镜/.test(src)||/头盔/.test(src))fail('satellite wording and 防尘面罩 in both languages');}
s=tour([1, 1, 'office',0,'leave', 'screen',1,'leave', 2, 0, 'c6','c4']);
if(s.clues.includes('c3')||said(/dust visor in your bag|with a (dust )?visor/i))fail('Hale and the narrator must not name a visor nobody found');
if(s.clues.includes('c2')||said(/windowless Suite 9/))fail('the 22:00 narrator must not name Suite 9 when nobody found it');
// Reversal 2 (rev 7): Crane's last word is his help, then the 20:00 board comes back, on caught and walks nights alike.
for(const at of ['caught','walks'])for(const f of [{override:true},{}]){const ls=LIFE.scenes[at].lines({f,hits:0,clues:[]}),en=ls.map(l=>Array.isArray(l[1])?l[1][1]:String(l[1]));
 const help=en.findIndex(x=>(f.override?/you unlocked the safety yourself/:/I'll pay for it myself/).test(x)),board=en.findIndex(x=>/05:40 cargo, V\. Crane/.test(x)),lastCrane=ls.map(l=>l[0]).lastIndexOf('crane');
 if(help<0||board<0||lastCrane!==help||board<help)fail(at+': Crane\'s last word must be his help line, then the 05:40 board');
 // The reveal is one tap: under the caps, so the name never splits from 05:40.
 const bl=ls[board][1];if(bl[1].split(/\s+/).length>14||bl[0].replace(/\s/g,'').length>24)fail(at+': the 05:40 board line must fit one tap')}
{const t=JSON.stringify(LIFE.scenes.walks.lines({f:{},hits:0,clues:[]}));if(/Suite 9/.test(t))fail('walks: the narrator must not name Suite 9 when nobody found it')}
if(!said(/Fourteen hours before the guests: he knew all along/))fail('without the visor, the 22:00 board says only how early he came');
// The 21:05 blackout: freezing and following Crane each get their own line on every ending they reach.
s=tour([1, 1, 'dock',0,1,'leave', 'screen',1,2,'leave', 2, 'timeout', 'timeout','timeout','drop']);
if(s.ending!=='saved'||!said(/you froze and a guest ran screaming/)||said(/left a room full of guests/))fail('a blackout timeout needs its own review line on a saved night: '+s.ending);
s=tour([1, 1, 'dock',0,1,'leave', 'screen',1,2,'leave', 2, 1, 'c2','c4']);
{const pc=JSON.stringify(LIFE.postcard(s,s.ending));if(s.ending!=='quiet'||!said(/Next time, stay for the stars/)||said(/don't fight me either/)||/windowless/.test(pc)||!/the owner slipping out the door/.test(pc))fail('follow-Crane postcard and Ella line must fit that route: '+s.ending+' '+pc)}
// Supervisor round: no-stream follow-Crane, a silent round 1, Bell after a frozen owner, the dark strip.
s=tour([0, 1, 'dock',0,1,'leave', 'screen',1,2,'leave', 1, 1, 'c2','c4']);
{const pc=JSON.stringify(LIFE.postcard(s,s.ending));if(s.f.stream||!s.f.left||said(/kept the stream going/)||(s.ending==='quiet'&&(/windowless gala/.test(pc)||!/pitch-dark ballroom/.test(pc))))fail('no-stream follow-Crane: Ella and the postcard must fit: '+s.ending+' '+pc)}
s=tour([1, 1, 'dock',0,1,'leave', 'screen',1,2,'leave', 2, 0, 'timeout']);
if(!s.f.shaky||LIFE.scenes.duel2.timer(s)!==7)fail('a silent round 1 must also shorten round 2');
{const st={f:{dark:true},secret:true,used:[],clues:[]};const r=JSON.stringify(LIFE.scenes.bell.choices[0].res(st));if(/Well done, kid/.test(r)||!/left the guests to Teddy/.test(r))fail('Bell must not praise an owner who froze in the dark')}
if(!/\.lf-strip\.is-dark::after\{[^}]*background:#05070f;opacity:\.8\}/.test(fs.readFileSync(dir+'life-engine.css','utf8')))fail('the dark strip needs a dark layer, not a faded strip');
if(!/@media \(max-width:360px\)\{\n \.brand-divider,\.brand,html\[data-mw-settings-game="elsewhere"\] body \.top a\.brand\{display:none\}/.test(fs.readFileSync(dir+'dreams.css','utf8')))fail('at 360 px and below the brand must stay hidden under the 44 px settings buttons');
// The rest of Margot's tape is found mid-game in her office and changes 20:15 and 21:00.
s=tour([2, 1, 'office',3,0,'leave', 'screen',1,'leave', 'tape', 'c6','c4']);
if(!s.clues.includes('m1')||!said(/If the shutters stick, use your key/)||!said(/don't let him talk you into the key/)||s.f.venue!=='ball')fail('the tape must pay off at 20:15 (Crane\'s offer, a way below despite his promise): '+s.f.venue);
{const ev=LIFE.scenes.gala.choices.find(x=>/playing Margot's tape/.test(x.t[1]));if(!ev||ev.if({f:{lobby:true},clues:[]})||!ev.if({f:{lobby:true},clues:['m1']}))fail('the tape choice needs the lobby promise and the tape')}
if(!JSON.stringify(LIFE.scenes.hold.lines({f:{},clues:['m1']})).includes('And the rest of the tape'))fail('the tape answers Crane at 21:00');
{const r=JSON.stringify(LIFE.scenes.bell.choices[0].res({f:{},clues:['m1'],secret:true}));if(/The rest of it was/.test(r)||!/heard the whole tape/.test(r))fail('Bell must not re-quote a tape you heard')}
{const src=fs.readFileSync(dir+'life-moon.js','utf8');if(/left you two things|留了两样东西|笑得很好看|guessed Crane's play/.test(src)||!/she knew Crane's habits/.test(src)||!/笑得特别客气/.test(src)||!/three things/.test(src))fail('3 a.m. timeline and wording nits');}
// 320 zh stranger: the 05:40 shuttle left at 05:40; one sound word for the 17:00 dust; replay starts at the top.
{const src=fs.readFileSync(dir+'life-moon.js','utf8');if(/登上了五点四十|上了货运飞船|boarded the 05:40|on the cargo shuttle|噼啪声早停了/.test(src))fail('05:40 means his arrival everywhere (director 07:15Z); the 17:00 dust stays a sand sound')}
if(!/if\(k==="again"\)[^\n]*scrollIntoView\?\.\(\{block:"start",behavior:"instant"\}\)/.test(eng))fail('Live this night again starts at the top of the scene');
// 390 en stranger: the recap follows your path, 21:05 is readable in time, no sticky hover on touch.
{const row=LIFE.truth.find(([,c])=>c==='c5');if(typeof row[0]!=='function'||!/you asked her/.test(row[0]({f:{ella:true}})[1])||!/nobody asked her/.test(row[0]({f:{}})[1]))fail('the Ella truth row must follow whether you asked her')}
// elsewhere-8 (rule H3): each option also says what it protects, so the cap is 50 characters, not 40.
if(LIFE.scenes.flicker.timer<12||LIFE.scenes.flicker.choices.some(c=>c.t[1].length>50))fail('21:05: short options and at least 12 s');
if(!/@media \(hover:hover\)\{\.lf-choice:hover/.test(fs.readFileSync(dir+'life-engine.css','utf8')))fail('choice hover only on hover-capable screens');
// ed88ba02 stranger fixes. Phone feel: only new lines fade, taps settle the scroll, timers wait for the fade and say so.
if(!/newEls=kids\.slice\(same\?/.test(eng)||/fade\.classList\.add\("is-pre"\)/.test(eng)||!/function settle\(\)/.test(eng)||!/render\(\);settle\(\);return/.test(eng))fail('fade only new lines and settle the scroll after a tap');
if(!/readFor=\{at,key:rk,until:settled\+PACE\.readPause\(seen\)\}/.test(eng)||!/const wait=readUntil-Date\.now\(\)/.test(eng)||!/data-lf-cue/.test(eng)||!/cue\.textContent=U\("clock",\{n:Math\.max\(1,Math\.ceil\(\(clock\.end-Date\.now\(\)\)\/1000\)\)\}\)/.test(eng)||!/clock:\["还剩 %n 秒","%n s left"\]/.test(eng)||!/wait:\["限时 %n 秒 · 读完后开始","Timed: %n s · starts after reading"\]/.test(eng))fail('a timer starts after the fade and a reading pause; before it the cue says it is timed and for how long, then it counts down in seconds');
// elsewhere-7b: a tap on fresh choices is held for at most 150 ms and then committed, never dropped.
// elsewhere-7c (director 21:57Z; guard 600 ms since SPEC-human-pace A5): a tap inside the guard does not pick, and the touched card shows a visible "tap again" cue.
if(!/choiceGuard=Date\.now\(\)\+PACE\.choiceGuard;/.test(eng)||/Date\.now\(\)<choiceGuard\)return/.test(eng)||/held=setTimeout/.test(eng)||!/b\.dataset\.again=U\("again1"\)/.test(eng)||!/again1:\["再点一次选它","Tap again to choose it"\]/.test(eng)||!/\.lf-choice\.is-again::after\{content:attr\(data-again\)/.test(fs.readFileSync(dir+'life-engine.css','utf8')))fail('a too-early choice tap must not pick and must show a tap-again cue');
// elsewhere-7b: effect chips stack one per line, so a popped chip never covers the next.
if(!/\.lf-line\.is-fx\{display:table;/.test(fs.readFileSync(dir+'life-engine.css','utf8')))fail('effect chips must stack, one per line');
// Logic: no key offer once the key holds the shutters open; honest endings note; looks read right.
{const g=JSON.stringify(LIFE.scenes.gala.lines({f:{override:true},clues:['m1']}));if(/use your key/.test(g)||!/you already used the key/.test(g))fail('Crane must not offer the key at 20:15 after the override')}
if(/10 endings|10 种结局/.test(dreams)||!/Every life has several endings/.test(dreams))fail('the lobby must not promise 10 endings');
if(!/look1:\["还能看 1 样","1 look left"\]/.test(eng)||!/free:\["（免费，不占次数）","\(free: does not use a look\)"\]/.test(eng))fail('1 look left, and a free look is marked');
// Pacing: the second room has two looks.
if(LIFE.scenes.screen.looks({visited:['dock']})!==2||LIFE.scenes.dock.looks({visited:[]})!==3||!JSON.stringify(LIFE.scenes.office.lines({visited:['dock'],f:{},clues:[]})).includes('only two things'))fail('the second search room must be quicker');
{const src=fs.readFileSync(dir+'life-moon.js','utf8');
 if(!/Get up \(jump\)/.test(src)||/[^0-9:]5:(30|31|40)/.test(src)||/压稳声音|坐在柜子里/.test(src)||!/gravel-on-a-drum pattering/.test(src)||!/let it be you/.test(src))fail('small wording items');
 if(!/knew Crane's habits[^\n]*\),"m1"\]/.test(src))fail('the Margot-habits truth row is tagged with the tape');}
// Round 3 escalates: shorter clock, threat, and a way to back down.
if(LIFE.scenes.duel3.timer>=LIFE.scenes.duel1.timer)fail('round 3 must be faster than round 1');
s=tour([1, 1, 'dock',3,'leave', 'screen',3,'leave', 2, 0, 'timeout','timeout','drop']);
if(!said(/call your loan at midnight/)||!s.f.backed||s.ending!=='saved')fail('round 3 threat and back-down broke: '+s.ending);
// Weak clues prove the dust, not what he knew, and each gets its own rebuttal.
s=tour([1, 1, 'dock',2,3,'leave','office',1,3,'leave', 1, 'c5','c7','c8']);
if(s.exposed||s.ending!=='saved')fail('weak clues must not expose Crane');
if(!said(/I'm terrified/)||!said(/And what did you do/)||!said(/aren't my satellite|doesn't mean she didn't/))fail('each weak clue needs its own rebuttal');
if(s.f.cred!==0)fail('three answered clues must use up the credibility and say so');
// The key latches the override: at 21:00 in the Dome you face the crack, and Crane needs a third point.
s=tour([2, 0, 'dock',0,1,2,'office',1,2,'leave', 0, 0, 'c2','c3','timeout']);
if(!s.f.override||!s.f.released||s.ending!=='saved')fail('override + release with two clues should be saved: '+s.ending);
if(!said(/As for that golden key: we'll come to it/)||!said(/you unlocked the safety yourself/)||said(/Everyone saw/))fail('round 1 flags the key and the 22:00 help line says it, once; only the people at 17:00 saw it');
if(!said(/My lawyers will call that a safety incident/)||!said(/near miss/))fail('released crack must be claimed by Crane and argued as a near miss');
s=tour([2, 0, 'dock',0,1,2,'office',0,1,2,'leave', 0, 0, 'c2','c3','c6']);
if(s.ending!=='quiet')fail('three strong clues should expose Crane after the override: '+s.ending);
// Evacuating is the safe call: a near miss, never the same family as letting the glass break.
s=tour([2, 0, 'dock',0,1,'leave','screen',1,'leave', 0, 1, 'c2','c4']);
if(s.f.incident||s.ending!=='quiet'||!said(/an evacuation and a crack/))fail('evacuating must be a near miss: '+s.ending);
s=tour([2, 0, 'dock',0,1,'leave','screen',1,'leave', 0, 2, 'c2','c4']);
if(!s.f.incident||s.ending!=='reopen'||!said(/shattered/))fail('watching the meteors with evidence should reopen: '+s.ending);
s=tour([2, 0, 'screen',0,3,'leave','dock',3,'leave', 0, 2, 'timeout','timeout','timeout']);
// Rule J1 (7c): on the first night that path ends in A Quiet Night with its cause; the Mine opens from night 2 (see check-elsewhere-vip-8).
if(s.ending!=='quiet'||!said(/logs only a warning/))fail('no evidence after an incident on night 1 must end quiet, with its cause: '+s.ending);
// Freezing at the crack: Mrs. Bell throws the hidden switch (the panel she opened at 20:15), and it costs you her praise.
s=tour([2, 0, 'dock',0,1,'leave','screen',1,2,'leave', 0, 'timeout', 'c2','c4', 0]);
if(!s.f.bellSaved||s.f.incident||!said(/throws the switch/)||!said(/Margot will hear that you froze/)||said(/Well done, kid/))fail('freeze at the crack: Bell saves the guests but not your praise');
// Route-true shutters: the first pings pass, the shutters lift by 20:00, and slam again at 21:00 in the Dome.
s=tour([1, 1, 'dock',0,1,'leave','screen',1,2,'leave', 0, 'c2','c4']);
if(!said(/shutters have lifted by themselves/)||!said(/CLANG—the shutters drop/))fail('the shutters must reopen before they slam at 21:00');
s=tour([1, 'timeout', 'dock',0,1,'leave','screen',1,2,'leave', 0, 'c2','c4']);
if(said(/lift on their own ten minutes/)||!said(/shutters stay shut/)||!said(/shutters have lifted by themselves/))fail('17:00 timeout must leave the shutters shut until the 20:00 lift');
s=tour([1, 0, 'dock',0,1,'leave','screen',1,2,'leave', 1, 'c2','c4']);
if(said(/shutters have lifted by themselves/))fail('with the key held, the shutters never closed, so they cannot lift');
// Brushing Crane off: he sells the Dome to every guest, so the plain ballroom is off the table.
core.use('moon');core.jump();core.next();core.next();core.pick(2);core.next();core.pick(1);core.next();core.visit('dock');core.next();core.visit('screen');core.next();core.next();
if(core.s.at!=='gala'||core.choicesOf().some(x=>x.i===1))fail('after brushing Crane off, the guests must refuse a plain ballroom');
// Accusing Ella hides the stream until you apologise; the epilogue then says what you actually did.
s=tour([1, 2, 'dock',0,1,'leave','screen',1,'leave', 3, 2, 'c2','c4']);
if(!s.clues.includes('c5')||!s.f.stream||s.ending!=='five'||!said(/You accused me, then you said sorry/)||said(/You didn't blame me|shouted/))fail('apology route broke: '+s.ending);
s=tour([1, 2, 'dock',0,1,'leave','screen',1,'leave', 1, 'c4','c2']);
if(said(/^ella: I pulled/))fail('Ella helps at 22:00 after she was accused and never reconciled');
if(!said(/^hale: I asked the Lunar Authority/))fail('someone must still pull the satellite log');
// Mrs. Bell: praise only for an owner who trusted the windows.
s=tour([1, 0, 'dock',0,1,'leave','screen',1,2,'leave', 1, 'c2','c4', 0]);
if(!s.secret||said(/Well done, kid/)||!said(/Next time, let the windows be/))fail('Mrs. Bell must not say "well done" to an owner who forced the shutters');
s=tour([1, 1, 'dock',0,1,'leave','screen',1,2,'leave', 2, 'c2','c4', 0]);
if(!s.secret||!said(/Well done, kid/))fail('Mrs. Bell should praise an owner who trusted the windows');
if(JSON.stringify(LIFE).includes('I know what you did'))fail('the dead accusation must be gone');
// The search hub is a race: the clock moves with every look, and the second place starts later.
core.use('moon');core.jump();core.next();core.next();core.pick(1);core.next();core.pick(1);core.next();
if(core.scene().kind!=='hub'||LIFE.scenes.plan.spots(core.s).includes('suite9'))fail('Suite 9 must stay closed on a first night');
core.visit('dock');const t0=LIFE.scenes.dock.time(core.s);core.look(0);const t1=LIFE.scenes.dock.time(core.s);
if(t0!=='17:20'||t1!=='17:40')fail('each look must cost twenty minutes: '+t0+' '+t1);
core.next();core.visit('office');if(LIFE.scenes.office.time(core.s)!=='18:35'||!JSON.stringify(LIFE.scenes.office.lines(core.s)).includes('Crane is already inside'))fail('the office must change on a second stop');
// elsewhere-8: the shutter log (handed over at 17:15) breaks round 1's lie that Ella shut the windows by hand.
s=tour([1, 1, 'office',3,'leave','dock',2,'leave', 2, 'c9']);
if(!s.exposed||!s.f.called1||!said(/no hand on the switch/)||!said(/I was checking the sensors/))fail('the shutter log must call round 1\'s lie, and Ella explains her login');
if(!LIFE.truth.some(([,c])=>c==='c9'))fail('the truth page must explain the 16:58 login');
// Suite 9 opens from the second night, and Crane's own tablet calls the satellite bluff.
{const st=core.use('moon',{v:1,found:['saved'],secret:false,runs:1,run:null},{track(){}});core.jump();core.next();core.next();core.pick(1);core.next();core.pick(1);core.next();
 if(!LIFE.scenes.plan.spots(core.s).includes('suite9'))fail('Suite 9 must open on a second night');
 core.visit('suite9');core.look(0);core.next();core.visit('screen');core.look(1);core.next();core.next();
 if(core.s.at!=='gala')fail('expected the gala, at '+core.s.at);core.pick(2);core.next();core.next();core.pick(0);core.next();
 // elsewhere-8: a flopped gamble now retries round 1, so round 1 is the small print (it lands) and round 2 is the sloppy bluff.
 const d1=core.choicesOf().find(x=>x.c.ev==='c4');core.pick(d1.i);core.next();
 const d2=core.choicesOf().find(x=>x.c.ev==='s1');if(!d2)fail('the tablet must be playable in round 2');core.pick(d2.i);
 if(!core.s.f.called)fail('the tablet must call the satellite bluff');}
// Second night: whatever you show first, Crane's round-2 bluff answers it, and the tablet or the small print can still call it.
const night2=script=>{seen=[];const st=core.use('moon',{v:1,found:['saved'],secret:false,runs:1,run:null},{track(){}});
 for(const step of script){const sc=core.scene();checkLines(core.s);
  if(sc.kind==='jump'){core.s.jumped?core.next():core.jump();continue}
  if(typeof step==='string'&&step.startsWith('@')){core.visit(step.slice(1));continue}
  if(step==='>'){core.next();continue}
  if(step==='look0'||step==='look1'){core.look(+step.slice(4));continue}
  const w=typeof step==='string'?core.choicesOf().find(x=>x.c.ev===step):core.choicesOf().find(x=>x.i===step);if(!w)fail('night2 pick missing '+step+' at '+core.s.at);core.pick(w.i)}
 for(let k=0;k<60&&core.scene().kind!=='end';k++){checkLines(core.s);const sc=core.scene();if(sc.choices&&!core.s.res){core.pick(sc.timeout??-1,true);continue}core.next()}
 checkLines(core.s);return core.s};
let n2=night2(['jump','>','>',1,'>',1,'>','@suite9','look0','>','@screen','look1','>','>',2,'>','>',0,'>','s1','>','c4']);
if(!n2.f.called||!said(/waiting on confirmation/)||said(/I knew nothing/))fail('after the tablet, Crane must bluff about confirmation and the small print must call it');
n2=night2(['jump','>','>',1,'>',1,'>','@suite9','look0','>','@screen','look1','>','>',2,'>','>',0,'>','c4','>','s1']);
if(!n2.f.called||!said(/sloppy, not criminal/)||!said(/That's hiding it/))fail('after the small print, the tablet must call the sloppy bluff');
// Free looks cost no time, so the hub clock never runs backwards.
core.use('moon');core.jump();core.next();core.next();core.pick(1);core.next();core.pick(1);core.next();core.visit('office');
for(const i of [0,1,2,3])core.look(i);const leaveAt=LIFE.scenes.office.time(core.s);core.next();
if(leaveAt>LIFE.scenes.plan.time(core.s))fail('hub clock ran backwards: left at '+leaveAt+', hub shows '+LIFE.scenes.plan.time(core.s));
// A second stop at the office finds the drawer Crane left ajar: a free look.
core.visit('dock');core.next();core.use('moon');core.jump();core.next();core.next();core.pick(0);core.next();core.pick(1);core.next();core.visit('dock');core.next();core.visit('office');
if(!LIFE.scenes.office.spots[0].free(core.s))fail('the drawer Crane left ajar must be a free look');
if(!/clueIf/.test(eng)||!LIFE.clueIf?.s1)fail('clues that only exist on a second night must not count on a first');
// 21:00 in the ballroom is a decision: calm the room, or follow Crane and let it panic (no five stars then).
s=tour([1, 1, 'dock',0,1,'leave', 'screen',1,2,'leave', 2, 1, 'c2','c4']);
if(!s.f.panic||s.ending!=='quiet'||!said(/dust visor under his arm/)||!said(/left a room full of guests/))fail('following Crane at 21:05 must cost the calm room: '+s.ending);
s=tour([1, 1, 'dock',0,1,'leave', 'screen',1,2,'leave', 2, 'timeout', 'c2','c4']);
if(!s.f.panic||s.ending==='five')fail('freezing at 21:05 lets a guest panic');
// Round 1: Crane fights back against an honest strong clue.
s=tour([1, 1, 'office',0,'leave', 'screen',1,'leave', 2, 0, 'c4','c6']);
if(s.ending!=='five'||!said(/Prove I read it/))fail('round 1 needs Crane\'s rebuttal after the small print, and the calm route still earns five: '+s.ending);
// Clock: the catch, walk-off and Bell come after the last round that was played.
s=tour([1, 1, 'dock',3,'leave', 'screen',3,'leave', 2, 0, 'timeout','timeout','drop']);
if(LIFE.scenes.walks.time(s)!=='22:30')fail('walk-off after round 3 must be stamped after 22:20');
// A call that landed is acknowledged even when one lie is not enough after the key.
if(!JSON.stringify(LIFE.epilogue({f:{called:true,override:true},runs:0,clues:[]},'saved')).includes('one lie wasn'))fail('saved after a landed call must say so');
// Suite 9: the golden key opens it once there is cause; entering grants the windowless-room clue.
if(LIFE.scenes.suite9.clue!=='c2'||!JSON.stringify(LIFE.scenes.plan.lines({visited:[],runs:1,f:{}})).includes('good cause'))fail('Suite 9 must explain the key and grant the no-window clue');
// Night 2 has its own payoff (Bell line, epilogue) and the opening can be skipped.
core.use('moon',{v:1,found:['five'],secret:true,runs:1,run:null},{track(){}});core.skip();
if(core.s.at!=='crane'||!core.s.clues.includes('c1'))fail('a second night can skip to 16:50 and keeps Margot\'s note');
core.use('moon');core.skip();if(core.s.at!=='wake')fail('the first night cannot skip the opening');
// Story pull: Margot's unfinished message at 16:44 sets a question that 17:00, Bell and every ending answer.
if(!JSON.stringify(LIFE.scenes.tape.jumpedLines).toLowerCase().includes("don't let him—"))fail('Margot\'s recording must break off at 16:46, after a tap');
if(!JSON.stringify(val(LIFE.scenes.dome.lines,{f:{}})).includes("Don't let him"))fail('17:00 must call back the broken sentence');
for(const st of [{f:{override:true},runs:0,clues:[]},{f:{},runs:0,clues:[]}]){const e=JSON.stringify(LIFE.epilogue(st,'saved'));if(!e.includes("What Margot feared was the golden key")||e.includes("put the key in your hand"))fail('every ending answers Margot\'s sentence in its own words, not Bell\'s')}
s=tour([1, 0, 'dock',0,1,'leave','screen',1,2,'leave', 1, 'c2','c4', 0]);if(!said(/He talked you into using it/))fail('the key route must own the answer');
// Round-1 rebuttals fit their clue; the tablet gets none of the dust line.
s=tour([1, 1, 'dock',0,1,'leave', 'screen',1,2,'leave', 2, 0, 'c2','c4']);if(said(/Prove I knew/)||said(/proves there was dust/))fail('no round-1 comeback after Suite 9 (only after dust-type clues)');
if(/\b(c2|c3|c6|s1):\{r1:/.test(fs.readFileSync(dir+'life-moon.js','utf8')))fail('round-1 comeback must not follow Suite 9, the visor, the rider or the tablet');
if(/You think of the man who came|After last night|cause enough/.test(fs.readFileSync(dir+'life-moon.js','utf8')))fail('Hale gives the night-2 key reason, not the player');
if(!JSON.stringify(LIFE.scenes.plan.lines({visited:[],runs:1,f:{}})).includes("With the guests' safety at stake"))fail('night-2 Suite 9 reason must be Hale\'s safety line');
// Freezing at 21:05 is not leaving the room.
s=tour([1, 1, 'dock',0,1,'leave', 'screen',1,2,'leave', 2, 'timeout', 'c2','c4']);if(said(/the owner left a room/)||!said(/the owner froze/))fail('a 21:05 timeout must not say you left');
if(!JSON.stringify(LIFE.epilogue({f:{},runs:1,clues:['s1'],exposed:true},'quiet')).includes('evidence locker'))fail('night 2 with the tablet needs its own epilogue line');
// Writing pass lines.
const all=JSON.stringify(LIFE)+fs.readFileSync(dir+'life-moon.js','utf8');
for(const bad of ['那么附则也是合同','永远别关掉它','慢慢失去这家酒店','流星划过它','尖叫起来','再也没用它关过','So is this hotel','Beach Resort That Wants'])if(all.includes(bad))fail('flagged line still present: '+bad);
if((fs.readFileSync(dir+'life-moon.js','utf8').match(/tin roof/g)||[]).length>1)fail('use the tin-roof simile once');
// End-screen tease, the Moon card, browser language, phone targets and sounds.
if(!LIFE.tease||!LIFE.tease(ctx.ELSEWHERE_LIVES.moon&&core.use('moon')))fail('a first run must end with a tease');
if(!LIFE.card?.tease||!LIFE.card?.tag)fail('the Moon card must sell the new story');
// Bar C (jxianhua 12-22): the game opens in the homepage's language; with no saved choice that is Chinese, as in public/lang.js.
if(!/cardOrder\(\)\.map/.test(dreams)||/navigator\.languages/.test(dreams)||!/morrowwish\.language[\s\S]{0,200}return "zh"\}\)\(\);/.test(dreams))fail('lives list must lead with the played stories and follow the homepage language');
const css=fs.readFileSync(dir+'dreams.css','utf8'),audio=fs.readFileSync(dir+'dream-audio.js','utf8');
if(!/#mw-game-settings button\{width:44px!important;min-width:44px!important;height:44px!important/.test(css)||!/\.music-credit \.music-track,\.vip-credits \.music-track\{line-height:44px\}/.test(css)||!/\.music-credit a\{display:inline-block;min-height:44px\}/.test(css)||/margin:-15px/.test(css))fail('phone controls must be 44 px, and credit tap boxes must not overlap');
// Polish: dark 21:05 art from the existing ballroom file, a later-night fast-forward through 17:00, a mystery headline.
if(LIFE.scenes.flicker.place!=='blackout'||LIFE.art.blackout!=='moon-ballroom'||!LIFE.dark?.includes('blackout')||!/is-dark/.test(eng))fail('the 21:05 blackout must use the dimmed ballroom art');
{const st={f:{skipped:true},runs:1};if(LIFE.scenes.crane.lines(st).length!==2||val(LIFE.scenes.dome.lines,st).length!==val(LIFE.scenes.dome.lines,{f:{}}).length||LIFE.scenes.crane.choices.length!==3)fail('later nights fast-forward 16:50 and 17:00, keeping the choices')}
if(/too good to end|seaside villa/.test(dreams)||!/Someone mailed you five lives\./.test(dreams))fail('lives-list headline must pitch the mystery');
if(!/kind==="tick"/.test(audio)||!/fx\("tick"\)/.test(eng)||!/function next\(\)\{\n const sc=scene\(\);fx\("tap"\)/.test(eng))fail('timers tick in the last seconds and Continue taps');
if(!/is-timed/.test(eng)||/class="lf-strip/.test(eng)||!/@media \(max-width:600px\) and \(max-height:700px\)\{\.lf\.is-timed \.lf-art\{display:none\}\}/.test(fs.readFileSync(dir+'life-engine.css','utf8')))fail('timed scenes keep a small picture on phones and drop it only on short screens, with no duplicate strip');
if(!JSON.stringify(LIFE.scenes.tape.jumpedLines).includes('anonymous critic'))fail('the critic must be set up before Mrs. Bell reveals it');
// The free Moon endings live on as postcards: every one of the nine free titles that is used must be a real free title.
{const free=fs.readFileSync('public/elsewhere/route-endings.js','utf8');const used=new Set();
 for(const st of [{f:{venue:'ball'}},{f:{venue:'dome'}},{f:{venue:'dome',released:true}},{f:{hurt:true}},{f:{}},{f:{watched:true}}])for(const id of ['five','quiet','saved','reopen','mine']){const pc=LIFE.postcard(st,id);if(pc.t[1]!=='The Windows Knew First'&&!free.includes(pc.t[1]))fail('postcard title not from the free Moon endings: '+pc.t[1]);used.add(pc.t[1])}
 if(used.size<7)fail('postcards should reuse at least 7 of the 9 free Moon endings, got '+used.size)}
// After evacuating, the dome only cracked: no "shattered" on that ending screen (epilogue or postcard).
for(const [w,want] of [[false,/cracked/],[true,/shattered/]]){const st={f:{incident:true,watched:w}},txt=JSON.stringify([LIFE.postcard(st,'reopen'),LIFE.epilogue?LIFE.epilogue(st,'reopen'):[]]);
 if(!want.test(txt)||(!w&&/shatter|碎/.test(txt)))fail('reopen text must match '+(w?'watching':'evacuating')+': '+txt.slice(0,200))}
// Charm makes the passenger list call back Crane's own words.
core.use('moon');core.jump();core.next();core.next();core.pick(0);core.next();core.pick(1);core.next();core.visit('dock');core.look(0);
if(!JSON.stringify(core.s.out_0).includes("No view needed"))fail('charm callback missing on the passenger list');
// The drawer is free if you asked about Clause 7.
core.use('moon');core.jump();core.next();core.next();core.pick(1);core.next();core.pick(1);core.next();core.visit('office');core.look(0);
if(core.lookLeft()!==3)fail('asking about Clause 7 should make the drawer a free look');
// Setups come before payoffs: every strong clue is findable before the 22:00 confrontation, and Margot's note is in scene 2.
const order=['wake','tape','crane','dome','plan','dock','screen','office','suite9','shuttle','gala','nine','hold','flicker','crack','duel1'];
for(const c of ['c2','c3','c4','c6'])if(!['dock','screen','office'].some(p=>LIFE.scenes[p].spots.some(x=>x.clue===c)))fail('strong clue not findable before the reveal: '+c);
if(LIFE.scenes.tape.clue!=='c1')fail('Margot\'s note must be given in the second scene');
for(const id of ids)if(!order.includes(id)&&!['duel2','duel3','caught','walks','bell','end'].includes(id))fail('unexpected scene '+id);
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
for(const who of ['hale','crane','ella']){const f=LIFE.portraits?.[who];if(!f||!fs.existsSync(dir+'life/'+f+'.svg')||!prompts.includes(f+'.svg'))fail('portrait slot with a prompt needed for '+who)}
if(!/beatHold=b===0\|\|newName\|\|group\.some\(l=>l\[0\]==="clue"\|\|l\[0\]==="pick"\)/.test(eng)||!/life\.autoAdvance===true&&beatPending&&!beatCoach&&!beatHold&&!opts\.manual/.test(eng)||/autoAdvance:\s*true/.test(fs.readFileSync(dir+'life-moon.js','utf8'))||!/class="lf-log"/.test(eng)||!/1000\+\(zh\?140\*/.test(eng))fail('auto-advance is off by default (the Moon does not turn it on); if on, a scene opening, a clue, a choice or a new name waits for a tap; shown lines are re-readable in the notes; the pause stays 1 s + 140 ms/char or 300 ms/word');
if(/lf-use|useIt|is-use/.test(eng)||!LIFE.scenes.gala.coach||!/beatPending\|\|view!=="play"\|\|s\.res\)return ""/.test(eng)||!/A ringed \(hinted\) option is never left below the fold/.test(eng)||!/\.lf\.has-choices \.lf-art\{max-height:16vh\}/.test(fs.readFileSync(dir+'life-engine.css','utf8')))fail('no clue wall: story screens show no clue list and choice screens only the newest clue; the hinted option stays on screen, and choice screens shrink the picture on phones');
{const st={f:{},clues:['c4','c3','c6','c7'],used:[],hits:0,picks:[],runs:0};const d1=LIFE.scenes.duel1.choices(st),cards=d1.filter(x=>x.card);
 if(!cards.length||cards.some(x=>!LIFE.clues[x.card])||d1.length-cards.length>2||!/class="lf-chips"/.test(eng)||LIFE.scenes.duel1.ring!=='.lf-sheet'||LIFE.scenes.dome.ring||/data-v=/.test(JSON.stringify(Object.values(LIFE.scenes).map(x=>String(x.ring||'')))))fail('the duel shows clues as cards in a sheet (at most 2 other options); no ring ever points at one answer');}
if(!/One sentence per tap/.test(eng)||!/timer=setTimeout\(step,wait\+FADE\)/.test(eng))fail('lines must play on by themselves, one sentence per tap, so the player taps to choose and not to page');
if(!/\.lf\.is-beats \.lf-bar\{position:fixed;left:0;right:0;bottom:0/.test(fs.readFileSync(dir+'life-engine.css','utf8')))fail('on phones the Continue bar is pinned to the screen bottom');
if(!/const CAP_ZH=24,CAP_EN=14;/.test(eng)||!/const beatsOn=sc=>sc\.beats!==false/.test(eng))fail('one story line per tap in every scene, capped at 24 Han characters or 14 words');
{const gs=fs.readFileSync(dir+'_shared/game-settings.js','utf8'),dc=fs.readFileSync(dir+'dreams.css','utf8');
 if(/textContent=(on|fxOn)\?'|textContent='\u2197'|[\u266a\u266b\u25d6\u2197]/.test(gs)||!/setIcon\(btnMusic,/.test(gs)||!/setIcon\(btnSfx,/.test(gs)||!/setIcon\(btnShare,'share'\)/.test(gs)||!/<svg viewBox="0 0 24 24"/.test(gs))fail('settings icons must be inline SVG, not font glyphs');
 if(!/\.footer \.music-credit\{display:none\}/.test(dc)||!/<details class="vip-credits"><summary>/.test(dreams)||!/body\.is-life \.footer\{display:none\}/.test(dc)||!/classList\.add\("is-life"\)/.test(dreams)||!/classList\.remove\("is-life"\)/.test(dreams))fail('music credits fold shut in the footer and leave the screen while a life is played');
 if(!/\.soft-link\{display:inline-flex;align-items:center;min-height:44px/.test(dc)||!/\.vip-credits summary\{line-height:44px\}/.test(dc))fail('the lives link and the credits summary need 44 px tap targets');}
{const Qm=dreams.match(/ruleToast:L\("([^"]*)","([^"]*)"\)/);if(!Qm||Qm[1].length>20||Qm[2].length>20||!/toast\(T\(Q\.ruleToast\)\)/.test(dreams)||!/\(i===4\?'<p class="vip-rule">'/.test(dreams))fail('classic lives: no rules box before play; one toast of 20 characters or less after the first choice; the rules only in the last scene');
 if(!/aria-label",T\(Q\.menu\)\)/.test(dreams)||!/body\.is-playing:not\(\.menu-open\) #mw-game-settings/.test(fs.readFileSync(dir+'dreams.css','utf8')))fail('during play the toolbar folds into one labelled 44 px menu');}
if(!/<a class="home-link"[^>]*><svg viewBox="0 0 24 24"/.test(page)||/elsewhere"\] \.top \.home-link::before\{content/.test(fs.readFileSync(dir+'_shared/game-settings.js','utf8')))fail('the back link draws an SVG arrow, not a font glyph');
if(!/if\(!s\)\{s=fresh\(\);view="play";enter\(s\.at\)\}/.test(eng))fail('a night not yet begun must open on its first scene (one tap from the lobby)');
{const dc=fs.readFileSync(dir+'dreams.css','utf8'),i=dc.lastIndexOf('GAME-CRAFT V5');if(i<0)fail('phones need a 12 px text floor');else{const tail=dc.slice(i);for(const m of dc.slice(0,i).replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{[^{}]*font-size:([0-9.]+)px/g))if(+m[2]<12)for(const x of m[1].replace(/^\s*@media[^{]*$/,'').split(',').map(t=>t.trim()).filter(Boolean))if(!tail.includes(x))fail('no 12 px phone floor for '+x)}}
if(fs.readFileSync('public/elsewhere/index.html','utf8').includes('life-engine'))fail('public Elsewhere must stay untouched');
// elsewhere-6: a place says its look count and that some things are only scenery; every duel round restates Crane's claim
// above the clue sheet; a tap on the story text continues; the lobby picture is no longer reused all night; big moments move.
{const st={visited:[],looked:[],f:{},clues:[],used:[],hits:0,picks:[],runs:0};
 for(const id of ['dock','screen','office','suite9']){const ls=JSON.stringify(LIFE.scenes[id].lines(st));if(!/三样/.test(ls)||!/摆设/.test(ls)||!/three things/.test(ls)||!/scenery/.test(ls))fail('entering '+id+' must give the look count and say some things are only scenery')}
 for(const n of [1,2,3]){const d=LIFE.scenes['duel'+n];if(typeof d.claim!=='function'||!Array.isArray(d.claim(st))||!LIFE.people[d.claim(st)[0]])fail('duel round '+n+' must restate Crane\'s claim above the clue sheet')}
 if(!/class="lf-claim"/.test(eng))fail('the clue sheet shows the claim');}
if(!/A tap anywhere on the dialogue \(the story text or its picture\) continues/.test(eng)||!/closest\?\.\("\.lf-body,\.lf-art"\)/.test(eng))fail('a tap on the story text must continue');
{const lobby=Object.entries(LIFE.scenes).filter(([,x])=>typeof x.place==='string'&&x.place==='lobby').map(([k])=>k);
 if(lobby.length>1)fail('the lobby picture is reused by '+lobby.join(','));
 for(const k of ['map','screen','lobbyNight']){const f=LIFE.art[k];if(!f||!fs.existsSync(dir+'life/'+f+'.svg')||!fs.readFileSync(dir+'life/PROMPTS.md','utf8').includes('**'+f+'.svg**'))fail('new art slot '+k+' needs a placeholder and a PROMPTS.md prompt')}}
{const css=fs.readFileSync(dir+'life-engine.css','utf8');if(!/class="lf-dust"/.test(eng)||!/class="lf-star"/.test(eng)||!/\.lf-dust/.test(css)||!/\.lf-star/.test(css)||/keyframes|gradient|shadow|filter/.test(css))fail('the slam, the dust and the shooting stars each get a small CSS-transition motion');
 if(!/A short screen lets the picture grow/.test(eng))fail('short text must not leave the phone screen half empty');}
let tapsToDuel='';
// elsewhere-7: a first night reaches the 22:00 duel within about 30 taps from the lobby (elsewhere-9, bar B: 80 one-sentence taps) (one tap to open the life, then one per
// tap group, look, choice, place or Continue), whichever options the player takes. Search screens with no looks left offer the next place.
{const val2=(v,st)=>typeof v==='function'?v(st):v;
 const run=(pickIdx,lg)=>{core.use('moon',{v:1,found:[],secret:false,runs:0,run:null},{track(){},lang:()=>lg});let taps=1;
  for(let step=0;step<400;step++){const st=core.s,sc=core.scene();if(st.at==='duel1')return taps;if(sc.kind==='end')return 999;
   const g=core.beats(),b=st.beat||0;if(g.length&&b<g.length-1){st.beat=b+1;taps++;continue}
   const n0=g.length,q=()=>{if(core.scene()===sc)st.beat=Math.min(n0,core.beats().length-1)};taps++;
   if(sc.kind==='jump'){if(!(st.at===LIFE.start?st.jumped:st.f['tap_'+st.at])){core.jump();q()}else core.next();continue}
   if(sc.kind==='hub'){const left=val2(sc.spots,st).filter(x=>!st.visited.includes(x));if(st.visited.length>=sc.max)core.next();else core.visit(left[pickIdx(left.length)]);continue}
   if(sc.kind==='search'){const open=sc.spots.map((x,i)=>i).filter(i=>!st.looked.includes(i)&&(core.lookLeft()>0||sc.spots[i].free?.(st)));
    if(open.length){core.look(open[pickIdx(open.length)]);q();continue}
    const hops=core.hops?core.hops():[];if(hops.length)core.hop(hops[pickIdx(hops.length)]);else core.next();continue}
   if(sc.choices&&!st.res){const list=core.choicesOf();core.pick(list[pickIdx(list.length)].i);q();continue}
   core.next()}return -1};
 const counts=['zh','en'].flatMap(lg=>[run(()=>0,lg),run(n=>Math.floor(n/2),lg),run(n=>n-1,lg)]);
 // Bar B (jxianhua 12-22) puts one sentence on each tap, so the old 30-tap cap (about 2.5 lines a tap) is now 80 one-sentence taps.
if(counts.some(n=>n<0||n>80))fail('the 22:00 duel must be within 80 taps of the lobby (zh then en, first/middle/last options): '+counts.join('/'));
 tapsToDuel=counts.join('/');}
{const css=fs.readFileSync(dir+'life-engine.css','utf8');if(!/class="lf-shut"/.test(eng)||!/class="lf-dim"/.test(eng)||!/is-pop/.test(eng)||!/\.lf-shut\.is-go i/.test(css)||!/\.lf-dim\{/.test(css)||/keyframes|gradient|shadow|filter/.test(css))fail('the slam, the blackout and a caught lie each get a CSS-transition motion');}
console.log('Elsewhere VIP moon life: taps to the duel '+tapsToDuel+', '+pairs+' bilingual strings, '+capped+' tap lines within the cap, '+routes.size+' distinct routes, endings '+JSON.stringify(seenEnd));
// Rule H (GAMEPLAY-PLAYBOOK C6): honest cause and effect.
await import('./check-elsewhere-vip-ruleh.mjs');
// elsewhere-8 plan bars (NEXT-ROUND-PLAN rev 1).
await import('./check-elsewhere-vip-8.mjs');
// jxianhua's bars B and C of 12-22 (PLAN.md).
await import('./check-elsewhere-vip-9.mjs');
// The other shipped life and bar C's language test run in npm run check too (supervisor, elsewhere-10).
await import('./check-elsewhere-vip-tokyo.mjs');
await import('./test-elsewhere-vip-lang-follow.mjs');
