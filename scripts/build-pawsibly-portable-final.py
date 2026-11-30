#!/usr/bin/env python3
"""Isolated, no-deployment portable build; no unverified platform credentials."""
import re, shutil, zipfile, json, hashlib, os
from pathlib import Path
src=Path('public'); out=Path('release-kit/pawsibly'); out.mkdir(parents=True,exist_ok=True)
game=out/'standalone'; shutil.rmtree(game,ignore_errors=True); game.mkdir(exist_ok=True)
shutil.copytree(src/'pawsibly-innocent',game,dirs_exist_ok=True)
for name in ('lang.js','studio-audio.js','game-settings.js','game-fullscreen.js'):
    shutil.copy2(src/name,game/name)
(game/'audio').mkdir(exist_ok=True)
shutil.copy2(src/'audio/cat-happy-clappy.ogg',game/'audio/cat-happy-clappy.ogg')
for file in game.glob('*.js'):
    s=file.read_text()
    s=s.replace("location.pathname.split('/').filter(Boolean)[0]","'pawsibly-innocent'")
    if file.name=='game-settings.js':
        # Retain the official settings dock and its responsive styling. Only sharing is disabled.
        s=s.replace("if(!window.MorrowwishSocialShare&&!document.querySelector('script[data-mw-social-share]')){","if(!window.__MW_PORTABLE__&&!window.MorrowwishSocialShare&&!document.querySelector('script[data-mw-social-share]')){")
        s=s.replace("script.src='/lang.js'","script.src='./lang.js'")
    if file.name=='game.js':
        # Disable the legacy CrazyGames layout in portable games only; all portals use the website-native layout.
        s=s.replace('const cgEmbed=','const cgEmbed=!window.__MW_PORTABLE__ && (',1)
        s=s.replace('.test(window.location?.search||"");','.test(window.location?.search||""));',1)
    if file.name=='cat-music.js':
        s=s.replace('if(!wanted||document.hidden)return false;','if(!wanted||document.hidden||window.__MW_PORTAL_PAUSED__)return false;')
    if file.name=='studio-audio.js':
        s=s.replace('if(!enabled||!ensure())return false;','if(window.__MW_PORTAL_PAUSED__||!enabled||!ensure())return false;')
        s=s.replace('window.MorrowwishAudio={start,toggle','window.MorrowwishAudio={start,stop,toggle')
    if file.name=='game.js':
        # Keep normal gameplay, isolate website-only links and test controls.
        s,n=re.subn(r'window\.__PAWSIBLY_TEST__=\{[^\n]+\};','',s)
        assert n==1, 'test hook changed'
        # Pause both input and any queued route / yarn timers while unfocused.
        at='window.addEventListener("resize",fitCanvasPixels);'
        assert at in s
        s=s.replace(at,'''window.addEventListener("resize",fitCanvasPixels);
let portalSuspended=false,portalPlatformPaused=false,portalWindowPaused=false,portalYarnWasRunning=false;
function portalFocus(paused){
 if(portalSuspended===paused)return;portalSuspended=paused;window.__MW_PORTAL_PAUSED__=paused;
 if(paused){route=[];if(movingTimer){clearInterval(movingTimer);movingTimer=null}if(yarnChaseTimer!==null){clearInterval(yarnChaseTimer);yarnChaseTimer=null;portalYarnWasRunning=true}window.MorrowwishAudio?.stop?.();window.MorrowwishCatMusic?.stop?.();}
 else {if(portalYarnWasRunning&&s?.yarnAnimating&&!menuOpen){yarnChaseTimer=setInterval(advanceYarnChase,470)}portalYarnWasRunning=false;if(window.MorrowwishAudio?.isEnabled?.())window.MorrowwishAudio?.start?.();if(window.MorrowwishCatMusic?.status?.().enabled)window.MorrowwishCatMusic?.start?.();}
}
function syncPortalPause(){portalFocus(portalPlatformPaused||portalWindowPaused||document.hidden)}
window.MorrowwishPortalPause=paused=>{portalPlatformPaused=Boolean(paused);syncPortalPause()};
window.addEventListener("blur",()=>{if(window.__MW_PORTAL_KIND__!=="gamepix"){portalWindowPaused=true;syncPortalPause()}});window.addEventListener("focus",()=>{portalWindowPaused=false;syncPortalPause()});document.addEventListener("visibilitychange",syncPortalPause);''')
        for token in ('function single(dx,dy){','function onClick(e){','function waitTurn(){','function throwYarn(){','function command(x,y){','function advanceCatRoute(){','function advanceYarnChase(){'):
            assert token in s
            s=s.replace(token,token+'if(portalSuspended)return;')
    file.write_text(s)
p=game/'index.html'; h=p.read_text()
h=re.sub(r'<script\b[^>]*src="/(?:social-share|telemetry|playtest-pulse)\.js[^"]*"[^>]*></script>','',h)
h=re.sub(r'<link\b[^>]*rel="canonical"[^>]*>','',h)
h=re.sub(r'<meta\b[^>]*(?:property="og:|name="twitter:)[^>]*>','',h)
h=re.sub(r"@import url\('https://fonts.googleapis.com/[^']+'\);",'',h)
h=h.replace('href="/pawsibly-innocent/','href="./').replace('src="/pawsibly-innocent/','src="./')
for n in ('lang.js','studio-audio.js','game-settings.js','game-fullscreen.js'):h=h.replace('src="/'+n,'src="./'+n)
h=h.replace('"/audio/','"./audio/')
# Keep IDs referenced by game.js, but make all website-only anchors inert.
h=re.sub(r'(<a\b[^>]*?)\s+href="[^"]*"([^>]*>)',r'\1\2',h)
# Preserve the website DOM, layout, settings, tutorial, strategy panel and result UI.
# Remove only website navigation and sharing; keep the header slot so geometry does not shift.
h=h.replace('<head>','<head><script>window.__MW_PORTABLE__=true;</script>',1)
h=h.replace('</head>','<style>#stageHome{visibility:hidden!important;pointer-events:none!important}#back,#shareResult,#musicCredit,.mw-settings-share{display:none!important}html[data-mw-portal-kind=crazygames] #mw-fullscreen-toggle{display:none!important}</style></head>')
assert 'portal-layout.css' not in h and 'portal-controls.js' not in h
assert 'id="roomStrategy"' in h and './game-settings.js' in h and './game-fullscreen.js' in h
p.write_text(h)
(game/'LICENSE-MUSIC.txt').write_text('Happy Clappy Loop — OwlishMedia, CC0 1.0. Source: https://opengameart.org/content/happy-clappy-loop\n')
# Standalone ZIP is a candidate, not a claim of completed platform SDK certification.
def pack(directory,name):
    zpath=out/name
    with zipfile.ZipFile(zpath,'w',zipfile.ZIP_DEFLATED) as z:
        for f in sorted(directory.rglob('*')):
            if f.is_file():z.write(f,f.relative_to(directory))
    with zipfile.ZipFile(zpath) as z:
        assert 'index.html' in z.namelist() and z.testzip() is None
    return {'file':name,'bytes':zpath.stat().st_size,'sha256':hashlib.sha256(zpath.read_bytes()).hexdigest()}
record=pack(game,'pawsibly-standalone-candidate.zip')
# Separate named Basic Launch and SDK-free GamePix candidates; neither needs private IDs.
for platform in ('crazygames','gamepix'):
    target=out/('standalone-'+platform)
    shutil.rmtree(target,ignore_errors=True)
    shutil.copytree(game,target,dirs_exist_ok=True)
    page=target/'index.html'; text=page.read_text()
    text=text.replace('<head>','<head><script>window.__MW_PORTAL_KIND__='+json.dumps(platform)+';document.documentElement.dataset.mwPortalKind=window.__MW_PORTAL_KIND__;</script>',1)
    page.write_text(text)
    pack(target,'pawsibly-'+platform+'-candidate.zip')
# Preserve the existing itch delivery model, which keeps saves and live updates.
itch=out/'itch-wrapper';itch.mkdir(exist_ok=True)
(itch/'index.html').write_text('''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pawsibly Innocent!</title><style>html,body,iframe{margin:0;width:100%;height:100%;border:0;display:block;overflow:hidden}</style><iframe title="Pawsibly Innocent!" src="https://morrowwish.vercel.app/pawsibly-innocent/?utm_source=itch&utm_medium=portal&utm_campaign=pawsibly-innocent-playtest" allow="fullscreen; autoplay" allowfullscreen></iframe></html>''')
wrapper=pack(itch,'pawsibly-itch-live-wrapper.zip')
(out/'build-manifest.json').write_text(json.dumps({'source':os.environ.get('SOURCE_SHA','unknown'),'packages':[record,wrapper],'status':'candidate; SDK/portal approval pending','sourceGameModified':False,'uiSource':'official single-screen.css and shared settings/fullscreen scripts; no portal layout override'},indent=2)+'\n')
print(record,wrapper)
