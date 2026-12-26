/* Pawsibly Innocent (VIP) - recorded scene music, separate from game SFX. Each scene has its own recording:
   menu "Special Ops" (Scott Buckley), Day 1 "Marty Gots a Plan", Day 2 "Sneaky Snitch", result "Monkeys Spinning Monkeys",
   classic rooms "Investigations" (Kevin MacLeod); all CC BY 4.0, credited in the menu (#musicCredit), files in ./music/
   as the original MP3 bytes. Levels match the loudness of the loop that played before (Happy Clappy Loop at .16). */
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
const button=document.getElementById('music'),credit=document.getElementById('musicCredit'),permission=document.getElementById('musicPermission');
if(!button)return;
const KEY='morrowwish-cat-music-enabled';
let wanted=true,started=false,error='';
try{const saved=localStorage.getItem(KEY);if(saved==='0'||saved==='1')wanted=saved==='1'}catch{}
// The audio element is at the very start of <body>, so fetching begins before the game interface is parsed.
const audio=document.getElementById('catRecordedMusic');
if(!audio)return;
const voice=mwSeamVoice(audio);
// Scene tracks. volume: the loudness (BS.1770) of the old loop at .16 over this file's; start/loopStart/loopEnd: mwSeamLoop's points.
const A='/pawsibly-innocent/music/',CC=' licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/',KM=' Kevin MacLeod (incompetech.com) Licensed under Creative Commons: By Attribution 4.0 License http://creativecommons.org/licenses/by/4.0/';
const TRACKS={
 menu:{url:A+'special-ops.mp3',volume:.135,start:.165,loopStart:1.165,loopEnd:209.678,title:'Special Ops',page:'https://www.scottbuckley.com.au/library/special-ops/',credit:'"Special Ops" by Scott Buckley (scottbuckley.com.au),'+CC},
 day1:{url:A+'marty-gots-a-plan.mp3',volume:.167,start:.015,loopStart:1.015,loopEnd:165.033,title:'Marty Gots a Plan',page:'https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1500015',credit:'"Marty Gots a Plan"'+KM},
 day2:{url:A+'sneaky-snitch.mp3',volume:.101,start:.014,loopStart:1.014,loopEnd:133.369,title:'Sneaky Snitch',page:'https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100772',credit:'"Sneaky Snitch"'+KM},
 result:{url:A+'monkeys-spinning-monkeys.mp3',volume:.099,start:0,loopStart:0,loopEnd:125,title:'Monkeys Spinning Monkeys',page:'https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400011',credit:'"Monkeys Spinning Monkeys"'+KM},
 classic:{url:A+'investigations.mp3',volume:.116,start:.013,loopStart:1.013,loopEnd:92.282,title:'Investigations',page:'https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100646',credit:'"Investigations"'+KM}
};
const classic=/\/classic\/?(index\.html)?$/.test(location.pathname);
const player=mwSceneDecks(audio);
// The scene follows the page: the classic page is one scene; the act page is result while its card shows, menu while the menu
// is open, else the day of the room (act.js marks body[data-day]).
function sceneNow(){
 if(classic)return 'classic';
 if(document.getElementById('overlay')?.hidden===false)return 'result';
 if(document.getElementById('gameMenu')?.hidden===false)return 'menu';
 return document.body?.dataset?.day==='2'?'day2':'day1';
}
let scene=sceneNow();player.set(TRACKS[scene]);
function follow(){const next=sceneNow();if(next===scene)return;scene=next;player.set(TRACKS[scene])}
if(window.MutationObserver&&!classic){const mo=new MutationObserver(follow);for(const el of [document.getElementById('overlay'),document.getElementById('gameMenu'),document.body])if(el)mo.observe(el,{attributes:true,attributeFilter:['hidden','data-day']})}
let blocked=false,duckT=0;
// The page's element has preload=none, so a player who switched music off downloads nothing.
if(wanted){audio.preload='auto';if(audio.networkState<=1)audio.load()}
const lang=()=>window.MorrowwishI18n?.get?.()==='zh'||document.documentElement.lang.startsWith('zh')?'zh':'en';
// Credits: every recording this page can play, with its CC BY 4.0 attribution line (the line is the license's own words).
const credited=classic?['classic']:['menu','day1','day2','result'];
function credits(){
 if(!credit)return;
 const zh=lang()==='zh',lines=[document.createTextNode(zh?'音乐 / Music：':'Music: ')];
 credited.forEach((k,n)=>{const t=TRACKS[k],a=document.createElement('a');a.href=t.page;a.target='_blank';a.rel='noopener noreferrer';a.textContent=t.credit;
  if(n)lines.push(document.createElement('br'));lines.push(a)});
 credit.replaceChildren(...lines);credit.lang=zh?'zh-CN':'en';
}
function sync(){
 const zh=lang()==='zh';
 button.textContent=wanted?(zh?'♫ 背景音乐：开':'♫ Background music: On'):(zh?'♫ 背景音乐：关':'♫ Background music: Off');
 button.setAttribute('aria-pressed',String(wanted));
 button.setAttribute('aria-label',button.textContent);
 button.title=(zh?'正在播放：':'Now playing: ')+TRACKS[scene].title;
 if(permission){
  permission.textContent=lang()==='zh'?'♫ 点击开启背景音乐':'♫ Tap to play music';
  permission.setAttribute('aria-label',permission.textContent);
  permission.hidden=!wanted||!blocked;
 }
 credits();
}
function start(){
 if(window.__PAWSIBLY_HOSTED_PAUSED__||!wanted||document.hidden)return false;
 // Calling play() directly from the trusted interaction preserves autoplay permission.
 const result=player.play();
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
function stop(){player.pause()}
function toggle(){
 wanted=!wanted;try{localStorage.setItem(KEY,wanted?'1':'0')}catch{}
 if(wanted){audio.preload='auto';start()}else{blocked=false;stop()}
 sync();return wanted;
}
// The warning cues duck the bed (act.js): to `by` of its level for `ms`, on whichever deck is playing.
function duck(by=.35,ms=1200){if(!wanted||player.deck().paused)return false;player.setDuck(by);clearTimeout(duckT);duckT=setTimeout(()=>player.setDuck(1),ms);return true}
function status(){const p=player.status(),el=player.deck();return{enabled:wanted,playing:p.playing,started,blocked,preload:el.preload,source:'recorded-cc-by',scene,track:TRACKS[scene].title,
 src:p.src,currentTime:p.currentTime,readyState:el.readyState,duration:Number.isFinite(el.duration)?el.duration:0,volume:p.volume,fading:p.fading,lap:p.lap,error,seam:voice?.status()||null}}
button.addEventListener('click',toggle);
permission?.addEventListener('click',()=>{start()});
function gesture(e){
 if(e.type==='keydown'&&['Tab','Escape','Shift','Alt','Control','Meta'].includes(e.key))return;
 if(e.target?.closest?.('#music,#sound,#musicPermission,#mw-language'))return;
 if(wanted&&player.deck().paused)start();
}
document.addEventListener('pointerdown',gesture,true);
document.addEventListener('keydown',gesture,true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else if(wanted&&started)start()});
window.addEventListener('pagehide',stop);
window.addEventListener('morrowwish-language-change',sync);
// An error comes before the refused play() that sends the player back to the old deck: decide after it.
for(const el of player.decks)el.addEventListener('error',()=>setTimeout(()=>{if(el===player.deck()&&el.error){error='Audio asset unavailable';stop()}},0));
window.MorrowwishCatMusic={start,stop,toggle,status,sync,duck,scene:()=>scene};
sync();
// On browsers that explicitly permit autoplay (e.g. returning players), start at once;
// otherwise the recording starts on their first interaction.
if(wanted)start();
})();
