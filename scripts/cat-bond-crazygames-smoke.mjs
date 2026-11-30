import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const origin=process.env.MOBILE_PLAYTEST_ORIGIN||'http://127.0.0.1:8765';
try{
  for(const [platform,width,height] of [['crazygames',907,510],['crazygames',821,462],['crazygames',800,450],['crazygames',1366,768],['gamepix',1366,768],['itch',960,540],['itch',1280,720],['itch',360,640],['crazygames',620,349]]){
    const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:width===907?2:1});
    const page=await context.newPage();
    const exceptions=[],metrics=[];
    const hosted=platform==='gamepix';
    page.on('request',r=>{if(r.url().includes('/api/session'))metrics.push(r.url())});
    page.on('pageerror',err=>exceptions.push(err.message));
    await page.route('**/api/session',route=>route.fulfill({status:204,body:''}));
    try{
      await page.goto(origin+'/cat-bond/?platform='+platform+'&lang=en'+(hosted?'&delivery=hosted':''),{waitUntil:'load',timeout:40000});
      await page.locator('#intro-start').waitFor({state:'visible',timeout:15000});
      assert.equal(await page.locator('#cg-yard-dock').isVisible(),false,
        'The portal Start Adventure screen must not show yard-only buttons');
      await page.evaluate(()=>document.fonts.ready);
      await page.waitForTimeout(1200);
      const cover=await page.evaluate(()=>{const root=document.querySelector('#intro'),r=root.getBoundingClientRect();const nodes=[...root.querySelectorAll(':scope > :not(#intro-stars), .intro-features span')].filter(e=>!e.hidden&&getComputedStyle(e).display!=='none');return {height:root.clientHeight,scrollHeight:root.scrollHeight,features:root.querySelectorAll('.intro-features span').length,clipped:nodes.filter(e=>{const b=e.getBoundingClientRect();return b.left<r.left-2||b.right>r.right+2||b.top<r.top-2||b.bottom>r.bottom+2}).map(e=>e.id||e.className||e.textContent)}});
      assert.equal(cover.features,4);
      assert.deepEqual(cover.clipped,[],'Intro content clipped: '+JSON.stringify(cover));
      assert.ok(cover.scrollHeight<=cover.height+3,'Intro requires scrolling: '+JSON.stringify(cover));
      console.log('PORTAL COVER PASS',platform,width,height,JSON.stringify(cover));
      if(width===620||width===360)continue;
      await page.locator('#intro-start').click();
      await page.waitForFunction(()=>window.__CAT_BOND_STARTED__===true,{timeout:12000});
      await page.waitForSelector('#panel.open .dex-cell',{timeout:12000});
      if(hosted){
        await page.waitForFunction(()=>window.__CAT_BOND_GPX_LOADED__&&window.__CAT_BOND_GPX_STARTED__,null,{timeout:45000});
        assert.equal(await page.locator('.mw-settings-share').count(),0);
        assert.equal(await page.evaluate(()=>CatBondPlatform.firstPartyAnalytics),false);
        assert.equal(await page.locator('a[href]:visible').count(),0);
        assert.equal(metrics.length,0);
        await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
        const paused=await page.evaluate(()=>__game.t);await page.waitForTimeout(300);
        assert.ok(Math.abs(await page.evaluate(()=>__game.t)-paused)<.001,'GamePix hosted pause must freeze simulation');
        await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await page.waitForTimeout(400);
        assert.ok(await page.evaluate(()=>__game.t)>paused,'GamePix hosted resume must restore simulation');
        console.log('GAMEPIX HOSTED SDK / PRIVACY / PAUSE PASS');
      }
      if(width===907){
        await page.waitForFunction(()=>window.CatBondArtworkStatus?.breedsLoaded===true,
          null,{timeout:18000});
        const artAudit=await page.evaluate(()=>{
          const portraits=GameData.SPECIES.map(sp=>{
            const canvas=document.createElement('canvas');
            canvas.width=170;canvas.height=125;
            CatArt.renderCatThumb(canvas,sp);
            return canvas.toDataURL('image/png');
          });
          return {total:portraits.length,expected:GameData.SPECIES.length,
            unique:new Set(portraits).size};
        });
        assert.ok(artAudit.expected>=32,'Original watercolor breeds must remain available');
        assert.equal(artAudit.total,artAudit.expected,'All catalog breeds must have artwork');
        assert.equal(artAudit.unique,artAudit.expected,
          'Different breeds must not share identical final portrait artwork: '+JSON.stringify(artAudit));
        console.log('CAT BOND ALL-BREED ART PASS',JSON.stringify(artAudit));
      }
      await page.waitForTimeout(80); // MutationObserver's ZH→EN DOM pass
      const starterCopy=await page.locator('#panel.open').innerText();
      assert.doesNotMatch(starterCopy,/[\u4e00-\u9fff]/,
        'CrazyGames English starter dialog has untranslated Chinese: '+starterCopy);

      const layout=await page.evaluate(()=>{
        const stage=document.getElementById('stage').getBoundingClientRect();
        const panel=document.querySelector('#panel.open .card').getBoundingClientRect();
        const quest=document.getElementById('first-quest');
        return {host:window.CatBondPlatform?.host,actualCrazyGames:window.CatBondPlatform?.crazygames,cg:document.documentElement.classList.contains('cb-cg'),hiddenIntro:
          getComputedStyle(document.getElementById('intro')).display==='none',
          home:!!document.getElementById('cb-home'),fullscreen:!!document.getElementById('mw-fullscreen-toggle'),
          stage:{width:stage.width,height:stage.height,left:stage.left,top:stage.top},
          panel:{left:panel.left,top:panel.top,right:panel.right,bottom:panel.bottom},
          screen:{width:innerWidth,height:innerHeight},questText:quest?.textContent||''};
      });
      assert.equal(layout.cg,true,'Portal mode class must be present');
      assert.equal(layout.host,platform,'Portal host identity must remain independent');
      assert.equal(layout.actualCrazyGames,platform==='crazygames','GamePix must not masquerade as CrazyGames');
      assert.equal(layout.hiddenIntro,true,'Intro must dismiss after Start Adventure, before starter selection');
      assert.equal(layout.home,false,'No external home link inside CrazyGames');
      assert.equal(layout.fullscreen,false,'Host controls fullscreen; no internal button');
      assert.ok(layout.stage.width>=width-3&&layout.stage.height>=height-3,'Canvas stage must fill portal iframe: '+JSON.stringify(layout));
      assert.ok(layout.panel.left>=0&&layout.panel.right<=width+1&&layout.panel.top>=0&&layout.panel.bottom<=height+1,
        'Starter selection overflows iframe: '+JSON.stringify(layout));
      await page.locator('#panel.open .dex-cell').first().click();
      await page.waitForFunction(()=>document.querySelector('#panel').classList.contains('open')===false);
      const state=await page.evaluate(()=>({
        cats:State.S.cats.length,hide:!!window.__game.yard.hide,
        tutorial:window.__game.yard.hide?.tutorial,
        rarity:window.__game.yard.hide?.species.rarity,
        species:window.__game.yard.hide?.species.id,
        owned:State.S.cats[0]?.species,
        quest:document.getElementById('first-quest')?.textContent
      }));
      assert.equal(state.cats,1);
      assert.equal(state.hide,true,'Fresh player should immediately see a discoverable cat');
      const motionAudit=await page.evaluate(()=>{
        const cat=window.CatMotion,draw=cat?.draw;
        if(!draw)return {loaded:false,yard:0,frameDelta:0};
        let yard=0;
        cat.draw=(...args)=>{yard++;return draw(...args);};
        try{window.__game.draw();}finally{cat.draw=draw;}
        const cv=document.createElement('canvas');cv.width=160;cv.height=120;
        const c=cv.getContext('2d');
        const sp=GameData.SPECIES[0];
        draw(c,80,94,{species:sp,face:1,t:0,pose:'run',motion:1,stride:0});
        const first=c.getImageData(0,0,160,120).data.slice();
        c.clearRect(0,0,160,120);
        draw(c,80,94,{species:sp,face:1,t:.3,pose:'run',motion:1,stride:3});
        const second=c.getImageData(0,0,160,120).data;
        let delta=0;
        for(let i=0;i<first.length;i+=16)delta+=Math.abs(first[i]-second[i]);
        return {loaded:true,yard,frameDelta:delta};
      });
      assert.ok(motionAudit.loaded&&motionAudit.yard>0&&motionAudit.frameDelta>100,
        'Yard must draw a cat with real pose changes: '+JSON.stringify(motionAudit));
      if(width===907){
        await page.waitForFunction(()=>window.CatBondArtworkStatus?.breedsLoaded,{timeout:12000});
        const paintedGait=await page.evaluate(()=>{
          const cv=document.createElement('canvas');cv.width=170;cv.height=160;
          const ctx=cv.getContext('2d'),sp=GameData.SPECIES[0];
          const original=()=>new Uint8ClampedArray(ctx.getImageData(0,0,170,160).data);
          const draw=(api,pose,stride,scale=1,y=111)=>{
            ctx.clearRect(0,0,170,160);
            api(ctx,85,y,{species:sp,face:1,t:.8,pose,motion:1,stride,scale});
            return original();
          };
          const stillFromMotion=draw(CatMotion.draw,'idle',0);
          const ratio=CatMotion.scaleRatio;
          // At rest the animated actor must match the ORIGINAL painted
          // illustration exactly, simply scaled down and ground-anchored.
          const stillFromOriginal=draw(CatArt.drawCat,'idle',0,
            ratio,111+33*(1-ratio));
          const giantPortrait=draw(CatArt.drawCat,'idle',0);
          let unchanged=0,smallAlpha=0,largeAlpha=0;
          for(let i=3;i<stillFromMotion.length;i+=4){
            unchanged+=Math.abs(stillFromMotion[i]-stillFromOriginal[i]);
            smallAlpha+=stillFromMotion[i];largeAlpha+=giantPortrait[i];
          }
          const first=draw(CatMotion.draw,'run',0);
          const second=draw(CatMotion.draw,'run',Math.PI);
          let pawDelta=0;
          for(let i=3;i<first.length;i+=4)
            pawDelta+=Math.abs(first[i]-second[i]);
          return {unchanged,pawDelta,sizeRatio:smallAlpha/Math.max(1,largeAlpha),
            rigged:window.CatBondArtworkStatus.gaitLayersBuilt,
            atlas:window.CatBondArtworkStatus.breedsLoaded,
            style:window.CatMotion.artStyle};
        });
        assert.equal(paintedGait.unchanged,0,
          'The small moving cat must be the SAME original painted kitten, not a redesigned cartoon');
        assert.ok(paintedGait.sizeRatio<.68,
          'Moving illustrated kittens must be visibly smaller than old oversized game sprites: '
          +JSON.stringify(paintedGait));
        assert.ok(paintedGait.atlas&&paintedGait.rigged>0,
          'Complete, continuous gait frames must be rendered from the original watercolor atlas');
        assert.ok(paintedGait.pawDelta>150,
          'Complete painted gait frames must visibly change the legs with no severed-layer seams: '
          +JSON.stringify(paintedGait));
        console.log('CAT BOND ORIGINAL PAINTED GAIT PASS',JSON.stringify(paintedGait));
      }
      assert.equal(state.tutorial,true,'First wild must have a highlighted target');
      assert.equal(state.rarity,'N','First wild should be a learnable common');
      assert.notEqual(state.species,state.owned,'First catch must reveal a new breed');
      // Drive the actual canvas input path. Calling game.yardTap() here would
      // miss an overlay, pointer-event regression or a blocked click target.
      const firstBushPoint=await page.evaluate(()=>{
        const cv=document.querySelector('#scene');
        const r=cv.getBoundingClientRect(),spot=window.__game.yard.hide.spot;
        const x=r.left+spot.x,y=r.top+spot.y;
        return {x,y,hit:document.elementFromPoint(x,y)?.id||''};
      });
      assert.equal(firstBushPoint.hit,'scene','First wild bush is obscured by UI: '+JSON.stringify(firstBushPoint));
      await page.mouse.click(firstBushPoint.x,firstBushPoint.y);
      await page.waitForSelector('#cp-go',{timeout:8000});
      await page.waitForTimeout(80);
      const battlePrepCopy=await page.locator('#panel.open').innerText();
      assert.doesNotMatch(battlePrepCopy,/[\u4e00-\u9fff]/,
        'CrazyGames English battle prep has untranslated Chinese: '+battlePrepCopy);

      if(width===907){
        const art=await page.locator('#cp-wild').evaluate(canvas=>{
          const rect=canvas.getBoundingClientRect();
          return {px:canvas.width,css:rect.width};
        });
        assert.ok(art.css>80&&art.px/art.css>=1.8,
          'Cat portraits must render sharply on retina devices: '+JSON.stringify(art));
      }
      // New players see auto recommended, but this scenario explicitly
      // selects manual to verify the in-battle Auto toggle and dodge UI.
      const manual=page.locator('#panel .capture-mode-option[data-battle-auto="false"]');
      await manual.click();
      assert.equal(await manual.getAttribute('aria-checked'),'true',
        'Player must be able to select manual before battle');
      await page.locator('#cp-go').click();
      await page.waitForFunction(()=>window.__game.scene==='battle',{timeout:8000});
      if(await page.locator('#battle-help').isVisible()){
        const skip=page.locator('#battle-tutorial-skip');
        if(await skip.isVisible())await skip.click();else await page.locator('#battle-help-start').click();
        assert.equal(await page.locator('#battle-help').isVisible(),false,'Player can dismiss onboarding before operating battle controls');
      }
      const movingBattle=await page.evaluate(()=>{
        const renderer=window.CatMotion,old=renderer.draw;let draws=0;
        renderer.draw=(...args)=>{draws++;return old(...args);};
        try{window.__game.draw();}finally{renderer.draw=old;}
        return draws;
      });
      assert.ok(movingBattle>=2,
        'Both allied and wild battle cats must render as whole moving animals');
      const auto=page.locator('#btn-auto');
      assert.equal(await auto.getAttribute('aria-pressed'),'false','Start in explicit manual mode');
      assert.ok((await page.locator('#mv-dodge').innerText()).match(/Dodge|闪避/),
        'Dodge button must explain its function instead of only showing Space');
      await auto.click();
      assert.equal(await auto.getAttribute('aria-pressed'),'true','Click must turn automatic battle ON');
      assert.match(await auto.innerText(),/Auto|自动/,'Button must name the CURRENT auto mode');
      await auto.click();
      assert.equal(await auto.getAttribute('aria-pressed'),'false','Click must turn automatic battle OFF');
      assert.match(await auto.innerText(),/Manual|手动/,
        'Button must name manual mode after switching back');
      assert.equal(await page.evaluate(()=>window.__game.battle.autoUsed),true,
        'Turning off auto must not erase automatic assistance from the rank evaluation');
      if(width===907){
        // Simulate earned win through the real battle completion logic.
        await page.evaluate(()=>{
          const b=window.__game.battle;
          // Simulate a genuinely high-performing result to exercise the
          // entire S-rank achievement path, not only generic battle victory.
          for(const e of b.enemies){e.hp=0;e.alive=false;}
          b.team.forEach(cat=>{cat.hp=cat.maxhp;});
          b.t=10;b.comboBest=19; // exceptional auto S, not a trivial automatic S
          b.finish(true);window.__game.endBattle();
        });
        await page.waitForSelector('#cr-next',{timeout:8000});
        // First capture is a focused sequel hook, not five competing CTAs.
        await page.waitForSelector('#cr-journey',{timeout:5000});
        assert.equal(await page.locator('#cr-duo,#cr-newskill,#cr-medal').count(),0,
          'First win should offer one clear duo follow-up, not competing buttons');
        assert.match(await page.locator('#cr-next').innerText(),/duo/i,
          'First win must offer the next two-cat battle immediately');
        assert.equal(await page.locator('.first-capture-rewards').count(),1,
          'Secondary grade/recovery details stay accessible behind a disclosure');
        assert.equal(await page.locator('.first-capture-rewards').evaluate(el=>el.open),false,
          'New players should not have to scroll past detailed battle statistics');
        await page.locator('.first-capture-rewards summary').click();
        const unlockedDuo=await page.evaluate(()=>{
          const cats=State.S.cats;
          const duo=window.CatRelations?.active(cats);
          return {ready:!!duo,name:duo?.name||'',points:duo?.value||0};
        });
        assert.equal(unlockedDuo.ready,true,'First captured cat forms a usable duo');
        assert.ok(unlockedDuo.name.length>=4,'New duo must have a named elemental move');
        assert.ok(unlockedDuo.points>=20,'The first duo starts with enough trust to fight');
        const firstMove=await page.evaluate(()=>{
          const starter=State.S.cats[0];
          return {skill:starter.loadout?.[2],awakened:starter.skillAwakened};
        });
        assert.equal(firstMove.awakened,true,'First captured companion awakens a new ability');
        assert.ok(firstMove.skill,'The new ability is automatically equipped');
        assert.equal(await page.locator('.skill-reveal-card').count(),1,
          'New players must visibly celebrate an unlocked skill');
        const rank=await page.locator('.battle-grade b').innerText();
        assert.equal(rank,'S','An exceptional auto battle can still earn S and a permanent species medal');
        await page.waitForSelector('.golden-paw-unlock',{timeout:5000});
        assert.equal(await page.locator('.golden-paw-unlock').count(),1,
          'First S must visibly unlock the Golden Paw without another primary button');
        const medalState=await page.evaluate(()=>({
          count:window.__game.masteryStatus().medals,
          lure:State.S.luckLure,
          newCatBond:State.S.cats.at(-1).affinity
        }));
        assert.equal(medalState.count,1);
        assert.equal(medalState.lure,1);
        assert.ok(medalState.newCatBond>=15);
        const bonusText=await page.locator('.battle-grade').innerText();
        assert.match(bonusText,/Bonus|奖励/,'Players should see a reward tied to battle performance');
        await page.waitForTimeout(80);
        const catchCopy=await page.locator('#panel.open').innerText();
        assert.doesNotMatch(catchCopy,/[\u4e00-\u9fff]/,
          'CrazyGames English catch result has untranslated Chinese: '+catchCopy);

        assert.equal(await page.evaluate(()=>State.S.cats.length),2);
        assert.deepEqual(await page.evaluate(()=>State.S.battlePrefs.teamUids.slice(0,2)),
          await page.evaluate(()=>State.S.cats.map(c=>c.uid).slice(0,2)),
          'The next hunt must actually field the unlocked two-cat duo');
        await page.locator('#cr-next').click();
        assert.equal(await page.evaluate(()=>!!window.__game.yard.hide),true,'Second collection starts with one click');
        await page.waitForFunction(()=>document.getElementById('first-quest')?.textContent?.includes('duo'),null,{timeout:5000});
        assert.match(await page.locator('#first-quest').innerText(),/duo/i,
          'After the first win the live guide should point to the duo hunt, not petting');
        // A real second hunt must introduce the signature duo attack, not
        // quietly leave the player in another solo fight after the unlock.
        const nextBushPoint=await page.evaluate(()=>{
          const cv=document.querySelector('#scene');
          const r=cv.getBoundingClientRect(),spot=window.__game.yard.hide.spot;
          const x=r.left+spot.x,y=r.top+spot.y;
          return {x,y,hit:document.elementFromPoint(x,y)?.id||''};
        });
        assert.equal(nextBushPoint.hit,'scene','Duo hunt bush is obscured: '+JSON.stringify(nextBushPoint));
        await page.mouse.click(nextBushPoint.x,nextBushPoint.y);
        await page.waitForSelector('#cp-go',{timeout:8000});
        await page.locator('#cp-go').click();
        await page.waitForFunction(()=>window.__game.scene==='battle',{timeout:8000});
        const duoPreview=await page.evaluate(()=>{
          const b=window.__game.battle;
          return {team:b.team.map(f=>f.cat.uid),duo:!!b.duo,
            charge:b.duoCharge,ready:b.duoReady()};
        });
        assert.equal(duoPreview.team.length,2,'Follow-up fight must field two cats');
        assert.equal(duoPreview.duo,true,'First duo must be active in combat');
        assert.equal(duoPreview.charge,100,'First duo demonstration starts ready');
        assert.equal(duoPreview.ready,true,'Duo is immediately castable');
        assert.equal(await page.evaluate(()=>window.__game.battle.castDuo()),true,
          'First duo cinematic must actually execute');
        await page.evaluate(()=>{
          const game=window.__game,b=game.battle;
          b.finish(false);game.endBattle();UI.closeAll();
        });
        assert.equal(await page.evaluate(()=>State.S.firstDuoShowcasePending),false,
          'Using the first duo move consumes its one-time invitation');
        // The old top omnibus collection-goal banner was deliberately
        // removed in favor of real bottom / right shortcuts. Verify the new
        // navigation and open the same adventure guide from its own action.
        assert.equal(await page.locator('#collection-goal').isVisible(),false,
          'The removed top combined banner must stay hidden');
        // Current navigation consolidated the retired floating shortcuts into
        // the bottom Cats and Workshop tabs. Verify real discoverability and
        // the duo sub-tab instead of expecting deleted yard action buttons.
        const catsNav=page.locator('#tabbar [data-tab="cats"]');
        const workNav=page.locator('#tabbar [data-tab="work"]');
        assert.equal(await catsNav.isVisible(),true,
          'Cats / skills must be directly available in the bottom nav');
        assert.equal(await workNav.isVisible(),true,
          'Workshop must be directly available in the bottom nav');
        await catsNav.click();
        await page.waitForSelector('.cat-hub-tabs [data-cat-view="duo"]');
        assert.equal(await page.locator('.cat-hub-tabs [data-cat-view="duo"]').isVisible(),true,
          'Duo management must be visible from the Cats tab');
        // Cats is a modal panel over the bottom nav. Dismiss through the real UI
        // before tapping Yard; never force-click through the panel backdrop.
        await page.evaluate(()=>UI.closeAll());
        assert.equal(await page.locator('#tabbar [data-tab="yard"]').count(),0,
          'A no-op Yard tab should not be displayed in the Yard');
        await page.evaluate(()=>UI.openJourney());
        await page.waitForSelector('#journey-collect');
        assert.equal(await page.locator('.journey-path').count(),5,
          'Collection, skills, workshop, bonding and exploration should all be discoverable');
        assert.equal(await page.locator('#journey-workshop').count(),1,
          'Workshop must be reachable directly from the adventure guide');
        await page.locator('#journey-duo').click();
        await page.waitForSelector('#duo-play');
        await page.locator('#duo-choose').click();
        assert.match(await page.locator('.duo-active-status').innerText(),/Current|当前/,
          'Choosing a duo must immediately confirm who is joining the next battle');
        assert.deepEqual(await page.evaluate(()=>CatRelations.chosen().map(c=>c.uid)),
          await page.evaluate(()=>State.S.cats.slice(0,2).map(c=>c.uid)),
          'The chosen duo must persist in the save');
        assert.ok((await page.locator('.duo-relation').innerText()).length>10,
          'Duo relationship management must display a real trust meter');
        await page.locator('#duo-return').click();
        await page.waitForSelector('#journey-collect');
        assert.equal(await page.locator('#journey-skills').count(),1,
          'The newly learned skill must have a visible progression route');
        await page.locator('#journey-skills').click();
        await page.waitForSelector('#panel .skill-roadmap');
        // A fifth .sk-slot is a BUILD PRESET selector, not a battle action.
        // Count only the real Basic/Q/E/ULT slots while also ensuring players
        // can switch the new six-role auto-build in this screen.
        assert.equal(await page.locator('#panel .sk-slot:not(.build-row)').count(),4,
          'The skill route must open the four playable Basic/Q/E/ULT slots');
        assert.equal(await page.locator('#panel .sk-slot.build-row .build-chip').count(),6,
          'Skill route must expose all six build presets separately');
        await page.evaluate(()=>UI.openJourney());
        await page.locator('#journey-mastery').click();
        await page.waitForSelector('.golden-paw-stamp');
        assert.ok((await page.locator('.golden-paw-stamp').count())>=1,
          'S medals must be permanently represented on the cat codex');
        assert.doesNotMatch(await page.locator('#panel.open').innerText(),/解锁隐藏传说种/,
          'No fake legendary unlock claim');
        // A real user must be able to challenge a specific breed from the
        // codex without winning another duplicate and farming resources.
        await page.locator('#panel .dex-cell.golden-paw').first().click();
        await page.waitForSelector('#dx-rematch');
        const beforeRematch=await page.evaluate(()=>({
          cats:State.S.cats.length,captures:State.S.catchCount,
          coins:State.S.coins,dex:JSON.stringify(State.S.dex)
        }));
        await page.locator('#dx-rematch').click();
        await page.waitForSelector('#bp-go');
        // Rematches must also offer a clear preflight control choice.
        await page.locator('#bp-go').click();
        await page.waitForFunction(()=>window.__game.scene==='battle');
        const moves=await page.evaluate(()=>{
          const b=window.__game.battle,active=b.me();
          return {q:document.querySelector('#mv-q .mv-name')?.textContent,
            e:document.querySelector('#mv-e .mv-name')?.textContent,
            actualQ:active.qSkill?.name,actualE:active.eSkill?.name,
            hotkey:document.querySelector('#mv-e .mv-k')?.textContent,
            display:getComputedStyle(document.querySelector('#mv-e .mv-name')).display,
            present:!!document.querySelector('#mv-e .mv-name')};
        });
        assert.ok(moves.present&&moves.display!=='none'&&moves.e.length>1,
          'The newly equipped skill must have a visible name on the E button');
        assert.equal(moves.hotkey,'E','E hotkey must not be replaced by a skill name');
        assert.ok(moves.q?.length>1,'Q skill must be readable rather than a generic icon');
        const duoDamage=await page.evaluate(()=>{
          const b=window.__game.battle;
          if(!b?.duo)return null;
          b.duoCharge=100;
          const target=b.enemies[0],before=target.hp;
          const cast=b.castDuo();
          const queued=!!b.duoCinematic?.payload,immediate=before-target.hp;
          // Duo damage is intentionally deferred to the cinematic strike beat.
          if(cast&&queued)b.update(Math.max(.81,b.duoCinematic.strikeAt+.03));
          return {cast,queued,immediate,damage:before-target.hp,uses:b.duoUses};
        });
        assert.ok(duoDamage?.cast&&duoDamage.queued&&duoDamage.immediate===0
          &&duoDamage.damage>0&&duoDamage.uses===1,
          'Duo must deal damage at the illustrated hit beat, not before it');
        assert.ok(await page.evaluate(()=>window.__game.battle.duoCinematic?.t>0),
          'Duo attack must trigger an animated two-cat cinematic');
        await page.evaluate(()=>{
          const g=window.__game,b=g.battle;
          if(!b.masteryChallenge)throw Error('Codex rematch entered normal capture');
          b.team.forEach(f=>{f.hp=f.maxhp;});
          b.t=10;b.comboBest=8;
          b.finish(true);g.endBattle();
        });
        await page.waitForSelector('#mc-retry');
        const afterRematch=await page.evaluate(()=>({
          cats:State.S.cats.length,captures:State.S.catchCount,
          coins:State.S.coins,dex:JSON.stringify(State.S.dex)
        }));
        assert.deepEqual(afterRematch,beforeRematch,
          'Rank rematches cannot clone kittens, alter capture count or farm coins');
        await page.evaluate(()=>UI.openJourney());
        await page.locator('#journey-explore').click();
        assert.equal(await page.evaluate(()=>window.__game.scene),'map',
          'Explore CTA should actually open the explorable world');
        await page.waitForSelector('#panel .map-destination.available');
        // Render each full region with its unique geometry. All five must
        // produce distinguishable screenshots (not colorized copies).
        const visualRegions=await page.evaluate(()=>{
          const art=window.CatBondPaintedRegions;
          if(!art)return {loaded:false};
          const hashes=[];
          const detail=[];
          for(const id of art.ids){
            const painting=art.build(id,1800,1300);
            if(!painting)return {loaded:false,id};
            const ctx=painting.getContext('2d');
            const bytes=ctx.getImageData(100,90,1500,1100).data;
            let hash=2166136261,active=0;
            for(let i=0;i<bytes.length;i+=211){
              hash=Math.imul(hash^bytes[i],16777619)>>>0;
              if(bytes[i]!==bytes[i+1])active++;
            }
            hashes.push(hash);
            detail.push({id,hash,active});
          }
          return {loaded:true,unique:new Set(hashes).size,detail};
        });
        assert.equal(visualRegions.loaded,true,'Five painterly region backgrounds must render in the browser');
        assert.equal(visualRegions.unique,5,
          'Five regions must have five genuinely different illustrated paintings: '+JSON.stringify(visualRegions));
        console.log('CAT BOND FIVE UNIQUE PAINTED REGIONS PASS',JSON.stringify(visualRegions.detail));
        assert.equal(await page.locator('#panel .map-destination').count(),5,
          'All five real explorable regions must appear in one in-game directory');
        assert.equal(await page.locator('#panel .map-destination.locked').count(),4,
          'Future regions must expose their actual unlocking requirements');
        await page.locator('#panel .map-destination.available').first().click();
        const movingMap=await page.evaluate(()=>{
          const renderer=window.CatMotion,old=renderer.draw;let draws=0;
          renderer.draw=(...args)=>{draws++;return old(...args);};
          try{window.__game.draw();}finally{renderer.draw=old;}
          return draws;
        });
        assert.ok(movingMap>=2,
          'Exploration must display physical animated roaming wild cats plus the player');
        assert.equal(await page.evaluate(()=>WorldMap.mode),'region',
          'Clicking a region must open a playable walking world');
        // A roaming wild cat can legitimately offer a prebattle dialog before
        // the camera test. Dismiss the real modal first: pointer input must not
        // pass through gameplay dialogs. Do not misdiagnose this as broken panning.
        const blockedByEncounter=await page.evaluate(()=>{
          const overlay=document.querySelector('#panel.open .prebattle-dialog');
          if(!overlay)return false;
          UI.closeAll();
          return true;
        });
        if(blockedByEncounter){
          await page.waitForFunction(()=>!document.querySelector('#panel.open .prebattle-dialog'));
          assert.equal(await page.evaluate(()=>window.__game.scene),'map',
            'Dismissing a wild encounter must resume exploration');
        }
        const canvasBox=await page.locator('#scene').boundingBox();
        assert.ok(canvasBox,'World must have a playable canvas');
        const x=canvasBox.x+canvasBox.width*.68,y=canvasBox.y+canvasBox.height*.48;
        await page.mouse.move(x,y);await page.mouse.down();
        await page.mouse.move(x-210,y-12,{steps:8});await page.mouse.up();
        const view=await page.evaluate(({x,y})=>({
          ...WorldMap.view,
          hitElement:document.elementFromPoint(x,y)?.id||document.elementFromPoint(x,y)?.tagName,
          hitStack:document.elementsFromPoint(x,y).slice(0,8).map(el=>({
            tag:el.tagName,id:el.id,cls:typeof el.className==='string'?el.className:'',
            parent:el.parentElement?.id||el.parentElement?.className||'',
            pointer:getComputedStyle(el).pointerEvents
          })),
          canvasRect:document.getElementById('scene')?.getBoundingClientRect().toJSON(),
          gameScene:window.__game.scene,
          dragging:window.__game._mapMouseDrag
        }),{x,y});
        console.log('MAP PAN INPUT DIAGNOSTIC',JSON.stringify(view));
        assert.ok(view.panMode&&view.camX>30,
          'Desktop mouse drag must pan the camera rather than only move the cat: '+JSON.stringify(view));
        await page.mouse.click(canvasBox.x+canvasBox.width*.48,canvasBox.y+canvasBox.height*.45);
        const walk=await page.evaluate(()=>WorldMap.view);
        assert.equal(walk.panMode,false,'Click-to-walk must resume camera follow');
        assert.equal(walk.target,true,'Click-to-walk should set a physical destination');
        await page.evaluate(()=>{window.__game.scene='yard';window.__game.showYardChrome();UI.closeAll();});
        // Production-like mature save: dozens of owned cats, many duplicates.
        // The garden should remain inviting and every individual accessible.
        const mature=await page.evaluate(()=>{
          const base=GameData.SPECIES.slice(0,12);
          for(const sp of base)for(let i=0;i<3;i++)State.S.cats.push(State.makeCat(sp.id));
          const game=window.__game;game.scene='yard';game.showYardChrome();game.rebuildYard();
          return {owned:State.S.cats.length,visible:game.yard.entities.length,
            uniqueGarden:new Set(game.yard.entities.map(e=>e.cat.species)).size,
            uniqueOwned:new Set(State.S.cats.map(e=>e.species)).size,
            pages:game.yard.pageCount};
        });
        assert.ok(mature.owned>=35,'Mature save must include many kittens');
        assert.ok(mature.visible<=6,'Only a handful of cats may roam the garden');
        assert.equal(mature.visible,mature.uniqueGarden,'No duplicate breeds visible together');
        assert.ok(mature.pages>=2,'More breeds must rotate using a visible control');
        await page.locator('#yard-cat-switch').click();
        const gardenAfterRotate=await page.evaluate(()=>window.__game.yard.page);
        assert.equal(gardenAfterRotate,1,'Visitors switch on demand');
        await page.evaluate(()=>UI.openRoster());
        assert.equal(await page.locator('.breed-group').count(),mature.uniqueOwned,
          'Roster must group all duplicate individuals by breed');
        await page.locator('.breed-group').first().click();
        assert.ok((await page.locator('.breed-member').count())>=2,
          'Grouped breed still provides access to individual saved cats');
        await page.locator('.breed-member').first().click();
        await page.waitForSelector('#cat-detail');
        console.log('CAT BOND MATURE ROSTER PASS',JSON.stringify(mature));
      }
      assert.deepEqual(exceptions,[],'Portal runtime errors: '+exceptions.join(' | '));
      console.log(platform.toUpperCase()+' CAT BOND PASS',width+'x'+height,JSON.stringify({stage:layout.stage,starter:state.species}));
    }finally{await context.close();}
  }
}finally{await browser.close();}
