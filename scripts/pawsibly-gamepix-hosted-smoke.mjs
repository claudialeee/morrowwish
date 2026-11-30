import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const origin=process.env.PAWS_HOSTED_ORIGIN||'http://127.0.0.1:8765';
fs.mkdirSync('test-results',{recursive:true});
try{
 for(const [width,height] of [[1280,720],[620,349],[390,844]]){
  const ctx=await browser.newContext({viewport:{width,height},locale:'en-US',hasTouch:height>width,isMobile:height>width});
  const page=await ctx.newPage(),errors=[],metrics=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().includes('/api/session'))metrics.push(r.url())});
  await page.goto(origin+'/pawsibly-innocent/?platform=gamepix&delivery=hosted&lang=en',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__PAWSIBLY_GPX_LOADED__&&window.__PAWSIBLY_READY__,null,{timeout:45000});
  const stage=await page.locator('#stage').boundingBox(),board=await page.locator('#board').boundingBox();
  await page.screenshot({path:'test-results/paws-hosted-'+width+'-initial.png'});
  console.log('HOSTED FRAME',JSON.stringify({width,height,stage,board}));
  assert.ok(Math.abs(stage.x)<=3&&Math.abs(stage.y)<=3&&Math.abs(stage.width-width)<=3&&Math.abs(stage.height-height)<=3,'Stage must fill portal '+JSON.stringify(stage));
  assert.ok(board.width>100&&board.height>100&&board.y+board.height<=height+2&&board.x+board.width<=width+2,'Playable board must fit');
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
