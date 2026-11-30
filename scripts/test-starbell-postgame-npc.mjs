// Focused normal-mode postgame save restore. No actual boss or minigame replay.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {storyGallery} from '../public/cat-bond/js/resonance/story-gallery.mjs';
assert.equal(new Set(storyGallery.map(g=>g.id)).size,storyGallery.length);
for(const group of storyGallery)for(const frame of group.frames)for(const path of [frame.wide,frame.tall].filter(Boolean)){
 assert.ok(fs.statSync(new URL('../public/cat-bond/assets/'+path,import.meta.url)).size>1000,'Gallery source art must exist: '+path);
}
import {chromium} from 'playwright';
import {campaign} from '../public/cat-bond/js/resonance/campaign.mjs';
import {makeEngine} from '../public/cat-bond/js/resonance/engine.mjs';
import {gardenTrustEligible} from '../public/cat-bond/js/resonance/garden-trust.mjs';
import {developerCheckpoint} from '../public/cat-bond/js/resonance/developer-preview.mjs';
const plan=process.env.STARBELL_POSTGAME_PLAN||'full';
assert.ok(['full','layout','gallery','layout,gallery'].includes(plan),'Unknown postgame test scope: '+plan);
const full=plan==='full',layoutChecks=full||plan.includes('layout'),galleryChecks=full||plan.includes('gallery');
const {initial,story}=developerCheckpoint('epilogue:E-03');
const engine=makeEngine(campaign,story);
const ok=r=>assert.equal(r.ok,true,r.reason);
while(engine.view().cursor<engine.view().current.lines.length)ok(engine.nextLine());
for(const op of engine.view().objective)ok(engine.record('epilogue:E-03',op));
ok(engine.finish());assert.equal(engine.view().ending,true);
// Create a legitimate engine-model ending plus two returned residents per
// region; every region gets its own normal-mode saved fixture to cover all
// NPCs without relying on the currently selected four-visitor page.
const endings=[engine.snapshot()];
for(const region of campaign.regions){
 const e=makeEngine(campaign,endings[0]);
 for(const q of campaign.side.filter(q=>q.region===region&&(q.id.startsWith('postgame:letter-')||q.id.startsWith('postgame:reunion-'))))ok(e.postgame(q.id,q.operation));
 const snapshot=e.snapshot();
 if(snapshot.returned.length)endings.push(snapshot);
}
assert.ok(endings.length>1);
// A trust invitation earned BEFORE completing the last scene must survive finish.
const beforeEnding=structuredClone(story);beforeEnding.trust.qilan=2;beforeEnding.trust.yahe=2;beforeEnding.trust.yuanfan=2;beforeEnding.gardenInvited=['qilan','yahe','yuanfan'];beforeEnding.gardenSecrets=['yahe'];
const invitedEngine=makeEngine(campaign,beforeEnding);
while(invitedEngine.view().cursor<invitedEngine.view().current.lines.length)ok(invitedEngine.nextLine());
for(const op of invitedEngine.view().objective)ok(invitedEngine.record('epilogue:E-03',op));
ok(invitedEngine.finish());const invitedEnding=invitedEngine.snapshot();
assert.equal(invitedEnding.returned.length,0);
for(const id of ['qilan','yahe','yuanfan'])assert.ok(invitedEnding.gardenInvited.includes(id));
endings.push(invitedEnding);
// Legacy save lacks invitation metadata, but its previously earned trust remains.
const legacyEnding=structuredClone(invitedEnding);delete legacyEnding.gardenInvited;delete legacyEnding.gardenTrustVersion;legacyEnding.gardenSecrets=['yahe'];
endings.push(legacyEnding);
const expectedGuests=ending=>[...new Set(['muling',...ending.returned,...(ending.gardenInvited||[]),...gardenTrustEligible(campaign,makeEngine(campaign,ending).snapshot())])];
// Only a full dialogue/progression change requires every regional save,
// the legacy save, opening scene and postcard pixel audit. Layout uses
// sparse + crowded rosters. Gallery alone uses one crowded roster.
const fixtures=full?endings:layoutChecks?[endings[0],invitedEnding]:[invitedEnding];
console.log('POSTGAME TEST PLAN',plan,'fixtures per orientation',fixtures.length);
const origin='http://127.0.0.1:8765',browser=await chromium.launch({headless:true});
try{
 for(const [profile,opts,lang] of [['wide',{viewport:{width:1280,height:800}},'en'],['portrait',{viewport:{width:390,height:844},isMobile:true,hasTouch:true},'zh']]){
  const covered=new Set();
  for(const ending of fixtures){
  const ctx=await browser.newContext(opts),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await ctx.route('**/*',r=>{const u=new URL(r.request().url());return u.origin===origin||['data:','blob:'].includes(u.protocol)?r.continue():r.abort()});
  const press=async l=>profile==='portrait'?l.tap({timeout:10000}):l.click({timeout:10000});
  await page.goto(origin+'/cat-bond/?qa=postgame-npc&lang='+lang);
  await page.locator('#intro-start').waitFor();
  await page.evaluate(async({initial,ending})=>{
    if(window.__STARBELL_DEVELOPER__)throw Error('Normal mode required');
    const {storyPartyPatch}=await import('/cat-bond/js/resonance/story-party.mjs');
    const hero=State.makeCat('jinjc',{affinity:35,protagonist:true});
    const root={...structuredClone(State.S),cats:[hero],dex:{jinjc:1},gameStarted:true,coins:500,fish:25,difficulty:'casual',tutorialDone:true,battleTutorialDone:true,firstDuoShowcasePending:false,resonance:ending,resonanceExploration:{location:'garden',positions:{},interactions:{},pickups:{},cargo:null},starbellEndingFilm:{version:1,phase:'acknowledged',shot:0}};
    const patch=storyPartyPatch(root,initial,ending,State.makeCat.bind(State));if(patch)Object.assign(root,patch.fields);
    if(!State.importSaveSlot('slot1',root).ok)throw Error('Fixture import failed');
  },{initial,ending});
  await page.reload();await press(page.locator('#intro-continue'));await press(page.locator('#intro-slot-list [data-slot="slot1"]'));
  await page.waitForFunction(()=>CatBondResonance.view().ending&&__game.scene==='yard');
  const markers=page.locator('.sg-npc-talk-marker:visible');
  await markers.first().waitFor({timeout:15000});
  try{await page.waitForFunction(()=>{const root=document.getElementById('sunlit-garden-hotspots');const m=JSON.parse(root.dataset.guestLayout||'{"visible":[]}');return m.visible.length===m.total&&m.visible.length>0},null,{timeout:10000});}catch(error){console.log('GARDEN_LAYOUT_FAILURE',profile,await page.evaluate(()=>({layout:document.getElementById('sunlit-garden-hotspots').dataset.guestLayout,rect:document.getElementById('sunlit-garden-hotspots').getBoundingClientRect().toJSON(),eligible:CatBondResonanceNPC.gardenAdapter.getHomeNpcs().map(n=>n.id)})));throw error;}
  let ids=await markers.evaluateAll(els=>els.map(el=>el.dataset.npcTalk));
  const expected=expectedGuests(ending);const seenGuests=new Set();
  const layout=await page.evaluate(()=>{
    const root=document.getElementById('sunlit-garden-hotspots'),r=root.getBoundingClientRect(),kx=root.clientWidth/r.width,ky=root.clientHeight/r.height;
    const meta=JSON.parse(root.dataset.guestLayout),buttons=[...root.querySelectorAll('.sg-npc-talk-marker:not([hidden])')].map(el=>{const b=el.getBoundingClientRect();return {id:el.dataset.npcTalk,left:(b.left-r.left)*kx,right:(b.right-r.left)*kx,top:(b.top-r.top)*ky,bottom:(b.bottom-r.top)*ky};});
    return {meta,buttons,storyPets:__game.yard.entities.filter(e=>!e.cat.protagonist&&(e.cat.storyActor||String(e.cat.species).startsWith('story_'))).map(e=>e.cat.storyActor),owned:State.S.cats.filter(c=>c.storyActor).length};
  });
  assert.deepEqual(layout.storyPets,[],'No silent story actors bypass the dialogue layer');
  assert.ok(layout.owned>0,'Story cats remain in saved roster');
  const intersects=(a,b)=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1;
  for(const b of layout.buttons){const own=layout.meta.visible.find(v=>v.id===b.id);assert.ok(own,'Every bubble has a painted actor');assert.ok(b.bottom<=own.body.top+1,'Bubble belongs above the head '+b.id);assert.ok(Math.abs((b.left+b.right)/2-own.anchor)<3,'Bubble centered above its owner');for(const actor of layout.meta.visible.map(v=>v.body))assert.ok(!intersects(b,actor),'Bubble covers a cat '+b.id);}
  assert.ok(layout.meta.visible.every(v=>Math.abs(v.height-layout.meta.visible[0].height)<1),'Uniform actor height');
  if(layoutChecks&&(ending===endings[0]||ending===invitedEnding)){
   const proof=await page.evaluate(async()=>{
    const g=__game,root=document.getElementById('sunlit-garden-hotspots'),read=()=>JSON.parse(root.dataset.guestLayout||'{}'),frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
    g.yardCameraOverview();await frame();await frame();
    const positions=()=>read().visible.map(({id,world})=>({id,...world})),before=positions(),hero=g.yardPlayer(),target=before.find(n=>n.id==='muling');
    const same=()=>JSON.stringify(positions())===JSON.stringify(before);
    if(!hero||!target||!g.yardWalkTo(target.x,target.y))throw Error('Normal walk to Luna rejected');
    let stable=true,arrived=false;const deadline=performance.now()+10000;
    while(performance.now()<deadline){await frame();stable&&=same();if(Math.hypot(hero.x-target.x,hero.y-target.y)<10){arrived=true;break;}}
    const hold=performance.now()+500;while(performance.now()<hold){await frame();stable&&=same();}
    g.yardCameraZoom(1.25);await frame();await frame();stable&&=same();g.yardCameraOverview();await frame();
    return {stable,arrived};
   });
   assert.deepEqual(proof,{stable:true,arrived:true},'NPC world anchors must not slide away from the moving player or camera');
  }
  if(galleryChecks&&ending===(full?endings[0]:invitedEnding)){
   const before=await page.evaluate(()=>JSON.stringify({story:State.S.resonance,film:State.S.starbellEndingFilm,coins:State.S.coins,fish:State.S.fish,cats:State.S.cats.map(c=>c.uid)}));
   await press(page.locator('[data-story-gallery]'));
   const gallery=page.locator('#starbell-story-gallery');await gallery.waitFor({state:'visible'});
   const entries=gallery.locator('[data-gallery-entry]');assert.ok(await entries.count()>=10,'Beginning through ending archive');
   await press(gallery.locator('[data-gallery-all]'));const art=gallery.locator('[data-gallery-art]');await art.evaluate(im=>im.decode());assert.ok(await art.evaluate(im=>im.naturalWidth>0));
   const prev=gallery.locator('[data-gallery-prev]'),next=gallery.locator('[data-gallery-next]');
   assert.ok(await prev.isDisabled());
   for(let i=0;i<storyGallery[0].frames.length;i++)await press(next);
   assert.equal(await art.getAttribute('alt'),storyGallery[1].frames[0][lang]);
   await press(prev);assert.equal(await art.getAttribute('alt'),storyGallery[0].frames.at(-1)[lang]);
   await press(gallery.locator('[data-gallery-play]'));await gallery.locator('.cbcp-root[data-ready="true"]').waitFor({timeout:15000});
   await press(gallery.locator('[data-gallery-stop]'));
   await press(gallery.getByRole('button',{name:lang==='zh'?'目录':'Contents',exact:true}));
   await press(entries.last());
   await gallery.locator('[data-gallery-art]').evaluate(im=>im.decode());
   for(let i=1;i<storyGallery.at(-1).frames.length;i++)await press(next);
   assert.ok(await next.isDisabled());assert.equal(await art.getAttribute('alt'),storyGallery.at(-1).frames.at(-1)[lang]);
   await press(gallery.locator('[data-gallery-close]'));await gallery.waitFor({state:'detached'});
   assert.equal(await page.evaluate(()=>JSON.stringify({story:State.S.resonance,film:State.S.starbellEndingFilm,coins:State.S.coins,fish:State.S.fish,cats:State.S.cats.map(c=>c.uid)})),before,'Gallery is read-only');
   // Closing the gallery must restore every resident's actual clickable marker,
   // not just remove the modal. The canvas updates on the next animation frame.
   await page.waitForFunction(()=>{const root=document.getElementById('sunlit-garden-hotspots'),m=JSON.parse(root.dataset.guestLayout||'{}');const visible=[...root.querySelectorAll('.sg-npc-talk-marker:not([hidden])')].filter(el=>el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden').map(el=>el.dataset.npcTalk);return m.total>0&&m.visible?.length===m.total&&visible.length===m.total&&m.visible.every(n=>visible.includes(n.id));},null,{timeout:10000});

  }
  if(full&&ending===endings[1]){const shot=await page.screenshot({type:'jpeg',quality:65});const small=await page.evaluate(async b=>{const im=new Image();im.src='data:image/jpeg;base64,'+b;await im.decode();const c=document.createElement('canvas'),k=Math.min(1,420/im.width,420/im.height);c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.65).split(',')[1];},shot.toString('base64'));console.log('GARDEN_RENDERED_THUMB '+profile+' '+small);}

  assert.ok(ids.includes('muling'),JSON.stringify(ids));
  const pages=layout.meta.pages;assert.equal(pages,Math.max(1,Math.ceil((expected.length-1)/layout.meta.pageSize)));
  const tested=[];
  // Layout validates every page's marker population and alignment, but
  // exercises only one conversation per page. Gallery validates restored
  // dialogue on the first page only; it cannot change the visitor roster.
  for(let pageIndex=0;pageIndex<(full||layoutChecks?pages:1);pageIndex++){
   await page.waitForFunction(()=>{const m=JSON.parse(document.getElementById('sunlit-garden-hotspots').dataset.guestLayout||'{}');const ids=[...document.querySelectorAll('.sg-npc-talk-marker:not([hidden])')].map(b=>b.dataset.npcTalk);return m.total>0&&m.visible?.length===m.total&&ids.length===m.total&&m.visible.every(n=>ids.includes(n.id));});
   ids=await markers.evaluateAll(els=>els.map(el=>el.dataset.npcTalk));
   if(!full&&layoutChecks){
    const stableLayout=await page.evaluate(()=>{const root=document.getElementById('sunlit-garden-hotspots'),r=root.getBoundingClientRect(),kx=root.clientWidth/r.width,ky=root.clientHeight/r.height,m=JSON.parse(root.dataset.guestLayout);return [...root.querySelectorAll('.sg-npc-talk-marker:not([hidden])')].every(b=>{const box=b.getBoundingClientRect(),n=m.visible.find(a=>a.id===b.dataset.npcTalk);return n&&Math.abs((box.left+box.right-2*r.left)*kx/2-n.anchor)<3&&(box.bottom-r.top)*ky<=n.body.top+1;});});
    assert.ok(stableLayout,'Every page has correctly anchored dialogue markers');
   }
   let pageTalks=0;
   for(const id of ids){if(seenGuests.has(id))continue;seenGuests.add(id);
   assert.ok(expected.includes(id),'Uninvited NPC appeared: '+id);
   if(!full&&pageTalks>0)continue;
   pageTalks++;
   const marker=page.locator('[data-npc-talk="'+id+'"]');
   await marker.waitFor({state:'visible'});
   await press(marker);
   const dialog=page.locator('.res-home-conversation .res-dialogue');
   await dialog.waitFor({state:'visible'});
   assert.equal(await dialog.getAttribute('data-speaker'),id);
   const line=await dialog.locator('.res-line').textContent();assert.ok(line.trim().length>5);
   await page.waitForFunction(()=>[...document.querySelectorAll('.sg-npc-talk-marker')].every(e=>!e.getClientRects().length||getComputedStyle(e).visibility==='hidden'));
   if(await page.locator('.res-home-conversation[data-garden-secret]').count()){
     for(let j=0;j<16&&await dialog.isVisible();j++)await press(dialog.locator('.res-visible-next'));
     await dialog.waitFor({state:'hidden'});
     assert.ok(await page.evaluate(id=>CatBondResonance.view().gardenSecrets.includes(id),id),'Private conversation not saved');
   }else{
     await press(dialog.locator('.res-visible-next'));
     assert.equal(await dialog.getAttribute('data-speaker'),'player');
     assert.notEqual(await dialog.locator('.res-line').textContent(),line);
     await press(dialog.locator('.res-visible-next'));
   }
   await dialog.waitFor({state:'hidden'});await marker.waitFor({state:'visible'});
   tested.push(id);covered.add(id);
   }
   if((full||layoutChecks)&&pageIndex+1<pages){
     await press(page.locator('[data-guest-page]'));
     await page.waitForFunction(idx=>{const m=JSON.parse(document.getElementById('sunlit-garden-hotspots').dataset.guestLayout||'{}');return m.page===idx&&m.visible?.length===m.total},pageIndex+1);
   }
  }
  if(full||layoutChecks)for(const id of expected)assert.ok(seenGuests.has(id),'Earned invitation missing after ending: '+id);
  assert.ok(tested.length>0,'At least one real conversation must work');
  if(ending===invitedEnding||ending===legacyEnding)console.log('DURABLE TRUST INVITES PASS',profile,JSON.stringify(tested));
  if(full&&ending===endings[0]){
   const door=page.locator('[data-garden-explore="door"]');await door.waitFor({state:'visible'});assert.equal(await door.getAttribute('data-new-memory'),'true');assert.match(await door.getAttribute('aria-label'),lang==='zh'?/新回忆/:/New memory/);await press(door);
   const postcard=page.locator('.sg-postcard-view'),art=postcard.locator('img');await postcard.waitFor({state:'visible'});await art.evaluate(el=>el.decode());
   const info=await art.evaluate(el=>{const c=document.createElement('canvas');c.width=180;c.height=120;const ctx=c.getContext('2d');ctx.drawImage(el,0,0,180,120);const data=ctx.getImageData(0,0,180,120).data;const style=getComputedStyle(el);let white=0;for(let i=0;i<data.length;i+=4)if(data[i]>249&&data[i+1]>249&&data[i+2]>249)white++;return {w:el.naturalWidth,h:el.naturalHeight,filter:style.filter,blend:style.mixBlendMode,opacity:style.opacity,white:white/(180*120),thumb:c.toDataURL('image/jpeg',.45).split(',')[1]};});
   console.log('POSTCARD_SOURCE_THUMB '+info.thumb);delete info.thumb;console.log('POSTCARD_PIXELS '+JSON.stringify(info));
   assert.ok(info.w>=1000&&info.h>=600,'Original postcard art decoded');assert.equal(info.filter,'none');assert.equal(info.blend,'normal');assert.equal(info.opacity,'1');assert.ok(info.white<.20,'Postcard source must not contain large blown-out white bands');
   const shot=await art.screenshot({type:'png',animations:'disabled'});const rendered=await page.evaluate(async base64=>{const im=new Image();im.src='data:image/png;base64,'+base64;await im.decode();const c=document.createElement('canvas');c.width=240;c.height=160;const ctx=c.getContext('2d');ctx.drawImage(im,0,0,240,160);const d=ctx.getImageData(0,0,240,160).data;let white=0,dark=0;for(let i=0;i<d.length;i+=4){if(d[i]>249&&d[i+1]>249&&d[i+2]>249)white++;if(d[i]<10&&d[i+1]<10&&d[i+2]<10)dark++;}return {white:white/(240*160),dark:dark/(240*160),thumb:c.toDataURL('image/jpeg',.65).split(',')[1]};},shot.toString('base64'));console.log('POSTCARD_RENDERED_THUMB '+rendered.thumb);assert.ok(rendered.white<.10&&rendered.dark<.05,'Actual rendered postcard has no blank white or dark bands');
   await press(postcard.locator('button'));await postcard.waitFor({state:'hidden'});await page.waitForFunction(()=>document.querySelector('[data-garden-explore="door"]')?.dataset.newMemory==='false');await press(door);await postcard.waitFor({state:'visible'});await press(postcard.locator('button'));await postcard.waitFor({state:'hidden'});
  }
  // Existing hidden overlays must not suppress marker visibility.
  await page.evaluate(()=>{const e=document.createElement('div');e.className='res-host';e.hidden=true;e.id='qa-retained-overlay';document.getElementById('stage').append(e)});
  await page.waitForTimeout(200);assert.equal(await markers.count(),ids.length);
  await page.evaluate(()=>document.getElementById('qa-retained-overlay').remove());
  assert.deepEqual(errors,[]);console.log('POSTGAME NPC PASS',profile,lang,JSON.stringify(tested));
  await ctx.close();
  }
  if(!full){console.log('FOCUSED POSTGAME PASS',profile,plan);continue;}
  for(const id of new Set(endings.flatMap(e=>e.returned)))assert.ok(covered.has(id),id+' was not tested');
  console.log('ALL RETURNED NPC CONVERSATIONS PASS',profile,[...covered]);
  // Shared overlay visibility is also used before the story starts. Exercise
  // only the affected opening NPC and guide, not unrelated early battles.
  const ctx=await browser.newContext(opts),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await ctx.route('**/*',r=>{const u=new URL(r.request().url());return u.origin===origin||['data:','blob:'].includes(u.protocol)?r.continue():r.abort()});
  const press=async l=>profile==='portrait'?l.tap({timeout:15000}):l.click({timeout:15000});
  await page.goto(origin+'/cat-bond/?qa=npc-opening&lang='+lang);
  await press(page.locator('#intro-start'));await press(page.locator('#intro-slot-list [data-slot="slot1"]'));
  const intro=page.locator('#cb-player-first-intro');await intro.waitFor();
  const tr=(zh,en)=>lang==='zh'?zh:en;
  await press(intro.getByRole('button',{name:tr('碰一下小铃','Touch the little bell'),exact:true}));
  await press(intro.getByRole('button',{name:tr('去找那只猫','Find the other cat'),exact:true}));
  const guide=page.locator('.sg-prologue-guide'),marker=page.locator('[data-npc-talk="muling"]');
  await guide.waitFor({state:'visible'});await marker.waitFor({state:'visible'});await press(marker);
  const encounter=page.locator('#cb-traveler-encounter');await encounter.waitFor();
  await marker.waitFor({state:'hidden'});await guide.waitFor({state:'hidden'});
  for(let i=0;i<6;i++)await press(encounter.getByRole('button',{name:i===5?tr('告别','Say goodbye'):tr('继续','Continue'),exact:true}));
  await encounter.waitFor({state:'detached'});await guide.waitFor({state:'visible'});
  assert.equal(await page.evaluate(()=>CatBondResonance.view().openingMet),true);
  const locked=page.locator('[data-garden-explore="door"]');await locked.waitFor({state:'visible'});await press(locked);await page.locator('#toasts').getByText(tr('旧屋的门还打不开。等旅程结束后，再回来看看吧。','The old house is still locked. Come back after your journey is over.'),{exact:true}).waitFor({timeout:15000});assert.equal(await page.locator('.sg-postcard-view').count(),0);
  assert.deepEqual(errors,[]);await ctx.close();
  console.log('OPENING NPC VISIBILITY AND DIALOGUE PASS',profile);
 }
}finally{await browser.close()}
