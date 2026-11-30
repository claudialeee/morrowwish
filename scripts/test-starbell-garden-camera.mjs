import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {gardenDiscovery} from './starbell-garden-qa.mjs';
const browser=await chromium.launch({headless:true}),origin=process.env.CAT_BOND_SMOKE_ORIGIN||'http://127.0.0.1:8765';
try{
 for(const [name,opts,lang] of [['wide',{viewport:{width:1280,height:800}},'en'],['portrait',{viewport:{width:390,height:844},isMobile:true,hasTouch:true},'zh']].filter(([p])=>!process.env.STARBELL_FOCUS_PROFILE||p===process.env.STARBELL_FOCUS_PROFILE)){
  const ctx=await browser.newContext(opts),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/cat-bond/?developer=1&qa=garden-camera&region=garden&reset=1&lang='+lang);
  await page.waitForFunction(()=>__game?._yardCamera&&document.querySelector('#map-menu'));
  const snapshot=()=>page.evaluate(()=>{const g=__game,c=g._yardCamera,p=g.yardPlayer();return {z:c.z,tx:c.tx,ty:c.ty,follow:c.follow,manual:c.manual,W:g.W,H:g.H,x:p.x,y:p.y};});
  const menu=async id=>{await page.locator('#map-menu').click();await page.locator('[data-system="page-camera"]').click();await page.locator('[data-system="garden-camera-'+id+'"]').click();};
  if(name==='wide'){
    const fixed=await snapshot();assert.deepEqual([fixed.z,fixed.tx,fixed.ty,fixed.follow],[1,0,0,false]);
    const box=await page.locator('#scene').boundingBox();await page.mouse.move(box.x+box.width*.5,box.y+box.height*.48);await page.mouse.wheel(0,-500);
    assert.equal(await page.evaluate(()=>__game.yardCameraZoom(2)),false);assert.equal(await page.evaluate(()=>__game.yardCameraFollow()),false);assert.equal((await snapshot()).z,1);
    await gardenDiscovery(page,'seed');assert.ok(await page.evaluate(()=>GardenExploration.read(State.S).seed));
  }else{
  await menu('overview');let c=await snapshot();assert.equal(c.z,1);assert.equal(c.tx,0);assert.equal(c.ty,0);
  const before=await snapshot();
  const box=await page.locator('#scene').boundingBox();
  const free=async (spread=0)=>page.evaluate(({spread})=>{const c=document.getElementById('scene'),r=c.getBoundingClientRect();for(const fy of [.48,.40,.56,.33,.65,.72])for(const fx of [.5,.42,.58,.32,.68]){const x=r.left+r.width*fx,y=r.top+r.height*fy;if([x-spread,x,x+spread].every(a=>document.elementFromPoint(a,y)===c))return {x,y};}throw Error('No unobstructed canvas points '+JSON.stringify({r:r.toJSON(),center:document.elementFromPoint(r.left+r.width*.5,r.top+r.height*.48)?.outerHTML.slice(0,500)}));},{spread});
  if(name==='wide'){await page.mouse.move(box.x+box.width*.5,box.y+box.height*.48);await page.mouse.wheel(0,-500);}
  else{
    const dev=await ctx.newCDPSession(page);
    const {x,y}=await free(35);
    await page.evaluate(()=>{window.__gardenTouchQA=[];for(const type of ['touchstart','touchmove','touchend','touchcancel'])document.addEventListener(type,e=>{window.__gardenTouchQA.push({type:e.type,n:e.touches.length,target:e.target.id||e.target.className,z:__game._yardCamera.z,points:[...e.touches].map(t=>[t.clientX,t.clientY])})},{capture:true,passive:true});});
    await dev.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x-35,y,id:0}]});
    await dev.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x-35,y,id:0},{x:x+35,y,id:1}]});
    for(let d=45;d<=85;d+=10){await dev.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-d,y,id:0},{x:x+d,y,id:1}]});await page.waitForTimeout(30);}
    await dev.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    console.log('GARDEN TOUCH PINCH',JSON.stringify(await page.evaluate(()=>({events:__gardenTouchQA,z:__game._yardCamera.z,gesture:__game._yardTouchGesture}))));
  }
  await page.waitForFunction(()=>__game._yardCamera.z>1.5);
  c=await snapshot();assert.equal(c.follow,false);
  const {x,y}=name==='wide'?{x:box.x+box.width*.52,y:box.y+box.height*.48}:await free(0);
  if(name==='wide'){await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+45,y+40,{steps:5});await page.mouse.up();}
  else{const dev=await ctx.newCDPSession(page);await dev.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:0}]});await dev.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+45,y:y+40,id:0}]});await dev.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
  const pan=await snapshot();assert.ok(Math.abs(pan.tx-c.tx)+Math.abs(pan.ty-c.ty)>10,'drag pans');
  assert.ok(Math.hypot(pan.x-before.x,pan.y-before.y)<15,'drag/pinch must not trigger walking');
  const roundtrip=await page.evaluate(()=>{const g=__game,c=g._yardCamera,p=g.yardPlayer(),q=g.yardInputPoint(p.x*c.z+c.tx,p.y*c.z+c.ty);return Math.hypot(q.x-p.x,q.y-p.y)});
  assert.ok(roundtrip<1e-6,'hit-test inverse');
  await menu('out');assert.ok((await snapshot()).z<pan.z);
  await menu('in');assert.ok((await snapshot()).z>1);
  await menu('follow');assert.equal((await snapshot()).follow,true);
  await gardenDiscovery(page,'seed',{touch:name==='portrait'});
  const receipt=page.locator('#toasts .toast').filter({hasText:lang==='zh'?'获得：浅金色种子':'Received: Golden seed'});
  await receipt.waitFor({state:'visible'});
  const bounds=await receipt.boundingBox(),stage=await page.locator('#stage').boundingBox();
  assert.ok(bounds.y>=stage.y&&bounds.y+bounds.height<stage.y+stage.height*.5,'Reward receipt must be in upper half of stage');
  assert.ok(bounds.x>=stage.x&&bounds.x+bounds.width<=stage.x+stage.width,'Reward receipt must fit stage');
  assert.ok((await snapshot()).z>1,'discovery at zoomed view');
  await menu('overview');assert.equal((await snapshot()).z,1);
  assert.ok(await page.evaluate(()=>GardenExploration.read(State.S).seed),'discovery remains reachable');
  }
  // An unlocked but unbuilt site must not render, intercept movement, or block placement.
  // The same site becomes interactive immediately after construction. This isolated
  // fixture is restored without saving either state to the player's slot.
  const projects=await page.evaluate(async()=>{
   const g=__game,s=State.S,oldRes=s.resonance,oldGarden=s.sunlitGarden;
   const art=new Image();art.src='assets/garden/projects/harbor.svg';await art.decode();
   const w=g.W,h=g.H,portrait=h>w*1.12,f=World.gardenArtworkRect(w,h),x=f.x+f.width*(portrait?.18:.085),y=f.y+f.height*(portrait?.57:.79),size=Math.min(f.width*(portrait?.23:.1),f.height*.24,126),hitY=y-size*.55;
   const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const context=canvas.getContext('2d');
   try{
    s.resonance={...oldRes,sanctuaries:['harbor']};
    s.sunlitGarden={...oldGarden,projects:{}};
    GardenProjects.draw(context,w,h,0);
    const unbuilt={tap:GardenProjects.tap(x,hitY),blocked:GardenProjects.placementBlocked(x,y)};
    UI.closeAll({refreshYard:false});
    s.sunlitGarden.projects.harbor={level:1,visits:0,lastTendedAt:0};
    GardenProjects.draw(context,w,h,0);
    const built={tap:GardenProjects.tap(x,hitY),blocked:GardenProjects.placementBlocked(x,y)};
    return {unbuilt,built};
   }finally{
    if(oldRes===undefined)delete s.resonance;else s.resonance=oldRes;
    if(oldGarden===undefined)delete s.sunlitGarden;else s.sunlitGarden=oldGarden;
    UI.closeAll({refreshYard:false});GardenProjects.draw(context,w,h,0);
   }
  });
  assert.deepEqual(projects,{unbuilt:{tap:false,blocked:false},built:{tap:true,blocked:true}},'Only actually built garden sites own hit areas');
  console.log('GARDEN PROJECT HIT AREA PASS',name,lang);
  assert.deepEqual(errors,[]);console.log('GARDEN CAMERA PASS',name,lang);
  await ctx.close();
 }
}finally{await browser.close()}
