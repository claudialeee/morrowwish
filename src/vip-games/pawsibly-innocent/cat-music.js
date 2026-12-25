/* Pawsibly Innocent — recorded, CC0 piano loop. Separate from game SFX.
   Happy Clappy Loop, OwlishMedia (2018), CC0 1.0, OpenGameArt:
   https://opengameart.org/content/happy-clappy-loop
   Other games remain SFX-only. */
(()=>{'use strict';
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
 // mw-seam-voice v3: the <audio> element stays the player (autoplay rules, events, volume, ducking); while it plays,
 // this Web Audio voice plays the same file as a gapless loop (mwSeamLoop) and the element is muted.
 // It only takes a blob: URL or a same-origin file of at most 60 s (or, when the element cannot tell its length, of at
 // most 1.5 MB by Content-Length): the VIP host sends no-store, so fetching a longer file again would cost real data.
 // Any failure (no Web Audio, fetch or decode error, a context that is not running) leaves the element audible, as
 // before. Apple touch devices keep the element only (silent-switch rules).
 function mwSeamVoice(el){
  const AC=window.AudioContext||window.webkitAudioContext,U=window.URL;
  if(!el||!AC||!U||navigator.maxTouchPoints>1&&/Mac|iP(hone|ad|od)/.test(navigator.platform||navigator.userAgent))return null;
  let ctx=null,gain=null,url='',buf=null,src=null,fade=null,seam=null,failed='',ctl=null,t0=0,at=0,handover=0;
  const own=u=>{try{const p=new U(u,location.href);return p.protocol==='blob:'||p.origin===location.origin}catch{return false}};
  const audible=on=>{if(el.muted!==!on)el.muted=!on};
  // Stops the voice and unmutes the element; handBack also moves the element to where the listener stopped hearing it.
  function stop(handBack){
   clearTimeout(handover);
   if(src){
    const p=at+Math.max(0,ctx.currentTime-t0),len=seam.loopEnd-seam.loopStart,q=p<seam.loopEnd?p:seam.loopStart+(p-seam.loopEnd)%len;
    try{src.stop()}catch{}src.disconnect();fade.disconnect();src=null;
    if(handBack)try{el.currentTime=q}catch{}
   }
   audible(true);
  }
  function drop(){url='';buf=null;ctl?.abort();ctl=null;stop(false)}
  function load(u){
   drop();
   if(!u||failed===u||!own(u))return;
   const blob=u.startsWith('blob:'),d=el.duration;
   if(!blob&&d>60&&d<Infinity){failed=u;return}
   if(!blob&&!(d>0)&&el.readyState<1)return; // length not known yet: decide at the next media event
   url=u;const ab=ctl=new AbortController(),sized=blob||d>0&&d<=60;
   fetch(u,{credentials:'same-origin',signal:ab.signal}).then(r=>{
     const n=r.headers.get('Content-Length');if(!r.ok||!sized&&!(n&&+n<=1.5e6))throw Error('skip');return r.arrayBuffer()})
    .then(b=>new Promise((ok,no)=>{const p=ctx.decodeAudioData(b,ok,no);p?.catch?.(()=>{})}))
    .then(b=>{if(url!==u)return;if(!mwSeamLoop(b))throw Error('short');buf=b;sync()})
    .catch(()=>{if(url===u&&ctl===ab){ab.abort();ctl=null;failed=u;buf=null;stop(false)}});
  }
  function sync(){
   const u=el.currentSrc||el.getAttribute('src')||'',on=!el.paused&&!el.ended;
   if(on&&!ctx){try{ctx=new AC();gain=ctx.createGain();gain.connect(ctx.destination);ctx.onstatechange=sync}catch{ctx=null;return}}
   if(!ctx)return;
   if(u!==url){if(on)load(u);else drop()}
   gain.gain.value=el.volume;
   if(!on||!buf){stop(!on);if(!on&&ctx.state==='running')ctx.suspend().catch(()=>{});return}
   if(ctx.state!=='running'){stop(true);ctx.resume().then(()=>{},()=>{});return}
   if(src)return;
   seam=buf.mwSeam;const t=el.currentTime||0;at=t<seam.loopEnd?Math.max(seam.start,t):seam.loopStart;
   src=ctx.createBufferSource();src.buffer=buf;src.loop=true;src.loopStart=seam.loopStart;src.loopEnd=seam.loopEnd;
   // A 30 ms fade-in (starting mid-song at full level would click); the element is muted only once the voice is heard.
   t0=ctx.currentTime;fade=ctx.createGain();fade.gain.setValueAtTime(0,t0);fade.gain.linearRampToValueAtTime(1,t0+.03);
   src.connect(fade);fade.connect(gain);src.start(0,at);
   const mine=src;handover=setTimeout(()=>{if(src===mine)audible(false)},40+1000*(ctx.outputLatency||ctx.baseLatency||0));
  }
  for(const ev of ['playing','pause','ended','volumechange','emptied','loadstart','loadedmetadata','durationchange'])el.addEventListener(ev,sync);
  el.addEventListener('error',()=>{const u=url;drop();failed=u||failed});
  // A context created during autoplay starts suspended; the player's next tap or key resumes it.
  for(const ev of ['pointerdown','keydown'])document.addEventListener(ev,()=>{if(ctx&&ctx.state!=='running'&&!el.paused)ctx.resume().then(()=>{},()=>{})},true);
  sync();
  return {status:()=>({engine:src&&el.muted?'webaudio-seam':'element',seam:buf?.mwSeam||null,failed:!!failed})};
 }
const button=document.getElementById('music'),credit=document.getElementById('musicCredit'),permission=document.getElementById('musicPermission');
if(!button)return;
const KEY='morrowwish-cat-music-enabled';
let wanted=true,started=false,error='';
try{const saved=localStorage.getItem(KEY);if(saved==='0'||saved==='1')wanted=saved==='1'}catch{}
// The audio element is at the very start of <body>, so fetching begins before
// the game interface is parsed. This script never resets its buffered audio.
const audio=document.getElementById('catRecordedMusic');
if(!audio)return;
audio.volume=.16;
const voice=mwSeamVoice(audio);
let blocked=false;
if(wanted&&audio.networkState===0)audio.load();
const lang=()=>window.MorrowwishI18n?.get?.()==='zh'||document.documentElement.lang.startsWith('zh')?'zh':'en';
function sync(){
 const zh=lang()==='zh';
 button.textContent=wanted?(zh?'♫ 背景音乐：开':'♫ Background music: On'):(zh?'♫ 背景音乐：关':'♫ Background music: Off');
 button.setAttribute('aria-pressed',String(wanted));
 button.setAttribute('aria-label',button.textContent);
 if(permission){
  permission.textContent=lang()==='zh'?'♫ 点击开启背景音乐':'♫ Tap to play music';
  permission.setAttribute('aria-label',permission.textContent);
  permission.hidden=!wanted||!blocked;
 }
 if(credit){credit.querySelector('a').textContent=zh?'配乐：轻快钢琴曲（CC0 公共领域）':'Music: Happy Clappy Loop · OwlishMedia (CC0)'}
}
function start(){
 if(window.__PAWSIBLY_HOSTED_PAUSED__||!wanted||document.hidden)return false;
 // Calling play() directly from the trusted interaction preserves autoplay permission.
 // The file was already requested on page load, so the first click should play quickly.
 const result=audio.play();
 if(result&&typeof result.then==='function')result.then(()=>{
  started=true;blocked=false;error='';sync();
 }).catch(e=>{
  if(e?.name==='NotAllowedError'){
   // Audible autoplay requires permission in many browsers. Ask for one tap
   // instead of leaving the user wondering why the soundtrack is silent.
   blocked=true;sync();
  }else if(e?.name!=='AbortError'){
   error=e?.message||'Playback failed';
  }
 });
 else{started=true;blocked=false;sync()}
 return true;
}
function stop(){audio.pause()}
function toggle(){
 wanted=!wanted;try{localStorage.setItem(KEY,wanted?'1':'0')}catch{}
 if(wanted){audio.preload='auto';start()}else{blocked=false;stop()}
 sync();return wanted;
}
function status(){return{enabled:wanted,playing:!audio.paused&&!audio.ended,started,blocked,preload:audio.preload,source:'recorded-cc0',src:audio.currentSrc||audio.src,readyState:audio.readyState,duration:Number.isFinite(audio.duration)?audio.duration:0,volume:audio.volume,error,seam:voice?.status()||null}}
button.addEventListener('click',toggle);
permission?.addEventListener('click',()=>{start()});
function gesture(e){
 if(e.type==='keydown'&&['Tab','Escape','Shift','Alt','Control','Meta'].includes(e.key))return;
 if(e.target?.closest?.('#music,#sound,#musicPermission,#mw-language'))return;
 if(wanted&&audio.paused)start();
}
document.addEventListener('pointerdown',gesture,true);
document.addEventListener('keydown',gesture,true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else if(wanted&&started)start()});
window.addEventListener('pagehide',stop);
window.addEventListener('morrowwish-language-change',sync);
audio.addEventListener('error',()=>{error='Audio asset unavailable';stop()});
window.MorrowwishCatMusic={start,stop,toggle,status,sync};
sync();
// On browsers that explicitly permit autoplay (e.g. returning players), start at once;
// otherwise the fully buffered recording starts on their first interaction.
if(wanted)start();
})();