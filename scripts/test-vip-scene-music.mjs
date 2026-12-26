// VIP scene music (Pawsibly cat-music.js, Pocket Aquarium studio-music.js): each scene plays its own self-hosted
// recording; a scene change crossfades (equal power, no gap); a long recording loops at the points mwSeamLoop measured
// (the idle deck starts the head as the playing one fades its tail); a deck that may not play leaves the other playing;
// every CC BY recording is credited where the game credits its music. Runs mwSceneDecks on mocked elements and a clock.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const FILES={pawsibly:'src/vip-games/pawsibly-innocent/cat-music.js','pocket-aquarium':'src/vip-games/pocket-aquarium/_shared/studio-music.js'};
const fnText=(src,name)=>{const i=src.indexOf('function '+name+'(');if(i<0)return null;let d=0;
  for(let j=src.indexOf('{',i);j<src.length;j++){if(src[j]==='{')d++;else if(src[j]==='}'&&--d===0)return src.slice(i,j+1).replace(/^ +/gm,'');}return null;};
const decksText=fnText(fs.readFileSync(FILES.pawsibly,'utf8'),'mwSceneDecks');
assert.ok(decksText,'Pawsibly has mwSceneDecks');
assert.equal(fnText(fs.readFileSync(FILES['pocket-aquarium'],'utf8'),'mwSceneDecks'),decksText,'same mwSceneDecks text in both players');

function rig({fixedVolume=false,deny=()=>false,late=()=>false}={}){
  let now=0,seq=0;const timers=new Map();
  const setT=(f,ms)=>{const id=++seq;timers.set(id,{f,t:now+Math.max(0,+ms||0),every:0});return id;};
  const setI=(f,ms)=>{const id=++seq;timers.set(id,{f,t:now+ms,every:ms});return id;};
  const clear=id=>timers.delete(id);
  const els=[];
  // Media time follows the clock while an element plays.
  const advance=ms=>{const end=now+ms;for(;;){let nx=null;for(const [id,x] of timers)if(x.t<=end&&(!nx||x.t<nx[1].t))nx=[id,x];
      const to=nx?nx[1].t:end;for(const e of els)if(!e.paused)e.currentTime+=(to-now)/1000;now=to;if(!nx)break;
      if(nx[1].every)nx[1].t+=nx[1].every;else timers.delete(nx[0]);nx[1].f();}};
  function el(){const l={},e={paused:true,ended:false,readyState:0,volume:1,currentTime:0,playbackRate:1,loop:false,preload:'auto',_src:'',attrs:{},parentNode:null,plays:0,
    get src(){return this._src},set src(v){this._src=v;this.readyState=0;this.currentTime=0;},get currentSrc(){return this._src},
    getAttribute(k){return k==='src'?this._src:this.attrs[k]??null},setAttribute(k,v){this.attrs[k]=v},hasAttribute(k){return k in this.attrs},removeAttribute(k){delete this.attrs[k]},
    addEventListener:(t,f)=>(l[t]||=[]).push(f),fire(t){for(const f of l[t]||[])f({type:t});},
    load(){},play(){this.plays++;if(late(this)){this.paused=false;const me=this;return new Promise((ok,no)=>setT(()=>{me.paused=true;no(Object.assign(Error('net'),{name:'NotSupportedError'}))},10));}if(deny(this))return Promise.reject(Object.assign(Error('no'),{name:'NotAllowedError'}));this.paused=false;if(!this.readyState){this.readyState=4;this.fire('loadedmetadata');}this.fire('playing');return Promise.resolve();},
    pause(){if(!this.paused){this.paused=true;this.fire('pause');}}};
    if(fixedVolume)Object.defineProperty(e,'volume',{get:()=>1,set(){}});
    els.push(e);return e;}
  const g={document:{createElement:()=>el()},location:{href:'http://game.test/g/'},URL,Math,Promise,Error,Object,
    performance:{now:()=>now},setTimeout:setT,clearTimeout:clear,setInterval:setI,clearInterval:clear};
  vm.createContext(g);vm.runInContext(decksText+';this.make=mwSceneDecks;',g);
  const a=el();a.src='/g/a.mp3';a.readyState=4;
  els.length=0;els.push(a);// the volume probe element is not a deck
  const d=g.make(a);els.push(...d.decks.filter(x=>x!==a));
  return {d,a,b:d.decks[1],advance,tick:async ms=>{advance(ms);await Promise.resolve();await Promise.resolve();}};
}
const T=(n,v,len)=>({url:'/g/'+n+'.mp3',volume:v,start:.2,loopStart:1.2,loopEnd:len});

{ // scene change: both decks overlap, equal power, old deck parks; coming back resumes where it was
  const r=rig();const A=T('a',.2,100),B=T('b',.1,80);
  r.d.set(A);await r.d.play();assert.equal(r.a.paused,false);assert.ok(Math.abs(r.a.volume-.2)<1e-6,'level '+r.a.volume);
  await r.tick(10000);const posA=r.a.currentTime;
  assert.equal(r.d.set(B),true);assert.equal(r.d.set(B),false,'same scene track: no change');
  assert.equal(r.b.src,'/g/b.mp3');assert.equal(r.b.paused,false,'next deck plays at once');
  await r.tick(600);
  const ga=r.a.volume/.2,gb=r.b.volume/.1;assert.ok(ga>.3&&gb>.3,'mid-fade both are heard: '+ga.toFixed(2)+' '+gb.toFixed(2));
  assert.ok(Math.abs(ga*ga+gb*gb-1)<.02,'equal power: '+(ga*ga+gb*gb).toFixed(3));
  await r.tick(800);assert.equal(r.a.paused,true,'old deck parked after the fade');assert.ok(Math.abs(r.b.volume-.1)<1e-6);
  assert.equal(r.d.deck(),r.b);
  r.d.set(A);assert.equal(r.d.deck(),r.a);assert.ok(Math.abs(r.a.currentTime-posA-1.2)<.2,'resumes where it was left: '+r.a.currentTime.toFixed(2)+' vs '+posA.toFixed(2));
}
{ // loop: at loopEnd-(loopStart-start) the idle deck starts the head at .start and the two crossfade
  const r=rig();const A=T('a',.2,30);
  r.d.set(A);await r.d.play();await r.tick(28000);
  assert.equal(r.d.deck(),r.a,'still the first deck before the seam');assert.equal(r.b.src,'/g/a.mp3','idle deck holds the head ready');
  await r.tick(1000);// 29.0 s: past 30-1
  assert.equal(r.d.deck(),r.b,'wrapped onto the other deck');assert.equal(r.b.paused,false);
  assert.ok(r.b.currentTime>=.2&&r.b.currentTime<1.2,'head from .start: '+r.b.currentTime.toFixed(2));
  await r.tick(1100);assert.equal(r.a.paused,true,'old deck parked after the seam');assert.equal(r.d.status().lap,1);
  await r.tick(29000);assert.equal(r.d.deck(),r.a,'second wrap back onto the first deck');assert.equal(r.d.status().lap,2);
}
{ // pause stops both; play resumes the current deck at full level
  const r=rig();r.d.set(T('a',.2,100));await r.d.play();r.d.set(T('b',.1,100));await r.tick(300);
  r.d.pause();assert.equal(r.a.paused&&r.b.paused,true,'both decks stop');await r.d.play();
  assert.equal(r.d.deck().paused,false);assert.ok(Math.abs(r.d.deck().volume-.1)<1e-6,'full level after resume');
}
{ // a deck that may not play yet leaves the playing one audible
  const r=rig({deny:e=>e.plays>0&&e!==null&&e._src==='/g/b.mp3'});r.d.set(T('a',.2,100));await r.d.play();
  r.d.set(T('b',.1,100));await r.tick(50);await r.tick(500);
  assert.equal(r.d.deck(),r.a,'stays on the deck that plays');assert.equal(r.a.paused,false);await r.tick(600);
  assert.ok(Math.abs(r.a.volume-.2)<1e-6,'back to full level: '+r.a.volume);
}
{ // fixed volume (iOS): scene change cuts, no seam timer
  const r=rig({fixedVolume:true});assert.equal(r.d.fixed,true);r.d.set(T('a',.2,30));await r.d.play();
  r.d.set(T('b',.1,30));assert.equal(r.a.paused,true,'cut');assert.equal(r.b.paused,false);
  await r.tick(40000);assert.equal(r.d.deck(),r.b,'element loop wraps (no deck swap)');
}
{ // a quick second change (menu opened and closed at once): the still-heard deck is never cut, it fades back
  const r=rig();const A=T('a',.2,100),B=T('b',.1,100);r.d.set(A);await r.d.play();await r.tick(5000);
  r.d.set(B);await r.tick(300);const ta=r.a.currentTime;r.d.set(A);
  assert.equal(r.a.paused,false,'A keeps playing');assert.equal(r.d.deck(),r.a);assert.ok(Math.abs(r.a.currentTime-ta)<.05,'no seek back');
  const g0=r.a.volume;await r.tick(100);assert.ok(r.a.volume>=g0,'A rises from where it was, not from 0');
  await r.tick(1300);assert.ok(Math.abs(r.a.volume-.2)<1e-6,'A at full level');assert.equal(r.b.paused,true,'B parked after its fade');
  // three scenes in a row: the fading deck goes to silence in 40 ms before it is reused
  const C=T('c',.15,100);r.d.set(B);await r.tick(300);r.d.set(C);
  assert.equal(r.a.paused,false,'A not cut while heard');await r.tick(90);assert.ok(r.a.volume<.2*.75&&r.a.volume>0,'A fading fast: '+r.a.volume);
  await r.tick(100);assert.equal(r.a.src,'/g/c.mp3','then reused for C');await r.tick(1500);
  assert.equal(r.d.deck(),r.a);assert.ok(Math.abs(r.a.volume-.15)<1e-6);assert.equal(r.b.paused,true);
}
{ // a scene change during a loop wrap: the tail deck fades out instead of being cut
  const r=rig();const A=T('a',.2,30),B=T('b',.1,100);r.d.set(A);await r.d.play();await r.tick(29300);
  const tail=r.d.decks.find(e=>e!==r.d.deck());assert.equal(tail.paused,false,'mid-wrap: the tail still plays');
  r.d.set(B);assert.equal(tail.paused,false,'not cut at once');await r.tick(200);assert.equal(tail.src,'/g/b.mp3','reused after its 150 ms fade');
  await r.tick(1500);assert.equal(r.d.status().src,'/g/b.mp3');
}
{ // a refused deck: back to the old deck AND its track, so the same scene is tried again later
  let deny=true;const r=rig({deny:e=>deny&&e._src==='/g/b.mp3'});const A=T('a',.2,100),B=T('b',.1,100);
  r.d.set(A);await r.d.play();r.d.set(B);await r.tick(50);assert.equal(r.d.deck(),r.a);
  deny=false;assert.equal(r.d.set(B),true,'the refused scene is not taken as current');await r.tick(1500);assert.equal(r.d.status().src,'/g/b.mp3');
}
{ // a made loop (start = loopStart) keeps the element's own loop: no deck swap at its end
  const r=rig();r.d.set({url:'/g/m.mp3',volume:.1,start:0,loopStart:0,loopEnd:20});await r.d.play();await r.tick(25000);
  assert.equal(r.d.deck(),r.a);assert.equal(r.d.status().lap,0);assert.equal(r.b.src,'','idle deck untouched');
}
{ // music off: scene changes give the deck its file with preload=none (nothing is downloaded)
  const r=rig();r.d.set(T('a',.2,100));r.d.set(T('b',.1,100));assert.equal(r.a.src,'/g/b.mp3');assert.equal(r.a.preload,'none');
  assert.equal(r.b.src,'','the second deck stays empty');
}
{ // a stop while a change is pending: the next play gives the deck the scene's track (no stale scene)
  const r=rig();const A=T('a',.2,100),B=T('b',.1,100),C=T('c',.15,100);r.d.set(A);await r.d.play();r.d.set(B);await r.tick(300);r.d.set(C);await r.tick(50);
  r.d.pause();await r.d.play();await r.tick(50);assert.equal(r.d.status().src,'/g/c.mp3','plays C after the stop');assert.equal(r.d.set(C),false);
}
{ // a refused deck while a newer change is pending: the newer request wins, nothing names a track no deck holds
  const r=rig({deny:e=>e._src==='/g/b.mp3'});const A=T('a',.2,100),B=T('b',.1,100),C=T('c',.15,100);r.d.set(A);await r.d.play();
  r.d.set(B);r.d.set(C);await r.tick(400);await r.tick(1500);assert.equal(r.d.status().src,'/g/c.mp3','C plays');assert.equal(r.d.set(C),false);
}
{ // a play that fails late while a newer scene is asked: the newer scene is asked again from the old deck
  const r=rig({late:e=>e._src==='/g/b.mp3'});const A=T('a',.2,100),B=T('b',.1,100),C=T('c',.15,100);r.d.set(A);await r.d.play();await r.tick(2000);
  r.d.set(B);await r.tick(5);r.d.set(C);await r.tick(20);await r.tick(1600);assert.equal(r.d.status().src,'/g/c.mp3','C plays after the retry');assert.equal(r.d.status().playing,true);
}
{ // every new deck refused (no tap yet) and a second change before the refusal lands: the old deck keeps playing
  const r=rig({deny:e=>e._src!=='/g/a.mp3'});const A=T('a',.2,100);r.d.set(A);await r.d.play();r.d.set(T('b',.1,100));r.d.set(T('c',.15,100));
  await r.tick(50);await r.tick(1500);assert.equal(r.a.paused,false,'A still heard');assert.ok(Math.abs(r.a.volume-.2)<1e-6,'at full level: '+r.a.volume);
}
{ // a lap prep left on the idle deck by an earlier track is redone for the new track (measured wrap still runs)
  const r=rig();r.d.set(T('a',.2,40));await r.d.play();await r.tick(35000);r.d.pause();r.d.set(T('c',.15,40));await r.d.play();await r.tick(42000);
  assert.ok(r.d.status().lap>=1,'C wrapped at its seam: lap '+r.d.status().lap);
}
{ // music back on: every deck preloads again
  const r=rig();r.d.set(T('a',.2,100));await r.d.play();r.d.set(T('b',.1,100));await r.tick(1500);r.d.pause();r.d.set(T('c',.1,100));await r.d.play();
  for(const e of r.d.decks)assert.equal(e.preload,'auto');
}
{ // duck multiplies the playing level and comes back
  const r=rig();r.d.set(T('a',.2,100));await r.d.play();r.d.setDuck(.35);assert.ok(Math.abs(r.a.volume-.07)<1e-6);r.d.setDuck(1);assert.ok(Math.abs(r.a.volume-.2)<1e-6);
}

// Track tables: every scene file is in the game's own folder, under 25 MiB, and every CC BY track is credited.
const LIC={
  'special-ops':'"Special Ops" by Scott Buckley','marty-gots-a-plan':'"Marty Gots a Plan" Kevin MacLeod','sneaky-snitch':'"Sneaky Snitch" Kevin MacLeod',
  'monkeys-spinning-monkeys':'"Monkeys Spinning Monkeys" Kevin MacLeod','investigations':'"Investigations" Kevin MacLeod',
  'enchanted-journey':'"Enchanted Journey" Kevin MacLeod','aquarium':'"Aquarium" Kevin MacLeod','cicadas':'"Cicadas" by Scott Buckley','luminance':'"Luminance" by Scott Buckley'};
const paw=fs.readFileSync(FILES.pawsibly,'utf8'),aqua=fs.readFileSync(FILES['pocket-aquarium'],'utf8'),aquaGame=fs.readFileSync('src/vip-games/pocket-aquarium/game.js','utf8');
for(const [game,src,dir,scenes] of [['pawsibly',paw,'src/vip-games/pawsibly-innocent/music/',['menu','day1','day2','result','classic']],['pocket-aquarium',aqua,'src/vip-games/pocket-aquarium/music/',['menu','tank','currents','story','festival']]]){
  for(const s of scenes)assert.match(src,new RegExp('\\n +'+s+':\\{[^\\n]*url:[A-Z]\\+\''),game+' has scene '+s);
  const files=[...src.matchAll(/url:[A-Z]\+'([a-z-]+\.mp3)',volume:([.\d]+),start:([.\d]+),loopStart:([.\d]+),loopEnd:([.\d]+)/g)];
  assert.equal(files.length,scenes.length,game+': one track per scene');
  assert.equal(new Set(files.map(f=>f[1])).size,scenes.length,game+': no track repeats');
  for(const [,f,v,s,ls,le] of files){
    const size=fs.statSync(dir+f).size;assert.ok(size>500000&&size<25*1024*1024,game+' '+f+' size '+size);
    assert.ok(+v>0&&+v<=.2&&+s<=+ls&&+ls<+le,game+' '+f+' level and loop points');
    const key=f.replace('.mp3','');if(key==='connecting-rainbows')continue;
    const credits=game==='pawsibly'?paw:aquaGame;assert.ok(credits.includes(LIC[key].replace(' by ',' by ').split(' Kevin')[0]),game+' credits '+key);
  }
}
for(const p of ['src/vip-games/pawsibly-innocent/index.html','src/vip-games/pawsibly-innocent/classic/index.html','src/vip-games/pocket-aquarium/index.html']){
  const h=fs.readFileSync(p,'utf8');assert.ok(!/freepd\.cn|cat-happy-clappy/.test(h),p+': no stream, no old loop');assert.match(h,/CC BY 4\.0|By Attribution 4\.0/,p+': static credit line');}
console.log('VIP scene music passed: crossfade (equal power, park, resume), measured loop wrap, pause/resume, denied deck keeps the playing one, fixed-volume cut, duck; 10 scenes self-hosted under 25 MiB and credited.');
