import fs from 'node:fs';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';
const out='.check/portal-final',platforms=['y8','gamepix','gamedistribution'];
const srv=spawn('python3',['-m','http.server','18776','--bind','127.0.0.1','--directory',out],{stdio:'ignore'});
const host='http://127.0.0.1:18776';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const report=[];
let browser;
try{
 for(let i=0;i<60;i++){try{if((await fetch(host+'/y8/index.html')).ok)break}catch{}await wait(200)}
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const cases=platforms.flatMap(platform=>[['wide',1280,720],['portrait',390,844]].map(v=>[platform,...v]));cases.push(['gamepix','compact',907,510],['gamepix','short',800,450],['gamepix','small-portrait',360,640],['gamepix','small',620,349]);
 for(const [platform,aspect,w,h] of cases){
  const ctx=await browser.newContext({viewport:{width:w,height:h},isMobile:h>w,hasTouch:h>w,locale:'en-US'});
  const page=await ctx.newPage(),errors=[],missing=[],sdkFailures=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(host)&&!r.url().endsWith('/favicon.ico'))missing.push({url:r.url(),status:r.status()})});
  page.on('requestfailed',r=>{if(!r.url().startsWith(host))sdkFailures.push({origin:new URL(r.url()).hostname,error:r.failure()?.errorText})});
  const result={platform,aspect,viewport:[w,h],status:'FAIL'};
  try{
   await page.goto(host+'/'+platform+'/index.html?lang=en&debug=1',{waitUntil:'domcontentloaded',timeout:40000});
   await page.waitForFunction(()=>window.__game&&window.__CAT_BOND_READY__&&window.CatBondArtworkStatus?.breedsLoaded&&window.CatBondPremiumCinematics?.ready,null,{timeout:35000});
   await page.locator('#intro-start').waitFor({state:'visible'});
   await page.evaluate(()=>document.fonts.ready);await wait(1200);
   result.cover=await page.evaluate(()=>{const root=document.querySelector('#intro'),r=root.getBoundingClientRect();const nodes=[...root.querySelectorAll(':scope > :not(#intro-stars), .intro-features span')].filter(e=>!e.hidden&&getComputedStyle(e).display!=='none');const clipped=nodes.filter(e=>{const b=e.getBoundingClientRect();return b.left<r.left-2||b.right>r.right+2||b.top<r.top-2||b.bottom>r.bottom+2}).map(e=>e.id||e.className||e.textContent);return {scrollHeight:root.scrollHeight,clientHeight:root.clientHeight,features:root.querySelectorAll('.intro-features span').length,clipped}});
   if(result.cover.features!==4||result.cover.clipped.length||result.cover.scrollHeight>result.cover.clientHeight+3)throw Error('Incomplete intro cover '+JSON.stringify(result.cover));
   await page.screenshot({path:out+'/intro-'+platform+'-'+aspect+'.jpg',type:'jpeg',quality:90});
   if(aspect!=='small'){
   if(platform==='y8'){await page.waitForFunction(()=>window.__CAT_BOND_Y8_INIT_CALLED__===true&&window.__Y8_APP_ID__==='6b03c68de66f1e145668b4c9'&&window.__Y8_GAME_ID__==='295003',null,{timeout:20000});result.y8SdkInit=true}
   if(platform==='gamedistribution'){await page.waitForFunction(()=>window.GD_OPTIONS?.gameId==='d6293ef463664c8ea4473d16604951f4'&&typeof window.CatBondGD?.requestPreroll==='function'&&typeof window.gdsdk?.showAd==='function',null,{timeout:20000});result.gdSdkLoaded=true}
   await page.locator('#intro-start').click();
   await page.locator('#panel.open .dex-cell').first().click({timeout:100000});
   await page.waitForFunction(()=>State.S.cats.length>0&&__game.scene==='yard');
   result.layout=await page.evaluate(()=>{const stage=document.querySelector('#stage').getBoundingClientRect();return {host:CatBondPlatform.host,crazygames:CatBondPlatform.crazygames,shared:document.documentElement.classList.contains('cb-cg'),stage:[stage.x,stage.y,stage.width,stage.height],dock:!!document.querySelector('#cg-yard-dock'),hud:!!document.querySelector('#cg-battle-hud')}});
   if(result.layout.host!==platform||result.layout.crazygames||!result.layout.shared||!result.layout.dock||!result.layout.hud||Math.abs(result.layout.stage[0])>2||Math.abs(result.layout.stage[1])>2||Math.abs(result.layout.stage[2]-w)>3||Math.abs(result.layout.stage[3]-h)>3)throw Error('Shared portal layout mismatch '+JSON.stringify(result.layout));
   result.starter=await page.evaluate(()=>State.S.cats[0].species);
   result.debugRemoved=await page.evaluate(()=>!document.querySelector('#fab-debug-unlock,#btn-debug'));
   if(!result.debugRemoved)throw Error('Debug control exposed');
   await page.evaluate(()=>{PortalPause.set('sdk',true);PortalPause.set('blur',false);PortalPause.set('hidden',false)});
   const t=await page.evaluate(()=>__game.t);await wait(300);
   if(Math.abs(await page.evaluate(()=>__game.t)-t)>.001)throw Error('Pause did not freeze gameplay');
   await page.evaluate(()=>PortalPause.set('sdk',false));await wait(400);
   if(await page.evaluate(()=>__game.t)<=t)throw Error('Resume failed');
   result.pauseResume=true;
   await page.evaluate(()=>UI.openSkillEditor(State.S.cats[0]));
   await page.waitForSelector('.build-chip',{timeout:10000});result.skillMenu=true;
   // Use the actual in-game bond iframe, which must be included in the standalone build.
   await page.evaluate(()=>{UI.closeAll();const a=State.S.cats[0],b=State.makeCat('xiaohui',{affinity:85});State.S.cats.push(b);CatRelations.grow(a,b,90);CatRelations.choose(a,b);State.save();UI.openBondPanel()});
   await page.locator('#duo-preview').click({timeout:10000});
   await page.waitForFunction(()=>document.querySelector('#cb-duo-viewer iframe')?.contentWindow?.__duoPreviewReady===true,null,{timeout:15000});
   result.duoPreview=true;
   await page.locator('.cb-duo-viewer-close').click();
   await page.evaluate(()=>UI.closeAll());
   if(platform==='gamepix'){
    await page.waitForFunction(()=>window.GamePix&&window.__CAT_BOND_GPX_LOADED__&&window.__CAT_BOND_GPX_STARTED__,null,{timeout:15000});
    result.officialLocalSdk=true;
   }
   }
   result.status=errors.length||missing.length?'FAIL':'PASS';
  }catch(e){result.error=String(e.message).slice(0,1000)}
  result.errors=errors;result.missingLocalFiles=missing;result.externalRequestFailures=sdkFailures;
  await page.screenshot({path:out+'/qa-'+platform+'-'+aspect+'.jpg',type:'jpeg',quality:86}).catch(()=>{});
  report.push(result);console.log(JSON.stringify(result));await ctx.close();
 }
}finally{await browser?.close();srv.kill('SIGTERM');fs.writeFileSync(out+'/browser-report.json',JSON.stringify(report,null,2))}
if(report.length!==10||report.some(r=>r.status!=='PASS'))process.exitCode=1;
