// Targeted real-browser copy acceptance. No production traffic or full campaign replay.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const root=process.env.GAME_BROWSER_TEST_URL||'http://127.0.0.1:8765/pawsibly-innocent/';
await mkdir('test-results',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
 for(const [w,h,portal] of [[1250,900,false],[390,844,false],[907,510,true],[320,568,true]]){
  const page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/api/session',r=>r.fulfill({status:204,body:''}));
  try{
   const url=new URL(root);if(portal)url.searchParams.set('platform','crazygames');
   await page.goto(url.toString(),{waitUntil:'load',timeout:40000});
   await page.waitForFunction(()=>!!window.__PAWSIBLY_TEST__?.getState());
   for(const lang of ['en','zh']){
    await page.evaluate(lang=>window.MorrowwishI18n.set(lang),lang);
    await page.waitForFunction(lang=>document.documentElement.lang===(lang==='zh'?'zh-CN':'en'),lang);
    const v=await page.evaluate(()=>{
     const read=id=>document.getElementById(id)?.textContent?.trim()||'';
     const rect=id=>document.getElementById(id).getBoundingClientRect().toJSON();
     const board=rect('board'),controls=['roomNum','roomTag','heistStatus','menuButton','guideHelp','tool','wait','bonusQuick'].map(rect);
     const strategy=document.getElementById('strategyText');
     return {board,controls,tip:read('visionTip'),strategy:read('strategyText'),goal:read('strategyProgress'),aria:document.getElementById('board').getAttribute('aria-label'),got:window.__PAWSIBLY_TEST__.getState().got,
      strategyFits:!strategy.getClientRects().length||strategy.scrollWidth<=strategy.clientWidth+1,
      horizontal:document.documentElement.scrollWidth,body:document.querySelector('main').innerText};
    });
    assert.equal(v.got,0);
    assert.ok(v.tip&&v.strategy&&v.goal&&v.aria&&v.strategyFits);
    if(lang==='zh'){assert.match(v.tip,/[一-龯]/u);assert.match(v.strategy,/[一-龯]/u);assert.deepEqual(v.body.match(/[A-Za-z]{3,}/g)||[],[]);}
    else {assert.match(v.tip,/[A-Za-z]/);assert.match(v.strategy,/[A-Za-z]/);}
    assert.ok(v.horizontal<=w+2&&Math.abs(v.board.width/v.board.height-10/7)<.02);
    for(const c of v.controls)assert.ok(c.width>0&&c.height>0&&c.left>=-1&&c.right<=w+1&&c.top>=-1&&c.bottom<=h+1,'Visible HUD control outside viewport '+JSON.stringify({w,h,lang,c}));
    if(portal)assert.ok(v.board.left>=-1&&v.board.right<=w+1&&v.board.top>=-1&&v.board.bottom<=h+1,'Portal board must be complete');
    await page.locator('#guideHelp').click();
    assert.ok(await page.locator('[data-tab-panel="help"]').isVisible());
    for(const id of ['howTitle','howBody','ruleStep1Title','ruleStep1Text','ruleStep2Title','ruleStep2Text','ruleStep3Title','ruleStep3Text','helpLegend']){
     const value=await page.locator('#'+id).textContent();assert.ok(value?.trim(),id+' missing '+lang);
    }
    await page.locator('#menuClose').click();
    await page.screenshot({path:'test-results/pawsibly-copy-'+w+'x'+h+'-'+lang+'.png'});
   }
   const b=await page.locator('#board').boundingBox();
   await page.locator('#board').click({position:{x:b.width*.25,y:b.height*.5}});
   await page.waitForFunction(()=>window.__PAWSIBLY_TEST__.getState().got===1);
   assert.deepEqual(errors,[]);
   console.log('PAWSIBLY COPY PASS',w,h,portal?'portal':'studio');
  }finally{await page.close();}
 }
}finally{await browser.close();}
