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
   let start=p.locator(sel).first();
   if(slug==='elsewhere'){
    const main=p.locator('main'), last=p.locator('[data-world]').last();
    assert.ok(await p.locator('[data-world]').count()>=8,'Previously released dream worlds remain available');
    const scroll=await main.evaluate(e=>({height:e.clientHeight,content:e.scrollHeight,overflow:getComputedStyle(e).overflowY}));
    assert.ok(scroll.content>scroll.height&&scroll.overflow==='auto','Home must have a real scroll container '+JSON.stringify(scroll));
    const rect=await main.boundingBox();
    const cdp=height>width?await c.newCDPSession(p):null;
    const x=Math.round(rect.x+rect.width/2),y=Math.round(rect.y+rect.height*.78);
    for(let attempt=0;attempt<24;attempt++){
     const visible=await last.evaluate(e=>{const a=e.getBoundingClientRect(),m=e.closest('main').getBoundingClientRect();return a.top+a.height/2<m.bottom-12&&a.top+a.height/2>m.top+12});
     if(attempt>0&&visible)break;
     if(cdp){
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      for(let s=1;s<=8;s++){
       await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:Math.round(y-rect.height*.6*s/8)}]});
       await p.waitForTimeout(18);
      }
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     }else{await p.mouse.move(x,y);await p.mouse.wheel(0,Math.round(rect.height*.75));}
     await p.waitForTimeout(180);
    }
    assert.ok(await main.evaluate(e=>e.scrollTop>0),'Native wheel/swipe did not scroll Elsewhere');
    assert.ok(await last.evaluate(e=>{const a=e.getBoundingClientRect(),m=e.closest('main').getBoundingClientRect();return a.top+a.height/2<m.bottom-12&&a.top+a.height/2>m.top+12}),'Last story remains inaccessible after native scroll');
    await p.screenshot({path:'test-results/gamepix-hosted/elsewhere-'+width+'-scrolled.png'});
    start=last;
   }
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
    const grid=await p.locator('#board').boundingBox();
    assert.ok(grid&&grid.width>=Math.min(width,height)*.38&&grid.height>=Math.min(width,height)*.38&&grid.x>=-2&&grid.y>=-2&&grid.x+grid.width<=width+2&&grid.y+grid.height<=height+2,'Town map clipped '+JSON.stringify(grid));
    if(width>height&&height<=550){
      const rail=await p.locator('#cards').boundingBox();assert.ok(rail.x>=grid.x+grid.width-2,'Wish rail must be next to town map');
    }
    await p.locator('#cards .wish-card').first().click();
    await p.locator('#board .tile.target').first().click();
   }
   if(slug==='elsewhere'){
    assert.ok(p.url().includes('delivery=hosted'));
    assert.equal(await p.locator('main').evaluate(e=>e.scrollTop),0,'Opening story must reset home scroll');
    await p.locator('[data-choice]').first().scrollIntoViewIfNeeded();
    if(width>height&&height<=550){
     const art=await p.locator('#game .scene-picture').boundingBox(),choice=await p.locator('[data-choice]').first().boundingBox();
     assert.ok(art&&art.x>=-2&&art.y>=-2&&art.height>=height*.55&&art.y+art.height<=height+2&&choice.x>=art.x+art.width-2,'Story art and choices must fit side by side '+JSON.stringify({art,choice}));
    }
    await p.locator('[data-choice]').first().click();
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
