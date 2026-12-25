// Pocket Aquarium VIP gameplay checks (shells and the gameplay features), with real taps on the local static copy.
// Usage: PA_ORIGIN=http://127.0.0.1:PORT node scripts/test-pocket-aquarium-vip-gameplay.mjs   (PA_ORIGIN serves src/vip-games/)
// Each feature adds its own section below between its markers. Helpers: newPage(), playDay(), feedOnce().
import {chromium} from "playwright";
const origin=(process.env.PA_ORIGIN||"http://127.0.0.1:18744").replace(/\/$/,"");
const page0=origin+"/pocket-aquarium/";
const results=[];const check=(id,ok,detail="")=>{results.push({id,ok:!!ok});console.log((ok?"PASS ":"FAIL ")+id+(detail?" — "+detail:""));};
const browser=await chromium.launch({headless:true});
const SAVEKEY="mwvip:mw:pocket-aquarium:journey-v1";
// A fresh page; save (object) is written before the game loads. Query adds to ?lang=en&pa_debug=1&pa_pace=0.
async function newPage({save=null,query="",viewport={width:1280,height:900}}={}){
 const ctx=await browser.newContext({viewport});const page=await ctx.newPage();const errors=[];page.on("pageerror",e=>errors.push(String(e)));
 await ctx.addInitScript(([k,s])=>{if(sessionStorage.getItem("seeded"))return;sessionStorage.setItem("seeded","1");if(s)localStorage.setItem(k,JSON.stringify(s));},[SAVEKEY,save]);
 await page.goto(page0+"?pa_mode=classic&lang=en&pa_debug=1&pa_pace=0"+query,{waitUntil:"load"});await page.waitForTimeout(500);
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
 // ---- foundation: shells ----
 {const {ctx,page,errors,saved}=await newPage({query:"&pa_speed=4"});
  await page.click("#start");const st=await playDay(page);
  const card=await page.textContent("#overlay").catch(()=>"");const won=Number((card.match(/\+(\d+) shells/)||[])[1]||0);const s=await saved();
  check("shells: a played day pays shells, shows them on the result card and banks them in the save",st==="result"&&won>0&&s.shells===won&&!errors.length,`state=${st} won=${won} saved=${s.shells} errors=${errors.length}`);
  await page.click("#toMap");const menu=await page.textContent("#overlay");
  check("shells: the map card shows the shells you have",menu.includes("Shells: "+won),menu.match(/Shells: \d+/)?.[0]||"none");
  await ctx.close();}
 // ---- feature: gear ----
 {const G=(own=[],on=[])=>({own,on});
  const base=(days,shells,gear)=>({v:1,days,open:0,daily:{date:"",best:0},met:[],shells,x:gear===undefined?{}:{gear}});
  const d3={1:{stars:3,best:100},2:{stars:1,best:80},3:{stars:1,best:80}};
  const d6={...d3,4:{stars:1,best:80},5:{stars:1,best:80},6:{stars:1,best:80}};
  // Short waits so a missing control fails fast; a section that throws is one FAIL and the rest still run.
  const gearPage=async o=>{const r=await newPage(o);r.page.setDefaultTimeout(4000);return r;};
  const sec=async(name,fn)=>{let c=null;try{await fn(x=>c=x);}catch(e){check("gear: "+name,false,String(e).split("\n")[0]);}finally{await c?.close().catch(()=>{});}};
  // Buying deducts shells, persists across a reload and keeps focus on the same control.
  await sec("buy, persist and focus",async keep=>{const {ctx,page,saved}=await gearPage({save:base(d3,200)});keep(ctx);
   const menu=await page.textContent("#overlay");
   await page.click("#gearBtn");const card=await page.textContent("#overlay");
   check("gear: the map card has a Tank Care button and a gear summary line",/Gear: none/.test(menu)&&/Tank Care/.test(card),menu.match(/Gear: [^·]*/)?.[0]||"no summary");
   check("gear: the Tank Care card lists shells, each item with price, and says gear is off in Daily Tide",card.includes("Shells: 200")&&/Bigger tray/.test(card)&&/Auto-feeder/.test(card)&&/80/.test(card)&&/Daily Tide/.test(card),card.slice(0,160));
   await page.click("#gear-tray");const s=await saved();const focus=await page.evaluate(()=>document.activeElement?.id);
   const card2=await page.textContent("#overlay");
   check("gear: buying the Bigger tray costs 30 shells, owns and equips it, and keeps focus on its button",s.shells===170&&s.x?.gear?.own?.includes("tray")&&s.x.gear.on.includes("tray")&&card2.includes("Shells: 170")&&focus==="gear-tray",`shells=${s.shells} gear=${JSON.stringify(s.x?.gear)} focus=${focus}`);
   await page.click("#gearBack");const menu2=await page.textContent("#overlay");
   check("gear: Back returns to the map, whose summary names the equipped gear",/Gear: Bigger tray/.test(menu2)&&await page.locator("#start").count()===1,menu2.match(/Gear: [^·]*/)?.[0]||"none");
   await page.reload({waitUntil:"load"});await page.waitForTimeout(400);const s2=await saved();
   check("gear: the purchase persists after a reload",s2.shells===170&&s2.x?.gear?.own?.includes("tray"),JSON.stringify(s2.x));});
  await sec("too few shells",async keep=>{const {ctx,page,saved}=await gearPage({save:base(d3,20)});keep(ctx);
   await page.click("#gearBtn");await page.click("#gear-tray");const s=await saved();const msg=await page.textContent("#gearMsg");
   check("gear: buying without enough shells is refused with a message",s.shells===20&&!(s.x?.gear?.own||[]).length&&/shells/i.test(msg),`shells=${s.shells} msg=${msg}`);});
  // Slots: 2 before Day 6 is cleared, 3 after.
  await sec("2 slots",async keep=>{const {ctx,page,saved}=await gearPage({save:base(d3,0,G(["tray","refill","filter","sink"],[]))});keep(ctx);
   await page.click("#gearBtn");for(const id of ["tray","refill","filter"])await page.click("#gear-"+id);
   const s=await saved();const msg=await page.textContent("#gearMsg");
   check("gear: only 2 gear slots before Day 6; a third equip is refused with a message",JSON.stringify(s.x.gear.on)==='["tray","refill"]'&&/slot/i.test(msg),`on=${JSON.stringify(s.x.gear.on)} msg=${msg}`);
   await page.click("#gear-tray");const s2=await saved();
   check("gear: Unequip frees a slot",JSON.stringify(s2.x.gear.on)==='["refill"]',JSON.stringify(s2.x.gear.on));});
  await sec("3 slots",async keep=>{const {ctx,page,saved}=await gearPage({save:base(d6,0,G(["tray","refill","filter","sink"],[]))});keep(ctx);
   await page.click("#gearBtn");const card=await page.textContent("#overlay");
   for(const id of ["tray","refill","filter","sink"])await page.click("#gear-"+id);
   const s=await saved();
   check("gear: 3 gear slots once Day 6 is cleared; a fourth is refused",s.x.gear.on.length===3&&!s.x.gear.on.includes("sink")&&/3/.test(card.match(/Slots[^.]*/)?.[0]||""),`on=${JSON.stringify(s.x.gear.on)} ${card.match(/Slots[^.]*/)?.[0]}`);});
  // Equipped gear really changes a Day and an Open Tank run; Daily Tide ignores it.
  await sec("gear changes runs",async keep=>{const {ctx,page,errors,peek}=await gearPage({save:base(d6,0,G(["tray","filter","refill","sink"],["tray","filter","refill"]))});keep(ctx);
   await page.click("#start");const p=await peek();
   check("gear: in a Day the Bigger tray, Filter and Faster refill change the run (stockMax 30, stock 24, settle 12, refill 1.9)",p.stockMax===30&&p.stock>=24&&p.settle===12&&p.refill===1.9&&p.sink===1,`stockMax=${p.stockMax} stock=${p.stock} settle=${p.settle} refill=${p.refill} sink=${p.sink}`);
   await page.keyboard.press("Escape");await page.getByRole("button",{name:"Journey map"}).click();
   await page.click("#gearBtn");await page.click("#gear-refill");await page.click("#gear-sink");await page.click("#gearBack");
   await page.click("#openBtn");const o=await peek();
   check("gear: in Open Tank the Slow-sink food changes the run (sink 0.7)",o.mode==="open"&&o.sink===0.7&&o.stockMax===30&&o.refill===2.5,`mode=${o.mode} sink=${o.sink} stockMax=${o.stockMax} refill=${o.refill}`);
   await page.keyboard.press("Escape");await page.getByRole("button",{name:"Journey map"}).click();
   await page.click("#dailyBtn");const d=await peek();
   // Daily Tide rules (tide feature) may change these fields too, so check that no gear value shows up rather than the defaults.
   check("gear: Daily Tide ignores gear (no gear effect and no gear on the run, whatever today's tide rules)",d.mode==="daily"&&(d.ext?.gear?.on||[]).length===0&&d.stockMax!==30&&d.sink!==0.7&&d.settle!==12&&d.refill!==1.9&&d.stock<=20,`mode=${d.mode} stockMax=${d.stockMax} sink=${d.sink} settle=${d.settle} refill=${d.refill}`);
   check("gear: no page errors while switching gear and modes",!errors.length,errors.join(" | "));});
  // The Auto-feeder drops food with no taps; without it nothing is dropped.
  await sec("auto-feeder",async keep=>{const {ctx,page,errors,peek}=await gearPage({save:base(d3,0,G(["auto"],["auto"])),query:"&pa_speed=4"});keep(ctx);
   await page.click("#start");await page.waitForTimeout(14000);const p=await peek();
   check("gear: the Auto-feeder drops food for a hungry fish with no taps",(p.ext.gear?.drops||0)>=2&&p.fed>=1&&!errors.length,`state=${p.state} t=${p.t?.toFixed(1)} drops=${p.ext.gear?.drops} fed=${p.fed} stock=${p.stock} errors=${errors.length}`);});
  await sec("no auto-feeder",async keep=>{const {ctx,page,peek}=await gearPage({save:base(d3,0,G(["tray"],["tray"])),query:"&pa_speed=4"});keep(ctx);
   await page.click("#start");await page.waitForTimeout(9000);const p=await peek();
   check("gear: without the Auto-feeder nothing is dropped untapped",p.fed===0&&!(p.ext.gear?.drops>0),`fed=${p.fed} drops=${p.ext.gear?.drops}`);});
  // Hostile saved gear loads without errors and is cleaned.
  for(const bad of [5,"x",null,[],{own:"tray",on:{}},{own:[1,null,{},"__proto__","constructor","tray","tray"],on:["tray","nope",7]},{own:["tray","refill","filter","sink","auto"],on:["tray","refill","filter","sink","auto"]},{own:["tray"],on:["auto"]}])
   await sec("hostile saved gear "+JSON.stringify(bad),async keep=>{const {ctx,page,errors,saved,peek}=await gearPage({save:base(d3,"12",bad)});keep(ctx);
    await page.click("#gearBtn");await page.click("#gearBack");await page.click("#start");const p=await peek();const s=await saved();const g=s.x.gear;
    const ok=!errors.length&&p&&p.state==="playing"&&g&&Array.isArray(g.own)&&Array.isArray(g.on)&&g.on.length<=2&&g.on.every(i=>g.own.includes(i))&&new Set(g.own).size===g.own.length&&g.own.every(i=>["tray","refill","filter","sink","auto"].includes(i));
    check("gear: hostile saved gear "+JSON.stringify(bad)+" loads cleanly",ok,`errors=${errors.join("|")} gear=${JSON.stringify(g)}`);});
 }
 // Lasting shell sink (supervisor round 1): every item upgrades to Level 2 and 3 at 2.5x and 5x its price, with a stronger effect.
 {const base={v:1,days:{"1":{stars:1,best:0}},open:0,daily:{date:"",best:0},met:[],shells:1000,x:{gear:{own:["tray","auto"],on:["tray","auto"],lv:{tray:"9",auto:-4}}}};
  const {ctx,page,errors,peek,saved}=await newPage({save:base,query:"&pa_speed=2"});
  const s0=await saved();
  check("gear levels: a hostile saved level is clamped to 1-3",s0.x?.gear?.lv?.tray===3&&s0.x?.gear?.lv?.auto===1,JSON.stringify(s0.x?.gear?.lv));
  await page.click("#gearBtn");await page.click("#gearup-auto",{timeout:3000}).catch(()=>{});const s1=await saved();
  const t1=await page.textContent("#overlay");
  await page.click("#gearup-auto",{timeout:3000}).catch(()=>{});const s2=await saved();const t2=await page.textContent("#overlay");
  check("gear levels: Auto-feeder upgrades to Level 2 for 200 and Level 3 for 400 shells, then shows Top level",s1.shells===800&&s1.x?.gear?.lv?.auto===2&&s2.shells===400&&s2.x?.gear?.lv?.auto===3&&/Level 3\/3/.test(t2)&&/Top level/.test(t2)&&!(await page.$("#gearup-auto")),`shells ${s0.shells}->${s1.shells}->${s2.shells} lv=${JSON.stringify(s2.x?.gear?.lv)}`);
  check("gear levels: the card shows the stronger effect for the level",/Every 6 s/.test(t1)&&/Every 4.5 s/.test(t2)&&/Holds 38 food/.test(t2),"");
  await page.click("#gearBack");await page.click("#start");const p=await peek();
  check("gear levels: a Level 3 Bigger tray and Level 3 Auto-feeder change the run (stockMax 38, stock 28, every 4.5 s)",p.stockMax===38&&p.stock===28&&p.ext?.gear?.every===4.5&&!errors.length,`stockMax=${p.stockMax} stock=${p.stock} every=${p.ext?.gear?.every} errors=${errors.length}`);
  await ctx.close();}
 // ---- end feature: gear ----
 // ---- feature: feast ----
 {const feastOf=p=>p&&p.ext&&p.ext.feast||{};
  const unlocked={v:1,days:{1:{stars:1,best:0},2:{stars:1,best:5},3:{stars:1,best:0}},open:0,daily:{date:"",best:0},met:[]};
  // Day 1 played with real taps until the meter is full.
  {const {ctx,page,errors,peek}=await newPage({query:"&pa_speed=4"});
   await page.click("#start");let first=null,p=await peek(),t0=Date.now();
   while(Date.now()-t0<60000&&p&&p.state==="playing"&&!(feastOf(p).meter>=100)){const fed=await feedOnce(page);await page.waitForTimeout(fed?260:120);p=await peek();if(first===null&&p&&p.fed>0)first=feastOf(p).meter;}
   check("feast: the meter rises with feeds",first>0&&feastOf(p).meter>=100,`after first feed=${first} now=${feastOf(p).meter} fed=${p&&p.fed}`);
   const held=await page.textContent(".food.active").catch(()=>"");const coach=await page.waitForFunction(()=>/Tap the food you hold again/.test(document.querySelector("#coach").textContent),null,{timeout:8000}).then(()=>page.textContent("#coach")).catch(()=>page.textContent("#coach"));const stock=await page.evaluate(()=>window.__PA_FEAT__?.feast?.text?.()||"");
   check("feast: when full the held food's button says Feast! and the coach says how to use it",held.includes("Feast!")&&/Tap the food you hold again/.test(coach),`button="${held}" coach="${coach}"`);
   check("feast: the meter shows as text in the tank",/Feast ready/.test(stock),stock);
   const before=await peek();await page.click(`.food[data-food="${before.choice}"]`);const armedP=await peek();
   check("feast: tapping the held food arms Feast and keeps the chosen food",feastOf(armedP).armed===true&&armedP.choice===before.choice,`armed=${feastOf(armedP).armed} choice ${before.choice}->${armedP.choice}`);
   const box=await page.locator("#sea").boundingBox();const b2=await peek();
   await page.mouse.click(box.x+b2.W/2,box.y+120);const a2=await peek();
   const fresh=a2.pellets.filter(q=>q.type===b2.choice).length-b2.pellets.filter(q=>q.type===b2.choice).length;
   check("feast: the next tank tap drops 5 pellets of the held food and uses no stock",fresh>=5&&a2.stock>=b2.stock&&feastOf(a2).meter===0&&!feastOf(a2).armed,`new pellets=${fresh} stock ${b2.stock}->${a2.stock} meter=${feastOf(a2).meter} armed=${feastOf(a2).armed}`);
   check("feast: no page errors on Day 1",!errors.length,errors.join(" | "));
   await ctx.close();}
  // Keyboard: number key of the held food again (or F), then Space/Enter at the aim.
  {const {ctx,page,errors,peek}=await newPage({});
   await page.click("#start");await page.focus("#sea");
   await page.evaluate(()=>window.__PA_FEAT__?.feast?.fill());let b=await peek();
   await page.keyboard.press(String(b.choice+1));let a=await peek();
   check("feast: pressing the held food's number key again arms Feast without changing food",feastOf(a).armed===true&&a.choice===b.choice,`armed=${feastOf(a).armed} choice ${b.choice}->${a.choice}`);
   b=await peek();await page.keyboard.press(" ");a=await peek();
   check("feast: Space at the keyboard aim drops the Feast fan, no stock used",a.pellets.length-b.pellets.length>=5&&a.stock>=b.stock&&feastOf(a).meter===0,`pellets ${b.pellets.length}->${a.pellets.length} stock ${b.stock}->${a.stock}`);
   await page.evaluate(()=>window.__PA_FEAT__?.feast?.fill());
   await page.keyboard.press("f");const on=feastOf(await peek()).armed;await page.keyboard.press("f");const off=feastOf(await peek()).armed;await page.keyboard.press("F");
   b=await peek();await page.keyboard.press("Enter");a=await peek();
   check("feast: F arms, F again cancels, Enter drops the Feast",on===true&&off===false&&feastOf(b).armed===true&&a.pellets.length-b.pellets.length>=5&&a.stock>=b.stock,`on=${on} off=${off} pellets ${b.pellets.length}->${a.pellets.length}`);
   b=await peek();await page.keyboard.press(" ");a=await peek();
   check("feast: after a Feast the next drop is a normal one that uses stock",a.pellets.length-b.pellets.length===1&&a.stock===b.stock-1,`pellets ${b.pellets.length}->${a.pellets.length} stock ${b.stock}->${a.stock}`);
   check("feast: no page errors at the keyboard",!errors.length,errors.join(" | "));
   await ctx.close();}
  // 320x460: the meter text shows, the play screen fits, buttons stay 44px and readable, both languages.
  {const {ctx,page,errors,peek}=await newPage({viewport:{width:320,height:460}});
   await page.click("#start");await page.waitForTimeout(300);
   const m=async()=>page.evaluate(()=>({under:document.querySelector(".under").getBoundingClientRect().bottom,h:innerHeight,stock:window.__PA_FEAT__?.feast?.text?.()||"",
    btn:[...document.querySelectorAll(".food")].map(b=>({h:b.getBoundingClientRect().height,over:b.scrollWidth>b.clientWidth+1,text:b.innerText.replace(/\s+/g," ").trim()})),scroll:document.scrollingElement.scrollHeight>innerHeight+1}));
   const m1=await m();
   await page.evaluate(()=>window.__PA_FEAT__?.feast?.fill());await page.waitForTimeout(200);const m2=await m();
   await page.evaluate(()=>window.MorrowwishI18n.set("zh"));await page.waitForTimeout(200);const m3=await m();
   const ok=x=>x.under<=x.h&&x.btn.every(b=>b.h>=44&&!b.over);
   check("feast: 320x460 play screen fits with the meter text (en, filling)",ok(m1)&&/Feast \d+%/.test(m1.stock),JSON.stringify(m1));
   check("feast: 320x460 fits when Feast is ready and the held button reads Feast!",ok(m2)&&m2.btn.some(b=>b.text.includes("Feast!")),JSON.stringify(m2));
   check("feast: 320x460 fits in Chinese, button reads 盛宴！",ok(m3)&&m3.btn.some(b=>b.text.includes("盛宴！"))&&/盛宴/.test(m3.stock),JSON.stringify(m3));
   check("feast: no page errors at 320x460",!errors.length,errors.join(" | "));
   await ctx.close();}
  // Open Tank and Daily Tide have Feast too.
  for(const mode of ["open","daily"]){const {ctx,page,errors,peek}=await newPage({save:unlocked});
   await page.click(mode==="open"?"#openBtn":"#dailyBtn");await page.waitForTimeout(200);
   await page.evaluate(()=>window.__PA_FEAT__?.feast?.fill());const b=await peek();await page.click(`.food[data-food="${b.choice}"]`);
   const box=await page.locator("#sea").boundingBox();const b2=await peek();await page.mouse.click(box.x+b2.W/2,box.y+120);const a=await peek();
   check(`feast: ${mode==="open"?"Open Tank":"Daily Tide"} has Feast`,b.mode===mode&&a.pellets.length-b2.pellets.length>=5&&a.stock>=b2.stock&&!errors.length,`mode=${b.mode} pellets ${b2.pellets.length}->${a.pellets.length} errors=${errors.length}`);
   await ctx.close();}
 }
 // Playtest finding: Feast food no fish catches must not count as waste, cloud the water or break the combo.
 {const {ctx,page,errors,peek}=await newPage({query:"&pa_speed=2"});
  await page.click("#start");await page.waitForTimeout(300);
  await page.evaluate(()=>window.__PA_FEAT__.feast.fill());const p0=await peek();
  await page.click(`.food[data-food="${p0.choice}"]`);const box=await page.locator("#sea").boundingBox();
  await page.mouse.click(box.x+30,box.y+20);const p1=await peek();
  let p2=p1;for(let i=0;i<40;i++){await page.waitForTimeout(150);p2=await peek();if(!p2.pellets.length)break;}
  check("feast: Feast food that reaches the sand is not wasted and does not cloud the water",p1.pellets.length>=5&&!p2.pellets.length&&p2.wasted===p0.wasted&&p2.water>=99&&!errors.length,`pellets ${p1.pellets.length}->${p2.pellets.length} wasted ${p0.wasted}->${p2.wasted} water=${Math.round(p2.water)}`);
  await ctx.close();}
 // ---- end feature: feast ----
 // ---- feature: specials ----
 {const SV={v:1,days:{},open:0,daily:{date:'',best:0},met:[],shells:0,x:{}};for(let i=1;i<=6;i++)SV.days[i]={stars:1,best:0};
  const sp=(page,fn,...a)=>page.evaluate(([fn,a])=>{const s=window.__PA_FEAT__?.specials;return s&&s[fn]?s[fn](...a):null;},[fn,a]);
  const startAt=async(page,d)=>{await page.locator("#overlay .day").nth(d-1).click();await page.waitForTimeout(200);};
  // Tap just ahead of fish i with its food until want(peek) is true or tries run out.
  async function tapFish(page,i,want,tries=14){
   for(let n=0;n<tries;n++){const p=await page.evaluate(()=>window.__PA_DEBUG__.peek());if(!p||p.state!=="playing")return false;if(want(p))return true;
    const f=p.fish[i];if(p.choice!==f.want)await page.click(`.food[data-food="${f.want}"]`);
    const box=await page.locator("#sea").boundingBox();
    await page.mouse.click(box.x+Math.max(10,Math.min(p.W-10,f.x+Math.sign(f.vx||1)*18)),box.y+Math.max(10,f.y-22));await page.waitForTimeout(550);}
   return want(await page.evaluate(()=>window.__PA_DEBUG__.peek()));}
  // Day 1: no specials at all, and no Treat even after the Treat clock would have run.
  {const {ctx,page,errors}=await newPage({query:"&pa_speed=8"});await page.click("#start");await page.waitForTimeout(3500);
   const l=await sp(page,"list");const p=await page.evaluate(()=>window.__PA_DEBUG__.peek());
   check("specials: Day 1 has no special fish and no Treat",Array.isArray(l)&&l.length>0&&l.every(f=>!f.big&&!f.sleepy&&!f.treat)&&p.ext.specials?.treats===0&&!errors.length,JSON.stringify(l)+" treats="+p.ext.specials?.treats);
   await ctx.close();}
  // Day 3: one Big eater, drawn bigger, needs two pellets, and its feed pays 3x points and +3 shells.
  let roll1=null;
  {const {ctx,page,errors,peek}=await newPage({save:SV,query:"&pa_speed=2"});await startAt(page,3);
   const l=await sp(page,"list")||[];const bi=l.findIndex(f=>f.big);const p0=await peek();roll1=p0?.ext?.specials?{big:p0.ext.specials.big,size:p0.fish[bi]?.size}:null;
   check("specials: Day 3 has exactly one Big eater, bigger than the rest",bi>=0&&l.filter(f=>f.big).length===1&&p0.fish[bi].size>=38&&p0.fish.every((f,i)=>i===bi||f.size<34),"big="+bi+" sizes="+p0?.fish.map(f=>Math.round(f.size)));
   let one=false,two=false,last=null,dShells=0;
   if(bi>=0){await sp(page,"hungry",bi);
    one=await tapFish(page,bi,p=>p.ext.specials.bites===1);
    const p1=await peek();const stillHungry=p1.fish[bi].hunger>=0;
    check("specials: the Big eater's first pellet leaves it hungry (×1 left)",one&&stillHungry,"bites="+p1.ext.specials.bites+" hunger="+p1.fish[bi].hunger.toFixed(2));
    const sh=p1.shells;two=await tapFish(page,bi,p=>p.ext.specials.last?.kind==="big");const p2=await peek();last=p2.ext.specials.last;dShells=p2.shells-sh;}
   check("specials: the second pellet completes the Big eater feed for 3x points and +3 shells",two&&last&&last.bonus===2*last.pts&&last.shells===3&&dShells>=4&&!errors.length,JSON.stringify(last)+" dShells="+dShells);
   await ctx.close();}
  // The same day rolls the same specials every time (Day 3 Big eater here; Day 7 full roll below).
  {const {ctx,page}=await newPage({save:SV,query:"&pa_speed=2"});await startAt(page,3);const p=await page.evaluate(()=>window.__PA_DEBUG__.peek());
   const l=await sp(page,"list")||[];const bi=l.findIndex(f=>f.big);
   check("specials: Day 3 rolls the same Big eater twice",roll1&&p.ext.specials&&p.ext.specials.big===roll1.big&&Math.abs(p.fish[bi].size-roll1.size)<1e-9,JSON.stringify(roll1)+" vs big="+p.ext.specials?.big);
   await ctx.close();}
  {const rolls=[];for(let k=0;k<2;k++){const {ctx,page}=await newPage({save:SV});await startAt(page,7);const p=await page.evaluate(()=>window.__PA_DEBUG__.peek());
    rolls.push(JSON.stringify({l:(await sp(page,"list")||[]).map(f=>[f.big,f.sleepy]),big:p.ext.specials?.big,sleepy:p.ext.specials?.sleepy,next:p.ext.specials?.next?.toFixed(6),fish:p.fish.map(f=>[f.kind,f.size.toFixed(6)])}));await ctx.close();}
   check("specials: Day 7 rolls the same Big eater, Sleepy fish and first Treat time twice",rolls[0]===rolls[1]&&rolls[0].includes('"sleepy":')&&!rolls[0].includes('"sleepy":-1'),rolls.join(" vs "));}
  // Each special starts on its own day: no Big eater on Day 2, no Sleepy on Day 6.
  {const {ctx,page}=await newPage({save:SV});await startAt(page,2);const l2=await sp(page,"list")||[];await ctx.close();
   const b=await newPage({save:SV});await startAt(b.page,6);const l6=await sp(b.page,"list")||[];await b.ctx.close();
   check("specials: no Big eater on Day 2, no Sleepy fish on Day 6 (Big eater there)",l2.length&&!l2.some(f=>f.big||f.sleepy)&&l6.some(f=>f.big)&&!l6.some(f=>f.sleepy),JSON.stringify([l2.map(f=>+f.big),l6.map(f=>+f.sleepy)]));}
  // Natural Treats: a played Day 2 (fed by real taps) sees at least one Treat by about 30 s.
  {const {ctx,page,peek}=await newPage({save:SV,query:"&pa_speed=3"});await startAt(page,2);let p=null;
   for(const t0=Date.now();Date.now()-t0<40000;){p=await peek();if(!p||p.state!=="playing"||p.t>=40)break;const fed=await feedOnce(page);await page.waitForTimeout(fed?260:120);}
   check("specials: a played Day 2 gets a Treat on its own clock within 40 s",p&&p.ext.specials.treats>=1,"t="+p?.t?.toFixed(1)+" treats="+p?.ext.specials?.treats+" fed="+p?.ext.specials?.treatsFed);
   await ctx.close();}
  // Open Tank: when a special fish leaves the tank (a full tank swaps fish), a newcomer takes over its role.
  {const out=[];let ok=true;
   for(const role of ["big","sleepy"]){const {ctx,page}=await newPage({save:SV});await page.click("#openBtn");await page.waitForTimeout(300);
    const l0=await sp(page,"list")||[];const i=l0.findIndex(f=>f[role]);ok=ok&&l0.some(f=>f.big)&&l0.some(f=>f.sleepy)&&i>=0;
    await sp(page,"remove",i);await page.waitForTimeout(300);const l1=await sp(page,"list")||[];
    ok=ok&&l1.length===l0.length-1&&l1.filter(f=>f.big).length===1&&l1.filter(f=>f.sleepy).length===1&&l1.every(f=>!(f.big&&f.sleepy));
    out.push(role+":"+l0.map(f=>(f.big?"B":"")+(f.sleepy?"S":"")||"-").join("")+">"+l1.map(f=>(f.big?"B":"")+(f.sleepy?"S":"")||"-").join(""));await ctx.close();}
   check("specials: Open Tank has a Big eater and a Sleepy fish and keeps both when one leaves",ok,out.join(" "));}
  // Day 2: a Treat fed in time pays 3x points and +5 shells.
  {const {ctx,page,errors,peek}=await newPage({save:SV});await startAt(page,2);await page.waitForTimeout(600);
   let last=null,dShells=0;
   for(let a=0;a<4&&last?.kind!=="treat";a++){const i=await sp(page,"treat");if(i==null||i<0){await page.waitForTimeout(800);continue;}
    const sh=(await peek()).shells;const ok=await tapFish(page,i,p=>p.ext.specials.last?.kind==="treat",8);const p=await peek();if(ok){last=p.ext.specials.last;dShells=p.shells-sh;}}
   check("specials: a Treat fed within 4 s pays 3x points and +5 shells",last&&last.bonus===2*last.pts&&last.shells===5&&dShells>=6&&!errors.length,JSON.stringify(last)+" dShells="+dShells);
   await ctx.close();}
  // Day 7: a Sleepy fish never sulks, even when left hungry far past the sulk point; it dozes off after 3 s; fed in time it pays 2x and +3 shells.
  {const {ctx,page,errors,peek}=await newPage({save:SV});await startAt(page,7);
   const l=await sp(page,"list")||[];const si=l.findIndex(f=>f.sleepy);let sulked=false,dozed=false,dozeT=null,last=null,dShells=0;
   if(si>=0){
    for(let a=0;a<4&&last?.kind!=="sleepy";a++){await sp(page,"hungry",si);const sh=(await peek()).shells;
     if(await tapFish(page,si,p=>p.ext.specials.last?.kind==="sleepy",6)){const p=await peek();last=p.ext.specials.last;dShells=p.shells-sh;}}
    await sp(page,"hungry",si,30);const t0=(await peek()).t;
    for(let n=0;n<20&&!dozed;n++){const p=await peek();if(p.fish[si].sulk>0)sulked=true;if(p.fish[si].hunger<0){dozed=true;dozeT=p.t-t0;}await page.waitForTimeout(250);}}
   check("specials: Day 7 has one Sleepy fish that never sulks and dozes off about 3 s after getting hungry",si>=0&&l.filter(f=>f.sleepy).length===1&&!sulked&&dozed&&dozeT>=2.5&&dozeT<=4.2&&!errors.length,"sleepy="+si+" sulked="+sulked+" dozedAfter="+dozeT?.toFixed(2));
   check("specials: a Sleepy fish fed while awake pays 2x points and +3 shells",last&&last.bonus===last.pts&&last.shells===3&&dShells>=4,JSON.stringify(last)+" dShells="+dShells);
   await ctx.close();}
  // Ramp (supervisor round 1): Treats come more often from Day 7 and Day 10; from Day 9 the Big eater needs three pellets for 4x points.
  {const SV9={...SV,days:{...SV.days}};for(let i=1;i<=9;i++)SV9.days[i]={stars:1,best:0};const got={};
   for(const d of [3,7,9,10]){const {ctx,page,peek}=await newPage({save:SV9,query:"&pa_speed=2"});await startAt(page,d);const p=await peek();got[d]={need:p.ext.specials?.need,every:p.ext.specials?.every};await ctx.close();}
   check("specials ramp: Big eater needs 2 pellets on Days 3-8 and 3 from Day 9; Treats every 20 s, 16 s from Day 7, 12 s from Day 10",
    got[3].need===2&&got[3].every===20&&got[7].need===2&&got[7].every===16&&got[9].need===3&&got[9].every===16&&got[10].need===3&&got[10].every===12,JSON.stringify(got));
   const {ctx,page,errors,peek}=await newPage({save:SV9,query:"&pa_speed=2"});await startAt(page,9);
   const l=await sp(page,"list")||[];const bi=l.findIndex(f=>f.big);let ok2=false,ok3=false,last=null,mid=null;
   if(bi>=0){await sp(page,"hungry",bi);ok2=await tapFish(page,bi,p=>p.ext.specials.bites===2,20);mid=await peek();
    ok3=await tapFish(page,bi,p=>p.ext.specials.last?.kind==="big",14);last=(await peek()).ext.specials.last;}
   check("specials ramp: on Day 9 the Big eater is still hungry after two pellets, and the third pays 4x points and +5 shells",ok2&&mid.fish[bi].hunger>=0&&ok3&&last&&last.bonus===3*last.pts&&last.shells===5&&!errors.length,"bites2="+ok2+" last="+JSON.stringify(last));
   await ctx.close();}
 }
 // ---- end feature: specials ----
 // ---- feature: tide ----
 {
  const D0="2026-12-21",JKEY="mw:pocket-aquarium:journey-v1";
  const seed3=(x={})=>({v:1,days:{"1":{stars:1,best:0},"2":{stars:1,best:0},"3":{stars:1,best:0}},open:0,daily:{date:"",best:0},met:["orange","green","pink"],shells:0,x});
  const addDays=(d,n)=>{const t=new Date(d+"T00:00:00Z");t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10);};
  const NAMES={murky:"Murky morning",pink:"Pink rush",low:"Low tide",frenzy:"Feeding frenzy",slow:"Slow water",green:"Green feast"};
  const plan=(page,d)=>page.evaluate(d=>window.__PA_FEAT__?.tide?.plan(d)??null,d);
  const tstate=page=>page.evaluate(()=>window.__PA_FEAT__?.tide?.state()??null);
  const trun=page=>page.evaluate(()=>window.__PA_FEAT__?.tide?.run()??null);
  const card=page=>page.textContent("#tideCard",{timeout:1500}).catch(()=>"");
  const watchPops=page=>page.evaluate(()=>{window.__pops=[];new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.classList?.contains("pop"))window.__pops.push(n.textContent);}).observe(document.getElementById("tank"),{childList:true});});
  // Feed a hungry fish of one colour with a real tap (picks its food first); otherwise feed whoever is hungriest.
  async function feedType(page,type){
   const p=await page.evaluate(()=>window.__PA_DEBUG__.peek());if(!p||p.state!=="playing")return false;
   const f=p.fish.filter(f=>f.hunger>=0&&f.sulk<=0&&f.want===type).sort((a,b)=>b.hunger-a.hunger)[0];if(!f)return feedOnce(page);
   if(p.choice!==type)await page.click(`.food[data-food="${type}"]`);
   const box=await page.locator("#sea").boundingBox();
   const x=Math.max(10,Math.min(p.W-10,f.x+Math.sign(f.vx||1)*20)),y=Math.max(10,f.y-25);
   await page.mouse.click(box.x+x,box.y+y);return true;
  }
  async function feedUntil(page,type,pred,maxMs=40000){
   const t0=Date.now();
   while(Date.now()-t0<maxMs){const r=await trun(page);if(r&&pred(r))return r;
    if(await page.evaluate(()=>window.__PA_DEBUG__.state())!=="playing")return null;
    const fed=await feedType(page,type);await page.waitForTimeout(fed?240:100);}
   return null;
  }
  const startDay1=page=>page.click('.map .day[aria-label^="Day 1 "]');
  const toMap=async page=>{await page.click("#pause");await page.click("#overlay button.ghost");await page.waitForTimeout(150);};
  try{
   // 1. Same date, same rules and requests; other dates differ.
   {const a=await newPage({save:seed3(),query:"&pa_date="+D0});const ta=await card(a.page);
    const b=await newPage({save:seed3(),query:"&pa_date="+D0});const tb=await card(b.page);
    let diff=0;for(const d of ["2026-12-22","2026-12-23","2027-01-05"]){const o=await newPage({save:seed3(),query:"&pa_date="+d});const t=await card(o.page);if(t&&t!==ta)diff++;await o.ctx.close();}
    check("tide: the same date shows the same tide rules and requests on the map card",!!ta&&ta===tb&&ta.includes("Daily Tide today: ")&&ta.includes("Keeper")&&!a.errors.length,ta.slice(0,220)||"no #tideCard");
    check("tide: other dates show different rules or requests",diff>=2,diff+"/3 differ");
    let okPlans=true;const seen=new Set();
    for(let i=0;i<40;i++){const p=await plan(a.page,addDays(D0,i));if(!p||p.rules.length<1||p.rules.length>2||new Set(p.rules).size!==p.rules.length||p.reqs.length!==3||new Set(p.reqs).size!==3){okPlans=false;break;}seen.add(p.rules.join("+")+"/"+p.reqs.join("+"));}
    const fresh=await newPage({query:"&pa_date="+D0});const pf=await plan(fresh.page,D0),pa=await plan(a.page,D0);
    check("tide: every date picks 1-2 distinct rules and 3 distinct requests, the rules the same for every save",okPlans&&seen.size>=20&&!!pf&&JSON.stringify(pf.rules)===JSON.stringify(pa?.rules),`combos=${seen.size}`);
    await fresh.ctx.close();await a.ctx.close();await b.ctx.close();}
   // 2. Daily Tide applies today's rules; a Day does not.
   {const f=await newPage({save:seed3()});const want={murky:null,low:null,slow:null,pink:null,green:null,frenzy:null};
    for(let i=0;i<200&&Object.values(want).some(v=>!v);i++){const d=addDays(D0,i);const p=await plan(f.page,d);if(!p)break;for(const r of p.rules)if(!want[r])want[r]=d;}
    await f.ctx.close();
    for(const [rule,d] of Object.entries(want)){
     if(!d){check(`tide: Daily Tide applies ${rule}`,false,"no date found");continue;}
     const t=await newPage({save:seed3(),query:"&pa_date="+d});const c=await card(t.page);
     await t.page.click("#dailyBtn");await t.page.waitForTimeout(120);
     const p=await t.peek(),x=await trun(t.page),coach=await t.page.textContent("#coach");
     const ok={murky:p.water>=69&&p.water<=72.5,low:p.stockMax===12&&p.stock<=12,slow:Math.abs(p.sink-.8)<1e-9,pink:x?.hungerMul?.[2]===1.3&&x?.ptsMul?.[2]===2,green:x?.ptsMul?.[1]===2,frenzy:x?.feastRate===2}[rule];
     check(`tide: a Daily Tide run on ${d} applies ${rule} and names it on the map card and the coach line`,p.mode==="daily"&&ok&&c.includes(NAMES[rule])&&coach.includes(NAMES[rule])&&!t.errors.length,JSON.stringify({water:p.water,stockMax:p.stockMax,sink:p.sink,x,coach:coach.slice(0,120)}));
     await t.ctx.close();}
    const d=want.low||D0,t=await newPage({save:seed3(),query:"&pa_date="+d});await t.page.click("#start");await t.page.waitForTimeout(120);
    const p=await t.peek(),x=await trun(t.page);
    check("tide: rules are not applied on a Day",p.mode==="day"&&p.stockMax===24&&p.sink===1&&p.water>99&&x&&x.hungerMul.every(v=>v===1)&&x.ptsMul.every(v=>v===1)&&!(x.feastRate>1),JSON.stringify({stockMax:p.stockMax,sink:p.sink,water:p.water,x}));
    await t.ctx.close();}
   // 3. Daily Tide result card names the rules; finishing it counts for the "Finish today's Daily Tide" request.
   {const f=await newPage({save:seed3()});let d=null;for(let i=0;i<120&&!d;i++){const p=await plan(f.page,addDays(D0,i));if(p?.reqs.includes("daily"))d=addDays(D0,i);}await f.ctx.close();
    const t=await newPage({save:seed3(),query:"&pa_speed=3&pa_date="+(d||D0)});const p0=await plan(t.page,d||D0);
    await t.page.click("#dailyBtn");const st=await playDay(t.page);const res=await t.page.textContent("#overlay");const s=await tstate(t.page);
    check("tide: the Daily Tide result card shows today's rules",st==="result"&&p0&&p0.rules.every(r=>res.includes(NAMES[r]))&&!t.errors.length,res.slice(0,200));
    const reason=await t.page.evaluate(()=>document.querySelector("#overlay h2")?.textContent);
    if(reason==="Tide’s out")check("tide: finishing today's Daily Tide completes that request and the result card says so",!!d&&s?.done.includes("daily")&&res.includes("Request done"),JSON.stringify(s));
    else console.log("NOTE tide: the Daily Tide run ended early ("+reason+"), the finish-request check is skipped this time");
    await t.ctx.close();}
   // 4-6. Feed requests pay once, persist the same date, reset on a new date; the streak counts consecutive dates.
   {const f=await newPage({save:seed3()});let D=null;
    const feedReq=p=>p&&["g0","g1"].includes(p.reqs[0]);
    for(let i=0;i<200&&!D;i++){const d=addDays(D0,i);if(feedReq(await plan(f.page,d))&&feedReq(await plan(f.page,addDays(d,1)))&&feedReq(await plan(f.page,addDays(d,3))))D=d;}
    await f.ctx.close();
    if(!D)check("tide: found test dates with feed requests",false);
    else{
     const pD=await (async()=>{const t=await newPage({save:seed3(),query:"&pa_date="+D});const p=await plan(t.page,D);await t.ctx.close();return p;})();
     const id=pD.reqs[0],n=pD.need[id],type=id==="g0"?0:1;
     const t=await newPage({save:seed3({tide:{date:D,ids:pD.reqs,prog:{[id]:n-1},done:[],streak:0,last:""}}),query:"&pa_speed=2&pa_date="+D});
     await startDay1(t.page);await watchPops(t.page);
     const r1=await feedUntil(t.page,type,r=>r.done.includes(id));const s1=await tstate(t.page);
     const fed1=(await t.peek())?.fed??0;
     const r2=r1?await feedUntil(t.page,type,r=>r.fedType[type]>=r1.fedType[type]+2):null;const s2=await tstate(t.page);
     const pops=await t.page.evaluate(()=>window.__pops);
     check("tide: feeding advances a feed request and finishing it pays 20 shells plus the streak bonus, once",!!r1&&r1.paid===25&&s1.prog[id]===n&&s1.streak===1&&!!r2&&r2.paid===25&&s2.done.filter(x=>x===id).length===1&&pops.filter(x=>x==="Request done! +20 shells").length===1&&!t.errors.length,JSON.stringify({r1,r2,pops:pops.filter(x=>/Request|Streak/.test(x)),fed1}));
     await toMap(t.page);const c1=await card(t.page);const sv=await t.saved();
     check("tide: a request paid in a run left early is banked, and the map card says Done",sv.shells===25&&c1.includes("Done")&&c1.includes("Streak: 1 day"),`shells=${sv.shells} card=${c1.slice(0,200)}`);
     await t.page.reload({waitUntil:"load"});await t.page.waitForTimeout(400);const s3=await tstate(t.page),c3=await card(t.page);
     check("tide: progress persists across a reload on the same date",s3?.date===D&&s3.done.includes(id)&&s3.prog[id]===n&&c3===c1&&(await t.saved()).shells===25,JSON.stringify(s3));
     const D1=addDays(D,1);await t.page.goto(page0+"?pa_mode=classic&lang=en&pa_debug=1&pa_pace=0&pa_speed=2&pa_date="+D1,{waitUntil:"load"});await t.page.waitForTimeout(400);
     const s4=await tstate(t.page),c4=await card(t.page);
     check("tide: a new date resets the requests and keeps the streak",s4?.date===D1&&s4.done.length===0&&Object.values(s4.prog).every(v=>v===0)&&!c4.includes("Done")&&c4.includes("Streak: 1 day"),JSON.stringify(s4)+" "+c4.slice(0,160));
     async function finishOn(d,expectPaid){
      const p=await plan(t.page,d),rid=p.reqs[0],rn=p.need[rid],ty=rid==="g0"?0:1;
      await t.page.evaluate(([k,rid,rn])=>{const s=JSON.parse(localStorage.getItem(k));s.x.tide.prog[rid]=rn-1;localStorage.setItem(k,JSON.stringify(s));},[JKEY,rid,rn]);
      await t.page.reload({waitUntil:"load"});await t.page.waitForTimeout(400);await startDay1(t.page);
      const r=await feedUntil(t.page,ty,r=>r.done.includes(rid));await toMap(t.page);return {r,s:await tstate(t.page),c:await card(t.page),expectPaid};
     }
     const a=await finishOn(D1);
     check("tide: finishing a request on the next date makes a 2-day streak and pays +10",a.r?.paid===30&&a.s.streak===2&&a.c.includes("Streak: 2 days"),JSON.stringify({paid:a.r?.paid,streak:a.s.streak,card:a.c.slice(0,120)}));
     const D3=addDays(D,3);await t.page.goto(page0+"?pa_mode=classic&lang=en&pa_debug=1&pa_pace=0&pa_speed=2&pa_date="+D3,{waitUntil:"load"});await t.page.waitForTimeout(400);
     const c5=await card(t.page);const b=await finishOn(D3);
     check("tide: a skipped date breaks the streak, which starts again at 1 (+5)",!c5.includes("Streak: 2")&&b.r?.paid===25&&b.s.streak===1&&b.c.includes("Streak: 1 day")&&!t.errors.length,JSON.stringify({paid:b.r?.paid,streak:b.s.streak,before:c5.slice(0,80),errors:t.errors}));
     await t.ctx.close();}}
   // 7. Hostile saved data.
   {const bad=["lol",[1,2],null,7,{date:D0,ids:["__proto__","constructor","g0"],prog:{g0:"1e999",g1:-5,constructor:9,__proto__:{x:1}},done:"g0",streak:"Infinity",last:{},owed:-3},
     {date:D0,ids:null,prog:null,done:[null,{},"g0"],streak:1e400,owed:"9e999"},{date:{toString:1},prog:[5],ids:"g0,g1"},{date:D0,ids:["g0","g0","g0"],prog:{g0:1e308},done:["g0","g0"],streak:2.7,last:"2026-12-20"}];
    let ok=true,detail="";
    for(const x of bad){const t=await newPage({save:seed3({tide:x}),query:"&pa_date="+D0});const c=await card(t.page);await t.page.click("#dailyBtn");await t.page.waitForTimeout(150);const s=await tstate(t.page),sv=await t.saved();
     const good=s&&s.date===D0&&s.ids.length===3&&new Set(s.ids).size===3&&Object.values(s.prog).every(v=>Number.isFinite(v)&&v>=0)&&Number.isFinite(s.streak)&&Number.isFinite(sv.shells)&&c.includes("Keeper")&&!t.errors.length;
     if(!good){ok=false;detail+=JSON.stringify(x)+" -> "+JSON.stringify(s)+" "+t.errors.join(";")+" | ";}await t.ctx.close();}
    check("tide: a hostile save.x.tide loads without errors and is cleaned",ok,detail.slice(0,400));}
  }catch(e){check("tide: section ran without throwing",false,String(e).slice(0,300));}
 }
 // ---- end feature: tide ----
}finally{await browser.close();}
const failed=results.filter(r=>!r.ok);
console.log(results.length+" checks, "+failed.length+" failed");
if(failed.length)process.exitCode=1;
