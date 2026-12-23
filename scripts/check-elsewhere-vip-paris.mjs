// Elsewhere VIP, Paris life ("A New Love Story in Paris"): plays every level as logic, no browser.
// Asserts: level 1 cannot be lost and every route ends; each level adds one new thing; one story sentence per tap;
// at most two short instruction texts per screen; bilingual strings; every two-of-three lunch route can win the duel;
// every ending and the secret are reachable; the life opens in the homepage language (Chinese by default).
import fs from 'node:fs';
import vm from 'node:vm';
const dir='src/vip-games/elsewhere/';
const fail=m=>{throw Error('Elsewhere VIP paris life: '+m)};
const ctx={console,setTimeout,clearTimeout,requestAnimationFrame:f=>f(),document:{addEventListener(){}},window:null};
ctx.window=ctx;vm.createContext(ctx);
for(const f of ['life-paris.js','life-engine.js'])vm.runInContext(fs.readFileSync(dir+f,'utf8'),ctx,{filename:f});
const E=ctx.ElsewhereLife,LIFE=ctx.ELSEWHERE_LIVES.paris;if(!E||!LIFE)fail('engine or story missing');
const core=E._,val=(v,s)=>typeof v==='function'?v(s):v;
const T=(v,L)=>Array.isArray(v)?v[L==='zh'?0:1]:String(v||'');const ZH=s=>/[\u4e00-\u9fff]/.test(s),zsize=t=>t.replace(/\s/g,'').length,esize=t=>t.split(/\s+/).filter(Boolean).length;
// Bilingual: every [zh,en] pair has Chinese first and English second, both non-empty, English free of Han characters.
let pairs=0;
(function walk(v,path){
 if(Array.isArray(v)&&v.length===2&&typeof v[0]==='string'&&typeof v[1]==='string'&&ZH(v[0])){pairs++;if(!v[1].trim()||ZH(v[1]))fail('bad en string at '+path);return}
 if(Array.isArray(v))v.forEach((x,i)=>walk(x,path+'.'+i));else if(v&&typeof v==='object')for(const k of Object.keys(v))walk(v[k],path+'.'+k);
})(LIFE,'paris');
// One sentence per tap: outside quotes, a line has no sentence end before its last character.
const oneSentence=t=>{const bare=t.replace(/「[^」]*」|“[^”]*”/g,'Q').replace(/[.…]{3}|…/g,'').replace(/\b(Mr|Mrs|Ms|Dr|St)\./g,'$1');
 const body=bare.replace(/[。！？.!?」”\s]+$/,'');return !/[。！？!?]|\.(\s|$)/.test(body)};
let LANG='zh',taps=0;const bad=new Set();process.on('exit',()=>{if(bad.size)console.log([...bad].join('\n'))});const seenText=new Set();
let named=new Set();
function checkScreen(s){const sc=core.scene();
 for(const L of ['zh','en']){LANG=L;
  for(const g of core.beats()){const story=g.filter(l=>l&&l[0]!=='clue'&&l[1]).map(l=>[l[0],Array.isArray(l[1])?l[1][L==='zh'?0:1]:l[1]]);
   if(story.length>1)fail('a tap shows more than one line in '+s.at+': '+JSON.stringify(story));
   // At most two instruction texts on one screen: the coach (first run) plus this tap's fx line.
   if(story.filter(l=>l[0]==='fx').length+(val(sc.coach,s)?1:0)>2)fail('more than two instruction texts on one screen in '+s.at);
   for(const [who,t] of story){if(LIFE.people[who]&&who!=='you'&&!named.has(L+who))fail('intro: '+T(LIFE.people[who],L)+' speaks in '+s.at+' before being introduced: '+t);
    for(const k of Object.keys(LIFE.people))if(t.includes(T(LIFE.people[k],L)))named.add(L+k)}
   for(const [who,t] of story){taps++;seenText.add(t);
    if(L==='en'&&ZH(t))fail('Chinese in an English tap in '+s.at+': '+t);if(L==='zh'&&!ZH(t)&&!/^[…\s.·♥♡\d:]*$/.test(t))fail('no Chinese in a Chinese tap in '+s.at+': '+t);
    if((t.match(/[「“]/g)||[]).length!==(t.match(/[」”]/g)||[]).length)fail('a quote is split across taps in '+s.at+': '+t);
    const card=g.find(l=>l&&l.card);if(card&&!T(LIFE.people[card.card],L).length)fail('card without a name');
    const n=ZH(t)?zsize(t):esize(t);
    if(who==='fx'){if(n>(ZH(t)?20:12))fail('instruction text over the cap in '+s.at+': '+t);continue}
    if(/[：:，,；;、]$/.test(t.trim())){if(process.env.DBG){bad.add('MID '+s.at+' | '+t);continue}fail('a tap ends mid-sentence in '+s.at+': '+t)}
    if(n>(ZH(t)?24:14))fail('story line over the per-tap cap in '+s.at+' ('+L+' '+n+'): '+t);
    if(!oneSentence(t)){if(process.env.DBG){bad.add(s.at+' | '+t);continue}fail('more than one sentence in one tap in '+s.at+': '+t)}}}
  // Instruction texts on one screen: the coach plus at most one fx instruction line, each within 20 zh / 12 en.
  const coach=val(sc.coach,s);if(coach){const t=coach[L==='zh'?0:1];if((ZH(t)?zsize(t):esize(t))>(ZH(t)?20:12))fail('coach over the cap in '+s.at+': '+t)}}
 LANG='zh'}
const opts={track(){},lang:()=>LANG};
// Plays one run. pol decides: hub picks, looks, the offer, and duel picks ('right' | 'wrong' | 'rand').
function play(pol){
 const s=core.use('paris',{v:1,found:[],secret:false,runs:0,run:null},opts);const trail=[];named=new Set();
 for(let step=0;step<300;step++){const sc=core.scene();checkScreen(core.s);trail.push(core.s.at);
  if(sc.kind==='end'){if(!LIFE.endings.some(e=>e.id===core.s.ending))fail('unknown ending '+core.s.ending);
   // The end screen (epilogue, tease) is bilingual and every line stays short.
   for(const l of [...LIFE.epilogue(core.s,core.s.ending),LIFE.tease(core.s)].filter(Boolean)){if(!ZH(l[0])||!l[1]||ZH(l[1]))fail('bad end-screen pair: '+JSON.stringify(l));if(zsize(l[0])>40||esize(l[1])>24)fail('end-screen line too long: '+l[0])}
   return {s:core.s,trail}}
  if(sc.kind==='jump'){if(!core.s.jumped)core.jump();else core.next();continue}
  if(sc.kind==='hub'){if(core.s.visited.length>=sc.max){core.next();continue}const left=val(sc.spots,core.s).filter(p=>!core.s.visited.includes(p));core.visit(pol.place(left,core.s));continue}
  if(sc.kind==='search'){const open=sc.spots.map((p,i)=>i).filter(i=>!core.s.looked.includes(i));const i=core.lookLeft()>0&&open.length?pol.look(open,core.s):null;if(i==null)core.next();else core.look(i);continue}
  if(sc.choices&&!core.s.res){const list=core.choicesOf();if(!list.length)fail('no choice offered in '+core.s.at);core.pick(pol.pick(list,core.s,sc).i);continue}
  core.next()}
 fail('run did not end: '+trail.slice(-12).join(' > '))}
let seed=11;const rand=()=>((seed=(seed*1103515245+12345)%2147483648)/2147483648),any=a=>a[Math.floor(rand()*a.length)];
const roundOf=at=>/^duel(\d)$/.exec(at)?.[1];
const policy=(o={})=>({place:o.place?(l,s)=>{const p=o.place[s.visited.length];return l.includes(p)?p:any(l)}:l=>any(l),
 look:o.look||((open)=>rand()<.15?null:any(open)),
 pick:(list,s,sc)=>{const r=roundOf(s.at);if(s.at==='offer'&&o.offer)return list.find(x=>x.c.ev===o.offer);
  if(r){const ok=LIFE.scenes['duel'+r]&&list.filter(x=>x.c.card&&['nine','jacques','seat','martine','sale','wall','offer'].includes(x.c.card)&&okFor(r,x.c.card));
   const bad=list.filter(x=>!okFor(r,x.c.card));const mode=o.duel||'rand';
   if(mode==='right'&&ok.length)return ok[0];if(mode==='wrong'&&bad.length)return bad[0];return any(list)}
  if(s.at==='reveal'&&o.secret)return list.find(x=>x.c.ev==='first')||list[0];return any(list)}});
const OK={1:['nine','jacques','seat','martine'],2:['sale','jacques','wall'],3:['offer']},okFor=(r,c)=>OK[r].includes(c);
// A: level 1 (the window, 09:00) cannot be lost: no ending and no duel before act 4, whatever happens.
const seenEnd={},routes=new Set();
for(let n=0;n<6000;n++){const {s,trail}=play(policy());seenEnd[s.ending]=(seenEnd[s.ending]||0)+1;if(s.secret)seenEnd.first=(seenEnd.first||0)+1;routes.add(s.picks.join('-'));
 const firstDuel=trail.indexOf('duel1');if(firstDuel<0)fail('a run skipped the duel: '+trail.join(' > '));
 if(s.secret&&s.ending!=='six')fail('the secret opened on a '+s.ending+' run');
 if(trail[0]!=='window'||trail.slice(0,firstDuel).some(at=>LIFE.scenes[at].kind==='end'||at==='lost'))fail('a run ended before level 4')}
if(LIFE.scenes.window.kind!=='jump'||LIFE.scenes.window.choices)fail('level 1 must be a tap-to-jump scene with no choice');
for(const e of [...LIFE.endings.map(e=>e.id),'first'])if(!seenEnd[e])fail('ending never reached: '+e);
// Every two-of-three lunch route (both offer choices, any looks, even none) can win the duel by picking a right clue.
const pairsDone=[];
for(const offer of ['keep','return'])for(const a of ['bakery','cafe','stall'])for(const b of ['bakery','cafe','stall'])if(a!==b){
 const {s}=play(policy({offer,place:[a,b],look:()=>null,duel:'right'}));
 if(!['six','globe'].includes(s.ending))fail('route '+offer+' '+a+'+'+b+' cannot win with entry clues alone: '+s.ending);
 if(offer==='keep'&&s.ending!=='six')fail('keep + no misses must earn five stars on '+a+'+'+b);
 if(offer==='return'&&s.ending!=='globe')fail('returning the offer caps at four stars');pairsDone.push(offer+':'+a+'+'+b)}
// Losing needs three wrong clues; it only happens in level 4.
{const {s}=play(policy({offer:'keep',place:['bakery','cafe'],look:open=>open[0],duel:'wrong'}));if(s.ending!=='street'||LIFE.hearts(s)>0)fail('three misses on the keep route must end at the empty street: '+s.ending)}
{const {s}=play(policy({offer:'return',place:['bakery','cafe'],look:open=>open[0],duel:'wrong'}));if(s.ending!=='day91')fail('three misses on the return route must end on day 91: '+s.ending)}
// The choice changes what happens next: round 3 and its clue exist only on the keep route; the next screen differs.
{const k=play(policy({offer:'keep',place:['cafe','stall'],look:()=>null,duel:'right'})),r=play(policy({offer:'return',place:['cafe','stall'],look:()=>null,duel:'right'}));
 if(!k.trail.includes('duel3')||r.trail.includes('duel3'))fail('round 3 only on the keep route');
 if(!k.s.clues.includes('offer')||!r.s.clues.includes('martine'))fail('each offer choice gives its own clue')}
// The hub clock: 09:15 at the stair door (the places start at 13:00), 14:00 after one place, 15:00 and lunch over after two.
{const P=LIFE.scenes.plan;if([0,1,2].map(n=>P.time({visited:Array(n).fill('x')})).join()!=='09:15,14:00,15:00')fail('the hub clock must read 09:15/14:00/15:00');
 for(const p of ['bakery','cafe','stall'])if(LIFE.scenes[p].time({visited:[],looked:[]})!=='13:00')fail('the first place opens at 13:00: '+p);if(!/结束/.test(JSON.stringify(P.lines({visited:['a','b']}))))fail('after two places the hub must say lunch is over')}
// No scene shows a cinema sign: Paris art is the PARIS-sign scenes and the two new slots.
for(const f of Object.values(LIFE.art))if(/CIN[EÉ]MA/.test(fs.readFileSync(dir+'life/'+f+'.svg','utf8')))fail('art shows the old cinema sign: '+f);
// The choice changes the very next screen.
if(JSON.stringify(LIFE.scenes.offer.choices[0].res)===JSON.stringify(LIFE.scenes.offer.choices[1].res))fail('the two offer answers must show different next screens');
// The secret question only opens on a clean keep-route win (a miss gives four stars, whose epilogue would contradict it).
{const {s}=play(policy({offer:'keep',place:['stall','cafe'],look:open=>open.includes(2)?2:null,duel:'rand',secret:true}));if(s.secret&&s.ending!=='six')fail('secret with ending '+s.ending)}
// Keep + ledger + one miss: the secret question must not be offered, and the end screen must point at the clean win.
{let offered=null;const pol=policy({offer:'keep',place:['stall','cafe'],look:open=>open.includes(2)?2:null});const base=pol.pick;
 pol.pick=(list,s,sc)=>{const r=roundOf(s.at);if(r==='1'&&!s.f.miss)return list.find(x=>!okFor(r,x.c.card));if(r)return list.find(x=>okFor(r,x.c.card));if(s.at==='reveal')offered=list.some(x=>x.c.ev==='first');return base(list,s,sc)};
 const {s}=play(pol);if(offered!==false||s.ending!=='globe'||s.secret)fail('a missed clue must close the secret question');const t=LIFE.tease(s);if(!/一条线索也别拿错/.test(t[0])||!/miss a single clue/.test(t[1]))fail('the tease must name the clean win')}
// Keep + ledger + a clean win, but the other question asked: the tease points at the first-bread question, not at clues.
{const pol=policy({offer:'keep',place:['stall','cafe'],look:open=>open.includes(2)?2:null,duel:'right'});const base=pol.pick;pol.pick=(list,s,sc)=>s.at==='reveal'?list.find(x=>x.c.ev==='ask'):base(list,s,sc);
 const {s}=play(pol);const t=LIFE.tease(s);if(s.ending!=='six'||s.secret||!/第一个面包/.test(t[0])||!/first bread/.test(t[1]))fail('a clean winner holding the ledger must be pointed at the first-bread question: '+JSON.stringify(t))}
// Every name card sits on the tap with the person's name, in both languages.
for(const L of ['zh','en']){LANG=L;core.use('paris',null,{track(){},lang:()=>L});core.jump();core.next();core.pick(0);core.next();if(core.s.at!=='plan')fail('expected the stair door hub, at '+core.s.at);
 const c=core.beats().flat().find(l=>l&&l.card==='helene');if(!c||!String(c[1]).includes(T(LIFE.people.helene,L)))fail('Hélène\'s card must sit on the tap naming her ('+L+'): '+JSON.stringify(c))}LANG='zh';
// Duel claims are one sentence each (the claim sheet hides only a claim shown whole), and the clock never runs backwards.
for(const n of [1,2,3])for(const t of LIFE.scenes['duel'+n].claim[1])if(!oneSentence(t))fail('claim '+n+' must be one sentence: '+t);
{const last=LIFE.scenes.duel3.time({f:{miss:3}}).slice(0,5),lost=JSON.stringify(LIFE.scenes.lost.lines({f:{}})).match(/18:4\d/g)||[];if(!lost.length||lost.some(x=>x<last))fail('the lost scene clock runs backwards: '+last+' then '+lost)}
// The secret needs the keep route, a win and Jacques's ledger.
{const {s}=play(policy({offer:'keep',place:['stall','cafe'],look:open=>open.includes(2)?2:null,duel:'right',secret:true}));if(!s.secret||s.ending!=='six')fail('the first-book secret must open on keep + ledger + win: '+s.ending)}
// Each level adds one new thing: L1 jump only; L2 one remembered choice; L3 hub + looks; L4 clue cards with hearts.
{const S=LIFE.scenes;if(S.offer.choices.length!==2||!S.offer.choices.every(c=>JSON.stringify(c.res).includes('记住了')))fail('level 2: one choice, and the screen says it is remembered');
 if(S.plan.kind!=='hub'||S.plan.max!==2||['bakery','cafe','stall'].some(p=>S[p].kind!=='search'||!S[p].clue))fail('level 3: two of three places, each with an entry clue');
 if(['window','offer','plan','bakery','cafe','stall','work'].some(id=>S[id].timer))fail('no timers before level 4');
 if(Object.values(S).some(sc=>sc.timer))fail('this life has no timed choices')}
// The reveal (the aunt kept the door at Émile's request; the globe) is planted before it is paid off, and the director's build fixes are on screen.
{const src=fs.readFileSync(dir+'life-paris.js','utf8'),a=src.indexOf('function duel('),b=src.indexOf('const clockAt');if(a<0||b<a)fail('duel() bounds not found');if(/睡|sleep/i.test(src.slice(a,b)))fail('the 18:30 duel must not repeat "he is asleep" (zh or en) before the loss line');if(!src.includes('他下夜班在睡觉。谁也别想上楼。'))fail('the 09:15 aunt line must stay whole')}
for(const t of ['他下夜班在睡觉。谁也别想上楼。','午休时，咖啡馆里他常坐的那个位子空着。','午休时，你第一次绕到面包店朝另一条街的橱窗。','招的是圣诞季的临时工，不是接替你的人。','书店九点半才开门，店里只有你一个人在梯子上。','口袋里那张字条，三个月你写了又撕了十几张。','去机场的大巴六点五十开，七点你就不在这条街上了。','他早上求我：烤好之前，别让你上去。','还没好。再等等。']){const parts=t.match(/[^。！？]+[。！？」]*/g);if(!parts.every(p=>seenText.has(p)))fail('plant or reveal line never shown: '+t)}
// Bar C: the life opens in the homepage's language; with nothing saved, that is Chinese.
{const d=fs.readFileSync(dir+'dreams.js','utf8');if(!/localStorage\.getItem\("morrowwish\.language"\)/.test(d)||!/return "zh"\}\)\(\);/.test(d)||/nav\.startsWith\("en"\)/.test(d))fail('the Elsewhere page must default to zh like public/lang.js')}
const pg=fs.readFileSync(dir+'index.html','utf8');{const iL=pg.search(/<script defer src="\/elsewhere\/life-paris\.js\?v=[^"]+"><\/script>/),iE=pg.indexOf('<script defer src="/elsewhere/life-engine.js');if(iL<0||iE<0||iL>iE)fail('index.html must load life-paris.js before the engine')}
for(const f of ['paris-window','paris-stairs'])if(!fs.existsSync(dir+'life/'+f+'.svg'))fail('placeholder art missing: '+f);
for(const f of Object.values(LIFE.art))if(!fs.existsSync(dir+'life/'+f+'.svg'))fail('art file missing: '+f);
// The engine options are on for Paris and off for Moon (Moon keeps packing lines).
if(LIFE.groupN!==1||LIFE.oneSentence!==true)fail('Paris must set groupN:1 and oneSentence');
if(/groupN|oneSentence/.test(fs.readFileSync(dir+'life-moon.js','utf8')))fail('Moon must not set the one-line options');
// Name cards land on the tap that names the person.
{core.use('paris',null,{track(){},lang:()=>'zh'});LANG='zh';const g=core.beats().flat().find(l=>l&&l.card==='emile');if(!g||!String(g[1]).includes('埃米尔'))fail('Émile\'s name card must sit on the tap that names him: '+JSON.stringify(g))}
// Round 13 (Project Agent 21:25Z 12-23): the window clock follows "九点零五分" after the jump, and after the first choice
// (the offer) at most 3 tap-only story taps come before the next choice (the places), in zh and en, on both offers.
{for(const L of ['zh','en']){LANG=L;core.use('paris',null,{track(){},lang:()=>L});const W=core.scene(),n0=core.beats().length;core.jump();const B=core.beats(),i905=B.findIndex(g=>g.some(l=>/九点零五分。|^9:05\.$/.test(T(l[1],L))));
  if(i905<1)fail('the 9:05 line must follow the jump ('+L+')');core.s.beat=Math.min(n0,B.length-1);if(i905!==core.s.beat+1||val(W.time,core.s)!=='09:00')fail('the jump must land on the book swap at 09:00, one tap before 9:05 ('+L+')');for(let b=0;b<B.length;b++){core.s.beat=b;const t=val(W.time,core.s),want=b>=i905?'09:05':'09:00';if(t!==want)fail(`window clock at tap ${b} (${L}) reads ${t}, the line says ${want}`)}}
 for(const L of ['zh','en'])for(const i of [0,1]){LANG=L;core.use('paris',null,{track(){},lang:()=>L});core.jump();
  core.next();if(core.s.at!=='offer')fail('expected the offer');const n0=core.beats().length;core.pick(i);
  const tapOnly=g=>g.some(l=>l&&l[1]&&!['pick','fx','clue'].includes(l[0]));
  const res=core.beats().slice(n0).filter(tapOnly).length;
  // Handing the offer back, Martine says her 9:05 words on screen (the duel's Martine card cites them; the chip shows only its title).
  if(i===1&&!core.beats().slice(n0).some(g=>g.some(l=>l&&l[0]==='martine'&&/九点零五分|9:05/.test(T(l[1],L)))))fail('return route: Martine must say her 9:05 line ('+L+')');core.next();if(core.s.at!=='plan')fail('the offer must lead to the stair-door hub');
  const hub=core.beats(),before=hub.slice(0,-1).filter(tapOnly).length;
  for(const p of ['bakery','cafe','stall']){const t=T(val(LIFE.scenes[p].lines,core.s)[0][1],L);if(!/午休|lunch/i.test(t))fail('each place must open on lunch ('+p+', '+L+'): '+t)}
  if(res+before>3)fail(`after the offer (${i?'return':'keep'}, ${L}) ${res+before} tap-only story taps come before the places (max 3)`)}
 LANG='zh'}
// Rule H1 (scorer A, 11:09Z 12-23): after a wrong clue in any duel round, the tap opens on your card (never on the bare
// heart line), and the next tap renders Helene's one-sentence reason, zh and en, before the heart line. The tap handler moves s.beat to the first new beat
// (life-engine.js: queue(), s.beat=min(beats before the pick, beats after - 1)); this replays that on the real beats and html().
let h1=0;const h1Rounds=new Set(),esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
for(const pol of [policy({offer:'keep',place:['bakery','cafe'],look:open=>open[0],duel:'wrong'}),policy({offer:'return',place:['cafe','stall'],look:()=>null,duel:'wrong'}),policy({offer:'keep',place:['stall','cafe'],look:()=>null,duel:'rand'}),policy({offer:'keep',place:['cafe','bakery'],look:open=>open[0],duel:'rand'})]){
 core.use('paris',{v:1,found:[],secret:false,runs:0,run:null},opts);
 for(let step=0;step<300&&core.scene().kind!=='end';step++){const sc=core.scene();
  if(sc.kind==='jump'){if(!core.s.jumped)core.jump();else core.next();continue}
  if(sc.kind==='hub'){if(core.s.visited.length>=sc.max){core.next();continue}core.visit(pol.place(val(sc.spots,core.s).filter(p=>!core.s.visited.includes(p)),core.s));continue}
  if(sc.kind==='search'){const open=sc.spots.map((p,i)=>i).filter(i=>!core.s.looked.includes(i));const i=core.lookLeft()>0&&open.length?pol.look(open,core.s):null;if(i==null)core.next();else core.look(i);continue}
  if(sc.choices&&!core.s.res){const list=core.choicesOf(),x=pol.pick(list,core.s,sc),r=roundOf(core.s.at),n0=core.beats().length;core.pick(x.i);
   if(r&&!okFor(r,x.c.card)){const all=core.beats(),b=Math.min(n0,all.length-1);core.s.beat=b;const cause=x.c.res(core.s)[0];if(cause[0]!=='helene')fail('a wrong card must answer with Helene\'s reason');
    for(const L of ['zh','en']){LANG=L;const txt=g=>g.map(l=>T(l[1],L)).join(' '),first=all[b]||[],seen=all.slice(b).map(txt).join(' '),why=T(cause[1],L);
     if(first.length&&first.every(l=>l[0]==='fx'))fail(`H1: round ${r} miss (${x.c.card}, ${L}) opens on the bare heart line`);
     const head=why.match(L==='zh'?/[^。！？]+[。！？]?/:/[^.!?]+[.!?]?/)[0].trim();
     const iWhy=seen.indexOf(head),iFx=all.slice(b).findIndex(g=>g.some(l=>l[0]==='fx'));
     if(iWhy<0)fail(`H1: round ${r} miss (${x.c.card}, ${L}) never shows the reason "${head}" after the tap`);
     if(iFx>=0&&all.slice(b,b+iFx).map(txt).join(' ').indexOf(head)<0)fail(`H1: round ${r} miss (${x.c.card}, ${L}) shows the heart line before the reason`);
     if(!core.html().includes(esc(txt(first)).slice(0,8)))fail(`H1: round ${r} miss (${x.c.card}, ${L}): the rendered screen is not the first new beat`);
     // The reason itself renders: step to the screen that holds it and read the html.
     const iR=all.findIndex((g,k)=>k>=b&&txt(g).includes(head));core.s.beat=iR;if(!core.html().includes(esc(head)))fail(`H1: round ${r} miss (${x.c.card}, ${L}): the reason "${head}" is not in the rendered html`);core.s.beat=b;
     if(L==='zh'&&zsize(why)>20)fail('H1: reason over 20 Han: '+why)}
    LANG='zh';h1++;h1Rounds.add(r)}
   continue}
  core.next()}}
if(h1<3||![1,2].every(r=>h1Rounds.has(String(r))))fail('H1 probe saw too few misses: '+h1+' in rounds '+[...h1Rounds]);
console.log('elsewhere vip paris: OK ('+pairs+' string pairs, H1 '+h1+' wrong-clue screens show the reason (rounds '+[...h1Rounds].sort()+'), '+taps+' taps checked, '+routes.size+' routes, endings '+JSON.stringify(seenEnd)+', lunch routes '+pairsDone.length+')');
