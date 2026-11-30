import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const origin=process.env.PAWS_HOSTED_ORIGIN||'http://127.0.0.1:8765';
fs.mkdirSync('test-results',{recursive:true});
try{
 for(const [width,height] of [[1280,720],[1465,824],[907,510],[620,349],[360,640],[390,844]]){
  const ctx=await browser.newContext({viewport:{width,height},locale:'en-US',hasTouch:height>width,isMobile:height>width});
  const page=await ctx.newPage(),errors=[],metrics=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().includes('/api/session'))metrics.push(r.url())});
  await page.goto(origin+'/pawsibly-innocent/?platform=gamepix&delivery=hosted&lang=en',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__PAWSIBLY_GPX_LOADED__&&window.__PAWSIBLY_READY__,null,{timeout:45000});
  await page.evaluate(()=>document.fonts.ready);
  const stage=await page.locator('#stage').boundingBox(),board=await page.locator('#board').boundingBox(),hud=await page.locator('.in-game-top').boundingBox();
  await page.screenshot({path:'test-results/paws-hosted-'+width+'-initial.png'});
  console.log('HOSTED FRAME',JSON.stringify({width,height,stage,board,hud}));
  assert.ok(Math.abs(stage.x)<=3&&Math.abs(stage.y)<=3&&Math.abs(stage.width-width)<=3&&Math.abs(stage.height-height)<=3,'Stage must fill portal '+JSON.stringify(stage));
  assert.ok(board.width>100&&board.height>100&&board.y+board.height<=height+2&&board.x+board.width<=width+2,'Playable board must fit');
  assert.ok(Math.abs(board.width/board.height-10/7)<.025,'Board aspect ratio must remain 10:7');
  if(width>height){
    assert.ok(hud.x>=-2&&hud.y>=-2&&hud.x+hud.width<=board.x+2,'HUD must be beside, not above, the board '+JSON.stringify({hud,board}));
    assert.ok(hud.height>=height-3,'Landscape HUD must use full stage height');
    assert.ok(board.width>=width*.55&&board.height>=height*.76,'Board too small for landscape viewport '+JSON.stringify({width,height,board}));
    assert.ok(Math.abs(board.y+board.height/2-height/2)<=3,'Board must be vertically centered');
  }else{
    assert.ok(Math.abs(hud.x+hud.width/2-board.x-board.width/2)<=3,'Portrait HUD and board must be centered together');
    assert.ok(hud.y+hud.height<=board.y+2,'Portrait HUD must not overlap board');
  }
  const controls=await page.evaluate(()=>{const root=document.querySelector('.in-game-top'),r=root.getBoundingClientRect();return {height:root.clientHeight,scrollHeight:root.scrollHeight,clipped:['#roomTag','#heistStatus','#menuButton','#visionTip','#guardStatus','#tool','#wait','#bonusQuick'].filter(sel=>{const e=document.querySelector(sel),b=e.getBoundingClientRect();return b.width<1||b.height<1||b.left<r.left-2||b.right>r.right+2||b.top<r.top-2||b.bottom>r.bottom+2})}});
  assert.deepEqual(controls.clipped,[],'Essential HUD controls clipped '+JSON.stringify(controls));
  for(const sel of ['#stageHome','#back','#shareResult','#mw-fullscreen-toggle','.mw-settings-share'])assert.equal(await page.locator(sel).isVisible(),false,sel);
  assert.equal(await page.evaluate(()=>typeof window.__PAWSIBLY_TEST__),'undefined');
  const moves=()=>page.locator('#moves').textContent();
  const before=await moves();
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
  await page.keyboard.press('.');
  assert.equal(await moves(),before,'Paused input must not advance turns');
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  // Wait is an actual game turn, not a test hook.
  await page.keyboard.press('.');
  await page.waitForFunction(()=>window.__PAWSIBLY_GPX_STARTED__===true,null,{timeout:10000});
  assert.notEqual(await moves(),before,'Resume must advance turns');
  await page.locator('#menuButton').click();
  await page.locator('[data-game-tab="help"]').click();
  assert.equal(await page.locator('#back').isVisible(),false);
  assert.equal(await page.locator('.mw-settings-share').isVisible(),false);
  assert.equal(metrics.length,0,'Hosted game must not send first-party tracking');
  assert.deepEqual(errors,[]);
  await page.screenshot({path:'test-results/paws-hosted-'+width+'.png'});
  console.log('PAWS HOSTED SDK PASS',width,height);
  await ctx.close();
 }
}finally{await browser.close()}
