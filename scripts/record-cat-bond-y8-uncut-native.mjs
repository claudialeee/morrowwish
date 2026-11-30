// ONE visible desktop browser take; no video cuts, speed adjustment, or replacement BGM.
// Run under Xvfb + PulseAudio; ffmpeg captures screen + actual audio output together.
// Use an isolated progressed save prepared before recording, never edit a live player save.
import fs from 'node:fs';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';
const out='.check/y8-uncut';fs.mkdirSync(out,{recursive:true});
const host='http://127.0.0.1:18768';
const server=spawn('python3',['-m','http.server','18768','--bind','127.0.0.1','--directory','public'],{stdio:'ignore'});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let browser,rec,recStart,ctx,page,cdp,timer,frameCount=0,lastFrame;
const proof={sourceCommit:process.env.GITHUB_SHA,recording:'single Chromium screencast at native 1280x720 with timestamped frames and synchronized real PulseAudio game output',scenes:[],battles:[],tracks:[],errors:[]};
function report(){fs.writeFileSync(out+'/proof.json',JSON.stringify(proof,null,2))}
async function stop(){if(rec){const p=rec;rec=null;p.stdin.write('q\n');await new Promise((r,j)=>{if(p.exitCode!==null)return r();p.once('exit',c=>c===0?r():j(Error('ffmpeg '+c)))})}}
const elapsed=()=>((Date.now()-recStart)/1000);
try{
 for(let i=0;i<50;i++){try{if((await fetch(host+'/cat-bond/')).ok)break}catch{}await wait(200)}
 browser=await chromium.launch({headless:true,ignoreDefaultArgs:['--mute-audio'],args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 ctx=await browser.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1,locale:'en-US'});
 await ctx.route('**/api/session**',r=>r.abort());
 // The two licensed game tracks are identical to the Y8 standalone package.
 // Fulfill the official game URLs with those original local bytes; no substitute music.
 await ctx.route('https://en.freepd.cn/api/music/**',async r=>{
  const u=r.request().url(),p=u.includes('4a756e676c65204d697373696f6e')?'freepd-cc0-5.mp3':u.includes('4d79204769616e742042756e6e7920467269656e64')?'freepd-cc0-3.mp3':null;
  if(!p)return r.abort();
  await r.fulfill({path:'.check/y8-cat-bond/game/audio/'+p,contentType:'audio/mpeg'});
 });
 page=await ctx.newPage();page.on('pageerror',e=>proof.errors.push(String(e)));
 await page.goto(host+'/cat-bond/?lang=en',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__game&&window.State&&window.CatBondArtworkStatus?.breedsLoaded&&window.CatBondPremiumCinematics?.ready,null,{timeout:40000});
 if(await page.locator('#intro-start').isVisible())await page.locator('#intro-start').click();
 if(await page.locator('#panel.open .dex-cell').count())await page.locator('#panel.open .dex-cell').first().click();
 await page.waitForFunction(()=>State.S.cats.length>0&&__game.scene==='yard');
 proof.initial=await page.evaluate(()=>{
  const cats=['lanbao','xiaohui','sanhua','xianluo','doudou'].map(id=>State.makeCat(id,{affinity:95}));
  for(const c of cats){State.addXp(c,8500);c.affinity=95;Skills.ensureLoadout(c)}
  State.S.cats=cats;State.S.dex={};for(const c of cats)State.S.dex[c.species]=1;
  State.S.catchCount=cats.length;State.S.coins=1500;State.S.fish=3000;State.setDifficulty('casual');
  State.S.tutorialDone=true;State.S.firstAdventureTour={step:7,done:true,skipped:true};
  State.S.battlePrefs={...(State.S.battlePrefs||{}),autoBattle:false,modeChosen:true,tutorialSeen:true,manualTutorialSeen:true,teamUids:cats.map(c=>c.uid)};
  CatRelations.grow(cats[0],cats[1],90);CatRelations.choose(cats[0],cats[1]);State.S.firstDuoShowcasePending=false;
  const wm=State.S.worldmap;wm.regions.home.explored=.75;wm.unlocked.sakura=true;wm.unlocked.creek=true;wm.unlocked.volcano=true;
  wm.regions.creek.nodes=['creek_secret'];wm.regions.volcano.nodes=['volcano_secret','volcano_n0'];wm.trackEmber=true;
  // Reset any starter encounter before the actual recorded seek.
  UI.closeAll();__game.rebuildYard();__game.refreshHUD();__game.yard.hide=null;State.save();
  if(!MorrowwishAudio.isEnabled())MorrowwishAudio.toggle();MorrowwishAudio.start();MorrowwishMusic.start();
  return {cats:cats.map(c=>({id:c.species,level:c.level})),ssrBefore:State.S.dex.jinwu||0,progressedSave:true};
 });
 await page.waitForFunction(()=>MorrowwishMusic.status().playing&&MorrowwishMusic.status().currentTime>0.25,null,{timeout:12000});
 // Ensure a true 1280x720 fullscreen viewport; no browser bars or crop.
 const dims=await page.evaluate(()=>[innerWidth,innerHeight]);if(dims[0]!==1280||dims[1]!==720)throw Error('Wrong fullscreen viewport '+dims);
 // A recording-only pointer indicator follows actual browser mouse events.
 await page.evaluate(()=>{
  const cur=document.createElement('div');Object.assign(cur.style,{position:'fixed',width:'17px',height:'23px',background:'#fff',clipPath:'polygon(0 0,0 100%,28% 72%,48% 100%,62% 91%,43% 64%,88% 64%)',filter:'drop-shadow(1px 1px 2px #222)',pointerEvents:'none',zIndex:2147483647,left:'0px',top:'0px'});
  document.body.append(cur);
  document.addEventListener('pointermove',e=>{cur.style.left=e.clientX+'px';cur.style.top=e.clientY+'px'},true);
  document.addEventListener('pointerdown',()=>{cur.style.background='#ffe28b';setTimeout(()=>cur.style.background='#fff',180)},true);
 });
 await page.mouse.move(640,340);
 cdp=await ctx.newCDPSession(page);
 cdp.on('Page.screencastFrame',async e=>{lastFrame=Buffer.from(e.data,'base64');await cdp.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{});});
 await cdp.send('Page.startScreencast',{format:'jpeg',quality:87,maxWidth:1280,maxHeight:720,everyNthFrame:1});
 for(let i=0;i<100&&!lastFrame;i++)await wait(30);
 if(!lastFrame)throw Error('No native browser capture frame');
 rec=spawn('ffmpeg',['-hide_banner','-loglevel','warning','-y','-thread_queue_size','1024','-f','image2pipe','-framerate','25','-vcodec','mjpeg','-i','pipe:0','-thread_queue_size','1024','-f','pulse','-i','catbond.monitor','-c:v','libx264','-preset','ultrafast','-crf','21','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart','-shortest',out+'/raw-one-take.mp4'],{stdio:['pipe','ignore','inherit']});
 rec.stdin.on('error',e=>{proof.encoderError=String(e)});
 recStart=Date.now();
 function tick(){if(!rec||!lastFrame)return;const n=Math.floor((Date.now()-recStart)/40)+1;while(frameCount<n){rec.stdin.write(lastFrame);frameCount++;}}
 tick();timer=setInterval(tick,40);
 await wait(650);
 async function mark(name,ms=650){proof.scenes.push({name,t:elapsed()});await wait(ms);await page.screenshot({path:out+'/'+name+'.jpg',type:'jpeg',quality:90});}
 async function click(sel){const l=page.locator(sel).first();await l.waitFor({state:'visible',timeout:9000});await l.scrollIntoViewIfNeeded();await l.hover();await wait(220);await l.click();}
 async function close(){const close=page.locator('#panel.open .card-close:visible').first();if(await close.count())await close.click();else{await page.keyboard.press('Escape');if(await page.locator('#panel.open').count())await page.evaluate(()=>UI.closeAll());}await wait(250);}
 async function track(name){await page.waitForFunction(()=>MorrowwishMusic.status().playing&&!MorrowwishMusic.status().unavailable,null,{timeout:10000});const m=await page.evaluate(()=>MorrowwishMusic.status());proof.tracks.push({name,t:elapsed(),...m});if(!m.playing||m.unavailable)throw Error('Missing original music '+name);if(name.startsWith('battle')&&m.track!=='Jungle Mission')throw Error('Wrong battle track '+m.track);if(name==='yard'&&m.track!=='My Giant Bunny Friend')throw Error('Wrong garden track '+m.track);}
 async function canvasClick(x,y){const p=await page.evaluate(({x,y})=>{const r=__game.canvas.getBoundingClientRect();return{x:r.left+x*r.width/__game.W,y:r.top+y*r.height/__game.H}},{x,y});await page.mouse.move(p.x,p.y);await wait(220);await page.mouse.click(p.x,p.y);}
 async function result(before,breed,name){await page.waitForFunction(({before,breed})=>(State.S.dex[breed]||0)>before,{before,breed},{timeout:90000,polling:150});await page.waitForSelector('#cr-ok',{timeout:12000});const p=await page.evaluate(b=>({breed:b,count:State.S.dex[b],rarity:GameData.speciesById(b).rarity,visible:!!document.querySelector('#cr-ok')}),breed);await mark(name,1700);return p;}
 await mark('yard',1000);await track('yard');
 await click('#fab-seek');await page.waitForFunction(()=>__game.yard.hide);
 const wild=await page.evaluate(()=>({id:__game.yard.hide.species.id,before:State.S.dex[__game.yard.hide.species.id]||0,x:__game.yard.hide.spot.x,y:__game.yard.hide.spot.y}));
 await mark('wild-yard',800);await canvasClick(wild.x,wild.y);
 await page.waitForSelector('#cp-go');await page.locator('#cp-go').scrollIntoViewIfNeeded();await mark('start-battle-1',1000);
 proof.battles.push({wild:wild.id,prep:await page.locator('#cp-go').innerText(),startClickAt:elapsed()});
 await click('#cp-go');await page.waitForFunction(()=>__game.scene==='battle');
 await track('battle-1');await mark('battle-1',700);
 // Finish the actual yard battle, then display exactly one authentic bond preview.
 if(await page.evaluate(()=>__game.scene==='battle'&&__game.battle&&!__game.battle.done)){await click('#btn-auto')}
 proof.battles[0].result=await result(wild.before,wild.id,'first-capture');await click('#cr-ok');
 await page.evaluate(()=>UI.openBondPanel());
 await click('#duo-preview');
 await page.waitForFunction(()=>document.querySelector('#cb-duo-viewer iframe')?.contentWindow?.__duoPreviewReady===true,null,{timeout:15000});
 await mark('duo-only-once',2500);
 await click('.cb-duo-viewer-close');await close();
 await click('[data-tab="work"]');await mark('workshop',1000);if(await page.locator('#work-quick-start').isVisible()){await click('#work-quick-start');await wait(450)}await close();
 await page.evaluate(()=>UI.openBuild());await mark('build',950);await close();
 await page.evaluate(()=>UI.openDex());await mark('catdex',950);await close();
 await page.evaluate(()=>UI.openCatHub('solo'));await mark('collection',850);await close();
 // Show the genuine skill picker, role choices, and real training transaction.
 await page.evaluate(()=>UI.openCatDetail(State.S.cats[0]));await mark('growth-before',700);await click('#cd-trainnext');await mark('upgrade',900);await page.evaluate(()=>UI.openSkillEditor(State.S.cats[0]));await mark('skill-role',1100);
 const choice=page.locator('.sk-chip[data-slot="1"]:not(.on)').first();
 if(await choice.isVisible()){await choice.click();await mark('skill-choice',850)}await close();
 await click('#fab-map');await page.waitForSelector('.map-destination[data-region="sakura"]');await mark('world-map',800);
 // Real map path to the unearned Sakura promise. Deterministic initial region
 // random seed is only for empty approach, as in the previous verified capture.
 await page.evaluate(()=>{const rnd=Math.random;Math.random=()=>.10;try{if(!WorldMap.enterRegion('sakura'))throw Error('Sakura entry failed');UI.closeAll()}finally{Math.random=rnd}});
 await page.waitForFunction(()=>WorldMap.mode==='region'&&WorldMap.currentRegion==='sakura');
 await mark('map-walk',700);
 const view=await page.evaluate(()=>WorldMap.view);
 await page.evaluate(()=>{const v=WorldMap.view;if(!WorldMap.setDestination(1800*.42-v.camX,1300*.77-v.camY))throw Error('Map movement rejected')});
 await page.waitForFunction(()=>document.querySelector('#panel.open .yard-surprise-story h2')?.textContent.includes('Promise Under Petals'),null,{timeout:30000});
 proof.promise=await page.evaluate(()=>({title:document.querySelector('#panel.open .yard-surprise-story h2').textContent,earned:CatRelations.memoryList(...CatRelations.chosen()).includes('sakura')}));
 if(!proof.promise.earned)throw Error('Map memory not earned');await mark('promise-under-petals',1800);await click('#secret-close');
 // Return via the visible map UI; choose Volcano and encounter a real tracked SSR.
 await page.evaluate(()=>{UI.closeAll();WorldMap.exitToYard()});await page.waitForFunction(()=>__game.scene==='yard');await click('#fab-map');await click('.map-destination[data-region="volcano"]');
 await page.waitForFunction(()=>WorldMap.mode==='region'&&WorldMap.currentRegion==='volcano');
 await page.waitForFunction(()=>WorldMap.spawns.some(s=>s.sp==='jinwu'&&s.tracked),null,{timeout:9000});
 await mark('volcano',850);
 const sr=await page.evaluate(()=>{const s=WorldMap.spawns.find(s=>s.sp==='jinwu'&&s.tracked),v=WorldMap.view;return{x:s.x-v.camX,y:s.y-v.camY,before:State.S.dex.jinwu||0}});
 for(let i=0;i<30;i++){if(await page.locator('#bp-go').isVisible())break;const target=await page.evaluate(()=>{const s=WorldMap.spawns.find(s=>s.sp==='jinwu'&&s.tracked),v=WorldMap.view;return s?{x:s.x-v.camX,y:s.y-v.camY}:null});if(target)await canvasClick(target.x,target.y);await wait(420)}await page.waitForSelector('#bp-go',{timeout:15000});await page.locator('#bp-go').scrollIntoViewIfNeeded();await mark('start-battle-2',1300);
 proof.battles.push({wild:'jinwu',prep:await page.locator('#bp-go').innerText(),startClickAt:elapsed()});
 const manual=page.locator('#panel [data-battle-auto="false"]').first();if(await manual.isVisible())await manual.click();
 await click('#bp-go');await page.waitForFunction(()=>__game.scene==='battle'&&__game.battle?.wild?.id==='jinwu');
 await track('battle-2');await mark('battle-2',900);
 // Use real keyboard and pointer commands, not injected damage or a fake result.
 for(const k of ['q','e','2','q','e','r']){
  if(!await page.evaluate(()=>__game.scene==='battle'&&__game.battle&&!__game.battle.done))break;
  const enemy=await page.evaluate(()=>{const b=__game.battle,e=b.liveEnemies()[0];return e?{x:e.x,y:e.y}:null});
  if(enemy){const r=await page.evaluate(()=>{const r=__game.canvas.getBoundingClientRect();return{x:r.left,y:r.top,sx:r.width/__game.W,sy:r.height/__game.H}});await page.mouse.move(r.x+enemy.x*r.sx,r.y+enemy.y*r.sy)}
  await page.keyboard.press(k);await wait(650);
 }
 if(await page.evaluate(()=>__game.scene==='battle'&&__game.battle&&!__game.battle.done)){await click('#btn-auto')}
 proof.battles[1].result=await result(sr.before,'jinwu','ssr-capture');await track('capture-return');
 await wait(900);proof.durationWall=elapsed();
 proof.nativeAudio=await page.evaluate(()=>MorrowwishAudio.status());
 if(!proof.battles[0].result.visible||!proof.battles[1].result.visible||proof.battles[1].result.rarity!=='SSR')throw Error('Capture proof absent');
 proof.completed=true;
}catch(e){proof.failure=String(e.stack||e);console.error(e);if(page)await page.screenshot({path:out+'/failure.jpg',type:'jpeg'}).catch(()=>{});}
finally{if(timer)clearInterval(timer);if(cdp)await cdp.send('Page.stopScreencast').catch(()=>{});if(rec){const p=rec;rec=null;p.stdin.end();await new Promise(r=>{if(p.exitCode!==null)r();else p.once('exit',r)})}proof.recordedFrames=frameCount;report();await browser?.close().catch(()=>{});server.kill('SIGTERM');}
if(!proof.completed)process.exitCode=1;
