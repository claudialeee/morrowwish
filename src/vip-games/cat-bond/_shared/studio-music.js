/* Morrow Wish VIP music: one recorded track per scene, self-hosted in this game's own music/ folder as the original
 * MP3 bytes (no stream from another site: freepd.com closed on 12-25 and its mirror refuses this site).
 * Kevin MacLeod (incompetech.com) and Scott Buckley (scottbuckley.com.au) tracks are CC BY 4.0 and credited in the
 * music button's tooltip and the Music credits line; the FreePD tracks (Kevin MacLeod) are CC0, from the Internet
 * Archive copy of freepd.com. Existing game sound effects are separate; nothing here is synthesised. */
(()=>{'use strict';
 const slug="cat-bond";
 // Each track: file, sha256 prefix (keys the browser copy), level, and its loop points. The points are what
 // mwSeamLoop (music-seams work) finds in the decoded file: start = first sound, end = where the closing decay drops
 // under -45 dBFS; the last second before end is crossfaded (equal power) into the second after start, as mwSeamLoop
 // blends it, here between two <audio> decks so a 5-minute song needs no 100 MB decode. made = the file is itself a
 // loop (no edge silence), so the element loops it natively.
 const TRACKS={
  "amberlight":{"file": "amberlight.mp3", "h": "3cce8ecd622a870c", "title": "Amberlight", "zh": "琥珀微光", "credit": "\"Amberlight\" by Scott Buckley (scottbuckley.com.au), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/", "vol": 0.14, "start": 0.845, "end": 281.806},
  "my-giant-bunny-friend":{"file": "my-giant-bunny-friend.mp3", "h": "696d1e335debd934", "title": "My Giant Bunny Friend", "zh": "小动物的欢乐庭院", "credit": "\"My Giant Bunny Friend\" by Kevin MacLeod, FreePD.com (CC0)", "vol": 0.1, "start": 0, "end": 160.932},
  "on-my-way":{"file": "on-my-way.mp3", "h": "4e5c1789ecd9ee44", "title": "On My Way", "zh": "在路上", "credit": "\"On My Way\" Kevin MacLeod (incompetech.com) Licensed under Creative Commons: By Attribution 4.0 License http://creativecommons.org/licenses/by/4.0/", "vol": 0.091, "start": 0, "end": 247.848},
  "senbazuru":{"file": "senbazuru.mp3", "h": "354a4ed1a0f908a9", "title": "Senbazuru", "zh": "千纸鹤", "credit": "\"Senbazuru\" Kevin MacLeod (incompetech.com) Licensed under Creative Commons: By Attribution 4.0 License http://creativecommons.org/licenses/by/4.0/", "vol": 0.128, "start": 0.405, "end": 91.538},
  "solace":{"file": "solace.mp3", "h": "bb54696d9b49e60d", "title": "Solace", "zh": "慰藉", "credit": "\"Solace\" by Scott Buckley (scottbuckley.com.au), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/", "vol": 0.112, "start": 1.132, "end": 354.668},
  "river-of-io":{"file": "river-of-io.mp3", "h": "f7c36c66bb764ce9", "title": "River of Io", "zh": "木卫一之河", "credit": "\"River of Io\" Kevin MacLeod (incompetech.com) Licensed under Creative Commons: By Attribution 4.0 License http://creativecommons.org/licenses/by/4.0/", "vol": 0.132, "made": true},
  "melodie-victoria":{"file": "melodie-victoria.mp3", "h": "b498c08bcb79f000", "title": "Melodie Victoria", "zh": "维多利亚旋律", "credit": "\"Melodie Victoria\" Kevin MacLeod (incompetech.com) Licensed under Creative Commons: By Attribution 4.0 License http://creativecommons.org/licenses/by/4.0/", "vol": 0.079, "start": 0.311, "end": 238.724},
  "almost-new":{"file": "almost-new.mp3", "h": "3cb29102881aa9cb", "title": "Almost New", "zh": "几乎全新", "credit": "\"Almost New\" Kevin MacLeod (incompetech.com) Licensed under Creative Commons: By Attribution 4.0 License http://creativecommons.org/licenses/by/4.0/", "vol": 0.324, "start": 0.012, "end": 199.356},
  "reawakening":{"file": "reawakening.mp3", "h": "59923ffab0832c3a", "title": "Reawakening", "zh": "再次苏醒", "credit": "\"Reawakening\" by Scott Buckley (scottbuckley.com.au), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/", "vol": 0.114, "start": 0.64, "end": 251.967},
  "jungle-mission":{"file": "jungle-mission.mp3", "h": "241703a79c0313c2", "title": "Jungle Mission", "zh": "猫猫战斗", "credit": "\"Jungle Mission\" by Kevin MacLeod, FreePD.com (CC0)", "vol": 0.042, "start": 0.189, "end": 184.527},
  "born-of-the-sky":{"file": "born-of-the-sky.mp3", "h": "0d2f6a8b048a0f1a", "title": "Born Of The Sky", "zh": "生于天空", "credit": "\"Born Of The Sky\" by Scott Buckley (scottbuckley.com.au), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/", "vol": 0.037, "start": 0.636, "end": 184.091}
 };
 const SCENES={"intro": "amberlight", "yard": "my-giant-bunny-friend", "map": "on-my-way", "sakura": "senbazuru", "creek": "solace", "volcano": "river-of-io", "ruins": "melodie-victoria", "story": "almost-new", "ending": "reawakening", "battle": "jungle-mission", "finale": "born-of-the-sky"};
 const FIRST="intro";
 const XF=1,SWAP=1.2; // loop crossfade and scene-change crossfade, seconds
 const KEY='morrowwish-music-enabled';
 let enabled=true;try{enabled=localStorage.getItem(KEY)!=='0'}catch{}
 let scene=FIRST,button=null,credits=null,gestureSeen=false,blocked=false,unavailable=false,duck=1,duckTimer=null,held=false;
 const zh=()=>window.MorrowwishI18n?.get?.()==='zh'||document.documentElement.lang.startsWith('zh');
 const trackOf=s=>TRACKS[SCENES[s]||SCENES[FIRST]];
 // A literal path, so the VIP entrance rewrites it to the game's VIP content path like every other game asset.
 const ROOT='/cat-bond/music/';
 const urlOf=t=>ROOT+t.file+'?h='+t.h;
 // iOS ignores a media element's volume (it reads back 1): there a crossfade would play both decks at full level,
 // so scene changes cut at once and a loop restarts at its seam point, where the closing decay is under -45 dBFS.
 const FIXED=(()=>{try{const a=document.createElement('audio');a.volume=.5;return Math.abs(a.volume-.5)>.01}catch{return false}})();
 // Downloaded files are kept as blobs (a few, LRU): the VIP host sends no-store, so a loop or a return to a scene
 // must not fetch the file again, and a blob also plays on iOS, whose media element rejects a whole-file answer.
 const toBlobRef=URL.createObjectURL.bind(URL),dropBlobRef=URL.revokeObjectURL.bind(URL);
 // Kept: up to 48 MB of files, least recently used dropped first, never one a deck still plays.
 const blobs=new Map(),loading=new Map(),CAP=48e6;let failures=0,retry=null;
 function fetchTrack(t){
  const u=urlOf(t);
  if(blobs.has(u)){const b=blobs.get(u);blobs.delete(u);blobs.set(u,b);return Promise.resolve(b.ref);}
  if(loading.has(u))return loading.get(u).p;
  const ctl=new AbortController();
  const p=fetch(u,{credentials:'same-origin',signal:ctl.signal}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.blob()}).then(b=>{
    const ref=toBlobRef(b.type?b:new Blob([b],{type:'audio/mpeg'}));blobs.set(u,{ref,size:b.size||0});
    let total=0;for(const x of blobs.values())total+=x.size;
    for(const [k,x] of blobs){if(total<=CAP||k===u)break;if(decks.some(d=>d.blob===x.ref))continue;dropBlobRef(x.ref);blobs.delete(k);total-=x.size;}
    return ref;
   }).finally(()=>{if(loading.get(u)?.p===p)loading.delete(u)});
  loading.set(u,{p,ctl});return p;
 }
 // A scene left before its file arrived stops downloading it.
 function abortLoads(keep){for(const [u,x] of loading)if(u!==keep){x.ctl.abort();loading.delete(u);}}
 // Two decks: the one heard (cur) and the one fading in. Each deck plays one track from its blob.
 const decks=[];let cur=null,fade=null,want=null;
 function deck(){
  const el=document.createElement('audio');el.preload='auto';el.setAttribute('playsinline','');el.setAttribute('aria-hidden','true');
  const d={el,blob:'',track:null,gain:0};
  el.addEventListener('playing',()=>{d.live=true;if(d===cur){blocked=false;unavailable=false;sync()}});
  // A pause the player did not ask for (the browser stopped it) asks for a tap; stop() and crossfades do not.
  el.addEventListener('pause',()=>{if(d===cur&&enabled&&!held&&!document.hidden&&!el.ended&&!fade&&!el.error){blocked=true;sync()}});
  el.addEventListener('error',()=>{if(d===cur&&d.blob){unavailable=true;blocked=false;sync()}});
  // A song that ran past its seam (a late timer) starts again at its first sound instead of stopping.
  el.addEventListener('ended',()=>{if(d===cur&&d.track&&enabled&&!held){startOn(d,d.track,d.blob,d.track.start);d.gain=1;apply(d);}});
  decks.push(d);return d;
 }
 // A deck that is silent and paused, or a new one (at most three: one heard, one fading out, one fading in).
 function free(){
  const idle=decks.find(x=>x!==cur&&x.el.paused);if(idle)return idle;
  if(decks.length<3)return deck();
  let q=null;for(const x of decks)if(x!==cur&&(!q||x.gain<q.gain))q=x;return q;
 }
 const level=d=>Math.max(0,Math.min(1,(d.track?.vol||0)*d.gain*duck));
 const apply=d=>{const v=level(d);if(Math.abs(d.el.volume-v)>1e-4)d.el.volume=v;};
 // Equal-power crossfade to d over sec seconds: every other deck still heard (cur, or one still fading out from an
 // earlier change) fades from its own level to silence and pauses at the end, so nothing is cut off mid-sound.
 // One pending iOS cut at a time: a newer change replaces it (its timer and listener go with it).
 let pendingCut=null;
 function dropCut(){if(!pendingCut)return;clearTimeout(pendingCut.timer);pendingCut.el.removeEventListener('playing',pendingCut.cut);pendingCut=null;}
 function crossfade(d,sec){
  const t0=performance.now(),n0=d.gain;cur=d;dropCut();
  if(fade){clearInterval(fade.timer);fade=null;}
  if(FIXED){
   // The outgoing deck stops only once the incoming one is heard (a loop's tail is under -45 dBFS by then), so a
   // deck still loading its file leaves no silent hole.
   d.gain=1;apply(d);const outs=[];for(const x of decks)if(x!==d&&!x.el.paused)outs.push(x);
   const cut=()=>{dropCut();for(const x of outs)if(x!==cur&&!x.el.paused){x.el.pause();x.gain=0;}};
   if(d.live)cut();else{d.el.addEventListener('playing',cut,{once:true});pendingCut={el:d.el,cut,timer:setTimeout(cut,2500)};}
   return;
  }
  const outs=[];for(const x of decks)if(x!==d&&!x.el.paused)outs.push([x,x.gain]);
  const step=()=>{
   const p=Math.min(1,(performance.now()-t0)/(sec*1000)),a=p*Math.PI/2;
   d.gain=Math.max(n0,Math.sin(a));apply(d);
   for(const [x,g0] of outs){x.gain=g0*Math.cos(a);apply(x);}
   if(p>=1){clearInterval(fade.timer);fade=null;for(const [x] of outs){x.el.pause();x.gain=0;}}
  };
  fade={timer:setInterval(step,30)};step();
 }
 function startOn(d,t,url,at){
  if(d.blob!==url){d.el.src=url;d.blob=url;}
  d.track=t;d.el.loop=!!t.made;d.el.muted=false;
  try{d.el.currentTime=at}catch{}
  d.gain=0;apply(d);d.live=false;
  const r=d.el.play();
  if(r&&r.then)r.then(()=>{if(d===cur){blocked=false;sync()}},e=>{if(d===cur&&enabled){blocked=e?.name==='NotAllowedError'||e?.name==='AbortError';sync()}});
 }
 // Loop watch: before the end of a song-shaped track, the other deck starts it again at its first sound.
 setInterval(()=>{
  const d=cur;if(!d||!d.track||d.track.made||d.el.paused||fade)return;
  const t=d.track;if(d.el.currentTime<t.end-(FIXED?.06:XF))return;
  const o=free();startOn(o,t,d.blob,t.start);crossfade(o,Math.max(.2,t.end-d.el.currentTime));
 },50);
 function show(){
  // Plays the current scene's track: crossfades from what is heard, or starts it on the first deck.
  if(window.__CAT_BOND_HOSTED_PAUSED__||window.__MW_GAMEPIX_PAUSED__||!enabled||document.hidden)return false;
  const t=trackOf(scene);
  if(cur&&cur.track===t&&!fade){
   if(want){abortLoads(urlOf(t));want=null;} // back to the heard track before another scene's file arrived
   if(cur.el.paused){const r=cur.el.play();r?.then?.(()=>{blocked=false;sync()},e=>{blocked=e?.name==='NotAllowedError';sync()});}
   return true;
  }
  if(want===t)return true;
  want=t;abortLoads(urlOf(t));
  fetchTrack(t).then(url=>{
   failures=0;
   if(want!==t)return;want=null;
   if(!enabled||document.hidden||trackOf(scene)!==t)return;
   if(cur&&cur.track===t){if(cur.el.paused)cur.el.play()?.catch?.(()=>{});return;}
   const heard=cur&&!cur.el.paused;
   const d=free();
   startOn(d,t,url,t.start);
   if(heard)crossfade(d,SWAP);else{if(cur&&cur!==d){cur.el.pause();cur.gain=0;}cur=d;d.gain=1;apply(d);}
  },e=>{
   if(e?.name==='AbortError')return; // the scene changed again, or music was stopped
   if(want===t)want=null;
   // One retry (a dropped connection); after that the button says so until the scene changes.
   if(++failures<2){clearTimeout(retry);retry=setTimeout(()=>{if(enabled)show()},1500);return;}
   unavailable=true;blocked=false;sync();
  });
  return true;
 }
 function nameOf(t){return zh()?t.zh:t.title}
 const label=()=>{
  if(!enabled)return zh()?'♫ 音乐：关':'♫ Music: Off';
  if(unavailable)return zh()?'♫ 音乐暂不可用':'♫ Music unavailable';
  if(blocked)return zh()?'♫ 点击播放音乐':'♫ Tap to play music';
  return zh()?'♫ 音乐：开':'♫ Music: On';
 };
 function creditLines(){
  const seen=new Set(),parts=[];
  for(const s of Object.keys(SCENES)){const t=TRACKS[SCENES[s]];if(seen.has(t))continue;seen.add(t);parts.push(t.credit);}
  return parts;
 }
 function sync(){
  if(button){
   const t=trackOf(scene);
   button.textContent=label();
   button.title=(zh()?'配乐：':'Music: ')+nameOf(t)+' · '+t.credit;
   button.setAttribute('aria-label',label());
   button.setAttribute('aria-pressed',String(enabled));
   button.classList.toggle('mw-music-off',!enabled);
  }
  if(credits){
   const lines=creditLines(),head=zh()?'♫ 音乐鸣谢（'+lines.length+' 首）':'♫ Music credits ('+lines.length+' tracks)';
   credits.lang=zh()?'zh-CN':'en';
   if(credits.firstChild.textContent!==head)credits.firstChild.textContent=head;
   const body=credits.lastChild;if(body.childNodes.length!==lines.length)for(const l of lines){const x=document.createElement('span');x.textContent=l;body.appendChild(x);}
  }
 }
 function play(){
  if(!enabled||document.hidden)return false;
  held=false;unavailable=false;return show();
 }
 function pause(drop){
  // A crossfade cut short ends at its target: the incoming deck at full level, the others silent. A hidden page or a
  // hosted pause lets a download finish into the cache; only turning music off (drop) stops it.
  held=true;want=null;if(drop)abortLoads();if(fade){clearInterval(fade.timer);fade=null;}
  for(const d of decks){if(!d.el.paused)d.el.pause();d.gain=d===cur?1:0;apply(d);}
  blocked=false;sync();
 }
 function setEnabled(on){
  enabled=!!on;
  try{localStorage.setItem(KEY,enabled?'1':'0')}catch{}
  if(enabled){unavailable=false;failures=0;play()}else pause(true);
  sync();return enabled;
 }
 function toggle(){
  // Music on but not heard (refused autoplay, or never started) plays; on and heard, or still downloading, turns off.
  if(enabled&&(blocked||(!want&&(!cur||cur.el.paused))))return play();
  return setEnabled(!enabled);
 }
 function switchScene(next){
  // The scene is always read from the game's state (resolve()), on the next tick: a game that names a scene while it
  // is still changing state (Cat Bond names 'yard' before it returns a map battle to its region) gets the scene it ends in.
  setTimeout(tick,0);return true;
 }
 function tick(){
  let s;try{s=resolve()}catch{return}
  if(!SCENES[s]||s===scene)return;
  scene=s;unavailable=false;failures=0;sync();
  if(duckTimer&&!DUCK.has(scene)){clearTimeout(duckTimer);duckTimer=null;duck=1;}
  if(enabled&&(gestureSeen||cur))show();
  return true;
 }
 const DUCK=new Set(["battle", "finale"]);
 function duckFor(ms=2200){
  if(!DUCK.has(scene)||!cur)return;
  if(duckTimer)clearTimeout(duckTimer);
  duck=Math.min(1,.016/(cur.track.vol||.016));for(const d of decks)apply(d);
  duckTimer=setTimeout(()=>{duckTimer=null;duck=1;for(const d of decks)apply(d);},Math.max(300,Math.min(4500,ms)));
 }
 // Scene from the game's state, read every 400 ms (the games set no single scene variable).
 // Cat Bond: the title screen, then battle (a duo finale move or a legendary SSR foe makes it the finale for the rest of
 // that fight), a story card over the yard or map, the world map, a region, else the yard. Sunlit Garden is the yard.
 const finales=new WeakSet();
 function resolve(){
  const intro=document.getElementById('intro');
  if(intro&&!intro.classList.contains('hide'))return 'intro';
  const g=window.UI?.game,W=window.WorldMap;
  if(g?.scene==='battle'){
   const b=g.battle;if(b&&(b.duoCinematic||b.rarIdx>=3))finales.add(b);
   return b&&finales.has(b)?'finale':'battle';
  }
  const card=[...document.querySelectorAll('.cbs-backdrop')].find(bd=>!bd.hidden)?.querySelector('.cbs-card[data-beat]');
  const beat=card?.dataset.beat||'';
  if(/^end_/.test(beat))return 'ending';
  if(beat==='c1_open'||beat==='letter')return 'intro';
  if(/^c[1-5]_(open|note|reveal|end)$/.test(beat))return 'story';
  if(g?.scene==='map'&&W){
   if(W.mode==='map')return 'map';
   const r=W.currentRegion;if(r==='sakura'||r==='creek'||r==='volcano'||r==='ruins')return r;
  }
  // First run: the yard waits (calm, 2-3 s) before the opening card c1_open; the title music carries on through it.
  try{if(g?.scene!=='map'&&window.CBStory?.nextBeat?.()==='c1_open')return 'intro';}catch{}
  return 'yard';
 }
 setInterval(tick,400);
 function mount(){
  if(button)return;
  button=document.createElement('button');button.type='button';
  button.className='mw-music-toggle';button.dataset.mwMusic='true';
  button.addEventListener('click',evt=>{evt.stopPropagation();gestureSeen=true;prime();toggle()});
  const css=document.createElement('style');
  css.textContent='.mw-music-toggle{font:750 12px/1.3 system-ui,sans-serif;background:#f7e9f2;color:#6c5077;border:1px solid #dec6db;border-radius:999px;padding:8px 12px;min-height:35px;cursor:pointer;white-space:nowrap;box-shadow:0 2px 8px #8a708619}.mw-music-toggle:hover{background:#f0dfed}.mw-music-toggle:focus-visible{outline:3px solid #bca1e0;outline-offset:2px}.mw-music-toggle.mw-music-off{background:#f6f4f2;color:#8b8187;border-color:#e6dedf}@media(max-width:620px){.mw-music-toggle{font-size:10px;padding:7px 9px}}'+
   '.mw-music-credits{font:500 10px/1.4 system-ui,sans-serif!important;color:#7b6f7a;margin:6px auto 0;padding:0 10px;max-width:760px;text-align:center}'+
   '.mw-music-credits>summary{cursor:pointer;display:inline-block;padding:4px 8px;min-height:24px;list-style:none}.mw-music-credits>summary::-webkit-details-marker{display:none}'+
   '.mw-music-credits>div{max-height:min(24vh,170px);overflow-y:auto;overscroll-behavior:contain}.mw-music-credits>div>span{display:block;margin-top:3px;overflow-wrap:anywhere}';
  document.head.appendChild(css);
  const holder=document.querySelector('#stage');
  if(holder)holder.appendChild(button);
  else{button.classList.add('mw-music-fixed');css.textContent+='.mw-music-fixed{position:fixed;bottom:100px;right:12px;z-index:9999}';document.body.appendChild(button)}
  // CC BY 4.0 asks for the credit where the music is used: a small "Music credits" line that opens to every track's
  // attribution (one line each), so the title or footer stays short.
  credits=document.createElement('details');credits.className='mw-music-credits';credits.dataset.mwMusicCredits='true';
  credits.appendChild(document.createElement('summary'));credits.appendChild(document.createElement('div'));
  credits.addEventListener('click',e=>e.stopPropagation());
  const home=document.querySelector('#intro');
  (home||document.body).appendChild(credits);
  sync();
 }
 // iOS lets a media element play later (a scene change, a loop) only once it has played inside a tap: each deck plays
 // muted once, a tiny silent clip if it has no file yet.
 let silent='';
 function silence(){
  if(silent)return silent;
  const n=400,b=new Uint8Array(44+n),v=new DataView(b.buffer),w=(o,x)=>{for(let i=0;i<x.length;i++)b[o+i]=x.charCodeAt(i)};
  w(0,'RIFF');v.setUint32(4,36+n,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
  v.setUint32(24,8000,true);v.setUint32(28,8000,true);v.setUint16(32,1,true);v.setUint16(34,8,true);w(36,'data');v.setUint32(40,n,true);b.fill(128,44);
  let x='';for(const c of b)x+=String.fromCharCode(c);return silent='data:audio/wav;base64,'+btoa(x);
 }
 function prime(){
  while(decks.length<3)deck();
  for(const d of decks){
   if(d===cur||d.primed||!d.el.paused)continue;d.primed=true;
   if(!d.blob)d.el.src=silence();
   d.el.muted=true;const r=d.el.play();
   r?.then?.(()=>{if(d!==cur&&d.el.muted)d.el.pause()},()=>{d.primed=false});
  }
 }
 function unlock(evt){
  if(evt.type==='keydown'&&['Tab','Escape','Shift','Alt','Control','Meta'].includes(evt.key))return;
  if(evt.target?.closest?.('[data-mw-music]'))return; // Prevent pointerdown + click double-toggle.
  gestureSeen=true;
  prime();
  if(enabled&&(!cur||cur.el.paused))play();
 }
 document.addEventListener('pointerdown',unlock,{capture:true,passive:true});
 document.addEventListener('keydown',unlock,true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){pause()}else if(enabled)play()});
 window.addEventListener('pageshow',()=>{if(enabled)play()});
 window.addEventListener('pagehide',()=>{pause()});
 window.addEventListener('morrowwish-language-change',()=>setTimeout(sync,0));
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
 try{scene=resolve()||FIRST}catch{}
 if(enabled)play(); // Attempt immediately; browsers may require first user gesture.
 window.MorrowwishMusic={start:play,stop:()=>pause(),toggle,sync,switchScene,duckFor,status:()=>({scene,game:slug,enabled,
  playing:!!cur&&!cur.el.paused,blocked,unavailable,source:cur?.el.currentSrc||'',file:cur?.track?.file||'',sceneFile:trackOf(scene).file,
  track:(cur?.track||trackOf(scene)).title,volume:cur?.el.volume??0,currentTime:cur?.el.currentTime||0,loop:cur?.el.loop===true,
  fading:!!fade,decks:decks.map(d=>({file:d.track?.file||'',paused:d.el.paused,volume:d.el.volume,time:d.el.currentTime}))
 })};
})();
