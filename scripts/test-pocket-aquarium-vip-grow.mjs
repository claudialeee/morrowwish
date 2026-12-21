// Pocket Aquarium VIP Grow & Show checks (the grow core, visitors and days, album, and the audit fixes), with real taps.
// Usage: PA_ORIGIN=http://127.0.0.1:PORT node scripts/test-pocket-aquarium-vip-grow.mjs   (PA_ORIGIN serves src/vip-games/)
// Each part adds its own section below between its markers. Helpers: newPage(), playDay(), feedOnce().
import {chromium} from "playwright";
const origin=(process.env.PA_ORIGIN||"http://127.0.0.1:18744").replace(/\/$/,"");
const page0=origin+"/pocket-aquarium/";
const results=[];const check=(id,ok,detail="")=>{results.push({id,ok:!!ok});console.log((ok?"PASS ":"FAIL ")+id+(detail?" — "+detail:""));};
const browser=await chromium.launch({headless:true});
const SAVEKEY="mwvip:mw:pocket-aquarium:journey-v1";
// A fresh page; save (object) is written before the game loads. Query adds to ?lang=en&pa_debug=1.
async function newPage({save=null,query="",viewport={width:1280,height:900}}={}){
 const ctx=await browser.newContext({viewport});const page=await ctx.newPage();const errors=[];page.on("pageerror",e=>errors.push(String(e)));
 await ctx.addInitScript(([k,s])=>{if(sessionStorage.getItem("seeded"))return;sessionStorage.setItem("seeded","1");if(s)localStorage.setItem(k,JSON.stringify(s));},[SAVEKEY,save]);
 await page.goto(page0+"?lang=en&pa_debug=1"+query,{waitUntil:"load"});await page.waitForTimeout(500);
 return {ctx,page,errors,peek:()=>page.evaluate(()=>window.__PA_DEBUG__.peek()),saved:()=>page.evaluate(()=>window.__PA_DEBUG__.save())};
}
// Feed the hungriest fish once with a real tap just ahead of it (picks its food first). Returns false if nobody is hungry.
async function feedOnce(page){
 const p=await page.evaluate(()=>window.__PA_DEBUG__.peek());if(!p||p.state!=="playing")return false;
 const f=p.fish.filter(f=>f.hunger>=0&&f.sulk<=0).sort((a,b)=>b.hunger-a.hunger)[0];if(!f)return false;
 if(p.choice!==f.want)await page.click(`.food[data-food="${f.want}"]`);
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
  const pick=async(page,t)=>{await page.click(`.food[data-food="${t}"]`);};
  const growthOf=async(page,i)=>(await page.evaluate(()=>window.__PA_DEBUG__.peek())).fish[i].growth;
  const waitFor=async(page,fn,ms=2500)=>{const t0=Date.now();while(Date.now()-t0<ms){if(await fn())return true;await page.waitForTimeout(60);}return false;};
  const popSeen=async(page,text)=>page.evaluate(t=>[...document.querySelectorAll("#tank .pop")].some(e=>e.textContent.includes(t)),text);
  // Feed fish i its own food with a real tap on it (everyone else of that colour kept full far away is not needed: only i is hungry).
  const feedFishTap=async(page,i)=>{await G(page,"hungry",i);const p=await page.evaluate(()=>window.__PA_DEBUG__.peek());if(p.choice!==p.fish[i].want)await pick(page,p.fish[i].want);
   const g0=p.fish[i].growth;await tapFish(page,i);return waitFor(page,async()=>(await growthOf(page,i))>g0);};
  const {page,errors,peek}=await newPage();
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
  const s2=await G(page,"state");const overPop=await popSeen(page,"Overfed!");p=await peek();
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
  const {page,errors,peek}=await newPage();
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
  const {page,errors}=await newPage({viewport:{width:320,height:460}});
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
 // ---- end grow: days ----
 // ---- fixes ----
 // ---- end fixes ----
}finally{await browser.close();}
const failed=results.filter(r=>!r.ok);
console.log(results.length+" checks, "+failed.length+" failed");
if(failed.length)process.exitCode=1;
