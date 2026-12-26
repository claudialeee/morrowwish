// VIP music loop seams: every VIP player that loops a recording must loop it gapless and click-free.
// The same mwSeamLoop text is inlined in each player (the isolated VIP games share no file); this test runs it on
// synthetic recordings with the two measured defect shapes and meters the steady-state loop the player outputs:
// silence at the seam (samples under -60 dBFS, as the M1 meter) and the wrap step over the largest step within 3 ms.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const PLAYERS={
  starbell:'src/vip-starbell/game/js/rpg-audio.js',
  elsewhere:'src/vip-games/elsewhere/dream-audio.js',
  pawsibly:'src/vip-games/pawsibly-innocent/cat-music.js',
  'tiny-town':'src/vip-games/tiny-town/_shared/studio-music.js',
  'tiny-town-sunday':'src/vip-games/tiny-town/sunday/sunday.js',
  'pocket-aquarium':'src/vip-games/pocket-aquarium/_shared/studio-music.js',
  'cat-bond':'src/vip-games/cat-bond/_shared/studio-music.js',
  'flip-dash':'src/vip-games/flip-dash/_shared/studio-music.js',
  'parcel-panic':'src/vip-games/parcel-panic/_shared/studio-music.js',
};
const fnText=(src,name)=>{const i=src.indexOf('function '+name+'(');if(i<0)return null;let d=0;
  for(let j=src.indexOf('{',i);j<src.length;j++){if(src[j]==='{')d++;else if(src[j]==='}'&&--d===0)return src.slice(i,j+1).replace(/^ +/gm,'');}return null;};

const sr=48000;
function song(){// 0.5 s lead silence, 9 s of tones fading out, 1.5 s tail silence (Tiny Town / Jubilee shape)
  const n=sr*11,a=new Float32Array(n),b=new Float32Array(n);
  for(let i=sr*.5;i<sr*9.5;i++){const t=i/sr,env=Math.min(1,(t-.5)*8)*Math.max(0,1-(t-.5)/9);a[i]=.4*env*Math.sin(2*Math.PI*220*t)+.2*env*Math.sin(2*Math.PI*331*t);b[i]=a[i]*.9;}
  return [a,b];}
function madeLoop(){// a made loop with no edge silence whose end does not meet its start (Pawsibly's x7.1 tick shape)
  const n=Math.round(sr*4.37),a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=.3*Math.sin(2*Math.PI*113*i/sr)+.1*Math.sin(2*Math.PI*740*i/sr);return [a];}
const fake=ch=>({sampleRate:sr,length:ch[0].length,numberOfChannels:ch.length,getChannelData:c=>ch[c]});
function meter(ch){// one loop period as played: silence at both ends (ms) and the wrap step ratio
  let lead=Infinity,trail=Infinity,click=0;const w=Math.round(.003*sr);
  for(const a of ch){const n=a.length;let i=0;while(i<n&&Math.abs(a[i])<.001)i++;let j=n-1;while(j>=0&&Math.abs(a[j])<.001)j--;
    lead=Math.min(lead,i);trail=Math.min(trail,n-1-j);
    const step=Math.abs(a[0]-a[n-1]);let near=1e-9;for(let k=-w;k<=w;k++){if(!k)continue;const x=((k%n)+n)%n;near=Math.max(near,Math.abs(a[x]-a[(x-1+n)%n]));}
    click=Math.max(click,step/near);}
  return {gapMs:(lead+trail)/sr*1000,click};}
const played=(ch,seam)=>seam?ch.map(a=>a.subarray(Math.round(seam.loopStart*sr),Math.round(seam.loopEnd*sr))):ch;

// Before: the plain loop the players had (whole file) fails the floor, so the meter can see the defect.
assert.ok(meter(song()).gapMs>1900,'meter sees the silent hole of a plain loop');
assert.ok(meter(madeLoop()).click>2,'meter sees the wrap tick of a plain loop');

let first=null;
for(const [game,file] of Object.entries(PLAYERS)){
  const src=fs.readFileSync(file,'utf8'),fn=fnText(src,'mwSeamLoop');
  assert.ok(fn,game+': the player must loop through mwSeamLoop ('+file+')');
  first??=fn;assert.equal(fn,first,game+': mwSeamLoop must be the same text in every VIP player');
  const ctx={Math};vm.createContext(ctx);vm.runInContext(fn+';this.f=mwSeamLoop;',ctx);
  for(const [shape,make] of [['song',song],['made loop',madeLoop]]){
    const ch=make(),buf=fake(ch),seam=ctx.f(buf);
    assert.ok(seam&&seam.loopEnd>seam.loopStart&&seam.start<=seam.loopStart,game+' '+shape+': loop points');
    assert.equal(ctx.f(buf),seam,game+' '+shape+': a buffer is blended once (cached on the buffer)');
    if(shape==='made loop')assert.equal(Math.round((seam.loopEnd-seam.loopStart)*sr),ch[0].length,game+': a made loop keeps its exact length');
    const m=meter(played(ch,seam));
    assert.ok(m.gapMs<1,game+' '+shape+': silence at the seam '+m.gapMs.toFixed(1)+' ms');
    assert.ok(m.click<2,game+' '+shape+': wrap tick x'+m.click.toFixed(2));
  }
  // The player has to use the points: Web Audio players set them on the source, element players run the seam voice.
  if(game==='starbell'||game==='elsewhere'||game==='tiny-town-sunday')assert.match(src,/source\.loopStart=seam\.loopStart;source\.loopEnd=seam\.loopEnd;/,game+' sets loop points');
  else{assert.equal(src.split('mwSeamVoice(audio)').length,2,game+' starts one seam voice on its <audio> element');
    assert.equal(fnText(src,'mwSeamVoice'),fnText(fs.readFileSync(PLAYERS.pawsibly,'utf8'),'mwSeamVoice'),game+': same seam voice text');}
}

// The seam voice on an <audio> element (mocked DOM and Web Audio): it mutes the element only while its own loop plays,
// every failure leaves the element audible, and it can always be stopped.
function voiceRig({duration=17,readyState=4,src='/g/_shared/audio/loop.ogg',state='running',resume='ok',decode='ok',apple=false,len='181701'}={}){
  const player=fs.readFileSync(PLAYERS.pawsibly,'utf8'),fetched=[];let ctx=null;
  const listeners={};const el={paused:true,ended:false,muted:false,volume:.16,currentTime:0,duration,readyState,currentSrc:src,
    getAttribute(){return this.currentSrc},addEventListener:(t,f)=>(listeners[t]||=[]).push(f),fire(t){for(const f of listeners[t]||[])f();}};
  class AC{constructor(){ctx=this;this.state=state;this.currentTime=0;this.baseLatency=0;this.sources=[];}
    createGain(){return {gain:{value:1,setValueAtTime(){},linearRampToValueAtTime(){}},connect(){},disconnect(){}};}
    createBufferSource(){const s={start(w,o){s.offset=o;},stop(){s.stopped=true;},connect(){},disconnect(){}};this.sources.push(s);return s;}
    decodeAudioData(d,ok,no){if(decode!=='ok')no(Error('bad'));else ok(fake(madeLoop()));}
    resume(){if(resume==='ok'){this.state='running';this.onstatechange?.();return Promise.resolve();}return new Promise(()=>{});}
    suspend(){this.state='suspended';this.onstatechange?.();return Promise.resolve();}}
  const g={window:{AudioContext:AC,URL},URL,AbortController,Math,Error,Promise,setTimeout,clearTimeout,Infinity,
    navigator:apple?{maxTouchPoints:5,platform:'iPhone',userAgent:'iPhone'}:{maxTouchPoints:0,platform:'Linux x86_64',userAgent:'X11'},
    location:{href:'http://game.test/g/',origin:'http://game.test'},document:{addEventListener(){}},
    fetch:(u)=>{fetched.push(u);return Promise.resolve({ok:true,headers:{get:k=>k==='Content-Length'?len:null},arrayBuffer:async()=>new ArrayBuffer(8)});}};
  vm.createContext(g);vm.runInContext(fnText(player,'mwSeamLoop')+'\n'+fnText(player,'mwSeamVoice')+';this.voice=mwSeamVoice;',g);
  const v=g.voice(el),wait=()=>new Promise(r=>setTimeout(r,80));
  return {v,el,fetched,wait,ctx:()=>ctx,play:async()=>{el.paused=false;el.fire('playing');await wait();}};
}
{
  let r=voiceRig();await r.play();
  assert.equal(r.el.muted,true,'voice playing: element muted');assert.equal(r.v.status().engine,'webaudio-seam');
  // Pause hands the position back to the element, so the next start continues where the listener stopped.
  r.ctx().currentTime=2.5;r.el.paused=true;r.el.fire('pause');
  assert.equal(r.el.muted,false,'paused: element unmuted');assert.equal(r.ctx().state,'suspended','paused: context suspended');
  assert.ok(Math.abs(r.el.currentTime-2.5)<.01,'paused: element moved to the heard position '+r.el.currentTime);
  await r.play();assert.equal(r.el.muted,true,'resumed: voice back');
  r.ctx().currentTime=2.5+4;r.el.paused=true;r.el.fire('pause');assert.ok(Math.abs(r.el.currentTime-(2.5+4-4.37))<.01,'a position past the loop end wraps into the loop');assert.ok(Math.abs(r.ctx().sources.at(-1).offset-2.5)<.01,'resumed at the heard position');
  // An interrupted context that stays interrupted leaves the element audible at the heard position.
  r=voiceRig({resume:'never'});await r.play();r.ctx().currentTime=3;r.ctx().state='interrupted';r.ctx().onstatechange();
  assert.equal(r.el.muted,false,'context interrupted: element audible');assert.ok(Math.abs(r.el.currentTime-3)<.01,'interrupted: element at the heard position');
  // A media error mid-play, then pause: the voice stops, the element is audible, nothing throws.
  r=voiceRig();await r.play();r.el.fire('error');r.el.paused=true;r.el.fire('pause');
  assert.equal(r.el.muted,false,'error mid-play: element audible');assert.equal(r.ctx().sources[0].stopped,true,'error mid-play: voice stopped');
  // A source change mid-play stops the old loop and loads the new file.
  r=voiceRig();await r.play();r.el.currentSrc='/g/_shared/audio/other.ogg';r.el.fire('loadstart');await r.wait();
  assert.equal(r.ctx().sources[0].stopped,true,'src change: old loop stopped');assert.deepEqual([...r.fetched],['/g/_shared/audio/loop.ogg','/g/_shared/audio/other.ogg']);
  assert.equal(r.el.muted,true,'src change: new loop playing');
  // A fallback switch calls play() at once: emptied and loadstart arrive before the length is known (Flip Dash, Parcel).
  r=voiceRig({duration:NaN,readyState:0});r.el.paused=false;r.el.fire('emptied');r.el.fire('loadstart');await r.wait();
  assert.equal(r.fetched.length,0,'length unknown: not decided yet');
  r.el.duration=17.44;r.el.readyState=1;r.el.fire('loadedmetadata');r.el.fire('playing');await r.wait();
  assert.equal(r.fetched.length,1,'length known: fetched');assert.equal(r.el.muted,true,'fallback gets the seam voice');
  // An element that reports no finite length: Content-Length decides.
  r=voiceRig({duration:Infinity});await r.play();assert.equal(r.el.muted,true,'infinite duration, 181 KB: voice');
  r=voiceRig({duration:Infinity,len:null});await r.play();assert.equal(r.el.muted,false,'infinite duration, no length: element');
  r=voiceRig({duration:116});await r.play();assert.equal(r.fetched.length,0,'a file over 60 s is not fetched again');assert.equal(r.el.muted,false);
  r=voiceRig({duration:116,src:'blob:http://game.test/x'});await r.play();assert.equal(r.fetched.length,1,'a blob is used whatever its length');assert.equal(r.el.muted,true);
  r=voiceRig({src:'https://en.freepd.cn/api/music/x'});await r.play();assert.equal(r.fetched.length,0,'no other host is fetched');assert.equal(r.el.muted,false);
  r=voiceRig({state:'suspended',resume:'never'});await r.play();assert.equal(r.el.muted,false,'suspended context: element audible');
  r=voiceRig({decode:'fail'});await r.play();assert.equal(r.el.muted,false,'decode error: element audible');
  r=voiceRig({apple:true});assert.equal(r.v,null,'Apple touch devices keep the element');
}
// Flip Dash and Parcel: a stream that starts and then hangs (waiting/stalled, no data for 8 s) falls back to the local
// recording too, not only a refused one. Runs the real player with a mocked page, element and clock.
async function hangRun(game){
  let now=0,seq=0;const timers=new Map();
  const at=(f,ms)=>{const id=++seq;timers.set(id,{f,t:now+(+ms||0)});return id;};
  const advance=ms=>{const end=now+ms;for(;;){let nx=null;for(const [id,x] of timers)if(x.t<=end&&(!nx||x.t<nx[1].t))nx=[id,x];if(!nx)break;timers.delete(nx[0]);now=nx[1].t;nx[1].f();}now=end;};
  const on=()=>{const l={};return {l,addEventListener:(t,f)=>(l[t]||=[]).push(f),fire(t){for(const f of l[t]||[])f({type:t,target:{closest:()=>null}});}};};
  let el=null;const node=()=>({style:{},classList:{toggle(){},add(){}},setAttribute(){},appendChild(){},addEventListener(){},dataset:{}});
  const doc={...on(),readyState:'complete',hidden:false,documentElement:{lang:'en'},head:{appendChild(){}},body:{appendChild(){}},querySelector:()=>null,
    createElement:tag=>{if(tag!=='audio')return node();const e={...node(),...on(),paused:true,ended:false,error:null,readyState:0,volume:1,loop:false,muted:false,_src:'',
      get src(){return this._src},set src(v){this._src=v;this.readyState=0;},get currentSrc(){return this._src},getAttribute(){return this._src},load(){},
      play(){this.paused=false;return Promise.resolve();},pause(){this.paused=true;}};return el=e;}};
  const g={document:doc,window:{...on()},navigator:{maxTouchPoints:0,platform:'Linux',userAgent:'X11'},location:{href:'http://game.test/'+game+'/'},
    localStorage:{getItem:()=>null,setItem(){}},setTimeout:at,clearTimeout:id=>timers.delete(id),Promise,Math,Error,console,URL,AbortController};
  g.window.addEventListener=()=>{};vm.createContext(g);vm.runInContext(fs.readFileSync(PLAYERS[game],'utf8'),g);
  await Promise.resolve();
  const stream=el.src;assert.match(stream,/^https:\/\/en\.freepd\.cn\//,game+': starts on its stream');
  el.readyState=4;el.fire('playing');                         // the stream starts...
  advance(20000);assert.equal(el.src,stream,game+': a playing stream is kept');
  el.readyState=2;el.fire('waiting');advance(3000);el.fire('stalled');advance(3000);
  assert.equal(el.src,stream,game+': a short rebuffer is not a hang');
  advance(3000);                                              // ...then delivers nothing for over 8 s
  assert.equal(el.src,'/'+game+'/_shared/audio/cat-happy-clappy.ogg',game+': a stream that hangs after starting falls back');
}
for(const game of ['flip-dash','parcel-panic'])await hangRun(game);
// Flip Dash and Parcel Panic stream from a host that refuses this site: each falls back to a recording in its own folder.
for(const game of ['flip-dash','parcel-panic']){
  const src=fs.readFileSync(PLAYERS[game],'utf8'),url=src.match(/const localTrack=\{[^}]*url:'([^']+)'/)?.[1];
  assert.equal(url,'/'+game+'/_shared/audio/cat-happy-clappy.ogg',game+' local fallback');
  assert.ok(fs.statSync('src/vip-games'+url).size>100000,game+' fallback file is in the game folder');
  assert.match(src,/if\(useLocal\(\)\)return;/,game+' falls back on a stream error');
}
console.log('VIP music seams passed: mwSeamLoop in 9 players (song and made-loop shapes gapless, click-free, made loops keep length), seam voice mute/fallback cases, Flip Dash and Parcel fall back on a refused or hung stream.');
