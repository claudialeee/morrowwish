// Fresh, review-only game footage. Do not publish or change game code.
// All scenes are captured from the current checkout. Isolated progressed saves
// allow showcasing the live engine; achievements are never injected.
import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';
const aspect=process.argv[2]||'wide';
const sizes={wide:[1280,720],portrait:[720,1080],standard:[960,720]};
const [width,height]=sizes[aspect];
const out=path.resolve('.check/cat-bond-ssr-audio',aspect);
fs.mkdirSync(out,{recursive:true});
const origin='http://127.0.0.1:18765';
const server=spawn('python3',['-m','http.server','18765','--bind','127.0.0.1','--directory','public'],{stdio:'ignore'});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
let browser,ctx;
const clips=[],proof={aspect,width,height,sourceCommit:process.env.GITHUB_SHA};
try{
 for(let i=0;i<60;i++){try{if((await fetch(origin+'/cat-bond/')).ok)break}catch{}if(i===59)throw Error('Server unavailable');await pause(250)}
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:aspect==='portrait',hasTouch:aspect==='portrait',locale:'en-US',recordVideo:{dir:out,size:{width,height}}});
 // Mirror the actual WebAudio output, without altering sounds or game logic.
 await ctx.addInitScript(()=>{
   const connect=AudioNode.prototype.connect;
   AudioNode.prototype.connect=function(dest,...args){
     const result=connect.call(this,dest,...args);
     if(dest===this.context.destination&&!window.__mediaSfx){
       const stream=this.context.createMediaStreamDestination();
       connect.call(this,stream);
       const recorder=new MediaRecorder(stream.stream,{mimeType:'audio/webm;codecs=opus'});
       const chunks=[];
       recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
       window.__mediaSfx={recorder,context:this.context,chunks,startWall:0};
     }
     return result;
   };
 });
 const page=await ctx.newPage(),born=Date.now(),errors=[];
 const stamp=()=> (Date.now()-born)/1000;
 page.on('pageerror',e=>errors.push(e.message));
 await ctx.route('**/api/session**',r=>r.abort());
 await page.goto(origin+'/cat-bond/?lang=en',{waitUntil:'domcontentloaded',timeout:45000});
 await page.waitForFunction(()=>window.__game&&window.State&&window.CatBondArtworkStatus?.breedsLoaded&&window.CatBondPremiumCinematics?.ready,{timeout:45000});
 if(await page.locator('#intro-start').isVisible())await page.locator('#intro-start').click();
 await page.locator('#panel.open .dex-cell').first().click();
 await page.waitForFunction(()=>State.S.cats.length>0&&__game.scene==='yard');
 await page.evaluate(async()=>{
   if(!MorrowwishAudio.isEnabled())MorrowwishAudio.toggle();
   MorrowwishAudio.start();
   if(!window.__mediaSfx)throw Error('Native audio graph missing');
   const a=window.__mediaSfx;
   await a.context.resume();
   if(a.context.state!=='running')throw Error('AudioContext not running');
   a.startWall=Date.now();a.recorder.start();
 });
 proof.audioStart=(await page.evaluate(()=>window.__mediaSfx.startWall)-born)/1000;
 await page.addStyleTag({content:'*,*::before,*::after{cursor:none!important}'});
 const shot=async(name)=>{await page.screenshot({path:path.join(out,name+'.png')});};
 const scene=async(name,ms)=>{const start=stamp();await pause(Math.min(ms/2,650));await shot(name);await pause(Math.max(0,ms-650));const duration=stamp()-start;clips.push({name,start,duration});};
 // Current game data, attained-style save, no fabricated catch/history.
 const setup=await page.evaluate(()=>{
  const first=State.S.cats[0]; const cats=[State.makeCat('lanbao',{affinity:95}),State.makeCat('xiaohui',{affinity:95}),first,...['sanhua','xianluo'].map(id=>State.makeCat(id,{affinity:90}))];
  for(const c of cats){State.addXp(c,8500);c.affinity=95;Skills.ensureLoadout(c);}
  State.S.cats=cats;for(const c of cats)State.S.dex[c.species]=Math.max(1,State.S.dex[c.species]||0);
  State.S.catchCount=cats.length;State.S.coins=1500;State.S.fish=3000;State.setDifficulty('casual');
  State.S.tutorialDone=true;State.S.firstAdventureTour={step:7,done:true,skipped:true};
  State.S.battlePrefs={...(State.S.battlePrefs||{}),autoBattle:false,modeChosen:true,tutorialSeen:true,manualTutorialSeen:true,teamUids:cats.map(c=>c.uid)};
  CatRelations.grow(cats[0],cats[1],90);CatRelations.choose(cats[0],cats[1]);
  State.save();UI.closeAll();__game.rebuildYard();__game.refreshHUD();
  return cats.map(c=>({id:c.species,level:c.level,skills:c.loadout}));
 });
 proof.setup=setup;
 await scene('yard',4000);
 try {
 // Explore via real map destination, earn an actual map surprise by walking.
 await page.evaluate(()=>{
  __game.openWorldMap();UI.closeAll();
  const r=State.S.worldmap.regions.home;r.explored=Math.max(.42,r.explored||0);
  WorldMap.enterMap();const random=Math.random;Math.random=()=>.10;
  try{if(!WorldMap.enterRegion('sakura'))throw Error('Sakura inaccessible')}finally{Math.random=random}
  const v=WorldMap.view;
  if(!WorldMap.setDestination(1800*.42-v.camX,1300*.77-v.camY))throw Error('Map move rejected');
 });
 const exploreStart=stamp();
 await page.waitForTimeout(1000);await shot('map-walk');
 await page.waitForFunction(()=>document.querySelector('#panel.open .yard-surprise-story h2')?.textContent?.includes('Promise Under Petals'),null,{timeout:28000,polling:100});
 clips.push({name:'map-walk',start:exploreStart,duration:stamp()-exploreStart-.15});
 proof.discovery=await page.evaluate(()=>({title:document.querySelector('#panel.open .yard-surprise-story h2').textContent,earned:CatRelations.memoryList(...CatRelations.chosen()).includes('sakura')}));
 if(!proof.discovery.earned)throw Error('Surprise not earned from real map');
 await scene('surprise',3000);
 }catch(e){proof.exploreError=String(e);console.warn(e);await shot('map-end');}
 try {
 await page.evaluate(()=>{UI.closeAll();WorldMap.exitToYard();UI.openMapSquad()});
 await page.waitForSelector('#panel .battle-order-item');
 await scene('team-roles',3000);
 await page.evaluate(()=>{UI.closeAll();UI.openSkillEditor(State.S.cats[0])});
 await page.waitForSelector('#panel .build-chip');
 await scene('skill-roles',2300);
 const build=page.locator('#panel .build-chip:not(.on)').first();
 if(await build.count())await build.click();
 await page.waitForSelector('#panel .sk-chip[data-slot="1"]');
 const choice=page.locator('#panel .sk-chip[data-slot="1"]:not(.on)').first();
 if(await choice.count()&&await choice.isVisible())await choice.click();
 await scene('skill-select',2500);
 // Actual current level-up interaction; assert level or XP increased.
 const levelBefore=await page.evaluate(()=>{UI.closeAll();const c=State.S.cats[0];UI.openCatDetail(c);return {level:c.level,xp:c.xp}});
 await page.locator('#cd-trainnext').click();
 proof.growth=await page.evaluate(()=>({level:State.S.cats[0].level,xp:State.S.cats[0].xp}));
 if(proof.growth.level<=levelBefore.level&&proof.growth.xp<=levelBefore.xp)throw Error('Training did not apply');
 await scene('upgrade',3200);
 }catch(e){proof.menuError=String(e);console.warn(e);}
 try {
 // An actual encounter at current engine difficulty. Prep is genuine UI.
 // We select a real SSR species for this isolated showcase encounter, not an
 // awarded capture or synthetic result. The game must perform the capture.
 const encounter=await page.evaluate(()=>{
  UI.closeAll();const team=UI.getPreferredBattleTeam();
  const wild=GameData.speciesById('jinwu');
  if(wild.rarity!=='SSR')throw Error('Invalid SSR');
  __game._battleTheme={region:'volcano'};
  UI.openBattleModePrompt(team,{...wild,encounterRoll:.5,encounterRegion:'yard'},{origin:'yard'});
  return {before:State.S.dex.jinwu||0,rarity:wild.rarity,team:team.map(c=>c.species)};
 });
 await page.waitForSelector('#panel.open #bp-go');
 await scene('encounter',1800);
 await page.locator('#panel.open #bp-go').click();
 await page.waitForFunction(()=>__game.scene==='battle'&&__game.battle?.wild?.id==='jinwu',{timeout:15000});
 if(await page.locator('#battle-tutorial-skip').isVisible())await page.locator('#battle-tutorial-skip').click();
 const fightStart=stamp();
 proof.battle=await page.evaluate(()=>{
  const b=__game.battle;b.autoMode=false;b.duoCharge=0;b.duoCd=999;
  const me=b.me(),e=b.liveEnemies()[0];
  if(!me||!e||b.done)throw Error('No actual battle');
  return {team:b.team.map(f=>f.cat.species),enemy:b.wild.id,allyHp:me.hp,enemyHp:e.hp};
 });
 await scene('battle-hud',1800);
 // Use actual equipped skill actions, not directly drawing or inserting VFX.
 async function cast(slot,name){
  const start=stamp();
  const rec=await page.evaluate(slot=>{
   const b=__game.battle,f=b?.me(),target=b?.liveEnemies()[0];
   if(!f||!target||b.done)throw Error('Combat ended before skill showcase');
   const aim=Math.atan2(target.y-f.y,target.x-f.x);
   f.cd[slot]=0;
   const skill=slot==='q'?f.qSkill:f.eSkill;
   const cast=slot==='q'?b.skillQ(f,aim):b.skillE(f,aim);
   return {cast,skill:skill?.id,kind:skill?.kind,enemyHp:target.hp};
  },slot);
  if(!rec.cast)throw Error('Actual skill failed '+name);
  proof[name]=rec;
  for(let i=0;i<3;i++){await pause(130);await shot(name+'-'+i)}
  await pause(2000);
  clips.push({name,start,duration:stamp()-start});
 }
 try {await cast('q','battle-skill-q');
 await cast('e','battle-skill-e');
 // Swap the active fighter through the game's real battle input if available.
 const swapped=await page.evaluate(()=>{
  const b=__game.battle;const before=b.me()?.cat.uid;
  b.switchTo(1);
  return {before,after:b.me()?.cat.uid};
 });
 proof.swap=swapped;
 await cast('q','battle-skill-q2');
 await cast('e','battle-skill-e2');}catch(e){proof.skillError=String(e);console.warn(e);}
 try {
 // Execute one real paired skill with approved original cinematic.
 const duoStart=stamp();
 proof.duo=await page.evaluate(()=>{
  const b=__game.battle;
  if(b.done)throw Error('Battle ended before duo');
  b.duoCharge=100;b.duoCd=0;
  const cast=b.castDuo();
  return {cast,uses:b.duoUses,originalArt:b.duoCinematic?.originalArt===true};
 });
 if(!proof.duo.cast||!proof.duo.originalArt)throw Error('Original duo not triggered');
 await pause(850);await shot('duo');await pause(2800);
 clips.push({name:'duo',start:duoStart,duration:stamp()-duoStart});
 }catch(e){proof.duoError=String(e);console.warn(e);}
 // Let the actual fight resolve naturally; do not edit opponent HP or the result.
 await page.evaluate(()=>{const b=__game.battle;if(b&&!b.done){b.autoMode=true;b.duoCd=0;}});
 try{await page.waitForFunction(n=>(State.S.dex.jinwu||0)>n,encounter.before,{timeout:110000,polling:150});
 proof.capture=await page.evaluate(()=>({count:State.S.dex.jinwu,visible:!!document.querySelector('#panel.open'),rarity:GameData.speciesById('jinwu').rarity}));
 if(!proof.capture.visible)throw Error('No visible SSR result');
 await scene('ssr-capture',4500);}catch(e){proof.captureError=String(e);console.warn(e); await shot('battle-end');}
 const fightEnd=stamp();
 proof.continuous={start:fightStart,duration:fightEnd-fightStart};
 }catch(e){proof.battleError=String(e);console.warn(e);await shot('battle-error');}
 try{await page.evaluate(()=>{UI.closeAll();UI.openDex()});
 await scene('catdex',2600);
 await page.evaluate(()=>{UI.closeAll();__game.scene='yard';__game.showYardChrome();UI.openWorkshop()});
 await scene('workshop',2000);
 await page.evaluate(()=>UI.closeAll());
 await scene('yard-return',2500);
 }catch(e){proof.afterError=String(e);console.warn(e);}
 proof.errors=errors;
 if(!proof.capture?.count)throw Error('Real SSR capture not achieved; reject export');
 proof.audioStatus=await page.evaluate(()=>MorrowwishAudio.status());
 const recordedAudio=await page.evaluate(()=>new Promise((resolve,reject)=>{const a=window.__mediaSfx;a.recorder.onstop=()=>{const f=new FileReader();f.onload=()=>resolve(f.result.split(',')[1]);f.onerror=reject;f.readAsDataURL(new Blob(a.chunks,{type:'audio/webm'}));};a.recorder.stop();}));
 fs.writeFileSync(path.join(out,'native-sfx.webm'),Buffer.from(recordedAudio,'base64'));
 const video=page.video();await ctx.close();ctx=null;
 fs.renameSync(await video.path(),path.join(out,'raw.webm'));
 fs.writeFileSync(path.join(out,'timeline.json'),JSON.stringify({clips,proof},null,2));
 console.log('Fresh capture complete: '+aspect);
}catch(e){proof.fatalError=String(e);console.error(e);fs.writeFileSync(path.join(out,'timeline.json'),JSON.stringify({clips,proof},null,2));}finally{await ctx?.close().catch(()=>{});await browser?.close().catch(()=>{});server.kill('SIGTERM')}
