// Natural onboarding + save continuation: no injected cats, HP, XP, currency,
// forced result, debug mode, or simulation time acceleration. Only UI input.
// Read-only state is used for locating canvas objects and verifying outcomes.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const origin=process.env.MOBILE_PLAYTEST_ORIGIN||'http://127.0.0.1:8765';
async function play(device){
 const ctx=await browser.newContext({viewport:{width:device.w,height:device.h},hasTouch:device.touch,isMobile:device.touch,deviceScaleFactor:1});
 const page=await ctx.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const click=async sel=>{const l=page.locator(sel);await l.waitFor({state:'visible',timeout:20000});await (device.touch?l.tap():l.click());};
 const snap=()=>page.evaluate(()=>({cats:State.S.cats.map(c=>({uid:c.uid,species:c.species,level:c.level})),count:State.S.catchCount||0,team:State.S.battlePrefs?.teamUids||[],duo:!!State.S.firstDuoShowcasePending,fish:State.S.fish,coins:State.S.coins}));
 async function bush(){
  await page.waitForFunction(()=>!!__game.yard.hide,null,{timeout:15000});
  const pt=await page.evaluate(()=>{const r=document.querySelector('#scene').getBoundingClientRect(),g=__game,p=g.yard.hide.spot;
   const x=r.left+p.x*r.width/g.W,y=r.top+p.y*r.height/g.H;
   return {x,y,hit:document.elementFromPoint(x,y)?.id};});
  assert.equal(pt.hit,'scene','Bush must be accessible '+JSON.stringify(pt));
  if(device.touch)await page.touchscreen.tap(pt.x,pt.y);else await page.mouse.click(pt.x,pt.y);
  await page.locator('#cp-go').waitFor({state:'visible',timeout:15000});
 }
 async function startBattle(duo=false){
  const pre=await page.locator('#cp-level').innerText();
  await click('#panel [data-battle-auto="true"]');await click('#cp-go');
  await page.waitForFunction(()=>__game.scene==='battle',null,{timeout:15000});
  const actual=await page.evaluate(()=>__game.battle.wildLevel);
  assert.equal(Number(pre.match(/\d+/)[0]),actual,'preview must equal live encounter');
  if(await page.locator('#battle-help').isVisible()){
   if(await page.locator('#battle-tutorial-skip').isVisible())await click('#battle-tutorial-skip');
   else await click('#battle-help-start');
  }
  if(duo){
   const use=await page.evaluate(()=>({ready:__game.battle.duoReady(),uses:__game.battle.duoUses}));
   if(!use.uses&&use.ready)await click('#duo-burst');
   await page.waitForFunction(()=>__game.battle?.duoUses>0||!State.S.firstDuoShowcasePending,null,{timeout:20000});
  }
  // Wait for the real animation loop and normal game finish, never call update/finish.
  await page.waitForFunction(()=>__game.scene!=='battle'&&!__game.battle,null,{timeout:180000});
  await page.locator('#cr-ok').waitFor({state:'visible',timeout:15000});
  await page.screenshot({path:'/tmp/cat-bond-natural-'+device.name+'-'+(duo?'duo':'first')+'.png'});
 }
 try{
  await page.goto(origin+'/cat-bond/?lang='+device.lang,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.__game&&!!window.State);
  await click('#intro-start');await click('#panel.open .dex-cell:first-of-type');
  assert.equal((await snap()).cats.length,1);
  await bush();await startBattle();
  const first=await snap();assert.equal(first.count,1);assert.equal(first.cats.length,2);assert.equal(first.duo,true);
  await click('#cr-next');await bush();await startBattle(true);
  const second=await snap();assert.equal(second.count,2);assert.equal(second.duo,false);
  await click('#cr-ok');await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.__game);await click('#intro-start');
  // Welcome-back or collection notices may be dismissed by the normal close control.
  if(await page.locator('#panel.open .panel-dismiss').isVisible())await click('#panel.open .panel-dismiss');
  const reloaded=await snap();assert.deepEqual(reloaded.cats,second.cats);assert.deepEqual(reloaded.team,second.team);assert.equal(reloaded.count,2);
  await click('#fab-map');await click('#map-pick-team');await click('#map-squad-save');
  assert.deepEqual((await snap()).team,second.team);
  assert.deepEqual(errors,[]);
  console.log('NATURAL JOURNEY PASS',device.name,JSON.stringify({first,second,reloaded}));
 }finally{await ctx.close();}
}
try{
 await play({name:'phone',w:390,h:844,touch:true,lang:'zh'});
 await play({name:'desktop',w:1180,h:760,touch:false,lang:'en'});
}finally{await browser.close();}
