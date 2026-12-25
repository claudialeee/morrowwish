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
  if(game==='starbell'||game==='elsewhere')assert.match(src,/source\.loopStart=seam\.loopStart;source\.loopEnd=seam\.loopEnd;/,game+' sets loop points');
  else{assert.equal(src.split('mwSeamVoice(audio)').length,2,game+' starts one seam voice on its <audio> element');
    assert.equal(fnText(src,'mwSeamVoice'),fnText(fs.readFileSync(PLAYERS.pawsibly,'utf8'),'mwSeamVoice'),game+': same seam voice text');}
}

// The seam voice on an <audio> element (mocked DOM and Web Audio): it mutes the element only while its own loop plays,
// and every failure leaves the element audible.
async function voiceRun({duration=17,src='/g/_shared/audio/loop.ogg',state='running',resume='ok',decode='ok',apple=false}={}){
  const player=fs.readFileSync(PLAYERS.pawsibly,'utf8');
  const fetched=[];let ctxRef=null;
  const listeners={};const el={paused:true,ended:false,muted:false,volume:.16,currentTime:0,duration,currentSrc:src,
    getAttribute:()=>src,addEventListener:(t,f)=>(listeners[t]||=[]).push(f),fire(t){for(const f of listeners[t]||[])f();}};
  class AC{constructor(){ctxRef=this;this.state=state;this.currentTime=0;this.baseLatency=0;}
    createGain(){return {gain:{value:1,setValueAtTime(){},linearRampToValueAtTime(){}},connect(){},disconnect(){}};}
    createBufferSource(){return {start(){this.started=true;},stop(){this.stopped=true;},connect(){},disconnect(){}};}
    decodeAudioData(d,ok,no){if(decode!=='ok')no(Error('bad'));else ok(fake(madeLoop()));}
    resume(){if(resume==='ok'){this.state='running';this.onstatechange?.();return Promise.resolve();}return new Promise(()=>{});}
    suspend(){this.state='suspended';return Promise.resolve();}}
  const win={AudioContext:AC,URL};const g={window:win,URL,AbortController,Math,Error,Promise,setTimeout,clearTimeout,
    navigator:apple?{maxTouchPoints:5,platform:'iPhone',userAgent:'iPhone'}:{maxTouchPoints:0,platform:'Linux x86_64',userAgent:'X11'},
    location:{href:'http://game.test/g/',origin:'http://game.test'},document:{addEventListener(){}},
    fetch:(u)=>{fetched.push(u);return Promise.resolve({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)});}};
  vm.createContext(g);vm.runInContext(fnText(player,'mwSeamLoop')+'\n'+fnText(player,'mwSeamVoice')+';this.voice=mwSeamVoice;',g);
  const v=g.voice(el);if(!v)return {v,el,fetched};
  el.paused=false;el.fire('playing');
  const tick=()=>new Promise(r=>setTimeout(r,80));await tick();
  return {v,el,fetched,ctx:ctxRef,tick};
}
{
  let r=await voiceRun();
  assert.equal(r.el.muted,true,'voice playing: element muted');assert.equal(r.v.status().engine,'webaudio-seam');
  r.ctx.state='interrupted';r.ctx.onstatechange();assert.equal(r.el.muted,false,'context interrupted: element audible again');
  r=await voiceRun();r.el.paused=true;r.el.fire('pause');assert.equal(r.el.muted,false,'paused: element unmuted');assert.equal(r.ctx.state,'suspended','paused: context suspended');
  r.el.paused=false;r.el.fire('playing');await r.tick();assert.equal(r.el.muted,true,'resumed: voice back');
  r=await voiceRun({duration:116});assert.equal(r.fetched.length,0,'a file over 60 s is not fetched again');assert.equal(r.el.muted,false);
  r=await voiceRun({duration:116,src:'blob:http://game.test/x'});assert.equal(r.fetched.length,1,'a blob is used whatever its length');assert.equal(r.el.muted,true);
  r=await voiceRun({src:'https://en.freepd.cn/api/music/x'});assert.equal(r.fetched.length,0,'no other host is fetched');assert.equal(r.el.muted,false);
  r=await voiceRun({state:'suspended',resume:'never'});assert.equal(r.el.muted,false,'suspended context: element audible');
  r=await voiceRun({decode:'fail'});assert.equal(r.el.muted,false,'decode error: element audible');
  r=await voiceRun({apple:true});assert.equal(r.v,null,'Apple touch devices keep the element');
}
// Elsewhere: per-track gains bring the five files (measured BS.1770, decoded) to one level within 0.5 LU.
{
  const src=fs.readFileSync(PLAYERS.elsewhere,'utf8'),gains=JSON.parse(src.match(/const trackGain=(\{[^}]*\});/)[1]);
  const lufs={'carefree.mp3':-25.47,'bossa-antigua.mp3':-25.98,'easy-lemon.mp3':-19.5,'life-of-riley.mp3':-22.2,'porch-swing-days-slower.mp3':-17.45};
  const tracks=[...new Set([...src.matchAll(/:"([a-z-]+\.mp3)"/g)].map(m=>m[1]))];
  assert.equal(tracks.length,5);const lv=tracks.map(t=>{assert.ok(gains[t],'gain for '+t);return lufs[t]+20*Math.log10(gains[t]);});
  assert.ok(Math.max(...lv)-Math.min(...lv)<.5,'Elsewhere worlds within 0.5 LU: '+lv.map(x=>x.toFixed(2)).join(' '));
}
// Flip Dash and Parcel Panic stream from a host that refuses this site: each falls back to a recording in its own folder.
for(const game of ['flip-dash','parcel-panic']){
  const src=fs.readFileSync(PLAYERS[game],'utf8'),url=src.match(/const localTrack=\{[^}]*url:'([^']+)'/)?.[1];
  assert.equal(url,'/'+game+'/_shared/audio/cat-happy-clappy.ogg',game+' local fallback');
  assert.ok(fs.statSync('src/vip-games'+url).size>100000,game+' fallback file is in the game folder');
  assert.match(src,/if\(useLocal\(\)\)return;/,game+' falls back on a stream error');
}
console.log('VIP music seams passed: mwSeamLoop in 8 players (song and made-loop shapes gapless, click-free, made loops keep length), seam voice mute/fallback cases, Elsewhere level-matched, Flip Dash and Parcel fallback wired.');
