import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
await mkdir('artifacts',{recursive:true});
import {campaign} from '../public/cat-bond/js/resonance/campaign.mjs';
import {makeEngine} from '../public/cat-bond/js/resonance/engine.mjs';
import {layouts} from '../public/cat-bond/js/resonance/world-exploration.mjs';
import {skyLaunch} from '../public/cat-bond/js/resonance/sky-flight.mjs';
const origin=process.env.CAT_BOND_SMOKE_ORIGIN||'http://127.0.0.1:8765';
const profile=process.env.STARBELL_MINIGAME_PROFILE||'wide',portrait=profile==='portrait',touch=portrait||profile==='landscape',lang=process.env.STARBELL_MINIGAME_LANG||(portrait?'zh':'en');
const browser=await chromium.launch({headless:true});
const late=new Set(['mechanism:muling-unlock','npc:public-accountability','npc:second-garden-key']);
const ok=(r,m)=>assert.ok(r?.ok,m+': '+JSON.stringify(r));
function checkpoint(target,op){
 const e=makeEngine(campaign);
 for(const s of campaign.scenes){
  if(s.id===target){for(const prior of s.requires.slice(0,s.requires.indexOf(op)))if(e.view().objective.includes(prior))ok(e.record(s.id,prior),s.id+'/'+prior);if(s.id==='starfall:F-01'&&op==='puzzle:star-steps')while(e.view().lineReady&&e.view().cursor<s.lines.length)ok(e.nextLine(),s.id);return e.snapshot();}
  if(s.id==='prologue:P-05'&&!e.view().openingMet)ok(e.meetTraveler(),s.id);
  if(s.choiceTiming==='beforeAction'&&s.choices.length)ok(e.choose(s.choices[0].id),s.id);
  if(s.id==='finale:B-03')for(let i=0;i<campaign.regions.length;i++)ok(e.supportAction(campaign.regions[i],campaign.support[i]),s.id);
  for(const a of s.requires.filter(o=>!late.has(o)))if(e.view().objective.includes(a))ok(e.record(s.id,a),s.id+'/'+a);
  while(e.view().cursor<s.lines.length){if(s.choiceAt===e.view().cursor&&!e.view().choice)ok(e.choose(s.choices[0].id),s.id);ok(e.nextLine(),s.id);}
  if(s.choiceTiming!=='beforeAction'&&s.choices.length&&!e.view().choice)ok(e.choose(s.choices[0].id),s.id);
  for(const a of s.requires.filter(o=>late.has(o)))if(e.view().objective.includes(a))ok(e.record(s.id,a),s.id);
  ok(e.finish(),s.id);
 }
 throw Error('Missing checkpoint '+target);
}
const artOnly=process.env.STARBELL_ART_ONLY==='1';
const cases=[
 ['forest','forest:R-02','puzzle:moonleaf-crossing'],
 ['forge','forge:E-02','puzzle:shadow-bridge'],
 ['sky','sky:S-03','puzzle:joint-flight'],
 ['library','library:M-02','puzzle:library-echo'],
 ['library','library:M-04','explore:routing-record'],
 ['starfall','starfall:F-01','puzzle:star-steps']
].filter(([, ,op])=>(!artOnly||['puzzle:shadow-bridge','puzzle:star-steps'].includes(op))&&(!process.env.STARBELL_MINIGAME_ONLY||op===process.env.STARBELL_MINIGAME_ONLY));
const failures=[];
try{for(const [region,scene,op] of cases){
 const context=await browser.newContext(portrait?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:touch?{viewport:{width:844,height:390},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:800}});
 if(artOnly)await context.addInitScript(()=>{const original=CanvasRenderingContext2D.prototype.drawImage;window.__starbellArtDraws={};CanvasRenderingContext2D.prototype.drawImage=function(img,...args){const src=img?.src||'';if(this.canvas.classList?.contains('rw-surface')&&src.includes('/canon22-final-art/')){const key=src.split('/').pop().split('?')[0];window.__starbellArtDraws[key]=(window.__starbellArtDraws[key]||0)+1;}return original.call(this,img,...args);};});
 await context.addInitScript(()=>{const fn=CanvasRenderingContext2D.prototype.fillText;window.__rescueLabels=0;CanvasRenderingContext2D.prototype.fillText=function(s,...args){if(this.canvas.classList?.contains('rw-surface')&&['待救小猫','Trapped kitten','点按救小猫','Tap to rescue'].includes(s))window.__rescueLabels++;return fn.call(this,s,...args);};});
 const page=await context.newPage();page.setDefaultTimeout(20000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await context.route('**/*',r=>{const u=new URL(r.request().url());return u.origin===origin||['data:','blob:'].includes(u.protocol)?r.continue():r.abort()});
 const press=async l=>touch?l.tap():l.click();
 const button=(zh,en,within=page)=>within.getByRole('button',{name:lang==='zh'?zh:en,exact:true});
 const row=page.locator('.rw-puzzle-controls:visible'),surface=page.locator('.rw-surface');
 try{
  const snapshot=checkpoint(scene,op),point=(region==='sky'&&skyLaunch[op]||layouts[region].features[op]).slice(0,2);
  await page.goto(origin+'/cat-bond/?developer=1&qa=minigame&region='+region+'&reset=1&lang='+lang);
  await page.locator('#starbell-developer-menu').waitFor();
  await page.evaluate(({snapshot,region,point})=>{
   if(!window.__STARBELL_DEVELOPER__)throw Error('Isolated developer slot required');
   CatBondResonance.close();UI.closeAll();
   const cats=['jinjc','story_muling'].map(species=>State.makeCat(species,{affinity:35,protagonist:species==='jinjc'}));
   Object.assign(State.S,{cats,gameStarted:true,coins:500,fish:20,difficulty:'casual',catchCount:2,firstDuoShowcasePending:false,battleTutorialDone:true,battlePrefs:{autoBattle:true,modeChosen:true,tutorialSeen:true,manualTutorialSeen:true,teamUids:cats.map(x=>x.uid)},resonance:snapshot,resonanceExploration:{location:region,positions:{[region]:{x:point[0],y:point[1]}},interactions:{},pickups:{},cargo:null}});
   if(!State.save().ok)throw Error('Checkpoint save failed');
   if(!WorldMap.enterRegion(region))throw Error('Region entry failed');
  },{snapshot,region,point});
  await press(page.locator('[data-next-scene="'+scene+'"]:visible'));
  await page.waitForFunction(()=>document.querySelector('.rw-world')?.dataset.artReady==='true');
  if(op==='puzzle:chime-chase'){
   await row.waitFor();
   const choose=(glyph)=>row.getByRole('button',{name:new RegExp(glyph)});
   await press(choose('✦'));await page.waitForFunction(()=>/0\/3/.test(document.querySelector('.rw-minigame-progress')?.textContent||''));
   for(const glyph of ['☾','☀','✦'])await press(choose(glyph));
  }else{
   if(!['puzzle:library-echo','puzzle:shadow-bridge','puzzle:moonleaf-crossing','puzzle:star-steps','explore:routing-record','puzzle:joint-flight'].includes(op))await row.waitFor();const click=(zh,en)=>press(button(zh,en,row));
 const tapScene=async(x,y,delay=0)=>{const b=await surface.boundingBox();if(touch)await page.touchscreen.tap(b.x+x*b.width,b.y+y*b.height);else await page.mouse.click(b.x+x*b.width,b.y+y*b.height);if(delay)await page.waitForTimeout(delay);};
   if(op==='puzzle:moonleaf-crossing'){
    await page.waitForFunction(()=>window.__rescueLabels>0);
    const proof=await page.evaluate(async({portrait,lang})=>{const {paintSpatial,forestRescueStaging}=await import('/cat-bond/js/resonance/canon22-spatial.mjs?v=rescue-scale-20261128');const cv=document.createElement('canvas');cv.width=portrait?390:1280;cv.height=portrait?844:800;const c=cv.getContext('2d'),calls=[];const p={operation:'puzzle:moonleaf-crossing',kind:'bridge',node:0,branch:0,discoveries:[],walk:null,visited:[0]};paintSpatial(c,p,cv.width,cv.height,lang,(...a)=>calls.push(a),()=>{},0,true);return {kitten:calls.find(a=>a[3]==='clover'),anchor:forestRescueStaging(portrait).kitten};},{portrait,lang});
    assert.ok(proof.kitten,'Actual kitten draw at puzzle entry');assert.deepEqual(proof.kitten.slice(0,2),proof.anchor.slice(0,2));
    await page.screenshot({path:'artifacts/rescue-'+profile+'-'+lang+'.png'});
    const wait=async(node,branch,rescued)=>page.waitForFunction(({node,branch,rescued})=>{const raw=document.querySelector('.rw-surface')?.dataset.spatialState;if(!raw)return false;const s=JSON.parse(raw);return s.node===node&&!s.walking&&(branch===null||s.branch===branch)&&(rescued===null||s.rescued===rescued);},{node,branch,rescued},{timeout:12000});await tapScene(.36,portrait?.43:.52);await wait(1,0,false);await tapScene(.36,.25);await wait(1,1,false);await tapScene(portrait?.79:.62,portrait?.58:.72);await wait(3,1,false);await tapScene(portrait?.88:.70,portrait?.59:.76);await wait(3,1,true);await tapScene(portrait?.87:.84,portrait?.46:.52);}
   if(artOnly){const names=op==='puzzle:shadow-bridge'?['shadow-cat-crouch.webp','shadow-cat-listen.webp','shadow-cat.webp']:['star-step-stone.webp'];for(const name of names){const info=await page.evaluate(async name=>{const im=new Image();im.src='/cat-bond/assets/canon22-final-art/'+name;await im.decode();const cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;const c=cv.getContext('2d');c.drawImage(im,0,0);const a=c.getImageData(0,0,cv.width,cv.height).data;let transparent=0,opaque=0;for(let i=3;i<a.length;i+=4){if(a[i]===0)transparent++;if(a[i]>200)opaque++;}return {w:im.width,h:im.height,transparent,opaque};},name);assert(info.transparent>0&&info.opaque>0,name+' alpha');if(name!=='shadow-cat.webp')assert.deepEqual([info.w,info.h],[640,name==='star-step-stone.webp'?400:640]);}}
   if(op==='puzzle:shadow-bridge'){for(const [x,y] of [[.19,.48],[.51,.37],[.82,.60],[.5,.79]]){const b=await surface.boundingBox();if(touch)await page.touchscreen.tap(b.x+x*b.width,b.y+y*b.height);else await page.mouse.click(b.x+x*b.width,b.y+y*b.height);}}
   if(op==='explore:routing-record'){await page.waitForFunction(()=>CatBondResonance.snapshot().evidence['library:M-04']?.includes('explore:routing-record'));assert.equal(await row.count(),0,'Reading records must not open the retired click-through puzzle');await page.locator('.res-host[data-scene="library:M-04"] .res-line:visible').waitFor();const speaker=await page.locator('.res-host[data-scene="library:M-04"] .res-dialogue').getAttribute('data-speaker');assert.equal(speaker,'baikan','Borrowing-record dialogue opens immediately after the one physical read');}
   if(op==='puzzle:joint-flight'){const b=await surface.boundingBox(),x=b.x+b.width*.35,y=b.y+b.height*(portrait?.72:.28);if(touch)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);if(portrait){const land=page.locator('[data-sky-land]');await page.waitForFunction(()=>{const b=document.querySelector('[data-sky-land]');return b&&!b.disabled},{},{timeout:25000});await press(land);await page.waitForFunction(()=>document.querySelector('[data-sky-flight-status]')?.dataset.phase==='resting');await tapScene(.35,.72);}}
   if(op==='puzzle:library-echo'){const tap=async(x,y)=>{const b=await surface.boundingBox();if(touch)await page.touchscreen.tap(b.x+x*b.width,b.y+y*b.height);else await page.mouse.click(b.x+x*b.width,b.y+y*b.height);};assert.equal(await row.count(),0,'Side controls must start collapsed');await tap(.82,.89);const response=page.locator('[data-mirror-response]');await page.waitForFunction(()=>document.querySelector('[data-mirror-response]')?.dataset.position==='1');await page.waitForTimeout(1250);const side=await response.evaluate(e=>e.dataset.leftFacing===e.dataset.position?'left':'right');await tap(side==='left'?.30:.70,.45);}
   if(op==='puzzle:two-route-model'){await click('观看两种可能的未来','Watch two possible futures');await click('继续剧情','Continue story');}
   if(op==='puzzle:star-steps'){if(artOnly)await page.waitForFunction(()=>window.__starbellArtDraws['star-step-stone.webp']>=8);for(const [x,y] of [[.27,.32],[.49,.27],[.87,.50]])await tapScene(x,y,1000);}
  }
  await page.waitForFunction(({scene,op})=>CatBondResonance.snapshot().evidence[scene]?.includes(op),{scene,op},{timeout:45000});
  assert.deepEqual(errors,[]);console.log('PASS',lang,op);
 }catch(e){failures.push({op,error:String(e),pageErrors:errors});console.error('FAIL',op,String(e),errors);}
 finally{await context.close();}
}}finally{await browser.close();}
assert.deepEqual(failures,[]);
