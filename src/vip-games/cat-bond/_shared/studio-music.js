/* Morrow Wish: four distinct bright CC0 game recordings.
 * Replaces overly bass-heavy, similar-sounding Lo-fi with lighter genres.
 * Source: FreePD (public-domain music), available via its FreePD mirror.
 * https://en.freepd.cn/music — CC0 / commercial use permitted.
 * Existing game sound effects are separate; no synthesised one-note music. */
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
 let voice=null;
 const pathParts=['cat-bond'];
 const vipIndex=pathParts.indexOf('content');
 const slug=vipIndex>=0?(pathParts[vipIndex+1]||''):(pathParts[0]||'');
 const catalog={
   'tiny-town': {
     title:'Happy Whistling Ukulele',zh:'开心的口哨与尤克里里',genre:'bright acoustic',
     url:'https://en.freepd.cn/api/music/5570626561742f48617070792057686973746c696e6720556b756c656c652e6d7033',
     volume:.14
   },
   'flip-dash': {
     title:'Inventing Flight',zh:'轻快飞行',genre:'uplifting adventure',
     url:'https://en.freepd.cn/api/music/5570626561742f496e76656e74696e6720466c696768742e6d7033',
     volume:.13
   },
   'parcel-panic': {
     title:'Funshine',zh:'阳光好心情',genre:'light upbeat',
     url:'https://en.freepd.cn/api/music/5570626561742f46756e7368696e652e6d7033',
     volume:.09
   },
   'cat-bond': {
     title:'My Giant Bunny Friend',zh:'小动物的欢乐庭院',genre:'gentle playful acoustic',
     // Recorded CC0 track (Comedy collection); distinct from the other games.
     url:'https://en.freepd.cn/api/music/436f6d6564792f4d79204769616e742042756e6e7920467269656e642e6d7033',
     volume:.10
   },
   'pocket-aquarium': {
     title:'Connecting Rainbows',zh:'彩虹相连',genre:'gentle world music',
     url:'https://en.freepd.cn/api/music/576f726c642f436f6e6e656374696e67205261696e626f77732e6d7033',
     volume:.11
   }
 };
 const track=catalog[slug];if(!track)return;
 // CC0 battle cue, quieter than the garden track so paw/element SFX stay clear.
 const combatTrack={title:'Jungle Mission',zh:'猫猫战斗',genre:'playful pursuit',
  url:'https://en.freepd.cn/api/music/436f6d6564792f4a756e676c65204d697373696f6e2e6d7033',volume:.042};
 let scene='yard',duckTimer=null;
 // Bundled CC0 recording used when the streamed track errors or stalls; kept for the rest of the session.
 const localTrack={title:'Happy Clappy Loop',zh:'欢乐拍手',credit:'OwlishMedia · OpenGameArt CC0',url:'/cat-bond/_shared/audio/cat-happy-clappy.ogg'};
 let cdnFailed=false,stallTimer=null,everPlayed=false; // everPlayed: the current source has started at least once
 const active=()=>slug==='cat-bond'&&scene==='battle'?combatTrack:track;
 const srcFor=()=>slug==='cat-bond'&&cdnFailed?localTrack.url:active().url;
 const KEY='morrowwish-music-enabled';
 let enabled=true;try{enabled=localStorage.getItem(KEY)!=='0'}catch{}
 let audio=null,button=null,gestureSeen=false,blocked=false,unavailable=false;
 const zh=()=>slug==='pocket-aquarium'?
  (document.querySelector('.languages button.active')?.id==='zh'):
  (window.MorrowwishI18n?.get?.()==='zh'||document.documentElement.lang.startsWith('zh'));
 const label=()=>{
  if(!enabled)return zh()?'♫ 音乐：关':'♫ Music: Off';
  if(unavailable)return zh()?'♫ 音乐暂不可用':'♫ Music unavailable';
  if(blocked)return zh()?'♫ 点击播放音乐':'♫ Tap to play music';
  return zh()?'♫ 音乐：开':'♫ Music: On';
 };
 function sync(){
  if(!button)return;
  button.textContent=label();
  const now=slug==='cat-bond'&&cdnFailed?localTrack:active();
  button.title=(zh()?'轻盈配乐：':'Light background music: ')+(zh()?now.zh:now.title)+' · '+(now.credit||'FreePD CC0');
  button.setAttribute('aria-label',label());
  button.setAttribute('aria-pressed',String(enabled));
  button.classList.toggle('mw-music-off',!enabled);
 }
 function ensureAudio(){
  if(audio)return audio;
  // HTMLMediaElement handles browser sleep, uninterrupted playback and looping
  // natively; the old Web Audio scheduler could get stuck after suspension.
  audio=document.createElement('audio');
  audio.preload='auto';audio.loop=true;audio.volume=active().volume;
  audio.setAttribute('playsinline','');
  audio.setAttribute('aria-hidden','true');
  audio.src=srcFor();
  audio.addEventListener('playing',()=>{everPlayed=true;clearTimeout(stallTimer);stallTimer=null;blocked=false;unavailable=false;sync()});
  // A stream that started and then hangs (waiting/stalled for 8 s) also falls back; a short rebuffer does not.
  const armStall=()=>{if(slug!=='cat-bond'||cdnFailed||stallTimer||!enabled)return;
   stallTimer=setTimeout(()=>{stallTimer=null;if(enabled&&!document.hidden&&!audio.paused&&audio.readyState<3)useLocalTrack();},8000);};
  audio.addEventListener('waiting',armStall);audio.addEventListener('stalled',armStall);
  audio.addEventListener('pause',()=>{if(enabled&&!document.hidden&&!audio.ended){blocked=!audio.error;sync()}});
  audio.addEventListener('error',()=>{
   if(useLocalTrack())return;
   unavailable=true;blocked=false;sync();
  });
  voice=mwSeamVoice(audio);
  return audio;
 }
 function useLocalTrack(){
  if(slug!=='cat-bond'||cdnFailed||!audio)return false;
  cdnFailed=true;clearTimeout(stallTimer);stallTimer=null;
  audio.src=localTrack.url;audio.load();sync();
  // Autoplay may already be allowed; if it is refused, the next gesture plays the paused bundled track.
  if(enabled)play();
  return true;
 }
 function play(){
  if(window.__CAT_BOND_HOSTED_PAUSED__||!enabled||document.hidden||unavailable)return false;
  const player=ensureAudio();
  if(!player.paused){blocked=false;sync();return true}
  // A host that hangs instead of failing never fires 'error'. Each play attempt (including the
  // first tap after a blocked autoplay) gets 8 s to start before the bundled track takes over.
  if(slug==='cat-bond'&&!cdnFailed){
   clearTimeout(stallTimer);
   stallTimer=setTimeout(()=>{
    stallTimer=null;
    if(enabled&&!document.hidden&&player.readyState<3)useLocalTrack();
   },8000);
  }
  try{
   const result=player.play();
   if(result&&typeof result.then==='function'){
    result.then(()=>{blocked=false;unavailable=false;sync()}).catch(e=>{
     if(e?.name==='NotAllowedError'){clearTimeout(stallTimer);stallTimer=null;} // refused, not stalled
     if(enabled){blocked=e?.name==='NotAllowedError'||e?.name==='AbortError';sync()}
    });
   }else{blocked=false;sync()}
  }catch{blocked=true;sync();return false}
  return true;
 }
 function switchScene(next){
  if(slug!=='cat-bond')return false;
  const desired=next==='battle'?'battle':'yard';
  if(scene===desired)return true;
  scene=desired;
  if(duckTimer){clearTimeout(duckTimer);duckTimer=null;}
  // The bundled fallback serves both scenes: keep it playing and only change the volume.
  if(audio&&cdnFailed){audio.volume=active().volume;sync();if(enabled&&gestureSeen&&audio.paused)play();return true;}
  if(audio){
   audio.pause();clearTimeout(stallTimer);stallTimer=null;
   audio.src=srcFor();everPlayed=false;audio.volume=active().volume;audio.load();
  }
  unavailable=false;blocked=false;sync();
  if(enabled&&gestureSeen)play();
  return true;
 }
 function duckFor(ms=2200){
  if(slug!=='cat-bond'||scene!=='battle'||!audio)return;
  if(duckTimer)clearTimeout(duckTimer);
  audio.volume=Math.min(active().volume,.016);
  duckTimer=setTimeout(()=>{duckTimer=null;if(audio)audio.volume=active().volume;},
    Math.max(300,Math.min(4500,ms)));
 }
 function pause(){
  if(audio&&!audio.paused)audio.pause();
  blocked=false;sync();
 }
 function setEnabled(on){
  enabled=!!on;
  try{localStorage.setItem(KEY,enabled?'1':'0')}catch{}
  if(enabled){unavailable=false;play()}else pause();
  sync();return enabled;
 }
 function toggle(){
  if(enabled&&(blocked||audio?.paused||!audio))return play();
  return setEnabled(!enabled);
 }
 function mount(){
  if(button)return;
  button=document.createElement('button');button.type='button';
  button.className='mw-music-toggle';button.dataset.mwMusic='true';
  button.addEventListener('click',evt=>{evt.stopPropagation();gestureSeen=true;toggle()});
  const css=document.createElement('style');
  css.textContent='.mw-music-toggle{font:750 12px/1.3 system-ui,sans-serif;background:#f7e9f2;color:#6c5077;border:1px solid #dec6db;border-radius:999px;padding:8px 12px;min-height:35px;cursor:pointer;white-space:nowrap;box-shadow:0 2px 8px #8a708619}.mw-music-toggle:hover{background:#f0dfed}.mw-music-toggle:focus-visible{outline:3px solid #bca1e0;outline-offset:2px}.mw-music-toggle.mw-music-off{background:#f6f4f2;color:#8b8187;border-color:#e6dedf}@media(max-width:620px){.mw-music-toggle{font-size:10px;padding:7px 9px}}';
  document.head.appendChild(css);
  const holder=slug==='cat-bond'?document.querySelector('#stage'):
    slug==='tiny-town'?document.querySelector('.top-actions'):
    slug==='pocket-aquarium'?document.querySelector('header'):document.querySelector('.scoreboard');
  if(holder)holder.appendChild(button);
  else{button.classList.add('mw-music-fixed');css.textContent+='.mw-music-fixed{position:fixed;bottom:100px;right:12px;z-index:9999}';document.body.appendChild(button)}
  sync();
 }
 function unlock(evt){
  if(evt.type==='keydown'&&['Tab','Escape','Shift','Alt','Control','Meta'].includes(evt.key))return;
  if(evt.target?.closest?.('[data-mw-music]'))return; // Prevent pointerdown + click double-toggle.
  gestureSeen=true;
  if(enabled&&(!audio||audio.paused))play();
  // A stream that never started and has no stall timer left falls back on the next gesture; a brief rebuffer of a
  // stream that already played does not.
  else if(enabled&&slug==='cat-bond'&&!cdnFailed&&!stallTimer&&!everPlayed&&audio.readyState<3)useLocalTrack();
 }
 document.addEventListener('pointerdown',unlock,{capture:true,passive:true});
 document.addEventListener('keydown',unlock,true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){audio?.pause();sync()}else if(enabled)play()});
 window.addEventListener('pageshow',()=>{if(enabled)play()});
 window.addEventListener('pagehide',()=>{audio?.pause()});
 window.addEventListener('morrowwish-language-change',()=>setTimeout(sync,0));
 if(slug==='pocket-aquarium')document.addEventListener('click',e=>{if(e.target.closest?.('.languages'))setTimeout(sync,0)});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
 if(enabled)play(); // Attempt immediately; browsers may require first user gesture.
 window.MorrowwishMusic={start:play,stop:pause,toggle,sync,switchScene,duckFor,status:()=>({scene,volume:audio?.volume??active().volume,
  game:slug,enabled,playing:!!audio&&!audio.paused,blocked,unavailable,source:audio?.currentSrc||audio?.src||track.url,
  track:active().title,currentTime:audio?.currentTime||0,loop:audio?.loop===true,seam:voice?.status()||null
 })};
})();