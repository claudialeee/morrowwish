// Fresh normal-player campaign by default. Scoped chapter runs explicitly use synthetic, browser-restored fixtures and never count as a fresh playthrough.
// Battle engine fast-forward runs the original update loop, never forces a result.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {campaign} from '../public/cat-bond/js/resonance/campaign.mjs';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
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
const portrait=process.env.STARBELL_WORK_PROFILE==='portrait',lang=process.env.STARBELL_WORK_LANG||(portrait?'zh':'en');
const fixture=process.env.STARBELL_CHAPTER_FIXTURE?JSON.parse(await readFile(process.env.STARBELL_CHAPTER_FIXTURE,'utf8')):null;
 if(fixture)assert.equal(fixture.provenance,'synthetic engine-model browser-restored');
 const scope=fixture?campaign.scenes.find(s=>s.id===fixture.scene)?.chapter:null;
 if(fixture)assert.ok(scope,'Known synthetic chapter');
 const requiredScenes=scope?campaign.scenes.filter(s=>s.chapter===scope):campaign.scenes;
 const browser=await chromium.launch({headless:true});
 const device=tall=>tall?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'no-preference'}:{viewport:{width:1280,height:800},reducedMotion:'no-preference'};
 const context=await browser.newContext({...device(portrait),...(fixture?{storageState:fixture.storageState}:{})});
const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
await context.route('**/*',r=>{const u=new URL(r.request().url());return u.origin===origin||['data:','blob:'].includes(u.protocol)?r.continue():r.abort()});
const press=async l=>portrait?l.tap({timeout:12000}):l.click({timeout:12000});
const url=origin+'/cat-bond/?qa=work-closure&lang='+lang;
const read=()=>page.evaluate(()=>({v:CatBondResonance.view(),s:CatBondResonance.snapshot(),mode:__game.scene,region:WorldMap.currentRegion}));
const captured=new Set();
 const shot=async(name)=>{if(captured.has(name))return;await mkdir('artifacts/fresh-campaign',{recursive:true});await page.screenshot({path:'artifacts/fresh-campaign/'+lang+'-'+name+'.png'});captured.add(name);};
 const show=()=>shot('final');
 // Validate the shared compact card on every ordinary dialogue visited, not just a single chapter.
 const compactDialogues=new Set();
 async function checkCompactDialogue(){
   if(await checkReconciliationPainting(page,portrait)){await shot('reconciliation-'+(await page.evaluate(()=>CatBondResonance.view().cursor>=3?'release':'paw')));return;}
   if(!portrait)return;
   const ordinary='.res-host:visible:not(.res-emotional-art):not(.res-homecoming):not(.rw-lookout-full) .res-dialogue:visible:not(:has(.sky-lookout-view))';
   // Network decoding is asynchronous on the no-store deployed preview.
   // Require a real loaded portrait, not instantaneous readiness at a line change.
   await page.locator(ordinary+'[data-portrait-state="pending"]').first().waitFor({state:'hidden',timeout:12000});
   assert.equal(await page.locator(ordinary+'[data-portrait-state="error"]').count(),0,'Expected speaker portrait failed to load after retry');
   const panel=page.locator(ordinary+':has(.res-portrait:not([hidden]))').first();
   if(!await panel.count()){const library=page.locator('.res-host[data-scene^="library:"]:visible .res-line:visible');assert.equal(await library.count(),0,'Library speaker portrait must be present');return;}
   const data=await panel.evaluate(async el=>{
     const img=el.querySelector('.res-portrait'),body=el.querySelector('.res-body');
     await img.decode();
     const p=el.getBoundingClientRect(),a=img.getBoundingClientRect(),b=body.getBoundingClientRect(),c=getComputedStyle(img);
     return {scene:el.closest('.res-host').dataset.scene||'garden-visit',speaker:el.dataset.speaker||'',width:parseFloat(c.width),height:parseFloat(c.height),display:c.display,loaded:img.naturalWidth>0,inside:a.left>=p.left-1&&a.right<=p.right+1&&a.top>=p.top-1&&a.bottom<=p.bottom+1,sideBySide:a.right<=b.left+1};
   });
   assert.ok(data.loaded&&data.display!=='none'&&Math.abs(data.width-68)<1&&Math.abs(data.height-78)<1&&data.inside&&data.sideBySide,'Compact dialogue regression: '+JSON.stringify(data));
   const key=data.scene+'-'+data.speaker;
   if(!compactDialogues.has(key)){compactDialogues.add(key);console.log('COMPACT DIALOGUE PASS',lang,JSON.stringify(data));}
 }

 // Observe the short restored-arena shot independently of action clicks, which can overlap its entire duration.
 const restoredCapture=!fixture?page.locator('.res-chapter-cinematic[data-finale-stage="restored"]:visible > img').first().waitFor({state:'visible',timeout:16*60*1000}).then(async()=>{await page.waitForFunction(()=>{const r=document.querySelector('.res-chapter-cinematic[data-finale-stage="restored"]');const im=r?.querySelector('img');return im?.complete&&im.naturalWidth>0;},{},{timeout:1200});await shot('restored-bell');return true;}).catch(error=>{console.error('RESTORED ARENA CAPTURE',String(error));return false;}):Promise.resolve(true);
const memoryCapture=!fixture?page.locator('[data-memory-recall="true"] img').waitFor({state:'visible',timeout:16*60*1000}).then(async()=>{await page.waitForFunction(()=>{const f=document.querySelector('[data-memory-recall="true"]');return f?.querySelector('img')?.naturalWidth>0&&Number(getComputedStyle(f).opacity)>.55;},{},{timeout:1400});const im=page.locator('[data-memory-recall="true"] img');assert.match(await im.getAttribute('src'),portrait?/story-lantern-entrustment\.webp$/:/lantern-entrustment\.jpg$/,'Exact authored lantern memory for device');if(portrait)assert.equal(await im.evaluate(x=>x.naturalWidth*16===x.naturalHeight*9),true,'Native portrait memory art is mandatory');await shot('lantern-memory');return true;}).catch(error=>{console.error('LANTERN MEMORY CAPTURE',String(error));return false;}):Promise.resolve(true);
try{
 await page.goto(url);await page.waitForFunction(()=>window.__CAT_BOND_READY__&&window.CatBondResonance);
 if(fixture){await press(page.locator('#intro-continue'));await press(page.locator('#intro-slot-list [data-slot="slot1"]'));await page.waitForFunction(id=>CatBondResonance.view().current?.id===id&&['map','yard'].includes(__game.scene),fixture.restoredScene,{timeout:25000});await page.evaluate(l=>MorrowwishI18n.set(l),lang);assert.equal(await page.evaluate(()=>window.__STARBELL_DEVELOPER__),false);console.log('SYNTHETIC CHAPTER RESTORED',scope,lang,fixture.restoredScene);}else{
 await press(page.locator('#intro-start'));await press(page.locator('#intro-slot-list [data-slot="slot1"]'));
 await page.locator('#cb-player-first-intro').waitFor();
 await press(page.locator('#cb-player-first-intro').getByRole('button',{name:lang==='zh'?'碰一下小铃':'Touch the little bell',exact:true}));await press(page.locator('#cb-player-first-intro').getByRole('button',{name:lang==='zh'?'去找那只猫':'Find the other cat',exact:true}));
 await press(page.locator('[data-npc-talk="muling"]'));const encounter=page.locator('#cb-traveler-encounter');await encounter.waitFor();await checkCompactDialogue();await shot('garden-opening-dialogue');
 for(let i=0;i<6;i++){await checkCompactDialogue();await press(encounter.getByRole('button',{name:i===5?(lang==='zh'?'告别':'Say goodbye'):(lang==='zh'?'继续':'Continue'),exact:true}));}
 await encounter.waitFor({state:'detached'});assert.equal(await page.evaluate(()=>CatBondResonance.view().openingMet),true);
 assert.equal(await page.evaluate(()=>window.__STARBELL_DEVELOPER__),false);
 assert.equal(await page.evaluate(()=>State.S.cats.length),1);
 await press(page.locator('.sg-prologue-guide .sg-quest-toggle'));
  // The next-action bar now travels directly; no second confirmation click.
 await page.waitForFunction(()=>CatBondResonance.view().current?.id==='harbor:H-01');}
 if(process.env.SOURCE_SHA)assert.equal(await page.locator('body').getAttribute('data-source-sha'),process.env.SOURCE_SHA,'Test the exact deployed source SHA');
 const row=page.locator('.rw-puzzle-controls:visible'),surface=page.locator('.rw-surface');
 const button=(zh,en,within=page)=>within.getByRole('button',{name:lang==='zh'?zh:en,exact:true});
 const puzzleClick=(zh,en)=>press(button(zh,en,row));
 const tapScene=async(x,y,delay=0)=>{const b=await surface.boundingBox();if(portrait)await page.touchscreen.tap(b.x+x*b.width,b.y+y*b.height);else await page.mouse.click(b.x+x*b.width,b.y+y*b.height);if(delay)await page.waitForTimeout(delay);};
 async function solve(op){
  const started=Date.now();console.log('FRESH PUZZLE',lang,op);await shot(op.replace(':','-')+'-entry');
  if(fixture&&!['explore:routing-record','puzzle:moonleaf-crossing','puzzle:shadow-bridge','puzzle:joint-flight','puzzle:library-echo','puzzle:star-steps'].includes(op)){const assist=row.locator('[data-story-assist]');if(op==='puzzle:shadow-bridge'){const b=await surface.boundingBox();for(let i=0;i<2;i++){if(portrait)await page.touchscreen.tap(b.x+b.width*.9,b.y+b.height*.45);else await page.mouse.click(b.x+b.width*.9,b.y+b.height*.45);}}if(op==='puzzle:joint-flight'){await press(assist);return;}for(let i=0;i<8;i++){await page.waitForFunction(()=>{const rows=[...document.querySelectorAll('.rw-puzzle-controls')].filter(el=>el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden');return !rows.length||rows.some(el=>{const b=el.querySelector('[data-story-assist]');return b&&b.getClientRects().length&&!b.disabled;});},{},{timeout:12000});if(!await row.isVisible())break;await press(assist);await page.waitForTimeout(120);}await row.waitFor({state:'hidden',timeout:10000});console.log('ASSISTED PUZZLE PASS',lang,op,Date.now()-started);return;}
   if(op==='puzzle:moonleaf-crossing'){const wait=async(node,branch,rescued)=>page.waitForFunction(({node,branch,rescued})=>{const raw=document.querySelector('.rw-surface')?.dataset.spatialState;if(!raw)return false;const s=JSON.parse(raw);return s.node===node&&!s.walking&&(branch===null||s.branch===branch)&&(rescued===null||s.rescued===rescued);},{node,branch,rescued},{timeout:12000});await tapScene(.36,portrait?.43:.52);await wait(1,0,false);await tapScene(.36,.25);await wait(1,1,false);await tapScene(portrait?.79:.62,portrait?.58:.72);await wait(3,1,false);await shot('forest-companion-rescue');await tapScene(portrait?.88:.70,portrait?.59:.76);await wait(3,1,true);await shot('forest-companion-rescued');await tapScene(portrait?.87:.84,portrait?.46:.52);}
   else if(op==='puzzle:shadow-bridge'){for(const [x,y] of [[.19,.48],[.51,.37],[.82,.60],[.5,.79]]){const b=await surface.boundingBox();if(portrait)await page.touchscreen.tap(b.x+x*b.width,b.y+y*b.height);else await page.mouse.click(b.x+x*b.width,b.y+y*b.height);}}
  else if(op==='puzzle:joint-flight'){const b=await surface.boundingBox(),x=b.x+b.width*.35,y=b.y+b.height*.28;if(portrait)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);}
  else if(op==='puzzle:library-echo'){await tapScene(.82,.89);await page.waitForFunction(()=>document.querySelector('[data-mirror-response]')?.dataset.position==='1');await page.waitForTimeout(1250);const left=await page.locator('[data-mirror-response]').evaluate(e=>e.dataset.leftFacing===e.dataset.position);await tapScene(left?.30:.70,.45);}
  else if(op==='explore:routing-record'){await tapScene(.5,.50);await tapScene(.77,.50);await tapScene(.23,.50);await tapScene(.5,.845);}
  else if(op==='puzzle:star-steps'){for(const [x,y] of [[.27,.32],[.49,.27],[.87,.50]])await tapScene(x,y,1000);}
  else throw Error('Unexpected active puzzle '+op);
 }
 const puzzles=new Set();
 const won=[],films=[],completed=new Set();let last='';
 const deadline=Date.now()+16*60*1000;
 for(let step=0;step<3000&&Date.now()<deadline;step++){
   const {v,s,mode,region}=await read();const id=v.current?.id||'ended';
   if(mode==='map'){
    const violations=await page.evaluate(()=>{const world=document.querySelector('.rw-world:not([hidden])'),surface=world?.querySelector('.rw-surface');if(!world||!surface)return [];const marks=JSON.parse(surface.dataset.affordances||'[]');return [...(world.querySelector('.rw-cargo')?['cargo menu']:[]),...marks.filter(m=>m.k==='crate'||/领取物资|交付物资|Collect cargo|Deliver cargo/.test(m.t||'')).map(m=>m.t||m.k)];});
    assert.deepEqual(violations,[],id+' obsolete cargo affordance');
   }
   if(id!==last){console.log('NORMAL CONTINUATION',lang,id,mode,region);last=id;}
   if(fixture&&scope!=='epilogue'&&requiredScenes.every(x=>s.completed.includes(x.id)))break;
   if(v.ending){assert.equal(s.completed.length,campaign.scenes.length);assert.equal(s.melodies.length,6);assert.equal(s.support.length,6);assert.ok(s.evidence['finale:B-03'].includes('battle:central-echo'));assert.ok(s.evidence['epilogue:E-03'].includes('npc:second-garden-key'));await page.locator('.res-ending-title').waitFor({timeout:12000});
    await page.waitForFunction(()=>State.S.starbellEndingFilm?.phase==='film'&&document.querySelector('.res-ending-film img')?.naturalWidth>0);
    await show();
    const savedShot=await page.evaluate(()=>State.S.starbellEndingFilm.shot);
    await page.reload();await page.locator('#intro-continue').waitFor();await press(page.locator('#intro-continue'));await press(page.locator('#intro-slot-list [data-slot="slot1"]'));
    await page.waitForFunction(n=>State.S.starbellEndingFilm?.shot>=n&&!!document.querySelector('.res-ending-title'),savedShot);
    await page.waitForFunction(()=>State.S.starbellEndingFilm?.phase==='title',{},{timeout:20000});await shot('ending-card');
    const home=page.locator('.res-ending-title').getByRole('button',{name:lang==='zh'?'回到阳光花园':'Return to Sunlit Garden',exact:true});await press(home);
    await page.waitForFunction(()=>State.S.starbellEndingFilm?.phase==='acknowledged'&&!document.querySelector('.res-ending-title'));
    assert.equal(await page.evaluate(()=>CatBondResonance.view().ending),true);
    await page.waitForFunction(()=>__game.scene==='yard'&&!__game.worldDialogueOpen());
    // Inspect actual canvas drawing after the real ending, not a synthetic pregame fixture.
    const homeProof=await page.evaluate(async()=>{
      const g=__game,ctx=g.ctx,original=ctx.drawImage,drawn=new Set(),placement=g.yard.placement;
      ctx.drawImage=function(im,...args){const src=String(im?.src||'').split('?')[0];const prefix='/garden/projects/';if(src.includes(prefix)&&src.endsWith('.svg'))drawn.add(src.split(prefix).pop().slice(0,-4));return original.call(this,im,...args);};
      try{await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        const progress=GardenProjects.progress();
        const unexpected=progress.filter(p=>p.level<=0&&drawn.has(p.id)).map(p=>p.id);
        const w=g.W,h=g.H,portrait=h>w*1.12,f=World.gardenArtworkRect(w,h);
        const blocked=progress.flatMap((p,i)=>{const x=f.x+f.width*(portrait?[.18,.5,.82][i%3]:.085+i*.166),y=f.y+f.height*(portrait?(i<3?.57:.82):.79);return p.level<=0&&GardenProjects.placementBlocked(x,y)?[p.id]:[];});
        return {progress,drawn:[...drawn],unexpected,blocked,placement:!!placement};
      }finally{ctx.drawImage=original;}
    });
    assert.deepEqual(homeProof.unexpected,[],'Unbuilt restoration ghosts after ending');
    assert.deepEqual(homeProof.blocked,[],'Unbuilt restoration sites block placement after ending');
    assert.equal(homeProof.placement,false,'No placement preview on ending return');
    await shot('postgame-garden');console.log('POSTGAME GARDEN NO GHOSTS PASS',lang,JSON.stringify(homeProof));
    // A real unlocked old-house interaction must never render NPC bubbles above its art.
    const door=page.locator('[data-garden-explore="door"]:visible');await door.waitFor({timeout:12000});
    await press(door);const postcard=page.locator('.sg-postcard-view:visible');await postcard.waitFor({timeout:15000});
    await postcard.locator('img').evaluate(im=>im.decode());
    assert.equal(await page.locator('.sg-npc-talk-marker:visible').count(),0,'No NPC bubbles may overlap the postcard');
    assert.equal(await page.locator('.sg-discovery:visible').count(),0,'No discovery buttons may overlap the postcard');
    assert.ok(await postcard.locator('img').evaluate(im=>{const b=im.getBoundingClientRect(),top=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return im.naturalWidth>0&&im.naturalHeight>0&&top===im;}),'Actual postcard art must be unobstructed');
    await shot('postgame-postcard');await press(postcard.locator('button'));await postcard.waitFor({state:'hidden'});
    await page.locator('.sg-npc-talk-marker:visible').first().waitFor({timeout:12000});console.log('POSTGAME POSTCARD UNOBSTRUCTED PASS',lang);
    break;}

   const ack=page.locator('[data-canon-acknowledgement]:visible button');if(await ack.count()&&await ack.isVisible()){if(!films.includes(id))films.push(id);if(id==='finale:B-04'||id==='starfall:F-02'||id==='starfall:F-05'){const painting=page.locator('.res-chapter-cinematic:visible > img').first();if(await painting.count())await painting.evaluate(img=>img.decode());await shot(id.replace(':','-')+'-film-'+v.cursor);}await press(ack);await page.waitForTimeout(60);continue;}
   const key=page.locator('.res-key-panel:visible button');if(await key.count()&&await key.isVisible()){if(await key.getAttribute('data-key-handover')!==null){await page.locator('.res-homecoming-art img').evaluate(im=>im.decode());assert.equal(await page.locator('.res-homecoming-copy .res-portrait').count(),0);await shot('garden-key');}else{await shot('accountability');}await press(key);await page.waitForTimeout(100);continue;}
   const finalResult=page.locator('#cb-finale-result:visible');if(await finalResult.count()){assert.equal(await finalResult.getAttribute('data-finale-outcome'),'saved');await press(finalResult.locator('[data-finale-return]'));continue;}
   const reward=page.locator('#library-battle-ok:visible');if(await reward.count()){await press(reward);continue;}
   const lookout=page.locator('.sky-lookout-view[data-pose="arrival"]:visible');if(await lookout.count()){await press(button('坐到暮铃身边吃罐罐','Sit with Luna and share fish'));await page.waitForFunction(()=>document.querySelector('.sky-lookout-view')?.dataset.paintingReady==='true',{},{timeout:15000});const painting=page.locator('.sky-lookout-painting');assert.match(await painting.getAttribute('src'),portrait?/story-cloud-tea-seated\.webp$/:/cloud-lookout\.jpg$/,'Exact authored seated painting for device');if(portrait)assert.equal(await painting.evaluate(im=>im.naturalWidth*16===im.naturalHeight*9),true,'Native portrait art is mandatory');const teaProof=await page.locator('.res-host.rw-lookout-full').evaluate(root=>{const im=root.querySelector('.sky-lookout-painting'),stage=root.querySelector('.sky-lookout-view'),panel=root.querySelector('.res-dialogue'),next=root.querySelector('.res-visible-next'),r=stage.getBoundingClientRect(),p=panel.getBoundingClientRect(),b=next.getBoundingClientRect();return {fit:getComputedStyle(im).objectFit,full:r.width>=root.clientWidth-3&&r.height>=root.clientHeight-3,stageHeight:r.height,buttonHeight:b.height,buttonHit:document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)===next,enabled:!next.disabled,portraitHidden:root.querySelector('.res-portrait').hidden};});assert.ok(teaProof.fit==='cover'&&teaProof.full&&teaProof.stageHeight>100&&teaProof.buttonHeight>=43&&teaProof.buttonHit&&teaProof.enabled&&teaProof.portraitHidden,'Unobstructed tea and visible continue: '+JSON.stringify(teaProof));await shot('sky-tea');const oldCursor=v.cursor;await press(page.locator('.res-host.rw-lookout-full .res-visible-next:visible'));await page.waitForFunction(n=>CatBondResonance.view().cursor>n,oldCursor);console.log('TEA PAINTING AND REAL CONTINUE PASS',lang,JSON.stringify(teaProof));continue;}
   const choices=page.locator('.res-host:visible .res-choices button:visible');if(await choices.count()){await press(choices.first());continue;}
   const line=page.locator('.res-host:visible .res-line:visible');if(await line.count()&&v.lineReady&&v.cursor<v.current.lines.length){await checkCompactDialogue();if(v.cursor===0||v.cursor===v.current.lines.length-1){if(id==='library:M-03'&&v.cursor<6){await page.waitForFunction(()=>document.querySelector('.library-reveal-stage')?.dataset.ready==='true',{},{timeout:15000});}await shot(id.replace(':','-')+'-line-'+v.cursor);}await press(line);await page.waitForTimeout(50);continue;}
   if(await page.locator('.rw-dedicated-rail:visible').count()||await row.count()&&await row.isVisible()){const op=(await read()).v.objective.find(x=>x.startsWith('puzzle:')||x==='explore:routing-record');if(op&&!puzzles.has(id+':'+op)){await solve(op);await page.waitForFunction(({id,op})=>CatBondResonance.snapshot().evidence[id]?.includes(op),{id,op},{timeout:60000});puzzles.add(id+':'+op);}await page.waitForTimeout(250);continue;}
   const prep=page.locator('#bp-go:visible');if(await prep.count()){const best=page.locator('#bp-best-team:visible');if(await best.count())await press(best);const duo=page.locator('#bp-chosen-duo:visible');if(await duo.count())await press(duo);const mode=page.locator('[data-battle-auto="true"]:visible');await press(mode);await press(prep);continue;}
   if(mode==='battle'){
    // A visible duo button is not a modal; do not stall the real simulation.
    const help=page.locator('#battle-help-start:visible');if(await help.count()){await press(help);continue;}
    const tutorial=page.locator('#battle-tutorial-skip:visible');if(await tutorial.count()){await press(tutorial);continue;}
    const result=await page.evaluate(()=>{const g=__game,b=g.battle;if(!b)return null;for(let i=0;i<16000&&!b.done;i++)b.update(1/60);const f=b.resonanceFinale;const r={done:b.done,result:b.result,t:b.t,auto:b.autoMode,difficulty:State.difficulty(),team:b.team.map(x=>({hp:x.hp,maxhp:x.maxhp,alive:x.alive})),finale:f?{phase:f.id,elapsed:f.elapsed,probeChanged:f.probeChanged,extractionStopped:f.extractionStopped,coreStart:f.coreStart,nodes:f.nodes.map(n=>({region:n.region,done:n.done,openUntil:n.openUntil,hits:n.hits,progress:n.progress,cleared:n.reply?.cleared})),active:b.me()?{x:b.me().x,y:b.me().y}:null,enemies:b.enemies.map(e=>({actor:e.finaleActor,alive:e.alive,hp:e.hp,maxhp:e.maxhp,x:e.x,y:e.y}))}:null};if(b.done&&g.battle===b)g.endBattle();return r;});
    assert.ok(result?.done&&result.result==='win',id+' real battle: '+JSON.stringify(result));if(id==='finale:B-01'){const enemies=result.finale.enemies;assert.equal(enemies.length,1);assert.equal(enemies[0].actor,'ritual-shield');assert.equal(enemies[0].hp,0,'Only the ritual shield is destroyed');assert.equal(result.finale.nodes.length,0);}if(id==='finale:B-03'){const hp=result.team.reduce((n,x)=>n+(x.alive?Math.max(0,x.hp):0),0)/result.team.reduce((n,x)=>n+x.maxhp,0);assert.equal(result.difficulty,'casual');assert.ok(result.auto,'Final boss must use auto battle');console.log('CASUAL FINALE BALANCE',JSON.stringify({seconds:result.finale.elapsed,hpFraction:hp,team:result.team}));if(!scope){assert.ok(result.finale.elapsed>=35,'Fresh campaign finale ended too quickly: '+result.finale.elapsed);assert.ok(hp>0&&hp<=.55,'Fresh campaign casual auto finale must win under meaningful pressure, remaining party HP: '+hp);}}won.push(id);console.log('REAL BATTLE WIN',lang,id,JSON.stringify(result));continue;
   }
   const arrival=page.locator('[data-skip-walk]:visible');if(await arrival.count()){await press(arrival);continue;}
   if(id==='harbor:H-02'){await page.waitForFunction(()=>CatBondResonance.view().current?.id==='harbor:H-03',{},{timeout:5000});console.log('QILAN SINGLE CONVERSATION PASS',lang);continue;}
   const next=page.locator('[data-next-scene="'+id+'"]:visible');if(await next.count()){try{if(!await next.isEnabled({timeout:1000})){await page.waitForTimeout(180);continue;}if(portrait)await next.tap({timeout:2500});else await next.click({timeout:2500});}catch(e){if(e.name!=="TimeoutError")throw e;/* The map may have been replaced by a cinematic, result, or walking state between frames. Re-read the real UI; the ending assertions remain mandatory. */}await page.waitForTimeout(180);continue;}
   if(mode==='yard'&&id.startsWith('epilogue:')){const talk=page.locator('.sg-prologue-guide .sg-main-continue:visible');if(await talk.count()){try{await talk.click({trial:true,timeout:800});if(portrait)await talk.tap({timeout:1200});else await talk.click({timeout:1200});}catch(e){if(e.name!=='TimeoutError')throw e;}await page.waitForTimeout(180);continue;}}
   if(await page.locator('.res-chapter-cinematic:visible').count()){await page.waitForTimeout(500);continue;}
   await page.waitForTimeout(250);
 }
 const final=await read();assert.ok(requiredScenes.every(s=>final.s.completed.includes(s.id)),'Continuation failed: '+JSON.stringify({scope,id:final.v.current?.id,objective:final.v.objective,mode:final.mode,region:final.region,won,films}));
 const battleScenes=requiredScenes.filter(s=>s.requires.some(o=>o.startsWith('battle:'))).map(s=>s.id);
 for(const id of battleScenes)assert.ok(won.includes(id),'Actual victory missing: '+id);
 for(const s of requiredScenes)for(const op of s.requires.filter(x=>x.startsWith('cinematic:')))assert.ok(final.s.evidence[s.id]?.includes(op),'Actual cinematic completion evidence required: '+s.id);
 if(!fixture||scope==='epilogue'){assert.equal(final.v.ending,true);assert.equal(await page.evaluate(()=>State.listSaveSlots().find(s=>s.id==='slot1').regionLabelEn),'Sunlit Garden');}
 if(!fixture){await Promise.race([Promise.all([restoredCapture,memoryCapture]),page.waitForTimeout(1500)]);for(const name of ['sky-tea','forest-companion-rescue','forest-companion-rescued','garden-key','accountability','ending-card','restored-bell','lantern-memory'])assert.ok(captured.has(name),'Missing actual visual checkpoint: '+name);}
 if(fixture){
  // Replay the save earned by this actual chapter, in the other language and orientation.
  const storageState=await context.storageState(),otherLang=lang==='zh'?'en':'zh',other=await browser.newContext({...device(!portrait),storageState});
  try{await other.route('**/*',r=>{const u=new URL(r.request().url());return u.origin===origin||['data:','blob:'].includes(u.protocol)?r.continue():r.abort()});const p=await other.newPage(),replayErrors=[];p.on('pageerror',e=>replayErrors.push(e.message));await p.goto(origin+'/cat-bond/?qa=chapter-reload&lang='+otherLang);await p.waitForFunction(()=>window.__CAT_BOND_READY__&&window.CatBondResonance);await p.locator('#intro-continue').click();await p.locator('#intro-slot-list [data-slot="slot1"]').click();await p.waitForFunction(completed=>window.__CAT_BOND_STARTED__&&completed.every(id=>CatBondResonance.view().completed.includes(id)),final.s.completed,{timeout:25000});await p.evaluate(l=>MorrowwishI18n.set(l),otherLang);const restored=await p.evaluate(()=>({completed:CatBondResonance.view().completed,melodies:CatBondResonance.view().melodies,evidence:CatBondResonance.snapshot().evidence}));for(const scene of requiredScenes){assert.ok(restored.completed.includes(scene.id));assert.deepEqual(restored.evidence[scene.id]||[],final.s.evidence[scene.id]||[]);}assert.deepEqual(restored.melodies,final.v.melodies);assert.deepEqual(replayErrors,[]);await mkdir('artifacts/fresh-campaign',{recursive:true});await p.screenshot({path:'artifacts/fresh-campaign/'+lang+'-chapter-reload-'+otherLang+'.png'});}finally{await other.close();}
  await writeFile('artifacts/fresh-campaign/chapter-evidence.json',JSON.stringify({provenance:'synthetic start; actual chapter inputs and earned cross-locale reload',scope,lang,won,films,completed:requiredScenes.map(s=>s.id),storageState},null,2));
 }
 assert.deepEqual(errors,[]);console.log(fixture?'SCOPED ACTUAL CHAPTER AND RELOAD PASS':'FRESH NORMAL CAMPAIGN TO ENDING PASS',lang,JSON.stringify({scope,won,films}));

}catch(e){await show().catch(()=>{});console.error('NORMAL CONTINUATION FAIL',lang,String(e),JSON.stringify(await read().catch(()=>null)).slice(0,2500),errors);throw e;}finally{await browser.close();}
