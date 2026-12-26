/* Elsewhere soundscape: licensed recorded music + short original event-triggered SFX.
 * Music: Kevin MacLeod (incompetech.com) and Scott Buckley (scottbuckley.com.au), CC BY 4.0, self-hosted in music/
 * (Carefree is a mono 96 kbps copy; the others are the original MP3 files), credited per track in the footer and the
 * home-screen Music credits panel. One recording per world, as picked on 12-26.
 * https://incompetech.com/music/royalty-free/ | https://www.scottbuckley.com.au/library/ | https://creativecommons.org/licenses/by/4.0/
 * Never claim autoplay works when browsers require an interaction. */
(()=>{"use strict";
const KEY="elsewhere.music.enabled",FX_KEY="elsewhere.effects.enabled";
const ROOT="/elsewhere/music/";
const tracks={home:"carefree.mp3",amalfi:"backbay-lounge.mp3",paris:"zazie.mp3",
 tokyo:"firefly.mp3",iceland:"borealis.mp3",
 maldives:"moonlight-beach.mp3",swiss:"spy-glass.mp3",moon:"space-jazz.mp3",monday:"the-show-must-be-go.mp3"};
// A world change crossfades: the old track keeps playing while the new one downloads and decodes, then the two
// cross over FADE seconds (equal-power curves, so the level does not dip or click).
const FADE=1.6;
// Level match: each file's whole-track loudness (BS.1770, measured 12-26: from -25.5 to -12.3 LUFS) is brought to
// -22.2 LUFS, so a world change never jumps 13 dB. Gain = 10^((-22.2 - LUFS)/20).
const LEVEL={"carefree.mp3":1.457,"backbay-lounge.mp3":0.887,"zazie.mp3":0.463,"firefly.mp3":0.471,"space-jazz.mp3":0.798,"moonlight-beach.mp3":0.438,"borealis.mp3":0.460,"the-show-must-be-go.mp3":0.319,"spy-glass.mp3":0.509};
// mw-seam v2: gapless, click-free loop points for a decoded recording (the file itself is untouched).
// A made loop or hard cut (under 100 ms of silence at its two ends) keeps its exact length; its two ends meet over
// 8 ms so the wrap has no step. A song ends where its decay drops under -45 dBFS, skips its lead silence, and its last
// second is blended into its head with an equal-power crossfade, in place in the decoded buffer.
// Play from .start once, then loop [.loopStart,.loopEnd).
function mwSeamLoop(buffer){
 if(buffer.mwSeam!==undefined)return buffer.mwSeam;
 const sr=buffer.sampleRate,n=buffer.length,ch=[];for(let c=0;c<buffer.numberOfChannels;c++)ch.push(buffer.getChannelData(c));
 let s=n,e=0;
 for(const a of ch){let i=0;while(i<n&&!(Math.abs(a[i])>=.001))i++;if(i===n)continue;let j=n;while(j>i&&!(Math.abs(a[j-1])>=.001))j--;if(i<s)s=i;if(j>e)e=j;}
 if(e-s<sr*4){buffer.mwSeam=null;return null;}
 if(s+n-e<sr*.1){
  const k=Math.min(Math.round(sr*.008),n>>2);
  for(const a of ch){const mid=(a[0]+a[n-1])/2,d0=mid-a[0],d1=mid-a[n-1];for(let i=0;i<k;i++){const w=.5+.5*Math.cos(Math.PI*i/(k-1));a[i]+=d0*w;a[n-1-i]+=d1*w;}}
  return buffer.mwSeam={start:0,loopStart:0,loopEnd:n/sr};
 }
 const w=Math.round(sr*.05);
 for(;e-w>s+sr*2;e-=w){let m=0;for(const a of ch)for(let k=e-w;k<e;k++){const v=Math.abs(a[k]);if(v>m)m=v;}if(m>=.0056)break;}
 const x=Math.min(sr,Math.floor((e-s)/4));
 for(const a of ch)for(let k=0;k<x;k++){const t=(k+.5)/x*Math.PI/2;a[e-x+k]=a[e-x+k]*Math.cos(t)+a[s+k]*Math.sin(t);}
 return buffer.mwSeam={start:s/sr,loopStart:(s+x)/sr,loopEnd:e/sr};
}
const read=(key,defaultOn)=>{try{let v=localStorage.getItem(key);return v===null?defaultOn:v==="1"}catch{return defaultOn}};
let musicOn=read(KEY,true),fxOn=read(FX_KEY,true),world="home",blocked=false,unavailable=false,retried=false,retryTimer=0,ctx=null;
// The host answers Range requests with a full 200, which iOS media elements reject, so each track is fetched whole
// (after a tap, only while music is on), decoded, and looped through Web Audio.
// Memory: up to two compressed files are kept (≤ 27 MB); one track decodes at a time, at 32 kHz (as Starbell decodes
// at 24 kHz), and only the current world's decoded track is kept, plus the outgoing one until its crossfade ends
// (the longest, Borealis, 392 s stereo, is about 100 MB of PCM at 32 kHz; 150 MB at 48 kHz).
const raw=new Map(),pending={};
let gestured=false,mctx=null,gain=null,source=null,voice=null,current=null,decoded=null,decoding=null,startedAt=0; // nothing loads before the first tap or key
function musicCtx(){
 if(!mctx){
  const AudioCtx=window.AudioContext||window.webkitAudioContext;if(!AudioCtx)return null;
  try{mctx=new AudioCtx()}catch{return null}
  gain=mctx.createGain();gain.gain.value=.12;gain.connect(mctx.destination);
 }
 return mctx;
}
const playing=()=>mctx?.state==="running"&&!!source;
function fetchTrack(file){
 if(raw.has(file)){decodeTrack(file);return}
 if(pending[file])return;
 const ctl=new AbortController();pending[file]=ctl;
 fetch(ROOT+file,{credentials:"same-origin",signal:ctl.signal}).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()})
  .then(data=>{
   raw.set(file,data);
   for(const f of raw.keys())if(raw.size>2&&f!==file)raw.delete(f);
   if(tracks[world]===file)decodeTrack(file); // otherwise the player moved on while it downloaded
  })
  .catch(e=>{if(e?.name!=="AbortError"&&tracks[world]===file)failed()})
  .finally(()=>{if(pending[file]===ctl)delete pending[file]});
}
function decodeTrack(file){
 // One decode at a time across all tracks (quick world hops never hold several decoded); when it ends, the
 // current world's track is decoded next if it is already downloaded.
 if(decoding||decoded?.file===file)return;
 const c=musicCtx();if(!c)return;
 decoding=file;
 // decodeAudioData detaches its input, so it gets a copy; old WebKit only has the callback form.
 const O=window.OfflineAudioContext||window.webkitOfflineAudioContext;let dec=c;try{if(O)dec=new O(2,1,32000)}catch{}
 new Promise((ok,no)=>{const p=dec.decodeAudioData(raw.get(file).slice(0),ok,no);p?.catch?.(()=>{})})
  .then(buf=>{if(tracks[world]!==file)return;mwSeamLoop(buf);decoded={file,buf};if(musicOn)play()})
  .catch(()=>{raw.delete(file);if(tracks[world]===file)failed()})
  .finally(()=>{decoding=null;const f=tracks[world];if(f!==file&&musicOn&&raw.has(f))decodeTrack(f)});
}
function failed(){
 // One retry (a dropped connection); after that, report it until the track changes.
 if(!retried){retried=true;retryTimer=setTimeout(()=>{if(musicOn)play()},1500);return}
 unavailable=true;blocked=false;fadeOut();sync();
}
const zh=()=>document.documentElement.lang.startsWith("zh");
function controls(){
 return '<div class="dream-sound" role="group" aria-label="Music and effects"><button type="button" class="dream-sound-button" data-dream-music aria-pressed="'+musicOn+'"></button><button type="button" class="dream-sound-button" data-dream-fx aria-pressed="'+fxOn+'"></button></div>';
}
function sync(){
 document.querySelectorAll("[data-dream-music]").forEach(b=>{
  const text=musicOn?(unavailable?(zh()?"音乐暂不可用":"Music unavailable"):(blocked?(zh()?"点击播放":"Tap to play"):(zh()?"音乐：开":"Music: On"))):(zh()?"音乐：关":"Music: Off");
  b.innerHTML='<span aria-hidden="true">'+(musicOn?"♫":"♪")+'</span><span class="sound-label">'+text+'</span>';
  b.title=text;b.setAttribute("aria-label",text);b.setAttribute("aria-pressed",String(musicOn));
  b.classList.toggle("muted",!musicOn);
 });
 document.querySelectorAll("[data-dream-fx]").forEach(b=>{
  const text=zh()?(fxOn?"音效：开":"音效：关"):(fxOn?"Effects: On":"Effects: Off");
  b.innerHTML='<span aria-hidden="true">'+(fxOn?"◖))":"◖")+'</span><span class="sound-label">'+text+'</span>';
  b.title=text;b.setAttribute("aria-label",text);b.setAttribute("aria-pressed",String(fxOn));
  b.classList.toggle("muted",!fxOn);
 });
}
// Equal-power fade curves (cos/sin), sampled for setValueCurveAtTime.
const curve=up=>{const n=64,a=new Float32Array(n);for(let i=0;i<n;i++){const t=i/(n-1)*Math.PI/2;a[i]=up?Math.sin(t):Math.cos(t)}return a};
// Fades the playing track out over FADE seconds and stops it; the next track (if any) fades in over the same span.
// Each track has two gains: voice.gain (level and fade-in) and voice.out (fade-out, never automated before), so the
// fade-out never overlaps a fade-in still running.
function fadeOut(){
 if(!source)return;
 const s=source,v=voice;source=null;voice=null;current=null;
 const t=mctx.currentTime;
 try{v.out.gain.setValueAtTime(1,t);v.out.gain.setValueCurveAtTime(curve(false),t+.005,FADE);s.stop(t+FADE+.06)}
 catch{try{v.out.gain.setTargetAtTime(0,t,.05);s.stop(t+.3)}catch{try{s.stop()}catch{}}}
 s.onended=()=>{s.disconnect();v.disconnect();v.out.disconnect()};
}
function play(){
 if(window.__MW_GAMEPIX_PAUSED__||!musicOn||document.hidden||unavailable)return;
 if(!gestured){blocked=true;sync();return}
 const c=musicCtx();if(!c){unavailable=true;sync();return}
 // Resuming inside the tap is what unlocks audio on iOS; the track can start later on the running context.
 // Always resume: a suspend() still in flight leaves the state reading "running".
 try{c.resume().then(()=>{blocked=false;sync()},()=>{blocked=true;sync()})}catch{blocked=true;sync()}
 const file=tracks[world],buf=decoded?.file===file?decoded.buf:null;
 if(!buf){fetchTrack(file);return}
 if(current!==file){
  const fresh=!source;fadeOut();
  const seam=buf.mwSeam,t=c.currentTime;
  source=c.createBufferSource();source.buffer=buf;source.loop=true;
  if(seam){source.loopStart=seam.loopStart;source.loopEnd=seam.loopEnd;}
  // The first track of a visit starts with a 30 ms ramp; a world change fades in under the outgoing track.
  voice=c.createGain();voice.out=c.createGain();
  const lvl=LEVEL[file]||1;
  if(fresh){voice.gain.setValueAtTime(0,t);voice.gain.linearRampToValueAtTime(lvl,t+.03)}else voice.gain.setValueCurveAtTime(curve(true).map(x=>x*lvl),t,FADE);
  source.connect(voice);voice.connect(voice.out);voice.out.connect(gain);source.start(t,seam?seam.start:0);current=file;startedAt=t;
  retried=false;
 }
 if(c.state==="running"){blocked=false;sync()}
}
function pause(){try{mctx?.suspend()?.catch?.(()=>{})}catch{}}
function setWorld(id){
 const name=tracks[id]?id:"home";
 if(name!==world){
  const same=tracks[name]===tracks[world];world=name;
  // Worlds sharing a track keep playing instead of restarting and re-downloading it.
  if(!same){
   // The outgoing track keeps playing until the new one is ready, then play() crossfades. Coming back to the world
   // whose track still plays (it never faded out) keeps it, without decoding it again.
   clearTimeout(retryTimer);unavailable=false;retried=false;
   decoded=current===tracks[name]&&source?{file:current,buf:source.buffer}:null;
   // Stop downloading tracks this world no longer needs.
   for(const f of Object.keys(pending))if(f!==tracks[name]){pending[f].abort();delete pending[f]}
  }
 }
 if(musicOn)play();sync();
}
function ensureFX(){
 if(window.__MW_GAMEPIX_PAUSED__||!fxOn)return null;
 try{
  if(!ctx){const AudioCtx=window.AudioContext||window.webkitAudioContext;if(!AudioCtx)return null;ctx=new AudioCtx()}
  if(ctx.state==="suspended")ctx.resume()?.catch(()=>{});
  return ctx;
 }catch{return null}
}
function tone(c,t,f,d,volume,type="sine"){
 const osc=c.createOscillator(),gain=c.createGain();
 osc.type=type;osc.frequency.setValueAtTime(f,t);
 gain.gain.setValueAtTime(.0001,t);
 gain.gain.exponentialRampToValueAtTime(Math.max(.00011,volume),t+.016);
 gain.gain.exponentialRampToValueAtTime(.0001,t+d);
 osc.connect(gain);gain.connect(c.destination);osc.start(t);osc.stop(t+d+.025);
}
function fx(kind="tap"){
 const c=ensureFX();if(!c)return;
 const t=c.currentTime+.018;
 try{
  if(kind==="twist"){
   // A rising shimmering reveal, not a constant synthetic soundtrack.
   [392,523,659,784,1046].forEach((f,i)=>tone(c,t+i*.066,f,.29,.019-i*.002,"triangle"));
  }else if(kind==="ending"){
   [523,659,784,1046].forEach((f,i)=>tone(c,t+i*.095,f,.42,.018,"sine"));
  }else if(kind==="secret"){
   [784,1046,1318].forEach((f,i)=>tone(c,t+i*.085,f,.26,.014,"sine"));
  }else if(kind==="tick"){
   // A short, high click for a decision clock's last seconds.
   tone(c,t,880,.045,.006,"sine");
  }else if(kind==="select"){
   tone(c,t,520,.065,.009,"sine");tone(c,t+.055,660,.10,.007,"sine");
  }else{
   tone(c,t,470,.075,.006,"sine");
  }
 }catch{}
}
function toggleMusic(){
 // The visible control is the settings dock's "Turn music off" button, so with music on a tap always mutes.
 if(!musicOn){musicOn=true;unavailable=false;blocked=false;retried=false;play()}
 else{
  musicOn=false;clearTimeout(retryTimer);pause();blocked=false;
  for(const f of Object.keys(pending)){pending[f].abort();delete pending[f]}
 }
 try{localStorage.setItem(KEY,musicOn?"1":"0")}catch{}sync();
}
function toggleFX(){
 fxOn=!fxOn;try{localStorage.setItem(FX_KEY,fxOn?"1":"0")}catch{}
 if(fxOn)fx("secret");sync();
}
const quietKeys=["Tab","Shift","Control","Alt","Meta","Escape"];
document.addEventListener("click",e=>{
 gestured=true;
 // The settings dock runs its own music toggle after this; starting music here would download a track it may mute.
 if(e.target.closest?.("#mw-game-settings"))return;
 const el=e.target.closest?.("[data-dream-music],[data-dream-fx]");
 // The in-game button (shown only if the dock fails to load) reads "Tap to play" while blocked: that tap plays.
 if(el?.matches("[data-dream-music]")){if(musicOn&&blocked)play();else toggleMusic();return}
 if(el?.matches("[data-dream-fx]")){toggleFX();return}
 if(musicOn&&!playing()&&!unavailable)play();
},true);
document.addEventListener("keydown",e=>{
 if(quietKeys.includes(e.key))return;
 gestured=true;
 if(musicOn&&!playing()&&!unavailable)play();
},true);
document.addEventListener("visibilitychange",()=>{if(document.hidden)pause();else if(musicOn)play()});
window.addEventListener("pagehide",pause);
// A track that finished loading during a GamePix pause starts when the game resumes.
window.addEventListener("mw-gamepix-resume",()=>{if(musicOn)play()});
window.DreamAudio={controls,sync,setWorld,fx,toggleMusic,toggleFX,start:play,stop:()=>{pause();ctx?.suspend()?.catch?.(()=>{})},status:()=>({world,musicOn,fxOn,blocked,unavailable,paused:!playing(),track:tracks[world],ready:decoded?.file===tracks[world],sampleRate:mctx?.sampleRate||0,engine:"webaudio",playingTrack:current,context:mctx?.state||"none",played:current&&mctx?Math.max(0,mctx.currentTime-startedAt):0})};
if(musicOn)play();
})();
