import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const origin=process.env.GAMEPIX_HOSTED_ORIGIN||'http://127.0.0.1:8765';
const b=await chromium.launch({headless:true,args:['--no-sandbox']});
fs.mkdirSync('test-results/gamepix-hosted',{recursive:true});
const starts={'tiny-town':'#introStart','elsewhere':'[data-world]','flip-dash':'#play-btn','parcel-panic':'#play-btn','pocket-aquarium':'#start'};
try{
 for(const [slug,sel] of Object.entries(starts)){
  for(const [width,height] of [[1280,720],[620,349],[360,640]]){
   const c=await b.newContext({viewport:{width,height},locale:'en-US',hasTouch:height>width,isMobile:height>width});
   const p=await c.newPage(),errors=[],metrics=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{const path=new URL(r.url()).pathname;if(['/api/session','/api/elsewhere-collect'].includes(path))metrics.push(r.url())});
   await p.goto(origin+'/'+slug+'/?platform=gamepix&delivery=hosted&lang=en',{waitUntil:'domcontentloaded',timeout:30000});
   await p.waitForFunction(()=>window.__MW_GAMEPIX_LOADED__===true,null,{timeout:45000});
   await p.evaluate(()=>document.fonts.ready);
   const start=p.locator(sel).first();
   await start.scrollIntoViewIfNeeded();
   await p.screenshot({path:'test-results/gamepix-hosted/'+slug+'-'+width+'-start.png'});
   await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
   assert.equal(await p.evaluate(()=>window.MWGamePix.paused),true);
   await start.click();
   assert.equal(await p.evaluate(()=>!!window.__MW_GAMEPIX_STARTED__),false,'Paused input may not start '+slug);
   await p.evaluate(()=>window.dispatchEvent(new Event('focus')));
   assert.equal(await p.evaluate(()=>window.MWGamePix.paused),false);
   await start.click();
   await p.waitForFunction(()=>window.__MW_GAMEPIX_STARTED__===true,null,{timeout:10000});
   if(slug==='flip-dash'||slug==='parcel-panic'){
    const layout=await p.evaluate(()=>{const c=document.querySelector('#game'),r=c.getBoundingClientRect();return {w:r.width,h:r.height,x:r.x,y:r.y,actual:c.width/c.height,ratio:r.width/r.height,portrait:window.MorrowwishArcadeViewport?.state?.portrait}});
    assert.ok(layout.w>90&&layout.h>90&&layout.x>=-2&&layout.y>=-2&&layout.x+layout.w<=width+2&&layout.y+layout.h<=height+2,JSON.stringify(layout));
    assert.ok(Math.abs(layout.actual-layout.ratio)<.05,JSON.stringify(layout));
    assert.equal(layout.portrait,height>width);
    await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
    const elapsed=await p.evaluate(()=>typeof window.__MW_GAMEPIX_PAUSED__!=='undefined'&&window.__MW_GAMEPIX_PAUSED__);
    assert.equal(elapsed,true);await p.waitForTimeout(200);
    await p.evaluate(()=>window.dispatchEvent(new Event('focus')));
   }
   if(slug==='pocket-aquarium'){
    const tank=await p.locator('#tank').boundingBox();assert.ok(tank.width>=width-3&&tank.height>=height-3,JSON.stringify(tank));
    await p.evaluate(()=>window.dispatchEvent(new Event('blur')));const t=await p.locator('#time').textContent();await p.waitForTimeout(1100);assert.equal(await p.locator('#time').textContent(),t);
    await p.evaluate(()=>window.dispatchEvent(new Event('focus')));
   }
   if(slug==='tiny-town'){
    const wish=p.locator('#cards .wish-card').first();
    const bounds=await p.locator('#board').boundingBox();
    assert.ok(bounds&&bounds.width>=110&&bounds.height>=110&&bounds.y>=-2&&bounds.y+bounds.height<=height+2,JSON.stringify({slug,width,height,bounds}));
    await wish.click();const tile=p.locator('#board .tile.target').first();await tile.waitFor({state:'visible'});
    const r=await tile.boundingBox();assert.ok(r&&r.width>=18&&r.height>=18&&r.y>=0&&r.y+r.height<=height+2,JSON.stringify(r));
    await tile.click();
   }
   if(slug==='elsewhere'){
    assert.ok(p.url().includes('delivery=hosted'));
    if(width>height){const art=await p.locator('.scene-picture').boundingBox();assert.ok(art&&art.width>=100&&art.height>=100&&art.y>=-2&&art.y+art.height<=height+2,JSON.stringify(art));}
    await p.locator('[data-choice]').first().click();
   }
   if(slug==='pocket-aquarium'){
    const r=await p.locator('#restart').boundingBox();assert.ok(r&&r.width>=30&&r.height>=18&&r.y+r.height<=height+2,JSON.stringify(r));
   }
   assert.equal(await p.locator('a[href="/"]:visible').count(),0);
   assert.equal(await p.locator('.mw-settings-share:visible').count(),0);
   assert.equal(metrics.length,0,JSON.stringify(metrics));assert.deepEqual(errors,[]);
   await p.screenshot({path:'test-results/gamepix-hosted/'+slug+'-'+width+'-play.png'});
   console.log('GAMEPIX HOSTED PASS',slug,width,height);
   await c.close();
  }
 }
}finally{await b.close()}
