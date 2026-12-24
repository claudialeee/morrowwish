from pathlib import Path
from PIL import Image,ImageOps,ImageFilter,ImageDraw,ImageFont
import json,shutil,zipfile,hashlib,os,io
import cairosvg
out=Path('.check/gamepix-handoff')
out.mkdir(parents=True,exist_ok=True)
games=[
('cat-bond','Cat Bond','Adventure / Simulation','Collect cats, explore five regions, find wild companions, and build bonds in a cozy garden. Choose a two-cat team, use skills or Auto Battle, and discover friendship stories.','Click or tap to explore and manage cats. Follow the tutorial; in combat move, attack, dodge and activate skills with keyboard or touch controls.','READY','promotion/crazygames-covers-approved-20261122/cover-landscape.jpg','promotion/crazygames-covers-approved-20261122/cover-square.jpg'),
('pawsibly-innocent','Pawsibly Innocent!','Puzzle / Stealth','Sneak through eight illustrated rooms and a daily challenge. Steal fish, avoid the owner, use yarn to distract them, and earn stars to unlock cats.','Tap a tile or use arrow keys. Collect at least three fish, then reach the cat flap. Toss yarn to distract the owner; collect all four fish and complete bonus challenges for three stars.','READY','', ''),
('tiny-town','No More Mondays: Tiny Town','Simulation / Strategy','Imagine a world where AI does the work and people have time to live. Build a little town, discover wishes and create your own meaningful tomorrow.','Tap or click choices and town activities. Discover wishes, combine wonders and explore illustrated adventures.','CANDIDATE','public/art/tiny-town-scene.svg','public/art/tiny-town-scene.svg'),
('elsewhere','Elsewhere','Adventure / Interactive Fiction','Explore illustrated alternate lives. Make choices, discover consequences and collect different endings in imaginative worlds.','Tap or click a world and choose your responses as the story unfolds. Replay to discover different paths and endings.','CANDIDATE','public/art/elsewhere-scene.svg','public/art/elsewhere-scene.svg'),
('flip-dash','Flip Dash','Arcade / Action','Flip gravity, dodge spikes and beat your best run in a quick one-tap arcade challenge.','Tap, click or use the on-screen controls to flip gravity and avoid obstacles.','CANDIDATE','public/art/flip-dash-watercolor.svg','public/art/flip-dash-watercolor.svg'),
('parcel-panic','Parcel Panic','Arcade / Puzzle','Sort parcels into matching delivery lanes, keep your streak and challenge your sorting skills.','Click or tap to sort parcels into the matching lane. Follow the in-game instructions.','CANDIDATE','public/art/parcel-panic-watercolor.svg','public/art/parcel-panic-watercolor.svg'),
('pocket-aquarium','Pocket Aquarium','Casual / Simulation','Match food to hungry fish and keep the water clean in a relaxing 60-second aquarium challenge.','Tap or click to feed fish the matching food and follow the aquarium instructions.','CANDIDATE','public/art/pocket-aquarium-watercolor.svg','public/art/pocket-aquarium-watercolor.svg'),
('starbell','Starbell Echoes','RPG / Adventure','Embark on a heartfelt cat fantasy adventure. Explore six lands, restore magical bells, meet companions and uncover the mystery of a forgotten past.','Follow the story, explore the map, talk to characters and use the on-screen or keyboard battle controls. Save and continue your adventure.','CANDIDATE','public/art/starbell-cover.webp','public/art/starbell-cover.webp'),
]
def read_art(src):
 if str(src).endswith('.svg'):
  return Image.open(io.BytesIO(cairosvg.svg2png(url=str(src),output_width=1920))).convert('RGB')
 return ImageOps.exif_transpose(Image.open(src)).convert('RGB')
def cover(src,size):
 im=read_art(src)
 # Keep all original composition and lettering; extend edges only if aspect differs.
 iw,ih=im.size;tw,th=size
 fg=ImageOps.contain(im,size,Image.Resampling.LANCZOS)
 if fg.size==size:return fg
 bg=ImageOps.fit(im,size,Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(28))
 bg.paste(fg,((tw-fg.width)//2,(th-fg.height)//2))
 return bg
def title_cover(im,title,slug):
 # Distinct readable title, no obsolete screenshots or legacy branding.
 # Keep original art intact and use a compact footer above the bottom safe edge.
 im=im.convert('RGBA');layer=Image.new('RGBA',im.size);d=ImageDraw.Draw(layer)
 palette={'tiny-town':('#405d4e','#fdf3d9'),'elsewhere':('#493653','#fff2d8'),'flip-dash':('#34576c','#f9f2da'),'parcel-panic':('#655247','#fff4df'),'pocket-aquarium':('#305e66','#f7f6db'),'starbell':('#65455b','#fff4de')}
 ink,paper=palette[slug];text=title
 fontpath='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
 size=72 if len(title)<23 else 52
 f=ImageFont.truetype(fontpath,size)
 while d.textbbox((0,0),text,font=f)[2]>1260:
  size-=2;f=ImageFont.truetype(fontpath,size)
 box=d.textbbox((0,0),text,font=f);width=box[2]-box[0];height=box[3]-box[1]
 x=(1360-width)//2;y=850-112
 d.rounded_rectangle((x-36,y-18,x+width+36,y+height+30),radius=22,fill=paper,outline=ink,width=3)
 d.text((x,y-box[1]),text,font=f,fill=ink)
 return Image.alpha_composite(im,layer).convert('RGB')
def icon(src):
 im=read_art(src)
 return ImageOps.fit(im,(256,256),Image.Resampling.LANCZOS)
rows=[]
for slug,title,genre,desc,controls,state,land,square in games:
 d=out/slug;d.mkdir(exist_ok=True)
 if slug=='pawsibly-innocent':
  for n in ['cover-1360x850.jpg','icon-256x256.jpg']:
   shutil.copy2(Path('.check/paws-existing/gamepix')/n,d/n)
 else:
  im=cover(land,(1360,850))
  if slug not in ('cat-bond','pawsibly-innocent'): im=title_cover(im,title,slug)
  im.save(d/'cover-1360x850.jpg',quality=94,subsampling=0,optimize=True)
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
