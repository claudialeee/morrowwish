/* Cat Bond VIP: breed features painted onto the watercolour kitten (ears, tail, coat, ruff, collar, eyes).
   Runs once per breed on the 110x130 frame; the original painting stays the base layer. */
(function(){
'use strict';
const TAU=Math.PI*2;
// Anatomy of the three source paintings, in frame pixels.
const A=[
 {earL:{tip:[33,42],root:[42,56]},earR:{tip:[82,22],root:[80,37]},head:[70,57,26,24],muzzle:[77,59],eyes:[],
  forehead:[70,40],chest:[70,101],body:[66,103,25,19],paws:[[56,119],[80,119]],
  tail:{tip:[16,70],mid:[22,88],root:[36,108]},neck:[68,79],cheekL:[46,68],cheekR:[96,60],charm:[83,84]},
 {earL:{tip:[33,26],root:[43,43]},earR:{tip:[75,12],root:[74,29]},head:[70,50,28,25],muzzle:[76,56],eyes:[[58,52,5.5]],
  forehead:[70,33],chest:[68,96],body:[66,101,25,21],paws:[[70,119],[86,118]],
  tail:{tip:[16,78],mid:[23,93],root:[40,110]},neck:[72,73],cheekL:[43,62],cheekR:[98,53],charm:[76,78]},
 {earL:{tip:[25,23],root:[38,41]},earR:{tip:[73,9],root:[73,27]},head:[66,50,30,26],muzzle:[75,57],eyes:[[58,50,6.5],[83,44,5.5]],
  forehead:[66,31],chest:[64,93],body:[62,101,26,23],paws:[[60,119],[82,119]],
  tail:{tip:[14,90],mid:[22,96],root:[40,108]},neck:[66,73],cheekL:[36,62],cheekR:[96,53],charm:[67,77]}
];
// ears · tail · coat marks · ruff 0-3 · build · collar colour · charm · eye colour
const F={
 tangyuan:{ears:'norm',tail:'norm',coat:['mackerel'],ruff:0,collar:['#e0504a','bell']},
 doudou:{ears:'norm',tail:'rings',coat:['mackerel-bold','mbrow'],ruff:0,collar:['#5f9a57','leaf']},
 xiaohui:{ears:'norm',tail:'plume',coat:['smoke'],ruff:1,collar:['#7f9fd6','bow'],eyes:'#7fb37a'},
 moqiu:{ears:'big',tail:'whip',coat:['sheen'],ruff:0,collar:['#f2c14e','fish'],eyes:'#e8b53a'},
 nainai:{ears:'round',tail:'plume',coat:['blush'],ruff:1,collar:['#8fc6e6','snow']},
 nietu:{ears:'norm',tail:'pom',coat:['soft-tabby'],ruff:0,build:'cobby',collar:['#f29bb2','heart']},
 niuniu:{ears:'norm',tail:'norm',coat:['bib','blaze','socks'],ruff:0,collar:['#e15b5b','bell'],eyes:'#9ccf6a'},
 sanhua:{ears:'norm',tail:'norm',coat:['calico'],ruff:0,collar:['#79b86b','clover']},
 lixiao:{ears:'tall',tail:'whip',coat:['bib','socks'],ruff:0,build:'slender',collar:['#2f2a36','bowtie'],eyes:'#e3c35a'},
 lanbao:{ears:'round',tail:'thick',coat:['plush'],ruff:0,build:'cobby',collar:['#f2cf64','star'],eyes:'#d98c3c'},
 dundun:{ears:'norm',tail:'plume',coat:['shaded','eyeliner'],ruff:1,collar:['#b9a6e6','gem'],eyes:'#5fae7a'},
 yunduo:{ears:'norm',tail:'plume',coat:['points-soft'],ruff:2,collar:['#8fc6e6','heart']},
 zherdd:{ears:'fold',tail:'thick',coat:['soft-tabby'],ruff:0,build:'cobby',collar:['#f0b48c','bell'],eyes:'#d8a03c'},
 qisi:{ears:'norm',tail:'norm',coat:['bib','socks','mackerel'],ruff:0,collar:['#f2cf64','cheese']},
 duanduan:{ears:'norm',tail:'pom',coat:['soft-tabby'],ruff:0,build:'short',collar:['#f29bb2','flower']},
 jinjc:{ears:'norm',tail:'plume',coat:['shaded','eyeliner'],ruff:1,collar:['#8a6fb8','coin']},
 xianluo:{ears:'big',tail:'whip',coat:['points'],ruff:0,build:'slender',collar:['#4a6fd0','gem']},
 yinghua:{ears:'norm',tail:'plume',coat:['petals','blush'],ruff:1,collar:['#f29bb2','flower']},
 senlin:{ears:'tufts',tail:'plume-rings',coat:['mackerel'],ruff:3,build:'large',collar:['#a8553f','acorn'],eyes:'#c9b03c'},
 youling:{ears:'norm',tail:'wisp',coat:['mist'],ruff:1,collar:['#a8dcc0','orb'],eyes:'#c9a6ff'},
 nuowei:{ears:'tufts',tail:'plume',coat:['mackerel-soft'],ruff:3,build:'large',collar:['#d0742e','leaf'],eyes:'#8fbf5a'},
 baomao:{ears:'small',tail:'rings',coat:['rosettes'],ruff:0,build:'slender',collar:['#3f8f6a','paw'],eyes:'#9fbf3a'},
 jinwu:{ears:'flame',tail:'flame',coat:['flame'],ruff:1,collar:['#ffcf5a','sun']},
 yuelian:{ears:'norm',tail:'plume',coat:['moon','shimmer'],ruff:2,collar:['#b9a6e6','moon']},
 xingchen:{ears:'big',tail:'plume',coat:['stars','sheen'],ruff:0,collar:['#e8c86a','star'],eyes:'#ffd36b'},
 abi:{ears:'big',tail:'whip',coat:['ticked','mbrow'],ruff:0,build:'slender',collar:['#3f8f6a','gem'],eyes:'#c9a03c'},
 meidu:{ears:'curl',tail:'rings',coat:['swirl'],ruff:0,collar:['#e15b5b','heart'],eyes:'#6fae6a'},
 xuewa:{ears:'norm',tail:'norm',coat:['points','socks','blaze'],ruff:0,collar:['#8fc6e6','bell']},
 mengmai:{ears:'round',tail:'whip',coat:['sheen'],ruff:0,build:'slender',collar:['#e8bb68','coin'],eyes:'#d9902c'},
 fanmao:{ears:'norm',tail:'thick',coat:['van'],ruff:0,collar:['#f08f7e','shell']},
 bosi:{ears:'round',tail:'plume',coat:['blush'],ruff:3,build:'cobby',collar:['#f29bb2','bow'],eyes:'#d98c3c'},
 wumao:{ears:'big',tail:'whip',coat:['wrinkles','blush'],ruff:0,build:'slender',collar:['#8a6fb8','gem'],eyes:'#7fbf9a'}
};
function seeded(id){let h=2166136261;for(const c of id)h=Math.imul(h^c.charCodeAt(0),16777619);
 return()=>{h=Math.imul(h^(h>>>15),2246822507);h=Math.imul(h^(h>>>13),3266489909);return((h^=h>>>16)>>>0)/4294967296;};}
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const rgba=(c,a)=>'rgba('+c.map(v=>Math.round(Math.max(0,Math.min(255,v)))).join(',')+','+a+')';
const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
const lerp=(p,q,k)=>[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k];
function sample(data,x,y){let r=0,g=0,b=0,n=0;
 for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const i=((Math.round(y)+dy)*110+Math.round(x)+dx)*4;
  if(i<0||i>=data.length||data[i+3]<200)continue;r+=data[i];g+=data[i+1];b+=data[i+2];n++;}
 return n?[r/n,g/n,b/n]:[200,170,140];}
function wash(c,x,y,rx,ry,col,a,rot=0){c.save();c.translate(x,y);c.rotate(rot);c.scale(1,ry/rx);
 const g=c.createRadialGradient(0,0,0,0,0,rx);g.addColorStop(0,rgba(col,a));g.addColorStop(.62,rgba(col,a*.72));g.addColorStop(1,rgba(col,0));
 c.fillStyle=g;c.beginPath();c.arc(0,0,rx,0,TAU);c.fill();c.restore();}
function erase(c,x,y,r){c.save();c.globalCompositeOperation='destination-out';
 const g=c.createRadialGradient(x,y,r*.45,x,y,r);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(1,'rgba(0,0,0,0)');
 c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.restore();}
// Soft, slightly bent fur strokes radiating from a point.
function tuft(c,R,x,y,ang,len,w,col,a,n,spread){c.save();c.lineCap='round';
 for(let i=0;i<n;i++){const t=ang+(R()-.5)*spread,l=len*(.65+R()*.6),bend=(R()-.5)*.6;
  const ex=x+Math.cos(t)*l,ey=y+Math.sin(t)*l,mx=x+Math.cos(t+bend)*l*.55,my=y+Math.sin(t+bend)*l*.55;
  c.strokeStyle=rgba(col,a*(.6+R()*.5));c.lineWidth=w*(.55+R()*.6);
  c.beginPath();c.moveTo(x+(R()-.5)*2,y+(R()-.5)*2);c.quadraticCurveTo(mx,my,ex,ey);c.stroke();}
 c.restore();}
function stroke(c,pts,col,a,w){c.save();c.lineCap='round';c.lineJoin='round';c.strokeStyle=rgba(col,a);c.lineWidth=w;
 c.beginPath();c.moveTo(pts[0][0],pts[0][1]);
 for(let i=1;i<pts.length-1;i++){const m=lerp(pts[i],pts[i+1],.5);c.quadraticCurveTo(pts[i][0],pts[i][1],m[0],m[1]);}
 const l=pts[pts.length-1];c.lineTo(l[0],l[1]);c.stroke();c.restore();}
function atop(c,fn){c.save();c.globalCompositeOperation='source-atop';fn();c.restore();}
function inEllipse(R,[cx,cy,rx,ry],k=.85){const a=R()*TAU,r=Math.sqrt(R())*k;return[cx+Math.cos(a)*rx*r,cy+Math.sin(a)*ry*r];}

function charm(c,x,y,type,col,s=1){
 const C=hex(col),hi=rgba(mix(C,[255,255,255],.55),.9),dk=rgba(mix(C,[60,40,50],.45),.95);
 c.save();c.translate(x,y);c.scale(s,s);c.lineWidth=.8;c.shadowColor="rgba(255,250,235,.95)";c.shadowBlur=2.2*s;c.strokeStyle=dk;c.fillStyle=rgba(C,1);
 const P=()=>{c.fill();c.stroke();};c.beginPath();
 switch(type){
  case 'bell':c.arc(0,.6,3.2,0,TAU);P();c.fillStyle=dk;c.beginPath();c.arc(0,1.7,.75,0,TAU);c.fill();break;
  case 'heart':c.moveTo(0,3.4);c.bezierCurveTo(-4.6,0,-2.6,-3.6,0,-1.3);c.bezierCurveTo(2.6,-3.6,4.6,0,0,3.4);P();break;
  case 'star':for(let i=0;i<10;i++){const r=i%2?1.6:3.8,a=-Math.PI/2+i*Math.PI/5;c.lineTo(Math.cos(a)*r,Math.sin(a)*r+.6);}c.closePath();P();break;
  case 'moon':c.arc(0,.6,3.4,.6,TAU-.6);c.arc(1.7,-.4,2.7,TAU-.9,.9,true);c.closePath();P();break;
  case 'leaf':c.moveTo(0,-3);c.quadraticCurveTo(3.8,0,0,3.6);c.quadraticCurveTo(-3.8,0,0,-3);P();c.beginPath();c.moveTo(0,-2.4);c.lineTo(0,3);c.stroke();break;
  case 'clover':for(const [dx,dy] of [[0,-1.6],[-1.7,.4],[1.7,.4]]){c.moveTo(dx+1.6,dy);c.arc(dx,dy,1.6,0,TAU);}P();break;
  case 'gem':c.moveTo(0,-3);c.lineTo(3,0);c.lineTo(0,3.6);c.lineTo(-3,0);c.closePath();P();break;
  case 'fish':c.ellipse(-.5,.5,3,1.9,0,0,TAU);c.moveTo(2.2,.5);c.lineTo(4,-1.2);c.lineTo(4,2.2);c.closePath();P();break;
  case 'flower':for(let i=0;i<5;i++){const a=i*TAU/5;c.moveTo(Math.cos(a)*2+1.4,Math.sin(a)*2+.4);c.arc(Math.cos(a)*2,Math.sin(a)*2+.4,1.4,0,TAU);}P();
   c.fillStyle='#ffe58a';c.beginPath();c.arc(0,.4,1,0,TAU);c.fill();break;
  case 'coin':c.arc(0,.6,3.2,0,TAU);P();c.beginPath();c.arc(0,.6,1.7,0,TAU);c.stroke();break;
  case 'snow':c.lineWidth=1.1;c.strokeStyle=rgba(C,1);for(let i=0;i<3;i++){const a=i*Math.PI/3;c.moveTo(Math.cos(a)*3.4,Math.sin(a)*3.4+.6);c.lineTo(-Math.cos(a)*3.4,-Math.sin(a)*3.4+.6);}c.stroke();break;
  case 'bow':c.moveTo(0,0);c.lineTo(-4,-2.4);c.lineTo(-4,2.4);c.closePath();c.moveTo(0,0);c.lineTo(4,-2.4);c.lineTo(4,2.4);c.closePath();P();break;
  case 'bowtie':c.moveTo(0,.4);c.lineTo(-4.4,-2.2);c.lineTo(-4.4,3);c.closePath();c.moveTo(0,.4);c.lineTo(4.4,-2.2);c.lineTo(4.4,3);c.closePath();P();
   c.fillStyle='#f4efe6';c.beginPath();c.arc(0,.4,1.1,0,TAU);c.fill();break;
  case 'cheese':c.moveTo(-3.4,2.6);c.lineTo(3.4,2.6);c.lineTo(3.4,-.6);c.closePath();P();c.fillStyle=dk;c.beginPath();c.arc(1.6,1.4,.6,0,TAU);c.fill();break;
  case 'acorn':c.ellipse(0,1.3,2.4,2.6,0,0,TAU);P();c.fillStyle='#7a5238';c.beginPath();c.ellipse(0,-1,3,1.5,0,0,TAU);c.fill();break;
  case 'orb':c.arc(0,.6,3.1,0,TAU);P();break;
  case 'sun':c.arc(0,.6,2.2,0,TAU);P();c.lineWidth=1;c.strokeStyle=rgba(C,1);c.beginPath();
   for(let i=0;i<8;i++){const a=i*TAU/8;c.moveTo(Math.cos(a)*2.9,Math.sin(a)*2.9+.6);c.lineTo(Math.cos(a)*4.2,Math.sin(a)*4.2+.6);}c.stroke();break;
  case 'shell':c.moveTo(-3.4,1.6);c.quadraticCurveTo(0,-4.4,3.4,1.6);c.quadraticCurveTo(0,3.6,-3.4,1.6);P();
   c.beginPath();for(const dx of [-1.3,0,1.3]){c.moveTo(0,2.4);c.lineTo(dx*1.7,-1.4);}c.stroke();break;
  case 'paw':c.ellipse(0,1.4,2,1.6,0,0,TAU);for(const [dx,dy] of [[-2.2,-1],[-.75,-2.2],[.75,-2.2],[2.2,-1]]){c.moveTo(dx+.9,dy);c.arc(dx,dy,.9,0,TAU);}P();break;
 }
 if(type!=='snow'){c.fillStyle=hi;c.beginPath();c.arc(-1,-.6,.8,0,TAU);c.fill();}
 c.restore();}

// Recolour only the collar: the red open mouth, the warm cheek stripe and thigh shading of the
// orange kitten pass the same colour test, so keep the connected patches that start at the neck
// or at the charm (the bell splits the orange kitten's bandana into two pieces).
function recolorAccessory(c,src,base,col){
 const C=hex(col),img=c.getImageData(0,0,110,130),d=img.data,o=src.getContext('2d').getImageData(0,0,110,130).data;
 const [nx,ny]=A[base].neck,[bx,by]=A[base].charm,hit=new Uint8Array(110*130),take=new Uint8Array(110*130),queue=[];
 for(let y=Math.max(60,ny-8);y<100;y++)for(let x=36;x<100;x++){const i=(y*110+x)*4;if(o[i+3]<40)continue;
  const r=o[i],g=o[i+1],b=o[i+2];
  if(base===0?(r>140&&r>g*1.55&&r>b*1.45):base===1?(b>105&&b>r*1.22&&b>g*1.04):false)hit[y*110+x]=1;}
 for(const [sx,sy,r] of [[nx,ny,6],[bx,by,9]])for(let y=sy-r;y<=sy+r;y++)for(let x=sx-r;x<=sx+r;x++){
  if(x<0||x>=110||y<0||y>=130)continue;const k=y*110+x;if(hit[k]&&!take[k]){take[k]=1;queue.push(k);}}
 while(queue.length){const k=queue.pop(),x=k%110,y=(k-x)/110;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=x+dx,Y=y+dy,q=Y*110+X;
   if(X<0||X>=110||Y<0||Y>=130||!hit[q]||take[q])continue;take[q]=1;queue.push(q);}}
 for(let k=0;k<take.length;k++){if(!take[k])continue;const i=k*4,lum=(o[i]*.3+o[i+1]*.59+o[i+2]*.11)/150;
  for(let ch=0;ch<3;ch++)d[i+ch]=Math.max(0,Math.min(255,C[ch]*Math.min(1.35,Math.max(.45,lum))));}
 c.putImageData(img,0,0);}
function recolorEyes(c,eyes,col){if(!eyes.length)return;const C=hex(col),img=c.getImageData(0,0,110,130),d=img.data;
 for(const [ex,ey,er] of eyes)for(let y=Math.floor(ey-er);y<=ey+er;y++)for(let x=Math.floor(ex-er);x<=ex+er;x++){
  if((x-ex)**2+(y-ey)**2>er*er)continue;const i=(y*110+x)*4,r=d[i],g=d[i+1],b=d[i+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b),lum=r*.3+g*.59+b*.11;
  if(mx-mn<22||lum>205||lum<38)continue;const k=lum/120;
  for(let ch=0;ch<3;ch++)d[i+ch]=Math.max(0,Math.min(255,C[ch]*k));}
 c.putImageData(img,0,0);}

function ears(c,R,a,kind,fur,dark,inner){
 for(const side of ['earL','earR']){const {tip,root}=a[side],dir=Math.atan2(tip[1]-root[1],tip[0]-root[0]),len=Math.hypot(tip[0]-root[0],tip[1]-root[1]);
  const nx=-Math.sin(dir),ny=Math.cos(dir);
  if(kind==='fold'){
   erase(c,tip[0],tip[1],len*.62);
   const p=lerp(root,tip,.38);c.save();c.translate(p[0],p[1]);c.rotate(dir+Math.PI*.5);
   c.fillStyle=rgba(fur,.98);c.beginPath();c.ellipse(0,2,7.5,4.6,0,Math.PI,TAU);c.quadraticCurveTo(0,6,-7.5,2);c.fill();
   c.strokeStyle=rgba(dark,.55);c.lineWidth=1.1;c.beginPath();c.moveTo(-5.5,2.2);c.quadraticCurveTo(0,4.2,5.5,2.2);c.stroke();c.restore();
  }else if(kind==='tufts'||kind==='flame'){
   const col=kind==='flame'?[255,150,70]:dark;
   tuft(c,R,tip[0],tip[1],dir,kind==='flame'?7:7.5,1.3,col,.85,5,.55);
   if(kind==='flame')tuft(c,R,tip[0],tip[1],dir,4,1.2,[255,220,120],.9,3,.4);
  }else if(kind==='big'||kind==='tall'){
   const ext=kind==='big'?6.5:5,nt=[tip[0]+Math.cos(dir)*ext,tip[1]+Math.sin(dir)*ext],wd=kind==='big'?7.5:5.5;
   const b1=[root[0]+nx*wd,root[1]+ny*wd],b2=[root[0]-nx*wd,root[1]-ny*wd];
   c.save();c.fillStyle=rgba(fur,1);c.beginPath();c.moveTo(b1[0],b1[1]);c.quadraticCurveTo(lerp(b1,nt,.6)[0]+nx*1.5,lerp(b1,nt,.6)[1]+ny*1.5,nt[0],nt[1]);
   c.quadraticCurveTo(lerp(b2,nt,.6)[0]-nx*1.5,lerp(b2,nt,.6)[1]-ny*1.5,b2[0],b2[1]);c.closePath();c.fill();
   const m=lerp(root,nt,.12),it=lerp(root,nt,.86);c.fillStyle=rgba(inner,.85);c.beginPath();
   c.moveTo(m[0]+nx*wd*.5,m[1]+ny*wd*.5);c.quadraticCurveTo(lerp(m,it,.55)[0]+nx*1.4,lerp(m,it,.55)[1]+ny*1.4,it[0],it[1]);
   c.quadraticCurveTo(lerp(m,it,.55)[0]-nx*1.4,lerp(m,it,.55)[1]-ny*1.4,m[0]-nx*wd*.5,m[1]-ny*wd*.5);c.closePath();c.fill();
   c.strokeStyle=rgba(dark,.35);c.lineWidth=.8;c.stroke();c.restore();
  }else if(kind==='round'||kind==='small'){
   erase(c,tip[0],tip[1],len*(kind==='round'?.42:.32));
   const p=lerp(root,tip,kind==='round'?.55:.62);wash(c,p[0],p[1],4.2,3.6,fur,.9,dir);
  }else if(kind==='curl'){
   erase(c,tip[0],tip[1],len*.36);const p=lerp(root,tip,.62),back=dir+(side==='earL'?-1:1)*2.2;
   stroke(c,[p,[p[0]+Math.cos(dir)*4,p[1]+Math.sin(dir)*4],[p[0]+Math.cos(dir)*5+Math.cos(back)*4,p[1]+Math.sin(dir)*5+Math.sin(back)*4]],fur,1,4.2);
   stroke(c,[p,[p[0]+Math.cos(dir)*3.4,p[1]+Math.sin(dir)*3.4]],inner,.8,1.6);
  }
 }}
function tail(c,R,a,kind,fur,dark,light){
 const {tip,mid,root}=a.tail,dir=Math.atan2(tip[1]-mid[1],tip[0]-mid[0]);
 const ring=()=>{for(const k of [.2,.42,.64]){const p=k<.5?lerp(tip,mid,k*2):lerp(mid,root,(k-.5)*2);
   atop(c,()=>{c.save();c.translate(p[0],p[1]);c.rotate(dir+Math.PI/2);c.strokeStyle=rgba(dark,.6);c.lineWidth=2.4;c.lineCap='round';
    c.beginPath();c.moveTo(-8,0);c.quadraticCurveTo(0,1.6,8,0);c.stroke();c.restore();});}};
 if(kind==='plume'||kind==='plume-rings'){
  for(let k=0;k<=1;k+=.12){const p=lerp(tip,mid,k);tuft(c,R,p[0],p[1],dir+Math.PI*.5,6.5,1.6,light,.7,3,1.2);tuft(c,R,p[0],p[1],dir-Math.PI*.5,6.5,1.6,fur,.75,3,1.2);}
  tuft(c,R,tip[0],tip[1],dir,7,1.8,light,.8,6,1.4);
  if(kind==='plume-rings')ring();
 }else if(kind==='rings')ring();
 else if(kind==='whip'||kind==='wisp'){
  erase(c,lerp(tip,mid,.35)[0],lerp(tip,mid,.35)[1],kind==='wisp'?9:12);
  if(kind==='whip')stroke(c,[lerp(mid,root,.4),mid,lerp(tip,mid,.45),[tip[0]+4,tip[1]-2]],fur,1,3.2);
  else for(let i=0;i<4;i++)stroke(c,[mid,lerp(tip,mid,.5),[tip[0]+(R()-.5)*8,tip[1]-6-R()*6]],light,.35,2.4-i*.4);
 }else if(kind==='pom'){
  erase(c,tip[0],tip[1],14);erase(c,lerp(tip,mid,.4)[0],lerp(tip,mid,.4)[1],9);
  const p=lerp(mid,root,.35);wash(c,p[0]-2,p[1]-2,6.5,6,fur,.95);tuft(c,R,p[0]-2,p[1]-2,-Math.PI*.75,5,1.4,light,.75,8,TAU);
 }else if(kind==='thick'){
  for(let k=0;k<=1;k+=.2){const p=lerp(tip,mid,k);wash(c,p[0],p[1],7,6,fur,.55);}
 }else if(kind==='flame'){
  tuft(c,R,tip[0],tip[1],dir,9,2.2,[255,140,60],.85,6,.9);tuft(c,R,tip[0],tip[1],dir,6,1.6,[255,220,120],.9,4,.6);
 }}
function ruff(c,R,a,level,fur,light){if(!level)return;
 const [hx,hy,rx,ry]=a.head;
 for(let i=0;i<10+level*7;i++){const t=Math.PI*(.18+.64*i/(9+level*7));
  const x=hx+Math.cos(t)*rx*.92,y=hy+Math.sin(t)*ry*.92;tuft(c,R,x,y,t+(R()-.5)*.3,3+level*1.7,1.5,R()<.5?light:fur,.8,2,.5);}
 if(level>=2)for(let i=0;i<6+level*3;i++){const p=[a.chest[0]+(R()-.5)*18,a.chest[1]-8+R()*10];tuft(c,R,p[0],p[1],Math.PI*.5+(R()-.5)*.8,3+level,1.4,light,.6,1,.3);}}
function coat(c,R,a,mark,fur,dark,light,id){const [bx,by,brx,bry]=a.body,[hx,hy,hrx,hry]=a.head;
 const white=[252,248,240],pink=[244,170,190],gold=[255,236,170];
 switch(mark){
  case 'mackerel':case 'mackerel-bold':case 'mackerel-soft':case 'soft-tabby':{
   const al=mark==='mackerel-bold'?.55:mark==='soft-tabby'?.2:mark==='mackerel-soft'?.3:.36,w=mark==='mackerel-bold'?2.2:1.6;
   // Curved bands that wrap the flank from the spine, plus a forehead M of short strokes.
   atop(c,()=>{for(let i=0;i<4;i++){const y=by-bry*.75+i*bry*.42,x0=bx-brx*.95;
     stroke(c,[[x0,y-2],[x0+brx*.32,y+1.5],[x0+brx*.6,y+3.5]],dark,al,w);}
    for(let i=0;i<3;i++){const x=hx-6+i*6;stroke(c,[[x,hy-hry*.96],[x+.4,hy-hry*.72]],dark,al*.9,w*.75);}});break;}
  case 'mbrow':{const [fx,fy]=a.forehead;atop(c,()=>stroke(c,[[fx-7,fy+4],[fx-4,fy-2],[fx,fy+3],[fx+4,fy-2],[fx+7,fy+4]],dark,.5,1.3));break;}
  case 'smoke':atop(c,()=>{wash(c,hx,hy-hry*.6,hrx*1.1,hry*.7,dark,.22);wash(c,bx,by-bry*.8,brx,bry*.6,dark,.2);});break;
  case 'shaded':atop(c,()=>{wash(c,hx,hy-hry*.75,hrx,hry*.55,dark,.3);wash(c,bx-4,by-bry*.7,brx*.9,bry*.5,dark,.28);wash(c,a.chest[0],a.chest[1],12,14,white,.35);});break;
  case 'eyeliner':for(const [ex,ey,er] of a.eyes)atop(c,()=>{c.save();c.strokeStyle=rgba([50,40,40],.6);c.lineWidth=1;c.beginPath();c.ellipse(ex,ey,er+.8,er*.85+.8,0,0,TAU);c.stroke();c.restore();});break;
  case 'sheen':atop(c,()=>{stroke(c,[[hx-12,hy-hry*.7],[hx,hy-hry*.92],[hx+10,hy-hry*.75]],white,.28,2.2);stroke(c,[[bx-brx*.6,by-bry*.6],[bx,by-bry*.85]],white,.22,2.6);});break;
  case 'blush':atop(c,()=>{wash(c,a.cheekL[0]+6,a.cheekL[1]-2,5,3.5,pink,.45);wash(c,a.cheekR[0]-8,a.cheekR[1]+2,5,3.5,pink,.45);});break;
  case 'plush':atop(c,()=>{for(let i=0;i<40;i++){const p=inEllipse(R,R()<.5?a.head:a.body);wash(c,p[0],p[1],1.8,1.8,light,.25);}});break;
  case 'bib':atop(c,()=>{for(let i=0;i<2;i++)wash(c,a.chest[0],a.chest[1]-2,13,18,white,.9);wash(c,a.muzzle[0],a.muzzle[1]+3,8,5.5,white,.85);});break;
  case 'socks':atop(c,()=>{for(const [x,y] of a.paws)wash(c,x,y,7,5,white,.95);});break;
  // A soft narrow stripe between the eyes that opens into a white muzzle.
  case 'blaze':atop(c,()=>{const [fx,fy]=a.forehead,[mx,my]=a.muzzle;
   for(let k=.15;k<=1;k+=.12){const p=lerp([fx+1,fy+2],[mx,my-3],k);wash(c,p[0],p[1],1.6+k*2.2,2.2,white,.55);}
   wash(c,mx,my+2,7.5,5,white,.8);});break;
  case 'calico':atop(c,()=>{const or=[226,140,70],bk=[60,50,58];
   for(let i=0;i<4;i++)wash(c,hx-hrx*.55+R()*6,hy-hry*.5+R()*6,8,6,or,.75);for(let i=0;i<3;i++)wash(c,hx+hrx*.5+R()*4,hy-hry*.65+R()*5,6,6,bk,.7);
   for(let i=0;i<4;i++)wash(c,bx-brx*.4+R()*8,by-bry*.3+R()*8,9,7,or,.7);for(let i=0;i<3;i++)wash(c,bx+brx*.45+R()*5,by+R()*6,7,6,bk,.65);
   wash(c,a.tail.mid[0],a.tail.mid[1],8,9,bk,.7);wash(c,a.tail.tip[0],a.tail.tip[1],7,7,or,.75);});break;
  case 'van':atop(c,()=>{wash(c,bx,by,brx*1.3,bry*1.5,white,.92);wash(c,hx,hy+hry*.35,hrx*.95,hry*.6,white,.85);wash(c,a.chest[0],a.chest[1],14,16,white,.9);
   const tc=[222,150,100];wash(c,hx-3,hy-hry*.78,hrx*.55,hry*.35,tc,.75);for(let k=0;k<=1;k+=.25){const p=lerp(a.tail.tip,a.tail.mid,k);wash(c,p[0],p[1],7,7,tc,.7);}
   for(let k=0;k<=1;k+=.34){const p=lerp(a.tail.tip,a.tail.mid,k);stroke(c,[[p[0]-5,p[1]],[p[0]+5,p[1]+1]],[190,110,70],.5,1.6);}});break;
  case 'points':case 'points-soft':{const pt=mark==='points'?[92,64,52]:[150,118,104],al=mark==='points'?.8:.55;
   atop(c,()=>{for(const s of ['earL','earR'])wash(c,lerp(a[s].root,a[s].tip,.6)[0],lerp(a[s].root,a[s].tip,.6)[1],7,9,pt,al);
    wash(c,a.muzzle[0],a.muzzle[1],10,7.5,pt,al*.75);for(const [x,y] of a.paws)wash(c,x,y,6,5,pt,al);
    for(let k=0;k<=1;k+=.25){const p=lerp(a.tail.tip,a.tail.mid,k);wash(c,p[0],p[1],7,7,pt,al);}});break;}
  case 'rosettes':atop(c,()=>{for(let i=0;i<16;i++){const p=inEllipse(R,i<11?a.body:a.head,.8),r=1.9+R()*1.4;
   wash(c,p[0],p[1],r,r*.8,[150,95,55],.45);c.save();c.strokeStyle=rgba([78,50,36],.75);c.lineWidth=1.1;c.beginPath();c.ellipse(p[0],p[1],r,r*.8,R(),.4,TAU-.5);c.stroke();c.restore();}});break;
  case 'ticked':atop(c,()=>{for(let i=0;i<110;i++){const p=inEllipse(R,R()<.6?a.body:a.head,.9);stroke(c,[p,[p[0]+.6,p[1]+1.6]],R()<.5?dark:light,.4,.9);}});break;
  case 'petals':atop(c,()=>{for(let i=0;i<7;i++){const p=inEllipse(R,i<4?a.body:a.head,.75),r=R()*TAU;c.save();c.translate(p[0],p[1]);c.rotate(r);
   c.fillStyle=rgba(pink,.8);c.beginPath();c.ellipse(0,0,2.6,1.3,0,0,TAU);c.fill();c.restore();}});break;
  case 'stars':for(let i=0;i<7;i++){const p=inEllipse(R,i<4?a.body:a.head,.7),s=1.4+R()*1.6;atop(c,()=>{c.save();c.fillStyle=rgba(gold,.9);c.beginPath();
   for(let k=0;k<8;k++){const rr=k%2?s*.32:s,an=k*Math.PI/4;c.lineTo(p[0]+Math.cos(an)*rr,p[1]+Math.sin(an)*rr);}c.closePath();c.fill();c.restore();});}break;
  case 'moon':{const [fx,fy]=a.forehead;atop(c,()=>{c.save();c.fillStyle=rgba([255,248,214],.92);c.beginPath();c.arc(fx,fy+2,4,.5,TAU-.5);c.arc(fx+2.2,fy+1,3.3,TAU-.85,.85,true);c.fill();c.restore();});break;}
  case 'shimmer':atop(c,()=>{for(let i=0;i<10;i++){const p=inEllipse(R,R()<.5?a.body:a.head,.85);wash(c,p[0],p[1],1.6,1.6,[255,255,255],.75);}});break;
  case 'swirl':atop(c,()=>{for(const [cx,cy] of [[bx-brx*.25,by-bry*.1],[bx+brx*.35,by+bry*.05]]){const pts=[];for(let t=0;t<9;t+=.6){const r=1+t*.85;pts.push([cx+Math.cos(t)*r,cy+Math.sin(t)*r*.8]);}stroke(c,pts,dark,.6,1.7);}});break;
  case 'mist':atop(c,()=>{for(let i=0;i<6;i++){const p=inEllipse(R,a.body,.9);stroke(c,[p,[p[0]+6,p[1]-3],[p[0]+10,p[1]+1]],[236,226,255],.45,2);}});
   c.save();c.globalCompositeOperation='destination-out';for(const [x,y] of a.paws)wash(c,x,y+3,8,5,[0,0,0],.45);c.restore();break;
  case 'flame':atop(c,()=>{for(let i=0;i<4;i++){const x=bx-brx*.85+i*brx*.22,y=by-bry*.5+i*bry*.18;
    stroke(c,[[x,y+6],[x+3,y],[x+1.5,y-6]],[214,80,40],.5,1.8);wash(c,x+2,y+1,2.6,4,[255,214,120],.35);}
   wash(c,hx,hy-hry*.7,hrx*.8,hry*.4,[255,190,80],.35);});break;
  case 'wrinkles':atop(c,()=>{for(let i=0;i<3;i++){const [fx,fy]=a.forehead;stroke(c,[[fx-9,fy+i*3.5],[fx,fy-2+i*3.5],[fx+9,fy+i*3.5]],[170,112,108],.55,1.1);}
   for(let i=0;i<2;i++)stroke(c,[[a.neck[0]-10,a.neck[1]+i*3],[a.neck[0],a.neck[1]+2+i*3],[a.neck[0]+10,a.neck[1]+i*3]],[170,112,108],.4,1);});break;
 }}

function paint(ctx,id,base,src){
 const f=F[id],a=A[base];if(!f||!a)return false;
 const R=seeded(id),d=ctx.getImageData(0,0,110,130).data;
 const fur=sample(d,a.chest[0]-10,a.chest[1]-12),top=sample(d,a.forehead[0],a.forehead[1]+3);
 const dark=mix(top,[40,30,36],.55),light=mix(fur,[255,250,240],.5),inner=[238,160,170];
 if(f.collar&&base<2)recolorAccessory(ctx,src,base,f.collar[0]);
 if(f.eyes)recolorEyes(ctx,a.eyes,f.eyes);
 for(const m of f.coat||[])coat(ctx,R,a,m,fur,dark,light,id);
 tail(ctx,R,a,f.tail,fur,dark,light);
 ears(ctx,R,a,f.ears,top,dark,inner);
 ruff(ctx,R,a,f.ruff,fur,light);
 if(f.collar){
  if(base===2){const n=a.neck;stroke(ctx,[[n[0]-20,n[1]+1],[n[0],n[1]+4],[n[0]+20,n[1]-1]],hex(f.collar[0]),.92,3.4);
   stroke(ctx,[[n[0]-16,n[1]],[n[0],n[1]+3]],[255,255,255],.35,1);}
  const [cx,cy]=a.charm;charm(ctx,cx,cy,f.collar[1],f.collar[0],1.05);
 }
 return true;
}
// Frame-space neck point for the per-cat VIP charm, and the breed's proportions.
const BUILD={cobby:[-33,-51,66,86],slender:[-27,-56,54,91],large:[-33,-57,66,92],short:[-30,-46,60,79]};
window.CBBreedFeatures={paint,features:F,anatomy:A,charm,
 build:id=>BUILD[F[id]?.build]||null,
 neck:base=>A[base]?.charm||null,
 signature:id=>{const f=F[id];return f?[f.ears,f.tail,(f.coat||[]).join('+'),f.ruff,f.build||'',f.collar.join(':'),f.eyes||'']:null;}};
})();
