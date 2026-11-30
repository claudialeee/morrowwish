#!/usr/bin/env python3
from pathlib import Path
from PIL import Image,ImageDraw
import json,hashlib,subprocess,shutil,zipfile,base64,sys
P=Path;root=P('latest-release');root.mkdir(exist_ok=True);verify=root/'_verification';verify.mkdir(exist_ok=True)
inv=json.loads(P('inventory.json').read_text());pin=inv['sourceCommit'];patch=inv['viewportPatch']
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
def read(f):return json.loads(P(f).read_text())
def cp(s,d):
    s=P(s);d=root/d;d.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(s,d);return d
def image(s,d,wh=None):
    s=P(s);f=root/d;f.parent.mkdir(parents=True,exist_ok=True)
    im=Image.open(s).convert('RGB')
    if wh and im.size!=wh:
        assert im.width*wh[1]==im.height*wh[0],str(s)
        im=im.resize(wh,Image.Resampling.LANCZOS)
    im.save(f,quality=94,optimize=True) if f.suffix=='.jpg' else im.save(f,optimize=True)
    return f
def ff(*a):subprocess.run(['ffmpeg','-v','error','-y',*map(str,a)],check=True)
def video(f):
    d=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(f)]))
    s=next(x for x in d['streams'] if x['codec_type']=='video')
    return {'dimensions':[s['width'],s['height']],'seconds':float(d['format']['duration']),'codec':s['codec_name'],'audio':any(x['codec_type']=='audio' for x in d['streams']),'bytes':f.stat().st_size,'sha256':sha(f)}
zips=[];errors=[]
for platform in ['gamepix','y8','gamedistribution','itch']:
    rep=read('output/'+platform+'-build-report.json');assert rep['sourceCommit']==pin
    suffix='awaiting-sdk-id' if rep['awaitingSdkId'] else 'candidate'
    src=P('output')/f'cat-bond-{platform}-{suffix}.zip'
    dest=cp(src,platform+'/'+('internal-standalone-backup.zip' if platform=='itch' else src.name))
    assert sha(dest)==rep['sha256']
    with zipfile.ZipFile(dest) as z:
        assert z.testzip() is None
        names=z.namelist();assert 'index.html' in names and 'js/battle-draw.js' in names
        assert z.read('js/vfx.js')==(P('source-overlay/public/cat-bond/js/vfx.js')).read_bytes()
        assert json.loads(z.read('release-build.json'))['sourceCommit']==pin
        art=[n for n in names if n.startswith('assets/mobile-portrait/duo/') and n.endswith('.webp')]
        assert len(art)==63 and all(z.read(n)==(P('source/public/cat-bond')/n).read_bytes() for n in art)
        # Every unadapted latest JS file is bit-identical; relative-path changes are explicit.
        for n in ['js/battle.js','js/battle-draw.js','js/skills.js','js/ui.js','js/world.js','js/duo-premium.js','js/raising.js','js/skill-fx.js','js/i18n.js']:
            expected=(P('source/public/cat-bond')/n).read_text().replace('/cat-bond/assets/','assets/').encode()
            assert z.read(n)==expected,n
    cp(P('output')/(platform+'-build-report.json'),'_verification/'+platform+'-build-report.json')
    zips.append({'file':str(dest.relative_to(root)),'sha256':sha(dest),'bytes':dest.stat().st_size,'portraitArtExact':63,'crcPass':True,'awaitingSdkId':rep['awaitingSdkId']})
# Art is unchanged from the inspected original art; do not redraw or crop again.
for f in ['crazygames/cover-landscape.png','crazygames/cover-portrait.png','crazygames/cover-square.png','gamepix/icon.png','gamedistribution/square.png','gamedistribution/card.png','gamedistribution/small.png','itch/cover-candidate.jpg']:
    cp(P('release-media')/f,f)
status={'sourceCommit':pin,'catBondCommit':inv['catBondCommit'],'patch':patch,'archives':zips,'latestSourceIntegrity':True,'status':'HOLD — actual QA and visual review required','technicalPass':False,'visualApproved':False,'portalSaved':False,'productionModified':False}
def save():
    text=json.dumps(status,indent=2)+'\n';(verify/'final-verification.json').write_text(text);P('LATEST-RELEASE-STATUS.json').write_text(text)
save()
if '--build-only' in sys.argv:sys.exit(0)
for path,name in [('latest-qa/viewport/report.json','viewport-report.json'),('latest-qa/standalone/standalone-qa.json','standalone-report.json'),('latest-qa/live-check/report.json','live-parity.json'),('output/latest-refined/capture-report.json','capture-report.json'),('latest-signature/report.json','signature-report.json')]:
    if P(path).exists():cp(path,'_verification/'+name)
try:
    viewport=read('latest-qa/viewport/report.json');standalone=read('latest-qa/standalone/standalone-qa.json')
    assert viewport['pass'] and len(viewport['tests'])==6,'six viewport QA failed'
    assert standalone['pass'] and len(standalone['tests'])==3,'exact ZIP capture/save QA failed'
    status['viewportQA']=True;status['standaloneQA']=True
    status['ringRegression']=True
    status['viewportReuse']='Prior exact unchanged layout/camera; patch affects only combat ring expiration. New exact ZIP capture/save rerun.'
    cap=read('output/latest-refined/capture-report.json');assert cap['sourceCommit']==pin
    assert len(cap['captures'])==2 and all(c['complete'] and not c['errors'] and not c['failedActions'] and c.get('fed') and c.get('duoPlay') for c in cap['captures']),'fresh gameplay capture did not pass'
    src=P('output/latest-refined')
    for s,d in [('gamepix-portrait-garden','gamepix/portrait.jpg'),('y8-standard-garden','y8/standard.jpg'),('y8-standard-companions','y8/game-card.jpg')]:
        image(P('latest-qa/viewport')/(s+'.png'),d)
    image('latest-qa/standalone/desktop-garden.png','gamepix/landscape.jpg',(1280,720))
    image('latest-qa/viewport/vertical-garden.png','y8/portrait-promo.jpg',(1080,1920))
    image(src/'landscape/two-cat-garden.png','y8/landscape-promo.jpg',(1920,1080))
    image(src/'landscape/duo.png','y8/widescreen.jpg',(1280,720))
    for s in ['two-cat-garden','capture','duo','teaser','catdex','workshop','real-exploration','active-battle']:
        image(src/'landscape'/(s+'.png'),'itch/screenshots/'+s+'.jpg',(1280,720))
    y8=cp(src/'landscape/refined-continuous.mp4','y8/continuous.mp4');m=video(y8)
    assert m['dimensions']==[1920,1080] and m['seconds']>=15 and m['bytes']<=50_000_000 and not m['audio']
    ff('-i',y8,'-f','null','-')
    status['y8Continuous']=m
    sig=read('latest-signature/report.json');assert sig['sourceCommit']==pin and sig['pass'],'genuine new duo and SSR capture incomplete'
    vids=[]
    for orient,wh in [('landscape',(1920,1080)),('portrait',(1080,1620))]:
        r=read(P('latest-signature')/(orient+'-report.json'))
        assert r['complete'] and not r['errors'] and not r['failedRequests']
        assert r['duo']['uses']>=1 and r['duo']['layout']['originalArt'] and not r['duo']['layout']['actorFallback']
        assert r['duo']['layout']['source']==('63-native-portrait-painted-storyboards' if orient=='portrait' else '63-original-painted-storyboards')
        assert r['ssr']['owned']['rarity']=='SSR' and r['ssr']['after']>r['ssr']['before']
        for n in ['duo-real.png','ssr-discovery.png','ssr-combat.png','ssr-earned.png','duo-real.mp4','ssr-combat.mp4','ssr-earned.mp4']:
            cp(P('latest-signature')/orient/n,'_verification/signature-'+orient+'/'+n)
        marks={x['name']:x['at'] for x in next(c for c in cap['captures'] if c['name']==orient)['marks']}
        temp=verify/'temp';temp.mkdir(exist_ok=True);clips=[]
        def clip(file,start,dur):
            p=temp/(orient+'-'+str(len(clips))+'.mp4');ff('-ss',max(0,start),'-i',file,'-t',dur,'-an','-vf','fps=25','-c:v','libx264','-preset','fast','-crf','21','-pix_fmt','yuv420p',p)
            assert video(p)['dimensions']==list(wh);clips.append(p.resolve())
        for filename,start,dur in [('duo-real.mp4',0,4.1)]:clip(P('latest-signature')/orient/filename,start,dur)
        raw=src/orient/'continuous.webm'
        for key,dur in [('two-cat-garden',2.0),('teaser',2.0),('workshop',1.8),('real-exploration',2.4)]:clip(raw,marks[key]-.15,dur)
        clip(P('latest-signature')/orient/'ssr-combat.mp4',0,3.0)
        clip(P('latest-signature')/orient/'ssr-earned.mp4',0,3.4)
        lst=temp/(orient+'.txt');lst.write_text('\n'.join("file '"+str(f)+"'" for f in clips))
        f=root/'crazygames'/('real-gameplay-'+orient+'.mp4')
        ff('-f','concat','-safe',0,'-i',lst,'-c','copy','-movflags','+faststart',f)
        meta=video(f);assert meta['dimensions']==list(wh) and 18<=meta['seconds']<=20 and not meta['audio'] and meta['codec']=='h264'
        ff('-i',f,'-f','null','-');vids.append({'file':str(f.relative_to(root)),**meta,'duo':r['duo'],'ssr':r['ssr']})
        if orient=='landscape':cp(f,'itch/gameplay-preview.mp4')
        frames=temp/(orient+'-frames');frames.mkdir(exist_ok=True)
        ff('-i',f,'-vf','fps=1,scale=480:-2','-frames:v','20',frames/'%02d.jpg')
        paths=sorted(frames.glob('*.jpg'));w,h=(420,236) if orient=='landscape' else (260,390);cols=3 if orient=='landscape' else 4
        board=Image.new('RGB',(w*cols,(h+24)*((len(paths)+cols-1)//cols)),'#222222');draw=ImageDraw.Draw(board)
        for i,p in enumerate(paths):
            im=Image.open(p).convert('RGB');im.thumbnail((w-8,h-8));x=i%cols*w;y=i//cols*(h+24);board.paste(im,(x+(w-im.width)//2,y+(h-im.height)//2));draw.text((x+4,y+h+4),f'{i}s',fill='white')
        p=verify/('preview-'+orient+'-frames.jpg');board.save(p,quality=79,optimize=True);p.with_suffix('.b64.txt').write_text(base64.b64encode(p.read_bytes()).decode())
    shutil.rmtree(verify/'temp',ignore_errors=True)
    specs={'crazygames/cover-landscape.png':(1920,1080),'crazygames/cover-portrait.png':(800,1200),'crazygames/cover-square.png':(800,800),'y8/standard.jpg':(760,570),'y8/game-card.jpg':(760,570),'y8/widescreen.jpg':(1280,720),'y8/landscape-promo.jpg':(1920,1080),'y8/portrait-promo.jpg':(1080,1920),'gamepix/landscape.jpg':(1280,720),'gamepix/portrait.jpg':(720,1280),'gamepix/icon.png':(512,512),'gamedistribution/square.png':(512,512),'gamedistribution/card.png':(512,384),'gamedistribution/small.png':(200,120)}
    images=[]
    for n,wh in specs.items():
        f=root/n;im=Image.open(f);assert im.size==wh;im.verify();assert f.stat().st_size<5_000_000;images.append({'file':n,'dimensions':list(wh),'bytes':f.stat().st_size,'sha256':sha(f)})
    paths=[root/x for x in specs]+sorted((root/'itch/screenshots').glob('*.jpg'));w,h=360,300;cols=3
    board=Image.new('RGB',(w*cols,(h+26)*((len(paths)+cols-1)//cols)),'#222222');d=ImageDraw.Draw(board)
    for i,p in enumerate(paths):
        im=Image.open(p).convert('RGB');im.thumbnail((w-8,h-8));x=i%cols*w;y=i//cols*(h+26);board.paste(im,(x+(w-im.width)//2,y+(h-im.height)//2));d.text((x+4,y+h+4),str(p.relative_to(root)),fill='white')
    f=verify/'platform-images.jpg';board.save(f,quality=78,optimize=True);f.with_suffix('.b64.txt').write_text(base64.b64encode(f.read_bytes()).decode())
    status.update(technicalPass=True,images=images,videos=vids,controlledSsrEncounter=True,status='Technical QA passed — visual and signed-in portal checks pending',sdkGate={p:next(x['awaitingSdkId'] for x in zips if x['file'].startswith(p+'/')) for p in ['y8','gamedistribution']})
except Exception as e:
    status['failure']=str(e);status['status']='HOLD — failed or incomplete actual evidence'
finally:save()
if not status['technicalPass']:raise SystemExit(status.get('failure','Incomplete'))
