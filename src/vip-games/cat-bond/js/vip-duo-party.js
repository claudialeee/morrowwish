/* Cat Bond VIP: the duo strike shows the party's own two cats on the painted, cat-free elemental stage. */
(function(){
'use strict';
const prem=window.CatBondPremiumCinematics;if(!prem)return;
const stage=new Image();stage.decoding='async';
let ready=false,stageFailed=false;
stage.onload=()=>{ready=stage.naturalWidth===3584&&stage.naturalHeight===2592;stageFailed=!ready;
 window.dispatchEvent(new Event(ready?'cat-bond-premium-art-ready':'cat-bond-premium-art-error'));};
stage.onerror=()=>{ready=false;stageFailed=true;window.dispatchEvent(new Event('cat-bond-premium-art-error'));};
const src=(window.CatBondDuoAssetBase||'assets/')+'duo-stage-clean-21x3-v1.webp?v=clean-21x3-v1';
if(window.MWMedia)window.MWMedia.image(stage,src);else stage.src=src;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const buffer=document.createElement('canvas'),bctx=buffer.getContext('2d');
let lastLayout=null;
function speciesOf(cat){const id=typeof cat?.species==='string'?cat.species:cat?.species?.id;
 return id?(window.GameData?.speciesById?.(id)||{id}):null;}
function catsFor(seq,lookup){
 const out=[];for(const uid of seq.catUids||[]){const cat=typeof lookup==='function'?lookup(uid):null;if(cat)out.push(cat);}
 return out.length===2?out:null;
}
function drawCat(g,cat,pose,scale,face,p,t){
 g.save();g.globalAlpha*=pose.opacity??1;g.translate(pose.x,pose.y);g.rotate(pose.angle||0);
 const moving=p>.12&&p<.66;
 window.CatArt.drawCat(g,0,0,{species:speciesOf(cat),scale:scale*(pose.scale||1),face,t,
  pose:moving?'duo-swipe':'idle',motion:moving?.9:0,stride:t*9,charm:window.CBJournal?.charmOf?.(cat)});
 g.restore();
}
function caption(g,W,H,seq,cats,top){
 if(seq.hideCaptions)return;
 const zh=window.MorrowwishI18n?.get?.()==='zh';
 const title=seq.name||window.CatBondDuoSignatures?.get?.(seq.elements)?.label||(zh?'双猫合击':'Duo Special');
 g.save();g.textAlign='center';g.textBaseline='alphabetic';g.fillStyle='#fffbed';g.strokeStyle='#352a49b8';g.lineWidth=3;g.lineJoin='round';
 const size=Math.round(clamp(W*.043,15,32));g.font='900 '+size+'px system-ui,sans-serif';
 g.strokeText(title,W/2,top,W*.88);g.fillText(title,W/2,top,W*.88);
 const names=cats.map(c=>window.State?.catName?.(c)||c.name||'').filter(Boolean);
 if(names.length===2){g.font='700 '+Math.round(size*.52)+'px system-ui,sans-serif';const s=names.join(' × ');
  g.strokeText(s,W/2,top+size*.85,W*.8);g.fillText(s,W/2,top+size*.85,W*.8);}
 g.restore();
}
function draw(ctx,W,H,seq,lookup){
 if(!seq||seq.t<=0)return false;
 const cats=catsFor(seq,lookup);
 if(!ready||!cats||!window.CatArt?.drawCat)return true;
 const key=Object.hasOwn(prem.keys.reduce((o,k)=>(o[k]=1,o),{}),seq.elements)?seq.elements:'grass+light';
 const index=prem.regionFor(key),tier=clamp(Math.round(Number(seq.tier)||1),1,3);
 const still=seq.thumbnail===true,gallery=seq.galleryPreview===true,p=clamp((seq.max-seq.t)/(seq.max||2.75));
 const alpha=still||gallery?1:smooth(p/.22)*(1-smooth((p-.71)/.275));if(alpha<=0)return true;
 const dpr=Math.min(2,window.devicePixelRatio||1),cw=Math.max(1,Math.round(W*dpr)),ch=Math.max(1,Math.round(H*dpr));
 if(buffer.width!==cw||buffer.height!==ch){buffer.width=cw;buffer.height=ch;}
 const g=bctx;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 const portrait=H>W,cell=prem.cellRect(index,tier);
 // Landscape keeps the 16:9 stage letterboxed; portrait cover-crops it to fill the phone.
 let ax,ay,aw,ah;
 if(portrait){const k=Math.max(W/cell.w,H/cell.h);aw=cell.w*k;ah=cell.h*k;ax=(W-aw)/2;ay=(H-ah)/2;}
 else{aw=Math.min(W,H*16/9);ah=aw*9/16;ax=(W-aw)/2;ay=(H-ah)/2;}
 const zoom=still?1:1.004+.006*smooth(p);
 g.save();g.translate(W/2,H/2);g.scale(zoom,zoom);g.translate(-W/2,-H/2);
 g.drawImage(stage,cell.x,cell.y,cell.w,cell.h,ax,ay,aw,ah);g.restore();
 // Box the cats inside the visible stage; on phones they stand on a diagonal.
 const boxW=portrait?W:aw,boxH=portrait?H*.62:ah,boxX=portrait?0:ax,boxY=portrait?H*.2:ay;
 const poses=window.CatBondDuoDirector?.pose?.(key,still?.5:p,boxW,boxH,tier)||
  [{x:boxW*.3,y:boxH*.72},{x:boxW*.7,y:boxH*.72}];
 const [pa,pb]=poses.map(q=>({...q,x:boxX+q.x,y:boxY+q.y}));
 if(portrait){pa.y-=H*.05;pb.y+=H*.05;}
 // At most two device pixels per painted source pixel (130 px tall frame, ~96 units at scale 1).
 const target=(portrait?W*.40:ah*.44)/96,cap=2.7/dpr,scale=Math.min(target,cap);
 const t=(seq.max||2.75)-seq.t;
 drawCat(g,cats[0],pa,scale,1,p,t);drawCat(g,cats[1],pb,scale,-1,p,t+.37);
 if(!still)prem.effects(g,ax,Math.max(ay,0),aw,Math.min(ah,H),p,key,tier);
 // In battle the move bar owns the bottom fifth, so the title sits above it.
 caption(g,W,H,seq,cats,seq.galleryPreview||seq.thumbnail?(portrait?H*.86:Math.min(ay+ah*.9,H*.9)):(portrait?H*.7:Math.min(ay+ah*.78,H*.76)));
 lastLayout={source:'party-cats-on-clean-stage',party:cats.map(c=>c.uid),species:cats.map(c=>speciesOf(c)?.id),
  originalArt:false,actorFallback:false,viewport:{width:W,height:H},stage:{x:ax,y:ay,width:aw,height:ah},
  catScale:scale,scaleCap:cap,cats:[{x:pa.x,y:pa.y},{x:pb.x,y:pb.y}],effectPhase:p,effectTier:tier,portrait};
 ctx.save();ctx.globalAlpha*=alpha;ctx.drawImage(buffer,0,0,W,H);ctx.restore();
 return true;
}
Object.defineProperty(prem,'draw',{value:draw,writable:true,configurable:true});
Object.defineProperty(prem,'ready',{get:()=>ready,configurable:true});
Object.defineProperty(prem,'lastLayout',{get:()=>lastLayout,configurable:true});
Object.defineProperty(prem,'partyCats',{value:true,configurable:true});
// The portrait strike draws the same clean stage, so a cast waits on that image, not the unused portrait painting.
Object.defineProperty(prem,'preparePortrait',{value:()=>({status:ready?'ready':stageFailed?'error':'loading'}),writable:true,configurable:true});
Object.defineProperty(prem,'portraitReady',{value:()=>ready,writable:true,configurable:true});
})();
