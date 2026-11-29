// Scoped art-only acceptance; invokes the actual finale renderer with controlled
// battle phase fixtures. This does not claim a new complete story playthrough.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createHash} from 'node:crypto';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
const origin=process.env.CAT_BOND_SMOKE_ORIGIN||'http://127.0.0.1:8765';
const poses=['idle','attack','exposed'];
const paths=poses.map(p=>'/cat-bond/assets/combat/memory-devourer-'+p+'.webp');
const hashes=[];
for(const path of paths){
 const bytes=await readFile('public'+path);
 assert.equal(bytes.toString('ascii',0,4),'RIFF');
 assert.equal(bytes.toString('ascii',8,16),'WEBPVP8L','Lossless WebP: '+path);
 hashes.push(createHash('sha256').update(bytes).digest('hex'));
}
assert.equal(new Set(hashes).size,3,'Distinct pose assets');
const browser=await chromium.launch({headless:true});
const out='artifacts/starbell-boss-art';await mkdir(out,{recursive:true});
try{
 for(const [name,width,height,touch] of [['desktop',1280,800,false],['portrait',390,844,true],['landscape',844,390,true]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch});
  try{
   const page=await context.newPage();
   const response=await page.goto(origin+'/cat-bond/?qa=boss-art&lang=en');
   assert.ok(response?.ok(),'Game entry loads');
   if(process.env.SOURCE_SHA)assert.equal(await page.locator('body').getAttribute('data-source-sha'),process.env.SOURCE_SHA,'Exact deployed source');
   await page.waitForFunction(()=>typeof window.CatBondFinaleCombat?.drawEnemy==='function'&&typeof window.State?.difficulty==='function');
   for(let i=0;i<paths.length;i++){
    const res=await context.request.get(origin+paths[i]);assert.ok(res.ok(),paths[i]);
    assert.equal(createHash('sha256').update(await res.body()).digest('hex'),hashes[i],'Exact deployed asset bytes');
   }
   const proof=await page.evaluate(async({paths,poses,width,height})=>{
    const images=await Promise.all(paths.map(async path=>{const im=new Image();im.src=path;await im.decode();return im;}));
    const info=images.map(im=>{
     const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;
     const ctx=c.getContext('2d');ctx.drawImage(im,0,0);
     const d=ctx.getImageData(0,0,c.width,c.height).data;
     let transparent=false,visible=false;
     for(let i=3;i<d.length;i+=4){if(d[i]===0)transparent=true;if(d[i]>200)visible=true;}
     return {w:c.width,h:c.height,transparent,visible};
    });
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d'),draw=ctx.drawImage.bind(ctx),calls=[];
    ctx.drawImage=(im,x,y,w,h)=>{calls.push({src:im.src,x,y,w,h});draw(im,x,y,w,h);};
    const {nodePositions}=await import('/cat-bond/js/resonance/finale-combat.mjs');
    const enemy={finaleActor:'central',x:width*.5,y:height*.46};
    const snapshots=[];
    for(const pose of poses){
     const nodes=nodePositions(width,height,0,0);
     if(pose==='exposed')nodes.forEach((n,i)=>{n.reply={region:n.region,next:nodes[(i+1)%nodes.length].region,cleared:true,done:true,clearAt:1,firstAt:2,secondAt:3,interference:0,interruptedAt:null};});
     const battle={W:width,H:height,t:1,resonanceFinale:{id:'finale:B-03',nodes,elapsed:10,coreStart:pose==='exposed'?9:null,cast:pose==='attack'?{}:null}};
     // The existing renderer loads its own images lazily. Wait for the actual
     // requested pose rather than accepting the loading fallback or idle.
     let hit=null;
     for(let i=0;i<100;i++){
      calls.length=0;ctx.clearRect(0,0,width,height);
      if(!window.CatBondFinaleCombat.drawEnemy(ctx,enemy,battle))throw Error('Central renderer rejected fixture');
      hit=calls.find(c=>new URL(c.src).pathname.endsWith('memory-devourer-'+pose+'.webp'));
      if(hit)break;
      await new Promise(r=>setTimeout(r,30));
     }
     if(!hit)throw Error('Missing rendered '+pose);
     snapshots.push({pose,...hit,png:canvas.toDataURL('image/png').split(',')[1]});
    }
    return {info,snapshots};
   },{paths,poses,width,height});
   for(const p of proof.info)assert.ok(p.w>=400&&p.h>=400&&p.w===proof.info[0].w&&p.h===proof.info[0].h&&p.transparent&&p.visible,'Matching transparent asset dimensions');
   for(const s of proof.snapshots){
    assert.ok(s.x>=0&&s.y>=0&&s.x+s.w<=width&&s.y+s.h<=height&&s.w>0&&s.h>0,'Unclipped '+name+' '+s.pose);
    await writeFile(out+'/'+name+'-'+s.pose+'.png',Buffer.from(s.png,'base64'));
   }
   console.log('BOSS ART RENDER PASS',name,JSON.stringify(proof.info));
  }finally{await context.close();}
 }
}finally{await browser.close();}
