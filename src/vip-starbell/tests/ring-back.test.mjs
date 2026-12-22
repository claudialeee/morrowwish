// VIP Starbell "Ring Back" echo duel: phrase generation per tier, timing judge, bells, and simulated duels
// driven through the pure state machine (createDuel/tick/press) with no DOM.
import assert from 'node:assert/strict';

const R=await import(new URL('../game/js/duel/ring-back.mjs',import.meta.url));
const failed=[];let passed=0;
function check(name,fn){try{fn();passed++;}catch(e){failed.push(name+': '+e.message.split('\n')[0]+(process.env.DEBUG?e.stack:''));}}
const many=(tier,from=0,count=400)=>{const out=[];for(let seed=1;seed<=count;seed++){const rng=R.makeRng(seed);for(let i=0;i<from;i++)R.generatePhrase(tier,rng,i);out.push(R.generatePhrase(tier,rng,from));}return out;};
const kinds=p=>p.map(x=>x.kind);

check('easy (the opening): a wider timing window and a slower beat; off by default.',()=>{
 const plain=R.createDuel({tier:0,seed:3}),easy=R.createDuel({tier:0,seed:3,easy:true});
 assert.equal(plain.easy,false);assert.equal(easy.easy,true);
 assert.ok(Math.abs(R.beatMs(easy,0)/R.beatMs(plain,0)-R.EASY.beat)<1e-9);
 assert.ok(R.EASY.window>1&&R.EASY.beat>1);
});
// The opening (easy) as a first-timer plays it: hit rate acc, each tap up to jit ms off the beat.
const playEasy=(acc,seed,jit,mercy=0)=>{const s=R.createDuel({tier:0,seed,now:0,easy:true,mercy}),rng=R.makeRng(seed*13+3),done=new Set(),rails=new Map();let t=0;
 while(!s.over&&t<400000){t+=8;R.tick(s,t);const p=s.phrase;if(!p)continue;if(!rails.has(p.index))rails.set(p.index,{max:Math.max(...p.notes.map(x=>x.rail)),cleared:!!s.cleared});if(p.called<p.n)continue;
  for(let i=0;i<p.n;i++){const k=p.index+':'+i,at=R.beatTime(p,i)+(rng()*2-1)*jit;if(done.has(k)||t<at)continue;done.add(k);if(p.notes[i].kind==='note'&&rng()<acc)R.press(s,p.notes[i].rail,t);}}
 return {win:s.win,rails:[...rails.values()]};};
check('easy opening (GAME-CRAFT D1/D3): 2 bells until a phrase is cleared; a 70% first-timer with 180 ms slop wins on try 1 or 2.',()=>{
 const idle=playEasy(0,4,0);assert.equal(idle.win,false);assert.ok(idle.rails.every(r=>r.max<=1),'idle: never cleared, so 2 bells throughout');
 let widened=0;for(let k=1;k<=12;k++){const r=playEasy(1,k,0);assert.equal(r.win,true);assert.ok(r.rails.filter(x=>!x.cleared).every(x=>x.max<=1));if(r.rails.some(x=>x.cleared&&x.max>=2))widened++;}
 assert.ok(widened>=1,'after a cleared phrase the next ones use all four bells');
 let ok=0;for(let k=1;k<=12;k++)if(playEasy(.7,k,180).win||playEasy(.7,k+100,180,1).win)ok++;
 assert.ok(ok>=11,'first-timer wins on try 1-2 in '+ok+'/12');
});
check('API surface matches the integration contract.',()=>{
 for(const k of['startDuel','isDuelOpen','generatePhrase','judge','bellsFor'])assert.equal(typeof R[k],'function',k);
 assert.equal(R.isDuelOpen(),false);
});
check('Tier lengths: 3-4 for tier 0/1, 4-5 for tier 2, 5-6 for tier 3.',()=>{
 const want={0:[3,4],1:[3,4],2:[4,5],3:[5,6]};
 for(const t of[0,1,2,3])for(let i=0;i<8;i++)for(const p of many(t,i,60)){assert.ok(p.length>=want[t][0]&&p.length<=want[t][1],`tier ${t} index ${i} length ${p.length}`);
  for(const x of p){assert.ok(x.rail>=0&&x.rail<=3);assert.ok(['note','fake','crack'].includes(x.kind));}}
 const l1=new Set(many(1).map(p=>p.length));assert.deepEqual([...l1].sort(),[3,4],'tier 1 uses both lengths');
});
check('Tier 0: no tricks; its first phrase only uses rails 0-1, later phrases reach all 4.',()=>{
 for(const p of many(0,0))assert.ok(p.every(x=>x.kind==='note'&&x.rail<=1&&!x.speed));
 for(let i=1;i<6;i++)for(const p of many(0,i,80))assert.ok(p.every(x=>x.kind==='note'&&!x.speed));
 assert.ok(many(0,1).some(p=>p.some(x=>x.rail>=2)),'phrase 2 opens rails 2-3');
});
check('Tier 1 has no fakes, cracks or speed-ups.',()=>{for(let i=0;i<10;i++)for(const p of many(1,i,80))assert.ok(p.every(x=>x.kind==='note'&&!x.speed));});
check('Tier 2 adds cracks only (never fakes), never on the first beat or in its first phrase.',()=>{
 for(const p of many(2,0))assert.ok(p.every(x=>x.kind==='note'));
 const ps=many(2,2);assert.ok(ps.some(p=>kinds(p).includes('crack')));
 for(const p of ps){assert.ok(!kinds(p).includes('fake'));assert.equal(p[0].kind,'note');assert.ok(kinds(p).filter(k=>k==='crack').length<=1);}
});
check('Tier 3 mixes fakes, cracks and speed-ups and keeps at least 3 real notes.',()=>{
 const ps=many(3,1);
 assert.ok(ps.some(p=>kinds(p).includes('fake')));assert.ok(ps.some(p=>kinds(p).includes('crack')));assert.ok(ps.some(p=>p.some(x=>x.speed)));
 for(const p of ps){assert.equal(p[0].kind,'note');assert.ok(kinds(p).filter(k=>k==='note').length>=3);
  for(const x of p)if(x.speed)assert.equal(x.kind,'note','speed rides a real note');}
});
check('No rail repeats 3 times in a row.',()=>{for(const t of[1,2,3])for(const p of many(t,1))for(let i=2;i<p.length;i++)assert.ok(!(p[i].rail===p[i-1].rail&&p[i].rail===p[i-2].rail));});
check('Same seed, same phrases.',()=>{assert.deepEqual(many(3,2,5),many(3,2,5));});
check('judge thresholds: <=70 perfect, <=150 good, else miss; sign does not matter.',()=>{
 assert.equal(R.judge(0),'perfect');assert.equal(R.judge(70),'perfect');assert.equal(R.judge(-70),'perfect');
 assert.equal(R.judge(71),'good');assert.equal(R.judge(150),'good');assert.equal(R.judge(-150),'good');
 assert.equal(R.judge(151),'miss');assert.equal(R.judge(-400),'miss');assert.equal(R.judge(NaN),'miss');
});
check('bellsFor: lose 0, win 1, >=70% 2, >=90% with cat above half 3.',()=>{
 const st=(p,m,hp,extra={})=>({perfect:p,good:0,miss:m,chords:0,fakesSkipped:0,fakesHit:0,cracksSkipped:0,cracksHit:0,hpLeftPct:hp,...extra});
 assert.equal(R.bellsFor(st(10,0,100),false),0);
 assert.equal(R.bellsFor(st(6,4,80),true),1);
 assert.equal(R.bellsFor(st(7,3,80),true),2);
 assert.equal(R.bellsFor(st(9,1,51),true),3);
 assert.equal(R.bellsFor(st(9,1,50),true),2,'cat at exactly half: not 3');
 assert.equal(R.bellsFor(st(8,0,90,{fakesHit:2}),true),2,'hitting fakes counts against the rate');
 assert.equal(R.bellsFor(st(8,1,90,{cracksSkipped:2}),true),3,'skipping tricks counts for it');
});

// ---------- simulated duels
// bot: per response note it plays offset ms off the beat (or skips); on trick beats it presses if hitTricks.
function run({tier=1,loadout=[],seed=3,offset=()=>0,hitTricks=false,wrong=()=>false,foeHp,maxMs=600000,toneCap,once=false}={}){
 const s=R.createDuel({tier,loadout,seed,foeHp,now:0,toneCap,once});const log=[];let t=0;const step=8;const plan=new Map();
 while(!s.over&&t<maxMs){
  for(const e of R.tick(s,t)){log.push(e);}
  const p=s.phrase;
  if(p&&p.called===p.n)for(let i=0;i<p.n;i++){
   const key=p.index+':'+i,x=p.notes[i];
   if(!plan.has(key))plan.set(key,x.kind!=='note'?(hitTricks?0:null):offset(p.index,i)); // decided once per beat
   const off=plan.get(key);if(off==null||off==='done')continue;
   const at=R.beatTime(p,i)+off;
   if(t>=at){plan.set(key,'done');const rail=wrong(p.index,i)?(x.rail+1)%4:x.rail;for(const e of R.press(s,rail,t))log.push(e);}
  }
  t+=step;
 }
 return {s,log,t,res:R.resultOf(s)};
}
check('Perfect player wins tier 0 in about 3 phrases with 3 bells.',()=>{
 const {s,res,t}=run({tier:0});
 assert.equal(res.win,true);assert.equal(res.bells,3);assert.equal(s.stats.miss,0);
 assert.ok(s.index+1<=3,'phrases '+(s.index+1));assert.ok(t<25000,'tier 0 lasts '+t);
});
check('Doing nothing in tier 0 still takes a while to lose (half miss damage), and gives 0 bells.',()=>{
 const {res,s,t}=run({tier:0,offset:()=>null});
 assert.equal(res.win,false);assert.equal(res.bells,0);assert.ok(s.index>=4,'survived phrases '+(s.index+1));assert.ok(t>20000);
});
check('Tier 1 lasts about a minute for a decent player (mixed perfect/good, ~1 in 10 missed).',()=>{
 const times=[];
 for(let seed=1;seed<=20;seed++){
  const rng=R.makeRng(seed*31);
  const {res,t}=run({tier:1,seed,offset:()=>{const r=rng();return r<.1?null:r<.55?(rng()*120-60):(rng()*180-90)>0?110:-110;}});
  assert.equal(res.win,true,'seed '+seed);times.push(t);
 }
 const avg=times.reduce((a,b)=>a+b,0)/times.length;
 assert.ok(avg>45000&&avg<80000,'average tier 1 duel '+Math.round(avg)+' ms');
});
check('Tier 2-3 decent duels land in 45-90 s.',()=>{
 for(const tier of[2,3]){const times=[];
  for(let seed=1;seed<=12;seed++){const rng=R.makeRng(seed*17+tier);
   const {res,t}=run({tier,seed,offset:()=>{const r=rng();return r<.08?null:r<.6?0:110;}});assert.equal(res.win,true,`tier ${tier} seed ${seed}`);times.push(t);}
  const avg=times.reduce((a,b)=>a+b,0)/times.length;assert.ok(avg>45000&&avg<90000,`tier ${tier} average ${Math.round(avg)} ms`);}
});
check('Judging: timing offsets map to perfect/good/miss and damage; late notes auto-miss.',()=>{
 const {log}=run({tier:1,offset:(ph,i)=>[0,100,180,null][i%4],foeHp:9999,maxMs:30000});
 const j=log.filter(e=>e.type==='judge');
 assert.ok(j.some(e=>e.result==='perfect'&&e.dmg===10));assert.ok(j.some(e=>e.result==='good'&&e.dmg===6));
 assert.ok(j.filter(e=>e.result==='miss').every(e=>e.hurt===R.MISS_DMG[1]));
});
check('Wrong rail is a miss; a stray tap far from any beat is ignored.',()=>{
 const {s,log}=run({tier:1,wrong:(ph,i)=>i===0,foeHp:9999,maxMs:20000});
 assert.ok(log.some(e=>e.type==='judge'&&e.result==='miss'));
 const d=R.createDuel({tier:1,seed:1,now:0});R.tick(d,1700);const p=d.phrase;R.tick(d,p.respT0-p.beat*.5);
 assert.deepEqual(R.press(d,0,p.respT0-p.beat*.5).map(e=>e.type),['tap']);
 assert.deepEqual(R.press(d,0,p.t0+10).map(e=>e.type),['tap'],'taps during the call are ignored');
 assert.ok(s.stats.miss>0);
});
check('Chord: a clean phrase lands +15 and the chord count; a miss breaks it.',()=>{
 const {log,s}=run({tier:1,foeHp:9999,maxMs:40000,offset:(ph,i)=>ph===1&&i===0?null:0});
 const ends=log.filter(e=>e.type==='phraseEnd');
 assert.equal(ends.find(e=>e.index===0).chord,true);assert.equal(ends.find(e=>e.index===1).chord,false);
 assert.ok(log.filter(e=>e.type==='chord').every(e=>e.dmg===15));assert.ok(s.stats.chords>=2);
});
check('Fakes and cracks: hitting heals the foe / hurts the cat; skipping counts as skipped.',()=>{
 const hit=run({tier:3,hitTricks:true,foeHp:99999,maxMs:90000});
 assert.ok(hit.s.stats.fakesHit>0&&hit.s.stats.cracksHit>0);
 assert.ok(hit.log.some(e=>e.type==='fakeHit'&&e.heal===8));assert.ok(hit.log.some(e=>e.type==='crackHit'&&e.hurt===15));
 const phr=hit.log.filter(e=>e.type==='phraseEnd');assert.ok(phr.length>0);
 const skip=run({tier:3,foeHp:99999,maxMs:90000});
 assert.ok(skip.s.stats.fakesSkipped>0&&skip.s.stats.cracksSkipped>0);assert.equal(skip.s.stats.fakesHit+skip.s.stats.cracksHit,0);
 assert.equal(skip.s.catHp,100,'a perfect skipper never takes damage');
});
check('Speed-up makes the next phrase 12% faster; Root slows the phrase after a chord by 10%.',()=>{
 const s=R.createDuel({tier:3,seed:5,now:0});const base=R.beatMs(s,0);
 s.speedNext=true;assert.ok(Math.abs(R.beatMs(s,0)-base/1.12)<1e-6);
 s.speedNext=false;s.rootNext=true;assert.ok(Math.abs(R.beatMs(s,0)-base/.9)<1e-6);
 const {log}=run({tier:1,loadout:['root'],foeHp:9999,maxMs:20000});
 const ph=log.filter(e=>e.type==='phrase');assert.ok(ph.length>=2);
 const d=R.createDuel({tier:1,loadout:['root'],seed:3,now:0});assert.ok(d.loadout.has('root'));
});
check('Loadout trade-offs: every tone has a gain and a price (Tide, Lantern, Gale, Mirror, Star, Root).',()=>{
 const tide=run({tier:1,loadout:['tide'],foeHp:9999,maxMs:30000,offset:(ph,i)=>ph===0&&i===0?null:0});
 assert.ok(tide.log.some(e=>e.type==='judge'&&e.heal===3));assert.equal(tide.s.catHp,100,'healed back after the miss');
 const tg=run({tier:1,loadout:['tide'],foeHp:9999,maxMs:20000,offset:()=>110}).log.filter(e=>e.type==='judge'&&e.result==='good');
 assert.ok(tg.length&&tg.every(e=>e.dmg===R.DMG.tideGood),'Tide\'s price: a Good hits only 3');
 assert.ok(run({tier:1,foeHp:9999,maxMs:20000,offset:()=>110}).log.filter(e=>e.type==='judge'&&e.result==='good').every(e=>e.dmg===6),'no Tide: a Good hits 6');
 const lan=run({tier:1,loadout:['lantern'],foeHp:9999,maxMs:20000});assert.ok(lan.log.filter(e=>e.type==='chord').every(e=>e.dmg===23));
 const gale=run({tier:1,loadout:['gale'],foeHp:9999,maxMs:30000,offset:(ph,i)=>i===0?null:0});
 assert.ok(gale.log.some(e=>e.result==='forgiven'));assert.equal(gale.s.stats.miss,0);assert.equal(gale.s.catHp,100);
 assert.ok(gale.log.filter(e=>e.type==='phraseEnd').every(e=>e.chord),'a forgiven miss keeps the chord');
 const gp=gale.log.filter(e=>e.type==='judge'&&e.result==='perfect');assert.ok(gp.length&&gp.every(e=>e.dmg===R.DMG.galePerfect),'Gale\'s price: a Perfect hits only 6');
 // Lantern's price: a miss in phrase 1 breaks phrase 2's chord too (phrase 2 played clean)
 const lb=run({tier:1,loadout:['lantern'],foeHp:9999,maxMs:40000,offset:(ph,i)=>ph===1&&i===0?null:0}).log.filter(e=>e.type==='phraseEnd');
 assert.deepEqual(lb.slice(0,4).map(e=>e.chord),[true,false,false,true]);
 assert.deepEqual(run({tier:1,foeHp:9999,maxMs:40000,offset:(ph,i)=>ph===1&&i===0?null:0}).log.filter(e=>e.type==='phraseEnd').slice(0,4).map(e=>e.chord),[true,false,true,true],'no Lantern: only the missed phrase');
 // Root's price: each chord's slower phrase comes with the foe healing 5
 const rt=run({tier:1,loadout:['root'],foeHp:9999,maxMs:20000});const rch=rt.log.filter(e=>e.type==='chord');
 const dealt=rt.log.filter(e=>e.type==='judge').reduce((a,e)=>a+(e.dmg|0),0)+rch.reduce((a,e)=>a+e.dmg,0);
 assert.ok(rch.length>=2);assert.equal(9999-rt.s.foeHp,dealt-R.DMG.rootHeal*rch.length);
 const gale2=run({tier:1,loadout:['gale'],foeHp:9999,maxMs:30000,offset:(ph,i)=>i<2?null:0});assert.ok(gale2.s.stats.miss>0,'only one per phrase');
 const mir=run({tier:3,loadout:['mirror'],foeHp:9999,maxMs:60000});assert.ok(mir.log.some(e=>e.type==='fakeSkip'&&e.dmg===4));
 const mh=run({tier:3,loadout:['mirror'],hitTricks:true,foeHp:9999,maxMs:60000}).log.filter(e=>e.type==='fakeHit');assert.ok(mh.length&&mh.every(e=>e.heal===16),'Mirror\'s price: a rung fake heals it double');
 const star=run({tier:1,loadout:['star'],foeHp:9999,maxMs:40000});const ch=star.log.filter(e=>e.type==='chord');
 assert.ok(ch.length>=3);assert.equal(ch[2].dmg,30);assert.equal(ch[0].dmg,15-R.DMG.starCost,'Star\'s price: other chords deal 5 less');
 // Star's price: a phrase with no chord resets the count (3rd chord IN A ROW)
 const sb=run({tier:1,loadout:['star'],foeHp:9999,maxMs:60000,offset:(ph,i)=>ph===2&&i===0?null:0}).log.filter(e=>e.type==='chord').map(e=>e.dmg);
 assert.deepEqual(sb.slice(0,5),[10,10,10,10,30],'chords 1,2 | miss | 3,4,5: the 5th chord overall is the 3rd in a row');
 assert.equal(R.createDuel({loadout:['tide','bogus','gale']}).loadout.size,2,'unknown tones dropped');
});
check('Duel ends: win when the foe empties, lose when the cat empties; no events after the end.',()=>{
 const w=run({tier:1});assert.equal(w.s.win,true);assert.equal(w.s.foeHp,0);assert.equal(w.log.filter(e=>e.type==='end').length,1);
 const l=run({tier:2,offset:()=>null});assert.equal(l.s.win,false);assert.equal(l.s.catHp,0);
 assert.deepEqual(R.tick(l.s,l.t+5000),[]);assert.equal(R.press(l.s,0,l.t+5000)[0].type,'tap');
 assert.equal(R.resultOf(l.s).bells,0);assert.equal(R.resultOf(w.s).bells,3);
});
check('shiftTime pauses: a 10 s stall does not turn into misses.',()=>{
 const s=R.createDuel({tier:1,seed:2,now:0});R.tick(s,1700);const p=s.phrase;const before=p.respT0;
 R.shiftTime(s,10000);assert.equal(p.respT0,before+10000);
 const ev=R.tick(s,1700+5000);assert.ok(!ev.some(e=>e.type==='judge'));
});
check('Default foe HP per tier and foe.hp override.',()=>{
 assert.deepEqual([0,1,2,3].map(t=>R.createDuel({tier:t}).foeMax),[...R.FOE_HP]);
 assert.equal(R.createDuel({tier:1,foeHp:150}).foeMax,150);
});


// ---------- loadout words and the bell setup card on a tiny fake DOM (no browser)
const L=R;
const cjk=/[\u4e00-\u9fff]/;
check('Loadout words: every engine tone has a bilingual name and duel effect; rows follow owned order and picks.',()=>{
 assert.deepEqual([...L.TONE_ORDER].sort(),[...R.TONE_IDS].sort());
 for(const id of R.TONE_IDS)for(const pair of[L.TONE_NAMES[id],L.DUEL_TEXT[id]]){assert.ok(cjk.test(pair[0])&&!cjk.test(pair[1]),id);assert.ok([...pair[0]].length<=16&&pair[1].length<=44,id+' fits a 320px toggle');}
 assert.match(L.DUEL_TEXT.tide[1],/Perfect/);assert.match(L.DUEL_TEXT.lantern[1],/50/);assert.match(L.DUEL_TEXT.star[1],/3rd chord/);
 assert.match(L.DUEL_TEXT.gale[1],/Forgives a miss.*Perfects hit 6/);assert.match(L.DUEL_TEXT.root[1],/chord.*slower.*heals 5/);assert.match(L.DUEL_TEXT.mirror[1],/Fakes shown.*heal it 2x/);
 assert.match(L.DUEL_TEXT.lantern[1],/miss breaks the next/);assert.match(L.DUEL_TEXT.tide[1],/Good hits only 3/);assert.match(L.DUEL_TEXT.star[1],/in a row x2.*other chords -5/);
 for(const id of R.TONE_IDS)assert.match(L.DUEL_TEXT[id][0],/；|，/,id+': a gain and a price');
 const rows=L.setupRows(['star','tide','bogus','gale'],['gale','root']);
 assert.deepEqual(rows.map(r=>[r.id,r.on]),[['tide',false],['gale',true],['star',false]],'bell-tones order, only owned, picks on');
 assert.equal(L.slotLine(1,2,true),'带上铃音 1/2');assert.equal(L.slotLine(2,3,false),'Bell tones 2/3');
});
function fakeDom(){
 const camel=k=>k.replace(/-([a-z])/g,(_,c)=>c.toUpperCase());
 const matchOne=(e,sel)=>{
  if(sel[0]==='#')return e.id===sel.slice(1);
  const m=sel.match(/^([a-z]*)((?:\.[\w-]+)*)(?:\[([\w-]+)="([^"]*)"\])?$/i);if(!m)return false;
  if(m[1]&&e.tagName!==m[1].toUpperCase())return false;
  for(const c of m[2].split('.').filter(Boolean))if(!e.classList.contains(c))return false;
  if(m[3]){const k=m[3];const v=k.startsWith('data-')?e.dataset[camel(k.slice(5))]:e.attrs[k];if(v!==m[4])return false;}
  return true;
 };
 const matches=(e,sel)=>{const parts=sel.trim().split(/\s+/);if(!matchOne(e,parts.pop()))return false;let p=e.parent;
  while(parts.length&&p){if(matchOne(p,parts[parts.length-1]))parts.pop();p=p.parent;}return!parts.length;};
 class El{
  constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.parent=null;this.dataset={};this.attrs={};this.on={};this.style={};this.cls=new Set();this.text='';
   const self=this;this.classList={add:(...c)=>c.forEach(x=>self.cls.add(x)),remove:(...c)=>c.forEach(x=>self.cls.delete(x)),contains:c=>self.cls.has(c),toggle:(c,f)=>{const on=f===undefined?!self.cls.has(c):!!f;on?self.cls.add(c):self.cls.delete(c);return on;}};}
  get className(){return[...this.cls].join(' ');} set className(v){this.cls=new Set(String(v).split(/\s+/).filter(Boolean));}
  get textContent(){return this.text+this.children.map(c=>c.textContent).join('');} set textContent(v){this.children.forEach(c=>c.parent=null);this.children=[];this.text=String(v);}
  get firstChild(){return this.children[0]||null;} get offsetWidth(){return 0;} get isConnected(){let e=this;while(e.parent)e=e.parent;return e===doc.root;}
  append(...n){for(const c of n){if(typeof c==='string'){this.text+=c;continue;}c.remove();c.parent=this;this.children.push(c);}}
  appendChild(c){this.append(c);return c;} replaceChildren(...n){this.children.forEach(c=>c.parent=null);this.children=[];this.text='';this.append(...n);}
  remove(){if(this.parent){this.parent.children=this.parent.children.filter(c=>c!==this);this.parent=null;}}
  setAttribute(k,v){this.attrs[k]=String(v);} getAttribute(k){return k in this.attrs?this.attrs[k]:null;}
  addEventListener(t,fn){(this.on[t]||=[]).push(fn);} removeEventListener(){}
  fire(t,ev={}){for(const fn of this.on[t]||[])fn({preventDefault(){},stopPropagation(){},timeStamp:0,target:this,...ev});}
  click(){this.fire('click');} focus(){doc.activeElement=this;}
  all(){return this.children.flatMap(c=>[c,...c.all()]);}
  querySelectorAll(sel){return this.all().filter(e=>matches(e,sel));} querySelector(sel){return this.querySelectorAll(sel)[0]||null;}
  closest(sel){let e=this;while(e){if(matches(e,sel))return e;e=e.parent;}return null;}
 }
 const doc={root:new El('html'),activeElement:null,createElement:t=>new El(t),getElementById:id=>doc.root.all().find(e=>e.id===id)||null,querySelector:sel=>doc.root.querySelector(sel)};
 doc.head=new El('head');doc.body=new El('body');doc.root.append(doc.head,doc.body);
 const win={keys:{},addEventListener(t,fn){(this.keys[t]||=[]).push(fn);},removeEventListener(t,fn){this.keys[t]=(this.keys[t]||[]).filter(f=>f!==fn);},
  key(type,key,target=doc.body){let prevented=false;const ev={key,target,repeat:false,timeStamp:0,preventDefault(){prevented=true;},stopPropagation(){},stopImmediatePropagation(){}};for(const fn of[...(this.keys[type]||[])])fn(ev);return prevented;}};
 const raf={n:0};
 return {doc,win,raf,install(){globalThis.document=doc;globalThis.window=win;globalThis.requestAnimationFrame=()=>++raf.n;globalThis.cancelAnimationFrame=()=>{};},
  uninstall(){delete globalThis.document;globalThis.window={}; /* late audio unlocks still find a window (no AudioContext) */delete globalThis.requestAnimationFrame;delete globalThis.cancelAnimationFrame;}};
}
function withDom(fn){const f=fakeDom();f.install();try{return fn(f);}finally{f.uninstall();}}
function fakeTones(owned,equip,slots=2){
 const log=[];let eq=[...equip];
 return {log,slots,tones:owned,picked:()=>[...eq],toggle(id){log.push(id);if(eq.includes(id)){eq=eq.filter(x=>x!==id);return{ok:true};}if(eq.length>=slots)return{ok:false,reason:'full'};eq.push(id);return{ok:true};}};
}
check('Setup card: shows foe, slots and one toggle per owned tone; the beat waits; picks go through toggle(); Start runs the picked tones.',()=>withDom(({doc,win,raf})=>{
 const setup=fakeTones(['tide','gale','star'],['tide']);let ended=null;
 const h=R.startDuel({host:doc.body,foe:{name:['镜中幻灵','Mirror Wraith']},tier:2,loadout:['root'],setup,onEnd:r=>ended=r});
 const root=doc.querySelector('#sb-duel');assert.ok(root&&root.dataset.tier==='2');assert.equal(root.querySelectorAll('.sbd-rail').length,4,'rails stay mounted for the bot');
 const card=root.querySelector('.sbd-setup');assert.ok(card,'card shown');assert.equal(root.dataset.setup,'1');
 assert.match(card.textContent,/Mirror Wraith/);assert.match(card.querySelector('.sbd-setup-slots').textContent,/Bell tones 1\/2/);
 const tones=card.querySelectorAll('button.sbd-tone');assert.deepEqual(tones.map(b=>[b.dataset.tone,b.getAttribute('aria-pressed')]),[['tide','true'],['gale','false'],['star','false']]);
 assert.match(tones[1].textContent,/Forgives a miss/);
 const start=card.querySelector('button.sbd-start');assert.ok(start);assert.equal(doc.activeElement,start,'Start has focus');
 assert.equal(h.state,null,'no duel state before Start');assert.equal(raf.n,0,'the beat has not started');assert.equal(R.isSetupOpen(),true);
 assert.equal(win.key('keydown','q'),true,'Q is swallowed on the card');assert.equal(h.state,null);
 card.querySelector('[data-tone="gale"]').click();assert.deepEqual(setup.log,['gale']);
 assert.equal(root.querySelector('[data-tone="gale"]').getAttribute('aria-pressed'),'true');assert.match(root.querySelector('.sbd-setup-slots').textContent,/2\/2/);
 root.querySelector('[data-tone="star"]').click();assert.match(root.querySelector('.sbd-setup-note').textContent,/All slots used/);
 assert.equal(root.querySelector('[data-tone="star"]').getAttribute('aria-pressed'),'false');
 assert.equal(win.key('keydown','Enter',root.querySelector('[data-tone="tide"]')),false,'Enter on a focused toggle keeps its own click');assert.equal(h.state,null);
 assert.equal(win.key('keydown','Enter'),true,'Enter elsewhere starts');
 assert.ok(h.state,'duel state after Start');assert.deepEqual([...h.state.loadout].sort(),['gale','tide'],'the picked tones, not opts.loadout');
 assert.equal(root.querySelector('.sbd-setup'),null);assert.equal(root.dataset.setup,undefined);assert.equal(raf.n,1,'the beat starts now');assert.equal(R.isSetupOpen(),false);
 assert.ok(root.querySelectorAll('.sbd-chip').length===2);
 h.stop();assert.equal(R.isDuelOpen(),false);assert.equal(ended,null);
}));
check('Setup card: Start is one tap with the remembered picks; no owned tone means no card.',()=>withDom(({doc,raf})=>{
 const setup=fakeTones(['tide','mirror'],['mirror']);
 let h=R.startDuel({host:doc.body,tier:1,setup});doc.querySelector('.sbd-start').click();
 assert.deepEqual([...h.state.loadout],['mirror']);assert.equal(setup.log.length,0);h.stop();
 h=R.startDuel({host:doc.body,tier:1,loadout:['tide'],setup:{slots:2,tones:[],picked:()=>[],toggle(){}}});
 assert.equal(doc.querySelector('.sbd-setup'),null);assert.ok(h.state,'starts at once');assert.deepEqual([...h.state.loadout],['tide']);h.stop();
 h=R.startDuel({host:doc.body,tier:0,loadout:[]});assert.equal(doc.querySelector('.sbd-setup'),null);assert.ok(h.state);assert.ok(raf.n>=2);h.stop();
}));

// ---------- tone cues: the engine says when a tone fires; the view flashes its chip and shows the cue line
const tones=log=>log.filter(e=>e.type==='tone'&&!e.cost); // the gains; a paid price is a {cost:true} event
check('Tone events: each tone reports when it actually fires (Tide only when it heals).',()=>{
 const tide=run({tier:1,loadout:['tide'],foeHp:9999,maxMs:30000,offset:(ph,i)=>ph===0&&i===0?null:0});
 const tt=tones(tide.log);assert.ok(tt.length>=1&&tt.every(e=>e.tone==='tide'&&e.value>0&&e.value<=3));
 assert.equal(tt.reduce((a,e)=>a+e.value,0),R.MISS_DMG[1],'heals back exactly the one miss');
 assert.equal(tones(run({tier:1,loadout:['tide'],foeHp:9999,maxMs:30000}).log).length,0,'a full cat: Tide stays quiet');
 const gale=run({tier:1,loadout:['gale'],foeHp:9999,maxMs:30000,offset:(ph,i)=>i===0?null:0});
 assert.equal(tones(gale.log).filter(e=>e.tone==='gale').length,gale.log.filter(e=>e.result==='forgiven').length);
 const mir=run({tier:3,loadout:['mirror'],foeHp:9999,maxMs:60000});
 assert.equal(tones(mir.log).filter(e=>e.tone==='mirror'&&e.value===4).length,mir.s.stats.fakesSkipped);
 const mix=run({tier:1,loadout:['lantern','star','root'],foeHp:9999,maxMs:60000});const ch=mix.log.filter(e=>e.type==='chord');
 assert.ok(ch.length>=3);
 assert.equal(tones(mix.log).filter(e=>e.tone==='lantern').length,ch.length);assert.equal(tones(mix.log).filter(e=>e.tone==='root').length,ch.length);
 assert.equal(tones(mix.log).filter(e=>e.tone==='star').length,Math.floor(ch.length/3));
 assert.equal(tones(run({tier:1,foeHp:9999,maxMs:30000}).log).length,0,'no loadout, no tone events');
});
check('Cue words: short bilingual lines per tone; one line for a chord that fires several.',()=>{
 for(const id of R.TONE_IDS){const z=R.cueText({type:'tone',tone:id,value:3},true),e=R.cueText({type:'tone',tone:id,value:3},false);
  assert.ok(z.startsWith(R.TONE_NAMES[id][0])&&e.startsWith(R.TONE_NAMES[id][1]),id);assert.ok([...z].length<=10&&e.length<=26,id+' is short');}
 assert.equal(R.cueText({tone:'tide',value:3},true),'潮音 +3');assert.equal(R.cueText({tone:'tide',value:3},false),'Tide +3');
 assert.equal(R.cueText({tone:'mirror',value:4},false),'Mirror +4');
 assert.equal(R.cueLine([{type:'chord'},{type:'tone',tone:'lantern'},{type:'tone',tone:'star'}],false),'Lantern: chord +50% · Star: chord doubled');
 assert.equal(R.cueLine([],true),'');
});
function clock(){const c={t:1000,cbs:[]};const perf=Object.getOwnPropertyDescriptor(globalThis,'performance');
 Object.defineProperty(globalThis,'performance',{value:{now:()=>c.t},configurable:true,writable:true});
 globalThis.requestAnimationFrame=fn=>{c.cbs.push(fn);return c.cbs.length;};
 c.step=ms=>{c.t+=ms;const f=c.cbs.splice(0);for(const fn of f)fn(c.t);};c.restore=()=>Object.defineProperty(globalThis,'performance',perf);return c;}
check('View: equipped tone chips show their names; when Tide heals, its chip flashes and the cue line says "Tide +3".',()=>withDom(({doc,win})=>{
 const c=clock();
 try{
  const h=R.startDuel({host:doc.body,tier:1,seed:4,loadout:['tide','gale'],foe:{name:['x','x'],hp:9999}});
  const root=doc.querySelector('#sb-duel');
  assert.deepEqual(root.querySelectorAll('.sbd-tones .sbd-chip').map(x=>[x.dataset.tone,x.textContent]),[['tide','Tide'],['gale','Gale']]);
  const cue=root.querySelector('.sbd-cue');assert.ok(cue,'cue line mounted');assert.equal(cue.getAttribute('aria-live'),'polite');
  const seen=new Set(),flashed=new Set();const done=new Set();
  for(let k=0;k<4000&&!seen.has('Tide +3');k++){
   c.step(8);const s=h.state,p=s.phrase;
   if(p&&p.called===p.n)for(let i=0;i<p.n;i++){const key=p.index+':'+i;if(done.has(key))continue;
    if(p.index===0&&i<2){done.add(key);continue;}       // let two notes pass: Gale forgives one, the other hurts
    if(c.t>=R.beatTime(p,i)){done.add(key);win.key('keydown',R.RAILS[p.notes[i].rail].key.toLowerCase());}}
   if(cue.textContent)seen.add(cue.textContent);
   for(const x of root.querySelectorAll('.sbd-chip.fire'))flashed.add(x.dataset.tone);
  }
  assert.ok(seen.has('Gale: miss forgiven'),'gale cue: '+[...seen]);assert.ok(seen.has('Tide +3'),'tide cue: '+[...seen]);
  assert.ok(flashed.has('tide')&&flashed.has('gale'),'chips flash: '+[...flashed]);assert.ok(cue.classList.contains('show'));
  h.stop();
 }finally{c.restore();}
}));

// ---------- the finale callback: every earned tone, each one echoing once
const ALL6=['tide','mirror','root','lantern','gale','star'];
check('One-time echo: toneCap lifts the 3 cap for that duel only; the default cap stays 3.',()=>{
 assert.equal(R.createDuel({loadout:ALL6}).loadout.size,3);
 const d=R.createDuel({loadout:ALL6,toneCap:6,once:true});assert.equal(d.loadout.size,6);assert.equal(d.once,true);
 assert.equal(R.createDuel({loadout:ALL6,toneCap:99}).loadout.size,6);assert.equal(R.createDuel({loadout:ALL6,toneCap:null}).loadout.size,3);
 assert.equal(R.createDuel({loadout:['tide','tide','gale']}).loadout.size,2,'duplicates count once');
});
check('One-time echo: each tone fires at most once in the duel (and does fire when it can).',()=>{
 // tier 1: chords every phrase, a miss in phrases 0 and 2 (first is forgiven by Gale, the next one hurts and Tide heals it)
 const a=run({tier:1,loadout:ALL6,toneCap:6,once:true,foeHp:9999,maxMs:90000,offset:(ph,i)=>(ph===0||ph===2)&&i===0?null:0});
 const t=tones(a.log),count=id=>t.filter(e=>e.tone===id).length;
 for(const id of ALL6)assert.ok(count(id)<=1,id+' fired '+count(id));
 for(const id of ['tide','root','lantern','gale','star'])assert.equal(count(id),1,id+' answers once');
 assert.ok(t.every(e=>e.once===true),'cues know they are one-time');
 assert.equal(a.log.filter(e=>e.result==='forgiven').length,1,'Gale forgives one miss in the whole duel');
 const ch=a.log.filter(e=>e.type==='chord').map(e=>e.dmg);
 assert.equal(ch[0],23,'Lantern only lifts the first chord (15 x1.5; no standing Star price in once mode)');assert.equal(ch.filter(d=>d===30).length,1,'Star doubles one chord: '+ch.join(','));const k=ch.indexOf(30);assert.ok(ch.slice(1).every((d,j)=>j+1===k||d===15),'no standing prices in once mode: '+ch.join(','));
 assert.ok(t.find(e=>e.tone==='tide').value>0,'Tide waited for a hurt cat');
 assert.deepEqual([...a.s.spent].sort(),['gale','lantern','root','star','tide']);
 const m=run({tier:3,loadout:['mirror'],toneCap:6,once:true,foeHp:99999,maxMs:120000});
 assert.ok(m.s.stats.fakesSkipped>=2,'several fakes skipped');assert.equal(m.log.filter(e=>e.type==='fakeSkip'&&e.dmg>0).length,1,'Mirror pays once');
 assert.equal(R.toneLive(m.s,'mirror'),false,'and then stops marking fakes early');
 const n=run({tier:1,loadout:['lantern'],foeHp:9999,maxMs:30000});assert.ok(n.log.filter(e=>e.type==='chord').every(e=>e.dmg===23),'normal duels keep firing every time');
});
check('Echo card: the finale lists every earned tone in one line (no choices); Start runs all of them once.',()=>withDom(({doc,raf})=>{
 assert.equal(R.echoLine(['mirror','tide','star'],true),'你走过的每一种铃音都来回应：潮音、镜音、星音');
 assert.equal(R.echoLine(['mirror','tide'],false),'Every tone you earned answers: Tide, Mirror');
 const h=R.startDuel({host:doc.body,tier:3,foe:{name:['噬忆兽','Memory Devourer'],hp:480},loadout:ALL6,toneCap:6,once:true,setup:{echo:true,tones:ALL6}});
 const card=doc.querySelector('.sbd-setup');assert.ok(card&&card.classList.contains('sbd-echo'));
 assert.equal(card.querySelectorAll('.sbd-tone').length,0,'no toggles');
 assert.match(card.querySelector('.sbd-echo-line').textContent,/^Every tone you earned answers: Tide, Mirror, Root, Lantern, Gale, Star$/);
 assert.match(card.textContent,/Each one echoes once/);assert.equal(h.state,null);assert.equal(raf.n,0);
 card.querySelector('.sbd-start').click();
 assert.equal(h.state.loadout.size,6);assert.equal(h.state.once,true);assert.equal(doc.root.querySelectorAll('.sbd-chip').length,6);
 h.stop();
}));
check('Difficulty: a miss costs 6/6/9/12 by tier; a 80% player wins tier 1, a sloppy 50% or idle player loses it, a 90% player wins tier 3.',()=>{
 assert.deepEqual([...R.MISS_DMG],[6,6,9,12]);
 const play=(tier,acc,seed,mercy=0)=>{const s=R.createDuel({tier,seed,now:0,mercy}),rng=R.makeRng(seed*7+1),done=new Set();let t=0;
  while(!s.over&&t<400000){t+=8;R.tick(s,t);const p=s.phrase;if(!p||p.called<p.n)continue;for(let i=0;i<p.n;i++){const k=p.index+':'+i;if(done.has(k)||t<R.beatTime(p,i))continue;done.add(k);if(p.notes[i].kind==='note'&&rng()<acc)R.press(s,p.notes[i].rail,t+20);}}
  return s.win;};
 const wins=(tier,acc)=>{let w=0;for(let k=1;k<=12;k++)if(play(tier,acc,k))w++;return w;};
 assert.equal(wins(1,.8),12);assert.ok(wins(1,.5)<=2,'sloppy loses tier 1');assert.equal(wins(1,0),0,'idle loses');assert.equal(wins(3,.9),12);
 // Mercy: each loss in a row takes 2 off a miss, floor 4. A sloppy player gets through; an idle one never does.
 assert.deepEqual([0,1,2,3,4,9].map(m=>R.missDamage(3,m)),[12,10,8,6,4,4]);assert.deepEqual([0,1,5].map(m=>R.missDamage(2,m)),[9,7,4]);assert.deepEqual([0,1].map(m=>R.missDamage(1,m)),[6,4]);assert.equal(R.missDamage(0,3),4);
 const mw=(tier,acc,m)=>{let w=0;for(let k=1;k<=12;k++)if(play(tier,acc,k,m))w++;return w;};
 globalThis.__mercyTable=[[1,.5],[2,.55],[3,.55],[3,.6]].map(([t,a])=>[t,a,[0,2,4].map(m=>mw(t,a,m))]);
 for(const [t,a,row] of globalThis.__mercyTable){assert.ok(row[2]>=row[0],'mercy never makes it harder');}
 assert.ok(mw(3,.6,4)>=6,'tier 3 at 60% wins most tries once mercy hits the floor');
 assert.equal(mw(3,0,9),0,'idle never wins, even at full mercy');assert.equal(mw(1,0,9),0);
});
check('Trial rules: Swift tightens the judged windows by 25% and speeds the beat by 15%.',()=>{
 assert.equal(R.judge(60),'perfect');assert.equal(R.judge(60,.75),'good','60 ms is no longer perfect');
 assert.equal(R.judge(120),'good');assert.equal(R.judge(120,.75),'miss','120 ms is a miss under Swift Bells');
 assert.equal(R.judge(50,.75),'perfect');assert.equal(R.judge(10,0),'perfect','a bad scale falls back to 1');
 const plain=R.createDuel({tier:3,seed:5}),swift=R.createDuel({tier:3,seed:5,rule:{window:.75,pace:1/.85}});
 assert.ok(Math.abs(R.beatMs(swift,2)*(1/.85)-R.beatMs(plain,2))<1e-6,'beat is 15% faster');
 assert.equal(swift.rule.window,.75);assert.equal(plain.rule,R.NO_RULE);
 // a late note is missed at the tighter window
 const d=R.createDuel({tier:3,seed:9,now:0,rule:{window:.75,pace:1}});R.tick(d,1700);const p=d.phrase;const i=p.notes.findIndex(x=>x.kind==='note');
 R.tick(d,R.beatTime(p,i)+120);assert.equal(p.results[i],'miss','unanswered note is missed past 112 ms');
});
check('Trial rules: Mimic puts a Fake in every phrase, Cracked a crack in every second phrase; no rule leaves phrases untouched.',()=>{
 for(let seed=1;seed<=60;seed++){
  const m=R.createDuel({tier:3,seed,rule:{decoy:true}}),c=R.createDuel({tier:3,seed,rule:{crackEvery:2}}),n=R.createDuel({tier:3,seed}),n2=R.createDuel({tier:3,seed,rule:null});
  let t=0;for(let k=0;k<6;k++){R.tick(m,t+=1e6);R.tick(c,t);R.tick(n,t);R.tick(n2,t);
   if(m.phrase)assert.ok(m.phrase.notes.some(x=>x.kind==='fake'),'mimic phrase '+m.phrase.index+' has a fake');
   if(c.phrase&&c.phrase.index%2===1)assert.ok(c.phrase.notes.some(x=>x.kind==='crack'),'cracked phrase '+c.phrase.index+' has a crack');
   if(n.phrase)assert.deepEqual(n.phrase.notes,n2.phrase.notes,'no rule: same phrases as before');
   for(const d of [m,c])if(d.phrase)assert.notEqual(d.phrase.notes[0].kind==='fake'||d.phrase.notes[0].kind==='crack',true,'never the first beat');}
 }
});
check('Trial rules: No Ally keeps mercy at zero; bad rule values are clamped.',()=>{
 assert.equal(R.createDuel({tier:3,mercy:3,rule:{noMercy:true}}).mercy,0);assert.equal(R.createDuel({tier:3,mercy:3}).mercy,3);
 const r=R.duelRule({window:5,pace:9,crackEvery:-2,decoy:1});assert.deepEqual({...r},{window:1,pace:1,crackEvery:0,decoy:true,noMercy:false});
 assert.equal(R.duelRule('swift'),R.NO_RULE);
});
// ---------- guardian rules (opts.twist): each region's own story rule
const twisted=(twist,tier,count=8,seed=7)=>{const d=R.createDuel({tier,seed,now:0,foeHp:99999,twist});const out=[];let t=0;
 while(out.length<count){for(const e of R.tick(d,t))if(e.type==='phrase')out.push(e.notes.map(x=>({...x})));if(d.phrase&&t>=d.phrase.respT0)for(let i=0;i<d.phrase.n;i++)d.phrase.results[i]??='perfect';if(d.phrase?.echo)d.phrase.echo.done=true;t+=50;}
 return out;};
// A bot that answers with a chosen rail per beat: pick(s,p,i,callInfo) -> rail or null; returns {s,log}.
function play({twist=null,light=false,tier=2,seed=5,pick=(s,p,i)=>p.notes[i].rail,at=(p,i)=>R.beatTime(p,i),foeHp=99999,maxMs=60000,edges=null,hitTricks=false,echo=null}={}){
 const s=R.createDuel({tier,seed,now:0,foeHp,twist,light,edges});const log=[];const done=new Set();const seen={};
 for(let t=0;!s.over&&t<maxMs;t+=4){
  for(const e of R.tick(s,t)){log.push(e);if(e.type==='call')seen[s.phrase.index+':'+e.i]={pos:R.posOf(s,e.note.rail)};}
  const p=s.phrase;if(!p||p.called<p.n)continue;
  for(let i=0;i<p.n;i++){const k=p.index+':'+i,x=p.notes[i];if(done.has(k))continue;
   if(x.kind!=='note'&&!hitTricks){done.add(k);continue;}
   if(t>=at(p,i)){done.add(k);const r=x.kind==='note'?pick(s,p,i,seen[k]):x.rail;if(r!=null)log.push(...R.press(s,r,t));}}
  if(echo&&p.echo&&!done.has(p.index+':echo')&&t>=p.endT){done.add(p.index+':echo');const r=echo(p);if(r!=null)log.push(...R.press(s,r,t));}
 }
 return {s,log};
}
check('Guardian rules: no rule (or an unknown one) leaves the phrases exactly as before; tier 0 never twists; text fits.',()=>{
 for(const tier of[1,2,3])assert.deepEqual(twisted(null,tier),twisted('nope',tier));
 assert.equal(R.twistId('nope'),null);assert.deepEqual([...R.TWIST_IDS].sort(),Object.keys(R.TWIST_TEXT).sort());
 for(const id of R.TWIST_IDS){const t=R.TWIST_TEXT[id];for(const p of[t.label,t.text])assert.ok(/[\u3400-\u9fff]/.test(p[0])&&!/[\u3400-\u9fff]/.test(p[1]),id);
  assert.ok([...t.label[0]].length<=4&&t.label[1].length<=12,id+' chip fits');assert.ok([...t.text[0]].length<=34&&t.text[1].length<=90,id+' card line fits');
  assert.ok(t.text[0].startsWith(t.label[0])&&t.text[1].startsWith(t.label[1].split(' ')[0]),id+' line starts with the chip');}
 for(const id of R.TWIST_IDS){const d=R.createDuel({tier:0,twist:id,foeHp:9999});let t=0,ph=[];
  for(;ph.length<4;t+=50){for(const e of R.tick(d,t)){if(e.type==='phrase')ph.push(e);if(['swap','reflect'].includes(e.type))assert.fail(id+' tier 0 '+e.type);}if(d.phrase)for(let i=0;i<d.phrase.n;i++)d.phrase.results[i]='perfect';}
  assert.ok(ph.every(e=>!e.reverse&&!e.drift&&e.notes.every(x=>x.kind==='note'&&!x.shadow&&!x.gap)),id+': the tier-0 opening never twists');}
});
check('Mimic (Mockingtongue): from phrase 2 a fake copies the rail of the real note just before it.',()=>{
 for(const tier of[1,2,3]){const ps=twisted('mimic',tier,10);let copies=0;
  for(const p of ps.slice(1)){for(let i=1;i<p.length;i++)if(p[i].kind==='fake'&&p[i-1].kind==='note'&&p[i].rail===p[i-1].rail)copies++;assert.ok(p.filter(x=>x.kind==='note').length>=2);}
  assert.ok(copies>=8,'tier '+tier+' mimic copies '+copies);}
});
check('Rootsleep (swap): halfway through the call two rails trade positions; answering the note wins, answering the position fails.',()=>{
 const {log,s}=play({twist:'swap',tier:1,maxMs:40000});
 const sw=log.filter(e=>e.type==='swap');assert.ok(sw.length>=4,'a swap every phrase from phrase 2');
 const firstPhrase=log.findIndex(e=>e.type==='phrase'&&e.index===1),firstSwap=log.findIndex(e=>e.type==='swap');assert.ok(firstSwap>firstPhrase,'not in phrase 1');
 // the swap comes between call notes, at call index floor(n/2)
 const ph1=log.slice(firstPhrase);const calls=ph1.findIndex(e=>e.type==='swap');assert.equal(ph1.slice(0,calls).filter(e=>e.type==='call').length,Math.floor(ph1[0].notes.length/2));
 assert.deepEqual([...sw[0].layout].sort(),[0,1,2,3]);assert.equal(s.stats.miss,0,'ringing the note you heard: no misses');
 for(const e of sw){const [a,b]=e.pos;assert.notEqual(a,b);}
 assert.equal(R.railAt(s,R.posOf(s,2)),2);
 // A player who answers the POSITION the note was called at (Q/W/E/R pressed by place) misses after a swap.
 const pos=play({twist:'swap',tier:1,maxMs:40000,pick:(st,p,i,c)=>R.railAt(st,c.pos)});assert.ok(pos.s.stats.miss>=2,'position memory misses '+pos.s.stats.miss);
 const plain=play({tier:1,maxMs:40000,pick:(st,p,i,c)=>R.railAt(st,c.pos)});assert.equal(plain.s.stats.miss,0,'without the rule position = note');
});
check('Lantern City (shadow): about 1 in 3 call notes is a shadow (never the first); judged like any note.',()=>{
 for(const tier of[1,2,3])for(const p of twisted('shadow',tier,10)){const sh=p.map((x,i)=>x.shadow?i:-1).filter(i=>i>=0);
  assert.ok(sh.length>=1&&sh.length<=Math.max(1,Math.round(p.length/3)),'shadows '+sh.length+' of '+p.length);assert.ok(!sh.includes(0));assert.ok(sh.every(i=>p[i].kind==='note'));}
 const six=twisted('shadow',3,40).filter(p=>p.length===6);assert.ok(six.length&&six.every(p=>p.filter(x=>x.shadow).length===2),'2 of 6');
 const {s}=play({twist:'shadow',tier:2,maxMs:30000});assert.equal(s.stats.miss,0);
});
check('Skyspine (wind): from phrase 2 each answer beat drifts 8% of a beat earlier or later; follow the tick, not the grid.',()=>{
 const d=R.createDuel({tier:3,seed:3,now:0,foeHp:99999,twist:'wind'});const drifts=[];let t=0;
 while(drifts.length<8){for(const e of R.tick(d,t))if(e.type==='phrase'){const p=d.phrase;drifts.push(p.drift);
   if(p.index>=1){assert.ok(Math.abs(Math.abs(p.drift)-R.WIND_DRIFT*p.beat)<1e-9);for(let i=1;i<p.n;i++)assert.ok(Math.abs(R.beatTime(p,i)-R.beatTime(p,i-1)-(p.beat+p.drift))<1e-9);
    assert.equal(e.drift,Math.sign(p.drift));assert.ok(Math.abs(p.endT-R.beatTime(p,p.n))<1e-9);}}
  if(d.phrase&&t>=d.phrase.respT0){for(let i=0;i<d.phrase.n;i++)d.phrase.results[i]??='perfect';if(d.phrase.echo)d.phrase.echo.done=true;}t+=20;}
 assert.equal(drifts[0],0,'phrase 1 is calm');assert.ok(drifts.slice(1).some(x=>x<0)&&drifts.slice(1).some(x=>x>0),'both directions');
 const tick=play({twist:'wind',tier:3,maxMs:40000});assert.equal(tick.s.stats.miss,0,'on the tick: no misses');
 const grid=play({twist:'wind',tier:3,maxMs:40000,at:(p,i)=>p.respT0+i*p.beat});assert.ok(grid.s.stats.miss+grid.s.stats.good>=6,'on your own count: late or missed '+JSON.stringify(grid.s.stats));
});
check('Moonmirror (mirror): the call runs right to left (ring it reversed); a false reflection rings forward and fools a follower.',()=>{
 const {log,s}=play({twist:'mirror',tier:2,maxMs:30000});
 let k=0;for(let j=0;j<log.length;j++)if(log[j].type==='phrase'){const n=log[j].notes.length,calls=log.slice(j+1).filter(e=>e.type==='call').slice(0,n).map(e=>e.i);
  assert.deepEqual(calls,[...Array(n).keys()].reverse(),'phrase '+log[j].index+' calls right to left');assert.equal(log[j].reverse,true);k++;}
 assert.ok(k>=3);assert.equal(s.stats.miss,0,'ringing the reversed order: no misses');
 const refl=log.filter(e=>e.type==='reflect');assert.ok(refl.length>=3,'a reflection most phrases');
 const fol=play({twist:'mirror',tier:2,maxMs:30000,pick:(st,p,i)=>p.reflect?.i===i?p.reflect.rail:p.notes[i].rail});
 const fooled=fol.log.filter(e=>e.type==='judge'&&e.fooled);assert.ok(fooled.length>=3);assert.ok(fooled.every(e=>e.result==='miss'));
 // the reflection is always a different rail from the right answer on that beat
 const d=R.createDuel({tier:3,seed:9,now:0,foeHp:99999,twist:'mirror'});for(let t=0,n=0;n<20;t+=50){for(const e of R.tick(d,t))if(e.type==='phrase'){n++;const p=d.phrase;if(p.reflect){assert.notEqual(p.reflect.rail,p.notes[p.reflect.i].rail);assert.equal(p.reflect.rail,p.notes[p.n-1-p.reflect.i].rail);}}
  if(d.phrase&&t>=d.phrase.respT0){for(let i=0;i<d.phrase.n;i++)d.phrase.results[i]??='perfect';if(d.phrase.echo)d.phrase.echo.done=true;}}
});
check('Starfall (gap): from phrase 2 one call note is silent and dark — it is the note at the same spot in the phrase before.',()=>{
 for(const tier of[1,2,3]){const ps=twisted('gap',tier,10);assert.ok(ps[0].every(x=>!x.gap));
  for(let k=1;k<ps.length;k++){const g=ps[k].map((x,i)=>x.gap?i:-1).filter(i=>i>=0);assert.ok(g.length<=1);
   for(const i of g){assert.equal(ps[k][i].rail,ps[k-1][i].rail,'remembered from the last phrase');assert.equal(ps[k-1][i].kind,'note');assert.ok(i>=1);}}
  assert.ok(ps.slice(1).filter(p=>p.some(x=>x.gap)).length>=7,'nearly every phrase has a gap');}
 const {s}=play({twist:'gap',tier:3,maxMs:40000});assert.equal(s.stats.miss,0);
});
check('Guardian rules stay fair: a decent player wins every rule at tiers 1-3 in 40-100 s on average.',()=>{
 for(const twist of R.TWIST_IDS)for(const tier of[1,2,3]){const times=[];
  for(let seed=1;seed<=6;seed++){const rng=R.makeRng(seed*13+tier);const offs=new Map();
   const r=play({twist,tier,seed,foeHp:0,maxMs:300000,at:(p,i)=>{const k=p.index+':'+i;if(!offs.has(k)){const x=rng();offs.set(k,x<.08?1e9:x<.6?0:110);}return R.beatTime(p,i)+offs.get(k);}});
   assert.equal(r.s.win,true,`${twist} tier ${tier} seed ${seed}`);times.push(r.s.lastT);}
  const avg=times.reduce((a,b)=>a+b,0)/times.length;assert.ok(avg>40000&&avg<100000,`${twist} tier ${tier} average ${Math.round(avg)} ms`);}
});
// ---------- the optional echo note (appeal §2: a risk choice per phrase)
check('Echo note: on a phrase with a fake, ringing the fake\'s rail one beat after the last answer doubles the chord.',()=>{
 const fakeRail=p=>p.echo?.rail;
 const ok=play({tier:3,seed:4,maxMs:40000,echo:fakeRail});const chords=ok.log.filter(e=>e.type==='chord');
 const echoed=chords.filter(e=>e.echo);assert.ok(echoed.length>=2,'echoed chords '+echoed.length);assert.ok(echoed.every(e=>e.dmg===30));
 assert.equal(ok.s.stats.echoes,ok.log.filter(e=>e.type==='echo'&&e.ok).length);
 assert.ok(ok.log.some(e=>e.type==='echoBeat'),'the echo slot ticks');
 const bad=play({tier:3,seed:4,maxMs:40000,echo:p=>(p.echo.rail+1)%4});const wrong=bad.log.filter(e=>e.type==='echo');
 assert.ok(wrong.length>=2&&wrong.every(e=>!e.ok&&e.hurt===R.DMG.echo));assert.ok(bad.s.catHp<=100-R.DMG.echo*wrong.length,'a wrong echo costs HP');
 const none=play({tier:3,seed:4,maxMs:40000});assert.ok(!none.log.some(e=>e.type==='echo'));assert.ok(none.log.filter(e=>e.type==='chord').every(e=>!e.echo&&e.dmg===15),'skipping the echo: no gain, no loss');
 // no fake, no echo slot: a tap there is just ignored
 const d=R.createDuel({tier:1,seed:2,now:0,foeHp:9999});let t=0;while(!d.phrase||d.phrase.called<d.phrase.n)R.tick(d,t+=10);assert.equal(d.phrase.echo,null);
 for(let i=0;i<d.phrase.n;i++){R.tick(d,R.beatTime(d.phrase,i));R.press(d,d.phrase.notes[i].rail,R.beatTime(d.phrase,i));}
 assert.deepEqual(R.press(d,0,d.phrase.endT).map(e=>e.type),['tap']);
});
// ---------- the duet (B-03 after "stop"): Luna answers the start of each phrase
check('Duet: Luna rings the first note(s) of every phrase herself; your stats only count your own beats.',()=>{
 assert.deepEqual([3,4,5,6].map(n=>R.duetCount(n,2)),[1,1,1,2]);assert.equal(R.duetCount(6,0),0);
 const edges=[{id:'duet',label:['二重唱','Duet'],fx:{duet:2}}];
 const {log,s}=play({tier:3,seed:6,maxMs:40000,edges});const duet=log.filter(e=>e.type==='duet');
 const phrases=log.filter(e=>e.type==='phrase');assert.ok(phrases.every(e=>Array.isArray(e.luna)&&e.luna[0]===0),'Luna starts every phrase');
 assert.equal(duet.length,phrases.filter(p=>log.indexOf(p)<log.lastIndexOf(duet[duet.length-1])).reduce((a,p)=>a+p.luna.length,0));
 assert.ok(duet.every(e=>e.dmg===R.DMG.good));
 const mine=log.filter(e=>e.type==='judge').length;assert.equal(s.stats.perfect+s.stats.good+s.stats.miss,mine,'Luna\'s beats are not yours');
 const solo=play({tier:3,seed:6,maxMs:40000});assert.ok(!solo.log.some(e=>e.type==='duet'));
 // She takes the beats she answers: your press there is ignored
 const d=R.createDuel({tier:3,seed:6,now:0,foeHp:9999,edges});let t=0;while(!d.phrase||d.phrase.ticked<1)R.tick(d,t+=5);
 assert.equal(d.phrase.results[0],'perfect');assert.deepEqual(R.press(d,d.phrase.notes[0].rail,R.beatTime(d.phrase,0)).map(e=>e.type),['tap']);
});
check('Finale (once mode): earning all six tones never makes the Devourer slower to beat than ringing with none; standing prices stay off there.',()=>{
 const fight=(loadout,acc,seed)=>{const s=R.createDuel({tier:3,seed,now:0,foeHp:480,loadout,toneCap:6,once:true}),rng=R.makeRng(seed*7+1),done=new Set();let t=0;
  while(!s.over&&t<400000){t+=8;R.tick(s,t);const p=s.phrase;if(!p||p.called<p.n)continue;for(let i=0;i<p.n;i++){const k=p.index+':'+i;if(done.has(k)||t<R.beatTime(p,i))continue;done.add(k);if(p.notes[i].kind==='note'&&rng()<acc)R.press(s,p.notes[i].rail,t+(rng()<.5?20:-20));}}
  return{win:s.win,t};};
 // Time is compared on the seeds the toneless player wins (a lost fight that lasts longer is not slower to beat).
 for(const acc of[.97,.85]){let none=0,all=0,gale=0,wins=0;for(let k=1;k<=12;k++){const a=fight([],acc,k),b=fight(ALL6,acc,k),g=fight(['gale'],acc,k);
   if(!a.win)continue;wins++;assert.ok(b.win&&g.win,'tones never turn a win into a loss (seed '+k+')');none+=a.t;all+=b.t;gale+=g.t;}
  assert.ok(wins>=6,'enough wins to compare at '+acc);
  assert.ok(all<=none,`all six at ${acc}: ${Math.round(all/wins)} ms vs none ${Math.round(none/wins)} ms`);assert.ok(gale<=none,`Gale alone at ${acc}: ${Math.round(gale/wins)} ms vs none ${Math.round(none/wins)} ms`);}
 // the prices still apply in a normal duel: a Perfect under Gale hits 6
 const s=R.createDuel({tier:0,seed:2,now:0,loadout:['gale'],foeHp:999});let t=0;while(!(s.phrase&&s.phrase.called===s.phrase.n))R.tick(s,t+=8);const p=s.phrase;
 while(t<R.beatTime(p,0))R.tick(s,t+=4);const hp=s.foeHp;R.press(s,p.notes[0].rail,R.beatTime(p,0));assert.equal(hp-s.foeHp,R.DMG.galePerfect);
});
check('Light dose (wild fights in a guardian\'s region): the rule sings only on every other phrase (2nd, 4th, ...); the full dose sings it from phrase 2 on.',()=>{
 const marks={swap:(p,log)=>log.some(e=>e.type==='swap'&&e.index===p.index),shadow:p=>p.notes.some(x=>x.shadow),wind:p=>!!p.drift,mirror:p=>!!p.reverse,gap:p=>p.notes.some(x=>x.gap)};
 for(const [tw,has] of Object.entries(marks))for(const light of[true,false]){
  const ph=[];const {s,log}=play({twist:tw,light,tier:2,seed:6,maxMs:90000});
  // collect each phrase as it started (the log keeps the phrase events; the swap events carry no index, so tag them)
  let cur=null;const swaps=new Set();for(const e of log){if(e.type==='phrase')cur=e.index;if(e.type==='swap')swaps.add(cur);}
  const seen=[];for(const e of log)if(e.type==='phrase'){const p={index:e.index,notes:e.notes,reverse:e.reverse,drift:e.drift};seen.push(tw==='swap'?swaps.has(e.index):has(p,[]));}
  assert.ok(seen.length>=5,tw+' played enough phrases: '+seen.length);assert.equal(s.stats.miss,0,tw+' a correct player never misses');
  const want=seen.map((_,i)=>light?i%2===1:i>=1);
  if(tw==='shadow'||tw==='mirror')want[0]=!light; // shadow notes and the mirror start on phrase 1 at full dose
  assert.deepEqual(seen,want,(light?'light ':'full ')+tw+': '+seen.map(Number).join(''));}
 assert.equal(R.createDuel({twist:null,light:true}).light,false,'no rule, no dose');
 const lt=R.twistText('swap',true);assert.deepEqual(lt.label,['路会转·轻','Paths turn (light)']);assert.match(lt.text[1],/every other phrase\)$/);assert.equal(R.twistText('swap'),R.TWIST_TEXT.swap);assert.equal(R.twistText('nope',true),null);
});
check('Light dose in the view: the chip and setup card say "light"; a light Moonmirror frames and names only its mirrored phrases.',()=>withDom(({doc})=>{
 const c=clock();
 try{
  let h=R.startDuel({host:doc.body,tier:1,twist:'shadow',light:true,foe:{name:['x','x']},setup:fakeTones(['tide'],[])});
  assert.equal(doc.querySelector('.sbd-setup-twist').textContent,'Shadow notes: some notes show only a dim shadow and no key. Listen (light: every other phrase)');h.stop();
  h=R.startDuel({host:doc.body,tier:2,seed:3,twist:'mirror',light:true,foe:{name:['x','x'],hp:9999}});const root=doc.querySelector('#sb-duel');
  assert.equal(root.querySelector('.sbd-chip-twist').textContent,'Mirror (light)');
  const frames=[];let idx=-1;
  for(let j=0;j<12000&&frames.length<3&&!h.state.over;j++){c.step(8);const p=h.state.phrase;if(p&&p.index!==idx){idx=p.index;frames.push([p.index,!!p.reverse,root.classList.contains('reverse'),/reversed/.test(root.querySelector('.sbd-line').textContent)]);}
   if(p&&p.called===p.n)for(let i=0;i<p.n;i++)p.results[i]??=null;}
  assert.deepEqual(frames.slice(0,3).map(f=>f[1]),[false,true,false],'light: only phrase 2 of the first three is mirrored '+JSON.stringify(frames));
  for(const f of frames){assert.equal(f[2],f[1],'the mirror frame follows the phrase '+f[0]);assert.equal(f[3],f[1],'the line names the mirrored phrase '+f[0]);}
  h.stop();
 }finally{c.restore();}
}));
check('Skip to the story (skipAfter 2): not on the first loss; offered from the second loss in a row (a Retry or a saved loss); a skip ends with skipped and no win.',()=>withDom(({doc})=>{
 const c=clock(),real=globalThis.setTimeout,q=[];globalThis.setTimeout=(fn)=>{q.push(fn);return q.length;};
 const flush=()=>{while(q.length)q.shift()();};
 const lose=h=>{for(let j=0;j<40000&&!h.state.over;j++)c.step(8);flush();};
 try{
  const ends=[];let h=R.startDuel({host:doc.body,tier:3,seed:2,foe:{name:['x','x'],hp:9999},skip:['跳过，继续剧情','Skip to the story'],skipAfter:2,onEnd:r=>ends.push(r)});
  lose(h);assert.ok(doc.querySelector('.sbd-retry'),'Retry is there');assert.equal(doc.querySelector('.sbd-skip'),null,'no skip after one loss');
  doc.querySelector('.sbd-retry').click();lose(h);
  const sk=doc.querySelector('.sbd-skip');assert.ok(sk,'the second loss in a row offers it');assert.equal(sk.textContent,'Skip to the story');
  sk.click();assert.equal(ends.length,1);assert.equal(ends[0].skipped,true);assert.equal(ends[0].win,false);
  // a loss already saved (mercy 1) counts: the first loss here is the second in a row
  h=R.startDuel({host:doc.body,tier:3,seed:2,mercy:1,foe:{name:['x','x'],hp:9999},skip:['a','b'],skipAfter:2,onEnd:()=>{}});lose(h);assert.ok(doc.querySelector('.sbd-skip'));h.stop();
  // no skipAfter (the opening): offered on the first loss, as before; no skip option: never
  h=R.startDuel({host:doc.body,tier:3,seed:2,foe:{name:['x','x'],hp:9999},skip:['a','b'],onEnd:()=>{}});lose(h);assert.ok(doc.querySelector('.sbd-skip'));h.stop();
  h=R.startDuel({host:doc.body,tier:3,seed:2,mercy:3,foe:{name:['x','x'],hp:9999},onEnd:()=>{}});lose(h);assert.equal(doc.querySelector('.sbd-skip'),null);h.stop();
 }finally{globalThis.setTimeout=real;c.restore();}
}));
check('B-03 "This time, I choose" (duetEnd): Luna answers only once the foe is in its last quarter, says "This fight, we carry together" once, and chords stay +20%; "stop" keeps the full duet.',()=>{
 const edge={id:'b01-challenge',label:['你自己选的路','Your own choice'],text:['t','t'],cue:['你自己选：和弦 +20%','Your choice: chord +20%'],fx:{chordMul:1.2,duetEnd:2}};
 assert.equal(R.duelEdge([edge]).duetEnd,2);assert.equal(R.duelEdge([{id:'x',label:['a','b'],text:['a','b'],fx:{duetEnd:9}}]).duetEnd,2,'clamped');
 const {s,log}=play({tier:3,seed:4,foeHp:480,maxMs:400000,edges:[edge]});
 assert.ok(s.win,'won');const ph=log.filter(e=>e.type==='phrase');
 const withLuna=ph.filter(e=>e.luna);assert.equal(withLuna.length,1,'a clean player: Luna answers only the final phrase ('+withLuna.length+' of '+ph.length+')');assert.equal(ph[ph.length-1].luna?.length>0,true,'it is the last one');
 const first=ph.findIndex(e=>e.luna);assert.ok(ph.slice(first).every(e=>e.luna),'once she joins she stays');assert.equal(ph.filter(e=>e.lunaJoins).length,1,'she joins once');
 const joinEv=log.filter(e=>e.type==='edge'&&e.effect==='duetEnd');assert.equal(joinEv.length,1);assert.equal(R.edgeCue(joinEv[0],[edge],false),'This fight, we carry together');assert.equal(R.edgeCue(joinEv[0],[edge],true),'这一仗，我们两个一起扛');
 const chord=log.find(e=>e.type==='edge'&&e.effect==='chordMul');assert.ok(chord,'chords +20% still fire');assert.equal(R.edgeCue(chord,[edge],false),'Your choice: chord +20%');
 // she joins only when this phrase can end it, and once in she stays even if the foe heals back up
 {const d=R.createDuel({tier:3,seed:7,now:0,foeHp:480,edges:[edge]});let t=0;const phs=[];
  const next=()=>{const i=d.index;while(d.index===i){for(const e of R.tick(d,t+=8))if(e.type==='phrase')phs.push(e);if(d.phrase&&d.phrase.index===i+1)break;}};
  next();assert.ok(!phs[0].luna,'full HP: no Luna');d.phrase=null;d.nextT0=t;d.foeHp=R.phraseMax(d,[{kind:'note'},{kind:'note'},{kind:'note'}]);
  next();assert.ok(phs[1].luna&&phs[1].lunaJoins,'within one phrase of falling: she joins');d.phrase=null;d.nextT0=t;d.foeHp=480;
  next();assert.ok(phs[2].luna&&!phs[2].lunaJoins,'healed back up: she stays, and joins only once');}
 // the stop path: Luna from the first phrase
 const stop={id:'b01-stop',label:['二重唱','Duet'],text:['t','t'],fx:{duet:2}};const d=play({tier:3,seed:4,foeHp:420,maxMs:400000,edges:[stop]});
 const dp=d.log.filter(e=>e.type==='phrase');assert.ok(dp.every(e=>e.luna),'stop: every phrase is a duet');assert.equal(dp.filter(e=>e.lunaJoins).length,0);
 // no edge: no Luna at all
 assert.equal(play({tier:3,seed:4,foeHp:480,maxMs:400000}).log.filter(e=>e.type==='phrase'&&e.luna).length,0);
});
// ---------- guardian rules in the view (fake DOM): what the player sees matches what the engine judges
check('View rules: Moonmirror dots fill left to right as heard and the answer lights right to left; Rootsleep keys stay on positions.',()=>withDom(({doc,win})=>{
 const c=clock();
 try{
  let h=R.startDuel({host:doc.body,tier:2,seed:3,twist:'mirror',foe:{name:['x','x'],hp:9999}});let root=doc.querySelector('#sb-duel');
  const dotsEl=root.querySelector('.sbd-dots');const seenCall=[];let k=0;
  while(k++<3000&&(!h.state.phrase||h.state.phrase.called<h.state.phrase.n)){c.step(8);dotsEl.children.forEach((d,i)=>{if(d.classList.contains('called')&&!seenCall.includes(i))seenCall.push(i);});}
  const p0=h.state.phrase,n=p0.n;assert.deepEqual(seenCall,[...Array(n).keys()],'the call fills the dots left to right');
  while(c.t<R.beatTime(p0,0))c.step(4);const x0=p0.notes[0];
  if(x0.kind==='note')win.key('keydown','qwer'[R.posOf(h.state,x0.rail)]);else c.step(300);
  const ok=dotsEl.children.findIndex(d=>d.classList.contains('ok'));assert.equal(ok,n-1,'the first answer beat is the rightmost dot');
  assert.ok(root.classList.contains('reverse'));h.stop();
  // Rootsleep: after a swap a key (position) rings the rail now standing there; pads show position keys.
  h=R.startDuel({host:doc.body,tier:1,seed:5,twist:'swap',foe:{name:['x','x'],hp:9999}});root=doc.querySelector('#sb-duel');const done=new Set();let swapped=false;
  for(let j=0;j<6000&&h.state.index<4;j++){c.step(8);const s=h.state,p=s.phrase;if(s.layout.join('')!=='0123')swapped=true;
   if(p&&p.called===p.n)for(let i=0;i<p.n;i++){const key=p.index+':'+i;if(done.has(key))continue;if(c.t>=R.beatTime(p,i)){done.add(key);win.key('keydown','qwer'[R.posOf(s,p.notes[i].rail)]);}}}
  assert.ok(swapped,'a swap happened');assert.equal(h.state.stats.miss,0,'keys by position: no misses');
  const rails=root.querySelectorAll('.sbd-rail');const L=h.state.layout;
  for(const r of rails){const rail=+r.dataset.rail,pos=L.indexOf(rail);assert.equal(r.style.order,String(pos));assert.equal(r.querySelector('.sbd-pad').textContent,'QWER'[pos]);}
  h.stop();
  // Starfall gap: the gap note's rail never lights during the call; Lantern City shadow: the whole rail row shades.
  h=R.startDuel({host:doc.body,tier:2,seed:8,twist:'gap',foe:{name:['x','x'],hp:9999}});root=doc.querySelector('#sb-duel');let gapChecked=0;
  for(let j=0;j<8000&&gapChecked<3;j++){const before=h.state.phrase?.called;root.querySelectorAll('.sbd-rail').forEach(r=>r.classList.remove('lit'));c.step(8);const p=h.state.phrase;if(!p||p.called===before||!p.called)continue;const x=p.notes[p.called-1];
   const r=root.querySelector('.sbd-rail[data-rail="'+x.rail+'"]');if(x.gap){assert.equal(r.classList.contains('lit'),false,'a gap stays dark');gapChecked++;}
   if(p.countIn===false&&p.called===p.n)for(let i=0;i<p.n;i++)p.results[i]??=null;}
  assert.ok(gapChecked>=1);h.stop();
  h=R.startDuel({host:doc.body,tier:2,seed:8,twist:'shadow',foe:{name:['x','x'],hp:9999}});root=doc.querySelector('#sb-duel');let shaded=false,litShadow=false;
  for(let j=0;j<3000&&!shaded;j++){const before=h.state.phrase?.called;root.querySelectorAll('.sbd-rail').forEach(r=>r.classList.remove('lit'));root.querySelector('.sbd-rails').classList.remove('shadow');c.step(8);const p=h.state.phrase;if(!p||p.called===before||!p.called)continue;const x=p.notes[p.called-1];
   if(x.shadow){shaded=root.querySelector('.sbd-rails').classList.contains('shadow');litShadow=root.querySelector('.sbd-rail[data-rail="'+x.rail+'"]').classList.contains('lit');}}
  assert.ok(shaded,'the rail row shades');assert.equal(litShadow,false,'the shadow note\'s own rail does not light');h.stop();
 }finally{c.restore();}
}));
check('Setup card names the whole fight\'s tricks: a tier-1 first verse of a rising guardian plans for its tier-3 verse.',()=>withDom(({doc})=>{
 assert.equal(R.trickLine(1,'swap',null,false),"Its tricks: Paths turn");assert.equal(R.trickLine(1,null,null,true),'它不耍花招：照着敲回就好');
 assert.match(R.trickLine(3,'mimic',null,false),/^Its tricks: fakes .*cracked notes .*speed-ups/);assert.match(R.trickLine(1,'mimic',null,true),/^它会用：假音/);
 assert.match(R.trickLine(1,null,{decoy:true,pace:1.2},false),/fakes.*faster beat/);
 const h=R.startDuel({host:doc.body,tier:1,planTier:3,twist:'shadow',foe:{name:['x','x']},setup:fakeTones(['tide'],[])});
 const line=doc.querySelector('.sbd-setup-tricks').textContent;assert.match(line,/fakes/);assert.match(line,/cracked notes/);assert.doesNotMatch(line,/No tricks/);
 assert.ok(doc.querySelector('.sbd-setup-twist'),'the rule line too');h.stop();
}));
// ---- appeal re-score: guardian demo phrase and the 3rd-bell goal
check('Bell goal: a guardian 3rd bell also needs one echo x2 (or one from an earlier verse); 1-2 bells are unchanged.',()=>{
 const st={perfect:10,good:0,miss:0,hpLeftPct:90,echoes:0},g={need:1};
 assert.equal(R.bellsFor(st,true,g),2);assert.equal(R.bellsFor({...st,echoes:1},true,g),3);
 assert.equal(R.bellsFor(st,true,{need:1,have:1}),3);assert.equal(R.bellsFor(st,true),3,'no goal: as before');
 assert.equal(R.bellsFor({perfect:7,good:0,miss:3,hpLeftPct:90},true,g),2);assert.equal(R.bellsFor(st,false,g),0);
 const s=R.createDuel({tier:3,seed:2,now:0,goal:g});s.over=true;s.win=true;Object.assign(s.stats,st);
 const r=R.resultOf(s);assert.equal(r.bells,2);assert.equal(r.rawBells,3);
});
function demoRun(twist,seed=4){const s=R.createDuel({tier:1,seed,now:0,twist,demo:true}),evs=[];let t=0;
 while(t<60000&&!(s.index>=1&&s.phrase)){evs.push(...R.tick(s,t));if(s.phrase?.demo&&s.phrase.called>=s.phrase.n)assert.equal(R.press(s,0,t)[0].ignored,true,'taps are ignored in the demo');t+=10;}
 return {s,evs};}
for(const tw of R.TWIST_IDS)check('Demo phrase ('+tw+'): phrase 1 is a slow demo that plays the twist, answers itself and changes no HP; phrase 2 is real.',()=>{
 const {s,evs}=demoRun(tw);const ph=evs.filter(e=>e.type==='phrase');
 assert.equal(ph[0].demo,true);assert.ok(!ph[1]?.demo,'only the first phrase');
 assert.equal(s.foeHp,s.foeMax);assert.equal(s.catHp,s.catMax);assert.equal(s.stats.perfect+s.stats.miss,0,'no stats from the demo');
 const n=ph[0].notes;assert.ok(evs.filter(e=>e.type==='demo'||e.type==='demoSkip').length===n.length,'every beat answered by the bell');
 if(tw==='mimic')assert.ok(n.some(x=>x.kind==='fake'),'mimic copy in the demo');
 if(tw==='shadow')assert.ok(n.some(x=>x.shadow));if(tw==='gap')assert.ok(n.some(x=>x.gap));
 if(tw==='mirror')assert.equal(ph[0].reverse,true);if(tw==='wind')assert.ok(ph[0].drift);
 if(tw==='swap')assert.ok(evs.some(e=>e.type==='swap'));
});
check('Demo phrase: off without demo, in a light dose, at tier 0, and its beat is 1.5x slower.',()=>{
 for(const o of[{twist:'swap'},{twist:'swap',demo:true,light:true},{twist:'swap',demo:true,tier:0},{demo:true}]){const s=R.createDuel({tier:1,seed:4,now:0,...o});R.tick(s,s.nextT0);assert.ok(!s.phrase?.demo,JSON.stringify(o));}
 const a=R.createDuel({tier:1,seed:4,now:0,twist:'gap',demo:true}),b=R.createDuel({tier:1,seed:4,now:0,twist:'gap'});R.tick(a,a.nextT0);R.tick(b,b.nextT0);
 assert.ok(Math.abs(a.phrase.beat/b.phrase.beat-R.DEMO_SLOW)<1e-9);
});
check('Forced goal fake is in the phrase before prevNotes, the mirror reflection and Luna beats are read.',()=>{
 for(const twist of['gap','mirror',null])for(let seed=1;seed<=400;seed++){const s=R.createDuel({tier:3,seed,now:0,twist,goal:{need:1},edges:null});
  for(let k=0;k<4&&!s.over;k++){s.phrase=null;s.nextT0=0;R.tick(s,0);const p=s.phrase;
   assert.deepEqual(s.prevNotes.map(x=>x.kind),p.notes.map(x=>x.kind),'prevNotes match '+seed);
   if(p.reflect){assert.equal(p.notes[p.reflect.i].kind,'note');}}}
});
check('Bell goal is always reachable: with a goal, phrase 2 offers an echo (a fake) when none came yet; no goal adds none.',()=>{
 for(let seed=1;seed<=60;seed++)for(const tier of[1,2,3]){const s=R.createDuel({tier,seed,now:0,goal:{need:1}});R.tick(s,s.nextT0);const first=!!s.phrase.echo;s.phrase=null;s.nextT0=0;R.tick(s,0);
  assert.ok(first||s.phrase.echo||s.phrase.n<3,'seed '+seed+' tier '+tier);}
 let extra=0;for(let seed=1;seed<=60;seed++){const a=R.createDuel({tier:1,seed,now:0});R.tick(a,a.nextT0);a.phrase=null;a.nextT0=0;R.tick(a,0);if(a.phrase.echo)extra++;}
 assert.equal(extra,0,'tier 1 without a goal has no fakes');
});
check('Demo does not use up a showKeys story edge: the keys stay for the first 2 real phrases, and the cue is not spent in the demo.',()=>{
 const s=R.createDuel({tier:2,seed:3,now:0,twist:'gap',demo:true});s.edge={...s.edge,showKeys:2};
 assert.deepEqual([0,1,2,3].map(i=>R.keysShown(s,i)),[true,true,true,false]);
 const z=R.createDuel({tier:2,seed:3,now:0,twist:'gap',demo:true});assert.equal(R.keysShown(z,0),false,'no edge: the demo hides keys at tier 2 as before');
 const ev=[];for(let t=0;s.index<1||s.phrase?.demo;t+=10)ev.push(...R.tick(s,t));
 assert.ok(!ev.some(e=>e.type==='edge'&&e.effect==='showKeys'),'no showKeys cue during the demo');
});
check('practice: the first phrase waits for each tap, a wrong bell costs no HP, and it does not open the other bells',()=>{
 const s=R.createDuel({tier:0,seed:5,easy:true,practice:true,now:0,lead:0});
 let ev=R.tick(s,0);const ph=ev.find(e=>e.type==='phrase');assert.ok(ph&&ph.practice&&ph.two,'phrase 0 is a 2-bell practice');
 const p=s.phrase;ev=R.tick(s,p.respT0+60000); // a minute of waiting: nothing is missed
 assert.equal(s.catHp,s.catMax,'waiting costs nothing');assert.ok(p.results.every(r=>r===null),'no result while waiting');
 const want=p.notes[0].rail,wrong=want===0?1:0;
 assert.equal(R.press(s,wrong,p.respT0+60001)[0].type,'practiceWrong');assert.equal(s.catHp,s.catMax,'a wrong bell costs no HP');
 let t=p.respT0+60002;for(let i=0;i<p.n;i++){const e=R.press(s,p.notes[i].rail,t);assert.equal(e[0].result,'perfect');t+=5000;R.tick(s,t);}
 assert.equal(s.cleared,false,'the practice does not count as the cleared phrase (D3)');
 ev=R.tick(s,t+10000);const next=ev.find(e=>e.type==='phrase');assert.ok(next&&!next.practice&&next.two,'phrase 2 is timed and still 2 bells');
});
// Amendment 4: a sloppy player (60-230 ms late, 30% wrong bell, 15% skipped; 400-900 ms to react to a waiting bell).
const sloppy=(opts,seed)=>{const s=R.createDuel({seed,now:0,...opts}),rng=R.makeRng(seed*31+7),done=new Set(),lanes=new Set();let t=0;
 while(!s.over&&t<600000){t+=8;for(const e of R.tick(s,t))if(e.type==='phrase')lanes.add(e.lanes);const p=s.phrase;if(!p||p.called<p.n)continue;
  if(p.practice){if(p.ticked>p.next&&!p.waitAt)p.waitAt=t+400+rng()*500;if(p.waitAt&&t>=p.waitAt){p.waitAt=0;const want=p.notes[p.next].rail;if(rng()<.3)R.press(s,(want+1)%2,t);R.press(s,want,t+1);}continue;}
  for(let i=0;i<p.n;i++){const k=p.index+':'+i,at=R.beatTime(p,i)+60+rng()*170;if(done.has(k)||t<at)continue;done.add(k);const x=p.notes[i];if(x.kind!=='note'||rng()<.15)continue;
   const n=Math.max(2,...p.notes.map(y=>y.rail+1));R.press(s,rng()<.3?(x.rail+1)%n:x.rail,t);}}
 return {win:!!s.win,secs:t/1000,lanes:[...lanes],hp:s.catHp};};
check('sloppy bot (director B2/B3): fight 1 (tutorial, 1 -> 2 bells) and fight 2 (2 -> 3 bells) cannot be lost and are won 12/12 with no HP lost; fight 3 (3 -> 4 bells) is the first that can be lost and is won on try 1-2 in >= 11/12',()=>{
 let open=0,w1=0,w2=0;for(let k=1;k<=12;k++){const o=sloppy({tier:1,easy:true,practice:true,safe:true,maxBells:2},k); /* fight 1, the tutorial (no opening duel since the 07:29Z RETURN) */if(o.win&&o.hp===100&&o.lanes[0]===1&&o.lanes.every(n=>n<=2))open++;
  const a=sloppy({tier:1,easy:true,safe:true,startBells:2,maxBells:3},k);if(a.win&&a.hp===100&&a.lanes.every(n=>n===2||n===3))w1++;
  const b=sloppy({tier:1,easy:true,startBells:3,maxBells:4},k);assert.ok(b.lanes.every(n=>n===3||n===4),'fight 2 goes 3 -> 4 bells');if(b.win||sloppy({tier:1,easy:true,startBells:3,maxBells:4,mercy:1},k+100).win)w2++;}
 assert.equal(open,12,'opening '+open+'/12');assert.equal(w1,12,'fight 1 '+w1+'/12');assert.ok(w2>=11,'fight 2 '+w2+'/12');
 const idle=R.createDuel({tier:1,seed:3,now:0,easy:true,startBells:3,maxBells:4});let t=0;while(!idle.over&&t<600000){t+=8;R.tick(idle,t);}assert.equal(idle.win,false,'fight 2 is a real fight (an idle player loses)');
});
check('safe duel (stranger r19): a player who misses every timed note still wins, because each missed phrase is followed by a waiting one',()=>{
 for(const o of [{tier:0,easy:true,practice:true,safe:true,maxBells:2},{tier:1,easy:true,safe:true,startBells:2,maxBells:3}]){const s=R.createDuel({seed:9,now:0,...o});let t=0,waits=0;
  while(!s.over&&t<900000){t+=8;for(const e of R.tick(s,t))if(e.type==='phrase'&&e.practice)waits++;const p=s.phrase;if(!p||p.called<p.n)continue;
   if(p.practice){if(p.ticked>p.next&&!p.at)p.at=t+3000;if(p.at&&t>=p.at){p.at=0;R.press(s,p.notes[p.next].rail,t);}}
   else for(let i=0;i<p.n;i++){if(!p.results[i]&&t>=R.beatTime(p,i)+20&&!p['w'+i]){p['w'+i]=1;R.press(s,(p.notes[i].rail+1)%2,t);}}}
  assert.equal(s.win,true,'tier '+o.tier+' ends in a win');assert.equal(s.catHp,s.catMax);assert.ok(waits>=2,'waiting phrases came back');}
});
if(process.env.MERCY_TABLE)console.log(JSON.stringify(globalThis.__mercyTable));
console.log(`ring-back: ${passed} passed, ${failed.length} failed`);
if(failed.length){for(const f of failed)console.error(' FAIL '+f);process.exit(1);}
