"""Prepare isolated platform builds from the verified current Y8 base archive.
No changes to game code or saves except portable paths, portal lifecycle and disabled debug controls.
Missing platform IDs are reported; do not describe previews as approved production packages."""
import os,re,shutil,zipfile,hashlib,json
from pathlib import Path
base=Path('.check/portal-source/cat-bond-y8.zip')
out=Path('.check/portal-final');out.mkdir(parents=True,exist_ok=True)
common=r"""(()=>{'use strict';const reasons=new Set();let musicWasPlaying=false;function set(reason,active){const was=reasons.size>0;if(active)reasons.add(reason);else reasons.delete(reason);const now=reasons.size>0;window.__PORTAL_PAUSED__=now;if(now&&!was){musicWasPlaying=!!window.MorrowwishMusic?.status?.().playing;window.MorrowwishMusic?.stop?.();window.MorrowwishAudio?.stop?.();const g=window.__game;if(g){g.keys={};if(g.mouse)g.mouse.down=false;if(g.joystick)g.joystick.active=false;}}else if(was&&!now){window.MorrowwishAudio?.start?.();if(musicWasPlaying)window.MorrowwishMusic?.start?.();}}window.PortalPause={set};document.addEventListener('visibilitychange',()=>set('hidden',document.hidden));window.addEventListener('blur',()=>set('blur',true));window.addEventListener('focus',()=>set('blur',false));for(const event of ['pointerdown','pointermove','pointerup','touchstart','touchmove','touchend','mousedown','mouseup','keydown','keyup','click'])document.addEventListener(event,e=>{if(window.__PORTAL_PAUSED__){e.preventDefault();e.stopImmediatePropagation();}},{capture:true,passive:false});})();"""
gpx=r"""(()=>{'use strict';const g=window.GamePix;if(!g)return;g.events.on('pause',()=>PortalPause.set('sdk',true));g.events.on('resume',()=>PortalPause.set('sdk',false));g.lifecycle.loading(0);let started=false,ready=false;const load=async()=>{if(!ready&&window.__CAT_BOND_READY__&&window.CatBondArtworkStatus?.breedsLoaded&&window.CatBondPremiumCinematics?.ready){ready=true;g.lifecycle.loading(100);await g.lifecycle.loaded();window.__CAT_BOND_GPX_LOADED__=true;}if(!ready)requestAnimationFrame(load);};requestAnimationFrame(load);window.addEventListener('cat-bond-portal-start',async()=>{if(started)return;started=true;while(!window.__CAT_BOND_GPX_LOADED__)await new Promise(r=>setTimeout(r,50));g.lifecycle.gameStart();window.__CAT_BOND_GPX_STARTED__=true;});})();"""
gd=r"""(()=>{'use strict';
const gameId=window.CAT_BOND_GD_GAME_ID;
if(!/^[a-f0-9]{32}$/i.test(gameId||''))return;
let ready=false,failed=false,active=null,prerollRequested=false,lastInterstitial=0;
const waiters=new Set(),sdk=()=>window.gdsdk;
function signalReady(ok){ready=ok;failed=!ok;window.__CAT_BOND_GD_READY__=ok;for(const fn of [...waiters])fn(ok)}
function waitReady(){if(ready)return Promise.resolve(true);if(failed)return Promise.resolve(false);return new Promise(resolve=>{const done=ok=>{clearTimeout(timer);waiters.delete(done);resolve(ok)};const timer=setTimeout(()=>done(false),4000);waiters.add(done)})}
function finish(request,error){if(active!==request)return;clearTimeout(request.timer);active=null;window.PortalPause.set('sdk',false);if(error)console.warn('[GD] Ad unavailable',error);request.resolve(request.rewarded&&request.watched);if(request.rewarded)preloadReward()}
function show(rewarded){if(active||typeof sdk()?.showAd!=='function')return Promise.resolve(false);return new Promise(resolve=>{const request={rewarded,watched:false,paused:false,resolve,timer:null};active=request;window.PortalPause.set('sdk',true);request.timer=setTimeout(()=>{if(!request.paused)finish(request,'No ad response')},15000);try{const result=rewarded?sdk().showAd('rewarded'):sdk().showAd();if(result&&typeof result.then==='function')result.then(()=>{if(!request.paused)finish(request)},error=>finish(request,error))}catch(error){finish(request,error)}})}
function preloadReward(){if(!ready||active||typeof sdk()?.preloadAd!=='function')return;try{Promise.resolve(sdk().preloadAd('rewarded')).catch(()=>{})}catch(_){}}
const api=window.CatBondGD={async requestPreroll(){if(prerollRequested)return;prerollRequested=true;if(ready||await waitReady()){lastInterstitial=Date.now();await show(false)}},requestMidroll(){if(!ready||active||Date.now()-lastInterstitial<120000)return;lastInterstitial=Date.now();return show(false)},preloadReward,async requestRewarded(){if(!ready&&!await waitReady())return false;return show(true)}};
window.GD_OPTIONS={gameId,advertisementSettings:{autoplay:false},onEvent(event){console.info('[GD]',event.name);switch(event.name){case 'SDK_READY':signalReady(true);preloadReward();break;case 'SDK_GAME_PAUSE':if(active){active.paused=true;clearTimeout(active.timer);const request=active;request.timer=setTimeout(()=>finish(request,'Ad completion timeout'),90000)}window.PortalPause.set('sdk',true);break;case 'SDK_REWARDED_WATCH_COMPLETE':if(active?.rewarded)active.watched=true;break;case 'SDK_GAME_START':if(active)finish(active);else window.PortalPause.set('sdk',false);break;case 'SDK_ERROR':if(!ready)signalReady(false);if(active)finish(active,event);else window.PortalPause.set('sdk',false);break;case 'AD_ERROR':if(active)finish(active,event);break}}};
const script=document.createElement('script');script.src='https://html5.api.gamedistribution.com/main.min.js';script.id='gamedistribution-jssdk';script.onerror=()=>signalReady(false);document.head.appendChild(script);
document.addEventListener('click',e=>{const panel=document.getElementById('panel');if(!panel?.classList.contains('open')||!panel.contains(e.target))return;if(!panel.querySelector('#cr-ok,#mc-exit,#battle-recovery-ok'))return;if(e.target===panel||e.target.closest('button,.card-close,.panel-dismiss'))api.requestMidroll()},true);
})();"""
records=[]
for plat in ['y8','gamepix','gamedistribution']:
 d=out/plat
 if d.exists():shutil.rmtree(d)
 d.mkdir()
 with zipfile.ZipFile(base) as z:
  assert z.testzip() is None
  z.extractall(d)
 # duo-preview is an active in-game iframe and must be kept.
 for p in d.glob('*.html'):
  if p.name not in ('index.html','duo-preview.html'):p.unlink()
 for p in d.glob('*.md'):p.unlink()
 (d/'manifest.webmanifest').unlink(missing_ok=True)
 h=d/'index.html';s=h.read_text().replace('<script src="js/platform.js',f'<meta name="catbond-platform" content="{plat}"><script src="js/platform.js',1)
 assert f'name="catbond-platform" content="{plat}"' in s
 s=re.sub(r'<button\b(?=[^>]*\bid="(?:fab-debug-unlock|btn-debug)")[^>]*>.*?</button>','',s,flags=re.S)
 for n in ['ui.js','battle.js']:
  p=d/'js'/n;t=p.read_text();t=t.replace("new URLSearchParams(location.search).get('debug') === '1'","false");p.write_text(t)
 p=d/'js/game.js';t=p.read_text();assert 'if(window.__Y8_SUSPENDED__) return;' in t
 p.write_text(t.replace('if(window.__Y8_SUSPENDED__) return;','if(window.__PORTAL_PAUSED__) return;'))
 p=d/'studio-audio.js';t=p.read_text()
 if 'window.MorrowwishAudio={start,stop,toggle' not in t:t=t.replace('window.MorrowwishAudio={start,toggle','window.MorrowwishAudio={start,stop,toggle')
 p.write_text(t)
 (d/'portal-lifecycle.js').write_text(common)
 s=s.replace('</head>','<script src="portal-lifecycle.js"></script></head>')
 if plat=='y8':
  p=d/'y8-sdk-bridge.js';t=p.read_text()
  a=t.index('  // Y8 requires pause');b=t.index("  window.addEventListener('y8sdk.ready'",a)
  p.write_text((t[:a]+t[b:]).replace('sdk.init(app,ads);','sdk.init(app,ads);window.__CAT_BOND_Y8_INIT_CALLED__=true;'))
  app=os.getenv('Y8_APP_ID') or '6b03c68de66f1e145668b4c9';game=os.getenv('Y8_GAME_ID') or '295003'
  assert (app,game)==('6b03c68de66f1e145668b4c9','295003'), 'Wrong Cat Bond Y8 project IDs'
  (d/'y8-sdk-config.js').write_text('window.__Y8_APP_ID__='+json.dumps(app)+';window.__Y8_GAME_ID__='+json.dumps(game)+';')
  ids=bool(app) and bool(game)
 else:
  for p in d.glob('y8-sdk-*.js'):p.unlink()
  s=re.sub(r'<script\b[^>]*src="(?:https://cdn.y8.com/[^"]+|y8-sdk-(?:config|bridge)\.js)"[^>]*></script>','',s)
  if plat=='gamepix':
   s=s.replace('<script src="js/platform.js','<script>window.GamePixConfig={lifecycle:"manual"};</script><script src="https://integration.gamepix.com/sdk/v3/gamepix.sdk.js"></script><script src="js/platform.js',1)
   (d/'gamepix-bridge.js').write_text(gpx)
   s=s.replace('</head>','<script src="gamepix-bridge.js" defer></script></head>')
   p=d/'js/main.js';t=p.read_text();assert 'const startGame = () => {' in t
   p.write_text(t.replace('const startGame = () => {','const startGame = () => {\n window.dispatchEvent(new Event("cat-bond-portal-start"));'))
   ids=True
  else:
   ident=os.getenv('GD_GAME_ID') or 'd6293ef463664c8ea4473d16604951f4';assert ident=='d6293ef463664c8ea4473d16604951f4', 'Wrong Cat Bond GD project ID';ids=True
   (d/'gd-config.js').write_text('window.CAT_BOND_GD_GAME_ID='+json.dumps(ident)+';')
   (d/'gd-bridge.js').write_text(gd)
   p=d/'js/main.js';t=p.read_text();needle='const startGame = () => {';assert needle in t
   t=t.replace(needle,'const startGame = async () => {',1);needle='      game.start();';assert needle in t
   p.write_text(t.replace(needle,'      await window.CatBondGD?.requestPreroll();\n      game.start();',1))
   s=s.replace('</head>','<script src="gd-config.js"></script><script src="gd-bridge.js" defer></script></head>')
 h.write_text(s)
 # All local HTML dependencies for both primary gameplay and the bond preview.
 for p in d.glob('*.html'):
  for ref in re.findall(r'(?:src|href)="([^"#?]+)',p.read_text()):
   if ref.startswith(('https:','http:','data:','#','mailto:')):continue
   if ref=='./':continue
   assert not ref.startswith('/'),(plat,p.name,ref)
   assert (d/ref).exists(),(plat,p.name,ref)
 assert len(list((d/'assets/mobile-portrait/duo').glob('*.webp')))==63
 assert 'id="fab-debug-unlock"' not in s and 'id="btn-debug"' not in s
 name='cat-bond-'+plat+'-current.zip'
 p=out/name
 with zipfile.ZipFile(p,'w',zipfile.ZIP_STORED if plat=='gamedistribution' else zipfile.ZIP_DEFLATED,compresslevel=6) as z:
  for f in sorted(d.rglob('*')):
   if f.is_file():z.write(f,f.relative_to(d))
 with zipfile.ZipFile(p) as z:
  assert z.testzip() is None
  if plat=='gamedistribution':assert all(i.compress_type==zipfile.ZIP_STORED for i in z.infolist())
 records.append(dict(platform=plat,file=name,bytes=p.stat().st_size,sha256=hashlib.sha256(p.read_bytes()).hexdigest(),portalIdsConfigured=ids,sourceCommit=json.loads(Path('.check/portal-source/build-report.json').read_text())['sourceCommit'],originalDuoScenes=63,debugDisabled=True,activeDuoPreviewPresent=True,reviewReady=False))
(out/'build-report.json').write_text(json.dumps(records,indent=2))
print(json.dumps(records))
