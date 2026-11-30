import {chromium} from 'playwright';import assert from 'node:assert/strict';import fs from 'node:fs';
const origin=process.env.STARBELL_HOSTED_ORIGIN||'http://127.0.0.1:8765';
const b=await chromium.launch({headless:true,args:['--no-sandbox']});
fs.mkdirSync('test-results/starbell-gamepix',{recursive:true});
try{
 for(const [width,height] of [[1280,720],[620,349],[360,640]]){
  const c=await b.newContext({viewport:{width,height},hasTouch:height>width,isMobile:height>width,locale:'en-US'});
  const p=await c.newPage(),errors=[],metrics=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.url().includes('/api/starbell-preview-session'))metrics.push(r.url())});
  await p.goto(origin+'/starbell/?platform=gamepix&delivery=hosted&lang=en',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.__STARBELL_GPX_LOADED__===true,null,{timeout:60000});
  const title=p.locator('#intro-start'),cont=p.locator('#intro-continue');await title.waitFor({state:'visible'});
  for(const loc of [title,cont]){const x=await loc.boundingBox();assert.ok(x&&x.x>=-1&&x.y>=-1&&x.x+x.width<=width+1&&x.y+x.height<=height+1,JSON.stringify(x))}
  await p.screenshot({path:'test-results/starbell-gamepix/'+width+'-title.png'});
  await title.click();await p.locator('#intro-slot-list [data-slot="slot1"]').click();
  await p.waitForFunction(()=>window.__STARBELL_GPX_STARTED__&&window.__CAT_BOND_STARTED__,null,{timeout:30000});
  await p.waitForFunction(()=>window.__game?.scene==='yard'||window.__game?.scene==='map',null,{timeout:20000});
  const prompt=p.locator('#cb-player-first-intro');await prompt.waitFor({state:'visible',timeout:20000});
  const controls=prompt.locator('button');assert.equal(await controls.count(),2);
  for(const button of await controls.all()){const r=await button.boundingBox();assert.ok(r&&r.height>=43&&r.height<=50&&r.x>=-1&&r.y>=-1&&r.x+r.width<=width+1&&r.y+r.height<=height+1,'Compact prologue button: '+JSON.stringify(r))}
  const bell=await prompt.locator('img').boundingBox();assert.ok(bell&&bell.width<=27&&bell.height<=29,'Compact bell: '+JSON.stringify(bell));
  await p.screenshot({path:'test-results/starbell-gamepix/'+width+'-compact-prologue.png'});
  const start=await p.evaluate(()=>{window.__testClockFired=0;StarbellGamePix.clock.setTimeout(()=>window.__testClockFired++,400);window.dispatchEvent(new Event('blur'));return {t:__game.t,clock:StarbellGamePix.clock.now()}});
  await p.waitForTimeout(700);
  const end=await p.evaluate(()=>({t:__game.t,clock:StarbellGamePix.clock.now(),fired:window.__testClockFired}));
  assert.equal(end.fired,0);assert.ok(Math.abs(start.t-end.t)<.001);assert.ok(Math.abs(start.clock-end.clock)<5);
  await p.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await p.waitForFunction(()=>window.__testClockFired===1,null,{timeout:3000});
  assert.equal(await p.locator('#cb-home:visible').count(),0);
  assert.equal(metrics.length,0,JSON.stringify(metrics));assert.deepEqual(errors,[]);
  await p.screenshot({path:'test-results/starbell-gamepix/'+width+'-play.png'});
  console.log('STARBELL HOSTED SDK PASS',width,height);await c.close();
 }
}finally{await b.close()}
