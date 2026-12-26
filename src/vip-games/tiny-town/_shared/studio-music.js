/* Morrow Wish: four distinct bright CC0 game recordings.
 * Replaces overly bass-heavy, similar-sounding Lo-fi with lighter genres.
 * Source: FreePD (public-domain music). The VIP Tiny Town track is bundled under _shared/audio/.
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
 const pathParts=['tiny-town'];
 const vipIndex=pathParts.indexOf('content');
 const slug=vipIndex>=0?(pathParts[vipIndex+1]||''):(pathParts[0]||'');
 const catalog={
   'tiny-town': {
     title:'Happy Whistling Ukulele',zh:'开心的口哨与尤克里里',genre:'bright acoustic',
     // VIP: bundled mono 80 kbps copy of the same CC0 recording (1.2 MB), so the paid game never depends on the third-party host.
     // h= is the file's sha256 prefix: it keys the browser copy, so update it whenever the mp3 changes.
     url:'/tiny-town/_shared/audio/happy-whistling-ukulele-mono.mp3?h=3569b16887c59584',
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
 // VIP Tiny Town: one recording per scene (picked 12-26), self-hosted original MP3 files next to the town track.
 // volume brings each file's whole-track loudness (BS.1770) to the town track's level: .14*10^((-17.8-LUFS)/20).
 // by: km Kevin MacLeod (incompetech.com), sb Scott Buckley (scottbuckley.com.au), both CC BY 4.0.
 const ttScenes=slug!=='tiny-town'?null:{
  title:{title:'Journeys',zh:'旅程',by:'sb',url:'/tiny-town/_shared/audio/journeys.mp3?h=86c70eeb02654b46',volume:.060},
  town:track,
  travel:{title:'Wanderlust',zh:'远方',by:'sb',url:'/tiny-town/_shared/audio/wanderlust.mp3?h=1dda9c6a8ca852e1',volume:.092},
  evening:{title:'Evening',zh:'傍晚',by:'km',url:'/tiny-town/_shared/audio/evening.mp3?h=45e91c3a804bab0a',volume:.084},
  boss:{title:'Sunday Dub',zh:'周日 Dub',by:'km',url:'/tiny-town/_shared/audio/sunday-dub.mp3?h=641a354657b10af8',volume:.062},
  ending:{title:'The Long Way Home',zh:'回家的远路',by:'sb',url:'/tiny-town/_shared/audio/the-long-way-home.mp3?h=ff17b42958379dce',volume:.093},
  freedays:{title:'Castles in the Sky',zh:'空中城堡',by:'sb',url:'/tiny-town/_shared/audio/castles-in-the-sky.mp3?h=5a3e8e5cb7e848f3',volume:.095},
  classic:{title:'Happiness',zh:'幸福',by:'sb',url:'/tiny-town/_shared/audio/happiness.mp3?h=8383bbe1a6887c4f',volume:.094}
 };
 const credit=(t,z)=>t.by==='sb'?(z?'Scott Buckley（scottbuckley.com.au）· CC BY 4.0':'Scott Buckley (scottbuckley.com.au) · CC BY 4.0'):
  t.by==='km'?(z?'Kevin MacLeod（incompetech.com）· CC BY 4.0':'Kevin MacLeod (incompetech.com) · CC BY 4.0'):'FreePD CC0';
 // CC0 battle cue, quieter than the garden track so paw/element SFX stay clear.
 const combatTrack={title:'Jungle Mission',zh:'猫猫战斗',genre:'playful pursuit',
  url:'https://en.freepd.cn/api/music/436f6d6564792f4a756e676c65204d697373696f6e2e6d7033',volume:.042};
 let scene=ttScenes?(/\/tiny-town\/classic(\/|$)/.test(location.pathname)?'classic':'title'):'yard',duckTimer=null;
 const active=()=>ttScenes?ttScenes[scene]||track:slug==='cat-bond'&&scene==='battle'?combatTrack:track;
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
  button.title=ttScenes?(zh()?'配乐：《'+active().zh+'》（'+active().title+'）· '+credit(active(),true):'Music: “'+active().title+'” · '+credit(active(),false)):
   (zh()?'轻盈配乐：':'Light background music: ')+(zh()?active().zh:active().title)+' · FreePD CC0';
  button.setAttribute('aria-label',label());
  button.setAttribute('aria-pressed',String(enabled));
  button.classList.toggle('mw-music-off',!enabled);
 }
 function ensureAudio(){
  if(audio)return audio;
  // HTMLMediaElement handles browser sleep, uninterrupted playback and looping
  // natively; the old Web Audio scheduler could get stuck after suspension.
  audio=document.createElement('audio');
  audio.preload='none';audio.loop=true;audio.volume=active().volume;
  audio.setAttribute('playsinline','');
  audio.setAttribute('aria-hidden','true');
  // Tiny Town crossfades scenes over two elements; only the one now in `audio` drives the button state.
  const el=audio,mine=()=>el===audio;
  // VIP: the source is set by play() once resolveSource() has found the stored copy or fetched it.
  audio.addEventListener('playing',()=>{if(!mine())return;blocked=false;unavailable=false;sync();crossIn()});
  audio.addEventListener('pause',()=>{if(mine()&&fade?.el!==el&&enabled&&!document.hidden&&!audio.ended){blocked=!audio.error;sync()}});
  audio.addEventListener('error',()=>{
   if(!mine())return;
   // The incoming file failed (network, expired session) before the crossover: the playing track simply goes on.
   if(fade?.el===el&&!fade.timer){const f=fade;fade=null;el.pause();clearSrc(el);spare=el;audio=f.old;scene=f.from;sync();return}
   if(audio.src.startsWith('blob:')){
    // iOS can interrupt a stored copy with any error code, so the first error only reloads it (play() waits for a
    // visible tab). A repeated decode error drops the copy and fetches a fresh one, once per page; if that copy
    // fails too it is streamed. Other repeated errors wait for the player's next tap, so nothing loops.
    blobErrors++;blocked=true;sync();
    const decode=audio.error?.code===3||audio.error?.code===4;
    if(blobErrors===1){if(enabled&&gestureSeen)play();return}
    if(decode&&!refetched){
     refetched=true;
     (window.caches?caches.delete(CACHE).catch(()=>{}):Promise.resolve()).then(()=>{clearSrc(audio);if(enabled&&gestureSeen)play()});
     return;
    }
    if(decode){setSrc(audio,active().url);audio.dataset.ttScene=scene;if(enabled&&gestureSeen)play();}
    return;
   }
   // Optional local recorded-CC0 fallback for Cat Bond if the CDN is offline.
   if(slug==='cat-bond'&&!audio.dataset.catBondFallback){
     audio.dataset.catBondFallback='1';
     setSrc(audio,scene==='battle'?catalog['flip-dash'].url:catalog['tiny-town'].url);
     audio.load();if(enabled&&gestureSeen)play();
     return;
   }
   unavailable=true;blocked=false;sync();
  });
  voices.set(audio,voice=mwSeamVoice(audio));
  return audio;
 }
 // VIP: the Worker sends no-store, so the track is kept in Cache Storage after the first fetch.
 // Later visits play it from there; without storage the track is still fetched whole and played from memory.
 // Tiny Town keeps every scene's file in one cache; its name changes whenever the set of files changes.
 const CACHE='mwvip-tiny-town-music-'+(ttScenes?'s1226':new URL(track.url,location.href).searchParams.get('h'));
 let sourcing=null,blobErrors=0,refetched=false;
 const voices=new Map();
 function setSrc(player,src){
  const old=player.getAttribute('src');
  if(old&&old!==src&&old.startsWith('blob:'))URL.revokeObjectURL(old);
  player.src=src;
 }
 function clearSrc(player){
  const old=player.getAttribute('src');
  if(old?.startsWith('blob:'))URL.revokeObjectURL(old);
  player.removeAttribute('src');player.load();
  if(player===audio)sourcing=null; // a load in flight for the other (incoming) element is not this one's
 }
 function resolveSource(){
  const net=active().url;
  const open=window.caches&&window.isSecureContext?caches.open(CACHE).catch(()=>null):Promise.resolve(null);
  return open.then(async cache=>{
   let res=cache&&await cache.match(net).catch(()=>null);
   if(!res){
    res=await fetch(net,{credentials:'same-origin'});
    if(res.status!==200)return net; // Leave errors (e.g. an expired VIP session) to the audio element.
    if(cache)try{
     await cache.put(net,res.clone());
     for(const name of await caches.keys())if(name.startsWith('mwvip-tiny-town-music-')&&name!==CACHE)caches.delete(name);
    }catch{}
   }
   // A whole-file blob plays without Range requests, which the Pages asset server answers with 200, not 206.
   return URL.createObjectURL(await res.blob());
  }).catch(()=>net);
 }
 function start(player){
  if(window.__CAT_BOND_HOSTED_PAUSED__)return false; // a GamePix pause: a file that finished loading waits for resume
  try{
   const result=player.play();
   if(result&&typeof result.then==='function'){
    result.then(()=>{blocked=false;unavailable=false;sync()}).catch(e=>{
     if(fade&&fade.el===player&&e?.name==='NotAllowedError'){fallbackSwap();return}
     // A play cut short by a scene change (its element was retargeted or dropped) says nothing about the music.
     if(player!==audio||e?.name==='AbortError'&&fade?.el===player)return;
     if(enabled){blocked=['NotAllowedError','AbortError','NotSupportedError'].includes(e?.name);sync()}
    });
   }else{blocked=false;sync()}
  }catch{blocked=true;sync();return false}
  return true;
 }
 function play(){
  if(window.__CAT_BOND_HOSTED_PAUSED__||!enabled||document.hidden||unavailable)return false;
  // VIP: nothing is fetched until the player's first tap or key press starts the music.
  if(!gestureSeen)return false;
  const player=ensureAudio();
  if(!player.getAttribute('src')){
   if(!sourcing){const want=active();sourcing=resolveSource().then(src=>{
    // A scene change while this file was loading: drop it; the change already started the new scene's file.
    if(active()!==want||player!==audio||player.getAttribute('src')){if(src.startsWith('blob:'))URL.revokeObjectURL(src);return}
    setSrc(player,src);player.dataset.ttScene=scene;if(enabled&&!document.hidden)start(player)})}
   // A play() inside the tap unlocks the element on iOS for the play() that follows once the source is ready
   // (not for a crossfade's incoming element: that one starts only through start(), which honours a GamePix pause).
   if(fade?.el!==player)try{player.play()?.catch?.(()=>{})}catch{}
   return true;
  }
  // After an error paused can still be false, so reload first; only a tap, a visible tab or pageshow gets here.
  if(player.error){player.load();return start(player)}
  if(!player.paused){blocked=false;sync();return true}
  return start(player);
 }
 // Tiny Town scene change. While a track plays, the new scene's file loads in the second element (silent); once that
 // plays, the two cross over FADE ms with equal-power curves, then the old element stops and lets its file go.
 // A change while the new file is still loading retargets that load (going back to the playing scene cancels it);
 // a change during the audible crossover waits until it ends. Apple touch devices ignore element volume and want a
 // tap per element, so there (and whenever the second element cannot start) the one element keeps playing until the
 // new file is ready, then switches to it.
 const FADE=1600,apple=navigator.maxTouchPoints>1&&/Mac|iP(hone|ad|od)/.test(navigator.platform||navigator.userAgent);
 let spare=null,fade=null,queued=null;
 // Music is sounding: the current element plays, or (while the next scene's file loads) the outgoing one still does.
 const sounding=()=>!!audio&&!audio.paused||!!fade&&!fade.old.paused;
 // stopping: called by a pause, a hidden tab or pagehide; a waiting change then only sets the scene, and its file
 // loads when the music plays again.
 function endFade(stopping){
  if(!fade)return;
  clearInterval(fade.timer);const old=fade.old;fade=null;
  old.pause();clearSrc(old);spare=old;
  if(audio)audio.volume=active().volume;
  if(queued){
   const q=queued;queued=null;
   if(!stopping)ttSwitch(q);
   else{scene=q;if(audio){audio.pause();clearSrc(audio);audio.volume=active().volume}}
  }
 }
 function crossIn(){
  if(!fade||fade.el!==audio||fade.timer)return;
  const t0=performance.now(),from=fade.old.volume,to=active().volume,f=fade;
  f.timer=setInterval(()=>{
   const k=Math.min(1,(performance.now()-t0)/FADE),a=k*Math.PI/2;
   f.el.volume=to*Math.sin(a);f.old.volume=from*Math.cos(a);
   if(k>=1&&fade===f)endFade();
  },40);
 }
 // One element: the playing file goes on until the new scene's file is ready, then the element switches to it.
 function swapWhenReady(){
  const want=active(),player=audio;
  sourcing=resolveSource().then(src=>{
   if(active()!==want||player!==audio){if(src.startsWith('blob:'))URL.revokeObjectURL(src);return}
   setSrc(player,src);player.dataset.ttScene=scene;player.volume=want.volume;if(enabled&&!document.hidden)start(player);
  });
 }
 // The second element could not start: drop it and switch the playing one instead.
 function fallbackSwap(){
  const f=fade;if(!f)return;
  fade=null;clearInterval(f.timer);
  f.el.pause();clearSrc(f.el);spare=f.el;audio=f.old;
  swapWhenReady();
 }
 function ttSwitch(next){
  if(!ttScenes[next])return false;
  if(fade?.timer){queued=next===scene?null:next;return true}
  if(scene===next)return true;
  const was=scene;scene=next;queued=null;unavailable=false;blocked=false;
  if(fade){
   const f=fade,inc=f.el;
   inc.pause();clearSrc(inc);
   if(next===f.from){fade=null;spare=inc;audio=f.old;sync();return true}
   inc.volume=0;sync();if(enabled&&gestureSeen)play();
   return true;
  }
  const playingNow=audio&&!audio.paused&&!audio.error&&enabled&&gestureSeen&&!document.hidden;
  if(!playingNow){
   if(audio){audio.pause();clearSrc(audio);audio.volume=active().volume}
   sync();if(enabled&&gestureSeen)play();
   return true;
  }
  if(apple){
   sync();
   // Back to the scene whose file this element still plays (the switch had not happened yet): drop the pending one.
   if(audio.dataset.ttScene===next){sourcing=null;return true}
   swapWhenReady();return true;
  }
  const old=audio;audio=spare;spare=null;ensureAudio();
  clearSrc(audio);audio.volume=0;fade={old,el:audio,from:was,timer:0};
  sync();play();
  return true;
 }
 function switchScene(next){
  if(ttScenes)return ttSwitch(next);
  if(slug!=='cat-bond')return false;
  const desired=next==='battle'?'battle':'yard';
  if(scene===desired)return true;
  scene=desired;
  if(duckTimer){clearTimeout(duckTimer);duckTimer=null;}
  if(audio){
   audio.pause();audio.dataset.catBondFallback='';
   setSrc(audio,active().url);audio.volume=active().volume;audio.load();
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
  endFade(true);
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
  gestureSeen=true; // Only ever called from a player's tap on a music control.
  if(enabled&&(blocked||!sounding()||audio?.error))return play();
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
  if(evt.target?.closest?.('[data-mw-music], .mw-settings-music'))return; // Prevent pointerdown + click double-toggle.
  gestureSeen=true;
  if(enabled&&(!sounding()||audio?.error))play();
 }
 document.addEventListener('pointerdown',unlock,{capture:true,passive:true});
 document.addEventListener('keydown',unlock,true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){endFade(true);audio?.pause();sync()}else if(enabled)play()});
 window.addEventListener('pageshow',()=>{if(enabled)play()});
 window.addEventListener('pagehide',()=>{endFade(true);audio?.pause()});
 window.addEventListener('morrowwish-language-change',()=>setTimeout(sync,0));
 if(slug==='pocket-aquarium')document.addEventListener('click',e=>{if(e.target.closest?.('.languages'))setTimeout(sync,0)});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
 if(enabled)play(); // Attempt immediately; browsers may require first user gesture.
 window.MorrowwishMusic={start:play,stop:pause,toggle,sync,switchScene,duckFor,status:()=>({scene,volume:audio?.volume??active().volume,
  game:slug,enabled,playing:sounding(),blocked,unavailable,source:audio?.currentSrc||audio?.src||track.url,
  track:active().title,file:active().url,crossfading:!!fade,currentTime:audio?.currentTime||0,loop:audio?.loop===true,seam:voices.get(audio)?.status()||null
 })};
})();