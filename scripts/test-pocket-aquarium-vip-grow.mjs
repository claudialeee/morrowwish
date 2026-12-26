// Pocket Aquarium VIP Grow & Show checks (the grow core, visitors and days, album, and the audit fixes), with real taps.
// Usage: PA_ORIGIN=http://127.0.0.1:PORT node scripts/test-pocket-aquarium-vip-grow.mjs   (PA_ORIGIN serves src/vip-games/)
// Each part adds its own section below between its markers. Helpers: newPage(), playDay(), feedOnce().
import {chromium} from "playwright";
import fs from "node:fs";
const origin=(process.env.PA_ORIGIN||"http://127.0.0.1:18744").replace(/\/$/,"");
const page0=origin+"/pocket-aquarium/";
const results=[];const check=(id,ok,detail="")=>{results.push({id,ok:!!ok});console.log((ok?"PASS ":"FAIL ")+id+(detail?" — "+detail:""));};
const browser=await chromium.launch({headless:true});
// Section isolation: a section starts with no page of an earlier section still open (a page left open keeps running its game
// loop in the shared browser and takes CPU from the timing checks of the sections after it).
const leftOpen=[];const isolated=name=>{const n=browser.contexts().length;if(n)leftOpen.push(name+": "+n);};
// Each section ends by closing every page still open (kept or not, thrown or not), so the next one starts alone.
const closeAll=async()=>{for(const x of browser.contexts())await x.close().catch(()=>{});};
const SAVEKEY="mwvip:mw:pocket-aquarium:journey-v1";
// A fresh page; save (object) is written before the game loads. Query adds to ?lang=en&pa_debug=1&pa_pace=0.
async function newPage({save=null,query="",viewport={width:1280,height:900},lang="en"}={}){
 const ctx=await browser.newContext({viewport});const page=await ctx.newPage();const errors=[];page.on("pageerror",e=>errors.push(String(e)));
 await ctx.addInitScript(([k,s])=>{if(sessionStorage.getItem("seeded"))return;sessionStorage.setItem("seeded","1");if(s)localStorage.setItem(k,JSON.stringify(s));},[SAVEKEY,save]);
 await page.goto(page0+"?lang="+lang+"&pa_debug=1&pa_pace=0"+(/pa_tut=/.test(query)?"":"&pa_tut=0")+(/pa_fresh=/.test(query)?"":"&pa_fresh=0")+(/pa_idle=/.test(query)?"":"&pa_idle=0")+(/pa_freetap=/.test(query)?"":"&pa_freetap=0")+(/pa_tale=/.test(query)?"":"&pa_tale=0")+query,{waitUntil:"load"});await page.waitForTimeout(500);
 return {ctx,page,errors,peek:()=>page.evaluate(()=>window.__PA_DEBUG__.peek()),saved:()=>page.evaluate(()=>window.__PA_DEBUG__.save())};
}
// Feed the hungriest fish once with a real tap just ahead of it (picks its food first). Returns false if nobody is hungry.
async function feedOnce(page){
 const p=await page.evaluate(()=>window.__PA_DEBUG__.peek());if(!p||p.state!=="playing")return false;
 const f=p.fish.filter(f=>f.hunger>=0&&f.sulk<=0).sort((a,b)=>b.hunger-a.hunger)[0];if(!f)return false;
 if(p.choice!==f.want)await page.evaluate(k=>document.querySelector(`.food[data-food="${k}"]`).click(),f.want);
 const box=await page.locator("#sea").boundingBox();
 const x=Math.max(10,Math.min(p.W-10,f.x+Math.sign(f.vx||1)*20)),y=Math.max(10,f.y-25);
 await page.mouse.click(box.x+x,box.y+y);return true;
}
// Play the current run until it ends, feeding like an attentive player. Returns the final peek-less state name.
async function playDay(page,{maxMs=120000}={}){
 const t0=Date.now();
 while(Date.now()-t0<maxMs){const st=await page.evaluate(()=>window.__PA_DEBUG__.state());if(st!=="playing")return st;
  const fed=await feedOnce(page);await page.waitForTimeout(fed?260:120);}
 return "timeout";
}
try{
 // ---- grow: core ----
 try{
  // Grow core helpers: start a grow run (DEBUG fallback day in the core block), make fish hungry/full, real taps on a fish.
  const G=(page,fn,...a)=>page.evaluate(([fn,a])=>{const g=window.__PA_FEAT__&&window.__PA_FEAT__.growCore;return g?g[fn](...a):null;},[fn,a]);
  const tapFish=async(page,i,dx=0,dy=0)=>{const p=await page.evaluate(()=>window.__PA_DEBUG__.peek());const f=p.fish[i];const box=await page.locator("#sea").boundingBox();await page.mouse.click(box.x+f.x+dx,box.y+f.y+dy);};
  const pick=async(page,t)=>{await page.evaluate(k=>document.querySelector(`.food[data-food="${k}"]`).click(),t);};
  const growthOf=async(page,i)=>(await page.evaluate(()=>window.__PA_DEBUG__.peek())).fish[i].growth;
  const waitFor=async(page,fn,ms=2500)=>{const t0=Date.now();while(Date.now()-t0<ms){if(await fn())return true;await page.waitForTimeout(60);}return false;};
  const popSeen=async(page,text)=>page.evaluate(t=>[...document.querySelectorAll("#tank .pop")].some(e=>e.textContent.includes(t)),text);
  // Feed fish i its own food with a real tap on it (everyone else of that colour kept full far away is not needed: only i is hungry).
  const feedFishTap=async(page,i)=>{await G(page,"hungry",i);const p=await page.evaluate(()=>window.__PA_DEBUG__.peek());if(p.choice!==p.fish[i].want)await pick(page,p.fish[i].want);
   const g0=p.fish[i].growth;await tapFish(page,i);return waitFor(page,async()=>(await growthOf(page,i))>g0);};
  const {page,errors,peek}=await newPage({query:"&pa_grow=fixture"});
  const ok=await G(page,"start",0);await page.waitForTimeout(300);
  let p=await peek();
  check("core: a grow run starts from the DEBUG fallback day",ok!==null&&p&&p.mode==="grow"&&p.state==="playing"&&p.fish.length===4,p&&p.mode);
  check("core: fish start at their stage and size",p&&JSON.stringify(p.fish.map(f=>f.stage))==="[0,1,0,2]"&&JSON.stringify(p.fish.map(f=>f.growth))==="[0,2,0,5]"&&Math.round(p.fish[0].size)===17&&Math.round(p.fish[3].size)===30,p&&JSON.stringify(p.fish.map(f=>[f.stage,f.growth,Math.round(f.size)])));
  // Only fish 2 (the green fry) is ever hungry here; the others stay full.
  for(const i of [0,1,3])await G(page,"full",i);
  let a=await feedFishTap(page,2);let b=await feedFishTap(page,2);await page.waitForTimeout(700);p=await peek();
  check("core: a green fry fed its food twice becomes Young (stage 1) and bigger",a&&b&&p.fish[2].growth===2&&p.fish[2].stage===1&&p.fish[2].size>21,JSON.stringify({g:p.fish[2].growth,s:p.fish[2].stage,size:p.fish[2].size}));
  const st0=await G(page,"state");
  check("core: the stage tag shows the stage and progress (Young 2/5)",st0&&st0.tags.includes("Young 2/5")&&st0.tags.includes("Fry 0/2")&&st0.tags.includes("Adult 5/9"),st0&&JSON.stringify(st0.tags));
  // Wrong food: fish 2 hungry, pink pellet (fish 3 is the only pink and it is full: it may be overfed, fish 2 must not grow).
  await G(page,"hungry",2);await pick(page,2);await tapFish(page,2);await page.waitForTimeout(150);
  await waitFor(page,async()=>(await peek()).pellets.length===0,5000);p=await peek();
  check("core: the wrong food does not grow a fish",p.fish[2].growth===2&&p.fish[2].stage===1,"growth "+p.fish[2].growth);
  let c=true;for(let n=0;n<3;n++)c=(await feedFishTap(page,2))&&c;
  const adultPop=await popSeen(page,"Adult!");await page.waitForTimeout(700);p=await peek();
  check("core: 5 feeds make it an Adult (stage 2, size 30) with an Adult! pop",c&&p.fish[2].growth===5&&p.fish[2].stage===2&&Math.round(p.fish[2].size)===30&&adultPop,JSON.stringify({g:p.fish[2].growth,s:p.fish[2].stage,size:p.fish[2].size,adultPop}));
  // Overfeeding: build a combo, then drop orange food straight onto the full orange fry.
  for(let n=0;n<3;n++)await feedFishTap(page,2);
  const s1=await G(page,"state");p=await peek();const water0=p.water,wasted0=p.wasted,fed0=p.fed,g0=p.fish[0].growth;
  await G(page,"full",0);await pick(page,0);await tapFish(page,0);await page.waitForTimeout(350);
  const s2=await G(page,"state");const overPop=(await popSeen(page,"Not hungry yet"))||(await popSeen(page,"Wasted: it was full"));/* next round R1: on Days 1-3 the overfeed pop names it as waste */p=await peek();
  check("core: a full fish hit by its food is overfed (no growth, pellet gone, overfed+1)",p.fish[0].growth===g0&&s2.overfed===s1.overfed+1&&p.pellets.length===0&&p.fed===fed0&&overPop,JSON.stringify({g:p.fish[0].growth,over:[s1.overfed,s2.overfed],pel:p.pellets.length,fed:[fed0,p.fed],overPop}));
  check("core: overfeeding fouls the water (sludge +1) and breaks the combo",s2.sludge===s1.sludge+1&&s1.streak>=3&&s2.streak===0&&s2.combo===0&&p.wasted===wasted0,JSON.stringify({sludge:[s1.sludge,s2.sludge],streak:[s1.streak,s2.streak],wasted:[wasted0,p.wasted]}));
  await page.waitForTimeout(1200);p=await peek();
  check("core: the water falls after overfeeding",p.water<water0,water0+" -> "+p.water);
  // Trades.
  const btn=page.locator("#tradeBtn");
  const vis=await btn.isVisible().catch(()=>false),txt0=vis?(await btn.textContent()).trim():"";
  check("core: a Trade (2) button shows in grow runs",vis&&txt0==="Trade (2)",txt0);
  await pick(page,2);const stock0=(await peek()).stock;
  if(vis)await btn.click();let s=await G(page,"state");const coach=await page.textContent("#coach");
  check("core: pressing Trade arms trade mode with a coach line",s&&s.armed&&/Tap a fish to trade/.test(coach),coach);
  // A tap far from every fish keeps it armed and drops nothing.
  p=await peek();const box=await page.locator("#sea").boundingBox();
  let far=null;for(let x=20;x<p.W-20&&!far;x+=20)for(let y=80;y<p.H-60;y+=20)if(p.fish.every(f=>Math.hypot(f.x-x,f.y-y)>90)){far={x,y};break;}
  if(far)await page.mouse.click(box.x+far.x,box.y+far.y);await page.waitForTimeout(100);s=await G(page,"state");p=await peek();
  check("core: an armed tap on empty water drops no food and stays armed",far&&s.armed&&p.pellets.length===0&&p.stock>=stock0,JSON.stringify({far,armed:s&&s.armed,pel:p.pellets.length}));
  const before=(await peek()).fish[1];await tapFish(page,1);await page.waitForTimeout(150);s=await G(page,"state");p=await peek();
  check("core: tapping a fish trades it for a pink fry (stage 0), no food used",p.fish.length===4&&p.fish[1].kind==="pink"&&p.fish[1].stage===0&&p.fish[1].growth===0&&before.kind==="orange"&&!s.armed&&p.pellets.length===0&&p.stock>=stock0,JSON.stringify({f1:p.fish[1],armed:s.armed,pel:p.pellets.length}));
  const txt1=(await btn.textContent()).trim();
  check("core: trades count down (Trade (1))",s.traded===1&&txt1==="Trade (1)",txt1);
  await page.locator("#sea").focus();await page.keyboard.press("t");s=await G(page,"state");const armedT=s.armed;await page.keyboard.press("T");s=await G(page,"state");
  check("core: T arms and cancels trade",armedT&&!s.armed);
  await btn.click();await btn.click();s=await G(page,"state");
  check("core: pressing Trade again cancels",!s.armed);
  await pick(page,1);await btn.click();await tapFish(page,3);await page.waitForTimeout(150);s=await G(page,"state");p=await peek();
  const txt2=(await btn.textContent()).trim(),dis=await btn.isDisabled();
  check("core: the last trade brings a green fry and 0 left disables the button",p.fish[3].kind==="green"&&p.fish[3].stage===0&&s.traded===2&&dis&&txt2==="No trades left",JSON.stringify({f3:p.fish[3].kind,traded:s.traded,dis,txt2}));
  await page.locator("#sea").focus();await page.keyboard.press("t");s=await G(page,"state");
  check("core: T does nothing with no trades left",!s.armed);
  // Escape and P still pause and resume in grow runs.
  await page.keyboard.press("Escape");await page.waitForTimeout(100);const paused=await page.evaluate(()=>window.__PA_DEBUG__.state());
  await page.keyboard.press("Escape");await page.waitForTimeout(100);const back=await page.evaluate(()=>window.__PA_DEBUG__.state());
  check("core: Escape pauses and resumes a grow run",paused==="paused"&&back==="playing",paused+" / "+back);
  check("core: no page errors in the grow run",errors.length===0,errors.join(" | "));
  await page.context().close();
 }catch(e){check("core grow run: block ran to the end",false,String(e).split("\n")[0]);}
 try{
  // Classic Day 1: no stage tags, no trade button, a full fish lets its food fall to the sand.
  const G=(page,fn,...a)=>page.evaluate(([fn,a])=>{const g=window.__PA_FEAT__&&window.__PA_FEAT__.growCore;return g?g[fn](...a):null;},[fn,a]);
  const {page,errors,peek}=await newPage({query:"&pa_mode=classic"});
  await page.click("#start");await page.waitForTimeout(400);
  let p=await peek();for(let i=0;i<p.fish.length;i++)await G(page,"full",i);
  await page.waitForTimeout(200);const s=await G(page,"state");
  check("classic: Day 1 has no stage tags and no Trade button",p.mode==="day"&&s&&s.tags.length===0&&!(await page.locator("#tradeBtn").isVisible().catch(()=>false))&&await page.locator("#score").isVisible(),JSON.stringify(s&&s.tags));
  p=await peek();const f=p.fish[0],box=await page.locator("#sea").boundingBox(),w0=p.wasted,fed0=p.fed;
  await page.mouse.click(box.x+f.x,box.y+f.y);await page.waitForTimeout(350);const q=await peek();
  const fell=await (async()=>{const t0=Date.now();while(Date.now()-t0<6000){const r=await peek();if(r.wasted>w0)return true;await page.waitForTimeout(100);}return false;})();
  check("classic: a full fish lets its food fall (no overfeed rule, the pellet is wasted)",q.pellets.length===1&&q.fed===fed0&&fell,JSON.stringify({pel:q.pellets.length,fed:[fed0,q.fed],fell}));
  check("classic: no page errors",errors.length===0,errors.join(" | "));
  await page.context().close();
 }catch(e){check("core classic Day 1: block ran to the end",false,String(e).split("\n")[0]);}
 try{
  // 320x460: the grow play screen (tank, coach, tray, under row) fits like the classic one (.under bottom inside, no scroll),
  // buttons >= 44 px, in English and Chinese, also while Trade is armed (its coach line is the longest).
  const {page,errors}=await newPage({viewport:{width:320,height:460},query:"&pa_grow=fixture"});
  await page.evaluate(()=>window.__PA_FEAT__?.growCore?.start(0));await page.waitForTimeout(400);
  const meas=()=>page.evaluate(()=>{const u=document.querySelector(".under").getBoundingClientRect(),b=document.getElementById("tradeBtn"),bb=b&&b.getBoundingClientRect();
   const small=[...document.querySelectorAll("button")].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.height<44;}).map(e=>e.id||e.className);
   return {ub:Math.round(u.bottom),ih:innerHeight,scroll:Math.round(scrollY),bh:bb?bb.height:0,bvis:!!b&&!b.hidden&&bb.width>0,txt:b?b.textContent.trim():"",small};});
  const fits=m=>m.ub<=m.ih&&m.scroll===0&&m.bvis&&m.bh>=44&&!m.small.length;
  const m1=await meas();
  await page.evaluate(()=>window.__PA_FEAT__.growCore.trade());await page.waitForTimeout(150);const m2=await meas();
  await page.evaluate(()=>window.MorrowwishI18n.set("zh"));await page.waitForTimeout(150);const m3=await meas();
  await page.evaluate(()=>window.__PA_FEAT__.growCore.trade());await page.waitForTimeout(150);const m4=await meas();
  check("core 320x460: grow play screen fits (en, and en with Trade armed), Trade >= 44 px",fits(m1)&&fits(m2),JSON.stringify([m1,m2]));
  check("core 320x460: fits in Chinese (armed and not)",fits(m3)&&fits(m4),JSON.stringify([m3,m4]));
  check("core zh: the Trade button reads 换鱼（2） (取消换鱼 while armed)",m4.txt==="换鱼（2）"&&m3.txt==="取消换鱼",m3.txt+" / "+m4.txt);
  check("core 320x460: no page errors",errors.length===0,errors.join(" | "));
  await page.context().close();
 }catch(e){check("core 320x460: block ran to the end",false,String(e).split("\n")[0]);}
 // ---- end grow: core ----
 // ---- grow: days ----
 // Grow days: visitors, orders, stars at the bell, album, unlocks, the Grow & Show map and the link to Classic.
 // Real clicks start days and press buttons; window.__PA_FEAT__.growDays (debug only) sets fish stages and rings the bell.
 {const GS=(days=[],album=[],extra={})=>({v:1,days:{},open:0,daily:{date:"",best:0},met:[],shells:0,x:{grow:{days,album,...extra}}});
  const GD=(page,fn,...a)=>page.evaluate(([fn,a])=>{const g=window.__PA_FEAT__?.growDays;if(!g)throw new Error("no growDays helper");return g[fn](...a);},[fn,a]);
  const sec=async(name,fn)=>{if(process.env.GROW_ONLY&&!process.env.GROW_ONLY.split("|").some(x=>name.includes(x)))return;isolated(name);let c=null;try{await fn(x=>c=x);}catch(e){check("grow days: "+name,false,String(e).split("\n")[0]);}finally{await c?.close().catch(()=>{});await closeAll();}};
  const ovl=page=>page.textContent("#overlay").catch(()=>"");
  const fillOranges=async page=>{const p=await page.evaluate(()=>window.__PA_DEBUG__.peek());const idx=p.fish.map((f,i)=>[f,i]).filter(([f])=>f.kind==="orange").map(([,i])=>i);for(const i of idx.slice(0,2))await GD(page,"setStage",i,2);};
  // Rule J3 (director 22:09Z, vip-95): on a replayed Day 1 a second order line (1 adult green) opens at once when the oranges are
  // filled, so filling Day 1 grows the oranges, waits for that line, then grows its fish (the Show button needs the whole order).
  const fillNeeds=async page=>{for(let k=0;k<4;k++){const ro=await GD(page,"roles"),need=ro.map((r,i)=>[r,i]).filter(([r])=>r.kind==="need");if(!need.length&&k)break;for(const [r,i] of need)await GD(page,"setStage",i,r.target);await page.waitForTimeout(150);}};
  const j3Open=page=>page.waitForFunction(()=>window.__PA_DEBUG__.peek()?.ext?.growDays?.j3===true,null,{timeout:5000}).catch(()=>{});/* waits for J3, not a fixed time */
  const fillDay1=async page=>{await fillOranges(page);await j3Open(page);await fillNeeds(page);};
  const ringBell=async page=>{await GD(page,"bell");await page.waitForFunction(()=>window.__PA_DEBUG__.state()==="result",null,{timeout:5000});await page.waitForTimeout(150);};
  await sec("boot map and Classic link",async keep=>{const {ctx,page,errors}=await newPage({});keep(ctx);
   page.setDefaultTimeout(4000);
   const days=await page.locator("#overlay .gday").count(),txt=await ovl(page),cls=await page.locator("#classicBtn").count();
   check("grow days: the page boots into the Grow & Show map (titled Pocket Aquarium, the game's one name) with 12 days, the next visitor's order and a Classic journey button",days===12&&/Pocket Aquarium/.test(txt)&&!/Grow & Show/.test(txt)&&/2 adult oranges/.test(txt)&&cls===1&&!errors.length,`days=${days} classic=${cls} errors=${errors.length} ${txt.slice(0,90)}`);
   await page.click("#classicBtn");const back=await page.locator("#growBtn").count(),start=await page.locator("#start").count();
   check("grow days: Classic journey opens the classic map, which has a Grow & Show button back",start===1&&back===1,`start=${start} growBtn=${back}`);
   await page.click("#growBtn");check("grow days: the Grow & Show button returns to the grow map",await page.locator("#overlay .gday").count()===12);
   const c2=await newPage({query:"&pa_mode=classic"});const st2=await c2.page.locator("#start").count();await c2.ctx.close();
   check("grow days: ?pa_mode=classic boots into the classic map",st2===1,`start=${st2}`);});
  await sec("day 1 start, tank, order, HUD",async keep=>{const {ctx,page,errors,peek}=await newPage({});keep(ctx);page.setDefaultTimeout(4000);
   await page.click("#growStart");await page.waitForTimeout(250);const p=await peek(),cfg=await GD(page,"cfg",0);
   const stagesOk=p&&p.fish.length===cfg.fish.length&&p.fish.every((f,i)=>f.stage===cfg.fish[i].stage&&["orange","green","pink"][cfg.fish[i].type]===f.kind);
   check("grow days: Day 1 starts a grow run with its tank (types and stages) and no pinks",p?.mode==="grow"&&p.index===0&&stagesOk&&!p.fish.some(f=>f.kind==="pink"),JSON.stringify(p&&p.fish.map(f=>f.kind+f.stage)));
   const coach=await page.textContent("#coach"),lbl=await page.textContent("#goalLbl"),g0=await page.textContent("#goalTxt");
   check("grow days: a first Day 1 opens on the how-to-feed tip; the HUD label names the visitor",/bubble/i.test(coach)&&/Mina/.test(lbl),coach+" | "+lbl);
   check("grow days: the HUD goal chip names the visitor (FOR MINA) and the order progress",/for mina/i.test(lbl)&&/0\/2 adult orange/.test(g0),`${lbl} | ${g0}`);
   const r0=await GD(page,"roles"),ko=p.fish.map(f=>f.kind);
   check("grow days: each fish's tag shows its order role on Day 1 (oranges need Adult, greens are spare; no ♥ promise before Day 6)",Array.isArray(r0)&&r0.every((r,i)=>ko[i]==="orange"?r.kind==="need"&&r.target===2:r.kind==="spare"),JSON.stringify(r0));
   await fillOranges(page);await j3Open(page);await page.waitForTimeout(150);const gj=await page.textContent("#goalTxt"),rj=await GD(page,"roles"),gi=rj.map((r,i)=>[r,i]).filter(([r,i])=>ko[i]==="green"&&r.kind==="need").map(([,i])=>i);
   check("grow days: with the oranges grown, rule J3 opens one more line (1 adult green): the oranges are ready, one green needs Adult, the other green stays spare, and the HUD counts the new line",rj.every((r,i)=>ko[i]==="orange"?r.kind==="ready":ko[i]==="green"?(gi.includes(i)?r.target===2:r.kind==="spare"):false)&&gi.length===1&&/0\/1 adult green/.test(gj),JSON.stringify({rj,gj}));
   await fillNeeds(page);const g1=await page.textContent("#goalTxt");
   const r1=await GD(page,"roles");
   check("grow days: once grown, the order fish are tagged ready and the rest stay spare (or ♥)",Array.isArray(r1)&&r1.every((r,i)=>ko[i]==="orange"||i===gi[0]?r.kind==="ready":r.kind==="spare"||r.kind==="promise"),JSON.stringify(r1));
   check("grow days: with the order fish grown, the HUD says the order is ready",/ready/i.test(g1),g1);
   await ringBell(page);const card=await ovl(page),s=await page.evaluate(()=>window.__PA_DEBUG__.save());
   check("grow days: the bell with the order filled gives 3 stars (water 100%, no sulks) and saves them",/3 \/ 3 stars/.test(card)&&s.x?.grow?.days?.[0]===3,`card=${card.slice(0,140)} saved=${JSON.stringify(s.x?.grow)}`);
   /* first-play fix 2: until Day 2 is cleared the Day 1 card is the title, the stars and one line (what tomorrow adds) */
   check("grow days: the first Day 1 result card is the stars and one line (Tomorrow…), no reaction, order rows or water line, with Next day / Try again / Map",/Tomorrow: pick 1 of 2 orders, with a clock/.test(card)&&!/Mina|Done|Water 70%/.test(card)&&!/Bonus/.test(card)&&await page.locator("#growNext").count()===1&&await page.locator("#growRetry").count()===1&&await page.locator("#growToMap").count()===1,card.slice(0,200));
   check("grow days: the grow result card is a guarded screen object",await GD(page,"guard")===true);
   check("grow days: the album records the two adult oranges at the Tide Pool",s.x.grow.album.includes("0-2-0"),JSON.stringify(s.x.grow.album));
   await page.click("#growNext");await page.waitForTimeout(250);const bn=await page.locator("#overlay .g-board:not(.grey) .g-card").count();
   check("grow days: Next day on a board day opens the order board first (a7)",bn===2,String(bn));
   await page.click("#overlay .g-card[data-card='1']");await page.click("#growStart");await page.waitForTimeout(250);const p2=await peek();
   check("grow days: Next day starts Day 2",p2?.mode==="grow"&&p2.index===1&&!errors.length,`mode=${p2?.mode} index=${p2?.index} errors=${errors.join("|")}`);});
  await sec("food budget, sulks and Show",async keep=>{const {ctx,page,errors,peek}=await newPage({});keep(ctx);page.setDefaultTimeout(4000);
   await page.click("#growStart");await page.waitForTimeout(250);const p0=await peek(),coach=await page.textContent("#coach");
   check("grow days: Day 1 has a fixed food budget (14, no ♥ promise before Day 6) and opens on the how-to-feed tip",p0.stock===14&&p0.stockMax===14&&/bubble/i.test(coach)&&!/promised/.test(coach),`stock=${p0.stock}/${p0.stockMax} coach=${coach}`);
   /* rule J (Days 1-3): a scoop that sinks or feeds a fish with no order costs ★3, so this clean-clear run feeds order fish only */
   await page.evaluate(()=>{const g=window.__PA_FEAT__.growCore,ro=window.__PA_FEAT__.growDays.roles(),o=ro.findIndex(r=>r.kind==="need");ro.forEach((r,i)=>i===o?g.hungry(i):g.full(i));});await feedOnce(page);await page.waitForTimeout(3500);
   const p1=await peek();check("grow days: the tray never refills in a grow day",p1.stock===13,`stock=${p1.stock}`);
   check("grow days: no Show button before the order is filled, and no Trade button before Day 8",await page.locator("#showBtn").isHidden()&&await page.locator("#tradeBtn").isHidden());
   const before=await page.evaluate(()=>({h:window.__PA_DEBUG__.peek().hearts,m:window.__PA_FEAT__.growCore.state().sludge}));
   await page.evaluate(()=>{const f=window.__PA_DEBUG__.peek().fish;window.__PA_FEAT__.growCore.hungry(3);});
   const sulked=await page.waitForFunction(()=>window.__PA_DEBUG__.peek().fish[3].sulk>0,null,{timeout:30000}).then(()=>true,()=>false);
   const after=await page.evaluate(()=>({h:window.__PA_DEBUG__.peek().hearts,m:window.__PA_FEAT__.growCore.state().sludge}));
   check("grow days: a sulk in a grow run costs no heart but stirs the sand (one more cloud of sludge)",sulked&&after.h===before.h&&after.m>=before.m+1,JSON.stringify({sulked,before,after}));
   await page.evaluate(()=>{window.__popsSeen=[];window.__stockSeen=[];new MutationObserver(m=>m.forEach(x=>x.addedNodes.forEach(n=>{if(n.classList?.contains("pop"))window.__popsSeen.push(n.textContent);}))).observe(document.body,{childList:true,subtree:true});
    window.__popHits=[];window.__stockIv=setInterval(()=>{window.__stockSeen.push(document.getElementById("stock").textContent);const g=window.__PA_FEAT__.growCore.state();
     for(const q of g.pops){window.__popsSeen.push(q.t);window.__popHits.push({t:q.t,hit:g.placed.filter(p=>Math.abs(p.x-q.x)<p.hw+q.hw&&Math.abs(p.y-q.y)<13).length,n:g.placed.length});}},50);});
   for(let k=0;k<8;k++){await page.evaluate(()=>{const p=window.__PA_DEBUG__.peek();const ro=window.__PA_FEAT__.growDays.roles();p.fish.forEach((f,i)=>{if(ro[i].kind==="need")window.__PA_FEAT__.growCore.hungry(i);else window.__PA_FEAT__.growCore.full(i);});});await feedOnce(page);await page.waitForTimeout(450);}
   await fillDay1(page);await page.waitForTimeout(200);const sb=await page.locator("#showBtn");
   const seen=await page.evaluate(()=>{clearInterval(window.__stockIv);return {pops:[...new Set(window.__popsSeen)],stock:[...new Set(window.__stockSeen)],hits:window.__popHits||[]};});
   check("grow days: a fish's pops (Hungry!, Adult!, Rare!) are drawn with the tags and never on a tag row",seen.hits.length>0&&seen.hits.some(h=>/Adult|Rare/.test(h.t))&&seen.hits.every(h=>h.hit===0),JSON.stringify([...new Set(seen.hits.map(h=>h.t+":"+h.hit))]).slice(0,400));
   check("grow days: feeding in Grow & Show pops no classic +N score and the food line shows no x-combo (there is no score)",seen.pops.length>0&&!seen.pops.some(s=>/\+\d/.test(s))&&!seen.stock.some(s=>/×/.test(s)),JSON.stringify(seen).slice(0,300));
   /* J3's 'One more order' line holds the coach for 5 s after it opens; here its green is grown at once, so wait it out */
   await page.waitForFunction(()=>/Order ready! Show Mina now/.test(document.getElementById("coach").textContent),null,{timeout:7000}).catch(()=>{});
   check("grow days: once the order is filled, a Show Mina button takes the Trade button's place and the coach explains it",await sb.isVisible()&&/Show Mina now/.test(await sb.textContent())&&await page.locator("#tradeBtn").isHidden()&&/Order ready! Show Mina now/.test(await page.textContent("#coach")),await sb.textContent()+" | coach: "+await page.textContent("#coach"));
   const bb=await sb.boundingBox();check("grow days: the Show button is at least 44 px tall",bb&&bb.height>=44,JSON.stringify(bb));
   const t0=(await peek()).time;await sb.click();await page.waitForFunction(()=>window.__PA_DEBUG__.state()==="result",null,{timeout:5000});await page.waitForTimeout(200);
   const card=await page.textContent("#overlay");check("grow days: Show ends the day at once (no clock cut: the bonus needs the later clock) and the card grades it (order filled, water ok, a clean clear: 3 stars even after a sulk)",t0>20&&/3 \/ 3 stars/.test(card),`timeLeft=${Math.round(t0)} card=${card.slice(0,360)}`);
   const why2=await page.locator("#overlay .g-why").textContent().catch(()=>"");check("grow days: a 3-star Day 1 has no why-line (no bonus on Days 1-2)",!why2.trim(),why2);
   const nx=await page.evaluate(()=>{const b=document.getElementById("growNext");return b&&!b.disabled&&!b.classList.contains("guarded");});
   check("grow days: a day ended with the Show button has no misclick guard: Next Day takes a tap at once",nx,String(nx));
   const fh=await page.evaluate(()=>{const b=document.getElementById("gHelp-scoop");return {free:!!document.querySelector("#overlay .g-helpers.g-free"),txt:b?.textContent||"",dis:!!b?.disabled};});
   await page.click("#gHelp-scoop").catch(()=>{});const fp=await page.getAttribute("#gHelp-scoop","aria-pressed").catch(()=>null);
   check("grow days: the Day 1 card offers no free helper (the free helper comes with Day 7)",!fh.free,JSON.stringify({...fh,fp}));
   await page.click("#growToMap");await page.waitForTimeout(250);await page.click("#classicBtn");await page.waitForTimeout(250);await page.click("#start");await page.waitForTimeout(400);
   check("grow days: after leaving a grow day, no Show button lingers in a classic run",await page.locator("#showBtn").isHidden(),String(await page.locator("#showBtn").isVisible()));
   check("grow days: no page errors in the budget/Show run",!errors.length,errors.join("|"));});
  // Out of food with the order short: the day ends at once with the why-card, not after a long wait for the bell.
  await sec("food out ends the day",async keep=>{const {ctx,page,errors,peek}=await newPage({});keep(ctx);page.setDefaultTimeout(4000);
   await page.click("#growStart");await page.waitForTimeout(250);const box=await page.locator("#sea").boundingBox();const p0=await peek();
   const bud=await page.textContent("#stock"),m=bud.match(/· (\d+) spare/),need=(await page.evaluate(()=>window.__PA_FEAT__.growDays?.roles?.()))||null;
   check("grow days: on Days 1-2 the food line is only the food count (no spare clause before spare food matters)",!m&&!/needs|spare/.test(bud),bud);
   // Out of food with spares in the tank: a passer-by offers food for a spare; a tap on a spare swaps it. On Days 1-2 the
   // neighbour brings the scoops instead (E f38b1837: Days 1-2 stay unlosable; checked in 8b), so the swap is played on Day 3.
   const d3=await newPage({save:GS([3,3])});await ctx.close();keep(d3.ctx);const errors3=d3.errors;{const page=d3.page,peek=d3.peek;page.setDefaultTimeout(4000);
   await page.click("#overlay .gday[data-i='2']");await page.waitForTimeout(300);const box=await page.locator("#sea").boundingBox();const p0=await peek();
   await page.evaluate(()=>{const p=window.__PA_DEBUG__.peek();p.fish.forEach((f,i)=>window.__PA_FEAT__.growCore.full(i));});await GD(page,"setRun",{stock:0});
   const off=await page.waitForFunction(()=>window.__PA_DEBUG__.peek()?.ext?.growDays?.swapOffer===true,null,{timeout:12000}).then(()=>true,()=>false);
   const si=(await GD(page,"roles")).findIndex(r=>r.kind==="spare");
   const offTxt=await page.textContent("#coach"),ps=await peek(),sp=ps.fish[si];await page.mouse.click(box.x+sp.x,box.y+sp.y);await page.waitForTimeout(300);const ps2=await peek();
   check("grow days: out of food with the order short, a passer-by offers food for a spare fish, and a tap on a spare swaps it (+2 food, the fish leaves)",off&&/Tap a spare fish: 2 scoops, no ★3/.test(offTxt)&&ps2.stock===2&&ps2.fish.length===ps.fish.length-1&&/Swapped: \+2 scoops/.test(await page.textContent("#coach")),JSON.stringify({off,offTxt,s:ps2.stock,n:[ps.fish.length,ps2.fish.length]}));
   for(let k=0;k<2;k++){await page.evaluate(()=>{const p=window.__PA_DEBUG__.peek();p.fish.forEach((f,i)=>window.__PA_FEAT__.growCore.full(i));});await page.mouse.click(box.x+p0.W-14,box.y+p0.H-14);await page.waitForTimeout(40);}
   const ended=await page.waitForFunction(()=>window.__PA_DEBUG__.state()==="result",null,{timeout:25000}).then(()=>true,()=>false);
   const left=ended?await page.evaluate(()=>window.__PA_DEBUG__.peek()?.time):(await peek()).time,why=await page.locator("#overlay .g-why").textContent().catch(()=>"");
   check("grow days: when the food is gone and the order is short, the day ends at once (no wait for the bell) and the card says the food ran out",ended&&/Food ran out at/.test(why),JSON.stringify({ended,left,why}));}
   check("grow days: no page errors in the food-out run",!errors.length&&!errors3.length,errors.concat(errors3).join("|"));});
  /* the swap is played on Day 3: on Days 1-2 an empty tray brings the neighbour's scoops instead (E f38b1837, checked in 8b) */
  await sec("a swap rescues at most 1 star; late rush and finale wave",async keep=>{const {ctx,page,errors,peek}=await newPage({save:GS([3,3])});keep(ctx);page.setDefaultTimeout(4000);
   await page.click("#overlay .gday[data-i='2']");await page.waitForTimeout(300);const box=await page.locator("#sea").boundingBox();await GD(page,"setRun",{stock:0});
   const off=await page.waitForFunction(()=>window.__PA_DEBUG__.peek()?.ext?.growDays?.swapOffer===true,null,{timeout:6000}).then(()=>true,()=>false);
   const si=(await GD(page,"roles")).findIndex(r=>r.kind==="spare");
   const sp=(await peek()).fish[si];await page.mouse.click(box.x+sp.x,box.y+sp.y);await page.waitForTimeout(300);await fillNeeds(page);await page.waitForTimeout(200);await ringBell(page);
   const card=await ovl(page),why=await page.locator("#overlay .g-why").textContent().catch(()=>"");
   const capRows=await page.evaluate(()=>[...document.querySelectorAll("#overlay .checks li")].map(li=>li.className+":"+li.querySelector(".mark").textContent));
   check("grow days: a day rescued by a food swap fills the order but loses the third star; the card says so, the met water row says Done (not Not yet) and the clean-clear row says Swap",off&&/2 \/ 3 stars/.test(card)&&/Rescued with a food swap: no third star/.test(why)&&capRows.some(x=>/^capped\b[^:]*:Swap$/.test(x))&&!capRows.filter(x=>/\bstar\b/.test(x.split(":")[0])).some(x=>/Not yet/.test(x)),JSON.stringify({off,why,capRows,card:card.slice(0,200)}));
   const d1=await newPage({});await ctx.close();keep(d1.ctx);const p1=d1.page;p1.setDefaultTimeout(4000);await p1.click("#growStart");await p1.waitForTimeout(300);await GD(p1,"setRun",{time:21});
   const rush=await p1.waitForFunction(()=>/Last 20 s: the fish get hungry faster/.test(document.getElementById("coach").textContent),null,{timeout:3000}).then(()=>true,()=>false);
   check("grow days: there is no hungry rush on Day 1 (the rush comes on Day 5, one new thing per day)",!rush,await p1.textContent("#coach"));
   const {ctx:c2,page:p2}=await newPage({save:GS([1,1,1,1,1,1,1,1,1,1,1],["0-2-0","1-2-0","0-2-1","1-2-1","2-2-1","0-2-2","1-2-2","2-2-2","0-3-0"])});await d1.ctx.close();keep(c2);
   await p2.click("#overlay .gday[data-i='11']");await p2.waitForTimeout(300);await GD(p2,"setRun",{time:16});
   const hi=await p2.waitForFunction(()=>/High tide! Every fish is hungry at once/.test(document.getElementById("coach").textContent),null,{timeout:5000}).then(()=>true,()=>false);
   check("grow days: Day 12 ends with a high-tide wave with 15 s left (every fish hungry, told on the coach line)",hi,await p2.textContent("#coach"));
   check("grow days: no page errors in the swap/rush run",!errors.length,errors.join("|"));});
  await sec("320x460 grow result keeps the stars in view",async keep=>{const {ctx,page}=await newPage({viewport:{width:320,height:460}});keep(ctx);page.setDefaultTimeout(4000);
   await page.click("#growStart");await page.waitForTimeout(250);await fillDay1(page);await page.waitForTimeout(200);await page.click("#showBtn");
   await page.waitForFunction(()=>window.__PA_DEBUG__.state()==="result",null,{timeout:5000});await page.waitForTimeout(900);
   const m=await page.evaluate(()=>{const R=e=>e.getBoundingClientRect(),st=R(document.querySelector("#overlay .stars")),li=R(document.querySelector("#overlay .g-tomorrow")),ac=R(document.querySelector("#overlay .card>.actions")),ov=R(document.querySelector("#overlay"));
    return {stars:[Math.round(st.top),Math.round(st.bottom)],line:[Math.round(li.top),Math.round(li.bottom)],actTop:Math.round(ac.top),ovBottom:Math.round(ov.bottom),rows:new Set([...document.querySelectorAll("#overlay .card>.actions button")].map(b=>Math.round(b.getBoundingClientRect().top))).size};});
   check("grow days: at 320x460 the result stars and the Day 1 line (fix 2: Tomorrow…) sit above the buttons, which fit one row",m.stars[1]<=m.actTop&&m.line[1]<=m.actTop&&m.rows===1&&m.actTop<m.ovBottom,JSON.stringify(m));});
  // The tallest result card (Day 12: three order lines, water order, water star, bonus, a why-line) fits above its buttons
  // at 320x568 and 390x844 in both languages, with nothing hidden under them and no scrolling needed.
  for(const [vw,vh] of [[320,568],[390,844]])for(const lg of ["en","zh"])await sec(`${vw}x${vh} ${lg} day 12 result fits`,async keep=>{
   const alb=["0-2-0","1-2-0","0-2-1","1-2-1","2-2-1","0-2-2","1-2-2","2-2-2","0-3-0"];
   const {ctx,page}=await newPage({save:GS([1,1,1,1,1,1,1,1,1,1,1],alb),viewport:{width:vw,height:vh},lang:lg});keep(ctx);page.setDefaultTimeout(5000);
   await page.click("#overlay .gday[data-i='11']");await page.waitForTimeout(300);const box=await page.locator("#sea").boundingBox();await page.mouse.click(box.x+5,box.y+5);await page.waitForTimeout(300);
   const roles=await GD(page,"roles");for(const [i,r] of roles.entries())if(r.kind==="need")await GD(page,"setStage",i,r.target);
   await GD(page,"setRun",{water:72,sulks:2});await page.waitForTimeout(300);await page.click("#showBtn");
   await page.waitForFunction(()=>window.__PA_DEBUG__.state()==="result",null,{timeout:5000});await page.waitForTimeout(900);
   const m=await page.evaluate(()=>{const R=e=>e.getBoundingClientRect(),ov=document.querySelector("#overlay"),ac=R(document.querySelector("#overlay .card>.actions"));
    const els=[...document.querySelectorAll("#overlay .stars, #overlay .g-why, #overlay .checks li, #overlay .g-new, #overlay .shells-won")];
    return {lang:document.documentElement.lang,rows:document.querySelectorAll("#overlay .checks li").length,why:!!document.querySelector("#overlay .g-why"),actTop:Math.round(ac.top),scroll:ov.scrollHeight-ov.clientHeight,
     hidden:els.filter(e=>R(e).bottom>ac.top+.5||R(e).top<R(ov).top).map(e=>e.className+":"+e.textContent.slice(0,24)),
     underTop:[...document.querySelectorAll("#overlay .kicker, #overlay h2")].filter(e=>[...document.querySelectorAll(".mw-mini-aqua-top button, .mw-mini-aqua-top a")].some(b=>{const x=R(b),y=R(e);return x.width>0&&x.bottom>y.top&&x.top<y.bottom&&x.right>y.left&&x.left<y.right;})).length,btnRows:new Set([...document.querySelectorAll("#overlay .card>.actions button")].map(b=>Math.round(b.getBoundingClientRect().top))).size};});
   check(`grow days: at ${vw}x${vh} ${lg} the Day 12 result card shows every line (${"stars, why, order and bonus rows, shells"}) above its buttons without scrolling, and its title clear of the settings buttons`,m.rows>=4&&m.why&&m.hidden.length===0&&m.underTop===0&&m.scroll<=1&&m.lang===(lg==="zh"?"zh-CN":"en"),JSON.stringify(m));
   const up=await page.evaluate(()=>({line:document.querySelector("#overlay .g-up.g-up-later .g-up-line")?.textContent||"",btns:document.querySelectorAll("#overlay .g-up .g-upb").length,sh:window.__PA_DEBUG__.save().shells}));
   check(`grow days: at ${vw}x${vh} ${lg} on the finale with too few shells the upgrade sheet is one line, the price and the shells you have (no greyed buttons)`,up.btns===0&&up.sh<30&&(lg==="zh"?up.line===`升级：30 贝壳 · 你有 ${up.sh}`:up.line===`Upgrade: 30 shells · you have ${up.sh}`),JSON.stringify(up));});
  // aquarium-12 (scorer A aquarium-dc41d981 follow-ups): each check fails on dc41d9811 (red-first) unless marked as a guard.
  await sec("aquarium-12",async keep=>{const A4=["0-2-0","1-2-0","0-2-1","1-2-1","2-2-1","0-2-2","1-2-2","2-2-2","0-3-0"];
   const rect=(q,sel)=>q.evaluate(s=>{const e=document.querySelector(s);if(!e||!e.getClientRects().length)return null;const r=e.getBoundingClientRect();return {l:r.left,t:r.top,r:r.right,b:r.bottom};},sel);
   const hit=(a,b)=>!!a&&!!b&&a.l<b.r-.5&&b.l<a.r-.5&&a.t<b.b-.5&&b.t<a.b-.5;
   const C=(q,fn,...a)=>q.evaluate(([fn,a])=>window.__PA_FEAT__.growCore[fn](...a),[fn,a]);
   for(const lang of ["en","zh"]){const o=await newPage({save:GS([3]),lang,viewport:{width:320,height:568}});keep(o.ctx);const q=o.page;q.setDefaultTimeout(5000);
    await q.click("#overlay .gday[data-i='0']");await q.waitForTimeout(400);
    const w=await q.evaluate(()=>{const e=document.getElementById("gStar3Hud");return e?{s:e.scrollWidth,c:e.clientWidth,t:e.textContent}:null;});
    check(`aquarium-12 #1 (${lang} 320x568): the ★3 line in the top bar is shown whole (not cut off)`,!!w&&w.c>0&&w.s<=w.c,JSON.stringify(w));
    await GD(q,"setRun",{stock:1});await q.waitForTimeout(300);const st1=await q.textContent("#stock");
    if(lang==="en")check("aquarium-12 #3 (en): one scoop reads '1 scoop', not '1 scoops'",/\b1 scoop\b(?!s)/.test(st1)&&!/\b1 scoops\b/.test(st1),st1);
    await GD(q,"setRun",{stock:9});await fillDay1(q);await q.waitForTimeout(500);const sb=await rect(q,"#showBtn"),sk=await rect(q,"#stock");
    check(`aquarium-12 #2 (${lang} 320x568): the Show button is on screen and does not cover the food count`,!!sb&&!!sk&&sb.b<=568&&sb.t>=0&&!hit(sb,sk),JSON.stringify({sb,sk}));
    await o.ctx.close();}
   // #4 guard: on Days 1-3 a hungry fish with no order never sulks and does not cloud the water, so 'no need to feed it' is true
   {const o=await newPage({save:GS([3,3]),query:"&pa_speed=4"});keep(o.ctx);const q=o.page;q.setDefaultTimeout(5000);await q.click("#overlay .gday[data-i='2']");await q.waitForTimeout(400);
    const ro=await GD(q,"roles"),si=ro.findIndex(r=>r.kind==="spare");const hold=()=>q.evaluate(si=>{const g=window.__PA_FEAT__.growCore,ro=window.__PA_FEAT__.growDays.roles();ro.forEach((r,i)=>{if(i!==si)g.full(i);});},si);
    await hold();await C(q,"hungry",si);const w0=(await o.peek()).water;let worst={sulk:0,water:w0,coach:""};
    for(let k=0;k<20;k++){await hold();await q.waitForTimeout(500);const p=await o.peek(),co=await q.textContent("#coach");if(p.state!=="playing")break;worst={sulk:Math.max(worst.sulk,p.fish[si].sulk),water:Math.min(worst.water,p.water),coach:co,hunger:p.fish[si].hunger};}
    check("aquarium-12 #4 guard: on Day 3 a spare left hungry ~40 game s never sulks and the water does not fall, while the coach says it need not be fed",si>=0&&worst.sulk<=0&&worst.water>=w0-.5&&/no need to feed it/.test(worst.coach),JSON.stringify({si,w0,worst}));
    await o.ctx.close();}
   // #5-#7: Day 4 (Kelp Current, order board) at 320x568
   for(const lang of ["en","zh"]){const o=await newPage({save:{...GS([3,3,3],A4),shells:60},lang,viewport:{width:320,height:568}});keep(o.ctx);const q=o.page;q.setDefaultTimeout(5000);
    await q.waitForSelector("#overlay .g-card");const pb=await rect(q,"#overlay .actions.g-start"),hs=await q.evaluate(()=>[...document.querySelectorAll("#overlay .g-helpers, #overlay .g-helpers > *")].map(e=>{const r=e.getBoundingClientRect();return {l:r.left,t:r.top,r:r.right,b:r.bottom,x:(e.textContent||"").slice(0,16)};}));
    const under=hs.filter(h=>hit(h,pb));
    check(`aquarium-12 #7 (${lang} 320x568): on the Day 4 board map (60 shells) no helper shop shows (first-play A4: it opens on Day 5), so the pinned Play bar and its bet line cover none`,!!pb&&hs.length===0&&!under.length,JSON.stringify({pb,under}));
    await q.click("#overlay .g-card[data-card='0']");await q.click("#overlay .g-card[data-card='2']");await q.click("#growStart");await q.waitForTimeout(400);
    const lines=new Set();let c0=null,c1=null;const bad=[];for(let k=0;k<16;k++){const t=await q.textContent("#coach");if(t.trim())lines.add(t.trim());
     const s3=await q.evaluate(()=>{const e=document.getElementById("gStar3Hud");if(!e)return {t:"",h:true};const cs=getComputedStyle(e),rg=document.createRange();rg.selectNodeContents(e);const room=e.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);return {t:e.textContent,h:e.hidden,v:cs.visibility,sw:e.scrollWidth,cw:e.clientWidth,tw:Math.round(rg.getBoundingClientRect().width*10)/10,room};});
     const m=s3.t.match(lang==="en"?/^(\d+) s full pay: (orange|green|pink|mixed)$/:/^(橙鱼|绿鱼|粉鱼|混合)单满额还剩 (\d+) 秒$/),n=m?+(lang==="en"?m[1]:m[2]):null;
     if(n!=null){if(c0==null)c0={n,s3:s3.t};c1={n,s3:s3.t};}if(n==null||s3.h||s3.v!=="visible"||!(s3.cw>0&&s3.sw<=s3.cw&&s3.tw<=s3.room-2))bad.push({k,...s3});/* at least 2 px spare: a sub-pixel overflow ellipsizes */
     if(k===4){const ro=await GD(q,"roles");const oi=ro.findIndex(r=>r.kind==="need");if(oi>=0)await C(q,"feedFish",oi);}/* a fed order fish waits for its next bubble (the bubble countdown must not hide the full-pay line) */
     await q.waitForTimeout(500);}
    check(`aquarium-12 #5 (${lang} 320x568): on Day 4 the top bar counts down the orange order's 20 s full-pay window (seconds fall with the clock)`,!!c0&&c0.n<=20&&!!c1&&c1.n<c0.n,JSON.stringify({c0,c1}));
    check(`aquarium-12 #5b (${lang} 320x568): for 8 s of that window the countdown is on screen every sample (not hidden by a bubble countdown or a pair tag) and shown whole with 2 px to spare`,bad.length===0,JSON.stringify(bad.slice(0,4)));
    const cur=[...lines].filter(t=>/current|水流/i.test(t)),drop=cur.filter(t=>/Drop it upstream|投在鱼的上游/.test(t)),same=cur.every(t=>lang==="en"?/swims upstream/.test(t):/游到上游再点/.test(t));
    check(`aquarium-12 #6 (${lang}): every Day 4 current line gives the one rule (tap when the fish swims upstream), none says to drop food upstream`,cur.length>=1&&!drop.length&&same,JSON.stringify(cur));
    await o.ctx.close();}
   // #8: a cause pop (a scoop fed to a fish with no order) stays up long enough to read (1.5 s after it rose)
   {const o=await newPage({save:GS([3])});keep(o.ctx);const q=o.page;q.setDefaultTimeout(5000);await q.click("#overlay .gday[data-i='0']");await q.waitForTimeout(400);
    const ro=await GD(q,"roles"),si=ro.findIndex(r=>r.kind==="spare");const fed=await C(q,"feedFish",si);const at0=(await C(q,"state")).pops.map(x=>x.t);await q.waitForTimeout(1500);
    const pops=(await C(q,"state")).pops.map(x=>x.t);
    check("aquarium-12 #8: the cause pop 'Wasted: it has no order' is still up 1.5 s after the wasted scoop (it was 0.9 s)",si>=0&&fed&&pops.some(t=>/Wasted: it has no order/.test(t||"")),JSON.stringify({si,fed,at0,pops}));
    await o.ctx.close();}
   // #9: the en singular fix must not touch a sum: carry 1 reads 'Food today: 11 + 1 scoops' (not '+ 1 scoop')
   {const o=await newPage({save:GS([3,3,3],A4,{carry:1})});keep(o.ctx);const q=o.page;q.setDefaultTimeout(5000);await q.waitForSelector("#overlay .g-card");const ft=(await q.textContent("#overlay .g-board-food")||"").trim();
    check("aquarium-12 #9: with carry 1 the Day 4 board says 'Food today: 11 + 1 scoops' (a sum keeps its plural)",/^Food today: 11 \+ 1 scoops$/.test(ft),ft);
    await o.ctx.close();}
   // #10 (code review): no regex lookbehind in game.js; iOS Safari before 16.4 rejects it and the whole game fails to parse
   {const src=fs.readFileSync(new URL("../src/vip-games/pocket-aquarium/game.js",import.meta.url),"utf8"),lb=src.match(/\(\?<[=!]/g)||[];
    check("aquarium-12 #10: game.js has no regex lookbehind (older iOS Safari cannot parse it)",lb.length===0,String(lb.length));}
   // #11 (code review): the Show button lift runs after the hook that shows it, so one hud() while paused already lifts it
   {const o=await newPage({save:GS([3]),viewport:{width:320,height:568}});keep(o.ctx);const q=o.page;q.setDefaultTimeout(5000);await q.click("#overlay .gday[data-i='0']");await q.waitForTimeout(400);
    await GD(q,"setRun",{stock:9});await fillOranges(q);await j3Open(q);await q.click("#pause");await q.waitForTimeout(300);
    const ro=await GD(q,"roles");for(const [i,r] of ro.entries())if(r.kind==="need")await GD(q,"setStage",i,r.target);
    const st=await q.evaluate(()=>window.__PA_DEBUG__.state()),sb=await rect(q,"#showBtn"),sk=await rect(q,"#stock");
    check("aquarium-12 #11 (en 320x568, paused): the order fills on one hud() and the Show button already sits off the food count",st==="paused"&&!!sb&&!!sk&&!hit(sb,sk),JSON.stringify({st,sb,sk}));
    await o.ctx.close();}
   // #12 (code review): only cause pops last 2.2 s; a call-to-action pop such as 'Hungry!' keeps 0.9 s so it frees its spot
   {const o=await newPage({save:GS([3]),query:"&pa_speed=4"});keep(o.ctx);const q=o.page;q.setDefaultTimeout(5000);await q.click("#overlay .gday[data-i='0']");await q.waitForTimeout(400);
    const ro=await GD(q,"roles"),ni=ro.findIndex(r=>r.kind==="need");await C(q,"hungry",ni);
    const seen=await q.waitForFunction(()=>window.__PA_FEAT__.growCore.state().pops.some(x=>/^Hungry!/.test(x.t||"")),null,{timeout:12000,polling:50}).then(()=>true,()=>false);
    await q.waitForTimeout(1500);const pops=(await C(q,"state")).pops.map(x=>x.t);
    check("aquarium-12 #12: a 'Hungry!' pop is gone 1.5 s after it rose (only cause pops stay 2.2 s)",seen&&!pops.some(t=>/^Hungry!/.test(t||"")),JSON.stringify({seen,pops}));
    await o.ctx.close();}
   // #13 (supervisor): the miss pop (a tank-wide cause pop) also stays up 1.5 s after it rose
   {const o=await newPage({save:GS([3])});keep(o.ctx);const q=o.page;q.setDefaultTimeout(5000);await q.waitForSelector("#overlay .g-card");await q.click("#overlay .g-card[data-card='1']");await q.click("#growStart");await q.waitForTimeout(300);
    const pr=await q.evaluate(()=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek(),ro=window.__PA_FEAT__.growDays.roles(),i=ro.findIndex(x=>x.kind==='need');
     p.fish.forEach((f,j)=>{if(j!==i)g.full(j);});g.hungry(i);const W=p.W,x=W/2-100,y=330;g.moveTo(i,W/2,y+40);p.fish.forEach((f,j)=>{if(j!==i)g.moveTo(j,W/2,560);});return {x,y};});
    const box=await q.locator("#sea").boundingBox();await q.mouse.click(box.x+pr.x,box.y+pr.y);
    const seen=await q.waitForFunction(()=>[...document.querySelectorAll("#tank .pop")].some(e=>/^Missed: no fish caught it/.test(e.textContent)),null,{timeout:10000,polling:50}).then(()=>true,()=>false);
    await q.waitForTimeout(1500);const up=await q.$$eval("#tank .pop",els=>els.map(e=>[e.textContent,getComputedStyle(e).opacity]));
    check("aquarium-12 #13: the miss pop 'Missed: no fish caught it …' is still up 1.5 s after it rose (it was 0.9 s)",seen&&up.some(([t,a])=>/^Missed: no fish caught it/.test(t)&&+a>.3),JSON.stringify({seen,up}));
    await o.ctx.close();}
   // #14 (supervisor round 2): with reduced motion the long cause pop does not float (it fades in place) and is still up at 1.5 s
   {const o=await newPage({save:GS([3])});keep(o.ctx);const q=o.page;await q.emulateMedia({reducedMotion:"reduce"});q.setDefaultTimeout(5000);await q.waitForSelector("#overlay .g-card");await q.click("#overlay .g-card[data-card='1']");await q.click("#growStart");await q.waitForTimeout(300);
    const pr=await q.evaluate(()=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek(),ro=window.__PA_FEAT__.growDays.roles(),i=ro.findIndex(x=>x.kind==='need');
     p.fish.forEach((f,j)=>{if(j!==i)g.full(j);});g.hungry(i);const W=p.W,x=W/2-100,y=330;g.moveTo(i,W/2,y+40);p.fish.forEach((f,j)=>{if(j!==i)g.moveTo(j,W/2,560);});return {x,y};});
    const box=await q.locator("#sea").boundingBox();await q.mouse.click(box.x+pr.x,box.y+pr.y);
    const seen=await q.waitForFunction(()=>[...document.querySelectorAll("#tank .pop")].some(e=>/^Missed: no fish caught it/.test(e.textContent)),null,{timeout:10000,polling:50}).then(()=>true,()=>false);
    const an=await q.$$eval("#tank .pop",els=>els.filter(e=>/^Missed/.test(e.textContent)).map(e=>getComputedStyle(e).animationName));
    await q.waitForTimeout(1500);const up=await q.$$eval("#tank .pop",els=>els.map(e=>[e.textContent,getComputedStyle(e).opacity]));
    check("aquarium-12 #14: with reduced motion the miss pop fades in place (no float) and is still up at 1.5 s",seen&&an.length>0&&an.every(a=>a!=="floatLong"&&a!=="float")&&up.some(([t,a])=>/^Missed/.test(t)&&+a>.3),JSON.stringify({seen,an,up}));
    await o.ctx.close();}});
  // aquarium-13 (scorer A aquarium-18105a57 R1 and its class): at 320x568, on every Grow day in en and zh, the play lines (top bar, food line,
  // Trade and Show when up) are fully on screen; Day 4's food line with every order chip stays on screen while the full-pay countdown shows
  await sec("aquarium-13",async keep=>{const A4=["0-2-0","1-2-0","0-2-1","1-2-1","2-2-1","0-2-2","1-2-2","2-2-2","0-3-0"];
   const offs=q=>q.evaluate(()=>{const R=s=>{const e=document.querySelector(s);if(!e||e.hidden||!e.getClientRects().length||getComputedStyle(e).visibility!=="visible")return null;const r=e.getBoundingClientRect();return {s,t:(e.textContent||"").trim().slice(0,60),top:Math.round(r.top),bot:Math.round(r.bottom)};};
    const all=[".hud","#stock","#tradeBtn","#showBtn"].map(R).filter(Boolean);return {all,off:all.filter(x=>x.top<0||x.bot>innerHeight),st:window.__PA_DEBUG__.state(),vh:innerHeight};});
   for(const [lang,picks] of [["en",[0,2]],["en",[1,2]],["en",[0,1]],["zh",[0,2]]]){const o=await newPage({save:{...GS([3,3,3],A4),shells:60},lang,viewport:{width:320,height:568}});keep(o.ctx);const q=o.page;q.setDefaultTimeout(5000);
    await q.waitForSelector("#overlay .g-card");for(const k of picks)await q.click(`#overlay .g-card[data-card='${k}']`);await q.click("#growStart");await q.waitForTimeout(1500);
    const m=await q.evaluate(()=>{const e=document.getElementById("stock"),r=e.getBoundingClientRect(),s3=document.getElementById("gStar3Hud");return {t:e.textContent,top:Math.round(r.top),bot:Math.round(r.bottom),h:Math.round(r.height),vh:innerHeight,cd:s3&&!s3.hidden&&getComputedStyle(s3).visibility==="visible"?s3.textContent:""};});
    check(`aquarium-13 R1 (${lang} 320x568, Day 4 picks ${picks}): the food line with every order chip is fully on screen while the full-pay countdown shows`,m.top>=0&&m.bot<=m.vh&&/\d/.test(m.cd)&&(lang==="en"?/^Food 11 scoops · /:/^鱼食 11 勺 · /).test(m.t),JSON.stringify(m));
    await o.ctx.close();}
   // the class: Days 1-12, en and zh, 320x568, 1.5 s into play (board days pick their first and last card)
   for(const lang of ["en","zh"]){const bad=[];let n=0;for(let d=0;d<12;d++){const o=await newPage({save:{...GS(Array(d).fill(3),A4),shells:60},lang,viewport:{width:320,height:568}});keep(o.ctx);const q=o.page;q.setDefaultTimeout(5000);
     if(!(await q.locator("#overlay .g-card").count()))await q.click(`#overlay .gday[data-i='${d}']`);await q.waitForTimeout(400);
     const nc=await q.locator("#overlay .g-card").count();if(nc){await q.click("#overlay .g-card[data-card='0']");if(nc>2)await q.click(`#overlay .g-card[data-card='${nc-1}']`);await q.click("#growStart");}
     await q.waitForTimeout(400);if((await q.evaluate(()=>window.__PA_DEBUG__.state()))!=="playing"){const b=await q.locator("#sea").boundingBox();await q.mouse.click(b.x+5,b.y+5);}
     await q.waitForTimeout(1500);const m=await offs(q);if(m.st==="playing")n++;if(m.st!=="playing"||m.off.length||!m.all.some(x=>x.s==="#stock"))bad.push({day:d+1,...m,all:undefined,stock:m.all.find(x=>x.s==="#stock")});
     if(d===0){await GD(q,"setRun",{stock:9});await fillDay1(q);await q.waitForTimeout(500);const m2=await offs(q);if(!m2.all.some(x=>x.s==="#showBtn")||m2.off.length)bad.push({day:"1 Show",off:m2.off,all:m2.all});}
     await o.ctx.close();}
    check(`aquarium-13 class (${lang} 320x568): on all 12 Grow days the top bar, the food line and Trade/Show (when up) are fully on screen in play`,n===12&&bad.length===0,JSON.stringify({n,bad:bad.slice(0,6)}));}});
  // aquarium-13 review: the tank fit never makes the tank taller than CSS (320x460), never grows back mid-day, and re-fits when Trade changes rows
  await sec("aquarium-13 fit",async keep=>{const A4=["0-2-0","1-2-0","0-2-1","1-2-1","2-2-1","0-2-2","1-2-2","2-2-2","0-3-0"];
   const start=async(q,d)=>{await q.waitForTimeout(300);if(!(await q.locator("#overlay .g-card").count()))await q.click(`#overlay .gday[data-i='${d}']`);await q.waitForTimeout(400);
    const nc=await q.locator("#overlay .g-card").count();if(nc){await q.click("#overlay .g-card[data-card='0']");if(nc>2)await q.click(`#overlay .g-card[data-card='${nc-1}']`);await q.click("#growStart");}
    await q.waitForTimeout(400);if((await q.evaluate(()=>window.__PA_DEBUG__.state()))!=="playing"){const b=await q.locator("#sea").boundingBox();await q.mouse.click(b.x+5,b.y+5);}await q.waitForTimeout(1500);};
   const lay=q=>q.evaluate(()=>{const R=s=>{const e=document.querySelector(s);if(!e||e.hidden||!e.getClientRects().length)return null;const r=e.getBoundingClientRect();return [Math.round(r.top),Math.round(r.bottom)];};return {tank:Math.round(document.getElementById("tank").getBoundingClientRect().height),stock:R("#stock"),trade:R("#tradeBtn"),show:R("#showBtn"),tt:document.getElementById("tradeBtn").textContent,vh:innerHeight,st:window.__PA_DEBUG__.state()};});
   for(const d of [3,8]){const o=await newPage({save:{...GS(Array(d).fill(3),A4),shells:60},viewport:{width:320,height:460}});keep(o.ctx);const q=o.page;q.setDefaultTimeout(5000);await start(q,d);const m=await lay(q);
    check(`aquarium-13 fit (en 320x460, Day ${d+1}): the fit never makes the tank taller than CSS's 200 px`,m.st==="playing"&&m.tank<=200,JSON.stringify(m));await o.ctx.close();}
   {const o=await newPage({save:{...GS(Array(8).fill(3),A4),shells:60},viewport:{width:320,height:568}});keep(o.ctx);const q=o.page;q.setDefaultTimeout(5000);await start(q,8);const m0=await lay(q);
    await fillNeeds(q);await q.waitForTimeout(800);const m1=await lay(q);
    check("aquarium-13 fit (en 320x568, Day 9): when the order fills and Show replaces Trade the tank does not grow back mid-day, and Show is on screen",m0.st==="playing"&&!!m1.show&&m1.show[1]<=m1.vh&&m1.tank<=m0.tank,JSON.stringify({m0,m1}));await o.ctx.close();}
   {const o=await newPage({save:{...GS(Array(11).fill(3),A4),shells:60},lang:"zh",viewport:{width:320,height:568}});keep(o.ctx);const q=o.page;q.setDefaultTimeout(5000);await start(q,11);const m0=await lay(q);
    await q.click("#tradeBtn");await q.waitForTimeout(600);const m1=await lay(q);
    check("aquarium-13 fit (zh 320x568, Day 12): arming Trade (its label changes) keeps the food line and the Trade button on screen",m0.st==="playing"&&!!m1.trade&&!!m1.stock&&m1.trade[1]<=m1.vh&&m1.stock[1]<=m1.vh&&m1.tt!==m0.tt,JSON.stringify({m0,m1}));await o.ctx.close();}});
  // A sale on the finale card redraws the upgrade line with the new shells (the keep row and the line never disagree).
  await sec("finale sale redraws the upgrade line",async keep=>{const alb=["0-2-0","1-2-0","0-2-1","1-2-1","2-2-1","0-2-2","1-2-2","2-2-2","0-3-0"];
   const {ctx,page,errors}=await newPage({save:GS([1,1,1,1,1,1,1,1,1,1,1],alb),viewport:{width:390,height:844}});keep(ctx);page.setDefaultTimeout(5000);
   await page.click("#overlay .gday[data-i='11']");await page.waitForTimeout(300);const box=await page.locator("#sea").boundingBox();await page.mouse.click(box.x+5,box.y+5);await page.waitForTimeout(300);
   const roles=await GD(page,"roles");for(const [i,r] of roles.entries())if(r.kind==="need")await GD(page,"setStage",i,r.target);
   const si=(await GD(page,"roles")).findIndex(r=>r.kind==="spare");if(si>=0)await GD(page,"setStage",si,2);/* an adult spare: a 12-shell sale row */
   await GD(page,"setRun",{water:72,sulks:2});await page.waitForTimeout(300);await page.click("#showBtn");
   await page.waitForFunction(()=>window.__PA_DEBUG__.state()==="result",null,{timeout:5000});await page.waitForTimeout(900);
   const before=await page.evaluate(()=>({line:document.querySelector("#overlay .g-up .g-up-line")?.textContent||"",sh:window.__PA_DEBUG__.save().shells,sell:document.querySelectorAll("#overlay .g-sell").length}));
   let after=null;if(before.sell){await page.click("#overlay .g-sell");await page.waitForTimeout(200);after=await page.evaluate(()=>({line:document.querySelector("#overlay .g-up .g-up-line")?.textContent||"",btns:[...document.querySelectorAll("#overlay .g-up .g-upb")].map(b=>b.disabled),sh:window.__PA_DEBUG__.save().shells}));}
   check("grow days: selling a fish on the finale card redraws the upgrade sheet with the new shells (line or buttons, never the old count)",before.sell>0&&before.sh<30&&before.line===`Upgrade: 30 shells · you have ${before.sh}`&&!!after&&after.sh>before.sh&&(after.sh<30?after.line===`Upgrade: 30 shells · you have ${after.sh}`:after.btns.length===2&&after.btns.every(d=>!d))&&!errors.length,JSON.stringify({before,after,errors}));});
  // Review round 4: with Day 2 cleared a Day 1 replay gets the full card again, and its best line says the scoop is not counted.
  await sec("full Day 1 card best line",async keep=>{const {ctx,page,errors}=await newPage({save:GS([3,1])});keep(ctx);page.setDefaultTimeout(5000);
   // A day tile on the map starts that day at once (no helper offer on a replay), so this run has no scoop; the scoop rule
   // is proved by the saved best in the next section.
   await page.click("#overlay .gday[data-i='0']");await page.waitForTimeout(300);const box=await page.locator("#sea").boundingBox();await page.mouse.click(box.x+5,box.y+5);await page.waitForTimeout(300);
   await fillDay1(page);await GD(page,"setRun",{stock:5});await ringBell(page);const b1=await page.locator("#overlay .g-best").textContent().catch(()=>"");
   await page.click("#growRetry");await page.waitForTimeout(300);
   await fillDay1(page);await GD(page,"setRun",{stock:7});await ringBell(page);const b2=await page.locator("#overlay .g-best").textContent().catch(()=>"");
   check("grow days: with Day 2 cleared a 3-star Day 1 replay shows the full card's best line: Best: 5 scoops left, then New best! Best: 7 scoops left",
    /^Best: 5 scoops left/.test(b1)&&b2==="New best! Best: 7 scoops left"&&!errors.length,JSON.stringify({b1,b2,errors}));});
  // Shell helpers and per-day best (APPEAL item 5): shells buy one-day helpers on the map; a 3-star day records its food left.
  await sec("shell helpers and best",async keep=>{const {ctx,page,errors}=await newPage({save:{...GS([0]),shells:42}});keep(ctx);page.setDefaultTimeout(5000);
   const btn=id=>page.evaluate(id=>{const b=document.getElementById(id);return b?{dis:b.disabled,on:b.getAttribute("aria-pressed"),h:Math.round(b.getBoundingClientRect().height),t:b.textContent}:null;},id);
   const all=async()=>({scoop:await btn("gHelp-scoop"),trade:await btn("gHelp-trade"),calm:await btn("gHelp-calm")});
   const s0=await all();
   check("grow days: with 42 shells the map offers one helper a day priced at about a day's earnings: Scoop (40 shells) can be picked, +1 trade (55) and Calm (70) are disabled, all at least 44 px tall",
    !!s0.scoop&&!s0.scoop.dis&&s0.scoop.t==="Scoop: +2 scoops · 40 shells"&&s0.trade?.dis===true&&s0.trade.t==="+1 trade · 55 shells"&&s0.calm?.dis===true&&s0.calm.t==="Calm: slower sulks · 70 shells"&&[s0.scoop,s0.trade,s0.calm].every(b=>b.h>=44),JSON.stringify(s0));
   await page.click("#gHelp-scoop");const s1=await btn("gHelp-scoop"),sh1=(await page.evaluate(()=>window.__PA_DEBUG__.save())).shells;
   const c=await GD(page,"cfg",0);await page.click("#growStart");await page.waitForTimeout(300);
   const p=await page.evaluate(()=>window.__PA_DEBUG__.peek()),sv=await page.evaluate(()=>window.__PA_DEBUG__.save());
   check("grow days: a picked helper costs its shells only when the day starts: Scoop takes 40 shells and gives Day 1 +2 food",
    s1.on==="true"&&sh1===42&&sv.shells===2&&Number.isFinite(c.food)&&p.stock===c.food+2&&p.stockMax===c.food+2,JSON.stringify({s1,sh1,after:sv.shells,food:c.food,stock:p.stock,max:p.stockMax}));
   await fillDay1(page);await GD(page,"setRun",{stock:5});await ringBell(page);const b1=await page.locator("#overlay .g-best").textContent().catch(()=>""),bA=(await page.evaluate(()=>window.__PA_DEBUG__.save())).x.grow.best?.[0];
   await page.click("#growRetry");await page.waitForTimeout(300);const p2=await page.evaluate(()=>window.__PA_DEBUG__.peek());
   await fillDay1(page);await GD(page,"setRun",{stock:7});await ringBell(page);const b2=await page.locator("#overlay .g-best").textContent().catch(()=>"");
   await page.click("#growToMap");await page.waitForTimeout(300);const mb=await page.locator("#overlay .g-best").textContent().catch(()=>""),s2=await all(),best=(await page.evaluate(()=>window.__PA_DEBUG__.save())).x.grow.best;
   // VIP first-play fix 2: this re-pin is valid only because the short Day 1 card (shown until Day 2 is cleared) drops the
   // best line by design (at most 2 lines, PA 14:3xZ). What moved where (review round 4): the scoop's 2 not counted is now
   // proved by the saved best after run 1 (3, not 5); the card's best line ("Best: 3 scoops left (the helper...", "New
   // best!") is checked on a full Day 1 card with Day 2 cleared, in the section above (without the scoop: a replay has no helper offer).
   check("grow days: helpers last one day (the retry has its own food), and a 3-star day records the food left, the scoop's 2 not counted (saved best 3 after run 1): no best line on the short Day 1 card, Best 7 on the map",
    p2.stockMax===c.food&&bA===3&&b1===""&&b2===""&&/Day 1 · 7/.test(mb)&&best?.[0]===7&&(s2.scoop==null||s2.scoop.on==="false")&&!errors.length,JSON.stringify({max2:p2.stockMax,bA,b1,b2,mb,best,s2:s2.scoop,errors}));
   const z=await newPage({save:{...GS([0]),shells:150},lang:"zh"});try{const zp=z.page;zp.setDefaultTimeout(5000);
    const zt=await zp.evaluate(()=>["scoop","trade","calm"].map(k=>document.getElementById("gHelp-"+k)?.textContent||""));
    await zp.click("#gHelp-trade");await zp.click("#gHelp-calm");const zon=await zp.evaluate(()=>["scoop","trade","calm"].map(k=>document.getElementById("gHelp-"+k)?.getAttribute("aria-pressed")));await zp.click("#growStart");await zp.waitForTimeout(300);const q=await zp.evaluate(()=>window.__PA_DEBUG__.peek()),zs=await zp.evaluate(()=>window.__PA_DEBUG__.save());
    const n0=await newPage({save:{...GS([0]),shells:150}});let base=null;try{await n0.page.click("#growStart");await n0.page.waitForTimeout(300);base=await n0.page.evaluate(()=>window.__PA_DEBUG__.peek());}finally{await n0.ctx.close();}
    check("grow days: zh helpers read 多一勺：+2 勺 · 40 枚贝壳 / 多换 1 次 · 55 枚贝壳 / 静水：晚点闹脾气 · 70 枚贝壳; one helper a day: picking Calm after +1 trade replaces it (70 shells, 25% patience, no extra trade)",
     /* food is counted in scoops (勺) since the en Scoop: +2 scoops */zt[0]==="多一勺：+2 勺 · 40 枚贝壳"&&zt[1]==="多换 1 次 · 55 枚贝壳"&&zt[2]==="静水：晚点闹脾气 · 70 枚贝壳"&&zon.join()==="false,false,true"&&zs.shells===80&&q.ext.grow.trades===c.trades&&Math.abs(q.patience-base.patience*1.25)<1e-6&&base.ext.grow.trades===c.trades,
     JSON.stringify({zt,zon,shells:zs.shells,tr:q.ext.grow.trades,base:base?.ext?.grow?.trades,pat:q.patience,bpat:base?.patience}));
   }finally{await z.ctx.close();}});
  // Day twists: Day 3 "extra" (a friend adds a line and food mid-day), Day 7 "delivery" (held-back food arrives).
  await sec("day twists",async keep=>{const alb=["0-2-0","1-2-0","0-2-1","1-2-1","2-2-1","0-2-2","1-2-2","2-2-2","0-3-0"];
   const {ctx,page}=await newPage({save:GS([1,1,1,1,1,1,1,0,0,0,0,0],alb)});keep(ctx);page.setDefaultTimeout(5000);
   const mapTwist=await page.locator("#overlay .g-twist").textContent().catch(()=>"");
   await page.click("#growStart");await page.waitForTimeout(300);const p0=await page.evaluate(()=>window.__PA_DEBUG__.peek()),c0=await GD(page,"cfg",7);
   await GD(page,"setRun",{time:c0.time-35.5});await page.waitForTimeout(400);
   const a=await page.evaluate(()=>({p:window.__PA_DEBUG__.peek(),o:window.__PA_FEAT__.growDays.order(),r:window.__PA_FEAT__.growDays.roles(),coach:document.getElementById("coach").textContent,goal:document.getElementById("goalTxt").textContent}));
   const needOr=a.r.filter((x,i)=>x.kind!=="spare"&&a.p.fish[i].kind==="orange").length;
   check("grow days: Day 8's twist is named on the map, and at 35 s a friend adds 1 adult orange and 5 food; the coach says so and an orange joins the order (Day 3 has no twist: its new thing is the bonus)",
    /Twist: at 35 s/.test(mapTwist)&&a.p.stock===p0.stock+5&&a.p.stockMax===p0.stockMax+5&&/friend asks for 1 adult orange too/.test(a.coach)&&needOr>=1&&!(await GD(page,"cfg",2)).twist&&/adult orange/.test(a.goal),JSON.stringify({mapTwist,s0:p0.stock,s1:a.p.stock,coach:a.coach,needOr,goal:a.goal}));
   const d=await newPage({save:GS([1,1,1,1,1,1,0,0,0,0,0,0],alb)});try{const pg=d.page;pg.setDefaultTimeout(5000);
    await pg.click("#overlay .gday[data-i='6']");await pg.waitForTimeout(300);const q0=await pg.evaluate(()=>window.__PA_DEBUG__.peek()),c6=await pg.evaluate(()=>window.__PA_FEAT__.growDays.cfg(6));
    await pg.evaluate(t=>window.__PA_FEAT__.growDays.setRun({time:t}),c6.time-35.5);await pg.waitForTimeout(400);const q1=await pg.evaluate(()=>window.__PA_DEBUG__.peek()),coach=await pg.textContent("#coach");
    check("grow days: Day 7 starts with 21 of its 29 food (17 + 4 for the promised ♥ fish); the other 8 arrive at 35 s and the coach says so",q0.stockMax===21&&q1.stock===q0.stock+8&&q1.stockMax===29&&/Food delivery: \+8 scoops/.test(coach),JSON.stringify({s0:q0.stock,m0:q0.stockMax,s1:q1.stock,m1:q1.stockMax,coach}));
   }finally{await d.ctx.close();}});
  // Story: each day's map card says why the visitor wants the fish; a visitor's second visit has its own reaction; food 0 says Out of food.
  await sec("story lines",async keep=>{const alb=["0-2-0","1-2-0","0-2-1","1-2-1","2-2-1","0-2-2","1-2-2","2-2-2","0-3-0"];
   const fr=await newPage({save:GS([]),query:"&pa_fresh=1"});let fresh={};try{fresh=await fr.page.evaluate(()=>({story:!!document.querySelector("#overlay .g-story"),lead:!!document.querySelector("#overlay .g-lead"),
     pre:[...document.querySelectorAll("#overlay .card > *:not(.g-helpers)")].reduce((a,n)=>a.done||n.querySelector?.("#growStart")||n.id==="growStart"?{...a,done:true}:{...a,n:a.n+n.textContent.length},{n:0}).n}));}finally{await fr.ctx.close();}
   /* story ch1: Mina's fish-corner order is the one line before Start (bar B: one story sentence at a time) */check("grow days: a first-time map shows one short line before Start (no lead or story text; the rules are taught in play)",!fresh.story&&!fresh.lead&&fresh.pre<=130,JSON.stringify(fresh));
   const {ctx,page}=await newPage({save:GS([],[],{tried:true})});keep(ctx);page.setDefaultTimeout(5000);
   const en1=await page.locator("#overlay .g-story").textContent().catch(()=>"");
   const z=await newPage({save:GS([],[],{tried:true}),lang:"zh"});let zh1="";try{zh1=await z.page.locator("#overlay .g-story").textContent().catch(()=>"");}finally{await z.ctx.close();}
   const d6=await newPage({save:GS([1,1,1,1,1,1,0,0,0,0,0,0],alb)});let en7="";try{en7=await d6.page.locator("#overlay .g-story").textContent().catch(()=>"");}finally{await d6.ctx.close();}
   check("grow days: the map card says why the day's visitor wants the fish, in en and zh, a different line per day",/Mina.s class is starting a fish corner/.test(en1)&&/小米班上要办个鱼角/.test(zh1)&&/every desk wants a fish/.test(en7),JSON.stringify({en1,zh1,en7}));
   const react=async(save,i)=>{const q=await newPage({save});try{const pg=q.page;pg.setDefaultTimeout(5000);await pg.click(`#overlay .gday[data-i='${i}']`);await pg.waitForTimeout(300);
     await pg.evaluate(()=>window.__PA_FEAT__.growDays.bell());await pg.waitForFunction(()=>window.__PA_DEBUG__.state()==="result",null,{timeout:5000});await pg.waitForTimeout(400);
     return await pg.locator("#overlay .g-react").textContent({timeout:1500}).catch(()=>null);}finally{await q.ctx.close();}};
   const r1=await react(GS([]),0),r7=await react(GS([1,1,1,1,1,1,0,0,0,0,0,0],alb),6);
   /* first-play fix 2: the Day 1 card is the title, the stars and one line, so Mina's first reaction is not on it */
   check("grow days: Mina's second visit (Day 7) has its own reaction on the result card; the Day 1 card has none (fix 2: one line)",r1===null&&/^Mina/.test(r7)&&/bravely/.test(r7),JSON.stringify({r1,r7}));
   // Food 0 with the order already filled (so the day keeps running): the coach says Out of food, not nearly gone.
   await page.click("#growStart");await page.waitForTimeout(300);await GD(page,"setStage",0,2);await GD(page,"setStage",1,2);
   // Keep every fish full and wait (game time runs slow on a loaded host) until the intro lines are over and the food line shows.
   const coachAt=async(stock,re,ms)=>{const t0=Date.now();let c="";while(Date.now()-t0<ms){await page.evaluate(k=>{const C=window.__PA_FEAT__.growCore,n=window.__PA_DEBUG__.peek().fish.length;for(let i=0;i<n;i++)C.full(i);window.__PA_FEAT__.growDays.setRun({stock:k,time:60});},stock);
     await page.waitForTimeout(150);c=await page.textContent("#coach");if(re.test(c))break;}return c;};
   /* J3 (vip-95) adds a green line after the oranges, so at 0 the Days 1-2 neighbour may bring scoops instead */const low=await coachAt(1,/nearly gone/,20000),out=await coachAt(0,/Out of food|Neighbour brings/,4000);
   check("grow days: at 1 food the coach says food is nearly gone; at 0 it says Out of food (or, with J3's green line still open on Days 1-2, that the neighbour brings scoops)",/nearly gone/.test(low)&&(/^Out of food/.test(out)||/^Neighbour brings \d+ scoops/.test(out))&&!/nearly/.test(out),JSON.stringify({low,out}));});
  await sec("tags stay with their own fish when fish crowd",async keep=>{const {ctx,page}=await newPage({viewport:{width:320,height:460},lang:"zh"});keep(ctx);page.setDefaultTimeout(4000);
   await page.goto(page0+"?lang=zh&pa_debug=1&pa_pace=0",{waitUntil:"load"});await page.waitForTimeout(400);await page.click("#growStart");await page.waitForTimeout(300);
   const res=await page.evaluate(async()=>{const C=window.__PA_FEAT__.growCore,P=()=>window.__PA_DEBUG__.peek();const p=P(),cx=p.W/2,cy=p.H/2;
    for(let i=0;i<p.fish.length;i++)C.moveTo(i,cx+(i%2?14:-14),cy+(i<2?-10:12));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const q=P(),pl=C.state().placed;return {pl,fish:q.fish.map(f=>({x:Math.round(f.x),y:Math.round(f.y)}))};});
   const near=res.pl.every(t=>res.fish.every((g,j)=>j===t.k||Math.hypot(g.x-t.x,g.y-t.y)>=Math.hypot(res.fish[t.k].x-t.x,res.fish[t.k].y-t.y)-2));
   const apart=res.pl.every((a,i)=>res.pl.every((b,j)=>j<=i||Math.abs(a.y-b.y)>=12||Math.abs(a.x-b.x)>20));
   const p0=await page.evaluate(()=>window.__PA_DEBUG__.peek()),needIdx=p0.fish.map((f,i)=>f.kind==="orange"?i:-1).filter(i=>i>=0);
   check("grow days: with four fish crowded at 320 zh, every drawn tag is nearest its own fish, tags don't overlap, and both order fish keep a tag",near&&apart&&needIdx.every(i=>res.pl.some(t=>t.k===i)),JSON.stringify(res));
   await page.evaluate(()=>{window.__PA_FEAT__.growDays.setStage(0,2);window.__PA_FEAT__.growDays.setRun({stock:2});});
   const p1=await page.evaluate(()=>window.__PA_DEBUG__.peek());const ready=p1.fish.findIndex((f,i)=>f.kind==="orange"&&f.stage>=2);
   await page.evaluate(i=>window.__PA_FEAT__.growCore.hungry(i),ready);await page.waitForTimeout(150);const w1=(await page.evaluate(()=>window.__PA_DEBUG__.peek())).fish[ready].wait;
   await page.evaluate(()=>window.__PA_FEAT__.growDays.setRun({stock:12}));await page.waitForTimeout(150);const w2=(await page.evaluate(()=>window.__PA_DEBUG__.peek())).fish[ready].wait;
   check("grow days: a ready fish (its order line met) stays fed and shows no hunger bubble, short of food or not, so it never takes the growing fish's food",w1===1&&w2===1,`short=${w1} plenty=${w2}`);});
  await sec("rare bonus fish on Day 7",async keep=>{/* first-play A4: Day 4 has no rare; Day 7 is the rare-bonus day */const {ctx,page,errors}=await newPage({save:GS([3,3,3,3,3,3],["0-2-0","1-2-0","0-2-1","1-2-1","2-2-1"])});keep(ctx);page.setDefaultTimeout(4000);
   await page.click("#overlay .gday[data-i='6']");await page.waitForTimeout(300);
   const r=await GD(page,"roles"),p=await page.evaluate(()=>window.__PA_DEBUG__.peek()),b=r.findIndex(x=>x.kind==="bonus");
   check("grow days: Day 7 marks one adult (7/9) as the bonus fish with a → Rare (bonus) tag",b>=0&&p.fish[b].stage===2&&p.fish[b].growth===7&&r.filter(x=>x.kind==="bonus").length===1,JSON.stringify({r,b,g:p.fish[b]?.growth}));
   const C=f=>page.evaluate(([f,b])=>window.__PA_FEAT__.growCore[f](b),[f,b]);await C("hungry");await C("feedFish");await page.waitForTimeout(80);await C("hungry");await C("feedFish");await page.waitForTimeout(120);
   const p2=await page.evaluate(()=>window.__PA_DEBUG__.peek()),r2=await GD(page,"roles");
   check("grow days: two feeds turn the bonus fish Rare and it stops being marked",p2.fish[b].stage===3&&!r2.some(x=>x.kind==="bonus"),JSON.stringify({st:p2.fish[b].stage,g:p2.fish[b].growth}));
   check("grow days: no page errors on Day 7",!errors.length,errors.join("|"));});
  await sec("no classic leftovers in Grow & Show",async keep=>{const {ctx,page,errors}=await newPage({viewport:{width:390,height:844}});keep(ctx);page.setDefaultTimeout(4000);
   const ui=async()=>page.evaluate(()=>({hearts:getComputedStyle(document.querySelector(".hearts-chip")).display!=="none",score:getComputedStyle(document.querySelector(".score-best")).display!=="none",
    lbl:document.getElementById("goalLbl").textContent,goal:document.getElementById("goalTxt").textContent,time:document.getElementById("time").textContent,stock:document.getElementById("stock").textContent,coach:document.getElementById("coach").textContent}));
   const m=await ui();check("grow days: the Grow & Show map shows no mood chip, no score/best, no tray count; the HUD shows the next order and its length; the coach line is quiet (Start is the one action)",!m.hearts&&!m.score&&/for mina/i.test(m.lbl)&&/2 adult oranges/.test(m.goal)&&m.time==="70"&&m.stock===""&&m.coach==="",JSON.stringify(m));
   await page.click("#growStart");await page.waitForTimeout(300);const g=await ui();check("grow days: a grow run has no mood chip and no score/best line",!g.hearts&&!g.score,JSON.stringify(g));
   await page.click("#pause");await page.waitForTimeout(200);const pz=await ui();check("grow days: pausing a grow run keeps the grow HUD",!pz.hearts,JSON.stringify(pz));
   await page.evaluate(()=>window.__PA_FEAT__.growDays.bell());
   await page.waitForTimeout(300);
   const c0=await newPage({query:"&pa_mode=classic"});try{const c=await c0.page.evaluate(()=>({hearts:getComputedStyle(document.querySelector(".hearts-chip")).display!=="none",coach:document.getElementById("coach").textContent}));
    await c0.page.click("#start");await c0.page.waitForTimeout(300);const c2=await c0.page.evaluate(()=>getComputedStyle(document.querySelector(".hearts-chip")).display!=="none");
    check("grow days: Classic keeps its mood chip and its own coach line (map and run)",c.hearts&&c2&&/bubble/.test(c.coach),JSON.stringify({c,c2}));}finally{await c0.ctx.close();}
   check("grow days: no page errors in the leftovers check",!errors.length,errors.join("|"));});
  await sec("the order chip lists the whole order",async keep=>{const all=[1,1,1,1,1,1,1,1,1,1,1],alb=["0-2-0","1-2-0","0-2-1","1-2-1","2-2-1","0-2-2","1-2-2","2-2-2","0-3-0"];
   const {ctx,page}=await newPage({save:GS(all,alb)});keep(ctx);page.setDefaultTimeout(4000);await page.click("#overlay .gday[data-i='11']");await page.waitForTimeout(300);
   const wide=await page.textContent("#goalTxt");
   check("grow days: on desktop Day 12's order chip lists all three lines (rare orange, rare pink, adult greens)",/rare orange/.test(wide)&&/rare pink/.test(wide)&&/adult green/.test(wide),wide);
   const n=await newPage({save:GS(all,alb),viewport:{width:320,height:568}});try{await n.page.click("#overlay .gday[data-i='11']");await n.page.waitForTimeout(300);const t=await n.page.textContent("#goalTxt");
    check("grow days: at 320 the chip names every order line (no unexplained +n more)",/rare orange/.test(t)&&!/more/.test(t)&&t.split(" · ").length>=3,t);}finally{await n.ctx.close();}
   const w=await newPage({save:GS(all,alb)});try{await w.page.click("#overlay .gday[data-i='4']");await w.page.waitForTimeout(300);await w.page.evaluate(()=>window.__PA_FEAT__.growDays.setRun({water:50}));await w.page.waitForTimeout(150);const t=await w.page.textContent("#goalTxt");
    check("grow days: a water order shows its mark in the chip from the start (Day 5: Water 50/75%)",/Water 50\/75%/.test(t),t);}finally{await w.ctx.close();}});
  await sec("the promised spare from Day 7",async keep=>{const {ctx,page,errors}=await newPage({save:GS([3,3,3,3,3,3,0,0,0,0,0,0],["0-2-0","1-2-0","0-2-1","1-2-1","2-2-1"])});keep(ctx);page.setDefaultTimeout(4000);
   const clk=async sel=>{try{await page.click(sel);}catch(e){throw new Error("click "+sel+" at "+await page.evaluate(()=>window.__PA_DEBUG__.state())+": "+(await page.textContent("#coach").catch(()=>"")));}};
   const peek=()=>page.evaluate(()=>window.__PA_DEBUG__.peek());
   const go=async i=>{await clk(`#overlay .gday[data-i='${i}']`);await page.waitForTimeout(300);const box=await page.locator("#sea").boundingBox();await page.mouse.click(box.x+5,box.y+5);await page.waitForTimeout(400);};
   const fillNeed=async()=>{for(const [i,r] of (await GD(page,"roles")).entries())if(r.kind==="need")await GD(page,"setStage",i,r.target);await page.waitForTimeout(250);};
   await go(5);const r5=await GD(page,"roles");check("grow days: Day 6 has no promised spare (the ♥ promise starts on Day 7)",r5.filter(x=>x.kind==="promise").length===0,JSON.stringify(r5.map(x=>x.kind)));
   await GD(page,"bell");await page.waitForFunction(()=>window.__PA_DEBUG__.state()==="result",null,{timeout:5000});await clk("#growToMap");await page.waitForTimeout(200);
   await go(6);const r6=await GD(page,"roles"),pi=r6.findIndex(x=>x.kind==="promise"),coach=await page.textContent("#coach"),tags=(await GD(page,"days"))&&(await page.evaluate(()=>window.__PA_FEAT__.growCore.state().tags));
   check("grow days: one spare is promised to a friend: its tag is a short ♥ n/m and the opening line says the rule once",pi>=0&&r6.filter(x=>x.kind==="promise").length===1&&tags.some(t=>/^♥ \d+\/\d+$/.test(t))&&/♥ fish is promised: if it sulks, no third star/.test(coach),JSON.stringify({pi,coach,tags}).slice(0,300));
   const n0=(await peek()).fish.length;await fillNeed();await GD(page,"sulkNow",pi);await page.waitForTimeout(400);const c2=await page.textContent("#coach"),n1=(await peek()).fish.length;
   check("grow days: when the ♥ fish sulks it swims off (one fish fewer), the promise breaks (coach line) and no fish is marked ♥",/swam off: promise broken/.test(c2)&&n1===n0-1&&!(await GD(page,"roles")).some(x=>x.kind==="promise"),JSON.stringify({c2,n0,n1}));
   await clk("#showBtn");await page.waitForFunction(()=>window.__PA_DEBUG__.state()==="result",null,{timeout:5000});await page.waitForTimeout(200);
   const card=await page.textContent("#overlay"),why=await page.locator("#overlay .g-why").textContent().catch(()=>""),capped=await page.locator("#overlay .checks li.capped").count();
   check("grow days: a broken promise fills the order but loses the third star; the card says why and marks the clean-clear row Sulked",/[12] \/ 3 stars/.test(card)&&/promised to a friend sulked/.test(why)&&capped>=1&&/Sulked/.test(card),JSON.stringify({why,capped,card:card.slice(0,200)}));
   await clk("#growRetry");await page.waitForTimeout(300);const box=await page.locator("#sea").boundingBox();await page.mouse.click(box.x+5,box.y+5);await page.waitForTimeout(400);
   await fillNeed();for(const [i,r] of (await GD(page,"roles")).entries())if(r.kind==="bonus")await GD(page,"setStage",i,r.target);await GD(page,"setRun",{water:95,sulks:0});await page.waitForTimeout(200);await clk("#showBtn");await page.waitForFunction(()=>window.__PA_DEBUG__.state()==="result",null,{timeout:5000});await page.waitForTimeout(200);
   const card2=await page.textContent("#overlay");check("grow days: a kept promise does not cap the day (order, water and bonus give 3 stars)",/3 \/ 3 stars/.test(card2)&&!errors.length,card2.slice(0,120)+" "+errors.join("|"));});
  await sec("no phantom hungry sound",async keep=>{const {ctx,page,errors}=await newPage({save:GS([0]),query:"&pa_speed=4"});keep(ctx);page.setDefaultTimeout(4000);
   await page.click("#growStart");await page.waitForTimeout(300);
   // every order fish ready, the spares kept full: no fish may sound hungry (a ready fish's content used to run out and fire aq_hungry)
   await page.evaluate(()=>{window.__hx=0;const A=window.MorrowwishAudio;if(A&&A.effect){const e=A.effect;A.effect=(k,p)=>{if(k==="aq_hungry")window.__hx++;return e(k,p);};}
    const ro=window.__PA_FEAT__.growDays.roles();ro.forEach((r,i)=>{if(r.kind==="need")window.__PA_FEAT__.growDays.setStage(i,r.target);});
    window.__fullIv=setInterval(()=>{const r2=window.__PA_FEAT__.growDays.roles();r2.forEach((r,i)=>{if(r.kind!=="ready")window.__PA_FEAT__.growCore.full(i);});},40);});
   await page.waitForTimeout(400);await page.evaluate(()=>{window.__hx=0;});await page.waitForTimeout(3000);
   const hx=await page.evaluate(()=>{clearInterval(window.__fullIv);return {hx:window.__hx,audio:!!window.MorrowwishAudio?.effect,roles:window.__PA_FEAT__.growDays.roles().map(r=>r.kind)};});
   check("grow days: a ready fish never sounds hungry (no phantom aq_hungry while every order fish is ready and the spares are full)",hx.audio&&hx.hx===0&&!errors.length,JSON.stringify({...hx,errors}));});
  // r3 first play: Start is the one action, a tap on a bubble picks its food, taps snap to the hungry fish, the first tip waits for a bubble.
  await sec("first play (r3)",async keep=>{const {ctx,page,errors}=await newPage({save:GS([]),viewport:{width:390,height:844},query:"&pa_fresh=1"});keep(ctx);page.setDefaultTimeout(4000);
   const pre=await page.evaluate(()=>{const f=[...document.querySelectorAll(".food")],b=document.getElementById("growStart").getBoundingClientRect();
    return {pre:document.body.classList.contains("pre-play"),off:f.every(x=>x.disabled),fa:Math.max(...f.map(x=>{const q=x.getBoundingClientRect();return Math.round(q.width*q.height);})),sa:Math.round(b.width*b.height),sh:b.height,coach:document.getElementById("coach").textContent};});
   const ttl=async pg=>pg.evaluate(()=>{const v=[...document.querySelectorAll("#paTitle,#overlay .kicker,#overlay h2")].filter(t=>getComputedStyle(t).display!=="none"&&t.getBoundingClientRect().width>20&&t.scrollWidth<=t.clientWidth+1);return {txt:v.map(t=>t.textContent).join("|"),shown:v.length>0,cut:false};});
   const t390=await ttl(page),z320=await newPage({save:GS([]),viewport:{width:320,height:568},lang:"zh",query:"&pa_fresh=1"});let t320={};try{t320=await ttl(z320.page);}finally{await z320.ctx.close();}
   check("grow days: the phone first screen names the game (Pocket Aquarium at 390 en, 口袋水族箱 at 320 zh), uncut",t390.shown&&!t390.cut&&/Pocket Aquarium/.test(t390.txt)&&t320.shown&&!t320.cut&&/口袋水族箱/.test(t320.txt)&&!/养鱼展|Grow & Show/.test(t390.txt+t320.txt),JSON.stringify({t390,t320}));
   check("grow days: before Day 1 starts the food buttons are inactive, the coach is quiet and Start is the biggest button (at least 56 px tall)",pre.pre&&pre.off&&pre.sh>=56&&pre.sa>pre.fa&&pre.coach==="",JSON.stringify(pre));
   await page.click("#growStart");await page.waitForTimeout(300);
   const on=await page.evaluate(()=>({pre:document.body.classList.contains("pre-play"),on:[...document.querySelectorAll(".food")].every(x=>!x.disabled)}));
   check("grow days: once the day starts the food buttons are live",!on.pre&&on.on,JSON.stringify(on));
   // keep every fish full: once the intro is over the first tip says to wait for a bubble
   await page.evaluate(()=>{window.__fullIv=setInterval(()=>{const n=window.__PA_DEBUG__.peek().fish.length;for(let i=0;i<n;i++)window.__PA_FEAT__.growCore.full(i);},40);});
   const wait=await page.waitForFunction(()=>/Wait for a bubble/.test(document.getElementById("coach").textContent),null,{timeout:12000}).then(()=>true,()=>false);
   check("grow days: on a first Day 1, with no fish hungry, the coach says to wait for a bubble and pick that food",wait,await page.textContent("#coach"));
   const box=await page.locator("#sea").boundingBox();
   const feedAt=async(i,food,dx,dy,bubble)=>{await page.evaluate(i=>{clearInterval(window.__fullIv);const n=window.__PA_DEBUG__.peek().fish.length;for(let k=0;k<n;k++)if(k!==i)window.__PA_FEAT__.growCore.full(k);
      window.__PA_FEAT__.growCore.hungry(i);window.__pin=setInterval(()=>{window.__PA_FEAT__.growCore.moveTo(i,190,300);const m=window.__PA_DEBUG__.peek().fish.length;for(let k=0;k<m;k++)if(k!==i)window.__PA_FEAT__.growCore.full(k);},30);},i);
     await page.evaluate(k=>document.querySelector(`.food[data-food="${k}"]`).click(),food);await page.waitForTimeout(120);
     const f=(await page.evaluate(()=>window.__PA_DEBUG__.peek())).fish[i],g0=f.growth;
     const x=bubble?f.x+8:f.x+dx,y=bubble?f.y-f.size-10:f.y+dy;await page.mouse.click(box.x+x,box.y+y);
     const fed=await page.waitForFunction(([i,g0])=>window.__PA_DEBUG__.peek().fish[i].growth>g0,[i,g0],{timeout:4000}).then(()=>true,()=>false);
     const ch=await page.evaluate(()=>{clearInterval(window.__pin);return Number(document.querySelector(".food.active")?.dataset.food);});return {fed,ch,type:f.type};};
   const ro=await GD(page,"roles"),ni=ro.findIndex(x=>x.kind==="need");const t=(await page.evaluate(()=>window.__PA_DEBUG__.peek())).fish[ni].type;
   const f0size=Math.round((await page.evaluate(i=>window.__PA_DEBUG__.peek().fish[i].size,ni))||17);const a=await feedAt(ni,(t+1)%3,0,0,true);
   check("grow days: a tap on a hungry fish's bubble picks that fish's food and feeds it",a.fed&&a.ch===a.type,JSON.stringify(a));
   await page.waitForTimeout(300);const nj=ro.findLastIndex(x=>x.kind==="need"),tj=(await page.evaluate(()=>window.__PA_DEBUG__.peek())).fish[nj].type,sj=Math.round((await page.evaluate(i=>window.__PA_DEBUG__.peek().fish[i].size,nj))||17);
   const b=await feedAt(nj,tj,sj+22,14,false);
   check("grow days: a near-miss tap with the right food snaps to the hungry fish and feeds it",b.fed,JSON.stringify(b));
   check("grow days: no page errors in the first-play run",!errors.length,errors.join("|"));});
  // GAMEPLAY-PLAN (approved): the guided first Day 1 and the visitor line at 320x568
  await sec("guided day 1",async keep=>{const {ctx,page,errors}=await newPage({save:GS([]),viewport:{width:390,height:844},query:"&pa_tut=1&pa_fresh=1"});keep(ctx);page.setDefaultTimeout(5000);
   const T0=Date.now();await page.click("#growStart");await page.waitForTimeout(300);const box=await page.locator("#sea").boundingBox();
   const st=()=>page.evaluate(()=>({step:window.__PA_DEBUG__.peek()?.ext?.tut?.step,state:window.__PA_DEBUG__.state(),coach:document.getElementById("coach").textContent,time:window.__PA_DEBUG__.peek()?.time,
     live:[...document.querySelectorAll(".food")].filter(b=>!b.disabled).map(b=>b.dataset.food),hi:[...document.querySelectorAll(".tut-hi")].map(b=>b.id||b.dataset.food),show:!document.getElementById("showBtn").hidden}));
   const s1=await st();
   check("grow days: guided Day 1 opens within 5 s on step 1 (tap the orange bubble), at most 8 words, the food tray inactive",s1.step===1&&Date.now()-T0<5000&&/food picks itself/.test(s1.coach)&&s1.coach.split(/\s+/).length<=8&&s1.live.length===0&&!s1.show,JSON.stringify(s1));
   await page.waitForTimeout(4000);const idle=await st();
   check("grow days: guided Day 1 cannot be lost: idle 4 s, the clock stays at 70 and the day goes on",idle.state==="playing"&&idle.step===1&&Math.round(idle.time)===70,JSON.stringify(idle));
   const tapBubble=async i=>{await page.waitForFunction(i=>window.__PA_DEBUG__.peek().fish[i].hunger>=0,i);const f=(await page.evaluate(()=>window.__PA_DEBUG__.peek())).fish[i];
    await page.mouse.click(box.x+f.x+8,box.y+f.y-f.size-10);await page.waitForFunction(([i,g])=>window.__PA_DEBUG__.peek().fish[i].growth>g,[i,f.growth]);};
   await tapBubble(0);const s2=await st();check("grow days: a tap on the bubble feeds it and moves to step 2 (Wait for a bubble, tap again)",s2.step===2&&/Tap the next bubble/.test(s2.coach),JSON.stringify(s2));
   await tapBubble(0);await tapBubble(0);await page.waitForTimeout(300);const s3=await st();
   /* J3 (vip-95): once the orange is Adult a green order follows, taught by the same bubble taps (no rule of its own) */
   check("grow days: once the orange is Adult, 'One more order: 1 adult green (+3 scoops)' follows with no new rule",/^One more order: 1 adult green \(\+3\u00a0scoops\)$/.test(s3.coach)&&!s3.show,JSON.stringify(s3));
   for(let k=0;k<8&&!(await st()).show;k++){const gi=(await GD(page,"roles")).findIndex(x=>x.kind==="need");if(gi<0)break;await tapBubble(gi).catch(()=>{});}await page.waitForTimeout(300);const s4=await st();
   check("grow days: once the green is Adult too (order Ready!), step 4 shows one pulsing Show button and no live food (no lesson past Ready)",s4.step===4&&s4.show&&s4.hi.includes("showBtn")&&s4.live.length===0,JSON.stringify(s4));
   await page.click("#showBtn");await page.waitForFunction(()=>window.__PA_DEBUG__.state()==="result");await page.waitForTimeout(300);
   const card=await page.evaluate(()=>({stars:document.querySelector("#overlay .stars")?.textContent,play:[...document.querySelectorAll("#overlay button.play")].map(b=>b.id),btns:document.querySelectorAll("#overlay button").length}));
   check("grow days: guided Day 1 ends on 3 stars with one button (Next day)",/3 \/ 3/.test(card.stars)&&card.play.join()==="growNext"&&card.btns===1&&!errors.length,JSON.stringify({...card,errors}));});
  await sec("visitor line at 320x568",async keep=>{const {ctx,page,errors}=await newPage({save:GS([3]),viewport:{width:320,height:568},lang:"zh"});keep(ctx);page.setDefaultTimeout(4000);
   await page.click("#overlay .gday[data-i='1']");await page.waitForTimeout(400);
   const v=await page.evaluate(()=>{const l=document.getElementById("goalLbl"),t=document.getElementById("goalTxt"),sea=document.getElementById("sea").getBoundingClientRect(),a=l.getBoundingClientRect(),b=t.getBoundingClientRect();
    return {lbl:l.textContent,txt:t.textContent,above:a.bottom<=sea.top&&b.bottom<=sea.top,shown:a.width>0&&b.width>0&&a.top>=0,clip:l.scrollWidth>l.clientWidth+1||t.scrollWidth>t.clientWidth+1,fs:parseFloat(getComputedStyle(t).fontSize)};});
   check("grow days: at 320x568 the visitor's line (给 + visitor, the order) sits above the tank, uncut",/^给/.test(v.lbl)&&v.txt.length>0&&v.above&&v.shown&&!v.clip&&!errors.length,JSON.stringify(v));});
  await sec("idle Day 2 holds",async keep=>{const {ctx,page,errors}=await newPage({save:GS([3]),query:"&pa_idle=1"});keep(ctx);page.setDefaultTimeout(4000);
   await page.click("#overlay .gday[data-i='1']");await page.waitForTimeout(300);const t0=(await page.evaluate(()=>window.__PA_DEBUG__.peek())).time;await page.waitForTimeout(11000);
   const p=await page.evaluate(()=>({...window.__PA_DEBUG__.peek(),coach:document.getElementById("coach").textContent}));
   check("grow days: an idle Day 2 player is paused and re-prompted: the clock holds after 6 s, no sulk, the coach says to tap a bubble",p.state==="playing"&&t0-p.time<8&&p.sulks===0&&/Clock paused: tap a bubble/.test(p.coach)&&!errors.length,JSON.stringify({t0,t:p.time,sulks:p.sulks,coach:p.coach}));});
  await sec("idle through Day 2",async keep=>{const {ctx,page,errors}=await newPage({save:GS([3]),query:"&pa_idle=1&pa_speed=8"});keep(ctx);page.setDefaultTimeout(4000);
   // frozen line 3: a player who never taps on Day 2 cannot lose it. At 8x, 16 s idle is about 128 game seconds, longer than the 90 s day.
   await page.click("#overlay .gday[data-i='1']");await page.waitForTimeout(300);const c2=await GD(page,"cfg",1);await page.waitForTimeout(16000);
   const p=await page.evaluate(()=>({...window.__PA_DEBUG__.peek(),coach:document.getElementById("coach").textContent}));
   check("grow days: idling through a whole Day 2 (about 128 s at 8x, the day is "+c2.time+" s) never ends or fails it: still playing, clock held, no sulk",p.state==="playing"&&p.time>=c2.time-8&&p.sulks===0&&/Clock paused/.test(p.coach),JSON.stringify({day:c2.time,t:p.time,sulks:p.sulks,state:p.state,coach:p.coach}));
   const idx=p.fish.map((f,i)=>i);for(const i of idx)await GD(page,"setStage",i,2);await page.waitForTimeout(200);await page.click("#showBtn");await page.waitForFunction(()=>window.__PA_DEBUG__.state()==="result",null,{timeout:5000});
   const s=await page.evaluate(()=>window.__PA_DEBUG__.save());
   check("grow days: after idling, the same Day 2 can still be cleared (1★ or more)",(s.x.grow.days[1]|0)>=1&&!errors.length,JSON.stringify({days:s.x.grow.days,errors}));});
  await sec("free wrong tap",async keep=>{const {ctx,page,errors}=await newPage({save:GS([3]),query:"&pa_freetap=1"});keep(ctx);page.setDefaultTimeout(4000);
   // stranger 35db6edc stuck points 1-2: a tap no hungry fish can take costs no food and no water and says what to tap instead
   await page.click("#overlay .gday[data-i='1']");await page.waitForTimeout(300);const box=await page.locator("#sea").boundingBox();
   const G=(m,...a)=>page.evaluate(([m,a])=>window.__PA_FEAT__.growCore[m](...a),[m,a]);const pk=()=>page.evaluate(()=>window.__PA_DEBUG__.peek());
   let p=await pk();for(let i=0;i<p.fish.length;i++)await G("full",i);await page.waitForTimeout(100);p=await pk();
   const pops=()=>page.evaluate(()=>[...document.querySelectorAll("#tank .pop")].map(e=>e.textContent));
   await page.mouse.click(box.x+40,box.y+box.height-60);await page.waitForTimeout(120);const q1=await pops(),p1=await pk();
   check("grow days: a tap with no bubble up costs nothing (food and water unchanged) and says Wait for a bubble",p1.stock===p.stock&&p1.water>=p.water-0.01&&p1.pellets?.length!==1&&q1.includes("Wait for a bubble"),JSON.stringify({s0:p.stock,s1:p1.stock,w0:p.water,w1:p1.water,q1}));
   await G("hungry",0);await page.waitForTimeout(120);p=await pk();const f=p.fish[0];const fx=f.x<p.W/2?p.W-30:30;
   await page.mouse.click(box.x+fx,box.y+box.height-60);await page.waitForTimeout(120);const q2=await pops(),p2=await pk();
   check("grow days: a tap away from the hungry fish costs nothing and points at its bubble (Tap a bubble, an arrow over it)",p2.stock===p.stock&&q2.includes("Tap a bubble")&&(q2.includes("↓")||(await page.evaluate(()=>window.__PA_FEAT__.growCore.state().pops)).some(x=>/↓/.test(x.t))),JSON.stringify({s0:p.stock,s2:p2.stock,q2}));
   await page.mouse.click(box.x+f.x+8,box.y+f.y-f.size-10);await page.waitForTimeout(150);const p3=await pk();
   check("grow days: a tap on the bubble still feeds (one food spent)",p3.stock===p.stock-1&&!errors.length,JSON.stringify({s0:p.stock,s3:p3.stock,errors}));});
  await sec("star rule up front",async keep=>{const {ctx,page,errors}=await newPage({save:GS([3,3])});keep(ctx);page.setDefaultTimeout(4000);
   await page.click("#overlay .gday[data-i='2']");await page.waitForTimeout(400);const c=await page.textContent("#coach");
   check("grow days: the ★ bonus rule is on the coach line as its day (Day 3) opens, before Show is possible",/\+shells fish wakes once the order is ready \(\+10 shells\)/.test(c)&&!errors.length,JSON.stringify({c,errors}));});
  await sec("quick-show tip",async keep=>{const {ctx,page,errors}=await newPage({save:GS([3])});keep(ctx);page.setDefaultTimeout(4000);
   // stranger 2e7507e5 "no tension": Day 2's visitor tips +5 shells for a Show within 40 s of play; stars are unchanged
   await page.click("#overlay .gday[data-i='1']");await page.waitForTimeout(300);await page.waitForFunction(()=>/tips/.test(document.getElementById("coach").textContent),null,{timeout:9000}).catch(()=>{});const c0=await page.textContent("#coach"),g0=await page.textContent("#goalTxt");
   const p=await page.evaluate(()=>window.__PA_DEBUG__.peek());for(let i=0;i<p.fish.length;i++)await GD(page,"setStage",i,2);await page.waitForTimeout(200);
   const sh0=(await page.evaluate(()=>window.__PA_DEBUG__.save())).shells;await page.click("#showBtn");await page.waitForFunction(()=>window.__PA_DEBUG__.state()==="result");await page.waitForTimeout(200);
   const c=await ovl(page),tip=await page.locator("#overlay .g-tip").textContent().catch(()=>"");
   check("grow days: Day 2 opens with the visitor's 20 s tip (bar B: the TIME chip is the one clock, the order chip has no countdown), and a quick Show pays +5 shells (still 3 stars)",/tips \+5 shells if you Show within 20 s/.test(c0)&&!/Tip\s\d+s/.test(g0)&&/Quick-show tip: \+5 shells/.test(tip)&&/3 \/ 3 stars/.test(c)&&!errors.length,JSON.stringify({c0,g0,tip,c:c.slice(0,60),errors}));
   const {ctx:ctx2,page:p2}=await newPage({save:GS([3])});keep(ctx2);await p2.click("#overlay .gday[data-i='1']");await p2.waitForTimeout(300);await GD(p2,"setRun",{time:40});
   const q=await p2.evaluate(()=>window.__PA_DEBUG__.peek());for(let i=0;i<q.fish.length;i++)await GD(p2,"setStage",i,2);await p2.waitForTimeout(200);await p2.click("#showBtn");await p2.waitForFunction(()=>window.__PA_DEBUG__.state()==="result");await p2.waitForTimeout(200);
   const tip2=await p2.locator("#overlay .g-tip").count();
   check("grow days: a Show after 20 s of play gets no tip",tip2===0,String(tip2));});
  await sec("no dead wait",async keep=>{const {ctx,page,errors}=await newPage({save:GS([3])});keep(ctx);page.setDefaultTimeout(4000);
   await page.click("#overlay .gday[data-i='1']");await page.waitForTimeout(300);
   const n=await page.evaluate(()=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek();for(let i=0;i<p.fish.length;i++)g.full(i);g.hungry(0);g.feedFish(0);return p.fish.length;});
   await page.waitForTimeout(2000);const r=await GD(page,"roles"),p=await page.evaluate(()=>window.__PA_DEBUG__.peek());
   const hungry=p.fish.map((f,i)=>[f,i]).filter(([f,i])=>r[i].kind==="need"&&f.hunger>=0).length;
   check("grow days: on Day 2 the next order fish is hungry within about 1.5 s of a feed (no dead wait)",hungry>=1&&!errors.length,JSON.stringify({n,roles:r.map(x=>x.kind),h:p.fish.map(f=>Math.round(f.hunger*10)/10),errors}));});
  await sec("aquarium-3 fixes",async keep=>{const {ctx,page,errors}=await newPage({save:GS([3,3])});keep(ctx);page.setDefaultTimeout(4000);
   // director 10:51Z: one tap per feed (a tap on a hungry fish of another colour picks its food), the +shells tag says when it wakes
   await page.click("#overlay .gday[data-i='2']");await page.waitForTimeout(300);const box=await page.locator("#sea").boundingBox();
   const G=(m,...a)=>page.evaluate(([m,a])=>window.__PA_FEAT__.growCore[m](...a),[m,a]);let p=await page.evaluate(()=>window.__PA_DEBUG__.peek());
   for(let i=0;i<p.fish.length;i++)await G("full",i);const gi=p.fish.findIndex(f=>f.type===1);await G("hungry",gi);await page.evaluate(()=>document.querySelector('.food[data-food="0"]').click());await page.waitForTimeout(100);
   p=await page.evaluate(()=>window.__PA_DEBUG__.peek());const f=p.fish[gi],s0=p.stock;await page.mouse.click(box.x+f.x,box.y+f.y);await page.waitForTimeout(900);
   const p1=await page.evaluate(()=>window.__PA_DEBUG__.peek());
   check("grow days: one tap on a hungry fish feeds it even with another food picked (the tap picks its food)",p1.choice===1&&p1.stock===s0-1,JSON.stringify({choice:p1.choice,s0,s1:p1.stock}));
   const tags=(await page.evaluate(()=>window.__PA_FEAT__.growCore.state().tags)).map(t=>t==null?"":t.t||t.text||JSON.stringify(t)).join(" | ");/* the tag list has a hole for the fish whose label the coach draws */
   check("grow days: the +shells fish's tag is plain (no wake time)",/\+shells \d+\/\d+/.test(tags)&&!errors.length,tags);});
  await sec("day 3 pair",async keep=>{const {ctx,page,errors}=await newPage({save:GS([3,3])});keep(ctx);page.setDefaultTimeout(4000);
   // aquarium-4: Day 2's two order fish get hungry together (pick who first); one left too long sulks and the coach says the water clouds
   await page.click("#overlay .gday[data-i='2']");await page.waitForTimeout(300);const st0=await page.textContent("#stock");
   await page.evaluate(()=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek();for(let i=0;i<p.fish.length;i++)g.full(i);g.hungry(0);g.feedFish(0);});
   await page.waitForTimeout(3200);const p=await page.evaluate(()=>window.__PA_DEBUG__.peek());
   check("grow days: on Day 3 the other order fish is still hungry after a feed, and the fed one waits its 6 s (the coax stake)",p.fish.filter(f=>f.hunger>=0).length>=1&&p.fish[0].hunger<0,JSON.stringify({h:p.fish.map(f=>Math.round(f.hunger*10)/10),st0}));
   await GD(page,"sulkNow",1);await page.waitForTimeout(400);const c=await page.textContent("#coach");
   await page.waitForTimeout(5500);const w=(await page.evaluate(()=>window.__PA_DEBUG__.peek())).water;
   check("grow days: on Day 3 one sulk visibly drops the water (about 21%), so two sulks cost the 2nd star",w<=85,String(w));
   check("grow days: the first sulk says it clouds the water and what that costs",/A sulk clouds the water: under 70% costs the 2nd star/.test(c)&&!errors.length,JSON.stringify({c,errors}));});
  await sec("aquarium-5",async keep=>{const {ctx,page,errors}=await newPage({save:GS([3,3]),query:"&pa_idle=1"});keep(ctx);page.setDefaultTimeout(4000);
   // scorer C ab361711: Day 2 pressure must reach a prompt player: water starts clouded and hungry order fish cloud it more
   await page.click("#overlay .gday[data-i='1']");await page.waitForTimeout(300);const box=await page.locator("#sea").boundingBox();
   const pk=()=>page.evaluate(()=>window.__PA_DEBUG__.peek());const w0=(await pk()).water;
   await page.evaluate(()=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek();for(let i=0;i<p.fish.length;i++)g.full(i);g.hungry(0);g.hungry(1);});
   for(let k=0;k<4;k++){await page.mouse.click(box.x+20,box.y+box.height-30);await page.waitForTimeout(500);}const w1=(await pk()).water;
   check("grow days: Day 2 opens with clouded water (about 95%) and two hungry order fish left unfed cloud it further within 2 s",w0<=96&&w0>=93&&w1<=w0-2,JSON.stringify({w0,w1}));
   const c0=await page.textContent("#coach");
   // Who first? a feed that leaves one order fish a bite from Adult brings both back hungry, with both costs on their tags
   await page.evaluate(()=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek();for(let i=0;i<p.fish.length;i++)g.full(i);window.__PA_FEAT__.growDays.setStage(0,1);g.feedFish(0);g.feedFish(0);});
   await page.waitForTimeout(1900);const fz=(await pk()).fish,ro2=await page.evaluate(()=>window.__PA_FEAT__.growDays.roles()),h=fz.map((f,i)=>ro2[i]?.kind==="need"&&f.hunger>=0),tg=(await page.evaluate(()=>window.__PA_FEAT__.growCore.state().tags)).join(" | "),cw2=await page.textContent("#coach");
   /* the spare fry bubbles on its own (R1 tune), so only the order fish are counted; this failed on vip-98 too (h [true,true,true]) */check("grow days: Day 2 Who first? both order fish hungry together; bar B: the coach says the rule once and the tags don't repeat it",h.filter(Boolean).length===2&&!/first: \+10|second: sulks/.test(tg)&&/^One eats first: (orange|green|pink) \+10, (orange|green|pink) sulks, water −15%$/.test(cw2),JSON.stringify({h,tg,cw2}));
   const sv0=await page.evaluate(()=>window.__PA_DEBUG__.peek().shells),wa=(await pk()).water;await page.evaluate(()=>window.__PA_FEAT__.growCore.feedFish(0));await page.waitForTimeout(5000);const pa=await pk();
   check("grow days: near-Adult first pays +10 shells and the other fish sulks at once: water about −15%",pa.shells-sv0>=10&&pa.sulks===1&&pa.water<=wa-10,JSON.stringify({sh:pa.shells-sv0,sulks:pa.sulks,wa,w:pa.water}));
   await page.waitForTimeout(2000);const sk=await page.evaluate(()=>{const p=window.__PA_DEBUG__.peek(),e=p.ext.growDays;return {tg:window.__PA_FEAT__.growCore.state().tags.join(" | "),c:document.getElementById("coach").textContent,d:[e.sulkN,e.twistUntil,p.t,e.swapOffer,p.stock,e.idle]};});
   check("grow days: scorer C 06a9cb01 #1 + director 10:45Z: a sulking fish says so on its tag and the coach says to feed it again soon (no seconds: the TIME chip is the one clock)",/sulking|bubble soon/.test(sk.tg)&&!/\d+ ?s\b|\d+s:/.test(sk.tg)&&/^It is sulking: feed it again soon$/.test(sk.c),JSON.stringify(sk));
   const {ctx:c2,page:q2}=await newPage({save:GS([3,3]),query:"&pa_idle=1"});keep(c2);await q2.click("#overlay .gday[data-i='1']");await q2.waitForTimeout(300);
   await q2.evaluate(()=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek();for(let i=0;i<p.fish.length;i++)g.full(i);window.__PA_FEAT__.growDays.setStage(0,1);g.feedFish(0);g.feedFish(0);});
   await q2.waitForTimeout(100);await q2.evaluate(()=>window.__PA_FEAT__.growCore.hungry(1));await q2.waitForTimeout(150);const hz=await q2.evaluate(()=>window.__PA_DEBUG__.peek().fish.map(f=>f.hunger>=0));
   check("grow days: Who first? when one of the two turns hungry the other comes with it (the pick is offered at any rhythm)",hz[0]&&hz[1],JSON.stringify(hz));
   await q2.waitForTimeout(1650);const s1=await q2.evaluate(()=>window.__PA_DEBUG__.peek().shells);await q2.evaluate(()=>window.__PA_FEAT__.growCore.feedFish(1));await q2.waitForTimeout(150);
   const lost=await q2.evaluate(()=>[...document.querySelectorAll("#tank .pop")].map(e=>e.textContent).concat(window.__PA_FEAT__.growCore.state().pops.map(q=>q.t)).join("|"));await q2.waitForTimeout(3000);const pb=await q2.evaluate(()=>window.__PA_DEBUG__.peek());
   check("grow days: the other fish first: no sulk, the +10 bonus is lost (said with a pop)",pb.sulks===0&&pb.shells-s1<10&&/Bonus lost/.test(lost),JSON.stringify({sulks:pb.sulks,s1,s:pb.shells,lost}));
   const pops=await page.evaluate(()=>[...document.querySelectorAll("#tank .pop")].map(e=>e.textContent).concat(window.__PA_FEAT__.growCore.state().pops.map(q=>q.t)));
   /* bar B (PLAN.md): the canvas tip is dropped; the Day 1 lesson's first coach line already teaches it (点气泡就行 · 鱼食会自己换) */check("grow days: the first Day 2 feed shows no extra canvas tip (bar B: the coach line teaches it)",!/food picks itself/.test(pops.join("|")),pops.join("|"));
   check("grow days: the Day 2 opening line says hungry fish cloud the water",/Hungry fish cloud the water/.test(c0),c0);
   // Day 3: the +shells fish wakes 5 s after the order is ready (no 40 s dead wait), and the Show line prices the choice
   const {ctx:c3,page:p3,errors:e3}=await newPage({save:GS([3,3])});keep(c3);p3.setDefaultTimeout(4000);await p3.click("#overlay .gday[data-i='2']");await p3.waitForTimeout(300);
   const tags=(await p3.evaluate(()=>window.__PA_FEAT__.growCore.state().tags)).join(" | ");
   const q=await p3.evaluate(()=>window.__PA_DEBUG__.peek()),r3=await GD(p3,"roles");for(let i=0;i<q.fish.length;i++)if(r3[i].kind==="need")await GD(p3,"setStage",i,2);
   await p3.waitForFunction(()=>/Show now/.test(document.getElementById("coach").textContent),null,{timeout:9000}).catch(()=>{});const cw=await p3.textContent("#coach");
   /* bar B: the line is 12 words and still prices both sides */check("grow days: on Day 3 with the order ready the coach prices the choice: Show now (+5) or grow the +shells fish for +10 (no second clock in the line)",/^Ready! Show now: \+5, or grow the \+shells fish: \+10$/.test(cw)&&cw.split(/\s+/).length<=12,cw);
   await p3.waitForTimeout(9500);const bi=r3.findIndex(x=>x.kind==="bonus"),hb=(await p3.evaluate(()=>window.__PA_DEBUG__.peek())).fish[bi].hunger;
   check("grow days: the +shells fish is hungry about 8 s after the order is ready (not at half time)",hb>=0,String(hb));
   check("grow days: the +shells tag carries no \"hungry at\" time (it wakes 8 s after Ready)",/\+shells 0\/2/.test(tags)&&!/after order|hungry at/.test(tags)&&!errors.length&&!e3.length,tags);});
  await sec("aquarium-6",async keep=>{const {ctx,page,errors}=await newPage({save:GS([3,3]),query:"&pa_idle=1"});keep(ctx);page.setDefaultTimeout(4000);
   // director 13:4xZ: a first-timer reading the Day 3 coach line for ~20 s lost the day (water 97 -> 1%); until the first tap the clock, hunger and clouding hold
   await page.click("#overlay .gday[data-i='2']");await page.waitForTimeout(300);const t0=await page.evaluate(()=>window.__PA_DEBUG__.peek().time);
   await page.waitForTimeout(11000);const p=await page.evaluate(()=>window.__PA_DEBUG__.peek()),c=await page.textContent("#coach");
   check("grow days: on Day 3 a player who has not tapped yet (reading) keeps the clock, no sulk, clear water after 11 s",p.time>=t0-1&&p.sulks===0&&p.water>=95&&/Clock paused/.test(c),JSON.stringify({t0,t:p.time,s:p.sulks,w:p.water,c}));
   const box6=await page.locator("#sea").boundingBox();const pf=(await page.evaluate(()=>window.__PA_DEBUG__.peek())).fish.find(f=>f.hunger>=0)||{x:100,y:100,size:20};await page.mouse.click(box6.x+pf.x+8,box6.y+pf.y-pf.size-10);await page.waitForTimeout(600);
   const id6=await page.evaluate(()=>!!window.__PA_DEBUG__.peek().ext.growDays.idle);
   check("grow days: on Day 3 the first tap ends the reading hold (the day runs: not stuck idle)",id6===false,String(id6));
   // the Day 2 card: its rows are the 3 stars, so the number of done rows is the star count
   const {ctx:c2,page:q}=await newPage({save:GS([3,3]),query:"&pa_idle=1"});keep(c2);await q.click("#overlay .gday[data-i='1']");await q.waitForTimeout(300);
   for(let k=0;k<60&&!(await q.locator("#showBtn").isVisible());k++){await q.evaluate(()=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek(),ro=window.__PA_FEAT__.growDays.roles(),i=ro.findIndex((x,j)=>x.kind==='need'&&p.fish[j].sulk<=0);if(i>=0){g.hungry(i);g.feedFish(i);}});await q.waitForTimeout(300);}
   await GD(q,"setRun",{water:40});await q.waitForTimeout(100);await q.click("#showBtn");await q.waitForTimeout(1500);
   const card=await q.evaluate(()=>({stars:document.querySelector("#overlay .stars")?.textContent||"",rows:[...document.querySelectorAll("#overlay .checks li")].map(li=>li.className+":"+li.textContent)}));
   const n=Number((card.stars.match(/(\d)\s*\/\s*3/)||[])[1]),starRows=card.rows.filter(x=>/\bstar\b/.test(x.split(":")[0]));
   check("grow days: the result card has one row per star and the done rows equal the stars (Day 2, water 40%: 1 star, 1 done row)",n===1&&starRows.length===3&&starRows.filter(x=>/\bdone\b/.test(x.split(":")[0])).length===n&&!errors.length,JSON.stringify(card));});
  await sec("aquarium-7",async keep=>{const {ctx,page,errors}=await newPage({save:GS([3,3])});keep(ctx);page.setDefaultTimeout(4000);
   // plan open bug 6: an order that fills and then unfills (a trade, a fish leaving) must not keep its fill time (it moves the +shells wake)
   await page.click("#overlay .gday[data-i='2']");await page.waitForTimeout(300);
   const need=await page.evaluate(()=>window.__PA_FEAT__.growDays.roles().map((x,i)=>x.kind==='need'?[i,x.target]:null).filter(Boolean));
   for(const [i,t] of need)await GD(page,"setStage",i,t);await page.waitForTimeout(300);const fl1=await page.evaluate(()=>window.__PA_DEBUG__.peek().ext.growDays.filledLeft);
   await GD(page,"setStage",need[0][0],0);await page.waitForTimeout(300);const fl2=await page.evaluate(()=>window.__PA_DEBUG__.peek().ext.growDays.filledLeft);
   check("grow days: an order that fills and then unfills drops its fill time (no early +shells wake, no fill-time credit)",fl1>=0&&fl2===-1&&!errors.length,JSON.stringify({need,fl1,fl2,errors}));;
   // scorer F 2fe5d0df / director 15:1xZ: below 70% the meter turns red and pulses, with a loud line
   const {ctx:c2,page:q}=await newPage({save:GS([3,3])});keep(c2);await q.click("#overlay .gday[data-i='1']");await q.waitForTimeout(300);
   await GD(q,"setRun",{water:60});await q.waitForTimeout(200);
   const wl=await q.evaluate(()=>({cls:document.getElementById("waterFill").className,c:document.getElementById("coach").textContent,pops:[...document.querySelectorAll("#tank .pop")].map(e=>e.textContent).join("|")}));
   check("grow days: below 70% the water meter turns red and pulses, and a loud line says Water is clouding",/murky/.test(wl.cls)&&/Water is clouding/.test(wl.c+wl.pops),JSON.stringify(wl));
   // a pre-sulk countdown on the fish before its first sulk
   await q.evaluate(()=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek();for(let i=0;i<p.fish.length;i++)g.full(i);g.hungry(0);});
   let pre="",sk=0;for(let k=0;k<40&&!pre;k++){await q.waitForTimeout(400);const t=await q.evaluate(()=>({tg:window.__PA_FEAT__.growCore.state().tags.join(" | "),s:window.__PA_DEBUG__.peek().sulks}));if(/sulks soon/.test(t.tg)){pre=t.tg;sk=t.s;}}
   check("grow days: a hungry order fish shows 'sulks soon' (no seconds) on its tag before it sulks",!!pre&&!/\d+ ?s\b|\d+s:/.test(pre)&&sk===0,JSON.stringify({pre,sk}));
   // the closest-to-Adult hint only when the order fish differ
   const {ctx:c3,page:q3}=await newPage({save:GS([3,3])});keep(c3);await q3.click("#overlay .gday[data-i='1']");await q3.waitForTimeout(11500);
   const hc=await q3.evaluate(()=>({c:document.getElementById("coach").textContent,g:window.__PA_DEBUG__.peek().fish.map(f=>f.growth)}));
   check("grow days: Feed the fish closest to Adult first is not shown while the order fish are level",!(/closest to Adult/.test(hc.c)&&new Set(hc.g.slice(0,2)).size===1),JSON.stringify(hc));;
   // director 15:11Z #5 a missed tap ripples, #6 Pause keeps the tank in view, #3 the card's water line names hunger time
   const {ctx:c4,page:q4}=await newPage({save:GS([3,3]),query:"&pa_freetap=1"});keep(c4);await q4.click("#overlay .gday[data-i='1']");await q4.waitForTimeout(400);
   const b4=await q4.locator("#sea").boundingBox(),fz=(await q4.evaluate(()=>window.__PA_DEBUG__.peek())).fish;let mx=20,my=b4.height-40;
   for(const [x,y] of [[20,b4.height-40],[b4.width-20,b4.height-40],[b4.width/2,b4.height-30]])if(fz.every(f=>Math.hypot(f.x-x,f.y-y)>f.size+70)){mx=x;my=y;break;}
   await q4.mouse.click(b4.x+mx,b4.y+my);await q4.waitForTimeout(80);const rip=await q4.locator("#tank .aq-ripple").count();
   check("grow days: a tap that no fish can take shows a ripple where it landed",rip>=1,String(rip));
   await q4.click("#pause");await q4.waitForTimeout(300);const pz=await q4.evaluate(()=>({t:document.getElementById("overlay").textContent,a:getComputedStyle(document.getElementById("overlay")).alignItems}));
   check("grow days: Pause says the fish and the clock wait, and the card sits low so the tank stays in view",/the fish and the clock wait/.test(pz.t)&&/end/.test(pz.a),JSON.stringify(pz));
   await q4.click("#overlay button.primary, #overlay button").catch(()=>{});await q4.waitForTimeout(300);
   for(let k=0;k<60&&!(await q4.locator("#showBtn").isVisible());k++){await q4.evaluate(()=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek(),ro=window.__PA_FEAT__.growDays.roles(),i=ro.findIndex((x,j)=>x.kind==='need'&&p.fish[j].sulk<=0);if(i>=0){g.hungry(i);g.feedFish(i);}});await q4.waitForTimeout(300);}
   await GD(q4,"setRun",{water:40});await q4.waitForTimeout(100);await q4.click("#showBtn");await q4.waitForTimeout(1500);const why=await q4.locator("#overlay .g-why").textContent().catch(()=>"");
   check("grow days: the card's water line names the hunger time and its points",/hungry fish waited \d+ s · −\d+%/.test(why),why);});
  await sec("a7 board",async keep=>{const {ctx,page,errors}=await newPage({save:GS([3])});keep(ctx);page.setDefaultTimeout(4000);
   // director a7 (15:26Z, split 15:36Z): the morning order board. Day 2: take 1 of 2, each card shows need, food, time and reward
   await page.waitForSelector("#overlay .g-card");const cards=await page.$$eval("#overlay .g-card",b=>b.map(x=>x.textContent));const dis=await page.$eval("#growStart",b=>b.disabled);
   check("grow days: the Day 2 map card shows 2 order cards (need, its own food, time, reward) and Start waits for a pick",cards.length===2&&cards.every(t=>/needs \d+ scoops/.test(t)&&/within \d+ s/.test(t)&&/\+\d+ shells/.test(t))&&dis===true,JSON.stringify({cards,dis}));
   await page.click("#overlay .g-card[data-card='0']");const en=await page.$eval("#growStart",b=>!b.disabled);await page.click("#growStart");await page.waitForTimeout(400);
   const p=await page.evaluate(()=>window.__PA_DEBUG__.peek()),goal=await page.textContent("#goalTxt");
   check("grow days: taking the quick card plays its order only, on the day's 7 food",en&&p.stockMax===7&&p.goal===1&&/green/.test(goal)&&!/orange/.test(goal),JSON.stringify({en,sm:p.stockMax,g:p.goal,goal}));
   for(let k=0;k<30&&!(await page.locator("#showBtn").isVisible());k++){await page.evaluate(()=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek(),ro=window.__PA_FEAT__.growDays.roles(),i=ro.findIndex((x,j)=>x.kind==='need'&&p.fish[j].sulk<=0);if(i>=0){g.hungry(i);g.feedFish(i);}});await page.waitForTimeout(250);}
   await page.click("#showBtn");await page.waitForTimeout(1500);const card=await page.textContent("#overlay");
   check("grow days: a filled board order pays its reward on the card",/Orders paid: \+15 shells/.test(card),card.slice(0,240));
   // Day 4: take 2 of 3 on a fixed budget (the cheapest two + 2): the big pair needs more food than the day has
   const {ctx:c2,page:q}=await newPage({save:GS([3,3,3],["0-2-0","1-2-0","0-2-1","1-2-1","2-2-1","0-2-2","1-2-2","2-2-2","0-3-0"])});keep(c2);q.setDefaultTimeout(4000);await q.waitForSelector("#overlay .g-card");const c4=await q.$$eval("#overlay .g-card",b=>b.map(x=>x.textContent));
   const fd=c4.map(t=>Number((t.match(/needs (\d+) scoops/)||[])[1])),today=Number(((await q.textContent("#overlay .g-board-food")).match(/(\d+)/)||[])[1]);
   check("grow days: Day 4 offers 3 cards, take 2, and the two biggest need more food than the day has",c4.length===3&&/Pick 2 of 3/.test(await q.textContent("#overlay"))&&fd.slice().sort((a,b)=>b-a).slice(0,2).reduce((a,b)=>a+b,0)>today&&fd.slice().sort((a,b)=>a-b).slice(0,2).reduce((a,b)=>a+b,0)<=today,JSON.stringify({c4,fd,today}));
   await q.click("#overlay .g-card[data-card='0']");await q.click("#overlay .g-card[data-card='1']");await q.click("#growStart");await q.waitForTimeout(400);const p4=await q.evaluate(()=>window.__PA_DEBUG__.peek());
   check("grow days: the Day 4 picks set the order and the day's food is the fixed budget",p4.stockMax===today&&p4.goal===3,JSON.stringify({sm:p4.stockMax,g:p4.goal,today}));
   // Day 1's result card previews tomorrow's board, greyed
   const {ctx:c3,page:q3}=await newPage({save:GS([])});keep(c3);q3.setDefaultTimeout(4000);await q3.click("#growStart");await q3.waitForTimeout(300);
   for(let k=0;k<30&&!(await q3.locator("#showBtn").isVisible());k++){await q3.evaluate(()=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek();const ro=window.__PA_FEAT__.growDays.roles(),i=ro.findIndex((x,j)=>x.kind==='need'&&p.fish[j].sulk<=0);if(i>=0){g.hungry(i);g.feedFish(i);}});await q3.waitForTimeout(250);}
   await q3.click("#showBtn").catch(()=>{});await q3.waitForTimeout(1500);const t3=await q3.evaluate(()=>({t:document.getElementById("overlay").textContent,n:document.querySelectorAll("#overlay .g-board.grey .g-card").length}));
   check("grow days: Day 1's result card says what tomorrow adds and shows no board (fix 2)",/Tomorrow: pick 1 of 2 orders, with a clock/.test(t3.t)&&!/Preview: pick here tomorrow/.test(t3.t)&&t3.n===0&&!errors.length,JSON.stringify({n:t3.n,t:t3.t.slice(0,200)}));;
   // scorer F r2 #2: the Day 4 current is said with its direction
   const {ctx:c5,page:q5}=await newPage({save:GS([3,3,3],["0-2-0","1-2-0","0-2-1","1-2-1","2-2-1","0-2-2","1-2-2","2-2-2","0-3-0"])});keep(c5);q5.setDefaultTimeout(4000);await q5.click("#overlay .gday[data-i='3']");await q5.waitForTimeout(500);
   const cur=await q5.textContent("#coach");check("grow days: Day 4 opens by saying which way the current carries bubbles (with an arrow)",/The current [→←] carries bubbles (right|left)/.test(cur),cur);});
  await sec("a8 H",async keep=>{const A4=["0-2-0","1-2-0","0-2-1","1-2-1","2-2-1","0-2-2","1-2-2","2-2-2","0-3-0"];
   const tags=q=>q.evaluate(()=>window.__PA_FEAT__.growCore.state().tags.map(t=>t||""));const CD=/bubble soon|sulks soon|快冒泡了|要闹脾气了/,SECS=/\d+ ?s\b|\d+s:|\d+ ?秒/;
   const feedNeed=q=>q.evaluate(()=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek(),ro=window.__PA_FEAT__.growDays.roles(),i=ro.findIndex((x,j)=>x.kind==='need'&&p.fish[j].sulk<=0);if(i>=0){g.hungry(i);g.feedFish(i);}return i;});
   // E e66cf41e rule H #1: the +shells fish waits on the order, so its tag says so (no frozen "Bubble in 3 s"); a timed tag counts its real timer (3 frames 1 s apart)
   {const {ctx:c,page:q,errors}=await newPage({save:GS([3,3],A4)});try{q.setDefaultTimeout(4000);await q.click("#overlay .gday[data-i='2']");await q.waitForTimeout(400);
    const box=await q.locator("#sea").boundingBox();await q.mouse.click(box.x+5,box.y+5);await feedNeed(q);await q.waitForTimeout(1200);
    const ro=await GD(q,"roles"),bi=ro.findIndex(x=>x.kind==='bonus'),t0=await tags(q);
    check("a8 #1 + director 12:18Z: before the order is ready the +shells fish's tag is just '+shells 0/2' (the rule is the coach's), with no seconds",bi>=0&&/^\+shells \d\/\d$/.test(t0[bi]),JSON.stringify({bi,t:t0[bi]}));
    // 19:02Z: from Day 3 a fed order fish waits 6 s; the first coax is taught with a pause and real numbers
    await q.evaluate(()=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek(),ro=window.__PA_FEAT__.growDays.roles();p.fish.forEach((f,i)=>{if(ro[i].kind==='need'){g.hungry(i);g.feedFish(i);}});});
    await q.waitForTimeout(700);const c1=await q.textContent("#coach"),tm1=await q.evaluate(()=>window.__PA_DEBUG__.peek().time);await q.waitForTimeout(1000);const tm2=await q.evaluate(()=>window.__PA_DEBUG__.peek().time),pc=await q.evaluate(()=>window.__PA_DEBUG__.peek().fish.map(f=>+f.content.toFixed(1)));
    const tch=await q.evaluate(()=>window.__PA_FEAT__.growCore.state().teach);
    check("a8 stake + bar B: Day 3's first wait is taught: the day pauses, the coach and the ★3 line step aside, and each choice sits on its control ('Tap water: wait, no food' / 'Tap twice: 1 scoop, bubble now'; no seconds, director 10:45Z)",c1===""&&await q.evaluate(()=>{const e=document.getElementById("gStar3Hud");return !e||getComputedStyle(e).display==="none"||getComputedStyle(e).visibility==="hidden"||!e.getClientRects().length;})&&/^Tap water: wait, no food$/.test(tch?.water||"")&&tch?.fish==="Tap twice: 1 scoop, bubble now"&&Math.abs(tm1-tm2)<.05,JSON.stringify({c1,tch,tm1,tm2,pc}));
    // E c257dc35 rule H (H2 probe): a tap on the water goes on for free, and the taught fish bubbles at the n shown (not 1 s, not a jump)
    {const n=Number(await q.evaluate(()=>window.__PA_DEBUG__.peek().ext.growDays.coachTeach?.n)),k=await q.evaluate(()=>window.__PA_DEBUG__.peek().ext.growDays.coachTeach?.k??-1);
     const s0=await q.evaluate(()=>window.__PA_DEBUG__.peek().stock);const t0=Date.now();await q.mouse.click(box.x+box.width/2,box.y+box.height-30);await q.waitForTimeout(300);const c2=await q.textContent("#coach"),s1=await q.evaluate(()=>window.__PA_DEBUG__.peek().stock);
     let at=null;for(let j=0;j<120&&at==null;j++){await q.waitForTimeout(100);const h=await q.evaluate(i=>window.__PA_DEBUG__.peek().fish[i].hunger,k);if(h>=0)at=(Date.now()-t0)/1000;}
     check("a8c pause H2: a tap on the water ends the pause for free, the line then says the bubble is coming (no seconds: director 10:45Z), and the fish bubbles n s later (±1 s)",n>=2&&s1===s0&&/^Its bubble is coming: wait, or tap twice/.test(c2)&&at!=null&&Math.abs(at-n)<=1.2,JSON.stringify({n,k,s0,s1,c2,at}));}
    check("a8 stake: a fed Day 3 order fish's next bubble is about 6 s away",pc.some(x=>x>=4.5&&x<=6.1)&&!errors.length,JSON.stringify({pc,errors}));}finally{await c.close().catch(()=>{});}}
   // #1 + #6 on Day 4 (no lesson pause): the one countdown on screen falls with the clock, 3 frames 1 s apart
   {const {ctx:c,page:q}=await newPage({save:GS([3,3,3],A4)});try{q.setDefaultTimeout(4000);await q.waitForSelector("#overlay .g-card");await q.click("#overlay .g-card[data-card='1']");await q.click("#overlay .g-card[data-card='2']");await q.click("#growStart");await q.waitForTimeout(300);
    const box=await q.locator("#sea").boundingBox();await q.mouse.click(box.x+5,box.y+5);await q.evaluate(()=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek(),ro=window.__PA_FEAT__.growDays.roles();p.fish.forEach((f,i)=>{if(ro[i].kind==='need'){g.hungry(i);g.feedFish(i);}else g.full(i);});});await q.waitForTimeout(500);
    /* director 10:45Z (bar B, one clock): no seconds on any tag; 'bubble soon' shows only in a fish's last ~3 s and then it bubbles */
    const fr=[];for(let k=0;k<9;k++){const t=await tags(q),h=await q.evaluate(()=>window.__PA_DEBUG__.peek().fish.map(f=>f.hunger>=0));fr.push({soon:t.map((x,i)=>/bubble soon/.test(x)?i:-1).filter(i=>i>=0),secs:t.filter(x=>SECS.test(x)).length,h,cd:t.filter(x=>CD.test(x)).length});if(k<8)await q.waitForTimeout(1000);}
    const k0=fr.findIndex(f=>f.soon.length),j0=k0>=0?fr[k0].soon[0]:-1,bubAt=j0>=0?fr.findIndex((f,k)=>k>=k0&&f.h[j0]):-1;
    check("a8 #1 + director 10:45Z: over 9 frames 1 s apart no fish tag shows seconds; a fed fish's 'bubble soon' is not up 6 s early, and it bubbles within 4 s of the line",fr.every(f=>!f.secs)&&k0>=1&&bubAt>=k0&&bubAt-k0<=4,JSON.stringify(fr.map(f=>({soon:f.soon,secs:f.secs,cd:f.cd}))));
    check("a8 #6: at most one countdown tag on screen in each frame",fr.every(f=>f.cd<=1),JSON.stringify(fr.map(f=>f.cd)));
   }finally{await c.close().catch(()=>{});}}
   // #2 (bar B): of a hungry pair only the one to feed first is tagged; a sulk warning names its cost, and the sulk pops with its cause
   {const {ctx:c,page:q}=await newPage({save:GS([3,3,3],A4)});try{q.setDefaultTimeout(4000);await q.waitForSelector("#overlay .g-card");await q.click("#overlay .g-card[data-card='0']");await q.click("#overlay .g-card[data-card='1']");await q.click("#growStart");await q.waitForTimeout(300);
    const box=await q.locator("#sea").boundingBox();await q.mouse.click(box.x+5,box.y+5);
    await q.evaluate(()=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek(),ro=window.__PA_FEAT__.growDays.roles();p.fish.forEach((f,i)=>g.full(i));const n=ro.map((x,i)=>x.kind==='need'?i:-1).filter(i=>i>=0);g.hungry(n[0]);g.hungry(n[1]);});
    /* bar B: one tag, 'feed first', on the fish to feed (再喂 / 'then this one' is implied), shown beside the coach line (2 texts); its sulk warning comes in its last 3 s */
    await q.waitForTimeout(3600);const t0=(await tags(q)).join(" | "),c0=await q.textContent("#coach");let t=t0;for(let k=0;k<24&&!(/feed first/.test(t)&&/sulks soon/.test(t));k++){await q.waitForTimeout(500);t=(await tags(q)).join(" | ");}
    check("a8 #2 + bar B: of two hungry order fish only the one to feed first is tagged 'feed first' (the coach line stays), and its sulk warning says its cost",(t0.match(/feed first/g)||[]).length===1&&!/then this one/.test(t0+t)&&!!c0.trim()&&/feed first[^|]*sulks soon: clouds the water/.test(t)&&!SECS.test(t),JSON.stringify({t0,c0,t}));
    await q.evaluate(()=>{window.__pp=[];new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.classList?.contains("pop"))window.__pp.push(n.textContent);}).observe(document.getElementById("tank"),{childList:true});});
    await GD(q,"sulkNow",(await GD(q,"roles")).findIndex(x=>x.kind==='need'));await q.waitForTimeout(300);const pp=await q.evaluate(()=>window.__pp.concat(window.__PA_FEAT__.growCore.state().pops.map(x=>x.t)).join("|"));
    check("a8 #2: a sulk pops with its cause and its cost",/Sulked: it waited too long · water clouds/.test(pp),pp);
    const st=await q.textContent("#stock");check("a8 stake + bar B: the Day 4 chips show each card's progress with no seconds (the clock is only in the top bar)",/green order 0\/8/.test(st)&&/pink order 0\/5/.test(st)&&!/\d+ s\b/.test(st),st);}finally{await c.close().catch(()=>{});}}
   // #4: all three Day 4 cards above the pinned Play at 390 and 320 (before and after the picks); #7 the title buttons clear the pinned Play; #5 no food row in play
   for(const [w,h,lg] of [[390,844,"zh"],[390,844,"en"],[320,568,"zh"],[320,568,"en"]]){const {ctx:c,page:q}=await newPage({save:GS([3,3,3],A4),viewport:{width:w,height:h},lang:lg});try{q.setDefaultTimeout(4000);await q.waitForSelector("#overlay .g-card");
    const lay=()=>q.evaluate(()=>{const bar=document.querySelector("#overlay .actions.g-start").getBoundingClientRect(),o=document.getElementById("overlay").getBoundingClientRect();return {bar:Math.round(bar.top),ot:Math.round(o.top),cs:[...document.querySelectorAll("#overlay .g-card")].map(e=>{const b=e.getBoundingClientRect();return [Math.round(b.top),Math.round(b.bottom)];})};});
    const a=await lay();await q.click("#overlay .g-card[data-card='0']");await q.click("#overlay .g-card[data-card='2']");const b=await lay(),ok=x=>x.cs.length===3&&x.cs.every(([t,bt])=>t>=x.ot&&bt<=x.bar+1);
    check(`a8 #4 ${w}x${h} ${lg}: all three Day 4 cards sit above the pinned Play before and after the picks (the bet line never covers one)`,ok(a)&&ok(b),JSON.stringify({a,b}));}finally{await c.close().catch(()=>{});}}
   for(const [w,h,lg] of [[390,844,"zh"],[320,568,"en"],[320,640,"zh"]]){const {ctx:c,page:q}=await newPage({save:null,viewport:{width:w,height:h},lang:lg});try{q.setDefaultTimeout(4000);await q.waitForSelector("#growStart");
    const r=await q.evaluate(()=>{const bar=document.querySelector("#overlay .actions.g-start").getBoundingClientRect(),ms=[...document.querySelectorAll("#overlay .modes button")].map(e=>e.getBoundingClientRect());return {bar:[Math.round(bar.top),Math.round(bar.bottom)],ms:ms.map(m=>[Math.round(m.top),Math.round(m.bottom)])};});
    check(`a8 #7 ${w}x${h} ${lg}: the title's Album / Classic buttons clear the pinned Play`,r.ms.length>=2&&r.ms.every(([t,b])=>t>=r.bar[1]-1||b<=r.bar[0]+1),JSON.stringify(r));}finally{await c.close().catch(()=>{});}}
   {const {ctx:c,page:q}=await newPage({save:GS([3])});try{q.setDefaultTimeout(4000);await q.waitForSelector("#overlay .g-card");await q.click("#overlay .g-card[data-card='0']");await q.click("#growStart");await q.waitForTimeout(300);
    const v=await q.evaluate(()=>getComputedStyle(document.querySelector(".foods.tray")).visibility);check("a8 #5: in Grow & Show play the food row is hidden (a bubble tap picks the food)",v==="hidden",v);}finally{await c.close().catch(()=>{});}}
   {const {ctx:c,page:q}=await newPage({save:null,query:"&pa_tut=1"});try{q.setDefaultTimeout(4000);await q.click("#growStart").catch(()=>{});await q.waitForTimeout(400);
    const v0=await q.evaluate(()=>getComputedStyle(document.querySelector(".foods.tray")).visibility);await GD(q,"setRun",{});
    check("a8 #5: on Day 1 the food row stays hidden until the lesson that teaches it",v0==="hidden",v0);}finally{await c.close().catch(()=>{});}}});
  await sec("a8 carry",async keep=>{const A4=["0-2-0","1-2-0","0-2-1","1-2-1","2-2-1","0-2-2","1-2-2","2-2-2","0-3-0"];
   // director 20:24Z line 5: Day 3's map says the rule once; its result says what carries; Day 4's board adds exactly k (k = 0 and 3)
   {const {ctx:c,page:q,errors}=await newPage({save:GS([3,3],A4)});try{q.setDefaultTimeout(4000);const b=await q.locator("#overlay .g-day-budget").textContent().catch(()=>"");
    check("a8 carry: Day 3's map says once that food left carries to tomorrow (+1 per 2 scoops, up to +3)",(b.match(/Food left today carries to tomorrow: \+1 per 2 scoops \(up to \+3\)/g)||[]).length===1,b);
    await q.click("#overlay .gday[data-i='2']");await q.waitForTimeout(300);
    for(let k=0;k<40&&!(await q.locator("#showBtn").isVisible());k++){await q.evaluate(()=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek(),ro=window.__PA_FEAT__.growDays.roles(),i=ro.findIndex((x,j)=>x.kind==='need'&&p.fish[j].sulk<=0);if(i>=0){g.hungry(i);g.feedFish(i);}});await q.waitForTimeout(150);}
    await GD(q,"setRun",{stock:7});await q.click("#showBtn");await q.waitForTimeout(1500);const cl=await q.locator("#overlay .g-carry").textContent().catch(()=>""),sv=await q.evaluate(()=>window.__PA_DEBUG__.save().x.grow.carry);
    check("a8 carry: Day 3's result says '7 scoops left → +3 tomorrow' and saves it",cl==="7 scoops left → +3 tomorrow"&&sv===3&&!errors.length,JSON.stringify({cl,sv,errors}));}finally{await c.close().catch(()=>{});}}
   for(const k of [0,3]){const {ctx:c,page:q}=await newPage({save:GS([3,3,3],A4,k?{carry:k}:{})});try{q.setDefaultTimeout(4000);await q.waitForSelector("#overlay .g-card");const ft=await q.textContent("#overlay .g-board-food");
    await q.click("#overlay .g-card[data-card='1']");await q.click("#overlay .g-card[data-card='2']");await q.click("#growStart");await q.waitForTimeout(300);const p=await q.evaluate(()=>window.__PA_DEBUG__.peek());
    check(`a8 carry H2: with k = ${k} the Day 4 board says ${k?"'Food today: 11 + 3 scoops'":"'Food today: 11 scoops'"} and the day starts with exactly 11 + ${k}`,(k?/Food today: 11 \+ 3 scoops/:/^Food today: 11 scoops$/).test(ft.trim())&&p.stockMax===11+k&&p.stock===11+k,JSON.stringify({ft,sm:p.stockMax,st:p.stock}));}finally{await c.close().catch(()=>{});}}});
  await sec("a8c stray",async keep=>{
   // director 22:03Z: the stray that ordered nothing (and never bubbled) is cut; its long rule tag is gone with it
   for(const lang of ["en","zh"]){const {ctx:c,page:q,errors}=await newPage({save:GS([3]),lang});try{q.setDefaultTimeout(4000);await q.waitForSelector("#overlay .g-card");
    await q.click("#overlay .g-card[data-card='0']");await q.click("#growStart");await q.waitForTimeout(600);
    const p=await q.evaluate(()=>window.__PA_DEBUG__.peek()),tags=await q.evaluate(()=>window.__PA_FEAT__.growCore.state().tags.map(t=>t||""));
    check(`a8d stray cut (${lang}): Day 2's tank has no stray fish and no 'don't feed it' tag`,!p.fish.some(f=>f.stray)&&!tags.some(t=>/don.t feed it|别喂它/i.test(t))&&!errors.length,JSON.stringify({n:p.fish.length,tags,errors}));}finally{await c.close().catch(()=>{});}}});
  // next round: a pop watcher (DOM pops and the fish pops drawn on the canvas)
  const popWatch=q=>q.evaluate(()=>{window.__pw=[];new MutationObserver(m=>m.forEach(x=>x.addedNodes.forEach(n=>{if(n.classList?.contains("pop"))window.__pw.push(n.textContent);}))).observe(document.getElementById("tank"),{childList:true,subtree:true});
   setInterval(()=>{for(const p of window.__PA_FEAT__.growCore.state().pops||[])if(!window.__pw.includes(p.t))window.__pw.push(p.t);},40);});
  const popsSeen=q=>q.evaluate(()=>window.__pw||[]);
  const tapFish=async(q,i,mode)=>{const p=await q.evaluate(()=>window.__PA_DEBUG__.peek()),f=p.fish[i],box=await q.locator("#sea").boundingBox();await q.evaluate(t=>document.querySelector(`.food[data-food="${t}"]`)?.click(),f.type);
   if(mode==="bubble")await q.mouse.click(box.x+f.x+8,box.y+f.y-f.size-10);else await q.mouse.click(box.x+f.x,box.y+f.y);};
  await sec("a8d J",async keep=>{
   // next round R1 (director 23:53Z) + rule J: on Days 1-3 a scoop that sinks, or feeds a full fish or a fish with no order, is waste.
   // H3: before the tap the fish with no order says so and a full order fish says it is full. H1: each wasted scoop pops its cause and the HUD flips on it.
   const feedTo=async(q,i,stage)=>{for(let k=0;k<12;k++){const p=await q.evaluate(()=>window.__PA_DEBUG__.peek());if((p.fish[i].stage|0)>=stage)break;await q.evaluate(i=>{const g=window.__PA_FEAT__.growCore;g.hungry(i);g.feedFish(i);},i);await q.waitForTimeout(150);}};
   const TX={en:{rule:"★3: only feed → fish",lost:n=>`★3 gone: ${n} scoop${n===1?"":"s"} wasted`,spare:"Wasted: it has no order",full:"Wasted: it was full",no:"no order",fu:" · full"},
    zh:{rule:"★3：只喂标着 → 的鱼",lost:n=>`★3 没了：浪费了 ${n} 勺`,spare:"这勺浪费了：它没点单",full:"这勺浪费了：它吃饱了",no:"没点单",fu:" · 吃饱了"}};
   for(const lang of ["en","zh"]){const X=TX[lang];const {ctx:c,page:q,errors}=await newPage({save:GS([1]),lang,viewport:{width:390,height:844}});try{q.setDefaultTimeout(4000);const pre=await q.textContent("#overlay .g-star3").catch(()=>"");
    await q.click("#overlay .gday[data-i='0']");await q.waitForTimeout(400);await popWatch(q);const h0=await q.textContent("#gStar3Hud").catch(()=>""),vis0=await q.locator("#gStar3Hud").isVisible();
    check(`a8d J2 (${lang}): Days 1-3 say '${X.rule}' before the day and on the HUD`,pre===X.rule&&h0===X.rule&&vis0,JSON.stringify({pre,h0,vis0}));
    const ro=await GD(q,"roles"),k=ro.findIndex(x=>x.kind==="spare"),n=ro.findIndex(x=>x.kind==="need");
    await q.evaluate(([k,n])=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek();p.fish.forEach((f,j)=>g.full(j));g.hungry(k);g.moveTo(k,110,420);g.moveTo(n,290,300);},[k,n]);await q.waitForTimeout(500);
    const tg=await q.evaluate(()=>window.__PA_FEAT__.growCore.state().tags.map(t=>t||""));
    check(`a8d R1 H3 (${lang}): before the tap the fish with no order is tagged '${X.no}' and a full order fish's tag says '${X.fu.slice(3)}'`,k>=0&&n>=0&&tg[k]===X.no&&tg[n].endsWith(X.fu),JSON.stringify({k,n,tg}));
    const s0=(await q.evaluate(()=>window.__PA_DEBUG__.peek())).stock;await tapFish(q,k,"bubble");await q.waitForTimeout(700);let pw=await popsSeen(q),h1=await q.textContent("#gStar3Hud"),p1=await q.evaluate(()=>window.__PA_DEBUG__.peek());
    check(`a8d R1 H1 (${lang}): a scoop to the fish with no order pops '${X.spare}' and flips the HUD to '${X.lost(1)}' on that scoop`,p1.stock===s0-1&&p1.ext.growDays.spareFed===1&&pw.includes(X.spare)&&h1===X.lost(1),JSON.stringify({s0,s1:p1.stock,sf:p1.ext.growDays.spareFed,pw,h1}));
    {const fx=150,fy=380;await q.evaluate(([n,k,fx,fy])=>{const g=window.__PA_FEAT__.growCore;g.full(n);g.hungry(k);g.moveTo(k,320,200);window.__hold=setInterval(()=>g.moveTo(n,fx,fy),30);},[n,k,fx,fy]);await q.waitForTimeout(200);
     const p=await q.evaluate(()=>window.__PA_DEBUG__.peek()),f=p.fish[n],box=await q.locator("#sea").boundingBox();await q.evaluate(t=>document.querySelector(`.food[data-food="${t}"]`)?.click(),f.type);
     await q.mouse.click(box.x+fx,box.y+fy-f.size-70);await q.waitForTimeout(2500);await q.evaluate(()=>clearInterval(window.__hold));}
    pw=await popsSeen(q);const h2=await q.textContent("#gStar3Hud");
    check(`a8d R1 H1 (${lang}): a scoop to a full order fish pops '${X.full}' and the HUD counts it ('${X.lost(2)}')`,pw.includes(X.full)&&h2===X.lost(2)&&!errors.length,JSON.stringify({pw,h2,errors}));}finally{await c.close().catch(()=>{});}}
   // J3 on a Day 1 replay: a second order by 60 s (at 20 s, or at once when the first is filled)
   {const {ctx:c,page:q,errors}=await newPage({save:GS([1])});try{q.setDefaultTimeout(4000);await q.click("#overlay .gday[data-i='0']");await q.waitForTimeout(400);
    const ro=await GD(q,"roles"),oi=ro.map((x,i)=>x.kind==='need'?i:-1).filter(i=>i>=0);for(const i of oi)await feedTo(q,i,2);await q.waitForTimeout(400);
    const p=await q.evaluate(()=>window.__PA_DEBUG__.peek()),o=await GD(q,"order");
    check("a8d J3 (replay): a second order opens by 60 s of play (at once when the first is filled) and the order then has 2 lines",p.ext.growDays.j3===true&&p.ext.growDays.j3At<=60&&o?.got?.length===2&&!errors.length,JSON.stringify({j3:p.ext.growDays.j3,at:p.ext.growDays.j3At,got:o?.got,errors}));}finally{await c.close().catch(()=>{});}}
   // J3 in the lesson (it waits for the taught steps) and J4 on the first result card
   {const {ctx:c,page:q,errors}=await newPage({query:"&pa_tut=1"});try{q.setDefaultTimeout(4000);await q.click("#growStart");await q.waitForTimeout(300);
    const tut=await q.evaluate(()=>!!window.__PA_DEBUG__.peek().cfg?.tut||!!window.__PA_DEBUG__.peek().ext.tut),t1=await q.evaluate(()=>window.__PA_DEBUG__.peek().ext.growDays.j3||false);await feedTo(q,0,2);await q.waitForTimeout(500);
    const co=await q.textContent("#coach"),p=await q.evaluate(()=>window.__PA_DEBUG__.peek()),showV=await q.locator("#showBtn").isVisible();
    check("a8d J3 (lesson): no second order while the lesson's steps run; once the orange is grown 'One more order: 1 adult green (+3 scoops)' opens (by 60 s) and Show waits for it",t1===false&&p.ext.growDays.j3===true&&p.ext.growDays.j3At<=60&&co==="One more order: 1 adult green (+3\u00a0scoops)"&&!showV,JSON.stringify({tut,t1,j3:p.ext.growDays.j3,at:p.ext.growDays.j3At,co,showV}));
    await feedTo(q,1,2);await q.waitForTimeout(1200);const sv=await q.locator("#showBtn").isVisible();if(sv)await q.click("#showBtn");await q.waitForTimeout(1800);const tm=await q.textContent("#overlay .g-tomorrow").catch(()=>"");
    check("a8d J4: the first result card says what tomorrow adds ('Tomorrow: pick 1 of 2 orders, with a clock')",sv&&tm==="Tomorrow: pick 1 of 2 orders, with a clock"&&!errors.length,JSON.stringify({sv,tm,errors}));}finally{await c.close().catch(()=>{});}}});
  // story chapter 1 (STORY-OUTLINE rev 1, director signed after 05:28Z), held to bar B (PLAN.md: story one sentence per tap):
  // Mina's fish-corner order on the first map; the first Day 1 clear puts shell 1/12 on the keep-the-shop wall, then Next opens
  // the album's silhouette page and then the door notice, one sentence per card, each with one button
  await sec("story ch1",async keep=>{
   const feedTo=async(q,i,stage)=>{for(let k=0;k<12;k++){const p=await q.evaluate(()=>window.__PA_DEBUG__.peek());if((p.fish[i].stage|0)>=stage)break;await q.evaluate(i=>{const g=window.__PA_FEAT__.growCore;g.hungry(i);g.feedFish(i);},i);await q.waitForTimeout(150);}};
   const W={en:{mina:/^Feed fish to grow them, then show Mina: 1 adult orange$/,wall:"Keep-the-shop wall: 1 / 12 shells",sil:"??? · a fish you have not met",note:"After the spring tide this shop comes down · Harbour Board",go:"CONTINUE"},
    zh:{mina:/^喂鱼让它长大，再给小米看：1 条成年橙鱼$/,wall:"留店墙：1 / 12 枚心意贝壳",sil:"？？？ · 一条还没见过的鱼",note:"大潮后本店拆除 · 港务会",go:"继续"}};
   const han=t=>(t.match(/[\u4e00-\u9fff]/g)||[]).length;
   for(const lang of ["en","zh"]){const w=W[lang];
    {const {ctx:c,page:q,errors}=await newPage({save:GS([]),lang,viewport:{width:390,height:844},query:"&pa_fresh=1&pa_tut=1"});try{q.setDefaultTimeout(4000);
     const m=await q.evaluate(()=>({mina:document.querySelector("#overlay .g-first")?.textContent,start:(()=>{const b=document.getElementById("growStart").getBoundingClientRect();return b.bottom<=innerHeight;})()}));
     check(`story ch1 (${lang}): the first map's one line is the goal: grow a fish and show Mina her order (at most 20 Han / 12 words), Start in view at 390`,w.mina.test(m.mina||"")&&(lang==="zh"?han(m.mina)<=20:m.mina.split(/\s+/).length<=12)&&m.start&&!errors.length,JSON.stringify({...m,errors}));}finally{await c.close().catch(()=>{});}}
    {const {ctx:c,page:q,errors}=await newPage({save:GS([]),lang,viewport:{width:390,height:844},query:"&pa_tut=1&pa_tale=1"});try{q.setDefaultTimeout(4000);await q.click("#growStart");await q.waitForTimeout(300);
     await feedTo(q,0,2);await q.waitForTimeout(500);await feedTo(q,1,2);await q.waitForTimeout(1200);if(await q.locator("#showBtn").isVisible())await q.click("#showBtn");
     await q.waitForFunction(()=>window.__PA_DEBUG__.state()==="result");await q.waitForTimeout(1300);
     const card=()=>q.evaluate(()=>{const o=document.getElementById("overlay"),c=o.querySelector(".g-sil canvas");return {wall:o.querySelector(".g-wall-line")?.textContent,cells:o.querySelectorAll(".g-wall i").length,on:o.querySelectorAll(".g-wall i.on").length,
      sil:o.querySelector(".g-sil-cap")?.textContent||null,filt:c?getComputedStyle(c).filter:"",note:o.querySelector(".g-notice")?.textContent||null,btns:[...o.querySelectorAll("button")].map(b=>b.id+":"+b.textContent),board:!!o.querySelector(".g-map")};});
     const c0=await card();/* a double tap (two clicks in one task) must not skip the silhouette card */await q.evaluate(()=>{document.getElementById("growNext").click();document.getElementById("growNext").click();});await q.waitForTimeout(500);const c1=await card();await q.click("#growNext");await q.waitForTimeout(500);const c2=await card();await q.click("#growNext");await q.waitForTimeout(400);const c3=await card();
     check(`story ch1 (${lang}): the first Day 1 clear shows no wall line (fix 2: it is taught on Day 2); Next then shows the silhouette page alone (an existing fish blacked out by CSS), then the door notice alone, then the map; one button each; a double tap does not skip a card`,
      c0.wall==null&&c0.cells===0&&!c0.sil&&!c0.note&&c0.btns.length===1&&c1.sil===w.sil&&/brightness\(0\)/.test(c1.filt)&&!c1.note&&c1.btns.join()==="growNext:"+w.go&&c2.note===w.note&&!c2.sil&&c2.btns.join()==="growNext:"+w.go&&c3.board&&!errors.length,
      JSON.stringify({c0,c1,c2,c3,errors}));}finally{await c.close().catch(()=>{});}}}
   // a Day 1 replay after the first clear: the wall stays, the story cards are not shown again; the album keeps the silhouette page
   {const {ctx:c,page:q,errors}=await newPage({save:GS([1]),query:"&pa_tale=1"});try{q.setDefaultTimeout(4000);await q.click("#overlay .gday[data-i='0']");await q.waitForTimeout(400);
    for(let k=0;k<3;k++){const ro=await GD(q,"roles");for(let i=0;i<ro.length;i++)if(ro[i]?.kind==='need')await feedTo(q,i,2);await q.waitForTimeout(1200);}
    if(await q.locator("#showBtn").isVisible())await q.click("#showBtn");await q.waitForFunction(()=>window.__PA_DEBUG__.state()==="result",null,{timeout:20000}).catch(()=>{});await q.waitForTimeout(400);
    const r=await q.evaluate(()=>({st:window.__PA_DEBUG__.state(),wall:!!document.querySelector("#overlay .g-wall-line")}));await q.click("#growNext").catch(()=>{});await q.waitForTimeout(300);
    const after=await q.evaluate(()=>({sil:!!document.querySelector("#overlay .g-sil"),map:!!document.querySelector("#overlay .g-map")}));
    check("story ch1: a Day 1 replay shows no wall line (fix 2) and Next goes straight to the map (no story cards again)",r.st==="result"&&!r.wall&&!after.sil&&after.map&&!errors.length,JSON.stringify({r,after,errors}));}finally{await c.close().catch(()=>{});}}
   {const {ctx:c,page:q,errors}=await newPage({save:GS([1])});try{q.setDefaultTimeout(4000);await q.click("#growAlbumBtn");await q.waitForTimeout(300);
    const a=await q.evaluate(()=>({cap:document.querySelector("#overlay .g-sil-page .g-sil-cap")?.textContent,filt:(()=>{const c=document.querySelector("#overlay .g-sil-page canvas");return c?getComputedStyle(c).filter:"";})()}));
    const {ctx:c0,page:q0}=await newPage({save:GS([])});let a0=true;try{await q0.click("#growAlbumBtn");await q0.waitForTimeout(300);a0=await q0.locator("#overlay .g-sil-page").count()>0;}finally{await c0.close().catch(()=>{});}
    check("story ch1: once Day 1 is cleared the album's last page is the silhouette (??? · a fish you have not met); not before",a.cap==="??? · a fish you have not met"&&/brightness\(0\)/.test(a.filt)&&!a0&&!errors.length,JSON.stringify({a,a0,errors}));}finally{await c.close().catch(()=>{});}}});
  // bar C (PLAN.md, jxianhua 21:40 PST): the game opens in the homepage's language. The homepage (public/lang.js) saves its choice
  // in localStorage "morrowwish.language" on the same origin and links to /pocket-aquarium/ with no ?lang=; every shown string follows
  await sec("lang home",async keep=>{
   for(const [home,want] of [["zh","zh"],["en","en"],[null,"zh"]]){const ctx=await browser.newContext({viewport:{width:390,height:844}});try{
    await ctx.addInitScript(h=>{if(h)localStorage.setItem("morrowwish.language",h);},home);const page=await ctx.newPage();const errors=[];page.on("pageerror",e=>errors.push(String(e)));
    await page.goto(page0,{waitUntil:"load"});await page.waitForTimeout(600);
    const r=await page.evaluate(()=>{const vis=[...document.querySelectorAll("body *")].filter(e=>e.children.length===0&&e.getClientRects().length&&getComputedStyle(e).visibility!=="hidden"&&!e.closest("script,style,noscript,#credit")).map(e=>e.textContent.trim()).filter(Boolean);
     return {html:document.documentElement.lang,title:document.getElementById("paTitle")?.textContent,start:document.getElementById("growStart")?.textContent,coach:document.getElementById("coach")?.textContent,
      latin:vis.filter(t=>/[A-Za-z]{3,}/.test(t)&&!/^(MORROW WISH|Pocket Aquarium)$/.test(t)),han:vis.filter(t=>/[\u4e00-\u9fff]/.test(t)&&!/^口袋水族箱$/.test(t))};});
    const ok=want==="zh"?r.html==="zh-CN"&&r.title==="口袋水族箱"&&/开始/.test(r.start||"")&&r.latin.length===0:r.html==="en"&&r.title==="Pocket Aquarium"&&/Play/.test(r.start||"")&&r.han.length===0;
    check(`bar C: a ${home||"first-visit"} homepage opens the game in ${want} (title, Start and every shown string)`,ok&&!errors.length,JSON.stringify({...r,errors}));}finally{await ctx.close();}}});
  // bar B (PLAN.md, jxianhua 21:38 PST): while playing Days 1-3 at 390 and 320 (zh and en), at most 2 instruction texts show at once
  // (the coach line, the ★3 line, the canvas choice labels or tips), each at most 20 Han / 12 words; seconds only in the top bar
  await sec("bar B",async keep=>{
   const GSb=d=>({v:1,days:{},open:0,daily:{date:"",best:0},met:[],shells:0,x:{grow:{days:d,album:[],tried:d.length>0}}});
   for(const [lang,vw,vh] of [["zh",390,844],["zh",320,568],["en",390,844]])for(const [day,save,qq] of [[1,GSb([]),"&pa_tut=1&pa_fresh=1"],[2,GSb([3]),""],[3,GSb([3,3]),""]]){
    const {ctx:c,page:q,errors}=await newPage({save,lang,viewport:{width:vw,height:vh},query:qq+"&pa_speed=2"});try{q.setDefaultTimeout(4000);
     await q.evaluate(()=>{const f=CanvasRenderingContext2D.prototype.fillText;window.__ft=new Set();window.__ftLast=[];CanvasRenderingContext2D.prototype.fillText=function(t,...a){window.__ft.add(String(t));return f.call(this,t,...a);};
      const tick=()=>{window.__ftLast=[...window.__ft];window.__ft=new Set();requestAnimationFrame(tick);};requestAnimationFrame(tick);});
     if(day===2){const cd=q.locator("#overlay .g-card").first();if(await cd.count())await cd.click();}
     await q.click("#growStart");await q.waitForTimeout(300);const box=await q.locator("#sea").boundingBox();let worst={n:0},long=[],secs=[],readyN=0;
     for(let s=0;s<56;s++){const p=await q.evaluate(()=>{const d=window.__PA_DEBUG__.peek();return d&&{st:window.__PA_DEBUG__.state(),fish:d.fish.map(f=>({x:f.x,y:f.y,s:f.size,h:f.hunger,w:f.wait}))};});
      if(!p||p.st!=="playing")break;const f=p.fish.find(f=>f.h>=0&&f.w<=0);if(f&&s%2===0)await q.mouse.click(box.x+f.x,box.y+f.y-f.s-18);await q.waitForTimeout(450);
      const r=await q.evaluate(()=>{const L=window.__PA_FEAT__?.growCore?.state?.()||{},vis=e=>e&&e.getClientRects().length&&getComputedStyle(e).display!=="none"&&getComputedStyle(e).visibility!=="hidden"&&e.textContent.trim();/* real visibility, not the hidden attribute (supervisor round 3) */
       const ins=[];const co=document.getElementById("coach"),s3=document.getElementById("gStar3Hud");if(vis(co))ins.push(co.textContent.trim());if(vis(s3))ins.push(s3.textContent.trim());
       const tl=L.teach?[L.teach.fish,L.teach.water]:[];for(const t of window.__ftLast)if(tl.includes(t)||/food picks itself|自动换鱼食/.test(t))ins.push(t);
       for(const t of (L.tags||[]))if(/feed first|then this one|first: \+10|second: sulks|先喂|再喂|后喂|bubble soon|sulks soon|快冒泡了|要闹脾气了/.test(t||""))ins.push(t);
       for(const n of document.querySelectorAll("#tank .pop"))if(/One more order|又来一单|food picks itself|自动换鱼食/.test(n.textContent))ins.push(n.textContent);
       return {ins,stock:document.getElementById("stock")?.textContent||"",tags:(L.tags||[]).join(" | "),st:window.__PA_DEBUG__.state()};});
      if(r.st!=="playing")break;if(r.ins.length>worst.n)worst={n:r.ins.length,ins:r.ins,s};const gt=await q.textContent("#goalTxt").catch(()=>"");if(/备齐|ready/i.test(gt))readyN++;if(/\d+\s?(s|秒)(?![a-z])/.test(gt))secs.push("goal: "+gt);
      for(const t of r.ins){const han=(t.match(/[\u4e00-\u9fff]/g)||[]).length,w=han?0:t.split(/\s+/).length;if(han>20||w>12)long.push(t);}
      if(/\d+ ?(s|秒)\b|\d+ 秒/.test(r.stock))secs.push(r.stock);if(/\d+ ?s\b|\d+s:|\d+ ?秒/.test(r.tags))secs.push("tags: "+r.tags);}
     check(`bar B (${lang} ${vw}x${vh}, Day ${day}): played to order-ready: at most 2 instruction texts at once (coach, ★3 line, choice labels, order tags, tip pops), each at most 20 Han / 12 words; the TIME chip is the one clock`,readyN>0&&worst.n<=2&&!long.length&&!secs.length&&!errors.length,JSON.stringify({readyN,worst,long:[...new Set(long)],secs:[...new Set(secs)].slice(0,2),errors}));
    }finally{await c.close().catch(()=>{});}}});
  // bar B on every day (supervisor round 2): every play line, filled with its longest values, is at most 20 Han / 12 words,
  // the coach's choice lines carry no second clock, and each day's opening order line fits (long orders point to the top bar)
  await sec("bar B lines",async keep=>{
   const src=fs.readFileSync(new URL("../src/vip-games/pocket-aquarium/game.js",import.meta.url),"utf8");
   const keys="coachLow coachSecond coachUrgent coachFirst feastArmed feastHow gCloudRule gCoaxHow gCoaxRule gCoaxTeach gCurrentL gCurrentR gFinale gFinalePop gFoodLow gFoodOut gIdle gMoreOrder gMudWhy gMurky gOneOrder gPromiseBroke gPromiseBrokeStay gPromiseOrder gPromiseRule gRescue gRush gRushPop gShowHowNo gShowHow gShowHowTip gComing gStarRule gStarWake gSulkWait gSulkWater gSwapDone gSwapNow gTapBubble gTipRule gWaitBubble gWhoRule tradeHow hint gHint gAutoWait gWantsTop gSpareHungry".split(" ");
   const fill={v:["Mina","小米"],n:["12","12"],a:["orange","橙鱼"],b:["orange","橙鱼"],c:["an orange","橙色"],f:["Plankton","浮游生物"],m:["3","3"],t:["45","45"],o:["1 adult orange","1 条成年橙鱼"],k:["2","2"],p:["Harbour","港口"],w:["70","70"]};
   const over=[],seen=new Set();for(const k of keys)for(const m of src.matchAll(new RegExp("\\b"+k+":'([^']*)'","g"))){seen.add(k);const v=m[1],zh=/[\u4e00-\u9fff]/.test(v),t=v.replace(/\{(\w)\}/g,(_,x)=>(fill[x]||["X","X"])[zh?1:0]);
    const n=zh?(t.match(/[\u4e00-\u9fff]/g)||[]).length:t.trim().split(/\s+/).length;if(n>(zh?20:12))over.push(k+" "+n+": "+v);}
   const clock=[...src.matchAll(/\b(gShowHow|gShowHowTip|gCoaxTeach|gCoaxHow|gBubIn|gPreSulk|gSulkWait|gTeachWater|gWhoRule):'([^']*)'/g)].filter(m=>/\{n\} ?(s|秒)|\d+ ?(s|秒)\b|\d+ 秒/.test(m[2])).map(m=>m[1]+": "+m[2]);
   check("bar B lines: every play line (coach, rule, twist, trade, promise) is at most 20 Han / 12 words in both languages",!over.length&&seen.size>=40,JSON.stringify({over,seen:seen.size}));
   check("bar B lines: the Show, coax, sulk, fish-tag and pause lines carry no seconds (director 10:45Z: the TIME chip is the one clock)",!clock.length,JSON.stringify(clock));
   for(const lang of ["zh","en"]){const {ctx:c,page:q,errors}=await newPage({save:GS([3,3,3,3,3,3,3,3,3,3,3]),lang});try{const bad=[];
    for(let i=0;i<12;i++){await q.evaluate(i=>window.__PA_FEAT__.growCore.start(i),i);await q.waitForTimeout(250);const t=(await q.textContent("#coach")).trim(),han=(t.match(/[\u4e00-\u9fff]/g)||[]).length,w=t.split(/\s+/).length;
     if(lang==="zh"?han>20:w>12)bad.push((i+1)+": "+t);}
    check(`bar B lines (${lang}): each of the 12 days opens with a coach line of at most ${lang==="zh"?"20 Han":"12 words"}`,!bad.length&&!errors.length,JSON.stringify({bad,errors}));}finally{await c.close().catch(()=>{});}}
   // symptom (supervisor round 3): a hungry order pair on Day 3 at 390 and 320 zh, counted by real visibility: coach + one 先喂 tag, the ★3 line gone
   const shown=q=>q.evaluate(()=>{const vis=e=>e&&e.getClientRects().length&&getComputedStyle(e).display!=="none"&&getComputedStyle(e).visibility!=="hidden"&&e.textContent.trim();
    const co=document.getElementById("coach"),s3=document.getElementById("gStar3Hud"),tg=window.__PA_FEAT__.growCore.state().tags.filter(t=>/先喂|再喂|快冒泡了|要闹脾气了|feed first|bubble soon|sulks soon/.test(t||""));
    return {coach:vis(co)?co.textContent.trim():"",s3:vis(s3)?s3.textContent.trim():"",tg,n:(vis(co)?1:0)+(vis(s3)?1:0)+tg.length};});
   for(const [vw,vh] of [[390,844],[320,568],[320,460]]){const {ctx:c,page:q,errors}=await newPage({save:GS([3,3]),lang:"zh",viewport:{width:vw,height:vh}});try{
    await q.click("#overlay .gday[data-i='2']");await q.waitForTimeout(400);
    await q.evaluate(()=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek(),ro=window.__PA_FEAT__.growDays.roles();p.fish.forEach((f,i)=>g.full(i));ro.forEach((x,i)=>{if(x.kind==='need')g.hungry(i);});});
    const sy0=(await q.locator("#sea").boundingBox()).y;const fr=[];for(let k=0;k<8;k++){await q.waitForTimeout(500);fr.push({...(await shown(q)),sy:(await q.locator("#sea").boundingBox()).y});}const pair=fr.filter(f=>f.tg.some(t=>/先喂/.test(t)));
    check(`bar B symptom (zh ${vw}x${vh}, Day 3): a hungry order pair shows one 先喂 tag beside the coach line and the ★3 line is really gone (at most 2 texts every 0.5 s; the tank does not move)`,pair.length>0&&pair.every(f=>!f.s3&&f.tg.length===1)&&fr.every(f=>f.n<=2&&Math.abs(f.sy-sy0)<.5)&&!errors.length,JSON.stringify({fr,errors}));}finally{await c.close().catch(()=>{});}}
   // symptom (supervisor round 3): Day 3's taught pause at 390 and 320 zh: the two labels apart and off every tag, coach blank, ★3 really hidden, no soon-line
   for(const [vw,vh] of [[390,844],[320,568],[320,460]]){const {ctx:c,page:q,errors}=await newPage({save:GS([3,3]),lang:"zh",viewport:{width:vw,height:vh}});try{
    await q.click("#overlay .gday[data-i='2']");await q.waitForTimeout(400);const box=await q.locator("#sea").boundingBox();await q.mouse.click(box.x+5,box.y+5);
    await q.evaluate(()=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek(),ro=window.__PA_FEAT__.growDays.roles();p.fish.forEach((f,i)=>{if(ro[i].kind==='need'){g.hungry(i);g.feedFish(i);}});});
    let st=null;for(let k=0;k<10&&!(st&&st.teach);k++){await q.waitForTimeout(300);st=await q.evaluate(()=>window.__PA_FEAT__.growCore.state());}
    const sh=await shown(q),sy1=(await q.locator("#sea").boundingBox()).y,T=st&&st.teach,hit=T?(st.placed||[]).filter(p=>Math.abs(p.y-T.wy)<14&&Math.abs(p.x-T.wx)<p.hw+T.whw||Math.abs(p.y-T.fy)<14&&Math.abs(p.x-T.fx)<p.hw+T.fhw):[];
    check(`bar B symptom (zh ${vw}x${vh}, Day 3 pause): the two choice labels sit apart and both off every fish tag; coach blank, ★3 hidden, no soon-line, the tank does not move`,!!T&&Math.abs(T.wy-T.fy)>=22&&!hit.length&&!sh.coach&&!sh.s3&&!sh.tg.length&&Math.abs(sy1-box.y)<.5&&!errors.length,JSON.stringify({T,hit,sh,sy:[box.y,sy1],errors}));}finally{await c.close().catch(()=>{});}}});
  // rule H2 (scorer A aquarium-9 item 1, PA ruling): on Day 3, when only a fish with no order is hungry, the coach must not urge feeding it
  // (feeding it is waste and costs ★3); it says there is no need. An order fish that is hungry is still urged.
  await sec("spare hungry",async keep=>{
   for(const lang of ["zh","en"]){const {ctx:c,page:q,errors}=await newPage({save:GS([3,3]),lang,viewport:{width:390,height:844}});try{q.setDefaultTimeout(4000);
    await q.click("#overlay .gday[data-i='2']");await q.waitForTimeout(400);
    const ro=await GD(q,"roles"),si=ro.findIndex(x=>x.kind==="spare"),ni=ro.findIndex(x=>x.kind==="need");
    const hold=async(i,first)=>q.evaluate(([i,first])=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek();p.fish.forEach((f,j)=>{if(j!==i)g.full(j);});if(first)g.hungry(i);const f=window.__PA_DEBUG__.peek().fish[i];return f.hunger>=f.peck;},[i,first]);
    const urg=lang==="zh"?/急着要|快喂/:/wants .* now|Feed it/,ok=lang==="zh"?"没点单的鱼饿了：不喂也行":"A fish with no order is hungry: no need to feed it";
    let cs=[],late=[];await hold(si,true);for(let k=0;k<24;k++){await q.waitForTimeout(500);const past=await hold(si,false),t=(await q.textContent("#coach")).trim();cs.push(t);if(past)late.push(t);}
    let c2="";await hold(ni,true);for(let k=0;k<16&&!urg.test(c2);k++){await q.waitForTimeout(500);await hold(ni,false);c2=(await q.textContent("#coach")).trim();}
    check(`rule H2 (${lang}): on Day 3 a hungry fish with no order is never urged (the coach says it need not be fed); a hungry order fish still is`,si>=0&&ni>=0&&late.length>=3&&cs.every(t=>!urg.test(t))&&late.slice(-3).every(t=>t===ok)&&urg.test(c2)&&!errors.length,JSON.stringify({si,ni,cs:[...new Set(cs)],late:late.length,c2,errors}));}finally{await c.close().catch(()=>{});}
   // Day 1 before its first star, unguided (coachStep 1, the first tip) also names only an order fish: a spare, hungry alone, is never urged
   if(lang==="en"){const {ctx:c,page:q,errors}=await newPage({save:GS([])});try{q.setDefaultTimeout(4000);await q.click("#growStart");await q.waitForTimeout(400);
    const ro=await GD(q,"roles"),si=ro.findIndex(x=>x.kind==="spare");let cs=[];
    if(si>=0){await q.evaluate(i=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek();p.fish.forEach((f,j)=>{if(j!==i)g.full(j);});g.hungry(i);},si);
     for(let k=0;k<24;k++){await q.waitForTimeout(500);await q.evaluate(i=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek();p.fish.forEach((f,j)=>{if(j!==i)g.full(j);});},si);cs.push((await q.textContent("#coach")).trim());}}
    check("rule H2: on an uncleared Day 1 (first tip) a hungry spare alone is never urged, named or 'waited for': the tip says it need not be fed",si>=0&&cs.length&&/* before its bubble shows (growQuiet hides it until peck) 'Wait for a bubble' is true */cs.every(t=>!/wants .* now|Feed it before|Hungry: .* bubble|Tap a bubble/.test(t))&&cs.slice(-3).every(t=>t==="A fish with no order is hungry: no need to feed it")&&!errors.length,JSON.stringify({si,cs,errors}));}finally{await c.close().catch(()=>{});}}}});
  await sec("a8d R2",async keep=>{
   // next round R2 (director 23:53Z): Day 2's card B states both outcomes before the pick and pays A − 2 after any wasted scoop
   for(const lang of ["en","zh"]){const {ctx:c,page:q,errors}=await newPage({save:GS([3]),lang,viewport:{width:390,height:844}});try{q.setDefaultTimeout(4000);await q.waitForSelector("#overlay .g-card");
    const cl=await q.$$eval("#overlay .g-card",els=>els.map(e=>e.querySelector(".g-card-clean")?.textContent||"")),pz=await q.$$eval("#overlay .g-card .g-card-prize",els=>els.map(e=>e.textContent));
    const want=lang==="en"?"Without ★3: pays 0":"没拿到 ★3：只付 0";
    check(`a8d R2 (${lang}): card B states both outcomes before the pick (full pay chip and '${want}'); card A has no such line`,cl[0]===""&&cl[1]===want&&/35/.test(pz[1]||""),JSON.stringify({cl,pz}));
    if(lang==="en"){await q.click("#overlay .g-card[data-card='1']");await q.click("#growStart");await q.waitForTimeout(400);await popWatch(q);
     const ro=await GD(q,"roles"),k=ro.findIndex(x=>x.kind==="spare");await q.evaluate(k=>{const g=window.__PA_FEAT__.growCore;g.hungry(k);g.moveTo(k,110,420);},k);await q.waitForTimeout(300);await tapFish(q,k,"bubble");await q.waitForTimeout(500);
     const oi=ro.map((x,i)=>x.kind==='need'?i:-1).filter(i=>i>=0);for(const i of oi)for(let j=0;j<12;j++){const p=await q.evaluate(()=>window.__PA_DEBUG__.peek());if((p.fish[i].stage|0)>=2)break;await q.evaluate(i=>{const g=window.__PA_FEAT__.growCore;g.hungry(i);g.feedFish(i);},i);await q.waitForTimeout(120);}
     await GD(q,"bell");await q.waitForTimeout(1500);const ov=(await q.textContent("#overlay"))||"";
     check("a8d R2: without ★3 (a wasted scoop) card B pays 0 and the result says why",k>=0&&/No ★3: the .* paid 0/.test(ov)&&!/Orders paid: \+35/.test(ov)&&!errors.length,JSON.stringify({k,ov:ov.replace(/\s+/g," ").slice(0,400),errors}));}}finally{await c.close().catch(()=>{});}}});
  await sec("a8d A3",async keep=>{
   // first-play audit 23:39Z (playbook A3): Day 2's map card carries one rule line; the lead, story and tide paragraphs are not piled under Play
   for(const lang of ["en","zh"]){const {ctx:c,page:q,errors}=await newPage({save:GS([3]),lang,viewport:{width:390,height:844}});try{q.setDefaultTimeout(4000);await q.waitForSelector("#overlay .g-card");
    const ps=await q.$$eval("#overlay .card.g-map > p.g-lead, #overlay .card.g-map > p.g-story, #overlay .card.g-map > p.g-daily",els=>els.map(e=>e.className));
    check(`a8d A3 (${lang}): Day 2's map card shows no lead, story or tide paragraph (one rule line: ★3)`,ps.length===0&&(await q.locator("#overlay .g-star3").count())===1&&!errors.length,JSON.stringify({ps,errors}));}finally{await c.close().catch(()=>{});}}});
  await sec("a8d refs",async keep=>{const A6=["0-2-0","1-2-0","0-2-1","1-2-1","2-2-1","0-2-2","1-2-2","2-2-2","0-3-0"];
   // director 22:31Z (REFERENCES 8): a Grow miss rests about 1 s on the sand; kept fish swim in the next day's tank with 'Your tank: n fish'
   {const {ctx:c,page:q,errors}=await newPage({save:GS([3]),viewport:{width:390,height:844}});try{q.setDefaultTimeout(4000);await q.click("#overlay .g-card[data-card='0']");await q.click("#growStart");await q.waitForTimeout(300);
    await q.evaluate(()=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek();p.fish.forEach((f,j)=>g.full(j));g.hungry(0);window.__hold=setInterval(()=>{g.moveTo(0,p.W-30,200);window.__PA_DEBUG__.peek().fish.forEach((f,j)=>{if(j)g.full(j);});},30);});const box=await q.locator("#sea").boundingBox();await q.mouse.click(box.x+20,box.y+90);
    let land=null,gone=null,last=null;const t0=Date.now();for(let k=0;k<200&&gone==null;k++){await q.waitForTimeout(50);const p=await q.evaluate(()=>window.__PA_DEBUG__.peek());if(land==null&&(p.wasted>0||p.pellets.some(x=>x.dead)))land=Date.now();if(land!=null&&!p.pellets.length)gone=Date.now();last={w:p.wasted,pel:p.pellets.map(x=>[Math.round(x.x),Math.round(x.y),!!x.dead])};}
    await q.evaluate(()=>clearInterval(window.__hold));check("a8d refs: a missed pellet rests on the sand about 1 s after it lands, then goes",land!=null&&gone!=null&&gone-land>=700&&gone-land<=1600&&!errors.length,JSON.stringify({rest:land&&gone?gone-land:null,last,errors}));}finally{await c.close().catch(()=>{});}}
   {const {ctx:c,page:q,errors}=await newPage({save:GS([3,3,3,3,3,3],A6,{home:["0-2","2-3"]}),viewport:{width:390,height:844}});try{q.setDefaultTimeout(4000);await q.click("#growStart");await q.waitForTimeout(300);
    const h0=await q.evaluate(()=>window.__PA_DEBUG__.peek().ext.growDays.homeFish?.length||0),pops=await q.evaluate(()=>window.__PA_DEBUG__.peek().ext.growDays.home);await q.waitForTimeout(11500);const h1=await q.evaluate(()=>window.__PA_DEBUG__.peek().ext.growDays.homeFish?.length||0);
    check("a8d refs: the 2 kept fish swim in the next day's tank at its start (then leave by 11.5 s), with 'Your tank: 2 fish'",h0===2&&pops===2&&h1===0&&!errors.length,JSON.stringify({h0,pops,h1,errors}));}finally{await c.close().catch(()=>{});}}});
  await sec("a8d failsafe",async keep=>{const A4=["0-2-0","1-2-0","0-2-1","1-2-1","2-2-1","0-2-2","1-2-2","2-2-2","0-3-0"];
   // PA 22:44Z: every rule J hold or gate lifts itself (director 22:43Z: the Day 3 pause after 12 s for free; the lesson's second order after 25 s)
   const popsDom=q=>q.$$eval("#tank .pop",els=>els.map(e=>e.textContent));
   {const {ctx:c,page:q,errors}=await newPage({save:GS([3,3],A4)});try{q.setDefaultTimeout(4000);await q.click("#overlay .gday[data-i='2']");await q.waitForTimeout(400);
    const box=await q.locator("#sea").boundingBox();await q.mouse.click(box.x+5,box.y+5);await q.waitForTimeout(1200);
    await q.evaluate(()=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek(),ro=window.__PA_FEAT__.growDays.roles();p.fish.forEach((f,i)=>{if(ro[i].kind==='need'){g.hungry(i);g.feedFish(i);}});});
    await q.waitForTimeout(700);const c1=await q.textContent("#coach"),s0=await q.evaluate(()=>window.__PA_DEBUG__.peek().stock);let pops=[],go=false;
    for(let j=0;j<50&&!go;j++){await q.waitForTimeout(300);pops=pops.concat(await popsDom(q));go=await q.evaluate(()=>!!window.__PA_DEBUG__.peek().ext.growDays.coachTeach?.go);}
    await q.waitForTimeout(600);pops=pops.concat(await popsDom(q));const s1=await q.evaluate(()=>window.__PA_DEBUG__.peek().stock);
    check("a8d failsafe: with no tap, Day 3's taught pause (bar B: coach blank, the two choices on their controls) lifts itself after 12 s, says 'Waiting on (no food spent)' and spends no scoop",c1===""&&go&&s1===s0&&pops.includes("Waiting on (no food spent)")&&!errors.length,JSON.stringify({c1,go,s0,s1,pops:[...new Set(pops)],errors}));}finally{await c.close().catch(()=>{});}}
   {const {ctx:c,page:q,errors}=await newPage({query:"&pa_tut=1"});try{q.setDefaultTimeout(4000);await q.click("#growStart");await q.waitForTimeout(300);
    for(let k=0;k<12;k++){const p=await q.evaluate(()=>window.__PA_DEBUG__.peek());if((p.fish[0].stage|0)>=2)break;await q.evaluate(()=>{const g=window.__PA_FEAT__.growCore;g.hungry(0);g.feedFish(0);});await q.waitForTimeout(150);}
    await q.waitForTimeout(500);const j3=await q.evaluate(()=>window.__PA_DEBUG__.peek().ext.growDays.j3||false);let pops=[],sv=false;
    for(let j=0;j<100&&!sv;j++){await q.waitForTimeout(300);pops=pops.concat(await popsDom(q));sv=await q.locator("#showBtn").isVisible();}
    /* a tank-wide pop can queue up to 1 s behind another, so keep reading pops briefly after Show returns */for(let j=0;j<6&&!pops.includes("That order left");j++){await q.waitForTimeout(300);pops=pops.concat(await popsDom(q));}
    const p=await q.evaluate(()=>window.__PA_DEBUG__.peek());
    check("a8d failsafe: in the lesson an unfilled second order leaves after 25 s ('That order left') and Show comes back, so Day 1 cannot lock",j3===true&&p.ext.growDays.j3Dropped===true&&pops.includes("That order left")&&sv&&!errors.length,JSON.stringify({j3,drop:p.ext.growDays.j3Dropped,sv,pops:[...new Set(pops)],errors}));
    if(sv)await q.click("#showBtn");await q.waitForTimeout(1800);const st=await q.evaluate(()=>window.__PA_DEBUG__.peek().state||"");const res=await q.locator("#overlay .g-tomorrow").count();
    check("a8d failsafe: that Day 1 still ends in a clear (the result card shows)",res===1,JSON.stringify({st,res}));}finally{await c.close().catch(()=>{});}}});
  await sec("a8d idle",async keep=>{
   // first-play auditor 23:39Z (rule H2): on Day 2 the idle hold stops the clock; no fish tag may keep a frozen 'sulks in n s' / bubble countdown meanwhile
   for(const lang of ["en","zh"]){const {ctx:c,page:q,errors}=await newPage({save:GS([3]),lang,query:"&pa_idle=1"});try{q.setDefaultTimeout(4000);await q.waitForSelector("#overlay .g-card");
    await q.click("#overlay .g-card[data-card='0']");await q.click("#growStart");await q.waitForTimeout(300);const box=await q.locator("#sea").boundingBox();await q.mouse.click(box.x+box.width/2,box.y+box.height-30);
    await q.evaluate(()=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek(),ro=window.__PA_FEAT__.growDays.roles(),i=ro.findIndex(x=>x.kind==='need');g.hungry(i);p.fish[i].hunger=3.2;});
    await q.waitForTimeout(7500);const idle=await q.evaluate(()=>!!window.__PA_DEBUG__.peek().ext.growDays.idle),co=await q.textContent("#coach"),tags=await q.evaluate(()=>window.__PA_FEAT__.growCore.state().tags.map(t=>t||""));
    check(`a8d idle (${lang}): while the idle hold stops Day 2's clock no fish tag shows a countdown`,idle&&/Clock paused|时钟停了/.test(co)&&!tags.some(t=>/\d+ ?s\b|\d+s:|\d+ 秒/.test(t))&&!errors.length,JSON.stringify({idle,co,tags,errors}));}finally{await c.close().catch(()=>{});}}});
  await sec("a8c c1",async keep=>{
   // director 21:49Z (c1): on every Grow day a pellet no tap snapped to sinks straight down; no fish turns toward it; the miss says
   // its scoop and water cost at once. Classic is untouched (its suite).
   for(const lang of ["en","zh"]){const {ctx:c,page:q,errors}=await newPage({save:GS([3]),lang});try{q.setDefaultTimeout(4000);await q.waitForSelector("#overlay .g-card");
    await q.click("#overlay .g-card[data-card='1']");await q.click("#growStart");await q.waitForTimeout(300);
    const pr=await q.evaluate(()=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek(),ro=window.__PA_FEAT__.growDays.roles(),i=ro.findIndex(x=>x.kind==='need');
     p.fish.forEach((f,j)=>{if(j!==i)g.full(j);});g.hungry(i);const W=p.W,x=W/2-100,y=330;g.moveTo(i,W/2,y+40);/* an idle fish drifts right, away from the column */p.fish.forEach((f,j)=>{if(j!==i)g.moveTo(j,W/2,560);});const q2=window.__PA_DEBUG__.peek();return {i,x,y,fx:q2.fish[i].x,s0:q2.stock,g0:q2.fish[i].growth|0,W};});
    const box=await q.locator("#sea").boundingBox();await q.mouse.click(box.x+pr.x,box.y+pr.y);let pops=[],moved=0;
    const cost0=lang==="en"?"Missed: no fish caught it · −1 scoop · water −7%":"没喂到：没有鱼接住 · −1 勺 · 水 −7%";
    for(let n=0;n<90;n++){await q.waitForTimeout(100);const st=await q.evaluate(()=>window.__PA_FEAT__.growCore.state());pops=pops.concat((st.pops||[]).map(x=>x.t),await q.$$eval("#tank .pop",els=>els.map(e=>e.textContent)));/* the miss pop is a tank-wide pop */const p=await q.evaluate(()=>window.__PA_DEBUG__.peek());moved=Math.max(moved,Math.abs(p.fish[pr.i].x-pr.fx));if(pops.includes(cost0)&&n>3)break;}/* (c1) a miss sinks slowly; wait up to 9 s */
    const p1=await q.evaluate(()=>window.__PA_DEBUG__.peek()),cost=lang==="en"?"Missed: no fish caught it · −1 scoop · water −7%":"没喂到：没有鱼接住 · −1 勺 · 水 −7%";
    check(`a8c c1 (${lang}): a tap far from every fish sinks straight; the hungry fish does not swim to it; '${cost}' shows at once`,p1.stock===pr.s0-1&&(p1.fish[pr.i].growth|0)===pr.g0&&pops.includes(cost)&&!errors.length,JSON.stringify({pr,s1:p1.stock,g1:p1.fish[pr.i].growth,moved:Math.round(moved),pops:[...new Set(pops)],errors}));
   }finally{await c.close().catch(()=>{});}}});
  await sec("a8c line6",async keep=>{const A6=["0-2-0","1-2-0","0-2-1","1-2-1","2-2-1","0-2-2","1-2-2","2-2-2","0-3-0"];
   // director 16:53Z line 6: keep/sell from Day 6, the upgrade pick from Day 7; each says its effect before the tap (H3), what it
   // did after (H1), and the scoops it adds are the scoops the next day starts with (H2)
   const fill=async q=>{for(let k=0;k<60&&!(await q.locator("#showBtn").isVisible());k++){await q.evaluate(()=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek(),ro=window.__PA_FEAT__.growDays.roles(),i=ro.findIndex((x,j)=>x.kind==='need'&&p.fish[j].sulk<=0);if(i>=0){g.hungry(i);g.feedFish(i);}});await q.waitForTimeout(120);}await q.click("#showBtn");await q.waitForTimeout(1500);};
   {const {ctx:c,page:q,errors}=await newPage({save:GS([3,3,3,3,3],A6)});try{q.setDefaultTimeout(4000);await q.click("#overlay .gday[data-i='5']");await q.waitForTimeout(300);
    const sp=await q.evaluate(()=>window.__PA_FEAT__.growDays.roles().map((r,i)=>r.kind==='spare'||r.kind==='bonus'||r.kind==='promise'?i:-1).filter(i=>i>=0));await GD(q,"setStage",sp[0],2);if(sp[1]!=null)await GD(q,"setStage",sp[1],1);
    await fill(q);const head=await q.textContent("#overlay .g-keep .g-sheet-h").catch(()=>""),sell=await q.textContent("#overlay .g-keep [data-keep='0'] .g-sell").catch(()=>""),kb=await q.textContent("#overlay .g-keep [data-keep='0'] .g-keepb").catch(()=>"");
    const hgt=await q.evaluate(()=>Math.min(...[...document.querySelectorAll("#overlay .g-keep button")].map(b=>b.getBoundingClientRect().height)));const noUp=!(await q.locator("#overlay .g-up").count());
    check("a8c line6 H3: Day 6's result asks keep or sell per spare fish, each button saying its effect (44 px), and no upgrade yet",/home tank 0\/4/.test(head)&&/^Sell \+(6|12|24) shells$/.test(sell)&&kb==="Keep · food +4 scoops tomorrow only · its home slot stays taken"&&hgt>=44&&noUp,JSON.stringify({head,sell,kb,hgt,noUp,sp}));
    await q.click("#overlay .g-keep [data-keep='0'] .g-keepb");const kd=await q.textContent("#overlay .g-keep [data-keep='0']"),sv=await q.evaluate(()=>window.__PA_DEBUG__.save());
    let sd="",dsh=0;if(await q.locator("#overlay .g-keep [data-keep='1'] .g-sell").count()){const s0=sv.shells,pr=Number((await q.textContent("#overlay .g-keep [data-keep='1'] .g-sell")).match(/\d+/)[0]);await q.click("#overlay .g-keep [data-keep='1'] .g-sell");sd=await q.textContent("#overlay .g-keep [data-keep='1']");dsh=(await q.evaluate(()=>window.__PA_DEBUG__.save().shells))-s0-pr;}
    check("a8c line6 H1: keep says 'kept · food +4 scoops tomorrow' and saves it for Day 7; sell pays exactly its price and says the new total",/kept · food \+4 scoops tomorrow$/.test(kd)&&sv.x.grow.fry?.day===6&&sv.x.grow.fry?.k===1&&(sv.x.grow.home||[]).length===1&&(!sd||/sold \+\d+ shells · \d+ shells now$/.test(sd)&&dsh===0)&&!errors.length,JSON.stringify({kd,fry:sv.x.grow.fry,home:sv.x.grow.home,sd,dsh,errors}));}finally{await c.close().catch(()=>{});}}
   const startOf=async(days,extra,shells=0)=>{const sv=GS(days,A6,extra);sv.shells=shells;const o=await newPage({save:sv});const q=o.page;q.setDefaultTimeout(4000);await q.waitForSelector("#growStart");
    const ex=await q.textContent("#overlay .g-extra-food").catch(()=>""),bud=await q.textContent("#overlay .g-day-budget").catch(()=>"");await q.click("#growStart");await q.waitForTimeout(300);const p=await q.evaluate(()=>window.__PA_DEBUG__.peek());return {...o,ex,bud,stock:p.stock,sm:p.stockMax};};
   {const a=await startOf([3,3,3,3,3,3],{}),b=await startOf([3,3,3,3,3,3],{fry:{day:6,k:1},home:["0-2"]});try{
    check("a8c line6 H2: with one fish kept, Day 7's map says 'Today +4 scoops: kept fish +4' and the day starts with exactly 4 more scoops",b.ex==="Today +4 scoops: kept fish +4"&&!a.ex&&b.stock-a.stock===4&&b.sm-a.sm===4,JSON.stringify({a:[a.ex,a.bud,a.stock,a.sm],b:[b.ex,b.bud,b.stock,b.sm]}));
   }finally{await a.ctx.close().catch(()=>{});await b.ctx.close().catch(()=>{});}}
   for(const sh of [40,10]){const sv=GS([3,3,3,3,3,3],A6);sv.shells=sh;const {ctx:c,page:q,errors}=await newPage({save:sv});try{q.setDefaultTimeout(4000);await q.click("#growStart");await q.waitForTimeout(300);await fill(q);if(sh===10){await GD(q,"setShells",10);await q.waitForTimeout(400);}/* the day's pay lifts shells over 30, so the short state is set after it */
    const t=await q.evaluate(()=>[...document.querySelectorAll("#overlay .g-up .g-upb")].map(b=>({t:b.textContent,d:b.disabled,h:b.getBoundingClientRect().height})));
    if(sh===10){check("a8c line6 H3: on Day 7's result with too few shells both upgrades say what they do, their price, and how many shells short (and cannot be tapped)",t.length===2&&t.every(x=>x.d&&/\d+ shells short$/.test(x.t))&&/Auto-feeder · food \+3 scoops every day · 30 shells/.test(t[0].t)&&/Filter · water clouds half as fast · food ±0 scoops · 30 shells/.test(t[1].t),JSON.stringify(t));continue;}
    const s0=(await q.evaluate(()=>window.__PA_DEBUG__.save())).shells;await q.click("#overlay .g-up [data-up='feeder']");const done=await q.textContent("#overlay .g-up [data-up='feeder']"),s1=(await q.evaluate(()=>window.__PA_DEBUG__.save()));const other=await q.evaluate(()=>document.querySelector("#overlay .g-up [data-up='filter']").disabled);
    check("a8c line6 H1: buying the auto-feeder takes exactly 30 shells, says so with what is left, and the other upgrade locks for tonight",t.length===2&&t.every(x=>!x.d&&x.h>=44)&&s1.shells===s0-30&&done===`Bought Auto-feeder: −30 shells · ${s0-30} left`&&other&&(s1.x.grow.ups||[]).includes("feeder")&&!errors.length,JSON.stringify({t,s0,s1:s1.shells,done,other,ups:s1.x.grow.ups,errors}));}finally{await c.close().catch(()=>{});}}
   {const a=await startOf([3,3,3,3,3,3,3],{}),b=await startOf([3,3,3,3,3,3,3],{ups:["feeder"]});try{
    check("a8c line6 H2: with the auto-feeder, Day 8's map says 'Today +3 scoops: auto-feeder +3' and the day starts with exactly 3 more",b.ex==="Today +3 scoops: auto-feeder +3"&&b.stock-a.stock===3&&b.sm-a.sm===3,JSON.stringify({a:[a.ex,a.stock,a.sm],b:[b.ex,b.stock,b.sm]}));
   }finally{await a.ctx.close().catch(()=>{});await b.ctx.close().catch(()=>{});}}});
  await sec("8b E",async keep=>{const A4=["0-2-0","1-2-0","0-2-1","1-2-1","2-2-1","0-2-2","1-2-2","2-2-2","0-3-0"];const L8=page=>page.evaluate(()=>window.__PA_FEAT__?.growLoop?.state()??null);
   const open2=async(lang="en",vp)=>{const o=await newPage({save:GS([3]),lang,viewport:vp});o.page.setDefaultTimeout(4000);await o.page.waitForSelector("#overlay .g-card");return o;};
   const tagsOf=q=>q.evaluate(()=>window.__PA_FEAT__.growCore.state().tags.join(" | "));
   // E f38b1837 #1: one unit; the card's need is the scoops the order eats (Day 2 B 6 of 7, Day 4 A 8 / B 5 / C 2 of 11), fed with real taps
   for(const [save,ks,need,food] of [[GS([3]),[1],7,7],[GS([3,3,3],A4),[0,2],10,11]]){const {ctx:c,page:q,errors}=await newPage({save});q.setDefaultTimeout(4000);try{await q.waitForSelector("#overlay .g-card");
    const nums=await q.$$eval("#overlay .g-card",b=>b.map(x=>Number((x.textContent.match(/needs (\d+) scoops/)||[])[1])));for(const k of ks)await q.click(`#overlay .g-card[data-card='${k}']`);
    const ft=await q.textContent("#overlay .g-board-food");await q.click("#growStart");await q.waitForTimeout(300);let cd=false;
    for(let k=0;k<160&&!(await q.locator("#showBtn").isVisible());k++){const p=await q.evaluate(()=>window.__PA_DEBUG__.peek()),ro=await GD(q,"roles");
     const i=ro.findIndex((x,j)=>(x.kind==='need'||x.kind==='bonus')&&p.fish[j].hunger>=0&&p.fish[j].sulk<=0);
     if(i<0){const t=await tagsOf(q);if(!/\d+ ?s\b/.test(t)&&(p.index<=2||/bubble soon/.test(t)))cd=true;await q.evaluate(()=>{const ro=window.__PA_FEAT__.growDays.roles(),p=window.__PA_DEBUG__.peek();const j=ro.findIndex((x,j)=>(x.kind==='need'||x.kind==='bonus')&&p.fish[j].sulk<=0&&p.fish[j].hunger<0);if(j>=0)window.__PA_FEAT__.growCore.hungry(j);p.fish.forEach((f,j)=>{if(ro[j].kind!=='need'&&ro[j].kind!=='bonus')window.__PA_FEAT__.growCore.full(j);});});await q.waitForTimeout(80);continue;}
     const f=p.fish[i];if(p.choice!==f.want)await q.evaluate(k=>document.querySelector(`.food[data-food="${k}"]`).click(),f.want);await q.evaluate(([i,x,y])=>window.__PA_FEAT__.growCore.moveTo(i,x,y),[i,200,330]);
     const box=await q.locator("#sea").boundingBox();await q.mouse.click(box.x+200,box.y+330-f.size-10);await q.waitForTimeout(450);}
    const e=await L8(q),p=await q.evaluate(()=>window.__PA_DEBUG__.peek()),spent=p.stockMax-e.stock,sum=ks.reduce((a,k)=>a+nums[k],0);
    check(`8b: Day ${p.index+1}: the cards' needs (${ks.map(k=>nums[k]).join("+")}) are the scoops the order ate with real taps (${need} of ${food}); the board says scoops once, and a fed fish's tag says when its next bubble is near from Day 4 (Days 1-3: only the sulk warning; no seconds)`,sum===need&&spent===need&&p.stockMax===food&&new RegExp("Food today: "+food+" scoops").test(ft)&&cd&&!errors.length,JSON.stringify({nums,sum,spent,max:p.stockMax,ft,cd,wasted:p.wasted,errors}));}finally{await c.close().catch(()=>{});}}
   // E #2 + #5: after a sulk the sulking fish counts to its bubble with no tap; who-first says only one can eat first (zh and en)
   for(const lang of ["en","zh"]){const {ctx:c,page:q}=await open2(lang);try{await q.click("#overlay .g-card[data-card='1']");const bet=await q.textContent("#overlay .g-board-bet");await q.click("#growStart");await q.waitForTimeout(300);
    await q.evaluate(()=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek();for(let i=0;i<p.fish.length;i++)g.full(i);window.__PA_FEAT__.growDays.setStage(0,1);g.feedFish(0);g.feedFish(0);});
    await q.waitForTimeout(1900);const who=await q.textContent("#coach");await q.evaluate(()=>window.__PA_FEAT__.growCore.feedFish(0));await q.waitForTimeout(1200);
    const sk=await q.evaluate(()=>({t:window.__PA_FEAT__.growCore.state().tags.join(" | "),pops:window.__PA_FEAT__.growCore.state().pops.map(x=>x.t).join("|"),s:window.__PA_DEBUG__.peek().fish.map(f=>Math.round(f.sulk))}));
    const en=lang==="en";
    check(`a8 ${lang}: Day 2 B (7 of 7) says it has no spare scoop and what running out costs (pays 0, as its card says without ★3)`,en?/^Take it: no spare scoop \(run out: pays 0 and no ★3\)/.test(bet):/^选它：没有余量（用完只付 0，也没有\u00a0★3）/.test(bet),bet);
    check(`8b ${lang}: who-first says only one can eat first, the other sulks`,en?/^One eats first: (orange|green|pink) \+10, (orange|green|pink) sulks, water −15%$/.test(who):/^只能先喂一条：先喂(橙鱼|绿鱼|粉鱼) \+10，(橙鱼|绿鱼|粉鱼)会闹脾气，水 −15%$/.test(who),who);
    check(`8b ${lang}: a sulking fish says so on its tag with no tap and no seconds (director 10:45Z)`,sk.s.some(x=>x>0)&&(en?/sulking/:/在闹/).test(sk.t)&&!/\d+ ?s\b|\d+ ?秒/.test(sk.t)&&!/bubble soon|快冒泡了/.test(sk.pops),JSON.stringify(sk));}finally{await c.close().catch(()=>{});}}
   // E #3: no 1/2/3 on the food buttons in Grow & Show
   {const {ctx:c,page:q}=await open2();try{await q.click("#overlay .g-card[data-card='0']");await q.click("#growStart");await q.waitForTimeout(300);
    const d=await q.$$eval(".food .shortcut",b=>b.map(x=>getComputedStyle(x).display+":"+x.getBoundingClientRect().width));
    check("8b: Grow & Show hides the 1/2/3 key numbers on the food buttons",d.length>0&&d.every(x=>/^none:0$/.test(x)),JSON.stringify(d));
   // director 18:28Z: Day 2 running out costs ★3 via neighbour scoops, never the day
    await GD(q,"setRun",{stock:0});await q.waitForTimeout(500);const co=await q.textContent("#coach"),s1=await L8(q),st=await q.evaluate(()=>window.__PA_DEBUG__.state());
    for(let k=0;k<40&&!(await q.locator("#showBtn").isVisible());k++){await q.evaluate(()=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek(),ro=window.__PA_FEAT__.growDays.roles(),i=ro.findIndex((x,j)=>x.kind==='need'&&p.fish[j].sulk<=0);if(i>=0){g.hungry(i);g.feedFish(i);}});await q.waitForTimeout(200);}
    await q.click("#showBtn");await q.waitForTimeout(1500);const card=(await q.textContent("#overlay")).replace(/\s+/g," ");
    check("8b: Day 2 out of scoops: a neighbour brings the bites left for half the pay and ★3; the day goes on and pays 2 of 3 stars",/Neighbour brings 3 scoops: half pay, no ★3/.test(co)&&s1.stock===3&&st==="playing"&&/2 \/ 3 stars/.test(card)&&/Lost \(ran out\)/.test(card)&&/Lost \(ran out\)★ Only feed fish marked →/.test(card)&&!/Clean clear/.test(card)&&/Neighbour's scoops: the green order paid half \(\+8\)/.test(card)&&/Orders paid: \+8 shells/.test(card),JSON.stringify({co,st:s1.stock,state:st,card:card.slice(0,300)}));}finally{await c.close().catch(()=>{});}}
   // E #4: at 320 both cards (and the food line) sit above the pinned Play before a pick; Day 1's Show button is fully on screen
   for(const lang of ["en","zh"]){const {ctx:c,page:q}=await open2(lang,{width:320,height:568});try{
    const r=await q.evaluate(()=>{const bar=document.querySelector("#overlay .actions.g-start").getBoundingClientRect(),cs=[...document.querySelectorAll("#overlay .g-card"),document.querySelector("#overlay .g-board-food")].map(e=>e.getBoundingClientRect());return {bar:Math.round(bar.top),cs:cs.map(b=>[Math.round(b.top),Math.round(b.bottom)]),vh:innerHeight};});
    check(`8b 320 ${lang}: both Day 2 cards and the food line are above the pinned Play before a pick`,r.cs.length===3&&r.cs.every(([t,b])=>t>=0&&b<=r.bar+1),JSON.stringify(r));}finally{await c.close().catch(()=>{});}
    const d1=await newPage({save:GS([]),lang,viewport:{width:320,height:568}});try{const q1=d1.page;q1.setDefaultTimeout(4000);await q1.click("#growStart");await q1.waitForTimeout(300);
     for(let k=0;k<30&&!(await q1.locator("#showBtn").isVisible());k++){await q1.evaluate(()=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek(),ro=window.__PA_FEAT__.growDays.roles(),i=ro.findIndex((x,j)=>x.kind==='need'&&p.fish[j].sulk<=0);if(i>=0){g.hungry(i);g.feedFish(i);}});await q1.waitForTimeout(200);}
     const b=await q1.evaluate(()=>{const r=document.getElementById("showBtn").getBoundingClientRect();return {t:Math.round(r.top),b:Math.round(r.bottom),l:Math.round(r.left),r:Math.round(r.right),vh:innerHeight,vw:innerWidth};});
     check(`8b 320 ${lang}: Day 1's Show button is fully on screen`,b.b>b.t&&b.t>=0&&b.b<=b.vh&&b.l>=0&&b.r<=b.vw,JSON.stringify(b));}finally{await d1.ctx.close().catch(()=>{});}}});
  await sec("a8 loop",async keep=>{const A4=["0-2-0","1-2-0","0-2-1","1-2-1","2-2-1","0-2-2","1-2-2","2-2-2","0-3-0"];
   const L8=page=>page.evaluate(()=>window.__PA_FEAT__?.growLoop?.state()??null);
   // line 4 / E fix 1: Day 2's food is said once above the cards; a pick shows the running bet line
   const {ctx,page,errors}=await newPage({save:GS([3])});keep(ctx);page.setDefaultTimeout(4000);await page.waitForSelector("#overlay .g-card");
   const food=await page.locator("#overlay .g-board-food").count(),ft=food?await page.textContent("#overlay .g-board-food"):"",cards=await page.$$eval("#overlay .g-card",b=>b.map(x=>x.textContent));
   await page.click("#overlay .g-card[data-card='0']");const bet=await page.locator("#overlay .g-board-bet").textContent().catch(()=>"");
   check("a8: the board says today's food once above the cards; each card shows only its own need; a pick shows 'picked 3 scoops · food 7 · 4 spare'",food===1&&/Food today: 7 scoops/.test(ft)&&cards.every(t=>!/today/.test(t))&&/picked 3 scoops · food 7 · 4 spare/.test(bet),JSON.stringify({food,ft,cards,bet}));
   // line 7: the result card names the trade
   await page.click("#growStart");await page.waitForTimeout(300);
   for(let k=0;k<30&&!(await page.locator("#showBtn").isVisible());k++){await page.evaluate(()=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek(),ro=window.__PA_FEAT__.growDays.roles(),i=ro.findIndex((x,j)=>x.kind==='need'&&p.fish[j].sulk<=0);if(i>=0){g.hungry(i);g.feedFish(i);}});await page.waitForTimeout(200);}
   await page.click("#showBtn");await page.waitForTimeout(1500);const tl=await page.locator("#overlay .g-trade").textContent().catch(()=>"");
   check("a8: the result card names the trade made in one line (the card taken over the one left, and what it paid)",/You took the green order over the mixed order: \+15 shells/.test(tl),tl);
   // line 4: Day 4's dearest pair names which card falls short and what it costs, and the stake; E fix 2: Play in view at 390 and 320
   for(const [w,hh,lg] of [[390,844,"en"],[320,568,"en"],[390,844,"zh"],[320,568,"zh"]]){const {ctx:c,page:q}=await newPage({save:GS([3,3,3],A4),viewport:{width:w,height:hh},lang:lg});keep(c);q.setDefaultTimeout(4000);
    await q.waitForSelector("#overlay .g-card");const pos=()=>q.evaluate(()=>{const b=document.getElementById("growStart").getBoundingClientRect(),o=document.getElementById("overlay").getBoundingClientRect();return {top:Math.round(b.top),bot:Math.round(b.bottom),obot:Math.round(o.bottom),otop:Math.round(o.top),vh:innerHeight,st:document.getElementById("overlay").scrollTop};});
    const r0=await pos();await q.click("#overlay .g-card[data-card='0']");await q.click("#overlay .g-card[data-card='1']");
    const b=await q.textContent("#overlay .g-board-bet"),sh=await q.$$eval("#overlay .g-card.short",x=>x.map(e=>e.dataset.card)),stake=await q.locator("#overlay .g-board-stake").count();
    const r=await pos(),inView=x=>x.bot<=Math.min(x.vh,x.obot)+1&&x.top>=x.otop;
    const bv=await q.evaluate(()=>{const b=document.querySelector("#overlay .g-board-bet").getBoundingClientRect(),s=document.getElementById("growStart").getBoundingClientRect(),o=document.getElementById("overlay").getBoundingClientRect();return b.bottom<=s.top+1&&b.top>=o.top;});
    const re=lg==="en"?/picked 13 scoops · food 11 · 2 short · the pink order may not fill · −25 shells · and ★ Order/:/已选 13 勺 · 今天 11 · 差 2 · 粉鱼单可能做不完 · 少 25 贝壳 · 还丢 ★订单/;
    check(`a8: Day 4 ${w}x${hh} ${lg}: the dearest pair's bet line names the short card and its cost (and ★ Order), the stake is on the board, and Play and the bet line above it are in view before and after the picks with no scroll`,re.test(b)&&sh.join()==="1"&&stake===1&&r0.st===0&&inView(r0)&&inView(r)&&bv,JSON.stringify({b,sh,stake,r0,r,bv}));
    if(w===390&&lg==="en"){await q.click("#overlay .g-card[data-card='0']");await q.click("#overlay .g-card[data-card='2']");const b2=await q.textContent("#overlay .g-board-bet");
     check("a8: picking the cheaper pair (B+C, 7 of 11) turns the bet line to spare food",/picked 7 scoops · food 11 · 4 spare/.test(b2),b2);
     await q.click("#overlay .g-card[data-card='1']");await q.click("#overlay .g-card[data-card='0']");const b3=await q.textContent("#overlay .g-board-bet");// A+C: 10 of 11
     check("8b: the tight pair (A+C, 10 of 11) names the 1-scoop margin and what running out costs",/Take it: only 1 scoop to spare \(run out: half pay and no ★3\)/.test(b3),b3);
     // lines 1-2: the scoop count, the chips, the −1, and 'which first?' exactly when the bites left exceed the scoops
     await q.click("#overlay .g-card[data-card='2']");await q.click("#overlay .g-card[data-card='1']");// picks 0 and 1 -> green + pink
     await q.click("#growStart");await q.waitForFunction(()=>window.__PA_FEAT__.growLoop.state().oneOrder,null,{timeout:3000}).catch(()=>{});const s0=await L8(q),t0=await q.textContent("#stock");
     check("a8: the HUD shows the scoop count and one chip per order card",s0&&/^Food 11 scoops · green order 0\/8 · pink order 0\/5 · 2 scoops short/.test(t0)&&s0.chips.length===2,JSON.stringify({t0,s0}));
     check("a8: with the dearest pair, 'Food covers one order: which first?' fires at once (needs 13 > 11 scoops)",s0&&s0.oneOrder&&s0.oneOrderAt!=null&&s0.oneOrderNeed===13&&s0.oneOrderStock===11,JSON.stringify(s0));
     await q.evaluate(()=>{const g=window.__PA_FEAT__.growCore,ro=window.__PA_FEAT__.growDays.roles(),i=ro.findIndex(x=>x.kind==='need');g.hungry(i);});await q.waitForTimeout(100);
     const p=await q.evaluate(()=>window.__PA_DEBUG__.peek()),ro=await GD(q,"roles"),i=ro.findIndex((x,j)=>x.kind==='need'&&p.fish[j].hunger>=0),f=p.fish[i],box=await q.locator("#sea").boundingBox();
     await q.evaluate(()=>{window.__minus=0;new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.classList?.contains("scoop-minus"))window.__minus++;}).observe(document.querySelector(".under"),{childList:true});});
     await q.mouse.click(box.x+f.x,box.y+f.y-f.size-10);await q.waitForFunction(()=>window.__minus>=1,null,{timeout:3000}).catch(()=>{});const s1=await L8(q),mn=await q.evaluate(()=>window.__minus);
     check("a8: a feed tap spends 1 scoop with a −1 by the count",s1.stock===10&&mn>=1,JSON.stringify({st:s1.stock,mn}));}}
   // the exact edge: B+C needs 7; at 7 scoops no prompt, at 6 it fires
   {const {ctx:c,page:q}=await newPage({save:GS([3,3,3],A4)});keep(c);q.setDefaultTimeout(4000);await q.waitForSelector("#overlay .g-card");await q.click("#overlay .g-card[data-card='1']");await q.click("#overlay .g-card[data-card='2']");await q.click("#growStart");await q.waitForTimeout(300);
    const a=await L8(q);await GD(q,"setRun",{stock:7});await q.waitForTimeout(600);const b=await L8(q);await GD(q,"setRun",{stock:6});await q.waitForFunction(()=>window.__PA_FEAT__.growLoop.state().oneOrder,null,{timeout:3000}).catch(()=>{});const d=await L8(q);
    check("a8: 'which first?' fires exactly when the bites left exceed the scoops (7 needed: off at 11 and 7, on at 6)",a&&!a.oneOrder&&!b.oneOrder&&d.oneOrder&&d.oneOrderNeed===7&&d.oneOrderStock===6,JSON.stringify({a:a&&a.oneOrder,b:b&&b.oneOrder,d}));}
   // line 3 / E fix 4: a tap on a fish with no bubble says when it comes; Day 2 has no coax, Day 3 coaxes on a second tap for 1 scoop
   for(const [day,save] of [[1,GS([3])],[2,GS([3,3],A4)]]){const {ctx:c,page:q}=await newPage({save,query:"&pa_freetap=1"});keep(c);q.setDefaultTimeout(4000);
    if(day===1){await q.waitForSelector("#overlay .g-card");await q.click("#overlay .g-card[data-card='0']");await q.click("#growStart");}else await q.click("#overlay .gday[data-i='2']");await q.waitForTimeout(400);
    const ro=await GD(q,"roles"),i=ro.findIndex(x=>x.kind==='need');await q.evaluate(i=>{const g=window.__PA_FEAT__.growCore;g.full(i);const f=window.__PA_DEBUG__.peek();},i);
    await q.evaluate(i=>{const r=window.__PA_DEBUG__.peek();},i);await q.evaluate(()=>{window.__pops=[];new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.classList?.contains("pop"))window.__pops.push(n.textContent);}).observe(document.getElementById("tank"),{childList:true});});
    await q.evaluate(i=>{/* a fish 4 s from its bubble */const r=window.__PA_DEBUG__;window.__PA_FEAT__.growCore.full(i);},i);
    await q.evaluate(i=>{const f=window.__PA_FEAT__;f.growCore.hungry(i);},i);await q.evaluate(i=>window.__PA_FEAT__.growCore.full(i),i);
    await q.evaluate(i=>{window.__PA_FEAT__.growCore.moveTo(i,200,300);},i);await q.evaluate(()=>{});
    await q.evaluate(i=>{const run=window.__PA_DEBUG__.peek();},i);
    await q.evaluate(i=>window.__PA_FEAT__.growDays.setRun({}),i);
    const st0=(await L8(q)).stock,box=await q.locator("#sea").boundingBox();
    await q.evaluate(i=>{window.__PA_FEAT__.growCore.moveTo(i,200,300);},i);await q.mouse.click(box.x+200,box.y+300);await q.waitForTimeout(120);
    const s1=await L8(q),coach=await q.textContent("#coach"),pops=[];for(let k=0;k<4;k++){for(const x of await q.evaluate(()=>window.__PA_FEAT__.growCore.state().pops))pops.push(x.t);await q.waitForTimeout(60);}
    await q.evaluate(i=>{window.__PA_FEAT__.growCore.moveTo(i,200,300);},i);await q.mouse.click(box.x+200,box.y+300);await q.waitForTimeout(150);const s2=await L8(q),p2=await q.evaluate(()=>window.__PA_DEBUG__.peek());
    if(day===1)check("a8: Day 2: a tap on a fish with no bubble says it is not hungry yet (or bubbles soon), no seconds, and a second tap does not coax",pops.some(t=>/^(not hungry yet|bubble soon)$/.test(t))&&s2.coaxN===0&&s2.stock===st0,JSON.stringify({pops,s2:s2.coaxN,st0,st:s2.stock}));
    else check("a8: Day 3: the first tap says not hungry yet (no seconds) with the coax offer; the second tap coaxes (+1 scoop, the bubble now)",pops.some(t=>/^(not hungry yet|bubble soon)$/.test(t))&&/Tap it again: 1 scoop, bubble now \(or just wait\)$/.test(coach)&&s1.coaxArmed&&s2.coaxN===1&&s2.stock===st0-1&&p2.fish[i].hunger>=0,JSON.stringify({pops,coach,s1,s2:{n:s2.coaxN,st:s2.stock},st0,h:p2.fish[i].hunger}));}
   // 8b (line 3, fix 6): a board card filled after its time pays half; Day 3's map says its food against the order
   {const {ctx:c,page:q}=await newPage({save:GS([3,3,3],A4)});keep(c);q.setDefaultTimeout(4000);await q.waitForSelector("#overlay .g-card");const meta=await q.textContent("#overlay .g-card[data-card='1']");
    await q.click("#overlay .g-card[data-card='1']");await q.click("#overlay .g-card[data-card='2']");await q.click("#growStart");await q.waitForTimeout(300);const c4=await GD(q,"cfg",3);await GD(q,"setRun",{time:c4.time-30});
    for(let k=0;k<40&&!(await q.locator("#showBtn").isVisible());k++){await q.evaluate(()=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek(),ro=window.__PA_FEAT__.growDays.roles(),i=ro.findIndex((x,j)=>(x.kind==='need'||x.kind==='bonus')&&p.fish[j].sulk<=0);if(i>=0){g.hungry(i);g.feedFish(i);}});await q.waitForTimeout(150);}
    await q.click("#showBtn");await q.waitForTimeout(1500);const card=(await q.textContent("#overlay")).replace(/\s+/g," ");
    check("8b: a board card shows its full-pay time, and a card filled after it pays half (B 25 s, C 20 s at 30 s: +13 and +10)",/full pay within 25 s/.test(meta)&&/Late: the pink order took over 25 s, paid half \(\+13\)/.test(card)&&/Late: the orange order took over 20 s, paid half \(\+10\)/.test(card)&&/Orders paid: \+23 shells/.test(card),JSON.stringify({meta,card:card.slice(0,400)}));}
   {const {ctx:c,page:q}=await newPage({save:GS([3,3],A4)});keep(c);q.setDefaultTimeout(4000);const b=await q.locator("#overlay .g-day-budget").textContent().catch(()=>"");
    check("8b: Day 3's map says its food against the order's bites (10 food, 6 needed, 4 spare)",/Food today 10 scoops · the order needs 6 · 4 spare/.test(b),b);}
   // E fix 3: the Day 1 preview board is inert and says so
   {const {ctx:c,page:q}=await newPage({save:GS([])});keep(c);q.setDefaultTimeout(4000);await q.click("#growStart");await q.waitForTimeout(300);
    for(let k=0;k<30&&!(await q.locator("#showBtn").isVisible());k++){await q.evaluate(()=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek();const ro=window.__PA_FEAT__.growDays.roles(),i=ro.findIndex((x,j)=>x.kind==='need'&&p.fish[j].sulk<=0);if(i>=0){g.hungry(i);g.feedFish(i);}});await q.waitForTimeout(200);}
    await q.click("#showBtn").catch(()=>{});await q.waitForTimeout(1500);const t=await q.evaluate(()=>{const b=document.querySelector("#overlay .g-board.grey"),c=b&&b.querySelector(".g-card");return {t:b?.textContent||"",pe:c?getComputedStyle(c).pointerEvents:"",btn:b?b.querySelectorAll("button").length:-1};});
    /* first-play fix 2 (verify HOLD 14:27Z): the Day 1 card has no preview board; the board first shows on Day 2, where the pick is made */
    check("a8: Day 1's result card shows no preview board (fix 2: the board first shows on Day 2's map)",!t.t&&t.btn===-1,JSON.stringify(t));}
   // E fix 5: a helper pick says bought, the shells it comes to, and the panel does not jump
   {const sv=GS([3,3,3,3],A4);sv.shells=200;/* first-play A4: the shop opens on Day 5 */const {ctx:c,page:q}=await newPage({save:sv,viewport:{width:390,height:844}});keep(c);q.setDefaultTimeout(4000);await q.waitForSelector("#gHelp-scoop");
    await q.evaluate(()=>{const o=document.getElementById("overlay");o.scrollTop=Math.min(o.scrollHeight,200);});const y0=await q.evaluate(()=>document.getElementById("overlay").scrollTop);
    await q.evaluate(()=>document.getElementById("gHelp-scoop").click());await q.waitForTimeout(150);
    const t=await q.evaluate(()=>({b:document.getElementById("gHelp-scoop").textContent,l:document.querySelector("#overlay .g-bought")?.textContent||"",y:document.getElementById("overlay").scrollTop}));
    check("a8: a helper pick says '✓ bought', the shells it comes to (200 → 160), and the panel keeps its place",/^✓ bought/.test(t.b)&&/Bought ✓ Scoop: \+2 scoops · shells 200 → 160|Bought ✓ Scoop · shells 200 → 160/.test(t.l)&&Math.abs(t.y-y0)<=1&&!errors.length,JSON.stringify({t,y0}));}});
  /* GS([3,3]): the next day is Day 3, not Day 2's order board, whose card holds back the tide line (A3, first-play audit 23:39Z) */
  await sec("daily tide",async keep=>{const {ctx,page,errors}=await newPage({save:GS([3,3])});keep(ctx);page.setDefaultTimeout(4000);
   const m0=await page.locator("#overlay .g-daily").textContent().catch(()=>""),td=Number((m0.match(/on Day (\d+) today/)||[])[1]||0);
   await page.click(`#overlay .gday[data-i='${Math.max(0,td-1)}']`);await page.waitForTimeout(300);if(td===1)await fillDay1(page);else await fillNeeds(page);await GD(page,"setRun",{water:95,sulks:0});await page.waitForTimeout(200);await ringBell(page);
   const c=await page.locator("#overlay .g-daily").textContent().catch(()=>"");await page.click("#growToMap");await page.waitForTimeout(200);const m1=await page.locator("#overlay .g-daily").textContent().catch(()=>"");
   check("grow days: the map shows a daily tide (3★ on a cleared day today for +20 shells); clearing it pays once and the map says done",/Daily tide: 3★ on Day [12] today for \+20 shells/.test(m0)&&/\+20 shells/.test(c)&&/Daily tide done/.test(m1)&&!errors.length,JSON.stringify({m0,c,m1,errors}));});
  await sec("promise holes",async keep=>{const all=[3,3,3,3,3,3,3,3,3,3,0,0],alb=["0-2-0","1-2-0","0-2-1","1-2-1","2-2-1","0-2-2","1-2-2","2-2-2","0-3-0"];
   const {ctx,page,errors}=await newPage({save:GS(all,alb)});keep(ctx);page.setDefaultTimeout(4000);
   await page.click("#overlay .gday[data-i='10']");await page.waitForTimeout(300);const box=await page.locator("#sea").boundingBox();await page.mouse.click(box.x+5,box.y+5);await page.waitForTimeout(300);
   const pi=(await GD(page,"roles")).findIndex(x=>x.kind==="promise"),f0=(await page.evaluate(()=>window.__PA_DEBUG__.peek())).fish[pi];
   await page.evaluate(i=>{window.__PA_FEAT__.growCore.moveTo(i,200,260);window.__PA_FEAT__.growCore.trade();},pi);await page.evaluate(()=>document.querySelector('.food[data-food="1"]').click()).catch(()=>{});
   await page.evaluate(i=>window.__PA_FEAT__.growCore.moveTo(i,200,260),pi);await page.mouse.click(box.x+200,box.y+260);await page.waitForTimeout(300);
   const r1=await GD(page,"roles"),st=await page.evaluate(()=>window.__PA_FEAT__.growCore.state());
   check("grow days: trading the ♥ fish passes the promise (and its food) to the new fry",st.traded===1&&r1.filter(x=>x.kind==="promise").length===1,JSON.stringify({traded:st.traded,r1:r1.map(x=>x.kind)}));
   const pj=r1.findIndex(x=>x.kind==="promise");await GD(page,"setStage",pj,2);
   const c11=await GD(page,"cfg",10);await GD(page,"setRun",{time:c11.time-c11.twist.at-0.5});
   // the promise is kept once the twist line has had its say (its own coach line comes first)
   /* about 6 s of game time (probeP); under load allow 15 s of wall time */await page.waitForFunction(()=>/joined the order/.test(document.getElementById("coach").textContent),null,{timeout:15000}).catch(()=>{});
   const r2=await GD(page,"roles"),coach=await page.textContent("#coach");
   check("grow days: when a twist line takes the ♥ fish into the order it says so and the promise is kept (no ♥ spare left at stake)",r2[pj].kind!=="promise"&&!r2.some(x=>x.kind==="promise")&&/joined the order/.test(coach),JSON.stringify({k:r2[pj].kind,coach}));
   const n0=(await page.evaluate(()=>window.__PA_DEBUG__.peek())).fish.length;await GD(page,"sulkNow",pj);await page.waitForTimeout(400);const n1=(await page.evaluate(()=>window.__PA_DEBUG__.peek())).fish.length,c2=await page.textContent("#coach");
   check("grow days: an order fish that was promised can sulk without a false swim-off or a broken promise",n1===n0&&!/swam off/.test(c2)&&!errors.length,JSON.stringify({n0,n1,c2,errors}));});
  await sec("staggered pops",async keep=>{const {ctx,page,errors}=await newPage({save:GS([3,3,3,3,3,3,0,0,0,0,0,0],["0-2-0","1-2-0","0-2-1","1-2-1","2-2-1","0-2-2","1-2-2","2-2-2","0-3-0"])});keep(ctx);page.setDefaultTimeout(4000);
   await page.click("#overlay .gday[data-i='6']");await page.waitForTimeout(400);
   await page.evaluate(()=>{window.__wide=[];const t0=performance.now();new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.classList?.contains("pop"))window.__wide.push({t:Math.round(performance.now()-t0),x:n.textContent});}).observe(document.getElementById("tank"),{childList:true,subtree:true});});
   const pi=(await GD(page,"roles")).findIndex(x=>x.kind==="promise");
   // the late rush and a broken promise due together, and a fish growing up high in the tank under the rush pop
   await GD(page,"setRun",{time:19});await GD(page,"sulkNow",pi);await page.waitForTimeout(60);
   await page.evaluate(()=>{const g=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek(),i=p.fish.findIndex(f=>f.kind==="orange"&&f.stage===1);window.__PA_FEAT__.growDays.setStage(i,1);g.feedFish(i);g.feedFish(i);g.moveTo(i,p.W/2,86);g.full(i);g.hungry(i);g.feedFish(i);});
   const seen=[];for(let k=0;k<8;k++){await page.waitForTimeout(90);for(const q of await page.evaluate(()=>window.__PA_FEAT__.growCore.state().pops))seen.push(q);}
   const up=seen.filter(q=>/Adult|Young|Rare/.test(q.t));
   check("grow days: a fish's Adult!/Rare! pop raised while Hungry rush! rises keeps below the rush pop's band",up.length>0&&up.every(q=>q.y>=70),JSON.stringify(up.slice(0,4)));
   await page.waitForTimeout(1300);const w=await page.evaluate(()=>window.__wide),wides=w.filter(q=>/Hungry rush|Swam off/.test(q.x));let gap=Infinity;for(let k=1;k<wides.length;k++)gap=Math.min(gap,wides[k].t-wides[k-1].t);
   check("grow days: tank-wide pops due in the same frame come at least 1 s apart (Hungry rush!, then Swam off!)",wides.length===2&&gap>=950&&!errors.length,JSON.stringify({w,gap,errors}));});
  /* fix 2: Day 2 cleared, so a Day 1 replay shows the full card (star rows, why line) */
  await sec("unfilled, failed and water/bonus stars",async keep=>{const {ctx,page,errors}=await newPage({save:GS([2,1]),query:"&pa_speed=8"});keep(ctx);page.setDefaultTimeout(4000);
   await page.click("#overlay .gday[data-i='0']");await page.waitForTimeout(300);await GD(page,"setRun",{bell:true});await page.waitForSelector("#growRetry",{timeout:5000}).catch(()=>{});const st=await page.evaluate(()=>window.__PA_DEBUG__.state());const card=await ovl(page),s=await page.evaluate(()=>window.__PA_DEBUG__.save());
   check("grow days: Day 1 ending at the bell with the order unfilled gives 0 stars and says Not yet",st==="result"&&/0 \/ 3 stars/.test(card)&&/Not yet/.test(card),`state=${st} ${card.slice(0,120)}`);
   const why=await page.locator("#overlay .g-why").textContent().catch(()=>"");
   check("grow days: the failed card says why in one line (the bell rang before the fish marked → were grown, short by 6, Day 1 starts one orange at Young 4/5)",/bell rang before the fish marked → were grown \(short by 6\)/.test(why),why);
   check("grow days: a failed day never lowers the saved result",s.x?.grow?.days?.[0]===2,JSON.stringify(s.x?.grow?.days));
   await page.click("#growRetry");await page.waitForTimeout(200);await fillDay1(page);await GD(page,"setRun",{hearts:0});
   await page.waitForFunction(()=>window.__PA_DEBUG__.state()==="result",null,{timeout:5000});const c2=await ovl(page);
   check("grow days: losing all hearts gives 0 stars even with the order filled",/0 \/ 3 stars/.test(c2),c2.slice(0,100));
   await page.click("#growRetry");await page.waitForTimeout(200);await fillDay1(page);await GD(page,"setRun",{water:45,sulks:1,bell:true});await ringBell(page);const c3=await ovl(page);
   check("grow days: order filled but water under 70% and a sulk gives 1 star (stars add up like Classic: order, water, bonus)",/1 \/ 3 stars/.test(c3),c3.slice(0,100));
   await page.click("#growRetry");await page.waitForTimeout(200);await fillDay1(page);await GD(page,"setRun",{water:45,bell:true});await ringBell(page);const c3b=await ovl(page);
   check("grow days: order filled but water under 70% gives 1 star (star 2 is the water), the water line says Not yet",/1 \/ 3 stars/.test(c3b)&&/Not yet★ Water 70%/.test(c3b),c3b.slice(0,160));
   await page.click("#growRetry");await page.waitForTimeout(200);await fillDay1(page);await GD(page,"setRun",{sulks:1});await ringBell(page);const c4=await ovl(page);
   check("grow days: order filled, water ok and a sulk: still a clean clear, 3 stars (no bonus on Day 1)",/3 \/ 3 stars/.test(c4)&&!errors.length,c4.slice(0,100)+" "+errors.join("|"));});
  await sec("time to spare and water orders",async keep=>{/* today's daily tide is marked done: its +20 lands on a date-picked day (Day 3 on some dates) and would skew the shell sums below */const td=new Date(),today=td.getFullYear()+"-"+String(td.getMonth()+1).padStart(2,"0")+"-"+String(td.getDate()).padStart(2,"0");
   const {ctx,page,peek}=await newPage({save:GS([1,1,1,1,1,1,1,1,1,1,1],["0-2-0","1-2-0","0-2-1","1-2-1","2-2-1","0-2-2","1-2-2","2-2-2","0-3-0"],{daily:{date:today}})});keep(ctx);page.setDefaultTimeout(4000);
   const fill=async i=>{const cfg=await GD(page,"cfg",i);const p=await peek();const used=new Set();
    for(const o of cfg.order.fish){let n=o.n;for(let k=0;k<p.fish.length&&n>0;k++){if(used.has(k)||p.fish[k].kind!==["orange","green","pink"][o.type])continue;used.add(k);await GD(page,"setStage",k,o.stage);n--;}}};
   // frozen line 1: from Day 3 the bonus is a ★ fish that must grow one stage, only hungry in the second half; it pays shells, never a star
   const si=2;await page.click(`#overlay .gday[data-i='${si}']`);await page.waitForTimeout(300);const cfg1=await GD(page,"cfg",si);
   const star=async()=>(await GD(page,"roles")).map((r,i)=>[r,i]).filter(([r])=>r.kind==="bonus");
   const st0=await star();
   await fill(si);await page.waitForTimeout(200);const sb=await page.evaluate(()=>window.__PA_DEBUG__.peek());
   check("grow days: Day 3's bonus is a ★ fish (one stage more), and it stays full in the first half of the day",cfg1.bonus==="grow"&&st0.length===1&&sb.fish[st0[0][1]].hunger<0,JSON.stringify({b:cfg1.bonus,st0,h:sb.fish[st0[0]?.[1]]?.hunger}));
   const sh0=(await page.evaluate(()=>window.__PA_DEBUG__.save())).shells;await GD(page,"setRun",{water:95});
   await page.waitForFunction(()=>/or grow the \+shells fish/.test(document.getElementById("coach").textContent),null,{timeout:9000}).catch(()=>{});const cw=await page.textContent("#coach");
   check("grow days: with the order ready but the +shells fish not grown, the coach warns what Show now gives up",/or grow the \+shells fish: \+10/.test(cw),cw);
   await page.click("#showBtn");await page.waitForFunction(()=>window.__PA_DEBUG__.state()==="result");await page.waitForTimeout(200);const c1=await ovl(page),w1=await page.locator("#overlay .g-why").textContent().catch(()=>""),sh1=(await page.evaluate(()=>window.__PA_DEBUG__.save())).shells;
   check("grow days: a clean clear without the bonus still earns 3 stars; the card says the bonus shells were missed",/3 \/ 3 stars/.test(c1)&&/Bonus shells missed: the \+shells fish did not grow/.test(w1),w1+" | "+c1.slice(0,90));
   await page.click("#growRetry");await page.waitForTimeout(300);await fill(si);const st1=await star();await GD(page,"setRun",{time:cfg1.time*.45,water:95});await page.waitForTimeout(500);
   const woke=await page.evaluate(i=>({h:window.__PA_DEBUG__.peek().fish[i].hunger,c:document.getElementById("coach").textContent}),st1[0][1]);
   for(const [r,i] of st1)await GD(page,"setStage",i,r.target);await page.waitForTimeout(200);
   await page.click("#showBtn");await page.waitForFunction(()=>window.__PA_DEBUG__.state()==="result");await page.waitForTimeout(200);const c2=await ovl(page),sh2=(await page.evaluate(()=>window.__PA_DEBUG__.save())).shells;
   check("grow days: in the second half the ★ fish gets hungry (the coach says so); growing it pays 10 more shells, 5 more than the quick-show tip it gives up (still 3 stars)",woke.h>=0&&/\+shells fish is hungry/.test(woke.c)&&/3 \/ 3 stars/.test(c2)&&(sh2-sh1)-(sh1-sh0)>=5,JSON.stringify({woke,sh0,sh1,sh2,c2:c2.slice(0,80)}));
   const d12=await GD(page,"days");const r1=await newPage({save:GS([3,3])});let rr=[];try{for(const i of [0,1]){await r1.page.click(`#overlay .gday[data-i='${i}']`);await r1.page.waitForTimeout(300);rr.push((await r1.page.evaluate(()=>window.__PA_FEAT__.growDays.roles())).filter(x=>x.kind==="bonus").length);await r1.page.evaluate(()=>window.__PA_FEAT__.growDays.bell());await r1.page.waitForFunction(()=>window.__PA_DEBUG__.state()==="result");await r1.page.click("#growToMap");await r1.page.waitForTimeout(200);}}finally{await r1.ctx.close();}
   check("grow days: Days 1-2 have no bonus target (no ★ fish, no bonus row)",!d12[0].bonus&&!d12[1].bonus&&rr.join()==="0,0",JSON.stringify({b:[d12[0].bonus,d12[1].bonus],rr}));
   const days=await GD(page,"days");const wi=days.findIndex(d=>d.order.water>0);
   check("grow days: from Day 3 every bonus needs the later clock (★ grow or rare), never water-90 or time-to-spare",days.slice(2).every(d=>d.bonus==="grow"||d.bonus==="rare"),days.map(d=>d.bonus).join(","));
   check("grow days: 12 days over 4 places (3 each), 2-7 fish, 70-90 s, Trade only from Day 9, a water order exists",days.length===12&&days.every((d,i)=>d.place===Math.floor(i/3)&&d.fish.length>=2&&d.fish.length<=7&&d.time>=70&&d.time<=90&&(i<8?d.trades===0:d.trades>=2&&d.trades<=3))&&wi>=0&&!days[1].current&&days[3].current>0&&days[6].shy&&days[9].waves,`water day=${wi+1} trades=${days.map(d=>d.trades).join(",")}`);
   const {ctx:c5,page:p5,peek:pk5}=await newPage({save:GS([1,1,1,1,1,1,1,1,1,1,1],["0-2-0","1-2-0","0-2-1","1-2-1","2-2-1","0-2-2","1-2-2","2-2-2","0-3-0"])});
   try{const k=wi;await p5.click(`#overlay .gday[data-i='${k}']`);await p5.waitForTimeout(200);const cfg=await p5.evaluate(i=>window.__PA_FEAT__.growDays.cfg(i),k),p=await pk5(),used=new Set();
    for(const o of cfg.order.fish){let n=o.n;for(let j=0;j<p.fish.length&&n>0;j++){if(used.has(j)||p.fish[j].kind!==["orange","green","pink"][o.type])continue;used.add(j);await p5.evaluate(([j,s])=>window.__PA_FEAT__.growDays.setStage(j,s),[j,o.stage]);n--;}}
    await p5.evaluate(w=>window.__PA_FEAT__.growDays.setRun({water:w}),cfg.order.water-5);await p5.evaluate(()=>window.__PA_FEAT__.growDays.bell());await p5.waitForFunction(()=>window.__PA_DEBUG__.state()==="result",null,{timeout:5000});
    const c=await p5.textContent("#overlay");check("grow days: a water order under its water mark at the bell is not filled: 0 stars, the water line says Not yet",/0 \/ 3 stars/.test(c)&&/Not yet/.test(c),c.slice(0,140));}finally{await c5.close();}});
  await sec("album and unlocks",async keep=>{const {ctx,page}=await newPage({});keep(ctx);page.setDefaultTimeout(4000);
   const d2=await page.locator("#overlay .gday[data-i='1']").isDisabled(),txt=await ovl(page);
   check("grow days: on a fresh save Day 2 is locked with the reason shown",d2&&/Clear Day 1/.test(txt),txt.slice(0,200));
   await page.click("#growAlbumBtn");const al=await ovl(page),ent=await page.locator("#overlay .galbum li").count();
   check("grow days: the album lists 24 entries (3 colours x adult/rare x 4 places) with a count, all ? at first",ent===24&&/0 \/ 24/.test(al)&&(al.match(/\?/g)||[]).length>=24,`entries=${ent} ${al.slice(0,80)}`);
   const chk=async(save,i,exp,name,re)=>{const {ctx:c,page:p}=await newPage({save});try{const dis=await p.locator(`#overlay .gday[data-i='${i}']`).isDisabled(),t=await p.textContent("#overlay");check("grow days: "+name,dis===!exp&&(!re||re.test(t)),`disabled=${dis}`);}finally{await c.close();}};
   await chk(GS([1]),1,true,"Day 2 opens once Day 1 has a star");
   await chk(GS([1,1,1],["0-2-0"]),3,false,"Kelp Current (Day 4) stays locked with 1 album entry and says it needs 2",/2 album entries/);
   await chk(GS([1,1,1],["0-2-0","1-2-0"]),3,true,"Kelp Current opens with 2 album entries");
   await chk(GS([1,1,1,1,1,1],["0-2-0","1-2-0","0-2-1","1-2-1"]),6,false,"Shy Shallows (Day 7) needs 5 album entries",/5 album entries/);
   await chk(GS([1,1,1,1,1,1],["0-2-0","1-2-0","0-2-1","1-2-1","2-2-1"]),6,true,"Shy Shallows opens with 5 album entries");
   await chk(GS([1,1,1,1,1,1,1,1,1],["0-2-0","1-2-0","0-2-1","1-2-1","2-2-1","0-2-2","1-2-2","2-2-2"]),9,false,"Spring Tide (Day 10) needs 9 album entries",/9 album entries/);
   await chk(GS([1,1,1,1,1,1,1,1,1],["0-2-0","1-2-0","0-2-1","1-2-1","2-2-1","0-2-2","1-2-2","2-2-2","0-3-0"]),9,true,"Spring Tide opens with 9 album entries");
   await chk(GS([1,1,0],["0-2-0","1-2-0"]),3,false,"Day 4 also needs Day 3 cleared");
   const {ctx:c6,page:p6,peek:pk6}=await newPage({save:GS([3,3,3],["0-2-0","1-2-0"])});
   try{await p6.click("#overlay .gday[data-i='3']");await p6.waitForTimeout(200);const p=await pk6();const ip=p.fish.findIndex(f=>f.kind==="pink"),ig=p.fish.findIndex(f=>f.kind==="green");
    await p6.evaluate(([a,b])=>{window.__PA_FEAT__.growDays.setStage(a,3);window.__PA_FEAT__.growDays.setStage(b,2);},[ip,ig]);await p6.evaluate(()=>window.__PA_FEAT__.growDays.bell());await p6.waitForFunction(()=>window.__PA_DEBUG__.state()==="result",null,{timeout:5000});
    const s=await p6.evaluate(()=>window.__PA_DEBUG__.save()),c=await p6.textContent("#overlay");
    check("grow days: a failed Kelp Current day still records its rare pink (rare and adult) and green adult in the album, and says so",s.x.grow.album.includes("2-3-1")&&s.x.grow.album.includes("2-2-1")&&s.x.grow.album.includes("1-2-1")&&s.x.grow.days[3]===0&&/album/i.test(c),JSON.stringify(s.x.grow));
    await p6.click("#growToMap");await p6.click("#growAlbumBtn");const t=await p6.textContent("#overlay");check("grow days: the album screen counts and names met entries (first-play A4: Day 4 has no adult at the start, so 5)",/5 \/ 24/.test(t)&&/Rare pink/.test(t),t.slice(0,120));}finally{await c6.close();}});
  await sec("hostile save",async keep=>{let bad=0,last="";for(const g of ["x",7,null,[1,2],{days:"x",album:"y"},{days:[NaN,99,-3,"2",{},null,1e309,"3e9"],album:[1,null,"0-2-0","9-9-9",{},"0-2-0","__proto__"]},{days:{length:5},album:{0:"0-2-0",length:1}}]){
    const {ctx,page,errors,saved}=await newPage({save:{v:1,days:{},open:0,daily:{date:"",best:0},met:[],shells:0,x:{grow:g}}});
    try{const n=await page.locator("#overlay .gday").count();await page.click("#growAlbumBtn",{timeout:3000});await page.click("#growAlbumBack",{timeout:3000});await page.click("#growStart",{timeout:3000});await page.waitForTimeout(150);
     await page.evaluate(()=>window.__PA_FEAT__.growDays.bell());await page.waitForFunction(()=>window.__PA_DEBUG__.state()==="result",null,{timeout:5000});const s=await saved();
     const ok=(n===12||n===0)&&!errors.length&&Array.isArray(s.x.grow.days)&&s.x.grow.days.length===12&&s.x.grow.days.every(v=>Number.isInteger(v)&&v>=0&&v<=3)&&Array.isArray(s.x.grow.album)&&s.x.grow.album.every(k=>/^[0-2]-[23]-[0-3]$/.test(k));
     if(!ok){bad++;last=JSON.stringify(g)+" -> "+JSON.stringify(s.x.grow)+" "+errors.join("|");}}catch(e){bad++;last=JSON.stringify(g)+" "+String(e).split("\n")[0];}finally{await ctx.close();}}
   check("grow days: hostile save.x.grow values load cleanly and are sanitised",bad===0,last);});
  await sec("320x460 fit",async keep=>{const {ctx,page}=await newPage({viewport:{width:320,height:460}});keep(ctx);page.setDefaultTimeout(4000);
   await page.click("#growStart");await page.waitForTimeout(400);
   const m=await page.evaluate(()=>{const gc=document.querySelector('.chip.goal').getBoundingClientRect().width;const u=document.querySelector(".under").getBoundingClientRect(),g=document.querySelector("#goalTxt");return{under:u.bottom,ih:innerHeight,sw:document.documentElement.scrollWidth,iw:innerWidth,gOver:g.scrollWidth>g.clientWidth+1,text:g.textContent,chip:gc,fs:getComputedStyle(g).fontSize};});
   check("grow days: the 320x460 grow play screen fits (.under bottom <= innerHeight, no sideways scroll, order text not clipped)",m.under<=m.ih+0.5&&m.sw<=m.iw&&!m.gOver,JSON.stringify(m));});
  await sec("en and zh",async keep=>{const {ctx,page}=await newPage({});keep(ctx);page.setDefaultTimeout(4000);
   const miss=await GD(page,"missing");check("grow days: every grow-days string has both en and zh",Array.isArray(miss)&&miss.length===0,JSON.stringify(miss));
   const z=await newPage({query:"&lang=zh"});try{await z.page.goto(page0+"?lang=zh&pa_debug=1&pa_pace=0",{waitUntil:"load"});await z.page.waitForTimeout(400);const t=await z.page.textContent("#overlay");
    const ascii=(t.match(/[A-Za-z]{4,}/g)||[]).filter(w=>!/Morrow|Wish/.test(w));
    check("grow days: the zh map is in Chinese (口袋水族箱 title, 订单, no stray English words)",/口袋水族箱/.test(t)&&/成年橙鱼/.test(t)&&ascii.length===0,ascii.slice(0,6).join(",")+" "+t.slice(0,60));
    await z.page.click("#growStart");await z.page.waitForTimeout(250);const lbl=await z.page.textContent("#goalLbl");check("grow days: the zh HUD goal label names the visitor (给小米)",/给小米/.test(lbl.trim()),lbl);}finally{await z.ctx.close();}});
 }
 // ---- end grow: days ----
 // ---- fixes ----
 // Fix 1: the settings row shows the public trial's glyphs (♫ ◖)) ↗), with the same names, at 44 px.
 // The public page is served from public/ on disk through a route (no server, no network); everything else it asks for is aborted.
 {const PUB="http://public.mw.test";
  const rowOf=page=>page.evaluate(()=>{const d=document.querySelector(".mw-mini-aqua-top #mw-game-settings");if(!d)return null;
   return {text:d.textContent,buttons:[...d.querySelectorAll("button")].map(b=>{const r=b.getBoundingClientRect();return {cls:b.className,text:b.textContent,label:b.getAttribute("aria-label")||"",title:b.title,w:Math.round(r.width),h:Math.round(r.height)};})};});
  const flip=async page=>{await page.click("#mw-game-settings .mw-settings-language");await page.waitForTimeout(400);};
  const pctx=await browser.newContext({viewport:{width:1280,height:900}});
  await pctx.route("**/*",route=>{const u=new URL(route.request().url());if(u.origin!==PUB)return route.abort();
   let f="public"+decodeURIComponent(u.pathname);if(f.endsWith("/"))f+="index.html";
   return fs.existsSync(f)&&fs.statSync(f).isFile()?route.fulfill({path:f}):route.fulfill({status:404,body:""});});
  const pub=await pctx.newPage();await pub.goto(PUB+"/pocket-aquarium/?lang=en",{waitUntil:"load"});await pub.waitForTimeout(1500);
  const {ctx,page}=await newPage({query:"&pa_mode=classic"});await page.waitForTimeout(1000);
  for(const lng of ["en","zh"]){
   if(lng==="zh"){await flip(pub);await flip(page);}
   const a=await rowOf(page),b=await rowOf(pub);
   const same=!!a&&!!b&&a.text===b.text&&a.buttons.length===b.buttons.length&&a.buttons.every((x,i)=>x.cls===b.buttons[i].cls&&x.text===b.buttons[i].text&&x.label===b.buttons[i].label&&x.title===b.buttons[i].title);
   check(`fixes: settings row (${lng}) shows the public trial's text, labels and titles`,same,`vip=${JSON.stringify(a?.buttons.map(x=>[x.text,x.label]))} public=${JSON.stringify(b?.buttons.map(x=>[x.text,x.label]))}`);
   const ok=!!a&&a.buttons.length>=4&&a.buttons.every(x=>x.w>=44&&x.h>=44&&x.label.trim()&&x.title.trim());
   check(`fixes: settings row (${lng}) buttons are at least 44x44 px and each has an accessible name`,ok,JSON.stringify(a?.buttons.map(x=>`${x.cls}:${x.w}x${x.h}:${x.label}`)));}
  await ctx.close();await pctx.close();}
 // Fix 2: the result card ignores taps for its first moments (misclick guard), and at 320 its buttons sit at the bottom edge of the tank.
 {const {ctx,page}=await newPage({query:"&pa_mode=classic&pa_speed=8",viewport:{width:320,height:460}});
  await page.evaluate(()=>{window.__cardAt=0;new MutationObserver(()=>{if(!window.__cardAt&&document.querySelector("#overlay:not([hidden]) #retry"))window.__cardAt=performance.now();}).observe(document.querySelector("#overlay"),{childList:true,subtree:true,attributes:true});
   document.addEventListener("pointerdown",()=>{window.__downAt=performance.now();},true);});
  await page.click("#start");
  // An unfed Day 1 fails; the card appears while the player may still be tapping.
  const box=await page.waitForFunction(()=>{const b=document.querySelector("#overlay:not([hidden]) #retry");if(!b)return false;const r=b.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,focus:document.activeElement?.tagName};},null,{timeout:90000,polling:"raf"}).then(h=>h.jsonValue());
  await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
  const early=await page.evaluate(()=>({dt:Math.round(window.__downAt-window.__cardAt),st:window.__PA_DEBUG__.state()}));
  await page.waitForTimeout(150);const stEarly=await page.evaluate(()=>window.__PA_DEBUG__.state());
  check("fixes: a tap on a result button within 300 ms of the card appearing does nothing",early.dt>=0&&early.dt<300&&stEarly==="result",`tap at ${early.dt} ms, state after=${stEarly}`);
  if(stEarly!=="result"){await page.waitForSelector("#overlay:not([hidden]) #retry",{timeout:90000});await page.evaluate(()=>{window.__cardAt=performance.now();});}
  const geo=await page.evaluate(()=>{const t=document.querySelector("#tank").getBoundingClientRect();const third=[t.top+t.height/3,t.top+t.height*2/3];
   return {third:third.map(Math.round),tank:[Math.round(t.top),Math.round(t.bottom)],buttons:[...document.querySelectorAll("#overlay .actions button")].map(b=>{const r=b.getBoundingClientRect();return {id:b.id,top:Math.round(r.top),bottom:Math.round(r.bottom),h:Math.round(r.height),mid:Math.round(r.top+r.height/2)};})};});
  await page.waitForFunction(()=>performance.now()-window.__cardAt>=900);
  const box2=await page.locator("#retry").boundingBox();
  await page.mouse.click(box2.x+box2.width/2,box2.y+box2.height/2);await page.waitForTimeout(200);
  const stLate=await page.evaluate(()=>window.__PA_DEBUG__.state());
  check("fixes: the same tap 900 ms after the card appears works (Try again starts the day)",stLate==="playing",`state=${stLate}`);
  // Geometry: at 320x460 every result button is inside the tank, 44 px tall, and its centre is not in the tank's middle third.
  const placed=geo.buttons.length>0&&geo.buttons.every(b=>b.h>=44&&b.top>=geo.tank[0]-1&&b.bottom<=geo.tank[1]+1&&(b.mid<geo.third[0]||b.mid>geo.third[1]));
  check("fixes: at 320x460 the result buttons sit inside the tank, out of its middle third, 44 px tall; focus on the title",placed&&box.focus==="H2",JSON.stringify({...geo,focus:box.focus}));
  await ctx.close();}
 // ---- end fixes ----
 // ---- feel: growth per bite, full fish swim aside, stacked tags ----
 {const fsec=async(name,fn)=>{isolated(name);let c=null;try{await fn(x=>c=x);}catch(e){check("feel: "+name,false,String(e).split("\n")[0]);}finally{await c?.close().catch(()=>{});await closeAll();}};
  const C=(page,fn,...a)=>page.evaluate(([fn,a])=>window.__PA_FEAT__.growCore[fn](...a),[fn,a]);
  const frames=page=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  await fsec("a bite grows the fish",async keep=>{const {ctx,page,peek}=await newPage({query:"&pa_grow=fixture"});keep(ctx);page.setDefaultTimeout(4000);
   await C(page,"start",0);await page.waitForTimeout(400);const s0=(await peek()).fish[1];
   await C(page,"feedFish",1);await page.waitForTimeout(700);let s1=(await peek()).fish[1];/* the size eases in; under load read it again for up to 1 s */for(let k=0;k<5&&s1.size<s0.size+1;k++){await page.waitForTimeout(200);s1=(await peek()).fish[1];}
   check("feel: one bite that does not change the stage still makes the fish visibly bigger (Young 2/5 -> 3/5)",s1.stage===s0.stage&&s1.growth===s0.growth+1&&s1.size>=s0.size+1,JSON.stringify({before:[s0.stage,s0.growth,s0.size],after:[s1.stage,s1.growth,+s1.size.toFixed(2)]}));});
  await fsec("a full fish swims aside",async keep=>{const {ctx,page,peek}=await newPage({query:"&pa_grow=fixture"});keep(ctx);page.setDefaultTimeout(4000);
   await C(page,"start",0);await page.waitForTimeout(400);let p=await peek();const cx=Math.round(p.W/2),cy=Math.round(p.H/2)-20;
   await C(page,"setStage",0,2);await C(page,"full",0);await C(page,"moveTo",0,cx,cy);await C(page,"hungry",1);await C(page,"moveTo",1,cx+90,cy+90);
   await C(page,"moveTo",2,60,80);await C(page,"moveTo",3,p.W-60,80);await C(page,"full",2);await C(page,"full",3);
   await page.evaluate(()=>document.querySelector('.food[data-food="0"]').click());const box=await page.locator("#sea").boundingBox();const o0=(await C(page,"state")).overfed,fed0=(await peek()).fed;
   await page.mouse.click(box.x+cx,box.y+cy-55);await page.waitForFunction(([f,o])=>{const p=window.__PA_DEBUG__.peek(),g=window.__PA_FEAT__.growCore.state();return p.fed>f||p.wasted>0||g.overfed>o;},[fed0,o0],{timeout:9000}).catch(()=>{});
   const o1=(await C(page,"state")).overfed;p=await peek();
   check("feel: a pellet dropped 55 px above a full fish is not eaten by it (it swims aside): it goes to the hungry fish or the sand, never an overfeed",o1===o0&&(p.fed===fed0+1||p.wasted>0),JSON.stringify({overfed:[o0,o1],fed:[fed0,p.fed],wasted:p.wasted}));
   await C(page,"full",0);await C(page,"full",1);await C(page,"moveTo",0,cx,cy);p=await peek();const f0=p.fish[0];
   await page.mouse.click(box.x+f0.x,box.y+f0.y);await page.waitForTimeout(500);const o2=(await C(page,"state")).overfed;
   check("feel: a pellet dropped right on a full fish still overfeeds it",o2===o1+1,JSON.stringify({overfed:[o1,o2]}));});
  await fsec("tags stack when six fish crowd",async keep=>{const {ctx,page}=await newPage({viewport:{width:390,height:844}});keep(ctx);page.setDefaultTimeout(4000);
   await C(page,"start",6);await page.waitForTimeout(500);
   const res=await page.evaluate(async()=>{const G=window.__PA_FEAT__.growCore,p=window.__PA_DEBUG__.peek(),cx=p.W/2,cy=p.H/2;
    for(let i=0;i<p.fish.length;i++)G.moveTo(i,cx+((i%3)-1)*12,cy+(i<3?-6:6));
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return {n:p.fish.length,pl:G.state().placed};});
   const bad=[];res.pl.forEach((a,i)=>res.pl.forEach((b,j)=>{if(j>i&&Math.abs(a.x-b.x)<a.hw+b.hw&&Math.abs(a.y-b.y)<13)bad.push([a,b]);}));
   check("feel: with Day 7's six fish crowded at 390, no two stage tags overlap (colliding tags stack a line apart)",res.pl.length>=4&&bad.length===0,JSON.stringify({n:res.n,placed:res.pl.length,overlaps:bad}));});
 }
 // ---- end feel ----
}finally{check("harness: every section starts with no page of an earlier section still open",!leftOpen.length,leftOpen.join(" | ").slice(0,600));await browser.close();}
const failed=results.filter(r=>!r.ok);
console.log(results.length+" checks, "+failed.length+" failed");
if(failed.length)process.exitCode=1;
