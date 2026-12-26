// Real play of the VIP and public versions of the isolated games (and VIP Starbell when named): each run plays until the
// game itself saves progress, reloads, and checks the game restored it. VIP runs also prove isolation: every storage call
// reaching Web Storage is mwvip: (or a shared language key; VIP Starbell: its VIP-named keys, plus reads of the four studio
// sound keys, see VIP_OWN), pre-seeded public saves stay untouched, nothing loads from outside /vip/content/<slug>/, and
// nothing is posted to /api/. A run with no rows (every pick skipped) fails.
// Env: PLAY_ORIGIN (default http://127.0.0.1:8791), MW_VIP_DEV_CODE or VIP_LOCAL_CODE (VIP login: the code the local harness was started with; never printed),
// PLAY_MODES=vip,public  PLAY_GAMES=<slugs> (default: the isolated games; starbell runs only when named)  PLAY_VIEWS=desktop,390,320  PLAY_LANGS=en,zh  PLAY_OUT=test-results/vip-play
import fs from "node:fs";
import path from "node:path";
import {chromium} from "playwright";

const origin=(process.env.PLAY_ORIGIN||"http://127.0.0.1:8791").replace(/\/$/,"");
const list=(v,d)=>(v||d).split(",").filter(Boolean);
const modes=list(process.env.PLAY_MODES,"vip,public"),langs=list(process.env.PLAY_LANGS,"en,zh");
const {VIP_ISOLATED_GAMES}=await import("./stage-vip-games.mjs");
const games=list(process.env.PLAY_GAMES,VIP_ISOLATED_GAMES.join(","));
const VIEWS={desktop:{width:1280,height:860},"390":{width:390,height:844,isMobile:true,hasTouch:true},"320":{width:320,height:640,isMobile:true,hasTouch:true}};
const views=list(process.env.PLAY_VIEWS,"desktop,390,320");
const out=process.env.PLAY_OUT||"test-results/vip-play";fs.mkdirSync(out,{recursive:true});
const SHARED=new Set(["morrowwish.language","mw:lang"]),SENTINEL="PUBLIC-SENTINEL";
const SAVE_KEYS={"cat-bond":"catbond_save_v1","pawsibly-innocent":"pawsibly-innocent-save-v1","elsewhere":"elsewhere_life_gallery_v5",
  "flip-dash":"arcade-high-flip-dash","parcel-panic":"arcade-high-parcel-panic","pocket-aquarium":"mw:pocket-aquarium:best-v2","tiny-town":"morrowwish-audio-enabled"};
// VIP Starbell keeps its own VIP-named keys (the Worker rewrites starbell_web_catbond_ to starbell_vip_catbond_), not mwvip:
// ones, and its copy of the studio sound code reads the site-wide sound keys (STUDIO): those are reported apart and allowed
// only as localStorage reads (any other call on one is unprefixed); they are public sentinels too. Public Starbell saves are sentinels.
// VIP_ONLY games have no public run here.
const VIP_OWN={starbell:/^(starbell_vip_|starbell-vip-|sb-vip-)/},VIP_ONLY=new Set(["starbell"]);
const STUDIO=new Set(["morrowwish-audio-enabled","morrowwish-music-enabled","morrowwish-universal-fx","morrowwish-universal-music"]);
const vipOwned=(slug,k)=>VIP_OWN[slug]?VIP_OWN[slug].test(k):k.startsWith("mwvip:");
const PUBLIC_SENTINELS=[...new Set([...Object.values(SAVE_KEYS),...STUDIO,"starbell_web_catbond_save_v1","starbell_web_catbond_save_slots_v1","starbell_web_catbond_active_slot_v1","elsewhere.music.enabled","elsewhere.effects.enabled","mw:mini-achievements-v1:flip-dash","mw:mini-achievements-v1:pocket-aquarium","mw:pocket-aquarium:journey-v1","morrowwish-audio-enabled","morrowwish-music-enabled","morrowwish-universal-music","morrowwish-cat-music-enabled","arcade-visitor-v2","arcade-metrics-flip-dash","lab-muted"])];
const SESSION_SENTINELS=["mw:play-feedback-session:flip-dash","morrowwish-session-campaign","elsewhere_session_v1"];

const tap=async(page,loc,touch)=>{await loc.waitFor({state:"visible",timeout:20000});await (touch?loc.tap():loc.click());};
// Game-specific play: drive real UI input until the game writes its own save, and a reload check that the
// game read it back. Read-only page state is used only to locate targets and verify outcomes.
// VIP Pawsibly is the real-time "Act innocent" game (act.js). A fresh save opens room 1 on the guided first minute (walk, freeze,
// steal), where only the glowing target reacts and the clock is frozen, so the run first plays it as a new player does: tap (touch)
// or click (desktop) the glowing tile, and tap the real Freeze button when the guide waits for it. Then real keyboard play: steer
// tile by tile to every fish, then every item (not in a fish-only room, where walking never knocks one), then the cat flap; let go
// of every key while seen (or a sighting is pending) until the owner believes the cat. A caught or timed-out run is retried with
// the real Retry button (up to 6 runs) until the cat escapes, which saves best stars and unlocks room 2; a run still going after
// 110 s fails with its state, never by clicking a Retry button that is not on screen. The reload check opens the real Menu and
// reads the room list the game built from its save.
async function pawsiblyTutorial(page,touch,T,tut,last){
  if(tut.wait){const fb=page.locator("#freezeBtn");if(await fb.isEnabled())await (touch?fb.tap({timeout:2000}):fb.click({timeout:2000})).catch(()=>{});return last} // the guide may auto-freeze first
  if(tut.step==="freeze"&&tut.turned)return last; // the owner looks, then turns away on its own
  const walk=await page.evaluate(t=>eval(t).walk(),T),d=walk?.dest;
  if(d&&Math.floor(d.x)===tut.target.x&&Math.floor(d.y)===tut.target.y)return last; // already walking there
  if(Date.now()-last<2500)return last;
  const pt=await page.evaluate(([x,y])=>{const r=document.getElementById("board").getBoundingClientRect(),tall=document.documentElement.classList.contains("pi-tall");
    return tall?{x:r.left+y/7*r.width,y:r.top+x/10*r.height}:{x:r.left+x/10*r.width,y:r.top+y/7*r.height}},[tut.target.x+.5,tut.target.y+.5]); // portrait boards are drawn transposed
  if(touch)await page.touchscreen.tap(pt.x,pt.y);else await page.mouse.click(pt.x,pt.y);
  return Date.now();
}
async function playPawsiblyAct(page,touch){
  const T="window.__PAWSIBLY_TEST__";
  const bfs=(grid,from,goal)=>{const W=grid[0].length,H=grid.length,k=(x,y)=>y*W+x,prev=new Map([[k(from.x,from.y),-1]]),q=[from];let end=null;
    while(q.length){const p=q.shift();if(goal(p)){end=p;break}for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const n={x:p.x+dx,y:p.y+dy};
      if(n.x<0||n.y<0||n.x>=W||n.y>=H||grid[n.y][n.x]==="#"||grid[n.y][n.x]==="S"||prev.has(k(n.x,n.y)))continue;prev.set(k(n.x,n.y),k(p.x,p.y));q.push(n)}}
    if(!end)return null;const path=[];let c=k(end.x,end.y);while(c!==-1){path.unshift({x:c%W,y:Math.floor(c/W)});c=prev.get(c)}return path};
  let held=null;const hold=async key=>{if(held===key)return;if(held)await page.keyboard.up(held);held=key;if(key)await page.keyboard.down(key)};
  for(let run=0;run<6;run++){
    const t0=Date.now();let s=null,tapped=0;
    while(Date.now()-t0<110000){
      s=await page.evaluate(t=>{const g=eval(t).getState(),C=eval(t).cfg,sw=g.fish.every(f=>f.taken)&&g.items.every(i=>i.state==="broken");
        return {done:g.done,result:g.result&&{kind:g.result.kind,stars:g.result.stars},seen:g.seen,pending:g.pending,watch:g.owner.watch,time:g.time,got:g.got,cat:{x:g.cat.x,y:g.cat.y},door:g.door,grid:g.grid.map(r=>r.join("")),
          short:Math.max(0,Math.ceil(C.stars[0]/C.flap)-g.score-(sw?C.timeBonus*Math.max(0,Math.floor(C.time-g.time)):0)),tut:eval(t).tutorial(),
          fish:g.fish.filter(f=>!f.taken).map(f=>({x:f.x,y:f.y})),items:C.fishOnly?[]:g.items.filter(i=>i.state==="shelf").map(i=>({x:i.x,y:i.y,shelf:i.shelf}))}},T);
      if(s.done){await hold(null);if(s.result.kind==="escape")return actProgress(page,s.result);break}
      if(s.tut&&!s.tut.done){await hold(null);tapped=await pawsiblyTutorial(page,touch,T,s.tut,tapped);await page.waitForTimeout(150);continue}
      if(s.seen||s.pending!==null||s.watch){await hold(null);await page.waitForTimeout(60);continue}
      const ct={x:Math.floor(s.cat.x),y:Math.floor(s.cat.y)};
      let goals=s.fish.length?s.fish.map(f=>({x:f.x,y:f.y,shelf:false})):s.items;
      if((s.got>=3&&!s.short&&(!s.fish.length&&!s.items.length||s.time>70))||(!s.fish.length&&!s.items.length))goals=[{x:s.door.x+.5,y:s.door.y+.5,shelf:false}];
      let best=null;for(const g of goals){const tx=Math.floor(g.x),ty=Math.floor(g.y);
        const p=bfs(s.grid,ct,q=>g.shelf?Math.abs(q.x-tx)+Math.abs(q.y-ty)===1:q.x===tx&&q.y===ty);if(p&&(!best||p.length<best.p.length))best={g,p}}
      if(!best){await hold(null);await page.waitForTimeout(60);continue}
      const w=best.p.length>1?{x:best.p[1].x+.5,y:best.p[1].y+.5}:{x:best.g.x,y:best.g.y},dx=w.x-s.cat.x,dy=w.y-s.cat.y;
      await hold(Math.abs(dx)>Math.abs(dy)?(dx>0?"ArrowRight":"ArrowLeft"):(dy>0?"ArrowDown":"ArrowUp"));await page.waitForTimeout(40);
    }
    await hold(null);
    if(!s?.done)throw new Error("pawsibly act: run "+(run+1)+" not over after 110 s ("+JSON.stringify({tut:s?.tut&&{step:s.tut.step,wait:s.tut.wait,turned:s.tut.turned},time:s?.time,got:s?.got,short:s?.short,cat:s?.cat})+")");
    await tap(page,page.locator("#retryResult"),touch);await page.waitForTimeout(400);
  }
  throw new Error("pawsibly act: no escape in 6 runs");
}
async function actProgress(page,result){
  const progress={escaped:true,stars:result.stars};
  return {progress,async restored(p,raw){
    await p.waitForFunction(()=>!!window.__PAWSIBLY_TEST__,null,{timeout:30000});
    const act=JSON.parse(raw||"{}").act||{};const bests=Object.values(act.best||{}),stars=bests.length===1?Number(bests[0].stars)||0:-1; // one room played: one best entry
    await p.locator("#menuButton").click();await p.locator("#roomList button").first().waitFor({state:"visible",timeout:10000});
    const rooms=await p.locator("#roomList button").evaluateAll(b=>b.map(x=>({text:x.textContent,disabled:x.disabled})));
    progress.reload={unlocked:act.unlocked,stars,rooms:rooms.slice(0,3)};
    // The save says room 2 is unlocked with the stars earned in room 1; the rebuilt room list must show both.
    return act.unlocked>=1&&stars===result.stars&&stars>=1&&rooms[0].text.includes("★".repeat(stars)+"☆".repeat(3-stars))&&rooms[1].disabled===false&&(rooms.length<3||rooms[2].disabled===true);
  }};
}
const PLAY={
  async "cat-bond"(page,touch,mode){
    // VIP Cat Bond (live since day12, and day14) opens straight in the yard after Start, with no first-cat pick, and its
    // first fight is manual and attack-only (it cannot be lost), with no Auto option offered. So the VIP run taps the glowing
    // bush, then the prep go button, then holds the real attack input and taps the mood-matching befriend card (see below). The public game keeps the
    // first-cat pick + Auto battle path unchanged.
    const vip=mode==="vip";
    await page.waitForFunction(()=>!!window.__game&&!!window.State,null,{timeout:30000});
    await tap(page,page.locator("#intro-start"),touch);
    if(vip){
      await page.waitForFunction(()=>!!document.querySelector("#panel.open .dex-cell")||!!window.__game.yard?.hide,null,{timeout:20000});
      if(await page.locator("#panel.open .dex-cell:first-of-type").isVisible())await tap(page,page.locator("#panel.open .dex-cell:first-of-type"),touch);
    }else await tap(page,page.locator("#panel.open .dex-cell:first-of-type"),touch);
    await page.waitForFunction(()=>!!__game.yard.hide,null,{timeout:20000});
    const pt=await page.evaluate(()=>{const r=document.querySelector("#scene").getBoundingClientRect(),g=__game,p=g.yard.hide.spot;return {x:r.left+p.x*r.width/g.W,y:r.top+p.y*r.height/g.H};});
    if(touch)await page.touchscreen.tap(pt.x,pt.y);else await page.mouse.click(pt.x,pt.y);
    if(!vip)await tap(page,page.locator('#panel [data-battle-auto="true"]'),touch);
    await tap(page,page.locator("#cp-go"),touch);
    await page.waitForFunction(()=>__game.scene==="battle",null,{timeout:20000});
    if(await page.locator("#battle-help").isVisible()){
      if(await page.locator("#battle-tutorial-skip").isVisible())await tap(page,page.locator("#battle-tutorial-skip"),touch);
      else await tap(page,page.locator("#battle-help-start"),touch);
    }
    if(vip){
      // VIP fight 1 is manual and hides 毛球出击 (#mv-basic); it teaches "hold the right side (touch) / hold left-click or J
      // (desktop) to attack". The run holds that input for real (CDP touch hold on the right half of #scene, or J), taps
      // #mv-basic only where it is visible (later fights), and when the spirit is empty taps the befriend card (#cb-befriend)
      // that matches the live mood (Playful -> Play, Shy -> Soothe, Hungry -> Treat). It FAILS if the card never shows, if
      // the card opens only through the 85 s time cap, if the mood is unknown or its card is missing, or if the pick is wrong.
      const end=Date.now()+200000,atk=page.locator("#mv-basic:visible").first(),APPROACH={playful:"play",shy:"soothe",hungry:"treat"};
      const cdp=touch?await page.context().newCDPSession(page):null;let holding=false,card=null;
      const hold=async on=>{
        if(on===holding)return;holding=on;
        if(!touch){if(on)await page.keyboard.down("j");else await page.keyboard.up("j");return;}
        if(on){const r=await page.evaluate(()=>{const b=document.querySelector("#scene").getBoundingClientRect();return {x:b.left+b.width*0.82,y:b.top+b.height*0.3};});
          await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:r.x,y:r.y,id:7}]});}
        else await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
      };
      while(Date.now()<end&&await page.evaluate(()=>__game.scene==="battle"||!!__game.battle)){
        const st=await page.evaluate(()=>{const b=__game.battle,el=document.querySelector("#cb-befriend");
          return {open:!!el&&el.getBoundingClientRect().height>0&&getComputedStyle(el).visibility!=="hidden",t:b?.t||0,mood:b?.vipMood?.mood||"",res:b?.befriendResult||null};});
        if(st.open&&!st.res){
          await hold(false);
          if(!card){card={t:st.t,mood:st.mood};if(st.t>=85)throw new Error(`vip befriend card opened only by the 85 s time cap (t=${st.t.toFixed(1)})`);}
          const want=APPROACH[st.mood];if(!want)throw new Error(`vip befriend: unknown mood "${st.mood}"`);
          const c=page.locator(`#cb-befriend [data-approach="${want}"]:not([disabled])`).first();
          if(!await c.count())throw new Error(`vip befriend: no enabled ${want} card for mood ${st.mood}`);
          await page.waitForTimeout(500);   // the card ignores taps for its first 450 ms
          if(touch)await c.tap({timeout:3000});else await c.click({timeout:3000});
          const res=await (await page.waitForFunction(()=>{const r=__game.battle?.befriendResult;return r?{approach:r.approach,mood:r.mood,right:r.right}:null;},null,{timeout:5000,polling:50})).jsonValue();
          if(res.approach!==want||res.right!==true)throw new Error(`vip befriend: mood ${res.mood} picked ${res.approach} right=${res.right}`);
          card.right=true;
        }else if(!st.open&&!st.res){
          // Desktop aims at the mouse (battle.js readInput; touch auto-aims), and fight 1 says "Hold left-click to attack":
          // a player keeps the pointer on the wild cat. Without this the pointer stayed where #cp-go was clicked, the yarn
          // flew one fixed way, and a wild cat parked off that line took no hits until the 85 s cap (release lead, 12-25).
          if(!touch){const pt=await page.evaluate(()=>{const b=__game.battle,e=(b?.enemies||[]).find(x=>x.alive),r=document.querySelector("#scene").getBoundingClientRect();
            return e?{x:r.left+e.x*r.width/(b.W||r.width),y:r.top+e.y*r.height/(b.H||r.height)}:null;});
            if(pt)await page.mouse.move(pt.x,pt.y);}
          await hold(true);
          if(await atk.count())await (touch?atk.tap({timeout:2000}):atk.click({timeout:2000})).catch(()=>{});
        }
        await page.waitForTimeout(250);
      }
      await hold(false);
      if(!card)throw new Error("vip befriend card (#cb-befriend) never showed");
      if(!card.right)throw new Error(`vip befriend result not seen for mood ${card.mood}`);
    }
    await page.waitForFunction(()=>__game.scene!=="battle"&&!__game.battle,null,{timeout:240000});
    await tap(page,page.locator("#cr-ok"),touch);
    const before=await page.evaluate(()=>({cats:State.S.cats.map(c=>c.uid),count:State.S.catchCount||0}));
    return {progress:before,async restored(p){
      await p.waitForFunction(()=>!!window.__game&&!!window.State,null,{timeout:30000});
      await tap(p,p.locator("#intro-start"),touch);
      if(await p.locator("#panel.open .panel-dismiss").isVisible())await tap(p,p.locator("#panel.open .panel-dismiss"),touch);
      const now=await p.evaluate(()=>({cats:State.S.cats.map(c=>c.uid),count:State.S.catchCount||0}));
      return before.cats.length>=2&&JSON.stringify(now)===JSON.stringify(before);
    }};
  },
  async "pawsibly-innocent"(page,touch,mode){
    await page.waitForFunction(()=>!!window.__PAWSIBLY_TEST__,null,{timeout:30000});
    if(mode==="vip")return playPawsiblyAct(page,touch);
    const keys=["ArrowRight","ArrowRight","ArrowUp","ArrowLeft","ArrowDown","ArrowDown","ArrowDown","ArrowDown","ArrowRight","ArrowRight","ArrowRight","ArrowRight","ArrowRight","ArrowUp","ArrowDown","ArrowRight","ArrowRight"];
    for(const k of keys){
      if(await page.evaluate(()=>window.__PAWSIBLY_TEST__.getState().done))break;
      await page.keyboard.press(k);
      await page.waitForTimeout(120);
    }
    const won=await page.evaluate(()=>window.__PAWSIBLY_TEST__.getState().winning);
    return {progress:{won},async restored(p,raw){
      await p.waitForFunction(()=>!!window.__PAWSIBLY_TEST__,null,{timeout:30000});
      const saved=JSON.parse(raw||"{}");
      // The reloaded game unlocks the level buttons it saved (a fresh game enables only room 1).
      const levels=await p.evaluate(()=>[...document.querySelectorAll(".level-btn")].slice(0,8).map(b=>b.disabled));
      return won&&saved.unlocked>=1&&levels[saved.unlocked]===false&&(saved.unlocked>=7||levels[saved.unlocked+1]===true);
    }};
  },
  async "tiny-town"(page,touch){
    // Public /tiny-town/ is classic; the VIP entry is Follow Your Nose (classic stays at /classic/, Sunday at /sunday/).
    const longWay=page.locator('[data-act="start"],.lw-in-game').first();
    await page.locator("#introStart").or(longWay).first().waitFor({state:"visible",timeout:30000});
    if(await page.locator("#introStart").isVisible().catch(()=>false)){
      await tap(page,page.locator("#introStart"),touch);
      await tap(page,page.locator("#cards button").first(),touch);
      await tap(page,page.locator("#board .tile.target").first(),touch);
    }else if(await page.locator(".nz-gaze,.nz-world").first().isVisible().catch(()=>false)||await page.locator('script[src*="stroll-ui.js"]').count()){
      // Follow Your Nose: start, close the morning invitation, tap the bakery tile and let the walker go.
      const start=page.locator('[data-act="start"]').first();
      if(await start.isVisible().catch(()=>false))await tap(page,start,touch);
      // the invitation records the answer now (I'll try / Maybe not); older builds used a plain close
      // VIP Day 0 (Quit Day): the stake card leads to the office fights. Check the fight layer opens and teaches the first fight,
      // then take a break from its pause button (progress kept) and check the settings from the title.
      const quit=page.locator('[data-act="quitGo"]').first();
      if(await quit.waitFor({state:"visible",timeout:3000}).then(()=>true,()=>false)){
        await tap(page,quit,touch);await page.locator("#tfStage").waitFor({state:"visible",timeout:15000});
        for(let i=0;i<30&&!await page.locator("#tfStage.tf-qin").count();i++){
          const nb=page.locator("#tfCard .tf-btns:not([hidden]) .lw-btn.primary, #tfCard .nz-step-more:not([hidden])").first();
          await page.waitForTimeout(650);if(await nb.isVisible().catch(()=>false))await tap(page,nb,touch);}
        await page.locator("#tfStage.tf-qin #tfAct").waitFor({state:"visible",timeout:10000});
        await page.waitForTimeout(700);await tap(page,page.locator("#tfPause"),touch);
        const brk=page.locator('#tfCard .tf-btns [data-i="1"]');await page.waitForTimeout(650);
        for(let i=0;i<10&&!await brk.isVisible().catch(()=>false);i++){await tap(page,page.locator("#tfCard .tf-dialog"),touch);await page.waitForTimeout(650)}
        await tap(page,brk,touch);await page.locator('[data-act="start"]').first().waitFor({state:"visible",timeout:10000});
      }else{
      const close=page.locator('[data-act="inviteYes"],[data-act="closeModal"].primary,[data-act="closeModal"]').first();
      if(await close.isVisible({timeout:3000}).catch(()=>false))await tap(page,close,touch);
      // tap the bakery when it is on screen; at 320 the camera (whole rows, tip card up) can frame it just out of view: then walk up with the pad
      const bakery=page.locator(".nz-tile").filter({hasText:/Bakery|面包/}).first();
      await bakery.waitFor({state:"attached",timeout:20000});await page.waitForTimeout(1500); // let the camera glide settle
      const vb=await page.locator(".nz-view").first().boundingBox(),bb=await bakery.boundingBox();
      if(bb&&vb&&bb.y+bb.height/2>vb.y&&bb.y+bb.height/2<vb.y+vb.height){const at={position:{x:bb.width/2,y:bb.height/2}};await (touch?bakery.tap(at):bakery.click(at));}
      else await tap(page,page.locator('[data-hold="up"]').first(),touch);
      await page.waitForTimeout(1500);
      // during play on a phone the studio toolbar (sound, language, full screen) lives in the menu
      const sfx0=page.locator(".mw-settings-sfx").first();
      if(!await sfx0.isVisible().catch(()=>false)){const mb=page.locator('.nz-hud [data-act="menu"]').first();if(await mb.isVisible().catch(()=>false))await tap(page,mb,touch)}
      }
    }else{
      const start=page.locator('[data-act="start"]').first();
      if(await start.isVisible().catch(()=>false))await tap(page,start,touch);
      await tap(page,page.locator('[data-act="tile"]').filter({hasText:/Bakery|面包/}).first(),touch);
      await tap(page,page.locator('[data-act="walk"]').first(),touch);
      await page.locator('[data-act="more"],[data-act="walkHome"],[data-act="end"]').first().waitFor({state:"visible",timeout:20000});
    }
    const sfx=page.locator(".mw-settings-sfx").first();await sfx.waitFor({state:"visible",timeout:15000});
    const was=await sfx.getAttribute("aria-pressed");await tap(page,sfx,touch);
    const now=await sfx.getAttribute("aria-pressed");
    return {progress:{sfx:now,was},async restored(p){
      const b=p.locator(".mw-settings-sfx").first();
      // an unfinished Day 0 reopens on its fight layer (the settings sit underneath it): read the saved setting directly
      if(await p.locator("#tfRoot").waitFor({state:"attached",timeout:8000}).then(()=>true,()=>false)){await b.waitFor({state:"attached",timeout:15000});return now!==was&&await b.getAttribute("aria-pressed")===now}
      // a resumed stroll opens in play, where the studio toolbar sits in the menu
      await p.locator('.mw-settings-sfx:visible, .nz-hud [data-act="menu"]:visible').first().waitFor({state:"visible",timeout:15000});
      if(!await b.isVisible().catch(()=>false)){const mb=p.locator('.nz-hud [data-act="menu"]').first();if(await mb.isVisible().catch(()=>false))await tap(p,mb,touch)}
      await b.waitFor({state:"visible",timeout:15000});
      return now!==was&&await b.getAttribute("aria-pressed")===now;
    }};
  },
  async elsewhere(page,touch,mode){
    if(mode==="vip")return playElsewhereMoon(page,touch);
    await page.locator("#home [data-world]").first().waitFor({timeout:20000});
    for(let attempt=0;attempt<3;attempt++){
      if(attempt===0)await tap(page,page.locator("#home [data-world]").first(),touch);
      else await tap(page,page.locator("[data-retry]").first(),touch);
      for(let stage=0;stage<5;stage++){
        // Chapters 3 and 5 hide their choices until the twist is revealed.
        const choice=page.locator('#game [data-choice="'+attempt+'"]').first(),twist=page.locator("#game [data-twist]").first();
        await choice.or(twist).first().waitFor({state:"visible",timeout:20000});
        if(await twist.isVisible().catch(()=>false)){await tap(page,twist,touch);await page.waitForTimeout(800);}
        await tap(page,choice,touch);
        await tap(page,page.locator("#game [data-continue]").first(),touch);
        await page.waitForTimeout(800);
      }
      await page.locator("#ending").waitFor({state:"visible",timeout:15000});
      // Read through the page's own storage API (inside VIP the guard maps it to the mwvip: key).
      if(Object.keys(JSON.parse(await page.evaluate(()=>localStorage.getItem("elsewhere_life_gallery_v5"))||"{}")).length)break;
    }
    const before=JSON.parse(await page.evaluate(()=>localStorage.getItem("elsewhere_life_gallery_v5"))||"{}");
    return {progress:{gallery:before},async restored(p){
      // The reloaded home page lists one album entry per world with a saved ending (none for a fresh game).
      // The reload keeps ?world= in the URL and reopens that life; go back to the home page as a player would.
      const home=p.locator("[data-home]").first();if(await home.isVisible().catch(()=>false))await tap(p,home,touch);
      await p.locator("#home [data-world]").first().waitFor({timeout:20000});
      const worlds=Object.keys(before).length;
      return worlds>0&&await p.locator("#home .album-world").count()===worlds;
    }};
  },
  async starbell(page,touch){return playStarbellFirst(page,touch);},
  async "flip-dash"(page,touch){return arcade(page,touch,"flip-dash");},
  async "parcel-panic"(page,touch){return arcade(page,touch,"parcel-panic");},
  async "pocket-aquarium"(page,touch){
    // The VIP boots into the Grow & Show map; its Classic journey button opens the classic map this check plays.
    if(await page.locator("#classicBtn").count())await tap(page,page.locator("#classicBtn"),touch);
    await tap(page,page.locator("#start"),touch);
    const end=Date.now()+150000;
    while(Date.now()<end&&await page.locator("#overlay").isHidden()){
      const food=page.locator(".food");if(await food.count())await (touch?food.nth(1).tap():food.nth(1).click()).catch(()=>{});
      await (touch?page.locator("#sea").tap({position:{x:60+Math.random()*120,y:80+Math.random()*90}}):page.locator("#sea").click({position:{x:60+Math.random()*120,y:80+Math.random()*90}})).catch(()=>{});
      await page.waitForTimeout(250);
    }
    // The VIP journey records every finished day; its Logbook lists the fish that save says were met.
    // The public trial keeps its single best score.
    if(!await page.locator("#logBtn").count()&&!await page.locator("#overlay #toMap").count()){
      const best=Number(await page.locator("#best").textContent());
      return {progress:{best},async restored(p){await p.waitForTimeout(800);return best>0&&Number(await p.locator("#best").textContent())===best;}};
    }
    const save=await page.evaluate(()=>JSON.parse(localStorage.getItem("mw:pocket-aquarium:journey-v1")||"null"));
    const met=save?.met?.length||0;
    return {saveKey:"mw:pocket-aquarium:journey-v1",progress:{day1:save?.days?.[1],met},async restored(p){
      if(await p.locator("#classicBtn").count())await tap(p,p.locator("#classicBtn"),touch);
      await tap(p,p.locator("#logBtn"),touch);
      return !!save?.days?.[1]&&met>=2&&await p.locator(".codex > div:not(.unknown)").count()===met;}};
  }
};
// VIP Starbell (its own copy, src/vip-starbell/game; not an isolated game, so it runs only when PLAY_GAMES names it, VIP mode
// only) plays its first screens as a new player: New Adventure, the three garden-bell beats (never Skip), "Fight it" and the
// pre-fight lines, then fight 1 for real: tap Dodge (Space on desktop) at the practice ring and as each lunge closes, and Fluff
// Attack (J) between lunges, until the result card. Touch taps go to the button's centre, because the coach pulse keeps the
// Dodge button moving and Playwright's stability wait would never let a locator tap through. It FAILS unless the fight is won
// (vipRpg.firstWin) within 150 s. The reload check uses the title's Continue Story and the save slot, as a returning player.
async function playStarbellFirst(page,touch){
  const S=()=>page.evaluate(()=>{const s=window.State?.S||{},me=(s.cats||[]).find(c=>c.protagonist);
    return {firstWin:s.vipRpg?.firstWin||0,won:me?.battlesWon||0,tutorialDone:!!s.tutorialDone,completed:(s.resonance?.completed||[]).length}});
  // The fight reads held keys once per frame (game.js keydown/keyup set this.keys), so a key is held 90 ms, as a finger would.
  const press=async(sel,key)=>{if(!touch){await page.keyboard.down(key);await page.waitForTimeout(90);return page.keyboard.up(key)}const b=await page.locator(sel).first().boundingBox();if(b)await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)};
  await page.waitForFunction(()=>!!window.__game&&!!window.State,null,{timeout:30000});
  await tap(page,page.locator("#intro-start"),touch);
  const slot=page.locator("#intro-slot-panel.is-open #intro-slot-list [data-slot]:not([disabled])").first();
  const shows=(l,ms)=>l.waitFor({state:"visible",timeout:ms}).then(()=>true,()=>false); // isVisible() does not wait
  if(await shows(slot,2500))await tap(page,slot,touch);
  const beat=page.locator("#cb-player-first-intro button:visible").filter({hasNotText:/^\s*(Skip|跳过)\s*$/}).first();
  for(let i=0;i<6&&await shows(beat,i?3000:8000);i++){await tap(page,beat,touch);await page.waitForTimeout(1200)}
  const end0=Date.now()+40000;
  while(Date.now()<end0&&await page.evaluate(()=>__game.scene!=="battle")){
    const next=page.locator("#cb-traveler-encounter .cb-encounter-next:visible").first(),line=page.locator("#panel.open .prebattle-dialog").first();
    if(await next.isVisible().catch(()=>false))await tap(page,next,touch);else if(await line.isVisible().catch(()=>false))await tap(page,line,touch);
    await page.waitForTimeout(700);
  }
  if(!await page.evaluate(()=>__game.scene==="battle"))throw new Error("starbell: fight 1 never started");
  const end=Date.now()+150000;let lastDodge=0;
  while(Date.now()<end&&await page.evaluate(()=>__game.scene==="battle"&&!__game.battle?.done)){
    const st=await page.evaluate(()=>{const b=__game.battle;if(!b)return {gone:true};const c=b.coach,L=b.regionalCombat?.lunge,me=b.me?.();
      const on=id=>{const el=document.getElementById(id);if(!el||el.hidden||el.disabled)return false;const r=el.getBoundingClientRect(),cs=getComputedStyle(el);return r.width>0&&r.height>0&&cs.visibility!=="hidden"&&cs.display!=="none"};
      return {coach:c?.steps?.[c.i]?.key||null,open:!!b._vipLungeOpen,L:L&&{ph:L.phase,t:L.t||0},cd:me?.dodgeCd||0,dodge:on("mv-dodge"),basic:on("mv-basic")}});
    if(st.gone){await page.waitForTimeout(200);continue} // the fight is closing
    let did=false;
    if(st.dodge&&st.coach==="dodge"&&Date.now()-lastDodge>900)did=true; // the practice ring: a second try always counts
    else if(st.dodge&&st.open&&st.L&&(st.L.ph==="dash"||st.L.ph==="glow"&&st.L.t<=.3)&&st.cd<=0)did=true; // the ring has closed in
    if(did){await press("#mv-dodge","Space");lastDodge=Date.now()}else if(st.basic&&!st.open)await press("#mv-basic","j");
    await page.waitForTimeout(did?120:60);
  }
  // firstWin is written when the win card shows (win-card.mjs), a moment after the fight object is done.
  await page.waitForFunction(()=>!!window.State?.S?.vipRpg?.firstWin,null,{timeout:15000}).catch(()=>{});
  const won=await S();
  if(!won.firstWin)throw new Error("starbell: fight 1 not won (no firstWin; lost, or still on after 150 s) ("+JSON.stringify(won)+")");
  await tap(page,page.locator(".rc-go").first(),touch);await page.waitForTimeout(1500);
  const progress=await S();
  return {storageKey:"starbell_vip_catbond_save_v1",progress,async restored(p){
    await tap(p,p.locator("#intro-continue"),touch); // shown only when a readable save slot exists
    await tap(p,p.locator("#intro-slot-list [data-slot]:not([disabled])").first(),touch);
    await p.waitForFunction(()=>!document.querySelector("#intro-slot-panel.is-open")&&!!window.State?.S?.gameStarted,null,{timeout:20000});await p.waitForTimeout(1500);
    const now=await p.evaluate(()=>{const s=window.State.S,me=(s.cats||[]).find(c=>c.protagonist);
      return {firstWin:s.vipRpg?.firstWin||0,won:me?.battlesWon||0,tutorialDone:!!s.tutorialDone,completed:(s.resonance?.completed||[]).length}});
    const intro=await p.locator("#cb-player-first-intro:visible").count();
    progress.reload={...now,intro};
    return progress.firstWin===1&&progress.won>=1&&progress.tutorialDone&&JSON.stringify(now)===JSON.stringify({firstWin:progress.firstWin,won:progress.won,tutorialDone:progress.tutorialDone,completed:progress.completed})&&intro===0;
  }};
}
// VIP Elsewhere opens on the Moon life: tap the ringed target or the bar's primary button, else a choice, until an ending.
// Human pace (SPEC-human-pace A1/A2): a line waits for its tap, a tap in its first 0.5 s only finishes the fade, and new
// choices ignore taps for 0.6 s, so the run is bounded by time (3 min), not by a count of taps.
async function playElsewhereMoon(page,touch){
  // elsewhere-story-3: the lobby's main button follows the story thread (the first unlived life), so the Moon life is
  // opened from its own life card when the main button points elsewhere.
  await tap(page,page.locator('#home .big-btn[data-world="moon"], #home .life-card[data-world="moon"]').first(),touch);
  await page.locator("#life .lf").first().waitFor({state:"visible",timeout:20000});
  const end=page.locator("#life .lf-end");
  const t0=Date.now(),deadline=t0+180000;
  for(let step=0;Date.now()<deadline&&!await end.count();step++){
    const pick=await page.evaluate(n=>{const q=s=>document.querySelector(s);document.querySelectorAll("[data-vip-bot]").forEach(e=>e.removeAttribute("data-vip-bot"));
      let el=q("#life .is-ring");if(el&&(el.tagName==="SUMMARY"||el.tagName==="DIV"))el=null;
      el=el||q("#life .lf-bar .big-btn");
      const ch=[...document.querySelectorAll("#life .lf-actions .lf-choice")];if(!el&&ch.length)el=ch[n%ch.length];
      if(!el)return false;el.setAttribute("data-vip-bot","");return true},step);
    if(pick)await tap(page,page.locator("[data-vip-bot]").first(),touch).catch(()=>{});
    await page.waitForTimeout(120);
  }
  await end.first().waitFor({state:"visible",timeout:15000});
  const raw=await page.evaluate(()=>localStorage.getItem("elsewhere_life_moon_v1"));const found=JSON.parse(raw||"{}").found||[];
  return {key:"elsewhere_life_moon_v1",progress:{found,ms:Date.now()-t0},async restored(p){
    // After the reload the home page lists the Moon in the album with the ending just found.
    const home=p.locator("[data-home]").first();if(await home.isVisible().catch(()=>false))await tap(p,home,touch);
    await p.locator("#home [data-world]").first().waitFor({timeout:20000});
    const again=JSON.parse(await p.evaluate(()=>localStorage.getItem("elsewhere_life_moon_v1"))||"{}").found||[];
    return found.length>0&&again.join()===found.join()&&await p.locator("#home .album-world").count()>=1;
  }};
}
async function arcade(page,touch,slug){
  // Up to three rounds: a round can end with no points (Parcel Panic lanes are picked without reading colours).
  if(slug==="flip-dash"){
    await page.locator("#play-btn:visible, html.fd-new").first().waitFor({timeout:20000});
    if(await page.evaluate(()=>document.documentElement.classList.contains("fd-new")))return flipDashLevels(page,touch);
  }
  for(let round=0;round<3;round++){
    await tap(page,page.locator(round?"#restart":"#play-btn"),touch);
    const canvas=page.locator("#game"),b=await canvas.boundingBox(),end=Date.now()+150000;
    while(Date.now()<end&&!await page.locator("#overlay").isVisible()){
      if(slug==="parcel-panic")await page.keyboard.press(String(1+Math.floor(Math.random()*3)));
      else{const x=b.x+b.width*0.3,y=b.y+b.height*0.3;if(touch)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);}
      await page.waitForTimeout(slug==="parcel-panic"?700:420);
    }
    if(Number(await page.locator("#best").textContent())>0)break;
  }
  const best=Number(await page.locator("#best").textContent());
  return {progress:{best},async restored(p){await p.locator("#best").waitFor({timeout:15000});return best>0&&Number(await p.locator("#best").textContent())===best;}};
}
// VIP Flip Dash for a new player (html.fd-new, since flip-dash-6) hides #play-btn and the classic view: the first start is
// the card's "PLAY LEVEL 1" button, and progress is level stars in the VIP profile (fd-vip-profile-v1), shown in the
// level bar as "LEVEL STARS n/45" (zh 「关卡星 n/45」). Level 1 cannot be lost, so real taps until its result card clear it.
// The public page (no fd-new) keeps the #play-btn path above.
async function flipDashLevels(page,touch){
  const stars=async p=>{const m=/(?:LEVEL STARS|关卡星)\s*(\d+)\s*\//.exec(await p.locator("#fd-levels-bar").textContent().catch(()=>"")||"");return m?Number(m[1]):-1;};
  await tap(page,page.locator("button:visible").filter({hasText:/PLAY LEVEL 1(?!\d)|开始第 1 关/}).first(),touch);
  const b=await page.locator("#game").boundingBox(),end=Date.now()+150000;
  await page.waitForTimeout(600);
  while(Date.now()<end&&!await page.locator("#overlay").isVisible()){
    const x=b.x+b.width*0.3,y=b.y+b.height*0.3;if(touch)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
    await page.waitForTimeout(420);
  }
  await page.waitForTimeout(800);
  const n=await stars(page);
  return {key:"fd-vip-profile-v1",progress:{levelStars:n},async restored(p){
    await p.locator("#fd-levels-bar").waitFor({state:"attached",timeout:15000});await p.waitForTimeout(800);
    const fresh=await p.evaluate(()=>document.documentElement.classList.contains("fd-new"));
    return n>0&&!fresh&&await stars(p)===n;}};
}

let login=null;
async function vipCookie(){
  if(login)return login;
  const code=process.env.MW_VIP_DEV_CODE||process.env.VIP_LOCAL_CODE;if(!code)throw Error("MW_VIP_DEV_CODE (or VIP_LOCAL_CODE for the local harness) is required for VIP runs");
  const r=await fetch(origin+"/vip/auth",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code})});
  if(!r.ok)throw Error("VIP login failed: HTTP "+r.status);
  const [name,...v]=(r.headers.getSetCookie?.()[0]||"").split(";")[0].split("=");
  if(name!=="mw_vip")throw Error("VIP login returned no session cookie");
  const u=new URL(origin);return login={name,value:v.join("="),domain:u.hostname,path:"/vip/",httpOnly:true,secure:u.protocol==="https:",sameSite:"Lax"};
}
const browser=await chromium.launch({headless:true});
const results=[],failures=[];
try{
  for(const mode of modes)for(const slug of games)for(const view of views)for(const lang of langs){
    const label=[mode,slug,view,lang].join("-"),vp=VIEWS[view],touch=!!vp.hasTouch;
    if(mode!=="vip"&&VIP_ONLY.has(slug)){console.log("SKIP "+label+" (VIP-only player)");continue;}
    const ctx=await browser.newContext({viewport:{width:vp.width,height:vp.height},isMobile:!!vp.isMobile,hasTouch:touch,deviceScaleFactor:1,locale:lang==="zh"?"zh-CN":"en-US"});
    if(mode==="vip")await ctx.addCookies([await vipCookie()]);
    // Installed before page scripts; the VIP guard wraps it, so it sees the key that actually reaches storage.
    await ctx.addInitScript(()=>{const S=Storage.prototype,log=window.__mwStorageLog=[];window.__mwRaw={get:S.getItem,set:S.setItem};
      for(const m of ["getItem","setItem","removeItem"]){const o=S[m];S[m]=function(k,...a){log.push((this===sessionStorage?"session:":"local:")+m+":"+k);return o.call(this,k,...a);};}});
    const page=await ctx.newPage(),errors=[],escapes=[],api=[],external=new Set();
    page.on("pageerror",e=>errors.push(String(e.message||e).slice(0,240)));
    // blob: and data: URLs are in-page objects (e.g. music played from its stored copy), not requests that leave the game.
    page.on("request",r=>{const u=new URL(r.url());if(u.protocol==="blob:"||u.protocol==="data:")return;if(u.origin!==origin){if(/^https?:/.test(u.protocol))external.add(u.origin);return;}
      if(u.pathname.startsWith("/api/")){api.push(u.pathname);return;}
      if(mode==="vip"&&!(u.pathname.startsWith("/vip/content/"+slug+"/")||["/vip/","/vip/status","/_vercel/insights/script.js"].includes(u.pathname)))escapes.push(u.pathname);});
    page.on("response",r=>{const u=new URL(r.url());if(u.origin===origin&&r.status()>=400&&!u.pathname.startsWith("/api/"))errors.push("HTTP "+r.status()+" "+u.pathname);});
    const res={label,mode,slug,view,lang};
    try{
      const base=mode==="vip"?origin+"/vip/content/"+slug+"/":origin+"/"+slug+"/";
      if(mode==="vip"){await page.goto(origin+"/vip/");await page.evaluate(([l,s,v])=>{for(const k of l)localStorage.setItem(k,v);for(const k of s)sessionStorage.setItem(k,v);},[PUBLIC_SENTINELS,SESSION_SENTINELS,SENTINEL]);
        // Count only what the game page itself loads, not the landing page used to seed the sentinels.
        errors.length=0;escapes.length=0;api.length=0;external.clear();}
      const resp=await page.goto(base+"?lang="+lang,{waitUntil:"domcontentloaded",timeout:45000});res.status=resp?.status();
      await page.waitForTimeout(1500);
      res.htmlLang=await page.evaluate(()=>document.documentElement.lang);
      if(!PLAY[slug])throw new Error("no player for "+slug);
      const played=await PLAY[slug](page,touch,mode);res.progress=played.progress;
      await page.waitForTimeout(600);
      const key=played.storageKey||(mode==="vip"?"mwvip:":"")+(played.key||played.saveKey||SAVE_KEYS[slug]);
      const raw=await page.evaluate(k=>window.__mwRaw.get.call(localStorage,k),key);res.savedKey=key;res.savedBytes=raw?.length||0;
      await page.screenshot({path:path.join(out,label+".png")});
      await page.reload({waitUntil:"domcontentloaded",timeout:45000});await page.waitForTimeout(1500);
      res.restored=await played.restored(page,raw);
      const trace=await page.evaluate(()=>[...new Set(window.__mwStorageLog)]);
      const keyOf=t=>t.split(":").slice(2).join(":");
      res.storageKeys=[...new Set(trace.map(keyOf))].sort();
      if(mode==="vip"){
        // VIP_OWN games may only READ the studio sound keys from localStorage; any other call on one counts as unprefixed.
        const readOnly=k=>trace.every(t=>keyOf(t)!==k||t==="local:getItem:"+k);
        res.unprefixed=res.storageKeys.filter(k=>!vipOwned(slug,k)&&!SHARED.has(k)&&!(VIP_OWN[slug]&&STUDIO.has(k)&&readOnly(k)));
        if(VIP_OWN[slug])res.studioShared=res.storageKeys.filter(k=>STUDIO.has(k));
        res.publicChanged=await page.evaluate(([l,s,v])=>[...l.filter(k=>window.__mwRaw.get.call(localStorage,k)!==v),...s.filter(k=>window.__mwRaw.get.call(sessionStorage,k)!==v).map(k=>"session:"+k)],[PUBLIC_SENTINELS,SESSION_SENTINELS,SENTINEL]);
      }else res.vipKeys=res.storageKeys.filter(k=>k.startsWith("mwvip:"));
    }catch(e){errors.push("play: "+String(e.message||e).split("\n")[0].slice(0,240));await page.screenshot({path:path.join(out,label+"-fail.png")}).catch(()=>{});}
    Object.assign(res,{errors,escapes:[...new Set(escapes)],api:[...new Set(api)],external:[...external]});
    const ok=res.status===200&&res.restored===true&&res.savedBytes>0&&!errors.length&&(mode==="vip"?!res.escapes.length&&!res.api.length&&!res.unprefixed?.length&&!res.publicChanged?.length:!res.vipKeys?.length)&&String(res.htmlLang||"").startsWith(lang);
    res.pass=ok;results.push(res);console.log((ok?"PASS ":"FAIL ")+JSON.stringify(res));if(!ok)failures.push(label);
    await ctx.close();
  }
}finally{await browser.close();}
fs.writeFileSync(path.join(out,"results.json"),JSON.stringify(results,null,1));
console.log(results.length+" runs, "+failures.length+" failed"+(failures.length?": "+failures.join(", "):"")+(results.length?"":" (no runs: every pick was skipped)"));
if(failures.length||!results.length)process.exitCode=1;
