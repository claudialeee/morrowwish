from pathlib import Path
from PIL import Image,ImageDraw,ImageChops,ImageStat
import subprocess,json,hashlib,shutil,base64
P=Path;root=P('latest-release');v=root/'_verification';temp=P('visual-polish-tmp');temp.mkdir(exist_ok=True)
def ff(*a):subprocess.run(['ffmpeg','-v','error','-y',*map(str,a)],check=True)
def info(p):
    d=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(p)]));s=next(x for x in d['streams'] if x['codec_type']=='video')
    return {'dimensions':[s['width'],s['height']],'seconds':float(d['format']['duration']),'codec':s['codec_name'],'audio':any(x['codec_type']=='audio' for x in d['streams']),'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()}
def contact(paths,labels,f,w,h,cols):
    b=Image.new('RGB',(w*cols,(h+24)*((len(paths)+cols-1)//cols)),'#222222');d=ImageDraw.Draw(b)
    for i,(p,label) in enumerate(zip(paths,labels)):
        im=Image.open(p).convert('RGB');im.thumbnail((w-8,h-8));x=i%cols*w;y=i//cols*(h+24)
        b.paste(im,(x+(w-im.width)//2,y+(h-im.height)//2));d.text((x+4,y+h+2),label,fill='white')
    b.save(f,quality=81,optimize=True);f.with_suffix('.b64.txt').write_text(base64.b64encode(f.read_bytes()).decode())
raw=P('optimized-signature-duo/landscape/continuous.webm');reference=P('optimized-signature-duo/landscape/duo-real.png')
# Match actual recorded frame to the actual cinematic screenshot, not a wall-clock event timestamp.
ref=Image.open(reference).convert('RGB').resize((320,180),Image.Resampling.LANCZOS)
frames=temp/'scan';frames.mkdir(exist_ok=True);ff('-i',raw,'-vf','fps=8,scale=320:180',frames/'%04d.png')
ps=sorted(frames.glob('*.png'));assert ps
def distance(p):return sum(ImageStat.Stat(ImageChops.difference(ref,Image.open(p).convert('RGB'))).mean)/3
scores=[distance(p) for p in ps];best=min(range(len(ps)),key=lambda i:scores[i]);peak=best/8
# Find the 4.1s window maximizing resemblance to the real painting, with a minimum full-art hold.
window=33
quality=lambda i:sum(max(0,45-x) for x in scores[i:i+window])
i=max(range(max(1,len(ps)-window+1)),key=quality);start=i/8
assert scores[best]<25,('Raw recording never matches captured art',scores[best],peak)
assert sum(x<30 for x in scores[i:i+window])>=10,('Insufficient art hold',scores[best],start,peak)
first=temp/'first.mp4'
ff('-ss',start,'-i',raw,'-t','4.1','-an','-vf','fps=25','-c:v','libx264','-preset','fast','-crf','20','-pix_fmt','yuv420p',first)
old=root/'crazygames/real-gameplay-landscape.mp4';tail=temp/'tail.mp4'
ff('-ss','4.12','-i',old,'-an','-vf','fps=25','-c:v','libx264','-preset','fast','-crf','20','-pix_fmt','yuv420p',tail)
lst=temp/'concat.txt';lst.write_text("file '"+str(first.resolve())+"'\nfile '"+str(tail.resolve())+"'\n")
new=temp/'final.mp4';ff('-f','concat','-safe','0','-i',lst,'-c','copy','-movflags','+faststart',new)
m=info(new);assert m['dimensions']==[1920,1080] and 18<=m['seconds']<=20 and m['codec']=='h264' and not m['audio'];ff('-i',new,'-f','null','-')
# Verify from final encoded output itself; no screenshot inserted into video.
check=temp/'check';check.mkdir(exist_ok=True);ff('-i',new,'-vf','fps=8,scale=320:180','-t','4.1',check/'%04d.png')
finalScores=[distance(p) for p in sorted(check.glob('*.png'))];assert sum(x<30 for x in finalScores)>=10,('Final encode art hold too short',min(finalScores))
shutil.copy2(new,old);shutil.copy2(new,root/'itch/gameplay-preview.mp4');shutil.copy2(first,v/'signature-landscape/duo-real.mp4')
sheet=temp/'sheet';sheet.mkdir(exist_ok=True);ff('-i',new,'-vf','fps=1,scale=480:-2','-frames:v','20',sheet/'%02d.jpg')
ps=sorted(sheet.glob('*.jpg'));contact(ps,[f'{i}s' for i in range(len(ps))],v/'preview-landscape-frames.jpg',420,236,3)
# Restore the complete previous alternate slot coverage using only newly captured real screenshots.
# Native 9:16 screenshots come from the latest exact viewport QA, not a cropped 2:3 recording.
alternates=[
 ('output/latest-refined/landscape/capture.png','landscape-promo-capture.jpg',(1920,1080)),
 ('output/latest-refined/landscape/real-exploration.png','landscape-promo-real-exploration.jpg',(1920,1080)),
 ('latest-qa/viewport/vertical-exploration.png','portrait-promo-exploration.jpg',(1080,1920)),
 ('latest-qa/viewport/vertical-companions.png','portrait-promo-companions.jpg',(1080,1920)),
 ('output/latest-refined/landscape/capture.png','widescreen-capture.jpg',(1280,720)),
 ('output/latest-refined/landscape/catdex.png','widescreen-catdex.jpg',(1280,720)),
 ('output/latest-refined/landscape/workshop.png','widescreen-workshop.jpg',(1280,720))]
extra=[]
for src,n,wh in alternates:
    p=root/'y8/alternates'/n;p.parent.mkdir(exist_ok=True)
    im=Image.open(src).convert('RGB');assert im.width*wh[1]==im.height*wh[0];im.resize(wh,Image.Resampling.LANCZOS).save(p,quality=94,optimize=True)
    assert Image.open(p).size==wh and p.stat().st_size<5_000_000
    extra.append({'file':str(p.relative_to(root)),'dimensions':list(wh),'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()})
# Supply separate authentic duo and SSR evidence for Y8 without falsely labelling the edited preview a continuous take.
for o in ['landscape','portrait']:
    for n in ['duo-real.mp4','ssr-combat.mp4','ssr-earned.mp4']:
        src=v/('signature-'+o)/n;dst=root/'y8/alternates'/('actual-'+o+'-'+n);shutil.copy2(src,dst);ff('-i',dst,'-f','null','-')
        extra.append({'file':str(dst.relative_to(root)),**info(dst)})
    for n in ['duo-real.png','ssr-discovery.png','ssr-earned.png']:
        src=v/('signature-'+o)/n;dst=root/'itch/screenshots'/('actual-'+o+'-'+n);shutil.copy2(src,dst)
        extra.append({'file':str(dst.relative_to(root)),'dimensions':list(Image.open(dst).size),'bytes':dst.stat().st_size,'sha256':hashlib.sha256(dst.read_bytes()).hexdigest()})
paths=[root/x['file'] for x in extra if x['file'].endswith(('.jpg','.png'))]
contact(paths,[str(p.relative_to(root)) for p in paths],v/'supplemental-images.jpg',360,300,3)
status=json.loads(P('LATEST-RELEASE-STATUS.json').read_text());assert status['technicalPass']
for x in status['videos']:
    if x['file']==str(old.relative_to(root)):x.update(m)
status['landscapeRecut']={'rawSource':str(raw),'reference':str(reference),'start':start,'bestMatchTime':peak,'bestDistance':scores[best],'matchingFramesAt8fps':sum(x<30 for x in finalScores),'verifiedRealFootage':True}
status['additionalMedia']=extra
status['status']='Technical QA passed — final visual review of corrected landscape and supplemental media pending'
status['visualApproved']=False
for p in [P('LATEST-RELEASE-STATUS.json'),v/'final-verification.json']:p.write_text(json.dumps(status,indent=2)+'\n')
shutil.rmtree(temp)
print(json.dumps(status['landscapeRecut'],indent=2))
