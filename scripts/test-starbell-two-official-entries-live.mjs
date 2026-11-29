import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
const host='https://morrowwish.vercel.app';
const browser=await chromium.launch({headless:true});
try{
 await mkdir('artifacts/official-entries',{recursive:true});
 for(const [mode,device] of [['landscape',{viewport:{width:1280,height:800}}],['portrait',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}]]){
  const ctx=await browser.newContext(device),page=await ctx.newPage();
  await page.goto(host+'/?lang=zh&qa=two-entries-'+mode,{waitUntil:'domcontentloaded'});
  const links=page.locator('#rpg .starbell-preview-options a');
  await page.waitForFunction(()=>document.querySelectorAll('#rpg .starbell-preview-options a').length===2);
  assert.deepEqual(await links.evaluateAll(as=>as.map(a=>({mode:a.dataset.starbellMode,path:new URL(a.href).pathname,query:new URL(a.href).searchParams.get('mode')}))),[{mode:'portrait',path:'/starbell/',query:'portrait'},{mode:'landscape',path:'/starbell/',query:'landscape'}]);
  const cover=page.locator('#rpg .feature-art img');await cover.evaluate(im=>im.decode());
  assert.ok(await cover.evaluate(im=>im.naturalWidth>0&&new URL(im.currentSrc).pathname==='/art/starbell-cover.webp'));
  await page.locator('#rpg').scrollIntoViewIfNeeded();await page.screenshot({path:'artifacts/official-entries/home-'+mode+'.png'});
  await page.locator('#rpg .starbell-'+mode+'-button').click();
  await page.waitForURL(u=>u.origin===host&&u.pathname==='/starbell/'&&u.searchParams.get('mode')===mode,{timeout:30000});
  await page.locator('#intro-start').waitFor({state:'visible',timeout:45000});
  await page.waitForFunction(()=>window.State?.listSaveSlots&&window.CatBondCanonicalWorld);
  assert.equal(await page.evaluate(()=>State.SAVE_SLOTS_KEY),'starbell_web_catbond_save_slots_v1');
  if(mode==='portrait'){const im=page.locator('.cb-title-cover-art');await im.waitFor({state:'visible'});await im.evaluate(im=>im.decode());assert.ok(await im.evaluate(im=>im.naturalWidth>0&&im.currentSrc.includes('mobile-portrait')));}
  else{const el=page.locator('#stage #intro .cb-title-landscape');await el.waitFor({state:'visible'});assert.ok(await el.evaluate(async e=>{const src=getComputedStyle(e).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];if(!src)return false;const im=new Image();im.src=src;await im.decode();return im.naturalWidth>0;}));}
  await page.screenshot({path:'artifacts/official-entries/game-'+mode+'.png'});
  console.log('LIVE OFFICIAL ENTRY AND COVER PASS',mode,page.url());await ctx.close();
 }
}finally{await browser.close();}
