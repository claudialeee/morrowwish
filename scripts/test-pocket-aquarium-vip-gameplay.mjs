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
 // ---- end feature: specials ----
 // ---- feature: tide ----
 // ---- end feature: tide ----
}finally{await browser.close();}
const failed=results.filter(r=>!r.ok);
console.log(results.length+" checks, "+failed.length+" failed");
if(failed.length)process.exitCode=1;
