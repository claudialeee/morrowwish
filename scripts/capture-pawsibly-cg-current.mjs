import {chromium} from 'playwright';
import fs from 'node:fs';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';
const out='release-kit/pawsibly', media=out+'/cg-current', mode=process.argv[2]||'qa';fs.mkdirSync(media,{recursive:true});
const routes=JSON.parse(fs.readFileSync('scripts/check-pawsibly.mjs','utf8').match(/const solvableRoutes=(\[[^\n]+\]);/)[1]);
const key={R:'ArrowRight',L:'ArrowLeft',U:'ArrowUp',D:'ArrowDown'};
const browser=await chromium.launch({headless:true});const proof=[];
const origin='http://127.0.0.1:8766';const base=origin+'/standalone/index.html';
async function open(w,h,room=1,video=false,cg=false,reference=false,dpr=1){
 const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:dpr,locale:'en-US',...(video?{recordVideo:{dir:out+'/raw',size:{width:w,height:h}}}:{}),...(w<h?{hasTouch:true,isMobile:true}: {})});
 const page=await ctx.newPage();const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(origin+'/')&&!r.url().startsWith('data:')&&!reference)external.push(r.url())});const born=Date.now();await ctx.route('**/*',r=>{const u=r.request().url();return u.startsWith(origin+'/')||u.startsWith('data:')?r.continue():r.abort();});
 const url=reference?origin+'/pawsibly-innocent/':cg?origin+'/standalone-crazygames/index.html':base; await page.goto(url+'?lang=en&room='+room+(reference&&cg?'&platform=crazygames':''),{waitUntil:'load'});await page.locator('#board').waitFor({state:'visible'});await page.waitForTimeout(200);
 return {ctx,page,errors,external,born,w,h,reference,cg};
}
async function read(p){return p.evaluate(()=>({room:document.querySelector('#roomNum').textContent,fish:document.querySelector('#fishCount').textContent,steps:+document.querySelector('#moves').textContent,hint:document.querySelector('#visionTip').textContent,visibleResult:!document.querySelector('#overlay').hidden,result:document.querySelector('#resultTitle').textContent,stars:document.querySelector('#stars').textContent,coach:document.querySelector('#coachSpot').classList.contains('active'),yarn:document.querySelector('#tool').classList.contains('teach-yarn'),aim:document.querySelector('#tool').classList.contains('aiming'),chase:document.querySelector('#stage').classList.contains('owner-following-yarn'),achievement:!document.querySelector('#achievementToast').hidden}));}
async function tap(o,x,y){if(o.w<o.h)await o.page.touchscreen.tap(x,y);else await o.page.mouse.click(x,y);}
async function act(o,l,wait=120){await o.page.keyboard.press(key[l]);await o.page.waitForTimeout(wait);}
async function geometry(o){
 const {page:p,w,h}=o;const g=await p.evaluate(()=>{const box=id=>{let a=document.getElementById(id).getBoundingClientRect();return {x:a.x,y:a.y,w:a.width,h:a.height}};return {board:box('board'),controls:box('stageControls'),guide:box('guideHelp'),status:box('heistStatus'),bonus:box('bonusQuick'),yarn:box('tool'),wait:box('wait'),menu:box('menuButton'),strategy:box('roomStrategy'),stage:box('stage'),header:box('roomNum'),roomTitle:box('roomTag'),testHook:!!window.__PAWSIBLY_TEST__,externalLinks:[...document.querySelectorAll('a[href]')].map(x=>x.href)};});
 for(const [name,a] of Object.entries(g)){if(name==='testHook'||name==='externalLinks'||(name==='strategy'&&a.h===0))continue;assert.ok(a.w>0&&a.h>0&&a.x>=-1&&a.y>=-1&&a.x+a.w<=w+1&&a.y+a.h<=h+1,JSON.stringify({name,g,w,h}));}
 if(!o.reference){assert.equal(g.testHook,false);assert.deepEqual(g.externalLinks,[]);}assert.ok(g.board.w/g.board.h>1.4&&g.board.w/g.board.h<1.46,JSON.stringify(g));
 const occupancy=g.board.w/Math.min(w,h*10/7);assert.ok(occupancy>=.45,JSON.stringify({occupancy,w,h,g}));
 const overlap=(a,b)=>Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>1&&Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>1;
 for(const k of ['controls','guide','status','bonus','yarn','wait'])assert.ok(!overlap(g.board,g[k]),JSON.stringify({overlap:k,g}));
 assert.ok(!overlap(g.controls,g.guide)&&!overlap(g.controls,g.status),JSON.stringify(g));
 return g;
}
async function clean(p){await p.waitForFunction(()=>document.querySelector('#achievementToast').hidden,{},{timeout:7000});}
async function nextCue(o,pace=200){
 const p=o.page;
 await p.waitForFunction(()=>{let a=document.querySelector('#coachSpot'),t=document.querySelector('#tool');return !document.querySelector('#overlay').hidden||a.classList.contains('active')||t.classList.contains('teach-yarn')},{},{timeout:10000});
 let state=await read(p);if(state.visibleResult)return state;
 if(state.yarn){let r=await p.locator('#tool').boundingBox();await tap(o,r.x+r.width/2,r.y+r.height/2);}
 else {let r=await p.locator('#coachSpot').boundingBox();assert.ok(r&&r.width>0,JSON.stringify(state));await tap(o,r.x+r.width/2,r.y+r.height/2);}
 await p.waitForTimeout(pace);return await read(p);
}
async function guide(o,pace=300,onCue=()=>{}){
 let previous=await read(o.page);assert.ok(previous.coach&&previous.hint.startsWith('TUTORIAL'));
 for(let i=0;i<40;i++){
  let s=await nextCue(o,pace);await geometry(o);onCue(s);if(s.visibleResult){assert.equal(s.stars,'★★★');assert.equal(s.steps,22);assert.match(s.fish,/bonus fish/);assert.match(s.result,/Purrfect/);return s;}
 }
 throw Error('Guide did not finish: '+JSON.stringify(await read(o.page)));
}
async function qa(w,h){
 const o=await open(w,h);try{
  let g=await geometry(o);
  assert.ok(!(await o.page.locator('.mw-settings-language').isVisible()),'Settings must stay in menu');
  await o.page.locator('#menuButton').click();await o.page.locator('.mw-settings-language').click();await o.page.locator('#menuClose').click();await geometry(o);
  await o.page.locator('#menuButton').click();await o.page.locator('.mw-settings-language').click();await o.page.locator('#menuClose').click();await geometry(o);
  await o.page.locator('#menuButton').click();await o.page.locator('.mw-settings-music').click();await o.page.locator('.mw-settings-sfx').click();await o.page.locator('.mw-settings-music').click();await o.page.locator('.mw-settings-sfx').click();await o.page.locator('#menuClose').click();
  const s=await nextCue(o,500);assert.match(s.fish,/1\s*\/\s*3/);
  let before=await read(o.page);await o.page.evaluate(()=>window.MorrowwishPortalPause(true));await o.page.keyboard.press('ArrowRight');await o.page.waitForTimeout(150);assert.equal((await read(o.page)).steps,before.steps);await o.page.evaluate(()=>window.MorrowwishPortalPause(false));
  await clean(o.page);await o.page.screenshot({path:media+'/qa-'+w+'x'+h+'.png'});
  assert.deepEqual(o.errors,[]);assert.deepEqual(o.external,[]);proof.push({kind:'qa',w,h,g});
 }finally{await o.ctx.close();}
}
async function screenshot(w,h,room,tag,cg=false){
 const o=await open(w,h,room,false,cg);try{
  if(room===1){
   await nextCue(o,500);await nextCue(o,500);await nextCue(o,500);await clean(o.page);
   await o.page.waitForFunction(()=>document.querySelector('#tool').classList.contains('teach-yarn'),{},{timeout:8000});
  }else{
   let s;for(const l of routes[room-1]){await act(o,l);s=await read(o.page);if(parseInt(s.fish)>=2&&!s.visibleResult)break;if(s.visibleResult)throw Error('Premature result '+JSON.stringify(s));}
   assert.ok(parseInt(s.fish)>=1&&!s.visibleResult,JSON.stringify(s));await clean(o.page);
  }
  const g=await geometry(o),s=await read(o.page);assert.equal(s.visibleResult,false);assert.equal(s.achievement,false);
  await o.page.screenshot({path:media+'/'+tag+'-room-'+room+'.png'});
  assert.deepEqual(o.errors,[]);assert.deepEqual(o.external,[]);proof.push({kind:'screenshot',tag,room,state:s,g});
 }finally{await o.ctx.close();}
}
async function clip(w,h,name){
 const highDpr=name==='cg-portrait-gameplay';const o=await open(w,h,1,!highDpr,true,true,highDpr?2:1);const video=o.page.video();const offset=(Date.now()-o.born)/1000;const start=Date.now();const long=name.startsWith('y8-');const target=long?45:18.5;const frames=[];let geometryProof=[];let captureRunning=true,sequence=[],captureTask=null;const screenDir=media+'/'+name+'-native-device-frames';
 if(highDpr){fs.mkdirSync(screenDir,{recursive:true});captureTask=(async()=>{while(captureRunning){const ts=Date.now();const file=screenDir+'/'+String(sequence.length).padStart(5,'0')+'.jpg';await o.page.screenshot({path:file,type:'jpeg',quality:95,scale:'device',timeout:5000});sequence.push({file,ts});await new Promise(r=>setTimeout(r,45));}})();}
 try{
  assert.ok(await o.page.locator('html.cg-embedded').count(),'Must capture new actual CrazyGames layout');geometryProof.push(await geometry(o));if(highDpr)assert.ok(geometryProof[0].strategy.h>0,'real mobile room strategy must be visible');await o.page.screenshot({path:media+'/'+name+'-start.png'});const s=await guide(o,650,s=>console.log('tutorial',s.steps,s.fish,s.hint));console.log('earned',name,s,Date.now()-start);
  await o.page.screenshot({path:media+'/'+name+'-end.png'});
  const resultAt=Date.now()-start;
  await o.page.waitForTimeout(700);
  await o.page.locator('#nextResult').click();await o.page.waitForTimeout(250);
  assert.match((await read(o.page)).room,/02/);
  geometryProof.push(await geometry(o));let second=await read(o.page);
  for(const l of routes[1]){
   await act(o,l,long?850:400);await geometry(o);second=await read(o.page);
   if(second.visibleResult||Date.now()-start>=target*1000-300)break;
  }
  assert.ok(second.steps>0,'Next room must show actual continued play');console.log('second room',second);
  if(long&&second.visibleResult&&/Purrfect/i.test(second.result)){await o.page.waitForTimeout(500);await o.page.locator('#nextResult').click();let third=await read(o.page);for(const l of routes[2]){await act(o,l,650);third=await read(o.page);if(third.visibleResult||Date.now()-start>=target*1000)break;}proof.push({kind:'room-three',name,state:third});} if(Date.now()-start<target*1000&&!long)await o.page.waitForTimeout(target*1000-(Date.now()-start));
  proof.push({kind:'continuous-transition',name,resultAtMs:resultAt,nextRoom:second});
  assert.deepEqual(o.errors,[]);assert.deepEqual(o.external,[]);proof.push({kind:'video',name,state:s,realElapsed:(Date.now()-start)/1000});
 }finally{captureRunning=false;if(captureTask)await captureTask;await o.ctx.close();}
 const file=media+'/'+name+'.mp4';if(highDpr){assert.ok(sequence.length>=100,'insufficient real device frames');const concat=screenDir+'/timeline.txt';let lines=[];for(let i=0;i<sequence.length;i++){const f=sequence[i];lines.push("file '"+f.file.split('/').pop()+"'");if(i+1<sequence.length)lines.push('duration '+Math.max(.001,(sequence[i+1].ts-f.ts)/1000).toFixed(4));}lines.push("file '"+sequence.at(-1).file.split('/').pop()+"'");fs.writeFileSync(concat,lines.join('\n')+'\n');execFileSync('ffmpeg',['-y','-loglevel','error','-f','concat','-safe','0','-i',concat,'-t','19','-an','-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',file]);}else{const raw=await video.path();execFileSync('ffmpeg',['-y','-loglevel','error','-ss',String(offset),'-i',raw,...(long?[]:['-t','19']),'-an','-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',file]);}const meta=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',file]));const stream=meta.streams.find(s=>s.codec_type==='video');assert.equal(stream.width,w*(highDpr?2:1));assert.equal(stream.height,h*(highDpr?2:1));const duration=+meta.format.duration;assert.ok(duration>=15&&(long||duration<=20));assert.ok(+meta.format.size<50000000);const folder=media+'/'+name+'-frames';fs.mkdirSync(folder,{recursive:true});for(let t=.25;t<duration-.1;t+=2){execFileSync('ffmpeg',['-y','-loglevel','error','-ss',String(t),'-i',file,'-frames:v','1',folder+'/'+t.toFixed(2)+'.jpg']);}proof.push({kind:'encoding',name,w,h,duration,geometryProof,rawNative:true,filter:'none',devicePixelRatio:highDpr?2:1,outputWidth:stream.width,outputHeight:stream.height});
}
async function parity(w,h,cg){
 const [a,b]=await Promise.all([open(w,h,1,false,cg,true),open(w,h,1,false,cg,false)]);
 try{
  const ga=await geometry(a),gb=await geometry(b);
  for(const key of ['board','controls','guide','status','bonus','yarn','wait','menu','strategy','stage','header','roomTitle']){
   for(const axis of ['x','y','w','h'])assert.ok(Math.abs(ga[key][axis]-gb[key][axis])<=2,JSON.stringify({w,h,cg,key,axis,website:ga[key],portable:gb[key]}));
  }
  assert.ok(await b.page.locator('#mw-game-settings').count(),'Official settings must be present');
  assert.equal(await b.page.locator('link[href*="portal-layout.css"]').count(),0);assert.equal(await b.page.locator('html.cg-play').count(),0,'legacy portal layout must not be active');
  await a.page.screenshot({path:media+'/reference-'+w+'x'+h+'-'+cg+'.png'});
  await b.page.screenshot({path:media+'/portable-'+w+'x'+h+'-'+cg+'.png'});
  proof.push({kind:'native-ui-parity',w,h,cg,website:ga,portable:gb});
 }finally{await a.ctx.close();await b.ctx.close();}
}
try{
 if(mode==='parity'){for(const [w,h,cg] of [[1280,720,false],[390,844,false],[844,390,false],[960,720,false],[1920,1080,true],[720,1080,true],[907,510,true],[540,810,true]])await parity(w,h,cg);}
 else if(mode==='qa'){
  const failures=[];for(const [w,h] of [[1920,1080],[907,510],[800,450],[640,480],[390,844],[844,390],[1280,720],[760,570],[320,568],[720,1080]]){console.log('QA',w,h);try{await qa(w,h)}catch(e){failures.push({w,h,error:String(e)});console.error(e)}}fs.writeFileSync(out+'/geometry-proof.json',JSON.stringify({proof,failures},null,2));assert.deepEqual(failures,[]);
 }else if(mode==='promo'){for(const room of [1,3,8])await screenshot(1280,960,room,'promo-native');}
 else if(mode==='shots'){
  for(const [w,h,tag] of [[1280,720,'wide'],[760,570,'standard'],[1920,1080,'cg-wide'],[390,844,'mobile']])for(const room of [1,2,3,5,8]){console.log('Capture',tag,room);await screenshot(w,h,room,tag,tag==='cg-wide');}
 }else if(mode==='wide'){await clip(1280,720,'y8-continuous');} else if(mode==='cgwide'){await clip(1920,1080,'cg-landscape-gameplay');}
 else if(mode==='portrait'){await clip(540,810,'cg-portrait-gameplay');}
 else if(mode==='fourthree'){await clip(960,720,'y8-4x3');}
 fs.writeFileSync(out+'/proof-'+mode+'.json',JSON.stringify({source:process.env.SOURCE_SHA,proof,realInputs:true},null,2));
}finally{await browser.close();}
