// VIP scene music (Cat Bond, Flip Dash, Parcel Panic): every scene plays the recording jxianhua picked on 12-26
// (SCENES.md "Pick"), self-hosted in the game's own music/ folder as the original file, with no stream from another
// site. The player is run with a mocked page, <audio> elements, fetch and clock: a scene change crossfades between two
// decks (no gap), a song loops by a crossfade at its stored seam, a made loop loops natively, and the CC BY credits show.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createHash} from 'node:crypto';

const PICKS={
  'cat-bond':{intro:'amberlight',yard:'my-giant-bunny-friend',map:'on-my-way',sakura:'senbazuru',creek:'solace',volcano:'river-of-io',
    ruins:'melodie-victoria',story:'almost-new',ending:'reawakening',battle:'jungle-mission',finale:'born-of-the-sky'},
  'flip-dash':{map:'pinball-spring-160',levels:'inventing-flight',boss:'simulacra',daily:'laserpack'},
  'parcel-panic':{hub:'hustle',shift:'funshine',rush:'le-grand-chase',night:'ultralounge',tracks:'hackbeat'},
};
const CC0=new Set(['my-giant-bunny-friend','jungle-mission','inventing-flight','funshine']);
const file=g=>'src/vip-games/'+g+'/_shared/studio-music.js';
const table=(src,name)=>{const m=src.match(new RegExp('^ const '+name+'=(\\{[^\\n]*\\});$','m'))||src.match(new RegExp('^ const '+name+'=(\\{\\n[\\s\\S]*?\\n \\});$','m'));assert.ok(m,name);return JSON.parse(m[1]);};

for(const [game,picks] of Object.entries(PICKS)){
  const src=fs.readFileSync(file(game),'utf8'),tracks=table(src,'TRACKS'),scenes=table(src,'SCENES');
  assert.deepEqual(Object.fromEntries(Object.entries(scenes).map(([s,k])=>[s,tracks[k].file.replace(/\.mp3$/,'')])),picks,game+': each scene plays its pick');
  assert.doesNotMatch(src.replace(/https?:\/\/creativecommons\.org\/licenses\/by\/4\.0\//g,''),/https?:\/\//,game+': no outside host');
  assert.doesNotMatch(src.replace(/creativecommons\.org/g,''),/url:\s*'https?:|fetch\('https?:/,game+': no streamed music');
  assert.doesNotMatch(fs.readFileSync('src/vip-games/'+game+'/index.html','utf8'),/freepd/,game+': page preloads nothing from freepd');
  // The VIP entrance rewrites a quoted "/<game>/" path to /vip/content/<game>/ (src/vip-access.js); a built-up path is missed.
  assert.ok(src.includes("const ROOT='/"+game+"/music/';")&&/const urlOf=t=>ROOT\+/.test(src),game+': music path is a literal the VIP rewrite sees');
  for(const [key,t] of Object.entries(tracks)){
    const path='src/vip-games/'+game+'/music/'+t.file,bytes=fs.readFileSync(path);
    assert.ok(bytes.length<25*1024*1024,path+' is under the 25 MiB Cloudflare file limit');
    assert.equal(createHash('sha256').update(bytes).digest('hex').slice(0,16),t.h,path+': h= is the file sha256 prefix');
    assert.ok(t.vol>0&&t.vol<=1,key+' level');
    if(t.made)assert.equal(t.start,undefined,key+': a made loop keeps its own length');
    else assert.ok(t.start>=0&&t.end>t.start+10,key+': loop points');
    if(CC0.has(key))assert.match(t.credit,/FreePD.*CC0/,key+' courtesy credit');
    else assert.match(t.credit,new RegExp('"'+t.title+'".*(Kevin MacLeod \\(incompetech\\.com\\) Licensed under Creative Commons: By Attribution 4\\.0|Scott Buckley \\(scottbuckley\\.com\\.au\\), licensed under CC BY 4\\.0)'),key+' CC BY attribution');
  }
}

// The player on a mocked page.
function rig(game,{state={},lang='en',fail=0,slow=false,fixedVolume=false}={}){
  let release=()=>{};const aborted=[];
  let now=0,seq=0;const timers=new Map(),fetched=[],els=[];
  const at=(f,ms,rep)=>{const id=++seq;timers.set(id,{f,t:now+Math.max(1,+ms||0),rep:rep?Math.max(1,+ms||0):0});return id;};
  const advance=ms=>{const end=now+ms;for(;;){let nx=null;for(const [id,x] of timers)if(x.t<=end&&(!nx||x.t<nx[1].t))nx=[id,x];if(!nx)break;
    const [id,x]=nx;now=x.t;for(const e of els)if(!e.paused)e.currentTime+=0;if(x.rep)x.t+=x.rep;else timers.delete(id);x.f();}now=end;};
  // Playing elements advance with the clock.
  const tickEls=ms=>{for(let i=0;i<ms;i+=10){for(const e of els)if(!e.paused){e.currentTime+=.01;if(e.loop&&e.currentTime>=e.duration)e.currentTime=0;}advance(10);}};
  const on=()=>{const l={};return {l,addEventListener(t,f,o){const g=o?.once?ev=>{this.removeEventListener(t,g);f(ev)}:f;g.orig=f;(l[t]||=[]).push(g)},
    removeEventListener(t,f){l[t]=(l[t]||[]).filter(x=>x!==f&&x.orig!==f)},fire(t,ev={}){for(const f of [...(l[t]||[])])f({type:t,target:{closest:()=>null},...ev});}};};
  const node=()=>({style:{},dataset:{},children:[],classList:{toggle(){},add(){},contains:()=>false},setAttribute(){},appendChild(c){this.children.push(c);return c},addEventListener(){},textContent:'',
    get firstChild(){return this.children[0]},get lastChild(){return this.children.at(-1)},get childNodes(){return this.children}});
  const creditsOf=h=>{const d=h.children[0];return {head:d.firstChild.textContent,lines:d.lastChild.children.map(x=>x.textContent)};};
  const holder=node(),home=node();
  const doc={...on(),readyState:'complete',hidden:false,documentElement:{lang,classList:{contains:c=>!!state.html?.includes(c)}},head:{appendChild(){}},body:node(),
    getElementById:id=>id==='intro'?{classList:{contains:c=>c==='hide'?!state.intro:false}}:null,
    querySelectorAll:()=>state.cards||[],querySelector:q=>q==='#intro'||q==='.game-foot'?home:holder,
    createElement:tag=>{if(tag!=='audio')return node();const e={...node(),...on(),paused:true,ended:false,error:null,_v:1,get volume(){return this._v},set volume(v){if(!fixedVolume)this._v=v},loop:false,muted:false,currentTime:0,duration:400,_src:'',
      get src(){return this._src},set src(v){this._src=v;this.currentTime=0;},get currentSrc(){return this._src},
      play(){if(state.refuse){return Promise.reject(Object.assign(Error('no'),{name:'NotAllowedError'}));}this.paused=false;if(state.deferPlaying)at(()=>{if(!this.paused)this.fire('playing')},state.deferPlaying);else this.fire('playing');return Promise.resolve();},
      pause(){if(!this.paused){this.paused=true;this.fire('pause');}}};els.push(e);return e;}};
  const win={...on(),...state.win};
  let blobs=0;
  const g={document:doc,window:win,navigator:{maxTouchPoints:0,platform:'Linux',userAgent:'X11'},location:{href:'http://game.test/'+game+'/'},
    localStorage:{getItem:()=>null,setItem(){}},setTimeout:(f,ms)=>at(f,ms),clearTimeout:id=>timers.delete(id),setInterval:(f,ms)=>at(f,ms,true),clearInterval:id=>timers.delete(id),
    performance:{now:()=>now},Promise,Math,Error,console,JSON,Set,Map,WeakSet,Object,AbortController,
    Blob:class{constructor(p,o){this.type=o?.type||'';}},URL:{createObjectURL:()=>'blob:http://game.test/'+(++blobs),revokeObjectURL(){}},
    btoa:x=>Buffer.from(x,'binary').toString('base64'),
    fetch:(u,o)=>{fetched.push(u);if(fail>0){fail--;return Promise.resolve({ok:false,status:503});}const res={ok:true,blob:async()=>({type:'audio/mpeg',size:5e6})};
      if(slow&&(slow===true||slow(u)))return new Promise((ok,no)=>{const prev=release;release=()=>{prev();ok(res)};
        o?.signal?.addEventListener('abort',()=>{aborted.push(u);no(Object.assign(Error('aborted'),{name:'AbortError'}));});});
      return Promise.resolve(res);}};
  if(state.mode)g.mode=state.mode;
  vm.createContext(g);vm.runInContext(fs.readFileSync(file(game),'utf8'),g);
  const flush=async()=>{for(let i=0;i<30;i++)await Promise.resolve();};
  return {g,win,doc,els,fetched,aborted,state,home,creditsOf,tickEls,flush,release:()=>release(),api:()=>win.MorrowwishMusic,tap:()=>doc.fire('pointerdown')};
}
const vol=(game,key)=>table(fs.readFileSync(file(game),'utf8'),'TRACKS')[key];

{ // Flip Dash: map at load (autoplay allowed), a boss level crossfades in, the old deck stops, no gap at any step.
  const r=rig('flip-dash',{state:{html:[],win:{}}});await r.flush();
  assert.equal(r.api().status().scene,'map');assert.equal(r.fetched.length,1);assert.match(r.fetched[0],/^\/flip-dash\/music\/pinball-spring-160\.mp3\?h=[0-9a-f]{16}$/);
  r.tickEls(100);assert.equal(r.api().status().playing,true,'map music plays');
  assert.ok(Math.abs(r.els.find(e=>!e.paused).volume-vol('flip-dash','pinball-spring-160').vol)<1e-3,'map level');
  r.state.html=['fd-running'];Object.assign(r.win,{__fdModeName:()=>'levels',FD_LEVELS:[{boss:false},{boss:true}],__flipDashLevels:{state:{index:1}}});
  r.tickEls(450);await r.flush();assert.equal(r.api().status().scene,'boss');
  r.tickEls(20);const mid=r.els.map(e=>({p:e.paused,v:e.volume}));
  assert.ok(mid.filter(x=>!x.p).length===2,'both decks heard during the crossfade');
  let quiet=Infinity;for(let i=0;i<14;i++){r.tickEls(100);const sum=r.els.reduce((a,e)=>a+(e.paused?0:e.volume),0);quiet=Math.min(quiet,sum);}
  assert.ok(quiet>.05,'no gap during the scene change ('+quiet.toFixed(3)+')');
  const st=r.api().status();assert.equal(st.file,'simulacra.mp3');assert.equal(st.fading,false);
  assert.equal(r.els.filter(e=>!e.paused).length,1,'old deck paused after the crossfade');
  // Loop: near its seam the other deck starts the same blob at the first sound and takes over.
  const t=vol('flip-dash','simulacra'),cur=r.els.find(e=>!e.paused);cur.currentTime=t.end-1.2;r.tickEls(300);
  const next=r.els.find(e=>e!==cur&&!e.paused);assert.ok(next,'loop deck started');assert.equal(next.src,cur.src,'same blob, not fetched again');
  assert.ok(Math.abs(next.currentTime-(t.start+.1))<.06,'loop deck starts at the first sound '+next.currentTime);
  r.tickEls(1200);assert.equal(cur.paused,true,'old pass paused after the loop crossfade');assert.equal(r.fetched.length,2,'a loop fetches nothing');
  // Back to the map: its blob is kept, nothing is fetched again.
  r.state.html=[];r.tickEls(450);await r.flush();r.tickEls(1500);assert.equal(r.api().status().file,'pinball-spring-160.mp3');assert.equal(r.api().status().sceneFile,'pinball-spring-160.mp3');assert.equal(r.fetched.length,2,'a scene played before is not fetched again');
  // Stop (hosted pause) is not a blocked autoplay; toggle off and on.
  r.api().stop();assert.equal(r.api().status().blocked,false,'stop is not "tap to play"');assert.equal(r.api().status().playing,false);
  r.api().start();await r.flush();assert.equal(r.api().status().playing,true,'start resumes');
  r.api().toggle();assert.equal(r.api().status().enabled,false);r.api().toggle();await r.flush();assert.equal(r.api().status().playing,true);
  // Daily: the classic view is the endless run and the daily gauntlet; a daily level is a level copy marked daily.
  r.state.html=['fd-running'];r.win.__fdModeName=()=>'classic';r.tickEls(450);assert.equal(r.api().status().scene,'daily');
  // The daily level (LEVELS view) is named by vip-levels-ui while it runs; FD_LEVELS itself is the real list again.
  r.win.__fdModeName=()=>'levels';r.win.FD_LEVELS=[{boss:false},{boss:true}];r.win.__flipDashLevels={state:{index:1}};r.win.FDVIP={dailyLevel:()=>1};r.tickEls(450);assert.equal(r.api().status().scene,'daily','a daily boss level is the daily scene');
  r.win.FDVIP.dailyLevel=()=>-1;r.tickEls(450);assert.equal(r.api().status().scene,'boss');
  r.win.__flipDashLevels={state:{index:0}};r.win.FDVIP.dailyLevel=()=>1;r.tickEls(450);assert.equal(r.api().status().scene,'levels','NEXT LEVEL after a daily is a level');
  assert.match(fs.readFileSync('src/vip-games/flip-dash/_shared/vip-levels-ui.js','utf8'),/F\.dailyLevel=\(\)=>dailyLive\?base:-1;/,'vip-levels-ui names the daily level');
  // Credits line in the footer, zh and en.
  {const c=r.creditsOf(r.home);assert.equal(c.head,'♫ Music credits (4 tracks)');assert.equal(c.lines.length,4);assert.match(c.lines[0],/^"Pinball Spring 160" Kevin MacLeod/);assert.match(c.lines[3],/^"Laserpack"/);}
}
{ // Autoplay refused: the button asks for a tap; the tap starts it.
  const r=rig('flip-dash',{state:{html:[],refuse:true,win:{}},lang:'zh-CN'});await r.flush();
  assert.equal(r.api().status().blocked,true,'refused autoplay says tap to play');assert.equal(r.creditsOf(r.home).head,'♫ 音乐鸣谢（4 首）');
  r.state.refuse=false;r.tap();await r.flush();assert.equal(r.api().status().playing,true,'first tap plays');
}
{ // A failed download is retried once, then reported.
  const r=rig('flip-dash',{state:{html:[],win:{}},fail:3});await r.flush();r.tickEls(1600);await r.flush();
  assert.equal(r.fetched.length,2,'one retry');assert.equal(r.api().status().unavailable,true,'then unavailable');
}
{ // Stop in the middle of a crossfade: the resumed music is at full level, not stuck at the fade's midpoint.
  const r=rig('flip-dash',{state:{html:[],win:{}}});await r.flush();r.tickEls(200);
  r.state.html=['fd-running'];Object.assign(r.win,{__fdModeName:()=>'levels',FD_LEVELS:[{boss:true}],__flipDashLevels:{state:{index:0}}});
  r.tickEls(400);await r.flush();r.tickEls(60);assert.equal(r.api().status().fading,true,'mid crossfade');
  r.api().stop();r.api().start();await r.flush();r.tickEls(3000);
  const st=r.api().status();assert.equal(st.file,'simulacra.mp3');assert.ok(Math.abs(st.volume-vol('flip-dash','simulacra').vol)<1e-3,'full level after resume '+st.volume);
  assert.equal(r.els.filter(e=>!e.paused).length,1,'one deck heard');
}
{ // The button turns music off while the first file is still downloading.
  const r=rig('flip-dash',{state:{html:[],win:{}},slow:true});await r.flush();
  r.api().toggle();assert.equal(r.api().status().enabled,false,'off while downloading');r.release();await r.flush();r.tickEls(200);
  assert.equal(r.api().status().playing,false,'nothing starts after it arrives');
}
{ // Back to the heard scene before another scene's file arrives: that download stops and nothing is left pending.
  const r=rig('flip-dash',{state:{html:[],win:{}},slow:u=>/simulacra/.test(u)});await r.flush();r.tickEls(200);
  r.state.html=['fd-running'];Object.assign(r.win,{__fdModeName:()=>'levels',FD_LEVELS:[{boss:true}],__flipDashLevels:{state:{index:0}}});
  r.tickEls(450);assert.equal(r.api().status().scene,'boss');r.state.html=[];r.tickEls(450);await r.flush();
  assert.equal(r.api().status().scene,'map');assert.deepEqual(r.aborted.map(u=>u.split('?')[0]),['/flip-dash/music/simulacra.mp3'],'the boss download is aborted');
  assert.equal(r.api().status().unavailable,false);assert.equal(r.api().status().file,'pinball-spring-160.mp3');
  // Hidden page: a download in flight is kept (no-store host: it would restart from zero).
  r.state.html=['fd-running'];r.tickEls(450);r.doc.hidden=true;r.doc.fire('visibilitychange');assert.equal(r.aborted.length,1,'hiding keeps the download');
  r.doc.hidden=false;r.doc.fire('visibilitychange');
  // Music on, deck paused, the scene's file still downloading: the button turns music off.
  r.api().stop();r.api().start();assert.equal(r.api().status().playing,false);r.api().toggle();assert.equal(r.api().status().enabled,false,'off while the new scene downloads');
  assert.equal(r.aborted.length,2,'turning music off stops the download');
}
{ // A song whose deck ended (the loop timer ran late) starts again at its first sound.
  const r=rig('flip-dash',{state:{html:[],win:{}}});await r.flush();r.tickEls(100);
  const e=r.els.find(x=>!x.paused);e.paused=true;e.ended=true;e.fire('ended');e.ended=false;
  assert.equal(e.paused,false,'restarted');assert.ok(Math.abs(e.currentTime-vol('flip-dash','pinball-spring-160').start)<.05);
}
{ // iOS (volume reads back 1): a scene change cuts at once (no double-level overlap), a loop restarts at its seam.
  const r=rig('flip-dash',{state:{html:[],win:{}},fixedVolume:true});await r.flush();r.tickEls(100);
  r.state.html=['fd-running'];Object.assign(r.win,{__fdModeName:()=>'levels',FD_LEVELS:[{boss:true}],__flipDashLevels:{state:{index:0}}});
  r.tickEls(400);await r.flush();r.tickEls(40);
  assert.equal(r.els.filter(e=>!e.paused).length,1,'one deck at a time');assert.equal(r.api().status().fading,false);
  const t=vol('flip-dash','simulacra'),cur=r.els.find(e=>!e.paused);cur.currentTime=t.end-.3;r.tickEls(200);assert.equal(cur.paused,false,'no early restart');
  r.tickEls(200);const next=r.els.find(e=>!e.paused);assert.ok(next!==cur&&cur.paused,'restarted on the other deck at the seam');
  // A deck that takes time to start: the outgoing one keeps playing until the incoming one is heard (no silent hole).
  r.state.deferPlaying=300;r.state.html=[];r.tickEls(450);await r.flush();r.tickEls(100);
  assert.equal(r.els.filter(e=>!e.paused).length,2,'old deck still heard while the new one loads');
  r.tickEls(400);assert.equal(r.els.filter(e=>!e.paused).length,1,'cut once the new deck plays');assert.equal(r.api().status().file,'pinball-spring-160.mp3');
  r.state.deferPlaying=0;
  // The first tap primes every deck (muted) so later starts are allowed.
  r.tap();assert.ok(r.els.filter(e=>e.muted&&!e.paused||e.src).length>=3,'three decks after a tap');
}
{ // Parcel Panic: hub, track days, classic shift, rush (evening peak and overtime), night/storm/rainy days; a made loop.
  const mode={sim:{state:{shift:0,career:{district:null}}}};
  const r=rig('parcel-panic',{state:{win:{},mode}});await r.flush();const s=()=>{r.tickEls(450);return r.api().status().scene;};
  assert.equal(r.api().status().scene,'hub');r.win.__MWMiniActive=true;r.win.MWParcelTrack={classic:()=>false};assert.equal(s(),'tracks');
  r.win.MWParcelTrack.classic=()=>true;assert.equal(s(),'shift');mode.sim.state.shift=4;assert.equal(s(),'rush');mode.sim.state.shift=6;assert.equal(s(),'rush');
  mode.sim.state.career.district='storm';assert.equal(s(),'night');mode.sim.state.career.district='night';assert.equal(s(),'night');
  mode.sim.state.career.district='rainy';assert.equal(s(),'rush','other district days keep the shift music');mode.sim.state.career.district='night';assert.equal(s(),'night');
  await r.flush();r.tickEls(1500);assert.equal(r.api().status().file,'ultralounge.mp3');assert.equal(r.api().status().loop,true,'a made loop loops natively');
  r.win.__MWMiniActive=false;assert.equal(s(),'hub');
}
{ // Cat Bond: title, yard, map, regions, story and ending cards, battle, and the finale (duo move or SSR foe).
  const game={scene:'yard',battle:null},W={mode:'map',currentRegion:'home'},story={next:'c1_open'};
  const r=rig('cat-bond',{state:{intro:true,win:{UI:{game},WorldMap:W,CBStory:{nextBeat:()=>story.next}}}});await r.flush();const s=()=>{r.tickEls(450);return r.api().status().scene;};
  assert.equal(r.api().status().scene,'intro');r.state.intro=false;
  // First run: the calm yard before the opening card keeps the title music (no yard flash, no title restart).
  assert.equal(s(),'intro','first-run yard waits for c1_open on the title music');story.next='c1_note';assert.equal(s(),'yard');
  game.scene='map';assert.equal(s(),'map');W.mode='region';for(const id of ['sakura','creek','volcano','ruins']){W.currentRegion=id;assert.equal(s(),id);}
  W.currentRegion='home';assert.equal(s(),'yard','Sunlit Garden region plays the yard music');
  const card=beat=>[{hidden:false,querySelector:()=>({dataset:{beat}})}];
  r.state.cards=card('c3_reveal');assert.equal(s(),'story');r.state.cards=card('end_B');assert.equal(s(),'ending');
  r.state.cards=card('c1_open');assert.equal(s(),'intro');r.state.cards=[{hidden:true,querySelector:()=>({dataset:{beat:'c2_open'}})}];assert.equal(s(),'yard','a hidden card is not on screen');
  r.state.cards=card('hint_c2_1');assert.equal(s(),'yard','hints keep the scene');r.state.cards=[];
  game.scene='battle';game.battle={rarIdx:1};assert.equal(s(),'battle');
  r.api().duckFor(1000);assert.ok(r.els.every(e=>e.paused||e.volume<=.0161),'battle ducks under paw effects');r.tickEls(1100);
  game.battle.duoCinematic={t:3};assert.equal(s(),'finale');game.battle.duoCinematic=null;assert.equal(s(),'finale','the rest of that fight stays the finale');
  game.battle={rarIdx:3};assert.equal(s(),'finale','a legendary SSR foe is a finale fight');game.battle={rarIdx:0};assert.equal(s(),'battle');
  // A game call naming a scene reads the state it ends in (a map battle returns to its region, not the yard).
  game.scene='map';W.currentRegion='volcano';r.api().switchScene('yard');r.tickEls(20);assert.equal(r.api().status().scene,'volcano');
  assert.ok(r.fetched.every(u=>/^\/cat-bond\/music\/[a-z0-9-]+\.mp3\?h=[0-9a-f]{16}$/.test(u)),'own folder only');
  {const c=r.creditsOf(r.home);assert.equal(c.lines.length,11);assert.match(c.lines[0],/^"Amberlight" by Scott Buckley/);assert.match(c.lines[10],/^"Born Of The Sky"/);}
}
console.log('VIP scene music passed: 20 scenes on their picked self-hosted files (sha256, under 25 MiB, credits), crossfaded scene changes and loop seams, made loops, retry, tap unlock, scene reading for Cat Bond, Flip Dash and Parcel Panic.');
