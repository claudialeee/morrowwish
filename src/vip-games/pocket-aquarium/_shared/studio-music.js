/* Pocket Aquarium (VIP): scene music. Journey map "Enchanted Journey" and currents "Aquarium" (Kevin MacLeod), tank days
 * keep "Connecting Rainbows" (FreePD, CC0), Mina's showcase story "Cicadas" and the festival "Luminance" (Scott Buckley).
 * Files are in /pocket-aquarium/music/ as the original MP3 bytes; CC BY 4.0 lines are in game.js's footer credit.
 * Below: the older shared player text (Morrow Wish: four distinct bright CC0 game recordings).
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
 // mw-scene-decks v1: scene music on two <audio> elements (the player's own element and a quiet clone of it).
 // A scene change crossfades the playing deck out and the next scene's deck in (equal power, 1.2 s): no gap, no click.
 // A scene coming back resumes where it was left. A recording over 60 s (the seam voice above declines those on the
 // no-store VIP host) loops by the points mwSeamLoop gives its decoded buffer, measured once and written in the track
 // table ({start,loopStart,loopEnd}): at loopEnd-(loopStart-start) the idle deck starts the head at .start and the two
 // crossfade over that span, so the wrap has neither the tail silence nor a click, and the overlap is about a second, so
 // the second deck streams the file again from its head only for the next lap (the host sends no-store, so each scene visit
 // and each lap is one download, as plain streaming would be). A made loop (start=loopStart) keeps the element's own loop.
 // Each deck keeps loop=true, so a late timer still wraps instead of going silent. While the player is off, a deck gets
 // its src with preload=none, so music that is switched off downloads nothing.
 // Where an element's volume is fixed (iOS), fades cannot be heard: scene changes cut and the element loop wraps.
 // A deck that may not play yet (no tap so far) leaves the other one playing.
 function mwSceneDecks(a){
  const b=document.createElement('audio');b.preload='none';for(const k of ['playsinline','aria-hidden','hidden'])if(a.hasAttribute?.(k))b.setAttribute(k,a.getAttribute(k));
  if(a.parentNode)a.parentNode.insertBefore(b,a.nextSibling);
  const decks=[a,b],at={},fixed=(()=>{try{const t=document.createElement('audio'),v=t.volume;t.volume=v>.5?.25:.75;return t.volume===v}catch{return true}})();
  let cur=0,track=null,on=false,level=1,duck=1,fades=[],tick=0,timer=0,laps=0;
  const deck=()=>decks[cur],idle=()=>decks[1-cur],ab=u=>{try{return new URL(u||'',location.href).href}catch{return ''}};
  const same=(el,u)=>!!u&&ab(el.getAttribute('src'))===ab(u);
  function apply(el){const v=Math.max(0,Math.min(1,level*duck*(el.mwV||0)*(el.mwG||0)));if(!fixed&&el.volume!==v)el.volume=v}
  function seek(el,t){el.mwAt=null;if(el.readyState>=1){try{el.currentTime=t}catch{}}else el.mwAt=t}
  for(const el of decks){
   el.loop=true;
   el.addEventListener('loadedmetadata',()=>{if(el.mwAt!=null){const t=el.mwAt;el.mwAt=null;try{el.currentTime=t}catch{}}});
   el.addEventListener('playing',()=>{if(el===deck())arm()});
   el.addEventListener('seeked',()=>{if(el===deck())arm()});
  }
  function load(el,t){
   if(!same(el,t.url)){el.preload=on?'auto':'none';el.src=t.url}
   const p=at[ab(t.url)];seek(el,p>t.start&&p<t.loopEnd-2?p:t.start);el.mwV=t.volume;el.mwT=t;
  }
  // Equal-power fade of one deck's gain from where it is now to 1 (in) or 0 (out); `then` runs when it gets there.
  function fade(el,dir,secs,then){
   fades=fades.filter(f=>f.el!==el);
   const a0=Math.asin(Math.max(0,Math.min(1,el.mwG||0))),a1=dir>0?Math.PI/2:0;
   fades.push({el,a0,a1,t0:performance.now(),ms:Math.max(1,secs*1000*Math.abs(a1-a0)/(Math.PI/2)),then});
   if(!tick)tick=setInterval(step,20);step();
  }
  function step(){
   const now=performance.now();
   for(const f of fades.slice()){const p=Math.min(1,(now-f.t0)/f.ms);f.el.mwG=Math.sin(f.a0+(f.a1-f.a0)*p);apply(f.el);
    if(p>=1){fades.splice(fades.indexOf(f),1);f.then?.()}}
   if(!fades.length){clearInterval(tick);tick=0}
  }
  function park(el){if(el===deck())return;const s=el.getAttribute('src');if(s)at[ab(s)]=el.currentTime;el.pause()}
  // Hands over to the idle deck (already loaded): crossfade over `secs`; if it may not play, the old deck stays.
  function swap(secs,prev){
   const old=deck(),nu=idle(),asked=nu.mwT;cur=1-cur;laps++;
   if(fixed){old.pause();nu.mwG=1;apply(nu)}else{nu.mwG=0;apply(nu)}
   const p=nu.play();
   // Refused (no tap yet) or failed: back to the old deck and its track, so the next set() or tap tries again.
   // A newer scene asked for meanwhile is asked for again from the old deck; the refused track is not retried here.
   p?.catch?.(e=>{if(deck()!==nu||nu.mwT!==asked&&!nu.paused||e?.name==='AbortError')return;cur=1-cur;const want=track;track=old.mwT||prev;fades=fades.filter(f=>f.el!==nu);nu.pause();nu.mwG=0;apply(nu);
    if(!on)return;if(fixed){old.mwG=1;apply(old)}else fade(old,1,.3);if(old.paused)old.play()?.catch?.(()=>{});arm();
    if(want&&want!==track&&want!==nu.mwT)set(want)});
   if(!fixed){fade(nu,1,secs);fade(old,-1,secs,()=>park(old))}
  }
  function arm(){
   clearTimeout(timer);timer=0;
   if(fixed||!on||!track||!(track.loopEnd>track.start)||track.loopStart-track.start<.05)return;
   const el=deck();if(el.paused||!same(el,track.url))return;
   const x=track.loopStart-track.start,left=(track.loopEnd-x-el.currentTime)/(el.playbackRate||1);
   if(left>8){timer=setTimeout(arm,Math.min(left-6,30)*1000);return}
   const o=idle();if(fades.some(f=>f.el===o)){timer=setTimeout(arm,250);return}
   if(o.mwPrep!==laps||o.mwT!==track){o.pause();o.preload='auto';if(!same(o,track.url))o.src=track.url;seek(o,track.start);o.mwV=track.volume;o.mwT=track;o.mwG=0;apply(o);o.mwPrep=laps}
   if(left>.3){timer=setTimeout(arm,(left-.25)*1000);return}
   timer=setTimeout(()=>{timer=0;if(!on||deck()!==el||el.paused||!same(o,track.url))return;o.mwLap=(el.mwLap||0)+1;swap(x,track)},Math.max(0,left*1000));
  }
  // Plays this track for the scene. Returns false when it is already the scene's track.
  function set(t){
   if(track&&track.url===t.url)return false;
   const old=deck(),prev=track;if(track&&same(old,track.url))at[ab(track.url)]=old.currentTime;
   track=t;
   if(!on||old.paused){if(!same(old,t.url))load(old,t);old.mwV=t.volume;old.mwG=1;apply(old);if(on)old.play()?.catch?.(()=>{});arm();return true}
   // Back to the track the playing deck still holds (a pending change was undone): it fades back up.
   if(same(old,t.url)){fade(old,1,.3);arm();return true}
   const o=idle();
   if(fades.some(f=>f.el===o)){
    // The idle deck is still fading out (a quick second change, or a loop wrap): reverse onto it if it holds this track,
    // else take it to silence in 150 ms before reusing it, never a cut while it is heard.
    if(same(o,t.url)){cur=1-cur;laps++;fade(o,1,1.2);fade(old,-1,1.2,()=>park(old));arm();return true}
    fade(o,-1,.15,()=>{o.pause();if(track===t&&deck()===old&&!old.paused){load(o,t);swap(1.2,prev);arm()}});return true;
   }
   o.pause();load(o,t);swap(1.2,prev);arm();return true;
  }
  // A change still pending when the player stopped is finished here: the deck always gets the scene's track.
  function play(){on=true;const el=deck();for(const e of decks)e.preload='auto';if(track&&el.paused&&!same(el,track.url)){load(el,track);el.mwPrep=null}if(!fades.some(f=>f.el===el)){el.mwG=1;apply(el)}const p=el.play();arm();return p}
  function pause(){on=false;clearTimeout(timer);timer=0;fades=[];for(const el of decks){if(el===deck()){el.mwG=1;apply(el)}else{el.mwG=0;apply(el)}el.pause()}}
  function setLevel(v){level=v;for(const el of decks)apply(el)}
  function setDuck(v){duck=v;for(const el of decks)apply(el)}
  return {set,play,pause,setLevel,setDuck,deck,decks,fixed,status:()=>{const el=deck();return {src:el.currentSrc||el.getAttribute('src')||'',currentTime:el.currentTime||0,
   playing:!el.paused&&!el.ended,volume:el.volume,fading:fades.length>0,lap:el.mwLap||0,fixed}}};
 }
 let voice=null,decks=null;
 const pathParts=['pocket-aquarium'];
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
     url:'/pocket-aquarium/music/connecting-rainbows.mp3',
     volume:.11
   }
 };
 const track=catalog[slug];if(!track)return;
 // Pocket Aquarium scenes (game.js calls switchScene). volume: the loudness (BS.1770) of Connecting Rainbows at .11 over
 // this file's, so no scene is louder than the tank was; start/loopStart/loopEnd: mwSeamLoop's points for the decoded file.
 const M='/pocket-aquarium/music/';
 const aquaScenes={
  menu:{title:'Enchanted Journey',zh:'魔法旅程',by:'Kevin MacLeod',url:M+'enchanted-journey.mp3',volume:.06,start:.239,loopStart:1.239,loopEnd:265.722},
  tank:{title:'Connecting Rainbows',zh:'彩虹相连',by:'FreePD CC0',url:M+'connecting-rainbows.mp3',volume:.11,start:.15,loopStart:1.15,loopEnd:112.295},
  currents:{title:'Aquarium',zh:'水族馆',by:'Kevin MacLeod',url:M+'aquarium.mp3',volume:.064,start:.426,loopStart:1.426,loopEnd:139.775},
  story:{title:'Cicadas',zh:'蝉鸣',by:'Scott Buckley',url:M+'cicadas.mp3',volume:.05,start:.398,loopStart:1.398,loopEnd:386.998},
  festival:{title:'Luminance',zh:'微光',by:'Scott Buckley',url:M+'luminance.mp3',volume:.039,start:.557,loopStart:1.557,loopEnd:287.636}
 };
 let aquaScene='menu';
 // CC0 battle cue, quieter than the garden track so paw/element SFX stay clear.
 const combatTrack={title:'Jungle Mission',zh:'猫猫战斗',genre:'playful pursuit',
  url:'https://en.freepd.cn/api/music/436f6d6564792f4a756e676c65204d697373696f6e2e6d7033',volume:.042};
 let scene='yard',duckTimer=null;
 const active=()=>slug==='pocket-aquarium'?aquaScenes[aquaScene]:slug==='cat-bond'&&scene==='battle'?combatTrack:track;
 const deck=()=>decks?decks.deck():audio;
 const KEY='morrowwish-music-enabled';
 let enabled=true;try{enabled=localStorage.getItem(KEY)!=='0'}catch{}
 let audio=null,button=null,gestureSeen=false,blocked=false,unavailable=false;
 const zh=()=>(window.MorrowwishI18n?.get?.()==='zh'||document.documentElement.lang.startsWith('zh'));
 const label=()=>{
  if(!enabled)return zh()?'♫ 音乐：关':'♫ Music: Off';
  if(unavailable)return zh()?'♫ 音乐暂不可用':'♫ Music unavailable';
  if(blocked)return zh()?'♫ 点击播放音乐':'♫ Tap to play music';
  return zh()?'♫ 音乐：开':'♫ Music: On';
 };
 function sync(){
  if(!button)return;
  button.textContent=label();
  button.title=(zh()?'轻盈配乐：':'Light background music: ')+(zh()?active().zh:active().title)+' · '+(active().by||'FreePD CC0');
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
  audio.src=slug==='pocket-aquarium'?active().url:track.url;
  if(slug==='cat-bond'&&scene==='battle')audio.src=active().url;
  voice=mwSeamVoice(audio);
  if(slug==='pocket-aquarium'){decks=mwSceneDecks(audio);decks.set(active())}
  // A deck that fades out after a scene change pauses on purpose: only the playing deck reports blocked or unavailable.
  for(const el of decks?decks.decks:[audio]){
   el.addEventListener('playing',()=>{if(el!==deck())return;blocked=false;unavailable=false;sync()});
   el.addEventListener('pause',()=>{if(el!==deck())return;if(enabled&&!document.hidden&&!el.ended&&!halted){blocked=!el.error;sync()}});
   // An error comes before the refused play() that sends the player back to the old deck: decide after it.
   if(el!==audio)el.addEventListener('error',()=>setTimeout(()=>{if(el===deck()&&el.error){unavailable=true;blocked=false;sync()}},0));
  }
  audio.addEventListener('error',()=>{if(decks){setTimeout(()=>{if(audio===deck()&&audio.error){unavailable=true;blocked=false;sync()}},0);return}
   // Optional local recorded-CC0 fallback for Cat Bond if the CDN is offline.
   if(slug==='cat-bond'&&!audio.dataset.catBondFallback){
     audio.dataset.catBondFallback='1';
     audio.src=scene==='battle'?catalog['flip-dash'].url:catalog['tiny-town'].url;
     audio.load();if(enabled&&gestureSeen)play();
     return;
   }
   unavailable=true;blocked=false;sync();
  });
  return audio;
 }
 let halted=false;
 function play(){
  if(window.__CAT_BOND_HOSTED_PAUSED__||!enabled||document.hidden||unavailable)return false;
  ensureAudio();const player=deck();halted=false;
  if(!player.paused){blocked=false;sync();return true}
  try{
   const result=decks?decks.play():player.play();
   if(result&&typeof result.then==='function'){
    result.then(()=>{blocked=false;unavailable=false;sync()}).catch(e=>{
     if(enabled){blocked=e?.name==='NotAllowedError'||e?.name==='AbortError';sync()}
    });
   }else{blocked=false;sync()}
  }catch{blocked=true;sync();return false}
  return true;
 }
 function switchScene(next){
  if(slug==='pocket-aquarium'){
   if(!aquaScenes[next])return false;if(aquaScene===next)return true;
   aquaScene=next;unavailable=false;if(decks)decks.set(active());sync();return true;
  }
  if(slug!=='cat-bond')return false;
  const desired=next==='battle'?'battle':'yard';
  if(scene===desired)return true;
  scene=desired;
  if(duckTimer){clearTimeout(duckTimer);duckTimer=null;}
  if(audio){
   audio.pause();audio.dataset.catBondFallback='';
   audio.src=active().url;audio.volume=active().volume;audio.load();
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
 function halt(){halted=true;if(decks)decks.pause();else audio?.pause()}
 function pause(){
  if(audio)halt();
  blocked=false;sync();
 }
 function setEnabled(on){
  enabled=!!on;
  try{localStorage.setItem(KEY,enabled?'1':'0')}catch{}
  if(enabled){unavailable=false;play()}else pause();
  sync();return enabled;
 }
 function toggle(){
  if(enabled&&(blocked||!audio||deck().paused))return play();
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
  if(enabled&&(!audio||deck().paused))play();
 }
 document.addEventListener('pointerdown',unlock,{capture:true,passive:true});
 document.addEventListener('keydown',unlock,true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){if(audio)halt();sync()}else if(enabled)play()});
 window.addEventListener('pageshow',()=>{if(enabled)play()});
 window.addEventListener('pagehide',()=>{if(audio)halt()});
 window.addEventListener('morrowwish-language-change',()=>setTimeout(sync,0));
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
 if(enabled)play(); // Attempt immediately; browsers may require first user gesture.
 window.MorrowwishMusic={start:play,stop:pause,toggle,sync,switchScene,duckFor,status:()=>({scene:slug==='pocket-aquarium'?aquaScene:scene,volume:audio?deck().volume:active().volume,
  game:slug,enabled,playing:!!audio&&!deck().paused,blocked,unavailable,source:audio?(deck().currentSrc||deck().getAttribute('src')):active().url,
  track:active().title,currentTime:audio?deck().currentTime||0:0,loop:!!audio&&deck().loop===true,fading:!!decks?.status().fading,lap:decks?.status().lap||0,seam:voice?.status()||null
 })};
})();