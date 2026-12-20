/* Elsewhere soundscape: licensed recorded music + short original event-triggered SFX.
 * Music: Kevin MacLeod (incompetech.com), CC BY 4.0, self-hosted in music/, re-encoded to mono 96 kbps (credited per
 * track in the footer and the home-screen Music credits panel).
 * https://incompetech.com/music/royalty-free/ | https://creativecommons.org/licenses/by/4.0/
 * Never claim autoplay works when browsers require an interaction. */
(()=>{"use strict";
const KEY="elsewhere.music.enabled",FX_KEY="elsewhere.effects.enabled";
const ROOT="/elsewhere/music/";
const tracks={home:"carefree.mp3",amalfi:"bossa-antigua.mp3",paris:"easy-lemon.mp3",
 tokyo:"life-of-riley.mp3",iceland:"porch-swing-days-slower.mp3",
 maldives:"carefree.mp3",swiss:"bossa-antigua.mp3",moon:"porch-swing-days-slower.mp3",monday:"life-of-riley.mp3"};
const read=(key,defaultOn)=>{try{let v=localStorage.getItem(key);return v===null?defaultOn:v==="1"}catch{return defaultOn}};
let musicOn=read(KEY,true),fxOn=read(FX_KEY,true),world="home",blocked=false,unavailable=false,retried=false,retryTimer=0,ctx=null;
const audio=new Audio(),blobs=new Map(),pending={};
let gestured=false; // nothing is downloaded before the player's first tap or key
audio.loop=true;audio.volume=.12;
// The host answers Range requests with a full 200, which iOS media playback rejects, so each track is fetched
// whole (after a tap, only when music plays) and played from a blob URL.
function fetchTrack(file){
 if(blobs.has(file)||pending[file])return;
 const ctl=new AbortController();pending[file]=ctl;
 fetch(ROOT+file,{credentials:"same-origin",signal:ctl.signal}).then(r=>{if(!r.ok)throw Error(r.status);return r.blob()})
  .then(b=>{
   if(tracks[world]!==file)return; // the player moved on while it downloaded
   blobs.set(file,URL.createObjectURL(b));
   // Keep at most two tracks in memory; release the oldest that is not the current world's.
   for(const [f,u] of blobs)if(blobs.size>2&&f!==tracks[world]){URL.revokeObjectURL(u);blobs.delete(f)}
   if(tracks[world]===file&&musicOn)play();
  })
  .catch(()=>{if(tracks[world]===file)failed()}).finally(()=>{if(pending[file]===ctl)delete pending[file]});
}
function failed(){
 // One retry (a dropped connection); after that, report it until the track changes.
 if(!retried){retried=true;retryTimer=setTimeout(()=>{if(musicOn)play()},1500);return}
 unavailable=true;blocked=false;sync();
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
function play(){
 if(window.__MW_GAMEPIX_PAUSED__||!musicOn||document.hidden||unavailable)return;
 const src=blobs.get(tracks[world]);
 if(!src){
  if(!gestured){blocked=true;sync();return}
  fetchTrack(tracks[world]);
  // From a tap, a play() with no source yet records the play intent and the iOS user-gesture unlock;
  // the arrival handler then sets the source and calls play() again, handling its result.
  try{audio.play()?.catch?.(()=>{})}catch{}
  return;
 }
 const fresh=audio.src!==src;if(fresh)audio.src=src;
 if(!fresh&&!audio.paused){blocked=false;sync();return}
 try{const p=audio.play();
  if(p?.then)p.then(()=>{blocked=false;sync()}).catch(()=>{blocked=true;sync()});
 }catch{blocked=true;sync()}
}
function setWorld(id){
 const name=tracks[id]?id:"home";
 if(name!==world){
  const same=tracks[name]===tracks[world];world=name;
  // Worlds sharing a track keep playing instead of restarting and re-downloading it.
  if(!same){
   clearTimeout(retryTimer);unavailable=false;retried=false;audio.pause();audio.removeAttribute("src");audio.load();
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
 else{musicOn=false;clearTimeout(retryTimer);audio.pause();blocked=false}
 try{localStorage.setItem(KEY,musicOn?"1":"0")}catch{}sync();
}
function toggleFX(){
 fxOn=!fxOn;try{localStorage.setItem(FX_KEY,fxOn?"1":"0")}catch{}
 if(fxOn)fx("secret");sync();
}
audio.addEventListener("playing",()=>{blocked=false;unavailable=false;retried=false;sync()});
audio.addEventListener("error",()=>{
 if(!audio.getAttribute("src"))return;
 const file=tracks[world];if(blobs.has(file))URL.revokeObjectURL(blobs.get(file));blobs.delete(file);failed();
});
document.addEventListener("click",e=>{
 gestured=true;
 const el=e.target.closest?.("[data-dream-music],[data-dream-fx]");
 if(el?.matches("[data-dream-music]")){toggleMusic();return}
 if(el?.matches("[data-dream-fx]")){toggleFX();return}
 if(musicOn&&audio.paused&&!unavailable)play();
},true);
document.addEventListener("keydown",e=>{
 if(!["Tab","Shift","Control","Alt","Meta","Escape"].includes(e.key))gestured=true;
 if(!["Tab","Shift","Control","Alt","Meta","Escape"].includes(e.key)&&musicOn&&audio.paused&&!unavailable)play();
},true);
document.addEventListener("visibilitychange",()=>{if(document.hidden)audio.pause();else if(musicOn)play()});
window.addEventListener("pagehide",()=>audio.pause());
window.DreamAudio={controls,sync,setWorld,fx,toggleMusic,toggleFX,start:play,stop:()=>{audio.pause();ctx?.suspend()?.catch?.(()=>{})},status:()=>({world,musicOn,fxOn,blocked,unavailable,paused:audio.paused,track:tracks[world],ready:blobs.has(tracks[world]),src:audio.currentSrc||audio.src})};
if(musicOn)play();
})();