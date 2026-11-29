import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
const host='https://morrowwish.vercel.app';
const browser=await chromium.launch({headless:true});
try{
 await mkdir('artifacts/official-route',{recursive:true});
 for(const [name,device] of [['desktop',{viewport:{width:1280,height:800}}],['portrait',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}]]){
  const ctx=await browser.newContext(device),page=await ctx.newPage();
  await page.goto(host+'/?lang=zh&qa=official-entry-'+name,{waitUntil:'domcontentloaded'});
  const play=page.locator('#rpg a.starbell-button');
  await play.waitFor({state:'visible'});
  await page.waitForFunction(()=>[...document.querySelectorAll('#rpg a[data-starbell-mode]')].every(a=>new URL(a.href).origin===location.origin&&new URL(a.href).pathname==='/starbell/'));
  await play.click();
  await page.waitForURL(u=>u.origin===host&&u.pathname==='/starbell/',{timeout:30000});
  await page.locator('#intro-start').waitFor({state:'visible',timeout:45000});
  await page.waitForFunction(()=>window.State?.listSaveSlots&&window.CatBondCanonicalWorld);
  assert.equal(await page.evaluate(()=>State.SAVE_SLOTS_KEY),'starbell_web_catbond_save_slots_v1');
  const actual=await page.evaluate(async()=>({sha:document.body.dataset.sourceSha,version:(await(await fetch('/starbell/preview-version.json?qa=official-entry')).json()).sha,pathname:location.pathname}));
  assert.equal(actual.sha,actual.version);assert.equal(actual.pathname,'/starbell/');
  await page.screenshot({path:'artifacts/official-route/'+name+'.png'});
  console.log('LIVE OFFICIAL HOMEPAGE CLICK PASS',name,JSON.stringify(actual));
  await ctx.close();
 }
}finally{await browser.close();}
