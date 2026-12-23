// Elsewhere VIP, Life 1 (the Moon): rule H (GAMEPLAY-PLAYBOOK C6, honest cause and effect).
// H1 every loss shows its cause in one line at once; H2 no cue, count or warning disagrees with what then happens;
// H3 a choice that costs the player says so on its control. Plays many first nights with random picks and random timeouts.
import fs from 'node:fs';
import vm from 'node:vm';
const dir='src/vip-games/elsewhere/';
const fail=m=>{throw Error('Elsewhere VIP rule H: '+m)};
const ctx={console,setTimeout,clearTimeout,requestAnimationFrame:f=>f(),document:{addEventListener(){}},window:null};
ctx.window=ctx;vm.createContext(ctx);
for(const f of ['life-moon.js','life-engine.js'])vm.runInContext(fs.readFileSync(dir+f,'utf8'),ctx,{filename:f});
const LIFE=ctx.ELSEWHERE_LIVES.moon,core=ctx.ElsewhereLife._;
const val=(v,st)=>typeof v==='function'?v(st):v;
const txt=l=>Array.isArray(l?.[1])?l[1].join(' | '):String(l?.[1]??'');
const fxOf=res=>(res||[]).filter(l=>l[0]==='fx').map(txt);
const isDuel=at=>/^duel\d$/.test(at);
const need=st=>2+(st.f.override?1:0);
const toMin=t=>{const m=/(\d\d):(\d\d)/.exec(t||'');return m?+m[1]*60+ +m[2]:null};
// High bits: the low bits of this LCG repeat every few calls, which starved some probes (elsewhere-8).
let seed=7;const rnd=n=>{seed=(seed*1103515245+12345)%2147483648;return Math.floor(seed/2147483648*n)};
const hits={retry:0,cred0:0,timeout:0,walks:0,duelChip:0,tally:0,double:0,looks:0,freeLook:0,oneMore:0,last:0,letGo:0};
for(let run=0;run<3000;run++){
 core.use('moon',{v:1,found:[],secret:false,runs:0,run:null},{track(){},lang:()=>run%2?'en':'zh'});
 for(let step=0;step<500;step++){const st=core.s,sc=core.scene();if(sc.kind==='end')break;
  const g=core.beats(),b=st.beat||0;if(g.length&&b<g.length-1){st.beat=b+1;continue}
  const n0=g.length,q=()=>{if(core.scene()===sc)st.beat=Math.min(n0,core.beats().length-1)};
  if(sc.kind==='jump'){if(!(st.at===LIFE.start?st.jumped:st.f['tap_'+st.at])){core.jump();q()}else core.next();continue}
  if(sc.kind==='hub'){const left=val(sc.spots,st).filter(x=>!st.visited.includes(x));if(st.visited.length>=sc.max)core.next();else core.visit(left[rnd(left.length)]);continue}
  if(sc.kind==='search'){
   // H2: the line on entering a place says how many looks there are; that is what the player gets.
   if(!st.looked.length){const said=(val(sc.lines,st)||[]).map(txt).join(' ');const n=/三样|three things/.test(said)?3:/两样|two things/.test(said)?2:null;
    if(n!=null){hits.looks++;if(core.lookLeft()!==n)fail(`${st.at}: the entry line promises ${n} looks, the player gets ${core.lookLeft()}`)}}
   const open=sc.spots.map((x,i)=>i).filter(i=>!st.looked.includes(i)&&(core.lookLeft()>0||sc.spots[i].free?.(st)));
   if(open.length){const i=open[rnd(open.length)],free=!!sc.spots[i].free?.(st),l0=core.lookLeft(),t0=toMin(val(sc.time,st));core.look(i);q();
    // H2/H3: a look marked free uses no look and no time; every other look uses one look and twenty minutes.
    const dl=l0-core.lookLeft(),dt=toMin(val(sc.time,st))-t0;if(free)hits.freeLook++;
    if(free?(dl!==0||dt!==0):(dl!==1||(t0!=null&&dt!==20)))fail(`${st.at}: a ${free?'free':'normal'} look used ${dl} looks and ${dt} minutes`);continue}
   const hp=core.hops();if(hp.length){
    // H2: "Time for one more place" means exactly one: after it the evening goes on, not back to the map.
    const hub=LIFE.scenes[sc.hub||'plan'];core.hop(hp[rnd(hp.length)]);hits.oneMore++;
    if(core.hops().length&&core.lookLeft()<=0)fail('a second "one more place" offer after the first');
    const s2=core.s;s2.looked=[...core.scene().spots.keys()];core.next();if(core.s.at!==hub.after)fail(`after "one more place" the evening must go on to ${hub.after}, not ${core.s.at}`);continue}
   core.next();continue}
  if(sc.choices&&!st.res){const list=core.choicesOf(),timed=!!val(sc.timer,st),at=st.at,h0=st.hits||0;
   if(isDuel(at)){
    // H3: a choice that ends the duel says so on its button.
    for(const {c} of list)if(c.go==='walks'){hits.letGo++;if(!/放他走|he walks/i.test(c.t.join(' ')))fail(`${at}: "${c.t[1]}" ends the duel but its button does not say so`)}}
   if(timed&&rnd(4)===0){core.pick(sc.timeout??-1,true);q();hits.timeout++;
    // H1: a choice the clock made shows "time's up" first.
    if(!/时间到|time's up/i.test(txt(core.s.res[0])))fail(`${at}: a timeout must open with a time's-up line, got ${JSON.stringify(core.s.res[0])}`)}
   else{const x=list[rnd(list.length)];core.pick(x.i);q();
    if(isDuel(at)&&x.c.go!=='walks'){const chips=fxOf(core.s.res);hits.duelChip++;
     // H1: every clue shown in the duel says at once whether it worked.
     if(!chips.length)fail(`${at}: "${x.c.t[1]}" shows no outcome line`);
     const tally=chips.find(t=>/进展|够了|Progress|That's enough/.test(t));if(!tally)fail(`${at}: "${x.c.t[1]}" shows no tally`);
     const m=/(\d+) \/ (\d+)/.exec(tally);hits.tally++;
     // H2: the tally is the true score, "enough" means the duel is won, "counts double" adds two.
     if(+m[1]!==Math.min(st.hits,need(st))||+m[2]!==need(st))fail(`${at}: tally says ${m[1]} / ${m[2]}, the score is ${st.hits} of ${need(st)}`);
     if(chips.some(t=>/counts double|算两样/.test(t))){hits.double++;if(st.hits-h0!==2)fail(`${at}: "counts double" added ${st.hits-h0}`)}
     const enough=/够了|That's enough/.test(tally);core.next();if(enough!==(core.s.at==='caught'))fail(`${at}: tally ${tally} but the next scene is ${core.s.at}`);
     // H2: "Last chance" means there is no further round.
     // elsewhere-8: "Try another clue" (credibility left) means the same round again; "Credibility 0 ... He walks" means he walks.
     const again=chips.some(t=>/再试一条|Try another clue/.test(t)),zero=chips.some(t=>/可信度 0|Credibility 0/.test(t));
     if(again){hits.retry++;if(core.s.at!==at&&core.s.at!=='caught')fail(`${at}: "Try another clue" but the next scene is ${core.s.at}`)}
     if(chips.some(t=>/Credibility −1/.test(t)))hits.minus=(hits.minus||0)+1;
     if(zero){hits.cred0++;if(core.s.at!=='walks')fail(`${at}: credibility 0 but the next scene is ${core.s.at}`)}
     if(at==='duel3'){hits.last++;if(isDuel(core.s.at)&&!(again&&core.s.at==='duel3'))fail('a round after the "last chance" round')}
     if(core.s.at==='walks'){hits.walks++;const first=(val(LIFE.scenes.walks.lines,core.s)||[])[0],need2=need(core.s);
      // H1: when Crane walks, the first line says why: the true count of what he could not explain.
      if(first?.[0]!=='fx'||!txt(first).includes(Math.min(core.s.hits,need2)+' / '+need2))fail(`Crane walks without a one-line cause (${core.s.hits} of ${need2}): ${JSON.stringify(first)}`)}
     continue}}
   continue}
  core.next()}}
// elsewhere-7b: a replay that skips the opening still has Hale name Ella before Crane blames "your astronomer".
{core.use('moon',{v:1,found:['quiet'],secret:false,runs:1,run:null},{track(){},lang:()=>'en'});core.skip();
 for(let i=0;i<40&&core.s.at!=='dome';i++){const g=core.beats();if((core.s.beat||0)<g.length-1){core.s.beat++;continue}const sc=core.scene();if(sc.choices&&!core.s.res){core.pick(core.choicesOf()[0].i);continue}core.next()}
 const said=core.beats().flat().map(txt).join(' ');hits.replayElla=1;if(!/That's Ella, our astronomer/.test(said)||said.indexOf('Ella')>said.indexOf('Your astronomer'))fail('the replay dome must name Ella before Crane blames her: '+said.slice(0,200))}
// Rule J1 (director 22:11Z, in elsewhere-7c): the first night cannot be lost. 2000 seeded random first nights for a careful
// bot (first options) and a sloppy one (random): 0 end in "The Helium Mine"; a night-1 incident ends in "A Quiet Night" with its cause.
{let lost=0,quietInc=0;for(let run=0;run<4000;run++){seed=run*7+1;const sloppy=run%2;core.use('moon',{v:1,found:[],secret:false,runs:0,run:null},{track(){},lang:()=>'en'});
 for(let step=0;step<500;step++){const st=core.s,sc=core.scene();if(sc.kind==='end')break;const g=core.beats(),b=st.beat||0;if(g.length&&b<g.length-1){st.beat=b+1;continue}
  const n0=g.length,q=()=>{if(core.scene()===sc)st.beat=Math.min(n0,core.beats().length-1)};const P=n=>sloppy?rnd(n):0;
  if(sc.kind==='jump'){if(!(st.at===LIFE.start?st.jumped:st.f['tap_'+st.at])){core.jump();q()}else core.next();continue}
  if(sc.kind==='hub'){const left=val(sc.spots,st).filter(x=>!st.visited.includes(x));if(st.visited.length>=sc.max)core.next();else core.visit(left[P(left.length)]);continue}
  if(sc.kind==='search'){const open=sc.spots.map((x,i)=>i).filter(i=>!st.looked.includes(i)&&(core.lookLeft()>0||sc.spots[i].free?.(st)));if(open.length){core.look(open[P(open.length)]);q();continue}const h=core.hops();if(h.length)core.hop(h[P(h.length)]);else core.next();continue}
  if(sc.choices&&!st.res){const list=core.choicesOf();core.pick(list[sloppy?rnd(list.length):(st.at==='crack'?list.length-1:0)].i);q();continue}
  core.next()}
 const e=core.s.ending;if(e==='mine')lost++;if(core.s.f.incident&&e==='quiet'){quietInc++;
  const ep=(LIFE.epilogue?.(core.s,e)||[]).map(x=>Array.isArray(x)?x.join(' | '):String(x)).join(' ');if(!/Clause 7/.test(ep))fail('a night-1 incident ends in A Quiet Night but does not say why: '+ep.slice(0,160))}}
 hits.j1QuietIncident=quietInc;if(lost)fail(`rule J1: ${lost} of 4000 first nights (careful and sloppy bots) end in The Helium Mine`)}
// Rule H2 (scorer A, 7b en #047): a "(a clue you missed)" tag in the recap must be true. Each recap line names only the clue
// it is tagged with (no other clue's object in it), and the tag names that clue.
{const eng=fs.readFileSync(dir+'life-engine.js','utf8');if(!/missedClue:\["（你没找到：%c）","\(a clue you missed: %c\)"\]/.test(eng))fail('the missed-clue tag must name the clue it means');
 const name=d=>LIFE.clues[d].t[1].toLowerCase().replace(/^(a|an|the) /,'');
 for(const [t,c] of LIFE.truth){if(!c||typeof t==='function')continue;const en=t[1].toLowerCase();
  for(const d of Object.keys(LIFE.clues))if(d!==c&&name(d).length>4&&en.includes(name(d)))fail(`the recap line tagged ${c} (${LIFE.clues[c].t[1]}) also names ${d} (${LIFE.clues[d].t[1]}), so a found clue can read as missed: ${t[1]}`)}
 hits.recapTags=LIFE.truth.length}
for(const [k,n] of Object.entries(hits))if(!n)fail('probe never ran: '+k);
console.log('Elsewhere VIP rule H: probes '+JSON.stringify(hits));
