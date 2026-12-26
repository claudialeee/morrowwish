// Pocket Aquarium VIP copy: checks for the diagnosed play, layout and isolation problems, with real input.
// Usage: PA_ORIGIN=http://127.0.0.1:PORT node scripts/test-pocket-aquarium-vip.mjs
//   PA_ORIGIN serves src/vip-games/ statically (…/pocket-aquarium/ is the VIP page). Prints one line per check.
import {chromium} from "playwright";
import fs from "node:fs";
const origin=(process.env.PA_ORIGIN||"http://127.0.0.1:18744").replace(/\/$/,"");
const page0=origin+"/pocket-aquarium/";
const results=[];const check=(id,ok,detail="")=>{results.push({id,ok:!!ok});console.log((ok?"PASS ":"FAIL ")+id+(detail?" — "+detail:""));};
const html=await (await fetch(page0)).text();

// P19: the home link must go to the VIP shelf (the Worker rewrites href="/" to /vip/), not "../" (= /vip/content/).
check("P19 home link targets the VIP shelf",/<a id="home"[^>]*href="\/"/.test(html),(html.match(/<a id="home"[^>]*>/)||[""])[0]);
// P20: no portal wrapper, playtest pulse or trial badges in the paid copy.
check("P20 no portal/trial scripts",!/gamepix-hosted|playtest-pulse|mini-achievements|mini-frame-fullscreen/.test(html));
// Art: the drawing code is the public trial's own, unchanged.
const pub=fs.readFileSync("public/pocket-aquarium/index.html","utf8"),vipjs=await (await fetch(page0+"game.js")).text().catch(()=>"" );
const art=pub.slice(pub.indexOf("function paintFish(f){"),pub.indexOf("function animate(now)")).trim();
check("ART public paintFish()/draw() copied unchanged",art.length>1000&&vipjs.includes(art));
// ART rule: no new art drawn by an agent: no SVG and no Path2D shapes in the VIP page or script.
check("ART no agent-drawn SVG or Path2D in the VIP copy",!/<svg|createElementNS|Path2D/i.test(html+vipjs),(html+vipjs).match(/<svg|createElementNS|Path2D/i)?.[0]||"");
// Outside the copied public art, the script draws no shapes on the canvas: only text and (filled slots) images.
const own=vipjs.replace(art,"");const shapes=own.match(/\.(arc|ellipse|lineTo|moveTo|quadraticCurveTo|bezierCurveTo|rect|fillRect|strokeRect|roundRect|setLineDash|createLinearGradient|createRadialGradient)\(/g)||[];
check("ART no canvas shapes drawn outside the copied public art",!shapes.length,shapes.slice(0,4).join(" "));

// P14 number labels: two hungry fish in the same spot never stack their numbers (drawKeys run on a recording canvas).
{const src=(vipjs.match(/function drawKeys\(\)\{[\s\S]*?\n ctx\.restore\(\);\}/)||[""])[0];let labels=[];
 const rec={save(){},restore(){},strokeText(){},drawImage(){},fillText(t,x,y){labels.push({t,x,y});}};
 const run=fishList=>{labels=[];try{new Function("ctx","fish","W","foodImg",src+";drawKeys();")(rec,fishList,800,[null,null,null]);}catch(e){labels=[{t:"error "+e.message}];}return labels;};
 const f=(type,x,y)=>({type,x,y,size:30,wait:0});
 const same=run([f(0,300,200),f(0,304,203)]),diff=run([f(0,300,200),f(2,304,203)]);
 const high=run([f(0,300,66),f(2,304,68)]);
 const apart=diff.length===2&&Math.abs(diff[0].y-diff[1].y)>=18&&high.length===2&&Math.abs(high[0].y-high[1].y)>=18&&high.every(l=>l.y>=10);
 check("P14 overlapping hungry fish: one label for the same food, two separate labels inside the tank for different foods",src&&same.length===1&&apart,JSON.stringify({same,diff,high}));}

const browser=await chromium.launch({headless:true});
const overlap=(a,b)=>a&&b&&a.x<b.x+b.width-1&&b.x<a.x+a.width-1&&a.y<b.y+b.height-1&&b.y<a.y+a.height-1;
try{
 for(const [view,vp] of [["320",{width:320,height:640}],["390",{width:390,height:844}],["desktop",{width:1280,height:900}]]){
  const touch=view!=="desktop";
  const ctx=await browser.newContext({viewport:vp,hasTouch:touch,isMobile:touch});
  await ctx.addInitScript(()=>{window.__pops=[];new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.classList?.contains("pop")){window.__pops.push(n.textContent);const t=n.parentElement.getBoundingClientRect(),p=n.getBoundingClientRect();if(p.left<t.left-1||p.right>t.right+1)(window.__clipped=window.__clipped||[]).push(n.textContent);}}).observe(document,{childList:true,subtree:true});});
  const page=await ctx.newPage(),errors=[],external=new Set();
  page.on("pageerror",e=>errors.push(String(e)));
  page.on("request",r=>{const u=new URL(r.url());if(u.origin!==origin)external.add(u.origin);});
  await page.goto(page0+"?pa_mode=classic&lang=en&pa_debug=1&pa_pace=0&pa_speed=8",{waitUntil:"load"});
  await page.waitForTimeout(800);
  if(view==="320"){
   // A new screen opens at its top, even when the previous one was scrolled (a result card used to open mid-way).
   await page.evaluate(()=>{const o=document.querySelector("#overlay");o.scrollTop=o.scrollHeight;});
   await page.evaluate(()=>document.querySelector("#logBtn").click());await page.waitForTimeout(100);
   const top=await page.evaluate(()=>document.querySelector("#overlay").scrollTop);
   check("320 a new screen opens scrolled to its top",top===0,"scrollTop="+top);
   await page.evaluate(()=>document.querySelector("#overlay .play").click());await page.waitForTimeout(100);
  }
  const start=page.locator("#start");
  await (touch?start.tap():start.click());
  await page.waitForTimeout(1500);
  // P9/P10/P12: during play the HUD does not overlap itself, and nothing but the tank's own feedback sits on the tank.
  const boxes=await page.evaluate(()=>{const tank=document.querySelector("#sea")?.getBoundingClientRect();const r=e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height,name:(e.id||e.className||e.tagName)+""};};
   const vis=e=>{const s=getComputedStyle(e);const b=e.getBoundingClientRect();return s.display!=="none"&&s.visibility!=="hidden"&&b.width>0&&b.height>0&&Number(s.opacity)>0.05;};
   const hud=[...document.querySelectorAll(".hud>*,.scores>*")].filter(vis).map(r);
   const on=[...document.querySelectorAll("body *")].filter(e=>vis(e)&&e.id!=="sea"&&!e.closest("#overlay")&&!e.classList.contains("pop")&&!e.contains(document.querySelector("#sea"))).map(r)
    .filter(b=>tank&&b.x<tank.x+tank.width-1&&tank.x<b.x+b.width-1&&b.y<tank.y+tank.height-1&&tank.y<b.y+b.height-1);
   // A value whose text runs past its own box (narrow pillars overlapping digits) counts as clipped.
   const stats=[...document.querySelectorAll(".hud b,.scores strong")].filter(vis).map(e=>{const box=e.parentElement.getBoundingClientRect(),rg=document.createRange();rg.selectNodeContents(e);const t=rg.getBoundingClientRect();return {out:t.right>box.right+1||t.left<box.left-1};});
   return {hud,on,stats,overflow:document.documentElement.scrollWidth>innerWidth+1};});
  let hudClash=0;for(let i=0;i<boxes.hud.length;i++)for(let j=i+1;j<boxes.hud.length;j++)if(overlap(boxes.hud[i],boxes.hud[j]))hudClash++;
  const clipped=boxes.stats.filter(s=>s.out).length;
  check(`P9 ${view} HUD items do not overlap or clip`,!hudClash&&!clipped,`${hudClash} overlaps, ${clipped} values outside their box`);
  check(`P10/P12 ${view} nothing covers the tank during play`,!boxes.on.length,boxes.on.map(b=>b.name).slice(0,4).join(", "));
  check(`${view} no horizontal overflow`,!boxes.overflow);
  const titleCut=await page.evaluate(()=>{const t=document.querySelector("#paTitle");return getComputedStyle(t).display!=="none"&&t.scrollWidth>t.clientWidth+1;});
  check(`${view} page title is shown whole or not at all`,!titleCut);
  if(view==="desktop"){
   // P13: keyboard play: 1/2/3 pick food, arrows aim, Space drops.
   await page.keyboard.press("3");const picked=await page.getAttribute(".food.active","data-food");
   // A pellet is either still falling or already eaten, so count both.
   const pellets=()=>page.evaluate(()=>{const p=window.__PA_DEBUG__.peek();return p.pellets.length+p.fed;});
   const before=await pellets();
   await page.keyboard.press("ArrowDown");await page.keyboard.press("Space");
   const after=await pellets();
   check("P13 keyboard picks food and drops it",picked==="2"&&after>before,`food=${picked}, pellets ${before}→${after}`);
   // Arrow keys stay with a focused link or non-food button instead of being taken for aiming.
   await page.evaluate(()=>{window.__arrowTaken=null;window.addEventListener("keydown",e=>{if(e.key==="ArrowDown")window.__arrowTaken=e.defaultPrevented;});});
   await page.focus("#restart");await page.keyboard.press("ArrowDown");
   const taken=await page.evaluate(()=>window.__arrowTaken);
   check("P13 arrow keys are left alone while a button has focus",taken===false,"defaultPrevented="+taken);
   await page.keyboard.press("1");const food=await page.getAttribute(".food.active","data-food");
   check("P13 number keys are left alone while a button has focus",food==="2","food="+food);
   await page.evaluate(()=>document.activeElement?.blur());
   // P8: pause key freezes the clock; restart asks first.
   await page.keyboard.press("p");const t1=await page.textContent("#time");await page.waitForTimeout(700);const t2=await page.textContent("#time");
   const paused=await page.locator("#resume").isVisible().catch(()=>false);
   const pauseWord=await page.textContent("#pause");
   await page.keyboard.press("p");
   await page.click("#restart");const asks=await page.locator("#confirmYes").isVisible().catch(()=>false);
   check("P8 pause freezes the clock, the pause button then says Resume, and restart asks to confirm",paused&&t1===t2&&asks&&pauseWord==="Resume","pause button="+pauseWord);
   if(asks)await page.locator("#overlay .ghost").click();
   // P5: while a fish is about to sulk, the coach line says which food it needs, and the hungry pop names it too.
   const urgent=await page.waitForFunction(()=>{const c=document.querySelector("#coach");return c.classList.contains("urgent")&&c.textContent;},null,{timeout:30000}).then(h=>h.jsonValue()).catch(()=>"");
   const named=await page.evaluate(()=>window.__pops.some(t=>/^Hungry! (Shrimp|Algae|Plankton)!$/.test(t)));
   check("P5 the coach names the food an about-to-sulk fish needs, and so does its pop",/wants (Shrimp|Algae|Plankton) now/.test(urgent)&&named,urgent||"no urgent coach line");
   // P1/P2: a keeper who never feeds fails the day instead of collecting a soft ending.
   await page.waitForSelector("#overlay:not([hidden]) #retry",{timeout:60000}).catch(()=>{});
   const title=await page.textContent("#overlay h2").catch(()=>"");
   check("P1/P2 an unfed tank fails the day",/sulked|murky|Not enough/.test(title||""),title||"no result");
   const endState=await page.evaluate(()=>{const p=window.__PA_DEBUG__.peek();return {wasted:p.wasted,hint:document.querySelector("#overlay")?.textContent||""};}).catch(()=>({}));
   const blames=/Waste less food/.test(endState.hint||"");
   check("the fail hint blames wasted food only when food was wasted",endState.wasted===0?!blames:true,"wasted="+endState.wasted+", blames="+blames);
   // The result card takes focus on its title, so a Space still held from play doesn't press Try again unseen.
   const onTitle=await page.evaluate(()=>document.activeElement?.tagName);await page.keyboard.press("Space");await page.waitForTimeout(200);
   const stays=await page.locator("#overlay:not([hidden]) #retry").isVisible().catch(()=>false);
   check("result card stays up when Space is pressed after the day ends",onTitle==="H2"&&stays,"focus="+onTitle);
   // P15: no emoji or symbol glyph on the result card (stars and checks are words); its picture slot stays empty until jxianhua's art is in.
   const card=await page.evaluate(()=>{const o=document.querySelector("#overlay");return {sym:(o.textContent.match(/[\u2600-\u27BF\u2B00-\u2BFF\u25A0-\u25FF\u{1F300}-\u{1FAFF}]/gu)||[""])[0],stars:o.querySelector(".stars")?.textContent,picture:(()=>{const f=o.querySelector(".fish-icon");return !f?"empty":f.children.length===1&&f.firstElementChild.matches("img[src]")&&!f.textContent.trim()?"image":"drawn";})()};});
   check("P15 result card has words, no emoji or symbol glyphs, and a slot that is empty or a commissioned image",!card.sym&&/^0 \/ 3 stars$/.test(card.stars||"")&&card.picture!=="drawn",JSON.stringify(card));
  }
  const cutPops=await page.evaluate(()=>window.__clipped||[]);
  check(`${view} pops stay inside the tank`,!cutPops.length,cutPops.slice(0,3).join(", "));
  check(`${view} no page errors`,!errors.length,errors[0]||"");
  check(`P17 ${view} no third-party requests`,!external.size,[...external].join(", "));
  await ctx.close();
 }

 // P4 at 390px: the whole tray dropped in the first second of the day, then no feeding.
 {const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  await ctx.addInitScript(()=>{window.__pops=[];new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.classList?.contains("pop"))window.__pops.push(n.textContent);}).observe(document,{childList:true,subtree:true});});
  const page=await ctx.newPage();
  await page.goto(page0+"?pa_mode=classic&lang=en&pa_debug=1&pa_pace=0&pa_speed=8",{waitUntil:"load"});await page.waitForTimeout(800);
  await page.locator("#start").tap();
   // P4: an emptying tray is flagged on the stock line, and tapping with none left says so in words.
   // One burst of taps on the tank: at 8x speed a slow tapper would cloud the water before the tray empties.
   await page.evaluate(()=>{const c=document.querySelector("#sea"),b=c.getBoundingClientRect();for(let i=0;i<30;i++)c.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,cancelable:true,clientX:b.x+40+(i%8)*35,clientY:b.y+30,pointerType:"touch"}));});
   await page.waitForTimeout(50);const low=await page.evaluate(()=>document.querySelector("#stock").classList.contains("low"));
   const out=await page.evaluate(()=>window.__pops.includes("Out of food!"));
   check("P4 low food is flagged and an empty tray says so",low&&out,`low=${low} empty pop=${out}`);
   // The empty-tray hint must match what happened: shown only if a fish sulked while the tray was empty or had just emptied.
   const tl=[];let lastEmpty=-99,prevHearts=3,drySulk=false;
   for(const until=Date.now()+60000;Date.now()<until;await page.waitForTimeout(20)){const p=await page.evaluate(()=>window.__PA_DEBUG__.peek());if(!p||p.state!=="playing")break;
    if(p.stock<=0)lastEmpty=p.t;if(p.hearts<prevHearts){if(p.stock<=0||p.t-lastEmpty<4)drySulk=true;tl.push(`t${p.t.toFixed(1)} stock${p.stock}`);}prevHearts=p.hearts;}
   await page.waitForSelector("#overlay:not([hidden]) #retry",{timeout:60000}).catch(()=>{});
   const card=await page.textContent("#overlay").catch(()=>""),said=/tray ran empty/.test(card),sulkedOut=/sulked/.test(card);
   check("P4 the empty-tray hint appears only when a fish sulked with the tray empty",sulkedOut&&tl.length>0&&said===drySulk,`sulks at ${tl.join(", ")}; hint=${said?"tray":"waste"}`);
  await ctx.close();}
 // P4 at 390px, tray kept empty: every refilled pellet is dropped at once, so the sulk-out is the tray's fault.
 {const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  await ctx.addInitScript(()=>{window.__pops=[];new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.classList?.contains("pop"))window.__pops.push(n.textContent);}).observe(document,{childList:true,subtree:true});});
  const page=await ctx.newPage();
  await page.goto(page0+"?pa_mode=classic&lang=en&pa_debug=1&pa_pace=0&pa_speed=8",{waitUntil:"load"});await page.waitForTimeout(800);
  await page.locator("#start").tap();
   // Plankton: Day 1 has no pink fish, so no drained pellet is ever eaten and the hungry fish surely sulk out.
   await page.locator('.food[data-food="2"]').tap();
   // P4: an emptying tray is flagged on the stock line, and tapping with none left says so in words.
   // One burst of taps on the tank: at 8x speed a slow tapper would cloud the water before the tray empties.
   await page.evaluate(()=>{const c=document.querySelector("#sea"),b=c.getBoundingClientRect();for(let i=0;i<30;i++)c.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,cancelable:true,clientX:b.x+40+(i%8)*35,clientY:b.y+30,pointerType:"touch"}));});
   await page.evaluate(()=>{const c=document.querySelector("#sea"),b=c.getBoundingClientRect();window.__drain=setInterval(()=>{if(window.__PA_DEBUG__.peek()?.stock>0)c.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,cancelable:true,clientX:b.x+60,clientY:b.y+30,pointerType:"touch"}));},20);});
   // The empty-tray hint must match what happened: shown only if a fish sulked while the tray was empty or had just emptied.
   const tl=[];let lastEmpty=-99,prevHearts=3,drySulk=false;
   for(const until=Date.now()+60000;Date.now()<until;await page.waitForTimeout(20)){const p=await page.evaluate(()=>window.__PA_DEBUG__.peek());if(!p||p.state!=="playing")break;
    if(p.stock<=0)lastEmpty=p.t;if(p.hearts<prevHearts){if(p.stock<=0||p.t-lastEmpty<4)drySulk=true;tl.push(`t${p.t.toFixed(1)} stock${p.stock}`);}prevHearts=p.hearts;}
   await page.waitForSelector("#overlay:not([hidden]) #retry",{timeout:60000}).catch(()=>{});
   const card=await page.textContent("#overlay").catch(()=>""),said=/tray ran empty/.test(card),sulkedOut=/sulked/.test(card);
   check("P4 the empty-tray hint appears when a fish sulked with the tray kept empty",said&&sulkedOut&&tl.length>0&&said===drySulk,`sulks at ${tl.join(", ")}; hint=${said?"tray":"waste"}`);
  await ctx.close();}
 // A failed Day or Daily Tide run is neither saved as a best nor called "New best!".
 {const ctx=await browser.newContext({viewport:{width:1280,height:900}}),page=await ctx.newPage();
  await ctx.addInitScript(()=>{if(sessionStorage.getItem("seeded"))return;sessionStorage.setItem("seeded","1");
   localStorage.setItem("mwvip:mw:pocket-aquarium:journey-v1",JSON.stringify({v:1,days:{1:{stars:1,best:0},2:{stars:1,best:5},3:{stars:1,best:0}},open:0,daily:{date:"",best:0},met:[]}));});
  await page.goto(page0+"?pa_mode=classic&lang=en&pa_debug=1&pa_pace=0&pa_speed=8",{waitUntil:"load"});await page.waitForTimeout(800);
  // Score a few feeds (so the run beats the saved best), then stop feeding and let the run fail.
  const runFail=async sel=>{await page.locator(sel).first().click();const sea=await page.locator("#sea").boundingBox();
   for(let fed=0,until=Date.now()+15000;fed<3&&Date.now()<until;){const p=await page.evaluate(()=>window.__PA_DEBUG__.peek());if(!p||p.state!=="playing")break;
    const f=p.fish.find(f=>f.hunger>=0&&f.sulk<=0);if(f){await page.keyboard.press(String(f.want+1));await page.mouse.click(sea.x+f.x,sea.y+Math.max(20,f.y-14));await page.waitForTimeout(250);const q=await page.evaluate(()=>window.__PA_DEBUG__.peek());if(q&&q.fed>p.fed)fed++;}else await page.waitForTimeout(40);}
   const scored=await page.evaluate(()=>window.__PA_DEBUG__.peek()?.score||0);
   await page.waitForSelector("#overlay:not([hidden]) #retry",{timeout:90000});
   return {scored,card:await page.textContent("#overlay"),save:await page.evaluate(()=>window.__PA_DEBUG__.save())};};
  const day=await runFail("#overlay .day >> nth=1");
  check("a failed day keeps its old best and says no New best",day.scored>5&&!/New best/.test(day.card)&&day.save.days["2"].best===5&&/sulked|murky|Not enough/.test(day.card),`scored ${day.scored}, saved best=${day.save.days["2"].best}`);
  await page.click("#toMap");
  const daily=await runFail("#dailyBtn");
  check("a failed Daily Tide is not recorded or called New best",daily.scored>0&&!/New best/.test(daily.card)&&!(daily.save.daily.best>0)&&/sulked|murky/.test(daily.card),`scored ${daily.scored}, saved daily best=${daily.save.daily.best}`);
  await ctx.close();}
 // P15: no emoji or symbol glyphs that turn into boxes without an emoji font; picture slots wait for commissioned art.
 // P14: each hunger bubble has its food's key number beside it, matching the number on the food button.
 {const ctx=await browser.newContext({viewport:{width:1280,height:900}}),page=await ctx.newPage();
  await page.goto(page0+"?pa_mode=classic&lang=en&pa_debug=1&pa_pace=0",{waitUntil:"load"});await page.waitForTimeout(600);
  // The settings row (.mw-mini-aqua-top) is the public trial's own and may show exactly its glyphs (♫ ♪ ◖)) ◖ ↗); the public scripts'
  // duplicate music/sound controls in the header stay hidden (display:none, as in the public trial) and are not counted. Everything else: no glyphs.
  const menu=await page.evaluate(()=>{const re=/[\u2600-\u27BF\u2B00-\u2BFF\u25A0-\u25FF\u{1F300}-\u{1FAFF}]/gu,rowRe=/[\u2190-\u21FF\u2600-\u27BF\u2B00-\u2BFF\u25A0-\u25FF\u{1F300}-\u{1FAFF}]/gu;
   const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let out="",row="";
   for(let n;(n=w.nextNode());){const e=n.parentElement;if(e.closest(".mw-mini-aqua-top")){row+=n.data;continue;}const dup=e.closest("[data-mw-audio],[data-mw-music]");if(dup&&!dup.checkVisibility())continue;out+=n.data;}
   const rowSym=(row.match(rowRe)||[]).filter(c=>!"♫♪◖↗".includes(c));
   return {sym:(out.match(re)||[""])[0]+rowSym.join(""),picture:(()=>{const f=document.querySelector("#overlay .fish-icon");return !f?"empty":f.children.length===1&&f.firstElementChild.matches("img[src]")&&!f.textContent.trim()?"image":"drawn";})(),hearts:document.querySelector("#hearts").textContent};});
  check("P15 no emoji or symbol glyph in the page outside the public settings row (which has only the public glyphs), hearts as words, menu picture slot empty or a commissioned image",!menu.sym&&menu.hearts==="3/3"&&menu.picture!=="drawn",JSON.stringify(menu));
  {const PUB="http://public.mw.test",pctx=await browser.newContext({viewport:{width:1280,height:900}});
   await pctx.route("**/*",route=>{const u=new URL(route.request().url());if(u.origin!==PUB)return route.abort();let f="public"+decodeURIComponent(u.pathname);if(f.endsWith("/"))f+="index.html";
    return fs.existsSync(f)&&fs.statSync(f).isFile()?route.fulfill({path:f}):route.fulfill({status:404,body:""});});
   const pub=await pctx.newPage();await pub.goto(PUB+"/pocket-aquarium/?lang=en",{waitUntil:"load"});await pub.waitForTimeout(1500);
   const row=p=>p.evaluate(()=>[...document.querySelectorAll(".mw-mini-aqua-top #mw-game-settings button")].map(b=>b.textContent+"|"+b.getAttribute("aria-label")).join(" "));
   const [a,b]=[await row(page),await row(pub)];await pctx.close();
   check("P15 the settings row matches the public trial's row (glyphs and names)",!!a&&a===b,`vip=${a} public=${b}`);}
  // P14: each food button shows its key number, the same number written beside the hungry fish's bubble.
  const keys=await page.evaluate(()=>[...document.querySelectorAll(".food .shortcut")].map(e=>getComputedStyle(e).display!=="none"?e.textContent:""));
  check("P14 food buttons show their numbers 1, 2, 3",keys.join()==="1,2,3",keys.join());
  // Touch targets: every visible button and link on the menu is at least 44 px tall.
  const small=await page.evaluate(()=>[...document.querySelectorAll("button,a")].filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&b.height>0&&b.height<44;}).map(e=>(e.id||e.className)+":"+Math.round(e.getBoundingClientRect().height)));
  check("touch targets on the menu are at least 44 px tall",!small.length,small.slice(0,4).join(", "));
  await page.click("#start");
  const seen=await page.waitForFunction(()=>{const p=window.__PA_DEBUG__.peek();const f=p?.fish.find(f=>f.wait<=0&&f.x<p.W-60);if(!f)return false;
   const c=document.querySelector("#sea"),k=c.width/c.clientWidth,n=Math.round(12*k),d=c.getContext("2d").getImageData(Math.round((f.x+28)*k)-n/2,Math.round((f.y-f.size-18)*k)-n/2,n,n).data;
   let white=0;for(let i=0;i<d.length;i+=4)if(d[i]>235&&d[i+1]>235&&d[i+2]>235)white++;return white>=6?{kind:f.kind,white}:false;},null,{timeout:20000,polling:16}).then(h=>h.jsonValue()).catch(()=>null);
  check("P14 a hungry fish has its food number written beside its bubble",!!seen,JSON.stringify(seen));
  await ctx.close();}
 // P18: with reduced motion the original art holds one frame (the top strip has rays and bubbles but no fish).
 for(const motion of ["reduce","no-preference"]){const ctx=await browser.newContext({viewport:{width:1280,height:900},reducedMotion:motion}),page=await ctx.newPage();
  await page.goto(page0+"?pa_mode=classic&lang=en",{waitUntil:"load"});await page.waitForTimeout(800);
  const strip=()=>page.evaluate(()=>{const c=document.querySelector("#sea"),k=c.width/c.clientWidth;return Array.from(c.getContext("2d").getImageData(0,0,c.width,Math.round(40*k)).data).join(",");});
  const a=await strip();await page.waitForTimeout(700);const b=await strip();
  check(`P18 ${motion}: the art ${motion==="reduce"?"holds still":"keeps moving"}`,motion==="reduce"?a===b:a!==b);
  await ctx.close();}
 // The play screen (tank, coach line, food tray and stock line) fits on common phone screens, down to 320x460, without scrolling; touch targets hold at 320.
 for(const [w,h] of [[320,460],[320,568],[360,640],[390,664],[1280,900]]){const ctx=await browser.newContext({viewport:{width:w,height:h},hasTouch:w<500,isMobile:w<500}),page=await ctx.newPage();
  await page.goto(page0+"?pa_mode=classic&lang=en&pa_debug=1&pa_pace=0&pa_speed=3",{waitUntil:"load"});await page.waitForTimeout(700);
  const small=await page.evaluate(()=>[...document.querySelectorAll("button,a")].filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&b.height>0&&b.height<44;}).map(e=>(e.id||e.className)+":"+Math.round(e.getBoundingClientRect().height)));
  // Measured over the first seconds of a new player's Day 1, while the longest coach lines (tutorial) are showing.
  await page.evaluate(()=>document.querySelector("#start").click());const fit={under:0,h:0,dock:0,tank:0,scroll:0};
  for(let i=0;i<40;i++){const m=await page.evaluate(()=>({under:Math.round(document.querySelector(".under").getBoundingClientRect().bottom),h:innerHeight,dock:Math.round(document.querySelector(".pa-top").getBoundingClientRect().height),coach:document.querySelector("#coach").getBoundingClientRect().height,tank:Math.round(document.querySelector("#tank").getBoundingClientRect().height),scroll:Math.round(scrollY)}));if(m.under>fit.under)Object.assign(fit,m);await page.waitForTimeout(150);}
  // The tank keeps at least 200 px so the swim band (66 px top, 52 px bottom) still has room for a full-size fish and its bubble.
  check(`${w}x${h} play screen fits without scrolling, tank at least 200 px, buttons at least 44 px`,fit.under<=fit.h&&fit.scroll===0&&fit.tank>=200&&!small.length,JSON.stringify(fit)+(small.length?" small: "+small.slice(0,3).join(", "):""));
  await ctx.close();}
 // Restart confirm opened from the pause card goes back to the pause card on "Keep playing".
 {const ctx=await browser.newContext({viewport:{width:1280,height:900}}),page=await ctx.newPage();
  await page.goto(page0+"?pa_mode=classic&lang=en",{waitUntil:"load"});await page.waitForTimeout(600);await page.click("#start");await page.waitForTimeout(300);
  await page.keyboard.press("p");await page.click("#restart");await page.click("#restart");await page.locator("#overlay .ghost").click();await page.waitForTimeout(100);
  check("P8 Keep playing from a paused restart (Restart tapped twice) returns to the pause card",await page.locator("#resume").isVisible(),"");await ctx.close();}
 // Day 12 on a 320 px phone: the crowded tank gives hungry fish more patience; desktop and 390 tanks keep the normal rule.
 {const pat={};for(const [view,vp] of [["320",{width:320,height:640}],["390",{width:390,height:844}],["desktop",{width:1280,height:900}]]){
  const ctx=await browser.newContext({viewport:vp,hasTouch:view!=="desktop",isMobile:view!=="desktop"}),page=await ctx.newPage();
  await ctx.addInitScript(()=>{const days={};for(let i=1;i<12;i++)days[i]={stars:1,best:0};localStorage.setItem("mwvip:mw:pocket-aquarium:journey-v1",JSON.stringify({v:1,days,open:0,daily:{date:"",best:0},met:[]}));});
  await page.goto(page0+"?pa_mode=classic&lang=en&pa_debug=1&pa_pace=0",{waitUntil:"load"});await page.waitForTimeout(500);
  await page.evaluate(()=>document.querySelectorAll("#overlay .day")[11].click());await page.waitForTimeout(300);
  pat[view]=await page.evaluate(()=>window.__PA_DEBUG__.peek().patience);await ctx.close();}
  check("Day 12 patience: 320 crowded tank gets more, roomy 390x844 stays near 1, desktop keeps 1",pat["320"]>=1.5&&pat["390"]<1.1&&pat.desktop===1,JSON.stringify(pat));
  // Daily Tide is the same tide for everyone: patience 1 even on a crowded phone tank.
  const ctx=await browser.newContext({viewport:{width:320,height:640},hasTouch:true,isMobile:true}),page=await ctx.newPage();
  await ctx.addInitScript(()=>{const days={};for(let i=1;i<12;i++)days[i]={stars:1,best:0};localStorage.setItem("mwvip:mw:pocket-aquarium:journey-v1",JSON.stringify({v:1,days,open:0,daily:{date:"",best:0},met:[]}));});
  await page.goto(page0+"?pa_mode=classic&lang=en&pa_debug=1&pa_pace=0",{waitUntil:"load"});await page.waitForTimeout(500);await page.evaluate(()=>document.querySelector("#dailyBtn").click());await page.waitForTimeout(300);
  const dp=await page.evaluate(()=>window.__PA_DEBUG__.peek().patience);check("Daily Tide patience stays 1 on a 320 phone",dp===1,"patience="+dp);await ctx.close();}
 // A hostile save loads without errors and keeps its good fields.
 const ctx=await browser.newContext({viewport:{width:1280,height:900}}),page=await ctx.newPage(),errors=[];
 page.on("pageerror",e=>errors.push(String(e)));
 await ctx.addInitScript(()=>{if(sessionStorage.getItem("seeded"))return;sessionStorage.setItem("seeded","1");
  localStorage.setItem("mwvip:mw:pocket-aquarium:journey-v1",'{"v":1,"days":{"1":{"stars":{"toString":1},"best":"x"},"2":{"stars":3,"best":"Infinity"},"3":"junk"},"open":"Infinity","daily":{"date":{"toString":1},"best":"NaN"},"met":["orange","<b>x</b>",null]}');
  localStorage.setItem("mwvip:mw:pocket-aquarium:best-v2","Infinity");});
 await page.goto(page0+"?pa_mode=classic&lang=en&pa_debug=1&pa_pace=0",{waitUntil:"load"});await page.waitForTimeout(800);
 const saved=await page.evaluate(()=>window.__PA_DEBUG__.save());const shown=await page.textContent("#best");
 check("hostile save loads, keeps good days and shows finite bests",!errors.length&&saved.days?.["2"]?.stars===3&&saved.met.join()==="orange"&&shown==="0",
  `errors=${errors.length} day2=${JSON.stringify(saved.days?.["2"])} best=${shown}`);
 await ctx.close();
}finally{await browser.close();}
const failed=results.filter(r=>!r.ok);
console.log(results.length+" checks, "+failed.length+" failed");
if(failed.length)process.exitCode=1;
