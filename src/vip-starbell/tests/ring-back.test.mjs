// VIP Starbell "Ring Back" echo duel: phrase generation per tier, timing judge, bells, and simulated duels
// driven through the pure state machine (createDuel/tick/press) with no DOM.
import assert from 'node:assert/strict';

const R=await import(new URL('../game/js/duel/ring-back.mjs',import.meta.url));
const failed=[];let passed=0;
function check(name,fn){try{fn();passed++;}catch(e){failed.push(name+': '+e.message.split('\n')[0]+(process.env.DEBUG?e.stack:''));}}
const many=(tier,from=0,count=400)=>{const out=[];for(let seed=1;seed<=count;seed++){const rng=R.makeRng(seed);for(let i=0;i<from;i++)R.generatePhrase(tier,rng,i);out.push(R.generatePhrase(tier,rng,from));}return out;};
const kinds=p=>p.map(x=>x.kind);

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
check('Loadout: Tide heals on perfect, Lantern chord x1.5, Gale forgives one miss per phrase, Mirror pays for skipped fakes, Star doubles every 3rd chord.',()=>{
 const tide=run({tier:1,loadout:['tide'],foeHp:9999,maxMs:30000,offset:(ph,i)=>ph===0&&i===0?null:0});
 assert.ok(tide.log.some(e=>e.type==='judge'&&e.heal===3));assert.equal(tide.s.catHp,100,'healed back after the miss');
 const lan=run({tier:1,loadout:['lantern'],foeHp:9999,maxMs:20000});assert.ok(lan.log.filter(e=>e.type==='chord').every(e=>e.dmg===23));
 const gale=run({tier:1,loadout:['gale'],foeHp:9999,maxMs:30000,offset:(ph,i)=>i===0?null:0});
 assert.ok(gale.log.some(e=>e.result==='forgiven'));assert.equal(gale.s.stats.miss,0);assert.equal(gale.s.catHp,100);
 assert.ok(gale.log.filter(e=>e.type==='phraseEnd').every(e=>e.chord),'a forgiven miss keeps the chord');
 const gale2=run({tier:1,loadout:['gale'],foeHp:9999,maxMs:30000,offset:(ph,i)=>i<2?null:0});assert.ok(gale2.s.stats.miss>0,'only one per phrase');
 const mir=run({tier:3,loadout:['mirror'],foeHp:9999,maxMs:60000});assert.ok(mir.log.some(e=>e.type==='fakeSkip'&&e.dmg===4));
 const star=run({tier:1,loadout:['star'],foeHp:9999,maxMs:40000});const ch=star.log.filter(e=>e.type==='chord');
 assert.ok(ch.length>=3);assert.equal(ch[2].dmg,30);assert.equal(ch[0].dmg,15);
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
 assert.match(L.DUEL_TEXT.gale[1],/one miss per phrase/);assert.match(L.DUEL_TEXT.root[1],/chord.*slower/);assert.match(L.DUEL_TEXT.mirror[1],/marked early.*skipped/);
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
  get offsetWidth(){return 0;} get isConnected(){let e=this;while(e.parent)e=e.parent;return e===doc.root;}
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
 assert.match(tones[1].textContent,/Forgives one miss per phrase/);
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
const tones=log=>log.filter(e=>e.type==='tone');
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
 assert.equal(ch[0],23,'Lantern only lifts the first chord');assert.ok(ch.slice(1).every((d,i)=>d===(i===1?30:15)),'Star doubles the third chord once: '+ch.join(','));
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
// ---------- guardian twists (opts.twist): each guardian's own phrase shape
const twisted=(twist,tier,count=8,seed=7)=>{const d=R.createDuel({tier,seed,now:0,foeHp:99999,twist});const out=[];let t=0;
 while(out.length<count){for(const e of R.tick(d,t))if(e.type==='phrase')out.push(e.notes.map(x=>({...x})));if(d.phrase&&t>=d.phrase.respT0)for(let i=0;i<d.phrase.n;i++)d.phrase.results[i]??='perfect';t+=50;}
 return out;};
check('Twists: no twist (or an unknown one) leaves the phrases exactly as before.',()=>{
 for(const tier of[1,2,3]){assert.deepEqual(twisted(null,tier),twisted('nope',tier));}
 assert.equal(R.twistId('nope'),null);assert.deepEqual([...R.TWIST_IDS].sort(),Object.keys(R.TWIST_TEXT).sort());
 for(const id of R.TWIST_IDS){const t=R.TWIST_TEXT[id];for(const p of[t.label,t.text]){assert.ok(/[\u3400-\u9fff]/.test(p[0])&&!/[\u3400-\u9fff]/.test(p[1]),id);}
  assert.ok([...t.label[0]].length<=4&&t.label[1].length<=12,id+' chip fits');assert.ok([...t.text[0]].length<=26&&t.text[1].length<=72,id+' card line fits');}
 const plain=R.createDuel({tier:0,twist:'mirror'});let t=0,ph=[];for(;ph.length<4;t+=50)for(const e of R.tick(plain,t))if(e.type==='phrase'){ph.push(e.notes);for(let i=0;i<plain.phrase.n;i++)plain.phrase.results[i]='perfect';}
 assert.ok(ph.every(p=>p.every(x=>x.kind==='note')),'the tier-0 opening never twists');
});
check('Twist echo (harbor): each phrase ends on its first two notes again.',()=>{
 for(const tier of[1,2,3])for(const p of twisted('echo',tier)){const n=p.length;if(n>=4)assert.deepEqual([p[n-2].rail,p[n-1].rail],[p[0].rail,p[1].rail]);else assert.equal(p[n-1].rail,p[0].rail);}
});
check('Twist mimic (tidecave): from phrase 2 a fake copies the rail of the real note just before it; 2+ real notes stay.',()=>{
 for(const tier of[1,2,3]){const ps=twisted('mimic',tier,10);assert.ok(ps[0].every(x=>x.kind==='note')||tier===3,'phrase 1 is plain');
  let copies=0;for(const p of ps.slice(1)){for(let i=1;i<p.length;i++)if(p[i].kind==='fake'&&p[i-1].kind==='note'&&p[i].rail===p[i-1].rail)copies++;assert.ok(p.filter(x=>x.kind==='note').length>=2);}
  assert.ok(copies>=8,'tier '+tier+' mimic copies '+copies);}
});
check('Twist root (forest): every other note is the root rail; the notes between are not.',()=>{
 for(const tier of[1,2,3])for(const p of twisted('root',tier))p.forEach((x,i)=>i%2===0?assert.equal(x.rail,p[0].rail):assert.notEqual(x.rail,p[0].rail));
});
check('Twist hot (forge): a cracked note only ever falls last; every phrase from phrase 2 at tiers 2-3, every 2nd at tier 1.',()=>{
 for(const tier of[1,2,3]){const ps=twisted('hot',tier,10);
  for(const p of ps)p.forEach((x,i)=>{if(x.kind==='crack')assert.equal(i,p.length-1,'crack only last');});
  const lastCracks=ps.map(p=>p[p.length-1].kind==='crack');
  if(tier===1)assert.deepEqual(lastCracks.slice(0,6),[false,true,false,true,false,true]);
  else assert.ok(lastCracks.slice(1).filter(Boolean).length>=7,'tier '+tier+' '+lastCracks);}
});
check('Twist hot in the Cracked Chorus trial: the rule crack moves to the last beat too (or goes if that beat is a fake).',()=>{
 for(let seed=1;seed<=120;seed++){const d=R.createDuel({tier:3,seed,now:0,foeHp:99999,twist:'hot',rule:{crackEvery:2,decoy:true}});let t=0,k=0;
  while(k<6){for(const e of R.tick(d,t))if(e.type==='phrase'){k++;e.notes.forEach((x,i)=>{if(x.kind==='crack')assert.equal(i,e.notes.length-1,'seed '+seed+' phrase '+e.index);});}
   if(d.phrase&&t>=d.phrase.respT0)for(let i=0;i<d.phrase.n;i++)d.phrase.results[i]??='perfect';t+=50;}}
 assert.deepEqual(R.hotLast([{rail:0,kind:'note'},{rail:1,kind:'crack'},{rail:2,kind:'note'}],'hot').map(x=>x.kind),['note','note','crack']);
 assert.deepEqual(R.hotLast([{rail:0,kind:'note'},{rail:1,kind:'crack'},{rail:2,kind:'fake'}],'hot').map(x=>x.kind),['note','note','fake']);
 assert.deepEqual(R.hotLast([{rail:0,kind:'crack'},{rail:1,kind:'note'}],'gust').map(x=>x.kind),['crack','note'],'other twists: untouched');
});
check('Twist gust (sky): odd phrases sweep across neighbouring rails at x1.08 tempo; even ones are slower (x.94).',()=>{
 for(const tier of[1,2,3])twisted('gust',tier).forEach((p,i)=>{if(i%2===1)for(let k=1;k<p.length;k++)assert.equal(Math.abs(p[k].rail-p[k-1].rail),1,'sweep steps one rail');});
 const d=R.createDuel({tier:2,twist:'gust'}),base=R.createDuel({tier:2});
 assert.ok(Math.abs(R.beatMs(d,1)-R.beatMs(base,1)/1.08)<1e-6);assert.ok(Math.abs(R.beatMs(d,2)-R.beatMs(base,2)/.94)<1e-6);
});
check('Twist mirror (library): every 2nd phrase is the one before, flipped (rail r -> 3-r), tricks and all.',()=>{
 for(const tier of[1,2,3]){const ps=twisted('mirror',tier);for(let i=1;i<ps.length;i+=2)assert.deepEqual(ps[i],ps[i-1].map(x=>({...x,rail:3-x.rail})));}
});
check('Twist eclipse (starfall): above half HP the call runs left to right; at half HP and below it runs right to left.',()=>{
 const d=R.createDuel({tier:2,seed:3,now:0,foeHp:200,twist:'eclipse'});let t=0;const turned=[],calls=[];
 const step=()=>{for(const e of R.tick(d,t))if(e.type==='call')calls.push(e.i);else if(e.type==='twist')turned.push(e.id);t+=20;};
 const order=()=>{calls.length=0;while(!d.phrase||d.phrase.called<d.phrase.n)step();return [...calls];};
 const a=order();assert.deepEqual(a,[...a].sort((x,y)=>x-y),'left to right');assert.deepEqual(turned,[]);
 d.foeHp=100;for(let i=0;i<d.phrase.n;i++)d.phrase.results[i]='perfect';t=d.phrase.endT+1;step();
 const r=order();assert.ok(d.phrase.reverse);assert.deepEqual(r,[...r].sort((x,y)=>y-x),'right to left');
 assert.deepEqual(turned,['eclipse'],'one cue when it turns');
 const {log}=run({tier:3,seed:4});assert.ok(!log.some(e=>e.type==='twist'),'no twist: never reversed');
});
check('Twisted guardians stay fair: a decent player still wins every twist at tiers 1-3 in 40-100 s on average.',()=>{
 const runT=(twist,tier,seed,rng)=>{const s=R.createDuel({tier,seed,now:0,twist});const done=new Map();let t=0;
  while(!s.over&&t<300000){R.tick(s,t);const p=s.phrase;
   if(p&&p.called===p.n)for(let i=0;i<p.n;i++){const k=p.index+':'+i,x=p.notes[i];if(!done.has(k))done.set(k,x.kind!=='note'?null:(()=>{const r=rng();return r<.08?null:r<.6?0:110;})());
    const off=done.get(k);if(off==null||off==='x')continue;if(t>=R.beatTime(p,i)+off){done.set(k,'x');R.press(s,x.rail,t);}}t+=8;}
  return {win:!!s.win,t};};
 for(const twist of R.TWIST_IDS)for(const tier of[1,2,3]){const times=[];
  for(let seed=1;seed<=8;seed++){const r=runT(twist,tier,seed,R.makeRng(seed*13+tier));assert.equal(r.win,true,`${twist} tier ${tier} seed ${seed}`);times.push(r.t);}
  const avg=times.reduce((a,b)=>a+b,0)/times.length;assert.ok(avg>40000&&avg<100000,`${twist} tier ${tier} average ${Math.round(avg)} ms`);}
});
if(process.env.MERCY_TABLE)console.log(JSON.stringify(globalThis.__mercyTable));
console.log(`ring-back: ${passed} passed, ${failed.length} failed`);
if(failed.length){for(const f of failed)console.error(' FAIL '+f);process.exit(1);}
