import hashlib,json,subprocess as sp,shutil
from pathlib import Path
out=Path('public/promo/cat-bond');out.mkdir(parents=True,exist_ok=True)
work=Path('.check/crazygames-current');work.mkdir(parents=True,exist_ok=True)
covers=Path('promotion/cat-bond-final-20261129')
hashes={'landscape':'d83d645783b0381e310e10ed1d4d2d8ccf0adce2b81ef4746f285a10ca5a22e6','portrait':'8dffaec4960c99c70fa862d054b98892f44e5805ff49da1cac7c3de3246ff0a7','square':'f7e55b7b687de90d944ae1339a62ba16443e2cc32e6f81fb18392ab7c1638b47'}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def ff(*a):sp.run(['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-y',*map(str,a)],check=True)
def probe(p):return json.loads(sp.check_output(['ffprobe','-v','error','-show_entries','stream=codec_type,width,height:format=duration,size','-of','json',str(p)]))
for name,h in hashes.items():
 p=covers/f'cover-{name}.jpg'
 assert sha(p)==h,(name,'cover hash mismatch')
 shutil.copyfile(p,out/p.name)
shape={'landscape':(1920,1080),'portrait':(1080,1620),'square':(800,800)}
for name,(w,h) in shape.items():
 v=probe(out/f'cover-{name}.jpg')['streams'][0];assert (v['width'],v['height'])==((800,1200) if name=='portrait' else (w,h))
plan=[('yard',1.2,.15),('map-walk',1.35,.15),('surprise',1.15,.1),('team-roles',1.2,.1),('skill-select',1.2,.1),('upgrade',1.1,.1),('battle-skill-q',1.55,.05),('battle-skill-e',1.5,.05),('battle-skill-q2',1.6,.05),('battle-skill-e2',1.5,.05),('duo',2.45,.35),('ssr-finisher',1.5,0),('ssr-capture',1.6,.2)]
proof={'kind':'recut-of-verified-SSR-capture-46346581917','sourceRun':46346581917,'coversVerified':True,'coverSha256':hashes,'videos':[]}
for aspect,name in [('wide','landscape'),('portrait','portrait')]:
 d=work/aspect
 t=json.loads((d/'timeline.json').read_text());p=t['proof']
 assert p['capture']['count']>0 and p['capture']['rarity']=='SSR' and p['capture']['visible']
 assert p['duo']['originalArt'] is True and p['duo']['cast'] and p['discovery']['earned']
 assert p['sourceCommit']=='b7cc30c8a9c51f3826c538aa673483720821bb3b'
 sc={x['name']:x for x in t['clips']};sc['ssr-finisher']={'start':sc['ssr-capture']['start']-3.15,'duration':3.15}
 w,h=shape[name];target=out/f'real-gameplay-{name}.mp4';tmp=work/f'encode-{name}';tmp.mkdir(exist_ok=True)
 vf=f'scale={w}:{h}:flags=bilinear,setsar=1,fps=30,format=yuv420p'; files=[]
 first=tmp/'cover.mp4';ff('-loop','1','-i',out/f'cover-{name}.jpg','-t','0.5','-an','-vf',f'scale={w}:{h},setsar=1,fps=30,format=yuv420p','-c:v','libx264','-preset','ultrafast','-crf','22','-threads','2',first);files.append(first)
 for i,(label,n,off) in enumerate(plan):
  s=sc[label];length=min(n,s['duration']-off-.12);assert length>.45
  o=tmp/f'{i:02}.mp4';ff('-ss',s['start']+off,'-i',d/'raw.webm','-t',length,'-an','-vf',vf,'-c:v','libx264','-preset','ultrafast','-crf','22','-threads','2',o);files.append(o)
 manifest=tmp/'list.txt';manifest.write_text(''.join("file '"+str(f.resolve())+"'\n" for f in files))
 ff('-f','concat','-safe','0','-i',manifest,'-c','copy','-movflags','+faststart',target)
 v=probe(target);streams=v['streams'];assert len(streams)==1 and streams[0]['codec_type']=='video' and (streams[0]['width'],streams[0]['height'])==(w,h)
 duration=float(v['format']['duration']);assert 15<=duration<=20 and target.stat().st_size<50_000_000
 proof['videos'].append(dict(name=name,width=w,height=h,duration=duration,bytes=target.stat().st_size,sha256=sha(target),audio=False,realSsr=True,originalDuo=True,scenes=[a[0] for a in plan]))
(work/'media-proof.json').write_text(json.dumps(proof,indent=2));print(json.dumps(proof))
