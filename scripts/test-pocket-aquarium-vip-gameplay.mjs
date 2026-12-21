// Pocket Aquarium VIP gameplay checks (shells and the gameplay features), with real taps on the local static copy.
// Usage: PA_ORIGIN=http://127.0.0.1:PORT node scripts/test-pocket-aquarium-vip-gameplay.mjs   (PA_ORIGIN serves src/vip-games/)
// Each feature adds its own section below between its markers. Helpers: newPage(), playDay(), feedOnce().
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
   check("gear: Daily Tide ignores gear (stockMax 24, sink 1, settle 25, refill 2.5)",d.mode==="daily"&&d.stockMax===24&&d.sink===1&&d.settle===25&&d.refill===2.5&&d.stock<=20,`mode=${d.mode} stockMax=${d.stockMax} sink=${d.sink} settle=${d.settle} refill=${d.refill}`);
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
   for(const t0=Date.now();Date.now()-t0<30000;){p=await peek();if(!p||p.state!=="playing"||p.t>=32)break;const fed=await feedOnce(page);await page.waitForTimeout(fed?260:120);}
   check("specials: a played Day 2 gets a Treat on its own clock by about 30 s",p&&p.ext.specials.treats>=1,"t="+p?.t?.toFixed(1)+" treats="+p?.ext.specials?.treats+" fed="+p?.ext.specials?.treatsFed);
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
 }
 // ---- end feature: specials ----
 // ---- feature: tide ----
 // ---- end feature: tide ----
}finally{await browser.close();}
const failed=results.filter(r=>!r.ok);
console.log(results.length+" checks, "+failed.length+" failed");
if(failed.length)process.exitCode=1;
