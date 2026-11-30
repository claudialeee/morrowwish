from pathlib import Path
from PIL import Image,ImageOps,ImageFilter,ImageDraw,ImageFont
import json,shutil,zipfile,hashlib,os
out=Path('.check/gamepix-handoff')
out.mkdir(parents=True,exist_ok=True)
games=[
('cat-bond','Cat Bond','Adventure / Simulation','Collect cats, explore five regions, find wild companions, and build bonds in a cozy garden. Choose a two-cat team, use skills or Auto Battle, and discover friendship stories.','Click or tap to explore and manage cats. Follow the tutorial; in combat move, attack, dodge and activate skills with keyboard or touch controls.','READY','promotion/crazygames-covers-approved-20261122/cover-landscape.jpg','promotion/crazygames-covers-approved-20261122/cover-square.jpg'),
('pawsibly-innocent','Pawsibly Innocent!','Puzzle / Stealth','Sneak through eight illustrated rooms and a daily challenge. Steal fish, avoid the owner, use yarn to distract them, and earn stars to unlock cats.','Tap a tile or use arrow keys. Collect at least three fish, then reach the cat flap. Toss yarn to distract the owner; collect all four fish and complete bonus challenges for three stars.','READY','', ''),
('tiny-town','No More Mondays: Tiny Town','Simulation / Strategy','Imagine a world where AI does the work and people have time to live. Build a little town, discover wishes and create your own meaningful tomorrow.','Tap or click choices and town activities. Discover wishes, combine wonders and explore illustrated adventures.','CANDIDATE','public/promo/tiny-town/cover-landscape.png','public/promo/tiny-town/cover-square.png'),
('elsewhere','Elsewhere','Adventure / Interactive Fiction','Explore illustrated alternate lives. Make choices, discover consequences and collect different endings in imaginative worlds.','Tap or click a world and choose your responses as the story unfolds. Replay to discover different paths and endings.','CANDIDATE','public/promo/elsewhere/cover-landscape.png','public/promo/elsewhere/cover-square.png'),
('flip-dash','Flip Dash','Arcade / Action','Flip gravity, dodge spikes and beat your best run in a quick one-tap arcade challenge.','Tap, click or use the on-screen controls to flip gravity and avoid obstacles.','CANDIDATE','public/promo/flip-dash/cover-landscape.png','public/promo/flip-dash/cover-square.png'),
('parcel-panic','Parcel Panic','Arcade / Puzzle','Sort parcels into matching delivery lanes, keep your streak and challenge your sorting skills.','Click or tap to sort parcels into the matching lane. Follow the in-game instructions.','CANDIDATE','public/promo/parcel-panic/cover-landscape.png','public/promo/parcel-panic/cover-square.png'),
('pocket-aquarium','Pocket Aquarium','Casual / Simulation','Match food to hungry fish and keep the water clean in a relaxing 60-second aquarium challenge.','Tap or click to feed fish the matching food and follow the aquarium instructions.','CANDIDATE','public/promo/pocket-aquarium/cover-landscape.png','public/promo/pocket-aquarium/cover-square.png'),
('starbell','Starbell Echoes','RPG / Adventure','Embark on a heartfelt cat fantasy adventure. Explore six lands, restore magical bells, meet companions and uncover the mystery of a forgotten past.','Follow the story, explore the map, talk to characters and use the on-screen or keyboard battle controls. Save and continue your adventure.','CANDIDATE','public/art/starbell-cover.webp','public/art/starbell-cover.webp'),
]
def cover(src,size):
 im=ImageOps.exif_transpose(Image.open(src)).convert('RGB')
 # Keep all original composition and lettering; extend edges only if aspect differs.
 iw,ih=im.size;tw,th=size
 fg=ImageOps.contain(im,size,Image.Resampling.LANCZOS)
 if fg.size==size:return fg
 bg=ImageOps.fit(im,size,Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(28))
 bg.paste(fg,((tw-fg.width)//2,(th-fg.height)//2))
 return bg
def icon(src):
 im=ImageOps.exif_transpose(Image.open(src)).convert('RGB')
 return ImageOps.fit(im,(256,256),Image.Resampling.LANCZOS)
rows=[]
for slug,title,genre,desc,controls,state,land,square in games:
 d=out/slug;d.mkdir(exist_ok=True)
 if slug=='pawsibly-innocent':
  for n in ['cover-1360x850.jpg','icon-256x256.jpg']:
   shutil.copy2(Path('.check/paws-existing/gamepix')/n,d/n)
 else:
  cover(land,(1360,850)).save(d/'cover-1360x850.jpg',quality=94,subsampling=0,optimize=True)
  icon(square).save(d/'icon-256x256.jpg',quality=95,subsampling=0,optimize=True)
 for n,expected in [('cover-1360x850.jpg',(1360,850)),('icon-256x256.jpg',(256,256))]:
  p=d/n
  with Image.open(p) as im:
   im.load();assert im.size==expected,(slug,n,im.size)
 url='https://morrowwish.vercel.app/'+slug+'/?platform=gamepix&delivery=hosted&lang=en'
 row={'slug':slug,'title':title,'suggested_category':genre,'description':desc,'controls':controls,'game_url':url if state=='READY' else None,'candidate_url':url if state!='READY' else None,'official_url':'https://morrowwish.vercel.app/'+slug+'/','hosted_status':state,'media_source':[land,square] if land else ['artifact 15355034380/gamepix'],'assets':{n:hashlib.sha256((d/n).read_bytes()).hexdigest() for n in ['cover-1360x850.jpg','icon-256x256.jpg']}}
 rows.append(row)
 (d/'listing.json').write_text(json.dumps(row,ensure_ascii=False,indent=2))
 (d/'listing.txt').write_text(title+'\n\nCategory: '+genre+'\n\nDescription:\n'+desc+'\n\nControls:\n'+controls+'\n\n'+('Verified Game URL: '+url if state=='READY' else 'Candidate only; do not replace an existing build or submit this URL before SDK and layout acceptance: '+url)+'\n')
(out/'manifest.json').write_text(json.dumps({'source_sha':os.environ.get('GITHUB_SHA'),'games':rows},ensure_ascii=False,indent=2))
sheet=Image.new('RGB',(1120,4*246),'#fff8ed');draw=ImageDraw.Draw(sheet)
for i,row in enumerate(rows):
 x=(i%2)*560;y=(i//2)*246;d=out/row['slug']
 draw.text((x+12,y+8),row['title'],fill='#41304a')
 im=Image.open(d/'cover-1360x850.jpg');im.thumbnail((350,218));sheet.paste(im,(x+12,y+25))
 im=Image.open(d/'icon-256x256.jpg');im.thumbnail((160,160));sheet.paste(im,(x+383,y+38))
sheet.save(out/'review.jpg',quality=93)
assert len(rows)==8 and len(list(out.glob('*/cover-1360x850.jpg')))==8
print('GAMEPIX MEDIA SIZE PASS',len(rows)*2)
