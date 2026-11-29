// Actual normal-mode browser continuation from an isolated, reconstructed F-02 save.
// The fixture sets only the pre-existing chapter; no progression, battle result or save is injected after load.
// Battle engine fast-forward runs the original update loop, never forces a result.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {campaign} from '../public/cat-bond/js/resonance/campaign.mjs';
import {makeEngine} from '../public/cat-bond/js/resonance/engine.mjs';
import {developerCheckpoint} from '../public/cat-bond/js/resonance/developer-preview.mjs';
import {mkdir} from 'node:fs/promises';
async function checkReconciliationPainting(page,portrait){
 const v=await page.evaluate(()=>CatBondResonance.view());
 if(v.current?.id!=="finale:B-02"||v.cursor>=v.current.lines.length)return false;
 const phase=v.cursor>=3?"release":"paw",root=page.locator('.res-host[data-scene="finale:B-02"]');
 await root.locator('.res-dialogue').waitFor({state:'visible',timeout:15000});
 const data=await root.evaluate(async(el,phase)=>{
  const im=el.querySelector('.res-reconciliation-painting'),panel=el.querySelector('.res-dialogue'),portrait=panel?.querySelector('.res-portrait');
  await im?.decode();const bounds=el.getBoundingClientRect(),p=panel.getBoundingClientRect();
  return {phase:el.dataset.reconciliationArt,expected:phase,src:im?.currentSrc||"",w:im?.naturalWidth||0,h:im?.naturalHeight||0,portraitHidden:!portrait||portrait.hidden||getComputedStyle(portrait).display==="none",inside:p.bottom<=bounds.bottom+2&&p.top>=bounds.top-2,loading:!!el.dataset.reconciliationLoading};
 },phase);
 assert.equal(data.phase,phase);assert.ok(data.src.endsWith("finale-luna-"+phase+".webp"));assert.equal(data.w,portrait?1080:1920);assert.equal(data.h,portrait?1920:1080);assert.ok(data.portraitHidden&&data.inside&&!data.loading,JSON.stringify(data));
 return true;
}
const origin=process.env.CAT_BOND_SMOKE_ORIGIN||'http://127.0.0.1:8765';
const portrait=process.env.STARBELL_WORK_PROFILE==='portrait',lang=portrait?'zh':'en';
const browser=await chromium.launch({headless:true});
const context=await browser.newContext(portrait?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'}:{viewport:{width:1280,height:800},reducedMotion:'reduce'});
const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
await context.route('**/*',r=>{const u=new URL(r.request().url());return u.origin===origin||['data:','blob:'].includes(u.protocol)?r.continue():r.abort()});
const press=async l=>portrait?l.tap({timeout:12000}):l.click({timeout:12000});
const url=origin+'/cat-bond/?qa=work-closure&lang='+lang;
const read=()=>page.evaluate(()=>({v:CatBondResonance.view(),s:CatBondResonance.snapshot(),mode:__game.scene,region:WorldMap.currentRegion}));
const show=async()=>{await mkdir('artifacts/work-closure',{recursive:true});await page.screenshot({path:'artifacts/work-closure/'+lang+'-final.png'});};

// Targeted visual QA: real normal-mode battle, not a forced victory or mock HUD.
const out='artifacts/three-ui';
const shot=async name=>{await mkdir(out,{recursive:true});await page.screenshot({path:out+'/'+lang+'-'+name+'.png'});};
const checkMap=async()=>{await page.waitForFunction(()=>{const c=document.querySelector('.rw-surface');return c&&JSON.parse(c.dataset.affordances||'[]').some(m=>m.rect);});const a=await page.evaluate(()=>{const c=document.querySelector('.rw-surface'),r=c.getBoundingClientRect(),p=c.parentElement.getBoundingClientRect(),[z,x,y]=JSON.parse(c.dataset.camera),W=+c.dataset.logicalWidth,H=+c.dataset.logicalHeight;return JSON.parse(c.dataset.affordances).filter(m=>m.rect).map(m=>{const q=m.rect,l=r.left+(q.x/W*z+x)*r.width,t=r.top+(q.y/H*z+y)*r.height,rr=l+q.w/W*z*r.width,b=t+q.h/H*z*r.height;return {text:m.t,l,t,r:rr,b,visible:l>=Math.max(p.left,r.left)-2&&t>=Math.max(p.top,r.top)-2&&rr<=Math.min(p.right,r.right)+2&&b<=Math.min(p.bottom,r.bottom)+2};});});await shot('map-labels');console.log('MAP LABEL SCREEN GEOMETRY',JSON.stringify(a));assert.ok(a.length&&a.every(m=>m.visible),'Map label clipping: '+JSON.stringify(a.filter(m=>!m.visible)));};
const checkBattle=async()=>{await page.waitForFunction(()=>__game.battle?.resonanceFinale?.id==='finale:B-03'&&!!__game.battle.duo);await page.evaluate(()=>{__game.battle.autoMode=false;__game.syncBattleModeUI();});const help=page.locator('#battle-help-start:visible');if(await help.count())await press(help);
 const initialHits=await page.evaluate(()=>{const b=__game.battle,core=b.enemies.find(e=>e.finaleActor==='central'),start=core.hp,results=[];for(const mode of [false,true]){b.autoMode=mode;const before=core.hp;b.hurtEnemy(core,1,core.x,core.y,false);results.push(core.hp<before);}b.autoMode=false;__game.syncBattleModeUI();return {results,enemies:b.enemies.length,lit:b.resonanceFinale.nodes.filter(n=>n.done).length,start};});assert.deepEqual(initialHits.results,[true,true],'Manual and auto opening hits must damage the boss');assert.equal(initialHits.enemies,1);assert.equal(initialHits.lit,0);
 for(const charge of [35,100]){await page.evaluate(charge=>{const b=__game.battle;b.duoCharge=charge;b.duoCd=0;__game.updateBattleUI();},charge);await page.waitForTimeout(120);const data=await page.evaluate(()=>{const rect=id=>{const el=document.querySelector(id),s=el&&getComputedStyle(el);if(!el||el.hidden||s.display==='none'||s.visibility==='hidden'||!el.getClientRects().length)return null;const r=el.getBoundingClientRect();return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,w:r.width,h:r.height,text:el.textContent.trim().slice(0,180)};};return {goal:rect('#cb-finale-hud')||rect('#cb-finale-compact'),duo:rect('#duo-burst'),tooltip:rect('#battle-skill-tooltip'),guide:rect('#battle-skill-guide'),controls:rect('.move-bar'),header:rect('.battle-topbar')};});await shot('boss-charge-'+charge);console.log('BATTLE HUD SCREEN GEOMETRY',charge,JSON.stringify(data));assert.ok(data.goal?.w&&data.duo?.w,'Goal and duo must both be visible');const overlap=(a,b)=>a&&b&&Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;assert.ok(!overlap(data.goal,data.duo),'Goal overlaps duo: '+JSON.stringify(data));if(portrait){assert.ok(!data.tooltip&&!data.guide,'Skill overlay visible during battle');assert.ok(!overlap(data.goal,data.controls),'Goal overlaps controls');}}
 if(portrait){await press(page.locator('#battle-help-toggle'));await page.locator('#battle-help:visible').waitFor();assert.ok(await page.evaluate(()=>__game.battleHelpOpen),'Controls should pause combat');const details=page.locator('#battle-help .battle-help-skills');await details.waitFor();await details.locator('summary').click();assert.ok(await details.locator('.battle-help-skill-row:visible').count()>0,'Skill descriptions inaccessible');await shot('paused-skill-help');await press(page.locator('#battle-help-close'));await page.locator('#battle-help').waitFor({state:'hidden'});assert.ok(!(await page.evaluate(()=>__game.battleHelpOpen)),'Controls did not resume');await shot('resumed-battle');}
 console.log('THREE UI BATTLE GEOMETRY PASS',lang);
};

try{
 const {initial,story}=developerCheckpoint('starfall:F-02'),engine=makeEngine(campaign,story);
 assert(engine.record('starfall:F-02','explore:catastrophe-record').ok);
 const blocked=engine.snapshot();assert.equal(blocked.melodies.length,5);
 await page.goto(url);await page.locator('#intro-start').waitFor();
 const labels=await page.locator('#cb-home').evaluate(a=>({text:a.textContent,aria:a.getAttribute('aria-label')}));
 assert.ok(lang==='zh'?labels.aria.includes('返回'):!/[\u4e00-\u9fff]/.test(labels.text+labels.aria));
 await page.evaluate(async({initial,blocked,portrait})=>{
   if(window.__STARBELL_DEVELOPER__)throw Error('Normal mode required');
   const {storyPartyPatch}=await import('/cat-bond/js/resonance/story-party.mjs');
   const hero=State.makeCat('jinjc',{affinity:35,protagonist:true});
   const root={...structuredClone(State.S),cats:[hero],dex:{jinjc:1},gameStarted:true,coins:500,fish:25,difficulty:'casual',tutorialDone:true,battleTutorialDone:true,catchCount:8,firstDuoShowcasePending:false,resonance:blocked,resonanceExploration:{location:'starfall',positions:{starfall:{x:.92,y:.30}},interactions:{},pickups:{},cargo:null},battlePrefs:{autoBattle:true,modeChosen:true,tutorialSeen:true,manualTutorialSeen:true}};
   const party=storyPartyPatch(root,initial,blocked,State.makeCat.bind(State));if(party)Object.assign(root,party.fields);
   for(const cat of [...root.cats,...Object.values(root.storyAway||{})]){while(cat.level<7)State.addXp(cat,State.xpToNext(cat.level));Skills.autoLearn(cat);}
   root.firstDuoShowcasePending=false;
   // Reconstruct the stale interrupted presentation reported by Work; not the user's private save.
   if(!portrait)root.chapterPresentation={slotId:'slot1',revision:blocked.revision,snapshot:{sceneId:'starfall:F-02',frameIndex:9999,elapsedMs:0,paused:true}};
   if(!State.importSaveSlot('slot1',root).ok)throw Error('Fixture import failed');
 },{initial,blocked,portrait});
 await page.reload();await page.locator('#intro-continue').waitFor();await press(page.locator('#intro-continue'));await press(page.locator('#intro-slot-list [data-slot="slot1"]'));
 await page.waitForFunction(()=>__game.scene==='map'&&WorldMap.currentRegion==='starfall'&&CatBondResonance.view().current?.id==='starfall:F-02');
 assert.equal(await page.evaluate(()=>State.listSaveSlots().find(s=>s.id==='slot1').regionLabelEn),'Starfall Expanse');
 if(portrait)await checkMap();
 const won=[],films=[],completed=new Set();let last='';
 const deadline=Date.now()+8*60*1000;
 for(let step=0;step<300&&Date.now()<deadline;step++){
   const {v,s,mode,region}=await read();const id=v.current?.id||'ended';if(id!==last){console.log('NORMAL CONTINUATION',lang,id,mode,region);last=id;}
   if(v.ending){assert.equal(s.completed.length,campaign.scenes.length);assert.equal(s.melodies.length,6);assert.equal(s.support.length,6);assert.ok(s.evidence['finale:B-03'].includes('battle:central-echo'));assert.ok(s.evidence['epilogue:E-03'].includes('npc:second-garden-key'));await page.locator('.res-ending-title').waitFor({timeout:12000});await show();break;}
   const ack=page.locator('[data-canon-acknowledgement]:visible button');if(await ack.count()&&await ack.isVisible()){if(!films.includes(id))films.push(id);await press(ack);await page.waitForTimeout(60);continue;}
   const key=page.locator('.res-key-panel:visible button');if(await key.count()&&await key.isVisible()){await press(key);await page.waitForTimeout(100);continue;}
   const finalResult=page.locator('#cb-finale-result:visible');if(await finalResult.count()){assert.equal(await finalResult.getAttribute('data-finale-outcome'),'saved');await press(finalResult.locator('[data-finale-return]'));continue;}
   const reward=page.locator('#library-battle-ok:visible');if(await reward.count()){await press(reward);continue;}
   const choices=page.locator('.res-host:visible .res-choices button:visible');if(await choices.count()){await press(choices.first());continue;}
   const line=page.locator('.res-host:visible .res-line:visible');if(await line.count()&&v.lineReady&&v.cursor<v.current.lines.length){await press(line);await page.waitForTimeout(50);continue;}
   const prep=page.locator('#bp-go:visible');if(await prep.count()){const mode=page.locator('[data-battle-auto="true"]:visible');await press(mode);await press(prep);continue;}
   if(mode==='battle'){
    const help=page.locator('#battle-help-start:visible');if(await help.count()){await press(help);continue;}
    const tutorial=page.locator('#battle-tutorial-skip:visible');if(await tutorial.count()){await press(tutorial);continue;}
    if(id==='finale:B-03'){await checkBattle();break;}
    const result=await page.evaluate(()=>{const g=__game,b=g.battle;if(!b)return null;for(let i=0;i<16000&&!b.done;i++)b.update(1/60);const f=b.resonanceFinale;const r={done:b.done,result:b.result,t:b.t,finale:f?{phase:f.id,elapsed:f.elapsed,probeChanged:f.probeChanged,extractionStopped:f.extractionStopped,coreStart:f.coreStart,nodes:f.nodes.map(n=>({region:n.region,done:n.done,openUntil:n.openUntil,hits:n.hits,progress:n.progress,cleared:n.reply?.cleared})),active:b.me()?{x:b.me().x,y:b.me().y}:null,enemies:b.enemies.map(e=>({actor:e.finaleActor,alive:e.alive,hp:e.hp,x:e.x,y:e.y}))}:null};if(b.done&&g.battle===b)g.endBattle();return r;});
    assert.ok(result?.done&&result.result==='win',id+' real battle: '+JSON.stringify(result));if(id==='finale:B-01'){assert.equal(result.finale.enemies.length,1);assert.equal(result.finale.enemies[0].actor,'ritual-shield');assert.equal(result.finale.enemies[0].hp,0);assert.equal(result.finale.extractionStopped,true);}won.push(id);console.log('REAL BATTLE WIN',lang,id,JSON.stringify(result));continue;
   }
   const next=page.locator('[data-next-scene="'+id+'"]:visible');if(await next.count()){try{if(!await next.isEnabled({timeout:1000})){await page.waitForTimeout(180);continue;}if(portrait)await next.tap({timeout:2500});else await next.click({timeout:2500});}catch(e){if(e.name!=="TimeoutError")throw e;/* The map may have been replaced by a cinematic, result, or walking state between frames. Re-read the real UI; the ending assertions remain mandatory. */}await page.waitForTimeout(180);continue;}
   if(mode==='yard'&&id.startsWith('epilogue:')){const talk=page.locator('.sg-prologue-guide .sg-main-continue:visible');if(await talk.count()){try{await talk.click({trial:true,timeout:800});if(portrait)await talk.tap({timeout:1200});else await talk.click({timeout:1200});}catch(e){if(e.name!=='TimeoutError')throw e;}await page.waitForTimeout(180);continue;}}
   if(await page.locator('.res-chapter-cinematic:visible').count()){await page.waitForTimeout(500);continue;}
   await page.waitForTimeout(250);
 }
 const final=await read();assert.equal(final.v.current?.id,'finale:B-03','Boss checkpoint not reached');assert.deepEqual(errors,[]);
}catch(e){await show().catch(()=>{});console.error('NORMAL CONTINUATION FAIL',lang,String(e),JSON.stringify(await read().catch(()=>null)).slice(0,2500),errors);throw e;}finally{await browser.close();}
