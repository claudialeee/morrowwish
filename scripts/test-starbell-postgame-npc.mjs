// Focused normal-mode postgame save restore. No actual boss or minigame replay.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {campaign} from '../public/cat-bond/js/resonance/campaign.mjs';
import {makeEngine} from '../public/cat-bond/js/resonance/engine.mjs';
import {developerCheckpoint} from '../public/cat-bond/js/resonance/developer-preview.mjs';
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
const origin='http://127.0.0.1:8765',browser=await chromium.launch({headless:true});
try{
 for(const [profile,opts,lang] of [['wide',{viewport:{width:1280,height:800}},'en'],['portrait',{viewport:{width:390,height:844},isMobile:true,hasTouch:true},'zh']]){
  const covered=new Set();
  for(const ending of endings){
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
  const ids=await markers.evaluateAll(els=>els.map(el=>el.dataset.npcTalk));
  assert.ok(ids.includes('muling'),JSON.stringify(ids));
  for(const id of ending.returned)assert.ok(ids.includes(id),'Missing returned NPC bubble: '+id+' '+JSON.stringify(ids));
  const tested=[];
  for(const id of ids){
   const marker=page.locator('[data-npc-talk="'+id+'"]');
   await marker.waitFor({state:'visible'});
   await press(marker);
   const dialog=page.locator('.res-home-conversation .res-dialogue');
   await dialog.waitFor({state:'visible'});
   assert.equal(await dialog.getAttribute('data-speaker'),id);
   const line=await dialog.locator('.res-line').textContent();assert.ok(line.trim().length>5);
   await page.waitForFunction(()=>[...document.querySelectorAll('.sg-npc-talk-marker')].every(e=>!e.getClientRects().length||getComputedStyle(e).visibility==='hidden'));
   await press(dialog.locator('.res-visible-next'));
   assert.equal(await dialog.getAttribute('data-speaker'),'player');
   assert.notEqual(await dialog.locator('.res-line').textContent(),line);
   await press(dialog.locator('.res-visible-next'));
   await dialog.waitFor({state:'hidden'});await marker.waitFor({state:'visible'});
   tested.push(id);covered.add(id);
  }
  // Existing hidden overlays must not suppress marker visibility.
  await page.evaluate(()=>{const e=document.createElement('div');e.className='res-host';e.hidden=true;e.id='qa-retained-overlay';document.getElementById('stage').append(e)});
  await page.waitForTimeout(200);assert.equal(await markers.count(),ids.length);
  await page.evaluate(()=>document.getElementById('qa-retained-overlay').remove());
  assert.deepEqual(errors,[]);console.log('POSTGAME NPC PASS',profile,lang,JSON.stringify(tested));
  await ctx.close();
  }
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
  assert.deepEqual(errors,[]);await ctx.close();
  console.log('OPENING NPC VISIBILITY AND DIALOGUE PASS',profile);
 }
}finally{await browser.close()}
