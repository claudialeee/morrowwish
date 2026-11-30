import fs from 'node:fs';
import assert from 'node:assert/strict';
import {chromium,devices} from 'playwright';
const ROOT='https://developer.crazygames.com',ID='2cfe1b3f-cf05-42b7-8e5a-733b56e424e7';
const email=process.env.CRAZYGAMES_STUDIO_EMAIL||'',password=process.env.CRAZYGAMES_STUDIO_PASSWORD||'';
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),body=page=>page.locator('body').innerText().catch(()=> '');
async function authenticated(page){
 if(!email||!password)throw Error('Morrow Wish CrazyGames studio password secret unavailable');
 for(let attempt=0;attempt<2;attempt++){
  await page.goto(ROOT+'/login',{waitUntil:'domcontentloaded',timeout:35000});
  await page.locator('input[type=password]').first().waitFor({state:'visible',timeout:14000}).catch(()=>{});
  const em=page.locator('input[placeholder*="@"],input[type=email],input[type=text]').first();
  const pw=page.locator('input[type=password]').first();
  if(!await em.isVisible().catch(()=>false)||!await pw.isVisible().catch(()=>false))continue;
  await em.fill(email);await pw.fill(password);
  const sign=page.getByRole('button',{name:/^log ?in$/i}).first();
  await sign.click({timeout:7000}).catch(()=>{});
  await page.waitForURL(u=>!u.pathname.endsWith('/login'),{timeout:15000}).catch(()=>{});
  await sleep(1200);
  if(!page.url().endsWith('/login')){
    await page.goto(ROOT+'/games',{waitUntil:'domcontentloaded',timeout:32000});
    await page.getByText('My Games',{exact:true}).first().waitFor({timeout:12000}).catch(()=>{});
    await sleep(1000);
    if(await page.getByText('Cat Bond',{exact:true}).first().isVisible().catch(()=>false))return true;
    if(await page.getByText('Cat Bond',{exact:true}).first().waitFor({timeout:16000}).then(()=>true).catch(()=>false))return true;
  }
  const txt=(await body(page)).toLowerCase();
  if(/captcha|account locked|too many attempts|verify your account/.test(txt))throw Error('CrazyGames login requires human verification');
 }
 return false;
}

const dir='release-kit/pawsibly/cg-live';fs.mkdirSync(dir,{recursive:true});
const report={id:ID,readOnly:true,results:[],status:'pending'};
let browser;
try{
 browser=await chromium.launch({channel:'chrome',headless:true});
 const ctx=await browser.newContext({viewport:{width:1602,height:927},locale:'en-US'});
 let page=await ctx.newPage();
 // Production deploy must be visible first, not merely merged.
 let ready=false;
 for(let i=0;i<40;i++){const res=await ctx.request.get('https://morrowwish.vercel.app/pawsibly-innocent/?verify='+Date.now()).catch(()=>null);if(res?.ok()&& (await res.text()).includes('cg-iframe-fit-20261129')){ready=true;break;}await sleep(10000);}
 assert.ok(ready,'Latest production HTML not deployed');
 assert.ok(await authenticated(page),'Portal login did not verify existing dashboard');
 await page.goto('https://www.crazygames.com/preview/'+ID,{waitUntil:'domcontentloaded',timeout:45000});
 await page.getByText(/Pawsibly Innocent/i).first().waitFor({timeout:30000});
 const essential=page.getByRole('button',{name:/^Only Essential$/i}).first();
 if(await essential.isVisible().catch(()=>false)){await essential.click();await essential.waitFor({state:'hidden',timeout:10000});}
 else if(await essential.waitFor({state:'visible',timeout:6000}).then(()=>true).catch(()=>false)){await essential.click();await essential.waitFor({state:'hidden',timeout:10000});}
 await sleep(2000);
 for(const [w,h] of [[1602,927],[1280,800],[390,844]]){
  const mobile=w<h;
  if(mobile){
   const mc=await browser.newContext({...devices['Pixel 7'],viewport:{width:w,height:h},locale:'en-US',storageState:await ctx.storageState()});
   page=await mc.newPage();
   await page.goto('https://www.crazygames.com/preview/'+ID,{waitUntil:'domcontentloaded',timeout:45000});
   await page.waitForTimeout(2500);
   const ce=page.getByRole('button',{name:/^Only Essential$/i}).first();if(await ce.isVisible().catch(()=>false)){await ce.click();await ce.waitFor({state:'hidden',timeout:10000});}
   await page.screenshot({path:dir+'/mobile-before-start.png'});
   report.mobileBefore={body:(await body(page)).slice(0,1800),controls:await page.locator('button:visible,a:visible,[role=button]:visible').evaluateAll(es=>es.map(e=>({text:(e.innerText||e.getAttribute('aria-label')||e.getAttribute('title')||'').trim().slice(0,100)})).filter(e=>e.text).slice(0,45))};
   for(const re of [/^(play now|play game|start game|play in browser|play)$/i,/^play pawsibly innocent!?$/i]){
    const play=page.getByRole('button',{name:re}).first();
    if(await play.isVisible().catch(()=>false)){await play.tap();report.mobileStart='pressed '+re;await sleep(2000);break;}
   }
  }else{await page.setViewportSize({width:w,height:h});await sleep(1300);}
  let f;for(let i=0;i<40;i++){f=page.frames().find(f=>/morrowwish\.vercel\.app\/pawsibly-innocent\//.test(f.url()));if(f)break;await sleep(500);}
  assert.ok(f,'Actual CrazyGames game iframe missing');
  try{await f.locator('#board').waitFor({state:'visible',timeout:20000});}catch(e){await page.screenshot({path:dir+'/mobile-hidden-board.png'});report.hiddenBoard={body:(await body(page)).slice(0,1800),viewport:await f.evaluate(()=>({w:innerWidth,h:innerHeight})).catch(()=>null)};throw e;}await page.waitForTimeout(1500);
  const data=await f.evaluate(()=>{const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom,visible:getComputedStyle(e).visibility==='visible'&&getComputedStyle(e).display!=='none'}};return {vw:innerWidth,vh:innerHeight,embedded:document.documentElement.classList.contains('cg-embedded'),stage:rect(document.querySelector('#stage')),board:rect(document.querySelector('#board')),controls:['roomNum','roomTag','heistStatus','menuButton','guideHelp','tool','wait','bonusQuick'].map(id=>({id,...rect(document.getElementById(id))})),js:[...document.scripts].find(s=>s.src.includes('/pawsibly-innocent/game.js'))?.src,css:[...document.querySelectorAll('link[rel=stylesheet]')].find(s=>s.href.includes('/pawsibly-innocent/single-screen.css'))?.href};});
  report.results.push({outer:[w,h],...data});await page.screenshot({path:dir+'/'+w+'x'+h+'.png'});
  console.log('ACTUAL CRAZYGAMES FRAME',JSON.stringify(data));
  assert.ok(data.embedded&&data.js?.includes('cg-iframe-fit-20261129')&&data.css?.includes('cg-iframe-fit-20261129'),'Actual embed uses old layout');
  const fit=r=>r.visible&&r.w>0&&r.h>0&&r.x>=-1&&r.y>=-1&&r.right<=data.vw+1&&r.bottom<=data.vh+1;
  assert.ok(fit(data.board)&&Math.abs(data.board.w/data.board.h-10/7)<.02,'Entire actual board must fit');
  assert.ok(data.controls.every(fit),'Every real HUD element must fit');
  if(w===1602||mobile){const spot=await f.locator('#coachSpot').boundingBox();assert.ok(spot);const hit=await page.evaluate(({x,y})=>{const e=document.elementFromPoint(x,y);return {tag:e?.tagName,id:e?.id,cls:e?.className?.toString().slice(0,160)};},{x:spot.x+spot.width/2,y:spot.y+spot.height/2});report.clickHit=hit;console.log('REAL POINTER TARGET',JSON.stringify(hit));if(mobile){
    await f.evaluate(()=>{window.__qaTouchTrace=[];for(const type of ['pointerdown','pointerup','pointercancel','touchstart','touchend','touchcancel','click'])document.addEventListener(type,e=>{const t=e.changedTouches?.[0]||e;window.__qaTouchTrace.push({type,tag:e.target?.tagName,id:e.target?.id,x:t.clientX,y:t.clientY,pointerType:e.pointerType,primary:e.isPrimary});},true);});
    const board=f.locator('#board');const br=await board.boundingBox();const target=await f.evaluate(()=>{const b=document.querySelector('#board').getBoundingClientRect(),c=document.querySelector('#coachSpot').getBoundingClientRect();return{x:c.x+c.width/2-b.x,y:c.y+c.height/2-b.y,hit:document.elementFromPoint(c.x+c.width/2,c.y+c.height/2)?.id,coach:document.querySelector('#coachSpot').className};});report.mobileTarget={...target,board:br,spot};
    assert.equal(target.hit,'board','Touch target must be the actual playable canvas');
    await board.tap({position:{x:target.x,y:target.y},timeout:12000});
    await sleep(1000);report.mobileTouchTrace=await f.evaluate(()=>window.__qaTouchTrace);console.log('ACTUAL TOUCH TRACE',JSON.stringify(report.mobileTouchTrace));await page.screenshot({path:dir+'/mobile-after-tap.png'});
   }else await page.mouse.click(spot.x+spot.width/2,spot.y+spot.height/2);await f.waitForFunction(()=>/1\s*\/\s*3/.test(document.querySelector('#fishCount')?.textContent||''),{},{timeout:10000});if(mobile)report.mobileFishCollected=true;else report.fishCollected=true;await page.screenshot({path:dir+(mobile?'/mobile-fish-collected.png':'/fish-collected.png')});}
 }
 report.status='pass';
}catch(e){report.status='fail';report.error=String(e.message);process.exitCode=1;}finally{fs.writeFileSync(dir+'/report.json',JSON.stringify(report,null,2));console.log('LIVE PORTAL RECEIPT',JSON.stringify(report));await browser?.close();}
