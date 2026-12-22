import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const origin=process.env.MOBILE_PLAYTEST_ORIGIN||'http://127.0.0.1:8765';
const gamesAll=[
  {slug:'pawsibly-innocent',title:'Cat stealth'},
  {slug:'elsewhere',title:'Elsewhere'},
  {slug:'tiny-town',title:'Tiny Town'},
  {slug:'flip-dash',title:'Flip Dash'},
  {slug:'parcel-panic',title:'Parcel Panic'},
  {slug:'pocket-aquarium',title:'Pocket Aquarium'}
];
const games=process.env.GAME_TEST_SCOPE?gamesAll.filter(g=>g.slug===process.env.GAME_TEST_SCOPE):gamesAll;
if(!games.length)throw new Error('Unknown GAME_TEST_SCOPE');
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
let failures=[];
try{
  for(const width of [390,320]){
    for(const game of games){
      const context=await browser.newContext({viewport:{width,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
      const page=await context.newPage();
      await page.route('**/api/session',route=>route.fulfill({status:204,body:''}));
      const errs=[];page.on('pageerror',e=>errs.push(e.message));
      try{
        await page.goto(origin+'/'+game.slug+'/',{waitUntil:'domcontentloaded',timeout:30000});
        await page.waitForTimeout(170);
        const metrics=await page.evaluate(()=>{
          const root=document.documentElement;
          return{width:root.clientWidth,scrollWidth:root.scrollWidth,
            h:document.body.scrollHeight,buttons:[...document.querySelectorAll('button')].filter(b=>b.getBoundingClientRect().width>0).length};
        });
        console.log('MOBILE '+game.slug+' '+width+'px: '+JSON.stringify(metrics));
        if(metrics.scrollWidth>metrics.width+3){
          const offenders=await page.evaluate(()=>[...document.body.querySelectorAll('*')].map(e=>({element:e.tagName.toLowerCase()+(e.id?'#'+e.id:e.className&&typeof e.className==='string'?'.'+e.className.replace(/\\s+/g,'.'):''),
            left:Math.round(e.getBoundingClientRect().left),right:Math.round(e.getBoundingClientRect().right),width:Math.round(e.getBoundingClientRect().width)}))
            .filter(e=>e.right>document.documentElement.clientWidth+3||e.left< -3)
            .sort((a,b)=>b.right-a.right).slice(0,12));
          console.log('MOBILE OVERFLOW ELEMENTS '+game.slug+' '+width+': '+JSON.stringify(offenders));
        }
        assert.ok(metrics.scrollWidth<=metrics.width+3,game.slug+' has horizontal overflow at '+width+'px: '+JSON.stringify(metrics));
        assert.ok(metrics.buttons>0,game.slug+' has no usable buttons');
        if(game.slug==='pawsibly-innocent'){
          assert.equal(await page.locator('#gameMenu').isVisible(),false,'Cat game should start with only the playfield');
          await page.locator('#menuButton').tap();
          await page.locator('[data-game-tab="help"]').tap();
        }
        // The legacy dock may still be present but hidden by the shared live settings widget.
        const dock=page.locator('#mw-game-settings:visible, #mw-audio-dock:visible');
        assert.equal(await dock.count(),1,game.slug+' should show one unified audio dock');
        const usesSettings=await dock.getAttribute('id')==='mw-game-settings';
        const audioButtons=dock.locator(usesSettings?'.mw-settings-music,.mw-settings-sfx':'button');
        assert.equal(await dock.count(),1,game.slug+' missing unified audio controls');
        assert.equal(await audioButtons.count(),2,game.slug+' should offer music and sound switches');
        const audioBox=await dock.boundingBox();
        assert.ok(audioBox&&audioBox.x>=-2&&audioBox.x+audioBox.width<=width+2,game.slug+' audio controls overflow the phone');
         if(game.slug==='pawsibly-innocent'){
           assert.equal(await dock.evaluate(el=>el.closest('#menuSettings')!==null),true,'Cat music and sound controls must live inside the game menu');
           const bounds=await audioButtons.evaluateAll(items=>items.map(el=>{const r=el.getBoundingClientRect();return{left:r.left,right:r.right,width:r.width,height:r.height,visible:r.width>0&&r.height>0}}));
           assert.ok(bounds.every(b=>b.visible&&b.left>=-2&&b.right<=width+2&&b.width>=38&&b.height>=40),
             'Both cat audio controls must be visible and tap-sized inside the mobile viewport: '+JSON.stringify(bounds));
         }
        if(game.slug==='pawsibly-innocent'){
          const sound=page.locator('#menuSettings #mw-game-settings .mw-settings-sfx');
          const wasPressed=await sound.getAttribute('aria-pressed');
          await sound.tap();
          assert.notEqual(await sound.getAttribute('aria-pressed'),wasPressed,'Visible mobile sound button should toggle');
          await sound.tap();
          assert.equal(await sound.getAttribute('aria-pressed'),wasPressed,'Mobile sound button should restore');
          const music=page.locator('#menuSettings #mw-game-settings .mw-settings-music');
          const musicPressed=await music.getAttribute('aria-pressed');
          await music.tap();
          assert.notEqual(await music.getAttribute('aria-pressed'),musicPressed,'Visible mobile music button should toggle');
          await music.tap();
          assert.equal(await music.getAttribute('aria-pressed'),musicPressed,'Mobile music button should restore');
          await page.locator('#menuClose').tap();
         }
        if(['flip-dash','parcel-panic'].includes(game.slug)){
          for(const selector of ['.mw-settings-music','.mw-settings-sfx']){
            const button=dock.locator(selector);
            const bounds=await button.boundingBox();
            assert.ok(bounds&&bounds.x>=-2&&bounds.x+bounds.width<=width+2,
              game.slug+' audio button must fit at '+width+'px: '+selector);
            // A first music tap may ask the browser to unlock playback rather than
            // toggle the preference; exercise the deterministic sound-effects toggle.
            if(selector==='.mw-settings-sfx'){
              const initial=await button.getAttribute('aria-pressed');
              await button.tap();
              assert.notEqual(await button.getAttribute('aria-pressed'),initial,game.slug+' sound switch should toggle');
              await button.tap();
              assert.equal(await button.getAttribute('aria-pressed'),initial,game.slug+' sound switch should restore');
            }
          }
        }
        if(width!==390)continue;
        if(game.slug==='flip-dash'||game.slug==='parcel-panic'){
          const play=page.locator('#play-btn');assert.equal(await play.isVisible(),true,'PLAY NOW clipped');
          await play.tap();assert.equal(await page.locator('#overlay').isVisible(),false,'Game did not start');
          if(game.slug==='flip-dash'){
            await page.locator('#game').tap({position:{x:100,y:60}});
            assert.equal(await page.locator('#status').isVisible(),true);
          }else{
            await page.waitForTimeout(650);
            const canvas=page.locator('#game');
            const b=await canvas.boundingBox();
            await page.touchscreen.tap(b.x+b.width*190/960,b.y+b.height*430/540);
            await page.waitForTimeout(80);
            assert.ok(Number(await page.locator('#score').textContent())>0,'Tap lane did not sort parcel');
          }
        }else if(game.slug==='pocket-aquarium'){
          // The in-game EN/中文 pair is hidden; players switch with the shared settings button.
          const langButton=dock.locator('.mw-settings-language');
          const heading=page.locator('.heading h1');
          assert.ok(await langButton.isVisible(),'Aquarium language switch must be visible on the phone');
          const before=await heading.textContent();
          await langButton.tap();
          assert.notEqual(await heading.textContent(),before,'Language switch did not change the aquarium title');
          if(await heading.textContent()!=='口袋水族馆')await langButton.tap();
          assert.equal(await heading.textContent(),'口袋水族馆','Chinese aquarium title missing');
          assert.match(await page.title(),/口袋水族馆/,'Aquarium tab title must be localized');
          await page.locator('#start').tap();
          assert.equal(await page.locator('#overlay').isVisible(),false);
          await page.locator('.food').nth(1).tap();
          const stockBefore=await page.locator('#stock').textContent();
          await page.locator('#sea').tap({position:{x:100,y:130}});
          const stockAfter=await page.locator('#stock').textContent();
          assert.notEqual(stockBefore,stockAfter,'Tap did not feed fish');
        }else if(game.slug==='pawsibly-innocent'){
          const button=page.locator('#tool');
          assert.ok(await button.isVisible(),'Yarn action not visible');
          const positions=await page.evaluate(()=>{const t=document.querySelector('#tool').getBoundingClientRect(),b=document.querySelector('#board').getBoundingClientRect();return{toolTop:t.top,toolBottom:t.bottom,boardTop:b.top,boardBottom:b.bottom,toolH:t.height};});
          assert.ok(positions.toolBottom<=positions.boardTop+2,'Yarn action must be completely ABOVE the map without covering a tile');
          assert.ok(positions.toolH>=44,'Yarn button touch target too small');
          await button.tap();
          assert.equal(await page.evaluate(()=>window.__PAWSIBLY_TEST__?.isAiming()),true,'Tapping the yarn button must enter aiming mode');
          const board=page.locator('#board');
          const b=await board.boundingBox();
          await board.tap({position:{x:b.width*8.5/10,y:b.height*1.5/7}});
          const inFlight=await page.evaluate(()=>{const s=window.__PAWSIBLY_TEST__?.getState();return{yarn:s?.yarn,mode:s?.guardMode,walking:s?.yarnAnimating,noise:s?.noise};});
          assert.equal(inFlight.yarn,0,'Tapping the desired landing tile must throw the starting yarn');
          assert.deepEqual(inFlight.noise,{x:8,y:1},'The yarn must land at the tapped tile');
          assert.equal(inFlight.mode,'investigate','The owner must visibly start investigating the yarn');
          assert.equal(inFlight.walking,true,'A long yarn throw must launch an animated pursuit');
          await page.waitForFunction(()=>!window.__PAWSIBLY_TEST__.isChasing(),null,{timeout:6000});
          const owner=await page.evaluate(()=>{const s=window.__PAWSIBLY_TEST__.getState();return{pos:s.human,mode:s.guardMode,turns:s.distractionTurns};});
          assert.deepEqual(owner.pos,{x:8,y:1},'Owner must reach yarn even on a touch screen');
          assert.equal(owner.mode,'distracted','Yarn must create a real safe opening');
          assert.equal(owner.turns,4,'Four distracted turns should remain');
          assert.equal(await page.locator('[data-move]').count(),0,'On-screen D-pad should be removed');
        }else if(game.slug==='elsewhere'){
          assert.equal(await page.locator('#narrate-voice').count(),0,'Duplicate browser voice selector should not appear');
          assert.ok(await page.locator('#home [data-world]').count()>=8,'Previously released dream lives must be available');
          const music=dock.locator('.mw-settings-music');
          const wasMusic=await music.getAttribute('aria-pressed');
          await music.tap();
          assert.notEqual(await music.getAttribute('aria-pressed'),wasMusic,'Music switch must respond even when autoplay is blocked');
          await music.tap();
          assert.equal(await music.getAttribute('aria-pressed'),wasMusic,'Music switch must restore');
          const sfx=dock.locator('.mw-settings-sfx');
          const wasPressed=await sfx.getAttribute('aria-pressed');
          await sfx.tap();
          assert.notEqual(await sfx.getAttribute('aria-pressed'),wasPressed,'Sound switch must respond to touch');
          await sfx.tap();
          assert.equal(await sfx.getAttribute('aria-pressed'),wasPressed,'Sound switch must restore');
          const start=page.locator('#home [data-world]').first();
          await start.tap();
          assert.equal(await page.locator('#game').isVisible(),true,'Story did not open on tap');
          assert.ok((await page.locator('#game .story-line').textContent()).trim().length>35,'Story narrative must show meaningful text');
          const choice=page.locator('#game [data-choice]').first();
          assert.ok(await choice.isVisible(),'Story choice must be accessible');
          await choice.tap();
          assert.equal(await page.locator('#game .impact').isVisible(),true,'Touch choice must produce a story outcome');
          await page.locator('#game [data-home]').tap();
          assert.equal(await page.locator('#home').isVisible(),true,'Return to story selection must work');
          assert.equal(await dock.isVisible(),true,'Settings must remain visible after return');
        }else if(game.slug==='tiny-town'){
          // Wish Cascade: start from the intro, pick a wish card, then build it on a glowing plot.
          const introStart=page.locator('#introStart');
          assert.ok(await introStart.isVisible(),'Tiny Town start button must be visible on the phone');
          await introStart.tap();
          assert.equal(await page.locator('#intro').isVisible(),false,'Tapping start must close the intro');
          const tiles=page.locator('#board .tile');
          assert.equal(await tiles.count(),25,'Town map must render all 25 plots');
          assert.ok(await tiles.nth(12).isVisible(),'Town map must be visible on the phone');
          const built=page.locator('#board .tile.built');
          assert.equal(await built.count(),0,'A new town must start with no wishes built');
          assert.equal(await page.locator('#board .tile.target').count(),0,'No plot should glow before a wish is chosen');
          const wishes=page.locator('#cards .wish-card');
          assert.equal(await wishes.count(),3,'Day one must offer three wish cards');
          for(let i=0;i<3;i++)assert.ok(await wishes.nth(i).isVisible(),'Wish card '+(i+1)+' must be visible on the phone');
          const wish=wishes.first();
          const wishName=(await wish.locator('.wish-copy b').textContent()).trim();
          assert.ok(wishName.length>0,'Wish card must name its wish');
          await wish.tap();
          assert.equal(await wishes.first().getAttribute('aria-pressed'),'true','Tapping a wish card must select it');
          const targets=page.locator('#board .tile.target');
          assert.ok(await targets.count()>0,'Choosing a wish must light up buildable plots');
          await targets.first().tap();
          assert.equal(await built.count(),1,'Tapping a glowing plot must build the wish on the map');
          assert.equal((await built.first().locator('.tile-name').textContent()).trim(),wishName,'The built plot must show the chosen wish');
        }
        assert.deepEqual(errs,[],'Uncaught JavaScript errors: '+errs.join(' | '));
      }catch(e){
        failures.push(game.slug+' '+width+'px: '+e.message);
        console.error('MOBILE FAIL',failures.at(-1));
      }finally{await context.close();}
    }
  }
}finally{await browser.close();}
if(failures.length){console.error('\nMobile check failures:\n'+failures.join('\n'));process.exitCode=1;}
else console.log((process.env.GAME_TEST_SCOPE||'All six Morrow Wish games')+' passed 390px and 320px phone checks (plus touch gameplay at 390px).');
